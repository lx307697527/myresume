# myresume · 晨星·路西法个人简历网站

**在线地址:https://myaiwebdev.com**(品牌域名,唯一权威地址)· [GitHub Pages 镜像](https://lx307697527.github.io/myresume/)

纯静态简历网站,无框架、无构建依赖,开箱即用。
首页 v6(2026-12-02)短而清楚:八个区块,桌面约 9 屏、手机约 11 屏;**短片放在第二屏**,导航第一项就是「短片」。

## ✨ 设计原则(v6 · 短首页 · 短片前置)

首页仍然围绕一个比方讲:**AllyNutra 是一家营养品代工厂,原料进去、按工序、过质检,胶囊出来;我给它的软件也建了一座工厂
(claude-dev-harness),需求进去、按规格、按工序、过质检,上线的代码出来。** 这座工厂现在单独出售。

首页八个区块:开场 → **01 短片** → 02 代码工厂(问题 + 七层 + 七道工序)→ 03 案例与项目 → 04 买工厂 → 05 经历 → 06 笔记(+ 博客最新)→ 07 合作与联系 → 问答。
三条路径分流:

- **求职路径(HR / 技术负责人)**:「代码工厂」「案例与项目」两节;三张案例卡链到案例集 `cases/`,下面一排是更早的项目(TeacherCopilot / 霸王茶姬 / Dell EMC)。
- **买工厂路径(有研发团队的公司)**:首页「买工厂」节 + 服务页 `services.html#factory`,三种买法:工厂授权 / 装机交付 / 驻厂改进。
- **获客路径(中小企业老板)**:先看短片,再去服务页 `services.html`,用非技术语言写清接什么、怎么交付、怎么计费。

### 为什么从 v5 改到 v6

v5 是照搬 AllyOS 官网的滚动叙事:五个被"钉住"的章节加起来要滚 2,380vh,桌面整页约 35 屏、手机约 25 屏,
短片卡片排在第 28 屏的「08 · 笔记」里,几乎没人找得到。v6 去掉钉住和回放,把同样的内容压成卡片和网格。

### 首页 v6 的约定(`css/home.css`、`js/home.js` 顶部也写着)

- **不钉住、不回放**;只有一个滚动监听(rAF 合并),只更新顶部阅读进度条;当前区块高亮用 IntersectionObserver
- **短片区(`#films`)点封面在原地播放**,同一时间只播一部;没有 JS 时封面就是指向短片页的链接
- **手机(≤ 760px)上**,短片、七层厂房、项目小卡、三种买法改成横向滑动的一排,不把页面拉长
- 动效只剩标题入场、终端回放、数字累加;系统开了"减少动态效果"全部关掉
- **零框架**,系统字体,无网络字体;颜色纪律不变:强调靠实心近黑,不靠色相;点击区域 ≥ 44px;390px 宽无横向滚动
- 旧链接里的锚点都还在:`#problem` `#pipeline` `#guards` 落在「代码工厂」节,`#work` `#cooperation` 落在「合作与联系」节

服务页、笔记、博客、短片页仍然用 `css/style.css` + `js/main.js`,那边的约定不变(原生滚动、只有入场淡入)。

### 加新一集短片时,首页要改的两处

1. `index.html` 的 `#films`:在 `.film-row` 最前面加一张 `.film` 卡片(封面用 `poster.jpg`,`data-video` 指向 mp4),
   把「最新」标签从上一集挪过来;卡片超过 3 张时把最旧的一张删掉(它仍在 `films/` 列表里)。
2. `films/index.html`:在 `.ep-list` 最前面加一项,同样挪「最新」标签,改「共 N 集」和「最近更新」,JSON-LD 的 `ItemList` 加一条。

### 数字口径(2026-11-28 在 AllyOS `develop` 分支实测)

| 数字 | 口径 |
|---|---|
| 连续运行天数 | 2026-07-18 起,页面每天自动计算(`data-days`) |
| 1,280 个需求 | 已分配到的最大 FEAT 编号 |
| 118 道守卫 | `scripts/check_*.py` 个数;133 = 守卫自测文件个数 |
| 1,630 次迁移 / 1,348 个数据库测试 | `supabase/migrations/*.sql` / `supabase/tests/**/*.sql` 个数 |
| 1,057 份事故记录 → 19 条规则 | `ops/incidents/BUG-*` / `ops/rules/RULE-*` 个数 |
| 25 个模块 / 89 个边缘函数 / 7 个子 Agent / 14 个技能 | 根地图模块表行数 / `supabase/functions` 目录数 / `.claude/agents` / `.claude/skills` |

改数字时 `index.html`(正文 + JSON-LD)、`services.html`、`llms.txt`、案例页(`cases/`,先改 `cases/README.md` 的指标卡数字表)几处一起改。

交付前自检:桌面浅色 / 深色、手机 390px 截图无溢出;控制台无报错。v6 上线后需要重新跑一次 Lighthouse 移动端
(v4 在 2026-11-13 实测为 性能 99 / 无障碍 100 / 最佳实践 100 / SEO 100,LCP 1.8s)。

## 📂 案例集 `cases/`(2026-12-03)

三个真实交付做成可核实的案例页:`/cases/`(列表)、`/cases/ontology-data-agent/`(BrandPal 本体问数 Agent)、
`/cases/allyos/`、`/cases/ai-native-delivery/`。每页固定六个区块(一句话摘要 / 背景与问题 / 我做了什么 / 结果与证据 /
可验证性 / 与服务的关系)+ 证据等级标签 + 3–5 个带口径的指标卡;首页「03」节放三张卡,导航「案例」进入。

- 规矩、指标卡数字表、待确认清单、分享图重出方法、回滚方式:[`cases/README.md`](cases/README.md)
- 上线前:`python3 scripts/check_cases.py`(残留 `[[待确认]]`、营销腔用词、缺区块、数字和表对不上,任何一条都不过)

## 🎬 AllyOS 短片(Remotion)

短片源码在 `video/`(React + Remotion),渲染产物提交在 `assets/`,网站本身仍是**零构建**的静态页:

```bash
cd video
npm install
npm run studio     # 浏览器里逐帧预览、调动画
npm run render     # 输出 assets/allyos-film.mp4、assets/allyos-poster.jpg、og-image.png
```

- 片中所有数字集中在 `video/src/data.ts`(2026-11-13 AllyOS 仓库实测),改完重新 render 即可
- 首页不内嵌这部 AllyOS 短片(数字还是 2026-11-13 快照);`assets/` 里的成片和海报保留,更新 `data.ts` 重新 render 后可以再放回首页
- 分享卡片 `og-image.png` 由同一工程的 `OgCard` 静帧生成,视觉语言与短片一致
- 渲染时优先用本机 Chromium(`REMOTION_BROWSER` 环境变量可指定),没有则由 Remotion 自动下载

## 🌙 《夜班》抖音短片(Canvas + 代码合成配乐)

60 秒竖屏短片,页面 [`night-shift/`](night-shift/)(https://myaiwebdev.com/night-shift/),首页「01 · 短片」和短片列表页 [`films/`](films/) 都能直接播放。
周日凌晨 3:23 车间熄灯,一条生产线还在给胶囊盖章,胶囊裂开:它生产的不是胶囊,是软件。

- **一个目录装全部**:页面、网页版成片、抖音封面、海报 / 缩略图 / 分享卡、原创配乐、脚本与分镜(`night-shift/README.md`)、
  抖音发布文案(`night-shift/douyin-post.md`)、源码(`night-shift/src/`)
- **没有剪辑软件和素材库**:画面是 `src/film.js` 逐帧画在 Canvas 上,配乐是 `src/music.py` 用 numpy / scipy 合成;
  `bash night-shift/src/build.sh` 一条命令重出(要 Node、Python、ffmpeg)
- **数字口径**:片中数字 2026-11-30 实测,口径写在 `night-shift/README.md`;故障记录(1,052,按不重复编号)和规则(18,只算带编号的)
  与首页口径不同,两处都写明了原因
- 抖音用的高码率母版(约 110MB)超过 GitHub 单文件上限,不进仓库,由 `build.sh` 重出

## 🧊 Cap 立体版

页面 [`films/cap/`](films/cap/)(https://myaiwebdev.com/films/cap/):照官网吉祥物 Cap 的原图逐像素量出比例,用 three.js 重建的可动三维模型。
手脚、眼睛、嘴都能单独动,七个动作(待机、招手、走路、跳、思考、抱歉、跳舞),眼睛跟着鼠标,点一下会缩一下;带一个和原图叠着比的滑块。

- 做法、量出来的尺寸和品牌规则的关系在 `films/cap/README.md`;片子里用不用它待拍板(`films/README.md` 第 6 题)
- 同一个模型的英文版放在公司仓库 `docs/design/cap-3d/`

## 🎬 《发车》AI 工厂第 5 集

60 秒竖屏短片,页面 [`films/train/`](films/train/)(https://myaiwebdev.com/films/train/),首页「01 · 短片」和短片列表页 [`films/`](films/) 都能直接播放。
老板问「昨天好好的,今天怎么坏了?」,改完就上线,出了事说不清是哪一次;AI 工厂 66 天 2,044 张改动坐的是 47 趟车,每趟带一张货单。
每天 13:13 定格、机器验货(今天 11 道全过)、车上每一张都能叫停,出了事按车次找。金句:上线,不是随手一推,是一趟有货单的车。

- 由每日定时任务无人值守做完并合并;替业主做的决定写在 `films/train/README.md`「本集决定」一节,待复核
- 脚本、分镜、数字口径在 `films/train/README.md`;抖音文案在 `films/train/douyin-post.md`;`bash films/train/src/build.sh` 一条命令重出
- 抖音母版(约 183MB)不进仓库,由 `build.sh` 重出

## 🎬 《立规矩》AI 工厂第 4 集

60 秒竖屏短片,页面 [`films/rule/`](films/rule/)(https://myaiwebdev.com/films/rule/),首页「01 · 短片」和短片列表页 [`films/`](films/) 都能直接播放。
老板问「这个错,上回不是改了?」,员工答「下次一定注意」;1,075 张事故单里 428 张和更早的一张是同一个根:不是新错,是旧错重犯。
修好一处,不等于堵住这个坑;错两次就立规矩,再交给推送前的自动检查(真实例子:从老板提出来到规矩加检查上线,39 分钟)。

- 由每日定时任务无人值守做完并合并;替业主做的决定写在 `films/rule/README.md`「本集决定」一节,待复核
- 脚本、分镜、数字口径在 `films/rule/README.md`;抖音文案在 `films/rule/douyin-post.md`;`bash films/rule/src/build.sh` 一条命令重出
- 抖音母版(约 179MB)不进仓库,由 `build.sh` 重出

## 🎬 《质检门》AI 工厂第 3 集

60 秒竖屏短片,页面 [`films/gate/`](films/gate/)(https://myaiwebdev.com/films/gate/),首页「01 · 短片」和短片列表页 [`films/`](films/) 都能直接播放。
员工说「改好了,没问题」,第二天报价列表的合计大面积显示 0:一页 200 张报价,145 张读成 0,页面不报错、不转圈。
看起来没问题,才是最大的问题;出厂前的质检门只要证据,拦下就说清理由:哪条规矩、缺什么、怎么修。

- 由每日定时任务无人值守做完并合并;替业主做的决定写在 `films/gate/README.md`「本集决定」一节,待复核
- 脚本、分镜、数字口径在 `films/gate/README.md`;抖音文案在 `films/gate/douyin-post.md`;`bash films/gate/src/build.sh` 一条命令重出
- 抖音母版(约 175MB)不进仓库,由 `build.sh` 重出

## 🎬 《接单员》AI 工厂第 2 集

60 秒竖屏短片,页面 [`films/intake/`](films/intake/)(https://myaiwebdev.com/films/intake/),首页「01 · 短片」和短片列表页 [`films/`](films/) 都能直接播放。
老板说一句「做个报价功能」,员工回「好的老板」,三天后返工;翻了 210 张返工单,改主意的只有 2 张:不是你变卦,是没人问你。
第一个 AI 工位只做一件事:问。

- 这一集起改用公司官网品牌色(墨蓝 + 金),主角是官网吉祥物 Cap(原图,已授权)
- 脚本、分镜、数字口径在 `films/intake/README.md`;抖音文案在 `films/intake/douyin-post.md`;`bash films/intake/src/build.sh` 一条命令重出
- 抖音母版(约 170MB)不进仓库,由 `build.sh` 重出

### 系列方案与工作流

- [`films/README.md`](films/README.md):把《夜班》做成能持续出片的「AI 工厂」系列。里面有业主要求原话、选题池、待做清单、待拍板问题,
  以及**胶囊改用公司官网和 Capsule 助手的样式**(吉祥物 Cap + 官网品牌色)的规范
- [`films/WORKFLOW.md`](films/WORKFLOW.md):做《夜班》实际走过的十步流程(立意 → 量数字 → 分镜 → 画面 → 配乐 → 合成 → 自检 → 交付 → 上网站 → 合并验收),
  附检查项和踩过的坑
- `.claude/skills/ai-short-film/`:Claude Code 技能入口,说「做下一集短片」时自动加载上面两份文档

## 📝 博客(每日一篇,中英双版)

每天从 AllyOS 的一个真实问题出发写一篇,讲清问题、解法和实测数字。规则全部写在
[`_blog/EDITORIAL.md`](_blog/EDITORIAL.md)(定时任务每次运行前先读它;改策略只改这份文件)。

```bash
python3 scripts/blog.py new <英文短链> --pillar incident   # 生成中英两份骨架
python3 scripts/blog.py build                             # 源稿 → 文章页、博客首页、RSS、sitemap、llms.txt、首页"最新文章"
python3 scripts/blog.py check --strict --denylist <私有词表> # 质量门槛 + 信息安全红线 + 产物同步,不过就不发
python3 scripts/test_blog.py                              # 证明红线规则真的会拦
```

- **网站仍是零构建**:脚本只在写文章时运行,产物提交进仓库,和 `video/` 渲染短片同一个思路;脚本只用 Python 标准库。
- **源稿在 `_blog/`**:下划线开头,GitHub Pages 不会发布它,避免重复页面。
- **信息安全**:公开仓库里只放"形状类"规则(邮箱、金额、密钥、内部编号、内部路径……);客户 / 供应商 / 真名等具体词条
  只在运行时通过 `--denylist` 或环境变量 `BLOG_DENYLIST` 传入,**绝不提交**。`--strict` 模式下没有词表直接失败。
- **GitHub Action**(`.github/workflows/blog.yml`):PR 与 main 上跑检查;合并进 main 后等线上部署完成,再用
  IndexNow 通知 Bing(ChatGPT 搜索很大程度依赖 Bing 索引)。密钥文件是根目录的 `2d090988…txt`(按协议必须公开)。
- **每篇的 SEO / GEO**:问题式标题 + 一句话答案置顶;`BlogPosting`(作者指向首页 `#person` 实体)+ 面包屑 + `FAQPage`
  结构化数据;中英互为 `hreflang`;sitemap 带多语言互链;RSS;`llms.txt` 自动追加最新文章清单。

## 📁 目录结构

```
├── index.html      # 首页(求职路径:6 秒测试 + 深度工程证据,个人信息都在这里改,✏️ 注释标记了可编辑处)
├── services.html   # 服务与流程页(获客路径:接什么 / 怎么交付 / 怎么计费,老板向非技术语言)
├── cases/          # 案例集:列表页 + 三个案例详情页 + 分享图;规矩、数字表、待确认清单在 cases/README.md,上线前跑 scripts/check_cases.py
├── blog/  en/blog/ # 博客产物(scripts/blog.py 生成,勿手改):中文 / 英文文章页、列表页、RSS
├── _blog/          # 博客源稿(posts/*.zh.md + *.en.md)、编辑手册 EDITORIAL.md、外链白名单
├── scripts/        # blog.py(生成 + 检查,零依赖)与 test_blog.py(自测)
├── assets/         # Remotion 渲染产物:allyos-film.mp4 + allyos-poster.jpg
├── video/          # 短片源码(Remotion 工程,不参与网站运行)
├── night-shift/    # 《夜班》短片页 + 成片 / 封面 / 配乐 / 脚本 / 发布文案;src/ 是逐帧渲染与配乐合成源码
├── films/          # 短片列表页 index.html(每集一个播放器);短片系列方案(README.md)与工作流(WORKFLOW.md);每集一个目录,第 2 集起在 films/<片名>/;.claude/skills/ai-short-film 是 AI 入口
├── css/style.css   # 样式(主题色在 :root 与 html[data-theme="light"] 变量中)
├── js/main.js      # 交互脚本(约 5KB,零依赖,无 scroll 监听)
├── robots.txt      # 爬虫规则(已明确放行 GPTBot / ClaudeBot / PerplexityBot 等 AI 爬虫)
├── sitemap.xml     # 站点地图(首页 + services.html + 博客,博客部分由 scripts/blog.py 生成)
├── llms.txt        # 面向大语言引擎的站点摘要(GEO,含服务页事实清单)
├── og-image.png    # 社交分享卡片图(1200×630)
└── favicon.svg     # 网站图标
```

## 🔍 SEO / GEO 说明

**SEO(面向 Google / Bing / 百度等搜索引擎)**

- `title` / `description` / `keywords` / `canonical` / `robots` meta 完整
- Open Graph + Twitter Card:分享到微信 / Telegram / X 等平台会显示 `og-image.png` 卡片
- JSON-LD 结构化数据:`Person`(实体档案 + sameAs)、`WebSite`、`FAQPage`(与页面可见 FAQ 内容一致)、`HowTo`(七步流水线)、`SoftwareApplication`(AllyOS / TeacherCopilot)、`ProfessionalService`(服务页)
- 域名统一:canonical、`sitemap.xml`、`robots.txt`、`llms.txt`、og:image 全部指向品牌域名 **https://myaiwebdev.com**;GitHub Pages 镜像的 canonical 跨域指回品牌域名,消除信号分裂
- 地理 meta(`geo.region CN-51`、`geo.placename 成都`)与语义化 HTML(单一 h1、层级化 h2/h3)
- 静态直出内容:全部正文都在 HTML 里,不依赖 JS 渲染,爬虫可完整抓取

**GEO(面向 ChatGPT / Perplexity / AI 搜索等生成式引擎)**

- `robots.txt` 明确放行 GPTBot、OAI-SearchBot、ChatGPT-User、ClaudeBot、anthropic-ai、PerplexityBot、Google-Extended、Applebot-Extended
- `llms.txt`:站点级机器可读摘要(行业新标准),把"是谁 / 技术栈 / 项目 / 关键数字"写成事实清单
- FAQ 问答区块:AI 引擎最偏好引用的事实型问答(`是谁 / 技术栈 / TeacherCopilot 是什么 / 成果 / 联系方式`),带数字证据
- JSON-LD 实体数据 + `sameAs` 关联 GitHub 与产品站,帮助 AI 引擎做实体消歧("晨星·路西法 = 这个 GitHub 账号 = TeacherCopilot 作者")

**域名与收录入口(2026-11-16 域名统一已完成,以下需你的账号手动执行)**

1. [Google Search Console](https://search.google.com/search-console) 添加 `https://myaiwebdev.com` 资源并提交 `sitemap.xml`
2. [Bing Webmaster Tools](https://www.bing.com/webmasters) 同步提交(GPT 检索来源)
3. [百度搜索资源平台](https://ziyuan.baidu.com) 用"HTML 标签"验证品牌域名(占位注释已备在 `index.html` head 里)

**站外引用清单(P2:让品牌域名被外部语境"提起"——SEO 反链 + GEO 实体锚点)**

按优先级从高到低,每处引用 `https://myaiwebdev.com`:

1. **GitHub Profile README**(建 `lx307697527/lx307697527` 仓库):github.com 权重高,是"晨星·路西法 = 这个 GitHub 账号"实体消歧的第一锚点
2. **GitHub 各仓库**:TeacherCopilot 等产品仓库的 README、About 描述、Topics 链回品牌域名
3. **TeacherCopilot 产品站**(teachercopilot.pages.dev):页脚 / 关于页互链,自有站点形成引用网络
4. **知乎**:个人简介 + 围绕"AI 写代码如何把关"写深度回答与专栏(中文 AI 引擎引用率最高的来源)
5. **掘金 / CSDN / V2EX / SegmentFault**:技术长文 + 个人主页资料页
6. **LinkedIn / 脉脉**:职业档案的"网站"字段
7. **Stack Overflow**:profile About me + 高质量技术回答
8. **日常触点**:邮件签名、X / 即刻等社交简介、协作文档署名

## ✏️ 常用自定义

1. **个人信息 / 经历 / 项目**:编辑 `index.html`,所有可改位置都有 `<!-- ✏️ -->` 注释。
2. **主题配色**:编辑 `css/style.css` 顶部 `:root`(冷白浅色)与 `html[data-theme="dark"]`(冷炭深色)中的 `--accent`(强调色)/ `--ink`(墨色)/ `--paper`(底色)变量。
3. **联系方式**:搜索 `307697527@qq.com` 与 `github.com/lx307697527` 全局替换。

## 🚀 本地预览

直接双击 `index.html` 即可打开;或启动一个本地服务:

```bash
python3 -m http.server 8080
# 浏览器访问 http://localhost:8080
```

## 🌍 部署到 GitHub Pages

1. 把代码推送到仓库 `main` 分支:

   ```bash
   git add .
   git commit -m "feat: 重新设计的个人简历网站"
   git push origin main
   ```

2. 打开仓库 **Settings → Pages**,Source 选择 `main` 分支 `/ (root)`,保存。
3. 稍等片刻,GitHub Pages 镜像在 `https://lx307697527.github.io/myresume/`;品牌域名 **https://myaiwebdev.com**(Vercel)随后自动部署。两个地址服务同一份内容,品牌域名是唯一权威地址——所有 canonical / sitemap / llms.txt 都指向它。

## 📄 License

Apache-2.0(见 [LICENSE](LICENSE))
Wed Dec  2 17:04:37 CST 2026
