---
name: definitions
description: Writes the project's living spec (docs/SPEC.md and docs/spec/<area>.md) as EARS requirement lines with stable R-IDs, adopts an existing spec into that form, or splits it into area files.
disable-model-invocation: true
argument-hint: "[adopt | split] [what the system is]"
---

The user wants a spec for the project: `$ARGUMENTS`. If that is empty and the mode needs a description, ask what the system is, then continue.

Before anything else, read [SPEC-FORMAT.md](./SPEC-FORMAT.md) and [DECISIONS-FORMAT.md](./DECISIONS-FORMAT.md) (relative to this skill's base directory). Never copy their templates here or into your answers from memory: follow them.

If `AGENTS.md` has no `## Constitution (v` line, say in one line that `/laws` comes first in the SDD flow, and continue. Commits then use the default commit block of [CONSTITUTION-FORMAT.md](../constitution/CONSTITUTION-FORMAT.md) (git principle).

Talk to the user in the language they write in. Write every file in English.

## Where things go

- `<root>`: the root printed by `bash <this skill's base directory>/../grill/changes.sh root` (the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`). On exit 3 ask the user once: `git init` here (Recommended), use this folder without git, or another folder; write nothing before the answer.
- The spec files are those of SPEC-FORMAT.md: `<root>/docs/SPEC.md`, `<root>/docs/spec/<area>.md`, `<root>/docs/DECISIONS.md`.
- Adopt proposals go in `<root>/docs/changes/specify-adopt/`: `proposal/docs/SPEC.md`, `proposal/docs/spec/<area>.md`, `proposal/docs/DECISIONS.md`, `mapping.md`. When done, `bash <this skill's base directory>/../grill/changes.sh archive specify-adopt` archives them to `docs/changes/archive/YYYY-MM-DD-specify-adopt/`.
- **In plan mode** you can write only the plan-mode file. Put everything there instead, as sections (one per file), and write it out after the user approves.

## 0. Mode

An explicit `adopt` or `split` argument wins. Otherwise:

- **new**: there is no `docs/SPEC.md` and no source files. "Source files" are tracked files outside docs and the rules/readme files: `git ls-files | grep -vE '^(docs/|README|AGENTS\.md|CLAUDE\.md|LICENSE|\.)' | head -1` prints something.
- **adopt**: there is a `SPEC.md` or source files, and no R-IDs yet.
- **R-IDs present** (`grep -qE '^- \*\*R-[A-Z][A-Z0-9]*-[0-9]{2,}\*\*' docs/SPEC.md docs/spec/*.md 2>/dev/null` succeeds): change nothing. Print the status: each area with its prefix, R-line count and line count (`wc -l`), the number of `[NEEDS CLARIFICATION` markers, and the Retired lines. Then say: "Requirements change only through `/grill <request>`; `/definitions split` once SPEC.md passes ~300 lines."

## New

Interview as `/grill` does: one question at a time, each with your recommended answer worded so that "yes" accepts it. Facts you can look up are yours to find (`Explore` for the code); never ask for them. Before a question that rests on a technical quantity, explain it first, as `/grill` does ([SKILL.md](../grill/SKILL.md), step 2).

1. Ask, in order: the purpose (3–5 sentences), the actors, the areas (propose the areas and a 2–5 letter prefix each), then the behaviours of each area.
2. Draft the EARS lines from the answers and show them area by area. After each area call `AskUserQuestion` with one question stating the area's lines: "Confirm" / "Needs changes". Go to the next area only on "Confirm".
3. Then collect: success criteria (3–7, measurable), constraints (at most 10 lines), assumptions (a default for every gap), and at most 3 `[NEEDS CLARIFICATION: …]` markers where no reasonable default exists.
4. Glossary: capture each domain term as it comes up and challenge fuzzy or overloaded ones ("you said 'window': pulses or seconds?").
5. Write single-file `docs/SPEC.md` unless the whole is expected past ~300 lines (then the index plus `docs/spec/<area>.md`). Create `docs/DECISIONS.md` from the DECISIONS-FORMAT layout if absent, with a D-entry only for decisions that meet its three criteria.
6. Commit per the git principle: `docs(spec): write the living spec`.

## Adopt

Convert an existing spec and decisions table to the format, area by area, without losing content.

1. Read the old `SPEC.md` and `DECISIONS.md` in full. One `Explore` agent (thoroughness "very thorough" for a big repo, "medium" otherwise) maps the code: modules, entry points or routes, and tests (paths and test names). It returns them with paths.
2. Propose the area table (`Area | Prefix | Sources | Est. lines`) and get approval. Then write the index, `proposal/docs/SPEC.md` (Purpose, Glossary, Constraints, Success criteria, Areas), from the matching parts of the old spec, with its mapping rows; get approval.
3. For each area in turn, write `docs/changes/specify-adopt/proposal/docs/spec/<area>.md` (or the area section in `proposal/docs/SPEC.md` while the total stays small):
   - Prose becomes EARS lines; rationale becomes D-entry candidates; equations become theory candidates; stack and layout go to Constraints or the README.
   - Keep `mapping.md`, a table `| Source file:line | Text | Destination |`. Destination is one of `R-PFX-NN`, `Assumption (PFX)`, `Constraints`, `Glossary`, `D-entry candidate`, `theory candidate: docs/theory/<topic>.md`, `README.md`, `AGENTS.md Conventions`, `dropped (user said yes)`.
   - Every sentence of the old spec has a row. Nothing is dropped without a yes.
   - Behaviour the code shows but the old spec never stated is proposed as an R-line with the row's source `code: <path>:<line>`; only the user's yes keeps it.
   - Equations: with the user's yes, each moves verbatim into `docs/theory/<topic>.md` in the format of [THEORY-FORMAT.md](../grill/THEORY-FORMAT.md), with `Status: Draft` and `Source: to be found` where the old spec gave none. The R-line cites it (`docs/theory/<topic>.md eq. (n)`, no backticks inside). Say that the Draft doc needs `/grill approve docs/theory/<topic>.md` before code may cite it.
   - Show the area file and its mapping rows (the diff) and get approval before the next area.
4. Convert the decisions table (one with a Status column):
   - Decided rows become D-NN entries (1–3 sentences each, DECISIONS-FORMAT layout; IDs from 01 in table order; when D-IDs already exist, take them with `bash ./ids.sh take D <count> specify-adopt`).
   - Open rows become `## Open` bullets.
   - Deferred and Not planned rows become D-entries that say what is not done and why.
   - Write `proposal/docs/DECISIONS.md` and its mapping rows; get approval.
5. Offer `docs/changes/tag-tests/plan.md`, in the format of [PLAN-FORMAT.md](../grill/PLAN-FORMAT.md) (`mode: sdd`, `lane: feature`, Spec delta all `none`, Decision records "None: …"). It has one `haiku` / `principia:executor-fast` task per test file. Each task lists, per test function, the exact R-IDs to add to its docstring (you compute the mapping from the tests and the new spec). Verify greps the IDs and runs the constitution's Test command. Don't: change an assertion, a test name or any code. After the adopt commit the user says "approve the plan", then runs it from the line to paste after /clear.
6. On final approval copy the proposal into place, then `bash <this skill's base directory>/../grill/changes.sh archive specify-adopt`. Commit per the git principle with the paths `docs/SPEC.md`, `docs/spec/`, `docs/DECISIONS.md`, any `docs/theory/` docs and the archived folder: `docs(spec): adopt the living spec`.

## Split

Mechanical: no wording changes, no new requirements.

1. Check that `docs/SPEC.md` is committed and clean (`git diff --quiet HEAD -- docs/SPEC.md`). Otherwise stop and ask the user to commit it.
2. Move each `## Area: <Name> (R-<PFX>)` section verbatim to `docs/spec/<area>.md`, with every heading raised one level (`## Area: <Name> (R-<PFX>)` becomes `# <Name> (R-<PFX>)`, `### Requirements` becomes `## Requirements`, `####` becomes `###`). The Areas table's File column then names the area file.
3. Check that the R-ID multiset is unchanged. It must print nothing; quote its output verbatim:

```bash
diff <(git show HEAD:docs/SPEC.md | grep -oE 'R-[A-Z][A-Z0-9]*-[0-9]{2,}' | sort) <(cat docs/SPEC.md docs/spec/*.md | grep -oE 'R-[A-Z][A-Z0-9]*-[0-9]{2,}' | sort)
```

4. No D-entry. Commit per the git principle: `docs(spec): split into area files`.

## Done

Print the paths written and what the user types next:

- `/grill <request>` to change behaviour: requirements change only through a plan's Spec delta.
- After adopt: "approve the plan" and the pasted line after /clear to run tag-tests, then `/grill approve docs/theory/<topic>.md` for each Draft theory doc it created.

## Anti-patterns

- Why or history in the spec (it goes to `docs/DECISIONS.md`).
- More than 3 `[NEEDS CLARIFICATION` markers: turn the rest into assumptions.
- A requirement line that wraps or holds two SHALLs.
- Behaviour the user did not confirm.
- Dropping old content without a yes.
- Changing the requirements of an existing spec here instead of through `/grill`.
- Re-numbering or reusing IDs.
- Asking several questions at once, or asking for a fact you could look up.
