# Commands

Every command, every mode. [Home](./README.md) · [Pipelines](./pipelines.md) · [Concepts](./concepts.md) · [Troubleshooting](./troubleshooting.md)

All commands talk to you in the language you write in and write their files in English. All run in the project root (`<root>`): the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`; else they ask once. In plan mode they write only the plan-mode file and write the real files after you approve.

- [/laws](#laws)
- [/definitions](#definitions)
- [/grill](#grill)
- [implement the plan](#implement-the-plan)
- [/momentum](#momentum)
- [/principia](#principia)
- [/lectures](#lectures)
- [/propositions](#propositions)
- [Plugin maintenance](#plugin-maintenance)

---

## /laws

Writes or changes the project's rules for agents in `AGENTS.md`. See [Concepts: the constitution](./concepts.md#the-constitution).

```
/laws                  # picks the mode itself
/laws adopt            # force adopt
/laws amend <change>   # change one rule
```

**Mode, when you give no argument:**

| The project has | Mode |
| --- | --- |
| no `AGENTS.md` and no `CLAUDE.md` with rules | **new** |
| an `AGENTS.md` without a `## Constitution (v` line, or a `CLAUDE.md` with rules and no `AGENTS.md` | **adopt** |
| a constitution | prints its version line and principle count, then asks what to amend |

### New

1. An Explore agent detects the stack and the test, lint and build commands in use.
2. The interview, one question at a time:
   - a one-line description of the project;
   - the commands (the detected ones are the recommended answer);
   - one multi-select per principle group of the library: Workflow, Git, Reproducibility, Numerics, Data, Testing, Layers, Language and docs (recommended entries first; see [Concepts: principles library](./concepts.md#principles-library));
   - "any rule of your own?": each one is reworded into one checkable line and confirmed;
   - the git policy, if no chosen rule mentions `git commit`;
   - if you chose Theory first: the papers folder and the to-download file (default `papers/` and `papers/TO_DOWNLOAD.md`).
3. The draft goes to `docs/changes/constitution-new/proposal/` and is printed in chat (≤80 lines). You approve or ask for changes.
4. On approval it writes:
   - `AGENTS.md` with `## Constitution (v1.0, amended <today>)`;
   - `CLAUDE.md`, only if it is missing or does not import `@AGENTS.md`;
   - `docs/DECISIONS.md` (created if absent) with `D-NN: Adopt constitution v1.0`;
   - the proposal folder, archived to `docs/changes/archive/<today>-constitution-new/`.

### Adopt

1. Reads `AGENTS.md` and `CLAUDE.md` in full.
2. Classifies every sentence: a rule becomes a C-NN principle ("never / always / must" → MUST, other rules → SHOULD, each confirmed with you); a command goes to Commands; a description goes to Conventions; Claude-only notes go to `CLAUDE.md`; "what the system does" is left for `/definitions adopt`; rationale becomes a D-entry candidate.
3. Writes `docs/changes/constitution-adopt/mapping.md`: one row per source sentence, `| Source file:line | Text | Destination |`. Nothing is dropped without your yes.
4. Shows `git diff --no-index` of old and proposed `AGENTS.md` and `CLAUDE.md`, and the mapping rows that are not 1:1.
5. Over 80 lines: it proposes moving text to the README or the spec, never deleting it.
6. On approval: copies into place, writes the adoption D-entry, archives the folder.

### Amend

1. The change is the text after `amend` (asked if empty).
2. Drafts the change and the version bump: **MINOR** when a rule is added or reworded, **MAJOR** when one is removed or redefined. A new rule takes the next C-NN; numbers are never reused.
3. Shows the diff and writes a D-entry with `Status: amends C-NN (vA → vB)` and the reason.
4. Lists the open plans in `docs/changes/*/plan.md` whose `constitution:` version is older: their Constitution check must be re-run before they are implemented.
5. On approval: writes the new version and date, appends the D-entry, archives the folder.

**Ends with** a commit block (or a commit, if the constitution lets agents commit): `docs(constitution): adopt v1.0` or `docs(constitution): amend to vX.Y (C-NN)`. **Next:** `/definitions` (little code, no spec) or `/definitions adopt` (code or an old spec). After an amend: the plans to re-check.

---

## /definitions

Writes the living spec: what the system does now, as one-line EARS requirements with stable IDs. See [Concepts: the spec](./concepts.md#the-spec).

```
/definitions <what the system is>   # new spec
/definitions adopt                  # convert an existing spec / codebase
/definitions split                  # single file → one file per area
/definitions                        # mode picked itself; status once R-IDs exist
```

**Mode, when you give no `adopt` or `split`:**

| The project has | Mode |
| --- | --- |
| no `docs/SPEC.md` and no source files | **new** |
| a `docs/SPEC.md` or source files, and no R-IDs yet | **adopt** |
| R-IDs already | **status**: each area with its prefix, R-line count and line count, the `[NEEDS CLARIFICATION` markers and the Retired lines. Changes nothing. |

Without a constitution it says once that `/laws` comes first, then continues with the default commit block.

### New

1. Asks, one at a time: the purpose (3–5 sentences), the actors, the areas (it proposes the areas and a 2–5 letter prefix each, e.g. `DET`, `IO`), then the behaviours of each area.
2. Drafts the EARS lines and shows them area by area: "Confirm" or "Needs changes". It moves to the next area only on Confirm.
3. Collects success criteria (3–7, measurable), constraints (≤10 lines), assumptions (a default for every gap) and at most 3 `[NEEDS CLARIFICATION: …]` markers.
4. Challenges fuzzy terms as they come up ("you said 'window': pulses or seconds?") and puts them in the Glossary.
5. Writes `docs/SPEC.md` as one file (or the index plus `docs/spec/<area>.md` if it will pass ~300 lines) and `docs/DECISIONS.md` if absent.

Commit: `docs(spec): write the living spec`.

### Adopt

1. Reads the old `SPEC.md` and `DECISIONS.md` in full; an Explore agent maps the code and the tests.
2. Proposes the area table (`Area | Prefix | Sources | Est. lines`) for your approval, then the index (Purpose, Glossary, Constraints, Success criteria, Areas).
3. For each area in turn, writes a proposal under `docs/changes/specify-adopt/proposal/` and its rows in `mapping.md`:
   - prose becomes EARS lines; rationale becomes D-entry candidates; stack and layout go to Constraints or the README;
   - behaviour the code shows but the old spec never stated is proposed as a new line (source `code: <path>:<line>`), kept only on your yes;
   - equations move, with your yes, into `docs/theory/<topic>.md` as `Status: Draft`.
   You approve each area before the next.
4. Converts the decisions table: Decided rows → D-NN entries, Open rows → `## Open` bullets, Deferred / Not planned rows → D-entries saying what is not done and why.
5. Offers `docs/changes/tag-tests/plan.md`: one Haiku task per test file, adding the right R-IDs to each test's docstring. No assertion, test name or code changes.
6. On final approval: copies into place and archives the folder.

Commit: `docs(spec): adopt the living spec`. **Next:** commit, then `approve the plan` and paste the line it prints after `/clear` to run tag-tests.

### Split

Mechanical, no wording change.

1. Needs `docs/SPEC.md` committed and clean; otherwise it asks you to commit first.
2. Moves each `## Area: <Name> (R-<PFX>)` section to `docs/spec/<area>.md`, raising every heading one level, and points the Areas table to the files.
3. Checks that the multiset of R-IDs is unchanged (a `diff` that must print nothing; it quotes the output).

Commit: `docs(spec): split into area files`. No D-entry.

---

## /grill

Turns a request into an approved plan by research and interview. The only way requirements change after `/definitions`.

```
/grill <idea or request>
/grill I-07                               # plan a backlog card (see /propositions)
/grill approve docs/theory/<topic>.md    # review and approve a Draft theory doc
/grill explain docs/theory/<topic>.md       # add the missing In-words paragraphs to an Approved doc
```

SMALL and FEATURE free text gets a new card once the lane is confirmed, before the research; TRIVIAL free text gets none. A card ID (`/grill I-07`) uses that card. The first message after the lane dialog lists the card's prerequisites.

**Session title.** `/grill I-NN` and `/grill docs/changes/<slug>/plan.md` rename the session `I-NN grill: <card or plan title>` when you send the prompt. A free-text `/grill` is renamed the same way when it asks its first question, after it creates its card (you see a `Session renamed to:` line). The deck and the terminal tab show that title.

### Step 0: mode, lane, theory

- **Mode.** SDD when `AGENTS.md` has a `## Constitution (v` line **and** `docs/SPEC.md` exists. Classic when neither exists. If only one exists, it names the missing command and asks "continue in classic mode?".
- **Reading (SDD).** Only: the Constitution and Commands sections, the spec index, the touched area files, the D-entries that cite the touched IDs and the theory docs those lines cite.
- **Lane dialog.** One popup with up to three questions: the lane (recommended first, with the criterion that decides it); when the theory module applies, "Theory doc first (Recommended)" / "Skip"; and, when FEATURE is recommended, **Extras**: checkboxes for Web research, Paper search, Tree of Thought and None, with "(Recommended)" on the steps this request calls for. Unchecked steps don't run. Words in the request that settle all three steps ("no extras", "only tree of thought") leave the checkboxes out. See [Concepts: lanes](./concepts.md#lanes).

### What each lane does

| | TRIVIAL | SMALL | FEATURE |
| --- | --- | --- | --- |
| Research | none | the Project agent (Explore) on the touched area and its code | the Project agent, plus what you check under Extras: a State-of-the-art agent (web) and a paper search through Consensus, in parallel |
| Interview | none | design tree, one question at a time | design tree, one question at a time |
| Tree of Thought | no | no | when you check it under Extras: at the approach decision (it asks in chat how: inline, parallel on an external orchestrator, parallel on Claude subagents, or anything you ask, such as a prototype of each branch); unchecked, the approach is one ordinary question. "branch it out" works either way |
| Final gate | your yes to one message | 2 questions: problem, test cases | 4 questions: problem, user stories, approach, out of scope |
| Output | the edit, the project's commands, a commit block | `plan.md` with ≤3 tasks (tests, code, apply delta) | the full `plan.md` |

### Answering questions

- **A dialog** (≤4 options): pick one; the first is the recommendation. "Other" lets you type.
- **An option file** (`docs/changes/<slug>/decisions/NN-<topic>.md`, for many or long options): answer in chat with a letter (`C`), a combination (`A+C`) or a tweak (`B, but ...`).
- **A plain question**: answer in text; "yes" accepts the recommended answer it gave.
- **Tree of Thought choices** (how to branch, which branch): asked in chat, one line of reason per option, recommended first. Reply with a mode or a letter, a hybrid (`A+C`), `more expansion`, or a request such as "a prototype of each branch": project code goes to a git worktree on `tot/<slug>/<letter>`, mockups to `prototypes/<slug>/`. Prototypes are never merged; the losers are removed after your pick on your yes, and the plan's Closing removes the chosen one.
- Facts are Claude's to look up (code, library versions); decisions are yours. If it asks you for a fact, say "look it up".
- Web research left unchecked: say "research it" at any point and the State-of-the-art agent runs then, on what is still open.
- To change lane at any point, say so ("make it FEATURE"). Lanes never downgrade silently; picking a lighter lane than the criteria allow gets one warning, then your choice stands.

### What it writes

`docs/changes/<slug>/plan.md` (`status: draft`), plus `decisions/NN-*.md` and `tree.md` when used. In SDD mode the plan carries Areas touched, Constitution check, Spec delta, Decision records, Theory, Tolerances, Closing and Commit. See [Concepts: plans](./concepts.md#plans).

Before it asks for approval, it asks you in one dialog about each high-impact assumption: a file outside the agreed areas, a public interface or name, a new dependency, a deleted or moved file. With none, there is no dialog. Then it shows Context and Review: reply with an A-ID to change an assumption (`A2: no wiki`), or say `approve the plan` to approve it and get the line to paste in a fresh window (see [implement the plan](#implement-the-plan)).

### Theory module

Runs before the interview when the constitution has a `Theory first (papers: …, to download: …)` rule **and** the change adds or changes a computed quantity, and you chose "Theory doc first". Steps: name the topic, find primary sources, file the PDFs (or list them in the to-download file), draft `docs/theory/<topic>.md` (each equation gets a short **In words** paragraph: what it does, why, how to read the result, with numbers from its check), present it (it explains each equation in chat in a few sentences; "explain eq. (n)" gives the long form), revise it with you, mark it `Approved YYYY-MM-DD` and post its own commit block (`docs(theory): add <topic>`). Then the interview resumes. In plan mode it asks you to leave plan mode for the draft, then re-enters it.

### Approving a Draft theory doc

```
/grill approve docs/theory/acf.md
/grill approve the draft theory docs    # lists them and asks which first
```

For a doc that already exists with `Status: Draft`, usually one `/definitions adopt` created with `Source: to be found`. There is no lane dialog up front.

1. **Map:** which R-lines, functions, tests and help text cite each equation (an Explore agent finds the code for equations nothing cites).
2. **Sources:** finds and files the missing ones, as in the theory module.
3. **Fill:** only the empty parts (units, code names, checks for derived equations, missing In-words paragraphs). Equation numbers never change: the spec and the code cite them.
4. **Compare:** each equation against its function: `matches`, `differs` (path:line), `no function`, `no test`.
5. **Present:** the doc, the sources and that table. For each `differs` you decide which is right: the doc (the code gets fixed) or the code (the equation is revised, with a source).
6. **Approve:** `Status: Approved <date>` and its own commit block, `docs(theory): approve <topic>`.
7. **Follow-up:** if everything matches and is cited, `/grill` ends. Otherwise it opens the lane dialog: TRIVIAL when only docstring citations are missing, SMALL for missing tests or code fixed to match the doc. The plan then puts the tests before the code.

It needs the Theory first rule in the constitution (for the papers paths); without it, it offers `/laws amend` and stops. Several docs go one at a time, each with its own commit.

### Explaining an Approved theory doc

```
/grill explain docs/theory/acf.md
```

For an Approved doc written before In-words paragraphs were required. It adds only the missing paragraphs (or moves misplaced ones), shows them in chat, and on your yes commits `docs(theory): explain <topic>`. The status stays Approved.

---

## implement the plan

Not a slash command: a phrase. It runs the orchestration rule, which is always in Claude's system prompt. Planning and execution run in separate windows.

```
approve the plan                        # planning window: approve, get the line to paste
implement docs/changes/<slug>/plan.md   # fresh window: run it
implement here                          # planning window: run it there instead
```

**In the window that wrote or approved the plan** (`/grill`, `/definitions`, plan mode), `approve the plan` (or `implement the plan`) runs nothing: it sets `status: approved` and ends with "Run /clear, then paste:" and the line `implement docs/changes/<slug>/plan.md`. Approving in plan mode does the same; a plan-mode plan that did not come from `/grill` is first saved as `docs/changes/<slug>/plan.md`. Run `/clear` (or open a new `claude` in the same folder) and paste the line. `implement here` runs the plan in the planning window instead.

**In a fresh window**, only a plan with `status: approved` runs. A `draft` is refused with a pointer to `/grill`; a `done` or archived plan is refused. `implement the plan` with no path names the newest approved plan and waits for your yes.

1. Runs the plan's wave 0 (`backlog.sh start` for a plan with a card, `ids.sh check` in SDD mode); on a refusal nothing runs.
2. If `AGENTS.md` is a newer version than the plan's `constitution:`, it re-runs the Constitution check first.
3. Dispatches the tasks wave by wave: `principia:executor` (Sonnet) for ordinary work, `principia:executor-fast` (Haiku) for mechanical work, independent tasks in parallel. The test tasks come in an earlier wave than the code: they write the interface stubs and must fail with `NotImplementedError` or an assertion (red). The orchestrator appends that output and the test files' sha256 to `docs/changes/<slug>/red.md`.
4. Reviews each result against its acceptance criteria and re-runs its Verify command itself: an executor's "done" is not evidence.
5. A task that fails twice is retried on Opus.
6. Runs the plan's Closing, stopping at the first failure:
   1. the spec delta is in the spec (greps);
   2. every ADDED/MODIFIED ID is cited by a test, no test cites a REMOVED ID, and the Test command passes;
   3. the frozen tests still match `red.md`'s hashes, and you answer ok on each line of the manual checklist;
   4. the D-entries are in `docs/DECISIONS.md`;
   5. every `Check:` line of the constitution runs, and a failure stops the Closing;
   6. `status: done`, and both trees move, in every mode: `docs/changes/<slug>/` to `docs/changes/archive/YYYY-MM-DD-<slug>/` and `prototypes/<slug>/` to `prototypes/archive/YYYY-MM-DD-<slug>/`;
   7. the commit block (code, tests, spec, decisions and the archived folders in one commit).

Executors never commit. Under a "never commit" rule you run the commit block yourself.

---

Pasting `implement docs/changes/<slug>/plan.md` renames the session `I-NN exec: <plan title>`, with the plan's `card:` IDs joined by `+`. It replaces the grill title that `/clear` carries over.

## /momentum

Shows or hides the plan band, a strip above the prompt that follows the agents of the approved plan live. `/momentum` toggles it, and so does the menu. The band keeps its state until another plan becomes active. `progressPanel: off` never draws it.

- **Shape.** At most 8 lines: a fixed header `principia · wave w/W · d/n done · r running`, then up to 7 list lines. With more than 7 list lines the header also shows ` · ↕ a–b/N`, the rows on screen out of the total.
- **Rows.** Each row shows a state glyph, the task ID, the title, the model and the time.
- **Order.** Alerts first, then running tasks, then waiting tasks in this wave, then other waiting tasks, then done tasks.
- **Sub-line.** Under a running row, `└` shows its current tool call (`└ Edit view.tsx`); under a FAILED or BLOCKED row it shows the reason from the report's NOTES.
- **Scrolling.** The wheel, or the scroll keys while the band is focused (ctrl+x tab), moves the window. A new alert snaps it to the top.
- **Transcript.** A press on a row opens that agent's transcript in the main view.
- **One list, not two.** In the terminal, while the band shows, Claude Code's own agent list under the prompt leaves out the plan's task agents, so each task is listed once, in the band. Other subagents keep their rows there, and hiding the band with `/momentum` (or `progressPanel: off`) gives the task rows back. `/tasks` still lists every agent.
- **Alerts.** `✗ FAILED`, `⚠ BLOCKED`, `⊘ killed`, `⚠ slow` and `↻ opus` mark a row.
- **Toasts.** BLOCKED, FAILED, killed, a retry on Opus, and an agent running longer than `slowAgentMinutes`.
- **Which plan.** The plan approved in this session (ExitPlanMode, or `docs/changes/<slug>/plan.md` written with `status: approved`); failing that, the newest `docs/changes/*/plan.md` with `status: approved`. A plan with no frontmatter counts by its first `Status:` line above the first `##` section (`Status: approved`, `**Status**: Approved (date)`).
- **Tasks done without an executor.** A plan task with no executor attempt counts as done (shown `✓` with `inline` in the model column, no time) when it sits in a wave before the furthest wave that has started, or when the plan is written with `status: done`. A task with an attempt keeps its own state, and unscheduled tasks are inferred done only by `status: done`. The band re-reads the active plan's file at the end of each main turn, so `status: done` is picked up however it was written (Write, Edit, `sed`, an editor, a script); a done write to another plan is ignored, and a file that is gone (moved to `archive/`) leaves the band as it was.
- **How it links agents to tasks.** The orchestration rule tells the orchestrator to start each executor's Agent description with its task ID (`T3: add parser`).
---

## /principia

Opens principia's menu, a pane with three tabs. The `◆ principia ▲` tab at the right of the status row opens it too.

Each setting sits in its own bordered card, its options spread across it up to three per line, and the active tab shows as `‹Tab›`. A tab taller than the pane scrolls.

- **The status row.** principia draws it under the prompt: model, folder and branch; the context bar, measured against the token count where auto-compact runs, so 100% means it compacts now (with auto-compact off, against the compaction window, as /context shows it); the 5h and 7d limit bars, each with the time to its reset; and, while a plan is active, `wave 2/3 · 4/7 done · 1 running`. While the plan band shows, the row leaves out the plan text. A pill shows the background tasks and runs `/tasks` when pressed. The row is always one line, with the pill and the `◆ principia` tab at its end: the engine gives this slot one row and cuts any second one off when a pane takes the room. As the terminal narrows the row drops, in order, the bars, the 7d reset, the 5h reset, the folder, the 7d figure, the branch, the 5h figure and the context; the model, the plan text, the pill and the tab stay, and the plan text is cut last.
- **Progress tab.** The title and status of the active plan, and a button labelled "Show or hide the plan band" that runs `/momentum`.
- **General tab.** Chips for the model and the default permission mode (both through `/config`) and for the effort (through `/effort`). The current permission mode is shown read-only: shift+tab changes it. The Shift+Enter toggle adds or removes the entry `shift+enter → chat:newline` in the Chat context of `~/.claude/keybindings.json` and touches nothing else in that file. A note says what to use in a terminal that cannot send Shift+Enter: Ctrl+J, or `\` then Enter.
- **Settings tab.** Chips for `executorModel`, `progressPanel` ("Plan progress"), `slowAgentMinutes` and `statusLine`. A change reloads principia.
- **`statusLine`.** `on` (default) or `off`. With `off` the engine draws its own line.
- **Another mod on the row.** A mod that draws the same row (such as extra-mods) takes precedence while it is enabled. See [Troubleshooting](./troubleshooting.md).

---

## /lectures

A tutor that lasts across sessions. Independent of the spec-driven commands.

```
/lectures <topic>    # start or resume
/lectures            # list workspaces and pick one
```

- **Workspace:** the current folder if it has a `MISSION.md`; otherwise `~/Documentos/learning/<topic-slug>/`, created the first time. If a similar folder exists under another name, it asks whether to resume that one.
- **First session:** an interview, one question at a time, for the mission (why, what success looks like, the track, constraints, prior knowledge, out of scope) → `MISSION.md`. Theory-first: a resource hunt (web and Consensus) → `RESOURCES.md`, then the first lesson. Applied: three more questions (your data and where it lives, the numbers to produce, how code runs there); a script in `applied/` that checks itself on synthetic data, then runs on yours after you predict its numbers; the numbers you must defend → `NUMBERS.md`; then the resource hunt and the first lesson.
- **Later sessions:** it reads the mission, notes and learning records, says where you are and what it proposes, opens with 2–4 retrieval questions from earlier sessions, then the next lesson.
- **Track:** `## Track` in `MISSION.md` reads `Applied: <computation> on <data>` or `Theory-first`; no section means Theory-first. In an applied course each lesson takes a number still owed in `NUMBERS.md`, and the next session's warm-up asks you to defend it with the tool and the lesson closed; a sound answer marks it defended. Switching track is a mission change.
- **Lessons:** short self-contained HTML files in `lessons/NNNN-<name>.html`, with quizzes and KaTeX maths, opened with `xdg-open`. Reference sheets go in `reference/`, what you have shown you know in `learning-records/`, your teaching preferences in `NOTES.md`.
- Ask follow-up questions in chat at any time; say when your goal changes and the mission is updated.

---

## /propositions

Keeps the project's idea backlog in `docs/BACKLOG.md`: one card per idea, in an [Obsidian Kanban](https://github.com/mgmeyers/obsidian-kanban) board with the columns Ideas, Planned, Done and Dropped. Without Obsidian it is a plain Markdown list. Format: `skills/propositions/BACKLOG-FORMAT.md`.

```
/propositions show the card count in the status line
/propositions                      # asks for your ideas first
/propositions board                # the columns and their cards
/propositions graph                # offline HTML graph, opened in the browser
/propositions move I-04 done       # Planned needs a #plan/ (use /grill I-04)
/propositions drop I-02 the status row is already full
/propositions link I-11 needs I-10 the ship model
/propositions unlink I-11 I-10
/propositions release I-14
```

- **Your ideas first:** each becomes an English card `- [ ] **I-NN** <title> #source/user #created/<date>`, shown to you before it is written. IDs are stable: the next is the highest + 1, never reused.
- **Duplicates:** an idea already in Ideas or Planned gets no card; it is offered as a merge into that card. One already Done or Dropped is named, and reopened only if you say so.
- **Then up to 5 suggestions**, read from the README, `docs/SPEC.md` and the Out of scope and Risks of earlier plans. Each has a `Source: path:line`, a line for and a line against. None is kept until you reply with its number (`2, 4`).
- **Planning a card:** `/grill I-07` grills that card. Once the plan is written the card moves to Planned with `#plan/docs/changes/<slug>`; the plan's Closing moves it to Done. Free text in the SMALL or FEATURE lane adds a new card (`#source/user`) before the research; TRIVIAL free text adds none.
- **Arrows and the gate:** `needs` blocks execution until the needed card is Done; `touches` is computed from plans' Files at approval; `/propositions board` prints Ready, Executing and Blocked; "implement the plan" first runs `backlog.sh start`; see `skills/propositions/BACKLOG-FORMAT.md`, Arrows.
- **Graph:** `/propositions graph` writes `.git/principia/board.html` and opens it: columns by dependency depth (column 0 can start now), ○ ready, ▶ executing, ■ blocked, ✓ done, dotted `touches`; click a card to focus its upstream and downstream, hover for labels, "show Done" for Done cards. Every later board write regenerates it; press F5. Never committed.
- **Board subcommands** (`board`, `graph`, `move`, `drop`, `link`, `unlink`, `release`, first word only): a card is never deleted and a drop records its reason. Procedures: `skills/propositions/BOARD-OPS.md`.
- **Checked after every write** by `skills/propositions/check-board.sh` (frontmatter, the four columns, the card line, unique IDs, `[x]` only in Done, `#plan/` on every Planned card). Tags use `/` so Obsidian reads them as tags.
- **Ends with:** the cards added, merged, moved and dropped. The board is left uncommitted.

---

## Plugin maintenance

| You type | When |
| --- | --- |
| `/reload-plugins` | after editing any plugin file: the change is live, no reinstall |
| `/config` → principia → `executorModel` | to choose the model that generic subagents get: `sonnet` (default), `haiku` or `off` |
| `/config` → principia → `progressPanel` (Plan progress) | to turn plan progress (the plan band, its toasts and the plan text in the status row) `on` (default) or `off` |
| `/config` → principia → `slowAgentMinutes` | when to toast a long-running subagent: `5`, `10` (default), `20` or `off` |
| `/config` → principia → `statusLine` | to draw principia's status row and menu tab `on` (default) or `off`; the row also narrows by itself in a narrow terminal |
| `claude plugin validate .` | in the plugin folder, after a change: manifest, hooks, type check |
| `claude plugin test .` | in the plugin folder: the hook tests |
| `claude --debug` | to see a hook the engine skipped |
