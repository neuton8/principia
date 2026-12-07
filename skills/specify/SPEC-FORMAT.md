# Spec format

The spec says what the system does now, nothing else. `/definitions` writes it, `/grill` changes it through a plan's `## Spec delta`. This file is the only definition of the format: read it by relative path, never copy it.

## Files

- Index: `docs/SPEC.md`.
- Areas: one file per area, `docs/spec/<area>.md`.
- Single-file mode: while the spec is small, each area is a `## Area: <Name> (R-<PFX>)` section after `## Areas` in `docs/SPEC.md`. It holds `### Requirements` (optional `####` groups), `### Assumptions` and its own `Retired:` line. At about 300 lines, run `/definitions split` to move each section to `docs/spec/<area>.md`.

## Index template

````md
# <Project>: specification

What the system does now. Why: `docs/DECISIONS.md`. Equations: `docs/theory/`. Agent rules: `AGENTS.md`.

## Purpose

<3–5 sentences: what the system is, who uses it, what problem it solves.>

## Glossary

<One entry per domain term: **Term**: 1–2 sentences. _Avoid_: synonyms the project does not use. Past about 30 terms, move the list to `docs/GLOSSARY.md` and link it here.>

- **<Term>**: <definition>. _Avoid_: <synonym>

## Constraints

<At most 10 lines: platform and environment limits that bound the behaviour (OS, runtime, data volume, hardware). Not preferences.>

## Success criteria

<3–7 measurable criteria, technology-agnostic: what must be true for the system to count as working.>

## Areas

| Area | Prefix | File | Covers |
| --- | --- | --- | --- |
| Autocovariance | ACF | `docs/spec/acf.md` | Autocovariance of the pulse window |

Retired prefixes: none
````

The File column holds `docs/spec/<area>.md`, or `docs/SPEC.md` in single-file mode.

## Area template

````md
# <Area name> (R-<PFX>)

<1–2 sentences: what this area covers and what it leaves to other areas.>

## Requirements

### <optional group>

- **R-<PFX>-01** THE SYSTEM SHALL …
- **R-<PFX>-02** WHEN <trigger> THE SYSTEM SHALL …

## Assumptions

- <a default taken where the user gave none, one line each>

Retired: none
````

The last line is `Retired: R-<PFX>-NN, …` once requirements have been removed.

## Requirement lines (EARS)

Every requirement is a bullet that starts exactly `- **R-<PFX>-NN** ` (tools grep `^- \*\*R-…\*\*`). One requirement per line, no wrapping.

Patterns:

- `THE SYSTEM SHALL …`
- `WHEN <trigger> THE SYSTEM SHALL …`
- `WHILE <state> THE SYSTEM SHALL …`
- `IF <condition> THEN THE SYSTEM SHALL …`
- `WHERE <option> THE SYSTEM SHALL …`

Rules:

- Exactly one SHALL per line.
- Testable: a reader can write a check that passes or fails. Give units for every quantity.
- A computed value cites its equation as `docs/theory/<topic>.md eq. (n)`: no backticks inside, one citation per equation. Write `docs/theory/acf.md eq. (1)` and `docs/theory/acf.md eq. (2)`, never `eq. (1) and (2)`. So `git grep -nF` finds it.

Examples:

- `- **R-ACF-04** IF the window holds fewer than 2 pulses THEN THE SYSTEM SHALL return 400 with "need at least 2 pulses".`
- `- **R-COH-02** THE SYSTEM SHALL compute the inter-AD coherence of docs/theory/coherence.md eq. (1) for every range bin of the window.`

## IDs

- `R-<PFX>-NN`: PFX matches `[A-Z][A-Z0-9]*` and has 2–5 characters. NN has at least 2 digits.
- IDs are stable and never reused. A removed ID goes to `Retired:` and stays there.
- `D-NN` (decisions) and `C-NN` (constitution) follow the same rules.
- A new area's prefix must not appear in the Areas table or in `Retired prefixes:`.
- Allocation is `bash ./ids.sh take <kind> [count] [slug]` (`kind` is `R-<PFX>`, `D` or `C`; `slug` is the plan's slug). It takes a lock, takes the highest number in every worktree's spec, `DECISIONS.md`, `AGENTS.md` and `docs/changes`, and in a ledger in `.git/principia/ids.log` (`.principia/ids.log` without git), records the new IDs there and prints them one per line. An ID it printed is never printed again, even if the plan is abandoned: gaps are expected. Never pick a number by hand or by your own scan.
- `bash ./ids.sh check` prints `DUPLICATE <id>: <place>, <place>` for each ID defined twice (merged files of every worktree, open plans) and exits 1; a plan's own ID already applied to the spec is not a duplicate.

## NEEDS CLARIFICATION

- Written inline as `[NEEDS CLARIFICATION: <question>]`.
- At most 3 in the whole spec, and only where there is no reasonable default.
- Priority when choosing which to keep: scope > safety and data integrity > UX > technical.
- Everything else becomes a line under `## Assumptions`.
- `/grill` turns a marker in a touched area into a question. The plan's delta then removes it: a MODIFIED (or REMOVED) line like any other.

## Never in the spec

| Content | Where it goes |
| --- | --- |
| Why something is so | `docs/DECISIONS.md` |
| History of changes | git and `docs/DECISIONS.md` |
| Equations and derivations | `docs/theory/<topic>.md` |
| Tasks and plans | `docs/changes/<slug>/` |
| How to run, code layout | `AGENTS.md` Conventions or the README |

## Changing the spec

The spec changes only through a plan's `## Spec delta`. The exceptions are creation by `/definitions` and the mechanical split.

Canonical delta format:

````md
## Spec delta
Area: ACF (`docs/spec/acf.md`)
### ADDED
- **R-ACF-07** WHEN `remove_mean=true` THE SYSTEM SHALL subtract each bin's pulse mean before the autocovariance.
### MODIFIED
- **R-ACF-03**
  - Was: THE SYSTEM SHALL use the unbiased autocovariance estimator.
  - Now: THE SYSTEM SHALL use the biased autocovariance estimator of docs/theory/acf.md eq. (2).
### REMOVED
- **R-ACF-05** Reason: replaced by the fixed lag count of R-ACF-06. Migration: callers drop `max_lag`; it now returns 400. Record: D-14.
### Index and glossary
- none
````

Rules:

- One `Area:` block per touched area.
- Every subsection is present and reads `none` when empty.
- Was and Now hold the full line text after the bold ID, copied verbatim.
- ADDED lines go to the `###` group the delta names, or to the end of `## Requirements`.

Apply steps, in order:

1. Append the ADDED lines to their group.
2. Replace each MODIFIED Was line with its Now line, verbatim. A Was line that is not found: stop and report BLOCKED.
3. Delete each REMOVED line and add its ID to `Retired:`.
4. Apply the index and glossary changes.
