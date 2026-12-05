# Tree of Thought: layout of the /progress pane

**Mode**: inline

## Rubric

| Criterion | Weight |
| --- | --- |
| R1 One row per task: state glyph + colour, ID, title, model, elapsed (frozen at end) | 3 |
| R2 Running tasks show their current tool call without a press | 3 |
| R3 Blocked / failed / killed show their STATUS or state inline; retries show `×N` | 3 |
| R4 Done/total bar per wave and for the plan | 3 |
| R5 Fits 56 columns with no wrap; one line per row at 32 | 3 |
| R6 Pressing a row opens the card with the attempts | 2 |
| R7 1 Hz spinner, no new timer | 2 |
| R8 `claude plugin validate .` / `claude plugin test .` pass, docs updated | 1 |
| Risk (3 = lowest) | 2 |
| Cost (3 = smallest) | 1 |

Maximum weighted total: 69.

## Branches

### Branch A: Flat task list (conservative)

```
grill-extras · wave 2/3 · 3/7 done · 4m12s
▰▰▰▰▰▰▰▱▱▱▱▱▱▱▱▱ 3/7
Wave 1 ▰▰▰▰▰▰ 3/3 · 2m05s · 48.2k tok
  ✓ T1 add types            haiku     42s
  ✓ T2 parser               sonnet  1m30s
  ✓ T3 tests                sonnet  1m55s
Wave 2 ▰▰▱▱▱▱ 0/3 · 1m12s
  ◐ T4 view rows            sonnet  1m12s
    └ Edit view.tsx
  ⚠ T5 docs ×2→opus         opus    2m10s BLOCKED
  ○ T6 wiki                 haiku
Wave 3 ▱▱▱▱▱▱ 0/1
  ○ T7 closing
```

**Approach**: Keep the plan's structure (waves in order, tasks in plan order) and replace each dot with a full row. Every row is one plain `Button` whose children are `Text` segments (glyph in its state colour, ID, title cut to fit, model and elapsed dimmed). A running row gets one dimmed `└ <tool> <summary>` line under it. Wave headers and the plan header carry a text bar (`▰▱`) with done/total.
**Steps**:
1. Add pure helpers in `model.ts`: `taskRow()` (latest attempt, attempt count, escalated model, elapsed, state), `spinnerFrame(now)`, `bar(done, total, cells)`, `STATE_GLYPH`.
2. Rewrite `view.tsx` around those helpers: header, plan bar, wave rows, task rows, activity line, card.
3. Make the card per task: latest attempt in full, one line per earlier attempt.
4. Drop columns by width: model and elapsed go below ~44 columns, the title shrinks first.
5. `/progress` and the auto-open ask for `columns: 56`.
6. Rewrite the dot-bound pane tests; add model tests for the helpers.
7. Update the README, the wiki and the `plugin.json` description.
**Reuses**: `summarize`, `taskState`, `formatDuration`, `formatTokens`, `modelLabel`, `activitySummary`, `fit` (`hooks/progress/model.ts`, `view.tsx`); the 1 s tick that already writes `now` (`index.tsx`).
**Risks**: a long plan (15+ tasks) scrolls and the running rows can leave the screen (med/med; mitigation: a fold rule, see Expansions); `fit()` counts code units, not cells, so wide characters in titles overflow (low/low; titles are ASCII in practice); a blocked task in an earlier wave sits far from the running ones (low/med).
**Cost**: S/M, driven by the view rewrite and the test rewrite.
**Gives up**: compactness: the pane grows with the plan.
**Best when**: plans stay under ~12 tasks and you want the pane to read like the plan itself.

### Branch B: Attention first, finished tasks folded

```
grill-extras · wave 2/3 · 3/7 done · 4m12s
████████░░░░░░░░░░ 3/7
Needs you
  ⚠ T5 docs ×2→opus         opus    2m10s BLOCKED
Running
  ◐ T4 view rows            sonnet  1m12s
    └ Edit view.tsx
Up next
  ○ T6 wiki  ○ T7 closing
Done
  ✓ Wave 1 3/3 · 2m05s · 48.2k tok
```

**Approach**: Group by urgency, as the Claude Code agent view and Bazel do. Sections: Needs you (blocked/failed/killed), Running (with activity), Up next (pending in the current wave, on one line), Done (one folded line per finished wave). The pane height stays roughly constant whatever the plan size.
**Steps**:
1. A pure `sections()` in `model.ts` that buckets the tasks by state.
2. A `view.tsx` built around the sections; a folded Done line per wave.
3. Pressing a folded wave expands it (a new `expanded` atom), pressing a task opens its card.
4. Width rules and `columns: 56` as in A; tests and docs as in A.
**Reuses**: the same helpers as A.
**Risks**: tasks jump between sections as they change state, so the eye loses them (med/med); the wave structure is gone, so "which wave are we in" is only in the header (med/low); an extra atom and expand state (low/low).
**Cost**: M: sections, folding and the expand state.
**Gives up**: R1 (done tasks are not rows) and R4 (only the plan bar and folded wave lines).
**Best when**: plans are long (15+ tasks) and you only care about what is live or broken.

### Branch C: Timeline (bold)

```
grill-extras · 3/7 done · 4m12s       0     2m     4m
Wave 1 ▰▰▰ 3/3
  ✓ T1 types    haiku   ████
  ✓ T2 parser   sonnet  ██████
  ✓ T3 tests    sonnet  ███████
Wave 2 ▰▱▱ 0/3
  ◐ T4 view     sonnet          ▓▓▓▓▸
    └ Edit view.tsx
  ⚠ T5 docs×2   opus            ██▓▓▓▓ BLOCKED
```

**Approach**: Each task row carries a bar on one time axis shared by the whole plan, from the first spawn to now. You see parallelism, slow tasks and retries as segments at a glance; the axis rescales every tick.
**Steps**:
1. A pure `timeline(start, now, cells)` mapping intervals to cells.
2. Task rows with a bar column; retries as segments in another shade.
3. Below ~48 columns, drop the bar and fall back to A's row.
4. Card, `columns: 56`, tests and docs as in A.
**Reuses**: the same helpers as A, plus `startedAt` and `endedAt` per attempt.
**Risks**: the axis rescales each second, so every bar shifts (high/med); the orchestrator's review time between waves dominates the axis and squeezes the bars (med/med); cell maths and tests for bars (med/low).
**Cost**: L: axis maths, segments, fallbacks, bar tests.
**Gives up**: width (R5): at 56 columns the title gets about 10 cells; at 32 there is no bar at all.
**Best when**: you tune plans for parallelism and want to see where the time went.

## Scores

| Criterion (weight) | A | B | C |
| --- | --- | --- | --- |
| R1 row per task (3) | 3 | 1 | 2 |
| R2 activity (3) | 3 | 3 | 3 |
| R3 needs me (3) | 2 | 3 | 2 |
| R4 bars (3) | 3 | 1 | 3 |
| R5 width (3) | 3 | 3 | 1 |
| R6 card (2) | 3 | 2 | 3 |
| R7 spinner (2) | 3 | 3 | 3 |
| R8 checks (1) | 3 | 3 | 3 |
| Risk (2) | 3 | 2 | 1 |
| Cost (1) | 3 | 2 | 1 |
| **Weighted total** | **66** | **52** | **51** |

## Pruned

- C: dominated by A, which scores at least as well on every row and better on R1, R5, risk and cost. C's one unique value (seeing parallelism and where the time went) is not in the rubric; it would flip only if that became a success criterion.

## Hybrid

**H = A + a pinned attention line.** A's plan-ordered rows, plus one line under the plan bar while anything needs you: `⚠ needs you: T5 BLOCKED · T2 FAILED`. It fixes A's only weak row (R3: a blocked task can sit in an earlier wave, off-screen) without B's jumping sections. Score: R3 rises to 3 and nothing drops, so **69**. A and H are a near-tie (within 10%): the difference is one extra line that repeats what a row already shows.

## Expansions

**H, riskiest step: drawing the bars.**

- (a) Text bar: coloured `Text` segments of `▰`/`▱`, one row, inline with the wave label. Deterministic to test by text; renders on the terminal and the desktop alike. **Recommended.**
- (b) The engine's `Progress` element: native look, but it takes 2 rows (label + figure, then the bar), needs a non-blank label, and its bar width is undocumented.
- (c) A bar of `Box`es with `backgroundColor` (the docs' advice for a level): one row, but more elements per wave and harder to assert in tests.

**H, pre-mortem ("six months later this failed: why?")**

- A 20-task plan makes a 30-row pane; the running rows scroll off. Mitigation, a fold rule: when the rows would exceed `scroll.bodyRows`, fully done waves fold into one line (`✓ Wave 1 ▰▰▰ 3/3 · 2m05s`), oldest first; blocked, failed and killed tasks never fold.
- Titles with wide characters overflow, because `fit()` counts code units. Accepted: plan titles are written in English ASCII by `/grill`.
- The spinner reads as noise. Mitigation: only running rows animate, at 1 Hz off the existing tick.

## Recommendation

**H (A + pinned attention line, text bars, fold-on-overflow)**: it is A at its best on every rubric row and closes A's one gap on R3 at the cost of one line. It is a near-tie with A; what would flip it to plain A is wanting zero duplicated information. B wins only if plans routinely exceed ~15 tasks, and the fold rule already covers that case.

## Choice

**H**, picked by the user on 2026-11-14: plan-ordered task rows, the pinned needs-you line, text bars, and finished waves folding only when the pane would overflow.
