# Tree of Thought: how to build principia's status line and corner-tab menu

**Mode**: inline

## Rubric

| Criterion | Weight |
| --- | --- |
| Status row complete (core + plan segment + background-tasks pill), degrades on narrow terminals | 3 |
| Menu: Plan progress, General (model, effort, modes, Shift+Enter) and Settings sections all work | 3 |
| `statusLine: off` changes nothing; the existing 97 tests still pass | 3 |
| Coexists with the plan-progress pane (only one pane is shown at a time; the others become tabs) | 2 |
| Follows principia conventions (pure model/layout/view split, `claude plugin test`) | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 1 |

## Branches

### Branch A: Sibling modules

**Approach**: Add `hooks/statusline/` (a `PromptHint` hook, with a pure `model.ts` for bars, durations, detail levels, the plan segment and the pill, plus `view.tsx`) and `hooks/menu/` (a `principia-menu` pane with a pure `layout.ts`, `view.tsx`, a `/principia` command and the actions) next to `hooks/progress/`. The progress atoms move to `hooks/progress/state.ts`, so the new modules read the active plan and the agents without touching the progress hooks. The progress pane is unchanged. The menu's Plan progress section shows a summary and a button that toggles the existing pane. While the status line is on, the plain `$.ui.status` text is not set, so nothing is duplicated.
**Steps**: 1. extract the atoms to `state.ts`; 2. `statusline/model.ts` (pure); 3. `statusline/index.tsx` + `view.tsx` (refresh at session start, after each `turn.step`, on a 15 s tick; branch via `$.process.run`); 4. `keybindings.ts` (pure merge and remove of the shift+enter entry); 5. `menu/layout.ts` (pure: tab strip plus three sections); 6. `menu/index.tsx` + `view.tsx` (pane, command, `$.config.set`, model/effort/mode actions, keybindings writer); 7. `statusLine` userConfig + register wiring; 8. tests per module; 9. README, wiki, version bump.
**Reuses**: `hooks/progress/model.ts` `statusLineText` (the plan segment wording), the progress `layout.ts`/`view.tsx` pattern (segments, keyed blank rows), theme colour keys (`success`, `warning`, `error`), the `claude-code/testing` stubs of `progress-pane.test.tsx`.
**Risks**: (1) the menu and the progress pane compete for the single shown pane. Likelihood med, impact low: the engine shows the other as a tab, and the menu button switches. (2) the row overflows and wraps the engine's mode label. Med/med: pure layout tests at 120/80/60 columns, plus the 22-column reserve. (3) a second `session.start` / `turn.step` hook in the plugin needs a distinct matcher. Low/low: noted in the task.
**Cost**: M, driven by the menu's three sections and the keybindings writer.
**Gives up**: one unified principia panel; two panes exist.
**Best when**: the progress pane, just reworked in v0.6–0.7, should stay untouched and regressions must be near zero.

### Branch B: One tabbed principia pane

**Approach**: The `principia-progress` pane becomes a single `principia` pane with a tab strip: Progress | General | Settings. The corner tab and `/principia` toggle it. `/progress` and the auto-open on plan approval select the Progress tab. The status row is the same module as in A. The progress `layoutPane` gets one row less for the strip, and a `tab` atom picks which layout draws.
**Steps**: 1. `state.ts` with the atoms + a `tab` atom; 2. statusline module as in A; 3. a strip layout plus General and Settings layouts (pure); 4. rework `progress/index.tsx` render and open calls to dispatch by tab; 5. menu actions; 6. keybindings writer; 7. userConfig; 8. adapt the 18 pane tests (pane id, title, row offsets) + new tests; 9. docs.
**Reuses**: everything A reuses, plus the existing pane itself.
**Risks**: (1) churn in the progress pane's centring and height maths and its tests. High/med: the strip lives in the view only. (2) `progressPanel: off` gets two meanings (no Progress tab, but the pane still exists for the other tabs). Med/med: spell out the rule. (3) the changed pane id drops a pane the user had docked. Low/low.
**Cost**: M–L, driven by reworking the progress pane and its tests.
**Gives up**: the stability of the progress module; a simpler meaning for `progressPanel`.
**Best when**: one place for everything principia matters more than leaving the progress pane alone.

### Branch C: Segment and section framework

**Approach**: A registry in `hooks/ui/`: `defineSegment({ id, priority, compute })` and `defineSection({ id, title, layout, actions })`. A composer fits segments into the row by priority, and a host pane draws the sections as tabs. Progress, General and Settings all register into it, and future features plug in.
**Steps**: 1. registry types; 2. priority-fitting composer; 3. host pane; 4. port progress onto it; 5. segments; 6. sections; 7. framework and per-part tests; 8. docs.
**Reuses**: the same pieces, re-homed behind the registry.
**Risks**: (1) an abstraction for three sections. High/med. (2) a large progress refactor. High/med. (3) hard for weaker executors. Med/med.
**Cost**: L.
**Gives up**: simplicity and speed.
**Best when**: many more segments and sections are planned soon.

## Scores

| Criterion (weight) | A | B | C |
| --- | --- | --- | --- |
| Status row (3) | 3 | 3 | 3 |
| Menu sections (3) | 3 | 3 | 3 |
| Off unchanged, tests pass (3) | 3 | 2 | 1 |
| Coexists with progress pane (2) | 2 | 3 | 3 |
| Conventions (2) | 3 | 3 | 2 |
| Risk (2) | 3 | 2 | 1 |
| Cost (1) | 2 | 1 | 0 |
| **Weighted total** (max 48) | **45** | **41** | **33** |

## Pruned

- C: dominated by B. It ties on the row, the menu and coexistence, and scores lower on every other row.

## Recommendation

A, because it meets every must-have (weight 3) at full score without touching the progress pane, which was reworked in v0.6–0.7. A and B are a near-tie (45 vs 41, about 9%). The choice is a value judgement: one unified panel (B) against leaving the progress module alone (A). B wins if two principia panes in the dock bother you more than the regression risk. A keeps B open as a later, small move: the menu's layout is already a tab strip.

**Choice**: A (sibling modules), picked by the user on 2026-11-15: it scores full marks on every must-have and leaves the progress pane alone.
