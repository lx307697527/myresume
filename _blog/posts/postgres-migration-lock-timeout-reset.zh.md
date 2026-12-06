---
title: PostgreSQL 迁移里设了 lock_timeout,为什么还要 RESET?
description: 迁移脚本里用 SET lock_timeout 防止改表卡死线上,但不复位,后面的数据回填也会被 5 秒掐断;改用 SET LOCAL 又可能悄悄不生效。本地 PostgreSQL 实测加一个只减不增的守卫做法。
answer: 在迁移里用普通 SET lock_timeout 给改表语句设等锁上限,并在它保护的语句之后写 RESET lock_timeout;不要用 SET LOCAL。不复位,同一文件后面本该排队的回填也会被掐断;SET LOCAL 在不同执行方式下可能直接失效。2026-12-04 本地 PostgreSQL 16 实测:不复位时回填 5.03 秒被取消,复位后 7.04 秒正常完成。
date: 2026-12-04
updated: 2026-12-04
pillar: data
keyword: PostgreSQL 迁移 lock_timeout SET LOCAL RESET
tags: PostgreSQL, 数据库迁移, lock_timeout, 锁等待, 零停机发布, 守卫脚本
source: 178e2b0d6124
---

## 先说背景:lock_timeout 是干什么的

[AllyOS](https://myaiwebdev.com/#allyos) 是我用 Claude Code 和一组 AI Agent 搭起来的业务系统,数据库是 PostgreSQL,所有表结构变更都走迁移文件(按顺序执行的 SQL 脚本)。到 2026-12-04,仓库里已经有 1671 个迁移文件。

改表结构(比如加一列)要先拿到这张表的"独占锁"。如果这时有一个长查询正占着这张表,迁移就得排队等;更麻烦的是,**排在迁移后面的所有普通查询也一起被堵住**,线上看起来就像整张表卡死了。

打个比方:收银台前,一个人要"关掉整条通道打扫",他得等前面结账的人走完;而在他后面排队的顾客,全都被他挡住了。

`lock_timeout` 就是给"等锁"定一个上限:`set lock_timeout = '5s';` 的意思是"等 5 秒拿不到锁就放弃",宁可让这次发布失败重来,也不要把线上堵死。这是 PostgreSQL 官方文档里[客户端连接参数](https://www.postgresql.org/docs/current/runtime-config-client.html)一节就有的设置,很多团队都在用。

问题出在它的"作用范围"上。我在 AllyOS 里踩过两次,今天把这两个坑和对应的守卫一起讲清楚。

## 为什么 SET 之后一定要 RESET?

结论:普通 `SET` 一直生效到连接结束或被复位为止。不复位,同一个迁移文件后面所有语句都会被套上这个 5 秒上限,包括那些**本来就该耐心排队的语句**。

典型场景:一个迁移先加一列(这一步该快,所以设了 5 秒),再把旧数据回填进新列。回填要更新很多行,碰上某一行正被别的事务锁着,本来等几秒就好;但它也继承了 5 秒上限,于是被直接取消,整次发布失败,而失败的那条语句恰恰是没人想给它加限制的那条。

我在本地起了一个 PostgreSQL 16.15 验证(下面的表名已做通用化处理)。另一个会话先锁住 `orders` 的一行、持有 8 秒;1 秒后执行迁移:

```sql
set lock_timeout = '5s';
alter table customers add column tier text;  -- 改表:快速失败是对的
reset lock_timeout;                          -- 去掉这一行,下面就会被掐断
update orders set note = 'backfilled';       -- 回填:应该排队等
```

- 没有 `reset`:回填在 5.03 秒报 "canceling statement due to lock timeout",整个迁移失败。
- 有 `reset`:回填等到对方释放锁,7.04 秒完成,`UPDATE 1000`。

两种写法都对,看你要保护谁:只想保护某一条改表语句,就"设、改、复位"夹住它;文件里每条语句都要快速失败,就在开头设、在**最后一行**复位。不能接受的只有一种:文件结束时上限还挂着。

## 那用 SET LOCAL 不是更省事吗?

结论:不是。`SET LOCAL` 只在一个事务里有效,而迁移工具是"整个文件当一次查询发",还是"一条语句一次查询发",写迁移的人看不见。两种发法,结果正好相反。

我用 psql 在同一台本地数据库上各试一次(2026-12-04):

- 两条语句分两次发:`set local lock_timeout = '11s';` 之后 `show lock_timeout;`。结果是一句警告 "SET LOCAL can only be used in transaction blocks",值仍是 **0**,也就是根本没设上,而上一行照样回了 "SET"。
- 两条语句写在同一次查询里发:值是 **11s**,没有任何警告。

同一份文件、同一台服务器,结果取决于一个没人选择过、也没人看得见的执行细节。普通 `SET` 没有这种歧义:不管怎么发都生效,再加一行 `RESET` 把作用范围写在文件里。PostgreSQL 的 [SET 命令文档](https://www.postgresql.org/docs/current/sql-set.html)也写明了 `SET LOCAL` 在事务块外只会给出警告、不起作用。

还有一个细节:`set lock_timeout = 0;` 不等于复位。0 的意思是"不限时",而不是"回到这个连接原来的值"。

## 光靠写规范为什么不够?

结论:规范靠人记,迟早会漏;我把它变成了一个推送前必跑的守卫脚本。

就在 2026-12-03,我们写了一个一次性的数据修复迁移(只改生产库里一行出错的数据),作者照规范在开头写了 `set lock_timeout = '5s';`,却忘了在末尾复位。3 分钟后补了一个只加两行的提交。2026-12-04 我把补之前的那个版本重新喂给守卫,它准确指出了第 27 行那条没复位的 `set`。

守卫的核心思路(已做通用化处理):先把注释、字符串和函数体抹掉,只看顶层语句;找到**最后一次** `set lock_timeout`,看它后面有没有复位。

```python
RESETS = {"reset lock_timeout", "reset all", "discard all",
          "set lock_timeout to default"}

def unreset_line(sql: str):
    stmts = split_top_level(strip_comments_strings_bodies(sql))
    last = None
    for i, (line, stmt) in enumerate(stmts):
        if is_session_set(stmt, "lock_timeout"):
            last = i
    if last is None:
        return None
    later = [s for _, s in stmts[last + 1:]]
    return None if any(normalize(s) in RESETS for s in later) else stmts[last][0]
```

为什么要抹掉函数体?因为 `create function ... set lock_timeout = '2s'` 是函数自己的配置,不影响当前连接;函数体里的 `set local` 则运行在调用方的事务里,是正确用法。不先抹掉,守卫就会误报。

## 已经写错的老文件怎么办?

结论:已经执行过的迁移不能改,所以列进一张"存量清单",并且让这张清单**只能变短**。

规则上线那天(2026-10-07)量了一遍:922 个迁移里有 28 个文件结尾还挂着上限,而且这类文件大约每天新增一个。做法是:

1. 这 28 个文件写进存量清单,守卫对它们放行;
2. 清单里的文件如果后来被证明没问题、或已不存在,守卫报错,逼着把它删掉;
3. 脚本里写一个"上限数",必须与清单条目数完全相等;测试把这个数钉在 28 以下。想调高,就得改测试,而改测试需要人工评审。

2026-12-04 再量:迁移已增到 1671 个,没复位的文件还是那 28 个,两个月没有新增一个。这和我之前写的[给老代码加静态检查的基线做法](https://myaiwebdev.com/blog/static-analysis-baseline-legacy-codebase/)是同一个思路:老账先冻住,新账一笔都不许加。

## 实测数字

| 指标 | 数值 | 怎么测的 |
|---|---|---|
| 迁移文件总数 | 1671 | 2026-12-04 数仓库迁移目录下的 SQL 文件 |
| 含顶层 `set lock_timeout` 的迁移 | 698 | 2026-12-04 抹掉注释、字符串和函数体后逐个文件匹配 |
| 结尾仍挂着上限的文件 | 28(存量清单,上线时 922 个中占 28 个) | 2026-12-04 运行守卫与重新计数;上线时数字取自 2026-10-07 的规则文档 |
| 守卫配套的自测 | 39 个测试函数 | 2026-12-04 数测试文件里的测试函数 |
| 不复位时回填被取消 | 5.03 秒 | 2026-12-04 本地 PostgreSQL 16.15,另一会话持有行锁 8 秒 |
| 复位后回填完成 | 7.04 秒,更新 1000 行 | 同上 |
| `SET LOCAL` 分开发送 | 值为 0,并有警告 | 2026-12-04 psql 两个 `-c` 参数 |
| `SET LOCAL` 同一次发送 | 值为 11s,无警告 | 2026-12-04 psql 一个 `-c` 参数 |
| 新增迁移的提交中 AI 共同署名的 | 607 / 671(约 90%) | 2026-12-04 统计 2026-10-07 以来新增迁移文件的提交的共同署名 |
| 漏写复位到补上 | 3 分钟,补丁 2 行 | 2026-12-04 读两次提交的时间与改动行数 |

## 可以照做的清单

1. 迁移里只用普通 `set lock_timeout = '5s';`,不用 `set local`。
2. 只保护一条改表语句:设、改、`reset lock_timeout;` 三行夹住它。
3. 整个文件都要快速失败:开头设,**最后一行**复位。
4. 复位只认 `reset lock_timeout`、`reset all`、`discard all`、`set lock_timeout to default`;`= 0` 不算。
5. 回填、建索引、校验约束这类"该排队"的语句,放在复位之后。
6. 写一个守卫:抹掉注释、字符串和函数体,检查最后一次 `set` 后面有没有复位,放进推送前和 CI。
7. 老文件不改,列进存量清单,让"清单条数 = 脚本里的上限数",测试钉死上限,只降不升。
8. 发布前在本地用"另一个会话持锁"的方法实测一次,别只信文档。PostgreSQL 的[显式锁文档](https://www.postgresql.org/docs/current/explicit-locking.html)列出了哪些语句拿哪种锁。

## 常见问题

### lock_timeout 和 statement_timeout 有什么区别?

`lock_timeout` 只管"等锁"的时间,拿到锁之后语句跑多久它不管;`statement_timeout` 管整条语句的总耗时。迁移里防"堵死线上"用前者,本文的守卫也只检查前者,`statement_timeout` 没有纳入,这部分我未实测。

### 迁移工具本身会在一个事务里执行整个文件,还需要 RESET 吗?

需要。事务包住整个文件,只说明文件里的改动一起成功或一起回滚;普通 `SET` 的值在这个事务里照样一直生效到文件末尾,所以后面的回填仍会被 5 秒掐断。复位写在文件里,作用范围就不再取决于工具怎么发。

### 小团队有必要为这么一行写守卫吗?

如果迁移是人一份份手写,一年几十个,做代码评审时加一条检查就够了。AllyOS 的迁移大多由 AI Agent 写:2026-10-07 以来新增迁移的 671 个提交里,607 个(约 90%)带 AI 共同署名,两个月新增了 700 多个迁移文件,只靠人看一定会漏。规则能用机器检查的,就别只写进文档。想把类似的检查做成你团队的发布流程,可以看看[服务与流程](https://myaiwebdev.com/services.html)。
