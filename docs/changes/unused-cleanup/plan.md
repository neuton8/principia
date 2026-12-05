---
status: done
slug: unused-cleanup
created: 2026-12-01
lane: feature
mode: classic
extras: []
card: I-16
---

# Plan: Cut the unused parts of principia and give its docs one command list

## Context

Usage over the last 30 days (317 sessions, 44 projects) shows that `/grill`, the executors, SDD, theory, Tree of Thought, `/ideas` and `/learning` are in use, while `/prune` never ran, `/verify` ran twice, and `/ideas export` and `review` never ran. The plugin also carries a `planBand` setting that overlaps `progressPanel`, pane-era code in the hooks, about 1.2 MB of committed prototypes, and four command lists that contradict each other. The goal is less for the user to remember and less to maintain, with no change to what `/grill`, SDD, theory, `/learning`, `/constitution` or `/specify` do. Approach: one v0.22.0 change in waves. Delete the unused pieces (keeping `check-in-words.sh` by moving it into `skills/grill/`), let an SDD plan's Closing run the constitution's `Check:` lines that only `/verify` used to run, remove the dead hook code and the `planBand` setting, then rewrite the docs around `docs/wiki/commands.md` as the one full reference, with one README command that runs every test.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): this leaves untested the assumption that no common pattern for slimming a plugin would change what to cut. Tasks: none.
- A2 [high]: of the hook exports that only tests import, a function no production code calls is deleted with its unit tests; a function its own file still calls loses its `export` and its direct unit tests are deleted, staying covered through the tests of the public functions that call it. Tasks: T6. Instead: keep the `export` and the unit tests of functions their own file calls; delete only functions no production code calls.
- A3 [high]: `autoOpened` and the `tokens`/`TokenCounts` fields are removed from the public `types/index.d.ts` (plugin.json `"types"`), along with the token sums in `summarize()` that nothing displays. Tasks: T6. Instead: keep the types and only stop filling them.
- A4: the constitution-Check step is the Closing's new step right after "Decision records present" and before `status: done` and the archive, so a failing Check leaves the plan open. Tasks: T3. Instead: a step at the very end, right before the commit.
- A5: README keeps the mermaid loop (with `/verify` removed) and `docs/wiki/concepts.md` keeps the project layout; the wiki README loses its cheat sheet and ASCII loop and README loses its layout block. Tasks: T8, T9. Instead: the reverse.
- A6: version 0.21.0 → 0.22.0 in plugin.json and marketplace.json; the LICENSE credit for `/verify`'s brief is removed. Tasks: T9. Instead: no bump.

### Files touched

- `skills/prune/`, `skills/verify/`: deleted; `check-in-words.sh` moves to `skills/grill/`.
- `skills/grill/`: `THEORY.md`, `THEORY-FORMAT.md`, `SKILL.md`, `SDD.md`, `PLAN-FORMAT.md`, `check-in-words.sh` (moved). Script path, `/verify` mentions, the Closing Check step (A4).
- `skills/constitution/`: `CONSTITUTION-FORMAT.md`, `PRINCIPLES.md`. Who runs `Check:` lines.
- `skills/specify/`: `SKILL.md`, `SPEC-FORMAT.md`. `/verify` mentions.
- `skills/ideas/`: `SKILL.md`, `BOARD-OPS.md`, `BACKLOG-FORMAT.md`. `export`, `review` and the stale rule out.
- `hooks/`: `progress/index.tsx`, `progress/model.ts`, `progress/band.ts`, `progress/plan.ts`, `menu/index.tsx`, `menu/layout.ts`, `statusline/index.tsx`, `statusline/model.ts`; `types/index.d.ts` (A2, A3). `planBand` and dead code out.
- `tests/`: `in-words-check.test.sh`, `band.test.tsx`, `menu-layout.test.ts`, `progress-hooks.test.tsx`, `statusline.test.tsx`, `progress-model.test.ts`, `progress-plan.test.ts`, plus any test file importing a removed export (A2).
- `docs/changes/*/prototypes/`: 31 tracked files deleted.
- `docs/wiki/`: `commands.md`, `concepts.md`, `pipelines.md`, `troubleshooting.md`, `README.md` (A5).
- root: `README.md`, `LICENSE`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (A6). `docs/BACKLOG.md` (the card).

### Risks

- Three other repos name `/verify` in their CLAUDE.md, so agents there will look for a command that no longer exists. Mitigation: out of scope here; the Closing prints the three paths so the user can fix them by hand.
- The wiki rewrite can drop content still true for SDD users, or leave anchors dangling (pipelines renumbered after §7 goes). Mitigation: T7/T8 verify every `](#…)` and `](./x.md#…)` link resolves; S8 is a manual check.
- Riskiest task: T6 Remove dead hook code, because the token chain and the test-only exports cross model.ts, index.tsx, the public types and four test files, and dropping an export a production file imports breaks the type check. Mitigation: its Verify runs `claude plugin validate .` and the full suite.

## User stories

### S1: /prune is gone
Given the plugin at v0.22.0, when the user lists principia's skills, then `/prune` is not among them and no live doc mentions it.
Validation: `test ! -e skills/prune && ! git grep -n -e '/prune' -e 'principia:prune' -- ':!docs/changes' ':!docs/BACKLOG.md'`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| skill dir | `test -e skills/prune` | exit 1 | user | exact |
| mentions | the git grep above | no output, exit 1 | user | exact |
| memory rule kept | `grep -c 'Memory rule' hooks/register.tsx` | ≥ 1 | user | exact |

### S2: /verify is gone and the In-words check lives in grill
Given the plugin at v0.22.0, when /grill approves a theory doc, then it runs `skills/grill/check-in-words.sh`, and no live file names `/verify`, `../verify/` or a V-check.
Validation: `test ! -e skills/verify && test -x skills/grill/check-in-words.sh && bash tests/in-words-check.test.sh && ! git grep -nE '/verify|principia:verify|\.\./verify/|\bV(1[0-3]|[1-9])\b' -- skills agents hooks README.md docs/wiki .claude-plugin`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| skill dir | `test -e skills/verify` | exit 1 | user | exact |
| moved script | `tests/in-words-check.test.sh` against `skills/grill/check-in-words.sh` | all 7 fixtures pass as before | property (same fixtures, same verdicts) | exact |
| mentions | the git grep above | no output | user | exact |

### S3: an SDD plan's Closing runs the constitution's Check lines
Given an SDD project whose AGENTS.md has principles with `- Check: \`<cmd>\`` lines, when the orchestrator runs a plan's `## Closing`, then it runs every Check from the git root before the commit, and a non-zero exit stops the Closing and reports the C-NN and the command's output.
Validation: manual: read `skills/grill/SDD.md` (Closing) and `skills/grill/PLAN-FORMAT.md` (Closing template); both name the step, its position (before the commit) and the stop rule. `skills/constitution/CONSTITUTION-FORMAT.md` and `PRINCIPLES.md` say the Closing runs Checks, not `/verify`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| all pass | 2 Checks, both exit 0 | Closing goes on to the commit | user | exact |
| one fails | C-04 Check exits 1 | Closing stops; report names C-04 and shows the output | user | exact |
| no Checks | AGENTS.md has no Check line | step prints "no Check lines" and goes on | property | exact |
| classic mode | no constitution | step absent | property | exact |

### S4: /ideas has no export or review
Given the plugin at v0.22.0, when the user types `/ideas export` or `/ideas review`, then these are not sub-commands (the text is treated as a new idea, like any free text), and the stale rule is gone from BACKLOG-FORMAT.md.
Validation: `! grep -nE '^#+ .*(export|review)|\b(export|review)\b.*\|' skills/ideas/BOARD-OPS.md && ! grep -n 'export\|review' skills/ideas/SKILL.md | grep -i 'argument-hint' && for t in tests/backlog-*.test.sh; do bash $t || exit 1; done`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| argument hint | ideas SKILL.md frontmatter | lists board, graph, move, drop, link, unlink, release; not export, review | user | exact |
| kept ops | `backlog.sh release`, `link`, `move` | still work (backlog tests pass) | property | exact |

### S5: one plan-progress setting
Given the plugin at v0.22.0, when the user opens the menu's Settings tab or plugin.json, then `planBand` is gone; `progressPanel: off` still registers no band, toast or status-row text, and `/progress` still hides or shows the band.
Validation: `! git grep -n planBand -- hooks tests types .claude-plugin README.md docs/wiki && claude plugin test .`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| setting removed | `git grep planBand` (live paths) | no output | user | exact |
| progressPanel off | existing test of the off path | passes | property | exact |
| /progress toggle | existing band toggle test | passes | property | exact |

### S6: no dead hook code
Given the hooks at v0.22.0, then `PANE_ID`, `autoOpened`, `formatTokens` and the per-agent token sum are gone, and no export is used only by tests; behaviour is unchanged.
Validation: `! git grep -nE 'PANE_ID|autoOpened|formatTokens' -- hooks types tests && claude plugin test .`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| leftovers | the git grep | no output | user | exact |
| behaviour | full TS suite | passes (tests of removed exports removed or rewritten through the public function) | property | exact |

### S7: no committed prototypes
Given the repo at v0.22.0, then no `docs/changes/*/prototypes/` file is tracked.
Validation: `test -z "$(git ls-files 'docs/changes/*/prototypes/*')"`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| tracked files | the command | empty | user | exact |
| plans kept | `ls docs/changes/*/plan.md \| wc -l` | 19 before this plan, plus this one | user | exact |

### S8: one command reference
Given the docs at v0.22.0, when the user looks up a command, then `docs/wiki/commands.md` is the only full list and it matches the SKILL.md files; README has one line per command linking to it; the wiki README has no cheat sheet; plugin.json's description is 1-2 sentences.
Validation: manual: open commands.md and check every command, sub-command and /grill mode against the SKILL.md files and BOARD-OPS.md; plus `jq -r .description .claude-plugin/plugin.json | wc -c` ≤ 300.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| free text and cards | commands.md | says SMALL/FEATURE free text gets a card, TRIVIAL does not (grill SKILL.md step 0); no "never touches the board" | user | exact |
| /ideas sub-commands | commands.md | board, graph, move, drop, link, unlink, release | user | exact |
| theory sections | commands.md | "Approving a Draft" steps in order, "Explaining an Approved" after it | user | exact |
| description | plugin.json | ≤ 300 chars | user | exact |

### S9: one command runs every test
Given the repo at v0.22.0, when the user runs the command in README's Development section, then both the TypeScript suite and every `tests/*.test.sh` run, and it exits 0.
Validation: `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| README | Development section | contains that exact command | user | exact |
| run | the command | exit 0 | user | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What should the cut buy? | Less to remember (a) plus less to maintain (b); prompt size (c) is a separate card | the user's choice; (c) means rewriting prompts, not deleting | interview |
| 2 | /prune | delete; the memory rule in register.tsx stays | never invoked | usage scan |
| 3 | /verify | delete; move `check-in-words.sh` to `skills/grill/`; an SDD Closing runs every AGENTS.md `Check:` line, a failure stops it | 2 runs in 30 days; the Closing is the one point every change passes | interview |
| 4 | /learning | keep | a `/learning` workspace changed 2026-12-01; cards I-11..I-14 extend it | filesystem |
| 5 | /ideas export, review | delete with the stale rule; keep move, link, unlink, release (/grill calls them) | never used | usage scan |
| 6 | Hook dead code | delete PANE_ID, autoOpened, token counting, test-only exports | no visible effect | Explore map |
| 7 | planBand | remove; `progressPanel` plus `/progress` cover it | overlapping settings, both left at default | interview |
| 8 | Prototypes | `git rm` every `docs/changes/*/prototypes/`; keep the plans | git history keeps them; /ideas and `#plan/` tags read the plans | interview |
| 9 | Command docs | `docs/wiki/commands.md` is the only full list; README one line per command; no wiki cheat sheet; plugin.json description 1-2 sentences | four lists drifted and contradict each other | interview |
| 10 | Tests | one README command runs the TS suite and every `tests/*.test.sh`; no CI | nothing runs the bash tests today | interview |

## Out of scope

- Trimming /grill's prompt size (goal c), because it means rewriting prompts; a separate card.
- Any change to SDD, theory, Tree of Thought, options files, /learning, /constitution or /specify beyond removing `/verify` mentions and adding the Closing Check step, because the usage data shows they are used.
- A CI job for the tests, because it is new machinery, not a cleanup.
- Renaming `hooks/progress/layout.ts`, because it is churn with no user effect.
- Deleting or archiving old plans in `docs/changes/`, because /ideas and the board's `#plan/` tags read them.
- Editing the CLAUDE.md of the three other repos, because they are other repos; listed under Risks.
- Card I-10 (renaming /ideas).

## Tolerances

None: no test asserts a computed number.

## Conventions

- Repo root: the repository root. Every path below is under it. Run commands from it.
- Tests: `claude plugin test .` runs the TypeScript suite (`tests/*.test.ts(x)`, 215 tests today, all passing). `claude plugin validate .` checks the manifest, hooks and types. Bash tests: `bash tests/<name>.test.sh` (6 files, all passing today). All of them must still pass after your task unless your task says otherwise.
- Delete and move tracked files with `git rm` / `git mv`. Executors never commit.
- Skill and wiki prose: plain English, short sentences, the style of the file you edit. A skill file states behaviour only: no "previously", "was removed" or "no longer".
- `/verify`, `/prune`, `/ideas export`, `/ideas review`, the stale rule and the `planBand` setting no longer exist. Do not mention them anywhere except under `docs/changes/` and `docs/BACKLOG.md`, which you never edit.
- Never edit `docs/changes/**`, `docs/BACKLOG.md` or `tests/fixtures/**` unless your task lists them.
- (a) Before each wave, the orchestrator reads the `#plan/` of every other card carrying `#executing/` and adds the create/modify paths of its tasks to every executor's Don't list.
- (b) A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-16 touches <other> <file>`.

## Tasks

### T1: Delete /prune and the committed prototypes

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/prune/SKILL.md` (delete)
  - every file listed by `git ls-files 'docs/changes/*/prototypes/*'` under `docs/changes/` (delete; 31 files today, in board-graph, filetree-coexist, idea-backlog, plan-handoff, progress-band-only)
- **Instructions**:
  1. `git rm -r skills/prune`.
  2. `git ls-files -z 'docs/changes/*/prototypes/*' | xargs -0 git rm -q`.
  3. Do not edit any plan.md or tree.md that links to a prototype: those links stay as history.
- **Acceptance criteria**:
  - [ ] `test -e skills/prune` exits 1.
  - [ ] `git ls-files 'docs/changes/*/prototypes/*'` prints nothing.
  - [ ] `ls docs/changes/*/plan.md | wc -l` prints the same count as before the task.
- **Verify**: `test ! -e skills/prune && test -z "$(git ls-files 'docs/changes/*/prototypes/*')" && grep -c 'Memory rule' hooks/register.tsx` → exit 0, prints a number ≥ 1
- **Don't**:
  - Edit files not listed under Files.
  - Touch `hooks/register.tsx` (the memory rule stays).
  - Delete anything in `docs/changes/` other than `prototypes/` folders.

### T2: Delete /verify and move the In-words check into grill

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/verify/check-in-words.sh` → `skills/grill/check-in-words.sh` (move, keep executable)
  - `skills/verify/SKILL.md`, `skills/verify/REPORT-FORMAT.md` (delete)
  - `tests/in-words-check.test.sh` (modify line 6)
  - `skills/grill/THEORY.md` (modify lines ~36, ~40, ~56)
  - `skills/grill/THEORY-FORMAT.md` (modify lines ~3, ~72, ~76, ~80)
  - `skills/grill/SKILL.md` (modify line ~28 only)
- **Instructions**:
  1. `git mv skills/verify/check-in-words.sh skills/grill/check-in-words.sh`, then `git rm -r skills/verify`.
  2. In `tests/in-words-check.test.sh` set `CHECK="$ROOT/skills/grill/check-in-words.sh"`.
  3. `THEORY.md` step 8: the command becomes `bash <this skill's base directory>/check-in-words.sh docs/theory/<topic>.md`. Line ~40 (Reviewing a Draft doc): drop "or one that `/verify` reports code citing (V8)", keep the `/specify adopt` case. Line ~56 (Explaining an Approved doc): "For an `Approved` doc that `check-in-words.sh` (Step 8) flags, typically one approved before In-words paragraphs were required:" — no `/verify`, no V8.
  4. `THEORY-FORMAT.md`: line 3, the readers are "the user, who opens the sources and approves the equations, and the agents that implement and review code against it". Line ~72: keep the rule that a citation must be exactly `docs/theory/<topic>.md eq. (n)` so `git grep -nF` finds it, without naming `/verify`. Line ~76: drop the sentence "`/verify` reads it."; keep the rest. Line ~80: the path becomes `./check-in-words.sh <doc>`.
  5. `skills/grill/SKILL.md` line ~28: replace "usually after a LOW `/verify` finding" with "usually one approved before In-words paragraphs were required". Change nothing else in SKILL.md.
- **Acceptance criteria**:
  - [ ] `test -x skills/grill/check-in-words.sh` exits 0; `test -e skills/verify` exits 1.
  - [ ] `bash tests/in-words-check.test.sh` prints `8 pass, 0 fail`.
  - [ ] `git grep -nE '/verify|\.\./verify/|\bV[0-9]+\b' -- skills/grill/THEORY.md skills/grill/THEORY-FORMAT.md skills/grill/SKILL.md` prints nothing.
- **Verify**: `bash tests/in-words-check.test.sh && ! git grep -nE '/verify|\.\./verify/|\bV[0-9]+\b' -- skills/grill/THEORY.md skills/grill/THEORY-FORMAT.md skills/grill/SKILL.md` → exit 0, `8 pass, 0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Change the logic of `check-in-words.sh` or the test's assertions or fixtures.
  - Touch `skills/grill/SDD.md` or `PLAN-FORMAT.md` (T3 owns them).

### T3: Run the constitution's Check lines in an SDD plan's Closing

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SDD.md` (modify `## Closing`)
  - `skills/grill/PLAN-FORMAT.md` (modify the Closing template, the Sections table row "Closing", line ~218)
  - `skills/constitution/CONSTITUTION-FORMAT.md` (modify lines ~3, ~33)
  - `skills/constitution/PRINCIPLES.md` (modify line ~101)
- **Instructions**:
  1. A constitution principle may carry `  - Check: \`<command>\``: read-only, run from the git root, exit 0 when the principle holds (CONSTITUTION-FORMAT.md, line ~36). Nothing runs these today once `/verify` is gone; the Closing now does.
  2. `PLAN-FORMAT.md` template `## Closing`: insert a new step 5 after step 4 ("Decision records present") and renumber the rest (status/archive becomes 6, commit 7):
     `5. Constitution checks: for each \`- Check: \`<cmd>\`\` line under a principle in AGENTS.md, run \`<cmd>\` from the git root. Every one exits 0 → go on; no Check line → print "no Check lines" and go on. A non-zero exit stops the Closing: report the principle's C-NN, the command and its output, and leave the plan open.`
     In the "Sections by mode and lane" table, the SDD Closing cell "all six steps" becomes "all seven steps". The classic cell is unchanged (classic mode has no constitution).
  3. `PLAN-FORMAT.md` line ~218: "Closing re-checks its hashes." — drop "; `/verify` V13 checks that it exists".
  4. `SDD.md` `## Closing`, the bullet listing the Closing steps: add "constitution checks (every `Check:` line of AGENTS.md; a failure stops the Closing)" after "decision records present".
  5. `CONSTITUTION-FORMAT.md` line 3: "`/constitution` writes it, `/grill` and `/specify` obey it, and an SDD plan's Closing runs its `Check:` lines." Line ~33: keep the exact version-line format and its grep; replace "`/verify` reads it with" by "`/grill` reads it with" (SDD.md Detect greps it).
  6. `PRINCIPLES.md` line ~101: `- Check: none (/verify checks it)` becomes `- Check: none (judged by reading)`. Read the principle around it and make sure the line still makes sense; if the principle described a mechanical test, write that test as a real `Check:` command only if it is a one-line read-only command, otherwise "none (judged by reading)".
- **Acceptance criteria**:
  - [ ] `grep -n 'Constitution checks' skills/grill/PLAN-FORMAT.md` matches the new step 5; `grep -c 'all seven steps' skills/grill/PLAN-FORMAT.md` → 1.
  - [ ] `grep -n 'Check:' skills/grill/SDD.md` shows the Closing bullet.
  - [ ] `git grep -nE '/verify|\bV[0-9]+\b' -- skills/grill/SDD.md skills/grill/PLAN-FORMAT.md skills/constitution` prints nothing.
- **Verify**: `grep -q 'Constitution checks' skills/grill/PLAN-FORMAT.md && grep -q 'all seven steps' skills/grill/PLAN-FORMAT.md && grep -q 'Check:' skills/grill/SDD.md && ! git grep -nE '/verify|\bV[0-9]+\b' -- skills/grill/SDD.md skills/grill/PLAN-FORMAT.md skills/constitution` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Change any other Closing step, the lanes, the delta rules or the Constitution check table.
  - Touch `skills/grill/SKILL.md`, `THEORY*.md` (T2 owns them).

### T4: Drop /verify mentions from /specify, and export, review and the stale rule from /ideas

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/specify/SKILL.md` (modify lines ~53, ~60, ~82)
  - `skills/specify/SPEC-FORMAT.md` (modify lines ~3, ~86)
  - `skills/ideas/SKILL.md` (modify lines ~5, ~10, ~84-87)
  - `skills/ideas/BOARD-OPS.md` (modify line ~22; delete `## review [days]` and `## export`)
  - `skills/ideas/BACKLOG-FORMAT.md` (modify line ~34; delete the stale rule at ~147)
- **Instructions**:
  1. `specify/SKILL.md`: line ~53, drop the sentence "Say that `/verify` flags code citing a Draft doc until …"; instead "Say that the Draft doc needs `/grill approve docs/theory/<topic>.md` before code may cite it." Line ~60: drop the last sentence ("Warn that until then `/verify` reports every requirement as untested."). Line ~82: delete the `- \`/verify\` to check coverage.` bullet.
  2. `SPEC-FORMAT.md` line 3: "`/specify` writes it, `/grill` changes it through a plan's `## Spec delta`." Line ~86: replace "`/verify` greps for that literal string" with "so `git grep -nF` finds it".
  3. `ideas/SKILL.md`: remove `review` and `export` from the `argument-hint` (line 5) and from the sub-command list on line 10, so the list is exactly `board`, `graph`, `move`, `drop`, `link`, `unlink`, `release`. Lines ~84-87 are a worked example of a suggestion; replace "Warn in /verify when a Planned card's plan file is missing" and its "Against:" line with an example about the board itself, e.g. "Warn in /ideas board when a Planned card's plan file is missing" / "Against: adds a check for a case `check-board.sh` already rejects at write time." Keep the example's structure.
  4. `BOARD-OPS.md` line 22: `Commands: /ideas <ideas>, board, graph, move I-NN <column>, drop I-NN <reason>, link, unlink, release.` Delete the whole `## review [days]` and `## export` sections.
  5. `BACKLOG-FORMAT.md`: line ~34 is an example card; change its title to "Warn in /ideas board when a Planned card's plan is missing". Delete the stale-card rule (the paragraph at ~147 starting "A card in `## Ideas` or `## Planned` whose newest date …") and any `#reviewed/` tag description that only the stale rule uses; keep everything `check-board.sh` validates (run its tests to be sure).
- **Acceptance criteria**:
  - [ ] `git grep -nE '/verify|\bV[0-9]+\b' -- skills/specify skills/ideas` prints nothing.
  - [ ] `grep -nE '\b(review|export)\b' skills/ideas/BOARD-OPS.md` prints nothing; `sed -n 5p skills/ideas/SKILL.md` names neither.
  - [ ] All three `tests/backlog-*.test.sh` pass.
- **Verify**: `! git grep -nE '/verify|\bV[0-9]+\b' -- skills/specify skills/ideas && ! grep -nE '\b(review|export)\b' skills/ideas/BOARD-OPS.md && for t in tests/backlog-*.test.sh; do bash $t || exit 1; done` → exit 0, each `N pass, 0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Touch `backlog.sh` or `check-board.sh` (`release` stays).
  - Change any rule `check-board.sh` enforces.

### T5: Remove the planBand setting

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `.claude-plugin/plugin.json` (delete the `planBand` entry of `userConfig` only)
  - `hooks/menu/index.tsx` (~175), `hooks/menu/layout.ts` (~43, ~85)
  - `hooks/statusline/index.tsx` (~97)
  - `hooks/progress/index.tsx` (~38 comment, ~229, ~335 only)
  - `tests/band.test.tsx` (~540, ~704), `tests/menu-layout.test.ts` (~20, ~153), `tests/progress-hooks.test.tsx` (~397), `tests/statusline.test.tsx` (~288)
- **Instructions**:
  1. `progressPanel: off` registers no band, no toast and no status-row plan text; that stays. `/progress` hides or shows the band for the session; that stays. `planBand` goes.
  2. plugin.json: delete the `"planBand": {…}` object; keep the JSON valid.
  3. `menu/layout.ts`: remove `planBand` from `MenuSettings` and the Settings row `{ title: 'Plan band', field: 'planBand', … }`. `menu/index.tsx`: drop the `planBand: setting(...)` line.
  4. `statusline/index.tsx`: `bandShown` drops the `options.planBand !== 'off' &&` term.
  5. `progress/index.tsx`: delete the `planBand 'off'` comment line, the `if (options.planBand === 'off') return { text: … }` in the `/progress` command, and the `if (options.planBand === 'off') return` guard.
  6. Tests: delete the four tests named "planBand off …" / "S10.3 with planBand off …"; remove `planBand` from the fixture settings in `menu-layout.test.ts` and delete or adjust the `band-off` chip assertion so the test checks the remaining rows.
- **Acceptance criteria**:
  - [ ] `git grep -n planBand -- hooks tests types .claude-plugin` prints nothing.
  - [ ] `claude plugin validate .` passes; `claude plugin test .` reports `0 fail`.
- **Verify**: `! git grep -n planBand -- hooks tests types .claude-plugin && claude plugin validate . && claude plugin test . 2>&1 | tail -3` → exit 0, `0 fail`
- **Don't**:
  - Edit files not listed under Files; in plugin.json touch only the `planBand` object (T9 edits the description and version later).
  - Remove or rename `progressPanel`, `slowAgentMinutes` or `statusLine`.
  - Touch `PANE_ID`, `autoOpened` or token code (T6 owns them).

### T6: Remove dead hook code

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T5
- **Files**:
  - `hooks/progress/index.tsx`, `hooks/progress/model.ts`, `hooks/progress/band.ts`, `hooks/progress/plan.ts`
  - `hooks/statusline/model.ts`
  - `types/index.d.ts`
  - `tests/progress-model.test.ts`, `tests/progress-plan.test.ts`, `tests/band.test.tsx`, `tests/progress-hooks.test.tsx`, `tests/statusline-model.test.ts`, and any other `tests/*.test.ts(x)` that imports a symbol you remove
- **Instructions**:
  1. Pane leftovers: delete `PANE_ID` and the startup code that closes an old `principia-progress` pane (`progress/index.tsx` ~55, ~200) and its tests (`progress-hooks.test.tsx` ~341-347 and the local `PANE_ID` const). Delete the `autoOpened` field: `types/index.d.ts` ~16, `plan.ts` ~135, `progress/index.tsx` ~102 (`{ ...next, autoOpened: old.autoOpened }` becomes `next`, keeping the path comparison only if something else needs it), and every `autoOpened: false` in test fixtures.
  2. Tokens: nothing displays token counts (`formatTokens` has no production caller). Delete `formatTokens`, the `tokens` collection in `progress/index.tsx` (~310-323), the `tokens` fields and `TokenCounts` type in `types/index.d.ts` (~32, ~42), `tokensOf` and the token sums in `summarize()`/`totalsOf` in `model.ts` (~355-414), keeping the durations and counts. First run `git grep -n 'totalTokens\|\.tokens\b' hooks`: if a production file displays `totalTokens` from `summarize()`, stop and report BLOCKED. Leave `hooks/statusline/model.ts`'s context `tokens` alone: that is the context window and it is shown.
  3. Test-only exports. Candidates: `progress/model.ts`: `needsYou`, `agentRow`, `STATE_WORD`, `parseReason`, `taskState`, `planTaskState`, `SPINNER_FRAMES`; `progress/band.ts`: `bandText`; `statusline/model.ts`: `prettyModel`, `formatReset`, `barCells`, `TAB_COLUMNS`, `MODE_LABEL_COLUMNS`. For each, run `git grep -nw <name> -- hooks`:
     - no use in `hooks/` except its definition → delete it and its unit tests;
     - used only inside its own file → keep the code, remove the `export` keyword, and delete the unit tests that import it;
     - imported by another `hooks/` file → leave it exactly as it is.
  4. Update the tests' import lists to match. Do not change the assertions of tests you keep.
- **Acceptance criteria**:
  - [ ] `git grep -nE 'PANE_ID|autoOpened|formatTokens|TokenCounts' -- hooks types tests` prints nothing.
  - [ ] Every export left in `hooks/progress/*.ts` and `hooks/statusline/model.ts` is imported by at least one other file under `hooks/`.
  - [ ] `claude plugin validate .` passes; `claude plugin test .` reports `0 fail`.
- **Verify**: `! git grep -nE 'PANE_ID|autoOpened|formatTokens|TokenCounts' -- hooks types tests && claude plugin validate . && claude plugin test . 2>&1 | tail -3` → exit 0, `0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Change what the band, the toasts, the status row or the menu draw.
  - Edit the assertions of a test you keep, or delete a test that exercises a public (cross-file) function.
  - Rename `hooks/progress/layout.ts`.

### T7: Make docs/wiki/commands.md the one full command reference

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T3, T4, T5
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - read: `skills/*/SKILL.md`, `skills/ideas/BOARD-OPS.md`, `skills/grill/THEORY.md`, `skills/grill/SDD.md`, `.claude-plugin/plugin.json` (userConfig)
- **Instructions**:
  1. Remove the `/verify` and `/prune` sections and their entries in the table of contents (lines ~13, ~15), and every other mention of `/verify`, a V-check, `/ideas review`, `/ideas export`, the stale rule and `planBand` (e.g. ~121, ~190, ~245, ~253, ~270, ~348, ~357-358, ~381).
  2. Check every command, sub-command and mode against the files you read and fix what differs:
     - Free text and cards: SMALL and FEATURE free-text `/grill` gets a new card; TRIVIAL free text gets none (grill SKILL.md step 0). Remove the claim that `/grill <text>` never touches the board (~363) and keep line ~145 consistent with it.
     - `/ideas` sub-commands (~367): exactly `board`, `graph`, `move`, `drop`, `link`, `unlink`, `release`, first word only.
     - Theory sections: "Approving a Draft theory doc" keeps its steps in order with no section in between; "Explaining an Approved theory doc" (now ~199-205) moves after it.
     - `/grill explain docs/theory/<topic>.md` is listed.
     - Settings: `executorModel`, `progressPanel`, `slowAgentMinutes`, `statusLine` (no `planBand`).
     - The SDD Closing now runs the constitution's `Check:` lines (SDD.md Closing); say so where commands.md describes "implement the plan".
  3. Keep every existing anchor used elsewhere: run `git grep -no 'commands.md#[a-z0-9-]*' docs README.md` before and after, and make sure each target heading still exists.
- **Acceptance criteria**:
  - [ ] `grep -nE '/verify|/prune|planBand|ideas (review|export)|never touches the board|\bV[0-9]+\b' docs/wiki/commands.md` prints nothing.
  - [ ] Every `commands.md#<anchor>` link in `docs/` and `README.md` (other than the anchors `#verify`/`#prune`, which T8/T9 remove) resolves to a heading of commands.md.
- **Verify**: `! grep -nE '/verify|/prune|planBand|ideas (review|export)|never touches the board|\bV[0-9]+\b' docs/wiki/commands.md` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Describe behaviour the SKILL.md files do not have.

### T8: Remove /verify, /prune and planBand from the other wiki pages

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T3, T4, T5
- **Files**:
  - `docs/wiki/concepts.md`, `docs/wiki/pipelines.md`, `docs/wiki/troubleshooting.md` (modify)
- **Instructions**:
  1. `concepts.md`: remove `/verify` from the table at ~23-26; line ~48: a `Check:` line "is run by an SDD plan's Closing; a failure stops it"; ~94 and ~106: say why the exact citation and the R-ID docstrings exist without naming `/verify` (the citation can be found with `git grep -nF`; R-IDs in docstrings tie tests to requirements); ~179: drop the `/verify` sentence; delete the `## /verify severities` section (~221) and the `/prune` sentence at ~219. Keep the project layout here (it is the one copy). Fix the hooks table (~194-205) to list every hook `hooks/register.tsx` and `hooks/*/index.tsx` register (read them), including the status line and menu, and the plan frontmatter list (~160) to include `card` and `extras` (see `skills/grill/PLAN-FORMAT.md` template).
  2. `pipelines.md`: delete `## 7. Acting on /verify findings` and renumber the later sections and the index table (~13-20); remove every `/verify` step from the remaining pipelines (~61, ~74-77, ~88, ~103, ~115, ~130, ~183, ~196, ~228, ~272, ~299) and renumber their steps. Where a step used `/verify` to confirm coverage, the plan's Closing (delta coverage, constitution checks) now does it; say that in one line if the step needs a replacement.
  3. `troubleshooting.md`: delete the rows that are about `/verify` (~8, ~9, ~14) unless the problem still occurs without it; reword those to name what reports it now.
  4. Every internal link `](#…)` and `](./x.md#…)` must resolve after the renumbering.
- **Acceptance criteria**:
  - [ ] `grep -nE '/verify|/prune|planBand|\bV[0-9]+\b' docs/wiki/concepts.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md` prints nothing.
  - [ ] Every `#anchor` link in these three files resolves to a heading in its target file.
- **Verify**: `! grep -nE '/verify|/prune|planBand|\bV[0-9]+\b' docs/wiki/concepts.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Remove SDD, theory, Tree of Thought or `/learning` content that is still true.

### T9: Trim the README, the wiki index and the plugin manifests; bump to v0.22.0

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T5, T7
- **Files**:
  - `README.md`, `docs/wiki/README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `LICENSE` (modify)
- **Instructions**:
  1. `README.md`:
     - Commands table (~40-53): one row per command, one short line each, every command linking to its `https://github.com/neuton8/principia/wiki/Commands#<anchor>` (anchors from `docs/wiki/commands.md` headings). No `/verify`, no `/prune` rows.
     - Mermaid loop (~28-36): remove the `/verify` node; the loop goes from "implement the plan" back to `/grill`.
     - Line ~25: drop the `/prune` sentence. Delete the project-layout block (~77-87); point to `docs/wiki/concepts.md` instead.
     - Development (~114-118): replace the two-line block with
       ```sh
       claude plugin validate .
       claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done
       ```
       and say the second line runs the TypeScript suite and every bash test.
     - Credits (~124): remove "and `/verify`'s drift brief ("quote the spec line") from his `code-review` skill".
  2. `docs/wiki/README.md`: keep the title, the intro and the page table; delete `## Cheat sheet` and `## The loop` (the README has the loop). Keep the sentence that slash commands run only when typed.
  3. `plugin.json`: `"version": "0.22.0"`; `"description"` becomes 1-2 sentences, at most 300 characters, e.g. "Opus plans and reviews, Sonnet/Haiku executors carry out approved plans. /grill, /ideas, /learning and spec-driven development (/constitution, /specify), with a plan band, a status row and a lean memory rule." Keep `keywords` but drop any that name a removed feature.
  4. `marketplace.json`: `"version": "0.22.0"`; its description lists the commands without `/verify` and `/prune`.
  5. `LICENSE` (~31): drop the clause crediting "the spec-axis brief in skills/verify/SKILL.md"; keep the rest of the notice intact.
- **Acceptance criteria**:
  - [ ] `grep -nE '/verify|/prune|skills/verify|planBand' README.md docs/wiki/README.md .claude-plugin/*.json LICENSE` prints nothing.
  - [ ] `jq -r .description .claude-plugin/plugin.json | wc -c` ≤ 301; `jq -r .version .claude-plugin/plugin.json` → `0.22.0`.
  - [ ] `grep -cF 'claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done' README.md` → 1.
  - [ ] `grep -c 'Cheat sheet' docs/wiki/README.md` → 0; `claude plugin validate .` passes.
- **Verify**: `! grep -nE '/verify|/prune|skills/verify|planBand' README.md docs/wiki/README.md .claude-plugin/*.json LICENSE && test $(jq -r .description .claude-plugin/plugin.json | wc -c) -le 301 && grep -qF 'claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done' README.md && claude plugin validate .` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Touch `userConfig` in plugin.json (T5 already did).
  - Change the LICENSE's license terms.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-16` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |
| 1 | T1, T2, T3, T4, T5 | each task's Verify re-run by the orchestrator passes; `claude plugin test .` → 0 fail |
| 2 | T6, T7, T8 | each Verify passes; `claude plugin validate .` passes |
| 3 | T9 | its Verify passes |

## Final verification

- `claude plugin validate . && claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → exit 0 (S9)
- Automated stories:
  - S1: `test ! -e skills/prune && ! git grep -n -e '/prune' -e 'principia:prune' -- ':!docs/changes' ':!docs/BACKLOG.md'` → exit 0
  - S2: `test ! -e skills/verify && test -x skills/grill/check-in-words.sh && bash tests/in-words-check.test.sh && ! git grep -nE '/verify|principia:verify|\.\./verify/|\bV(1[0-3]|[1-9])\b' -- skills agents hooks README.md docs/wiki .claude-plugin` → exit 0
  - S4: `! grep -nE '\b(review|export)\b' skills/ideas/BOARD-OPS.md && for t in tests/backlog-*.test.sh; do bash $t || exit 1; done` → exit 0
  - S5: `! git grep -n planBand -- hooks tests types .claude-plugin README.md docs/wiki` → exit 0
  - S6: `! git grep -nE 'PANE_ID|autoOpened|formatTokens' -- hooks types tests` → exit 0
  - S7: `test -z "$(git ls-files 'docs/changes/*/prototypes/*')"` → exit 0
  - S8 (part): `test $(jq -r .description .claude-plugin/plugin.json | wc -c) -le 301` → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S3: read `skills/grill/SDD.md` (Closing) and `skills/grill/PLAN-FORMAT.md` (Closing step 5): the Check step runs before the commit, stops on a non-zero exit naming the C-NN, and prints "no Check lines" when there are none; CONSTITUTION-FORMAT.md and PRINCIPLES.md no longer name `/verify`.
  - [ ] S8: open `docs/wiki/commands.md` and check every command, sub-command and /grill mode against the SKILL.md files; README has one line per command linking there; `docs/wiki/README.md` has no cheat sheet.

## Closing

1. Run the Final verification commands above; stop at the first failure.
2. Show the manual checklist and wait for "ok" on every line.
3. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-16 done`. Check: `awk '/^## /{c=$0} /\*\*I-16\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
4. Set `status: done` in this file.
5. Tell the user that the three other repos still name `/verify` in their CLAUDE.md, to edit by hand.
6. Post the block of `## Commit` for the user.

## Commit

```bash
git add -A skills/prune skills/verify skills/grill skills/constitution skills/specify skills/ideas \
  hooks types tests README.md LICENSE .claude-plugin docs/wiki docs/BACKLOG.md docs/changes
git commit -F - <<'EOF'
refactor!: cut /prune, /verify, /ideas export and review, planBand (v0.22.0)

Usage over 30 days showed /prune never ran, /verify ran twice and
/ideas export and review never ran. check-in-words.sh moves into
skills/grill/; an SDD plan's Closing now runs the constitution's
Check lines. The hooks lose the planBand setting, the pane-era code,
the unused token counts and test-only exports. Committed prototypes
are deleted. docs/wiki/commands.md becomes the one full command
reference; README gives one command that runs every test.

Refs: I-16
EOF
```
