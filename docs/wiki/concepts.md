# Concepts

What each piece is and why it exists. [Home](./README.md) · [Commands](./commands.md) · [Pipelines](./pipelines.md) · [Troubleshooting](./troubleshooting.md)

The format files in `skills/` are the source of truth; this page summarises them.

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

The commands carry Newton's names; the files they write keep plain English names.

Sources: Motte's 1729 translation on Wikisource ([Definitions](https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_%281729%29/Definitions), [Axioms, or Laws of Motion](https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_%281729%29/Axioms,_or_Laws_of_Motion)); the [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/newton-principia/); the [Dictionary of National Biography, vol. 40](https://en.wikisource.org/wiki/Page:Dictionary_of_National_Biography_volume_40.djvu/386) on MS Dd.9.46.

## Project layout

```
AGENTS.md                 constitution: C-NN rules, version, Commands, Conventions (≤80 lines)
CLAUDE.md                 @AGENTS.md + Claude-only notes
docs/
  SPEC.md                 index: Purpose, Glossary, Constraints, Success criteria, Areas
  spec/<area>.md          R-<PFX>-NN lines (EARS), Assumptions, Retired: line
  DECISIONS.md            ## Open + D-NN entries (append-only)
  theory/<topic>.md       equations with sources (when Theory first is a rule)
  changes/<slug>/         plan.md, tree.md, red.md, decisions/, notes/ while the change is open
  changes/archive/        closed changes, YYYY-MM-DD-<slug>/
prototypes/<slug>/        prototypes, renders, images, videos of a change (binaries through Git LFS, or ignored)
prototypes/archive/      closed changes' prototypes, YYYY-MM-DD-<slug>/
```

The project root is the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`; else the skill asks you once: `git init` in the start folder (recommended), use the start folder without git, or name another folder. `skills/grill/changes.sh` prints each place, checks a change folder, archives and drops a change.

| Document | Answers | Written by | Changed by | Read by |
| --- | --- | --- | --- | --- |
| `AGENTS.md` (constitution) | **how** agents work | `/laws` | `/laws amend` | every agent, every session; `/grill` |
| `docs/SPEC.md` + `docs/spec/` | **what** the system does now | `/definitions` | a plan's Spec delta, applied by its last task | `/grill` (touched areas only) |
| `docs/DECISIONS.md` | **why** it is so | `/laws`, `/definitions`, plans | appended by plans; never rewritten | `/grill` (entries citing touched IDs) |
| `docs/theory/<topic>.md` | the **maths** | `/grill`'s theory module, `/definitions adopt` | the theory module (back to Draft, re-approved) | plans, executors (quoted in tasks) |
| `docs/changes/<slug>/` | the **change** in progress | `/grill` | you, before approval | the orchestrator |

## The constitution

The project's `AGENTS.md`, written as numbered rules. It covers the process, not the product.

```md
## Constitution (v1.1, amended 2026-11-12)
- **C-01 MUST** Run Python only through `uv run`; never bare `python`, `pytest` or `ruff`.
  - Check: `! git grep -nE '^\s*(python3?|pytest|ruff) ' -- '*.md' '*.sh' ':!AGENTS.md'`
- **C-02 MUST** Agents never run `git add`, `git commit` or `git push`; when a change is done, post one commit block.
- **C-03 MUST** Theory first for computed quantities (papers: `papers/`, to download: `papers/TO_DOWNLOAD.md`).
- **C-04 SHOULD** Every stated number carries its derivation.

## Commands
- Test: `uv run pytest`
- Lint: `uv run ruff check .`
- Build: none
```

- **MUST** cannot be argued around: breaking one takes `/laws amend` or an explicit exception from you, recorded as a D-entry (`Status: exception to C-NN`). **SHOULD** can be broken with a one-line reason in the plan.
- **Check:** an optional read-only command that exits 0 when the rule holds. An SDD plan's Closing runs every Check; a failure stops it. A rule with no Check is judged by reading.
- **Version:** `vMAJOR.MINOR`. MINOR when a rule is added or reworded; MAJOR when one is removed or redefined. Every amendment gets a D-entry. Plans record the version they were checked against.
- **Three rules change how principia behaves**, so keep their wording:
  - the **git rule** (the one that mentions `git commit`): whether a change ends with a commit block for you or an agent commit;
  - **`Theory first … (papers: <dir>, to download: <file>)`**: turns on `/grill`'s theory module;
  - a **trivial rule** that lists what counts as trivial: replaces the TRIVIAL lane criteria.
- `CLAUDE.md` holds only `@AGENTS.md` and Claude-only notes, so Codex, Gemini CLI and Copilot read the same rules.

### Principles library

`/laws` offers these as one multi-select per group. Recommended entries are marked ★.

| Group | Entries |
| --- | --- |
| Workflow | ★ Plan first (MUST) · ★ Strong plans, cheap implements (MUST) · ★ One change, one commit (MUST) · Grill first (SHOULD) |
| Git | ★ Never stage or commit (MUST) · ★ No agent co-author (MUST) · ★ Conventional Commits (SHOULD) · One repo per plan (SHOULD) |
| Reproducibility | ★ Project runner only (MUST) · ★ Fixed seeds (MUST) · ★ Lock file committed (MUST) · ★ Numbers carry derivations (SHOULD) |
| Numerics | ★ Theory first (MUST) · ★ Tolerances with a reason (MUST) · ★ Degenerate inputs defined (MUST) · SI units (SHOULD) |
| Data | ★ Raw data stays out (MUST) · ★ Synthetic test data (MUST) · ★ Missing data is reported (MUST) |
| Testing | ★ Every requirement tested (SHOULD) · Tests and eyes (SHOULD) |
| Layers | Match the generation (SHOULD) · Never retrofit legacy (SHOULD) |
| Language and docs | ★ English only (MUST) · Sourced claims (SHOULD) |

Full texts, Checks and the reason for each: `skills/laws/PRINCIPLES.md`.

## The spec

What the system does **now**, nothing else. No why (→ DECISIONS), no history (→ git), no equations (→ theory), no tasks (→ changes), no layout or run instructions (→ AGENTS Conventions or README).

- **Index** `docs/SPEC.md`: Purpose (3–5 sentences), Glossary, Constraints (≤10 lines), Success criteria (3–7), Areas table.
- **Areas:** one per part of the system, each with a 2–5 letter prefix. While small they are `## Area:` sections of `docs/SPEC.md`; past ~300 lines, `/definitions split` moves them to `docs/spec/<area>.md`.
- **Each area:** `Requirements`, `Assumptions` and a last line `Retired: R-…` (or `none`).
- **At most 3** `[NEEDS CLARIFICATION: <question>]` markers in the whole spec; everything else becomes an assumption. `/grill` turns a marker in a touched area into a question.

### Requirement lines (EARS)

One bullet, one line, exactly one SHALL, testable, with units:

| Pattern | Example |
| --- | --- |
| `THE SYSTEM SHALL …` | `- **R-DET-01** THE SYSTEM SHALL accept range profiles of 64 to 65536 cells.` |
| `WHEN <trigger> THE SYSTEM SHALL …` | `- **R-IO-04** WHEN the user requests an export THE SYSTEM SHALL write the detection list as CSV.` |
| `WHILE <state> THE SYSTEM SHALL …` | `- **R-DET-06** WHILE calibration is running THE SYSTEM SHALL report no detections.` |
| `IF <condition> THEN THE SYSTEM SHALL …` | `- **R-DET-04** IF the profile holds fewer than 2N+1 cells THEN THE SYSTEM SHALL raise ValueError.` |
| `WHERE <option> THE SYSTEM SHALL …` | `- **R-DET-05** WHERE method="os" THE SYSTEM SHALL compute the threshold of docs/theory/os-cfar.md eq. (3).` |

A computed value cites its equation exactly as `docs/theory/<topic>.md eq. (n)`: no backticks inside, one citation per equation. The exact text can be found with `git grep -nF`, so every function and test that uses an equation is one search away.

## IDs

| ID | Names | Example |
| --- | --- | --- |
| `R-<PFX>-NN` | a requirement | `R-DET-05` |
| `D-NN` | a decision | `D-14` |
| `C-NN` | a constitution rule | `C-03` |

- Stable and never reused. A removed requirement's ID goes to its area's `Retired:` line.
- New IDs come from `skills/definitions/ids.sh take`, which holds a lock and records each ID in `.git/principia/ids.log`, so chats in one folder, in plan mode or in other worktrees never take the same one. Abandoned IDs leave gaps. `ids.sh check` reports any ID defined twice; it runs at wave 0 and at Closing.
- Tests cite R-IDs in their docstrings, which ties each test to the requirement it checks.

## Decisions

`docs/DECISIONS.md` holds `## Open` (unsettled questions) and D-NN entries, append-only:

```md
## D-14: Biased autocovariance estimator (2026-11-12)
Status: accepted
Refs: R-ACF-03, docs/theory/acf.md eq. (2), docs/changes/archive/2026-11-12-acf-biased/
The unbiased estimator is not positive semi-definite and its variance grows at large lags, which breaks the geometric fit. We use the biased one and correct its (1 − |k|/N) factor in the fit.
```

An entry is written only when a decision meets **all three** criteria: hard to reverse, surprising without context, the result of a real trade-off. Always for: a constitution amendment, a REMOVED requirement, an exception to a MUST. To supersede an entry, write a new one and change only the old one's `Status:`.

## Lanes

`/grill` sorts every request into one of three lanes and you confirm it.

| Lane | When | What you get |
| --- | --- | --- |
| **TRIVIAL** | No change to a result, a test assertion, a requirement's meaning, a dependency, an interface or an equation; no rules file; no open decision. | One message; on your yes the edit, the commands and the commit block. No plan file. |
| **SMALL** | One area; no real design alternative, new dependency, amendment, or new or changed equation; ≤3 tasks. Making code match an Approved theory doc counts as SMALL. | Code research only, a short interview, 2 gate questions, a plan with tests, code and the delta. |
| **FEATURE** | Everything else. | The full interview: code research plus the extras you check (web research, paper search, Tree of Thought), design tree, 4 gate questions. |

Lanes can move up at any point and never move down silently.

## Spec deltas

A plan changes the spec only through its `## Spec delta`:

```md
## Spec delta
Area: ACF (`docs/spec/acf.md`)
### ADDED
- **R-ACF-07** WHEN `remove_mean=true` THE SYSTEM SHALL subtract each bin's pulse mean before the autocovariance.
### MODIFIED
- **R-ACF-03**
  - Was: THE SYSTEM SHALL use the unbiased autocovariance estimator.
  - Now: THE SYSTEM SHALL use the biased autocovariance estimator of docs/theory/acf.md eq. (2).
### REMOVED
- **R-ACF-05** Reason: replaced by the fixed lag count of R-ACF-06. Migration: callers drop `max_lag`; it now returns 400. Record: D-14.
### Index and glossary
- none
```

- You approve the delta with the plan; the final gate shows its lines verbatim.
- The plan's last task (Haiku) applies it word for word: ADDED lines appended, each Was replaced by its Now, REMOVED lines deleted and their IDs added to `Retired:`. A Was line that is not found stops the task (BLOCKED) instead of overwriting.
- Code, tests, spec and decisions land in one commit, so the spec never lags the code.

## Plans

`docs/changes/<slug>/plan.md` has two readers. Its first two sections, Context and Review, are for you. Review lists the assumptions the plan made without asking (A1, A2, …; the high-impact ones are asked in one dialog before approval), the files touched by module, and at most three risks plus the riskiest task. The rest is written for executors that never saw the interview: each task must be doable from that task and the Conventions section alone.

**Frontmatter:** `status: draft | approved | done`, `lane`, `mode: sdd | classic`, `areas`, `constitution: vX.Y`, `extras` (FEATURE: the extra steps that ran) and `card` (only when the plan closes backlog cards).

**Sections:** Context, Review, User stories (FEATURE) or Test cases (SMALL), Decisions, Out of scope; in SDD mode also Areas touched, Constitution check, Spec delta, Decision records, Theory (when the theory rule exists), Tolerances; then Conventions, Tasks, Execution waves, Final verification, Closing, Commit.

**Rules that matter when you review a plan:**

- **Stories and cases first.** `/grill` fixes the expected values with you before the gate: Given/When/Then stories (FEATURE), each with a table of cases (input, expected, origin, tolerance), or the cases alone (SMALL; a bug fix has one that reproduces the bug). Every expected value has an origin: analytic, published, a named reference implementation, a property, or you. The code's own output never is one.
- **Tests first, red for the right reason.** Each story or case has a `(red)` test task in an earlier wave than its code. It writes the interface stubs, and its tests fail with `NotImplementedError` or an assertion, never an import error. The orchestrator records that output and the test files' sha256 in `red.md`; Closing re-checks the hashes. The code task may not touch those tests or loosen a tolerance, and stops at green.
- **Quoted contract.** Each task quotes the R-lines, equations and tolerances it needs in full.
- **Tolerances are fixed before code:** deterministic tests get rtol/atol with a reason (float error or model approximation) and a derivation; Monte Carlo tests get a seed, N, the statistic, the acceptance band and the false-failure rate.
- **Cheapest model that can do it:** Haiku for mechanical work, Sonnet by default, Opus only with a written "Hard because:".
- **Parallel tasks never share a file.**
- **The last task applies the delta;** Closing checks it and archives the folder.

## Theory docs

`docs/theory/<topic>.md`, one per computed quantity.

- Sections: Status, Question, Notation (`Symbol | Meaning | Unit | Name in the code`), Equations (each `\tag{n}`, followed by `Source: [k], eq. X, p. Y` or **Derived here** with its check), Assumptions, Choices, Edge cases, References (DOI, local PDF or "Listed in <to-download file>", read in full or abstract only).
- **Status:** `Draft` or `Approved YYYY-MM-DD`. Any revision sets it back to Draft. Code should not cite a Draft doc; `/grill approve docs/theory/<topic>.md` reviews and approves one.
- A source read only in abstract never backs an equation.
- The doc holds no R-IDs: the R-line cites the equation, and the plan maps equation → requirement → function → test.
- The approved doc is committed on its own, before the plan's code.

## Orchestration

The rule that Opus plans and reviews while cheaper models type the code. It is a short section in Claude's system prompt, always on.

- When you approve a plan, Opus becomes the orchestrator: `principia:executor` (Sonnet) gets ordinary tasks, `principia:executor-fast` (Haiku) gets mechanical ones, independent tasks run in parallel, dependent ones in waves.
- **Evidence rule:** a "done" from an executor, a ticked checkbox or a report is not evidence. Opus re-runs every Verify command itself.
- A task that fails twice is retried on Opus.
- Executors treat R-IDs, equations, tolerances and earlier tests as a fixed contract: if their change would contradict one, they stop with BLOCKED and name it.
- Generic subagents spawned without a model get the `executorModel` setting (`sonnet` by default; `haiku` or `off` in `/config`).

### Hooks

`hooks/register.tsx` registers three orchestration hooks, the memory-rule hook, the scripts hook and the session-title hooks. Unless `progressPanel` is `off`, it also registers the plan band's hooks, and unless `statusLine` is `off`, the status row's and the `/principia` menu's hooks:

| Hook | What it does |
| --- | --- |
| `prompt.compose` | Appends the section `principia:orchestration` (~420 tokens) to the system prompt: planning and execution in separate windows (in the planning window "approve the plan" or "implement the plan" approves it and prints the line to paste after `/clear`; "implement here" runs it there), only `approved` plans run, wave 0 first, dispatch tasks to the executors, self-contained prompts, each executor's Agent description starting with its task ID, independent tasks in parallel, review against acceptance criteria and re-run each verify command, escalate to Opus after two failures, finish with the plan's Closing. Teammates do not get it. |
| `agent.spawn` | Gives `general-purpose` and `claude` subagents the `executorModel` when the call named no model. Forks, teammates, workflow agents, resumes, explicit models, `Explore`, `Plan`, the executors and other plugins' agents are left alone. |
| `tool.call` on `ExitPlanMode` | Adds a hand-off reminder to the tool result when a plan is approved: save the plan in `docs/changes/<slug>/plan.md` if it is not there, set `status: approved`, dispatch nothing, end with the line to paste after `/clear`. |
| `prompt.section` on `memory` | Appends the memory rule (~140 tokens) to the end of Claude Code's auto-memory section. Nothing is added when auto memory is off. See [Memory rule](#memory-rule). |
| `session.start` (scripts) | Sets `PRINCIPIA_ROOT` to principia's folder for every command of the session, executors included. Plans call principia's scripts through it (`bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/propositions/backlog.sh" …`), so a plan holds no absolute path and always runs the loaded version's script. Always on. |
| `agent.spawn`, `tool.call`, `turn.complete` (band) | Observe each subagent's start, tool calls and end, and update the plan band, its status line and its toasts. They never change or block the event. |
| `session.start`, `classic.SessionStart`, `command.run`, `ui.render`, `ui.scroll` (band) | Register `/momentum`, find the newest approved plan, run a 1 s timer (elapsed time, a 5 s reconcile with the agent list, slow-agent toasts), and draw the band above the prompt, its scrolling and each subagent's row. |
| `session.start`, `turn.step`, `classic.UserPromptSubmit`, `classic.PostToolUse`, `ui.render` on `PromptHint` (status row) | Read the model, effort and permission mode, tick a countdown clock every 15 s, and draw the status row in the prompt hint slot. They only read state. With `statusLine` `off` none of them is registered. |
| `session.start`, `command.run`, `ui.close`, `ui.render` on `Pane` (menu) | Register `/principia` and draw its menu pane: plan progress, model, effort, modes, Shift+Enter and the settings. |
| `classic.UserPromptSubmit`, `tool.call` on `Bash`, `turn.complete` (session title) | Name the session after the card it works on. `/grill I-NN` and `/grill docs/changes/<slug>/plan.md` give `I-NN grill: <card or plan title>`; the pasted `implement docs/changes/<slug>/plan.md` gives `I-NN exec: <plan title>` (`I-07+I-08` for several cards); titles are cut to 60 characters. A free-text `/grill` is renamed with the built-in `/rename` when its first turn ends, after it creates its card. Always on; no other prompt renames, so a `/rename` of your own afterwards stays. |

`executorModel` (`sonnet` \| `haiku` \| `off`, default `sonnet`) is set in `/config` (a picker) or in `settings.json` under `pluginConfigs`. `off` turns the spawn hook into a pass-through; the system-prompt rule stays.

## Memory rule

A short rule that principia appends to Claude Code's own memory section, always on. It limits auto memory (`~/.claude/projects/<project>/memory/`) to guidance on how to work with the user that will matter in an unrelated future task.

- The `project` and `reference` memory types are not used.
- Guidance that holds in every project is proposed for `~/.claude/CLAUDE.md` and written only on your yes. Auto memory is per repository, while `~/.claude/CLAUDE.md` loads in every project and in the executors.
- Facts about the project (choices, settings, paths, values) are proposed for the repo's `README.md` or `AGENTS.md`.
- No dates, stories or file names in a memory. An existing memory is updated rather than a new one added.
- When you ask Claude to remember something, it routes it the same way and says why. If you still want it in memory, it saves it there.

With auto memory off (`autoMemoryEnabled: false`), the rule is not sent. The rule is cached with the system prompt: after `/reload-plugins` it reaches a new thread (`/clear`).