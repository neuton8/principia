---
status: done
slug: filetree-coexist
created: 2026-11-27
lane: feature
mode: classic
extras: [tree-of-thought]
---

# Plan: Show plan progress in a band above the prompt, so it lives beside filetree

## Context

Claude Code shows one docked pane at a time: every other pane is a tab behind it, and no mod can split the dock. With the filetree plugin docked, principia's plan progress shrinks to one status-row line. principia also opens its progress pane by itself at the first task, which sends filetree to a tab, and `/progress` does nothing when its pane is open behind another tab. The user wants one row per task, with alert markers, while filetree stays docked. principia will draw a compact task band in the `AbovePrompt` slot, which sits in the transcript column beside the dock. Auto-open becomes a setting (off by default), a band row press brings the pane forward on that task's card, and `/progress` brings a hidden pane to the front.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): this assumes no other Claude Code mod already offers a reusable progress band or a cross-plugin pane-sharing convention. Tasks: none.
- A2 [high]: T5 and T6 add `planBand` and `autoOpenProgress` chips to the `/principia` menu's Settings tab (hooks/menu/layout.ts, hooks/menu/index.tsx, tests/menu-layout.test.ts), because every principia setting has a chip there today. Tasks: T5, T6. Instead: the settings live in `/config` only.
- A3 [high]: The new userConfig keys are `planBand` (title "Plan band", `on`/`off`, default `on`) and `autoOpenProgress` (title "Open progress pane on first task", `on`/`off`, default `off`), because they follow the camelCase names already in plugin.json. Tasks: T4, T5, T6. Instead: `progressBand` and `progressAutoOpen`.
- A4: The band's pure logic goes in a new `hooks/progress/band.ts` and its drawing in a new `hooks/progress/band-view.tsx`, registered from `hooks/progress/index.tsx`, because it reads the progress atoms and mirrors model.ts / view.tsx. Tasks: T1, T3, T4. Instead: a new `hooks/band/` module.
- A5: Waiting rows use `·` (not the pane's `○`), the header is `principia · <waveText> · <d>/<n> done · <r> running`, and the row text is `<glyph> <id> <title> <model> <time>[ <marker>]` with single spaces, because S1 and S6 fix these strings. When a row has several alerts, one marker shows, in the order FAILED, BLOCKED, killed, slow, opus. Tasks: T1, T3. Instead: show every marker.
- A6: `/progress` on a pane open behind a tab answers "Plan-progress pane brought to the front.", and a fold-line press sets the card to null. Tasks: T2, T4. Instead: keep the "opened" text; leave the card as it was.
- A7: Bump the version 0.15.0 → 0.16.0 and update the README, docs/wiki/commands.md and the plugin.json description, as every feature commit does. Tasks: T7. Instead: no bump, no docs.

### Files touched

- `hooks/progress/`: band.ts (new: rows, selection, layout), band-view.tsx (new: drawing), index.tsx (band hook, auto-open setting, /progress fix). The band and its wiring.
- `hooks/menu/`: layout.ts, index.tsx. Two setting chips (A2).
- `.claude-plugin/`: plugin.json (two settings, version, description), marketplace.json (version) (A3, A7).
- `tests/`: band.test.tsx (new), progress-pane.test.tsx (S3, S9), menu-layout.test.ts (A2).
- `README.md`, `docs/wiki/commands.md`: the band and the auto-open change (A7).

### Risks

- The `AbovePrompt` render may not run again when principia's pane goes in front or back (pane changes are not atoms), so the band could linger or stay hidden for up to one tick. Mitigation: T4 also redraws on the 1 s tick (the `now` atom already changes while a task runs); S11's manual check watches it.
- The claude-code/testing harness may not mount `AbovePrompt` the way it mounts `Pane` and `PromptHint`. Mitigation: T1 builds its mount helper from the `AbovePrompt` props in the engine types and stops with BLOCKED if `$.ui.mount` refuses the component.
- Riskiest task: T3 Implement the band model, because the row selection (S6) and the width rules (S10) interact, and both must hit exact strings.

## User stories

Validation commands: `claude plugin validate .` and `claude plugin test .` (README.md, Development).
In every case "the plan" is an approved plan with tasks T1..Tn, and "a task agent" is a subagent whose description starts with its task ID (`T3: ...`).

### S1: The band shows the running plan while another pane is in front
Given an approved plan whose first task agent has started, and principia's progress pane not the shown pane (closed, or a tab behind another plugin's pane such as filetree), when the `AbovePrompt` band renders, then it draws a header `principia · wave <w>/<W> · <d>/<n> done · <r> running` and one row per task: state glyph, task ID, title, model, elapsed time.
Validation: automated test in tests/band.test.tsx (mount `AbovePrompt` with the claude-code/testing harness).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 1.1 | plan T1..T3, no task agent yet | band passes (draws nothing of its own) | user | exact |
| 1.2 | plan T1..T3, T1 running 72 s, pane closed | header `wave 1/<W> · 0/3 done · 1 running`; row `<spinner> T1 <title> sonnet 1m12s` | user | exact text |
| 1.3 | same as 1.2, `ui.panes` answers principia-progress with isShown false | same band as 1.2 | user | exact |
| 1.4 | no approved plan, a generic subagent running | band passes | user | exact |
| 1.5 | T1 done, T2 running, T3 waiting | T1 `STATE_GLYPH.done`, T2 the running spinner frame (`spinnerFrame(now)`), T3 `·`, in task order | reference: hooks/progress/model.ts:36, 246 | exact |

### S2: Alerts show on their task's row
Given a task agent in an alert state, when the band renders, then that task's row ends with the alert marker.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 2.1 | T5 failed | row glyph `✗`, marker `✗ FAILED` | reference: STATE_GLYPH / state words in hooks/progress/model.ts:36-50 | exact |
| 2.2 | T2 blocked | marker `⚠ BLOCKED` | reference: hooks/progress/model.ts:36-50 | exact |
| 2.3 | T4 killed | marker `⊘ killed` | reference: hooks/progress/model.ts:36-50 | exact |
| 2.4 | T4 running 11 min, slowAgentMinutes 10 | marker `⚠ slow` | user | exact |
| 2.5 | T4 running 11 min, slowAgentMinutes off | no marker | property | exact |
| 2.6 | T3 respawned on an opus model after a sonnet attempt | marker `↻ opus` | user | exact |

### S3: The progress pane no longer opens by itself
Given the default settings, when the first task agent of a plan spawns, then principia calls no `ui.open`; with `Open progress pane on first task` = on it opens the pane once per plan, as today.
Validation: automated test in tests/progress-pane.test.tsx (the existing "first task spawn opens the pane once" test is rewritten for both settings).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 3.1 | autoOpenProgress unset, spawn `T1: x` | 0 `ui.open` calls | user | exact |
| 3.2 | autoOpenProgress on, spawn `T1: x` then `T2: y` | 1 `ui.open` for principia-progress | user | exact |

### S4: The band steps aside
Given a running plan, when principia's progress pane is the shown pane, or a survey holds the band (`hasSurvey` true), then the band passes and draws nothing of its own.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 4.1 | `ui.panes` answers principia-progress isShown true | band passes | user | exact |
| 4.2 | hasSurvey true | band passes | user | exact |

### S5: The band lasts until the plan is done
Given a plan whose task agents have all ended, some failed, when the plan's status is still `approved`, then the band keeps every row and its markers; when the plan's status becomes `done`, the band passes.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 5.1 | all agents ended, T5 failed, status approved | rows shown, T5 `✗ FAILED` | user | exact |
| 5.2 | same, status done | band passes | user | exact |

### S6: At most 8 rows, alerts never folded
Given a plan with more than 7 tasks, when the band renders, then it is at most 8 rows (header plus 7), and the rows are chosen in this order: alert tasks, running tasks, waiting tasks of the current wave, then one `✓ <k> done` line for done tasks and one `· <k> waiting (wave <w>)` line for later waves; within a group, task-ID order. With 7 tasks or fewer nothing folds.
Validation: automated test of the pure row-selection function in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 6.1 | 6 tasks, any states | 7 rows (header + 6), no fold line | user | exact |
| 6.2 | 12 tasks: T1..T5 done, T6 failed, T7 T8 running, T9 waiting in wave 2, T10..T12 wave 3 | header, `✗ T6`, `● T7`, `● T8`, `· T9`, `✓ 5 done`, `· 3 waiting (wave 3)` | user | exact |
| 6.3 | 10 tasks, 8 of them failed | header + 7 rows, all alert rows, no fold lines; the remaining alerts scroll (the band's tree is taller than 8 rows only by these) | property | rows ≤ 8 unless alerts > 7 |
| 6.4 | any input | count of rows ≤ max(8, 1 + alert tasks) | property | exact |

### S7: Settings turn the band off
Given `Plan band` = off, or `progressPanel` = off, when a plan runs, then the band passes.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 7.1 | planBand off, plan running | band passes; status row still shows the plan | user | exact |
| 7.2 | progressPanel off, planBand on | band passes (no AbovePrompt hook registered) | user | exact |

### S8: A row press opens the pane on that task's card
Given the band showing task T3, when the user presses T3's row, then principia opens principia-progress with `focus: true` and that task's card is open in the pane.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 8.1 | press T3 row | one `ui.open` {id: principia-progress, focus: true}; card atom = T3's card key | user | exact |
| 8.2 | press the `✓ 5 done` fold line | opens the pane with focus, no card | user | exact |

### S9: /progress brings a pane hidden behind a tab to the front
Given the progress pane open but not shown (behind filetree's tab), when the user runs /progress, then principia calls `ui.open` with `focus: true` and does not close it; when it is the shown pane, /progress closes it, as today.
Validation: automated test in tests/progress-pane.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 9.1 | panes: principia-progress isShown false | `ui.open` with focus true, 0 closes | user | exact |
| 9.2 | panes: principia-progress isShown true | 1 close | user | exact |
| 9.3 | panes: empty | `ui.open` (opens), text "Plan-progress pane opened." | user | exact |

### S10: Narrow bands keep the alert
Given a band narrower than a full row, when it renders, then the row drops the model first, then the elapsed time, then cuts the title, and never drops the glyph, the task ID or the alert marker.
Validation: automated test of the row layout in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 10.1 | bodyColumns 80, T4 slow | full row with model and time | user | exact |
| 10.2 | bodyColumns 30, T5 failed, long title | `✗ T5 <cut title>… ✗ FAILED`, no model, no time | user | exact |
| 10.3 | any width ≥ 20 | every row's width ≤ bodyColumns | property | exact |

### S11: Works beside filetree in a real session
Given filetree installed and docked, and an approved plan, when the plan is implemented, then filetree stays the shown pane, the band shows the tasks with live states, and a row press brings the progress pane forward.
Validation: manual: run `claude` in fullscreen with filetree enabled, approve a small plan, say "implement the plan", and check the three points.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What "coexist" means | see one row per task with alerts while filetree stays docked (not just stop the panes fighting) | the user's answer (a) | interview |
| 2 | What must stay visible | one row per task plus alert markers; activity, tokens and wave structure stay in the pane | fits a few lines; filetree already shows where the work happens | interview |
| 3 | Surface | the `AbovePrompt` band (branch A, 39 points against 33 for B and C) | the only surface beside a docked pane that holds several rows | `tree.md` |
| 4 | Auto-open | a setting, default off | the band signals the plan start; auto-open is what pushed filetree away | interview |
| 5 | Visibility | from the first task agent until plan status `done`; hidden while the progress pane is shown or a survey holds the band | no duplicate view; failed rows stay readable | interview |
| 6 | Height | at most 8 rows; alerts, running, current-wave waiting, then fold lines | keeps the transcript usable; alerts are never folded | interview |
| 7 | Settings | `Plan band` on/off; `progressPanel: off` turns everything off | three independent switches | interview |
| 8 | Interaction | a row press opens the pane focused on the task's card; /progress brings a hidden pane forward | links to detail without duplicating it; fixes a bug | interview |
| 9 | New markers | `⚠ slow`, `↻ opus` | match the existing `⚠ BLOCKED` / `✗ FAILED` / `⊘ killed` | interview |

## Out of scope

- Side-by-side panes, because the engine API has no split, side or position for panes.
- Any change to the filetree plugin, or reading its state, because the band must work without it.
- Status-row glyphs (branch B) and transcript status lines (branch C), because branch A was chosen.
- Tokens, live tool calls or wave dependencies in the band, because the pane keeps the detail.
- Showing the band before the first task starts, because it begins with the plan's first task agent.
- A rows-cap setting, because the cap is fixed at 8.

## Tolerances

None: every expected value is an exact string, count or call; the only numbers are elapsed times formatted by `formatDuration` from fixed clock values.

## Conventions

- TypeScript plugin hooks; no package.json. Each file opens with a `/** principia <area>: <role>. - bullets */` header; every exported constant, type and function gets a one-line `/** */` doc. Plain English.
- `hooks/progress/model.ts`, `layout.ts` and the new `band.ts` are pure: no `$`, no timers, inputs never mutated. Engine calls live in `index.tsx` and the `*-view.tsx` files.
- Theme colour keys only (`success`, `warning`, `error`, `subtle`, and the `DOT_COLOR` map in model.ts), never hex.
- Tests use `import { expect, mock, test } from 'claude-code/testing'`. Pure tests are named `band model: …`, harness tests `band: …`. Settings in a test go in the second argument: `test('…', { options: { planBand: 'off' } }, async ($, on) => …)`.
- The engine's type declarations (`AbovePrompt` props, `SiteScroll`, `$.ui.mount`) are in `.claude-plugin/types/claude-code/index.d.ts` once the plugin is loaded (gitignored); if that file is missing, read `~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` (search `AbovePrompt: {` and `export type SiteScroll`).
- Commands, from the repository root: `claude plugin validate .` (manifest, hooks, types) and `claude plugin test .` (all tests; prints `N pass` / `N fail`, exits 1 on a failure).
- Executors never commit.

## Tasks

### T1: Write the band tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/progress/band.ts` (create: stubs only)
  - `tests/band.test.tsx` (create)
  - `tests/progress-pane.test.tsx` (read: copy its `setup`, `spawnInput`, `approvePlan`, `endAgent` helpers and its plan fixture)
  - `hooks/progress/model.ts` (read: `STATE_GLYPH`, `spinnerFrame`, `taskRow`, `TaskRow`, `summarize`, `waveText`, `formatDuration`, `modelLabel`)
- **Instructions**:
  1. Create `hooks/progress/band.ts` with these exports, each body `throw new Error('band: not implemented')` (constants get their real value):
     ```ts
     import type { AgentDot, ParsedPlan } from '../../types'
     import type { Segment } from './layout'

     /** The band's most rows: a header and seven more. */
     export const BAND_MAX_ROWS = 8
     /** The press value of a fold line: open the pane with no card. */
     export const PRESS_PANE = 'pane'
     /** What the band needs to lay itself out. */
     export type BandInput = { plan: ParsedPlan; agents: AgentDot[]; now: number; slowMs: number | null; columns: number }
     /** One band line: `band-header`, `band-task-<id>`, `band-done` or `band-waiting`; `press` is `task:<id>` or PRESS_PANE. */
     export type BandLine = { key: string; segments: Segment[]; press?: string }
     /** True when the band shows: an approved plan (status `approved`) with at least one agent whose taskId is one of the plan's tasks. */
     export function bandVisible(plan: ParsedPlan | null, agents: AgentDot[]): boolean
     /** The band's lines, header first, at most max(BAND_MAX_ROWS, 1 + alert rows). */
     export function layoutBand(input: BandInput): BandLine[]
     /** A line's text: its segments' texts joined by nothing. */
     export function bandText(line: BandLine): string
     ```
     `bandText` may be implemented for real (`line.segments.map(s => s.text).join('')`).
  2. In `tests/band.test.tsx`, write pure tests (`band model: …`) calling `layoutBand`/`bandVisible`/`bandText` with hand-built `ParsedPlan` and `AgentDot` values (read `types/index.d.ts` for their fields). Use `now` = 1_000_000 and set each dot's `startedAt`/`endedAt` so elapsed times are exact. Cover, with the Expected values of the plan's stories verbatim:
     - S1 1.2 and 1.5: header text `principia · wave 1/<W> · 0/3 done · 1 running` (build it from `waveText(summarize(...))` only for the wave part if W is not 1; prefer a 1-wave plan where it is `wave 1/1`), and row texts `<spinnerFrame(now)> T1 <title> sonnet 1m12s`, `✓ T1 …`, `· T3 <title>` (a waiting row is glyph, ID and title only).
     - S2 2.1–2.6: the row of the alerted task ends with ` ✗ FAILED`, ` ⚠ BLOCKED`, ` ⊘ killed`, ` ⚠ slow` (running 11 min, slowMs 600000), no marker (slowMs null), ` ↻ opus` (two attempts, latest model `claude-opus-5-5`).
     - S5 5.1: all dots ended, T5 failed, status `approved`: `bandVisible` true, T5 row ends ` ✗ FAILED`. 5.2: status `done`: `bandVisible` false.
     - S6 6.1: 6 tasks → 7 lines, no `band-done`/`band-waiting` keys. 6.2: 12 tasks, waves `1` = T1..T5, `2` = T6..T9, `3` = T10..T12; T1..T5 done, T6 failed, T7 T8 running, T9 no agent → line keys in order `band-header`, `band-task-T6`, `band-task-T7`, `band-task-T8`, `band-task-T9`, `band-done`, `band-waiting`; `bandText` of the last two: `✓ 5 done`, `· 3 waiting (wave 3)`. 6.3: 10 tasks, 8 failed → 9 lines: header + 8 alert rows, no fold lines. 6.4: for the inputs of 6.1–6.3, `lines.length <= Math.max(8, 1 + alertCount)`.
     - S8 press values: a task line's `press` is `task:<id>`; `band-done` and `band-waiting` have `press` `'pane'`.
     - S10 10.1: columns 80, T4 slow: full row with model and time. 10.2: columns 30, T5 failed, title `Wire the band into register and menu`: `bandText` is `✗ T5 ` + the title cut by `fit` (ends with `…`) + ` ✗ FAILED`, length exactly 30, containing no model and no time. 10.3: for columns 20, 30, 50, 80 every line's `bandText` length ≤ columns.
  3. In the same file, write harness tests (`band: …`) with the claude-code/testing harness. Copy `setup` from tests/progress-pane.test.tsx (keep its `ui.panes` stub driven by `world.panes`, and record `ui.open` arguments in full). Mount the band with
     `$.ui.mount({ plugin: 'principia', surface: 'terminal', component: 'AbovePrompt', props: { hasSurvey, isWorking: true, maxRows: 17, bodyColumns: 80, scroll: <a SiteScroll with offset 0 and bodyRows 16, other fields per the type> }, viewport: { columns: 140, rows: 40 } })`.
     "The band passes" means `await ui.find({ key: 'band-header' })` is undefined. Cover:
     - 1.1 approved plan, no task agent → passes. 1.3 after spawning `T1: …`, `world.panes = [{ id: 'principia-progress', title: 'principia · progress', isShown: false, isFocused: false, isPlaced: true }]` → `band-header` found. 1.4 no plan, one `general-purpose` spawn without a task ID → passes.
     - 4.1 same as 1.3 with `isShown: true` → passes. 4.2 `hasSurvey: true` → passes.
     - 5.2 approve, spawn T1, then write the plan with `status: done` (as the existing tests do for a done plan) → passes.
     - 7.1 `{ options: { planBand: 'off' } }` → passes. 7.2 `{ options: { progressPanel: 'off' } }` → passes.
     - 8.1 press `band-task-T1` → exactly one new `ui.open` whose argument includes `{ id: 'principia-progress', focus: true }`; then mounting the Pane (as progress-pane.test.tsx's `mountPane` does) shows T1's card (`/principia:executor · sonnet · running/`). 8.2 with a fold line present, press `band-done` → one `ui.open` with `focus: true` and no card text in the pane.
  4. If `$.ui.mount` rejects `component: 'AbovePrompt'`, stop and report BLOCKED with the error text.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes.
  - [ ] Every new `band model:` test fails with `band: not implemented` (or an assertion), every new `band:` test fails on an assertion; no import, syntax or collection error; every other existing test still passes.
- **Verify**: `claude plugin test . 2>&1 | grep -E "band|pass|fail"` → the new band tests fail as above; the summary's fail count equals the number of new tests.
- **Don't**:
  - Edit files not listed under Files (tests/progress-pane.test.tsx is read-only here).
  - Implement `layoutBand` or `bandVisible`.
  - Run the code to obtain an expected value; use only the values above.

### T2: Write the auto-open and /progress tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-pane.test.tsx` (modify)
- **Instructions**:
  1. Replace the test `pane: the first task spawn opens the pane once` with two tests:
     - `pane: by default the first task spawn opens nothing` (S3 3.1): approve, spawn T1 → `world.opens` is `[]`.
     - `pane: autoOpenProgress on opens the pane once` with `{ options: { autoOpenProgress: 'on' } }` (S3 3.2): approve, spawn T1 then T2 → `world.opens` equals `[{ id: PANE_ID, title: PANE_TITLE, columns: 56 }]`.
  2. Find every other test in the file that relies on the auto-open (search `world.opens` and `autoOpened`); give it `{ options: { autoOpenProgress: 'on' } }` (merged with any options it already has) so its meaning is unchanged.
  3. Add three /progress tests (S9), running the command as the existing /progress tests do:
     - 9.1 `world.panes = [{ id: PANE_ID, title: PANE_TITLE, isShown: false, isFocused: false, isPlaced: true }]` → one `ui.open` with argument `{ id: PANE_ID, title: PANE_TITLE, columns: 56, focus: true }`, no `ui.close`, reply text `Plan-progress pane brought to the front.`
     - 9.2 same with `isShown: true` → one `ui.close`, no open.
     - 9.3 `world.panes = []` → one `ui.open` with `{ id: PANE_ID, title: PANE_TITLE, columns: 56 }`, reply `Plan-progress pane opened.`
- **Acceptance criteria**:
  - [ ] Tests 3.1 and 9.1 fail on an assertion; 3.2, 9.2 and 9.3 may pass (today's behaviour); all other tests still pass.
- **Verify**: `claude plugin test . 2>&1 | grep -E "pane:|pass|fail"` → exactly the 3.1 and 9.1 tests fail, on assertions.
- **Don't**:
  - Edit files not listed under Files.
  - Change any hook code.
  - Delete a test other than the one replaced in step 1.

### T3: Implement the band model (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/progress/band.ts` (modify: replace the stubs)
  - `hooks/progress/model.ts` (read)
  - `hooks/progress/layout.ts` (read: `fit`, `Segment`)
- **Instructions**:
  1. `bandVisible(plan, agents)`: `plan !== null && plan.status === 'approved' && agents.some(a => a.taskId !== undefined && plan.tasks.some(t => t.id === a.taskId))`.
  2. Rows: for each plan task, `taskRow(task, agents, now, inferredDone(plan, agents).has(task.id))`. Glyph: `spinnerFrame(now)` when running; `·` when pending; else `STATE_GLYPH[state]`; colour `DOT_COLOR[state]`.
  3. Marker, one per row, first that applies: failed `✗ FAILED`, blocked `⚠ BLOCKED`, killed `⊘ killed`, running with `slowMs !== null && now - latest.startedAt >= slowMs` → `⚠ slow`, `row.attempts > 1 && modelLabel(row.model) === 'opus'` → `↻ opus`. A row with a marker is an alert row. Marker colour: `error` for FAILED/killed, `warning` otherwise.
  4. Row text: `<glyph> <id> <title> <model> <time>` + (marker ? ` <marker>` : ''), with `time = formatDuration(row.elapsedMs)`. A pending row is `· <id> <title>` only. Fit to `columns`: if too long, drop model; still too long, drop time; still too long, cut the title with `fit(title, room)` so the whole line is exactly `columns`. Never drop the glyph, the ID or the marker.
  5. Header: `principia · ${waveText(s)} · ${s.tasksDone}/${s.tasksTotal} done · ${s.running} running` with `s = summarize(plan, agents, now)`, cut with `fit` to `columns`. Key `band-header`, no press.
  6. Selection: with ≤ 7 plan tasks, every task row in plan order. Otherwise: candidates = alert rows, then running rows, then pending rows of the current wave (`plan.waves[s.waveIndex - 1]`), each group in plan order. Done non-alert tasks fold into `✓ <k> done` (key `band-done`); non-alert tasks neither done nor candidates fold into `· <k> waiting (wave <label>)` (key `band-waiting`, label = the earliest such task's wave label). Budget = `max(BAND_MAX_ROWS - 1, alertCount)` lines after the header. If candidates + fold lines exceed it, move non-alert candidates from the end into the waiting fold (recomputing its count and label) until it fits; if only alerts and fold lines remain and it still exceeds, drop the waiting line, then the done line. Fold lines carry `press: PRESS_PANE`; task lines `press: \`task:<id>\``, key `band-task-<id>`.
- **Acceptance criteria**:
  - [ ] Every `band model:` test in tests/band.test.tsx passes.
- **Verify**: `claude plugin test . 2>&1 | grep -E "band model|pass|fail"` → every `band model:` test passes.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate tests/band.test.tsx written by T1, with any tool, Bash included.
  - Import `$` or any engine API into band.ts.

### T4: Wire the band, the auto-open setting and the /progress fix (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2, T3
- **Files**:
  - `hooks/progress/band-view.tsx` (create)
  - `hooks/progress/index.tsx` (modify)
  - `.claude-plugin/plugin.json` (modify: userConfig only)
  - `hooks/progress/view.tsx` (read: the drawing pattern)
- **Instructions**:
  1. `band-view.tsx`: `export function renderBand($: EngineInterface, e: RenderInput<'AbovePrompt'>, lines: BandLine[], onPress: (press: string) => unknown)`, drawn like `renderPane` in view.tsx: a column `Box`; a line with `press` is a `<Button key={line.key} plain onPress={() => onPress(line.press)}>` holding its segments as `Text`; others a row `Box` keyed `line.key`.
  2. In `plugin.json` `userConfig`, add after `progressPanel`:
     `"planBand": { "type": "string", "title": "Plan band", "description": "While an approved plan runs, draw one row per task with its alerts above the prompt, beside any docked pane. Hidden while the progress pane is in front. 'off' never draws it.", "default": "on", "options": ["on", "off"] }`
     and `"autoOpenProgress": { "type": "string", "title": "Open progress pane on first task", "description": "on: the progress pane opens by itself when the first task of an approved plan is dispatched. off: it opens only with /progress, the menu or a band row.", "default": "off", "options": ["on", "off"] }`.
  3. In `index.tsx` `registerProgress`:
     - Auto-open: in the `agent.spawn` hook, open the pane only when `options.autoOpenProgress === 'on'` (keep the `autoOpened` guard).
     - /progress: `const mine = (await $.ui.panes()).find(p => p.id === PANE_ID)`; shown → close as today; open but not shown → `$.ui.open({ id: PANE_ID, title: PANE_TITLE, columns: PANE_COLUMNS, focus: true })` and reply `{ text: 'Plan-progress pane brought to the front.' }`; not open → open as today.
     - Band, only when `options.planBand !== 'off'` (and, like everything here, not when progressPanel is 'off'): `on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => …)` that returns `next(e)` when `e.props.hasSurvey`, when `!bandVisible(plan, agents)`, or when principia's pane `isShown`; otherwise `renderBand($, e, layoutBand({ plan, agents, now: Math.max(nowAtom, await $.clock.now()), slowMs: ctx.slowMs, columns: e.props.bodyColumns }), press => onBandPress($, press))`. End with `.catch(($, e, next) => next(e))`.
     - `onBandPress($, press)`: `await update($, card, () => (press.startsWith('task:') ? press : null))`, then `await $.ui.open({ id: PANE_ID, title: PANE_TITLE, columns: PANE_COLUMNS, focus: true })`.
     - Update the file's header comment for the band, the setting and the /progress behaviour.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes.
  - [ ] Every test in tests/band.test.tsx and tests/progress-pane.test.tsx passes, and the full suite has 0 failures.
- **Verify**: `claude plugin validate . && claude plugin test .` → validate ok; `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate tests/band.test.tsx (T1) or tests/progress-pane.test.tsx (T2), with any tool, Bash included.
  - Change the plugin.json version or description (T7 does).
  - Touch hooks/menu or hooks/statusline.

### T5: Write the menu settings chip tests (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/menu-layout.test.ts` (modify)
  - `hooks/menu/layout.ts` (modify: the `MenuSettings` type only)
- **Instructions**:
  1. In `layout.ts`, extend `MenuSettings` to `{ executorModel: string; progressPanel: string; planBand: string; autoOpenProgress: string; slowAgentMinutes: string; statusLine: string }`. Change nothing else.
  2. In `menu-layout.test.ts`, add `planBand: 'on', autoOpenProgress: 'off'` to the `settings` object of `BASE`, then add a test `menu layout: band and auto-open chips set their config keys` asserting, in the same way as the existing `slow-off` assertion (`chip(l, 'slow-off')?.action`), that `chip(l, 'band-off')?.action` equals `{ kind: 'config', key: 'principia.planBand', value: 'off' }` and `chip(l, 'autoopen-on')?.action` equals `{ kind: 'config', key: 'principia.autoOpenProgress', value: 'on' }`. Lay the menu out on the Settings tab the way the existing slow-off test does.
- **Acceptance criteria**:
  - [ ] The new test fails on its assertion (the chips are undefined); `claude plugin validate .` passes; other tests pass.
- **Verify**: `claude plugin test . 2>&1 | grep -E "menu layout|pass|fail"` → only the new test fails.
- **Don't**:
  - Edit files not listed under Files.
  - Add the chips to the layout.

### T6: Add the two settings chips to the menu (green)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T5
- **Files**:
  - `hooks/menu/layout.ts` (modify)
  - `hooks/menu/index.tsx` (modify)
- **Instructions**:
  1. In the settings card list of `layout.ts` (the entries with `field: 'progressPanel'` and `field: 'slowAgentMinutes'`), add after the `progressPanel` entry:
     `{ title: 'Plan band', field: 'planBand', values: ['on', 'off'], cardKey: 'card-band', key: 'band' },`
     `{ title: 'Open progress pane on first task', field: 'autoOpenProgress', values: ['on', 'off'], cardKey: 'card-autoopen', key: 'autoopen' },`
  2. In `index.tsx`, where settings are read with `setting(options.progressPanel, 'on')`, add `planBand: setting(options.planBand, 'on')` and `autoOpenProgress: setting(options.autoOpenProgress, 'off')` in every object that lists the settings.
- **Acceptance criteria**:
  - [ ] All menu tests pass; full suite 0 failures; validate passes.
- **Verify**: `claude plugin validate . && claude plugin test .` → `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit tests/menu-layout.test.ts (T5), with any tool, Bash included.

### T7: Docs and version 0.16.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T4, T6
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `.claude-plugin/plugin.json` (modify: version and description)
  - `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Version `0.15.0` → `0.16.0` in plugin.json and marketplace.json.
  2. plugin.json description: after the sentence that starts `A live plan-progress pane (/progress)`, add: `While a plan runs, a band above the prompt shows one row per task with its alerts, beside any docked pane such as a file tree.`
  3. README.md, the `/progress` row of the commands table: replace `Opens by itself when an approved plan starts.` with `While a plan runs, a band above the prompt shows one row per task with its alerts, so another docked pane (such as filetree) can stay in front; press a band row to open its card.`
  4. docs/wiki/commands.md, `## /progress`: replace the sentence `It opens by itself when the first task of an approved plan is dispatched (from 144 terminal columns; at any width with \`/progress\`).` with `It opens with \`/progress\`, the menu or a press on a band row; \`autoOpenProgress: on\` opens it when the first task of an approved plan is dispatched. \`/progress\` on a pane open behind another tab brings it to the front.` Then add a bullet: `- **Plan band.** While an approved plan runs and the pane is not in front, a band above the prompt shows the plan header and one row per task (glyph, ID, title, model, time) with \`✗ FAILED\`, \`⚠ BLOCKED\`, \`⊘ killed\`, \`⚠ slow\` or \`↻ opus\`. At most 8 rows: alerts first, then running and waiting tasks; done tasks and later waves fold into one line each. \`planBand: off\` hides it.` In `## /principia`, Settings tab line, add `planBand` and `autoOpenProgress` to the chip list; in the maintenance table add rows for both keys.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.16.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 each; `grep -c "Opens by itself" README.md` → 0; `grep -c "Plan band" docs/wiki/commands.md` → ≥ 1.
- **Verify**: `claude plugin validate .` → ok, then the greps above.
- **Don't**:
  - Edit files not listed under Files.
  - Touch userConfig in plugin.json.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T5 | each red is valid (assertion or `not implemented`, no import/collection error) and recorded in red.md with the sha256 of tests/band.test.tsx, tests/progress-pane.test.tsx, tests/menu-layout.test.ts |
| 2 | T3, T6 | `band model:` tests pass; menu tests pass |
| 3 | T4 | `claude plugin validate . && claude plugin test .` → 0 fail |
| 4 | T7 | validate passes; T7 greps match |

## Final verification

- `claude plugin validate .` → ok.
- `claude plugin test .` → 0 fail. This covers S1–S10 (tests/band.test.tsx, tests/progress-pane.test.tsx).
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] (deferred: the user runs it after the commit) S11: run `claude` in fullscreen with filetree enabled and principia reloaded (`/reload-plugins`), approve a small plan, say "implement the plan": filetree stays the shown pane, the band shows the tasks with live states, and a press on a band row brings the progress pane forward on that task's card.

## Closing

1. Run the Final verification commands; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/filetree-coexist/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist: the user answers ok on every line.
3. Set `status: done` in this file.
4. Post the `## Commit` block for the user to run (no Claude attribution trailers).

## Commit

```bash
git add hooks/progress/band.ts hooks/progress/band-view.tsx hooks/progress/index.tsx hooks/menu/layout.ts hooks/menu/index.tsx tests/band.test.tsx tests/progress-pane.test.tsx tests/menu-layout.test.ts .claude-plugin/plugin.json .claude-plugin/marketplace.json README.md docs/wiki/commands.md docs/changes/filetree-coexist
git commit -F - <<'EOF'
feat(progress): a task band above the prompt, beside any docked pane (v0.16.0)

Claude Code shows one docked pane at a time, so with a file tree docked
the plan progress shrank to one status line. A band in the AbovePrompt
slot now shows one row per task with its alerts while another pane stays
in front. The progress pane no longer opens by itself (autoOpenProgress),
a band row opens it on that task's card, and /progress brings a pane
hidden behind a tab to the front.
EOF
```
