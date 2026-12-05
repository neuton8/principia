---
status: done
slug: progress-band-only
created: 2026-11-28
lane: feature
mode: classic
extras: [tree-of-thought]
---

# Plan: The plan band is the only progress view; the progress pane goes

## Context

principia shows plan progress in two places: the docked `principia-progress` pane (opened by `/progress`, by a band row press and by the `/principia` menu) and the band above the prompt added in v0.16.0. The user wants only the band, so the dock stays free for other panes such as filetree. The pane is deleted. The band becomes at most 8 lines: a fixed header with the scroll position and a 7-line window, which principia scrolls itself, over every task. Alerts come first, and each task carries a `└` sub-line with its current tool call or its FAILED/BLOCKED reason. A row press opens the agent's transcript, `/progress` hides or shows the band, and the menu and settings follow (`autoOpenProgress` removed, `progressPanel` retitled "Plan progress"). While the band shows, the status row leaves out its plan text, which the band header already carries.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): this assumes no Claude Code mod convention for scrollable `AbovePrompt` rows beyond the engine's `ui.scroll` hook documented in its type declarations. Tasks: none.
- A2 [high]: T2 deletes tests/progress-pane.test.tsx and tests/progress-layout.test.ts, and moves the tests whose behaviour survives (session start, status line, toasts once, progressPanel off, plan status on disk) into a new tests/progress-hooks.test.tsx, because both files test the pane being deleted. Tasks: T2. Instead: keep progress-pane.test.tsx and strip only its pane tests.
- A3 [high]: hooks/progress/layout.ts keeps its name and is cut down to `fit` and `Segment` (used by the band, menu, status line and tests), instead of moving them to a new shared module, because no import anywhere has to change. Tasks: T6. Instead: move them to a new hooks/text.ts and update every import.
- A4 [high]: T7 edits skills/grill/SKILL.md ("the progress pane shows them during execution") and skills/grill/PLAN-FORMAT.md ("the progress pane would read it as a task") to say "the plan band", because those lines would name a view that no longer exists. Tasks: T7. Instead: leave the skills untouched.
- A5: The pane-only helpers in hooks/progress/model.ts (`needsYou`, `agentRow`, `bar`, `STATE_WORD`, `formatTokens`), the token recording in `turn.complete` and `ParsedPlan.autoOpened` stay, unused, because removing them churns tests/progress-model.test.ts and progress-plan.test.ts for no visible change. Tasks: T6. Instead: delete them and their tests.
- A6: The band's state lives in three new atoms declared only in hooks/progress/index.tsx: `bandHidden` (the active plan's path while hidden, else null), `bandOffset` (the window's first list line) and `bandAlerts` (alert keys at the last refresh); the `card` atom is removed. Tasks: T6. Instead: one combined atom.
- A7: `/progress` keeps its name with the description "Show or hide principia's plan band"; a band row press calls `$.ui.view({ agentId })`. Tasks: T2, T6. Instead: none.
- A9: The status row cannot see a band the person collapsed by hand (ctrl+x ctrl+a), because `isCollapsed` is read only inside the band's render hook, which must not write state; the plan text stays out of the row until the band is expanded or hidden with `/progress`. Tasks: T9. Instead: none.
- A8: Bump the version 0.16.1 → 0.17.0 and update README.md, docs/wiki/commands.md, docs/wiki/concepts.md and the plugin.json description and keywords, as every feature commit does. Tasks: T7. Instead: no bump, no docs.

### Files touched

- `hooks/progress/`: band.ts (window, list, sub-lines, scroll and snap helpers), index.tsx (no pane; /progress switch; scroll hook; press to transcript; leftover-pane close), view.tsx (deleted), layout.ts (cut to fit and Segment) (A3).
- `hooks/menu/`: layout.ts, index.tsx, open.ts, view.tsx (button label, setting cards, stale comments).
- `hooks/register.tsx`, `types/index.d.ts`, `hooks/shapes.ts`: doc line; new atoms, no `card`; `bandHidden` shared with the status row (A6).
- `hooks/statusline/index.tsx`: no plan text while the band shows (S10).
- `.claude-plugin/`: plugin.json (userConfig, version, description, keywords), marketplace.json (version) (A8).
- `tests/`: band.test.tsx (rewritten), progress-hooks.test.tsx (new), progress-pane.test.tsx and progress-layout.test.ts (deleted) (A2), menu-layout.test.ts, menu.test.tsx, statusline.test.tsx.
- `README.md`, `docs/wiki/commands.md`, `docs/wiki/concepts.md` (A8); `skills/grill/SKILL.md`, `skills/grill/PLAN-FORMAT.md` (A4).

### Risks

- The engine may route the wheel over the band to principia's `ui.scroll` hook only when its tree is taller than `maxRows`; the type docs say it fires "at its edges too", but that is untested here. Mitigation: T1's harness test raises `ui.scroll` on a band shorter than `maxRows`; S9's manual check covers the real terminal; if it fails, fall back to branch B (inline tail, tree.md).
- A `principia-progress` pane restored after the upgrade has no render hook and may show empty. Mitigation: S1 closes it once at session start.
- Riskiest task: T6 Rewire the progress hooks, because it deletes the pane, adds three atoms, the scroll hook and the snap rule in one file that every other hook depends on.

## User stories

Validation commands: `claude plugin validate .` and `claude plugin test .` (README.md, Development).
"The plan" is an approved plan with tasks T1..Tn; "a task agent" is a subagent whose description starts with its task ID (`T3: ...`). "The band" is principia's `AbovePrompt` row. A band "passes" when its hook calls `next(e)` and draws nothing of its own. Sub-line texts are compared after trimming leading spaces.

### S1: The progress pane is gone
Given any settings, when a session starts, a task agent spawns, `/progress` runs or a band row is pressed, then principia never opens `principia-progress` and registers no `ui.render` hook for a `Pane` with that id; a `principia-progress` pane the engine still lists at session start is closed once.
Validation: automated test in tests/progress-hooks.test.tsx (claude-code/testing harness).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 1.1 | spawn `T1: x`, then `T2: y` | 0 `ui.open` calls | user | exact |
| 1.2 | `/progress` with an active plan | 0 `ui.open` calls | user | exact |
| 1.3 | `ui.panes` lists `principia-progress` at session start | 1 `ui.close({ id: 'principia-progress' })` | user | exact |
| 1.4 | `ui.panes` does not list it | 0 `ui.close` calls | property | exact |

### S2: At most 8 lines: a fixed header and a 7-line window
Given the plan with at least one task agent, when the band renders, then it draws the header `principia · <waveText> · <d>/<n> done · <r> running`, followed by ` · ↕ <a>–<b>/<N>` only when the list has more than 7 lines, and then at most 7 list lines.
Validation: automated test in tests/band.test.tsx (pure layout and the mounted `AbovePrompt`).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 2.1 | T1..T3, T1 running with no tool call, T2 T3 waiting | header with no `↕`; 3 list lines | user | exact |
| 2.2 | the S3.1 plan (12 list lines), offset 0 | header ends ` · ↕ 1–7/12`; 7 list lines, the first 7 of S3.1 | user | exact |
| 2.3 | any plan and offset | lines drawn ≤ 8 | property | exact |
| 2.4 | 10 tasks, 8 of them FAILED with a reason | 8 lines; the other alerts reachable by scrolling | property | exact |
| 2.5 | `planBand` off | band passes | reference: filetree-coexist S7 | exact |
| 2.6 | `progressPanel` off | band passes, no `AbovePrompt` hook registered | reference: filetree-coexist S7 | exact |
| 2.7 | no task agent yet, or plan status `done` | band passes | reference: hooks/progress/band.ts bandVisible | exact |

### S3: The list order and its sub-lines
Given the plan, when the band builds its list, then the tasks come in groups (alert tasks, running tasks, waiting tasks of the current wave, waiting tasks of later waves, done tasks), each group in task-ID order, with no fold lines; under a task with an unfinished tool call comes the sub-line `└ <tool> <summary>`; under a FAILED or BLOCKED task with a reason comes `└ <reason>`; waiting and done tasks get none.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 3.1 | T1..T3 done; T6 FAILED, reason `verify: 2 tests failing in tests/band.test.tsx`; T5 running 11 min with Bash `claude plugin test .` unfinished, slowAgentMinutes 10; T4 running with Edit `/x/hooks/progress/band.ts` unfinished; T7 waiting in wave 2; T8 T9 in wave 3 | list: `T6`, `└ verify: 2 tests failing in tests/band.test.tsx`, `T5`, `└ Bash claude plugin test .`, `T4`, `└ Edit band.ts`, `T7`, `T8`, `T9`, `T1`, `T2`, `T3` (12 lines) | user; sub-line text reference: hooks/progress/layout.ts rowLines, model.ts activitySummary | exact |
| 3.2 | T4 running, its last tool call finished | no sub-line under T4 | user | exact |
| 3.3 | T4 BLOCKED, no reason | no sub-line under T4 | property | exact |
| 3.4 | T2 done | row glyph `STATE_GLYPH.done`, no sub-line, no `✓ k done` fold line anywhere | user | exact |
| 3.5 | alert markers | same markers and precedence as today (FAILED, BLOCKED, killed, slow, opus) | reference: band.ts alert markers | exact |

### S4: The wheel and the scroll keys move the window
Given a list longer than 7 lines, when the person scrolls the band (`ui.scroll` with `by`), then principia moves its own offset to `clamp(offset + by, 0, N − 7)`, redraws, and does not call `next`; a list of 7 lines or fewer stays at offset 0.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 4.1 | 12 lines, offset 0, by +3 | offset 3; header `↕ 4–10/12` | analytic | exact |
| 4.2 | 12 lines, offset 4, by +5 | offset 5; header `↕ 6–12/12` | analytic | exact |
| 4.3 | 12 lines, offset 0, by −1 | offset 0 | analytic | exact |
| 4.4 | 5 lines, by +1 | offset 0; no `↕` | analytic | exact |
| 4.5 | the list shrinks from 12 to 9 lines at offset 5 | offset 2 (clamped to N − 7) | analytic | exact |

### S5: A new alert snaps the window to the top
Given the window scrolled away from the top, when a task gains an alert it did not have at the last render (FAILED, BLOCKED, killed, slow, opus), then the offset becomes 0; any other change keeps the offset.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 5.1 | offset 4, T8 becomes FAILED | offset 0 | user | exact |
| 5.2 | offset 4, T4 becomes done | offset 4 (clamped as in 4.5 if the list shrank) | user | exact |
| 5.3 | offset 4, T6 already FAILED, no new alert | offset 4 | property | exact |

### S6: A row press opens that agent's transcript
Given a task row with an agent, when the person presses it, then principia calls `$.ui.view({ agentId })` with the task's latest attempt; sub-lines and rows of tasks with no agent are not buttons.
Validation: automated test in tests/band.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 6.1 | press T4 (agent `a4`) | `ui.view({ agentId: 'a4' })` once; no `ui.open` | user | exact |
| 6.2 | press T3, retried: `a3` failed, then `a3b` on opus | `ui.view({ agentId: 'a3b' })` | user | exact |
| 6.3 | T7 waiting, no agent | T7's line has no Button | property | exact |

### S7: /progress hides or shows the band
Given the plan running, when `/progress` runs, then the band switches between hidden (passes) and shown; the hidden state lasts until another plan file becomes the active plan; an alert does not show it again.
Validation: automated test in tests/progress-hooks.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 7.1 | band shown, `/progress` | band passes; reply `Plan band hidden.` | user | exact |
| 7.2 | band hidden, `/progress` | band drawn; reply `Plan band shown.` | user | exact |
| 7.3 | band hidden, a different plan file becomes active | band drawn | user | exact |
| 7.4 | band hidden, T6 becomes FAILED | band passes; the FAILED toast fires once | user | exact |
| 7.5 | no active plan, `/progress` | reply `No active plan.`; nothing else changes | user | exact |
| 7.6 | `planBand` off, `/progress` | reply `The plan band is off (see /principia, Settings).` | user | exact |

### S8: Menu and settings follow the band
Given the `/principia` menu, when it draws, then the Progress tab's button reads `Show or hide the plan band` and runs `/progress`; the Settings tab has no "Open progress pane on first task" card and titles the `progressPanel` card "Plan progress"; plugin.json has no `autoOpenProgress` and titles `progressPanel` "Plan progress".
Validation: automated tests in tests/menu-layout.test.ts and tests/menu.test.tsx; 8.3 by the grep of Final verification (the plugin-test sandbox reads no repo files).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 8.1 | Progress tab | button label `Show or hide the plan band`; action `{ kind: 'progress' }` | user | exact |
| 8.2 | Settings tab | card titles: Executor model, Plan progress, Plan band, Slow-agent toast (minutes), Status line and menu tab | user | exact |
| 8.3 | plugin.json userConfig | no `autoOpenProgress`; `progressPanel.title` = `Plan progress` | user | exact |

### S9: The band in a real session
Given filetree docked and a plan of 9 or more tasks dispatched, when the tasks run, then the band holds at most 8 lines, the wheel over it scrolls the list, a row press opens the agent's transcript, `/progress` hides and shows it, and no principia pane or tab appears.
Validation: manual: run a small 9-task plan in a session with filetree docked and check each point.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 9.1 | the run above | every point of S9 holds | user | manual |

### S10: The status row leaves the plan to the band
Given the plan with a task agent, when the status row draws, then it shows no plan text while the band shows, and the plan text as today when the band is hidden by `/progress`, when `planBand` is off, or before any task agent spawns.
Validation: automated test in tests/statusline.test.tsx.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| 10.1 | approved plan, `T1: …` spawned and running | the row's text contains no `running` and no `done` | user | exact |
| 10.2 | same, then `/progress` (band hidden) | the row's text contains `1 running` | user | exact |
| 10.3 | `planBand` off, approved plan, T1 running | the row's text contains `1 running` | user | exact |
| 10.4 | approved plan, no task agent yet | the row's plan text is `planText(plan, [], now)`, as today | reference: hooks/statusline/model.ts planText | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What stays from the pane | each task's current tool call or FAILED/BLOCKED reason, and a way to its transcript; the card, tokens, Other/no-plan agents and the finished plan go | the "why is it stuck" detail fits a line; the transcript already holds the rest | interview |
| 2 | What `/progress` does | hides or shows principia's band; hidden lasts until another plan becomes active | the engine has no API to collapse the band; ctrl+x ctrl+a collapses every plugin's row | interview |
| 3 | Settings | remove `autoOpenProgress`; keep the `progressPanel` key, retitled "Plan progress"; keep `planBand` | renaming a key silently drops a saved value; no key has ever been renamed here | interview |
| 4 | Menu Progress tab | keep it; its button becomes "Show or hide the plan band" and runs `/progress` | a clickable route to the switch, nothing new to build | interview |
| 5 | Alert while hidden | does not show the band again | the toasts and status row already signal it; the switch keeps its meaning | interview |
| 8 | Order inside the alert group | by marker (FAILED, BLOCKED, killed, slow, opus), then task order | case S3.1 expects T6 FAILED before T5 slow; the "task-ID order" wording in S3 holds for the other groups | T4, during execution |
| 7 | Status row beside the band | no plan text while the band shows | the band header carries the same text one line higher; added after a screenshot showed it twice | user, during execution |
| 6 | Band layout | hybrid A+C: 8 lines max, fixed header with `↕ a–b/N`, a 7-line window scrolled by principia over the full ordered list with sub-lines, snap to top on a new alert | every task and full reasons within 8 lines; chosen after mockups | `tree.md`, prototypes/d-hybrid-scroll.png |

## Out of scope

- The task card (last 5 tool calls, tokens, earlier attempts) and token totals, because the transcript a press opens holds them.
- The "Other" non-task subagents and the no-plan "Agents" view, because the band shows plan tasks only.
- Showing a finished (`status: done`) plan, because the band ends with the plan.
- Sub-lines for waiting tasks, because principia has no data for them.
- Any programmatic collapse of the engine's band, because no API exists.
- Renaming the `progressPanel` key, because a saved value would be dropped.
- Showing a hidden band again on an alert, because the switch would stop meaning what the user set.
- Changes to the toasts, and to the status row beyond S10.

## Tolerances

None: every expected value is an exact string, count, offset or call; elapsed times come from fixed clock values through `formatDuration`.

## Conventions

- Repo root: the repository root. Run every command from there.
- TypeScript plugin hooks; no package.json, no linter. Each file opens with a `/** principia <area>: <role>. - bullets */` header; every exported constant, type and function has a one-line `/** */` doc. Plain English.
- `hooks/progress/model.ts`, `layout.ts` and `band.ts` are pure: no `$`, no timers, inputs never mutated. Engine calls live in `index.tsx` and the `*-view.tsx` files. A `ui.render` hook only reads state; presses, scrolls and other hooks write it.
- Theme colour keys only (`success`, `warning`, `error`, `subtle`, and `DOT_COLOR` in model.ts), never hex.
- An atom is declared with `atom({ plugin: 'principia', key } as const, initial, { shape: '<key>-<n>' })`; a key declared in two modules takes its tag from `hooks/shapes.ts`. Every key is listed in `PluginState` in `types/index.d.ts`.
- Tests use `import { expect, mock, test } from 'claude-code/testing'`. Pure tests are named `band model: …`, harness tests `band: …` or `progress: …`. Settings go in the second argument: `test('…', { options: { planBand: 'off' } }, async ($, on) => …)`. The harness raises any engine event as a call on `$` (`$.session.start`, `$.tool.call`, `$.ui.scroll`, `$.command.run`); stub engine answers with `on('<event>', …)` in the test's `setup`, as tests/band.test.tsx does for `ui.view` and `ui.panes`.
- Engine type declarations (`AbovePrompt` props, `UiScrollInput`, `$.ui.view`, `$.ui.mount`): `.claude-plugin/types/claude-code/index.d.ts` once `claude plugin validate .` has generated it; otherwise read `.claude/worktrees/tot-idea-backlog-e/.claude-plugin/types/claude-code/index.d.ts` (search `AbovePrompt: {`, `'ui.scroll': UiScrollInput`, `export type UiScrollInput`).
- Commands: `claude plugin validate .` (manifest, hooks, types) and `claude plugin test .` (all tests; prints `N pass` / `N fail`, exits 1 on a failure).
- Executors never commit.

## Tasks

### T1: Write the band tests for the window, the list and the scroll (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/progress/band.ts` (modify: new exports as stubs; keep the current code until T4)
  - `tests/band.test.tsx` (modify: rewrite)
  - `hooks/progress/model.ts` (read: `TaskRow`, `taskRow`, `STATE_GLYPH`, `spinnerFrame`, `summarize`, `waveText`, `formatDuration`)
  - `types/index.d.ts` (read: `AgentDot`, `ToolActivity`, `ParsedPlan`)
- **Instructions**:
  1. In `band.ts`, change `BandInput` to `{ plan: ParsedPlan; agents: AgentDot[]; now: number; slowMs: number | null; columns: number; offset: number }` and add these exports, bodies `throw new Error('band: not implemented')` (constants get their real value). Update the existing `layoutBand` doc to "header plus a window of BAND_WINDOW list lines from offset" but leave its old body; it must still compile with the new `offset` field.
     ```ts
     /** List lines shown below the header. */
     export const BAND_WINDOW = 7
     /** Every list line in band order: alerts, running, waiting this wave, other waiting, done; a task line may be followed by its sub-line. Keys: band-task-<id>, band-sub-<id>. A task line with an agent has press 'agent:<agentId of its latest attempt>'. */
     export function bandList(input: BandInput): BandLine[]
     /** The offset kept within [0, max(0, length - BAND_WINDOW)]. */
     export function clampOffset(offset: number, length: number): number
     /** One key per alert row, '<taskId>:<marker text>', in band order. */
     export function alertKeys(input: BandInput): string[]
     /** 0 when next holds a key prev lacks, else offset. */
     export function snapOffset(prev: string[], next: string[], offset: number): number
     ```
  2. Rewrite the pure tests (`band model: …`) in `tests/band.test.tsx`, keeping its `mkPlan`, `mkDot`, `ended`, `input` helpers (give `input` a default `offset: 0`). Delete the tests about fold lines, `PRESS_PANE`, "alerts are never folded, even past seven" and "at most max(8, 1 + alert tasks)". Keep the header, row-text, marker, `bandVisible` and width tests that still hold. Copy these cases verbatim (the plan's stories S2–S6; a sub-line's text is compared after `.trimStart()`):
     - S2 2.1: T1..T3, T1 running with no activity → `layoutBand` returns 4 lines; header text contains no `↕`.
     - S3 3.1 (build it as a helper `nine()`): 9 tasks, waves `1` = T1..T3, `2` = T4..T7, `3` = T8, T9; T1..T3 ended done; T6 failed with `reason: 'verify: 2 tests failing in tests/band.test.tsx'`; T5 running, started 11 min before NOW, `activity: [{ toolUseId: 'u5', tool: 'Bash', summary: 'claude plugin test .', isDone: false, isError: false }]`, slowMs 600000; T4 running with `activity: [{ toolUseId: 'u4', tool: 'Edit', summary: 'band.ts', isDone: false, isError: false }]`; T7, T8, T9 no agent. `bandList` keys in order: `band-task-T6`, `band-sub-T6`, `band-task-T5`, `band-sub-T5`, `band-task-T4`, `band-sub-T4`, `band-task-T7`, `band-task-T8`, `band-task-T9`, `band-task-T1`, `band-task-T2`, `band-task-T3`; sub-line texts (trimmed) `└ verify: 2 tests failing in tests/band.test.tsx`, `└ Bash claude plugin test .`, `└ Edit band.ts`; no key starting `band-done` or `band-waiting`.
     - S2 2.2: `layoutBand(nine(), offset 0)` → 8 lines; header text ends ` · ↕ 1–7/12` (en dash U+2013, arrow U+2195); lines 2–8 have the first 7 keys of 3.1.
     - S2 2.3 / 2.4: 10 tasks, T1..T8 failed with a reason, T9 T10 no agent → `layoutBand` returns 8 lines; for offsets 0, 3, 50 the length is ≤ 8.
     - S3 3.2: T4 running whose only activity has `isDone: true` → no `band-sub-T4`. 3.3: T4 blocked, no reason → no `band-sub-T4`. 3.4: T2 done → `band-task-T2` text starts with `STATE_GLYPH.done`, no `band-sub-T2`. 3.5: the existing marker tests (`✗ FAILED`, `⚠ BLOCKED`, `⊘ killed`, `⚠ slow`, `↻ opus`, none with slowMs null) stay, reading lines from `bandList`.
     - S4 (pure): `clampOffset(3, 12)` → 3; `clampOffset(9, 12)` → 5; `clampOffset(-1, 12)` → 0; `clampOffset(1, 5)` → 0; `clampOffset(5, 9)` → 2. `layoutBand(nine(), offset 3)` header ends `↕ 4–10/12`; offset 5 ends `↕ 6–12/12`.
     - S5 (pure): `snapOffset(['T6:✗ FAILED'], ['T6:✗ FAILED', 'T8:✗ FAILED'], 4)` → 0; `snapOffset(['T6:✗ FAILED'], ['T6:✗ FAILED'], 4)` → 4; `alertKeys(nine())` → `['T6:✗ FAILED', 'T5:⚠ slow']`.
     - S6 6.3: `band-task-T7` in 3.1 has no `press`; `band-task-T4` has `press` `agent:<T4's agentId>`; sub-lines have no `press`.
  3. Rewrite the harness tests (`band: …`). Remove `PANE`, `mountPane`, `BEHIND`, `SHOWN` and the tests "steps aside while the progress pane is the shown pane", "pressing a task row opens the pane…", "pressing a fold line…". Mount the band with `requestId: 'band'`. In `setup`, record every `ui.view` argument (`on('ui.view', (_, e) => { world.views.push(e); return { value: {} } })`) and every `ui.open`. Keep (they already pass): no task agent → passes; generic subagent with no plan → passes; survey → passes; plan done on disk → passes; `planBand: 'off'` → passes; `progressPanel: 'off'` → passes. Add:
     - S6 6.1: approve the 3-task plan, spawn `T1: …` (agent id from the spawn result), press `band-task-T1` → `world.views` is `[{ agentId: <T1's id> }]` (compare `agentId` only) and `world.opens` is `[]`.
     - S6 6.2: spawn T1, end it with a `STATUS: FAILED` report, spawn T1 again with `model: 'opus'`, press `band-task-T1` → one view with the second agent's id.
     - S4 (harness): with the 9-task plan fixture `plan9` and enough spawns that the list exceeds 7 lines, `await $.ui.scroll({ component: 'AbovePrompt', requestId: 'band', offset: 0, by: 3, bodyRows: 16, contentRows: 8, origin: { kind: 'person' } })` → the result is `{}`, and the re-mounted band's header text ends `↕ 4–10/<N>` for the list length N of that fixture (compute N by hand from the fixture and write it as a literal).
  4. If `$.ui.scroll` or `requestId` in `$.ui.mount` is refused by the harness, stop and report BLOCKED with the error text.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes.
  - [ ] Every new `band model:` test fails with `band: not implemented` or an assertion; the new `band:` tests (6.1, 6.2, S4) fail on an assertion; no import, syntax or type error; every test outside tests/band.test.tsx still passes.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "band|pass|fail"` → only new band tests fail, as above.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the stubs or change the old `layoutBand` body.
  - Run the code to obtain an expected value; use only the values above.

### T2: Write the progress hook tests without the pane (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-hooks.test.tsx` (create)
  - `tests/progress-pane.test.tsx` (read, then delete)
  - `tests/progress-layout.test.ts` (delete)
  - `tests/band.test.tsx` (read: `mountBand`, `bandPasses`; do not edit)
- **Instructions**:
  1. Create `tests/progress-hooks.test.tsx`. Copy from progress-pane.test.tsx its `setup` (keep the `ui.panes` stub driven by `world.panes`, record every `ui.open` and `ui.close` argument and every toast), `spawnInput`, `plan`, `T1`, `T2`, `start`, `approvePlan`, `endAgent`, `endMainTurn`, `runProgress`. Add a `mountBand` and `bandPasses` like tests/band.test.tsx's (mount `AbovePrompt`, `requestId: 'band'`; passes = `ui.find({ key: 'band-header' })` is undefined).
  2. Move these tests, renamed `progress: …`, with every assertion about pane rows, cards, `needs you` text or `ui.open` removed; where a test checked state through pane rows, check it through the band header text or the plain status text instead:
     - session start registers the `progress` command and lists docs/changes;
     - the status line counts waves, done and running tasks; a done plan counts its unstarted tasks as done; no plain status text while the status row is on;
     - a BLOCKED report toasts once;
     - progressPanel off registers, shows and toasts nothing;
     - a plan set to done on disk is applied when the main turn ends (the band passes afterwards); a plan file gone from disk keeps the last state (the band still shows).
  3. Add, with these exact values (stories S1 and S7):
     - S1 1.1: `{ options: { autoOpenProgress: 'on' } }`, approve, spawn T1 then T2 → `world.opens` is `[]`.
     - S1 1.2: approve, spawn T1, run `/progress` → `world.opens` is `[]`.
     - S1 1.3 + 1.4 (one test): `world.panes = [{ id: 'principia-progress', title: 'principia · progress', isShown: false, isFocused: false, isPlaced: true }]`, start → `world.closes` is `[{ id: 'principia-progress' }]`; then in a second session with `world.panes = []`, start → no new close.
     - S7 7.1: approve, spawn T1, `/progress` → reply text `Plan band hidden.` and the band passes. 7.2: `/progress` again → `Plan band shown.` and `band-header` is found.
     - S7 7.3: hide, then approve a plan written to a different path (`/work/docs/changes/other/plan.md`, via a `Write` tool call of an approved plan, as progress-pane.test.tsx does for plan files) and spawn its T1 → `band-header` is found.
     - S7 7.4: hide, then end T1 with a `STATUS: FAILED` report → the band passes and exactly one toast mentions `FAILED`.
     - S7 7.5: no plan, `/progress` → reply `No active plan.`.
     - S7 7.6: `{ options: { planBand: 'off' } }`, approve, spawn T1, `/progress` → reply `The plan band is off (see /principia, Settings).`.
  4. Delete `tests/progress-pane.test.tsx` and `tests/progress-layout.test.ts`.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes; the two old files no longer exist.
  - [ ] The S1 1.1, 1.2, 1.3 tests and the S7 tests fail on assertions; the moved tests pass; no import or type error.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "progress:|pass|fail"` → only the new S1/S7 tests fail, on assertions.
- **Don't**:
  - Edit files not listed under Files.
  - Change any hook code.

### T3: Write the menu tests for the band button and settings cards (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `hooks/menu/layout.ts` (modify: the `MenuSettings` type only)
  - `tests/menu-layout.test.ts` (modify)
  - `tests/menu.test.tsx` (modify)
- **Instructions**:
  1. In `layout.ts`, make `autoOpenProgress` optional in `MenuSettings`: `autoOpenProgress?: string`. Change nothing else.
  2. In `menu-layout.test.ts`, remove `autoOpenProgress` from the `settings` of `BASE`. Change the progress-card test to expect the button label `Show or hide the plan band` with action `{ kind: 'progress' }` (S8 8.1). Change the settings-cards test to expect exactly these card titles, in order: `Executor model`, `Plan progress`, `Plan band`, `Slow-agent toast (minutes)`, `Status line and menu tab` (S8 8.2). Delete the assertion on the `autoopen-on` chip. Replace the expected text of the progress-off row with `Plan progress is off (see Settings).`
  3. In `menu.test.tsx`, wherever a label `Show or hide the progress pane` is pressed or found, use `Show or hide the plan band`.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes; the changed menu tests fail on assertions; all other tests pass.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "menu|pass|fail"` → only the changed menu tests fail.
- **Don't**:
  - Edit files not listed under Files.
  - Change the menu layout's cards or labels.

### T4: Implement the band list, window, scroll and snap helpers (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/progress/band.ts` (modify)
  - `hooks/progress/model.ts` (read)
  - `hooks/progress/layout.ts` (read: `fit`, `Segment`)
- **Instructions**:
  1. Rows: for each plan task, `taskRow(task, agents, now, inferredDone(plan, agents).has(task.id))`, with the existing `markerOf` (unchanged). Keep `taskLine` but set `press` to `agent:${row.latest.agentId}` when `row.latest` exists, and omit `press` otherwise.
  2. `bandList(input)`: groups in order, each in plan order: rows with a marker; running rows without one; pending rows in the current wave (`plan.waves[summarize(plan, agents, now).waveIndex - 1]?.taskIds`); other pending rows; done rows without a marker. After each task line add a sub-line when `row.activity && !row.activity.isDone` → text `${row.activity.tool}${row.activity.summary ? ` ${row.activity.summary}` : ''}`, else when `row.reason` → `row.reason`. A sub-line is `{ key: `band-sub-${row.id}`, segments: [{ text: fit(`    └ ${text}`, columns), dim: true }] }` with no press.
  3. `clampOffset(offset, length)` = `Math.min(Math.max(0, offset), Math.max(0, length - BAND_WINDOW))`.
  4. `layoutBand(input)`: `list = bandList(input)`, `o = clampOffset(input.offset, list.length)`; header text `principia · ${waveText(s)} · ${s.tasksDone}/${s.tasksTotal} done · ${s.running} running` plus, when `list.length > BAND_WINDOW`, ` · ↕ ${o + 1}–${Math.min(o + BAND_WINDOW, list.length)}/${list.length}`; fitted with `fit` to `columns`, bold, key `band-header`. Return `[header, ...list.slice(o, o + BAND_WINDOW)]`. Delete the fold logic, `foldLine`, `PRESS_PANE` and `BAND_MAX_ROWS` if no test imports them.
  5. `alertKeys(input)`: for each row with a marker, in `bandList` order, `${row.id}:${marker.text}`. `snapOffset(prev, next, offset)`: `next.some(k => !prev.includes(k)) ? 0 : offset`.
  6. Update the file's header comment for the window, the list order, the sub-lines and the presses.
- **Acceptance criteria**:
  - [ ] Every `band model:` test passes; `claude plugin validate .` passes.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "band model|pass|fail"` → every `band model:` test passes.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate tests/band.test.tsx written by T1, with any tool, Bash included.
  - Import `$` or any engine API into band.ts.

### T5: Update the menu and the plugin settings (green)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T3
- **Files**:
  - `hooks/menu/layout.ts` (modify)
  - `hooks/menu/index.tsx` (modify)
  - `hooks/menu/open.ts` (modify: comment only)
  - `hooks/menu/view.tsx` (modify: comment only)
  - `.claude-plugin/plugin.json` (modify: userConfig only)
- **Instructions**:
  1. `layout.ts`: remove `autoOpenProgress` from `MenuSettings`; in `SETTING_CARDS` delete the `autoOpenProgress` entry and retitle the `progressPanel` entry `Plan progress`; in `progressCards` set the button label to `Show or hide the plan band` and the progress-off text to `Plan progress is off (see Settings).`; in the `MenuAction` comment, say `run /progress (show or hide the plan band)`.
  2. `index.tsx`: delete the line `autoOpenProgress: setting(options.autoOpenProgress, 'off'),`.
  3. `open.ts` line naming `'principia-progress'` and `view.tsx` line pointing to `progress/view.tsx`: reword the comment so it names no progress pane (`view.tsx` may point to `progress/band-view.tsx`).
  4. `plugin.json` `userConfig`: delete `autoOpenProgress`; set `progressPanel.title` to `Plan progress` and its description to `Track the active plan: the plan band, its toasts and the plan text in the status row. 'off' registers none of them.`; set `planBand.description` to `While an approved plan runs, draw the plan band above the prompt: a header and a 7-line window over every task with its alert and current tool call or reason. /progress hides or shows it. 'off' never draws it.`
- **Acceptance criteria**:
  - [ ] All menu tests pass; `grep -c autoOpenProgress .claude-plugin/plugin.json hooks/menu/*.ts hooks/menu/*.tsx` → 0 for each file; `claude plugin validate .` passes.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "menu|pass|fail"` → every menu test passes.
- **Don't**:
  - Edit files not listed under Files.
  - Edit tests/menu-layout.test.ts or tests/menu.test.tsx (T3), with any tool, Bash included.
  - Change the plugin.json version, description or keywords (T7 does).

### T6: Rewire the progress hooks: no pane, a scrolled band, /progress as a switch (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2, T4
- **Files**:
  - `hooks/progress/index.tsx` (modify)
  - `hooks/progress/view.tsx` (delete)
  - `hooks/progress/layout.ts` (modify: keep only `fit` and `Segment`)
  - `types/index.d.ts` (modify)
  - `hooks/register.tsx` (modify: the doc line naming the pane)
  - `hooks/shapes.ts` (modify: add `bandHidden`)
  - `hooks/progress/band.ts`, `hooks/progress/band-view.tsx` (read)
- **Instructions**:
  1. `layout.ts`: keep `Segment` and `fit` with their docs; delete everything else; new header: `principia text helpers: the Segment type and fit, shared by the band, the menu and the status row.` Delete `view.tsx`.
  2. `types/index.d.ts`: in `PluginState.principia` remove `card`; add `bandHidden: Shaped<string | null>`, `bandOffset: Shaped<number>`, `bandAlerts: Shaped<string[]>`. Change the file's first doc line to say "principia's plan progress".
  3. `index.tsx`:
     - Remove `card`, `PANE_TITLE`, `PANE_COLUMNS`, `openPane`, `onBandPress`, the auto-open block in `agent.spawn`, the `ui.render` Pane hook and the "pane is shown" check in the band hook; keep `PANE_ID = 'principia-progress'` only for step "leftover". Remove the `card` reset on `/clear`; reset `bandOffset` to 0 there instead.
     - Add `bandHidden: 'band-hidden-1'` to `SHAPES` in `hooks/shapes.ts` (the status row declares this key too) and declare `bandHidden` (null, shape `SHAPES.bandHidden`), `bandOffset` (0, `band-offset-1`), `bandAlerts` ([], `band-alerts-1`).
     - Leftover: in `session.start`, after registering the command, `if ((await $.ui.panes()).some(p => p.id === PANE_ID)) await $.ui.close({ id: PANE_ID })`.
     - Command: register `progress` with description `Show or hide principia's plan band`. In `command.run`: find the plan as today; no plan → `{ text: 'No active plan.' }`; `options.planBand === 'off'` → `{ text: 'The plan band is off (see /principia, Settings).' }`; else if `bandHidden === plan.path` → set null, `{ text: 'Plan band shown.' }`; else set `plan.path`, `{ text: 'Plan band hidden.' }`.
     - Snap: in `refresh`, when a plan is active, `const keys = alertKeys({ plan, agents, now: time, slowMs: ctx.slowMs, columns: 80, offset: 0 })`; if `snapOffset(stored, keys, offset) !== offset` set `bandOffset` to 0; then store `keys` in `bandAlerts` when they differ.
     - Band render (`ui.render`, `{ component: 'AbovePrompt' }`, only when `planBand !== 'off'`): pass (`next(e)`) on `hasSurvey`, on `!bandVisible`, or when `bandHidden === plan.path`; else `renderBand($, e, layoutBand({ plan, agents, now, slowMs: ctx.slowMs, columns: e.props.bodyColumns, offset: bandOffset }), press => onPress($, press))`, where `onPress` calls `$.ui.view({ agentId: press.slice('agent:'.length) })` for a press starting `agent:` and does nothing else.
     - Scroll (`on('ui.scroll', { component: 'AbovePrompt' }, …)`, only when `planBand !== 'off'`): when the band would pass (same three conditions, plus no plan) return `next(e)`; else `n = bandList({ …, offset: 0 }).length`, `update(bandOffset, o => clampOffset(clampOffset(o, n) + e.by, n))`, `$.ui.invalidate('ui.render')`, return `{}` (no `next`). End with `.catch(($, e, next) => next(e))`.
     - Rewrite the file's header comment to describe the hooks as they now are.
  4. `register.tsx`: reword its doc line about the pane to name the plan band.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes; `hooks/progress/view.tsx` does not exist; `grep -c "ui.open" hooks/progress/index.tsx` → 0.
  - [ ] `claude plugin test .` → 0 fail.
- **Verify**: `claude plugin validate . && claude plugin test .` → validate ok; `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate tests/band.test.tsx (T1) or tests/progress-hooks.test.tsx (T2), with any tool, Bash included.
  - Remove the pane-only helpers in model.ts, the token recording or `ParsedPlan.autoOpened`.
  - Write state inside a `ui.render` hook.

### T8: Write the status-row tests for the plan text beside the band (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/statusline.test.tsx` (modify)
  - `tests/band.test.tsx` (read: its 3-task plan fixture `plan3`, `spawnInput`, `approvePlan`, and how it stubs `fs` and `ui.panes`; do not edit)
  - `hooks/statusline/model.ts` (read: `planText`)
- **Instructions**:
  1. Extend the file's `setup` so a test can approve a plan and spawn a task agent, as tests/band.test.tsx's `setup` does (the plan text via an `ExitPlanMode` tool call, the `agent.spawn` stub, `ui.panes` answering `[]`, `command.run` reaching the plugin's own hook). Copy the 3-task approved plan fixture from tests/band.test.tsx. Read the row's text the way the existing tests do after `mountHint` (join every Text of the row).
  2. Add four tests, `statusline: …`, with these exact values (story S10):
     - 10.1: start, approve, spawn `T1: …` → the row's text contains neither `running` nor `done`.
     - 10.2: same, then run `/progress` → the row's text contains `1 running`.
     - 10.3: `{ options: { planBand: 'off' } }`, start, approve, spawn T1 → the row's text contains `1 running`.
     - 10.4: start, approve, no spawn → the row's text contains `planText(<the parsed plan>, [], now)` when that is defined (import `planText`; build the parsed plan with `parsePlan` from `hooks/progress/plan.ts` on the same fixture text), and otherwise no `running`.
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` passes; 10.1 fails on an assertion (the row shows the plan text today); the existing statusline tests still pass; no import or type error.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep -E "statusline|pass|fail"` → 10.1 fails on an assertion; the other existing statusline tests pass.
- **Don't**:
  - Edit files not listed under Files.
  - Change any hook code.

### T9: Hide the status row's plan text while the band shows (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T6, T8
- **Files**:
  - `hooks/statusline/index.tsx` (modify)
  - `hooks/shapes.ts` (read: `SHAPES.bandHidden`, added by T6)
  - `hooks/progress/band.ts` (read: `bandVisible`)
- **Instructions**:
  1. Declare `const bandHidden = atom({ plugin: 'principia', key: 'bandHidden' } as const, null, { shape: SHAPES.bandHidden })` beside the other atoms.
  2. In the `ui.render` PromptHint hook, read `plan`, `agents` and `bandHidden`; `const bandShown = options.planBand !== 'off' && bandVisible(activePlan, dots) && hidden !== activePlan?.path`; pass the plan text to `layoutRow` only when `!bandShown`.
  3. Add a bullet to the file's header comment: the plan text is left out while the plan band shows.
- **Acceptance criteria**:
  - [ ] Every statusline test passes; full suite 0 fail; validate passes.
- **Verify**: `claude plugin validate . && claude plugin test .` → `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit tests/statusline.test.tsx (T8), with any tool, Bash included.
  - Change hooks/statusline/model.ts.

### T7: Docs, skills text and version 0.17.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T5, T6
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/concepts.md` (modify)
  - `skills/grill/SKILL.md` (modify: one sentence)
  - `skills/grill/PLAN-FORMAT.md` (modify: one sentence)
  - `.claude-plugin/plugin.json` (modify: version, description, keywords)
  - `.claude-plugin/marketplace.json` (modify: version)
- **Instructions**:
  1. Version `0.16.1` → `0.17.0` in plugin.json and marketplace.json (and anywhere README.md or the wiki prints the version).
  2. plugin.json `description`: replace the two sentences starting `A live plan-progress pane (/progress)` and `While a plan runs, a band above the prompt` with: `While a plan runs, a band above the prompt shows a header and a 7-line window over every task, alerts first, each with its current tool call or failure reason; scroll it with the wheel, press a row to open that agent's transcript, and /progress hides or shows it.` Replace keyword `progress-pane` with `plan-band`.
  3. README.md: in the commands table, the `/progress` row becomes `Show or hide the plan band above the prompt.`; reword the sentence `The plan-progress pane costs no model tokens` to `The plan band costs no model tokens`; in the `/principia` row, keep "plan progress".
  4. docs/wiki/commands.md: rewrite the `## /progress` section (and its table-of-contents line) to describe the band: 8 lines max; a fixed header `principia · wave w/W · d/n done · r running` with ` · ↕ a–b/N` when there are more than 7 list lines; the list order (alerts, running, waiting in this wave, other waiting, done); the `└` sub-line (current tool call, or FAILED/BLOCKED reason); scrolling with the wheel or the scroll keys while the band is focused (ctrl+x tab); a new alert snaps it to the top; a row press opens that agent's transcript; `/progress` hides or shows it until another plan becomes active; `planBand: off` never draws it. Delete the Card and Layout parts. In `## /principia`: the Progress tab button is "Show or hide the plan band"; the Settings chips are executorModel, progressPanel ("Plan progress"), planBand, slowAgentMinutes, statusLine; remove the `autoOpenProgress` row from the `/config` table and retitle `progressPanel`.
  5. docs/wiki/commands.md, the status-row text: add that the row leaves out the plan text while the plan band shows.
  6. docs/wiki/concepts.md: in the lines that name the progress pane, say "the plan band" instead.
  7. skills/grill/SKILL.md: `the progress pane shows them during execution` → `the plan band shows them during execution`. skills/grill/PLAN-FORMAT.md: `the progress pane would read it as a task` → `the plan band would read it as a task`.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.17.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 each.
  - [ ] `grep -rn "progress pane\|plan-progress pane\|autoOpenProgress" README.md docs/wiki skills .claude-plugin/plugin.json` → no output.
- **Verify**: `claude plugin validate .` → ok, then the greps above.
- **Don't**:
  - Edit files not listed under Files.
  - Touch `userConfig` in plugin.json.
  - Edit docs/changes/ (older plans keep their history).

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T8 | each red is valid (assertion or `band: not implemented`, no import/type error) and recorded in red.md with the sha256 of tests/band.test.tsx, tests/progress-hooks.test.tsx, tests/menu-layout.test.ts, tests/menu.test.tsx, tests/statusline.test.tsx |
| 2 | T4, T5 | `band model:` tests pass; menu tests pass; validate passes |
| 3 | T6 | `claude plugin validate . && claude plugin test .` → 0 fail |
| 4 | T7, T9 | validate passes; T7 greps match; `claude plugin test .` → 0 fail |

## Final verification

- `claude plugin validate .` → ok.
- `claude plugin test .` → 0 fail. Covers S1–S8 and S10 (tests/band.test.tsx, tests/progress-hooks.test.tsx, tests/menu-layout.test.ts, tests/menu.test.tsx, tests/statusline.test.tsx).
- S8 8.3: `grep -c autoOpenProgress .claude-plugin/plugin.json` → 0; `grep -c '"title": "Plan progress"' .claude-plugin/plugin.json` → 1.
- `test ! -e hooks/progress/view.tsx && test ! -e tests/progress-pane.test.tsx && test ! -e tests/progress-layout.test.ts` → exit 0.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] (deferred: the user runs it after the commit) S9: in fullscreen with filetree docked and principia reloaded (`/reload-plugins`), run a plan of 9 or more tasks: the band holds at most 8 lines, the wheel over it scrolls the list and moves `↕ a–b/N`, a row press opens the agent's transcript, `/progress` hides and shows it, and no principia pane or tab appears, and the status row shows no plan text while the band is up.

## Closing

1. Run the Final verification commands; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/progress-band-only/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist: the user answers ok on every line.
3. Set `status: done` in this file.
4. Post the `## Commit` block for the user to run (no Claude attribution trailers).

## Commit

```bash
git add -A hooks/progress hooks/menu hooks/statusline/index.tsx hooks/shapes.ts tests/statusline.test.tsx hooks/register.tsx types/index.d.ts tests/band.test.tsx tests/progress-hooks.test.tsx tests/progress-pane.test.tsx tests/progress-layout.test.ts tests/menu-layout.test.ts tests/menu.test.tsx .claude-plugin/plugin.json .claude-plugin/marketplace.json README.md docs/wiki/commands.md docs/wiki/concepts.md skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md docs/changes/progress-band-only
git commit -F - <<'EOF'
feat(progress): the plan band replaces the progress pane (v0.17.0)

The docked progress pane is gone, so another pane such as a file tree
keeps the dock. The band above the prompt is now the only progress
view: at most 8 lines, a fixed header with the scroll position and a
7-line window over every task, alerts first, each with a sub-line for
its current tool call or failure reason. The wheel scrolls it, a new
alert snaps it to the top, a row press opens that agent's transcript,
and /progress hides or shows it. The status row leaves out the plan
text while the band shows. autoOpenProgress is removed and
progressPanel is retitled "Plan progress".
EOF
```
