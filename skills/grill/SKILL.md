---
name: grill
description: Research-first design interview. Grills the user one question at a time down a design tree, branches the approach with Tree of Thought, and ends in a plan built for weaker executors.
disable-model-invocation: true
argument-hint: "<request> | I-NN | approve docs/theory/<topic>.md"
---

The user wants to stress-test an idea and turn it into a plan: `$ARGUMENTS`. If that is empty, ask what the idea is, then continue.

Interview the user relentlessly until you reach a shared understanding, then write a plan that weaker models can execute without coming back with questions. Do not implement anything during `/grill`, except in the TRIVIAL lane (step 0).

Talk to the user in the language they write in. Write every file (option files, tree, plan) in English.

## Where things go

- `<slug>`: a short dash-case name for the idea (`offline-sync`, `radar-tracker-ukf`).
- `<root>`: the git top level (`git rev-parse --show-toplevel`), when there is one; otherwise the nearest folder, starting with the current one and going up, that holds a `docs/changes/` folder or a `docs/BACKLOG.md` file, the walk stopping after `$HOME` or `/`; otherwise none. Run `bash <this skill's base directory>/changes.sh root` to find it. On exit 3 ask the user once, in one `AskUserQuestion`: `git init` here (Recommended), use this folder without git, or another folder; write nothing before the answer.
- A change's files go in fixed places ([PLAN-FORMAT.md](./PLAN-FORMAT.md), Where a change's files go): docs in `<root>/docs/changes/<slug>/` (`plan.md`, `tree.md`, `stories.md`, `decisions/NN-<topic>.md`, `notes/`), prototypes in `<root>/prototypes/<slug>/`. `bash <this skill's base directory>/changes.sh path <slug> <kind> [name]` prints each place.
- **In plan mode** you can write only the plan-mode file. Put everything there instead, in this order: the plan's frontmatter, `# Plan:` title, `## Context` and `## Review`; then the `## Decision NN: <topic>` and `## Tree of Thought` sections; then the rest of the plan. The approval dialog then opens on Context and Review. After the user approves the plan, write the same content to `<root>/docs/changes/<slug>/` before anything else: the Decision sections to `decisions/`, the Tree of Thought to `tree.md`, the rest to `plan.md`. The one exception is `bash ../definitions/ids.sh take` in SDD mode, which writes only under `.git/principia/` (SDD.md, Writing the delta).
- In every mode, Closing archives a finished change: both trees move to `archive/YYYY-MM-DD-<slug>/` (`bash <this skill's base directory>/changes.sh archive <slug>`).
- **Pause.** When the user pauses the interview before the plan exists, write `docs/changes/<slug>/notes/interview.md`: a `Status: paused <YYYY-MM-DD>` line, the lane, mode and extras, the settled decisions with their why, and the open items. The folder stays at the top of `docs/changes/`.
- **Drop.** When the user drops the change, run `bash <this skill's base directory>/changes.sh drop <slug>`, show its list, ask once, and on yes run `bash <this skill's base directory>/changes.sh drop <slug> --yes`; then `<backlog> move <id> dropped <reason>` for its card.

## 0. Mode and lane

- **Backlog card.** When `$ARGUMENTS` is only a card ID (`I-07`, matching `^I-[0-9]+$`), read `<root>/docs/BACKLOG.md` in the format of [BACKLOG-FORMAT.md](../propositions/BACKLOG-FORMAT.md). The request is that card's title plus its detail lines; use it as the idea everywhere below and keep the ID for step 7. If the board or the ID does not exist, say so and ask for the idea. If the card is in Planned, Done or Dropped, name its column (and its `#plan/`) and ask whether to grill it again before going on. In the TRIVIAL lane there is no plan: with the edit, move the card straight to `## Done` as `- [x]`, with no `#plan/`, run `bash <this skill's base directory>/../propositions/check-board.sh <root>/docs/BACKLOG.md`, and add `docs/BACKLOG.md` to the commit. In the text below, `<backlog>` stands for `bash <this skill's base directory>/../propositions/backlog.sh -b <root>/docs/BACKLOG.md`. Any other `$ARGUMENTS` is free text. In the SMALL or FEATURE lane it gets a card once the lane is confirmed and before research: create the board from the template of BACKLOG-FORMAT.md if it is missing, run `<backlog> add user "<the request as an English title>"`, say the new ID in one line, and use it as the card from then on. TRIVIAL free text gets no card.
- **Prerequisites.** For each card, read its `needs` lines. The first message after the lane dialog (the one that sends the research agents) lists each need as `I-NN needs I-MM (<state>): <label>` with its `#plan/` path when it has one, and reads the `## Context` and `## Review` of that plan. A need whose card is Executing or Planned is planned against what that plan promises; a need still in Ideas makes a `[high]` assumption of what it will deliver. Planning is never refused for a blocked card.
- **Mode.** Run the detect command of [SDD.md](./SDD.md) (Detect) at `<root>`. In an SDD project, read SDD.md in full and [SPEC-FORMAT.md](../definitions/SPEC-FORMAT.md) (paths relative to this skill's base directory), then the files SDD.md's Read section lists. Otherwise run in classic mode and read only SDD.md's `## Lanes`, without its delta and constitution parts.
- **Draft theory doc.** A request to review or approve an existing `Draft` theory doc (`/grill approve docs/theory/<topic>.md`) has no lane yet: follow [THEORY.md](./THEORY.md) (Reviewing a Draft doc). Its last step opens the lane dialog below if work remains.
- **Approved theory doc to explain.** A request to add the missing In-words paragraphs to an `Approved` theory doc (`/grill explain docs/theory/<topic>.md`, usually one approved before In-words paragraphs were required) takes the TRIVIAL lane: follow [THEORY.md](./THEORY.md) (Explaining an Approved doc).
- **Lane.** Classify the request as TRIVIAL, SMALL or FEATURE with the criteria of SDD.md (Lanes) and confirm it with the user in the dialog that section describes. Classic mode uses the same lanes with no delta: SMALL is at most 3 tasks (tests, code) in one module. If you cannot classify without seeing the code, send the Project agent of step 1 first and classify when it returns.
- **Theory.** Apply the gate of [THEORY.md](./THEORY.md) (When it applies). When it applies, its question rides in the lane dialog; on "Theory doc first", follow THEORY.md before step 2.
- **Extras.** In the FEATURE lane the lane dialog also asks which extra steps to run: Web research, Paper search, Tree of Thought or None (SDD.md, Lanes). Keep the answer: it decides which optional agents step 1 sends, whether the second research pass runs, and whether step 4 runs. A request whose words settle all three steps skips the question (SDD.md, Lanes).
- **TRIVIAL ends here.** Follow SDD.md's TRIVIAL flow: one message, the edit on the user's yes, the project's commands, the commit. In classic mode the commands are the test and lint commands that the project's AGENTS.md, CLAUDE.md or README names.

## 1. Research before asking

By lane: TRIVIAL runs no research. SMALL sends only the **Project** agent, scoped to the touched area and its code. FEATURE sends the **Project** agent plus the agents its extras answer checked (step 0): **State of the art** when Web research is checked, **Papers** when Paper search is checked and Web research is not. With None, FEATURE sends only the Project agent. In SDD mode the Project agent also reads the Constitution and Commands sections of AGENTS.md and the touched area files, and returns the R-lines the idea touches.

After the lane dialog and before the first interview question, send every agent that the lane and the extras call for in **one message**, so they run in parallel:

- **Project** (`Explore` agent, thoroughness "very thorough" for a big repo, "medium" otherwise): read `CLAUDE.md`, the README and the code the idea touches. Return: what already exists that could be reused or extended (paths relative to the repo root, with line numbers), the conventions to follow, the build/test/lint commands, and anything that conflicts with the idea.
- **State of the art** (`general-purpose` agent, **no model**, so it runs on the executor model), only when Web research is checked: how this problem is solved today. Dominant and emerging approaches, reference libraries and tools with current versions, exemplary repositories, known pitfalls, and what practitioners tried and abandoned. When Paper search is also checked, it also searches papers with the Consensus MCP (`mcp__claude_ai_Consensus__search`, loaded with ToolSearch). Every finding with a link. At most ~10 findings.
- **Papers** (`general-purpose` agent, **no model**), only when Paper search is checked and Web research is not: the papers on this problem, found with the Consensus MCP (`mcp__claude_ai_Consensus__search`, loaded with ToolSearch), and no other web search. Every finding with a link. At most ~10 findings.

Wait for all of them before asking anything. Then **fuse** the findings: give each relevant finding exactly one destination and cut the rest (keep about 7):

| Destination | When | Becomes |
| --- | --- | --- |
| Question | it exposes a decision only the user can make | a question in the interview, citing the source |
| Option | it is a viable route | one of the options in a decision or a Tree of Thought branch |
| Table stakes | everything in the area does it; the user will expect it | a proposal to include it (or to cut it consciously) |
| Anti-scope | practitioners tried it and abandoned it, or call it a trap | a proposed out-of-scope item, with the reason |
| Risk | it contradicts an assumption and cannot be settled now | a line under `### Risks` in the plan's Review |

A finding that contradicts something the user said never decides on its own: it becomes a question ("You said A; most projects converge on B because of C. Keep A?").

If the user's answers later change the direction (a new constraint, a different niche) and Web research is checked, run **one short, focused** second research pass aimed at the new direction. Do not repeat the broad pass.

When Web research is unchecked, send no State of the art agent and no second pass. If the user says "research it" (or the same in their language) at any point, send the State of the art agent then, aimed at the decisions still open, and fuse its findings into them. The single-fact lookups of step 2 run either way.

## 2. The design tree

Map the idea as a **design tree**: each decision branches into the decisions that depend on it. The **frontier** is every decision whose prerequisites are settled. Track the tree and the frontier yourself; do not show the whole tree to the user.

Ask **one question at a time**: always the frontier decision that is most upstream, the one whose answer unblocks the most other decisions. With every question give your **recommended answer** and a one-line reason, worded so that "yes" accepts it. Then wait.

Each answer reshapes the tree: recompute the frontier and ask the next question. Do not accept vague answers ("something like a dashboard"): ask why until the answer is concrete and testable. Challenge assumptions, including ones that clash with the code or with the research.

**Facts are yours to find; decisions are the user's.** When a question needs a fact (what the code does, whether a library supports something, a version), send a subagent to find it (`Explore` for the codebase, `general-purpose` with no model for the web). Never ask the user for something you could look up. Do not block on the lookup: ask another frontier question that does not depend on it meanwhile. These lookups run whatever the extras answer (step 0): each one settles a single fact; it is not a survey.

**Explain a quantity before asking about it.** When a question rests on a technical quantity (a threshold, a false-alarm rate, a tolerance band, a statistic), first say in 2-4 sentences or a small table what it is, why it is needed, and one numerical example: real values from the code or the docs first, an illustrative one marked "for example". Then ask, with your recommendation. When the user asks for more, give the long form of [THEORY.md](./THEORY.md) (Explaining an equation).

Cover at least: the real problem and who has it, success criteria (testable; each becomes a user story or a test case in step 5), constraints (stack, deadline, data, performance, safety), edge cases, the approach, and the boundary (what is out of scope).

In SDD mode also cover: the spec delta (every requirement added, changed or removed, as EARS lines), the constitution check (the principles the change touches) and every `[NEEDS CLARIFICATION]` marker in the touched areas.

**The graph.** Keep the cards' arrows in step with the interview.

- A prerequisite found during the interview: ask "Add `I-NN needs I-MM: <label>`?". On yes run `<backlog> link`; a prerequisite with no card gets `<backlog> add` first, on the same yes.
- "This also covers I-MM": the plan closes several cards. Refuse when a card outside the plan lies on a `needs` path between two of them, and ask to split.
- A card too big for one plan: propose splitting it into new cards with their arrows. The original is narrowed or dropped on the user's yes.

## 3. Choosing the channel for each question

Plain text is the default channel of the interview. Options frame the answer before the user has thought about it, and a click carries no reason you can challenge.

- **Default: plain text.** Ask the question in chat with your recommended answer and a one-line reason. The user answers in their own words. Do not list options unless the user asks for them. The Tree of Thought mode and branch choices are always asked this way, with one line of reason per option, recommended first ([TREE.md](./TREE.md) steps 3 and 8).
- **Closed, mechanical choices** (the lane and extras dialog, the final gate, or a decision whose options enumerate naturally and whose reason does not matter, such as an output format) → `AskUserQuestion` with **a single question**. Put your recommended option first, its label ending in "(Recommended)". The tool adds "Other" by itself; do not add one. Make the question stand on its own: the user may see only the dialog.
- **A real choice between routes that need long text, code or a comparison table** → write `<root>/docs/changes/<slug>/decisions/NN-<topic>.md` in the format of [OPTIONS-FORMAT.md](./OPTIONS-FORMAT.md) (`NN` increments from 01). Print its path, one line per option, and your recommendation. The user answers in chat with a letter (`C`), a combination (`A+C`) or a tweak (`B, but ...`). Then mark the file decided.
- When the user picks a non-recommended option in a dialog on a decision that others depend on, ask why in plain text before moving on.

## 4. Tree of Thought

FEATURE lane only, when Tree of Thought is checked in the extras (step 0). At the **approach decision** (once the problem, the success criteria and the hard constraints are settled), and whenever the user asks you to "branch it out", follow [TREE.md](./TREE.md): a rubric and 3 to 5 competing strategies, then ask in chat, one line of reason per mode, how to branch: **inline** (you sketch every branch yourself in one reply; the default), **in parallel on an external orchestrator** (only when one is available), **in parallel on Claude subagents** (one Opus agent per branch; heavy on usage limits), or a custom request such as a prototype of each branch (TREE.md step 3a: a `tot/<slug>/<letter>` git worktree for project code, `prototypes/<slug>/` for mockups, never merged). The branches are scored against the success criteria, pruned, optionally expanded one level, and written to `tree.md`. The user picks in chat a branch, a hybrid, more expansion, or a prototype.

When Tree of Thought is unchecked, ask the approach decision through the channel of step 3, with 3 competing strategies as its options and your recommendation first, and write no `tree.md`. "Branch it out" still runs TREE.md on any decision.

## 5. Stories and test cases

SMALL and FEATURE. When the approach is settled and only the final gate is left, turn each success criterion into concrete checks, so that the expected values are fixed with the user before any code exists.

- **FEATURE**: write `<root>/docs/changes/<slug>/stories.md`. One story per success criterion, headed `### S<n>: <title>`, written as "Given <state>, when <action>, then <observable outcome>." Under it: a `Validation:` line (an automated acceptance test that exercises the story end to end, or `manual: <what the user runs and checks>` when no test can, such as a figure or a prompt an agent follows); in SDD mode a `Refs:` line with the ADDED or MODIFIED R-IDs it covers (every such ID is in at least one story); and a case table `| Case | Input | Expected | Origin | Tolerance |`.
- **SMALL**: no stories. Write the case table alone, under `## Test cases`. A bug fix has at least one case that reproduces the bug, with the value the code should return.
- **Origin** is one of: `analytic` (exact by hand), `published` (paper or book, with table or figure), `reference` (another implementation, with name and version), `property` (an invariant, a bound, a symmetry, or a distribution under the null with its seed and band), `user` (a value the user gave). The output of the code being written is never an expected value: no snapshot, no golden file, no "ran it and got this".
- Fill the cases yourself from the research, the code and the interview. Print the path and one line per story, and let the user correct them in chat or by editing the file (re-read it before each revision). Ask one at a time, as in step 2, only about the cases whose origin is `user` or still missing. A case nobody can give an origin is cut or turned into a `property` case, never invented.
- A change with no observable behaviour (docs that change nothing the software does) writes `None: <why>` instead. Prompt, skill or help text that changes what an agent does has stories, validated `manual`.

## 6. Final gate

When the frontier is empty, call `AskUserQuestion` once with four questions, one each for: **the problem**, **the success criteria**, **the approach**, **the out-of-scope list**. Each question states the item in full (the user may see only the dialog) and offers "Confirm" and "Needs changes". Anything not confirmed sends you back to that branch of the tree. Do not write the plan until all four are confirmed. In the SMALL lane ask only two questions: the problem and the success criteria. In SDD mode the success-criteria question states the delta lines verbatim. The success-criteria question states the stories of `stories.md` in full (in SMALL, the test cases). Confirming it freezes them.

## 7. Output: the plan

Write `<root>/docs/changes/<slug>/plan.md` in the format of [PLAN-FORMAT.md](./PLAN-FORMAT.md): context, review, user stories (FEATURE) or test cases (SMALL), decisions with their why, out of scope, and a task list built for weaker executors, then the execution waves and the final verification. Set `status: draft`. Move the confirmed content of `stories.md` verbatim into the plan's `## User stories` or `## Test cases`, then delete `stories.md`: the plan holds the only copy. When a task's Files name a binary under `prototypes/` and `bash <this skill's base directory>/changes.sh lfs status` prints `unset`, ask the LFS question of [PLAN-FORMAT.md](./PLAN-FORMAT.md) (Where a change's files go) before asking for approval.

Fill the frontmatter fields `lane`, `mode`, `areas`, `constitution`, `card` (`I-NN` or `[I-NN, I-MM]`, only for a backlog card, step 0) and, in the FEATURE lane, `extras` (the steps that ran), and every section that PLAN-FORMAT's "Sections by mode and lane" requires for this mode and lane, including `## Closing` and `## Commit`.

**Backlog card.** For a backlog card, once `plan.md` is written (in plan mode, once the real files are written after approval), move every card of the plan with `<backlog> move <id> planned docs/changes/<slug>` instead of editing the board by hand. The check runs inside the script. The plan's Closing moves the cards to Done (PLAN-FORMAT.md, Backlog card).

### 7a. Review

When the tasks are written, run the tracing pass of PLAN-FORMAT.md (The Review section) and fill `## Review`: the assumptions with their `[high]` tags, the files touched and the risks. In the FEATURE lane, when Web research did not run, the first assumption says that the state of the art was not surveyed and names the assumption this leaves untested.

Then run `<backlog> overlap <root>/docs/changes/<slug>/plan.md`. For each line it prints, run `<backlog> link <A> touches <B> <files>` and add a `### Risks` line naming the other card and the files.

Then run `bash <this skill's base directory>/check-paths.sh <plan> <root>` on the plan (in plan mode, on the plan-mode file). While it prints lines, rewrite each one: a path in the project relative to the repo root, principia's scripts as `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/…"`, a home folder in test data as `/home/u/`, a `cd <dir> &&` as a command run from the root. Then run it again. Ask for approval only once it exits 0.

### 7b. Confirm the high-impact assumptions

When `### Assumptions` has a `[high]` line, call `AskUserQuestion` once before asking for approval (in plan mode, before ExitPlanMode). Ask one question per `[high]` assumption, at most 4. Each question names the concrete change ("T4 adds the `yaml` dependency") and offers your choice first (its label ending in "(Recommended)"), the obvious alternative, and "Drop it". More than 4 `[high]` assumptions means the interview ended too early: go back to step 2 with them as the frontier. Never ask routine assumptions. With no `[high]` line, show no dialog.

When the user picks the alternative or "Drop it" (here, or later in chat by A-ID for any assumption, such as "A2: no wiki"):

1. Rewrite only the tasks listed under that A-ID.
2. Remove what no longer applies from their Files, the waves table, `## Commit` and `### Files touched`.
3. Mark the line `A<n> changed: <new choice> (user's choice)`.
4. If the fix creates a new `[high]` assumption, ask it in one more dialog. Settle any after that in chat.

### 7c. Ask for approval

In normal mode, print `## Context` and `## Review` verbatim, the plan path, and: "Reply with an A-ID to change an assumption, or say approve the plan." Print no task counts and no waves: the plan band shows them during execution. Before the approval line, print the overlaps found in 7a and offer "turn `touches` into `needs` so one waits for the other?"; on yes run `<backlog> link <A> needs <B> <label>`. In plan mode, call ExitPlanMode: the plan-mode file already opens on Context and Review.

Tell the user what approval does: "approve the plan" (or "implement the plan", or approving in plan mode) sets `status: approved` and runs nothing in this window. Then end the reply with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` alone in a code block, and dispatch nothing. In the fresh window the orchestration rule runs the plan's wave 0 (`<backlog> start <cards>`), dispatches the tasks to `principia:executor` / `principia:executor-fast`, reviews them, and runs the plan's `## Closing` after the last wave ([SDD.md](./SDD.md), Closing). "implement here" runs it in this window instead.

## Anti-patterns

- Starting the interview before the research the lane and the extras call for came back, or interviewing in a vacuum without reading the code.
- Inventing options for a question that is still open.
- Asking several questions at once, or a question whose answer depends on another still open.
- Asking the user for a fact you could look up.
- Fixing the approach without branching it when Tree of Thought is checked, or without competing options when it is not (step 4).
- Spawning Claude subagents for Tree of Thought branches when the user did not pick that mode.
- Asking the Tree of Thought mode or branch in a dialog; building a prototype outside `prototypes/<slug>/` or a `tot/<slug>/<letter>` worktree; merging a prototype.
- Sending the State of the art or Papers agent, or running Tree of Thought, when the user did not check it in the extras (step 0) or ask for it later.
- Dumping research findings as a lecture: each one becomes a question, an option, a boundary or a risk, or it is cut.
- Letting the research overrule the user. It advises; the user owns the scope.
- Accepting a vague answer and moving on.
- Using the output of the code being written as an expected value, or planning a red that is an import error.
- Writing tasks that only make sense to someone who sat through the interview.
- Starting to implement inside `/grill` outside the TRIVIAL lane.
- Running wave 0 or dispatching an executor in the /grill window after "approve the plan", "implement the plan" or plan-mode approval: hand off, unless the user said "implement here".
- Why or history in a delta line: it goes to Decision records, or nowhere.
- Changing a requirement outside a plan's Spec delta.
- A file, dependency or interface in the tasks that is neither an A-line nor explained by a gate item or a Decisions row.
- Asking routine assumptions in the step 7b dialog, or offering only "Confirm / Needs changes" there.
- Asking for approval, or calling ExitPlanMode, while a `[high]` assumption is still unasked.
- Accepting a report, a checkbox or a "done" as evidence: re-run the command.
- Writing a file of a change outside its fixed place, or a binary under `docs/changes/`.

---

_The design tree, frontier and "facts are mine, decisions are yours" come from Matt Pocock's `grilling` skill (MIT License). See the plugin's LICENSE._
