---
name: ai-short-film
description: Make the next episode of the owner's AI creative short-film series (竖屏抖音短片, "AI 工厂" series, first episode 《夜班》), re-skin a film in the company brand style (Cap the capsule mascot), or publish a film to this site. Use when the user asks for a 短片 / 短视频 / 抖音视频 / AI 创意短片 / 下一集, mentions 夜班, Cap or Capsule 助手 styling for a film, or wants the film series plan or workflow.
---

# AI 创意短片

这个技能只是入口，内容不在这里重复：

1. **先读 [`films/README.md`](../../../films/README.md)。**里面有业主的要求原话、系列定位、选题池、品牌化规范（Cap 和官网品牌色）、
   待做清单和待拍板问题。顶部的「状态」写着暂不实施时，只有在用户明确要求动手时才开始做。
2. **再按 [`films/WORKFLOW.md`](../../../films/WORKFLOW.md) 一步步做。**十步，每步都有检查项和已经踩过的坑。
3. 第一部《夜班》的源码在 [`night-shift/src/`](../../../night-shift/src/)。在公共工具包 `films/kit/` 拆出来之前，以它为起点。

## 必须守住的

- 标着 **【拍板】** 的环节停下来，用 AskUserQuestion 问，推荐选项放第一个：选题和概念、分镜、配乐试听、是否合并。
- 片子里的每个数字当天实测、写明口径；说不准的话不说。
- 信息安全红线和博客相同（`scripts/blog.py` 里的正则）：不出现客户、价格、人名、邮箱、内部链接、真实库表名和函数名。
- 吉祥物已获业主授权（2026-11-30），可以用在个人抖音和个人网站上。用法守方案里的品牌规则：用官网原图、不重画，不打碎 Cap，动作只用五种情绪。
- 抖音母版超过 100MB，不进仓库；网页版约 14MB 进仓库。
- 人说「合并」才合并。合并后在正式站点实际播放一次，验收通过才算完成。
