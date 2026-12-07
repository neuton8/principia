# SDD mode

`/grill` reads this file in full in an SDD project, together with `../definitions/SPEC-FORMAT.md`; in classic mode it reads only `## Lanes`, minus the delta and the constitution. Paths are relative to this skill's base directory.
It adds to `SKILL.md` and overrides it where they differ.

## Detect

Run from `<root>`: `grep -qE '^## Constitution \(v' AGENTS.md && test -f docs/SPEC.md`.

- Both present: SDD mode. Set `mode: sdd` in the plan.
- Neither: classic mode. `SKILL.md` alone: the same lanes, but no delta and no constitution check.
- Exactly one: name the missing command (`/laws` for AGENTS.md, `/definitions` for docs/SPEC.md) and ask "continue in classic mode?" before anything else.

## Read

In this order, and nothing else:

1. The Constitution and Commands sections of `AGENTS.md`. Note its version (for the plan's `constitution:` field) and whether it has the git, theory and trivial principles of `../laws/CONSTITUTION-FORMAT.md`.
2. The `docs/SPEC.md` index: Purpose, Glossary, Constraints, Areas table.
3. The area files the request touches, chosen from the Areas table (in single-file mode, those `## Area:` sections).
4. The D-entries that reference the touched IDs: `grep -nE 'Refs:.*R-<PFX>-' docs/DECISIONS.md` per touched prefix, plus the `## Open` bullets for those areas.
5. The theory docs the touched R-lines cite.

"Nothing else" means no other area files, and nothing from `docs/changes/archive/` unless a D-entry's Refs points there and the question needs it. The research step of `SKILL.md` (§1) still runs; in SDD mode the Explore prompt includes these files.

## Lanes

**TRIVIAL**: no change to a code path's result, a test assertion, a requirement's meaning, a dependency, an interface or an equation; no rules file touched; no open decision. A trivial principle in the constitution (one that spells out which changes count as trivial) replaces these criteria.

**SMALL**: at most 1 area; no real design alternative, new dependency, amendment, or new or changed equation (making code match an Approved theory doc qualifies); at most 3 tasks (tests, code, apply delta). A bug fix with an empty delta still adds a regression test that cites the R-ID: the test case that reproduces the bug, whose red is its assertion failing. What `SKILL.md` does for SMALL (Explore only, scoped to the area and its code; two gate questions; no Tree of Thought) is defined there.

**FEATURE**: everything else.

Ask in one `AskUserQuestion` call with up to three questions:

- The lane: the recommended lane first, its label ending in "(Recommended)" and its description naming the criterion that decides it; the other lanes after.
- "Theory doc first (Recommended)" / "Skip", only when `./THEORY.md` says the theory module applies.
- The extras, only when the recommended lane is FEATURE: header `Extras`, `multiSelect: true`, and exactly four options in this order: **Web research** (the State of the art agent of `SKILL.md` step 1), **Paper search** (papers through the Consensus MCP), **Tree of Thought** (`./TREE.md` at the approach decision) and **None** (only the codebase agent and the interview). Add " (Recommended)" to each label this request calls for: Web research when the request depends on knowledge outside the repo (a library, a protocol, an algorithm, a problem others have solved); Paper search for scientific or mathematical work; Tree of Thought when the approach has a real alternative; None when no step qualifies. Each description says in one line why the step is or is not recommended for this request.

This is the one deliberate exception to one question at a time: the answers are independent.

**Extras.** Run exactly the checked steps. None, or an empty answer, means no extra step. None checked together with other steps: run the other steps and say so in one line. When the request's words settle all three steps ("no extras", "only tree of thought"), leave the extras question out and follow the words; when they settle only some, ask it and mark those steps as the words say. A vague word such as "quick" settles nothing. The extras do not apply to TRIVIAL or SMALL: if the user picks a lighter lane than FEATURE, ignore the answer; if the lane becomes FEATURE later (picked over a lighter recommendation, or upgraded), ask the extras question then, on its own, and run the checked steps. Leaving a step unchecked is not a lane downgrade.

TRIVIAL flow: send one chat message naming the files, the change and why it is trivial. On the user's yes, edit the files yourself (no executors, no plan file), run every `## Commands` entry that is not "none", then commit per the git principle. In plan mode, put the same lines in the plan-mode file and call ExitPlanMode; make the edit after approval. An edit that turns out to touch behaviour stops and is upgraded.

A request to review or approve a `Draft` theory doc gets no lane dialog up front: it follows `./THEORY.md` (Reviewing a Draft doc), whose last step opens this dialog if work remains.

Lanes upgrade at any point: say so in one line and keep what is settled. They never downgrade silently. If the user picks a lighter lane than the criteria allow, name the failing criterion once, then follow the user.

## Writing the delta

The delta follows `../definitions/SPEC-FORMAT.md` (Requirement lines, IDs, Changing the spec) and sits in the plan's `## Spec delta` (`./PLAN-FORMAT.md`).

- Take each new R-ID, D-ID and C-ID with `bash ../definitions/ids.sh take <kind> <count> <slug>` when you write the delta (`../definitions/SPEC-FORMAT.md`, IDs); the ledger reserves them at once, for every chat and worktree. In plan mode this is allowed: say in one line that it writes only under `.git/principia/`. If the harness refuses it, write `R-<PFX>-new<n>` / `D-new<n>` placeholders and run `take` right after approval, before writing `docs/changes/<slug>/`.
- Each line states behaviour only. The reason goes into the plan's `## Decision records` when it meets the three criteria of `../definitions/DECISIONS-FORMAT.md`, otherwise nowhere. Equations go to the theory doc and the line cites them.
- A `[NEEDS CLARIFICATION]` marker in a touched area becomes an interview question; the delta replaces it (MODIFIED) with the answer.
- Every REMOVED line has its Reason, Migration and Record (a D-entry).
- A new or changed glossary term goes under "Index and glossary".
- The final gate's success-criteria question shows the delta lines and the stories (in SMALL, the test cases) verbatim. Every ADDED or MODIFIED R-ID is in the `Refs:` line of at least one story.

## Constitution check

Fill the plan's `## Constitution check` table with only the principles the change touches.

- A SHOULD deviation needs a one-line justification in the Result column.
- A MUST violation is never justified. It blocks the plan until `/laws amend` (a new version, then re-check) or an exception the user grants explicitly, recorded under Decision records as a D-entry with `Status: exception to C-NN`.
- Record the constitution version in the plan's frontmatter (`constitution: vX.Y`). If AGENTS.md has a newer version when the plan is implemented, re-run the check first.

## Closing

- In plan mode, after approval, first write `docs/changes/<slug>/` (plan.md, decisions/, tree.md) with `status: approved`. In normal mode, the user's "approve the plan" (or "implement the plan") sets `status: approved`. Either way the planning window then ends with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` and dispatches nothing; execution runs in the fresh window, or in this one on "implement here".
- The orchestrator re-runs each task's Verify itself: a report is not evidence.
- After the last wave it runs the plan's `## Closing` steps in order: spec applied, delta coverage, frozen tests unchanged (`red.md`'s hashes) and the manual checklist, decision records present, constitution checks (every `Check:` line of AGENTS.md; a failure stops the Closing), `status: done` and the archive of both trees (`changes.sh archive <slug>`: `docs/changes/archive/YYYY-MM-DD-<slug>/` and `prototypes/archive/YYYY-MM-DD-<slug>/`).
- Then it commits per the git principle: code, tests, spec, decisions and the archived folders together, one commit per change.
