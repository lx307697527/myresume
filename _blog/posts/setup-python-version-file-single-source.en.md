---
title: "setup-python python-version-file: pin Python once in CI"
description: Hard-coding python-version in every GitHub Actions setup-python step drifts. I moved 17 copies into one .python-version file and blocked new ones.
answer: Make .python-version the only place that names the version, point every setup-python step at it with python-version-file, and fail any changed workflow that hard-codes python-version. In AllyOS that turned 17 copies into 1, and the check scans 20 workflows in about 0.03 s. Watch sparse checkouts, local hooks on older interpreters, and ast feature_version missing 3.12 f-strings.
date: 2026-12-05
updated: 2026-12-05
pillar: tools
keyword: setup-python python-version-file
tags: GitHub Actions, Python, setup-python, CI, toolchain, Claude Code
source: 409bf9f896e3
---

## Background: one fact in two places will drift

[AllyOS](https://myaiwebdev.com/#allyos) is a business system I built with Claude Code. The repository carries hundreds of small Python scripts that run checks before every push and in CI. At the repo root, a `.python-version` file declares the oldest Python we support. Meanwhile, every `setup-python` step in GitHub Actions spelled out its own version.

It's like keeping 17 copies of someone's phone number. When the number changes, a few copies never get updated. Ours drifted: `.python-version` said 3.11 while CI ran 3.12. Syntax that only 3.12 understands sailed through CI, and the first person to notice was whoever cloned on a 3.11 machine and watched a script fail to parse.

So this change does exactly one thing: **name the version once**.

## How do you collapse 17 copies into one?

`actions/setup-python` accepts `python-version-file`: instead of a version, you point it at a file. The edit is mechanical (code generalized):

```yaml
# before: every step names its own version
- uses: actions/setup-python@v5
  with: { python-version: '3.12' }
# after: every step reads the same file
- uses: actions/setup-python@v5
  with: { python-version-file: .python-version }
```

On 2026-12-05 I ran `git grep` against the commit just before the change: 17 hard-coded versions across 11 workflow files. Afterwards there are 0 hard-coded versions, 17 steps read the file, and `.python-version` says 3.12. The next upgrade is a one-line edit.

## How do you stop people (and AI) from adding them back?

When an AI agent writes a new workflow, the path of least resistance is copying `python-version: '3.12'` from some example. A line in the project instructions isn't enough; I measured that in my [earlier post on Python encodings](https://myaiwebdev.com/blog/python-subprocess-utf8-windows-ai-scripts/). Reminders lower the miss rate; only a check catches the rest.

The check is a dozen lines. It reads only the workflows changed in this push, skips comments, and fails with a message that names the fix (code generalized):

```python
KEY = re.compile(r"""(?:^|[\s{,])["']?python-version["']?\s*:""")
for i, line in enumerate(text.splitlines(), 1):
    code = "" if line.lstrip().startswith("#") else line.split(" #", 1)[0]
    if KEY.search(code):
        print(f"{path}:{i}: hard-coded python-version, use python-version-file")
```

Two details matter: quoted keys count, and `python-version-file:` must not match, which holds because the colon has to follow the key directly. On 2026-12-05 it scanned 20 workflow files in about 0.03 s with zero hits, and a deliberately bad sample was caught in both YAML styles without flagging the comment line.

## Three traps when you raise the version

**Sparse checkouts drop the file.** Four jobs check out into a subdirectory and read `subdir/.python-version`. Three of those use a sparse checkout whose path list never included the file, so `/.python-version` had to be added. Without it, the job fails at the install-Python step.

**Local hooks run an older interpreter.** Once the floor became 3.12, our syntax-floor check refuses to run on 3.11, on purpose, since an older interpreter can't judge newer syntax. But the cloud dev container's `python3` was 3.11, with `python3.12` installed alongside, so every push would have failed. Review round one caught it. The fix: the hook picks the first interpreter that meets the floor.

```bash
MINOR=$(sed -n 's/^[[:space:]]*3\.\([0-9][0-9]*\).*/\1/p' .python-version | head -n 1)
PY=python3
for c in python3 python3.$MINOR python3.$((MINOR+1)) python3.$((MINOR+2)); do
  if command -v "$c" >/dev/null 2>&1 &&
     "$c" -c "import sys; sys.exit(sys.version_info[:2] < (3, $MINOR))"; then PY=$c; break; fi
done
```

If none qualifies, it falls back to `python3` so the check refuses loudly instead of being skipped.

**`ast` feature_version misses new f-strings.** A common trick is `ast.parse(src, feature_version=(3, 11))` to ask "would 3.11 accept this?" I tested it on 3.11, 3.12 and 3.13 on 2026-12-05. It rejects `match` and `type X = int` as expected, but 3.12-style f-strings (reusing the same quote inside the braces, or a backslash there) **parse fine** on 3.12 and 3.13 even with `feature_version=(3, 11)`. Only a real 3.11 rejects them. That change lives in the tokenizer, which `feature_version` doesn't cover, so our check carries a separate f-string layer.

## Measured numbers

| Metric | Value | How we measured |
|---|---|---|
| Hard-coded versions before | 17 in 11 workflow files | `git grep` on the prior commit, 2026-12-05 |
| Hard-coded / file-based after | 0 / 17 | `git grep` on the current dev branch, 2026-12-05 |
| Sparse-checkout jobs needing the path | 3 (of 4 subdirectory checkouts) | read each checkout config, 2026-12-05 |
| Check over all workflows | 20 files, ~0.03 s, 0 hits | Linux, Python 3.13, 2026-12-05 |
| Interpreter-picker snippet | ~0.02 s | `time`, 2026-12-05 |
| feature_version=(3,11) vs new f-strings | passes on 3.12 and 3.13, rejected on 3.11 | ran on all three, 2026-12-05 |

## A checklist you can copy

1. Create `.python-version` at the repo root with a single version, e.g. `3.12`.
2. Replace every `python-version` in `setup-python` with `python-version-file: .python-version`.
3. For jobs that check out into a subdirectory, use `subdir/.python-version`; add the file to sparse-checkout lists.
4. Add a pre-push check that fails on `python-version:` in changed workflows, with the fix in the message.
5. Don't assume `python3` in local hooks; find an interpreter that meets the floor, or fail clearly.
6. Don't rely on `feature_version` alone; the reliable test is running the floor version in CI.

References: Python docs for [ast.parse](https://docs.python.org/3/library/ast.html#ast.parse) call `feature_version` a "best-effort" attempt; [What's New in Python 3.12](https://docs.python.org/3/whatsnew/3.12.html) covers the new f-string grammar; [git sparse-checkout](https://git-scm.com/docs/git-sparse-checkout) explains cone and non-cone modes.

## FAQ

### Why not use requires-python in pyproject.toml?

`requires-python` is a range like `>=3.11`, meant for installers. CI needs one exact version. `.python-version` holds exactly one, and setup-python, pyenv and similar tools all read it, so it makes a cleaner single source.

### The check only looks at changed files. What about old hard-coded versions?

Fix them all once, then let the check guard new changes. It stays fast and never blocks an unrelated change over legacy lines. If you want this "name it once, let a machine enforce it" pattern in your own AI-assisted workflow, see [services](https://myaiwebdev.com/services.html).
