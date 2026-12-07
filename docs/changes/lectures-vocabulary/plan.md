---
status: done
slug: lectures-vocabulary
created: 2026-12-07
lane: small
mode: classic
card: I-24
---

# Plan: Keep the /lectures skill in skills/lectures/ and write the plain-English naming rule

## Context

The `/lectures` command carries a Newton name since I-10, but its skill still sits in `skills/learning/`. A stray `/principia:learning` may therefore still show in the `/` menu, and the cards that rename the other vocabularies (I-21, I-22, I-23, I-25) have no written rule for how far a Newton name goes. The interview settled that rule: only commands carry Newton's names; a skill's folder takes its command's name; every other folder, file and word stays in plain English. This plan moves `skills/learning/` to `skills/lectures/` with its five files unchanged, and writes the rule into the README's Development section and the wiki's "The names" section. Nothing inside a course changes (`~/Documentos/learning/`, `MISSION.md`, `learning-records/`, `lessons/`), so the two existing courses resume as they are, with no migration.

## Review

### Assumptions

- A1: Bump the version 0.27.0 → 0.27.1 in both manifests, a patch because nothing a user types or reads in a course changes. Tasks: T2. Instead: 0.28.0.
- A2: The wiki sentence goes on its own line between the names table and the `Sources:` line. Tasks: T2. Instead: append it to the section's opening sentence.
- A3: The README rule goes in the same line as "A new command takes its name from the Principia …", right after that sentence. Tasks: T2. Instead: a paragraph of its own.

### Files touched

- `skills/`: `learning/` → `lectures/` (SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md, RESOURCES-FORMAT.md, GLOSSARY-FORMAT.md, moved unchanged). The fix.
- `tests/`: plain-names.test.sh (new), command-names.test.sh (line 88, the S1.4 path). C1–C9.
- Root: THIRD_PARTY_NOTICES (C6), README.md (C7, A3), .claude-plugin/plugin.json and .claude-plugin/marketplace.json (A1).
- `docs/wiki/`: concepts.md, the names section (C8, A2).
- `docs/BACKLOG.md`: I-24 moved to Planned, then Done; the eight `needs I-24` arrows and the split of the I-12 line made during the interview.

### Risks

- Claude Code may keep showing `/principia:learning` from a cached skill list after the move. Mitigation: C10 runs after `/reload-plugins`; if `learning` still shows, stop and report before the commit.
- A re-grilled sibling card (I-21, I-22, I-23, I-25) may plan edits to the same README line, the wiki names section, `tests/command-names.test.sh` or the manifests' version. Mitigation: their `needs I-24` arrows hold their start gate until this plan is done.
- Riskiest task: T2 Move the skill and write the rule, because it edits the long README line that I-10's checks S4.3 and S4.4 also read (exactly 2 lines linking `wiki/Concepts#the-names`, no history words).

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | `sed -n 2p skills/lectures/SKILL.md` | `name: lectures` | user: a skill's folder takes its command's name | exact |
| C2 | `test -e skills/learning` | exit 1: the path does not exist | user: the folder moves, no copy stays | exact |
| C3 | `skills/lectures/` | holds exactly `SKILL.md`, `MISSION-FORMAT.md`, `LEARNING-RECORD-FORMAT.md`, `RESOURCES-FORMAT.md`, `GLOSSARY-FORMAT.md` | user: file names stay in plain English | exact |
| C4 | `skills/lectures/SKILL.md` | still contains each of `~/Documentos/learning/<slug>/`, `MISSION.md`, `./learning-records/`, `./lessons/` | user: the names inside a course do not change, so existing courses need no migration | exact substring |
| C5 | every tracked text file except `docs/changes/`, `docs/BACKLOG.md` and `tests/plain-names.test.sh`, searched for `skills/learning` | no line | user: the old folder path is gone | exact |
| C6 | `THIRD_PARTY_NOTICES` | names `skills/lectures/ (SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md,`, and every `skills/<dir>/` it names exists | property: the MIT notice points at files that exist | exact |
| C7 | `README.md` | exactly 1 line contains "Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English." | user: the rule is written down for every card | exact substring |
| C8 | the `## The names` section of `docs/wiki/concepts.md` | exactly 1 line reads "The commands carry Newton's names; the files they write keep plain English names." | user: the rule is written down where readers look | exact line |
| C9 | `bash tests/command-names.test.sh` (S1.4 now reads `skills/lectures/SKILL.md`) | ends `… pass, 0 fail`, exit 0 | reference: I-10's naming check | exact |
| C10 | `/reload-plugins`, then type `/principia:` in the prompt | the list shows `lectures` and no `learning` | user: manual | — |
| C11 | `/lectures autoencoders` | resumes `~/Documentos/learning/autoencoders/`: says it resumes and reads that folder's `MISSION.md` | user: manual; no migration | — |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | How far does a Newton name go? | Only commands carry Newton's names; a skill's folder takes its command's name; every other folder, file and word stays in plain English | The names are about commands; the files a project or a course keeps stay in plain English, for organization | `decisions/01-names.md`, chat |
| 2 | Rename the mission, the learning record, the lessons or the course folder? | No: `MISSION.md`, `learning-records/`, `lessons/`, `~/Documentos/learning/` and the word "workspace" stay | They already read as plain English, and existing courses need no migration | `decisions/01-names.md` (C, then narrowed) |
| 3 | Write the rule down? | Yes, in the README's Development section and the wiki's "The names" section, by this plan only | I-21, I-22, I-23 and I-25 are re-grilled against it; one plan writes those lines | chat |
| 4 | Dependency arrows | I-21, I-22, I-23, I-25 need I-24 (the plain-English naming rule); I-11 to I-14 need I-24 (the skill's folder) | No plan edits `skills/learning/` after the move or writes the rule twice | chat |
| 5 | Lane | SMALL, down from FEATURE on the user's yes | After decision 1, two tasks in one module and no open alternative | chat |

## Out of scope

- Every name inside a course (`MISSION.md`, `learning-records/`, `lessons/`, `reference/`, `RESOURCES.md`, `GLOSSARY.md`, `NOTES.md`, `assets/`, `~/Documentos/learning/`) and the `*-FORMAT.md` file names, because they stay in plain English (decision 1).
- The text of the five moved files, because the move keeps every byte (C3, C4); cards I-11 to I-14 change the skill later.
- The folders of the other commands (`skills/ideas/`, `skills/constitution/`, `skills/specify/`, `hooks/progress/`), because I-21, I-22, I-23 and I-25 apply the rule themselves.
- Rewording the sibling cards on the board, because the user re-grills them.
- The uncommitted `docs/changes/laws-rename/` folder of the stopped I-21 grill, because it belongs to that card.
- The `learning` keyword in `.claude-plugin/plugin.json` and the wiki pipeline "Learning the theory first", because they name the activity, not a thing.
- History: `docs/changes/` keeps the old path, including the sha256 of `tests/command-names.test.sh` in `docs/changes/ideas-rename/red.md`.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Tests are bash scripts in the style of `tests/command-names.test.sh`: `#!/usr/bin/env bash`, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, helpers that print `ok <id>` or `FAIL <id>: <reason>`, a last line `<n> pass, <m> fail`, exit 1 when any case fails.
- Commands: `claude plugin validate .`; `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`; `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`; privacy: `bash scripts/privacy-check.sh tree`.
- No history wording in user-facing text: no "was", "formerly", "renamed", "previously" or "old name".
- Executors never commit. No home-folder path (`/home/<name>/`) in any file.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` on `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md link I-24 touches <other> <file>`.

## Tasks

### T1: Write the plain-names checks (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/plain-names.test.sh` (create)
  - `tests/command-names.test.sh` (modify: line 88 only)
  - `THIRD_PARTY_NOTICES`, `README.md`, `docs/wiki/concepts.md`, `skills/learning/SKILL.md` (read)
- **Instructions**:
  1. Create `tests/plain-names.test.sh` and make it executable (`chmod +x`). Copy the skeleton of `tests/command-names.test.sh`: shebang, `set -u`, `export LC_ALL=C`, `ROOT`, the `ok` and `bad` helpers, the summary line and exit code. Header comment: `# I-24: only commands carry Newton's names; the /lectures skill lives in skills/lectures/ and the rule is written down.` plus `# Usage: bash tests/plain-names.test.sh` and `# Exit codes: 0 all cases pass, 1 at least one case fails.`
  2. Define, as single-quoted or escaped shell strings, exactly:
     - `RULE="Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English."`
     - `WIKI="The commands carry Newton's names; the files they write keep plain English names."`
  3. Write one check per case, each reporting under its own ID (`ok C1` or `FAIL C1: …`):
     - **C1**: `sed -n 2p "$ROOT/skills/lectures/SKILL.md" 2>/dev/null` equals `name: lectures`.
     - **C2**: `"$ROOT/skills/learning"` does not exist (`[ ! -e … ]`).
     - **C3**: `ls -1 "$ROOT/skills/lectures" 2>/dev/null | sort | tr '\n' ' '` equals `GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md RESOURCES-FORMAT.md SKILL.md ` (sorted, exactly these five).
     - **C4**: `skills/lectures/SKILL.md` contains each of these four literals at least once (`grep -qF`): `~/Documentos/learning/<slug>/`, `MISSION.md`, `./learning-records/`, `./lessons/`. One `FAIL C4` names every missing literal; a missing file fails C4.
     - **C5**: for every path from `git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$'`, skip it when it is not a regular file or not text (`grep -Iq .`), then `grep -nF 'skills/learning'`. Any hit fails C5; print the count and the first 10 hits as `<path>:<line>:<text>`.
     - **C6**: both hold: (a) `grep -cF 'skills/lectures/ (SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md,' "$ROOT/THIRD_PARTY_NOTICES"` is `1`; (b) every distinct match of `grep -oE 'skills/[A-Za-z0-9_-]+/' "$ROOT/THIRD_PARTY_NOTICES"` is an existing directory under `$ROOT`. The message names what failed.
     - **C7**: `grep -cF "$RULE" "$ROOT/README.md"` is `1`.
     - **C8**: take the section of `docs/wiki/concepts.md` from the line `## The names` to the next line starting `## ` (`awk '/^## The names$/{s=1;next} /^## /{s=0} s'`); `grep -cxF "$WIKI"` on it is `1`.
  4. In `tests/command-names.test.sh` change line 88 from `check_name S1.4 skills/learning/SKILL.md 'name: lectures'` to `check_name S1.4 skills/lectures/SKILL.md 'name: lectures'`. Change nothing else in that file.
- **Acceptance criteria**:
  - [ ] `tests/plain-names.test.sh` is executable and has no syntax error (`bash -n tests/plain-names.test.sh` exits 0).
  - [ ] Run now, it prints `FAIL` for each of C1 to C8, ends `0 pass, 8 fail` and exits 1 (the move and the two sentences do not exist yet).
  - [ ] `git diff tests/command-names.test.sh` shows only line 88 changed; running that test prints `FAIL S1.4` and no other `FAIL`.
- **Verify**: `bash -n tests/plain-names.test.sh && bash tests/plain-names.test.sh; echo "exit $?"; bash tests/command-names.test.sh | grep '^FAIL'` → eight `FAIL C1` … `FAIL C8` lines, `0 pass, 8 fail`, `exit 1`, then exactly one line `FAIL S1.4: line 2 of skills/lectures/SKILL.md is '', want 'name: lectures'`.
- **Don't**:
  - Edit files not listed under Files.
  - Move, copy or edit anything under `skills/`, or write the README or wiki sentences: that is T2.
  - Change any other line of `tests/command-names.test.sh`, including its old-name cases S3.3, S3.10 and S3.14.
  - Run the code to obtain an expected value: the expected strings are given above.

### T2: Move the skill to skills/lectures/ and write the rule

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/learning/` → `skills/lectures/` (move: SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md, RESOURCES-FORMAT.md, GLOSSARY-FORMAT.md)
  - `THIRD_PARTY_NOTICES` (modify: line 3)
  - `README.md` (modify: one line of the Development section)
  - `docs/wiki/concepts.md` (modify: the `## The names` section)
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Run `git mv skills/learning skills/lectures`. Do not open or edit any of the five files.
  2. In `THIRD_PARTY_NOTICES`, line 3, replace `skills/learning/ (SKILL.md,` with `skills/lectures/ (SKILL.md,`. Nothing else in the file changes.
  3. In `README.md`, find the one line containing `A new command takes its name from the Principia or from Newton's work, and gets a row in [the names](https://github.com/neuton8/principia/wiki/Concepts#the-names).` Right after that sentence's final period, insert one space and this sentence, verbatim: `Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English.` Keep the rest of the line (`To report a vulnerability, …`) as it is, after one space.
  4. In `docs/wiki/concepts.md`, in the `## The names` section, the names table ends with the row starting ``| `/grill` |``, followed by a blank line and the line starting `Sources:`. Between that blank line and `Sources:` insert this line, verbatim, followed by one blank line: `The commands carry Newton's names; the files they write keep plain English names.`
  5. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.27.0"` to `"version": "0.27.1"`.
- **Acceptance criteria**:
  - [ ] `bash tests/plain-names.test.sh` ends `8 pass, 0 fail` and exits 0.
  - [ ] `bash tests/command-names.test.sh` ends `… pass, 0 fail` and exits 0.
  - [ ] `git diff -M --cached --name-status HEAD -- skills/` shows five `R100` lines, `skills/learning/<file>` → `skills/lectures/<file>`.
  - [ ] `grep -c '"version": "0.27.1"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 in each file.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `bash tests/plain-names.test.sh && bash tests/command-names.test.sh && claude plugin validate . && git diff -M --cached --name-status HEAD -- skills/ | grep -c '^R100'` → `8 pass, 0 fail`, `… 0 fail`, validation passes, `5`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/plain-names.test.sh` or `tests/command-names.test.sh`, with any tool, Bash included.
  - Edit any of the five moved files, or rename them.
  - Reword anything else in README.md, the wiki or THIRD_PARTY_NOTICES; add "was", "formerly", "renamed" or "previously" anywhere.
  - Touch `~/Documentos/learning/` or any folder outside the repository; touch `docs/changes/` or `docs/BACKLOG.md`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-24` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1 | Re-run T1's Verify: eight `FAIL C1`–`FAIL C8`, `0 pass, 8 fail`, and only `FAIL S1.4` in `tests/command-names.test.sh`; the red is valid and recorded in `docs/changes/lectures-vocabulary/red.md` with sha256 lines for `tests/plain-names.test.sh` and `tests/command-names.test.sh`. |
| 2 | T2 | Re-run T2's Verify. |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → every test passes
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every test passes
- `bash tests/plain-names.test.sh` → `8 pass, 0 fail` (C1–C8)
- `bash tests/command-names.test.sh` → `… pass, 0 fail` (C9)
- `bash scripts/privacy-check.sh tree` → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] C10: run `/reload-plugins`, then type `/principia:` in the prompt → the list shows `lectures` and no `learning`
  - [ ] C11: run `/lectures autoencoders` → it says it resumes `~/Documentos/learning/autoencoders/` and reads that folder's `MISSION.md`

## Closing

1. Every line of `## Final verification` passes, and the user answered ok on every manual line.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/lectures-vocabulary/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md move I-24 done`; check: `awk '/^## /{c=$0} /\*\*I-24\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
4. Set `status: done` in this file.
5. Post the block of `## Commit` for the user to run; do not run it.

## Commit

```bash
git add -A skills/
git add tests/plain-names.test.sh tests/command-names.test.sh THIRD_PARTY_NOTICES README.md docs/wiki/concepts.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/lectures-vocabulary
git commit -F - <<'EOF'
refactor(lectures): keep the skill in skills/lectures/ (v0.27.1)

The /lectures skill lives in a folder named after its command, so no
/principia:learning can show beside it. The five files move unchanged:
a course keeps ~/Documentos/learning/, MISSION.md, learning-records/
and lessons/, and existing courses resume as they are.

The README and the wiki now state the rule the other renames follow:
only commands carry Newton's names; a skill's folder takes its
command's name, and every other folder, file and word stays in plain
English.

Refs: I-24
EOF
```
