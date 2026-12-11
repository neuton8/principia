# Pipelines

Which commands to type, in which order, for each situation. [Home](./README.md) · [Commands](./commands.md) · [Concepts](./concepts.md) · [Troubleshooting](./troubleshooting.md)

| # | Situation | Starts with |
| --- | --- | --- |
| 1 | [A new project](#1-a-new-project) | `/laws` |
| 2 | [An existing project, first time with principia](#2-an-existing-project-first-time-with-principia) | `/laws adopt` |
| 3 | [A new feature](#3-a-new-feature) | `/grill add …` |
| 4 | [A new or changed equation](#4-a-new-or-changed-equation) | `/grill use …` |
| 5 | [A bug fix](#5-a-bug-fix) | `/grill fix …` |
| 6 | [A trivial edit](#6-a-trivial-edit) | `/grill fix the typo …` |
| 7 | [Removing a behaviour](#7-removing-a-behaviour) | `/grill remove …` |
| 8 | [A plan breaks a MUST rule](#8-a-plan-breaks-a-must-rule) | `/laws amend …` |
| 9 | [Changing the rules](#9-changing-the-rules) | `/laws amend …` |
| 10 | [The spec got long](#10-the-spec-got-long) | `/definitions split` |
| 11 | [Working in plan mode](#11-working-in-plan-mode) | shift+tab, then `/grill …` |
| 12 | [A project without a constitution or spec](#12-a-project-without-a-constitution-or-spec) | `/grill …` |
| 13 | [Coming back after a break](#13-coming-back-after-a-break) | `/definitions` |
| 14 | [Learning the theory first](#14-learning-the-theory-first) | `/lectures …` |
| 15 | [Approving a Draft theory doc](#15-approving-a-draft-theory-doc) | `/grill approve docs/theory/…` |
| 16 | [Learning from your own problem](#16-learning-from-your-own-problem) | `/lectures …` |

The examples use a CA-CFAR detector library with areas `DET` (detection) and `IO` (input).

---

## 1. A new project

**Situation:** an empty or nearly empty repo.

```
/laws
/definitions a CA-CFAR detector library for radar range profiles
```

1. **`/laws`** (new mode).
   - It detects `uv`, `pytest` and `ruff`, then asks one thing at a time: a one-line description, the commands, one multi-select per principle group, any rule of your own, the papers folder for Theory first.
   - You approve the draft.
   - It writes `AGENTS.md` v1.0, `CLAUDE.md` (`@AGENTS.md`) and `docs/DECISIONS.md` with `D-01: Adopt constitution v1.0`.
   - Run the commit block it posts: `docs(constitution): adopt v1.0`.
2. **`/definitions …`** (new mode).
   - It asks for the purpose, the actors and the areas (`DET`, `IO`), then the behaviours of each area.
   - You confirm each area's lines, for example:
     `- **R-DET-02** THE SYSTEM SHALL compute the CA-CFAR threshold of docs/theory/ca-cfar.md eq. (1) for every range cell.`
   - It writes `docs/SPEC.md` (one file while it is small).
   - Run its commit block: `docs(spec): write the living spec`.
3. From here on, every change is [3](#3-a-new-feature), [4](#4-a-new-or-changed-equation), [5](#5-a-bug-fix) or [6](#6-a-trivial-edit).

---

## 2. An existing project, first time with principia

**Situation:** code, tests, an `AGENTS.md` with rules, maybe an old `docs/SPEC.md` and a `DECISIONS.md` table.
```
/laws adopt
/definitions adopt
approve the plan            # the tag-tests plan; then /clear and paste the line it prints
/grill approve docs/theory/<topic>.md   # once per Draft theory doc adopt created
```

1. **`/laws adopt`.** Every sentence of your `AGENTS.md` / `CLAUDE.md` gets a row in `mapping.md` and a destination (a C-NN rule, Commands, Conventions, `CLAUDE.md`, a D-entry, or "for `/definitions adopt`"). You review the diff; nothing is dropped without your yes. Commit.
2. **`/definitions adopt`.**
   - Approve the area table, then each area's file, one at a time.
   - Old prose becomes EARS lines, rationale becomes D-entries, equations move to `docs/theory/` as Draft.
   - Behaviour that only the code shows is proposed as new lines; you keep or drop each.
   - The old decisions table becomes D-NN entries and `## Open` bullets.
   - Commit, then accept the offered tag-tests plan.
3. **`approve the plan`, then the pasted line after `/clear`.** Haiku tasks add R-IDs to existing test docstrings, one test file per task. No test or code logic changes.
4. **`/grill approve docs/theory/<topic>.md`**, once per Draft doc that adopt created: sources found, code compared, doc approved; see [15](#15-approving-a-draft-theory-doc).

Until step 3 is done, no test cites an R-ID. That is expected.

---

## 3. A new feature

**Situation:** new behaviour, with real design choices.

```
/grill add CSV export of the detection list
approve the plan            # then /clear and paste the line it prints
```

1. **Lane dialog:** FEATURE (Recommended: a new interface, a design choice on the format), with the Extras checkboxes: Web research (Recommended: other tools already export detection lists), Paper search, Tree of Thought (Recommended: more than one format is defensible), None.
2. **Research:** one agent reads the code; with Web research checked, another looks at how others do it. Findings become questions, options, out-of-scope items or risks.
3. **Interview:** one question at a time, each with a recommended answer. Say "yes", pick an option, or answer `B, but …` for an option file. With Tree of Thought checked, at the approach decision it asks in chat how to branch, with a reason per option: inline by default, in parallel on an external orchestrator when one is available, or in parallel on Claude subagents (heavy on usage limits), or anything you ask, such as a prototype of each branch; unchecked, the approach is one ordinary question. Say "branch it out" to run it on any decision.
4. **Stories, then the final gate:** `/grill` writes `docs/changes/<slug>/stories.md` (Given/When/Then stories, each with a table of cases: input, expected, origin, tolerance); you correct it in chat or in the file. Then four questions (problem, the stories with the delta lines verbatim, approach, out of scope). Confirm or send it back.
5. **Plan:** `docs/changes/export-csv/plan.md` with, for example,
   `ADDED R-IO-04 WHEN the user requests an export THE SYSTEM SHALL write the detection list as CSV with columns range_m, power_db, threshold_db.`
   Read it; ask for changes in chat if needed.
6. **`approve the plan`, then the pasted line after `/clear`:**
   - wave 1: tests citing R-IO-04 (expected to fail);
   - wave 2: the code;
   - last wave: the delta copied into the spec;
   - Closing: checks, archive to `docs/changes/archive/<date>-export-csv/` (and `prototypes/archive/` when it has prototypes), one commit block.

---

## 4. A new or changed equation

**Situation:** a new estimator, a changed threshold formula, a display reduction. Needs a Theory first rule in the constitution.

```
/grill add OS-CFAR as an alternative to CA-CFAR
   → Theory doc first (Recommended)
approve the plan            # then /clear and paste the line it prints
```

1. **Lane dialog:** FEATURE (a new equation) **and** "Theory doc first (Recommended)".
2. **Theory module, before any interview on the design:**
   - finds the primary source (Rohling, 1983, for OS-CFAR) and a source for each property used;
   - files the PDFs in the papers folder, or lists paywalled ones in the to-download file;
   - drafts `docs/theory/os-cfar.md`: notation with units and code names, numbered equations each with an **In words** paragraph under it, its source or a derivation and its check (Wolfram or a numerical script), choices, edge cases;
   - you read, comment, approve → `Status: Approved 2026-11-12`;
   - run its own commit block: `docs(theory): add os-cfar`.
3. **Interview and plan.** The plan has:
   - `## Theory`: each equation mapped to its requirement, function and test;
   - `## Tolerances`, fixed before any code, e.g. a Monte Carlo test with seed 1234, N = 1e6 trials, P_fa = 1e-4, band p ± 4√(p(1−p)/N) = 1e-4 ± 4e-5, false-failure rate ≈ 6.3e-5;
   - a delta like `ADDED R-DET-05 WHERE method="os" THE SYSTEM SHALL compute the threshold of docs/theory/os-cfar.md eq. (3).`
4. **`approve the plan`, then the pasted line after `/clear`.** The tests in wave 1 cite `docs/theory/os-cfar.md eq. (3)` and R-DET-05. The implementation task may not edit them or loosen a tolerance; its docstring says `Implements docs/theory/os-cfar.md eq. (3).`

If the code cannot follow the doc (a missing case, a wrong normalisation), work stops. The doc goes back to Draft and is re-approved and re-committed before work resumes.

**Changing an existing equation** is the same with a MODIFIED line: `/grill use the biased autocovariance estimator` → the theory doc is revised (back to Draft, re-approved) → the plan has `MODIFIED R-ACF-03` with its Was and Now lines.

---

## 5. A bug fix

**Situation:** the code does not do what the spec says.

```
/grill fix: threshold is off by one cell at the profile edge
approve the plan            # then /clear and paste the line it prints
```

1. **Lane dialog:** SMALL (one area, no design alternative). The research is one agent on the `DET` area and its code; there is no Tree of Thought, and the final gate asks only the problem and the test cases, one of which reproduces the bug with the value the code should return.
2. **Plan:** up to 3 tasks. The Spec delta is usually `none` (the requirement was right; the code was wrong), but there is always a regression test that cites the R-ID, e.g. `R-DET-03`.
3. **`approve the plan`, then the pasted line after `/clear`:** the test fails first, on its assertion, and the orchestrator records it in `red.md`; then the fix, then Closing and the commit block (`fix(det): …`).

If the bug shows the requirement itself was wrong or incomplete, the delta has a MODIFIED line, and the change may move up to FEATURE.

---

## 6. A trivial edit

**Situation:** a typo, a stale comment, a formatting fix: nothing a test or a result could notice.

```
/grill fix the typo in the DET docstrings
```

1. **Lane dialog:** TRIVIAL.
2. One message: the files, the change and why it is behaviour-neutral. Say yes.
3. Claude edits the files itself (no executors, no plan file), runs every command in the constitution's Commands section, and posts the commit block.

If the edit turns out to touch behaviour, it stops and moves the change up to SMALL. A trivial rule in your constitution (a list such as "lint and format fixes, typos, stale comments") replaces the built-in criteria.

---

## 7. Removing a behaviour

```
/grill remove the max_lag parameter
approve the plan            # then /clear and paste the line it prints
```

- The plan's delta has a REMOVED line with three parts: `Reason`, `Migration` (what callers must do) and `Record` (a D-entry, which is always written for a removal).
- The apply task deletes the line and adds the ID to the area's `Retired:` line. The ID is never reused.
- Closing checks that no test still cites the removed ID.

---

## 8. A plan breaks a MUST rule

**Situation:** during `/grill`, the Constitution check finds that the change would violate a MUST, e.g. the new test needs a recorded `.npy` profile in the repo, against "Raw data stays out".

The plan is blocked. Two ways out:

1. **Change the rule** for good: `/laws amend <change>` (see [9](#9-changing-the-rules)), then go back to the `/grill`. The plan re-runs its check against the new version.
2. **Grant a one-off exception:** tell `/grill` explicitly that you allow it. The plan gets a D-entry with `Status: exception to C-NN` and the reason.

A SHOULD rule is different: the plan may deviate with a one-line justification in the Constitution check table.

---

## 9. Changing the rules

```
/laws amend allow agents to commit after showing the message
```

1. It drafts the change, shows the diff and computes the bump: v1.0 → v1.1 for an added or reworded rule, v1.1 → v2.0 for a removed or redefined one.
2. It writes the D-entry `Status: amends C-03 (v1.0 → v1.1)` with the reason.
3. It lists the open plans checked against the old version. Each re-runs its Constitution check before it is implemented.
4. Commit: `docs(constitution): amend to v1.1 (C-03)`.

---

## 10. The spec got long

**Situation:** `/definitions` status shows that `docs/SPEC.md` passed ~300 lines.

```
/definitions split
```

Commit `docs/SPEC.md` first. It moves each area to `docs/spec/<area>.md` word for word, checks that the set of R-IDs is unchanged, and posts `docs(spec): split into area files`. From then on, `/grill` reads only the area files a change touches.

---

## 11. Working in plan mode

Every command works in plan mode (shift+tab before typing it).

- Proposals, plans, option files and the Tree of Thought all go into the plan-mode file as sections.
- The plan-mode file opens on Context and Review, so the approval dialog shows them first. High-impact assumptions are asked in a dialog before it.
- Approving the plan (ExitPlanMode) writes `docs/changes/<slug>/` first, with `status: approved`, and ends with the line to paste after `/clear`: nothing runs in the planning window. A plan-mode plan that did not come from `/grill` is saved as `docs/changes/<slug>/plan.md` first. Say `implement here` to run it in the same window.
- TRIVIAL in plan mode: the one-message summary goes into the plan file; the edit happens after approval.
- The theory module asks you to leave plan mode to write the theory draft, and re-enters plan mode after the doc is approved and committed.

---

## 12. A project without a constitution or spec

**Situation:** a quick script repo, someone else's project, a prototype.

```
/grill add a --dry-run flag
approve the plan            # then /clear and paste the line it prints
```

- `/grill` runs in classic mode: the same lanes, but no spec delta and no Constitution check.
- The plan goes to `docs/changes/<slug>/plan.md`. Closing runs the final checks, sets `status: done` and posts the commit block, then archives both trees like an SDD change.
- Commit rules come from the project's `AGENTS.md` / `CLAUDE.md`, or by default the commit block that you run yourself.
- If only one of the two exists (a constitution but no spec, or the reverse), `/grill` names the missing command and asks whether to continue in classic mode.

To move the project to SDD later, follow [2](#2-an-existing-project-first-time-with-principia).

---

## 13. Coming back after a break

```
/definitions                 # status: areas, requirement counts, markers, retired IDs
ls docs/changes/         # open changes (archive/ holds the closed ones)
ls prototypes/          # open changes' prototypes (archive/ holds the closed ones)
```

- A folder in `docs/changes/` with `status: draft` is a plan that was never approved. Read it, ask for changes in chat, then say `implement docs/changes/<slug>/plan.md`.
- `status: approved` means execution started and did not finish. Say `implement docs/changes/<slug>/plan.md, re-run the Verify of the tasks already done and continue from the first that fails`. Checkboxes and old reports are not evidence; the Verify commands are.
- `status: done` but not in `archive/` means Closing stopped before the archive step.
- Why something is the way it is: `grep -n 'R-DET-03' docs/DECISIONS.md`, then the archived plan in its `Refs:`.

---

## 14. Learning the theory first

**Situation:** you need to understand a topic before you can make design decisions about it.

```
/lectures order-statistic CFAR
...lessons over several sessions...
/grill add OS-CFAR as an alternative to CA-CFAR
```

`/lectures` is separate from the spec-driven loop: its workspace lives in `~/Documentos/learning/`, not in the project. What you learn there makes you faster at answering `/grill`'s questions and at reviewing the theory doc it drafts. Sources it finds for you (`RESOURCES.md`) can go into the project's papers folder.

---

## 15. Approving a Draft theory doc

**Situation:** `docs/theory/acf.md` says `Status: Draft`, because `/definitions adopt` moved the equations from the old spec with `Source: to be found`.

```
/grill approve docs/theory/acf.md
approve the plan          # only if it opened a follow-up change; then /clear and paste the line it prints
```

1. It maps who cites each equation: the R-lines, functions, tests and help text.
2. It finds and files the missing sources (papers folder, or the to-download file for paywalled ones) and fills the empty parts of the doc, including the missing In-words paragraphs. Equation numbers stay the same.
3. It compares each function with its equation and shows you a table, e.g.

   | Eq. | Verdict |
   | --- | --- |
   | (1) | matches `src/acf.py:42` |
   | (2) | differs: `src/acf.py:58` divides by N − k, the doc by N |
   | (3) | no test |

4. For each `differs` you decide: the doc is right (the code gets fixed) or the code is right (the equation is revised, with a source).
5. It approves the doc and posts its commit block: `docs(theory): approve acf`.
6. If anything is left (eq. (2)'s code, eq. (3)'s missing test), it opens the lane dialog for the follow-up, usually SMALL. The plan writes the tests first, then fixes the code. If everything matched, `/grill` ends there.

---

## 16. Learning from your own problem

**Situation:** you have your own data and a number you must produce and defend (a bound in a dissertation, a threshold in a live system), and theory-first lessons keep the end out of sight.

```
/lectures clutter correlation
...the interview: pick Applied, say where the data is and which numbers you need...
! uv run python applied/01-fit-cells.py     # the command it gives you, after you predict the numbers
...one lesson per number still owed; each later session opens by asking you to defend one...
```

The tutor writes every script into the course's `applied/` folder and reads your data where it lives; nothing is written into your project. `NUMBERS.md` lists each number with the theory and the defaults it rests on, and whether it is owed, taught or defended.
