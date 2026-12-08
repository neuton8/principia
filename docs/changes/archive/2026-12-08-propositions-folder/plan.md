---
status: done
slug: propositions-folder
created: 2026-12-08
lane: small
mode: classic
card: I-23
---

# Plan: Keep the /propositions skill in skills/propositions/

## Context

The `/propositions` command has carried a Newton name since I-10, but its skill still sits in `skills/ideas/`. That breaks the rule I-24 wrote into the README ("Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English."), and a stray `/principia:ideas` may show in the `/` menu. Card I-23 asked to rename the whole backlog vocabulary to Propositions; under that rule the interview narrowed it to the skill's folder. This plan moves `skills/ideas/` to `skills/propositions/` with its six files, rewrites the one line in three of them that names their own folder, and rewrites the 15 lines in 9 other files that point at the old path. No compatibility link stays: the two approved plans in other projects that called the old path were dropped during the interview. The board vocabulary stays (`docs/BACKLOG.md`, the Ideas column, the word card, the I-NN IDs), so no project's board needs a migration.

## Review

### Assumptions

- A1: The new cases P1–P6 go into `tests/plain-names.test.sh`, after D6, because that file tests the rule this plan applies. Tasks: T1. Instead: a new `tests/propositions-folder.test.sh`.
- A2: P4 is a guard. It reads `skills/*/check-board.sh` (a glob that matches the folder before and after the move) and two files of `skills/grill/`, so it passes before and after T2, and T1's red is P1, P2, P3, P5 and P6 failing while P4 passes. Tasks: T1. Instead: point P4 at `skills/propositions/check-board.sh` only, so it fails first.
- A3: T2, not T1, rewrites the path lines of `tests/backlog-check.test.sh`, `tests/backlog-graph.test.sh` and `tests/backlog-script.test.sh`. Rewriting them in T1 would make these tests fail on a missing file, which is not a valid red. P5 fails on these lines until T2. Tasks: T2. Instead: rewrite them in T1 and record that failure as their red.
- A4: `tests/plan-paths.test.sh` line 82 and `tests/title-hooks.test.ts` line 98 are input strings whose outcome does not depend on the folder name (`hooks/title/model.ts` only matches `backlog.sh`). T2 rewrites them to `propositions` instead of leaving them out of P5's scan. Tasks: T2. Instead: keep them and add both files to P5's exclusions.
- A5: Bump the version 0.28.2 → 0.28.3 in both manifests, a patch as for the other folder moves (I-24, I-21, I-22), because nothing a user types changes. Tasks: T2. Instead: 0.29.0.
- A6: `PRINCIPIA_ROOT` points at this clone (the marketplace's source is `./`), so wave 0 calls `skills/ideas/backlog.sh` through it before the move and Closing calls `skills/propositions/backlog.sh` after it. Tasks: wave 0, Closing. Instead: call `bash skills/<folder>/backlog.sh` from the working tree.

### Files touched

- `skills/`: `ideas/` → `propositions/` (SKILL.md, BOARD-OPS.md and graph.html moved unchanged; BACKLOG-FORMAT.md, backlog.sh and check-board.sh with one line each); grill/SKILL.md, grill/PLAN-FORMAT.md (one line each). The fix.
- `docs/wiki/`: commands.md (lines 299, 317, 319, 320), concepts.md (line 226). The fix.
- `tests/`: plain-names.test.sh (P1–P6 and line 2; A1, A2), command-names.test.sh (line 85), backlog-check.test.sh (lines 6, 81, 91), backlog-graph.test.sh (line 6), backlog-script.test.sh (lines 6, 7) (A3), plan-paths.test.sh (line 82) and title-hooks.test.ts (line 98) (A4).
- `.claude-plugin/`: plugin.json, marketplace.json (A5).
- `docs/BACKLOG.md`: I-23 moved to Planned, then Done.

### Risks

- A Claude Code window opened before the move keeps the old skill text (`../ideas/backlog.sh`) and its board commands fail with "No such file" until `/reload-plugins`. Mitigation: P10 runs after `/reload-plugins`; if `ideas` still shows in the `/principia:` list, stop and report before the commit.
- The sibling card I-25 will move `hooks/progress/` and may edit `tests/plain-names.test.sh` and the manifests' version. Mitigation: I-25 has no plan yet; whichever plan runs second re-reads these files at its wave 0.
- Riskiest task: T2 Move the skill and rewrite the paths, because its `sed` runs over `skills/grill/SKILL.md` and `skills/grill/PLAN-FORMAT.md`, whose rewritten lines also hold the board vocabulary that must stay (`<root>/docs/BACKLOG.md`, `^I-[0-9]+$`, `card: I-NN`). P4 and P5 catch an edit in either direction.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| P1 | `sed -n 2p skills/propositions/SKILL.md` | `name: propositions` | user: a skill's folder takes its command's name (I-24 rule) | exact |
| P2 | `test -e skills/ideas`, `test -L skills/ideas` | both exit 1: no folder, copy or symlink stays | user: no compatibility link (decision 2) | exact |
| P3 | `ls -1 skills/propositions` in the C locale, sorted; `test -x` on `skills/propositions/backlog.sh` and `skills/propositions/check-board.sh` | exactly `BACKLOG-FORMAT.md BOARD-OPS.md SKILL.md backlog.sh check-board.sh graph.html`; both scripts executable | user: file names stay in plain English; property: `git mv` keeps mode 100755 | exact |
| P4 | `skills/*/check-board.sh`, `skills/grill/SKILL.md`, `skills/grill/PLAN-FORMAT.md` | still contain `\|Ideas\|Planned\|Done\|Dropped` (check-board.sh), `` `<root>/docs/BACKLOG.md` `` and `` `^I-[0-9]+$` `` (SKILL.md), `` `card: I-NN` `` (PLAN-FORMAT.md) | user: the board vocabulary stays (lane choice SMALL, I-24 rule) | exact substring |
| P5 | every tracked text file except `docs/changes/`, `docs/BACKLOG.md`, `tests/plain-names.test.sh` and `tests/command-names.test.sh`, searched for `skills/ideas\|\.\./ideas/` | no line (18 before the move) | user: the old folder path is gone, the three self-references included (decision 3) | exact |
| P6 | every `../propositions/<file>` and `skills/propositions/<file>` in `skills/grill/*.md` and `docs/wiki/*.md` | at least 10 occurrences, and each `skills/propositions/<file>` is a regular file | property: every rewritten link resolves | exact |
| P7 | `bash tests/command-names.test.sh` (S1.1 reads `skills/propositions/SKILL.md`) | ends `25 pass, 0 fail` | reference: I-10's naming check | exact |
| P8 | `bash tests/backlog-check.test.sh`, `bash tests/backlog-graph.test.sh`, `bash tests/backlog-script.test.sh`, `bash tests/plan-paths.test.sh` and `claude plugin test .` (title-hooks included), with their paths pointing at `skills/propositions/` | all exit 0 | reference: the existing tests of the board scripts | exact |
| P9 | `git diff HEAD -M --numstat -- skills/ \| grep 'ideas => propositions'` before the commit | six lines: `0 0` for BOARD-OPS.md, SKILL.md and graph.html; `1 1` for BACKLOG-FORMAT.md, backlog.sh and check-board.sh | user: three files move unchanged, the other three change their one self-reference line (decision 3) | exact |
| P10 | `/reload-plugins`, then type `/principia:` in the prompt | the list shows `propositions` and no `ideas` | user: manual | — |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | How far does the rename go? | Only `skills/ideas/` → `skills/propositions/`. The board vocabulary, the file names and the card's title stay | I-24's rule: only commands carry Newton's names, and a skill's folder follows its command. Renaming `docs/BACKLOG.md`, the Ideas column, the word card or the I-NN IDs would force a migration of every project's board | lane dialog (SMALL), final gate |
| 2 | Keep a compatibility link for plans that call `skills/ideas/backlog.sh`? | No: no symlink, no shim folder, no rewrite step in Closing | The only open plans that called the old path (two approved plans in other projects) were dropped and deleted during the interview. A shim folder breaks the rule, and a symlink could make Claude Code load the skill twice | chat |
| 3 | The three moved files that name their own folder | Rewrite that one line in each (`BACKLOG-FORMAT.md` line 123, `backlog.sh` line 2, `check-board.sh` line 2); the other three move byte for byte | Byte-identical files would keep three pointers to a folder that no longer exists; P9 still shows that nothing else changed | chat |

## Out of scope

- The board vocabulary (decision 1): `docs/BACKLOG.md`; the file names `BACKLOG-FORMAT.md`, `BOARD-OPS.md`, `backlog.sh`, `check-board.sh`, `graph.html`; the Ideas column and the `ideas` operand of `backlog.sh move` (`backlog.sh` line 672); the word card, the I-NN IDs and the phrase "idea graph".
- The text of SKILL.md, BOARD-OPS.md and graph.html, which move byte for byte (P9). Their `../grill/` and `./` links still resolve from `skills/propositions/`.
- The old-name scanner in `tests/command-names.test.sh` (line 23's list, S3.1 `/ideas board`, S3.6 `bash ../ideas/backlog.sh`): they are inputs to the check that the old command name is gone.
- Plans of other projects (decision 2). History: `docs/changes/` and its archive keep the old path.
- `hooks/progress/` and the progress vocabulary: card I-25.
- Rewording card I-23 on the board, as for I-21, I-22 and I-24.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Tests are bash scripts in the style of `tests/plain-names.test.sh`: `#!/usr/bin/env bash`, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, helpers `ok <id>` and `bad <id> <reason>` that print `ok <id>` or `FAIL <id>: <reason>`, a last line `<n> pass, <m> fail`, exit 1 when any case fails.
- Commands: `claude plugin validate .`; `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`; `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`; privacy: `bash scripts/privacy-check.sh tree`.
- No history wording in user-facing text: no "was", "formerly", "renamed", "previously" or "old name".
- Executors never commit. No home-folder path (`/home/<name>/`) in any file.
- `<backlog>` is `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/ideas/backlog.sh -b docs/BACKLOG.md` until T2 has moved the folder, and `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/propositions/backlog.sh -b docs/BACKLOG.md` after it.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` on `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `<backlog> ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `<backlog> link I-23 touches <other> <file>`.

## Tasks

### T1: Write the propositions-folder checks (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/plain-names.test.sh` (modify: line 2, and six new cases before the summary line)
  - `tests/command-names.test.sh` (modify: line 85 only)
  - `skills/grill/SKILL.md`, `skills/grill/PLAN-FORMAT.md`, `skills/ideas/check-board.sh` (read)
- **Instructions**:
  1. In `tests/plain-names.test.sh`, replace line 2 `# I-24, I-21, I-22: only commands carry Newton's names; the /lectures, /laws and /definitions skills live in folders named after their commands, and the rule is written down.` with `# I-24, I-21, I-22, I-23: only commands carry Newton's names; the /lectures, /laws, /definitions and /propositions skills live in folders named after their commands, and the rule is written down.`
  2. In the same file, right before the line `echo "$pass pass, $fail fail"`, add one check per case below. Each reports under its own ID with the file's existing `ok` and `bad` helpers (`ok P1` or `FAIL P1: …`), with a one-line `# P<n>: …` comment above it, in the style of cases D1–D6 just above:
     - **P1**: `got="$(sed -n 2p "$ROOT/skills/propositions/SKILL.md" 2>/dev/null)"` equals `name: propositions`. The message is `line 2 of skills/propositions/SKILL.md is '$got', want 'name: propositions'`.
     - **P2**: `[ ! -e "$ROOT/skills/ideas" ] && [ ! -L "$ROOT/skills/ideas" ]`. The message is `skills/ideas still exists`.
     - **P3**: `got="$(ls -1 "$ROOT/skills/propositions" 2>/dev/null | sort | tr '\n' ' ')"` equals `BACKLOG-FORMAT.md BOARD-OPS.md SKILL.md backlog.sh check-board.sh graph.html ` (sorted in the C locale the file already exports, exactly these six, trailing space included); then both `[ -x "$ROOT/skills/propositions/backlog.sh" ]` and `[ -x "$ROOT/skills/propositions/check-board.sh" ]`. Follow D3's shape: one `bad P3` for a wrong listing (`skills/propositions holds [$got], want [$want]`), else one `bad P3` naming the script that is not executable, else `ok P3`.
     - **P4**: a guard that already passes. `grep -qF --` must find each of these four literals; write each in single quotes so the backticks and `$` stay literal:
       - `|Ideas|Planned|Done|Dropped` in `"$ROOT"/skills/*/check-board.sh` (the glob matches the folder before and after the move);
       - `` `<root>/docs/BACKLOG.md` `` (backtick, `<root>/docs/BACKLOG.md`, backtick) in `"$ROOT/skills/grill/SKILL.md"`;
       - `` `^I-[0-9]+$` `` (backtick, `^I-[0-9]+$`, backtick) in `"$ROOT/skills/grill/SKILL.md"`;
       - `` `card: I-NN` `` (backtick, `card: I-NN`, backtick) in `"$ROOT/skills/grill/PLAN-FORMAT.md"`.
       Collect the missing ones as in L4 (`missing="$missing [$lit]"`) and report one `bad P4 "lacks:$missing"`, else `ok P4`.
     - **P5**: copy the D5 block (the `# D5:` comment through its `fi`) and change only the pattern to `grep -nE 'skills/ideas|\.\./ideas/'`, the IDs to P5 and the comment to `# P5: no tracked text file still names the skills/ideas folder or links into ../ideas/ (change records and the backlog excepted).`. Keep D5's exclusion list exactly: `'^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$|^tests/command-names\.test\.sh$'`. Any hit fails P5 with `$n hits naming the old folder: <first 10 hits joined by |>`.
     - **P6**: copy the D6 block and change: the pattern to `grep -ohE '(\.\./|skills/)propositions/[A-Za-z0-9_.-]+'`, the files to `"$ROOT"/skills/grill/*.md "$ROOT"/docs/wiki/*.md` (with `2>/dev/null`), the `sed` to `'s|^\.\./|skills/|'` as in D6, the minimum to 10, the IDs to P6. The message is `$count occurrences (want at least 10); missing files:$absent`.
  3. In `tests/command-names.test.sh` change line 85 from `check_name S1.1 skills/ideas/SKILL.md 'name: propositions'` to `check_name S1.1 skills/propositions/SKILL.md 'name: propositions'`. Change nothing else in that file.
- **Acceptance criteria**:
  - [ ] `bash -n tests/plain-names.test.sh` exits 0.
  - [ ] Run now, `tests/plain-names.test.sh` prints `ok` for C1–C8, L1–L6, D1–D6 and P4; it prints `FAIL P1` (`line 2 of skills/propositions/SKILL.md is '', want 'name: propositions'`), `FAIL P2: skills/ideas still exists`, `FAIL P3` (`skills/propositions holds [], want [...]`), `FAIL P5` (`18 hits naming the old folder`) and `FAIL P6` (`0 occurrences (want at least 10)`); it ends `21 pass, 5 fail` and exits 1. P4 passes by design: it guards the vocabulary the move must not rename.
  - [ ] `bash tests/command-names.test.sh` prints `ok S3.16`: no new line in plain-names trips the old-name scanner (no `/ideas` after a space or at a line start, no `principia:ideas`, `#ideas` or `name: ideas`).
  - [ ] `git diff tests/command-names.test.sh` shows only line 85 changed, and running that test prints `FAIL S1.1` and no other `FAIL`.
- **Verify**: `bash -n tests/plain-names.test.sh && bash tests/plain-names.test.sh; echo "exit $?"; bash tests/command-names.test.sh | grep -E '^FAIL|pass,'` → `FAIL P1: line 2 of skills/propositions/SKILL.md is '', want 'name: propositions'`, `FAIL P2: skills/ideas still exists`, `FAIL P3`, `FAIL P5: 18 hits naming the old folder: …`, `FAIL P6: 0 occurrences (want at least 10); missing files:`, `21 pass, 5 fail`, `exit 1`, then `FAIL S1.1: line 2 of skills/propositions/SKILL.md is '', want 'name: propositions'` and `24 pass, 1 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Move, copy or edit anything under `skills/`, `docs/wiki/`, `.claude-plugin/` or the other tests: that is T2.
  - Change cases C1–C8, L1–L6 or D1–D6 of `tests/plain-names.test.sh`, or any other line of `tests/command-names.test.sh`, including its old-name cases (line 23's list, S3.1 `/ideas board`, S3.6 `bash ../ideas/backlog.sh`).
  - Run the code to obtain an expected value: the expected strings are given above.

### T2: Move the skill to skills/propositions/ and rewrite the paths

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/ideas/` → `skills/propositions/` (move: BACKLOG-FORMAT.md, BOARD-OPS.md, SKILL.md, backlog.sh, check-board.sh, graph.html)
  - `skills/propositions/BACKLOG-FORMAT.md` (line 123), `skills/propositions/backlog.sh` (line 2), `skills/propositions/check-board.sh` (line 2) (modify: that line only)
  - `skills/grill/SKILL.md`, `skills/grill/PLAN-FORMAT.md` (modify: the paths)
  - `docs/wiki/commands.md`, `docs/wiki/concepts.md` (modify: the paths)
  - `tests/backlog-check.test.sh`, `tests/backlog-graph.test.sh`, `tests/backlog-script.test.sh`, `tests/plan-paths.test.sh`, `tests/title-hooks.test.ts` (modify: the path lines only)
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Run `git mv skills/ideas skills/propositions`. Do not open SKILL.md, BOARD-OPS.md or graph.html.
  2. Run `sed -i -e 's|\.\./ideas/|../propositions/|g' -e 's|skills/ideas|skills/propositions|g' skills/propositions/BACKLOG-FORMAT.md skills/propositions/backlog.sh skills/propositions/check-board.sh skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md docs/wiki/commands.md docs/wiki/concepts.md tests/backlog-check.test.sh tests/backlog-graph.test.sh tests/backlog-script.test.sh tests/plan-paths.test.sh tests/title-hooks.test.ts`. It changes these 18 lines and no others:
     - `skills/propositions/BACKLOG-FORMAT.md` line 123 (`bash <skills/propositions>/backlog.sh …`); `skills/propositions/backlog.sh` line 2 and `skills/propositions/check-board.sh` line 2 (`(skills/propositions/BACKLOG-FORMAT.md)`)
     - `skills/grill/SKILL.md` line 26 (three paths); `skills/grill/PLAN-FORMAT.md` line 272 (two paths)
     - `docs/wiki/commands.md` lines 299, 317, 319, 320; `docs/wiki/concepts.md` line 226
     - `tests/backlog-check.test.sh` lines 6, 81, 91; `tests/backlog-graph.test.sh` line 6; `tests/backlog-script.test.sh` lines 6, 7
     - `tests/plan-paths.test.sh` line 82; `tests/title-hooks.test.ts` line 98 (`bash /p/skills/grill/../propositions/backlog.sh …`)
  3. Check with `git diff HEAD -M --numstat`: each of the twelve files above shows equal added and removed counts that match the line counts listed (1, 3 for backlog-check, 2 for backlog-script, 4 for commands.md), and no other file changes besides the two tests T1 edited. The words `Ideas`, `ideas)`, `docs/BACKLOG.md`, `I-NN` and `card` elsewhere on these lines stay as they are.
  4. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.28.2"` to `"version": "0.28.3"`.
- **Acceptance criteria**:
  - [ ] `bash tests/plain-names.test.sh` ends `26 pass, 0 fail` and exits 0.
  - [ ] `bash tests/command-names.test.sh` ends `25 pass, 0 fail` and exits 0.
  - [ ] `bash tests/backlog-check.test.sh`, `bash tests/backlog-graph.test.sh`, `bash tests/backlog-script.test.sh` and `bash tests/plan-paths.test.sh` each exit 0, and `claude plugin test .` passes.
  - [ ] `git diff HEAD -M --numstat -- skills/ | grep 'ideas => propositions'` prints exactly six lines: `0	0` for BOARD-OPS.md, SKILL.md and graph.html, `1	1` for BACKLOG-FORMAT.md, backlog.sh and check-board.sh, each path written `skills/{ideas => propositions}/<file>`.
  - [ ] `grep -c '"version": "0.28.3"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 in each file.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `bash tests/plain-names.test.sh && bash tests/command-names.test.sh && for t in backlog-check backlog-graph backlog-script plan-paths; do bash tests/$t.test.sh >/dev/null || echo "FAIL $t"; done; claude plugin validate . && git diff HEAD -M --numstat -- skills/ | grep 'ideas => propositions'` → `26 pass, 0 fail`, `25 pass, 0 fail`, no `FAIL` line, validation passes, then the six numstat lines (three `0	0`, three `1	1`).
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/plain-names.test.sh` or `tests/command-names.test.sh`, with any tool, Bash included.
  - Edit SKILL.md, BOARD-OPS.md or graph.html in the moved folder, or any line but the one named in BACKLOG-FORMAT.md, backlog.sh and check-board.sh.
  - Rename any other "ideas" or board word: the Ideas column, the `ideas` operand of `move` (`backlog.sh` line 672), the file names, `docs/BACKLOG.md`, card, I-NN, "idea graph".
  - Add a `skills/ideas` symlink or copy.
  - Add "was", "formerly", "renamed" or "previously" anywhere; touch `docs/changes/` or `docs/BACKLOG.md`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/ideas/backlog.sh -b docs/BACKLOG.md start I-23` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1 | Re-run T1's Verify: `FAIL` for P1, P2, P3, P5 and P6, `ok P4` (a guard, passing by design), `21 pass, 5 fail`, and only `FAIL S1.1` in `tests/command-names.test.sh`. The red is valid and recorded in `docs/changes/archive/2026-12-08-propositions-folder/red.md` with sha256 lines for `tests/plain-names.test.sh` and `tests/command-names.test.sh`. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check propositions-folder` exits 0. |
| 2 | T2 | Re-run T2's Verify; `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check propositions-folder` exits 0. |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → every test passes (P8)
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every test passes
- `bash tests/plain-names.test.sh` → `26 pass, 0 fail` (C1–C8, L1–L6, D1–D6, P1–P6)
- `bash tests/command-names.test.sh` → `25 pass, 0 fail` (P7)
- `git diff HEAD -M --numstat -- skills/ | grep 'ideas => propositions'` → six lines: `0	0` for BOARD-OPS.md, SKILL.md, graph.html; `1	1` for BACKLOG-FORMAT.md, backlog.sh, check-board.sh (P9)
- `bash scripts/privacy-check.sh tree` → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] P10: run `/reload-plugins`, then type `/principia:` in the prompt → the list shows `propositions` and no `ideas`

## Closing

1. Every line of `## Final verification` passes, and the user answered ok on every manual line.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/archive/2026-12-08-propositions-folder/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. Set `status: done` in this file, then `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check propositions-folder` → exit 0, no output; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh archive propositions-folder`, which moves `docs/changes/propositions-folder` to `docs/changes/archive/YYYY-MM-DD-propositions-folder` and rewrites the plan's links.
4. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/propositions/backlog.sh -b docs/BACKLOG.md move I-23 done docs/changes/archive/YYYY-MM-DD-propositions-folder`; check: `awk '/^## /{c=$0} /\*\*I-23\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user to run, with `YYYY-MM-DD` replaced by the archive folder's date; do not run it.

## Commit

```bash
git add -A skills/
git add tests/plain-names.test.sh tests/command-names.test.sh tests/backlog-check.test.sh tests/backlog-graph.test.sh tests/backlog-script.test.sh tests/plan-paths.test.sh tests/title-hooks.test.ts docs/wiki/commands.md docs/wiki/concepts.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/archive/YYYY-MM-DD-propositions-folder
git commit -F - <<'EOF'
refactor(propositions): keep the skill in skills/propositions/ (v0.28.3)

The /propositions skill lives in a folder named after its command, so
no /principia:ideas can show beside it. Three files move unchanged;
BACKLOG-FORMAT.md, backlog.sh and check-board.sh change the one line
that names their own folder. The grill skill, the wiki and the tests
point at the new path.

The board vocabulary stays in plain English, as the naming rule says:
docs/BACKLOG.md, the Ideas column, cards and their I-NN IDs, so no
project's board needs a migration.

Refs: I-23
EOF
```
