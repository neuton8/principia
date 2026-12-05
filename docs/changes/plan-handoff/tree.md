# Tree of Thought: how the hand-off prompt reaches the fresh window

**Mode**: inline, with image mockups (custom: inline, with image of prototype)

## Rubric
| Criterion | Weight |
| --- | --- |
| C1 "implement the plan" in the grill window: plan approved, card Planned, no execution, prompt shown | 3 |
| C2 Plan-mode approval does the same | 3 |
| C3 After /clear or in a new claude, pasting the prompt runs wave 0 and the waves, with the band | 3 |
| C4 "implement here" executes in the same window | 2 |
| C5 A second paste, or a plan done or executing, does not start a second run | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 2 |

## Branches

### A: Text only (conservative)
**Approach**: Only text changes. /grill step 7c, SDD.md Closing, the ORCHESTRATION section and the ExitPlanMode REMINDER (hooks/register.tsx:24-43) say: on approval, set `status: approved`, move the card, print `implement docs/changes/<slug>/plan.md` and stop. The orchestration rule refuses a plan whose status is not `approved`. The wiki's existing path form (docs/wiki/commands.md:218) becomes the hand-off line.
**Reuses**: the existing path form; session.start's findNewestApprovedPlan (hooks/progress/index.tsx:76-98); backlog.sh start's refusals (skills/ideas/backlog.sh:198-199).
**Risks**: the model executes anyway out of habit (med/high; mitigation: the REMINDER text and a test on it); the user forgets /clear (low/low).
**Cost**: S, text and tests only.
**Gives up**: you select and copy the line yourself.
**Best when**: you work in a plain terminal and don't mind a mouse selection.

### B: Text plus clipboard
**Approach**: A, plus a hook that calls `$.ui.copy` with the line when a plan.md is written with `status: approved` (the hook that already sets the active plan, hooks/progress/index.tsx:286-295) and on ExitPlanMode. A toast says it was copied.
**Risks**: the copy fails over SSH or on a remote surface (med/low; the line is still printed); the copy fires on a status flip for another reason (low/low).
**Cost**: S-M, one hook and its tests.
**Gives up**: a little code for one less selection.

### C: Pre-filled after /clear (bold)
**Approach**: A, plus an atom holding the pending hand-off; the classic.SessionStart hook with source "clear" (hooks/progress/index.tsx:211-219) calls `$.prompt.fill` with the line, so you only press Enter.
**Risks**: whether fill works inside SessionStart(clear) is not documented (med/high; needs a prototype); a stale pending hand-off fills the wrong plan (med/med; cleared when the plan starts or another is approved); isFilled false under a dialog (low/low).
**Cost**: M, an atom, a hook, lifecycle and tests.
**Gives up**: simplicity; only the same process benefits; a new terminal falls back to A.

### D: A dedicated command
**Approach**: a new skill `/principia:implement [slug]` holds the execution rules (status check, wave 0, orchestration) and is the hand-off line. With no slug it takes the newest approved plan.
**Risks**: two entry points (the phrase and the command) drift apart (med/med); the always-loaded section and the skill duplicate rules (med/low).
**Cost**: M, a new skill, docs, tests.
**Gives up**: the single phrase as the one way in.
**Best when**: you want the execution rules out of the always-loaded section.

## Scores
| Criterion (weight) | A | B | C | D |
| --- | --- | --- | --- | --- |
| C1 (3) | 3 | 3 | 3 | 3 |
| C2 (3) | 3 | 3 | 3 | 3 |
| C3 (3) | 3 | 3 | 3 | 3 |
| C4 (2) | 3 | 3 | 3 | 3 |
| C5 (2) | 3 | 3 | 3 | 3 |
| Risk (2) | 3 | 2 | 1 | 2 |
| Cost (2) | 3 | 2 | 1 | 1 |
| **Weighted total** | **51** | **47** | **43** | **45** |

## Pruned
- C: dominated by A (same criteria, higher risk and cost). Its benefit (no paste) is not in the rubric.
- D: dominated by A (same criteria, higher risk and cost). Its benefit (rules out of the always-loaded section) is not in the rubric.

## Prototypes
- A: prototypes/A-mockup.png (html beside it): grill window ends with the printed line; fresh window pastes it.
- B: prototypes/B-mockup.png: same, with a "copied" toast.
- C: prototypes/C-mockup.png: /clear fills the prompt box.
- D: prototypes/D-mockup.png: /principia:implement <slug>.

## Choice
A (user's pick), matching the recommendation.

## Recommendation
A, because it meets every criterion at the lowest risk and cost. Near-tie: B (47, within 10%); the choice between them is whether one copy is worth one hook. Low paste effort as a weighted criterion would flip it toward B or C.
