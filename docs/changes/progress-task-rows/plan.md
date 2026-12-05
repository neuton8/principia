---
status: done
slug: progress-task-rows
created: 2026-11-14
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
---

# Plan: Task rows for the /progress pane

> Decisions were taken through dialogs (no `decisions/` files). Tree of Thought ran inline: `docs/changes/progress-task-rows/tree.md`.

## Context

The `/progress` pane (`hooks/progress/`, v0.5.0) draws every subagent as one coloured dot `●`, grouped by wave and task. To learn what is running, what it is doing now, how far the plan has got, or what needs you and why, you must press dots one by one, and colour is the only cue for state, so it fails without colour and for colour-blind eyes. This change replaces the dots with one row per plan task. Each row has a state glyph, ID, title, model and elapsed time, and a sub-line for the current tool call or the executor's blocking reason. Text bars sit on the plan and wave headers, a pinned "needs you" line sits under the plan bar, and finished waves fold when the pane would overflow. Approach (branch H of `tree.md`): the plan's structure stays (waves in order, tasks in plan order); a new pure module `layout.ts` turns the state into lines, and `view.tsx` only maps lines to elements.

## Success criteria

1. With a plan active, each plan task is one row: a state glyph in the state's colour (`◐◓◑◒` running, `✓` done, `✗` failed, `⚠` blocked, `⊘` killed, `○` not started), the task ID, the title cut to fit, the latest attempt's model (the plan's `Model` when the agent's is unknown) and the latest attempt's elapsed time, frozen when it ends.
2. A running row shows `└ <tool> <summary>` of its latest tool call on the line under it, without a press.
3. Blocked, failed and killed rows end with `BLOCKED`, `FAILED` or `killed`. A retried row shows `×N→<model>`. A blocked or failed row has a dimmed `└ <reason>` line, the reason being the first NOTES bullet of the executor's report that is not `none` (else the first such DEVIATIONS bullet).
4. A plan bar and a bar per wave show done/total.
5. While any task is blocked, failed or killed, a pinned line `⚠ needs you: T5 BLOCKED · T2 FAILED` sits under the plan bar.
6. Pressing a row opens that task's card under it: the latest attempt in full, one line per earlier attempt, and `Open transcript`. Pressing it again closes the card.
7. The running glyph moves one step per second, off the existing 1 s tick; no new timer is added.
8. `/progress` and the auto-open ask for 56 columns. At 56 columns no row wraps; at 32 every line except the legend fits on one line, with the model and time dropped.
9. When the lines exceed the pane's height (`scroll.bodyRows`), fully done waves fold to one line, oldest first.
10. Agents outside the plan get rows in the same format under `Other` (under `Agents` when no plan is active).
11. `claude plugin validate .` and `claude plugin test .` pass. `README.md`, `docs/wiki/commands.md` and `.claude-plugin/plugin.json` no longer describe dots.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What the pane answers at a glance | What is running now, how far along, what needs me; cost stays in the card | User choice; tokens only arrive when an agent ends, so they cannot be live | dialog |
| 2 | Row unit | One row per task; retries fold into `×N→<model>`; agents outside the plan get one row each | One line per unit of plan work; a retried task does not take several lines | dialog |
| 3 | Pressing a row | Opens the task card: latest attempt in full, earlier attempts as one line each, `Open transcript` | Keeps tokens and the transcript shortcut one press away | dialog |
| 4 | State marker | Distinct glyph per state plus colour; running rotates `◐◓◑◒` at 1 Hz off the existing tick | Colour alone fails for colour-blind users (Tilt, PatternFly); the 1 s tick already redraws, so the spinner is free | dialog |
| 5 | Placement | Designed for the dock; `/progress` requests 56 columns; degrades to 32 | User's placement; the engine caps the dock at 45% and at least 24 columns | dialog |
| 6 | Layout | Branch H: plan-ordered rows, needs-you line, text bars, fold-on-overflow | Scored 69/69; A 66, B 52, C 51 (pruned, dominated by A) | `tree.md` |
| 7 | Bars | Text bars `▰▱` (plan 16 cells, wave 6 cells), not the engine `Progress` element | One row each; `Progress` takes two rows and needs a label | `tree.md` (Expansions) |
| 8 | Why a task is blocked | Keep the first non-`none` NOTES bullet (else DEVIATIONS) of a BLOCKED/FAILED report as `reason`; show it under the row and in the card | The STATUS word alone does not say what to fix | dialog |
| 9 | Elapsed time of a retried task | The latest attempt only | Matches the model shown on the row; the card lists earlier attempts with their own times | dialog |
| 10 | Code shape | New pure `hooks/progress/layout.ts` returns lines; `view.tsx` maps lines to elements | The exact text of every line becomes testable without mounting the pane | planner (follows the pure-module convention of `model.ts`/`plan.ts`) |

## Out of scope

- The timeline/Gantt view (branch C), because it is dominated by branch A on width, risk and cost.
- Urgency sections Needs you / Running / Up next / Done (branch B), because they drop the plan order and the per-wave bars.
- Live token counts for running agents, because tokens only arrive when an agent ends (`turn.complete`).
- The engine's `Progress` element, because it takes two rows and a label per bar.
- Pressing a folded wave to expand it, because folding only happens when the pane overflows; it would need a new atom.
- Renaming internal names (`AgentDot`, `DOT_COLOR`, the `agents` atom, the `dot` wording in internal comments of untouched files), because it is churn with no visible effect.
- The status-line text and its `●` (`principia ● wave …`), because the user's complaint is the pane.
- Parsing `Depends on`, `Verify` or the waves table's `Gate` column from the plan, because nothing shown needs them.
- Measuring wide characters by terminal cells, because there is no string-width API and plan titles are ASCII; rows keep one cell of slack instead.
- Any change to toasts, `reconcile`, the tick, the status line or `plan.ts`.

## Risks and open questions

- **Glyph width.** `○ ◐ ◑ ⊘` are East-Asian "ambiguous" width, and draw two cells in some CJK-locale terminals; a row could then wrap. Mitigation: rows use `bodyColumns - 1` cells. Accepted for other locales.
- **Red phase.** Wave 1 tests import exports that do not exist yet, so a whole test file can fail to load (not just its new tests). This is expected and named in each Verify; the gate checks that `plan:` tests still pass.
- **Test-kit text.** `FoundElement.text` is "its string children in document order". The pane tests assume a row Button's `.text` is the concatenation of its `Text` children, as the old `button.text === '●'` assertion showed. If it is not, T3 or T7 reports it under DEVIATIONS and asserts per child instead.
- **Spinner frame in pane tests.** `mock.clock` decides `$.clock.now()`, so pane tests match the running glyph with `[◐◓◑◒]` and the time with `\d+s`. Exact frames and times are asserted only in the pure layout tests.
- **Stored card value.** The card atom's value changes meaning from an agent ID to a `task:`/`agent:` key. Mitigation: its shape tag moves to `card-2`, so a value stored by v0.5.0 is declined.
- **Plan scrolls.** A plan with many unfinished waves can still overflow; only fully done waves fold. Accepted: the dock scrolls (`scroll.offset`).

## Tolerances

None: no test asserts a floating-point number; durations, token counts and bar cells are exact integers or strings.

## Conventions

- **Repo**: the repository root, a Claude Code plugin. There is no package.json, no node_modules, and no new dependencies.
- **Style** (match `hooks/progress/model.ts`):
  - TypeScript, two-space indent, no semicolons, single quotes, trailing commas.
  - `UPPER_SNAKE` constants with `/** */` docs.
  - A file-top JSDoc bullet list saying what the file does.
  - `//` comments only for why.
  - Optional fields are omitted rather than set to `undefined`: `...(x === undefined ? {} : { x })`.
  - Pure modules (`model.ts`, `layout.ts`, `plan.ts`) use only `import type`: no `$` and no runtime import from `'claude-code'`.
- **Mod API reference**:
  - `/tmp/claude-1000/bundled-skills/2.1.325/1a5b281c4a3d36a44ca155813a00a455/plugin-authoring/types/claude-code.d.ts` (~24k lines). Grep it for names such as `ButtonProps`, `TextProps`, `columns?: number`, `bodyRows` or `FoundElement`.
  - If that path is gone, find it with `ls /tmp/claude-1000/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts`.
  - A Button's children may only be strings and `Text`.
  - `$.ui.open({ id, title, columns })` requests a dock width.
  - The render input has `e.props.bodyColumns` and `e.props.scroll.bodyRows`.
- **Commands** (from the repo root):
  - `claude plugin validate .` checks the manifest, the hooks and the types; exit 0 means ok.
  - `claude plugin test .` runs every `tests/*.test.ts(x)` file. It prints `(pass) <name>` / `(fail) <name>` lines and a `N pass / N fail` summary, and exits 1 on any failure.
  - Baseline before this change: 65 pass, 0 fail, 4 files.
  - Test names start with `model: `, `layout: ` or `pane: `.
- **Commits**: executors never commit.
- **Shared contract.** Every task builds on these exact names. Never rename them.

  **A. `types/index.d.ts`**: `AgentDot` gains one optional field, `reason?: string`. It holds the one-line reason of a BLOCKED/FAILED report.

  **B. New exports of `hooks/progress/model.ts`** (existing exports stay as they are):
  ```ts
  /** The glyph of each state; a running row draws spinnerFrame(now) instead. */
  export const STATE_GLYPH: Record<DotState, string> = {
    pending: '○', running: '◐', done: '✓', blocked: '⚠', failed: '✗', killed: '⊘',
  }
  /** The word a row ends with for the states that need the person. */
  export const STATE_WORD: Partial<Record<DotState, string>> = { blocked: 'BLOCKED', failed: 'FAILED', killed: 'killed' }
  /** The running glyph's frames, one per second. */
  export const SPINNER_FRAMES = ['◐', '◓', '◑', '◒'] as const
  export function spinnerFrame(now: number): string
  export function bar(done: number, total: number, cells: number): { filled: string; empty: string }
  export function parseReason(answer: string): string | undefined
  export type TaskRow = {
    id: string            // the task ID; '' for an agent outside the plan
    title: string         // the plan task's title; the agent's description for an agent row
    state: DotState       // the latest attempt's state; 'pending' with no attempt
    attempts: number      // how many agents ran this task (0 when not started)
    model: string         // modelLabel(latest.model), else modelLabel(task.model ?? ''), else ''
    latest?: AgentDot     // the most recently started attempt
    earlier: AgentDot[]   // the other attempts, oldest first
    elapsedMs?: number    // (latest.endedAt ?? now) - latest.startedAt
    activity?: ToolActivity // latest.activity.at(-1), only while state is 'running'
    reason?: string       // latest.reason, only while state is 'blocked' or 'failed'
  }
  export function taskRow(task: PlanTask, agents: AgentDot[], now: number): TaskRow
  export function agentRow(agent: AgentDot, now: number): TaskRow
  export type NeedsEntry = { label: string; state: 'blocked' | 'failed' | 'killed' }
  export function needsYou(plan: ParsedPlan | null, agents: AgentDot[]): NeedsEntry[]
  ```
  Rules:
  - **`spinnerFrame(now)`** is `SPINNER_FRAMES[Math.floor(now / 1000) % 4]`.
  - **`bar`**: `n = total <= 0 ? 0 : Math.min(cells, Math.floor((done * cells) / total))`, `filled = '▰'.repeat(n)`, `empty = '▱'.repeat(cells - n)`.
  - **`parseReason`**:
    1. Split on `\r?\n`.
    2. Start after the last line matching `/^STATUS:\s*(DONE|BLOCKED|FAILED)\b/`, or at line 0 when none matches.
    3. Find the first line after that start that is exactly `NOTES:` (trailing spaces allowed). Read the lines after it until the next line matching `/^[A-Z][A-Z ]*:/` or the end.
    4. Return the text of the first bullet line (`/^\s*-\s+(.*)$/`, trimmed) that is not `none` (case-insensitive, optional surrounding quotes and a trailing `.`).
    5. With no such bullet, do the same for `DEVIATIONS:`. With none there either, return `undefined`.
  - **`endAgent`**: when the report's STATUS is `BLOCKED` or `FAILED` and `parseReason(end.answer)` is defined, the settled dot gets `reason`. A `DONE` report never sets it.
  - **`taskRow`**:
    - The attempts are the agents whose `taskId === task.id`.
    - `latest` is the one with the greatest `startedAt`; on a tie, the later one in the array, the same rule as `taskState`.
    - With no attempt the row is `{ id, title, state: 'pending', attempts: 0, model: modelLabel(task.model ?? ''), earlier: [] }`.
  - **`agentRow`**: `{ id: '', title: agent.description, attempts: 1, earlier: [], latest: agent, … }`, with the same rules for `model`, `elapsedMs`, `activity` and `reason`.
  - **`needsYou`**: two groups, in this order.
    1. Plan tasks, in `plan.tasks` order, whose `taskState` is blocked, failed or killed. Label: the task ID.
    2. Then agents whose `taskId` is undefined or not a plan task, in array order, whose state is one of those. Label: `agent.taskId ?? agent.description.slice(0, 20)`.

  **C. New module `hooks/progress/layout.ts`** (pure). It turns the pane state into lines:
  ```ts
  export type Segment = { text: string; color?: string; dim?: true; bold?: true }
  export type Line = { key: string; segments: Segment[]; press?: string; transcript?: string; wrap?: true }
  export type PaneState = { plan: ParsedPlan | null; agents: AgentDot[]; card: string | null; now: number }
  export const EMPTY_TEXT = 'No agents yet. Approve a plan or start a subagent.'
  export function fit(text: string, columns: number): string   // moved here from view.tsx, same body
  export function lineText(line: Line): string                 // segments' text joined by '' (by ' ' when line.wrap)
  export function layoutPane(s: PaneState, columns: number, rows: number): Line[]
  ```
  - **Width.**
    - `usable = columns - 1`: one cell of slack.
    - `wide = columns >= 44`: only then do rows carry the model and time block.
    - No segment ever has empty text.
    - Every non-legend line is at most `usable` characters long.
  - **Line order and keys, with a plan:**
    1. `header`, bold: `${plan.title} · wave ${waveIndex}/${waveCount} · ${tasksDone}/${tasksTotal} done`. Then ` · ${formatDuration(totalDurationMs)}` when any agent belongs to a plan task, then ` · ${formatTokens(totalTokens)} tok` when the tokens are above 0. The whole line is `fit` to `usable`. The numbers come from `summarize`.
    2. `bar`: the `bar(tasksDone, tasksTotal, 16)` segments, filled with `color: 'success'` and empty with `color: 'subtle'`, then `{ text: ` ${done}/${total}`, dim }`.
    3. `needs`, only when `needsYou` is non-empty:
       - It opens with `{ text: '⚠ needs you: ', bold }`, then one segment per entry, `${label} ${STATE_WORD[state]}`, coloured `DOT_COLOR[state]`, with `{ text: ' · ', dim }` between entries.
       - Start with `L = 13`. Add entry `i` (with its separator) only when `L + piece.length <= usable - (i < n - 1 ? 4 : 0)`.
       - At the first entry that doesn't fit, stop and add `{ text: ` +${k}`, dim }`, where `k` is the number of entries left.
    4. Per wave, in `plan.waves` order, a block made of the lines below. A wave label `unscheduled` displays as `Unscheduled`; other waves as `Wave ${label}`.
       - **Header** `wave-${label}`:
         - `{ text: 'Wave ${label} ' }` (or `'Unscheduled '`), then the `bar(waveDone, waveTotal, 6)` segments.
         - Then a dim tail: ` ${waveDone}/${waveTotal}`, plus ` · ${formatDuration(durationMs)}` when the wave has any agent, plus ` · ${formatTokens(tokens)} tok` when its tokens are above 0. The tail is `fit` to `usable - labelText.length - 6`.
         - `waveDone` counts the wave's tasks whose `taskState` is `done`. The duration and tokens come from `summarize(...).waves[i]`.
       - **One row per task ID** in `wave.taskIds`. The task is `plan.tasks.find(t => t.id === id) ?? { id, title: '' }`. See Row format.
    5. `other`, `{ text: 'Other', bold }`, only when some agent has no plan task. Then one row per such agent (Row format, from `agentRow`), in array order.
    6. `legend`, with `wrap: true`. It holds these segments in order: `◐ running` (`warning`), `✓ done` (`success`), `⚠ blocked` (`claude`), `✗ failed` (`error`), `⊘ killed` (`inactive`), `○ to do` (`subtle`), and `press a row for its card` (dim).
  - **Without a plan:**
    - With no agents, the only line is `{ key: 'empty', segments: [{ text: EMPTY_TEXT }] }`.
    - With agents: `header`, bold, `fit` of `Agents · ${running} running`. Then one row per agent (from `agentRow`), then `legend`.
  - **Row format.**
    - **Key and press.** The key is `task-${id}`, or `agent-${agentId}` for an agent row. `press` is `task:${id}` (or `agent:${agentId}`), but only when the row has a `latest` attempt; a row with no attempt has no `press`.
    - **Segments, in order:**
      1. `{ text: '  ' }`.
      2. The glyph: `spinnerFrame(now)` when running, else `STATE_GLYPH[state]`, with `color: DOT_COLOR[state]`.
      3. `{ text: id ? ` ${id} ` : ' ' }`.
      4. The title part.
      5. When `wide`: `{ text: ` ${model.slice(0, 6).padEnd(6)} ${time.padStart(5)}`, dim }`, where `time` is `formatDuration(elapsedMs)`, or `''` with no attempt.
      6. When `STATE_WORD[state]` exists: `{ text: ` ${word}`, color: DOT_COLOR[state] }`.
    - **Title part.**
      - `retry = attempts > 1 ? ` ×${attempts}${model ? '→' + model : ''}` : ''`.
      - `budget = usable - (4 + (id ? id.length + 1 : 0)) - (wide ? 13 : 0) - (word ? word.length + 1 : 0)`.
      - The title part is `fit(title, Math.max(2, budget - retry.length)) + retry`, padded with `padEnd(budget)` only when `wide`.
    - **Trailing spaces.** Remove them from the line's last segment. If that segment becomes empty, drop it and repeat on the new last segment.
    - **Sub-line** (dim, one segment, `fit` to `usable`):
      - `act-${rowKey}` with `    └ ${tool}${summary ? ' ' + summary : ''}` when the row has `activity`.
      - Otherwise `reason-${rowKey}` with `    └ ${reason}` when it has `reason`.
      - `rowKey` is the row's key (`task-T2`, `agent-a9`).
    - **Card.** When `s.card` equals the row's `press` value, card lines follow the sub-line. They are one segment each, not dim, `fit` to `usable`, keyed `card-0`, `card-1`, … in this order:
      1. `    ${latest.agentType} · ${row.model || '?'} · ${latest.state} · ${formatDuration(elapsedMs)}`.
      2. `    tokens in ${formatTokens(input)} · out ${formatTokens(output)} · cache ${formatTokens(cacheRead + cacheWrite)}`, when `latest.tokens` exists.
      3. `    STATUS: ${latest.statusLine}` plus ` · ${latest.reason}` when there is a reason, when `latest.statusLine` exists.
      4. One line per entry of `latest.activity`: `    ${isError ? '✗' : isDone ? '✓' : '…'} ${tool} ${summary}`, trimmed at the end.
      5. One line per earlier attempt, oldest first: `    attempt ${n} · ${modelLabel(a.model) || '?'} · ${a.state} · ${formatDuration((a.endedAt ?? now) - a.startedAt)}` plus ` · ${a.reason}` when there is one. `n` starts at 1.
      6. Finally `{ key: `open-${latest.agentId}`, transcript: latest.agentId, segments: [{ text: 'Open transcript' }] }`.
  - **Folding.**
    - Build every line with every wave unfolded. While `lines.length > rows`, take the next wave in `plan.waves` order that qualifies and replace its whole block with one line, keyed `wave-${label}` as before.
    - A wave qualifies when it has at least one task, every one of its tasks has `taskState` `done`, and the open card does not belong to one of its tasks.
    - The folded line is `{ text: '✓ ', color: 'success' }`, the label text, the bar segments, and the dim tail, `fit` to `usable - 2 - labelText.length - 6`.
    - Stop as soon as `lines.length <= rows`, or when no wave qualifies.

  **D. `hooks/progress/view.tsx` and `index.tsx`**:
  - `renderPane($, e, s, toggleCard)` calls `layoutPane(s, e.props.bodyColumns, e.props.scroll.bodyRows)` and maps each line to an element:
    - The `empty` line becomes a single `<Text>{EMPTY_TEXT}</Text>`, as today.
    - A `transcript` line becomes `<Button key={line.key} onPress={() => void $.ui.view({ agentId })}>Open transcript</Button>`.
    - A `press` line becomes `<Button key={line.key} plain onPress={() => toggleCard(press)}>` holding one `Text` per segment.
    - Any other line becomes `<Box key={line.key} flexDirection="row">` (with `flexWrap="wrap" columnGap={1}` when `wrap`), holding one `Text` per segment.
    - Each segment's `Text` takes `color`, `dimColor` (from `dim`) and `weight="bold"` (from `bold`), and only the props the segment sets.
  - `index.tsx`:
    - Add `const PANE_COLUMNS = 56`.
    - Both `$.ui.open` calls pass `columns: PANE_COLUMNS`.
    - The card atom's shape tag becomes `card-2`.
    - The toggle stays `key => update($, card, c => (c === key ? null : key))`.

## Tasks

### T1: Write the model tests for the new helpers

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-model.test.ts` (modify)
  - `hooks/progress/model.ts` (read)
  - `types/index.d.ts` (read)
- **Instructions**:
  1. Read Conventions → Shared contract A and B: they define every function under test.
  2. Extend the existing import from `'../hooks/progress/model'` with `STATE_GLYPH`, `STATE_WORD`, `SPINNER_FRAMES`, `spinnerFrame`, `bar`, `parseReason`, `taskRow`, `agentRow` and `needsYou`. Import the `PlanTask` type from `'../types'`. Reuse the file's `dot()`, `act()` and `PLAN` helpers.
  3. Add these tests at the end of the file. Use these exact names and expected values:
     - `model: STATE_GLYPH and STATE_WORD mark each state`.
       - `STATE_GLYPH` toEqual `{ pending: '○', running: '◐', done: '✓', blocked: '⚠', failed: '✗', killed: '⊘' }`.
       - `STATE_WORD` toEqual `{ blocked: 'BLOCKED', failed: 'FAILED', killed: 'killed' }`.
       - `SPINNER_FRAMES` toEqual `['◐', '◓', '◑', '◒']`.
     - `model: spinnerFrame steps once per second`. `spinnerFrame(0)` `'◐'`, `(999)` `'◐'`, `(1000)` `'◓'`, `(2000)` `'◑'`, `(3000)` `'◒'`, `(4000)` `'◐'`, `(73000)` `'◓'`.
     - `model: bar fills done over total cells`.
       - `bar(3, 7, 16)` → `{ filled: '▰▰▰▰▰▰', empty: '▱▱▱▱▱▱▱▱▱▱' }`
       - `bar(0, 0, 6)` → `{ filled: '', empty: '▱▱▱▱▱▱' }`
       - `bar(2, 2, 6)` → `{ filled: '▰▰▰▰▰▰', empty: '' }`
       - `bar(5, 3, 6)` → `{ filled: '▰▰▰▰▰▰', empty: '' }`
     - `model: parseReason takes the first NOTES bullet that is not none`. Let `REPORT = 'work\nSTATUS: BLOCKED\nFILES CHANGED:\n- none\nVERIFICATION:\n$ claude plugin test .\n1 fail\nDEVIATIONS:\n- none\nNOTES:\n- fixture for T2 missing\n- second note'`.
       - `parseReason(REPORT)` → `'fixture for T2 missing'`.
       - The same text with `\r\n` line endings gives the same result.
       - A report whose NOTES is `- none` and whose DEVIATIONS is `- used a stub` → `'used a stub'`.
       - A report with both `- "none"` → `undefined`.
       - `parseReason('just text')` → `undefined`.
     - `model: endAgent keeps the reason of a BLOCKED or FAILED report`.
       - From `[dot()]`, `endAgent(..., { agentId: 'a1', reason: 'answer', answer: REPORT }, 5000)[0]` has `reason: 'fixture for T2 missing'` and `state: 'blocked'`.
       - The same with `STATUS: FAILED` in place of `STATUS: BLOCKED` has the reason and `state: 'failed'`.
       - With `STATUS: DONE` its `reason` is `undefined`.
     - `model: taskRow of a task not started`. `taskRow({ id: 'T9', title: 'x', model: 'haiku' }, [], 0)` toEqual `{ id: 'T9', title: 'x', state: 'pending', attempts: 0, model: 'haiku', earlier: [] }`.
     - `model: taskRow of a running task shows its latest tool call`. With `const a = dot({ taskId: 'T1', startedAt: 1000, activity: [act(1, { isDone: true }), act(2)] })`, `taskRow(PLAN.tasks[0], [a], 73000)` toEqual `{ id: 'T1', title: 'one', state: 'running', attempts: 1, model: 'sonnet', latest: a, earlier: [], elapsedMs: 72000, activity: act(2) }`.
     - `model: taskRow folds a retry into the latest attempt`.
       - Set up `a1 = dot({ agentId: 'a1', taskId: 'T1', state: 'failed', startedAt: 1000, endedAt: 5000, reason: 'tests red' })` and `a2 = dot({ agentId: 'a2', taskId: 'T1', model: 'claude-opus-5-5', startedAt: 6000 })`.
       - `taskRow(PLAN.tasks[0], [a1, a2], 10000)` has `attempts: 2`, `latest: a2`, `earlier: [a1]`, `model: 'opus'`, `state: 'running'`, `elapsedMs: 4000` and `reason: undefined`.
     - `model: taskRow keeps the reason only while blocked or failed`.
       - `taskRow` of `[dot({ taskId: 'T1', state: 'blocked', endedAt: 2000, reason: 'r' })]` has `reason: 'r'`, `elapsedMs: 1000` and `activity: undefined`.
       - The same dot with `state: 'done'` has `reason: undefined`.
     - `model: taskRow falls back to the plan's model`. A dot with `model: ''` and `taskId: 'T1'`, given the task `{ id: 'T1', title: 'one', model: 'sonnet' }`, gives `model: 'sonnet'`.
     - `model: agentRow is a row of its own`. `agentRow(dot({ agentId: 'a9', description: 'refactor stuff' }), 73000)` has `id: ''`, `title: 'refactor stuff'`, `attempts: 1`, `earlier: []`, `model: 'sonnet'` and `elapsedMs: 72000`.
     - `model: needsYou lists plan tasks first, then other agents`.
       - Agents: `[dot({ agentId: 'a3', taskId: 'T3', state: 'blocked' }), dot({ agentId: 'a1', taskId: 'T1', state: 'failed' }), dot({ agentId: 'a2', taskId: 'T2', state: 'done' }), dot({ agentId: 'a9', description: 'refactor stuff and more stuff', state: 'killed' })]`.
       - `needsYou(PLAN, agents)` toEqual `[{ label: 'T1', state: 'failed' }, { label: 'T3', state: 'blocked' }, { label: 'refactor stuff and m', state: 'killed' }]`.
       - `needsYou(null, agents)` toEqual `[{ label: 'T3', state: 'blocked' }, { label: 'T1', state: 'failed' }, { label: 'refactor stuff and m', state: 'killed' }]`.
       - `needsYou(PLAN, [])` toEqual `[]`.
  4. Keep the existing tests unchanged, including `model: DOT_COLOR maps each state to a theme color`.
- **Acceptance criteria**:
  - [ ] The file contains the 12 new tests above, with those exact names.
  - [ ] No existing test in the file was edited or removed (`git diff` shows only additions, plus the extended import list).
- **Verify**: `claude plugin test . 2>&1 | tail -40` → exits 1 (red). The model file fails to load or its new tests fail because `spinnerFrame`, `bar`, `parseReason`, `taskRow`, `agentRow`, `needsYou`, `STATE_GLYPH`, `STATE_WORD` or `SPINNER_FRAMES` are not exported yet. The 7 `(pass) plan:` lines are still there.
- **Don't**:
  - Edit files not listed under Files (do not touch `model.ts`; T5 implements it).
  - Change or delete an existing test, or the `dot()`/`act()`/`PLAN` helpers.
  - Loosen an expected value to make a test pass later.

### T2: Write the layout tests

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-layout.test.ts` (create)
  - `tests/progress-model.test.ts` (read: copy the style of its `dot()` helper)
- **Instructions**:
  1. Read Conventions → Shared contract C: it defines `layoutPane`, `lineText` and every line below.
  2. Create the file with `import { expect, test } from 'claude-code/testing'`, the `AgentDot`/`ParsedPlan` types from `'../types'`, and `{ EMPTY_TEXT, layoutPane, lineText }` from `'../hooks/progress/layout'`. Add the comment `// Pure layout tests: they take neither \`$\` nor \`on\`.`
  3. Fixtures, written exactly like this:
     ```ts
     const PLAN: ParsedPlan = {
       path: '/p/plan.md', slug: 'demo', title: 'Demo', status: 'approved', autoOpened: true,
       tasks: [
         { id: 'T1', title: 'Write the parser tests' },
         { id: 'T2', title: 'Rename the module' },
         { id: 'T3', title: 'Implement the parser' },
       ],
       waves: [
         { label: '1', taskIds: ['T1', 'T2'] },
         { label: '2', taskIds: ['T3'] },
       ],
     }
     const dot = (over: Partial<AgentDot>): AgentDot => ({
       agentId: 'a1', description: 'a task', agentType: 'principia:executor', model: 'claude-sonnet-5-5',
       state: 'running', startedAt: 0, activity: [], alerted: [], ...over,
     })
     const A1 = dot({ agentId: 'a1', taskId: 'T1', state: 'done', endedAt: 90_000, statusLine: 'DONE',
       tokens: { input: 1000, output: 2000, cacheRead: 30_000, cacheWrite: 0 } })
     const A2 = dot({ agentId: 'a2', taskId: 'T2', agentType: 'principia:executor-fast', model: 'claude-haiku-5-5',
       startedAt: 128_000, activity: [{ toolUseId: 'u1', tool: 'Edit', summary: 'view.tsx', isDone: false, isError: false }] })
     const A3 = dot({ agentId: 'a3', taskId: 'T3', state: 'failed', startedAt: 10_000, endedAt: 70_000,
       statusLine: 'FAILED', reason: 'tests still red' })
     const A4 = dot({ agentId: 'a4', taskId: 'T3', model: 'claude-opus-5-5', state: 'blocked', startedAt: 70_000,
       endedAt: 200_000, statusLine: 'BLOCKED', reason: 'fixture for T2 missing' })
     const S1 = { plan: PLAN, agents: [A1, A2, A3, A4], card: null, now: 200_000 }
     const A2_DONE = { ...A2, state: 'done' as const, endedAt: 150_000, activity: [] }
     const S2 = { ...S1, agents: [A1, A2_DONE, A3, A4] }
     const LEGEND = '◐ running ✓ done ⚠ blocked ✗ failed ⊘ killed ○ to do press a row for its card'
     const texts = (lines: ReturnType<typeof layoutPane>) => lines.map(l => [l.key, lineText(l)])
     ```
  4. Add these tests, with exact names and exact expected arrays. Copy the strings character for character: the runs of spaces are part of the contract.
     - `layout: S1 at 56 columns`. `texts(layoutPane(S1, 56, 40))` toEqual:
       ```ts
       [
         ['header', 'Demo · wave 1/2 · 1/3 done · 3m20s · 33.0k tok'],
         ['bar', '▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱ 1/3'],
         ['needs', '⚠ needs you: T3 BLOCKED'],
         ['wave-1', 'Wave 1 ▰▰▰▱▱▱ 1/2 · 3m20s · 33.0k tok'],
         ['task-T1', '  ✓ T1 Write the parser tests              sonnet 1m30s'],
         ['task-T2', '  ◐ T2 Rename the module                   haiku  1m12s'],
         ['act-task-T2', '    └ Edit view.tsx'],
         ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
         ['task-T3', '  ⚠ T3 Implement the pars… ×2→opus opus   2m10s BLOCKED'],
         ['reason-task-T3', '    └ fixture for T2 missing'],
         ['legend', LEGEND],
       ]
       ```
     - `layout: S1 at 32 columns drops model and time`. `texts(layoutPane(S1, 32, 40))` toEqual:
       ```ts
       [
         ['header', 'Demo · wave 1/2 · 1/3 done · 3…'],
         ['bar', '▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱ 1/3'],
         ['needs', '⚠ needs you: T3 BLOCKED'],
         ['wave-1', 'Wave 1 ▰▰▰▱▱▱ 1/2 · 3m20s · 33…'],
         ['task-T1', '  ✓ T1 Write the parser tests'],
         ['task-T2', '  ◐ T2 Rename the module'],
         ['act-task-T2', '    └ Edit view.tsx'],
         ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
         ['task-T3', '  ⚠ T3 Impleme… ×2→opus BLOCKED'],
         ['reason-task-T3', '    └ fixture for T2 missing'],
         ['legend', LEGEND],
       ]
       ```
       Also assert that every non-legend line has `lineText(l).length <= 31`.
     - `layout: segments carry the state colours`. In `layoutPane(S1, 56, 40)`:
       - The `task-T2` line has `segments[1]` equal to `{ text: '◐', color: 'warning' }`, and the `task-T3` line `{ text: '⚠', color: 'claude' }`.
       - The last segment of `task-T3` is `{ text: ' BLOCKED', color: 'claude' }`.
       - The `bar` line's segments are `[{ text: '▰▰▰▰▰', color: 'success' }, { text: '▱▱▱▱▱▱▱▱▱▱▱', color: 'subtle' }, { text: ' 1/3', dim: true }]`.
     - `layout: only rows with an attempt are pressable`. In `layoutPane({ ...S1, agents: [A1] }, 56, 40)`:
       - `task-T1` has `press: 'task:T1'`.
       - `task-T2` has `press` undefined, and its text is `'  ○ T2 Rename the module'`.
     - `layout: an open card sits under its row`. `texts(layoutPane({ ...S1, card: 'task:T3' }, 56, 40))`:
       - It equals the S1-at-56 array with these lines inserted after `['reason-task-T3', …]`:
         ```ts
         ['card-0', '    principia:executor · opus · blocked · 2m10s'],
         ['card-1', '    STATUS: BLOCKED · fixture for T2 missing'],
         ['card-2', '    attempt 1 · sonnet · failed · 1m00s · tests still …'],
         ['open-a4', 'Open transcript'],
         ```
       - The `open-a4` line has `transcript: 'a4'`.
     - `layout: the needs-you line counts what does not fit`.
       - Agents: `[dot({ agentId: 'a1', taskId: 'T1', state: 'failed', endedAt: 1000 }), dot({ agentId: 'a2', taskId: 'T2', state: 'blocked', endedAt: 1000 }), dot({ agentId: 'a3', taskId: 'T3', state: 'blocked', endedAt: 1000 })]`, with `now: 1000` and no card.
       - At 56 columns the `needs` text is `'⚠ needs you: T1 FAILED · T2 BLOCKED · T3 BLOCKED'`; at 32 it is `'⚠ needs you: T1 FAILED +2'`.
     - `layout: done waves fold when the pane overflows`.
       - `texts(layoutPane(S2, 56, 9))` toEqual:
         ```ts
         [
           ['header', 'Demo · wave 2/2 · 2/3 done · 3m20s · 33.0k tok'],
           ['bar', '▰▰▰▰▰▰▰▰▰▰▱▱▱▱▱▱ 2/3'],
           ['needs', '⚠ needs you: T3 BLOCKED'],
           ['wave-1', '✓ Wave 1 ▰▰▰▰▰▰ 2/2 · 2m30s · 33.0k tok'],
           ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
           ['task-T3', '  ⚠ T3 Implement the pars… ×2→opus opus   2m10s BLOCKED'],
           ['reason-task-T3', '    └ fixture for T2 missing'],
           ['legend', LEGEND],
         ]
         ```
       - `layoutPane(S2, 56, 10)` still has a `task-T1` line, and its `task-T2` text is `'  ✓ T2 Rename the module                   haiku    22s'`.
       - `layoutPane({ ...S2, card: 'task:T1' }, 56, 9)` still has a `task-T1` line, because the open card's wave never folds.
     - `layout: agents outside the plan sit under Other`. `layoutPane({ ...S1, agents: [A1, dot({ agentId: 'a9', description: 'refactor stuff', startedAt: 128_000 })] }, 56, 40)` has, just before `legend`:
       - `['other', 'Other']`
       - `['agent-a9', '  ◐ refactor stuff                         sonnet 1m12s']`, with `press: 'agent:a9'`.
     - `layout: without a plan the agents sit under Agents`. `texts(layoutPane({ plan: null, agents: [dot({ agentId: 'a9', description: 'refactor stuff' })], card: null, now: 72_000 }, 56, 26))` toEqual:
       - `['header', 'Agents · 1 running']`
       - `['agent-a9', '  ◐ refactor stuff                         sonnet 1m12s']`
       - `['legend', LEGEND]`
     - `layout: with nothing to show it says so`. `layoutPane({ plan: null, agents: [], card: null, now: 0 }, 56, 26)` toEqual `[{ key: 'empty', segments: [{ text: EMPTY_TEXT }] }]`.
     - `layout: a task outside the waves is Unscheduled`.
       - Setup: a plan with `tasks: [...PLAN.tasks, { id: 'T4', title: 'Update the docs' }]` and `waves: [...PLAN.waves, { label: 'unscheduled', taskIds: ['T4'] }]`, with no agents.
       - It has `['wave-unscheduled', 'Unscheduled ▱▱▱▱▱▱ 0/1']` and `['task-T4', '  ○ T4 Update the docs']`.
- **Acceptance criteria**:
  - [ ] The file has the 11 tests above, with those exact names and expected values.
  - [ ] Every expected string is copied exactly from this task (spaces included).
- **Verify**: `claude plugin test . 2>&1 | tail -40` → exits 1 (red). `tests/progress-layout.test.ts` fails to load because `hooks/progress/layout` does not exist yet. The 7 `(pass) plan:` lines are still there.
- **Don't**:
  - Edit files not listed under Files.
  - Create `hooks/progress/layout.ts` (T6 does).
  - Compute expected strings with code: write them as literals.

### T3: Rewrite the pane tests for task rows

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-pane.test.tsx` (modify)
- **Instructions**:
  1. Read Conventions → Shared contract C and D. After this change:
     - A plan task is drawn as a row keyed `task-<ID>`: a plain `Button` when it has an attempt, a `Box` when it does not.
     - An agent outside the plan is a row keyed `agent-<agentId>`.
     - A row's `.text` is its whole line, e.g. `'  ◐ T1 Write the parser tests              sonnet    0s'`.
     - A row's glyph is the `Text` child whose single child is one of `◐◓◑◒✓⚠✗⊘○`; its `props.color` is the state colour (running `warning`, blocked `claude`).
     - The fixture's `bodyColumns` is 56, so rows are at most 55 characters.
     - `$.clock.now()` comes from `mock.clock`, so match the running glyph with `[◐◓◑◒]` and times with `\d+s`.
  2. Replace the `dotOf` helper with these two:
     ```ts
     /** A row element by key: `task-T1` or `agent-a9`. */
     const rowOf = (ui: Finder, key: string) => ui.find({ key })
     /** The glyph `Text` among a row's children. */
     const glyphOf = (row: FoundElement | undefined) =>
       (row?.children ?? []).find(
         (child): child is FoundElement =>
           typeof child === 'object' && child !== null && (child as FoundElement).type === 'Text' &&
           /^[◐◓◑◒✓⚠✗⊘○]$/.test(String((child as FoundElement).children[0])),
       )
     ```
  3. Change the setup's `agent.spawn` stub so that a retry gets its own ID. The description ends with `(retry)`, and the stub answers `agentId: id ? \`a${id}${/\(retry\)$/.test(e.description) ? 'r' : ''}\` : 'a9'`. The model rule stays `e.model ?? 'sonnet'`.
  4. Rewrite these tests (keep their position; new names where given):
     - `pane: a running task is a row with a spinner, model and time` (was "a running subagent is a warning dot…"). After `approvePlan` and `spawn(T1)`:
       - `rowOf(ui, 'task-T1')` is a `Button` with `props.plain` true, whose `.text` matches `/^  [◐◓◑◒] T1 Write the parser tests +sonnet +\d+s$/`. `glyphOf` of it has `props.color` `'warning'`.
       - `rowOf(ui, 'task-T2')` has `type` `'Box'` and `.text` `'  ○ T2 Rename the module'`.
       - `ui.find({ key: 'wave-1' })` `.text` matches `/^Wave 1 ▱▱▱▱▱▱ 0\/2 · \d+s$/`, and `wave-2` `.text` is `'Wave 2 ▱▱▱▱▱▱ 0/1'`.
       - `header` `.text` matches `/^Demo · wave 1\/2 · 0\/3 done · \d+s$/`, and `bar` `.text` is `'▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱ 0/3'`.
       - `ui.find({ key: 'needs' })` is undefined, and `ui.find({ key: 'legend' })` is defined.
     - `pane: a running task shows its latest tool call` (new). After `spawn(T1)`:
       - Raise a subagent tool call: `$.tool.call({ tool: 'Edit', agentId: 'a1', tool_use_id: 'toolu_7', file_path: '/w/hooks/view.tsx' })`. Check the `tool.call` input type in the d.ts and cast with `as never` only if the type demands it.
       - Then `ui.find({ key: 'act-task-T1' })` `.text` is `'    └ Edit view.tsx'`.
     - `pane: agents without a plan task sit under Other`:
       - `ui.find({ key: 'other' })` `.text` is `'Other'`.
       - `rowOf(ui, 'agent-a9')` `.text` matches `/^  [◐◓◑◒] refactor stuff +sonnet +\d+s$/`, and its glyph colour is `'warning'`.
     - `pane: with no plan the agents sit under Agents`:
       - `header` `.text` is `'Agents · 1 running'`.
       - `ui.find({ key: 'wave-1' })` is undefined, and the `agent-a9` row is defined.
     - `pane: a task outside the execution waves is Unscheduled`:
       - `wave-unscheduled` `.text` is `'Unscheduled ▱▱▱▱▱▱ 0/1'`.
       - `task-T4` `.text` is `'  ○ T4 Update the docs'`.
       - None of `task-T1`..`task-T4` is a `Button`.
     - `pane: pressing a task row opens its card, and again removes it`. The same flow as the old dot test:
       - Press `{ key: 'task-T1' }`. Now a Text matching `/principia:executor · sonnet · running/` and the `open-a1` Button (`text` `'Open transcript'`) exist.
       - Pressing `open-a1` gives `world.views` `[{ agentId: 'a1' }]`.
       - Pressing `task-T1` again removes both.
     - `pane: a retry folds into the task row` (new):
       - Spawn T1, end `a1` with `'x\nSTATUS: FAILED'`, then spawn `spawnInput({ description: 'T1: Write the parser tests (retry)', subagentType: 'principia:executor', model: 'opus' })`.
       - `rowOf(ui, 'task-T1')` `.text` matches `/^  [◐◓◑◒] T1 Write the parser tests ×2→opus +opus +\d+s$/`.
       - After pressing `task-T1`, a Text matching `/attempt 1 · sonnet · failed/` exists.
     - `pane: a BLOCKED report shows the reason, the needs-you line and toasts once` (was "…turns the dot claude"):
       - Spawn T1 and mount. End `a1` with `'done\nSTATUS: BLOCKED\nFILES CHANGED:\n- none\nVERIFICATION:\n$ x\nok\nDEVIATIONS:\n- none\nNOTES:\n- fixture for T2 missing'`.
       - `world.toasts` is `['principia: T1 BLOCKED']`, and the glyph colour of `task-T1` is `'claude'`.
       - `task-T1` `.text` matches `/^  ⚠ T1 Write the parser tests +sonnet +\d+s BLOCKED$/`.
       - `reason-task-T1` `.text` is `'    └ fixture for T2 missing'`, and `needs` `.text` is `'⚠ needs you: T1 BLOCKED'`.
     - `pane: the first task spawn opens the pane once`: expect `world.opens` toEqual `[{ id: PANE_ID, title: PANE_TITLE, columns: 56 }]` (both checks).
     - `pane: the progress command opens the pane when it is not shown`: expect `[expect.objectContaining({ id: PANE_ID, columns: 56 })]`.
     - `pane: the pane draws on the desktop surface`: `rowOf(ui, 'task-T1')` is defined and its glyph colour is `'warning'`.
  5. Leave every other test as it is, including the empty-pane, status-line, close and `progressPanel off` tests.
- **Acceptance criteria**:
  - [ ] `grep -c "dotOf\|'●'" tests/progress-pane.test.tsx` → 0.
  - [ ] The two new tests (`a running task shows its latest tool call`, `a retry folds into the task row`) exist, and the renamed ones carry the names above.
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\((pass|fail)\) pane:'` → the row, card, retry, BLOCKED, open and desktop tests fail, because the pane still draws dots and opens without `columns`. `pane: with no plan and no agents it says so`, `pane: session start registers progress and lists docs/changes`, `pane: the status line counts waves, done and running tasks` and the `progressPanel off` test pass.
- **Don't**:
  - Edit files not listed under Files.
  - Change `setup()` beyond the spawn stub of step 3.
  - Assert an exact spinner frame or an exact elapsed time in this file.

### T4: Update the docs and bump the version to 0.6.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `README.md`, the `/progress` table row (line 48). Replace `one dot per subagent, grouped by wave and task and coloured by state; press a dot for its card.` with `one row per task, grouped by wave, with its state, model, time and current tool call; press a row for its card.`
  2. `docs/wiki/commands.md`, section `## /progress`. Replace the whole `- **Dots.** …` bullet with these two bullets:
     ```md
     - **Rows.** With an approved plan active, every task is a row under its wave: a state glyph (`◐` running, turning once a second; `✓` done; `⚠` BLOCKED; `✗` FAILED or failed; `⊘` killed; `○` not started) in its colour, the task ID, the title, the model and the elapsed time of the latest attempt. A running task shows its current tool call on the line below (`└ Edit view.tsx`); a blocked or failed one shows the reason from its report's NOTES. A retry folds into the same row as `×2→opus`. Agents without a task ID sit under `Other`.
     - **Progress and attention.** The plan and each wave carry a bar of tasks done (`▰▰▰▱▱▱ 3/6`). While anything is blocked, failed or killed, a `⚠ needs you:` line under the plan bar names it. When the pane runs out of rows, finished waves fold to one line, oldest first. `/progress` asks the dock for 56 columns.
     ```
  3. In the same section, in the `- **Card.** …` bullet, replace `Click a dot (or Tab to it and press Enter) for its card: task, agent, model, state, elapsed time, tokens (in/out/cache), the last five tool calls and the executor's STATUS line.` with `Click a row (or Tab to it and press Enter) for its card, under the row: agent, model, state, elapsed time, tokens (in/out/cache), the STATUS line and its reason, the last five tool calls, and one line per earlier attempt.`
  4. `.claude-plugin/plugin.json`:
     - Set `"version": "0.6.0"`.
     - In `"description"`, replace `A live plan-progress pane (/progress) shows each subagent as a dot, grouped by wave and task.` with `A live plan-progress pane (/progress) shows one row per task, grouped by wave, with its state, model, time and current tool call.`
  5. `.claude-plugin/marketplace.json`: set the plugin's `"version": "0.6.0"`.
- **Acceptance criteria**:
  - [ ] `grep -n -i 'dot' README.md docs/wiki/commands.md .claude-plugin/plugin.json` → no line about the progress pane.
  - [ ] `grep -c '"version": "0.6.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 each.
- **Verify**: `grep -n -i 'dot' README.md docs/wiki/commands.md .claude-plugin/plugin.json; grep -c '"version": "0.6.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json; claude plugin validate .` → the first grep prints nothing; both files count 1; validate may fail only on type errors in `tests/` (other tasks of this wave), not on the manifest.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other part of the README or the wiki.
  - Touch the status-line text `principia ● wave 2/3 …` in the wiki.

### T5: Implement the reason and the row helpers in the model

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `types/index.d.ts` (modify)
  - `hooks/progress/model.ts` (modify)
  - `tests/progress-model.test.ts` (read: the tests to make pass)
- **Instructions**:
  1. In `types/index.d.ts`, add `reason?: string` to `AgentDot`, right after `statusLine?: ReportStatus`. Change nothing else there.
  2. In `hooks/progress/model.ts`, add every export of Conventions → Shared contract B, with exactly those names, signatures and rules. Give each a one-line `/** */` doc. Add `PlanTask` to the type import from `'../../types'`.
  3. In `endAgent`, compute `const reason = status === 'BLOCKED' || status === 'FAILED' ? parseReason(end.answer) : undefined` and add `...(reason === undefined ? {} : { reason })` to the settled dot.
  4. Add a bullet to the file-top JSDoc: `- Derives what a pane row shows: the task's latest attempt, its glyph, its bar and why it needs the person.`
  5. Build `TaskRow` objects without `undefined` fields (spread pattern), so `toEqual` against objects without those keys passes.
- **Acceptance criteria**:
  - [ ] Every `model:` test passes, the 12 new ones included.
  - [ ] `taskState`, `summarize`, `alertsFor`, `reconcile` and `DOT_COLOR` are unchanged (`git diff` shows no edit inside them).
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\(fail\) model:|^\(pass\) model:' | sort | uniq -c | sort -rn | head; claude plugin test . 2>&1 | grep -c '^(fail) model:'` → no `(fail) model:` lines (count 0). The layout and pane files may still fail: T6 and T7 fix them.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T1.
  - Rename `AgentDot`, `DOT_COLOR` or any existing export.
  - Add a runtime import from `'claude-code'` to `model.ts`.

### T6: Implement the pure layout module

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T5
- **Files**:
  - `hooks/progress/layout.ts` (create)
  - `tests/progress-layout.test.ts` (read: the tests to make pass)
  - `hooks/progress/model.ts` (read: helpers to reuse)
  - `hooks/progress/view.tsx` (read: the current `fit` to copy)
- **Instructions**:
  1. Create `layout.ts`, following Conventions → Shared contract C exactly: exports, line order, keys, row format, sub-lines, card, folding and legend.
  2. Start the file with a JSDoc bullet list:
     ```
     /**
      * principia progress pane: the pure layout.
      *
      * - layoutPane turns the pane state into lines: header, plan bar, needs-you line, one block per
      *   wave (a row per task, its tool call or reason, its open card), the Other rows and a legend.
      * - Rows fit `bodyColumns - 1` cells; below 44 columns they drop the model and time.
      * - Fully done waves fold to one line, oldest first, while the lines exceed the pane's rows.
      *
      * Every function is pure: no `$`, no timers, and inputs are never mutated.
      */
     ```
  3. Import only types (`import type`) from `'../../types'`. Import values from `'./model'`: `DOT_COLOR`, `STATE_GLYPH`, `STATE_WORD`, `spinnerFrame`, `bar`, `taskRow`, `agentRow`, `needsYou`, `summarize`, `taskState`, `formatDuration`, `formatTokens` and `modelLabel`.
  4. Name the numbers as documented `UPPER_SNAKE` constants: `ROW_SLACK = 1`, `WIDE_MIN_COLUMNS = 44`, `PLAN_BAR_CELLS = 16`, `WAVE_BAR_CELLS = 6`, `MODEL_CELLS = 6`, `TIME_CELLS = 5`, `NEEDS_RESERVE = 4`, `NEEDS_LABEL_LIMIT = 20` (the last one only if `needsYou` does not already slice).
  5. Build each wave as a block of lines first, then concatenate the blocks, so that folding replaces a block.
- **Acceptance criteria**:
  - [ ] Every `layout:` test passes.
  - [ ] Every `model:` test still passes.
  - [ ] `grep -c "from 'claude-code'" hooks/progress/layout.ts` → 0.
- **Verify**: `claude plugin test . 2>&1 | grep -c -E '^\(fail\) (layout|model):'` → 0, and `claude plugin test . 2>&1 | grep -c '^(pass) layout:'` → 11.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T2.
  - Change `view.tsx` (T7 does).
  - Measure string width by anything other than `.length`.

### T7: Draw the pane from the layout and request 56 columns

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3, T6
- **Files**:
  - `hooks/progress/view.tsx` (modify: rewrite)
  - `hooks/progress/index.tsx` (modify)
  - `hooks/progress/layout.ts` (read)
  - `tests/progress-pane.test.tsx` (read: the tests to make pass)
- **Instructions**:
  1. Rewrite `view.tsx` per Conventions → Shared contract D.
     - Keep the export `renderPane($, e, s, toggleCard)`, where `s` is the `PaneState` type imported from `./layout`. Re-export it with `export type { PaneState } from './layout'`.
     - Remove the old constants: `UNSCHEDULED`, `OPEN_CIRCLE`, `LEGEND_STATES`, `LEGEND_TAIL` and the local `fit`.
     - Change the file-top JSDoc to say it maps `layoutPane`'s lines to `Box`, `Text` and `Button`, and that it reads state it is handed and never writes; a press goes to `toggleCard`.
  2. Each segment `Text` gets the key `${line.key}-${i}` and only the props its segment sets: `color`, `dimColor` (when `dim`), `weight="bold"` (when `bold`).
  3. In `index.tsx`:
     - Add `/** The dock width the pane asks for, in columns. */ const PANE_COLUMNS = 56` next to `PANE_TITLE`.
     - Pass `columns: PANE_COLUMNS` in both `$.ui.open` calls: the `command.run` handler and the auto-open in `agent.spawn`.
     - Change the card atom's shape tag from `'card-1'` to `'card-2'`.
     - Change the file-top bullet `- Keeps four values: the active plan, one dot per subagent, the dot whose card is open and the time.` to `- Keeps four values: the active plan, one dot per subagent, the row whose card is open and the time.`
     - Rename the toggle callback's parameter from `id` to `key` (the logic stays the same).
- **Acceptance criteria**:
  - [ ] Every test passes: `claude plugin test .` ends with `0 fail` and `90 pass` across 5 files (65 before, plus 12 model, 11 layout and 2 pane tests).
  - [ ] `claude plugin validate .` exits 0.
  - [ ] `grep -c "'●'" hooks/progress/view.tsx` → 0, and `grep -c 'columns: PANE_COLUMNS' hooks/progress/index.tsx` → 2.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | tail -4` → `✔ Validation passed`, then `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T1, T2 or T3.
  - Change the status line, the toasts, the tick, `reconcile` or `plan.ts`.
  - Put anything but `Text` children inside a `Button`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T4 | Tests are red for the stated reasons (missing exports, a missing module, dots still drawn); `(pass) plan:` count is 7; T4's greps pass |
| 2 | T5 | `grep -c '^(fail) model:'` on the test output → 0 |
| 3 | T6 | 0 `(fail) layout:` / `(fail) model:` lines, 11 `(pass) layout:` |
| 4 | T7 | `claude plugin validate .` exit 0, `claude plugin test .` → `0 fail` |

## Final verification

- `claude plugin validate .` → `✔ Validation passed` (criterion 11).
- `claude plugin test .` → `0 fail`, with `model:`, `layout:`, `pane:` and `plan:` tests present (criteria 1–10). Criteria 1, 3, 4, 5, 8, 9 and 10 are pinned by the `layout:` tests at 56 and 32 columns. Criteria 2, 3, 6 and 8 are pinned by the `pane:` tests (activity line, BLOCKED reason, card, `columns: 56`).
- `grep -c 'clock.every' hooks/progress/*.ts*` → 1: still only the 1 s tick (criterion 7).
- `grep -n -i 'dot' README.md docs/wiki/commands.md .claude-plugin/plugin.json` → nothing about the pane (criterion 11).
- Manual check, in a fullscreen terminal at least 110 columns wide:
  1. Run `/reload-plugins`.
  2. In a scratch repo, approve a two-wave plan of three trivial tasks and say "implement the plan".
  3. Check that the pane opens docked at about 56 columns and that rows replace the dots.
  4. Check that the running glyph turns once a second and its `└` line follows the tool calls.
  5. Check that a done task freezes its time, the bars fill, and pressing a row opens its card under it.
  6. Check that `/progress` closes and reopens the pane.

## Closing

1. Run every command of Final verification; stop and report at the first failure.
2. Set `status: done` in `docs/changes/progress-task-rows/plan.md`.
3. Post the block of `## Commit` for the user (this repo has no git principle, so agents do not commit).

## Commit

```bash
git add hooks/progress/model.ts hooks/progress/layout.ts hooks/progress/view.tsx hooks/progress/index.tsx types/index.d.ts tests/progress-model.test.ts tests/progress-layout.test.ts tests/progress-pane.test.tsx README.md docs/wiki/commands.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/progress-task-rows
git commit -F - <<'EOF'
feat(progress): one row per task in the progress pane (v0.6.0)

Replace the pane's per-agent dots with one row per plan task: a state
glyph with its colour (a spinner while running), the task ID, title,
model and elapsed time of the latest attempt. A running task shows its
current tool call below it; a blocked or failed one shows the reason
from its report's NOTES, and a retry folds into the row as x2->opus.
The plan and every wave carry a done/total bar, a needs-you line names
what is blocked, failed or killed, and finished waves fold when the
pane runs out of rows. Pressing a row opens its card with every
attempt. /progress asks the dock for 56 columns.

A new pure module, layout.ts, turns the state into lines, so the
exact text of the pane is tested without mounting it.
EOF
```
