---
status: done
slug: status-line-menu
created: 2026-11-15
lane: feature
mode: classic
extras: [tree-of-thought]
---

# Plan: principia's own status line and "◆ principia ▲" menu

> The decisions came from dialogs, so there are no `decisions/` files. The approach was branched in `tree.md`.

## Context

The user runs the third-party extra-mods plugin mainly for two things. One is its status row under the prompt: `model · folder · branch │ ctx bar │ 5h bar (resets) │ 7d bar (resets)`. The other is a corner tab that opens a menu. principia should ship both itself, so the user can disable extra-mods and get everything from one plugin.

The row lives in the engine's single `PromptHint` slot. extra-mods also claims that slot and never passes it on, so principia's row shows only when extra-mods is disabled. That is accepted.

Approach (branch A of `tree.md`): two new sibling modules, each with the same pure model/layout/view split as `hooks/progress/`. `hooks/statusline/` draws the row and the tab. `hooks/menu/` is a `principia-menu` pane with three tabs: Progress, General and Settings. The plan-progress pane stays as it is, except that its atoms move to a shared file and its plain status text yields to the new row.

## Success criteria

1. With `statusLine` on (the default) and extra-mods disabled, the row under the prompt reads `model · folder · branch │ ctx [bar] N% │ 5h [bar] N% (resets 2h36m) │ 7d [bar] N% (resets 2d06h) ◆ principia ▲`.
   - Each bar is 10 cells.
   - Colours come from the theme: `success` below 70, `warning` from 70 to 89, `error` at 90 and above.
2. On a narrow terminal the row first drops the bars, then the reset times (the 5h reset goes last), then splits into two rows. It is never wider than the viewport minus the engine's 22-column mode label. Tests check this at 160, 120, 80 and 60 columns.
3. While a plan runs, the row adds `wave i/k · d/t done · r running`, and the plain `$.ui.status` text is not set. When the engine's hint shows a background-tasks pill, it stays visible as a button that runs `/tasks`.
4. Pressing the tab, or typing `/principia`, opens the menu pane. It has three tabs:
   - **Progress:** the plan summary, plus a toggle for the plan-progress pane.
   - **General:** model, effort, the current permission mode (read-only), the default mode for new sessions, and the Shift+Enter toggle.
   - **Settings:** `executorModel`, `progressPanel`, `slowAgentMinutes` and `statusLine`.
5. The Shift+Enter toggle adds or removes only the `"shift+enter": "chat:newline"` entry of the `Chat` context in `~/.claude/keybindings.json`, and keeps every other entry. On a terminal other than kitty, Ghostty, WezTerm or iTerm2, the menu says to use Ctrl+J, or `\` then Enter.
6. With `statusLine: off`, the engine draws its own row and the old plain status text comes back. `claude plugin validate .` and `claude plugin test .` pass, including the 97 existing tests. Tests that check the plain status text now run with `statusLine: 'off'`.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What principia ships | The status row plus a "◆ principia ▲" tab that opens a principia menu | The user asked for "a tab like this mod", and the screenshot shows the whole row | dialog |
| 2 | Relation to extra-mods | Replace it. principia takes the `PromptHint` slot; with both enabled, extra-mods wins and principia's row is hidden. No detection, no warning | "Just use it as a plugin": the user disables extra-mods. `PromptHint` has one instance, and extra-mods loads first and never calls `next` | dialog |
| 3 | Menu sections | Progress, General, Settings | Principia's own data and settings, plus the general controls the user loses with extra-mods | dialog |
| 4 | General tab | extra-mods' Mode tab (model, effort, current mode read-only, default mode for new sessions) plus a Shift+Enter toggle | The user's pick | dialog |
| 5 | Shift+Enter | Write or remove `shift+enter → chat:newline` in `~/.claude/keybindings.json`, check the terminal, and show the fallbacks | A mod cannot rebind keys. The user's Terminator (VTE) sends the same byte for Enter and Shift+Enter, so it only works in kitty, Ghostty, WezTerm and iTerm2 | dialog |
| 6 | Row segments | The core, plus the plan segment and the background-tasks pill. No cache state, no cost | The user's pick. Taking the slot hides the engine's pill unless it is redrawn | dialog |
| 7 | Where settings live | A new userConfig field, `statusLine` (`on`/`off`, default `on`), set from the menu with `$.config.set` | Matches the three existing fields and shows in `/config`. A change reloads the plugin | dialog |
| 8 | Language | English only | Same as the rest of principia | dialog |
| 9 | Approach | A: sibling modules `hooks/statusline/` and `hooks/menu/`; progress pane untouched | Scores 45/48 against 41 for a single tabbed pane: full marks on every must-have, and no rework of the v0.7 pane | `tree.md` |
| 10 | Setters | Model: `$.config.set({ key: 'model' })`. Default mode: `$.config.set({ key: 'permissionMode' })`. Effort: `$.command.run({ command: 'effort', args })`. Current mode: `permission_mode` from `classic.UserPromptSubmit` / `classic.PostToolUse` | These are the supported routes in v2.1.325: there is no effort config row and no mode getter. Better than extra-mods' per-step override and its direct writes to `settings.json` | lookup |
| 11 | Plain status text | Not set while `statusLine` is on; the old behaviour comes back when it is off | The row already shows the plan segment. Showing both would duplicate it | criteria |
| 12 | Colours | Theme keys (`success`, `warning`, `error`, `subtle`), not hex | They follow the user's theme, as the progress pane does | conventions |
| 13 | extra-mods code | Nothing copied; ideas reimplemented against the public API | extra-mods has no license | research |
| 14 | Progress toggle in the menu | Runs `/progress` through `$.command.run` | Reuses the existing open/close logic, so the menu keeps no copy of the pane state | design |

## Out of scope

- Zen mode and themes. They are not principia's domain, and they are large.
- Cache-state and session-cost segments. The user did not pick them.
- Portuguese strings. principia is English only.
- Running alongside extra-mods. With extra-mods enabled it keeps the row, with no detection and no warning; the user disables it.
- Configuring Terminator itself so it sends a distinct Shift+Enter. That is a terminal setting outside the plugin.
- Changing the live permission mode from the menu. No supported setter exists, so the menu shows it read-only.
- Merging the progress pane into the menu (branch B of `tree.md`).

## Risks and open questions

- State of the art not surveyed (Web research unchecked). The untested assumption: taking over `PromptHint` from a mod is the best surface, ahead of a command-based `statusLine` script such as the community status-line tools.
- **Which key `$.config.set` uses for principia's own fields.** The DTS says `<plugin>.<field>`, so `principia.statusLine`. An installed plugin might be keyed differently. T7 reads the real prefix from `$.config.list()` and falls back to `principia.`.
- **What a userConfig change does to the open menu.** It reloads principia, and the menu pane may close. This is accepted and checked by hand in Final verification.
- **Second `session.start` hooks need their own matchers.** A repeat with the same matcher throws, and progress already has a `session.start` hook with none. The status line uses `{ isInteractive: true }` and the menu uses `{ cwd: /.*/ }`. If validation rejects one, use `{ cwd: /^/ }`.
- **Glyph widths.** `█ ░ │ ◆ ▲ ▼ ·` are assumed to be one cell wide. A font that draws them wide could wrap the row. Mitigation: the width tests, and a manual check in Terminator.
- **The terminal check is a heuristic.** It reads `TERM_PROGRAM`, which tmux overwrites, and `TERM`. A wrong guess only shows or hides the fallback note.
- **The effort chips may not fit the model.** `xhigh` and `max` may not exist for every model. `/effort` answers with its own message, and the chip just stays unselected.

## Tolerances

None: no test asserts a computed floating-point number. The bar and percent values are integers, checked exactly.

## Conventions

- **Repo**: the repository root, a Claude Code plugin. There is no package.json and no node_modules. Add no dependencies.
- **Style** (match `hooks/progress/*.ts`):
  - TypeScript, two-space indent, no semicolons, single quotes, trailing commas.
  - `UPPER_SNAKE` constants, each with a `/** */` doc.
  - A JSDoc bullet list at the top of each file says what it does.
  - `//` comments only for why.
  - An optional field is left out, never set to `undefined`.
- **Pure modules** (`model.ts`, `layout.ts`, `keybindings.ts`): only `import type` from `'claude-code'`, no `$`, no timers, and inputs are never mutated.
- **State** lives in `$.state` atoms made with `atom(ref, initial, { shape })` from `'claude-code'`. Their keys are declared in `types/index.d.ts` under `PluginState.principia`. Read them with `read($, atom)` and write them with `update($, atom, fn)`. A render hook never writes.
- **Hook safety**: every non-render hook ends with `.catch(($, e, next) => next(e))`, so a failure never blocks the engine. Look at `hooks/progress/index.tsx` for examples.
- **Mod API reference**: `/tmp/claude-1000/bundled-skills/2.1.325/1a5b281c4a3d36a44ca155813a00a455/plugin-authoring/types/claude-code.d.ts`. If it is gone, run `ls /tmp/claude-1000/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts`. Grep it; never read it whole (it has 24k lines). Useful anchors:
  - `PromptHint` props, around line 11320;
  - `SessionUsage`, `SessionRateLimit` and `SessionContextUsage`;
  - `$.config` (around 3343) and `ConfigRow` (around 2065);
  - `$.fs` (around 3475), `$.process.run` (around 3786) and `$.env.get`;
  - `MountTarget` (around 18095), the test mount, which takes `viewport: { columns, rows }`.
- **Do not copy code from extra-mods** (`~/.claude/plugins/cache/jdsjh-mods/extra-mods/`): it has no license.
- **Test files**: `tests/*.test.ts(x)` import `expect`, `mock` and `test` from `'claude-code/testing'`. A test calls `test(name, { options: {...} }, async ($, on) => ...)`. The `on(...)` stubs stand for the engine and answer a `$` call with `{ value }`. See `tests/progress-pane.test.tsx`: `setup` at lines 87-140, `start` at line 161 and `mountPane` at line 184. Start every new test name with its file's prefix (`statusline model: `, `keybindings: `, `menu layout: `, `statusline: `, `menu: `).
- **Commands** (from the repo root):
  - `claude plugin test .` runs every test file. It prints `(pass) <name>` / `(fail) <name>` and a `N pass / N fail` total, and exits 1 on any failure. Baseline: 97 pass, 0 fail, 5 files. While tasks run in parallel, another task's new file may fail. Judge your task by its own test names, with `claude plugin test . 2>&1 | grep '(fail)' | grep '<your prefix>'` → no output.
  - `claude plugin validate .` checks the manifest, the hooks and the types. Exit 0 means OK.
- **Commits**: executors never commit.

### Shared contract (every task builds on these; never rename them)

Types, added to `types/index.d.ts` by T2:

```ts
/** A rate-limit window as the row shows it: whole-window percent used and when it resets (ms since epoch). */
export type LimitReading = { percent: number; resetsAt?: number }

/** What the status row shows, refreshed from $.session after each main-loop response. */
export type StatusSnapshot = {
  model: string        // raw id from $.session.model(), e.g. 'claude-opus-5-5'
  folder: string       // basename of $.session.cwd()
  branch: string       // `git branch --show-current`, '' when not a repo
  ctxPercent: number   // usage.context.percent ?? 0
  fiveHour?: LimitReading  // rateLimits kind 'five_hour'
  sevenDay?: LimitReading  // rateLimits kind 'seven_day'
}

export type MenuTab = 'progress' | 'general' | 'settings'

/** The /config rows the General tab draws as chips. */
export type MenuChoices = { modelValue: string; modelOptions: string[]; modeValue: string; modeOptions: string[] }
```

New `PluginState.principia` keys (T2):

| Key | Type | Initial | Shape tag |
| --- | --- | --- | --- |
| `status` | `Shaped<StatusSnapshot \| null>` | `null` | `status-1` |
| `clock` | `Shaped<number>` | `0` | `clock-1` |
| `mode` | `Shaped<string \| null>` | `null` | `mode-1` |
| `effort` | `Shaped<string \| null>` | `null` | `effort-1` |
| `menuTab` | `Shaped<MenuTab>` | `'progress'` | `menu-tab-1` |
| `menuOpen` | `Shaped<boolean>` | `false` | `menu-open-1` |
| `choices` | `Shaped<MenuChoices \| null>` | `null` | `choices-1` |
| `newline` | `Shaped<boolean \| null>` | `null` | `newline-1` |
| `terminalOk` | `Shaped<boolean>` | `false` | `terminal-ok-1` |

The existing progress keys (already declared in `PluginState`):

| Key | Initial | Shape tag |
| --- | --- | --- |
| `plan` | `null` | `plan-1` |
| `agents` | `[]` | `agents-1` |
| `card` | `null` | `card-2` |
| `now` | `0` | `now-1` |

**Declare atoms where they are used; never import one.** The engine statically scans every hooks file and refuses to load a module whose `read($, x)` / `update($, x, …)` / `$.state.*` reference was not written in that same file. So every file that reads or writes a value declares its own const with the key, initial value and shape tag from the tables above, exactly:

```ts
// Declared here, not imported: the engine's scan accepts only a $.state reference written in this file.
const plan = atom({ plugin: 'principia', key: 'plan' } as const, null, { shape: 'plan-1' })
```

Two files declaring the same key share one value (checked by a probe test). Keep the key, initial value and shape tag identical in every copy. `hooks/statusline/refresh.ts` already declares `status`, and `hooks/menu/open.ts` declares `menuOpen`. There are no shared `state.ts` files.

Ids and names: the menu pane id is `principia-menu` and its title is `principia`. The command is `/principia`. The tab label is `◆ principia ▲` when the menu is closed and `◆ principia ▼` when it is open. The tab button's key is `principia-tab` and the pill button's key is `principia-pill`.

## Tasks

### T1: Silence the plain status text while the row is on

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/progress/index.tsx` (modify)
  - `tests/progress-pane.test.tsx` (modify)
- **Instructions**:
  1. Leave the four atom declarations in `hooks/progress/index.tsx` where they are. (An earlier version of this task moved them to a shared file. That fails, because the engine's scan refuses imported `$.state` references.)
  2. (unused)
  3. In `registerProgress`, add `const ownsRow = options.statusLine !== 'off'` and store it in `Ctx` as `ownsRow: boolean`. In `refresh`, wrap the `$.ui.status(text)` block: when `ctx.ownsRow` is true, never call `$.ui.status`. Keep `ctx.lastStatus` tracking as is. Add one `//` line: "the status row (hooks/statusline) shows the plan while statusLine is on".
  4. In `tests/progress-pane.test.tsx`, add `{ options: { statusLine: 'off' } }` as the second argument of every test that reads `world.statuses` with a non-empty expectation. Today that is the test at line ~366, `pane: the status line counts waves, done and running tasks`, and any other test that asserts `world.statuses.at(-1)`. Leave the `progressPanel: 'off'` test as it is: it still expects `[]`.
  5. Add one test: `pane: no plain status text while the status row is on`. It runs with default options: `setup(on)`, `start($)`, `approvePlan($)`, `$.agent.spawn(T1)`, then `expect(world.statuses).toEqual([])`.
- **Acceptance criteria**:
  - [ ] `test -e hooks/progress/state.ts` fails, and `grep -c "atom(" hooks/progress/index.tsx` → 4, unchanged.
  - [ ] With default options, a running plan sets no `$.ui.status` text. With `statusLine: 'off'`, the texts are exactly as before.
  - [ ] All 97 existing tests plus the new one pass.
- **Verify**: `claude plugin test . 2>&1 | grep -E '\(fail\).*pane:'` → no output, and `claude plugin test . 2>&1 | grep -c '(pass) pane:'` → 19.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other behaviour of the progress pane, its layout or its toasts.
  - Rename the atoms' keys or shape tags.

### T2: Add the plumbing: types, the userConfig field, atoms, the menu opener, the status refresher and stub modules

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `types/index.d.ts` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `hooks/statusline/state.ts` (create)
  - `hooks/statusline/refresh.ts` (create)
  - `hooks/statusline/index.tsx` (create, a stub)
  - `hooks/menu/state.ts` (create)
  - `hooks/menu/open.ts` (create)
  - `hooks/menu/index.tsx` (create, a stub)
  - `hooks/register.tsx` (modify)
- **Instructions**:
  1. **`types/index.d.ts`**:
     - Add the four types `LimitReading`, `StatusSnapshot`, `MenuTab` and `MenuChoices` exactly as written in Conventions → Shared contract, after `AgentListEntry`.
     - Add the nine keys of the contract table to `PluginState.principia`, after `now`, e.g. `status: Shaped<StatusSnapshot | null>`.
  2. **`.claude-plugin/plugin.json`**: add this field to `userConfig`, after `slowAgentMinutes`:
     ```json
     "statusLine": {
       "type": "string",
       "title": "Status line and menu",
       "description": "Draw principia's status row under the prompt (model, folder, branch, context, 5h and 7d limits, plan progress) with the ◆ principia menu tab. 'off' leaves the engine's own line.",
       "default": "on",
       "options": ["on", "off"]
     }
     ```
  3. **`hooks/statusline/state.ts`**:
     - It imports `atom` from `'claude-code'`.
     - It exports `status`, `clock`, `mode` and `effort` with the initial values and shape tags of the contract table. Example: `export const status = atom({ plugin: 'principia', key: 'status' } as const, null, { shape: 'status-1' })`.
     - File-top JSDoc: "principia status row state: the snapshot, the countdown clock, the live permission mode and effort."
  4. **`hooks/menu/state.ts`**: the same pattern for `menuTab` (`'progress'`), `menuOpen` (`false`), `choices` (`null`), `newline` (`null`) and `terminalOk` (`false`), with the shape tags of the table.
  5. **`hooks/menu/open.ts`**:
     ```ts
     import { update } from 'claude-code'
     import type { EngineInterface } from 'claude-code'

     import { menuOpen } from './state'

     /**
      * principia menu: its pane's identity and the one way to open or close it.
      *
      * - toggleMenu closes the pane when it is shown, otherwise opens it focused; menuOpen follows.
      */

     /** The menu pane's id; the progress pane is 'principia-progress'. */
     export const MENU_ID = 'principia-menu'
     /** The menu pane's title. */
     export const MENU_TITLE = 'principia'
     /** The dock width the menu asks for, in columns. */
     export const MENU_COLUMNS = 56
     /** The rows the menu asks for. */
     export const MENU_ROWS = 24

     export async function toggleMenu($: EngineInterface): Promise<void> {
       if ((await $.ui.panes()).some(p => p.id === MENU_ID && p.isShown)) {
         await $.ui.close({ id: MENU_ID })
         await update($, menuOpen, () => false)
         return
       }
       await $.ui.open({ id: MENU_ID, title: MENU_TITLE, columns: MENU_COLUMNS, rows: MENU_ROWS, focus: true, closeOnEscape: true })
       await update($, menuOpen, () => true)
     }
     ```
  6. **`hooks/statusline/refresh.ts`**:
     ```ts
     import { update } from 'claude-code'
     import type { EngineInterface } from 'claude-code'

     import type { LimitReading, StatusSnapshot } from '../../types'
     import { status } from './state'

     /**
      * principia status row: reads the engine's figures into the status snapshot.
      *
      * - Model, cwd and usage come from $.session; the branch from git; a failure leaves the snapshot as it was.
      */

     /** The rate-limit kinds the row shows. */
     const FIVE_HOUR = 'five_hour'
     const SEVEN_DAY = 'seven_day'

     export async function refreshStatus($: EngineInterface): Promise<void> {
       try {
         const [model, cwd, usage] = await Promise.all([$.session.model(), $.session.cwd(), $.session.usage()])
         const git = await $.process.run(['git', '-C', cwd, 'branch', '--show-current']).catch(() => null)
         const limit = (kind: string): LimitReading | undefined => {
           const r = usage.rateLimits.find(l => l.kind === kind)
           if (!r) return undefined
           const at = r.resetsAt === undefined ? NaN : Date.parse(r.resetsAt)
           return Number.isNaN(at) ? { percent: r.percentUsed } : { percent: r.percentUsed, resetsAt: at }
         }
         const fiveHour = limit(FIVE_HOUR)
         const sevenDay = limit(SEVEN_DAY)
         const snap: StatusSnapshot = {
           model,
           folder: cwd.split(/[\\/]/).filter(Boolean).pop() ?? '',
           branch: git && git.exitCode === 0 ? git.stdout.trim() : '',
           ctxPercent: usage.context.percent ?? 0,
           ...(fiveHour ? { fiveHour } : {}),
           ...(sevenDay ? { sevenDay } : {}),
         }
         await update($, status, () => snap)
       } catch {
         // No figures yet (a fresh session, a test without stubs): the row keeps what it had.
       }
     }
     ```
  7. **Stubs**:
     - `hooks/statusline/index.tsx`: `import type { On, Register } from 'claude-code'`, then `export function registerStatusLine(on: On, options: Parameters<Register>[1]): void {}`, with a one-line JSDoc "principia status row: filled in by a later task."
     - `hooks/menu/index.tsx`: the same, with `registerMenu`.
     - If `validate` complains about unused parameters, prefix them with `_`.
  8. **`hooks/register.tsx`**:
     - Add `import { registerMenu } from './menu'` and `import { registerStatusLine } from './statusline'`.
     - After `registerProgress(on, options)`, add `registerStatusLine(on, options)` and `registerMenu(on, options)`.
     - Add to the file-top JSDoc: "Plus, unless statusLine is 'off', the status row (hooks/statusline/); and the /principia menu (hooks/menu/)."
- **Acceptance criteria**:
  - [ ] `claude plugin validate .` exits 0.
  - [ ] `claude plugin test .` → 97 pass, 0 fail, or more passes if wave-1 test files already exist and pass.
  - [ ] `grep -c '"statusLine"' .claude-plugin/plugin.json` → 1.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | grep '(fail)' | grep -vE 'statusline model:|keybindings:|menu layout:'` → validate exits 0, and the grep prints nothing. Failures from T3, T4 and T5's files, which are still being written in parallel, are not T2's.
- **Don't**:
  - Edit files not listed under Files.
  - Bump the version. T8 does it.
  - Add logic to the stubs.

### T3: Build the pure status-row model and its tests

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none. The types it imports come from T2 in the same wave; `import type` is erased at run time.
- **Files**:
  - `hooks/statusline/model.ts` (create)
  - `tests/statusline-model.test.ts` (create)
  - `hooks/progress/model.ts` (read: `statusLineText`)
  - `hooks/progress/layout.ts` (read: `Segment`, `fit`)
- **Instructions**:
  1. `hooks/statusline/model.ts` is pure. It has `import type { StatusSnapshot } from '../../types'`, `import type { AgentDot, ParsedPlan } from '../../types'`, `import { statusLineText } from '../progress/model'`, `import { fit } from '../progress/layout'` and `import type { Segment } from '../progress/layout'`. It exports:
     - `BAR_CELLS = 10`.
     - `MODE_LABEL_COLUMNS = 22`: the columns the engine's permission-mode label takes left of the row.
     - `TAB_CLOSED = '◆ principia ▲'` and `TAB_OPEN = '◆ principia ▼'`.
     - `TAB_COLUMNS = 14`: one space plus the 13-cell label.
     - `barColor(percent: number): string` → `'success'` if `< 70`, `'warning'` if `< 90`, else `'error'`.
     - `barCells(percent: number): number` → `Math.min(BAR_CELLS, Math.max(0, Math.floor(percent * BAR_CELLS / 100)))`.
     - `formatReset(ms: number): string`:
       - `ms <= 0` → `'now'`.
       - `ms < 3_600_000` → `${Math.max(1, Math.floor(ms / 60_000))}m`.
       - `ms < 86_400_000` → `${h}h${mm}m`, with `mm` padded to 2 digits.
       - Otherwise `${d}d${hh}h`, with `hh` padded to 2 digits.
       - Examples: `9_360_000` → `'2h36m'`; `3_900_000` → `'1h05m'`; `194_400_000` → `'2d06h'`; `120_000` → `'2m'`; `-5` → `'now'`.
     - `prettyModel(id: string): string`:
       - Strip a leading `claude-`, a trailing `[...]` and a trailing `-YYYYMMDD`.
       - Split the rest on `-`. The first part, capitalised, is the family; the remaining parts joined with `.` are the version.
       - Return `family version`, or `family` alone when there is no version.
       - Examples: `'claude-opus-5-5'` → `'Opus 5.5'`; `'claude-sonnet-5-5[1m]'` → `'Sonnet 5.5'`; `'claude-haiku-4-5-20251001'` → `'Haiku 4.5'`; `'opus'` → `'Opus'`; `''` → `''`.
     - `planText(plan: ParsedPlan | null, agents: AgentDot[], now: number): string | undefined` → `statusLineText(plan, agents, now)` with its leading `'principia ● '` removed, or `undefined`.
     - `backgroundPill(hint: string): string | null`. The engine's hint shows running background work as `1 shell`, `2 shells`, `2 shells, 1 monitor`, `1 monitor` or `3 background tasks`. Return the first such phrase found, or `null`. A finished tool group reads `ran 2 shell commands`, and that is NOT a pill.
     - `type RowInput = { snap: StatusSnapshot | null; plan?: string; menuOpen: boolean; columns: number; now: number }`.
     - `layoutRow(input: RowInput): Segment[][]`: the row's lines, top to bottom. The view appends the tab to the last line and draws the pill on its own line. The algorithm is below.
  2. **Pieces of `layoutRow`** (exact texts):
     - `SEP = { text: ' │ ', dim: true }`, and `DOT = { text: ' · ', dim: true }`.
     - `head`:
       - `{ text: prettyModel(model), bold: true }`;
       - then, if `folder` is non-empty, `DOT` and `{ text: folder }`;
       - then, if `branch` is non-empty, `DOT` and `{ text: branch, color: 'success' }`.
     - `stat(label, percent, resetsAt | undefined, withBar, withReset)`, with `p = Math.round(percent)` and `c = barColor(p)`:
       - `{ text: label + ' ', dim: true }`;
       - if `withBar`: `{ text: '█'.repeat(barCells(p)), color: c }` and `{ text: '░'.repeat(BAR_CELLS - barCells(p)), dim: true }`. Leave out a part with empty text. The percent then becomes `{ text: ' ' + p + '%', color: c }`.
       - without the bar, the first segment is `{ text: label, dim: true }` and the percent is `{ text: ' ' + p + '%', color: c }`. So `ctx 0%` with no bar has a single space.
       - if `withReset` and `resetsAt` is set: `{ text: ' (resets ' + formatReset(resetsAt - now) + ')', dim: true }`.
     - `stats(level)`: `ctx` (from `ctxPercent`, never a reset), then `5h` (if `fiveHour`), then `7d` (if `sevenDay`), joined by `SEP`. The levels:
       - 0: bars and both resets;
       - 1: no bars, both resets;
       - 2: no bars, the 5h reset only;
       - 3: no bars, no resets.
     - `planSeg = { text: plan, color: 'warning' }`, when `plan` is set.
     - `width(segs)` = the sum of `text.length`.
  3. **Algorithm**:
     - `budget = columns - MODE_LABEL_COLUMNS`.
     - If `snap` is null, return `[[]]`: one empty line, so only the tab draws.
     - **One line**: for level 0 to 3, build `[...head, SEP, ...stats(level), ...(planSeg ? [SEP, planSeg] : [])]`. Return the first line where `width + TAB_COLUMNS <= budget`, as a one-element array.
     - **Two lines** otherwise:
       - `line1 = [...head, ...(planSeg ? [SEP, planSeg] : [])]`. If it is wider than `budget`, drop the plan part. If `head` alone is still wider, use `[{ text: fit(joined head text, budget), bold: true }]`.
       - `line2` = `stats(level)` at the lowest level where `width + TAB_COLUMNS <= budget`. If none fits, use `[{ text: fit(joined level-3 text, budget - TAB_COLUMNS), dim: true }]`.
       - Return `[line1, line2]`.
  4. **Tests** in `tests/statusline-model.test.ts`. Every name starts with `statusline model: `. The fixture: `NOW = 1_000_000_000_000`, and `SNAP = { model: 'claude-opus-5-5', folder: 'principia', branch: 'master', ctxPercent: 0, fiveHour: { percent: 55, resetsAt: NOW + 9_360_000 }, sevenDay: { percent: 76, resetsAt: NOW + 194_400_000 } }`. With `text = (line) => line.map(s => s.text).join('')`, assert exactly:
     - 160 columns, no plan: one line, `'Opus 5.5 · principia · master │ ctx ░░░░░░░░░░ 0% │ 5h █████░░░░░ 55% (resets 2h36m) │ 7d ███████░░░ 76% (resets 2d06h)'`.
     - 120 columns: one line, `'Opus 5.5 · principia · master │ ctx 0% │ 5h 55% (resets 2h36m) │ 7d 76%'`.
     - 80 columns: two lines, `'Opus 5.5 · principia · master'` and `'ctx 0% │ 5h 55% (resets 2h36m) │ 7d 76%'`.
     - 60 columns: two lines, `'Opus 5.5 · principia · master'` and `'ctx 0% │ 5h 55% │ 7d 76%'`.
     - For every case above: the last line's width plus 14 (the tab) is at most `columns - 22`, and every other line's width is at most `columns - 22`.
     - Colours at 160: the 55% segments are `success`, the 76% segments are `warning`, and a `ctxPercent: 95` snapshot gives `error`.
     - At 160 columns with `plan: 'wave 1/2 · 0/3 done · 1 running'`: one line, `'Opus 5.5 · principia · master │ ctx 0% │ 5h 55% (resets 2h36m) │ 7d 76% (resets 2d06h) │ wave 1/2 · 0/3 done · 1 running'`.
     - With no rate limits (`{ ...SNAP, fiveHour: undefined, sevenDay: undefined }`, built without those keys) at 160: `'Opus 5.5 · principia · master │ ctx ░░░░░░░░░░ 0%'`.
     - `snap: null` → `[[]]`.
     - The `formatReset`, `prettyModel` and `barCells` examples from step 1, and `barCells(100) === 10`.
     - `backgroundPill`: `'? for shortcuts · 2 shells, 1 monitor'` → `'2 shells, 1 monitor'`; `'1 shell'` → `'1 shell'`; `'3 background tasks'` → `'3 background tasks'`; `'ran 2 shell commands'` → `null`; `'? for shortcuts'` → `null`.
     - `planText(null, [], 0)` → `undefined`.
- **Acceptance criteria**:
  - [ ] Every listed assertion exists and passes.
  - [ ] `hooks/statusline/model.ts` has no `$`, no timers and no value import from `'claude-code'`.
- **Verify**: `claude plugin test . 2>&1 | grep '(fail)' | grep 'statusline model:'` → no output, and `claude plugin test . 2>&1 | grep -c '(pass) statusline model:'` → at least 12.
- **Don't**:
  - Edit files not listed under Files (only read the progress files).
  - Copy code from extra-mods.
  - Change the expected strings to match the code. If the algorithm and a string disagree, the string is the contract: fix the code.

### T4: Build the pure keybindings merge and its tests

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/menu/keybindings.ts` (create)
  - `tests/menu-keybindings.test.ts` (create)
- **Instructions**:
  1. Background. Claude Code reads `~/.claude/keybindings.json` in this shape:
     ```json
     {
       "$schema": "https://www.schemastore.org/claude-code-keybindings.json",
       "$docs": "https://code.claude.com/docs/en/keybindings",
       "bindings": [
         { "context": "Chat", "bindings": { "shift+enter": "chat:newline" } }
       ]
     }
     ```
     `bindings` is an array of blocks. Each block has a `context` and a map from key to action (a string, or `null` to unbind). User entries are added to the defaults.
  2. `hooks/menu/keybindings.ts` is pure and exports:
     - `SCHEMA_URL`, `DOCS_URL`, `NEWLINE_KEY = 'shift+enter'`, `NEWLINE_ACTION = 'chat:newline'` and `CHAT = 'Chat'`.
     - `hasNewline(text: string | null): boolean`: true when the text parses and some block with `context === 'Chat'` maps `'shift+enter'` to `'chat:newline'`. Missing, empty or invalid text gives false.
     - `withNewline(text: string | null, on: boolean): string`. It returns the new file text: `JSON.stringify(obj, null, 2) + '\n'`.
       - `null` or whitespace-only text starts from `{ $schema: SCHEMA_URL, $docs: DOCS_URL, bindings: [] }`.
       - Text that does not parse as a JSON object with an array `bindings` throws `Error('keybindings.json is not valid')`, so the caller writes nothing.
       - `on: true`: set `bindings['shift+enter'] = 'chat:newline'` in the first `Chat` block, or append `{ context: 'Chat', bindings: { 'shift+enter': 'chat:newline' } }` when none exists.
       - `on: false`: delete `'shift+enter'` from every `Chat` block whose value is `'chat:newline'`. Remove a `Chat` block left with no keys. Keep a `'shift+enter'` mapped to anything else.
       - Every other key, block and top-level field stays exactly as it was, in order. The input object is never mutated (work on a parsed copy).
     - `terminalSendsShiftEnter(env: { TERM?: string; TERM_PROGRAM?: string }): boolean`: true when `TERM_PROGRAM` is `'ghostty'`, `'WezTerm'` or `'iTerm.app'`, or `TERM` is `'xterm-kitty'` or `'xterm-ghostty'`; false otherwise.
  3. Tests in `tests/menu-keybindings.test.ts`. Every name starts with `keybindings: `.
     - `withNewline(null, true)` parses to the full object above, with `$schema`, `$docs` and one Chat block.
     - A file with `{ bindings: [{ context: 'Global', bindings: { 'ctrl+k ctrl+t': 'app:toggleTodos' } }, { context: 'Chat', bindings: { 'ctrl+e': 'chat:externalEditor' } }] }` and `on: true`: the Global block is unchanged, and the Chat block now has both `ctrl+e` and `shift+enter`.
     - Applying `on: false` to that result gives the original object back (deep-equal).
     - `on: false` on a file whose only Chat entry is `shift+enter` removes that block.
     - `on: false` keeps `'shift+enter': 'chat:submit'`.
     - Invalid JSON (`'{ not json'`) throws, and `hasNewline` on it is false.
     - `hasNewline` is true after `on: true` and false after `on: false`.
     - `terminalSendsShiftEnter`: `{ TERM_PROGRAM: 'ghostty' }`, `{ TERM: 'xterm-kitty' }` and `{ TERM_PROGRAM: 'WezTerm' }` are true. `{ TERM: 'xterm-256color' }` (Terminator, GNOME Terminal) and `{}` are false.
- **Acceptance criteria**:
  - [ ] All listed tests pass. The module has no `$` and no I/O.
- **Verify**: `claude plugin test . 2>&1 | grep '(fail)' | grep 'keybindings:'` → no output, and `claude plugin test . 2>&1 | grep -c '(pass) keybindings:'` → at least 8.
- **Don't**:
  - Edit files not listed under Files.
  - Read or write the real `~/.claude/keybindings.json`.

### T5: Build the pure menu layout and its tests

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none. The types it imports come from T2 in the same wave.
- **Files**:
  - `hooks/menu/layout.ts` (create)
  - `tests/menu-layout.test.ts` (create)
  - `hooks/progress/layout.ts` (read: `Segment`, `fit`)
- **Instructions**:
  1. `hooks/menu/layout.ts` is pure. Its imports: `import type { MenuChoices, MenuTab } from '../../types'`, `import { fit } from '../progress/layout'` and `import type { Segment } from '../progress/layout'`. It exports:
     ```ts
     export type MenuAction =
       | { kind: 'tab'; tab: MenuTab }
       | { kind: 'progress' }                            // run /progress (show or hide the plan-progress pane)
       | { kind: 'config'; key: string; value: string }  // $.config.set
       | { kind: 'effort'; value: string }               // /effort <value>
       | { kind: 'newline'; on: boolean }                // keybindings.json
     export type Chip = { key: string; label: string; selected: boolean; action: MenuAction }
     export type MenuLine = { key: string; segments: Segment[]; chips?: Chip[] }
     export type MenuSettings = { executorModel: string; progressPanel: string; slowAgentMinutes: string; statusLine: string }
     export type MenuState = {
       tab: MenuTab
       planTitle?: string
       planText?: string
       progressPanel: string
       choices: MenuChoices | null
       effort: string | null
       mode: string | null
       newline: boolean | null
       terminalOk: boolean
       settings: MenuSettings
       configPrefix: string   // e.g. 'principia.'
     }
     export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
     export function layoutMenu(s: MenuState, columns: number): MenuLine[]
     ```
  2. `layoutMenu` lines, in order, with `usable = columns - 1`. A "label line" is `{ key, segments: [{ text, bold: true }] }`. A "chip line" is `{ key, segments: [], chips }`.
     - Always first:
       - `tabs`, a chip line with `tab-progress` 'Progress', `tab-general` 'General' and `tab-settings` 'Settings'. The chip matching `s.tab` is selected; each action is `{ kind: 'tab', tab }`.
       - `rule`: `[{ text: '─'.repeat(usable), dim: true }]`.
     - **progress tab**:
       - `plan-title`: the title, `fit` to `usable`, bold, or `{ text: 'No active plan', dim: true }`.
       - `plan-status`: `{ text: planText }` or `{ text: 'idle', dim: true }`.
       - If `progressPanel === 'off'`, `progress-off`: `{ text: 'The plan-progress pane is off (see Settings).', dim: true }`. Otherwise `progress`, a chip line with one chip `progress-toggle`, labelled 'Show or hide the progress pane', with action `{ kind: 'progress' }`, not selected.
     - **general tab**:
       - `model-label` 'Model', then `model`: chips `model-<opt>` for each `choices.modelOptions`, selected when `opt === choices.modelValue`, action `{ kind: 'config', key: 'model', value: opt }`. When `choices` is null, `model` is `[{ text: 'loading…', dim: true }]` with no chips.
       - `effort-label` 'Effort', then `effort`: chips `effort-<v>` for `EFFORT_LEVELS`, selected when `v === s.effort`, action `{ kind: 'effort', value: v }`.
       - `mode-now`: `[{ text: 'Mode now: ' }, { text: s.mode ?? 'unknown', bold: true }, { text: ' (shift+tab to change)', dim: true }]`.
       - `mode-label` 'New sessions start in', then `mode`: chips `mode-<opt>` for `choices.modeOptions`, selected when `opt === choices.modeValue`, action `{ kind: 'config', key: 'permissionMode', value: opt }`. Same 'loading…' rule as `model`.
       - `newline-label` 'Shift+Enter inserts a newline', then `newline`: chips `newline-on` 'on' (selected when `s.newline === true`, action `{ kind: 'newline', on: true }`) and `newline-off` 'off' (selected when `s.newline === false`, action `{ kind: 'newline', on: false }`).
       - When `!s.terminalOk`, two dim lines: `newline-note` 'This terminal sends Shift+Enter as Enter.' and `newline-note-2` 'Use Ctrl+J, or \ then Enter, for a newline.'
     - **settings tab**, each a label line and a chip line. A chip's action is `{ kind: 'config', key: s.configPrefix + field, value }` and it is selected when `value === s.settings[field]`:
       - `executor-label` 'Executor model' / `executor`: `sonnet`, `haiku`, `off` (field `executorModel`);
       - `panel-label` 'Plan-progress pane' / `panel`: `on`, `off` (field `progressPanel`);
       - `slow-label` 'Slow-agent toast (minutes)' / `slow`: `5`, `10`, `20`, `off` (field `slowAgentMinutes`);
       - `status-label` 'Status line and menu tab' / `status`: `on`, `off` (field `statusLine`);
       - `settings-note`: `{ text: 'A change reloads principia.', dim: true }`.
     - Chip keys use the option text as given. For `model-<opt>`, replace every character outside `[A-Za-z0-9._-]` with `_`.
  3. Tests in `tests/menu-layout.test.ts`. Every name starts with `menu layout: `. Build a `BASE: MenuState` with `tab: 'progress'`, `progressPanel: 'on'`, `choices: { modelValue: 'opus', modelOptions: ['default', 'opus', 'sonnet'], modeValue: 'plan', modeOptions: ['default', 'acceptEdits', 'plan'] }`, `effort: 'high'`, `mode: 'auto'`, `newline: false`, `terminalOk: false`, `settings: { executorModel: 'sonnet', progressPanel: 'on', slowAgentMinutes: '10', statusLine: 'on' }` and `configPrefix: 'principia.'`. Assert at 56 columns:
     - The keys in order for each tab.
     - Progress: `['tabs', 'rule', 'plan-title', 'plan-status', 'progress']`.
     - General: `['tabs', 'rule', 'model-label', 'model', 'effort-label', 'effort', 'mode-now', 'mode-label', 'mode', 'newline-label', 'newline', 'newline-note', 'newline-note-2']`.
     - Settings: `['tabs', 'rule', 'executor-label', 'executor', 'panel-label', 'panel', 'slow-label', 'slow', 'status-label', 'status', 'settings-note']`.
     - In each, the selected tab chip is the right one.
     - `rule` is 55 `─`.
     - General: `model-opus` and `effort-high` are selected. `mode-plan`'s action is `{ kind: 'config', key: 'permissionMode', value: 'plan' }`. `newline-off` is selected.
     - `terminalOk: true` removes both note lines.
     - Settings: `status-off`'s action is `{ kind: 'config', key: 'principia.statusLine', value: 'off' }`, and `slow-10` is selected.
     - `progressPanel: 'off'` on the progress tab gives `progress-off` and no `progress` line.
     - `choices: null` gives `model` and `mode` lines with the 'loading…' text and no chips.
     - Every segment text is at most 55 characters.
- **Acceptance criteria**:
  - [ ] All listed tests pass. The module is pure.
- **Verify**: `claude plugin test . 2>&1 | grep '(fail)' | grep 'menu layout:'` → no output, and `claude plugin test . 2>&1 | grep -c '(pass) menu layout:'` → at least 9.
- **Don't**:
  - Edit files not listed under Files.
  - Add actions or tabs beyond these.

### T6: Draw the status row in the PromptHint slot

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2, T3
- **Files**:
  - `hooks/statusline/index.tsx` (modify: replace the stub)
  - `hooks/statusline/view.tsx` (create)
  - `tests/statusline.test.tsx` (create)
  - Read: `hooks/statusline/model.ts`, `hooks/statusline/refresh.ts`, `hooks/menu/open.ts`, `hooks/progress/view.tsx` (the Text/Button pattern), `hooks/progress/index.tsx` (the hook patterns and its atom declarations), `tests/progress-pane.test.tsx` (the test harness)
  - **Atoms**: declare in `hooks/statusline/index.tsx` itself, per Conventions → "Declare atoms where they are used", the atoms `status`, `clock`, `mode`, `effort`, `plan`, `agents`, `now` and `menuOpen`. Never import an atom.
- **Instructions**:
  1. `hooks/statusline/view.tsx` exports `renderRow($, e, lines, tabLabel, pill, onTab, onPill)`:
     - `$` is `EngineInterface`, `e` is `RenderInput<'PromptHint'>`, `lines` is `Segment[][]`, `tabLabel` is a string, `pill` is a string or null, and `onTab` and `onPill` are `() => unknown`.
     - Use `const { Box, Text, Button } = $.ui.resolve(e)`.
     - Draw a column `Box`. Each line is a row `Box` (`key` `row-0`, `row-1`, …) of `Text`s, with `color`, `dimColor` and `weight: 'bold'` mapped from each segment exactly as `hooks/progress/view.tsx` does.
     - The last row also ends with `<Button key="principia-tab" plain onPress={onTab}><Text>{' ' + tabLabel}</Text></Button>`.
     - When `pill` is set, add a final row with `<Button key="principia-pill" plain onPress={onPill}><Text dimColor>{pill}</Text></Button>`.
  2. `hooks/statusline/index.tsx` exports `registerStatusLine(on, options)`:
     - If `options.statusLine === 'off'`, return at once and register nothing, so the engine draws its own line.
     - `on('session.start', { isInteractive: true }, async ($, e, next) => { ... })`:
       - `await refreshStatus($)`, then `await update($, clock, () => now)` where `now = await $.clock.now()`.
       - Start `$.clock.every(15_000, () => void tickClock($))`, where `tickClock` writes `$.clock.now()` into `clock` inside a try/catch.
       - `return next(e)`, plus `.catch(($, e, next) => next(e))`.
       - If `validate` or a test rejects the matcher, use `{ cwd: /^/ }`. Progress's own `session.start` has no matcher, and a repeated matcher throws.
     - `on('turn.step', async function* ($, e, next) { const r = yield* next(e); ...; return r })`:
       - Only when `e.agentId === undefined` (the main loop): in a try/catch, set `effort` to `String(e.effort)` when `e.effort !== undefined`, then `void refreshStatus($)`.
       - It must be an `async function*` (a streaming hook).
     - `on('classic.UserPromptSubmit', ...)` and `on('classic.PostToolUse', ...)`: when `typeof e.permission_mode === 'string'`, `await update($, mode, () => e.permission_mode)`; then `return next(e)`, plus `.catch`.
     - `on('ui.render', { component: 'PromptHint' }, async ($, e) => { ... })`. It never calls `next`, so the slot is principia's:
       - read `status`, `clock`, `plan`, `agents`, `now` (progress) and `menuOpen` with `read($, …)`;
       - `const t = Math.max(clockValue, nowValue)`;
       - `const lines = layoutRow({ snap, ...(text ? { plan: text } : {}), menuOpen: open, columns: e.viewport?.columns ?? 120, now: t })`, where `text = planText(plan, agents, t)`;
       - `return renderRow($, e, lines, open ? TAB_OPEN : TAB_CLOSED, backgroundPill(e.props.hint), () => void toggleMenu($), () => void $.command.run({ command: 'tasks' }))`.
     - File-top JSDoc bullets: what each hook does, and that `statusLine: 'off'` registers nothing.
  3. `tests/statusline.test.tsx`. Every name starts with `statusline: `. Write a `setup(on)` in the style of `tests/progress-pane.test.tsx` lines 87-140:
     - `mock.clock(on)` and `mock.store(on)`;
     - stub `session.start`, `command.register` and `command.run` (record the commands), `fs.list` → `[]`, `agent.list` → `[]`, `ui.panes` → `world.panes`, and `ui.open` / `ui.close` (record them);
     - `session.model` → `{ value: 'claude-opus-5-5' }`;
     - `session.cwd` → `{ value: '/work/principia' }`;
     - `session.usage` → `{ value: { startedAt: 0, context: { window: 200000, percent: 12 }, rateLimits: [{ kind: 'five_hour', percentUsed: 55, resetsAt: new Date(Date.now() + 9_360_000).toISOString() }, { kind: 'seven_day', percentUsed: 76 }] } }`;
     - `process.run` → `{ value: { exitCode: 0, stdout: 'master\n', stderr: '' } }`.

     Start a session with `$.session.start({ cwd: '/work/principia', surface: 'terminal', isInteractive: true })`. Mount with `$.ui.mount({ plugin: 'principia', surface: 'terminal', component: 'PromptHint', props: { isDraft: false, isWorking: false, hint: '? for shortcuts' }, viewport: { columns: 200, rows: 40 } })`. Tests:
     - `statusline: the row shows model, folder, branch and limits`: the drawing contains Text with `Opus 5.5`, `principia`, `master` and `55%`, and `find({ key: 'principia-tab' })` has text `◆ principia ▲`.
     - `statusline: the tab opens the menu`: `press({ key: 'principia-tab' })` → a recorded `ui.open` with `id: 'principia-menu'`.
     - `statusline: the background pill runs /tasks`: hint `'? for shortcuts · 2 shells'` → `principia-pill` reads `2 shells`; pressing it records the command `tasks`.
     - `statusline: no pill without background work`: `find({ key: 'principia-pill' })` is undefined.
     - `statusline: off leaves the engine's line` with `{ options: { statusLine: 'off' } }`: `find({ key: 'principia-tab' })` is undefined.

     If an engine stub's exact event name differs from the guesses above, grep the DTS (`'session.usage'`, `'process.run'`) and use the real name.
- **Acceptance criteria**:
  - [ ] The five tests pass, and all earlier tests still pass (`claude plugin test .` → 0 fail).
  - [ ] `claude plugin validate .` exits 0.
  - [ ] The `ui.render` PromptHint hook's body contains no call to `next`. Every other hook in the file calls `next(e)` (or `yield* next(e)`) and ends with `.catch`, except the streaming `turn.step` hook, which wraps its side effects in try/catch.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | tail -3` → `0 fail`.
- **Don't**:
  - Edit files not listed under Files: not `model.ts`, `refresh.ts` or `open.ts`. Do not create any `state.ts`.
  - Edit the tests written by T3.
  - Copy code from extra-mods.
  - Call `$.state.set` / `update` inside the render hook.

### T7: Build the menu pane and the /principia command

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T4, T5
- **Files**:
  - `hooks/menu/index.tsx` (modify: replace the stub)
  - `hooks/menu/view.tsx` (create)
  - `tests/menu.test.tsx` (create)
  - Read: `hooks/menu/layout.ts`, `hooks/menu/keybindings.ts`, `hooks/menu/open.ts`, `hooks/statusline/refresh.ts`, `hooks/statusline/model.ts` (`planText`), `hooks/progress/index.tsx` (the `command.run` pattern at lines 172-185, and its atom declarations), `tests/progress-pane.test.tsx` (the harness)
  - **Atoms**: declare in `hooks/menu/index.tsx` itself, per Conventions → "Declare atoms where they are used", the atoms `menuTab`, `menuOpen`, `choices`, `newline`, `terminalOk`, `mode`, `effort`, `plan`, `agents` and `now`. Never import an atom. `refreshStatus` and `toggleMenu` are imported as functions; their files declare their own atoms.
- **Instructions**:
  1. `hooks/menu/view.tsx` exports `renderMenu($, e, lines, act)`, where `e` is `RenderInput<'Pane'>`, `lines` is `MenuLine[]` and `act` is `(a: MenuAction) => unknown`.
     - A line with chips is a row `Box` (`key` = line key, `flexWrap: 'wrap'`, `columnGap: 2`) of `<Button key={chip.key} plain onPress={() => act(chip.action)}>`.
     - A selected chip's Text is `● label`, bold, with `color: 'success'`. Any other chip's is `○ label`.
     - A line without chips is a row `Box` of segment Texts, mapped as in `hooks/progress/view.tsx`.
  2. `hooks/menu/index.tsx` exports `registerMenu(on, options)`. The menu registers even when `statusLine` is off, because `/principia` still opens it.
     - **Paths**: `keybindingsPath($)` = `` `${(await $.env.get('CLAUDE_CONFIG_DIR')) ?? `${await $.env.get('HOME')}/.claude`}/keybindings.json` ``.
     - **`refreshNewline($)`**: read the file with `$.fs.read(path).catch(() => null)`, then `update(newline, () => hasNewline(text))`.
     - **`refreshChoices($)`**:
       - `const rows = await $.config.list()`. Find the rows with key `'model'` and key `'permissionMode'`.
       - Map each to a value string and its option strings. Check the `ConfigRow` shape in the DTS around line 2065: an option may be a string or an object with a `value`, so map with `String(...)`. A null value of `model` reads as `'default'`.
       - Write `choices`. If either row is missing, write `null`.
       - Also compute `configPrefix`: from a row whose key ends with `.statusLine` and starts with `principia`, its key minus `statusLine`. Fall back to `'principia.'`. Keep it in a module-level `let`; it is not drawing state.
     - **`on('session.start', { cwd: /.*/ }, ...)`**:
       - `await $.command.register({ name: 'principia', description: "Open principia's menu: plan progress, model, effort, modes, Shift+Enter and settings" })`;
       - `await update($, terminalOk, () => terminalSendsShiftEnter({ TERM: (await $.env.get('TERM')) ?? undefined, TERM_PROGRAM: (await $.env.get('TERM_PROGRAM')) ?? undefined }))`, leaving out keys that are undefined;
       - `await refreshNewline($)`, then `await refreshChoices($)`;
       - `return next(e)`, plus `.catch(($, e, next) => next(e))`.
     - **`on('command.run', { command: 'principia' }, async $ => { await refreshChoices($); await toggleMenu($); return { text: '' } })`**, plus `.catch(() => ({ text: 'principia: the menu failed.' }))`.
     - **`on('ui.close', ...)`**: when the closed id is `MENU_ID`, set `menuOpen` to false after `next(e)`. Grep the DTS for `'ui.close'` to get its input field name (`id`) and its matcher. If no such event exists, skip this hook and note it in your report.
     - **`on('ui.render', { component: 'Pane', requestId: MENU_ID }, async ($, e) => ...)`**:
       - read `menuTab`, `choices`, `newline`, `terminalOk`, `mode`, `effort`, `plan`, `agents` and `now`;
       - build a `MenuState`: `planTitle` is `plan?.title`; `planText` comes from `planText(plan, agents, now)`, with keys whose value is undefined left out; `progressPanel` and `settings` come from `options`, each `String(options.x ?? default)` with the defaults `sonnet`, `on`, `10` and `on`; `configPrefix` is the module-level one;
       - `return renderMenu($, e, layoutMenu(state, e.props.bodyColumns), a => void act($, a))`.
     - **`act($, a)`** (try/catch; on error `$.ui.toast('principia: ' + message)`):
       - `tab`: `update(menuTab, () => a.tab)`.
       - `progress`: `await $.command.run({ command: 'progress' })`.
       - `config`: `const r = await $.config.set({ key: a.key, value: a.value })`. If `'deny' in r && r.deny`, toast `principia: ${r.deny}`. Then `await refreshChoices($)`, and when `a.key === 'model'`, `await refreshStatus($)`.
       - `effort`: `await $.command.run({ command: 'effort', args: a.value })`, then `update(effort, () => a.value)`.
       - `newline`: `const path = await keybindingsPath($)`, `const text = await $.fs.read(path).catch(() => null)`, `const out = withNewline(text, a.on)` (it throws on invalid JSON: toast `principia: ~/.claude/keybindings.json is not valid JSON; left unchanged.` and stop), `await $.fs.write(path, out)`, then `update(newline, () => a.on)`.
     - File-top JSDoc bullets for each hook.
  3. `tests/menu.test.tsx`. Every name starts with `menu: `. Use a `setup(on)` like T6's. Add these stubs:
     - `env.get` → `HOME` `/home/u`, `TERM` `xterm-256color`, otherwise undefined;
     - `fs.read` → `world.files[path]`, or reject when missing;
     - `fs.write` → record it into `world.files`;
     - `config.list` → rows `{ key: 'model', value: 'opus', options: ['default', 'opus', 'sonnet'], ... }`, `{ key: 'permissionMode', value: 'plan', options: ['default', 'acceptEdits', 'plan'], ... }` and `{ key: 'principia.statusLine', value: 'on', ... }`. Fill the other `ConfigRow` fields minimally;
     - `config.set` → record it and answer `{ value: e.value }`;
     - `command.run` → record it and answer `{ text: '' }`;
     - `ui.toast` → record it.

     Mount the pane with `{ plugin: 'principia', surface: 'terminal', component: 'Pane', requestId: 'principia-menu', props: { title: 'principia', isFocused: true, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 24 }, view: {} } }`. Tests:
     - `menu: /principia registers and opens the pane`: the session start registered `principia`, and running the command records `ui.open` with id `principia-menu`.
     - `menu: tabs switch sections`: press `tab-general` → `model-opus` exists; press `tab-settings` → `status-on` exists.
     - `menu: a model chip sets the model`: press `model-sonnet` → `config.set` `{ key: 'model', value: 'sonnet' }`.
     - `menu: an effort chip runs /effort`: press `effort-max` → command `effort`, args `max`.
     - `menu: a settings chip sets the plugin field`: press `status-off` → `config.set` `{ key: 'principia.statusLine', value: 'off' }`.
     - `menu: Shift+Enter on writes the binding and keeps others`: seed `world.files['/home/u/.claude/keybindings.json']` with a Global binding, press `newline-on` → the written JSON has the Global block and a Chat block mapping `shift+enter` to `chat:newline`.
     - `menu: Shift+Enter off removes only that entry`.
     - `menu: invalid keybindings JSON is left unchanged`: seed `'{ nope'`, press `newline-on` → no `fs.write`, one toast.
     - `menu: the terminal note shows in Terminator`: on the General tab, `newline-note` exists.
     - `menu: the progress chip runs /progress`.
- **Acceptance criteria**:
  - [ ] The ten tests pass, and all earlier tests still pass.
  - [ ] `claude plugin validate .` exits 0.
  - [ ] No code path writes `~/.claude/settings.json`. The menu changes settings only through `$.config.set`.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | tail -3` → `0 fail`.
- **Don't**:
  - Edit files not listed under Files: not `layout.ts`, `keybindings.ts`, `open.ts` or `refresh.ts`. Do not create any `state.ts`.
  - Edit the tests written by T4 and T5.
  - Write `settings.json` directly, or set the live permission mode.
  - Copy code from extra-mods.

### T8: Document the row and the menu, and release v0.8.0

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T6, T7
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. **Version**: set `"version": "0.8.0"` in `plugin.json` (line 3) and in `marketplace.json` (the principia entry, around line 11).
  2. **`plugin.json` description**: append one sentence: "A status row under the prompt (model, folder, branch, context, 5h and 7d limits, plan progress) with a ◆ principia tab and /principia open a menu for plan progress, model, effort, modes, Shift+Enter and settings." Add the keywords `status-line` and `menu`.
  3. **README.md**: in `## Commands`, add a row or bullet for `/principia` in the same format as `/progress`: "open principia's menu: plan progress, model, effort, permission modes, Shift+Enter, settings". Add one short paragraph saying that principia draws a status row under the prompt, that `statusLine: off` in `/config` turns it off, and that another mod drawing the same row (such as extra-mods) takes precedence while it is enabled.
  4. **`docs/wiki/commands.md`**: add a `/principia` section in the style of the `/progress` section:
     - what the row shows and how it narrows;
     - the three tabs and what each control does (model and default mode through `/config`; effort through `/effort`; the current mode is read-only, changed with shift+tab);
     - the Shift+Enter toggle writes only `shift+enter → chat:newline` in `~/.claude/keybindings.json`;
     - a settings change reloads principia.
     Also document the `statusLine` setting wherever the other settings are listed.
  5. **`docs/wiki/troubleshooting.md`**: add two entries.
     - "The principia status row does not show": another mod, such as extra-mods, owns the row; disable it, or set principia's `statusLine` to off to keep the other one.
     - "Shift+Enter still sends the prompt": terminals such as Terminator, GNOME Terminal and Konsole send the same key for Enter and Shift+Enter. Use Ctrl+J, or `\` then Enter, or a terminal with the kitty keyboard protocol (kitty, Ghostty, WezTerm, iTerm2). `/terminal-setup` covers VS Code, Alacritty and Zed.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.8.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 in each.
  - [ ] `grep -c '/principia' README.md docs/wiki/commands.md` → at least 1 in each.
  - [ ] `claude plugin validate .` exits 0.
- **Verify**: `claude plugin validate . && grep -c '0.8.0' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → exit 0, `1` and `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Change any code or tests.
  - Change the other userConfig fields.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T4, T5 | `claude plugin validate .` exits 0. `claude plugin test .` → 0 fail: the 97 baseline tests, T1's new test, and T3, T4 and T5's pure tests. `git diff --stat` touches only the files those tasks list. |
| 2 | T6, T7 | `claude plugin validate .` exits 0, and `claude plugin test .` → 0 fail with the `statusline:` and `menu:` tests present. |
| 3 | T8 | `claude plugin validate .` exits 0, and the version greps of T8 match. |

## Final verification

- `claude plugin validate .` → exit 0.
- `claude plugin test .` → 0 fail. It includes the 97 baseline tests (the status-text ones now under `statusLine: 'off'`) and the tests prefixed `statusline model:`, `keybindings:`, `menu layout:`, `statusline:` and `menu:`. Criteria 1, 2, 3, 5 and 6 are covered by those tests; criterion 4 by the `menu:` tests.
- `grep -rn "settings.json" hooks/` → no write path, only comments, if any.
- Manual check, by the user, in a live session. These steps change the user's setup, so the orchestrator does not run them:
  1. Disable extra-mods: `/plugin` → extra-mods → disable. Then `/reload-plugins`.
  2. The row shows model · folder · branch │ ctx │ 5h │ 7d and `◆ principia ▲`. It narrows when the Terminator window shrinks.
  3. Press the tab. The menu opens, and the tabs switch.
  4. Change the effort, and check that `/effort` reports it. Toggle Shift+Enter, then check that `~/.claude/keybindings.json` holds the entry and that the note appears in Terminator.
  5. Change a Settings chip. principia reloads; note whether the menu stays open.

## Closing

1. Run the Final verification commands. Stop and report at the first one that fails.
2. Set `status: done` in this file.
3. Post the `## Commit` block for the user to run. Executors never commit.

## Commit

```bash
git add hooks/register.tsx hooks/progress/index.tsx \
  hooks/statusline hooks/menu types/index.d.ts \
  tests/progress-pane.test.tsx tests/statusline-model.test.ts tests/statusline.test.tsx \
  tests/menu-keybindings.test.ts tests/menu-layout.test.ts tests/menu.test.tsx \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  README.md docs/wiki/commands.md docs/wiki/troubleshooting.md \
  docs/changes/status-line-menu
git commit -F - <<'EOF'
feat(statusline): principia's own status row and menu (v0.8.0)

principia now draws the row under the prompt itself: model, folder,
branch, context and the 5h/7d limit bars with their reset times, the
active plan's wave progress and the background-tasks pill. The row
narrows by dropping bars, then resets, then splitting into two rows.

A "◆ principia" tab on the row, or /principia, opens a menu pane with
three tabs: Progress (plan summary, show or hide the progress pane),
General (model, effort, current and default permission mode, and a
Shift+Enter newline toggle written to ~/.claude/keybindings.json) and
Settings (principia's userConfig, set through /config).

A new userConfig field, statusLine, turns the row off. While it is
on, the plain status text gives way to the row.
EOF
```

## Deviations

- **Wave 1, T1 BLOCKED: shared atom files cannot work.** The engine scans each hooks file before loading it, and refuses a `read`/`update` whose atom is imported from another file (`HooksError: … the state library's read takes a source the scan can read …`). The fix: every file declares the atoms it uses, with identical key, initial value and shape. A probe test in a scratch copy confirmed that two files declaring the same key share one value. The orchestrator deleted `hooks/statusline/state.ts` and `hooks/menu/state.ts` (written by T2), and declared `status` in `refresh.ts` and `menuOpen` in `open.ts`. In a scratch copy that imports both, `claude plugin validate .` passes and the tests run 133 pass / 0 fail. T1 was rescoped (no `hooks/progress/state.ts`), and the T6 and T7 Files sections now list the atoms each one declares.
- **T6: `validate` gives one piece of advice, which is intended.** "This hook never calls next(e) … hides what the mods beneath draw there" (ui.render PromptHint). Taking over the row is decision 2, so the advice stays.
- **T7: `ui.close` exists.** Its input is `{ id, origin }`, and the hook uses an exact-id matcher. The render hook returns `a => act($, a)` rather than `void`, so tests can await a press; `act` catches its own errors. The config prefix is read from the `principia….statusLine` row and falls back to `principia.`.
- **Known limitation, left as is:** the `mode` and `effort` atoms are written only by the status-row hooks (and by the menu's effort chip). With `statusLine: 'off'` those hooks are not registered, so the General tab shows `Mode now: unknown` and no effort chip is selected until the user presses one.
