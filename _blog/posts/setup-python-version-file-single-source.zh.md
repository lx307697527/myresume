---
title: CI 里的 Python 版本写了 17 处,怎么收成一处?
description: GitHub Actions 里每个 setup-python 步骤各写一遍版本号,迟早和仓库声明的版本对不上。我在 AllyOS 里把 17 处收进一个 .python-version 文件,再加一道检查防止有人写回去,并记下升版本时踩到的三个坑。
answer: 让 .python-version 成为唯一写版本号的地方,所有 setup-python 步骤改用 python-version-file 读它,再加一道检查:改动过的工作流里出现写死的 python-version 就报错。我在 AllyOS 里把 17 处收成 1 处,检查扫 20 个工作流约 0.03 秒。升版本时还要顾好稀疏检出、本地钩子的解释器和新 f-string 三个坑。
date: 2026-12-05
updated: 2026-12-05
pillar: tools
keyword: GitHub Actions Python 版本 统一 python-version-file
tags: GitHub Actions, Python, setup-python, CI, 工具链, Claude Code
source: 409bf9f896e3
---

## 先说背景:一件事写两处,就一定会漂

[AllyOS](https://myaiwebdev.com/#allyos) 是我用 Claude Code 搭的业务系统,仓库里有几百个 Python 小脚本,负责推送前和 CI 里的各种自动检查。仓库根目录有一个 `.python-version` 文件,声明"本仓库支持的最低 Python 版本";另一边,GitHub Actions 的每个 `setup-python` 步骤又各自写了一遍版本号。

打个比方:这就像公司通讯录里同一个人的电话存了 17 份。哪天换号了,总有几份没改。我们就真的漂了:`.python-version` 写的是 3.11,CI 实际跑的是 3.12。结果是 3.12 才认识的写法在 CI 上一路绿灯,直到有人在 3.11 的机器上拉代码,脚本连解析都过不去。

所以这次只做一件事:**版本号只写一处**。

## 怎么收成一处?

`actions/setup-python` 本身就支持 `python-version-file` 参数:不写版本,写"去哪个文件里读版本"。改法很机械(已做通用化处理):

```yaml
# 改之前:每个步骤各写一遍
- uses: actions/setup-python@v5
  with: { python-version: '3.12' }
# 改之后:都去读同一个文件
- uses: actions/setup-python@v5
  with: { python-version-file: .python-version }
```

我 2026-12-05 用 `git grep` 数了改动前一个提交:11 个工作流文件里共 17 处写死的版本号。改完以后,写死的是 0 处,读文件的是 17 处,`.python-version` 改成 3.12。以后升级,只改这一个文件。

## 怎么防止有人(或 AI)写回去?

收拢只是第一步。AI 写新工作流时,最顺手的就是照着网上的例子写 `python-version: '3.12'`。光在给 AI 的项目说明里叮嘱一句不够,我在上一篇[讲 Python 编码的文章](https://myaiwebdev.com/blog/python-subprocess-utf8-windows-ai-scripts/)里已经实测过:提醒能降低出错率,只有检查能兜底。

检查本身十几行:只看这次改动过的工作流,逐行找 `python-version:` 这个键,跳过注释,找到就失败,错误信息直接写"改用 python-version-file"(已做通用化处理):

```python
KEY = re.compile(r"""(?:^|[\s{,])["']?python-version["']?\s*:""")
for i, line in enumerate(text.splitlines(), 1):
    code = "" if line.lstrip().startswith("#") else line.split(" #", 1)[0]
    if KEY.search(code):
        print(f"{path}:{i}: hard-coded python-version, use python-version-file")
```

注意两个细节:带引号的键(`"python-version":`)也要算;`python-version-file:` 不能被误伤,正则里冒号紧跟在键名后面,所以不会匹配到它。我 2026-12-05 拿它扫了 20 个工作流文件,约 0.03 秒,0 处违规;再喂一个故意写错的样例,两种写法都被拦下、注释行没被误报。

## 升版本时踩到的三个坑

**坑一:稀疏检出把文件漏了。** 有 4 个作业把代码检出到子目录,读的是 `子目录/.python-version`;其中 3 个是只拉部分文件的稀疏检出(sparse checkout),原来的路径清单里根本没有这个文件,得手动加上 `/.python-version`。不加,作业会在装 Python 这一步就失败。

**坑二:本地钩子跑在旧解释器上。** 最低版本升到 3.12 以后,负责检查语法版本的那个脚本在 3.11 上会直接拒跑(这是故意的:旧解释器判断不了新语法)。可当时云端开发容器里的 `python3` 恰好是 3.11,同时又装着 `python3.12`,于是每次推送都会失败。评审第一轮就发现了这个问题,修法是让钩子按顺序找第一个够版本的解释器:

```bash
MINOR=$(sed -n 's/^[[:space:]]*3\.\([0-9][0-9]*\).*/\1/p' .python-version | head -n 1)
PY=python3
for c in python3 python3.$MINOR python3.$((MINOR+1)) python3.$((MINOR+2)); do
  if command -v "$c" >/dev/null 2>&1 &&
     "$c" -c "import sys; sys.exit(sys.version_info[:2] < (3, $MINOR))"; then PY=$c; break; fi
done
```

一个都找不到就退回 `python3`,让检查照常拒跑并说明原因,而不是悄悄跳过。

**坑三:ast 的 feature_version 拦不住新 f-string。** 很多人用 `ast.parse(源码, feature_version=(3, 11))` 检查"这段代码 3.11 能不能跑"。我 2026-12-05 在 3.11、3.12、3.13 三个解释器上实测:`match` 语句、`type X = int` 这类新语法都能被拦下;但 3.12 才允许的 f-string 写法(花括号里再用同一种引号、或者用反斜杠),在 3.12 和 3.13 上加了 `feature_version=(3, 11)` 照样**解析通过**,只有真正的 3.11 会报错。原因是这次改动发生在分词器,而 `feature_version` 只管语法规则。所以检查里得单独补一层专门看 f-string 的规则。

## 实测数字

| 指标 | 数值 | 怎么测的 |
|---|---|---|
| 改动前写死的版本号 | 17 处 / 11 个工作流文件 | 2026-12-05,对改动前一个提交 `git grep` 计数 |
| 改动后写死 / 读文件 | 0 处 / 17 处 | 2026-12-05,对当前开发分支 `git grep` 计数 |
| 需要补路径的稀疏检出作业 | 3 个(共 4 个检出到子目录) | 2026-12-05,逐个核对工作流里的检出配置 |
| 检查扫完全部工作流 | 20 个文件约 0.03 秒,0 处违规 | 2026-12-05,Linux,Python 3.13 |
| 找解释器的那段脚本 | 约 0.02 秒 | 2026-12-05,`time` 实测 |
| feature_version=(3,11) 放过新 f-string | 3.12、3.13 放过,3.11 拒绝 | 2026-12-05,三个解释器各跑一遍 |

## 可以照做的清单

1. 在仓库根目录建 `.python-version`,只写一个版本号,比如 `3.12`。
2. 把所有 `setup-python` 步骤的 `python-version` 换成 `python-version-file: .python-version`。
3. 检出到子目录的作业,路径写成 `子目录/.python-version`;稀疏检出的,把这个文件加进清单。
4. 加一道推送前检查:改动过的工作流里出现 `python-version:` 就失败,错误信息写清修法。
5. 本地钩子别默认用 `python3`,先找够版本的解释器;找不到就明确失败。
6. 检查"老版本能不能解析"时,别只靠 `feature_version`;最可靠的是在 CI 里真的用最低版本跑一遍。

官方资料:Python 文档 [ast.parse](https://docs.python.org/3/library/ast.html#ast.parse) 说明了 `feature_version` 只是"尽力而为";[Python 3.12 新特性](https://docs.python.org/3/whatsnew/3.12.html) 介绍了新的 f-string 语法;[git sparse-checkout](https://git-scm.com/docs/git-sparse-checkout) 说明了稀疏检出的两种模式。

## 常见问题

### 为什么不用 pyproject.toml 里的 requires-python?

`requires-python` 写的是一个范围(比如 `>=3.11`),适合给安装工具看;CI 需要的是一个确定的版本。`.python-version` 只写一个版本,`setup-python`、pyenv 之类的工具都认,作为"唯一来源"更直接。

### 检查只看改动过的文件,老文件里的写死版本怎么办?

一次性全部改掉,然后检查只盯增量。这样检查跑得快,也不会因为历史遗留卡住无关的改动。如果你的团队也想把这类"只写一处 + 机器把关"的做法装进 AI 研发流程,可以看看[服务与流程](https://myaiwebdev.com/services.html)。
