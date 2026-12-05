---
status: done
slug: plan-review
created: 2026-11-20
lane: feature
mode: classic
extras: [tree-of-thought]
---

# Plan: A Review section that makes plan approval mean something

## Context

/grill plans run 420–750 lines, and about 69% of that is `## Tasks`. The user reads only Context and approves, because the grilling already made them confident. So approval is a ritual: the user signs off on choices the plan writer made after the gate (files outside the agreed area, version bumps, wiki edits, dependencies), and nothing points them out. Executors still need the full task detail. The chosen approach is a `## Review` section right after Context, holding numbered assumptions, files touched and risks. Only the high-impact assumptions are confirmed in one dialog before approval, and Context plus Review become the approval view in both normal mode and plan mode.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): assumes no established practice for summarising agent plans for approval would change this design. Tasks: none. Instead: run a web research pass before implementing.
- A2: Bump the plugin version 0.10.0 → 0.11.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, as each recent feature did. Tasks: T5. Instead: no version bump.
- A3: S6's test guards parser code this change does not touch, so it passes from the start. T1 is therefore not a `(red)` task, no red is recorded, and /verify V13 skips this change. Tasks: T1. Instead: none (there is no code to make it fail first).
- A4: `skills/grill/SDD.md` and `hooks/register.tsx` stay unchanged. SKILL.md alone describes the plan-mode file order, and the orchestration text is at its character budget. Tasks: T3. Instead: also reword SDD.md's Closing bullet.

### Files touched

- `skills/grill/`: PLAN-FORMAT.md, SKILL.md. The Review section, the tracing pass, the high-impact dialog and the approval view.
- `tests/`: progress-plan.test.ts. Guard showing that the pane parser ignores Review (A3).
- `docs/wiki/`: concepts.md, commands.md, pipelines.md. Describe the new approval view.
- `.claude-plugin/`: plugin.json, marketplace.json. Version bump (A2).

### Risks

- The writer under-reports its own assumptions, because it judges its choices "implied by the approach". Mitigation: the trace is mechanical (every Files path, every self-chosen Conventions line, every unasked default), and an anti-pattern names the miss.
- The dialog turns into a reflex click. Mitigation: only `[high]` items are asked, each names a concrete change and offers a real alternative, and no `[high]` item means no dialog.
- Riskiest task: T3 (rewrite SKILL.md step 7), because it carries the whole behaviour change and can only be validated by manual /grill runs.

## User stories

### S1: Every plan opens with Context and Review

Given /grill reaches step 7 in the SMALL or FEATURE lane, when it writes plan.md, then `## Context` is the first section, `## Review` comes right after it with `### Assumptions`, `### Files touched` and `### Risks` in that order, and the plan has no `## Risks and open questions` section.
Validation: manual: run /grill on a small change in a scratch project and check the section order with `grep -n '^##' docs/changes/<slug>/plan.md`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | headings of a new FEATURE plan.md | `## Context` then `## Review`, with `### Assumptions`, `### Files touched`, `### Risks` before `## User stories` | user | exact order |
| S1.2 | headings of a new SMALL plan.md | the same order, before `## Test cases` | user | exact order |
| S1.3 | `### Risks` of any new plan | at most 3 risk bullets plus one `Riskiest task: T<n>` line | user | ≤ 3 |
| S1.4 | `grep -c '^## Risks and open questions' plan.md` | `0` | user | exact |

### S2: Unasked choices become numbered assumptions

Given the writer chose something no gate item or Decisions row settles (a file outside the confirmed areas, a version bump, a wiki edit, a new dependency), when it writes `### Assumptions`, then each choice is an `A<n>` line naming its tasks and the obvious alternative, high-impact ones are tagged `[high]`, and a `### Files touched` line that exists only because of an assumption ends with its A-ID.
Validation: manual: run /grill on a change whose tasks will edit docs/wiki without the interview mentioning it, and check the A-line and the tagged Files touched line.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | a task edits `docs/wiki/commands.md`, never named in the interview | an `A<n>:` line naming that task; the `docs/wiki/` line in Files touched ends with `(A<n>)` | user | exact |
| S2.2 | a task adds a new dependency | its A-line carries `[high]` | user | exact |
| S2.3 | every file and choice traces to the gate or to Decisions | `### Assumptions` reads `None: ...` | user | exact |

### S3: Only high-impact assumptions are asked, before approval

Given the draft plan has assumptions, when /grill reaches the approval step, then it first calls one AskUserQuestion holding only the `[high]` assumptions (files outside the areas confirmed at the gate, a public interface or name, a new dependency, a deleted or moved file), each with the writer's choice first, a real alternative and "Drop it"; with no `[high]` assumption it shows no dialog. In plan mode this dialog comes before ExitPlanMode.
Validation: manual: two scratch runs, one whose plan adds a dependency and one with only a version bump; check that the first shows the dialog with that one question and the second shows none.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | assumptions: A1 [high] new dependency, A2 wiki edit, A3 version bump | one dialog, one question, about A1 only | user | exact |
| S3.2 | assumptions: only A1 version bump | no dialog | user | exact |
| S3.3 | plan mode, one [high] assumption | the dialog appears before the ExitPlanMode approval dialog | user | order |

### S4: Rejecting an assumption rewrites only its tasks

Given the user picks the alternative or "Drop it" for an assumption (in the dialog, or in chat by A-ID for a routine one), when the writer applies it, then it rewrites only the tasks listed under that A-ID, removes stale references from Files, waves and `## Commit`, and the A-line reads `A<n> changed: <new choice> (user's choice)`. If the fix creates a new high-impact assumption, it is asked once more; anything after that is settled in chat.
Validation: manual: in a scratch run, reject a `[high]` assumption and reply "A<n>: no wiki" to a routine one; diff plan.md before and after.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | reject A1 (tasks: T4) | only T4 changes among tasks; A1 line starts `A1 changed:` | user | exact |
| S4.2 | chat "A2: no wiki" (tasks: T6) | T6 no longer edits docs/wiki; its paths are gone from `## Commit` and Files touched | user | exact |
| S4.3 | the fix to A1 creates a new [high] assumption | one more dialog with that one; a further one is asked in chat | user | at most 2 dialogs |

### S5: The approval view is Context plus Review in both modes

Given the plan is drafted and any dialog is resolved, when /grill asks for approval, then in normal mode the chat message is `## Context` and `## Review` verbatim, the plan path, and "reply with an A-ID to change an assumption, or say implement the plan", with no task counts per model and no waves; in plan mode the plan-mode file starts with frontmatter, `# Plan:`, Context and Review, before any `## Decision NN` or `## Tree of Thought` section.
Validation: manual: one scratch run in normal mode (read the last chat message) and one in plan mode (read the top of the ExitPlanMode dialog).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | normal mode, last /grill message | Context + Review verbatim, path, the A-ID/implement line; no "tasks per model", no "waves" | user | exact |
| S5.2 | plan mode, the ExitPlanMode dialog | first sections are Context then Review | user | exact order |

### S6: The pane parser ignores the Review section

Given a plan with `## Review` and its `### Assumptions`, `### Files touched` and `### Risks` subsections above `## Tasks`, including a `Riskiest task: T2` bullet, when `parsePlan` reads it, then it returns the same tasks and waves as the same plan without the Review section.
Validation: automated `tests/progress-plan.test.ts::a Review section changes no task or wave`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | template fixture plus a `## Review` block after `## Context` | `tasks` and `waves` deep-equal those of the fixture without it | property: Review headings never match `^### T\d+:` | exact |
| S6.2 | same, with `- Riskiest task: T2 ...` in `### Risks` | task count unchanged (no task from the bullet) | property: only `### T<n>:` headings create tasks | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What is the real problem? | Approval is a ritual over choices the gate never showed; the length itself is not the problem | the user reads Context and trusts the gate; what slips through is post-gate choices | interview |
| 2 | What does the approval view hold? | Context, assumptions, files touched by module, at most 3 risks plus the riskiest task; no task counts, no waves | everything else was confirmed at the gate or is shown by the pane | interview |
| 3 | Which modes? | Both plan mode and normal mode | the user approves in both | interview |
| 4 | Approach | Hybrid A+D: a Review section on top, plus one dialog only for `[high]` assumptions | A alone relies on the reading habit being fixed; D alone asks routine items until they get clicked through | `tree.md` |
| 5 | Existing plans | Left as they are | six are done and one is already approved | interview |
| 6 | Lanes | SMALL and FEATURE | a SMALL plan can also assume something unasked | interview |
| 7 | Rejecting an assumption | Rewrite only its listed tasks, mark it `changed:`, one more dialog at most, then chat | a scoped fix that cannot loop | interview |

## Out of scope

- Splitting plan.md into plan.md + tasks.md, because it changes the pane, /verify V13 and Closing, and gains nothing in plan mode.
- Shortening tasks or Conventions, because weaker executors need the detail.
- Rewriting the 7 existing plans, because they are done or already approved.
- Changing the pane parser, /verify or /constitution code, because the Review section needs none of it.
- Asking routine assumptions (version, wiki, changelog) in the dialog, because they are only listed.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Repo root: the repository root. All paths below are relative to it. Do not touch anything under `.claude/` or `docs/changes/` (except where a task says so).
- Skill and wiki files are Markdown in English. Keep the house style: short sentences, bold lead-ins on bullets, backticks for paths and commands, colons rather than em dashes.
- Tests: `claude plugin test .` (baseline: `172 pass`, `0 fail`). Manifest, hooks and type check: `claude plugin validate .`.
- Do not edit `hooks/register.tsx`: its orchestration text is at its character budget.
- Executors never commit, push or install anything.

## Tasks

### T1: Add the parser guard test for the Review section

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-plan.test.ts` (modify)
  - `hooks/progress/plan.ts` (read)
- **Instructions**:
  1. Read `tests/progress-plan.test.ts`. It defines `DEMO` (a plan text built with `[...].join('\n')`, containing `## Context`, then `'Why this change exists, in a few lines.'`, then `## Tasks` with `### T1`..`### T3` and `## Execution waves`) and `DEMO_PLAN` (the expected `parsePlan` result).
  2. Directly after the test `'plan: a template plan parses tasks, agents, models and waves'`, add this test. It builds a copy of `DEMO` with a Review block inserted after the Context paragraph line:
     ```ts
     test('plan: a Review section changes no task or wave', () => {
       const review = [
         '',
         '## Review',
         '',
         '### Assumptions',
         '',
         '- A1 [high]: T3 adds a dependency, because it is shorter. Tasks: T3. Instead: write it by hand.',
         '- A2: bump the version. Tasks: T2. Instead: no bump.',
         '',
         '### Files touched',
         '',
         '- `hooks/progress/`: plan.ts. The parser.',
         '- `hooks/`: register.ts, index.ts. The rename. (A2)',
         '',
         '### Risks',
         '',
         '- The rename breaks an import: two names. Mitigation: grep for the old name.',
         '- Riskiest task: T2 Rename the module, because it touches two files.',
       ]
       const marker = 'Why this change exists, in a few lines.'
       const lines = DEMO.split('\n')
       const at = lines.indexOf(marker)
       expect(at).toBeGreaterThan(-1)
       const withReview = [...lines.slice(0, at + 1), ...review, ...lines.slice(at + 1)].join('\n')
       const parsed = parsePlan(withReview, DEMO_PATH)
       expect(parsed?.tasks).toEqual(DEMO_PLAN.tasks)
       expect(parsed?.waves).toEqual(DEMO_PLAN.waves)
       expect(parsed?.tasks.length).toBe(3)
     })
     ```
  3. Use the matchers the file already uses (`toEqual`, `toBe`). If `toBeGreaterThan` is not available in `claude-code/testing`, replace that line with `expect(at >= 0).toBe(true)`.
- **Acceptance criteria**:
  - [ ] The test `plan: a Review section changes no task or wave` exists and passes.
  - [ ] No other test changed.
- **Verify**: `claude plugin test . 2>&1 | tail -3` → `173 pass`, `0 fail`. This test guards unchanged code, so it passes at once; that is expected (no red for this task).
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/progress/plan.ts` or any other existing test.

### T2: Add the Review section to PLAN-FORMAT.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**:
  1. Replace the first paragraph after `# Plan format` (the one starting "`plan.md` is the output of `/grill`. Its reader is not the user and not you:") with:
     > `plan.md` is the output of `/grill`. It has two readers. The user reads its first two sections, `## Context` and `## Review`, to approve it: they hold everything the final gate did not show. The rest is for an orchestrator that will hand each task, alone, to a weaker model (Sonnet or Haiku) that never saw the interview. Write the rest so that each task can be done correctly by someone who reads **only that task and the Conventions section**.
  2. In the template (inside the ````md fence), directly after the `## Context` block (the line `<3–6 sentences: the problem, who has it, why now, and the chosen approach in one sentence.>` and its blank line), insert:
     ```md
     ## Review

     <What the user approves besides Context. Everything here is something the final gate did not show them. Rules: "The Review section" below.>

     ### Assumptions

     - A1 [high]: <the choice, in one line>, because <reason>. Tasks: T<n>. Instead: <the obvious alternative>.
     - A2: <a routine choice, e.g. bump the version 0.10.0 → 0.11.0>, because <reason>. Tasks: T<n>. Instead: <the alternative>.

     <Or: "None: every file and choice traces to the gate or to Decisions.">

     ### Files touched

     - `<dir>/`: <files>. <why, one line>
     - `<dir>/`: <files>. <why, one line> (A2)

     ### Risks

     - <risk>: <why it might happen>. Mitigation: <one line>.
     - Riskiest task: T<n> <title>, because <reason>.

     ```
  3. In the template, delete the whole `## Risks and open questions` block: its heading, the `- <risk>: <mitigation or what would settle it>` line, and the `<In the FEATURE lane, when \`extras\` lacks \`web-research\`, the first line is: ...>` paragraph. `## Out of scope` is then followed directly by `## Areas touched`.
  4. Directly before `## Sections by mode and lane`, add this new section:
     ```md
     ## The Review section

     `## Review` comes right after `## Context` in every SMALL and FEATURE plan. It holds three subsections, in this order. Never put a `### T<n>:` heading in it: the progress pane would read it as a task.

     - **Assumptions.** An assumption is a choice that changes what lands in the repo, or what the user must do, and that no confirmed gate item (problem, stories or cases, approach, out of scope) and no `## Decisions` row pins down. Find them with one tracing pass after the tasks are written:
       - every path in the union of the tasks' Files traces to the approach, a story or case, or a Decisions row;
       - every line of `## Conventions` you chose yourself (not copied from AGENTS.md, CLAUDE.md or the constitution);
       - every default nobody asked about: a name, a limit, a migration path, a version bump, a docs or changelog edit;
       - in the FEATURE lane, when `extras` lacks `web-research`, the first line is `- A1: State of the art not surveyed (Web research unchecked): <the assumption this leaves untested>. Tasks: none.`

       Whatever does not trace becomes an `A<n>` line, numbered from A1, naming the tasks that carry it and the obvious alternative.
     - **High impact.** Tag an assumption `[high]` when it is one of: a file outside the areas confirmed at the gate; a new or changed public interface or name; a new dependency; a deleted or moved file. Everything else (a version bump, wiki, README or changelog edits, a default inside one task) is routine and gets no tag. `/grill` asks the `[high]` ones before approval; routine ones are only listed.
     - **Files touched.** One line per module or directory, from the union of the tasks' Files. A line that exists only because of an assumption ends with its A-ID.
     - **Risks.** At most 3, each at most 3 lines with its reason and mitigation, then one `- Riskiest task: T<n> <title>, because <reason>.` line. A risk past the top 3 that an executor must know about goes into that task's Don't list.
     - **After the user decides.** An assumption the user changed reads `A<n> changed: <new choice> (user's choice). Tasks: ...`. One they dropped reads `A<n> changed: dropped (user's choice)`.
     ```
  5. In the `## Sections by mode and lane` table, add this row directly under the header separator line: `| Context, Review | always (SMALL and FEATURE) | always (SMALL and FEATURE) |`.
  6. Replace the bullet `- **SMALL**: at most 3 tasks (tests, code, apply delta); Decisions, Out of scope and Risks may each be one line or "none".` with `- **SMALL**: at most 3 tasks (tests, code, apply delta); Decisions, Out of scope, and the Assumptions and Risks of Review may each be one line or "none"; Files touched is always filled.`
- **Acceptance criteria**:
  - [ ] `grep -c '^## Risks and open questions' skills/grill/PLAN-FORMAT.md` → `0`.
  - [ ] `grep -c '^## Review$' skills/grill/PLAN-FORMAT.md` → `1` (in the template) and `grep -c '^## The Review section$'` → `1`.
  - [ ] In the template, `## Context` is followed by `## Review`, then `## User stories`.
  - [ ] The fence of the template still opens with ````md and closes with ````, so the template's inner ```bash fence is intact.
- **Verify**: `grep -nE '^## (Context|Review|User stories|Risks and open questions|The Review section|Sections by mode and lane)$' skills/grill/PLAN-FORMAT.md` → in this order: Context, Review, User stories, The Review section, Sections by mode and lane; no `Risks and open questions` line.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other section of PLAN-FORMAT.md (Rules for the tasks, The red record, the SDD sections).

### T3: Rewrite SKILL.md step 7 around Review and the high-impact dialog

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
- **Instructions**:
  1. In `## Where things go`, replace the bullet that starts `- **In plan mode** you can write only the plan-mode file.` with:
     > - **In plan mode** you can write only the plan-mode file. Put everything there instead, in this order: the plan's frontmatter, `# Plan:` title, `## Context` and `## Review`; then the `## Decision NN: <topic>` and `## Tree of Thought` sections; then the rest of the plan. The approval dialog then opens on Context and Review. After the user approves the plan, write the same content to `<root>/docs/changes/<slug>/` before anything else: the Decision sections to `decisions/`, the Tree of Thought to `tree.md`, the rest to `plan.md`.
  2. In the fuse table of step 1, change the Risk row's last cell from `a line under Risks in the plan` to ``a line under `### Risks` in the plan's Review``.
  3. Replace the whole body of `## 7. Output: the plan` (its three paragraphs, up to but not including `## Anti-patterns`) with:
     ```md
     Write `<root>/docs/changes/<slug>/plan.md` in the format of [PLAN-FORMAT.md](./PLAN-FORMAT.md): context, review, user stories (FEATURE) or test cases (SMALL), decisions with their why, out of scope, and a task list built for weaker executors, then the execution waves and the final verification. Set `status: draft`. Move the confirmed content of `stories.md` verbatim into the plan's `## User stories` or `## Test cases`, then delete `stories.md`: the plan holds the only copy.

     Fill the frontmatter fields `lane`, `mode`, `areas`, `constitution` and, in the FEATURE lane, `extras` (the steps that ran), and every section that PLAN-FORMAT's "Sections by mode and lane" requires for this mode and lane, including `## Closing` and `## Commit`.

     ### 7a. Review

     When the tasks are written, run the tracing pass of PLAN-FORMAT.md (The Review section) and fill `## Review`: the assumptions with their `[high]` tags, the files touched and the risks. In the FEATURE lane, when Web research did not run, the first assumption says that the state of the art was not surveyed and names the assumption this leaves untested.

     ### 7b. Confirm the high-impact assumptions

     When `### Assumptions` has a `[high]` line, call `AskUserQuestion` once before asking for approval (in plan mode, before ExitPlanMode). Ask one question per `[high]` assumption, at most 4. Each question names the concrete change ("T4 adds the `yaml` dependency") and offers your choice first (its label ending in "(Recommended)"), the obvious alternative, and "Drop it". More than 4 `[high]` assumptions means the interview ended too early: go back to step 2 with them as the frontier. Never ask routine assumptions. With no `[high]` line, show no dialog.

     When the user picks the alternative or "Drop it" (here, or later in chat by A-ID for any assumption, such as "A2: no wiki"):

     1. Rewrite only the tasks listed under that A-ID.
     2. Remove what no longer applies from their Files, the waves table, `## Commit` and `### Files touched`.
     3. Mark the line `A<n> changed: <new choice> (user's choice)`.
     4. If the fix creates a new `[high]` assumption, ask it in one more dialog. Settle any after that in chat.

     ### 7c. Ask for approval

     In normal mode, print `## Context` and `## Review` verbatim, the plan path, and: "Reply with an A-ID to change an assumption, or say implement the plan." Print no task counts and no waves: the progress pane shows them during execution. In plan mode, call ExitPlanMode: the plan-mode file already opens on Context and Review.

     Tell the user that once they approve it (say "implement the plan", or approve it in plan mode) it will be executed by the orchestration rule: Opus dispatches the tasks to `principia:executor` / `principia:executor-fast`, then reviews them. When they approve, set `status: approved`; the plan's `## Closing` then runs after the last wave ([SDD.md](./SDD.md), Closing).
     ```
  4. In `## Anti-patterns`, add these three bullets directly before the bullet `- Accepting a report, a checkbox or a "done" as evidence: re-run the command.`:
     ```md
     - A file, dependency or interface in the tasks that is neither an A-line nor explained by a gate item or a Decisions row.
     - Asking routine assumptions in the step 7b dialog, or offering only "Confirm / Needs changes" there.
     - Asking for approval, or calling ExitPlanMode, while a `[high]` assumption is still unasked.
     ```
- **Acceptance criteria**:
  - [ ] `grep -c 'summary of at most six lines' skills/grill/SKILL.md` → `0`.
  - [ ] `grep -c 'Risks and open questions' skills/grill/SKILL.md` → `0`.
  - [ ] `grep -cE '^### 7[abc]\. ' skills/grill/SKILL.md` → `3`.
  - [ ] The plan-mode bullet names the order frontmatter, `# Plan:`, Context, Review, then Decision and Tree of Thought sections.
- **Verify**: `grep -c 'summary of at most six lines\|Risks and open questions' skills/grill/SKILL.md; grep -nE '^### 7[abc]\. |^## (7\. Output|Anti-patterns)' skills/grill/SKILL.md` → `0`, then the lines `## 7. Output: the plan`, `### 7a. Review`, `### 7b. Confirm the high-impact assumptions`, `### 7c. Ask for approval`, `## Anti-patterns`, in this order.
- **Don't**:
  - Edit files not listed under Files.
  - Change steps 0–6, the final gate, or the existing anti-patterns.
  - Edit `skills/grill/SDD.md` or `hooks/register.tsx`.

### T4: Describe the new approval view in the wiki

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T2, T3
- **Files**:
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
- **Instructions**:
  1. In `docs/wiki/concepts.md`, replace the line ``docs/changes/<slug>/plan.md` is written for executors that never saw the interview: each task must be doable from that task and the Conventions section alone.`` with:
     > `docs/changes/<slug>/plan.md` has two readers. Its first two sections, Context and Review, are for you. Review lists the assumptions the plan made without asking (A1, A2, …; the high-impact ones are asked in one dialog before approval), the files touched by module, and at most three risks plus the riskiest task. The rest is written for executors that never saw the interview: each task must be doable from that task and the Conventions section alone.
  2. In `docs/wiki/concepts.md`, in the line starting `**Sections:** Context, User stories (FEATURE) or Test cases (SMALL), Decisions, Out of scope, Risks;`, replace `Context, User stories (FEATURE) or Test cases (SMALL), Decisions, Out of scope, Risks;` with `Context, Review, User stories (FEATURE) or Test cases (SMALL), Decisions, Out of scope;`.
  3. In `docs/wiki/commands.md`, replace the line `It ends with a summary of at most six lines: the lane, the approach, the R-IDs touched, the tasks per model, the waves, and the riskiest task.` with:
     > Before it asks for approval, it asks you in one dialog about each high-impact assumption: a file outside the agreed areas, a public interface or name, a new dependency, a deleted or moved file. With none, there is no dialog. Then it shows Context and Review: reply with an A-ID to change an assumption (`A2: no wiki`), or say `implement the plan`.
  4. In `docs/wiki/pipelines.md`, directly after the line `- Proposals, plans, option files and the Tree of Thought all go into the plan-mode file as sections.`, add the line `- The plan-mode file opens on Context and Review, so the approval dialog shows them first. High-impact assumptions are asked in a dialog before it.`
- **Acceptance criteria**:
  - [ ] `grep -c 'summary of at most six lines' docs/wiki/commands.md` → `0`.
  - [ ] `grep -c 'Context, Review, User stories' docs/wiki/concepts.md` → `1`.
  - [ ] `grep -c 'opens on Context and Review' docs/wiki/pipelines.md` → `1`.
- **Verify**: `grep -c 'summary of at most six lines' docs/wiki/commands.md; grep -c 'Context, Review, User stories' docs/wiki/concepts.md; grep -c 'opens on Context and Review' docs/wiki/pipelines.md` → `0`, `1`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other line.

### T5: Bump the plugin version to 0.11.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In both files, change `"version": "0.10.0"` to `"version": "0.11.0"`. Change nothing else.
- **Acceptance criteria**:
  - [ ] Both files contain `"version": "0.11.0"` and no `0.10.0`.
- **Verify**: `grep -c '"version": "0.11.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && claude plugin validate .` → `1` for each file, then exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Change the description, keywords or any other field.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T5 | each task's Verify re-run by the orchestrator; T1 passes at once (a guard over unchanged code, no red to record) |
| 2 | T4 | T4's Verify; the wiki wording matches PLAN-FORMAT.md and SKILL.md as written in wave 1 |

## Final verification

- `claude plugin test . 2>&1 | tail -3` → `173 pass`, `0 fail` (S6).
- `claude plugin validate .` → exit 0.
- `grep -rn 'summary of at most six lines\|Risks and open questions' skills/grill docs/wiki` → no output.
- `git diff --stat -- hooks/ skills/verify skills/constitution` → empty (no parser, verify or constitution change).
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S1: run `/grill` on a small FEATURE request in a scratch project. `grep -n '^##' docs/changes/<slug>/plan.md` shows Context, Review (with Assumptions, Files touched, Risks) before User stories, and no `## Risks and open questions`. Repeat with a SMALL request (Test cases).
  - [ ] S2: in a run whose tasks edit docs/wiki without the interview naming it, the wiki edit is an `A<n>` line and its Files touched line ends with `(A<n>)`. A new dependency carries `[high]`.
  - [ ] S3: a run whose plan adds a dependency shows one dialog with only that question. A run with only a version bump shows no dialog. In plan mode the dialog comes before ExitPlanMode.
  - [ ] S4: reject a `[high]` assumption and reply "A<n>: no wiki" to a routine one. Only the listed tasks change, the stale paths leave Files touched and `## Commit`, and the lines read `A<n> changed: ...`.
  - [ ] S5: in normal mode the last /grill message is Context + Review verbatim, the path and the A-ID/implement line, with no task counts or waves. In plan mode the ExitPlanMode dialog opens on Context then Review.

## Closing

1. Final checks: every command of `## Final verification` gives its expected result.
2. Manual checklist: the user answers ok on every line.
3. Set `status: done` in this file. Classic mode: no archive move.
4. Post the block of `## Commit` for the user. principia's own commits leave out the Co-Authored-By and Claude-Session trailers.

## Commit

```bash
git add skills/grill/PLAN-FORMAT.md skills/grill/SKILL.md tests/progress-plan.test.ts docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/pipelines.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/plan-review
git commit -F - <<'EOF'
feat(grill): a Review section that makes plan approval mean something (v0.11.0)

Plans run 400-750 lines and the user reads only Context, trusting the
gate. Choices the plan writer made after the gate (files outside the
agreed area, dependencies, version bumps, wiki edits) were approved
without anyone pointing them out.

Every SMALL and FEATURE plan now has a Review section right after
Context: the assumptions the writer made without asking, traced from
the tasks' files and conventions, the files touched by module, and at
most three risks plus the riskiest task. High-impact assumptions are
asked in one dialog before approval; rejecting one rewrites only its
tasks. Context and Review are the approval view in chat and the top
of the plan-mode dialog.
EOF
```
