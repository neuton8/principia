---
status: done
slug: idea-graph
created: 2026-11-30
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
card: I-04
---

# Plan: Card graph and execution gate for parallel chats

## Context

When several Claude chats work on one project in one folder, they edit the same files at once, and a chat finds out late, at question 8 of a grill, that its work depends on another chat's plan in execution. principia has no map of which ideas depend on which, which plans can run together, or which plan is executing. This change, the first of five cards from the interview, makes the backlog board that map: cards are the only nodes, every plan has a card, and detail lines carry two arrow types, `needs` (blocks, labelled, confirmed by the user) and `touches` (shared files, computed from the plans' Files at approval). A new script, `skills/ideas/backlog.sh`, does every board write under a lock and answers "what can start"; "implement the plan" first runs its `start` gate, so plans execute together only when the graph shows no `needs` and no `touches` between them.

## Review

### Assumptions

- A1 [high]: a stuck executing mark is cleared with a new subcommand `/ideas release I-NN`, because "move to the column it is already in" would be a confusing way to release a turn. Tasks: T6, T9. Instead: no new subcommand; `/ideas move I-NN planned` clears the mark.
- A2: the execution gate is a wave-0 row that `/grill` writes into every plan with a card, not a line in the always-loaded orchestration rule, because that rule is 1122 of its 1150 characters (`tests/principia.test.ts`) and `hooks/register.tsx` is frozen by test S6.2. Tasks: T8. Instead: shorten the orchestration rule and amend S6.2.
- A3: the lock is a `<board>.lock` directory next to the board, made with `mkdir` (portable, no `flock`), because card 1 covers one folder; card 4 can move it to the shared git directory. Tasks: T2, T4. Instead: `flock` on a lock file, Linux only.
- A4: a `touches` arrow is stored once, under the card whose plan found the overlap, and read from either card. Tasks: T3, T4, T5. Instead: write it under both cards.
- A5: this repository's own board gets the five cards of the interview, I-04 (this plan) to I-08, written with `backlog.sh` in the last wave, and this plan carries `card: I-04`. Tasks: T10. Instead: add the cards by hand after the commit.
- A6: version 0.17.1 → 0.18.0 (a feature), with the README, `docs/wiki/commands.md`, `docs/wiki/README.md` and the plugin description updated in the same change. Tasks: T9. Instead: no docs change.

### Files touched

- `skills/ideas/`: `backlog.sh` (new), `check-board.sh`, `BACKLOG-FORMAT.md`, `SKILL.md`, `BOARD-OPS.md`. The graph's format, checker, writer and the `/ideas` procedures.
- `skills/grill/`: `SKILL.md`, `PLAN-FORMAT.md`. Card for every plan, prerequisites first, `touches` at approval, the gate row and the Closing move.
- `tests/`: `backlog-check.test.sh`, `backlog-script.test.sh` (new), `fixtures/backlog/g*.md` and `fixtures/backlog/plans/` (new).
- `docs/`: `BACKLOG.md` (A5), `wiki/commands.md`, `wiki/README.md` (A6).
- root: `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (A6).

### Risks

- The gate is text a model may skip: an orchestrator that ignores the wave-0 row dispatches anyway. Mitigation: the row is in the waves table the orchestrator already walks, with an exact command and "stop on exit 1"; S7.1 checks it by hand.
- `/grill` writes the absolute path of `backlog.sh` into each plan, and a plugin update moves that path while a blocked plan waits. Mitigation: T8's rule says that when the path does not exist the orchestrator stops and asks, never skips the gate.
- Cycle detection in awk must run on mawk (Ubuntu's default) as well as gawk. Mitigation: POSIX awk only, and the tests run under the system `awk`.
- Riskiest task: T4 Implement backlog.sh, because it holds the lock, the ID allocation and the gate, and S2.2 and S4.6 test real concurrency.

## User stories

Names used below. `check` is `bash skills/ideas/check-board.sh <board>`. `backlog` is `bash skills/ideas/backlog.sh -b <board> <operation>`. A card is **Executing** when it is in Planned and carries `#executing/YYYY-MM-DD`. A card is **Ready** when it is in Ideas or Planned, is not Executing, and every card it `needs` is in Done. Otherwise it is **Blocked**.

Fixture **ship** (the example of the interview), `tests/fixtures/backlog/g-ship.md`:

```md
---
kanban-plugin: board
---

## Ideas

- [ ] **I-10** Model the astronaut ship #source/user #created/2026-11-30
- [ ] **I-11** Animate the intro scene #source/user #created/2026-11-30
    needs I-10: the ship model
- [ ] **I-12** Build the ship-flight gameplay #source/user #created/2026-11-30
    needs I-10: the ship model
- [ ] **I-13** Model the astronaut in 3D #source/user #created/2026-11-30
- [ ] **I-15** Add the intro cinematic #source/user #created/2026-11-30
    needs I-14: Leo and ship assets, face cells, BlinkSchedule

## Planned

- [ ] **I-14** Make Leo leave the ship #source/user #created/2026-11-30 #plan/docs/changes/leo-leaves-ship #executing/2026-11-30

## Done

- [x] **I-09** Set up the Unity project #source/user #created/2026-11-29

## Dropped
```

### S1: Arrows on the board are checked

Given a board whose cards carry `needs` and `touches` detail lines and `#executing/` tags, when the check runs, then it exits 0 for a consistent graph and exits 1 naming the line for a broken one.
Validation: automated `tests/backlog-check.test.sh` (cases S1.1 to S1.9)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | `check` on fixture ship | exit 0, no output | user: the interview's example | exact |
| S1.2 | ship plus the detail line `    touches I-12: Assets/Ship/ShipController.cs, Assets/Ship/Ship.prefab` under I-14 | exit 0, no output | analytic: the line matches the touches format | exact |
| S1.3 | ship with I-11's line changed to `    needs I-99: the ship model` | exit 1, stdout contains `unknown card I-99` | analytic: I-99 is not on the board | exact |
| S1.4 | ship with I-11's line changed to `    needs I-11: itself` | exit 1, stdout contains `needs itself` | analytic | exact |
| S1.5 | ship with `    needs I-11: the intro` added under I-10 (I-10 needs I-11 needs I-10) | exit 1, stdout contains `cycle` | analytic: a two-card cycle | exact |
| S1.6 | ship with I-11's line changed to `    needs I-10` (no colon, no label) | exit 1, stdout contains `malformed needs` | user: every arrow carries a label of what is needed | exact |
| S1.7 | ship with I-10 moved to `## Dropped` | exit 1, stdout contains `needs a dropped card` | analytic: a dropped card will never be delivered | exact |
| S1.8 | ship with `#executing/2026-11-30` appended to I-10 (a card in Ideas) | exit 1, stdout contains `#executing only in Planned` | analytic: executing needs a plan | exact |
| S1.9 | ship with the detail line `    touches I-12` under I-14 (no files) | exit 1, stdout contains `malformed touches` | user: a touches arrow names the shared files | exact |

### S2: Card IDs are never given twice

Given several chats adding cards to one board at the same moment, when each runs `backlog add`, then every card gets a different ID and the board stays valid.
Validation: automated `tests/backlog-script.test.sh` (cases S2.1 to S2.3)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | on a copy of ship: `backlog add user "Tune the ship thrusters"` | stdout is exactly `I-16`; the last card of `## Ideas` is `- [ ] **I-16** Tune the ship thrusters #source/user #created/<today>`; `check` exits 0 | analytic: the highest ID on ship is I-15 | exact |
| S2.2 | on a copy of ship: 20 `backlog add user "Card <n>"` started in parallel (`&`), then `wait` | the 20 stdout values are 20 distinct IDs, I-16 to I-35 in some order; the board has 27 cards; `check` exits 0 | property: IDs are unique under concurrent writers | exact |
| S2.3 | on a copy of ship: `backlog add user "Bad # title"` | exit 1, the board file is byte-identical to before | property: a write that fails the check leaves the board untouched | exact |

### S3: "What can I start?" has one answer

Given a board with arrows, when `backlog ready` runs, then it prints the Ready, Executing and Blocked cards, each blocked card with the card it waits for, that card's state and the label.
Validation: automated `tests/backlog-script.test.sh` (cases S3.1 to S3.3)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | `backlog ready` on ship | stdout is exactly the block below | user: the interview's example, by the definitions above | exact |
| S3.2 | ship with I-10 moved to `## Done` as `- [x]`, then `backlog ready` | first line is exactly `Ready (3): I-11, I-12, I-13`, and no line mentions `I-10` | analytic: a Done card is not listed, and its dependants become Ready | exact |
| S3.3 | `backlog ready` on `tests/fixtures/backlog/s3-04-empty.md` (a board with no cards) | stdout is exactly `Ready (0):`, `Executing (0):`, `Blocked (0):` on three lines | analytic | exact |

```
Ready (2): I-10, I-13
Executing (1): I-14
Blocked (3):
  I-11 waits for I-10 (Ideas): the ship model
  I-12 waits for I-10 (Ideas): the ship model
  I-15 waits for I-14 (Executing): Leo and ship assets, face cells, BlinkSchedule
```

### S4: A plan executes only when the graph allows it

Given a card in Planned, when `backlog start <ids>` runs, then it tags the cards `#executing/<today>` and exits 0 only if every card they `need` is in Done and no Executing card `touches` them; otherwise it exits 1, says what it waits for and changes nothing. `backlog move <id> done` and `backlog release <id>` remove the tag.
Validation: automated `tests/backlog-script.test.sh` (cases S4.1 to S4.7)

Fixture **gate**: ship, with I-15 and I-12 moved to `## Planned` with `#plan/docs/changes/intro-cinematic` and `#plan/docs/changes/ship-flight`, I-10 moved to `## Done`, and the detail line `    touches I-14: Assets/Ship/ShipController.cs` under I-12. A second Planned card, I-13 with `#plan/docs/changes/astronaut-model`, has no arrows.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | on gate: `backlog start I-15` | exit 1; stdout contains `I-15 waits for I-14 (Executing): Leo and ship assets, face cells, BlinkSchedule`; board unchanged | user: executing is refused until every need is merged | exact |
| S4.2 | on gate: `backlog start I-12` | exit 1; stdout contains `I-12 touches I-14 (Executing): Assets/Ship/ShipController.cs`; board unchanged | user: plans that touch the same files do not execute together | exact |
| S4.3 | on gate: `backlog start I-13` | exit 0; the I-13 line ends with ` #executing/<today>`; `check` exits 0 | user: no needs and no touches means it executes alongside I-14 | exact |
| S4.4 | on gate: `backlog move I-14 done`, then `backlog start I-15`, then `backlog start I-12` | all three exit 0; I-14 is in `## Done` as `- [x]` with no `#executing/` tag; I-15 and I-12 carry `#executing/<today>` | analytic: with I-14 in Done, neither arrow blocks | exact |
| S4.5 | on gate: `backlog release I-14`, then `backlog start I-12` | both exit 0; I-14 is still in `## Planned` with no `#executing/` tag | user: a stuck turn can be released by hand | exact |
| S4.6 | on gate after `backlog release I-14`: `backlog start I-12` and `backlog start I-14` started in parallel, then `wait` | exactly one exits 0 and exactly one exits 1; exactly one of the two cards carries `#executing/` | property: two plans that touch each other never both hold the tag | exact |
| S4.7 | on gate: `backlog start I-11` (a card in Ideas, no plan) | exit 1; stdout contains `I-11 has no plan`; board unchanged | analytic: only a Planned card can execute | exact |

### S5: touches is computed from the plans' file lists

Given two open plans, when `backlog overlap <plan.md>` runs, then it prints one line per other open plan that creates or modifies a file this plan also creates or modifies, naming both cards and the shared paths relative to the git root.
Validation: automated `tests/backlog-script.test.sh` (cases S5.1 to S5.4)

Fixture **plans**, `tests/fixtures/backlog/plans/`: `a/plan.md` (`status: approved`, `card: I-12`; Files: `<root>/Assets/Ship/ShipController.cs` (modify), `<root>/Assets/Ship/Flight.cs` (create), `<root>/Assets/Art/Ship/Ship.fbx` (read)); `b/plan.md` (`status: approved`, `card: I-14`; Files: `<root>/Assets/Ship/ShipController.cs` (modify), `<root>/Assets/Art/Ship/Ship.fbx` (create)); `c/plan.md` (`status: done`, `card: I-09`; Files: `<root>/Assets/Ship/ShipController.cs` (create)); `d/plan.md` (`status: draft`, `card: [I-13, I-16]`; Files: `<root>/Assets/Art/Leo/Leo.fbx` (create)).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | `backlog overlap plans/a/plan.md` with the plans directory set to the fixture | stdout is exactly `I-12 touches I-14: Assets/Ship/ShipController.cs` | analytic: the only path both a and b create or modify; a only reads Ship.fbx | exact |
| S5.2 | `backlog overlap plans/b/plan.md` | stdout is exactly `I-14 touches I-12: Assets/Ship/ShipController.cs` | analytic: the relation has no direction | exact |
| S5.3 | `backlog overlap plans/d/plan.md` | exit 0, no output | analytic: d shares no path; c is `status: done` and is ignored | exact |
| S5.4 | `plans/d/plan.md` with `<root>/Assets/Ship/Flight.cs` (modify) added to its Files, then `backlog overlap plans/d/plan.md` | stdout is exactly `I-13 touches I-12: Assets/Ship/Flight.cs` and `I-16 touches I-12: Assets/Ship/Flight.cs` on two lines | user: a plan closes one or more cards, and each card gets the arrow | exact |

### S6: /grill works from the graph

Given a board with arrows, when the user runs `/grill`, then every plan has a card, the prerequisites are reported before the first question, and the graph is updated at approval.
Validation: manual: in a scratch git repository holding fixture ship as `docs/BACKLOG.md`, run the five checks below.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | `/grill add a pause menu` (free text, SMALL or FEATURE lane) | before the first interview question, the board has a new card `I-16` in Ideas whose title is the request in English, and the reply names it | user: every plan gets a card | manual |
| S6.2 | `/grill I-15` | the first message after the lane dialog, before any interview question, says that I-15 needs I-14, that I-14 is Executing, its plan path, and what the label says it delivers | user: prerequisites are found at the start | manual |
| S6.3 | during `/grill I-13`, tell it "this needs the ship model first" | it asks to confirm the arrow, and on yes the board has `    needs I-10: <label>` under I-13; with no yes, nothing is written | user: needs is confirmed by the user | manual |
| S6.4 | during `/grill I-11`, say "this also covers I-12" | the plan's frontmatter reads `card: [I-11, I-12]`; both cards are in Planned with the same `#plan/` | user: a plan closes one or more cards | manual |
| S6.5 | approve a plan whose tasks modify a file that another open plan also modifies | before asking for approval, the reply names the other card and the shared files, the board has the `touches` line, and it offers to turn it into a `needs` | user: touches is computed at approval | manual |

### S7: The plan and its executors respect the gate

Given an approved plan with a card, when the user says "implement the plan", then execution starts only if `backlog start` exits 0, executors are told not to touch the files of other executing plans, and a failure in a file the plan does not own is attributed, not fixed.
Validation: manual: in the scratch repository of S6, with the plans of S6.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | "implement the plan" on the plan of I-15 while I-14 is Executing | no executor is dispatched; the reply says it waits for I-14 and why | user: executing is refused until every need is merged | manual |
| S7.2 | "implement the plan" on the plan of I-13 while I-14 is Executing | executors are dispatched; each executor prompt lists the files of I-14's plan under Don't; I-13 carries `#executing/` | user: independent plans execute together | manual |
| S7.3 | the plan of I-13 finishes its Closing | I-13 is in Done as `- [x]` with no `#executing/`; `backlog ready` no longer lists it | user: the commit releases what was waiting | manual |

### S8: /ideas shows and edits the graph

Given a board, when the user runs `/ideas` and its subcommands, then arrows are proposed and written only on the user's yes, and `/ideas board` answers what can start.
Validation: manual: in the scratch repository of S6.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S8.1 | `/ideas board` on fixture ship | the reply contains the six-line block of S3.1 | user | manual |
| S8.2 | `/ideas add ship landing gear animation` | step 3 shows the new title and proposes `needs I-10` with a label and "Keep?"; the arrow is written only if the user says yes | user: needs is proposed and confirmed | manual |
| S8.3 | `/ideas link I-13 needs I-09 the Unity project`, then `/ideas unlink I-13 I-09` | after the first, `    needs I-09: the Unity project` is under I-13; after the second, it is gone; `check` exits 0 both times | analytic | manual |
| S8.4 | `/ideas drop I-10 not needed` | it names I-11 and I-12 as cards that need I-10 and drops only on the user's yes | analytic: S1.7 forbids an arrow to a dropped card | manual |

### S9: A board without arrows works as before

Given a project with one chat and no arrows, when the existing commands run, then nothing changes.
Validation: automated `tests/backlog-check.test.sh` (the existing cases S3.1 to S3.14 and S6.1, S6.2 of that file, unchanged)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S9.1 | `bash tests/backlog-check.test.sh` after the change | the 16 existing cases still print `ok`, with their fixtures byte-identical to the current commit | property: the old format stays valid | exact |
| S9.2 | `check` on the repository's own `docs/BACKLOG.md` | exit 0 | property | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What broke | Both: chats share one folder and branch, and prerequisites are undeclared | the user's real case: two chats editing the same files, a dependency found at question 8 | |
| 2 | What is a node | A backlog card; every plan has a card; arrows carry a label of what is needed | one node type stays cheap to maintain; the label says "which dependence" | |
| 3 | Cards and plans | A plan closes one or more cards; a card has at most one plan; a card too big is split into cards | ideas are written at any size, plans are sized to one commit | |
| 4 | Arrow types | `needs` (blocks, labelled) and `touches` (warns, names the shared files); no others | every type must change what a chat may do | |
| 5 | Blocked cards | Planning allowed; executing refused until every need is Done | planning writes only its own folder; executing collides | |
| 6 | Who writes arrows | `needs` proposed by `/ideas` and `/grill`, written on the user's yes; `touches` computed from the plans' Files at approval | a judgement is confirmed by a person; a fact is computed | |
| 7 | Views | `/ideas board` in chat now; an HTML graph kanban later (card I-06); no Obsidian constraint | the daily question is "what can I start" | |
| 8 | Storage | One board, written only through a locked script (branch C) | the only branch scoring 3 on all must-haves, keeping board and checker | `tree.md` |
| 9 | Isolation | Worktree per plan is an opt-in principle (card I-07), off by default | a worktree can cost a full asset re-import | |
| 10 | One folder | Plans execute together when the graph shows no `needs` and no `touches` between them; executors get the other executing plans' files as don't-touch; failures in unowned files are attributed, not fixed | the user's rule: guaranteed-independent work runs as today | |
| 11 | Scope | This plan is card 1; `/ideas map`, `/ideas graph`, plan branches and R/D-ID allocation are cards I-05 to I-08 | one plan, one commit | |

## Out of scope

- `/ideas map`, the brainstorm that builds the first graph (card I-05), because it needs this arrow format first.
- `/ideas graph`, the generated offline HTML graph kanban (card I-06), because it needs this arrow format first.
- The plan-branches principle: worktree and branch per plan, agent commits on the branch, sync with master, squash landing (card I-07), because no current project needs it and it needs this gate first.
- Unique R-ID and D-ID allocation across chats (card I-08), because it touches `/specify`.
- Chats on more than one machine, because seeing another machine's claim needs a remote and fetches.
- Edge types other than `needs` and `touches`, because each would need an effect on what a chat may do.
- Keeping new board lines displayable by Obsidian Kanban, because the user does not use Obsidian (the format stays plain Markdown).
- Protecting an editor's single-instance lock, because no file list can see it; the attribution rule covers the symptom.

## Conventions

- Repository: the repository root. Run every command from there.
- Shell scripts: bash, `#!/usr/bin/env bash`, `set -u`, POSIX awk only (no `gensub`, no `asort`, no `length(array)` reliance beyond POSIX, no `-v` tricks that need gawk). Match the style of `skills/ideas/check-board.sh`.
- Skill and format prose: short sentences, bold lead-ins, backticks for names, English only. Match the surrounding file.
- Tests: `bash tests/backlog-check.test.sh` and `bash tests/backlog-script.test.sh` (shell, each prints `ok <id>` / `FAIL <id>: <why>` and a final `<n> pass, <m> fail`, exit 1 on any fail); `claude plugin validate .`; `claude plugin test .`.
- Never edit `hooks/register.tsx` (frozen by test S6.2).
- Executors never commit, stage or push.

## Tasks

### T1: Write the arrow tests for the board check (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/fixtures/backlog/g-ship.md` (create)
  - `tests/fixtures/backlog/g1-02-touches.md` (create)
  - `tests/fixtures/backlog/g1-03-unknown.md` (create)
  - `tests/fixtures/backlog/g1-04-self.md` (create)
  - `tests/fixtures/backlog/g1-05-cycle.md` (create)
  - `tests/fixtures/backlog/g1-06-no-label.md` (create)
  - `tests/fixtures/backlog/g1-07-needs-dropped.md` (create)
  - `tests/fixtures/backlog/g1-08-executing-ideas.md` (create)
  - `tests/fixtures/backlog/g1-09-touches-no-files.md` (create)
  - `tests/backlog-check.test.sh` (modify)
  - `skills/ideas/check-board.sh` (read)
- **Instructions**:
  1. Create `g-ship.md` with exactly this content (it ends with a newline after `## Dropped`):
     ```md
     ---
     kanban-plugin: board
     ---

     ## Ideas

     - [ ] **I-10** Model the astronaut ship #source/user #created/2026-11-30
     - [ ] **I-11** Animate the intro scene #source/user #created/2026-11-30
         needs I-10: the ship model
     - [ ] **I-12** Build the ship-flight gameplay #source/user #created/2026-11-30
         needs I-10: the ship model
     - [ ] **I-13** Model the astronaut in 3D #source/user #created/2026-11-30
     - [ ] **I-15** Add the intro cinematic #source/user #created/2026-11-30
         needs I-14: Leo and ship assets, face cells, BlinkSchedule

     ## Planned

     - [ ] **I-14** Make Leo leave the ship #source/user #created/2026-11-30 #plan/docs/changes/leo-leaves-ship #executing/2026-11-30

     ## Done

     - [x] **I-09** Set up the Unity project #source/user #created/2026-11-29

     ## Dropped

     ```
  2. Create each `g1-*` file as a copy of `g-ship.md` with exactly one change:
     - `g1-02-touches.md`: add the line `    touches I-12: Assets/Ship/ShipController.cs, Assets/Ship/Ship.prefab` right under the I-14 card line.
     - `g1-03-unknown.md`: I-11's detail line becomes `    needs I-99: the ship model`.
     - `g1-04-self.md`: I-11's detail line becomes `    needs I-11: itself`.
     - `g1-05-cycle.md`: add `    needs I-11: the intro` right under the I-10 card line.
     - `g1-06-no-label.md`: I-11's detail line becomes `    needs I-10`.
     - `g1-07-needs-dropped.md`: move the I-10 card line from `## Ideas` to under `## Dropped` (followed by no blank line before end of file other than the final newline), keeping `[ ]`.
     - `g1-08-executing-ideas.md`: append ` #executing/2026-11-30` to the I-10 card line.
     - `g1-09-touches-no-files.md`: add `    touches I-12` right under the I-14 card line.
  3. In `backlog-check.test.sh`, after the line `case_bad S3.14 s3-14-repeated-tag.md 'repeated tag'`, add, using the existing `case_ok` and `case_bad` helpers:
     ```bash
     case_ok  S1.1 g-ship.md
     case_ok  S1.2 g1-02-touches.md
     case_bad S1.3 g1-03-unknown.md 'unknown card I-99'
     case_bad S1.4 g1-04-self.md 'needs itself'
     case_bad S1.5 g1-05-cycle.md 'cycle'
     case_bad S1.6 g1-06-no-label.md 'malformed needs'
     case_bad S1.7 g1-07-needs-dropped.md 'needs a dropped card'
     case_bad S1.8 g1-08-executing-ideas.md '#executing only in Planned'
     case_bad S1.9 g1-09-touches-no-files.md 'malformed touches'
     ```
     Change nothing else in the file.
- **Acceptance criteria**:
  - [ ] The nine fixture files exist with exactly the content above.
  - [ ] `bash tests/backlog-check.test.sh` still prints `ok` for S3.1 to S3.14, S6.1 and S6.2.
  - [ ] Every S1 case prints `FAIL` (the current check accepts the arrows and rejects `#executing`), with no shell error.
- **Verify**: `bash tests/backlog-check.test.sh; echo exit=$?` → the 16 old cases `ok`; S1.1 to S1.9 all `FAIL`; `exit=1`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `check-board.sh` or any `s3-*` fixture.

### T2: Write the backlog.sh tests and stub (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/ideas/backlog.sh` (create: stub)
  - `tests/backlog-script.test.sh` (create)
  - `tests/fixtures/backlog/g-gate.md` (create)
  - `tests/fixtures/backlog/plans/a/plan.md`, `tests/fixtures/backlog/plans/b/plan.md`, `tests/fixtures/backlog/plans/c/plan.md`, `tests/fixtures/backlog/plans/d/plan.md` (create)
  - `tests/fixtures/backlog/g-ship.md` (read)
  - `tests/backlog-check.test.sh` (read, for style)
- **Instructions**:
  1. Read the interface below; it is what the tests exercise.

     **The backlog.sh interface** (bash, `#!/usr/bin/env bash`, `set -u`; POSIX awk only, no gawk extensions, so it runs on mawk too):

     ```
     backlog.sh [-b <board>] [-p <plans-dir>] [-r <root>] <operation> [args]
     ```

     - `<root>` defaults to `git rev-parse --show-toplevel`, else the current directory. `<board>` defaults to `<root>/docs/BACKLOG.md`. `<plans-dir>` defaults to `<root>/docs/changes`.
     - Exit codes: 0 done; 1 refused or invalid (the reason on stdout, board unchanged); 2 usage error or missing board (message on stderr).
     - An unknown card ID in any argument: exit 1, stdout `unknown card I-NN`.
     - **Writes** (add, link, unlink, move, start, release) take a lock: `mkdir "<board>.lock"`, retried every 0.1 s for up to 10 s; a lock directory older than 30 s is removed and retried; a `trap` on EXIT removes the lock. Under the lock: write the new board to a temp file next to the board, run `bash <dir of backlog.sh>/check-board.sh <temp>`; on exit 0 `mv` the temp file over the board; otherwise print the check's output, delete the temp file, exit 1. **Reads** (ready, overlap) take no lock and never write.
     - "Today" is `date +%F`.

     Definitions. A card is in a column (Ideas, Planned, Done, Dropped). A card is **Executing** when it is in Planned and its line carries `#executing/YYYY-MM-DD`. An arrow is a detail line: `    needs I-MM: <label>` under card A means A needs I-MM; `    touches I-MM: <files>` under card A means A and I-MM edit the same files, with no direction (it is read from either card). A need is **met** when its target is in Done. A card in Ideas or Planned that is not Executing is **Ready** when all its needs are met, otherwise **Blocked**. The **state** of a card is `Executing`, else its column name.

     Operations:

     1. `add <user|claude> <title> [<detail>...]`: appends `- [ ] **I-NN** <title> #source/<user|claude> #created/<today>` as the last card of `## Ideas`, each `<detail>` as a line indented 4 spaces under it. `I-NN` is the highest ID on the board plus 1, at least two digits, computed under the lock. Prints exactly `I-NN`.
     2. `link <A> needs <B> <label...>`: writes `    needs <B>: <label>` as the last detail line of A, replacing an existing `needs <B>:` line of A. `link <A> touches <B> <files...>`: if a `touches` line between A and B exists under A or under B, replaces its text; otherwise appends `    touches <B>: <files>` under A. Prints the line written, without indent.
     3. `unlink <A> <B>`: removes A's `needs <B>:` lines, and any `touches` line between A and B under either card. Nothing removed: exit 1, `no arrow between <A> and <B>`.
     4. `move <A> <ideas|planned|done|dropped> [<arg>]` (column in any case): moves A's line and its detail lines to the end of the target column. `planned`: `<arg>` is a plan folder (`docs/changes/<slug>`), required when A has no `#plan/`; it sets or replaces A's `#plan/` tag. `done`: sets `[x]`; an optional `<arg>` replaces `#plan/`. `dropped`: `<arg>` is the reason, required; adds `    Dropped <today>: <reason>` as the last detail line. Any target but Done sets `[ ]`. Every move out of Planned removes `#executing/`. Moving to the column A is already in, with no `<arg>`: exit 1, `<A> is already in <Column>`; with `<arg>` in Planned it only replaces `#plan/`. Prints `<A>: <From> -> <To>`.
     5. `start <A> [<B>...]`: checks every given card, then writes only if all pass. A card not in Planned: `<A> has no plan`. Already Executing: `<A> is already executing`. Each unmet need: `<A> waits for <N> (<state of N>): <label>`. Each touches arrow (under either card) between a given card and an Executing card outside the given set: `<A> touches <X> (Executing): <files>`. Any message: print them all, exit 1, write nothing. Otherwise append `#executing/<today>` to each given card's line.
     6. `release <A> [<B>...]`: removes `#executing/` from each. A card that is not Executing: exit 1, `<A> is not executing`, write nothing.
     7. `ready`: prints, in board order (Ideas then Planned):
        ```
        Ready (<n>): <ids joined by ", ">
        Executing (<n>): <ids>
        Blocked (<n>):
          <A> waits for <N> (<state of N>): <label>
        ```
        One indented line per unmet need of each Blocked card (two spaces). With `n` = 0 the line ends right after the colon, with no trailing space. Done and Dropped cards are never listed.
     8. `overlap <plan.md>`: reads the plan's frontmatter `card:` (`I-NN` or `[I-NN, I-MM]`) and its task file entries: lines matching `^ *- ``<path>` \((create|modify)\)` (a `(read)` entry is ignored). Compares them with every other `<plans-dir>/*/plan.md` whose frontmatter has `status: draft` or `status: approved` (not `done`) and a `card:`. For each other plan sharing at least one path, and each pair (card of this plan, card of that plan) in order, prints `<this card> touches <other card>: <shared paths>`, paths with the `<root>/` prefix removed, sorted, joined by `, `. Plans in `<plans-dir>` order (`ls` order), cards in frontmatter order. Nothing shared: no output, exit 0.

  2. Create the stub `backlog.sh`: shebang, `set -u`, a usage comment block summarising the interface (one line per operation), and a body that prints `backlog.sh: not implemented` to stderr and exits 99. Make it executable (`chmod +x`).
  3. Create `g-gate.md` with exactly this content:
     ```md
     ---
     kanban-plugin: board
     ---

     ## Ideas

     - [ ] **I-11** Animate the intro scene #source/user #created/2026-11-30
         needs I-10: the ship model

     ## Planned

     - [ ] **I-14** Make Leo leave the ship #source/user #created/2026-11-30 #plan/docs/changes/leo-leaves-ship #executing/2026-11-30
     - [ ] **I-15** Add the intro cinematic #source/user #created/2026-11-30 #plan/docs/changes/intro-cinematic
         needs I-14: Leo and ship assets, face cells, BlinkSchedule
     - [ ] **I-12** Build the ship-flight gameplay #source/user #created/2026-11-30 #plan/docs/changes/ship-flight
         needs I-10: the ship model
         touches I-14: Assets/Ship/ShipController.cs
     - [ ] **I-13** Model the astronaut in 3D #source/user #created/2026-11-30 #plan/docs/changes/astronaut-model

     ## Done

     - [x] **I-09** Set up the Unity project #source/user #created/2026-11-29
     - [x] **I-10** Model the astronaut ship #source/user #created/2026-11-30

     ## Dropped

     ```
  4. Create the four plan fixtures:
     - `tests/fixtures/backlog/plans/a/plan.md`:
       ```
       ---
       status: approved
       slug: ship-flight
       card: I-12
       ---
     
       # Plan: ship flight
     
       ## Tasks
     
       ### T1: fly
       - **Files**:
         - `/repo/Assets/Ship/ShipController.cs` (modify)
         - `/repo/Assets/Ship/Flight.cs` (create)
         - `/repo/Assets/Art/Ship/Ship.fbx` (read)
       ```
     - `tests/fixtures/backlog/plans/b/plan.md`: the same shape with `status: approved`, `slug: leo-leaves-ship`, `card: I-14`, and Files `/repo/Assets/Ship/ShipController.cs` (modify), `/repo/Assets/Art/Ship/Ship.fbx` (create).
     - `tests/fixtures/backlog/plans/c/plan.md`: `status: done`, `slug: unity-setup`, `card: I-09`, Files `/repo/Assets/Ship/ShipController.cs` (create).
     - `tests/fixtures/backlog/plans/d/plan.md`: `status: draft`, `slug: astronaut-model`, `card: [I-13, I-16]`, Files `/repo/Assets/Art/Leo/Leo.fbx` (create).
  5. Write `backlog-script.test.sh` in the style of `backlog-check.test.sh` (`ok`/`bad` counters, final `<n> pass, <m> fail`, exit 1 on any fail). Each case copies the fixture it needs into a fresh `mktemp -d` directory and runs `bash skills/ideas/backlog.sh -b <tmp>/BACKLOG.md ...` there; `TODAY=$(date +%F)`. It never writes inside `tests/fixtures`. Implement these cases, with their Input and Expected copied exactly; "board unchanged" means `cmp` against a copy taken before the command; "`check` exits 0" means `bash skills/ideas/check-board.sh <board>` exits 0:
     - S2.1, S2.2, S2.3 on `g-ship.md` (S2.2: 20 `add user "Card <n>"` in background with `&`, each stdout to its own file, then `wait`; the 20 IDs sorted equal `I-16` to `I-35`; `grep -c '^- \[' <board>` is 27).
     - S3.1, S3.2, S3.3 (S3.2: build the board with `backlog.sh move I-10 done` on the copy; S3.3 uses `tests/fixtures/backlog/s3-04-empty.md`). For S3.1 compare stdout with `diff` against this exact text:
       ```
       Ready (2): I-10, I-13
       Executing (1): I-14
       Blocked (3):
         I-11 waits for I-10 (Ideas): the ship model
         I-12 waits for I-10 (Ideas): the ship model
         I-15 waits for I-14 (Executing): Leo and ship assets, face cells, BlinkSchedule
       ```
     - S4.1 to S4.7 on `g-gate.md` (S4.6: `release I-14` first, then `start I-12` and `start I-14` in background, `wait` for both exit codes; exactly one 0 and one 1; `grep -c '#executing/' <board>` is 1).
     - S5.1 to S5.4 with `-p <copy of tests/fixtures/backlog/plans> -r /repo` (S5.4 adds the line `    - ``/repo/Assets/Ship/Flight.cs`` (modify)` under d's Files in the copy). Outputs compared exactly, with `diff` for multi-line ones.
     The full case tables (Input, Expected) are those of stories S2 to S5 in `docs/changes/idea-graph/plan.md`, section `## User stories`: copy each verbatim.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-script.test.sh` runs every case from S2.1 to S5.4 (17 cases), with no syntax error, and every one prints `FAIL` because the stub exits 99.
  - [ ] No file under `tests/fixtures` changes when the test runs (`git status --short tests/fixtures` shows only the new files of this task and T1).
- **Verify**: `bash tests/backlog-script.test.sh; echo exit=$?` → 17 `FAIL` lines, `0 pass, 17 fail`, `exit=1`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement any operation in `backlog.sh`.
  - Run the script to obtain an expected value.

### T3: Teach check-board.sh the arrows and the executing mark

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/ideas/check-board.sh` (modify)
- **Instructions**:
  1. In `CARD`, add `| #executing/" D "` to the optional-tag group, and count `#executing/` in the "repeated tag" check like the others.
  2. A card line with `#executing/` outside `## Planned`: `bad("#executing only in Planned")`.
  3. Record each card's ID and column. For a detail line (4 spaces) that starts with `    needs I-` or `    touches I-`: if it does not match `^    needs I-[0-9][0-9]+: [^ ].*$` (resp. `touches`), `bad("malformed needs")` (resp. `"malformed touches"`); otherwise record the arrow: type, source card (the card above), target ID, line number. Other detail lines are unchanged.
  4. In `END`, before the existing checks, for each recorded arrow, reporting with that arrow's line number in the existing `<file>:<line>: <message>` form (write a helper that takes the line number, since `NR` is past the end):
     - target not on the board: `unknown card <target>`;
     - target equals source: `<source> needs itself` or `<source> touches itself`;
     - a `needs` whose target is in Dropped while the source is not in Dropped: `needs a dropped card`;
     - a cycle among `needs` arrows (depth-first search with white/grey/black colours, POSIX awk recursion with local variables as extra parameters): one message `cycle: I-a -> I-b -> I-a` per cycle found, at the line of the arrow that closes it.
  5. Update the header comment to mention arrows and `#executing/`.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-check.test.sh` prints `ok` for all 25 cases and `25 pass, 0 fail`.
  - [ ] `bash skills/ideas/check-board.sh docs/BACKLOG.md` exits 0 with no output.
  - [ ] It runs under `mawk` if installed: `command -v mawk && mawk -f /dev/null </dev/null` succeeds and the test passes with `awk` pointing at it (skip with a note if mawk is absent).
- **Verify**: `bash tests/backlog-check.test.sh` → `25 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test file or fixtures written by T1, with any tool, Bash included.
  - Reject any line the current check accepts, other than the new arrow and tag rules.

### T4: Implement backlog.sh

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T3
- **Files**:
  - `skills/ideas/backlog.sh` (modify: replace the stub)
  - `skills/ideas/check-board.sh` (read; called by the script)
- **Instructions**:
  1. Implement exactly this interface:

     **The backlog.sh interface** (bash, `#!/usr/bin/env bash`, `set -u`; POSIX awk only, no gawk extensions, so it runs on mawk too):

     ```
     backlog.sh [-b <board>] [-p <plans-dir>] [-r <root>] <operation> [args]
     ```

     - `<root>` defaults to `git rev-parse --show-toplevel`, else the current directory. `<board>` defaults to `<root>/docs/BACKLOG.md`. `<plans-dir>` defaults to `<root>/docs/changes`.
     - Exit codes: 0 done; 1 refused or invalid (the reason on stdout, board unchanged); 2 usage error or missing board (message on stderr).
     - An unknown card ID in any argument: exit 1, stdout `unknown card I-NN`.
     - **Writes** (add, link, unlink, move, start, release) take a lock: `mkdir "<board>.lock"`, retried every 0.1 s for up to 10 s; a lock directory older than 30 s is removed and retried; a `trap` on EXIT removes the lock. Under the lock: write the new board to a temp file next to the board, run `bash <dir of backlog.sh>/check-board.sh <temp>`; on exit 0 `mv` the temp file over the board; otherwise print the check's output, delete the temp file, exit 1. **Reads** (ready, overlap) take no lock and never write.
     - "Today" is `date +%F`.

     Definitions. A card is in a column (Ideas, Planned, Done, Dropped). A card is **Executing** when it is in Planned and its line carries `#executing/YYYY-MM-DD`. An arrow is a detail line: `    needs I-MM: <label>` under card A means A needs I-MM; `    touches I-MM: <files>` under card A means A and I-MM edit the same files, with no direction (it is read from either card). A need is **met** when its target is in Done. A card in Ideas or Planned that is not Executing is **Ready** when all its needs are met, otherwise **Blocked**. The **state** of a card is `Executing`, else its column name.

     Operations:

     1. `add <user|claude> <title> [<detail>...]`: appends `- [ ] **I-NN** <title> #source/<user|claude> #created/<today>` as the last card of `## Ideas`, each `<detail>` as a line indented 4 spaces under it. `I-NN` is the highest ID on the board plus 1, at least two digits, computed under the lock. Prints exactly `I-NN`.
     2. `link <A> needs <B> <label...>`: writes `    needs <B>: <label>` as the last detail line of A, replacing an existing `needs <B>:` line of A. `link <A> touches <B> <files...>`: if a `touches` line between A and B exists under A or under B, replaces its text; otherwise appends `    touches <B>: <files>` under A. Prints the line written, without indent.
     3. `unlink <A> <B>`: removes A's `needs <B>:` lines, and any `touches` line between A and B under either card. Nothing removed: exit 1, `no arrow between <A> and <B>`.
     4. `move <A> <ideas|planned|done|dropped> [<arg>]` (column in any case): moves A's line and its detail lines to the end of the target column. `planned`: `<arg>` is a plan folder (`docs/changes/<slug>`), required when A has no `#plan/`; it sets or replaces A's `#plan/` tag. `done`: sets `[x]`; an optional `<arg>` replaces `#plan/`. `dropped`: `<arg>` is the reason, required; adds `    Dropped <today>: <reason>` as the last detail line. Any target but Done sets `[ ]`. Every move out of Planned removes `#executing/`. Moving to the column A is already in, with no `<arg>`: exit 1, `<A> is already in <Column>`; with `<arg>` in Planned it only replaces `#plan/`. Prints `<A>: <From> -> <To>`.
     5. `start <A> [<B>...]`: checks every given card, then writes only if all pass. A card not in Planned: `<A> has no plan`. Already Executing: `<A> is already executing`. Each unmet need: `<A> waits for <N> (<state of N>): <label>`. Each touches arrow (under either card) between a given card and an Executing card outside the given set: `<A> touches <X> (Executing): <files>`. Any message: print them all, exit 1, write nothing. Otherwise append `#executing/<today>` to each given card's line.
     6. `release <A> [<B>...]`: removes `#executing/` from each. A card that is not Executing: exit 1, `<A> is not executing`, write nothing.
     7. `ready`: prints, in board order (Ideas then Planned):
        ```
        Ready (<n>): <ids joined by ", ">
        Executing (<n>): <ids>
        Blocked (<n>):
          <A> waits for <N> (<state of N>): <label>
        ```
        One indented line per unmet need of each Blocked card (two spaces). With `n` = 0 the line ends right after the colon, with no trailing space. Done and Dropped cards are never listed.
     8. `overlap <plan.md>`: reads the plan's frontmatter `card:` (`I-NN` or `[I-NN, I-MM]`) and its task file entries: lines matching `^ *- ``<path>` \((create|modify)\)` (a `(read)` entry is ignored). Compares them with every other `<plans-dir>/*/plan.md` whose frontmatter has `status: draft` or `status: approved` (not `done`) and a `card:`. For each other plan sharing at least one path, and each pair (card of this plan, card of that plan) in order, prints `<this card> touches <other card>: <shared paths>`, paths with the `<root>/` prefix removed, sorted, joined by `, `. Plans in `<plans-dir>` order (`ls` order), cards in frontmatter order. Nothing shared: no output, exit 0.

  2. Parse the board with awk into the needed structures per operation; keep every line the operation is not about byte-identical (including any `%% kanban:settings` footer, which stays last).
  3. Locate `check-board.sh` as `"$(dirname "$0")/check-board.sh"` (resolve `$0` with `cd ... && pwd`).
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-script.test.sh` prints `17 pass, 0 fail`.
  - [ ] `bash tests/backlog-check.test.sh` still prints `25 pass, 0 fail`.
  - [ ] `bash skills/ideas/backlog.sh ready` run from the repository root prints the three-line block for this repository's board (Ready lists I-02).
- **Verify**: `bash tests/backlog-script.test.sh && bash tests/backlog-check.test.sh` → both end with `0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files and fixtures written by T1 and T2, with any tool, Bash included.
  - Add a dependency (`jq`, `flock`, python, node).

### T5: Document the arrows in BACKLOG-FORMAT.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3
- **Files**:
  - `skills/ideas/BACKLOG-FORMAT.md` (modify)
  - `skills/ideas/check-board.sh` (read)
- **Instructions**:
  1. Card line: add `[ #executing/YYYY-MM-DD]` to the template and `| #executing/[0-9]{4}-[0-9]{2}-[0-9]{2}` to the regex. Under Tags: `#executing/` is set by `backlog.sh start` when a plan starts executing and removed when its cards move or are released; only in Planned.
  2. Add a `## Arrows` section after `## Rules`:
     - `needs`: `    needs I-NN: <label>` under the card that needs; the label says what it needs (a file, an asset, an interface); it blocks execution until I-NN is in Done; written only on the user's yes, by `/ideas` or `/grill`.
     - `touches`: `    touches I-NN: <path>, <path>`; both cards' plans create or modify those files; no direction; stored under one card and read from either; computed by `backlog.sh overlap` when a plan is approved, never guessed.
     - Rules the check enforces: the target exists; no card points at itself; no `needs` to a Dropped card; no cycle of `needs`.
     - Definitions of Ready, Executing and Blocked, word for word from the interface definitions: "A card is Executing when it is in Planned and its line carries `#executing/YYYY-MM-DD`. A need is met when its target is in Done. A card in Ideas or Planned that is not Executing is Ready when all its needs are met, otherwise Blocked."
     - An example: the six cards of the ship board (I-10 to I-15) with their arrows.
  3. Add `## Writing the board`: every write goes through `bash <skills/ideas>/backlog.sh <operation>` (list the eight operations, one line each, with their argument shapes), which takes the lock, allocates IDs and runs the check; a hand edit is still allowed for the user, followed by the check.
  4. In `## Check`, add the new enforced rules to the list. Replace the opening sentence's "It is an Obsidian Kanban board (plugin v2.0.51): opened in Obsidian ..." with: "It is plain Markdown, in the list shape of an Obsidian Kanban board (plugin v2.0.51), which still opens it; principia no longer depends on Obsidian." Keep the other Obsidian rules (they keep the file valid for the plugin).
- **Acceptance criteria**:
  - [ ] `grep -c '^## Arrows' skills/ideas/BACKLOG-FORMAT.md` → 1; `grep -c '^## Writing the board' skills/ideas/BACKLOG-FORMAT.md` → 1.
  - [ ] The regex in the file equals the one in `check-board.sh` in meaning (same tags).
- **Verify**: `grep -nE '^## (Arrows|Writing the board)|#executing' skills/ideas/BACKLOG-FORMAT.md` → the two headings and at least three `#executing` lines.
- **Don't**:
  - Edit files not listed under Files.
  - Remove the Duplicates or Stale cards sections.

### T6: Teach /ideas the arrows

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4, T5
- **Files**:
  - `skills/ideas/SKILL.md` (modify)
  - `skills/ideas/BOARD-OPS.md` (modify)
  - `skills/ideas/BACKLOG-FORMAT.md` (read)
- **Instructions**:
  1. `SKILL.md` frontmatter stays six lines (test S6.1): update `description` to mention dependency arrows (`needs`, `touches`) and "what can start"; set `argument-hint` to `"[your ideas, one per line or ; separated] | board | move I-NN <column> | drop I-NN <reason> | link I-NN needs|touches I-MM <label|files> | unlink I-NN I-MM | release I-NN | review [days] | export"`.
  2. `SKILL.md` Subcommands paragraph: add `link`, `unlink`, `release` to the first-word list, with their argument shapes.
  3. `SKILL.md` Rules: "Check every write" becomes "Write through the script": every board write is `bash <this skill's base directory>/backlog.sh -b <root>/docs/BACKLOG.md <operation>`, which allocates IDs, takes the lock and runs the check; never edit the board by hand. "IDs never move" keeps its meaning; the next ID comes from `backlog.sh add`.
  4. `SKILL.md` step 2 and step 3: after the titles, propose `needs` arrows between the new cards and the existing Ideas and Planned cards that the titles and detail lines make likely, each as `I-NN needs I-MM: <label>. Keep? (yes / no)`. Show them in step 3 under `Proposed arrows:`. Never propose `touches`.
  5. `SKILL.md` step 6: cards are added with `backlog.sh add` (in order; use the printed ID); accepted arrows with `backlog.sh link <A> needs <B> <label>` after the cards exist; drops with `backlog.sh move <A> dropped <reason>`.
  6. `BOARD-OPS.md`:
     - Common rules: "One command, one write" now means one `backlog.sh` call per change; on exit 1 print its output and stop.
     - `board`: print the column counts line as today, then the output of `backlog.sh ready` verbatim, then, for each pair of Ready cards joined by a `touches` arrow, `I-AA and I-BB touch <files>: run one after the other, or accept a merge.`, then the stale count and the commands line (add `link`, `unlink`, `release`).
     - `move` and `drop`: carried out with `backlog.sh move`. Before a drop, list the cards that `need` it (`grep` for `needs I-NN:`); drop only on the user's yes, and then first `unlink` each of those arrows.
     - New `## link I-NN needs|touches I-MM <label|files>`: a `needs` needs a label; a `touches` by hand is allowed but named as such; `backlog.sh link`; print the line written.
     - New `## unlink I-NN I-MM`: `backlog.sh unlink`.
     - New `## release I-NN`: for a card left executing by a chat that stopped; name its `#plan/` and ask "Is that chat closed?"; on yes `backlog.sh release I-NN`.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-check.test.sh` still prints `ok S6.1`.
  - [ ] `grep -c 'backlog.sh' skills/ideas/SKILL.md skills/ideas/BOARD-OPS.md` → at least 2 per file.
  - [ ] `grep -nE '^## (link|unlink|release)' skills/ideas/BOARD-OPS.md` → three headings.
- **Verify**: `bash tests/backlog-check.test.sh && grep -nE '^## (link|unlink|release)' skills/ideas/BOARD-OPS.md` → `0 fail` and three headings.
- **Don't**:
  - Edit files not listed under Files.
  - Change the suggestion rules of step 5.

### T7: Make /grill work from the graph

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4, T5
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/ideas/BACKLOG-FORMAT.md` (read)
- **Instructions**: Let `<backlog>` stand for `bash <this skill's base directory>/../ideas/backlog.sh -b <root>/docs/BACKLOG.md` in the text you write.
  1. Step 0, **Backlog card** paragraph: replace "Any other `$ARGUMENTS` is free text, as before, and no board is read or written." with: free text in the SMALL or FEATURE lane gets a card once the lane is confirmed and before research: create the board from the template of BACKLOG-FORMAT.md if missing, run `<backlog> add user "<the request as an English title>"`, say the new ID in one line, and use it as the card from then on. TRIVIAL free text gets no card.
  2. Add a step-0 bullet **Prerequisites**: for each card, read its `needs` lines; the first message after the lane dialog (the one that sends the research agents) lists each need as `I-NN needs I-MM (<state>): <label>` with its `#plan/` path when it has one, and reads the `## Context` and `## Review` of that plan; a need whose card is Executing or Planned is planned against what that plan promises; a need still in Ideas makes a `[high]` assumption of what it will deliver. Planning is never refused for a blocked card.
  3. Add to step 2 a paragraph **The graph**:
     - A prerequisite found during the interview: ask "Add `I-NN needs I-MM: <label>`?"; on yes `<backlog> link`; one with no card gets `<backlog> add` first, on the same yes.
     - "This also covers I-MM": the plan closes several cards; refuse when a card outside the plan lies on a `needs` path between two of them, and ask to split.
     - A card too big for one plan: propose splitting it into new cards with their arrows; the original is narrowed or dropped on the user's yes.
  4. Step 7: `card:` is `I-NN` or `[I-NN, I-MM]`. The **Backlog card** paragraph moves every card with `<backlog> move <id> planned docs/changes/<slug>` instead of editing the board by hand; the check runs inside the script.
  5. Step 7a, after the Review: run `<backlog> overlap <root>/docs/changes/<slug>/plan.md`; for each line, `<backlog> link <A> touches <B> <files>`, add a `### Risks` line naming the other card and files, and in 7c, before the approval line, print the overlaps and offer "turn `touches` into `needs` so one waits for the other?"; on yes `<backlog> link <A> needs <B> <label>`.
  6. Step 7c: tell the user that execution starts only if `<backlog> start <cards>` passes (the plan's wave 0).
- **Acceptance criteria**:
  - [ ] `grep -c 'backlog.sh' skills/grill/SKILL.md` → at least 1, and `grep -cE '<backlog> (add|link|move|overlap|start)' skills/grill/SKILL.md` → at least 5.
  - [ ] `grep -c 'no board is read or written' skills/grill/SKILL.md` → 0.
- **Verify**: `grep -nE 'backlog.sh|<backlog> (add|link|move|overlap|start)|Prerequisites|The graph' skills/grill/SKILL.md` → the lines above present.
- **Don't**:
  - Edit files not listed under Files.
  - Change the lane, extras, research, Tree of Thought or final-gate steps.

### T8: Add the gate and the graph Closing to PLAN-FORMAT.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4, T5
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**: Let `<backlog>` be `bash <abs path of skills/ideas>/backlog.sh -b <root>/docs/BACKLOG.md`, with the absolute path resolved by `/grill` when it writes the plan.
  1. Template frontmatter comment for `card`: `# only when the plan closes backlog cards: I-07 or [I-07, I-08]`.
  2. Rewrite the **Backlog card** paragraph of "Sections by mode and lane":
     - **Gate.** The first row of `## Execution waves` is `| 0 | none | `<backlog> start <cards>` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |`.
     - **Conventions** of the plan gets two lines: (a) before each wave, read the `#plan/` of every other card carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list; (b) a failing build or test in a file outside this plan's Files is not fixed: run `<backlog> ready`, name the executing plan that owns the file, wait and re-run; when an executor edited a file outside its Files that another open plan lists, run `<backlog> link <card> touches <other> <file>`.
     - **Closing** step right before the commit: `<backlog> move <id> done [docs/changes/archive/YYYY-MM-DD-<slug>]` for each card (the optional argument only when an earlier step archived the folder); this also removes `#executing/`. Check: `awk '/^## /{c=$0} /\*\*I-NN\*\*/{print c}' docs/BACKLOG.md` → `## Done`. `## Commit` lists `docs/BACKLOG.md`.
     - A plan abandoned mid-execution: `<backlog> release <cards>`.
  3. Rules for the tasks: no change.
- **Acceptance criteria**:
  - [ ] `grep -c 'start <cards>' skills/grill/PLAN-FORMAT.md` → at least 1; `grep -c 'release <cards>' skills/grill/PLAN-FORMAT.md` → 1; `grep -c 'never skip the gate' skills/grill/PLAN-FORMAT.md` → 1.
  - [ ] `claude plugin test .` still passes (the plan band parser reads a wave row with no tasks).
- **Verify**: `grep -nE 'start <cards>|release <cards>|never skip the gate' skills/grill/PLAN-FORMAT.md && claude plugin test .` → the lines and a passing run.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/register.tsx` or the orchestration rule.

### T9: Update the docs and the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T6, T7, T8
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `plugin.json` and `marketplace.json`: `"version": "0.17.1"` → `"version": "0.18.0"`. In `plugin.json`'s description, replace "/ideas keeps an idea backlog as an Obsidian Kanban board, with grounded suggestions and a /grill I-NN hand-off." with "/ideas keeps an idea backlog with dependency arrows (needs, touches) and answers what can start; /grill reports a card's prerequisites first, and a plan executes only when no needs or touches stand in its way." Add `"dependency-graph"` to `keywords`.
  2. `README.md` line of `/ideas` in the commands table: replace "an Obsidian Kanban board" with "a board with dependency arrows (`needs`, `touches`)" and add "`board` shows Ready, Executing and Blocked".
  3. `docs/wiki/commands.md` `## /ideas`: add the lines `/ideas link I-11 needs I-10 the ship model`, `/ideas unlink I-11 I-10`, `/ideas release I-14` to the usage block, and one bullet **Arrows and the gate**: `needs` blocks execution until the needed card is Done; `touches` is computed from plans' Files at approval; `/ideas board` prints Ready, Executing and Blocked; "implement the plan" first runs `backlog.sh start`; see BACKLOG-FORMAT.md, Arrows. In `## /grill`, add: free text gets a card; the first message lists the card's prerequisites.
  4. `docs/wiki/README.md` `/ideas` row: same wording change as the README.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.18.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 each.
  - [ ] `grep -c 'needs' README.md docs/wiki/commands.md docs/wiki/README.md` → at least 1 each.
- **Verify**: `claude plugin validate .` → passes.
- **Don't**:
  - Edit files not listed under Files.

### T10: Put the five interview cards on this repository's board

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T4
- **Files**:
  - `docs/BACKLOG.md` (modify, only through backlog.sh)
- **Instructions**: From the repository root, with `S=skills/ideas/backlog.sh`, run in this order and stop at the first non-zero exit:
  ```bash
  bash $S add user "Add a card graph and an execution gate for parallel chats" "Cards are nodes; needs and touches arrows; backlog.sh with lock and start gate. Plan: docs/changes/idea-graph"
  bash $S add user "Build the first card graph with /ideas map" "Reads README, spec, open plans and board; short interview; proposes cards and needs in one message; adopts plans with no card; writes only what the user confirms; re-runnable"
  bash $S add user "Generate an offline HTML graph kanban with /ideas graph" "Columns by dependency depth (longest path), barycenter order, status symbols, click to focus upstream and downstream, done hidden by default, labels on hover. No library; fallback @dagrejs/dagre 48 KB MIT. Generated, ignored, never committed"
  bash $S add user "Add an opt-in plan-branches principle with a worktree per plan" "Branch plan/<slug> in .claude/worktrees/plan-<slug>; agents commit and merge master on their branch and re-run tests; the user lands a squash-merge; board written only in the main folder and committed alone by backlog.sh (docs/changes/idea-graph/tree.md, branch C1)"
  bash $S add user "Allocate R-IDs and D-IDs without collisions across chats" "Two open plans both take highest + 1 (SPEC-FORMAT, IDs)"
  bash $S link I-05 needs I-04 the needs and touches format and backlog.sh
  bash $S link I-06 needs I-04 the needs and touches format
  bash $S link I-07 needs I-04 backlog.sh and the start gate
  bash $S move I-04 planned docs/changes/idea-graph
  ```
- **Acceptance criteria**:
  - [ ] The five `add` calls print `I-04` to `I-08` in order.
  - [ ] `bash skills/ideas/check-board.sh docs/BACKLOG.md` exits 0.
  - [ ] `bash $S ready` prints `Ready (3): I-02, I-08, I-04` as its first line, and its Blocked section lists I-05, I-06 and I-07, each `waits for I-04 (Planned)`.
- **Verify**: `bash skills/ideas/backlog.sh ready` → I-05, I-06, I-07 under Blocked, each `waits for I-04 (Planned)`.
- **Don't**:
  - Edit `docs/BACKLOG.md` by hand.
  - Touch any other card.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1 | `bash tests/backlog-check.test.sh`: 16 old cases ok, S1.1 to S1.9 FAIL; red recorded in red.md |
| 2 | T2, T3 | T2: `bash tests/backlog-script.test.sh` shows 17 FAIL from the stub, red recorded; T3: `bash tests/backlog-check.test.sh` → `25 pass, 0 fail` |
| 3 | T4, T5 | `bash tests/backlog-script.test.sh && bash tests/backlog-check.test.sh` → both `0 fail`; T5's greps |
| 4 | T6, T7, T8, T10 | each task's Verify; `bash skills/ideas/check-board.sh docs/BACKLOG.md` exits 0 |
| 5 | T9 | `claude plugin validate .` passes |

## Final verification

- `bash tests/backlog-check.test.sh` → `25 pass, 0 fail`.
- `bash tests/backlog-script.test.sh` → `17 pass, 0 fail`.
- `bash tests/in-words-check.test.sh` → passes (unchanged).
- `claude plugin validate .` and `claude plugin test .` → pass.
- S9.1: `git diff --quiet c940f89 -- tests/fixtures/backlog/s3-*.md` → exit 0. S9.2: `bash skills/ideas/check-board.sh docs/BACKLOG.md` → exit 0.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line). Setup: `/reload-plugins`; then `d=$(mktemp -d) && git -C "$d" init -q && mkdir -p "$d/docs" && cp tests/fixtures/backlog/g-ship.md "$d/docs/BACKLOG.md"`, and open `claude` in `$d`.
  - [ ] S6: cases S6.1 to S6.5 in the scratch repository.
  - [ ] S7: cases S7.1 to S7.3 with the plans from S6.
  - [ ] S8: cases S8.1 to S8.4.

## Closing

1. Final checks: every command of `## Final verification` above, in order.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/idea-graph/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist: the user answers ok on every line.
3. Backlog card: `bash skills/ideas/backlog.sh move I-04 done`; check `awk '/^## /{c=$0} /\*\*I-04\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
4. Set `status: done` in this file.
5. Commit: post the block of `## Commit` for the user (agents never commit in this repository).

## Commit

```bash
git add skills/ideas/backlog.sh skills/ideas/check-board.sh skills/ideas/BACKLOG-FORMAT.md skills/ideas/SKILL.md skills/ideas/BOARD-OPS.md skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md tests/backlog-check.test.sh tests/backlog-script.test.sh tests/fixtures/backlog/g-ship.md tests/fixtures/backlog/g-gate.md tests/fixtures/backlog/g1-02-touches.md tests/fixtures/backlog/g1-03-unknown.md tests/fixtures/backlog/g1-04-self.md tests/fixtures/backlog/g1-05-cycle.md tests/fixtures/backlog/g1-06-no-label.md tests/fixtures/backlog/g1-07-needs-dropped.md tests/fixtures/backlog/g1-08-executing-ideas.md tests/fixtures/backlog/g1-09-touches-no-files.md tests/fixtures/backlog/plans docs/BACKLOG.md README.md docs/wiki/commands.md docs/wiki/README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/idea-graph
git commit -F - <<'EOF'
feat(ideas): a card graph with needs and touches, and an execution gate (v0.18.0)

Several chats on one project could not see what the others were
doing: they edited the same files and found shared prerequisites
late. Cards now carry needs arrows (blocking, labelled, confirmed by
the user) and touches arrows (computed from the plans' file lists at
approval). skills/ideas/backlog.sh writes the board under a lock,
allocates IDs, answers what can start, and gates execution: a plan
runs only when every card it needs is done and no executing plan
touches its files. /grill gives every plan a card and reports its
prerequisites in its first message.
EOF
```
