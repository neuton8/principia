---
status: done
slug: definitions-folder
created: 2026-12-07
lane: small
mode: classic
card: I-22
---

# Plan: Keep the /definitions skill in skills/definitions/

## Context

The `/definitions` command has carried a Newton name since I-10, but its skill still sits in `skills/specify/`. That breaks the rule I-24 wrote into the README ("Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English."), and a stray `/principia:specify` may show in the `/` menu. Card I-22 asked to rename the whole spec vocabulary to Definitions. Under that rule the interview narrowed it to the skill's folder. This plan moves `skills/specify/` to `skills/definitions/`, with its four files unchanged, and rewrites the 17 lines in other files that point at the old path. The spec vocabulary stays: `docs/SPEC.md`, `SPEC-FORMAT.md`, `DECISIONS-FORMAT.md`, `ids.sh`, the spec delta and the `specify-adopt` slug. So no SDD project needs a migration.

## Review

### Assumptions

- A1: The new cases D1–D6 go into `tests/plain-names.test.sh`, after L6, because that file tests the rule this plan applies. Tasks: T1. Instead: a new `tests/definitions-folder.test.sh`.
- A2: D5's scan also leaves out `tests/command-names.test.sh`, because that file's case S3.7 feeds the string `skills/specify/ids.sh` to the old-name scanner and must keep it. Tasks: T1. Instead: change S3.7's input to another path that holds `/specify` after a letter.
- A3: D4 is a guard. It already passes before the move and must keep passing, so T1's red is L6, D1, D2, D3, D5 and D6 failing while D4 passes. Tasks: T1. Instead: drop D4.
- A4: T2, not T1, rewrites the `IDS=` line of `tests/ids-script.test.sh` and `tests/changes-script.test.sh`. Rewriting it in T1 would make both tests fail on a missing file, which is not a valid red. D5 fails on these two lines until T2. Tasks: T2. Instead: rewrite them in T1 and record that failure as their red.
- A5: Bump the version 0.28.1 → 0.28.2 in both manifests, a patch as for I-21 and I-24's folder moves, because nothing a user types or reads changes. Tasks: T2. Instead: 0.29.0.

### Files touched

- `skills/`: `specify/` → `definitions/` (SKILL.md, SPEC-FORMAT.md, DECISIONS-FORMAT.md, ids.sh, moved unchanged); grill/PLAN-FORMAT.md, grill/SDD.md, grill/SKILL.md, laws/SKILL.md (the paths). The fix.
- `docs/wiki/`: concepts.md (line 127). Root: THIRD_PARTY_NOTICES (line 6). The fix.
- `tests/`: plain-names.test.sh (D1–D6 and line 168; A1–A3), command-names.test.sh (line 87), ids-script.test.sh (line 7) and changes-script.test.sh (line 8) (A4).
- `.claude-plugin/`: plugin.json, marketplace.json (A5).
- `docs/BACKLOG.md`: I-22 moved to Planned, then Done.

### Risks

- Claude Code may keep showing `/principia:specify` from a cached skill list after the move. Mitigation: D10 runs after `/reload-plugins`. If `specify` still shows, stop and report before the commit.
- The sibling cards I-23 and I-25 will move their folders the same way, so they may edit the same test files and the manifests' version. A plan another project wrote before the move would call `skills/specify/ids.sh` and fail with "No such file". Mitigation: I-23 and I-25 have no plan yet, so whichever plan runs second re-reads these files at its wave 0. No open plan in another project names the old path today.
- Riskiest task: T2 Move the skill and rewrite the paths. It edits `skills/grill/SKILL.md`, `SDD.md` and `PLAN-FORMAT.md`, and the lines it changes sit next to the `specify-adopt` slug and the `## Spec delta` heading, which must stay. D4 and D5 catch an edit in either direction.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| D1 | `sed -n 2p skills/definitions/SKILL.md` | `name: definitions` | user: a skill's folder takes its command's name (I-24 rule) | exact |
| D2 | `test -e skills/specify`, `test -L skills/specify` | both exit 1: no folder, copy or symlink stays | user: no compatibility link (decision 2) | exact |
| D3 | `ls -1 skills/definitions` in the C locale, sorted; `test -x skills/definitions/ids.sh` | exactly `DECISIONS-FORMAT.md SKILL.md SPEC-FORMAT.md ids.sh`; ids.sh executable | user: file names stay in plain English; property: `git mv` keeps mode 100755 | exact |
| D4 | `skills/grill/changes.sh` and `skills/grill/SDD.md` | still contain `constitution-*\|specify-adopt) ;;` and `` sits in the plan's `## Spec delta` `` | user: the spec vocabulary and the specify-adopt slug stay (lane choice SMALL, I-24 rule) | exact substring |
| D5 | every tracked text file except `docs/changes/`, `docs/BACKLOG.md`, `tests/plain-names.test.sh` and `tests/command-names.test.sh`, searched for `skills/specify\|\.\./specify/` | no line (17 before the move) | user: the old folder path is gone | exact |
| D6 | every `../definitions/<file>` and `skills/definitions/<file>` in `skills/grill/*.md`, `skills/laws/SKILL.md`, `docs/wiki/concepts.md` and `THIRD_PARTY_NOTICES` | at least 17 occurrences, and each `skills/definitions/<file>` is a regular file | property: every rewritten link resolves | exact |
| D7 | `bash tests/plain-names.test.sh` (L6's line 168 reads `skills/definitions/SKILL.md`) and `bash tests/command-names.test.sh` (S1.3 reads `skills/definitions/SKILL.md`) | `ok L6`; command-names ends `25 pass, 0 fail` | reference: I-21's link check and I-10's naming check | exact |
| D8 | `bash tests/ids-script.test.sh` and `bash tests/changes-script.test.sh` (their `IDS=` line points at `skills/definitions/ids.sh`) | both exit 0 | reference: the existing tests of ids.sh and changes.sh | exact |
| D9 | `git diff --cached -M --summary` before the commit | four lines `rename skills/{specify => definitions}/<file> (100%)` | user: the four files move unchanged | exact |
| D10 | `/reload-plugins`, then type `/principia:` in the prompt | the list shows `definitions` and no `specify` | user: manual | — |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | How far does the rename go? | Only `skills/specify/` → `skills/definitions/`. The spec vocabulary, its file names and the card's title stay | I-24's rule: only commands carry Newton's names, and a skill's folder follows its command. Renaming `docs/SPEC.md`, `SPEC-FORMAT.md` or the spec delta would force a migration of every SDD project | lane dialog (SMALL), final gate |
| 2 | Keep a compatibility link, or fix other projects' open plans? | Neither: no symlink, no manual step | A `skills/specify` symlink could make Claude Code load the skill twice. The one open plan in another project that called `skills/specify/ids.sh` was finished and archived during the interview | chat |

## Out of scope

- The spec vocabulary stays (decision 1): the file names `docs/SPEC.md`, `docs/spec/`, `docs/DECISIONS.md`, `SPEC-FORMAT.md`, `DECISIONS-FORMAT.md` and `ids.sh`; "spec delta", "living spec" and the `## Spec delta` heading; the `specify-adopt` change slug (`skills/grill/changes.sh:85`, `skills/grill/PLAN-FORMAT.md:211`, `docs/wiki/commands.md:110` and the moved SKILL.md).
- The text of the four moved files: the move keeps every byte (D9), and their `../grill/`, `../laws/` and `./ids.sh` links still resolve from `skills/definitions/`.
- The old-name scanner (`tests/command-names.test.sh` line 23, S3.2, S3.7) and `tests/principia.test.ts:115`. They check that the old command name is gone, and S3.7's `skills/specify/ids.sh` is an input string, not a path (A2).
- Plans of other projects (decision 2). History: `docs/changes/` and its archive keep the old path.
- The folders of the other commands (`skills/ideas/`, `hooks/progress/`), because I-23 and I-25 apply the rule themselves.
- Rewording card I-22 on the board, as for I-21 and I-24.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Tests are bash scripts in the style of `tests/plain-names.test.sh`: `#!/usr/bin/env bash`, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, helpers `ok <id>` and `bad <id> <reason>` that print `ok <id>` or `FAIL <id>: <reason>`, a last line `<n> pass, <m> fail`, exit 1 when any case fails.
- Commands: `claude plugin validate .`; `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`; `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`; privacy: `bash scripts/privacy-check.sh tree`.
- No history wording in user-facing text: no "was", "formerly", "renamed", "previously" or "old name".
- Executors never commit. No home-folder path (`/home/<name>/`) in any file.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` on `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md link I-22 touches <other> <file>`.

## Tasks

### T1: Write the definitions-folder checks (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/plain-names.test.sh` (modify: header comment, line 168, and six new cases before the summary line)
  - `tests/command-names.test.sh` (modify: line 87 only)
  - `skills/grill/changes.sh`, `skills/grill/SDD.md` (read)
- **Instructions**:
  1. In `tests/plain-names.test.sh`, replace the second line `# I-24, I-21: only commands carry Newton's names; the /lectures and /laws skills live in folders named after their commands, and the rule is written down.` with `# I-24, I-21, I-22: only commands carry Newton's names; the /lectures, /laws and /definitions skills live in folders named after their commands, and the rule is written down.`
  2. In the same file, line 168 (inside case L6), replace `"$ROOT/skills/specify/SKILL.md"` with `"$ROOT/skills/definitions/SKILL.md"`. Change nothing else in L6 or in cases C1–C8 and L1–L5.
  3. Right before the line `echo "$pass pass, $fail fail"`, add one check per case below. Each reports under its own ID with the file's existing `ok` and `bad` helpers (`ok D1` or `FAIL D1: …`), with a one-line `# D<n>: …` comment above it:
     - **D1**: `sed -n 2p "$ROOT/skills/definitions/SKILL.md" 2>/dev/null` equals `name: definitions`.
     - **D2**: `[ ! -e "$ROOT/skills/specify" ] && [ ! -L "$ROOT/skills/specify" ]`. The message is `skills/specify still exists`.
     - **D3**: `ls -1 "$ROOT/skills/definitions" 2>/dev/null | sort | tr '\n' ' '` equals `DECISIONS-FORMAT.md SKILL.md SPEC-FORMAT.md ids.sh ` (sorted in the C locale the file already exports, exactly these four, trailing space included), and `[ -x "$ROOT/skills/definitions/ids.sh" ]`. One `FAIL D3` names what differs.
     - **D4**: `grep -qF` finds both literals: `constitution-*|specify-adopt) ;;` in `"$ROOT/skills/grill/changes.sh"`, and `` sits in the plan's `## Spec delta` `` (the words `sits in the plan's`, a space, a backtick, `## Spec delta`, a backtick) in `"$ROOT/skills/grill/SDD.md"`. Quote the second one in double quotes with each backtick escaped. One `FAIL D4` names each missing literal.
     - **D5**: copy the L5 loop (lines 150-165). For every path from `git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$|^tests/command-names\.test\.sh$'`, skip it when it is not a regular file or not text (`grep -Iq .`), then run `grep -nE 'skills/specify|\.\./specify/'`. Any hit fails D5: print the count and the first 10 hits as `<path>:<line>:<text>`.
     - **D6**: collect every occurrence of `grep -ohE '(\.\./|skills/)definitions/[A-Za-z0-9_.-]+'` over `"$ROOT"/skills/grill/*.md "$ROOT/skills/laws/SKILL.md" "$ROOT/docs/wiki/concepts.md" "$ROOT/THIRD_PARTY_NOTICES"` (with `2>/dev/null`), and map `../definitions/` to `skills/definitions/`. D6 passes when there are at least 17 occurrences and each `"$ROOT/<path>"` is a regular file. The message gives the count and names each missing file, in the style of L6 (`<n> occurrences (want at least 17); missing files:<list>`).
  4. In `tests/command-names.test.sh` change line 87 from `check_name S1.3 skills/specify/SKILL.md 'name: definitions'` to `check_name S1.3 skills/definitions/SKILL.md 'name: definitions'`. Change nothing else in that file.
- **Acceptance criteria**:
  - [ ] `bash -n tests/plain-names.test.sh` exits 0.
  - [ ] Run now, `tests/plain-names.test.sh` prints `ok` for C1–C8, L1–L5 and D4; it prints `FAIL` for L6 (`4 occurrences (want at least 5)`), D1, D2, D3, D5 (17 hits) and D6 (0 occurrences); it ends `14 pass, 6 fail` and exits 1. D4 passes by design: it guards the vocabulary the move must not rename.
  - [ ] `bash tests/command-names.test.sh` prints `ok S3.16`: no new line in plain-names trips the old-name scanner (no `/specify` after a space or at a line start, no `principia:specify`, `#specify` or `name: specify`).
  - [ ] `git diff tests/command-names.test.sh` shows only line 87 changed, and running that test prints `FAIL S1.3` and no other `FAIL`.
- **Verify**: `bash -n tests/plain-names.test.sh && bash tests/plain-names.test.sh; echo "exit $?"; bash tests/command-names.test.sh | grep -E '^FAIL|pass,'` → `FAIL L6: 4 occurrences (want at least 5); missing files:`, `FAIL D1`, `FAIL D2`, `FAIL D3`, `FAIL D5` (17 hits), `FAIL D6` (0 occurrences), `14 pass, 6 fail`, `exit 1`, then `FAIL S1.3: line 2 of skills/definitions/SKILL.md is '', want 'name: definitions'` and `24 pass, 1 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Move, copy or edit anything under `skills/`, `docs/wiki/`, `.claude-plugin/`, `THIRD_PARTY_NOTICES`, `tests/ids-script.test.sh` or `tests/changes-script.test.sh`: that is T2.
  - Change cases C1–C8 or L1–L5 of `tests/plain-names.test.sh`, or any other line of `tests/command-names.test.sh`, including its old-name cases (line 23's list, S3.2 `/principia:specify adopt`, S3.7 `skills/specify/ids.sh`).
  - Run the code to obtain an expected value: the expected strings are given above.

### T2: Move the skill to skills/definitions/ and rewrite the paths

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/specify/` → `skills/definitions/` (move: SKILL.md, SPEC-FORMAT.md, DECISIONS-FORMAT.md, ids.sh)
  - `skills/grill/PLAN-FORMAT.md`, `skills/grill/SDD.md`, `skills/grill/SKILL.md`, `skills/laws/SKILL.md` (modify: the paths)
  - `docs/wiki/concepts.md`, `THIRD_PARTY_NOTICES` (modify: one path each)
  - `tests/ids-script.test.sh`, `tests/changes-script.test.sh` (modify: the `IDS=` line only)
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Run `git mv skills/specify skills/definitions`. Do not open or edit any of the four files.
  2. Run `sed -i -e 's|\.\./specify/|../definitions/|g' -e 's|skills/specify/|skills/definitions/|g' skills/grill/PLAN-FORMAT.md skills/grill/SDD.md skills/grill/SKILL.md skills/laws/SKILL.md docs/wiki/concepts.md THIRD_PARTY_NOTICES tests/ids-script.test.sh tests/changes-script.test.sh`. It changes these 17 lines and no others:
     - `skills/grill/PLAN-FORMAT.md` lines 107, 111, 185, 279
     - `skills/grill/SDD.md` lines 3, 52, 54 (two paths), 55
     - `skills/grill/SKILL.md` lines 19, 28
     - `skills/laws/SKILL.md` lines 10, 43 (two paths), 62
     - `docs/wiki/concepts.md` line 127; `THIRD_PARTY_NOTICES` line 6
     - `tests/ids-script.test.sh` line 7 and `tests/changes-script.test.sh` line 8 (`IDS="$ROOT/skills/definitions/ids.sh"`)
  3. Check with `git diff --stat`: the eight files above change 1, 2 (SKILL.md), 4 (PLAN-FORMAT.md), 4 (SDD.md) or 3 (laws/SKILL.md) lines each, and no other file changes besides the two tests T1 edited. The `specify-adopt` slug and the word "specify" in PLAN-FORMAT.md line 295 stay as they are.
  4. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.28.1"` to `"version": "0.28.2"`.
- **Acceptance criteria**:
  - [ ] `bash tests/plain-names.test.sh` ends `20 pass, 0 fail` and exits 0.
  - [ ] `bash tests/command-names.test.sh` ends `25 pass, 0 fail` and exits 0.
  - [ ] `bash tests/ids-script.test.sh` and `bash tests/changes-script.test.sh` each exit 0.
  - [ ] `git diff --cached -M --summary` prints exactly four lines, each `rename skills/{specify => definitions}/<file> (100%)`, for DECISIONS-FORMAT.md, SKILL.md, SPEC-FORMAT.md and ids.sh.
  - [ ] `grep -c '"version": "0.28.2"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 in each file.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `bash tests/plain-names.test.sh && bash tests/command-names.test.sh && bash tests/ids-script.test.sh >/dev/null && bash tests/changes-script.test.sh >/dev/null && claude plugin validate . && git diff --cached -M --summary | grep -c '^ rename skills/{specify => definitions}/.* (100%)$'` → `20 pass, 0 fail`, `25 pass, 0 fail`, validation passes, `4`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/plain-names.test.sh` or `tests/command-names.test.sh`, with any tool, Bash included.
  - Edit or rename any of the four moved files.
  - Rename any other "specify" or "spec" word: the `specify-adopt` slug (`skills/grill/changes.sh`, PLAN-FORMAT.md line 211, `docs/wiki/commands.md`), `SPEC-FORMAT.md`, `DECISIONS-FORMAT.md`, `ids.sh`, `docs/SPEC.md`, "spec delta", `## Spec delta`.
  - Add a `skills/specify` symlink or copy.
  - Add "was", "formerly", "renamed" or "previously" anywhere; touch `docs/changes/` or `docs/BACKLOG.md`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-22` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1 | Re-run T1's Verify: `FAIL` for L6, D1, D2, D3, D5 and D6, `ok D4` (a guard, passing by design), `14 pass, 6 fail`, and only `FAIL S1.3` in `tests/command-names.test.sh`. The red is valid and recorded in `docs/changes/archive/2026-12-07-definitions-folder/red.md` with sha256 lines for `tests/plain-names.test.sh` and `tests/command-names.test.sh`. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check definitions-folder` exits 0. |
| 2 | T2 | Re-run T2's Verify; `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check definitions-folder` exits 0. |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → every test passes
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every test passes
- `bash tests/plain-names.test.sh` → `20 pass, 0 fail` (C1–C8, L1–L6, D1–D6)
- `bash tests/command-names.test.sh` → `25 pass, 0 fail` (D7)
- `bash tests/ids-script.test.sh && bash tests/changes-script.test.sh` → both exit 0 (D8)
- `git diff --cached -M --summary` → four `rename skills/{specify => definitions}/<file> (100%)` lines (D9)
- `bash scripts/privacy-check.sh tree` → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] D10: run `/reload-plugins`, then type `/principia:` in the prompt → the list shows `definitions` and no `specify`

## Closing

1. Every line of `## Final verification` passes, and the user answered ok on every manual line.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/archive/2026-12-07-definitions-folder/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. Set `status: done` in this file, then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check definitions-folder` → exit 0, no output; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" archive definitions-folder`, which moves `docs/changes/definitions-folder` to `docs/changes/archive/YYYY-MM-DD-definitions-folder` and rewrites the plan's links.
4. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md move I-22 done docs/changes/archive/YYYY-MM-DD-definitions-folder`; check: `awk '/^## /{c=$0} /\*\*I-22\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user to run, with `YYYY-MM-DD` replaced by the archive folder's date; do not run it.

## Commit

```bash
git add -A skills/
git add tests/plain-names.test.sh tests/command-names.test.sh tests/ids-script.test.sh tests/changes-script.test.sh THIRD_PARTY_NOTICES docs/wiki/concepts.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/archive/YYYY-MM-DD-definitions-folder
git commit -F - <<'EOF'
refactor(definitions): keep the skill in skills/definitions/ (v0.28.2)

The /definitions skill lives in a folder named after its command, so
no /principia:specify can show beside it. The four files move
unchanged, and the skills, the wiki, the notices and the tests point
at the new path.

The spec vocabulary stays in plain English, as the naming rule says:
docs/SPEC.md, SPEC-FORMAT.md, DECISIONS-FORMAT.md, ids.sh, the spec
delta and the specify-adopt slug, so no project needs a migration.

Refs: I-22
EOF
```
