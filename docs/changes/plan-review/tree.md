# Tree of Thought: how the plan surfaces what the user approves

**Mode**: parallel on Claude subagents (one Opus agent per branch)

## Rubric

| Criterion | Weight |
| --- | --- |
| Covers Context, assumptions, files touched, risks + riskiest task, and nothing more | 3 |
| Works in plan mode (ExitPlanMode dialog) and normal mode (chat) | 3 |
| Breaks nothing: pane parser, /verify V11/V13 and spec-delta range, /constitution grep, executor task detail | 3 |
| Assumptions are flagged, not buried | 2 |
| Risk (lower is better) | 1 |
| Cost (smaller is better) | 1 |

## Branches

### A: Review section on top

`## Context` stays first; a new `## Review` follows it with `### Assumptions` (A1..An, each with its tasks and the obvious alternative), `### Files touched` (one line per module; lines that exist only because of an assumption end with its A-ID) and `### Risks` (at most 3 plus the riskiest task). The old `## Risks and open questions` is folded in. Assumptions are found by a mechanical trace: every Files path, every self-chosen Conventions line and every unasked default must trace to a gate item or a Decisions row, or it becomes an A-line. Normal mode prints Context + Review verbatim in chat; plan mode orders the plan-mode file so the dialog opens on Context + Review. No hook code changes; one parser test. Risks: the writer under-reports assumptions; capping risks at 3 drops some; the user can still rubber-stamp. Cost S–M.

### B: Chat-only digest

plan.md stays unchanged; step 7's chat message becomes the four-block digest, and assumptions persist as `## Decisions` rows prefixed `assumed, not asked:`. In plan mode the digest is printed just before ExitPlanMode, but the dialog itself shows the whole file and pushes the digest out of sight. Cost S; fails the plan-mode criterion in practice.

### C: Split plan.md / tasks.md

plan.md holds frontmatter, Context, Assumptions, Touched, Risks (~50 lines); tasks.md holds everything else. The pane joins both files before the unchanged parser; PLAN_FILE, verify's spec-delta range and V13 change; plan mode still joins both in one file with a separator, so the dialog looks the same as A. Cost M; drift between two files.

### D: Active confirmation

A's Review section, plus an AskUserQuestion before approval (before ExitPlanMode in plan mode) asking each unseen assumption with a concrete diff and a real alternative ("T7 bumps plugin.json 0.10.0 → 0.11.0" / alternative / drop). Zero assumptions: no dialog. More than 8: back to the interview. A rejection rewrites the tasks listed under that A-ID. Risks: becomes a click-through; rewrite loop leaves the plan inconsistent. Cost M.

## Scores

| Criterion (weight) | A | B | C | D |
| --- | --- | --- | --- | --- |
| Covers the 4 items (3) | 3 | 2 | 3 | 3 |
| Both modes (3) | 3 | 1 | 2 | 3 |
| Breaks nothing (3) | 3 | 3 | 1 | 3 |
| Assumptions flagged (2) | 2 | 1 | 2 | 3 |
| Risk (1) | 2 | 2 | 1 | 2 |
| Cost (1) | 2 | 3 | 1 | 1 |
| **Weighted total** | **35** | **25** | **24** | **36** |

## Pruned

- C: dominated by A. In plan mode its dialog looks the same as A's, and it adds two-file plumbing in the pane, verify and Closing.
- B: kept for the record but far behind (25). The ExitPlanMode dialog never shows the digest, so plan mode is not solved.

## Near-tie

A (35) and D (36) are within 10%. The choice is a value judgement: informed approval (A) versus enforced confirmation (D). D also adds a dialog and a rewrite loop to every plan that has assumptions.

## Hybrid A+D

A's Review section in every plan. Before approval, ask only the **high-impact** assumptions in one AskUserQuestion: files outside the areas confirmed at the gate, a public interface or name, a new dependency, a deleted or moved file. Low-impact ones (version bump, wiki, changelog) stay listed in Review and are never asked. No high-impact assumption means no dialog. This keeps D's "nothing big passes unseen" and avoids its click-through risk on routine items.

## Recommendation

Hybrid A+D. A alone relies on the reading habit this change exists to fix. D alone asks about routine items until the user stops reading the questions. The hybrid asks only where a silent choice would actually surprise the user, and it changes no code.

## Choice

Hybrid A+D, picked by the user: the Review section informs on every item, and a dialog confirms only the assumptions that would surprise them.
