---
status: done
slug: id-allocation
created: 2026-11-30
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
card: I-08
---

# Plan: Allocate R-, D- and C-IDs without collisions across chats

## Context

In projects that use principia's spec-driven mode, `/grill`, `/specify` and `/constitution` take each new requirement, decision or constitution ID (`R-NET-03`, `D-04`, `C-05`) as the highest number found in the current folder's files plus 1, with no lock. Two chats planning at once (in one folder, in plan mode, or in two git worktrees) therefore take the same ID, and nothing notices until the second plan's Closing. The fix is a new script, `skills/specify/ids.sh`: `take` hands out IDs under a lock and records each one in a ledger in the shared `.git/principia/` (`.principia/` without git), so every chat and worktree sees a reservation at once, before any plan file exists; `check` reports any ID defined twice, and runs at wave 0, at Closing and in `/verify`. The ID format does not change.

## Review

### Assumptions

- A1: the stub `ids.sh` written by the test task prints `ids.sh: not implemented` to stderr and exits 3, so every test fails on its assertion before the real script exists, because bash has no NotImplementedError. Tasks: T1, T2. Instead: no stub (the tests would fail on a missing file, which is not a valid red).
- A2: `skills/grill/SKILL.md` gets one line in "Where things go" naming the plan-mode exception for `ids.sh take`, besides SDD.md, because SKILL.md is where plan mode's write rule lives. Tasks: T4. Instead: only SDD.md mentions it.
- A3: `skills/specify/SKILL.md` (adopt) takes its D-IDs with `ids.sh take D <n>` when D-IDs already exist, because it is one more allocation site. Tasks: T3. Instead: leave adopt as is (one chat creates the spec).
- A4: in a git repo, a leftover `<root>/.principia/ids.log` (from before `git init`) is read as part of the ledger, and no ignore file is edited. Tasks: T2. Instead: ignore it.
- A5: the ledger is never pruned: one line per ID ever taken. Tasks: T2. Instead: prune lines whose ID is defined in a merged file.
- A6: version 0.18.0 → 0.19.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, with the plugin description and `docs/wiki/concepts.md` (IDs) updated. Tasks: T6. Instead: no version bump.

### Files touched

- `skills/specify/`: `ids.sh` (new), `SPEC-FORMAT.md`, `DECISIONS-FORMAT.md`, `SKILL.md` (A3). The script and the ID rules that point to it.
- `skills/grill/`: `SDD.md`, `PLAN-FORMAT.md`, `SKILL.md` (A2). Take at delta time, the plan-mode exception, `check` at wave 0 and Closing.
- `skills/constitution/`: `SKILL.md`. C-IDs and the adoption D-ID through `take`.
- `skills/verify/`: `SKILL.md`, `REPORT-FORMAT.md`. V1 runs `check` for R, D and C.
- `tests/`: `ids-script.test.sh` (new).
- `.claude-plugin/`, `docs/wiki/concepts.md`: version and docs (A6).

### Risks

- Plan mode may refuse a Bash call that writes, even inside `.git`: the harness, not the skill, decides. Mitigation: T4's text tells /grill that if `take` is refused, it writes `<kind>-new<n>` placeholders and runs `take` right after approval, before writing `docs/changes/`.
- `check`'s definition parsing misreads a plan (e.g. an ADDED line outside `### ADDED`) and reports a false duplicate that blocks wave 0. Mitigation: S5.3 and S5.4 pin the non-cases; the error names both places so the user can judge.
- Riskiest task: T2 Implement ids.sh, because the lock, the cross-worktree scan and the ledger-owner rule of `check` all live there.

## User stories

### S1: Parallel chats in one folder get distinct IDs
Given the fixture repo, when 20 processes run `ids.sh take D 1 p<n>` at once in the same folder, then they print 20 distinct IDs, exactly D-04..D-23, and the ledger holds 20 lines.
Validation: tests/ids-script.test.sh S1

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | one `take D` | `D-04` | analytic (highest D-03 + 1) | exact |
| S1.2 | `take R-NET 2` | `R-NET-03`, `R-NET-04` on two lines | analytic | exact |
| S1.3 | `take C` | `C-05` | analytic | exact |
| S1.4 | 20 parallel `take D` | sorted output = D-04..D-23, 20 ledger lines | property (no duplicates, no holes under the lock) | exact |
| S1.5 | `take D` after a ledger line `D-09 x <date>` and no file holds D-09 | `D-10` | property (ledger counts as a reservation) | exact |
| S1.6 | `take X-Y`, or no argument | exit 2, usage on stderr, ledger unchanged | user (exit codes of backlog.sh) | exact |

### S2: An ID taken in one worktree is never given in another
Given the fixture repo with a second worktree W2 (`git worktree add`), when chat 1 runs `take D` in the main folder and chat 2 runs `take D` in W2, then chat 1 gets D-04 and chat 2 gets D-05.
Validation: tests/ids-script.test.sh S2

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | `take D` in main, then in W2 | `D-04`, then `D-05` | analytic | exact |
| S2.2 | W2 holds an uncommitted plan defining `## D-07:`, empty ledger; `take D` in main | `D-08` | property (every worktree's files are scanned) | exact |
| S2.3 | ledger path after any take, from main and from W2 | both `$(git rev-parse --git-common-dir)/principia/ids.log` | user (decided: shared .git) | exact |

### S3: An ID taken before plan.md exists is never given again
Given a chat that ran `take R-NET 1 cache` and has not written any plan file, when a second chat runs `take R-NET 1 auth` in the same folder, then it gets R-NET-04, not R-NET-03.
Validation: tests/ids-script.test.sh S3

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | `take R-NET 1 cache`, no plan written, then `take R-NET 1 auth` | `R-NET-03`, then `R-NET-04` | analytic | exact |
| S3.2 | ledger after S3.1 | lines `R-NET-03 cache <today>` and `R-NET-04 auth <today>` | user (ledger line: ID, slug, date) | exact |

### S4: Abandoned IDs are never reused, and gaps are fine
Given D-04 was taken for a plan that was later deleted, when another chat runs `take D`, then it gets D-05; and `ids.sh check` reports nothing about the missing D-04.
Validation: tests/ids-script.test.sh S4

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | `take D 1 gone`, no plan, then `take D` | `D-05` | property (no reuse) | exact |
| S4.2 | `check` on a repo whose decisions are D-01, D-02, D-05 | exit 0, no output | property (gaps are not errors) | exact |

### S5: A check flags duplicate IDs before the second plan closes
Given two open plans (status draft or approved, in any worktree) or the merged files, when `ids.sh check` runs, then it exits 1 and prints one `DUPLICATE <id>: <place>, <place>` line per clash; otherwise it exits 0 silently. A place is `<worktree-relative path>` for a merged file and `plan <slug>` for an open plan. Definitions are: `- **R-...**` lines in spec files and under a plan's `### ADDED`; `## D-NN:` headings in DECISIONS.md and in a plan's Decision records; `- **C-NN MUST|SHOULD**` lines in AGENTS.md and in a plan. MODIFIED and REMOVED lines, and mere mentions, are not definitions.
Validation: tests/ids-script.test.sh S5

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | plan `cache` (main) and plan `auth` (W2) both define `## D-04:` | exit 1, `DUPLICATE D-04: plan auth, plan cache` | analytic | exact |
| S5.2 | plan ADDED `- **R-NET-02** ...` while `docs/SPEC.md` defines R-NET-02 and the ledger does not give R-NET-02 to this plan | exit 1, one DUPLICATE line naming `docs/SPEC.md` and the plan | analytic | exact |
| S5.3 | plan `cache` applied its delta: SPEC.md and plan both define R-NET-03, ledger says `R-NET-03 cache` | exit 0 | property (a plan's own applied ID is not a clash) | exact |
| S5.4 | plan MODIFIED `- **R-NET-01**` and REMOVED `- **R-NET-02** Reason: ...` | exit 0 | property (not definitions) | exact |
| S5.5 | `docs/DECISIONS.md` defines `## D-02:` twice | exit 1, `DUPLICATE D-02: docs/DECISIONS.md, docs/DECISIONS.md` | analytic | exact |
| S5.6 | AGENTS.md has C-03 and an open plan adds `- **C-03 SHOULD** ...` not given to it by the ledger | exit 1, DUPLICATE C-03 | analytic | exact |
| S5.7 | a plan with `status: done` defines D-04 again | exit 0 (only draft and approved plans count) | user (open plans only) | exact |
| S5.8 | main and W2 on different branches, both SPEC.md define R-NET-03 with different text | exit 1, DUPLICATE R-NET-03 naming both worktrees | analytic | exact |

### S6: A folder that is not a git repo keeps the ledger in .principia/
Given a project folder with no git, when `take D` runs, then it prints D-04 and writes `<root>/.principia/ids.log`; 20 parallel takes there give 20 distinct IDs.
Validation: tests/ids-script.test.sh S6

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | `take D` in a non-git copy of the fixture | `D-04`, file `.principia/ids.log` exists | user (decided fallback) | exact |
| S6.2 | 20 parallel `take D` there | D-04..D-23 | property | exact |

### S7: The lock survives a crash and a race
Given a lock directory left behind by a killed process, when `take` runs, then it removes the stale lock (older than 30 s) and succeeds; a lock younger than that is waited for up to 10 s, then `take` exits 1 with "lock busy" and writes nothing.
Validation: tests/ids-script.test.sh S7

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | `ids.lock` dir with mtime 60 s ago, then `take D` | exit 0, `D-04` | reference (backlog.sh acquire_lock, 30 s stale) | exact |
| S7.2 | fresh `ids.lock` with an owner file held throughout, then `take D` | exit 1 after ~10 s, ledger unchanged | reference (backlog.sh, 100 × 0.1 s) | 10 s ± 3 s |

### S8: The skills allocate and check through ids.sh
Given an SDD project, when /grill writes a delta (also in plan mode), /specify or /constitution needs a D- or C-ID, a plan reaches wave 0 or Closing, or /verify runs, then the agent calls `ids.sh take` / `ids.sh check` as the docs say, never the old grep scan; in plan mode /grill says in one line that `take` writes only under `.git/principia/`; wave 0 and Closing stop on exit 1; /verify reports a duplicate R-, D- or C-ID as CRITICAL.
Validation: manual: `grep -rn 'highest + 1\|sort -n | tail -1' skills/` finds no allocation scan outside ids.sh; read SDD.md, SPEC-FORMAT.md, DECISIONS-FORMAT.md, constitution/SKILL.md, PLAN-FORMAT.md (wave 0, Closing) and verify/SKILL.md and confirm each names `ids.sh`; then in a scratch SDD project, run /grill on a small change in plan mode and see `ids.sh take` run and the plan carry the IDs.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S8.1 | `grep -rnE 'grep -rhoE .*sort -n \| tail -1' skills/specify skills/grill skills/constitution` | no output | property | exact |
| S8.2 | `grep -l 'ids.sh' ` on the six docs above | all six listed | user | exact |
| S8.3 | PLAN-FORMAT's waves table in SDD mode | first row runs `ids.sh check` (with `backlog.sh start` when a card is set) | user (decided gate) | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Which chats must never clash | every chat on one machine and repo: same folder, plan mode, other worktrees; clones and machines are detected only | the real failure was on one machine; more needs a server or late renumbering | interview |
| 2 | ID format | unchanged: `R-<PFX>-NN`, `D-NN`, `C-NN` | every spec, plan, test and check parses them | interview |
| 3 | Kinds covered | R, D and C through one mechanism; new area prefixes detected only | SPEC-FORMAT says D and C follow the R rules; prefix clashes are rare and obvious | interview |
| 4 | Approach | branch A: a ledger under a lock in the shared git dir | the only branch meeting every must-have with the format unchanged (59 of 63) | `tree.md` |
| 5 | Where `check` runs | wave 0 of every SDD plan, Closing, and /verify V1 (R, D, C, CRITICAL); each blocks | wave 0 catches a clash while renumbering is cheap | interview |
| 6 | Plan mode | `ids.sh take` is allowed: it writes only inside `.git/principia/` | placeholders would reopen the gap before approval | interview |
| 7 | Script home and interface | `skills/specify/ids.sh take <R-PFX\|D\|C> [n] [slug]` and `check` | /specify owns the ID rules | interview |
| 8 | Not a git repo | ledger and lock in `<root>/.principia/` | keeps same-folder protection | interview |
| 9 | A plan's own applied ID | not a clash when the ledger gives that ID to the plan's slug | otherwise every plan fails its own Closing | interview |

## Out of scope

- Preventing clashes across separate clones or machines, because it needs a central counter; `check` detects them.
- Reserving new area prefixes, because clashes are rare and obvious; `check` does not look at them either.
- Any change to the ID format, because every spec, test and check parses it.
- I-NN card IDs, because `backlog.sh` already allocates them under a lock.
- Plan-local A-, S- and T-numbers, because they cannot clash across plans.
- An automatic renumber tool, because a clash found by `check` is rare and fixed by hand.
- Plan branches and a worktree per plan (card I-07).
- Seeding the ledger for existing projects, because `take` scans the files that already exist.

## Conventions

- Repository: the repository root. Shell scripts are bash, `#!/usr/bin/env bash`, a header comment with usage and exit codes (0 ok, 1 refused or found a problem, 2 usage error), `set -u` only (not `-e`, not `pipefail`), POSIX awk for parsing, `export LC_ALL=C` for sorting. Model: `skills/ideas/backlog.sh` (its `acquire_lock`, lines 276-297, and `cleanup` trap, lines 35-41).
- Shell tests: `tests/*.test.sh`, style of `tests/backlog-script.test.sh`: `ok <id>` / `FAIL <id>: <why>` lines, a final `<n> pass, <m> fail`, exit 1 on any failure, every fixture built in `mktemp -d` and removed by a trap; nothing is written into `tests/fixtures` or the repository.
- Skill docs are plain English, short sentences; paths inside skill docs are relative to the skill's base directory (`../specify/ids.sh`), as `/grill` already writes `../ideas/backlog.sh`.
- Executors never commit, never run `git add`, and never edit `docs/BACKLOG.md`.
- Prototypes in `docs/changes/id-allocation/prototypes/` are throwaway: read them for ideas, never copy their lock (`a-ledger.sh`'s bare `mkdir` lock lost IDs under a race until the owner file was added).

## Tasks

### T1: Write the ids.sh test suite and stub (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/ids-script.test.sh` (create)
  - `skills/specify/ids.sh` (create: stub)
  - `tests/backlog-script.test.sh` (read: style)
- **Instructions**:
  1. Write the stub `skills/specify/ids.sh`: shebang, the header comment below, then `echo 'ids.sh: not implemented' >&2; exit 3`. Make it executable (`chmod +x`). Header:
     ```
     # ids.sh: hand out R-, D- and C-IDs without collisions, and find duplicates.
     # Usage: ids.sh take <R-PFX|D|C> [count] [slug]   print count new IDs, one per line
     #        ids.sh check                            print DUPLICATE lines
     # Exit: 0 ok, 1 lock busy or duplicates found, 2 usage error.
     ```
  2. Write `tests/ids-script.test.sh`, executable, in the style of `tests/backlog-script.test.sh`. `IDS=<repo>/skills/specify/ids.sh` resolved from the test's own path. A helper `fixture` makes, in a new `mktemp -d` dir `$T`, a git repo `$T/main` (set `user.email`/`user.name` locally) holding, committed:
     - `docs/SPEC.md`: `- **R-NET-01** THE SYSTEM SHALL a.` and `- **R-NET-02** THE SYSTEM SHALL b.`
     - `docs/DECISIONS.md`: `## D-01: a (2026-01-01)`, `## D-02: b (2026-01-01)`, `## D-03: c (2026-01-01)` (each followed by a `Status: accepted` line)
     - `AGENTS.md`: `## Constitution (v1.0)` then `- **C-01 MUST** a.` … `- **C-04 SHOULD** d.`
     - an empty `docs/changes/` (add a `.gitkeep`).
     A helper `worktree` runs `git -C $T/main worktree add -q -b w2 $T/wt2`. A helper `plan <dir> <slug> <status> <body>` writes `<dir>/docs/changes/<slug>/plan.md` with frontmatter `status: <status>` and the body. Ledger path: `$(git -C $T/main rev-parse --git-common-dir)/principia/ids.log` made absolute.
  3. One check per case of stories S1-S7, named by the case ID (`ok S1.1`), with Input, Expected and Tolerance copied verbatim from the stories below. Every expected value is given; never run ids.sh to obtain one.
     - S1.1 `take D` → stdout `D-04`, exit 0. S1.2 `take R-NET 2` → `R-NET-03\nR-NET-04`. S1.3 `take C` → `C-05`. S1.4 20 `take D 1 p<n>` in background then `wait`: sorted outputs = D-04..D-23 and `wc -l` of the ledger = 20. S1.5 write ledger line `D-09 x 2026-01-01` first (create the dir), then `take D` → `D-10`. S1.6 `take X-Y` and `take` with no kind → exit 2, a line on stderr, ledger absent or unchanged.
     - S2.1 `take D` in main → `D-04`, then `take D` in `$T/wt2` → `D-05`. S2.2 fresh fixture + worktree, an uncommitted `plan $T/wt2 x draft '## D-07: x (2026-01-01)'`, empty ledger, `take D` in main → `D-08`. S2.3 after a take in main and one in wt2, only one ledger exists, at the common-dir path above, holding both lines.
     - S3.1 `take R-NET 1 cache` then `take R-NET 1 auth` → `R-NET-03` then `R-NET-04`. S3.2 the ledger lines are exactly `R-NET-03 cache <today>` and `R-NET-04 auth <today>` (`<today>` = `date +%F`).
     - S4.1 `take D 1 gone` then `take D` → `D-05`. S4.2 replace DECISIONS.md with D-01, D-02, D-05 headings, `check` → exit 0, empty stdout.
     - S5.1 worktree; `plan $T/main cache draft '## D-04: Cache tiles (2026-01-01)'` and `plan $T/wt2 auth approved '## D-04: Use OAuth (2026-01-01)'`; `check` in main → exit 1, stdout exactly `DUPLICATE D-04: plan auth, plan cache`. S5.2 `plan $T/main net draft` with body `### ADDED\n- **R-NET-02** THE SYSTEM SHALL z.\n### MODIFIED\nnone` → exit 1, stdout exactly `DUPLICATE R-NET-02: docs/SPEC.md, plan net`. S5.3 append `- **R-NET-03** THE SYSTEM SHALL c.` to SPEC.md, `plan $T/main cache approved` with ADDED `- **R-NET-03** THE SYSTEM SHALL c.`, ledger line `R-NET-03 cache 2026-01-01` → exit 0, empty. S5.4 plan with `### MODIFIED\n- **R-NET-01**\n  - Was: a\n  - Now: b\n### REMOVED\n- **R-NET-02** Reason: x. Migration: y. Record: D-03.` → exit 0. S5.5 DECISIONS.md with `## D-02:` twice → exit 1, `DUPLICATE D-02: docs/DECISIONS.md, docs/DECISIONS.md`. S5.6 `plan $T/main amend draft '- **C-03 SHOULD** z.'` → exit 1, stdout contains `DUPLICATE C-03:`. S5.7 `plan $T/main old done '## D-02: again (2026-01-01)'` → exit 0. S5.8 worktree; in wt2 append `- **R-NET-03** THE SYSTEM SHALL wt2.` to SPEC.md and commit on w2; in main append `- **R-NET-03** THE SYSTEM SHALL main.` → exit 1, stdout line starts `DUPLICATE R-NET-03:` and contains both `docs/SPEC.md` and `wt2/docs/SPEC.md`.
     - S6.1 copy the fixture's files (not `.git`) to `$T/plain`, `take D` there → `D-04` and `$T/plain/.principia/ids.log` exists. S6.2 20 parallel `take D` in `$T/plain` → D-04..D-23.
     - S7.1 `mkdir -p <ledger dir>/ids.lock`, `touch -d '60 seconds ago'` it, `take D` → exit 0, `D-04`. S7.2 `mkdir <ledger dir>/ids.lock` and `echo 1 > <ledger dir>/ids.lock/owner` (fresh), time `take D` → exit 1, stderr contains `lock busy`, elapsed 7-13 s, ledger absent or unchanged.
  4. Print `<n> pass, <m> fail` and exit 1 when m > 0.
- **Acceptance criteria**:
  - [ ] `bash tests/ids-script.test.sh` runs every case S1.1-S7.2 (25 cases) and each fails on its assertion (the stub exits 3), with no bash syntax error and no case skipped.
  - [ ] Every expected value in the file appears in the stories; none was obtained by running code.
- **Verify**: `bash tests/ids-script.test.sh; echo exit=$?` → 25 `FAIL` lines, `0 pass, 25 fail`, `exit=1`.
- **Don't**:
  - Edit files not listed under Files.
  - Write anything inside the repository at test time; every fixture lives in `mktemp -d`.
  - Implement ids.sh beyond the stub.

### T2: Implement ids.sh

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/specify/ids.sh` (modify: replace the stub, keep the header)
  - `skills/ideas/backlog.sh` (read: lock, lines 35-41 and 276-297)
  - `tests/ids-script.test.sh` (read)
- **Instructions**:
  1. **State dir.** `ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)`. In a git repo, `DIR=<absolute git-common-dir>/principia`; else `DIR=$ROOT/.principia`. `LEDGER=$DIR/ids.log`, `LOCK=$DIR/ids.lock`. `mkdir -p "$DIR"` only inside `take` (`check` writes nothing). In a git repo, `$ROOT/.principia/ids.log` is also read when it exists.
  2. **Worktrees.** In a git repo: the paths from `git worktree list --porcelain` (`worktree <path>` lines); the first is the main one. Without git: `$ROOT` only.
  3. **take <kind> [count] [slug].** `kind` is `D`, `C` or `R-<PFX>` with PFX matching `^[A-Z][A-Z0-9]{1,4}$`; anything else, a missing kind, or a count that is not a positive integer: usage on stderr, exit 2, nothing written. `count` defaults to 1; `slug` defaults to `-`. Take the lock exactly as backlog.sh's `acquire_lock` does: `mkdir "$LOCK"`, then the owner is whoever creates `$LOCK/owner` under `set -C`; retry every 0.1 s up to 100 tries; a lock dir older than 30 s (`stat -c %Y`, `stat -f %m` on BSD) is removed and retried; after 100 tries print `ids.sh: lock busy` to stderr and exit 1. Release it in an EXIT trap (`rm -f owner; rmdir`). Under the lock: highest = the largest number of `\b<kind>-[0-9]{2,}` (`grep -rhoE`) over, in every worktree, `docs/SPEC.md docs/spec docs/DECISIONS.md AGENTS.md docs/changes` (missing ones skipped), plus every ledger; use `10#` to avoid octal. For i in 1..count append `<ID> <slug> <date +%F>` to the ledger and print `<ID>` (`%02d`).
  4. **check.** Collect definitions as (id, place, text):
     - merged files, in every worktree: `^- \*\*R-[A-Z][A-Z0-9]*-[0-9]{2,}\*\*` lines in `docs/SPEC.md` and `docs/spec/*.md`; `^## D-[0-9]{2,}:` in `docs/DECISIONS.md`; `^- \*\*C-[0-9]{2,} (MUST|SHOULD)\*\*` in `AGENTS.md`. Place = the path relative to its worktree, prefixed `<basename of the worktree>/` for every worktree but the main one. Text = the rest of the line.
     - open plans: every `docs/changes/*/plan.md` (not `archive/`) in every worktree whose frontmatter `status:` is `draft` or `approved`. Definitions: R-lines only between a `### ADDED` line and the next `#` heading; `^## D-NN:` headings; C-lines as above. Place = `plan <slug>` (slug = the plan's directory name). A plan seen in two worktrees with the same slug and same path relative to its worktree counts once.
     Duplicates, one per ID:
     - merged vs merged: the same ID defined twice in one file of one worktree, or with different text in two worktrees (same text in two worktrees is one definition);
     - plan vs plan: two different plans define the ID;
     - plan vs merged: a plan defines an ID that a merged file defines, unless a ledger line gives that ID to that plan's slug.
     For each duplicate print `DUPLICATE <id>: <place>, <place>[, ...]`, the places sorted with `LC_ALL=C sort` and joined with `, ` (repeat a place that defines it twice, as in `docs/DECISIONS.md, docs/DECISIONS.md`); lines sorted by ID. Exit 1 if any, else exit 0 with no output.
- **Acceptance criteria**:
  - [ ] `bash tests/ids-script.test.sh` → `25 pass, 0 fail`, exit 0, three runs in a row.
  - [ ] `check` creates no file or directory.
- **Verify**: `for i in 1 2 3; do bash tests/ids-script.test.sh | tail -1; done` → `25 pass, 0 fail` three times.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/ids-script.test.sh`, with any tool, Bash included.
  - Use `flock` or a bare `mkdir` lock without the owner file.
  - Add a dependency beyond bash, coreutils, grep, sed, awk and git.

### T3: Point the /specify and /constitution ID rules at ids.sh

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `skills/specify/SPEC-FORMAT.md` (modify: `## IDs`, lines 93-108)
  - `skills/specify/DECISIONS-FORMAT.md` (modify: line 59)
  - `skills/specify/SKILL.md` (modify: line 56, adopt)
  - `skills/constitution/SKILL.md` (modify: lines 39, 43, 62)
- **Instructions**:
  1. SPEC-FORMAT.md `## IDs`: keep lines 95-98. Replace lines 99-108 (the "highest + 1" sentence, the bash block and "Replace ACF…") with: "Allocation is `bash ./ids.sh take <kind> [count] [slug]` (`kind` is `R-<PFX>`, `D` or `C`; `slug` is the plan's slug). It takes a lock, takes the highest number in every worktree's spec, `DECISIONS.md`, `AGENTS.md` and `docs/changes`, and in a ledger in `.git/principia/ids.log` (`.principia/ids.log` without git), records the new IDs there and prints them one per line. An ID it printed is never printed again, even if the plan is abandoned: gaps are expected. Never pick a number by hand or by your own scan." Then: "`bash ./ids.sh check` prints `DUPLICATE <id>: <place>, <place>` for each ID defined twice (merged files of every worktree, open plans) and exits 1; a plan's own ID already applied to the spec is not a duplicate."
  2. DECISIONS-FORMAT.md line 59: "Allocate D-NN with `bash ./ids.sh take D 1 <slug>` (`./SPEC-FORMAT.md`, ## IDs)."
  3. specify/SKILL.md line 56: replace "IDs from 01 in table order unless D-IDs exist" with "IDs from 01 in table order; when D-IDs already exist, take them with `bash ./ids.sh take D <count> specify-adopt`". New R-IDs in adopt stay numbered from 01 per new area (no prefix exists yet), unchanged.
  4. constitution/SKILL.md: line 43, replace "the next ID from the allocation command in `../specify/SPEC-FORMAT.md` (## IDs)" with "the ID printed by `bash ../specify/ids.sh take D 1 constitution-adopt`"; line 62, replace "A new principle takes the next C-NN; never reuse one." with "A new principle takes the C-ID printed by `bash ../specify/ids.sh take C 1 constitution-amend`; never reuse one." Leave line 39 (adoption numbers C-01… in a new file) as is.
- **Acceptance criteria**:
  - [ ] `grep -n 'ids.sh' ` finds a line in each of the four files.
  - [ ] `grep -nE 'sort -n \| tail -1' skills/specify/SPEC-FORMAT.md` → no output.
- **Verify**: `grep -c 'ids.sh' skills/specify/SPEC-FORMAT.md skills/specify/DECISIONS-FORMAT.md skills/specify/SKILL.md skills/constitution/SKILL.md && ! grep -nE 'sort -n \| tail -1' skills/specify/SPEC-FORMAT.md` → each count ≥ 1, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Change the ID format or any other rule in these files.

### T4: Make /grill take IDs through ids.sh and gate on check

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `skills/grill/SDD.md` (modify: line 54)
  - `skills/grill/SKILL.md` (modify: "Where things go", the plan-mode bullet)
  - `skills/grill/PLAN-FORMAT.md` (modify: Closing step 4 and the SDD rules after "Sections by mode and lane")
- **Instructions**:
  1. SDD.md line 54: "Take each new R-ID, D-ID and C-ID with `bash ../specify/ids.sh take <kind> <count> <slug>` when you write the delta (`../specify/SPEC-FORMAT.md`, IDs); the ledger reserves them at once, for every chat and worktree. In plan mode this is allowed: say in one line that it writes only under `.git/principia/`. If the harness refuses it, write `R-<PFX>-new<n>` / `D-new<n>` placeholders and run `take` right after approval, before writing `docs/changes/<slug>/`."
  2. SKILL.md, the "In plan mode" bullet of "Where things go": add one sentence: "The one exception is `bash ../specify/ids.sh take` in SDD mode, which writes only under `.git/principia/` (SDD.md, Writing the delta)."
  3. PLAN-FORMAT.md: after the "**Backlog card.**" block (before "**Prototype worktrees.**"), add a block "**ID check (SDD mode).** The first row of `## Execution waves` is `| 0 | none | \`bash <abs path of skills/specify>/ids.sh check\` exits 0; on exit 1 print its output, dispatch nothing, and ask the user to renumber this plan's IDs |`. With a backlog card, both commands go in that one row: `backlog.sh start` first, then `ids.sh check`." In the template's Closing step 4, keep the grep and append "; then `bash <abs path of skills/specify>/ids.sh check` → exit 0, no output."
- **Acceptance criteria**:
  - [ ] Each of the three files contains `ids.sh`.
  - [ ] `grep -n 'with the scan in SPEC-FORMAT' skills/grill/SDD.md` → no output.
- **Verify**: `grep -c 'ids.sh' skills/grill/SDD.md skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md && ! grep -n 'with the scan in SPEC-FORMAT' skills/grill/SDD.md` → each ≥ 1, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Change the classic-mode rules or the backlog gate.

### T5: Extend /verify V1 to R-, D- and C-ID duplicates

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `skills/verify/SKILL.md` (modify: the script of "## 2. Mechanical checks" and the V1 bullet, line 86)
  - `skills/verify/REPORT-FORMAT.md` (modify only if it names V1's scope)
- **Instructions**:
  1. In the verify script, right after the `## V1 defined` line, add `echo '## V1 ids'; bash "$IDS" check` and, near the top after `cd`, `IDS='<this skill's base directory>/../specify/ids.sh'`, with a sentence before the block telling the agent to substitute the absolute base directory.
  2. V1 bullet: "**V1**: every defined ID. `DUPLICATE` under `V1 defined` or a `DUPLICATE` line under `V1 ids` (R-, D- or C-IDs across the spec, DECISIONS.md, AGENTS.md, every worktree and open plan) is CRITICAL."
  3. REPORT-FORMAT.md: if it describes V1 as R-IDs only, add D- and C-IDs; otherwise leave it.
- **Acceptance criteria**:
  - [ ] The script still runs as one Bash call and writes nothing.
  - [ ] `grep -n 'ids.sh check' skills/verify/SKILL.md` → one hit.
- **Verify**: `grep -c 'ids.sh' skills/verify/SKILL.md` → ≥ 1.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other V-check.

### T6: Bump the version and update the docs

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T2
- **Files**:
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
  - `docs/wiki/concepts.md` (modify: `## IDs`, around line 105)
- **Instructions**:
  1. `"version": "0.18.0"` → `"0.19.0"` in both JSON files. In plugin.json's description, after "spec-driven development: … /verify (spec, test and constitution checks)", insert ", with R-, D- and C-IDs handed out under a lock so parallel chats and worktrees never take the same one".
  2. concepts.md `## IDs`: replace the bullet "New IDs are highest + 1, … (IDs)." with "New IDs come from `skills/specify/ids.sh take`, which holds a lock and records each ID in `.git/principia/ids.log`, so chats in one folder, in plan mode or in other worktrees never take the same one. Abandoned IDs leave gaps. `ids.sh check` reports any ID defined twice; it runs at wave 0, at Closing and in `/verify`."
- **Acceptance criteria**:
  - [ ] Both JSON files parse and say 0.19.0.
- **Verify**: `grep -c '"0.19.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && grep -c 'ids.sh' docs/wiki/concepts.md && claude plugin validate .` → 1, 1, ≥1, validation passes.
- **Don't**:
  - Edit files not listed under Files.
  - Reword other parts of the description.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-08` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for |
| 1 | T1 | its Verify shows 25 FAIL on assertions (no syntax error); red recorded in red.md with the sha256 of `tests/ids-script.test.sh` |
| 2 | T2 | its Verify: 25 pass three runs in a row |
| 3 | T3, T4, T5, T6 | each task's Verify |

## Final verification

- `bash tests/ids-script.test.sh` → `25 pass, 0 fail`
- `bash tests/backlog-check.test.sh && bash tests/backlog-script.test.sh` → all pass (unchanged)
- `claude plugin validate . && claude plugin test .` → pass
- `grep -rnE 'grep -rhoE .*sort -n \| tail -1' skills/specify skills/grill skills/constitution` → no output (S8.1)
- Automated stories: S1-S7 by `bash tests/ids-script.test.sh`.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S8: SPEC-FORMAT, DECISIONS-FORMAT, constitution/SKILL.md, SDD.md, PLAN-FORMAT (wave 0 and Closing) and verify/SKILL.md each name `ids.sh` as the stories say; and in a scratch SDD project, /grill in plan mode on a small change runs `ids.sh take` and the plan carries the printed IDs.

## Closing

1. Frozen tests unchanged: `grep '^sha256: ' docs/changes/id-allocation/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
2. Set `status: done` in this file.
3. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-08 done`. Check: `awk '/^## /{c=$0} /\*\*I-08\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
4. Post the block of `## Commit` for the user (classic mode: the user commits).

## Commit

```bash
git add skills/specify/ids.sh skills/specify/SPEC-FORMAT.md skills/specify/DECISIONS-FORMAT.md skills/specify/SKILL.md skills/constitution/SKILL.md skills/grill/SDD.md skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md skills/verify/SKILL.md skills/verify/REPORT-FORMAT.md tests/ids-script.test.sh .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/wiki/concepts.md docs/BACKLOG.md docs/changes/id-allocation
git commit -F - <<'EOF'
feat(specify): hand out R-, D- and C-IDs under a lock (v0.19.0)

Parallel chats took the same ID as highest + 1 from an unlocked scan
of their own folder. ids.sh take now holds a lock and records each ID
in a ledger in the shared .git, so chats in one folder, in plan mode
and in other worktrees never collide; ids.sh check reports any ID
defined twice and runs at wave 0, at Closing and in /verify.
EOF
```
