---
status: done
slug: ideas-rename
created: 2026-12-07
lane: feature
mode: classic
extras: []
card: I-10
---

# Plan: Name the commands after Newton's Principia

## Context

principia is named after Newton's *Principia*, but its commands carry generic names (`/ideas`, `/constitution`, `/specify`, `/learning`, `/progress`), so the plugin has no identity of its own. Its users (the author and a friend, before any announcement) will type the new names from now on. The change is cosmetic: what users type and read, not what the commands do. This plan renames the five commands to `/propositions`, `/laws`, `/definitions`, `/lectures` and `/momentum` (`/grill` and `/principia` stay), with a clean break and no history wording, and adds a "The names" section to the wiki that states the naming rule; the folders, files and vocabulary follow later in cards I-21 to I-25.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): the assumption left untested is that no other plugin the user installs claims the bare `/laws`, `/definitions`, `/propositions`, `/lectures` or `/momentum`; the namespaced `/principia:<name>` works either way. Tasks: none.
- A2: Keep the always-loaded orchestration section within its 1700-character budget by rewording its last line, "If you are an executor subagent, ignore this section." to "Executor subagents ignore this section." (16 characters shorter), because `/definitions` is 4 characters longer than `/specify` and the section is at 1698 today. Tasks: T3. Instead: raise the budget in `tests/principia.test.ts` to 1710.
- A3: Bump the version 0.26.0 → 0.27.0 in both manifests, minor as for every `feat` before 1.0. Tasks: T7. Instead: 1.0.0 to mark the identity.
- A4: Test titles and comments that name a renamed command in words ("the progress command") are reworded too, though the old-name check would not flag them. Tasks: T2. Instead: leave the titles.
- A5: "The names" goes right after the Concepts page intro, before `## Project layout`. Tasks: T6. Instead: the end of the page.

### Files touched

- `tests/`: command-names.test.sh (new), backlog-check.test.sh, hook-guard.test.sh, progress-hooks.test.tsx, band.test.tsx, statusline.test.tsx, menu.test.tsx, title-hooks.test.ts, title-model.test.ts, principia.test.ts. The stories' checks, then the existing assertions on the new names (A4).
- `hooks/`: progress/index.tsx, menu/index.tsx, menu/layout.ts, register.tsx. The `momentum` command, the menu chip and the always-loaded rule (A2).
- `skills/`: ideas/{SKILL.md, BACKLOG-FORMAT.md, BOARD-OPS.md, check-board.sh}, learning/SKILL.md, constitution/{SKILL.md, CONSTITUTION-FORMAT.md, PRINCIPLES.md}, specify/{SKILL.md, SPEC-FORMAT.md}, grill/{PLAN-FORMAT.md, SDD.md, THEORY.md}. The `name:` lines and every mention of a renamed command.
- `docs/wiki/`: commands.md, concepts.md, pipelines.md, troubleshooting.md. Headings, anchors, mentions, and "The names" (A5).
- Root: README.md, .claude-plugin/plugin.json, .claude-plugin/marketplace.json. The commands table, the link and rule lines, the descriptions and the version (A3).
- `docs/BACKLOG.md`: cards I-21 to I-25 (added during the interview) and I-10 moved to Done.

### Risks

- Claude Code might still offer a skill under its folder name (`/principia:ideas`) next to the `name:` one: the docs say `name:` sets the command and do not say the folder name is dropped. Mitigation: S1.6 checks the `/` menu by hand; if an old name shows, stop and report before the commit.
- A missed or wrong replacement: about 140 lines across 32 files, next to paths and nouns that must not change (`skills/specify/ids.sh`, `## Constitution (v`, the Ideas column). Mitigation: S3's scan fails on any old command name left; each task's Don't list names what stays.
- Riskiest task: T6 Rename the commands in the wiki, because it holds 79 of the lines, the five headings that make the anchors, and the new section.

## User stories

### S1: The commands answer to their Newton names

Given principia is loaded, when the user types `/propositions`, `/laws`, `/definitions`, `/lectures` or `/momentum` (bare or as `/principia:<name>`), then each runs the command it names, and the `/` menu offers no principia command called `/ideas`, `/constitution`, `/specify`, `/learning` or `/progress`.
Validation: automated `bash tests/command-names.test.sh` (S1.1–S1.5); manual: S1.6

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | line 2 of `skills/ideas/SKILL.md` | `name: propositions` | user | exact |
| S1.2 | line 2 of `skills/constitution/SKILL.md` | `name: laws` | user | exact |
| S1.3 | line 2 of `skills/specify/SKILL.md` | `name: definitions` | user | exact |
| S1.4 | line 2 of `skills/learning/SKILL.md` | `name: lectures` | user | exact |
| S1.5 | the `COMMAND` constant in `hooks/progress/index.tsx` | `'momentum'` | user | exact |
| S1.6 | manual: `/reload-plugins`, then type `/principia:` | the five new names are listed; none of the five old ones is | user | — |

### S2: /momentum shows and hides the plan band

Given a session with `progressPanel` on, when the user runs `/momentum` or picks the progress chip in the `/principia` menu, then the plan band hides when shown and shows when hidden; with `progressPanel` off, no `momentum` command is registered.
Validation: automated `claude plugin test .` (tests/progress-hooks.test.tsx, tests/band.test.tsx, tests/statusline.test.tsx, tests/menu.test.tsx)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | session start, `progressPanel` on | the registered commands contain `momentum` and not `progress` | user | exact |
| S2.2 | session start, `progressPanel` off | the registered commands contain neither `momentum` nor `progress` | property: the off switch registers no command | exact |
| S2.3 | the menu's progress chip is picked | it runs `{ command: 'momentum', args: '' }` | user | exact |
| S2.4 | `momentum` is run while the band is shown | the band is hidden | property: the same toggle the band has today | exact |

### S3: No old command name is left

Given the repository after the change, when `tests/command-names.test.sh` scans every tracked file except `docs/changes/**`, `docs/BACKLOG.md` and the test itself, then no line names `/ideas`, `/constitution`, `/specify`, `/learning` or `/progress` as a command, while folder paths, menu identifiers and nouns pass.
Validation: automated `bash tests/command-names.test.sh`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | `/ideas board` | flagged | analytic: a slash command | exact |
| S3.2 | `/principia:specify adopt` | flagged | analytic: the namespaced form | exact |
| S3.3 | `[/learning](#learning)` | flagged | analytic: a wiki contents link | exact |
| S3.4 | `Commands#constitution` | flagged | analytic: the anchor of an old wiki heading | exact |
| S3.5 | `command: 'progress'` | flagged | analytic: the hook command id | exact |
| S3.6 | `bash ../ideas/backlog.sh` | not flagged | analytic: folder paths stay | exact |
| S3.7 | `skills/specify/ids.sh` | not flagged | analytic: folder paths stay | exact |
| S3.8 | `hooks/progress/index.tsx` | not flagged | analytic: folder paths stay | exact |
| S3.9 | `#plan/docs/changes/progress-export` | not flagged | analytic: a work-folder slug | exact |
| S3.10 | `<root>/learning-records/` | not flagged | analytic: a file name, not a command | exact |
| S3.11 | `{ kind: 'progress' }` | not flagged | analytic: menu identifiers stay | exact |
| S3.12 | `the Ideas column` | not flagged | analytic: nouns stay | exact |
| S3.13 | `## Constitution (v1.0, amended 2026-11-12)` | not flagged | analytic: the AGENTS.md section stays | exact |
| S3.14 | `(#14-learning-the-theory-first)` | not flagged | analytic: another heading's anchor | exact |
| S3.15 | `/grill I-10` | not flagged | analytic: /grill keeps its name | exact |
| S3.16 | every tracked file outside the exclusions | 0 lines flagged | property: no old command name remains | exact |

### S4: The names section states the rule

Given the wiki, when a reader opens Concepts, then a `## The names` section holds the confirmed table (one row each for `/definitions`, `/laws`, `/propositions`, `/momentum`, `/lectures`, `/principia`, `/grill`, in that order) and its sources line; the README links to it under the Commands table and states the naming rule in Development; no user-facing text says a command had another name.
Validation: automated `bash tests/command-names.test.sh` (S4.1–S4.4); manual: S4.5

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | `grep -c '^## The names$' docs/wiki/concepts.md` | `1` | user | exact |
| S4.2 | the first cell of each table row in that section, in order | `/definitions`, `/laws`, `/propositions`, `/momentum`, `/lectures`, `/principia`, `/grill` | user | exact |
| S4.3 | `grep -c 'wiki/Concepts#the-names' README.md` | `2` (the Commands line and the Development rule) | user | exact |
| S4.4 | the section, plus the README lines holding `Concepts#the-names`, searched case-insensitively for the words was, formerly, renamed, previously | no hit | user: the names read as if they had always been the rule | exact |
| S4.5 | manual: after the push, open the wiki's Concepts page | the section reads as confirmed; its four source links open | user | — |

### S5: The always-loaded rule stays within its budget

Given the orchestration section that principia adds to every session, when it names `/definitions`, then it holds `(/grill, /definitions, ExitPlanMode)` and is at most 1700 characters long.
Validation: automated `claude plugin test .` (tests/principia.test.ts)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | the composed `principia:orchestration` section | contains `/definitions`, does not contain `/specify` | user | exact |
| S5.2 | its length in characters | ≤ 1700 | property: the existing budget of tests/principia.test.ts | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What must a new name do? | Recall Newton or the Principia and still read in plain English as what the command does | Commands are found by typing `/` and reading names | chat |
| 2 | Which name replaces `/ideas`? | `/propositions` | The Principia's own unit; in plain English, a proposal | `decisions/01-command-name.md` |
| 3 | Rename the other commands too? | `/constitution` → `/laws`, `/specify` → `/definitions`, `/learning` → `/lectures`, `/progress` → `/momentum`; `/grill` and `/principia` stay | The identity covers the whole command list; `/grill` is too good to change and is wired into the title hook | chat |
| 4 | `/fluxion` or `/momentum`? | `/momentum` | Definition II of the Principia, and it reads as progress; "fluxion" fails the plain-English test | chat |
| 5 | How deep does the rename go? | Everything (names, folders, vocabulary), split: this plan renames the commands; I-21 to I-25 rename each vocabulary and need I-10 | About 1050 references with their own naming choices are too much for one plan | chat |
| 6 | Keep the old names working? | No: a clean break, no stubs | Not announced yet; five stubs would clutter the `/` menu | chat |
| 7 | Where does the naming map live? | A "The names" section on the wiki's Concepts page, a README line under the Commands table, the rule in README Development | The identity shows where readers look; the README stays short | chat |
| 8 | How do the names read? | As if they had always been the rule: no "was", "formerly", "renamed" or "previously" in user-facing text | The user tells their users in person | chat |

## Out of scope

- The folders and file names (`skills/ideas/`, `skills/constitution/`, `skills/specify/`, `skills/learning/`, `hooks/progress/`, CONSTITUTION-FORMAT.md, SPEC-FORMAT.md, BACKLOG-FORMAT.md), because they belong to I-21 to I-25.
- The vocabulary: the AGENTS.md Constitution section and its detect line, `docs/SPEC.md`, `docs/BACKLOG.md`, the Ideas column, the I-NN IDs, the words card, mission and band, the `progressPanel` setting, menu identifiers, the commit scope `docs(constitution)`, the work folders `constitution-<mode>` and `specify-adopt`, because each vocabulary gets its own card (I-21 to I-25).
- Renaming `/grill`, because the user keeps it.
- Stubs or aliases for the old names, because the break is clean.
- History: `docs/changes/` and the card text on `docs/BACKLOG.md` keep the old names, because they record what was.
- The glued I-09 and I-12 lines on the board, because they are unrelated.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- The rename map. Only a command name changes, in every form it takes:

  | Old | New | Wiki anchor | Namespaced |
  | --- | --- | --- | --- |
  | `/ideas` | `/propositions` | `#ideas` → `#propositions` | `/principia:ideas` → `/principia:propositions` |
  | `/constitution` | `/laws` | `#constitution` → `#laws` | `/principia:constitution` → `/principia:laws` |
  | `/specify` | `/definitions` | `#specify` → `#definitions` | `/principia:specify` → `/principia:definitions` |
  | `/learning` | `/lectures` | `#learning` → `#lectures` | `/principia:learning` → `/principia:lectures` |
  | `/progress` | `/momentum` | `#progress` → `#momentum` | `/principia:progress` → `/principia:momentum` |

  Subcommands and arguments stay: `/specify adopt` → `/definitions adopt`, `/constitution amend <change>` → `/laws amend <change>`, `/ideas board` → `/propositions board`. Fix an article the new name needs ("an /ideas board" → "a /propositions board").
- What never changes: folder and file paths (`skills/ideas/`, `../ideas/backlog.sh`, `skills/specify/ids.sh`, `../constitution/CONSTITUTION-FORMAT.md`, `hooks/progress/`, `./progress`, the `PRINCIPIA_ROOT` paths); the Ideas column and the `ideas` argument of `backlog.sh move`; the nouns constitution, spec, learning, progress, band, card, idea, mission; the line `## Constitution (v…`, the plan field `constitution:`, "Constitution check"; the setting `progressPanel` and the "Plan progress" labels; menu identifiers (`{ kind: 'progress' }`, `'progress-toggle'`, `MenuTab` `'progress'`); `registerProgress` and other code identifiers; the commit scope `docs(constitution)`; the work folders `docs/changes/constitution-<mode>/` and `docs/changes/specify-adopt/`; the learning workspace and `learning-records/` paths; the anchor `#14-learning-the-theory-first`; `/grill` and `/principia`; anything under `docs/changes/` and `docs/BACKLOG.md`.
- No history wording: never write "was", "formerly", "renamed", "previously" or "old name" about a command in any file of this plan.
- The old-name check. Paste this into bash to list the lines that still name an old command (`flag <file>...` prints `line:text`; no output means clean):

  ```bash
  N='(ideas|constitution|specify|learning|progress)'
  flag() {
    grep -nE "(^|[^A-Za-z0-9_./~>-])/$N([^A-Za-z0-9_/-]|\$)|principia:$N([^A-Za-z0-9_-]|\$)|#$N([^A-Za-z0-9_-]|\$)|[Cc][Oo][Mm][Mm][Aa][Nn][Dd]( =|:) '$N'|^name: $N\$" "$@"
  }
  ```
- Tests: `claude plugin test .` runs the TypeScript suite; `bash tests/<name>.test.sh` runs one bash test; `claude plugin validate .` checks the manifests and the skills' frontmatter.
- Executors never commit.
- Backlog: let `<backlog>` be `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md`. (a) Before each wave, read the `#plan/` of every other card carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list. (b) A failing build or test in a file outside this plan's Files is not fixed: run `<backlog> ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `<backlog> link I-10 touches <other> <file>`.

## Tasks

### T1: Write the old-name and names-section test (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/command-names.test.sh` (create)
  - `tests/backlog-check.test.sh` (read: the ok/bad style to copy)
  - `tests/plan-paths.test.sh` (read: the header and the cleanup style)
- **Instructions**:
  1. Create `tests/command-names.test.sh`, a bash script in the style of `tests/backlog-check.test.sh`: `#!/usr/bin/env bash`, the header comment `# I-10 S1, S3, S4: the commands carry their Newton names, no old command name is left, and the wiki explains the names.`, a `# Usage: bash tests/command-names.test.sh` line, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, the `ok` and `bad` functions and the `pass`/`fail` counters, and at the end `echo "$pass pass, $fail fail"` and `[ "$fail" -eq 0 ] || exit 1`.
  2. Define the matcher exactly as follows (the case cases below pin its behaviour):
     ```bash
     N='(ideas|constitution|specify|learning|progress)'
     # flag [file...]: prints the lines (grep -n) that name an old command; reads stdin with no file.
     flag() {
       grep -nE "(^|[^A-Za-z0-9_./~>-])/$N([^A-Za-z0-9_/-]|\$)|principia:$N([^A-Za-z0-9_-]|\$)|#$N([^A-Za-z0-9_-]|\$)|[Cc][Oo][Mm][Mm][Aa][Nn][Dd]( =|:) '$N'|^name: $N\$" "$@"
     }
     ```
  3. Add `case_flag <id> <flagged|clean> <text>`: it runs `printf '%s\n' "$text" | flag >/dev/null` and reports ok when the result matches the expectation (exit 0 means flagged). Add these cases, inputs verbatim:

     | Case | Input | Expected |
     | --- | --- | --- |
     | S3.1 | `/ideas board` | flagged |
     | S3.2 | `/principia:specify adopt` | flagged |
     | S3.3 | `[/learning](#learning)` | flagged |
     | S3.4 | `Commands#constitution` | flagged |
     | S3.5 | `command: 'progress'` | flagged |
     | S3.6 | `bash ../ideas/backlog.sh` | clean |
     | S3.7 | `skills/specify/ids.sh` | clean |
     | S3.8 | `hooks/progress/index.tsx` | clean |
     | S3.9 | `#plan/docs/changes/progress-export` | clean |
     | S3.10 | `<root>/learning-records/` | clean |
     | S3.11 | `{ kind: 'progress' }` | clean |
     | S3.12 | `the Ideas column` | clean |
     | S3.13 | `## Constitution (v1.0, amended 2026-11-12)` | clean |
     | S3.14 | `(#14-learning-the-theory-first)` | clean |
     | S3.15 | `/grill I-10` | clean |
  4. S3.16: list the tracked files with `git -C "$ROOT" ls-files`, drop those matching `^docs/changes/`, `^docs/BACKLOG\.md$` and `^tests/command-names\.test\.sh$`, keep the text files (`grep -Iq . "$ROOT/$f"`), run `flag` on each and prefix each hit with its path. ok when there is no hit; otherwise `bad S3.16` with the hit count and the first 10 hits.
  5. S1.1–S1.4: line 2 (`sed -n 2p`) of `skills/ideas/SKILL.md`, `skills/constitution/SKILL.md`, `skills/specify/SKILL.md`, `skills/learning/SKILL.md` must equal `name: propositions`, `name: laws`, `name: definitions`, `name: lectures`. S1.5: `grep -c "^const COMMAND = 'momentum'$" "$ROOT/hooks/progress/index.tsx"` must print `1`.
  6. Extract the section with `awk '/^## The names$/{s=1;next} /^## /{s=0} s' "$ROOT/docs/wiki/concepts.md"`. S4.1: `grep -c '^## The names$' "$ROOT/docs/wiki/concepts.md"` prints `1`. S4.2: the first cell of every section line starting with `` | `/ `` (strip `| `, the backticks and everything from the next ` |`), joined with spaces, equals `/definitions /laws /propositions /momentum /lectures /principia /grill`. S4.3: `grep -c 'wiki/Concepts#the-names' "$ROOT/README.md"` prints `2`. S4.4: the section text plus `grep 'Concepts#the-names' "$ROOT/README.md"` has no hit for `grep -inwE 'was|formerly|renamed|previously'`; it is `bad` when the section is empty.
  7. Run it. Do not edit any other file to make a check pass.
- **Acceptance criteria**:
  - [ ] `bash tests/command-names.test.sh` exits 1 and prints `ok` for S3.1 to S3.15 (they check the matcher itself, so they pass before the rename by design)
  - [ ] It prints `FAIL` for S1.1 to S1.5, S3.16 (about 140 hits) and S4.1 to S4.4, each with a message naming what it found
- **Verify**: `bash tests/command-names.test.sh` → exit 1; ok S3.1–S3.15; FAIL S1.1–S1.5, S3.16, S4.1–S4.4 (the valid red: the names, the scan and the section are still missing)
- **Don't**:
  - Edit files not listed under Files.
  - Change the matcher regex or a case's input or expected value.
  - Run the rename yourself to see the checks pass.

### T2: Point the existing tests at the new names (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/backlog-check.test.sh` (modify)
  - `tests/hook-guard.test.sh` (modify)
  - `tests/progress-hooks.test.tsx` (modify)
  - `tests/band.test.tsx` (modify)
  - `tests/statusline.test.tsx` (modify)
  - `tests/menu.test.tsx` (modify)
  - `tests/title-hooks.test.ts` (modify)
  - `tests/title-model.test.ts` (modify)
  - `tests/principia.test.ts` (modify)
- **Instructions** (each edit replaces the quoted text exactly; line numbers are today's):
  1. `tests/backlog-check.test.sh`: line 85 `grep -qE '^name: ideas$'` → `grep -qE '^name: propositions$'`; line 94 → `# S6.2: the always-loaded hook carries no /propositions or backlog text (no always-loaded tokens for /propositions).`; line 96 `'/ideas|backlog'` → `'/propositions|backlog'`; line 99 `"hooks/register.tsx mentions /ideas or the backlog"` → `"hooks/register.tsx mentions /propositions or the backlog"`. Leave line 91's path `skills/ideas/SKILL.md`.
  2. `tests/hook-guard.test.sh`: line 2 → `# S6.2: the hook guard reports a hook that mentions /propositions or the backlog.`; line 41 → `want_bad="FAIL S6.2: hooks/register.tsx mentions /propositions or the backlog"`; line 44 → `echo '// see /propositions' >> "$tmp/b.tsx"`.
  3. `tests/progress-hooks.test.tsx`: line 167 `` /** The person types `/progress`: … `` → `` /** The person types `/momentum`: … `` (rest unchanged); line 170 `command: 'progress',` → `command: 'momentum',`; line 206 test title → `'progress: session start registers momentum and lists docs/changes'`; line 210 `expect(world.registered).toContain('progress')` → `expect(world.registered).toContain('momentum')`, and add right after it `expect(world.registered).not.toContain('progress')`; line 278 `expect(world.registered).not.toContain('progress')` → `expect(world.registered).not.toContain('momentum')`, and add right after it `expect(world.registered).not.toContain('progress')`; in the test titles at lines 327, 337 and 377 replace `the progress command` with `the momentum command`. Keep the helper name `runProgress` and the `'progress: '` title prefixes.
  4. `tests/band.test.tsx`: line 682 title → `'agent rows: /momentum hiding the band gives the rows back'`; line 689 `command: 'progress',` → `command: 'momentum',`.
  5. `tests/statusline.test.tsx`: line 271 title → `'statusline: S10.2 after /momentum the row shows the plan text'`; line 277 `command: 'progress',` → `command: 'momentum',`.
  6. `tests/menu.test.tsx`: line 245 title → `'menu: the progress chip runs /momentum'`; line 251 `{ command: 'progress', args: '' }` → `{ command: 'momentum', args: '' }`. Keep `'progress-toggle'`.
  7. `tests/title-hooks.test.ts`: line 165 `'/principia:ideas'` → `'/principia:propositions'`; line 193 `'/principia:ideas I-18'` → `'/principia:propositions I-18'`. Keep line 89's `../ideas/backlog.sh`.
  8. `tests/title-model.test.ts`: line 45 `momentOf('/principia:ideas I-18')` → `momentOf('/principia:propositions I-18')`.
  9. `tests/principia.test.ts`: in the test `'the system prompt carries the orchestration section, last and session-scoped'` (line 96), after its last `expect`, add `expect(last?.text).toContain('(/grill, /definitions, ExitPlanMode)')` and `expect(last?.text).not.toContain('/specify')`.
- **Acceptance criteria**:
  - [ ] `claude plugin test .` fails only in tests that register, run or expect `momentum` (progress-hooks, band, statusline, menu) and in the orchestration test of principia.test.ts, each on an assertion or on the engine not knowing the command `momentum`
  - [ ] `bash tests/backlog-check.test.sh` prints `FAIL S6.1` and no other FAIL; `bash tests/hook-guard.test.sh` exits 0
  - [ ] No test file has a syntax or import error (every file is collected)
- **Verify**: `claude plugin test .` → fails as above, every file collected; `bash tests/backlog-check.test.sh` → exit 1 with only S6.1 failing; `bash tests/hook-guard.test.sh` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Rename test files, helpers, fixtures or the `'progress: '` title prefixes.
  - Change any assertion other than those listed.

### T3: Rename the command in the hooks

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2
- **Files**:
  - `hooks/progress/index.tsx` (modify)
  - `hooks/menu/index.tsx` (modify)
  - `hooks/menu/layout.ts` (modify)
  - `hooks/register.tsx` (modify)
- **Instructions**:
  1. `hooks/progress/index.tsx`: line 54 `const COMMAND = 'progress'` → `const COMMAND = 'momentum'`. In the header comment: line 26 `registers /progress` → `registers /momentum`; line 35 `command.run /progress:` → `command.run /momentum:`; line 37 `or /progress hid it` → `or /momentum hid it`. Keep the description `"Show or hide principia's plan band"`.
  2. `hooks/menu/index.tsx`: line 102 `await $.command.run({ command: 'progress' })` → `await $.command.run({ command: 'momentum' })`. Keep `a.kind === 'progress'` on line 101.
  3. `hooks/menu/layout.ts`: line 22 comment `// run /progress (show or hide the plan band)` → `// run /momentum (show or hide the plan band)`. Keep `{ kind: 'progress' }`.
  4. `hooks/register.tsx`, inside `ORCHESTRATION`: line 30 `(/grill, /specify, ExitPlanMode)` → `(/grill, /definitions, ExitPlanMode)`; line 41 `If you are an executor subagent, ignore this section.` → `Executor subagents ignore this section.` (keeps the section within 1700 characters). Change nothing else in the file.
- **Acceptance criteria**:
  - [ ] `claude plugin test .` → 0 fail (214 tests or more)
  - [ ] `flag hooks/progress/index.tsx hooks/menu/index.tsx hooks/menu/layout.ts hooks/register.tsx` (the function in Conventions) prints nothing
- **Verify**: `claude plugin test .` → `0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written or changed by T1 and T2, with any tool, Bash included.
  - Rename `hooks/progress/`, `registerProgress`, the atoms, the `progressPanel` option or the menu identifiers.
  - Reword any other line of `ORCHESTRATION`, `REMINDER` or `MEMORY_RULE`.

### T4: Rename /ideas and /learning in their skills

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2
- **Files**:
  - `skills/ideas/SKILL.md` (modify)
  - `skills/ideas/BACKLOG-FORMAT.md` (modify)
  - `skills/ideas/BOARD-OPS.md` (modify)
  - `skills/ideas/check-board.sh` (modify)
  - `skills/learning/SKILL.md` (modify)
- **Instructions** (replace only the command token; the rest of each line stays):
  1. `skills/ideas/SKILL.md`: line 2 `name: ideas` → `name: propositions`; line 18 `` `/ideas graph` `` → `` `/propositions graph` ``; line 84 `Warn in /ideas board` → `Warn in /propositions board`; line 110 `` `/ideas board` `` → `` `/propositions board` ``.
  2. `skills/ideas/BACKLOG-FORMAT.md`: line 3 `` `/ideas` adds cards to Ideas `` → `` `/propositions` adds cards to Ideas ``; line 34 `Warn in /ideas board` → `Warn in /propositions board`; line 82 `` by `/ideas` or `/grill` `` → `` by `/propositions` or `/grill` ``.
  3. `skills/ideas/BOARD-OPS.md`: line 3 `` The subcommands of `/ideas` `` → `` The subcommands of `/propositions` ``; line 7 `run /ideas <your ideas> first.` → `run /propositions <your ideas> first.`; line 21 `Commands: /ideas <ideas>,` → `Commands: /propositions <ideas>,`.
  4. `skills/ideas/check-board.sh`: line 2 `# Validates an /ideas backlog board` → `# Validates a /propositions backlog board` (the path on that line stays).
  5. `skills/learning/SKILL.md`: line 2 `name: learning` → `name: lectures`.
- **Acceptance criteria**:
  - [ ] `flag skills/ideas/SKILL.md skills/ideas/BACKLOG-FORMAT.md skills/ideas/BOARD-OPS.md skills/ideas/check-board.sh skills/learning/SKILL.md` prints nothing
  - [ ] `bash tests/backlog-check.test.sh` exits 0 (S6.1 now passes)
  - [ ] Lines 1 and 3 to 6 of both SKILL.md files are unchanged
- **Verify**: `bash tests/backlog-check.test.sh && bash tests/backlog-script.test.sh && bash tests/backlog-graph.test.sh` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written or changed by T1 and T2, with any tool, Bash included.
  - Touch the Ideas column, the `ideas` argument of `move`, `backlog.sh`, the descriptions or argument hints, or any path.

### T5: Rename /constitution and /specify in the skills' text

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2
- **Files**:
  - `skills/constitution/SKILL.md` (modify)
  - `skills/constitution/CONSTITUTION-FORMAT.md` (modify)
  - `skills/constitution/PRINCIPLES.md` (modify)
  - `skills/specify/SKILL.md` (modify)
  - `skills/specify/SPEC-FORMAT.md` (modify)
  - `skills/grill/PLAN-FORMAT.md` (modify)
  - `skills/grill/SDD.md` (modify)
  - `skills/grill/THEORY.md` (modify)
- **Instructions** (replace only the command token: `/constitution` → `/laws`, `/specify` → `/definitions`; the rest of each line stays):
  1. `skills/constitution/SKILL.md`: line 2 `name: constitution` → `name: laws`; line 53 `"spec: for /specify adopt"` → `"spec: for /definitions adopt"`; line 55 `` `spec: for /specify adopt` `` → `` `spec: for /definitions adopt` `` (the folder `docs/changes/constitution-adopt/` on that line stays); line 72 `` `/specify` for a project `` → `` `/definitions` for a project `` and `` `/specify adopt` for one `` → `` `/definitions adopt` for one ``.
  2. `skills/constitution/CONSTITUTION-FORMAT.md`: line 3 `` `/constitution` writes it, `/grill` and `/specify` obey it `` → `` `/laws` writes it, `/grill` and `/definitions` obey it ``; line 35 `` `/constitution amend` `` → `` `/laws amend` ``.
  3. `skills/constitution/PRINCIPLES.md`: line 3 `` Suggestions for `/constitution`. `` → `` Suggestions for `/laws`. ``
  4. `skills/specify/SKILL.md`: line 2 `name: specify` → `name: definitions`; line 12 `` that `/constitution` comes first `` → `` that `/laws` comes first `` (the link `../constitution/CONSTITUTION-FORMAT.md` stays); line 29 `` `/specify split` `` → `` `/definitions split` ``.
  5. `skills/specify/SPEC-FORMAT.md`: line 3 `` `/specify` writes it `` → `` `/definitions` writes it ``; line 9 `` run `/specify split` `` → `` run `/definitions split` ``; line 122 `` creation by `/specify` `` → `` creation by `/definitions` ``.
  6. `skills/grill/PLAN-FORMAT.md`: line 91 `` `/constitution amend` `` → `` `/laws amend` ``.
  7. `skills/grill/SDD.md`: line 12 `` (`/constitution` for AGENTS.md, `/specify` for docs/SPEC.md) `` → `` (`/laws` for AGENTS.md, `/definitions` for docs/SPEC.md) ``; line 66 `` `/constitution amend` `` → `` `/laws amend` ``.
  8. `skills/grill/THEORY.md`: line 40 `` `/specify adopt` `` → `` `/definitions adopt` ``; line 42 `` `/constitution amend` `` → `` `/laws amend` ``.
- **Acceptance criteria**:
  - [ ] `flag` on the eight files prints nothing
  - [ ] `git diff --stat` shows only these eight files, each with as many lines added as removed
- **Verify**: `bash tests/plan-paths.test.sh && bash tests/ids-script.test.sh && bash tests/in-words-check.test.sh` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written or changed by T1 and T2, with any tool, Bash included.
  - Touch `## Constitution (v`, `constitution:`, "Constitution check", `docs(constitution)`, `constitution-<mode>`, `specify-adopt` or any `../constitution/`, `../specify/`, `skills/specify/` path.

### T6: Rename the commands in the wiki and add "The names"

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
- **Instructions**:
  1. Paste the `flag` function of Conventions into bash and run `flag docs/wiki/commands.md docs/wiki/concepts.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md`. Today it prints 79 lines (commands.md 41, concepts.md 8, pipelines.md 23, troubleshooting.md 7). On each, apply the rename map of Conventions to the command token only.
  2. In `docs/wiki/commands.md`, the five headings become `## /laws` (line 19), `## /definitions` (line 75), `## /momentum` (line 247), `## /lectures` (line 280), `## /propositions` (line 297), and the contents list (lines 7–14) links them as `[/laws](#laws)`, `[/definitions](#definitions)`, `[/momentum](#momentum)`, `[/lectures](#lectures)`, `[/propositions](#propositions)`. Keep the order of sections and of the contents list.
  3. In `docs/wiki/concepts.md`, insert this section after line 5 (`` The format files in `skills/` are the source of truth; this page summarises them. ``) and its blank line, before `## Project layout`, verbatim (without the 5-space list indent below), followed by one blank line:

     ## The names

     principia takes its name from Newton's *Philosophiæ Naturalis Principia Mathematica* (1687), and so do its commands.

     | Command | From Newton | What it does |
     | --- | --- | --- |
     | `/definitions` | The Principia opens with eight Definitions (quantity of matter, quantity of motion, force), which fix what the words mean before anything is claimed. | Writes the living spec, `docs/SPEC.md`: what the system does, requirement by requirement. |
     | `/laws` | Then come the "Axioms, or Laws of Motion": three laws that every later result rests on. | Writes the numbered principles agents follow, in the Constitution section of `AGENTS.md`. |
     | `/propositions` | The three books are a numbered sequence of Propositions, each a theorem or a problem, followed by its proof. | Keeps proposals as numbered cards on `docs/BACKLOG.md`; `/grill I-NN` works one out into a plan. |
     | `/momentum` | Definition II, "the Quantity of Motion … arising from the velocity and quantity of matter conjunctly". | Shows or hides the plan band. |
     | `/lectures` | Newton taught as Lucasian Professor at Cambridge from 1669. His lectures of October 1684, *De motu corporum liber primus* (Cambridge University Library, MS Dd.9.46), were the first draft of the Principia's first book. | A tutor across sessions: a mission, curated sources, short quizzed lessons. |
     | `/principia` | The book. | Opens the menu. |
     | `/grill` | The one exception: it keeps the name of Matt Pocock's `grilling` skill, where its interview comes from. | Interviews you and writes the plan. |

     Sources: Motte's 1729 translation on Wikisource ([Definitions](https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_%281729%29/Definitions), [Axioms, or Laws of Motion](https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_%281729%29/Axioms,_or_Laws_of_Motion)); the [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/newton-principia/); the [Dictionary of National Biography, vol. 40](https://en.wikisource.org/wiki/Page:Dictionary_of_National_Biography_volume_40.djvu/386) on MS Dd.9.46.

  4. Re-read every changed sentence: it must still read as plain English (fix an article such as "an /ideas" → "a /propositions") and must not mention any former name.
- **Acceptance criteria**:
  - [ ] `flag` on the four files prints nothing
  - [ ] `grep -c '^## The names$' docs/wiki/concepts.md` → `1`, and the section is identical to the text above, without the list indent
  - [ ] `grep -n '^## /' docs/wiki/commands.md` lists `/laws`, `/definitions`, `/grill`, `/momentum`, `/principia`, `/lectures`, `/propositions` in that order
  - [ ] `grep -niwE 'formerly|renamed|previously' docs/wiki/*.md` finds nothing about a command
- **Verify**: `bash tests/command-names.test.sh` → S4.1, S4.2 and S4.4 print ok (S1, S3.16 and S4.3 may still fail until T3, T4, T5 and T7 land)
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written or changed by T1 and T2, with any tool, Bash included.
  - Reword the section, add rows, or add history ("was", "formerly", "renamed", "previously").
  - Change paths, nouns, `## Constitution (v` examples, the `#14-learning-the-theory-first` anchor, or the order of sections.

### T7: Rename the commands in the README and manifests

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2
- **Files**:
  - `README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `README.md` line 31 (mermaid): `C["/constitution<br/>how agents work"] --> S["/specify<br/>what the system does"]` → `C["/laws<br/>how agents work"] --> S["/definitions<br/>what the system does"]`.
  2. `README.md` Commands table: line 43 `` [`/constitution`](https://github.com/neuton8/principia/wiki/Commands#constitution) `` → `` [`/laws`](https://github.com/neuton8/principia/wiki/Commands#laws) ``; line 44 `/specify` and `#specify` → `/definitions` and `#definitions`; line 47 `/progress` and `#progress` → `/momentum` and `#momentum`; line 49 `/ideas` and `#ideas` → `/propositions` and `#propositions` (keep its argument hint `[ideas]`); line 50 `/learning` and `#learning` → `/lectures` and `#lectures`. The "What it does" cells stay.
  3. `README.md`: right after the table (after line 50), add a blank line and then this line, verbatim: `The commands are named after the parts of Newton's *Principia*: [the names](https://github.com/neuton8/principia/wiki/Concepts#the-names) says why.`
  4. `README.md` Development, in the paragraph that starts `The pre-commit hook runs`: after the sentence `Write paths in plans and docs relative to the repository root.` insert, on the same line, ` A new command takes its name from the Principia or from Newton's work, and gets a row in [the names](https://github.com/neuton8/principia/wiki/Concepts#the-names).`
  5. `README.md` Credits (line 135): `` The `/learning` skill is adapted `` → `` The `/lectures` skill is adapted ``.
  6. `.claude-plugin/plugin.json`: `"version": "0.26.0"` → `"version": "0.27.0"`; `"description"` → `"Opus plans and reviews, Sonnet/Haiku executors carry out approved plans. /grill, /propositions, /lectures and spec-driven development (/laws, /definitions), with a plan band, a status row, a GNOME session deck and a lean memory rule."`. Keywords stay.
  7. `.claude-plugin/marketplace.json`: the plugin's `"version": "0.26.0"` → `"version": "0.27.0"`; its `"description"` → `"Opus orchestrates, Sonnet/Haiku execute. /lectures, /grill, /laws, /definitions and /propositions; a lean auto-memory rule."`.
- **Acceptance criteria**:
  - [ ] `flag README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json` prints nothing
  - [ ] `grep -c 'wiki/Concepts#the-names' README.md` → `2`
  - [ ] `grep -c '"version": "0.27.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 each
- **Verify**: `claude plugin validate .` → passes
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written or changed by T1 and T2, with any tool, Bash included.
  - Add history wording, a changelog, or rows to the Commands table; change `/grill` or `/principia` rows.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-10` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1, T2 | Both reds are valid (T1: ok S3.1–S3.15, FAIL S1.1–S1.5, S3.16, S4.1–S4.4; T2: only the listed tests fail, every file collected) and recorded in red.md with one `sha256:` line per test file |
| 2 | T3, T4, T5, T6, T7 | Each task's Verify passes when re-run by the orchestrator; `git diff --stat` shows only the files the tasks list |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → `0 fail`, then every bash test exits 0
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → exit 0
- Automated stories: `bash tests/command-names.test.sh` (S1.1–S1.5, S3, S4.1–S4.4) → `0 fail`; `claude plugin test .` (S2, S5) → `0 fail`
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S1.6: run `/reload-plugins`, type `/principia:` and read the list: `propositions`, `laws`, `definitions`, `lectures` and `momentum` are there; `ideas`, `constitution`, `specify`, `learning` and `progress` are not
  - [ ] S4.5: read `## The names` in `docs/wiki/concepts.md` and open its four source links; after your push, the wiki's Concepts page shows the same section

## Closing

1. Final checks: run every command of `## Final verification`; each gives its expected result.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/ideas-rename/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md move I-10 done docs/changes/ideas-rename`. Check: `awk '/^## /{c=$0} /\*\*I-10\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
4. Set `status: done` in this file.
5. Post the block of `## Commit` for the user to run.

## Commit

```bash
git add README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  hooks/progress/index.tsx hooks/menu/index.tsx hooks/menu/layout.ts hooks/register.tsx \
  skills/ideas/SKILL.md skills/ideas/BACKLOG-FORMAT.md skills/ideas/BOARD-OPS.md skills/ideas/check-board.sh \
  skills/learning/SKILL.md skills/constitution/SKILL.md skills/constitution/CONSTITUTION-FORMAT.md \
  skills/constitution/PRINCIPLES.md skills/specify/SKILL.md skills/specify/SPEC-FORMAT.md \
  skills/grill/PLAN-FORMAT.md skills/grill/SDD.md skills/grill/THEORY.md \
  docs/wiki/commands.md docs/wiki/concepts.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md \
  tests/command-names.test.sh tests/backlog-check.test.sh tests/hook-guard.test.sh \
  tests/progress-hooks.test.tsx tests/band.test.tsx tests/statusline.test.tsx tests/menu.test.tsx \
  tests/title-hooks.test.ts tests/title-model.test.ts tests/principia.test.ts \
  docs/BACKLOG.md docs/changes/ideas-rename
git commit -F - <<'EOF'
feat: name the commands after Newton's Principia (v0.27.0)

/ideas, /constitution, /specify, /learning and /progress become
/propositions, /laws, /definitions, /lectures and /momentum, so the
commands carry the plugin's identity. Only the command names change;
the folders, files and vocabulary follow in I-21 to I-25. The old
names stop working. The wiki's Concepts page says where each name
comes from, and the README states the rule for new commands.

Refs: I-10
EOF
```
