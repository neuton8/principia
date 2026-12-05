# Tree of Thought: how the band carries each task's detail once the progress pane is gone

**Mode**: custom: inline sketches with a mockup image of each branch

The progress pane is removed; the band above the prompt becomes the only progress surface. Settled before branching: keep each task's current tool call or BLOCKED/FAILED reason, a row press opens that agent's transcript, `/progress` hides or shows the band, `autoOpenProgress` is removed, `progressPanel` is retitled "Plan progress", the menu's Progress tab button runs `/progress`. The decision here is how the band lays out the detail.

## Rubric
| Criterion | Weight |
| --- | --- |
| The pane is gone; the band is the only progress surface | 3 |
| Each task's current tool call or BLOCKED/FAILED reason is visible | 3 |
| A row press opens that agent's transcript | 3 |
| The band stays compact (at most 8 rows) and never hides an alert | 2 |
| `/progress` switch, menu and settings as agreed | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 1 |

## Branches

### Branch A: Sub-line within the 8-row budget
**Approach**: Keep today's 8-row band and fold lines. A `└ tool` or `└ reason` sub-line goes under running and alerted tasks, counted in the 8 rows; sub-lines are dropped first when rows run out, alerts never.
**Steps**: 1. Sub-line rule in band.ts from TaskRow.activity / reason. 2. Budget: alerts, rows, folds, then sub-lines. 3. Press opens the transcript. 4. Delete the pane. 5. Tests.
**Reuses**: band.ts selection and fit rules; the pane's sub-line rule in hooks/progress/layout.ts rowLines.
**Risks**: on a big plan the sub-lines vanish exactly when they matter (high/med); budget rules interact (med/low).
**Cost**: S.
**Gives up**: detail on busy plans.
**Best when**: plans are small.

### Branch B: Inline tail
**Approach**: One line per task; the tool call or reason replaces the end of the row, cut to fit. Rows and folds unchanged.
**Steps**: 1. Tail text from activity / reason. 2. Fit order: tail, then title. 3. Press opens the transcript. 4. Delete the pane. 5. Tests.
**Reuses**: band.ts layoutBand and fit.
**Risks**: narrow columns cut the tail to nothing (med/med); folded tasks still hide (low/low).
**Cost**: S.
**Gives up**: full reason text on narrow terminals.
**Best when**: the transcript column is wide.

### Branch C: Tall band that scrolls
**Approach**: No row cap: every task, every sub-line; the engine scrolls the tree once it passes `maxRows` (up to half the terminal).
**Steps**: 1. Full list with sub-lines. 2. Drop folds and the cap. 3. Press opens the transcript. 4. Delete the pane. 5. Tests.
**Reuses**: band.ts rows; the engine's scroll window.
**Risks**: takes up to half the terminal (high/med); the "tree's limits" rule can blank the whole row (low/high).
**Cost**: S-M.
**Gives up**: transcript height.
**Best when**: progress matters more than the conversation.

## Scores
| Criterion (weight) | A | B | C | A+C |
| --- | --- | --- | --- | --- |
| Pane gone (3) | 3 | 3 | 3 | 3 |
| Tool call / reason visible (3) | 1 | 2 | 3 | 3 |
| Press opens transcript (3) | 3 | 3 | 3 | 3 |
| Compact, alerts never hidden (2) | 3 | 3 | 1 | 3 |
| Switch, menu, settings (2) | 3 | 3 | 3 | 3 |
| Risk (2) | 3 | 3 | 2 | 2 |
| Cost (1) | 3 | 3 | 2 | 2 |
| **Weighted total** | **42** | **45** | **41** | **45** |

## Pruned
- A: dominated by B (equal on every row, better on tool call / reason visible).

## Prototypes
- A: docs/changes/progress-band-only/prototypes/a-subline-budget.png (.html). Only one sub-line fit in 8 rows on a 9-task plan.
- B: docs/changes/progress-band-only/prototypes/b-inline-tail.png (.html). Seven rows, every task keeps a tail; titles cut first when narrow.
- C: docs/changes/progress-band-only/prototypes/c-tall-scroll.png (.html). Everything visible, ~14 rows push the transcript up.
- A+C: docs/changes/progress-band-only/prototypes/d-hybrid-scroll.png (.html). Fixed header with the scroll position, a 7-line window over the full list.

## Hybrid A+C
At most 8 lines: a fixed header (`principia · wave w/W · d/n done · r running · ↕ a–b/N`) and a 7-line window over the full list in A's order (alerts with their reason sub-line, running tasks with their tool-call sub-line, waiting tasks of the current wave, later waves, done tasks), no fold lines. principia scrolls the window itself: a `ui.scroll` hook on its `AbovePrompt` row takes the wheel and scroll keys (the engine raises it at the edges too), moves principia's own offset by `e.by` and returns `{}` without `next`. A new alert snaps the window to the top.

## Choice
A+C, chosen by the user after seeing the mockups: "5 lines max but you can scroll to see everything", then 8 lines.

## Recommendation
A+C or B (near-tie, 45 each). A+C shows the full reason and every task within the same 8 lines; B is cheaper but cuts detail on narrow columns and keeps folded tasks out of reach. What would flip it to B: the engine not raising `ui.scroll` for a band whose tree fits its slot.
