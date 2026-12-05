# Tree of Thought: where principia shows plan progress while filetree holds the dock

**Mode**: inline, with layout mockups (custom: images of each location)

The engine shows one docked pane at a time (the others are tabs), so the progress pane and filetree cannot be seen side by side. The decision is which other surface carries one row per task with alert markers while filetree is the shown pane.

## Rubric
| Criterion | Weight |
| --- | --- |
| One row per task, visible while filetree is the shown pane | 3 |
| Alert markers on those rows (blocked, failed, slow, opus-retry) | 3 |
| Never pushes filetree out of the dock (no auto-open) | 3 |
| Works without filetree installed | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 1 |

## Branches

### Branch A: Task band above the prompt (`AbovePrompt`)
**Approach**: A new `ui.render` hook on the `AbovePrompt` component draws a header (wave, done, running) and one row per task of the active plan: state glyph, task ID, title, model, elapsed time, alert marker. It draws only while a plan has task agents and the progress pane is not the shown pane, and yields when `hasSurvey` is true. The band sits in the transcript column, beside the docked pane, so filetree stays in front. Auto-open of the progress pane on the first task spawn is removed or put behind a setting.
**Steps**: 1. Pure model: `bandRows(plan, agents, now)` in hooks/progress/model.ts. 2. Layout that fits `bodyColumns` and `maxRows` (cut titles, keep alerts). 3. `ui.render AbovePrompt` hook reading the same atoms. 4. Hide rules (no plan, pane shown, survey). 5. Setting for the band and for auto-open. 6. Tests with the claude-code/testing harness. 7. README.
**Reuses**: atoms `plan`/`agents`/`now` and `summarize`, `alertsFor`, `formatDuration`, `modelLabel` in hooks/progress/model.ts; `fit` in hooks/progress/layout.ts.
**Risks**: the band shares the slot with surveys (low/med; yield on `hasSurvey`); a tall plan takes transcript rows (med/med; show the current wave plus failures, scroll the rest, collapsible with ctrl+x ctrl+a); another mod drawing `AbovePrompt` (low/med; pass to `next` when no plan runs).
**Cost**: M: one new view, one model function, tests.
**Gives up**: transcript height while a plan runs.
**Best when**: the user wants task rows always in view next to a docked tool.

### Branch B: Per-task glyphs in the status row
**Approach**: The existing PromptHint row replaces `wave 2/3 · 4/9 done · 2 running` with `W2/3 T1✓ T2✓ T3● T4●⚠ T5✗ T6·`. No new surface; one line.
**Steps**: 1. `taskGlyphs(plan, agents)` in model.ts. 2. Use it in hooks/statusline/model.ts `planText`. 3. Fit rule for narrow rows. 4. Tests.
**Reuses**: hooks/statusline (layoutRow, fit).
**Risks**: no titles or times, so it is not a row per task (high/med); long plans overflow the row (med/low); glyph colors are the only alert cue (low/low).
**Cost**: S.
**Gives up**: titles, times, readable alerts.
**Best when**: screen rows are scarce and a glance is enough.

### Branch C: Status inside the transcript
**Approach**: `ui.render` on the Agent tool's ToolUse/ToolProgress draws a status line under each `Tn:` call.
**Steps**: 1. Match Agent tool uses with a task ID. 2. Draw state, time, alert. 3. Tests.
**Reuses**: the same model functions.
**Risks**: rows scroll away as the conversation grows (high/high); overriding the engine's Agent rendering (med/med); no wave overview (med/low).
**Cost**: M-L.
**Gives up**: an always-visible view.
**Best when**: the user reads the transcript, not a dashboard.

## Scores
| Criterion (weight) | A | B | C |
| --- | --- | --- | --- |
| Row per task visible (3) | 3 | 1 | 2 |
| Alert markers (3) | 3 | 2 | 3 |
| No auto-open (3) | 3 | 3 | 3 |
| Works without filetree (2) | 3 | 3 | 3 |
| Risk (2) | 2 | 3 | 1 |
| Cost (1) | 2 | 3 | 1 |
| **Weighted total** | **39** | **33** | **33** |

## Pruned
- C: dominated by A (A is equal or better on every row, and better on rows, risk and cost).

## Prototypes
- A: docs/changes/filetree-coexist/prototypes/a-band.png (.html). The band fits beside a 52-column filetree dock with room for 6 task rows.
- B: docs/changes/filetree-coexist/prototypes/b-status-glyphs.png (.html). Glyphs fit, but without titles the row says little.
- C: docs/changes/filetree-coexist/prototypes/c-transcript.png (.html). Rows are clear but scroll out of view.

## Choice
A, chosen by the user after seeing the mockups.

## Recommendation
A, because it is the only branch that gives a readable row per task with alerts while filetree stays docked. Hybrid A+B is possible: when the band is collapsed (ctrl+x ctrl+a), the status row shows B's glyphs. It costs little, but B alone falls short of the must-have.
