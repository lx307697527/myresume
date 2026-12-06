---
title: "How Long Was CI Red? Week 2 of an AI Coding Ledger"
description: Week two of running a live system with Claude Code: 447 commits, 94% AI co-authored, yet CI was red for 68 hours, up from 5. How I measured it.
answer: From Nov 29 to Dec 5, 2026, the AllyOS integration branch took 164 merged pull requests and 447 non-merge commits, 94% co-authored by Claude, and fix commits (111) outnumbered feature commits (90) for the first time. The number that matters most is red time: the branch sat in a failing state for 67.9 hours this week versus 4.9 hours last week. Only 5 of 7 daily releases shipped, and hotfixes stayed at 18.
date: 2026-12-06
updated: 2026-12-06
pillar: weekly
keyword: how to measure how long ci is red
tags: Claude Code, AI coding, engineering metrics, continuous integration, weekly report
source: 
---

## Background: why I publish these numbers

[AllyOS](https://myaiwebdev.com/#allyos) is a business system I build with Claude Code: a customer portal, a supplier portal, and internal operations tools in one repository. Every Sunday I count last week's engineering numbers straight from git and the GitHub API and write them down without spin. Only engineering counts go here, never business data.

In [last week's ledger](https://myaiwebdev.com/en/blog/claude-code-one-week-engineering-numbers/), the ugliest number was 18 hotfixes. This week I added one more metric: **how many hours the integration branch was red**. Think of the integration branch as the final assembly line where every part (code change) lands first. "Red" means the quality light on that line is on. While it stays on, everyone downstream either stops or pretends not to see it and keeps building.

Windows: commit counts use Beijing time, Nov 29, 2026 00:00 to Dec 6 00:00. Red time uses a UTC calendar week, Monday Nov 30 00:00 through Dec 6 01:55. Everything was measured on 2026-12-06.

## How much of the code did AI write?

**419 of 447 non-merge commits carry a Claude co-author trailer: 94%, the same as last week.** The branch took 164 merged pull requests, four more than last week. The net change touched 2,729 files: +157,385 and −22,400 lines.

Daily commits were 53, 49, 61, 61, 73, 62, and 88. Unlike last week, no day dropped into the twenties. Saturday was the busiest at 88; I did not investigate why, so I won't guess.

## Why did fixes overtake features?

**Because a lot of this week went into keeping the pipeline itself from breaking.** By Conventional Commits prefix: docs 132, fix 111, feat 90, test 53, chore 19, refactor 18, audit 15, ci 5, perf 4.

Test commits led last week with 90. This week they fell to 53 and fixes climbed to second. Counting by commit scope, 24 of the 111 fixes repaired the pipeline rather than a product feature: CI, check scripts, and dependencies. Think dependency installs that stalled, a whole-repo lint run that ran out of memory, two guard self-tests that broke each other, and a baseline that expired with the calendar month. 259 test files were added, and the total went from 5,064 to 5,321. I counted files named `.test.`, `.spec.`, or `_test.`, or living in a test directory. That rule differs slightly from last week's, so compare growth within this week only.

## The branch was red for 68 hours. How?

**Red time went from 4.9 hours last week to 67.9 hours, about 47% of the elapsed week.** The method is simple. Read the test result of every push to the integration branch in time order, treat the newest completed result as the current state, and add up the red stretches. 147 runs completed this week and 59 were red. Last week only 11 of 146 were red.

A red light by itself is not the danger. Merging while it is red is. At AI speed, dozens of pull requests land every day. If nobody fixes the line right away, every later pull request sees the same red light and decides "I didn't break this." That call is usually right, and that is exactly how a red light becomes normal for everyone. Environment drift, like the kind I described in [pinning Python once in CI](https://myaiwebdev.com/en/blog/setup-python-version-file-single-source/), was one of this week's repeat causes.

My first response is to make red hours a number I look at every week instead of a vague feeling that CI is flaky lately. You fix what you can see.

## 131 guards, but how many block a merge?

**Only 73 of 131 check scripts turn a pull request red before it merges.** A guard is an automated check script, a security guard at the door. This week I sorted every guard by where it actually stands watch:

- 73 run on pull requests into the integration branch and block the merge
- 37 run only in the developer's local pre-push hook, which a single skip flag bypasses
- 9 run only after merge or on a schedule, when the problem is already in
- 1 runs only at the daily release step
- 11 are not called from anywhere directly (3 of them are imported by other guards as libraries)

Guards grew from 125 to 131 this week. The sorting is the reminder: **the number of guards is not the thickness of the defense**. The 37 local-only checks are the easiest to skip when both AI agents and people are busy. The 11 uncalled ones should be wired in or deleted.

## 23 production deploys, but only 5 scheduled releases

**The daily release shipped on 5 of 7 days, and hotfixes held at 18, the same as last week.** On one missing day, 3 smoke checks failed before release, so the process cut nothing, as designed, and one manual retry failed too. On the other day the release was cut but, as of Dec 6, still had not merged to production.

Refusing to ship on a failed smoke check is the process working. Next to 68 red hours, though, it says the trouble is upstream. Of the 18 hotfixes, only 4 had an incident record ID in the branch name, so most hotfixes skipped writing a record first. Last week I promised to classify every hotfix. This count is as far as I got; the classification continues next week.

## Measured numbers

| Metric | Value | How it was measured |
|---|---|---|
| Merged pull requests | 164 | 2026-12-06, `git log --first-parent` count |
| Fixes that repaired the pipeline | 24 of 111 | 2026-12-06, counted by commit scope (CI, scripts, deps, etc.) |
| Non-merge commits / AI co-authored | 447 / 419 (94%) | 2026-12-06, co-author trailer checked per commit |
| Net change | 2,729 files, +157,385 / −22,400 lines | 2026-12-06, `git diff --shortstat`, start vs. end of week |
| Test files added / total | 259 / 5,064 → 5,321 | 2026-12-06, by file-name suffix and test directory |
| Check scripts (guards) | 125 → 131 | 2026-12-06, counted at start and end of week |
| Guards blocking merge / local-only / uncalled | 73 / 37 / 11 | 2026-12-06, scan of CI config and the pre-push hook |
| Integration branch red time | 67.9 h (last week 4.9 h) | 2026-12-06, 147 test results read from the GitHub Actions API |
| New incident records / spec folders / migrations | 37 / 54 / 57 | 2026-12-06, `git diff --diff-filter=A` and folder counts |
| Production deploys | 23 (5 scheduled + 18 hotfixes) | 2026-12-06, main-branch merges by type |

## A checklist you can copy

1. Compute red hours for your integration branch: read each push's test conclusion in time order, treat the newest completed result as current, and sum the red stretches.
2. Track runs and red runs too, so you can tell "red for a long time" from "red over and over."
3. Tag every check script by where it runs: before merge, local only, after merge, or nowhere. Review the split weekly.
4. Move local-only checks into pre-merge CI first; wire in or delete checks nothing calls.
5. Split production deploys into scheduled and hotfix, then count how many hotfixes had an incident record first.
6. Write your counting rules (time zone, window, file patterns) into the report, and say so when they change.

Official references: the [git log documentation](https://git-scm.com/docs/git-log) covers `--first-parent`, `--since`, and related flags, and the [Claude Code documentation](https://code.claude.com/docs/en/overview) covers the basics of AI-assisted development.

## FAQ

### How do you measure red time without blaming people?

Use the newest completed result. After a red push, the red stretch ends as soon as the next run goes green. That measures how long the line was broken, not who broke it. Time with a run still in progress counts as unknown; this week that was 0 hours.

### Do more guards mean more safety?

Not necessarily. Of this week's 131 guards, 37 run only locally and 11 are called by nothing, so they feel safer than they are. If you want a measurable AI development process for your own team, see [services and process](https://myaiwebdev.com/services.html).
