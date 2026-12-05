---
status: done
slug: plan-progress-panel
created: 2026-11-14
lane: feature
mode: classic
---

# Plan: Live plan-progress pane for principia

> After approval: write this file to `docs/changes/plan-progress-panel/plan.md` with `status: approved` before dispatching any task. Decisions were taken through dialogs (no `decisions/` files); Tree of Thought was skipped at the user's request (no `tree.md`).

## Context

When the user runs "implement the plan", principia's orchestrator (Opus) dispatches tasks to `principia:executor` / `principia:executor-fast` subagents in waves. Today the only way to see where the run stands (which wave, which tasks are running, done, blocked or failed, on which model, at what token cost) is to scroll the transcript, and principia has no visual that shows its orchestration to other users. This change adds a pane beside the chat, built with the Claude Code mod API inside principia's own hooks module. Every subagent is a dot, coloured by state, grouped by wave and task when an approved plan is active; pressing a dot opens a card with its live activity. Approach: lifecycle events (`agent.spawn`, `tool.call`, `turn.complete`) update one state atom instantly, and a 5 s reconcile against `$.agent.list()` repairs missed ends.

## Success criteria

1. With an approved plan active, the pane draws one row per wave and one slot per task; a task with no agent yet is a hollow `○`. Every subagent is a dot: under its task when its Agent `description` starts with `T<n>` (e.g. `T3: add parser`), otherwise in an `Other` row (`Agents` when no plan is active).
2. Dot colours: running `warning` (yellow), done `success` (green), blocked `claude` (orange), failed `error` (red), killed `inactive` (grey), from the agent's end reason and its report's `STATUS:` line; a retry adds a second dot to the same task.
3. A dot changes on the spawn or end event itself; a 5 s reconcile with `$.agent.list()` repairs a dot stuck on running.
4. Pressing a dot (click or Enter) opens one card: task title, agent type, model, state, elapsed time, tokens (in/out/cache), the last 5 tool calls (live), the STATUS line, and an `Open transcript` button that calls `$.ui.view({ agentId })`; pressing the dot again closes it.
5. Toasts for BLOCKED, FAILED, killed, an Opus retry, and an agent running longer than `slowAgentMinutes` (default 10); each fires once per dot.
6. The header shows wave n/m, tasks done/total, and token and duration totals per wave and for the plan; no `$` figures anywhere.
7. The pane opens by itself when the first agent with a task ID spawns under an active plan (once per plan); `/progress` toggles it at any width; the status line reads `principia ● wave 2/3 · 4/7 done · 1 running` while a plan runs.
8. No new model tokens beyond the task-ID line: the orchestration section stays ≤ 1100 characters (test) and no tool is registered.
9. `claude plugin validate .` and `claude plugin test .` pass, with new tests for the parser, the state model, the pane and the alerts.
10. `progressPanel: off` registers none of the pane's hooks: no pane, no status line, no toasts.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What to build | A principia plan-progress pane | Fits the repo; the mod API supports live panes | dialog |
| 2 | Problems to solve | Where it stands, catch trouble, showcase, cost per task | User marked all four as musts; user's idea: one dot per agent, colour = state, click expands | dialog |
| 3 | What a dot is | Every subagent; grouped by wave/task when a plan is active; hollow dots for tasks not started | Works for plan runs and for /grill's research agents | dialog |
| 4 | Click behaviour | Inline card plus `Open transcript` button | Quick look without leaving the chat, full transcript one press away | dialog |
| 5 | Agent→task link | Orchestrator starts each executor's Agent description with the task ID; budget test 1000→1100 | Exact and cheap; unmatched agents go to `Other` | dialog |
| 6 | States | Executor states (agent end reason + STATUS line); orchestrator's Verify re-run not tracked | Verify pass/fail is ambiguous (red tests expected in wave 1, prose Verify lines) | dialog |
| 7 | Alerts | In-terminal toasts only | User choice; nothing leaves the terminal | dialog |
| 8 | Cost | Tokens + duration only, no dollars | User choice; a price table goes stale | dialog |
| 9 | Opening | Auto-open on the first task spawn under an active plan; `/progress` toggles; status-line summary | Unasked panes draw only from 144 columns; the command and status line cover narrow terminals | dialog |
| 10 | Packaging | Inside principia; `register.ts` → `register.tsx`, panel in `hooks/progress/`; `progressPanel` and `slowAgentMinutes` userConfig; v0.4.0 | One install; the task-ID convention ships with the panel | dialog |
| 11 | Approach | Events + 5 s reconcile (branch C) | Instant and self-healing; plan-file ledger (D) races the orchestrator's edits | dialog (Tree of Thought skipped) |
| 12 | Active plan | Newest approved: this session's ExitPlanMode / write of `docs/changes/*/plan.md` with `status: approved`; else a scan at session start and on `/progress` | A run resumed the next day still groups its dots | dialog |

## Out of scope

- A progress tool the model calls, or any prompt text beyond the task-ID line, because Codex made `update_plan` opt-in and Cline deprecated Focus Chain over stale state and token cost.
- Tracking whether the orchestrator's own Verify re-run passed, because it cannot be read reliably from Bash results.
- Dollar costs, because the user chose tokens and time only.
- Native desktop notifications, because the user chose toasts only.
- Restoring a past session's dots, because only the plan structure is re-read.
- Writing progress back into plan.md, because it races the orchestrator's edits.
- Polishing the desktop, VS Code and mobile surfaces, because the terminal is the target; tests only check the desktop draws without error.
- Live activity cards for teammates running in their own terminal panes, because they run no loop here; they appear as dots with their status only.

## Risks and open questions

- The mod API is early access and its types are regenerated per build (2.1.325 today): a future release may rename a field. Mitigation: every observer ends in `.catch(($, e, next) => next(e))`, so a break degrades to "no pane", never a blocked spawn or tool call.
- The test kit may not be able to raise `turn.complete` or `command.run` directly. Mitigation: T5 looks it up in the `claude-code/testing` declarations; a case the kit cannot express is covered by the pure-model tests of T3 and reported under DEVIATIONS.
- The orchestrator may forget the task ID in a description. Mitigation: the dot falls back to the `Other` row; the instruction is in both the system section and the plan-approval reminder.
- A pane opened unasked is not drawn below 144 columns. Mitigation: `/progress` (any width) and the status-line summary.
- Another plugin may already hold a `/progress` command or the pane id. Mitigation: unique pane id `principia-progress`; if `$.command.register` refuses `progress`, T10 reports BLOCKED and the orchestrator renames it to `principia-progress` (an edit in T10's files and the docs of T9).
- A 1 s redraw while agents run. Mitigation: the engine throttles redraws; the tick writes the `now` atom only while at least one dot is running.

## Tolerances

None: no test asserts a floating-point number; token counts and durations are exact integers.

## Conventions

- **Repo**: the repository root (a Claude Code plugin; no package.json, no node_modules, no new dependencies).
- **Style** (match `hooks/register.ts`): TypeScript, two-space indent, no semicolons, single quotes, trailing commas, `UPPER_SNAKE` constants with `/** */` docs, a file-top JSDoc listing what the file does, `//` comments only for why, early-return guards. Every observer hook ends in `.catch(($, e, next) => next(e))` with a `//` comment saying a failure never blocks the event.
- **Mod API reference**: `/tmp/claude-1000/bundled-skills/2.1.325/1a5b281c4a3d36a44ca155813a00a455/plugin-authoring/types/claude-code.d.ts` (~24k lines: grep it for the name, e.g. `'turn.complete'`, `export type AgentSpawnResult`, `ButtonProps`, `PaneOpenArgs`; the test kit `claude-code/testing` is declared near its end). If that path is gone, find it with `ls /tmp/claude-1000/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts`. Complete examples: `.../plugin-authoring/examples/pane.tsx`, `pane-state.d.ts`, `pane.test.tsx`, `band.tsx`. Long-form guide: `.../plugin-authoring/reference.md`. A larger real mod: `~/.claude/plugins/cache/jdsjh-mods/extra-mods/0.7.0/hooks/register.tsx` and its `tests/extra-mods.test.tsx`.
- **Shared names** (used by several tasks; never rename): plugin `principia`; pane id `principia-progress`; pane title `principia · progress`; command `progress`; state atoms `{ plugin: 'principia', key: 'plan' | 'agents' | 'card' | 'now' }`; types in `types/index.d.ts`; pure modules `hooks/progress/plan.ts` and `hooks/progress/model.ts` (no `$`, no runtime import from `'claude-code'`, only `import type`).
- **Commands**: `claude plugin validate .` (manifest, hooks, type check; exit 0 = ok) and `claude plugin test .` (runs every `tests/*.test.ts(x)`; prints `(pass) <name>` / `(fail) <name>` lines, exits 1 on any failure). Run both from the repo root. New test names start with `plan: `, `model: ` or `pane: ` so one file's results can be grepped.
- **Commits**: executors never commit. `git mv` (staging a rename) is allowed only where a task says so.

## Tasks

### T1: Add the state contract and the manifest options

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `types/index.d.ts` (create)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. Create `types/index.d.ts` with exactly this content:
     ```ts
     /** principia's plan-progress pane: the values it keeps in $.state, and the shapes its pure modules share. */

     export type DotState = 'pending' | 'running' | 'done' | 'blocked' | 'failed' | 'killed'
     export type ReportStatus = 'DONE' | 'BLOCKED' | 'FAILED'
     export type AlertKind = 'blocked' | 'failed' | 'killed' | 'opus-retry' | 'slow'

     export type PlanTask = { id: string; title: string; agent?: string; model?: string }
     export type PlanWave = { label: string; taskIds: string[] }
     export type ParsedPlan = {
       path: string
       slug: string
       title: string
       status: string
       tasks: PlanTask[]
       waves: PlanWave[]
       autoOpened: boolean
     }

     export type TokenCounts = { input: number; output: number; cacheRead: number; cacheWrite: number }
     export type ToolActivity = { toolUseId: string; tool: string; summary: string; isDone: boolean; isError: boolean }
     export type AgentDot = {
       agentId: string
       taskId?: string
       description: string
       agentType: string
       model: string
       state: Exclude<DotState, 'pending'>
       startedAt: number
       endedAt?: number
       statusLine?: ReportStatus
       tokens?: TokenCounts
       activity: ToolActivity[]
       alerted: AlertKind[]
     }

     export type SpawnFacts = { agentId: string; description: string; agentType: string; model: string }
     export type EndFacts = {
       agentId: string
       reason: 'answer' | 'aborted' | 'refusal' | 'error'
       answer: string
       tokens?: TokenCounts
       model?: string
     }
     export type AgentListEntry = {
       id: string
       description: string
       type: string
       status: 'pending' | 'running' | 'waiting' | 'idle' | 'completed' | 'failed' | 'killed'
     }

     declare module 'claude-code' {
       interface PluginState {
         principia: {
           plan: Shaped<ParsedPlan | null>
           agents: Shaped<AgentDot[]>
           card: Shaped<string | null>
           now: Shaped<number>
         }
       }
     }
     ```
  2. In `.claude-plugin/plugin.json`: set `"version"` to `"0.4.0"`; append to the end of `"description"` the sentence ` A live plan-progress pane (/progress) shows each subagent as a dot, grouped by wave and task.`; append `"progress-pane"` to `"keywords"`; add `"types": "./types/index.d.ts"` after `"keywords"`; inside `"userConfig"`, after `"executorModel"`, add:
     ```json
     "progressPanel": {
       "type": "string",
       "title": "Plan-progress pane",
       "description": "Show the live plan-progress pane, its status line and its toasts. 'off' registers none of them.",
       "default": "on",
       "options": ["on", "off"]
     },
     "slowAgentMinutes": {
       "type": "string",
       "title": "Slow-agent toast (minutes)",
       "description": "Toast when a subagent has run this many minutes. 'off' never toasts.",
       "default": "10",
       "options": ["5", "10", "20", "off"]
     }
     ```
  3. In `.claude-plugin/marketplace.json`: set the plugin's `"version"` to `"0.4.0"`.
- **Acceptance criteria**:
  - [ ] `types/index.d.ts` exists with the content above.
  - [ ] Both JSON files are valid JSON and read version `0.4.0`.
  - [ ] `executorModel` is unchanged.
- **Verify**: `claude plugin validate . && grep -c '"0.4.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → validate exits 0; each file count 1.
- **Don't**:
  - Edit files not listed under Files.
  - Change `executorModel` or any existing key's value other than `version` and `description`.

### T2: Write the plan-parser tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-plan.test.ts` (create)
- **Instructions**:
  1. Import `{ expect, test } from 'claude-code/testing'` and `{ parsePlan } from '../hooks/progress/plan'`. The function under test is `parsePlan(text: string, path: string): ParsedPlan | null`, where `ParsedPlan` is `{ path, slug, title, status, tasks: { id, title, agent?, model? }[], waves: { label, taskIds: string[] }[], autoOpened }` (declared in `types/index.d.ts`). Tests take `($, on)` like `tests/principia.test.ts` but use neither.
  2. Its contract, which the tests pin down:
     - Tasks: every line `### T<n>: <title>` starts a task (`id` `T<n>`, `title` trimmed). Inside the task's block (until the next line starting `## ` or `### `), the bullet `- **Agent**: <value>` sets `agent` to the value's first whitespace-separated token, and `- **Model**: <value>` sets `model` to its first token. Other bullets are ignored.
     - Waves: only rows of the first Markdown table after the heading `## Execution waves` (until the next `## ` heading). The header row (first cell `Wave`) and the separator row (`---`) are skipped. `label` is the first cell trimmed; `taskIds` are every `T\d+` token in the second cell, in order.
     - Tasks that no wave lists go, in task order, into one final wave labelled `unscheduled` (none added when every task is listed; all tasks when there is no waves section).
     - `status`: the `status:` value of a leading `---` frontmatter block, else `''`. `slug`: the frontmatter `slug:` value; else the parent folder's name when the path ends in `/docs/changes/<folder>/plan.md`; else the file's basename without `.md`.
     - `title`: the text after `# Plan:` on the first such line; else the text of the first `# ` heading; else the slug.
     - `path` is the argument; `autoOpened` is `false`. CRLF line endings parse the same as LF. No task → `null`.
  3. Write these tests, each name starting `plan: `, with inline fixtures:
     - `plan: a template plan parses tasks, agents, models and waves`: frontmatter `status: approved`, `slug: demo`; `# Plan: Demo change`; tasks `### T1: Write the parser tests` (`- **Model**: sonnet`, `- **Agent**: principia:executor`), `### T2: Rename the module` (`haiku`, `principia:executor-fast`), `### T3: Implement the parser` (`sonnet`, `principia:executor`, `- **Depends on**: T1, T2`); a waves table with header `| Wave | Tasks (in parallel) | Gate before the next wave |`, separator, rows `| 1 | T1, T2 | tests red |` and `| 2 | T3 | all green |`; then `## Final verification`. Path `/r/docs/changes/demo/plan.md`. Expect the full object with `toEqual`.
     - `plan: deviations a real plan shows are tolerated`: frontmatter with `status: done` and no slug; a blockquote line `> **Pending: T3.** T1–T2 are done.` under the title; a task bullet `- **Depends on**: T1, and the four files existing`; a bullet `- **Verify**: the eval command of T2 → ok`; waves rows `| 1 | T1, T2 | ok |` and `| later | T3 | Only after the user saves |`; then a `## Tolerances` section with a table row `| T9 | 1e-6 |`. Path `/r/docs/changes/hogwarts/plan.md`. Expect `slug` `hogwarts`, `status` `done`, waves `[{ label: '1', taskIds: ['T1','T2'] }, { label: 'later', taskIds: ['T3'] }]` (the Tolerances table adds nothing).
     - `plan: a plan-mode file without frontmatter or waves`: starts `# Plan: Panel`, then `## Decision 01: x` with text, then `### T1: A` and `### T2: B`, no waves section. Path `/home/u/.claude/plans/i-want-deep.md`. Expect `status` `''`, `slug` `i-want-deep`, waves `[{ label: 'unscheduled', taskIds: ['T1','T2'] }]`.
     - `plan: tasks missing from the waves table are unscheduled`: tasks T1, T2; waves row `| 1 | T1 | g |` → waves `[{ label: '1', taskIds: ['T1'] }, { label: 'unscheduled', taskIds: ['T2'] }]`.
     - `plan: T1 and T10 are told apart`: tasks `### T1: One`, `### T10: Ten`; row `| 1 | T1, T10 | g |` → `taskIds` `['T1','T10']`, two tasks.
     - `plan: CRLF line endings parse the same`: the first fixture with `\n` replaced by `\r\n` → `toEqual` the same expected object.
     - `plan: text without tasks is not a plan`: `# Notes\n\nnothing here` → `null`.
- **Acceptance criteria**:
  - [ ] 7 tests, each named `plan: ...`, asserting the exact values above.
  - [ ] The file fails now because `hooks/progress/plan.ts` does not exist.
- **Verify**: `claude plugin test . 2>&1 | grep -A3 'progress-plan.test.ts'` → an error that `../hooks/progress/plan` cannot be found (red), and `claude plugin test . 2>&1 | grep -c '^(pass)'` → at least 12 (the old tests still pass apart from those T4 changes).
- **Don't**:
  - Edit files not listed under Files.
  - Create `hooks/progress/plan.ts` or any stub of it.

### T3: Write the state-model tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-model.test.ts` (create)
- **Instructions**:
  1. Import `{ expect, test } from 'claude-code/testing'`, the types from `'../types'`, and from `'../hooks/progress/model'`: `taskIdOf, parseStatusLine, addSpawn, endAgent, addActivity, finishActivity, reconcile, taskState, summarize, statusLineText, alertsFor, formatTokens, formatDuration, modelLabel, activitySummary, DOT_COLOR`. All are pure functions over the types of `types/index.d.ts`; arrays are never mutated (each returns a new array).
  2. Contract the tests pin down (one `test` per bullet group, names starting `model: `):
     - `taskIdOf(description)`: the `T<n>` at the start of the trimmed description, else `undefined`. `'T3: add parser'`→`'T3'`; `'T12 add'`→`'T12'`; `'  T4: x'`→`'T4'`; `'Explore code'`→`undefined`; `'Txt'`→`undefined`.
     - `parseStatusLine(answer)`: the last line matching `^STATUS:\s*(DONE|BLOCKED|FAILED)\b` (multiline), else `undefined`. `'x\nSTATUS: BLOCKED\nFILES CHANGED: none'`→`'BLOCKED'`; `'no status'`→`undefined`; `'STATUS: FAILED\n...\nSTATUS: DONE'`→`'DONE'`.
     - `addSpawn(agents, facts, now)`: appends `{ ...facts, taskId: taskIdOf(facts.description), state: 'running', startedAt: now, activity: [], alerted: [] }` (`taskId` key omitted when undefined is fine; compare with `toMatchObject`). If a dot with that `agentId` exists, returns one dot for it with `state: 'running'` and its other fields kept (no duplicate).
     - `endAgent(agents, end, now)`: for the dot with `end.agentId`: `reason` `'aborted'`→`killed`; `'error'` or `'refusal'`→`failed`; `'answer'`→ by `parseStatusLine(end.answer)`: `DONE`→`done`, `BLOCKED`→`blocked`, `FAILED`→`failed`, none→`done`. Sets `endedAt: now`, `statusLine`, `tokens` (when given), `model` (when given), and every activity entry `isDone: true`. An unknown `agentId` returns an equal array.
     - `addActivity(agents, agentId, act)` keeps only the last 5 entries of that dot (add 7 → entries 3–7); unknown `agentId` → equal array. `finishActivity(agents, agentId, toolUseId, isError)` sets that entry `isDone: true, isError`.
     - `reconcile(agents, list, now)`: for each `AgentListEntry`: a dot with state `running` and entry `completed`→`done` (`endedAt: now`); `failed`→`failed`; `killed`→`killed`; other statuses leave it. An entry with status `pending`, `running` or `waiting` and no dot adds a running dot (`description` and `agentType` from the entry, `model: ''`, `taskId: taskIdOf(description)`, `startedAt: now`). An unknown `completed` entry adds nothing. A `done` dot with entry `running` stays `done`.
     - `taskState(agents, taskId)`: the state of the dot with that `taskId` and the largest `startedAt` (last in the array on a tie); `'pending'` when none. Dots T2 `failed` (startedAt 1) and T2 `running` (startedAt 2) → `'running'`.
     - `summarize(plan, agents, now)` returns `{ waveIndex, waveCount, tasksDone, tasksTotal, running, waves: { label, tokens, durationMs }[], totalTokens, totalDurationMs }`. A task is done when `taskState` is `done`. `waveIndex` is the 1-based index of the first wave with a task not done, or `waveCount` when all are done. `running` counts every running dot. A dot's tokens are `input + output + cacheRead + cacheWrite`. A wave's `tokens` sums the dots whose `taskId` is in that wave; its `durationMs` is the latest `endedAt ?? now` minus the earliest `startedAt` among those dots (0 with none). The totals use every dot with a `taskId` in the plan. With `plan` null: `waveIndex 0, waveCount 0, tasksDone 0, tasksTotal 0, waves []`, totals over all dots. Fixture: plan waves `1: T1, T2`, `2: T3`; T1 done (start 1000, end 5000, tokens 100/50/0/0), T2 done (start 2000, end 9000, tokens 10/5/1000/0) → wave 1 `{ label: '1', tokens: 1165, durationMs: 8000 }`, `waveIndex 2`, `tasksDone 2`, `tasksTotal 3`. With T2 still running → `waveIndex 1`, `tasksDone 1`, `running 1`.
     - `statusLineText(plan, agents, now)`: with a plan and at least one dot whose `taskId` is a plan task: `principia ● wave <waveIndex>/<waveCount> · <tasksDone>/<tasksTotal> done · <running> running`; when every task is done: `principia ● plan done · <n>/<n>`. Otherwise, with running dots: `principia ● <running> running`. Otherwise `undefined`. E.g. `'principia ● wave 1/2 · 1/3 done · 1 running'`.
     - `alertsFor(agents, now, slowMs)` returns `{ toasts: string[], agents }`; each dot alerts at most once per kind (the kind is added to its `alerted`). Label = `taskId`, else the description cut to 30 characters. Texts: `principia: T2 BLOCKED`, `principia: T2 FAILED`, `principia: T2 killed`, `principia: T2 running for 10 min` (running, `slowMs` not null, `now - startedAt >= slowMs`; minutes = `Math.floor((now - startedAt) / 60000)`), `principia: T4 retried on Opus` (a dot with `modelLabel(model) === 'opus'` whose `taskId` has an earlier dot). Calling again with the returned agents gives no toasts. `slowMs` null → no slow toast. A failed dot with no `taskId` and description `Explore code` → `principia: Explore code FAILED`.
     - `formatTokens`: `950`→`'950'`, `18234`→`'18.2k'`, `2500000`→`'2.5M'`. `formatDuration`: `42000`→`'42s'`, `65000`→`'1m05s'`, `252000`→`'4m12s'`, `3780000`→`'1h03m'`.
     - `modelLabel`: `'claude-sonnet-5-5'`→`'sonnet'`, `'opus'`→`'opus'`, `'claude-haiku-5-5'`→`'haiku'`, `'inherit'`→`'inherit'`, `''`→`''` (the first of `opus|sonnet|haiku|fable` found, case-insensitive, else the input).
     - `activitySummary(tool, input)`: `Bash` → the first 40 characters of `input.command`; `Read`/`Edit`/`Write`/`NotebookEdit` → the basename of `input.file_path` (`'/a/b/parser.py'`→`'parser.py'`); `Grep`/`Glob` → `input.pattern`; anything else → `''`.
     - `DOT_COLOR` equals `{ pending: 'subtle', running: 'warning', done: 'success', blocked: 'claude', failed: 'error', killed: 'inactive' }`.
- **Acceptance criteria**:
  - [ ] One test per bullet group above (at least 14), each named `model: ...`, with the exact values given.
  - [ ] The file fails now because `hooks/progress/model.ts` does not exist.
- **Verify**: `claude plugin test . 2>&1 | grep -A3 'progress-model.test.ts'` → an error that `../hooks/progress/model` cannot be found (red).
- **Don't**:
  - Edit files not listed under Files.
  - Create `hooks/progress/model.ts` or any stub of it.

### T4: Raise the orchestration budget and expect the task-ID line (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify)
- **Instructions**:
  1. In the test `the orchestration section stays within its budget`, change `toBeLessThanOrEqual(1000)` to `toBeLessThanOrEqual(1100)`.
  2. In the test `the system prompt carries the orchestration section, last and session-scoped`, add after the last `expect`: `expect(last?.text).toMatch(/task ID/)`.
  3. In the test `an approved plan carries the orchestrate reminder`, add after the last `expect`: `expect(r.context?.some(c => c.includes('task ID'))).toBe(true)`.
- **Acceptance criteria**:
  - [ ] Exactly these three edits; no other line changes.
- **Verify**: `claude plugin test . 2>&1 | grep '^(fail)'` → exactly two failures: `the system prompt carries the orchestration section, last and session-scoped` and `an approved plan carries the orchestrate reminder` (plus any failures from the other new test files of this wave).
- **Don't**:
  - Edit files not listed under Files.
  - Change any other test or the hooks module.

### T5: Write the pane and wiring tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-pane.test.tsx` (create)
  - `tests/principia.test.ts` (read: the `spawnInput` factory to copy)
  - `/tmp/claude-1000/bundled-skills/2.1.325/1a5b281c4a3d36a44ca155813a00a455/plugin-authoring/examples/pane.test.tsx` (read: the pattern)
- **Instructions**:
  1. These tests drive the whole plugin through the engine stubs, as `examples/pane.test.tsx` does: nothing sits beneath the plugin, so each `on(...)` in a test stands for the engine, and a `$` call the plugin makes is answered by a test hook returning `{ value }`. Find in the types file (Conventions) how the test kit: raises `turn.complete` and `command.run`; observes the plugin's `$.ui.toast`, `$.ui.status`, `$.ui.open`, `$.ui.close`, `$.ui.view`, `$.ui.panes`, `$.command.register`, `$.agent.list`, `$.fs.list`, `$.fs.read`, `$.fs.stat` calls (each `$` call is an op event `on('<noun>.<method>', ...)`); mounts the pane (`$.ui.mount`), presses a Button by key, and advances the clock (`mock.clock`). Record captured calls in arrays.
  2. The behaviour under test (implemented later in `hooks/progress/index.tsx` and `view.tsx`):
     - At `session.start` the plugin registers the command `progress`, lists `<cwd>/docs/changes` (stub `fs.list` to answer `[]` unless a test needs a plan), and starts a 1 s timer.
     - An active plan comes from a main-thread `ExitPlanMode` tool call whose result is `{ plan: <text>, isAgent: false, filePath: '/p/plan.md' }`: raise it with `$.tool.call({ tool: 'ExitPlanMode' })` and a test `tool.call` hook answering that result. Use as plan text a template plan with tasks `T1: Write the parser tests`, `T2: Rename the module`, `T3: Implement the parser` and waves `| 1 | T1, T2 | g |`, `| 2 | T3 | g |`.
     - A subagent is spawned with `$.agent.spawn(spawnInput({ description: 'T1: Write the parser tests', subagentType: 'principia:executor' }))` and a test `agent.spawn` hook answering `{ model: 'sonnet', agentId: 'a1' }`.
     - Pane (mount with `plugin: 'principia'`, `component: 'Pane'`, `requestId: 'principia-progress'`, props like the example's with `title: 'principia · progress'`): each dot is a `Button` with key `dot-<agentId>`, `plain`, holding one `Text` `●` whose `color` is `warning` running, `success` done, `claude` blocked, `error` failed, `inactive` killed. A task with no dot draws a `Text` `○`. Rows start with a `Text` `Wave <label>` (`Unscheduled` for the `unscheduled` wave), and `Other` for agents without a plan task (`Agents` when no plan is active). With no plan and no agents: a `Text` `No agents yet. Approve a plan or start a subagent.`
     - Pressing `dot-a1` opens its card: a `Text` containing `principia:executor · sonnet · running`, and a `Button` with key `open-a1` labelled `Open transcript`, whose press calls `$.ui.view({ agentId: 'a1' })`. Pressing `dot-a1` again removes the card.
     - The first spawn whose description has a task ID, while a plan is active, calls `$.ui.open({ id: 'principia-progress', title: 'principia · progress' })` once; a second such spawn does not open it again.
     - The status line: after the T1 spawn, the last `$.ui.status` text is `principia ● wave 1/2 · 0/3 done · 1 running`.
     - When subagent `a1` ends (`turn.complete` with `agentId: 'a1'`, `reason: 'answer'`, `answer: 'done\nSTATUS: BLOCKED'`), exactly one `$.ui.toast` with text `principia: T1 BLOCKED` is made, and the dot's `Text` colour becomes `claude`.
     - The command `progress` opens the pane when it is not shown (`$.ui.panes` answers `[]`) and closes it with `$.ui.close({ id: 'principia-progress' })` when it is shown (`$.ui.panes` answers `[{ id: 'principia-progress', title: 'principia · progress', isShown: true, isFocused: false, isPlaced: true }]`).
     - With `test(name, { options: { progressPanel: 'off' } }, ...)`: after `session.start`, the T1 spawn and the `ExitPlanMode` call, no `ui.open`, `ui.status` or `ui.toast` call was made, and no `command.register` for `progress`.
  3. Write one test per bullet above (at least 8), each named `pane: ...`, plus `pane: the pane draws on the desktop surface` (mount with `surface: 'desktop'` and find `dot-a1`). If the kit cannot raise an event a test needs (for example `turn.complete`), keep the test out, and say which one and why under DEVIATIONS in your report; the model tests cover that logic.
- **Acceptance criteria**:
  - [ ] At least 9 tests named `pane: ...` asserting the exact keys, texts and colours above.
  - [ ] The file fails now (the plugin has no pane yet).
- **Verify**: `claude plugin test . 2>&1 | grep -cE '^\(fail\) pane:'` → at least 1 (red), or a load error of `progress-pane.test.tsx`; the tests in `tests/principia.test.ts` are unaffected.
- **Don't**:
  - Edit files not listed under Files.
  - Write any code under `hooks/`.
  - Assert on painted terminal output; assert on elements (`find`, `text`, `props`).

### T6: Implement the plan parser

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2
- **Files**:
  - `hooks/progress/plan.ts` (create)
  - `tests/progress-plan.test.ts` (read)
- **Instructions**:
  1. Export `parsePlan(text: string, path: string): ParsedPlan | null`, with `import type { ParsedPlan, PlanTask, PlanWave } from '../../types'`. No runtime imports.
  2. Implement exactly this contract: normalise `\r\n` to `\n`. Tasks: every line `### T<n>: <title>` starts a task; inside its block (until the next line starting `## ` or `### `), `- **Agent**: <value>` sets `agent` to the value's first whitespace-separated token, and `- **Model**: <value>` sets `model` to its first token. Waves: only rows of the first Markdown table after the `## Execution waves` heading (until the next `## ` heading); skip the header row (first cell `Wave`) and the separator (`---`); `label` = first cell trimmed, `taskIds` = every `/T\d+/g` match in the second cell, in order. Tasks no wave lists go, in task order, into a final wave `{ label: 'unscheduled' }` (none when every task is listed). `status` = the leading frontmatter's `status:` value, else `''`. `slug` = frontmatter `slug:`, else the folder name when the path matches `/docs/changes/<folder>/plan.md`, else the basename without `.md`. `title` = the text after `# Plan:` on the first such line, else the first `# ` heading, else the slug. `autoOpened: false`. No task → `null`.
  3. File-top JSDoc: one line saying what it parses and that it tolerates the deviations real plans show.
- **Acceptance criteria**:
  - [ ] Every `plan: ` test passes.
  - [ ] `parsePlan` never throws on arbitrary text (returns `null` for no tasks).
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\((pass|fail)\) plan:'` → 7 lines, all `(pass)`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T2.
  - Import anything at runtime (no `'claude-code'` value import, no Node modules).

### T7: Implement the state model

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T3
- **Files**:
  - `hooks/progress/model.ts` (create)
  - `tests/progress-model.test.ts` (read: it is the contract)
- **Instructions**:
  1. Types: `import type { AgentDot, AgentListEntry, AlertKind, DotState, EndFacts, ParsedPlan, ReportStatus, SpawnFacts, ToolActivity } from '../../types'`. No runtime imports. Every function is pure and returns new arrays and objects; never mutate inputs.
  2. Export, with these signatures:
     ```ts
     export const DOT_COLOR: Record<DotState, string> // { pending: 'subtle', running: 'warning', done: 'success', blocked: 'claude', failed: 'error', killed: 'inactive' }
     export function taskIdOf(description: string): string | undefined
     export function parseStatusLine(answer: string): ReportStatus | undefined
     export function addSpawn(agents: AgentDot[], facts: SpawnFacts, now: number): AgentDot[]
     export function endAgent(agents: AgentDot[], end: EndFacts, now: number): AgentDot[]
     export function addActivity(agents: AgentDot[], agentId: string, act: ToolActivity): AgentDot[]
     export function finishActivity(agents: AgentDot[], agentId: string, toolUseId: string, isError: boolean): AgentDot[]
     export function reconcile(agents: AgentDot[], list: AgentListEntry[], now: number): AgentDot[]
     export function taskState(agents: AgentDot[], taskId: string): DotState
     export type ProgressSummary = { waveIndex: number; waveCount: number; tasksDone: number; tasksTotal: number; running: number; waves: { label: string; tokens: number; durationMs: number }[]; totalTokens: number; totalDurationMs: number }
     export function summarize(plan: ParsedPlan | null, agents: AgentDot[], now: number): ProgressSummary
     export function statusLineText(plan: ParsedPlan | null, agents: AgentDot[], now: number): string | undefined
     export function alertsFor(agents: AgentDot[], now: number, slowMs: number | null): { toasts: string[]; agents: AgentDot[] }
     export function formatTokens(n: number): string
     export function formatDuration(ms: number): string
     export function modelLabel(model: string): string
     export function activitySummary(tool: string, input: Record<string, unknown>): string
     ```
  3. Behaviour: exactly the contract the tests in `tests/progress-model.test.ts` assert. Read them first; where a test and this list disagree, stop and report BLOCKED. Key rules: the task ID is `^T\d+\b` on the trimmed description; the STATUS line is the last multiline match of `^STATUS:\s*(DONE|BLOCKED|FAILED)\b`; end reason `aborted`→killed, `error`/`refusal`→failed, `answer`→ by STATUS (none→done); activity keeps the last 5; reconcile maps list `completed`/`failed`/`killed` onto running dots only and adds running dots for unseen `pending`/`running`/`waiting` entries; a task's state is its latest dot's (largest `startedAt`, last on ties), `pending` with none; alerts fire once per kind per dot.
- **Acceptance criteria**:
  - [ ] Every `model: ` test passes.
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\(fail\) model:'` → no output, and `claude plugin test . 2>&1 | grep -cE '^\(pass\) model:'` → at least 14.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T3.
  - Use `$`, timers or any I/O in this module.

### T8: Rename the hooks module and add the task-ID line

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T4
- **Files**:
  - `hooks/register.ts` → `hooks/register.tsx` (rename)
  - `hooks/hooks.json` (modify)
- **Instructions**:
  1. Run `git mv hooks/register.ts hooks/register.tsx`.
  2. Set `hooks/hooks.json` to `{ "modules": ["./register.tsx"] }`.
  3. In `hooks/register.tsx`, in the `ORCHESTRATION` template, insert this line right after the line that starts `- Make every executor prompt self-contained:`:
     ```
     - Start each executor's Agent description with its task ID, e.g. \`T3: add parser\`.
     ```
     (inside the template literal, so the backticks are escaped as `\``, like the existing ones).
  4. In `REMINDER`, change `'independent tasks in parallel and dependent ones in waves, with self-contained prompts. ' +` to `'independent tasks in parallel and dependent ones in waves, with self-contained prompts. ' +` followed by a new line `"Start each executor's Agent description with its task ID (T3: ...). " +`.
- **Acceptance criteria**:
  - [ ] `hooks/register.ts` no longer exists; `hooks/register.tsx` holds the previous content plus the two insertions.
  - [ ] Every test in `tests/principia.test.ts` passes, including the budget (≤ 1100).
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | awk '/^tests\/principia.test.ts:/{f=1;next} /^tests\//{f=0} f' | grep -c '^(fail)'` → validate exits 0; count `0`.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other wording of `ORCHESTRATION` or `REMINDER`, or any hook.

### T9: Document the pane

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/concepts.md` (modify)
- **Instructions**:
  1. `README.md` line 24: replace `one ~230-token section` with `one ~245-token section`, and after `two agent descriptions.` insert ` The plan-progress pane costs no model tokens.`
  2. `README.md` Commands table: after the `/verify` row (line 47), insert:
     `| [\`/progress\`](https://github.com/neuton8/principia/wiki/Commands#progress) | Shows or hides the live plan-progress pane: one dot per subagent, grouped by wave and task and coloured by state; press a dot for its card. Opens by itself when an approved plan starts. |`
  3. `docs/wiki/commands.md`: in the list at the top, insert `- [/progress](#progress)` after `- [implement the plan](#implement-the-plan)`. Insert this section just before the line `## /verify`:
     ```md
     ## /progress

     Shows or hides the plan-progress pane, a pane beside the chat that follows the agents of the session live. It opens by itself when the first task of an approved plan is dispatched (from 144 terminal columns; at any width with `/progress`).

     - **Dots.** Every subagent is a dot: yellow running, green done, orange BLOCKED, red FAILED or failed, grey killed. With an approved plan active, dots sit in rows by wave under their task (`T3 ●`), tasks not started are hollow (`○`), and a retry adds a dot to the same task. Agents without a task ID sit in the `Other` row.
     - **Card.** Click a dot (or Tab to it and press Enter) for its card: task, agent, model, state, elapsed time, tokens (in/out/cache), the last five tool calls and the executor's STATUS line. `Open transcript` switches the main view to that agent.
     - **Header and status line.** Wave n/m, tasks done/total, tokens and duration per wave and for the plan; the status line reads `principia ● wave 2/3 · 4/7 done · 1 running`.
     - **Toasts.** BLOCKED, FAILED, killed, a retry on Opus, and an agent running longer than `slowAgentMinutes`.
     - **Which plan.** The plan approved in this session (ExitPlanMode, or `docs/changes/<slug>/plan.md` written with `status: approved`); failing that, the newest `docs/changes/*/plan.md` with `status: approved`.
     - **How it links agents to tasks.** The orchestration rule tells the orchestrator to start each executor's Agent description with its task ID (`T3: add parser`).
     ```
  4. `docs/wiki/commands.md`, table under `## Plugin maintenance`: after the `executorModel` row insert:
     `| \`/config\` → principia → \`progressPanel\` | to turn the plan-progress pane, its status line and its toasts \`on\` (default) or \`off\` |`
     `| \`/config\` → principia → \`slowAgentMinutes\` | when to toast a long-running subagent: \`5\`, \`10\` (default), \`20\` or \`off\` |`
  5. `docs/wiki/concepts.md`, section `### Hooks`: replace `` `hooks/register.ts` registers three hooks: `` with `` `hooks/register.tsx` registers three orchestration hooks, and the plan-progress pane's hooks unless `progressPanel` is `off`: ``. In the `prompt.compose` row replace `(~230 tokens)` with `(~245 tokens)` and after `self-contained prompts,` insert ` each executor's Agent description starting with its task ID,`. Append these rows to that table:
     `| \`agent.spawn\`, \`tool.call\`, \`turn.complete\` (pane) | Observe each subagent's start, tool calls and end, and update the plan-progress pane, its status line and its toasts. They never change or block the event. |`
     `| \`session.start\`, \`command.run\`, \`ui.render\` (pane) | Register \`/progress\`, find the newest approved plan, run a 1 s timer (elapsed time, a 5 s reconcile with the agent list, slow-agent toasts), and draw the pane. |`
- **Acceptance criteria**:
  - [ ] `grep -c 'Commands#progress' README.md` → 1; `grep -c '^## /progress' docs/wiki/commands.md` → 1; `grep -c 'progressPanel' docs/wiki/commands.md docs/wiki/concepts.md` → at least 1 each; `grep -c 'register.tsx' docs/wiki/concepts.md` → 1.
- **Verify**: `grep -c 'Commands#progress' README.md && grep -c '^## /progress' docs/wiki/commands.md && grep -c '245-token' README.md` → `1`, `1`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword other lines of these documents.

### T10: Wire the pane: state, hooks and drawing

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T5, T6, T7, T8
- **Files**:
  - `hooks/progress/view.tsx` (create)
  - `hooks/progress/index.tsx` (create)
  - `hooks/register.tsx` (modify: one import, one call, the file-top doc)
  - `tests/progress-pane.test.tsx` (read: it is the contract)
- **Instructions**:
  1. Read `tests/progress-pane.test.tsx`, `examples/pane.tsx`, `examples/band.tsx` (Conventions for paths), and in the types file: `AgentSpawnInput`, `AgentSpawnResult`, `TurnCompleteFields`, `ModelUsage`, `ToolCallResult`, the Agent and ExitPlanMode tool results, `ButtonProps`, `PaneOpenArgs`, `UiPane`, `$.ui.view`, `$.agent.list`, `$.fs.list`/`read`/`stat`, `FsEntry`, `$.clock.every`.
  2. `hooks/progress/index.tsx` exports `registerProgress(on: On, options: Record<string, unknown>): void` (`import type { On } from 'claude-code'`). If `options.progressPanel === 'off'`, return without registering anything. `slowMs` = `Number(options.slowAgentMinutes) * 60000` for `'5' | '10' | '20'`, `null` for `'off'`, `600000` otherwise. State: four atoms (`import { atom, read, update } from 'claude-code'`): `plan` (`null`, shape `'plan-1'`), `agents` (`[]`, shape `'agents-1'`), `card` (`null`, shape `'card-1'`), `now` (`0`, shape `'now-1'`), each `{ plugin: 'principia', key } as const`. Constants `PANE_ID = 'principia-progress'`, `PANE_TITLE = 'principia · progress'`, `COMMAND = 'progress'`. A helper `refresh($)` reads `plan` and `agents`, sets `$.ui.status(statusLineText(plan, agents, $.clock.now()))`, then runs `alertsFor(agents, now, slowMs)`: it writes the returned agents and `$.ui.toast(text)` for each toast. Hooks, each an observer ending in `.catch(($, e, next) => next(e))`:
     - `session.start`: `await $.command.register({ name: COMMAND, description: "Show or hide principia's plan-progress pane" })`; when `plan` is null, set it to `await findNewestApprovedPlan($, e.cwd)`; start `$.clock.every(1000, tick)`; `return next(e)`. `tick`: when any dot is running, write `now` = `$.clock.now()`; every 5th tick, `reconcile` with `await $.agent.list()` (map `AgentInfo` to `AgentListEntry`); then `refresh($)`.
     - `findNewestApprovedPlan($, cwd)`: `$.fs.list(cwd + '/docs/changes')` (null on any error), every directory entry except `archive`, read `<dir>/plan.md` (skip on error), `parsePlan`, keep `status === 'approved'`, pick the largest `mtimeMs` from `$.fs.stat`; null when none.
     - `classic.SessionStart` with `source === 'clear'` (as in extra-mods `hooks/register.tsx` around lines 1379-1388): reset `agents` to `[]` and `card` to `null`, keep `plan`.
     - `command.run` `{ command: COMMAND }`: if `plan` is null, rescan; if `(await $.ui.panes()).some(p => p.id === PANE_ID && p.isShown)`, `await $.ui.close({ id: PANE_ID })` and return `{ text: 'Plan-progress pane closed.' }`; else `await $.ui.open({ id: PANE_ID, title: PANE_TITLE })` and return `{ text: 'Plan-progress pane opened.' }`.
     - `agent.spawn`: `const r = await next(e)`; if `r` has `deny` or no `agentId`, return `r`. Else `addSpawn` with `{ agentId: r.agentId, description: e.description, agentType: e.subagentType, model: r.model }`; if the dot has a task ID, a plan is active and `!plan.autoOpened`, call `void $.ui.open({ id: PANE_ID, title: PANE_TITLE })` and write the plan with `autoOpened: true`; `refresh($)`; return `r`.
     - `tool.call` (no matcher): if `e.agentId` names a dot, `addActivity` (`activitySummary(e.tool, e)`, `isDone: false`) before `next`, then `finishActivity` with `ran.isError === true` after. On the main thread (`!e.agentId`): `ExitPlanMode` with no `deny`, no `isError` and no `result.awaitingLeaderApproval` → `parsePlan(ran.result.plan, ran.result.filePath ?? 'plan-mode')`; `Write` or `Edit` whose `file_path` matches `/\/docs\/changes\/[^/]+\/plan\.md$/` and succeeded → parse `e.content` (Write) or `await $.fs.read(e.file_path)` (Edit), and keep it only when `status === 'approved'`. A new plan replaces the old one; same `path` keeps `autoOpened`. Return `ran` unchanged.
     - `turn.complete`: when `e.agentId` is set, `endAgent` with `{ agentId, reason, answer, tokens, model }` (tokens from `e.usage`: `input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`; `model` from `e.usage?.model`), then `refresh($)`. Return `next(e)` as `band.tsx` does.
     - `ui.render` `{ component: 'Pane', requestId: PANE_ID }`: `return renderPane($, e, { plan: await read($, planAtom), agents: await read($, agentsAtom), card: await read($, cardAtom), now: Math.max(await read($, nowAtom), $.clock.now()) }, id => update($, cardAtom, c => (c === id ? null : id)))`. Never write state inside the render hook; writes happen only in press handlers.
  3. `hooks/progress/view.tsx` exports `renderPane($, e, s, toggleCard)`, using `const { Box, Text, Button } = $.ui.resolve(e)` and the model's helpers. It draws: a header `Text` (bold) `<plan.title> · wave <w>/<W> · <done>/<total> done · <formatTokens(totalTokens)> tok · <formatDuration(totalDurationMs)>`, or `Agents · <running> running` with no plan; one row (`Box flexDirection="row"`) per wave: `Text` `Wave <label>` (`Unscheduled` for `unscheduled`), then per task a `Text` `<id>` followed by its dots, or a `Text` `○` coloured `DOT_COLOR.pending` when it has none, then a dim `Text` with the wave's tokens and duration; a row `Other` (or `Agents` with no plan) for dots whose `taskId` is not a plan task, drawn only when there are such dots; each dot `<Button key={'dot-' + d.agentId} plain onPress={() => toggleCard(d.agentId)}><Text color={DOT_COLOR[d.state]}>●</Text></Button>`; with no plan and no dots, only `Text` `No agents yet. Approve a plan or start a subagent.`; the open card (when `s.card` names a dot): `Text` `<taskId> · <task title>` (or the description), `Text` `<agentType> · <modelLabel(model)> · <state> · <formatDuration((endedAt ?? now) - startedAt)>`, `Text` `tokens in <x> · out <y> · cache <cacheRead + cacheWrite>` when tokens are known, `Text` `STATUS: <statusLine>` when known, one `Text` per activity entry `<'…' running | '✓' done | '✗' error> <tool> <summary>`, and `<Button key={'open-' + agentId} onPress={() => void $.ui.view({ agentId })}>Open transcript</Button>`; last, a dim legend `Text`. Truncate long titles to `e.props.bodyColumns`.
  4. `hooks/register.tsx`: add `import { registerProgress } from './progress'` (resolve to `./progress/index.tsx`; use `'./progress/index'` if the bare folder does not resolve), call `registerProgress(on, options)` as the last statement of `register`, and add a line to the file-top doc: `* Plus, unless progressPanel is 'off', the plan-progress pane (hooks/progress/).`
- **Acceptance criteria**:
  - [ ] Every test in every file passes (`plan:`, `model:`, `pane:` and `tests/principia.test.ts`).
  - [ ] `claude plugin validate .` exits 0 and reports no refused hook.
  - [ ] No `$.tool.register` call, and no change to the `prompt.compose` section.
- **Verify**: `claude plugin validate . && claude plugin test .` → validate exits 0; the test summary reads `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T2, T3, T4 or T5.
  - Register a tool, add prompt text, or touch the three existing hooks beyond the one import and call.
  - Write state inside a `ui.render` hook.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T4, T5 | `claude plugin validate .` exits 0; `progress-plan`, `progress-model` and `progress-pane` fail for the stated reason (missing module or pane); in `tests/principia.test.ts` exactly the two expectations T4 added fail |
| 2 | T6, T7, T8, T9 | all `plan:` and `model:` tests pass; `tests/principia.test.ts` passes; T9's greps match |
| 3 | T10 | `claude plugin validate .` exits 0 and `claude plugin test .` reports `0 fail` |

## Final verification

- `claude plugin validate .` → exit 0 (criterion 9).
- `claude plugin test .` → `0 fail`, with `plan:`, `model:` and `pane:` tests present (criteria 1–7, 9, 10).
- `grep -c "task ID" hooks/register.tsx` → 2, and the budget test passes at ≤ 1100 characters; `grep -c 'tool.register' hooks/progress/*.ts*` → 0 (criterion 8).
- Manual, in a terminal of at least 144 columns: run `/reload-plugins`; in a scratch git repo, approve a two-wave plan of three trivial tasks and say "implement the plan". Check that the pane opens by itself, dots turn yellow then green under their tasks, hollow dots fill as tasks start, the status line follows, clicking a dot opens its card, `Open transcript` switches the view, `/progress` closes and reopens the pane, and setting `progressPanel` to `off` in `/config` removes pane, status line and toasts (criteria 1–7, 10).

## Closing

1. Run every command of Final verification; stop and report at the first failure.
2. Set `status: done` in `docs/changes/plan-progress-panel/plan.md`.
3. Post the block of `## Commit` for the user (this repo has no git principle, so agents do not commit).

## Commit

```bash
git add hooks/hooks.json hooks/register.tsx hooks/progress/plan.ts hooks/progress/model.ts hooks/progress/view.tsx hooks/progress/index.tsx types/index.d.ts .claude-plugin/plugin.json .claude-plugin/marketplace.json tests/principia.test.ts tests/progress-plan.test.ts tests/progress-model.test.ts tests/progress-pane.test.tsx README.md docs/wiki/commands.md docs/wiki/concepts.md docs/changes/plan-progress-panel
git commit -F - <<'EOF'
feat(progress): live plan-progress pane (v0.4.0)

Add a pane beside the chat that shows every subagent as a dot,
coloured by state and grouped by wave and task when an approved plan
is active. Pressing a dot opens a card with its model, tokens, elapsed
time, last tool calls and STATUS line, and can switch the view to the
agent's transcript. Lifecycle hooks update the state at once and a 5 s
reconcile with the agent list repairs missed ends. Toasts flag
BLOCKED, FAILED, killed, Opus retries and slow agents; /progress
toggles the pane and the status line summarises the run.

The orchestration rule now asks for the task ID at the start of each
executor's Agent description, so the pane can place its dot; the
section's budget test moves to 1100 characters. The hooks module
becomes register.tsx. New options: progressPanel, slowAgentMinutes.
EOF
```
