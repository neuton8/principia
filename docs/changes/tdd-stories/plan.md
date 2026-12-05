---
status: done
slug: tdd-stories
created: 2026-11-20
lane: feature
mode: classic
extras: []
---

# Plan: Test-first that can be checked: user stories, fixed test cases, stubs and a recorded red

## Context

principia's test-first rule (`skills/grill/PLAN-FORMAT.md:200`, "Tests first") is only an instruction to the model. The expected values in tests are chosen by the same planner who already pictures the implementation. The planned red is usually "the module does not exist", which proves nothing about behaviour. Nothing records that a red happened, or that a test was left alone after it: `docs/changes/status-line-menu/plan.md` wave 1 wrote code and its tests in the same tasks and gated on `0 fail`, and nobody noticed. In classic mode the rule barely triggers, because it keys on R-IDs and equations. The user (the plugin's author, who uses it for research software) sees projects whose tests look written to pass. Approach: change only skill and agent text, plus shell commands the orchestrator runs (decision 01 = B). `/grill` fixes the stories and test cases with the user before the gate. Test tasks write stubs and must reach a valid red. The orchestrator records each red and the test files' sha256 in `red.md`, Closing re-checks those hashes, and `/verify` gains a V13 check. No hook code.

## User stories

The stories of this change describe prompt and skill behaviour, so most are validated by the manual checklist in `## Final verification`. S4, S5 and S6 are automated.

### S1: A FEATURE /grill fixes stories and cases with the user before the gate

Given a FEATURE `/grill` in any project, when the approach is decided and only the final gate is left, then `/grill` writes `docs/changes/<slug>/stories.md`. It holds Given/When/Then stories, each with a case table (`Case | Input | Expected | Origin | Tolerance`). `/grill` asks one at a time only about the cases whose origin is `user` or missing. The final gate's success-criteria question lists the stories in full. The written plan holds them under `## User stories`, and `stories.md` is gone.
Validation: manual: run `/grill` on a small FEATURE request in a scratch project and check each clause.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | a FEATURE `/grill` reaching the end of the interview | `stories.md` exists before the gate dialog, with at least one `### S<n>:` story and one case table | user | exact |
| S1.2 | a case whose expected value only the user knows | asked alone in chat, not in a batch | user | exact |
| S1.3 | the final gate dialog | the success-criteria question quotes every story | user | exact |
| S1.4 | the written `plan.md` | it has `## User stories` with the confirmed content, and `stories.md` no longer exists | user | exact |

### S2: A SMALL bug-fix /grill fixes a reproducing case

Given a SMALL `/grill` for a bug fix, when the final gate opens, then its success-criteria question lists the test cases, with no stories. At least one case reproduces the bug and states the value the code should return.
Validation: manual: run `/grill fix: <a real or toy bug>` in a scratch project.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | a SMALL bug-fix `/grill` | the gate's second question lists cases, one of them reproducing the bug with the correct value | user | exact |
| S2.2 | the written `plan.md` | it has `## Test cases` and no `## User stories` | user | exact |

### S3: Test tasks write stubs and reach a valid red, and the red is recorded

Given an approved plan written by the new `/grill`, when the orchestrator runs a wave that holds a test task, then the test task writes the interface stubs, and every new test fails with `NotImplementedError` or an assertion, never with an import or collection error. The orchestrator then appends the re-run Verify output and the test files' `sha256:` lines to `red.md`.
Validation: manual: implement the plan of S1 and read its `red.md`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | a test task for new behaviour | every new test fails with `NotImplementedError` from a stub | user | exact |
| S3.2 | a test task whose tests hit an `ImportError` | the orchestrator treats it as not red and sends the task back | user | exact |
| S3.3 | the gate after the test wave | `red.md` has a `## T<n>:` block with the command, the failing lines and one `sha256:` line per test file | user | exact |

### S4: Closing catches a frozen test changed after its red

Given a change folder whose `red.md` holds `sha256:` lines, when Closing runs the hash check, then the check exits 0 if the test files are unchanged and exits non-zero naming the file if one changed.
Validation: automated: Closing step 2 of this plan (unchanged case) and the scratch check of `## Final verification` (changed case).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | this change's `red.md` with `tests/principia.test.ts` unchanged since T5's red | `sha256sum -c --quiet` exits 0 with no output | property: sha256 of an unchanged file is unchanged | exact |
| S4.2 | a copy of the same file with one byte appended, checked against the original hash | exit 1, output contains `FAILED` | property: sha256 changes on any byte change | exact |

### S5: The plan-approval reminder names red.md

Given a plan approved through ExitPlanMode on the main thread, when the hook adds its reminder, then the reminder tells the orchestrator to record each red in the change folder's `red.md`.
Validation: automated `tests/principia.test.ts` › `an approved plan carries the orchestrate reminder`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | `$.tool.call({ tool: 'ExitPlanMode' })` with the underlying call returning `{ result: { plan: '# Plan', isAgent: false } }` | some entry of `r.context` includes `red.md` | user: decision 01 (B) | exact |

### S6: /verify reports a change with a test task but no red record

Given an SDD project, when `/verify` runs, then V13 prints `<folder> | NO red.md` for every change folder whose plan has a `## User stories` or `## Test cases` heading and a task titled `... (red)` but no `red.md`. For an open (not archived) change that has a `red.md`, it prints `<folder> | red.md`, followed by any `FAILED` line from re-checking the hashes. Plans in the old format (neither heading) are not reported.
Validation: automated: T4's Verify, run on a scratch fixture.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | `docs/changes/x/plan.md` with `## User stories` and `### T1: write tests (red)`, no `red.md` | a line `docs/changes/x/ \| NO red.md` | user | exact |
| S6.2 | the same plus a `red.md` whose `sha256:` line matches `tests/t.txt` | a line `docs/changes/x/ \| red.md` and no `FAILED` | property | exact |
| S6.3 | `docs/changes/old/plan.md` with `### T1: x (red)` but neither heading | no line for `docs/changes/old/` | user: not retroactive | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Who fixes the test cases, and when | `/grill`, during the interview, with the user | an expected value fixed outside the implementer's head is what prevents mirror tests | interview |
| 2 | Stories vs success criteria | Given/When/Then user stories replace the success criteria; each splits into cases | one list, traceable story → cases → test; no parallel lists that drift | interview |
| 3 | Scope by lane and mode | FEATURE: stories + cases; SMALL: cases only (bug fix: a reproducing case); TRIVIAL: unchanged; classic and SDD alike; `None: <why>` only with no observable behaviour change; prompt/skill stories are `manual` | proportional cost; closes the classic-mode gap | interview |
| 4 | What counts as red | test task writes stubs (`raise NotImplementedError`); red = `NotImplementedError` or assertion; bug fix = the reproducing assertion; import/collection/syntax errors are not red | the test exercises the real interface before code exists | interview |
| 5 | Enforcement | B: text + `red.md` (output, sha256 of test files) + Closing hash check + `/verify` V13; no hook | the red becomes evidence in git; hashes catch any edit route | `decisions/01-enforcement.md` |
| 6 | Origin of expected values | closed list: analytic, published, reference (name+version), property, user; the code's own output is forbidden | stops the "ran it and pasted the output" route back to mirror tests | interview |
| 7 | Refactor | a code task ends at green; cleanup is a separate later task with the tests frozen, only for a concrete reason | keeps executor scope tight and protected by the hashes | interview |
| 8 | How the cases reach the user | `/grill` writes `stories.md` before the gate; only `user`/no-origin cases are asked one by one; gate lists stories; the plan gets the only copy | reviewing in one block with context instead of twenty loose questions | interview |

## Out of scope

- A hook that blocks code tasks from editing frozen tests (option C of decision 01), because Bash edits bypass it and there is no deny precedent; revisit if the hash check fires often.
- A refactor step inside the code task, because executors refactoring freely is where scope escapes.
- Mutation testing and coverage thresholds, because they were not asked for and the hashes plus fixed cases address the stated problem.
- Applying the rules to plans already done or archived, because they predate the rule; V13 skips plans in the old format.
- A new "Tests first" principle in `/constitution`, because the rule lives in every `/grill` plan, with or without a constitution.
- TDD for principia's own development (automated tests of skill text), because the user asked for the discipline principia imposes on the projects it builds.
- Language-specific tooling (a pytest plugin and the like), because everything stays shell commands that work with any runner.

## Risks and open questions

- State of the art not surveyed (Web research unchecked): this assumes that fixing test cases with the user, plus stubs and a recorded red, is enough to stop tests fitted to the code, without other agent-TDD practices (separate test-writer agents, mutation checks, property-based generators) that others may have found necessary.
- Interview length: writing and reviewing `stories.md` makes every FEATURE `/grill` longer. Mitigation: only `user`/no-origin cases are asked one by one, and the rest is reviewed in one block. If it still feels heavy, the next change can cap cases per story.
- The hash check may be noisy in projects where a formatter or a tool rewrites test files after the red. Mitigation: the `changed:` line with the user's ok. If that happens often, it is the trigger to revisit option C or exclude formatted files.
- `sha256sum` is GNU coreutils; on macOS it exists only with coreutils installed (`shasum -a 256` is the built-in). This repo's Final verification runs on Linux. Open: whether the plugin's text should name a fallback. Not settled now.
- Stubs in languages without `NotImplementedError`: the rule says "or the language's equivalent", so the test task must name it. A planner who forgets leaves a Haiku executor guessing.
- This plan's own stories S1–S3 are manual. Until the user runs the checklist, the new `/grill` text is untested in practice.

## Conventions

- Repo root: the repository root. All paths below are relative to it. Do not touch anything under `.claude/` (an untracked local test copy of the grill skill, not part of the plugin).
- Skill and agent files are Markdown in English. Keep the house style: short sentences, bold lead-ins on bullets, backticks for paths and commands, no em dashes added where the file uses colons.
- Tests: `claude plugin test .` (baseline: `172 pass`, `0 fail`). Manifest, hooks and type check: `claude plugin validate .`.
- The orchestration text `ORCHESTRATION` in `hooks/register.tsx` is at 1059 of its 1100-character budget (`tests/principia.test.ts`, "the orchestration section stays within its budget"). Do not edit it.
- Executors never commit, push or install anything.

## Tasks

### T1: Rewrite the test-first parts of the plan format (PLAN-FORMAT.md)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**:
  1. In the template (inside the ````md fence), replace these three lines:
     ```
     ## Success criteria

     - <testable criterion>
     ```
     with exactly:
     ````
     ## User stories

     <FEATURE. One story per success criterion, numbered S1, S2, …, copied verbatim from the `stories.md` the user confirmed at the final gate and frozen from then on. Or: "None: <why no observable behaviour changes>". Prompt, skill or help text that changes what an agent does has stories, validated `manual`.>

     ### S1: <short title>

     Given <state>, when <action>, then <observable outcome>.
     Validation: automated `<test path::name>` | manual: <what the user runs and checks>
     Refs: <SDD: the ADDED/MODIFIED R-IDs this story covers>

     | Case | Input | Expected | Origin | Tolerance |
     | --- | --- | --- | --- | --- |
     | S1.1 | `acf(white_noise(1000, seed=0), biased=True)[0]` | `1.0` | analytic: lag 0 of a normalised ACF | rtol 1e-12 |
     | S1.2 | lags 1–20 of the same call | all within ±1.96/√1000 | property: white-noise band, seed 0 | 95% band |

     ## Test cases

     <SMALL, instead of User stories: the case table alone, as the user confirmed it at the final gate. A bug fix has at least one case that reproduces the bug, with the value the code should return.>
     ````
     Note: the outer template fence is four backticks; the new block contains no backtick fences, so it nests safely. Use the inner block's content only (from `## User stories` to the end of the `## Test cases` paragraph). The two outer ```` lines above only delimit it in this task.
  2. In the template's `## Execution waves` table, replace the row `| 1 | T1, T2 | <what the orchestrator checks> |` with `| 1 | T1, T2 | <what the orchestrator checks>; after a test task: its red is valid and recorded in red.md |`.
  3. In the template's `## Final verification`, replace `- <manual check, if any>` with:
     ```
     - Automated stories: <each story's acceptance test command> → passes
     - Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
       - [ ] S<n>: <what the user runs and checks>
     ```
  4. In the template's `## Closing` list, insert a new step after step 2 ("Delta coverage") and renumber the later steps 3→4, 4→5, 5→6:
     ```
     3. Frozen tests unchanged: `grep '^sha256: ' docs/changes/acf-biased/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
     ```
  5. Leave the template's `## Commit` block as is (the archived folder it stages already contains `red.md`). Right after the closing ```` line of the whole template (before `## Sections by mode and lane`), add this new section:
     ````
     ## The red record

     `docs/changes/<slug>/red.md` is written by the orchestrator, never by an executor. At the gate after each wave that holds a test task, it re-runs that task's Verify and appends:

     ```md
     ## T1: <task title>  <YYYY-MM-DD>
     $ <the Verify command>
     <one failing line per new test, showing NotImplementedError or the assertion>
     <the runner's summary line, e.g. 2 failed>
     sha256: <hash>  <path of a test file, relative to the git root>
     ```

     - One `sha256:` line per test file the task wrote: `sha256sum <path>` run from the git root, prefixed `sha256: `. Stubs are not hashed: the code task replaces them.
     - A red that is not valid (an import, collection or syntax error, or a new test that passes) stops the wave: the task goes back to its executor, and nothing is appended.
     - A test file may change after its red only with the user's ok (e.g. the user changed a story). The orchestrator then replaces that file's `sha256:` line and adds `changed: <path>: <reason>` under it.
     - `red.md` stays in the change folder and is committed with the change. Closing re-checks its hashes; `/verify` V13 checks that it exists.
     ````
     (Again, the outer ```` lines only delimit the text in this task; the new section itself contains one ```md fence.)
  6. In `## Sections by mode and lane`, add this row to the table, right after its header separator row:
     `| User stories / Test cases | FEATURE: User stories; SMALL: Test cases | FEATURE: User stories; SMALL: Test cases; every ADDED or MODIFIED R-ID is in a story's Refs line |`
     and in the `Closing` row, change the classic-mode cell `final checks, `status: done`, commit (no archive, no spec steps)` to `final checks, frozen-test hashes and manual checklist, `status: done`, commit (no archive, no spec steps)`, and its SDD-mode cell `all five steps` to `all six steps`.
  7. In `## Rules for the tasks`, replace the bullet `- **Final verification covers the success criteria.** Each criterion is checked by at least one command or manual step.` with `- **Final verification covers every story.** An automated story by its acceptance test; a manual story by a line of the manual checklist.`
  8. In `## Rules for the tasks`, replace the whole `- **Tests first.** …` bullet (it starts `- **Tests first.** Every ADDED or MODIFIED requirement` and ends `"Loosen a tolerance".`) with exactly these four bullets:
     ```
     - **Tests first.** Every story (FEATURE), every case (SMALL), every ADDED or MODIFIED requirement and every theory equation the plan implements is covered by a test task in an earlier wave than its implementation. A test task's title ends in `(red)`. It copies each case's Input, Expected and Tolerance verbatim into the tests and never runs the code to obtain an expected value. It writes the stubs of the interface the tests call (signature, types, docstring, body `raise NotImplementedError` or the language's equivalent, which the task names) and lists them under Files.
     - **A valid red.** The test task's Verify states which red it expects. New behaviour: every new test is collected and fails with `NotImplementedError` from a stub, or with an assertion. A bug fix: the reproducing case fails on its assertion, and the message shows today's wrong value. An import error, a collection error, a syntax error or a new test that passes is not red: the task has failed. The orchestrator records each valid red in `red.md` (see The red record).
     - **Frozen tests, green, then stop.** The implementation task's Don't list includes "Edit, overwrite or regenerate the test files written by T<n>, with any tool, Bash included" and "Loosen a tolerance". It replaces the stubs and ends at green. Cleanup is a separate refactor task in a later wave, planned only for a concrete reason; its Verify is "the same tests still pass" and its Don't list carries the same test files.
     - **Expected values have an origin.** Each case's Origin is one of: `analytic` (exact by hand), `published` (the paper or book, with table or figure), `reference` (another implementation, with name and version, e.g. `scipy.signal.correlate` 1.14), `property` (an invariant, a bound, a symmetry, or a distribution under the null with its seed and band), `user` (a value the user gave). The output of the code being written is never an expected value: no snapshot, no golden file generated from it, no "ran it and got this".
     ```
- **Acceptance criteria**:
  - [ ] `grep -c '^## Success criteria' PLAN-FORMAT.md` → 0; `grep -c '^## User stories$'` → 1; `grep -c '^## Test cases$'` → 1; `grep -c '^## The red record$'` → 1.
  - [ ] The Closing template has 6 numbered steps, step 3 being the frozen-tests check, and the Sections table's SDD Closing cell reads `all six steps`.
  - [ ] Any "Closing step N" reference elsewhere in the file still points at the right step: `grep -n 'Closing step' PLAN-FORMAT.md` → only `Closing step 1` (spec applied, unchanged by the renumbering).
  - [ ] The four bullets of step 8 are present; the old Tests-first sentence `That task's Verify expects red: the new tests fail for the stated reason` is gone.
  - [ ] The template still opens and closes with one four-backtick fence each (the file renders as before above and below).
- **Verify**: `cd skills/grill && grep -c '^## User stories$' PLAN-FORMAT.md && grep -c '^## The red record$' PLAN-FORMAT.md && grep -c 'A valid red' PLAN-FORMAT.md && grep -c 'Expected values have an origin' PLAN-FORMAT.md && grep -c 'Frozen tests unchanged' PLAN-FORMAT.md && ! grep -q 'fail for the stated reason' PLAN-FORMAT.md && grep -c '^````' PLAN-FORMAT.md` → `1`, `1`, `1`, `1`, `1`, then `2` (the template's two outer fences), exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other section of PLAN-FORMAT.md (Theory, Tolerances, Spec delta, the other task rules).
  - Touch `.claude/`.

### T2: Add the stories-and-cases step to /grill (SKILL.md, SDD.md)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/SDD.md` (modify)
- **Instructions**:
  1. In SKILL.md, section `## 2. The design tree`, in the sentence starting `Cover at least:`, replace `success criteria (testable)` with `success criteria (testable; each becomes a user story or a test case in step 5)`.
  2. In SKILL.md, insert this new section immediately before the line `## 5. Final gate`:
     ```
     ## 5. Stories and test cases

     SMALL and FEATURE. When the approach is settled and only the final gate is left, turn each success criterion into concrete checks, so that the expected values are fixed with the user before any code exists.

     - **FEATURE**: write `<root>/docs/changes/<slug>/stories.md`. One story per success criterion, headed `### S<n>: <title>`, written as "Given <state>, when <action>, then <observable outcome>." Under it: a `Validation:` line (an automated acceptance test that exercises the story end to end, or `manual: <what the user runs and checks>` when no test can, such as a figure or a prompt an agent follows); in SDD mode a `Refs:` line with the ADDED or MODIFIED R-IDs it covers (every such ID is in at least one story); and a case table `| Case | Input | Expected | Origin | Tolerance |`.
     - **SMALL**: no stories. Write the case table alone, under `## Test cases`. A bug fix has at least one case that reproduces the bug, with the value the code should return.
     - **Origin** is one of: `analytic` (exact by hand), `published` (paper or book, with table or figure), `reference` (another implementation, with name and version), `property` (an invariant, a bound, a symmetry, or a distribution under the null with its seed and band), `user` (a value the user gave). The output of the code being written is never an expected value: no snapshot, no golden file, no "ran it and got this".
     - Fill the cases yourself from the research, the code and the interview. Print the path and one line per story, and let the user correct them in chat or by editing the file (re-read it before each revision). Ask one at a time, as in step 2, only about the cases whose origin is `user` or still missing. A case nobody can give an origin is cut or turned into a `property` case, never invented.
     - A change with no observable behaviour (docs that change nothing the software does) writes `None: <why>` instead. Prompt, skill or help text that changes what an agent does has stories, validated `manual`.
     ```
  3. Renumber the two headings after it: `## 5. Final gate` → `## 6. Final gate`, and `## 6. Output: the plan` → `## 7. Output: the plan`.
  4. In the Final gate section, append these two sentences to the end of its paragraph: `The success-criteria question states the stories of `stories.md` in full (in SMALL, the test cases). Confirming it freezes them.`
  5. In the Output section, in its first paragraph, replace `context, success criteria, decisions with their why` with `context, user stories (FEATURE) or test cases (SMALL), decisions with their why`, and append this sentence to that paragraph: `Move the confirmed content of `stories.md` verbatim into the plan's `## User stories` or `## Test cases`, then delete `stories.md`: the plan holds the only copy.`
  6. In the `## Anti-patterns` list, add this bullet after the bullet `- Accepting a vague answer and moving on.`: `- Using the output of the code being written as an expected value, or planning a red that is an import error.`
  7. In SDD.md, section `## Lanes`, in the SMALL paragraph, replace the sentence `A bug fix with an empty delta still adds a regression test that cites the R-ID.` with `A bug fix with an empty delta still adds a regression test that cites the R-ID: the test case that reproduces the bug, whose red is its assertion failing.`
  8. In SDD.md, section `## Writing the delta`, replace the bullet `- The final gate's success-criteria question shows the delta lines verbatim.` with `- The final gate's success-criteria question shows the delta lines and the stories (in SMALL, the test cases) verbatim. Every ADDED or MODIFIED R-ID is in the `Refs:` line of at least one story.`
  9. In SDD.md, section `## Closing`, in the bullet that starts `- After the last wave it runs the plan's `## Closing` steps in order:`, replace `spec applied, delta coverage, decision records present,` with `spec applied, delta coverage, frozen tests unchanged (`red.md`'s hashes) and the manual checklist, decision records present,`.
- **Acceptance criteria**:
  - [ ] SKILL.md headings run `## 0.` … `## 7.` in order with no duplicate number: `grep -E '^## [0-9]\.' SKILL.md` lists 0,1,2,3,4,5,6,7.
  - [ ] `## 5. Stories and test cases` exists and lists the five origins.
  - [ ] SDD.md carries the two new sentences.
- **Verify**: `cd skills/grill && grep -E '^## [0-9]\.' SKILL.md | cut -c1-5 | tr '\n' ' ' && echo && grep -c 'Stories and test cases' SKILL.md && grep -c 'the plan holds the only copy' SKILL.md && grep -c 'whose red is its assertion failing' SDD.md && grep -c 'Refs:` line of at least one story' SDD.md && grep -c 'frozen tests unchanged' SDD.md` → `## 0. ## 1. ## 2. ## 3. ## 4. ## 5. ## 6. ## 7. ` then `1`, `1`, `1`, `1`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Change the lane criteria, the extras rules, the research step or the channel rules.
  - Touch `.claude/` (it has its own copy of these files; leave it).

### T3: Teach both executors test tasks, stubs and frozen tests

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `agents/executor.md` (modify)
  - `agents/executor-fast.md` (modify)
- **Instructions**:
  1. In both files, in the `## Rules` numbered list, after rule 7 (the one starting `7. **Contracts are fixed.**`), add these two rules, verbatim, as rules 8 and 9:
     ```
     8. **Test tasks (the title ends in `(red)`).** Copy each case's Input, Expected and Tolerance from the task exactly. Never run the code to get an expected value, and never write a snapshot or golden file from its output. Write the interface stubs the task names: signature, types and docstring, with the body `raise NotImplementedError` (or the equivalent the task names). Then run Verify: every new test must be collected and fail with `NotImplementedError` or with an assertion (in a bug fix, the reproducing case's assertion, showing today's wrong value). An import error, a collection error, a syntax error or a new test that passes is not red: fix your tests or stubs and run again; if it stays that way, report `FAILED`.
     9. **Code tasks.** Replace the stubs and make the earlier test task's tests pass with the smallest change; stop at green. Never modify a test file an earlier task wrote, with any tool (Edit, Write, or Bash such as `sed -i` or `>`): the orchestrator checks their hashes. If a test looks wrong, stop with `BLOCKED` and say why.
     ```
  2. Change nothing else in either file.
- **Acceptance criteria**:
  - [ ] Each file has exactly one line starting `8. **Test tasks` and one starting `9. **Code tasks`.
- **Verify**: `cd agents && grep -c '^8\. \*\*Test tasks' executor.md executor-fast.md && grep -c '^9\. \*\*Code tasks' executor.md executor-fast.md` → `executor.md:1`, `executor-fast.md:1` for each grep.
- **Don't**:
  - Edit files not listed under Files.
  - Change the frontmatter, the other rules or the Report block.

### T4: Add the V13 red-record check to /verify

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/verify/SKILL.md` (modify)
- **Instructions**:
  1. In the bash script under `## 2. Mechanical checks`, insert these lines immediately before the final `true` line (after the `## V11 open` line):
     ```
     echo '## V13 red records'
     for d in docs/changes/*/ docs/changes/archive/*/; do
       [ -f "$d/plan.md" ] || continue
       grep -qE '^## (User stories|Test cases)' "$d/plan.md" || continue
       grep -qE '^### T[0-9]+:.*\(red\)' "$d/plan.md" || continue
       if [ ! -f "$d/red.md" ]; then echo "$d | NO red.md"; continue; fi
       echo "$d | red.md"
       case "$d" in docs/changes/archive/*) continue ;; esac
       grep '^sha256: ' "$d/red.md" | sed 's/^sha256: //' | sha256sum -c --quiet 2>&1 | sed 's/^/  /'
     done
     ```
     (V12 is the test run of section 3, not in the script, so V13 is the next free number.)
  2. In the "How to read each section" list, after the `- **V11**: …` bullet, add: `- **V13**: changes in the current plan format (a `## User stories` or `## Test cases` section) that have a `(red)` task. `NO red.md` is HIGH: the red was never recorded. An indented `FAILED` line, in an open change, is HIGH: a frozen test changed after its red without the user's ok being recorded. Archived changes are checked for presence only, since later changes may edit their tests.`
  3. Leave the read-only rule as is: `sha256sum -c` writes nothing.
- **Acceptance criteria**:
  - [ ] The script still starts with `bash <<'VERIFY'` and ends with `VERIFY`, with `true` as its last command.
  - [ ] On the fixture of Verify, the V13 section prints exactly the lines of cases S6.1–S6.3.
- **Verify**: run this as one command:
  ```bash
  set -e; F=$(mktemp -d); cd "$F"; git init -q; mkdir -p docs/changes/x docs/changes/y docs/changes/old tests
  printf '## User stories\n### T1: write tests (red)\n' > docs/changes/x/plan.md
  printf '## Test cases\n### T1: write tests (red)\n' > docs/changes/y/plan.md
  echo hi > tests/t.txt; echo "sha256: $(sha256sum tests/t.txt)" > docs/changes/y/red.md
  printf '### T1: x (red)\n' > docs/changes/old/plan.md
  sed -n "/^bash <<'VERIFY'/,/^VERIFY$/p" skills/verify/SKILL.md | sed '1d;$d' > "$F/v.sh"
  bash "$F/v.sh" 2>/dev/null | sed -n '/^## V13/,$p'
  ```
  → exactly:
  ```
  ## V13 red records
  docs/changes/x/ | NO red.md
  docs/changes/y/ | red.md
  ```
  (no line for `docs/changes/old/`, no `FAILED`). Then run `echo more >> tests/t.txt` in the same `$F` and `bash "$F/v.sh" 2>/dev/null | sed -n '/^## V13/,$p'` → the same lines plus an indented `tests/t.txt: FAILED` line under `docs/changes/y/ | red.md`.
- **Don't**:
  - Edit files not listed under Files.
  - Renumber or change V1–V12, the Rules, the Scope or the Drift step.
  - Write the fixture anywhere but a `mktemp -d` directory.

### T5: Expect red.md in the plan-approval reminder (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify)
- **Instructions**:
  1. In the test named `an approved plan carries the orchestrate reminder`, add this line after the line `expect(r.context?.some(c => c.includes('task ID'))).toBe(true)`:
     ```ts
     expect(r.context?.some(c => c.includes('red.md'))).toBe(true)
     ```
     This is case S5.1: input `$.tool.call({ tool: 'ExitPlanMode' })` with the underlying call returning `{ result: { plan: '# Plan', isAgent: false } }`; expected: some context entry includes `red.md`. Origin: the user's decision that the reminder names `red.md`.
  2. No stub is needed: the code under test (`REMINDER` in `hooks/register.tsx`) exists, so this red is a bug-fix-style red. The assertion fails because the reminder does not mention `red.md` yet.
- **Acceptance criteria**:
  - [ ] The suite has exactly one failing test, this one, failing on the new `toBe(true)` assertion; no load or collection error.
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\(fail\)|^ *[0-9]+ (pass|fail)$'` → one `(fail)` line naming `an approved plan carries the orchestrate reminder`, then `171 pass` and `1 fail` (red, by assertion).
- **Don't**:
  - Edit files not listed under Files.
  - Change any other test or the reminder itself.

### T6: Name red.md in the plan-approval reminder

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T5
- **Files**:
  - `hooks/register.tsx` (modify)
- **Instructions**:
  1. In the `REMINDER` string concatenation, insert this new line immediately before the line `"Finish with the plan's Closing section when it has one."`:
     ```ts
       "At each red gate, append the re-run Verify output and the test files' sha256 lines to the change folder's red.md. " +
     ```
     Keep the two-space indent of the neighbouring lines.
  2. Do not touch `ORCHESTRATION` (it is at 1059 of its 1100-character budget) or `MEMORY_RULE`.
- **Acceptance criteria**:
  - [ ] The whole suite passes: 172 pass, 0 fail; validate exits 0.
- **Verify**: `claude plugin test . 2>&1 | tail -4 && claude plugin validate . && echo VALID` → `172 pass`, `0 fail`, then `VALID`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/principia.test.ts` (written by T5), with any tool, Bash included.
  - Change `ORCHESTRATION`, `MEMORY_RULE` or the hook logic.

### T7: Describe the stories, cases and red record in the wiki's Concepts and Commands pages

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2, T4
- **Files**:
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `skills/grill/PLAN-FORMAT.md` (read)
  - `skills/grill/SKILL.md` (read)
- **Instructions**:
  1. concepts.md, the `**Sections:**` line: replace `Context, Success criteria, Decisions` with `Context, User stories (FEATURE) or Test cases (SMALL), Decisions`.
  2. concepts.md, under `**Rules that matter when you review a plan:**`, replace the `- **Tests first.** …` bullet with:
     ```
     - **Stories and cases first.** `/grill` fixes the expected values with you before the gate: Given/When/Then stories (FEATURE), each with a table of cases (input, expected, origin, tolerance), or the cases alone (SMALL; a bug fix has one that reproduces the bug). Every expected value has an origin: analytic, published, a named reference implementation, a property, or you. The code's own output never is one.
     - **Tests first, red for the right reason.** Each story or case has a `(red)` test task in an earlier wave than its code. It writes the interface stubs, and its tests fail with `NotImplementedError` or an assertion, never an import error. The orchestrator records that output and the test files' sha256 in `red.md`; Closing re-checks the hashes. The code task may not touch those tests or loosen a tolerance, and stops at green.
     ```
  3. concepts.md, `## /verify severities` table, HIGH row, Examples cell: append `; a change with a `(red)` task and no `red.md`; a frozen test changed after its red`.
  4. commands.md, the lanes table row `| Final gate | …`: replace `2 questions: problem, success criteria` with `2 questions: problem, test cases` and `4 questions: problem, success criteria, approach, out of scope` with `4 questions: problem, user stories, approach, out of scope`.
  5. commands.md, `implement the plan` step 3: replace `The test tasks come in an earlier wave than the code, and are expected to fail (red).` with `The test tasks come in an earlier wave than the code: they write the interface stubs and must fail with `NotImplementedError` or an assertion (red). The orchestrator appends that output and the test files' sha256 to `docs/changes/<slug>/red.md`.`
  6. commands.md, the Closing sub-list under step 6: after item `2. every ADDED/MODIFIED ID is cited by a test, …`, insert `3. the frozen tests still match `red.md`'s hashes, and you answer ok on each line of the manual checklist;` and renumber the following items 3→4, 4→5, 5→6.
  7. commands.md, the `/verify` checks table: after the `| V12 | …` row, add `| V13 | each change in the current plan format with a `(red)` task has a `red.md`; in open changes, the frozen tests still match its hashes |`.
- **Acceptance criteria**:
  - [ ] Each of the seven edits is present; nothing else in the two pages changed (`git diff --stat` shows only these two files among the wiki pages).
- **Verify**: `cd docs/wiki && grep -c 'Stories and cases first' concepts.md && grep -c 'no `red.md`' concepts.md && grep -c '4 questions: problem, user stories' commands.md && grep -c '^| V13 |' commands.md && grep -c "red.md\`'s hashes" commands.md` → `1` five times.
- **Don't**:
  - Edit files not listed under Files (PLAN-FORMAT.md and SKILL.md are read-only here).
  - Rewrite other sections of the pages.

### T8: Update the Pipelines page, the README and the version (0.10.0)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2
- **Files**:
  - `docs/wiki/pipelines.md` (modify)
  - `README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. pipelines.md, the step starting `4. **Final gate:** four questions (problem, success criteria with the delta lines verbatim, approach, out of scope).`: replace that sentence with `4. **Stories, then the final gate:** `/grill` writes `docs/changes/<slug>/stories.md` (Given/When/Then stories, each with a table of cases: input, expected, origin, tolerance); you correct it in chat or in the file. Then four questions (problem, the stories with the delta lines verbatim, approach, out of scope).` Keep the rest of that list item (`Confirm or send it back.`).
  2. pipelines.md, section `## 5. A bug fix`, step 1: replace `the final gate asks only the problem and the success criteria.` with `the final gate asks only the problem and the test cases, one of which reproduces the bug with the value the code should return.`
  3. pipelines.md, same section, step 3: replace `the test fails first, then the fix,` with `the test fails first, on its assertion, and the orchestrator records it in `red.md`; then the fix,`.
  4. README.md, the `**Research code drifts from its maths.**` bullet: replace `tests come before code;` with `stories and test cases with their expected values are fixed with you, and tests fail first for the right reason, recorded in `red.md`;`.
  5. README.md, the `A change, end to end` block: replace the line `  interview → plan: MODIFIED R-ACF-03, tolerances fixed, tests before code` with `  interview → stories and cases → plan: MODIFIED R-ACF-03, tolerances fixed, tests before code`.
  6. `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: change `"version": "0.9.1"` to `"version": "0.10.0"` (one occurrence in each).
- **Acceptance criteria**:
  - [ ] `grep -c '0\.10\.0'` → 1 in each JSON file; `grep -c '0\.9\.1'` → 0 in each.
  - [ ] The three pipelines.md edits and two README edits are present.
- **Verify**: `grep -c '"version": "0.10.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && grep -c 'stories.md' docs/wiki/pipelines.md && grep -c 'recorded in `red.md`' README.md && claude plugin validate . && echo VALID` → `plugin.json:1`, `marketplace.json:1`, `1`, `1`, `VALID`.
- **Don't**:
  - Edit files not listed under Files.
  - Change the plugin description, keywords or userConfig.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T4, T5 | Re-run each Verify. T5 is a test task: its red must be the S5.1 assertion failing (`171 pass`, `1 fail`, no load error). Append it to `docs/changes/tdd-stories/red.md` per The red record (the new section of PLAN-FORMAT.md), with `sha256: <hash>  tests/principia.test.ts`. Read the diffs of PLAN-FORMAT.md and SKILL.md together: the origins list and the red rules say the same thing in both. |
| 2 | T6, T7, T8 | Re-run each Verify: `172 pass`, `0 fail`; validate exits 0; T7's and T8's greps print the expected counts. |

## Final verification

- `claude plugin test . 2>&1 | tail -3` → `172 pass`, `0 fail` (S5).
- `claude plugin validate .` → exit 0.
- S4.2: `F=$(mktemp -d) && cp tests/principia.test.ts "$F/" && echo x >> "$F/principia.test.ts" && (cd "$F" && grep '^sha256: ' docs/changes/tdd-stories/red.md | sed 's/^sha256: //; s| tests/| |' | sha256sum -c --quiet)` → exit 1, output contains `FAILED`.
- S6: re-run T4's Verify → the V13 lines exactly as stated there.
- `git diff --stat -- .claude/` → empty (the local test copy was not touched).
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S1: run `/grill` on a small FEATURE request in a scratch project. `stories.md` appears before the gate, only `user`/no-origin cases are asked one by one, the gate quotes the stories, and the plan has `## User stories` with `stories.md` gone.
  - [ ] S2: run `/grill fix: <a toy bug>` in a scratch project. The gate lists the test cases with a reproducing case, and the plan has `## Test cases`.
  - [ ] S3: implement the S1 plan. The test task writes stubs, the tests fail with `NotImplementedError`, and `red.md` holds the block with `sha256:` lines.

## Closing

1. Final checks: every command of `## Final verification` gives its expected result.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/tdd-stories/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output (S4.1). Then the manual checklist: the user answers ok on every line.
3. Set `status: done` in this file and the decision file stays `decided`. Classic mode: no archive move.
4. Post the block of `## Commit` for the user. principia's own commits leave out the Co-Authored-By and Claude-Session trailers.

## Commit

```bash
git add skills/grill/PLAN-FORMAT.md skills/grill/SKILL.md skills/grill/SDD.md agents/executor.md agents/executor-fast.md skills/verify/SKILL.md tests/principia.test.ts hooks/register.tsx docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/pipelines.md README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/tdd-stories
git commit -F - <<'EOF'
feat(grill): user stories, fixed test cases and a recorded red (v0.10.0)

Test-first was only an instruction: expected values came from the
planner who pictured the code, the red was usually a missing module,
and nothing showed afterwards that a test ever failed or stayed put.

/grill now writes Given/When/Then stories (FEATURE) or test cases
(SMALL) with the user before the final gate; every expected value has
an origin, and the code's own output never is one. Test tasks write
interface stubs and must fail with NotImplementedError or an
assertion. The orchestrator records each red and the test files'
sha256 in red.md, Closing re-checks the hashes, and /verify V13
reports a change with no red record.
EOF
```
