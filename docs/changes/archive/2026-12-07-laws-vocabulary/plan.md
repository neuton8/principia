---
status: done
slug: laws-vocabulary
created: 2026-12-07
lane: small
mode: classic
card: I-21
---

# Plan: Keep the /laws skill in skills/laws/

## Context

The `/laws` command carries a Newton name since I-10, but its skill still sits in `skills/constitution/`. That breaks the rule I-24 wrote into the README ("Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English."), and a stray `/principia:constitution` may show in the `/` menu. Card I-21 asked to rename the whole constitution vocabulary to Laws; the interview narrowed it, under that rule, to the skill's folder. This plan moves `skills/constitution/` to `skills/laws/` with its three files unchanged and rewrites the six lines that name the old path. The constitution vocabulary (the `## Constitution (v` section and its detect line, `CONSTITUTION-FORMAT.md`, the constitution check, the plans' `constitution:` field) stays, so no project's `AGENTS.md` needs a migration.

## Review

### Assumptions

- A1: The new cases L1–L6 go into `tests/plain-names.test.sh`, next to I-24's C1–C8, because that file is the test of the rule this plan applies. Tasks: T1. Instead: a new `tests/laws-folder.test.sh`.
- A2: Bump the version 0.28.0 → 0.28.1 in both manifests, a patch as for I-24's folder move, because nothing a user types or reads changes. Tasks: T2. Instead: 0.29.0.
- A3: L4 is a guard: it already passes before the move and must keep passing, so T1's red is L1, L2, L3, L5 and L6 failing while L4 passes. Tasks: T1. Instead: point L4 at `skills/laws/CONSTITUTION-FORMAT.md` so it fails first.

### Files touched

- `skills/`: `constitution/` → `laws/` (SKILL.md, CONSTITUTION-FORMAT.md, PRINCIPLES.md, moved unchanged); grill/PLAN-FORMAT.md, grill/SDD.md, grill/THEORY.md, specify/SKILL.md (one path each). The fix.
- `docs/wiki/`: concepts.md (line 93, the path to PRINCIPLES.md). The fix.
- `tests/`: plain-names.test.sh (L1–L6, A1), command-names.test.sh (line 86, the S1.2 path). L1–L7.
- `.claude-plugin/`: plugin.json, marketplace.json (A2).
- `docs/BACKLOG.md`: I-21 moved to Planned, then Done.

### Risks

- Claude Code may keep showing `/principia:constitution` from a cached skill list after the move. Mitigation: L9 runs after `/reload-plugins`; if `constitution` still shows, stop and report before the commit.
- The sibling cards I-22, I-23 and I-25 will move their folders the same way and may edit the same test files, the manifests' version and the `../specify/` lines of `skills/grill/`. Mitigation: they have no plan yet; whichever plan runs second re-reads these files at its wave 0.
- Riskiest task: T2 Move the skill and rewrite the paths, because `skills/grill/SDD.md:18` holds both the path that changes (`../constitution/`) and the `constitution:` field that must not; L4 and L5 catch an edit in either direction.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| L1 | `sed -n 2p skills/laws/SKILL.md` | `name: laws` | user: a skill's folder takes its command's name (I-24 rule) | exact |
| L2 | `test -e skills/constitution` | exit 1: the path does not exist | user: the folder moves, no copy stays | exact |
| L3 | `ls -1 skills/laws` | exactly `CONSTITUTION-FORMAT.md`, `PRINCIPLES.md`, `SKILL.md` | user: file names stay in plain English | exact |
| L4 | `skills/grill/SDD.md` | still contains `grep -qE '^## Constitution \(v' AGENTS.md` and `` `constitution:` field `` | user: the constitution vocabulary stays (lane choice: SMALL, the I-24 rule) | exact substring |
| L5 | every tracked text file except `docs/changes/`, `docs/BACKLOG.md` and `tests/plain-names.test.sh`, searched for `skills/constitution` and `../constitution/` | no line | user: the old folder path is gone | exact |
| L6 | every `../laws/<file>` in `skills/grill/*.md` and `skills/specify/SKILL.md`, and every `skills/laws/<file>` in `docs/wiki/concepts.md` | at least 5 such links, and each `skills/laws/<file>` exists | property: every rewritten link resolves | exact |
| L7 | `bash tests/command-names.test.sh` (S1.2 now reads `skills/laws/SKILL.md`) | ends `… pass, 0 fail`, exit 0 | reference: I-10's naming check | exact |
| L8 | `git diff --cached -M --summary` before the commit | three lines `rename skills/{constitution => laws}/<file> (100%)` | user: the three files move unchanged | exact |
| L9 | `/reload-plugins`, then type `/principia:` in the prompt | the list shows `laws` and no `constitution` | user: manual | — |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | How far does the rename go? | Only `skills/constitution/` → `skills/laws/`; the constitution vocabulary, its file names and the card's title stay | I-24's rule: only commands carry Newton's names and a skill's folder follows its command; renaming the detect line would force a migration of every `AGENTS.md` | lane dialog (SMALL), final gate |
| 2 | Wait for I-26 with a `needs` arrow? | No arrow | I-26 finished and was committed (`af59ff3`, v0.28.0) during the interview, so nothing edits `skills/constitution/` any more | chat |

## Out of scope

- The constitution vocabulary: the `## Constitution (v` heading and the SDD detect line, the `CONSTITUTION-FORMAT.md` and `PRINCIPLES.md` file names, the "constitution check", the plans' `constitution:` field, the `constitution-adopt` and `constitution-amend` change slugs (`skills/grill/changes.sh:85`), because the I-24 rule keeps every word but the command in plain English (decision 1).
- The text of the three moved files, because the move keeps every byte (L8); their links `../grill/` and `../specify/` still resolve from `skills/laws/`.
- The README rule and the wiki's "The names" section, because they already state the rule and name `/laws`.
- The folders of the other commands (`skills/specify/`, `skills/ideas/`, `hooks/progress/`), because I-22, I-23 and I-25 apply the rule themselves.
- Rewording card I-21 on the board, as for I-24's card.
- History: `docs/changes/` and its archive keep the old path, including the `sha256:` lines of `tests/plain-names.test.sh` and `tests/command-names.test.sh` in the red records of done plans.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Tests are bash scripts in the style of `tests/plain-names.test.sh`: `#!/usr/bin/env bash`, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, helpers `ok <id>` and `bad <id> <reason>` that print `ok <id>` or `FAIL <id>: <reason>`, a last line `<n> pass, <m> fail`, exit 1 when any case fails.
- Commands: `claude plugin validate .`; `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`; `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`; privacy: `bash scripts/privacy-check.sh tree`.
- No history wording in user-facing text: no "was", "formerly", "renamed", "previously" or "old name".
- Executors never commit. No home-folder path (`/home/<name>/`) in any file.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` on `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md link I-21 touches <other> <file>`.

## Tasks

### T1: Write the laws-folder checks (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/plain-names.test.sh` (modify: header comment and six new cases before the summary line)
  - `tests/command-names.test.sh` (modify: line 86 only)
  - `skills/grill/SDD.md`, `docs/wiki/concepts.md` (read)
- **Instructions**:
  1. In `tests/plain-names.test.sh`, replace the second line `# I-24: only commands carry Newton's names; the /lectures skill lives in skills/lectures/ and the rule is written down.` with `# I-24, I-21: only commands carry Newton's names; the /lectures and /laws skills live in folders named after their commands, and the rule is written down.` Keep every existing case (C1–C8) unchanged.
  2. Right before the line `echo "$pass pass, $fail fail"`, add one check per case below, each reporting under its own ID with the file's existing `ok` and `bad` helpers (`ok L1` or `FAIL L1: …`):
     - **L1**: `sed -n 2p "$ROOT/skills/laws/SKILL.md" 2>/dev/null` equals `name: laws`.
     - **L2**: `"$ROOT/skills/constitution"` does not exist (`[ ! -e … ]`).
     - **L3**: `ls -1 "$ROOT/skills/laws" 2>/dev/null | sort | tr '\n' ' '` equals `CONSTITUTION-FORMAT.md PRINCIPLES.md SKILL.md ` (sorted, exactly these three, trailing space included).
     - **L4**: `"$ROOT/skills/grill/SDD.md"` contains, with `grep -qF`, both literals `grep -qE '^## Constitution \(v' AGENTS.md` (a backslash before the opening parenthesis, as in the file) and `` `constitution:` field `` (the backticks are part of the literal). One `FAIL L4` names each missing literal.
     - **L5**: for every path from `git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$'`, skip it when it is not a regular file or not text (`grep -Iq .`), then `grep -nE 'skills/constitution|\.\./constitution/'`. Any hit fails L5; print the count and the first 10 hits as `<path>:<line>:<text>`. Mirror the existing C5 loop.
     - **L6**: collect every occurrence of `grep -ohE '\.\./laws/[A-Za-z0-9_.-]+'` over `"$ROOT"/skills/grill/*.md "$ROOT/skills/specify/SKILL.md"`, mapped to `skills/laws/<file>` (strip the leading `../`), plus every occurrence of `grep -ohE 'skills/laws/[A-Za-z0-9_.-]+'` in `"$ROOT/docs/wiki/concepts.md"`. L6 passes when there are at least 5 occurrences and each `"$ROOT/skills/laws/<file>"` is a regular file. The message gives the count and names each missing file.
  3. In `tests/command-names.test.sh` change line 86 from `check_name S1.2 skills/constitution/SKILL.md 'name: laws'` to `check_name S1.2 skills/laws/SKILL.md 'name: laws'`. Change nothing else in that file.
- **Acceptance criteria**:
  - [ ] `bash -n tests/plain-names.test.sh` exits 0.
  - [ ] Run now, `tests/plain-names.test.sh` prints `ok C1` … `ok C8` and `ok L4`, prints `FAIL` for L1, L2, L3, L5 and L6, ends `9 pass, 5 fail` and exits 1. L4 passes by design: it guards the vocabulary the move must not rename.
  - [ ] `git diff tests/command-names.test.sh` shows only line 86 changed; running that test prints `FAIL S1.2` and no other `FAIL`.
- **Verify**: `bash -n tests/plain-names.test.sh && bash tests/plain-names.test.sh; echo "exit $?"; bash tests/command-names.test.sh | grep '^FAIL'` → `FAIL L1`, `FAIL L2`, `FAIL L3`, `FAIL L5` (5 hits), `FAIL L6` (0 occurrences), `9 pass, 5 fail`, `exit 1`, then exactly one line `FAIL S1.2: line 2 of skills/laws/SKILL.md is '', want 'name: laws'`.
- **Don't**:
  - Edit files not listed under Files.
  - Move, copy or edit anything under `skills/`, `docs/wiki/` or `.claude-plugin/`: that is T2.
  - Change cases C1–C8 of `tests/plain-names.test.sh` or any other line of `tests/command-names.test.sh`, including its old-name cases (S3.4 `Commands#constitution`, S3.13 `## Constitution (v1.0, …)`).
  - Run the code to obtain an expected value: the expected strings are given above.

### T2: Move the skill to skills/laws/ and rewrite the paths

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/constitution/` → `skills/laws/` (move: SKILL.md, CONSTITUTION-FORMAT.md, PRINCIPLES.md)
  - `skills/grill/PLAN-FORMAT.md`, `skills/grill/SDD.md`, `skills/grill/THEORY.md`, `skills/specify/SKILL.md` (modify: one path each)
  - `docs/wiki/concepts.md` (modify: line 93)
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Run `git mv skills/constitution skills/laws`. Do not open or edit any of the three files.
  2. In each of these four files, replace the one occurrence of `../constitution/CONSTITUTION-FORMAT.md` with `../laws/CONSTITUTION-FORMAT.md` and change nothing else on the line:
     - `skills/grill/PLAN-FORMAT.md` (line 283)
     - `skills/grill/SDD.md` (line 18; the same line also says `` `constitution:` field ``: leave that word as it is)
     - `skills/grill/THEORY.md` (line 36)
     - `skills/specify/SKILL.md` (line 12, inside the link `[CONSTITUTION-FORMAT.md](../constitution/CONSTITUTION-FORMAT.md)`; the link text stays)
  3. In `docs/wiki/concepts.md`, line 93, replace `skills/constitution/PRINCIPLES.md` with `skills/laws/PRINCIPLES.md`.
  4. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.28.0"` to `"version": "0.28.1"`.
- **Acceptance criteria**:
  - [ ] `bash tests/plain-names.test.sh` ends `14 pass, 0 fail` and exits 0.
  - [ ] `bash tests/command-names.test.sh` ends `… pass, 0 fail` and exits 0.
  - [ ] `git diff --cached -M --summary` prints exactly three lines, each `rename skills/{constitution => laws}/<file> (100%)`, for CONSTITUTION-FORMAT.md, PRINCIPLES.md and SKILL.md.
  - [ ] `grep -c '"version": "0.28.1"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 in each file.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `bash tests/plain-names.test.sh && bash tests/command-names.test.sh && claude plugin validate . && git diff --cached -M --summary | grep -c '^ rename skills/{constitution => laws}/.* (100%)$'` → `14 pass, 0 fail`, `… 0 fail`, validation passes, `3`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/plain-names.test.sh` or `tests/command-names.test.sh`, with any tool, Bash included.
  - Edit or rename any of the three moved files.
  - Rename any other "constitution" word: the `## Constitution (v` heading, the detect line, `CONSTITUTION-FORMAT.md`, `PRINCIPLES.md`, "constitution check", the `constitution:` field, the `constitution-*` slugs in `skills/grill/changes.sh`.
  - Add "was", "formerly", "renamed" or "previously" anywhere; touch `docs/changes/` or `docs/BACKLOG.md`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-21` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1 | Re-run T1's Verify: `FAIL` for L1, L2, L3, L5 and L6, `ok L4` (a guard, passing by design), `9 pass, 5 fail`, and only `FAIL S1.2` in `tests/command-names.test.sh`; the red is valid and recorded in `docs/changes/archive/2026-12-07-laws-vocabulary/red.md` with sha256 lines for `tests/plain-names.test.sh` and `tests/command-names.test.sh`; `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check laws-vocabulary` exits 0. |
| 2 | T2 | Re-run T2's Verify; `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check laws-vocabulary` exits 0. |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → every test passes
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every test passes
- `bash tests/plain-names.test.sh` → `14 pass, 0 fail` (C1–C8, L1–L6)
- `bash tests/command-names.test.sh` → `… pass, 0 fail` (L7)
- `git diff --cached -M --summary` → three `rename skills/{constitution => laws}/<file> (100%)` lines (L8)
- `bash scripts/privacy-check.sh tree` → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] L9: run `/reload-plugins`, then type `/principia:` in the prompt → the list shows `laws` and no `constitution`

## Closing

1. Every line of `## Final verification` passes, and the user answered ok on every manual line.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/archive/2026-12-07-laws-vocabulary/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. Set `status: done` in this file, then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check laws-vocabulary` → exit 0, no output; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" archive laws-vocabulary`, which moves `docs/changes/laws-vocabulary` to `docs/changes/archive/YYYY-MM-DD-laws-vocabulary` and rewrites the plan's links.
4. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md move I-21 done docs/changes/archive/YYYY-MM-DD-laws-vocabulary`; check: `awk '/^## /{c=$0} /\*\*I-21\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user to run, with `YYYY-MM-DD` replaced by the archive folder's date; do not run it.

## Commit

```bash
git add -A skills/
git add tests/plain-names.test.sh tests/command-names.test.sh docs/wiki/concepts.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/archive/YYYY-MM-DD-laws-vocabulary
git commit -F - <<'EOF'
refactor(laws): keep the skill in skills/laws/ (v0.28.1)

The /laws skill lives in a folder named after its command, so no
/principia:constitution can show beside it. The three files move
unchanged, and the skills and the wiki point at the new path.

The constitution vocabulary stays in plain English, as the naming
rule says: the Constitution section of AGENTS.md, its detect line,
CONSTITUTION-FORMAT.md and the plans' constitution: field, so no
project needs a migration.

Refs: I-21
EOF
```
