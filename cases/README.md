# 案例集 `cases/`

三个交付案例 + 一个列表页。网站定位是"中小企业 AI 落地服务者 / AI 原生交付",这一组页面的任务只有一个:**让人能核实**。
所以规矩比文案重要:数字必须有口径和日期,不能公开的写"可口头介绍",没定下来的用 `[[待确认: …]]` 标出,定下来之前不上线。

| 页面 | 地址 | 证据等级 |
|---|---|---|
| 列表页 | `/cases/` | —(底部 `#levels` 解释三档) |
| 案例 01 · BrandPal 本体问数 Agent | `/cases/ontology-data-agent/` | ● 可公开验证(BrandPal OS 产品页) |
| 案例 02 · AllyOS | `/cases/allyos/` | ● 可公开验证(可预约演示) |
| 案例 03 · AI 原生交付工作流 | `/cases/ai-native-delivery/` | ● 可公开验证(可预约演示) |

链接里不放客户名(案例 01 用 `ontology-data-agent`),以后改成匿名也不用换地址。

## 每个案例页的固定结构

和笔记页同一套样式(`css/style.css` + `js/main.js`),从上到下:

1. 面包屑 → 小标题(案例编号 · 行业 · 客户 · 时间)→ H1
2. **A 一句话摘要** `#summary`(≤ 40 字:为谁、解决了什么、结果是什么)
3. **证据等级标签** `.evidence`(两档,靠 ● ○ 区分,不靠颜色;2026-12-03 业主删去"◐ 客户保密"一档),点了跳到列表页 `#levels`
4. **指标卡** `dl.metrics`:3–5 个数字,每个下面 `.src` 写口径与日期
5. **B 背景与问题** `#background` · **C 我做了什么** `#approach` · **D 结果与证据** `#results`
6. **E 可验证性** `#verify`(`dl.verify`:可公开 / 可演示 / 受保密限制 / 可提供 reference)
7. **F 和我现在的服务有什么关系** `#service` + `.post-cta`(不做按钮墙)
8. 作者卡 → 上一个 / 下一个案例

新增的样式只有 `.evidence` `.metrics` `.verify` `.case-card` `.case-pager` `.tbd`,写在 `css/style.css` 末尾「案例集」一节;
首页卡片的几条在 `css/home.css`「03 案例卡」。没有新增 JS,天数沿用 `data-days`。

## 文案规矩

- 工程化、具体、克制。不用"行业领先 / 颠覆 / 首创 / 赋能"这类词(完整词表在 `scripts/check_cases.py` 的 `BANNED`)。
- 不编客户名、数字、时间、奖项。只用两种来源:仓库实测(写清怎么数的)和交付给客户的文档。
- 不确定能不能公开的,写成 `<mark class="tbd">[[待确认: 具体内容]]</mark>`,并加进下面的清单。
- 博客的信息安全红线(`_blog/EDITORIAL.md` §6)仍然管博客;案例 01 写出 BrandPal 是业主依据合同约定的例外,只在案例页。

## 指标卡数字(改数字先改这张表)

`scripts/check_cases.py` 会核对:每个详情页指标卡上的数字,必须出现在本表同一个案例的行里。

<!-- facts:start -->
| 案例 | 数字 | 口径 |
|---|---|---|
| ontology-data-agent | 约 6.79 亿 | 方案盘点时客户 MongoDB 文档数(约 2TB 逻辑数据);来源:交付的架构说明 v1.0,2026-08-20 |
| ontology-data-agent | 约 1.75 亿 | 方案盘点时客户 Elasticsearch 文档数;来源同上 |
| ontology-data-agent | 9 + 11 | 本体设计方案里业务图的节点类型数(商品、品牌、类目、达人、视频、店铺、受众、内容风格、市场)+ 关系类型数 |
| ontology-data-agent | 6 步 | 问数管道步骤数;来源:交付的技术说明,2026-07-14 |
| ontology-data-agent | 约 100 条 | 算法清单"合计约 100 条算法";来源:交付的算法清单,2026-07-09 |
| allyos | 138 天 | 2026-07-18 起,页面 `data-days` 每天自动计算(表里按 2026-12-03 的值登记) |
| allyos | 约 300 万行 | 2026-12-03 AllyOS 仓库 ts/tsx/sql/py/js/mjs/sh 文件总行数 3,025,392,含测试、迁移、自动生成文件 |
| allyos | 1,280 | 已分配的最大需求编号,2026-11-28(与首页同一快照) |
| allyos | 118 | 守卫脚本个数,2026-11-28 |
| allyos | 1,630 | 迁移文件个数,2026-11-28 |
| ai-native-delivery | 7 道 | 七道工序:需求 → 追问 → 规格 → 实现 → 守卫 → 集成 → 上线 |
| ai-native-delivery | 118 道 | 同 allyos 的 118;自测 133 个 |
| ai-native-delivery | 1,057 → 19 | 事故记录文件数 → 规则文件数,2026-11-28 |
| ai-native-delivery | 39 分钟 | 《立规矩》片中真实例子,口径见 `films/rule/README.md` |
<!-- facts:end -->

AllyOS 的数字和首页、服务页、`llms.txt` 是同一个 2026-11-28 快照;以后更新时按根 README「数字口径」一节,几处一起改,再改这张表。

## 待确认清单(上线前必须清零)

`python3 scripts/check_cases.py`(严格模式)会列出页面里每一处 `[[待确认]]` 的位置。**截至 2026-12-03 已清零。**
以后新增不确定的信息,照旧用 `<mark class="tbd">[[待确认: …]]</mark>` 标出并在这里登记。

业主确认记录(2026-12-03):

- BrandPal:官网 `https://www.brandpal.ai/` 可外链;系统已上线,即 BrandPal OS 的数据分析智能体(`https://www.brandpal.ai/os`);
  BrandPal OS 的整体流程与官网客户案例的链条来自本方案,官网客户案例基于这套系统(页面标为自述,客户增长结果不算本案例成绩);
  项目时间 2026-07 至今;客户数据规模可公开;BrandPal 方可作 reference(合同约定);上线效果好于原始方案的六项目标(自述)。
- AllyOS:不写角色,全站仍用"AI 研发系统架构师";"3 个月约 300 万行"按建仓日 2026-07-17 起算,口径为前 3 个月全部文件累计新增
  3,236,687 行(`git log --no-merges --numstat` 截至 2026-10-17 的提交 8d1c7bb);同日代码文件现存 1,830,297 行;
  可预约屏幕共享演示;AllyNutra 方可作 reference。
- claude-dev-harness:也装在 TeacherCopilot,这套做法是从 TeacherCopilot 带进 AllyOS 的。
- 按公开来源处理(业主可推翻):不写"硅谷",按 BrandPal 官网写总部在加州 Glendale;引用斯坦福商学院教学案例公开页。
- 证据等级按列表页 `#levels` 的定义:02 / 03 可预约演示 → ●;01 原为 ○,业主 2026-12-03 要求改为 ●:BrandPal OS 产品页公开可查,整体流程来自本方案(BrandPal 方可核实)。

## 分享图(OG)

`cases/src/og.html` 是 1200×630 的卡片模板,`cases/src/render-og.mjs` 用本机的 Playwright 截图,产物 `cases/og.png` 与
`cases/<slug>/og.png` 提交进仓库(和短片一样:脚本只在出图时跑,网站本身零构建)。改了标题或数字后:

```bash
node cases/src/render-og.mjs
```

## 检查与回滚

```bash
python3 scripts/check_cases.py                  # 上线前:严格模式,有 [[待确认]] 就失败
python3 scripts/check_cases.py --allow-pending  # 写草稿时
```

回滚:这一组改动在一个 PR 里,revert 该 PR 的合并提交即可。新增内容都在 `cases/`;其余改动是首页「03」节与导航、
子页导航的「证据 → 案例」、`scripts/blog.py` 的导航模板(revert 后再跑一次 `python3 scripts/blog.py build`)、
`sitemap.xml`、`llms.txt`、README。Vercel 也可以直接回到上一次部署。
