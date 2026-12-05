# Decisions format

`docs/DECISIONS.md` records why the system is the way it is: the reasons the spec leaves out. Entries are short and append-only.

## Layout

````md
# Decisions

## Open

- Should the fit weight lags by their variance? (raised 2026-11-02, area ACF)

## D-14: Biased autocovariance estimator (2026-11-12)
Status: accepted
Refs: R-ACF-03, docs/theory/acf.md eq. (2), docs/changes/archive/2026-11-12-acf-biased/
The unbiased estimator is not positive semi-definite and its variance grows at large lags, which breaks the geometric fit. We use the biased one and correct its (1 − |k|/N) factor in the fit.
````

`## Open` comes first and holds one bullet per unsettled question: `- <question> (raised YYYY-MM-DD, area PFX)`. Entries follow in ascending order of D-NN.

## Entry template

````md
## D-NN: <Title> (YYYY-MM-DD)
Status: accepted
Refs: <R-IDs, equations, archived change folder>
<1–3 sentences: the choice and the reason.>
````

`Status:` is one of:

- `accepted`
- `superseded by D-NN`
- `amends C-NN (vX.Y → vX.Y)`
- `exception to C-NN`

`Considered:` and `Consequences:` lines are optional, one line each, after the prose.

## When to write an entry

Write one when all three criteria are true:

1. **Hard to reverse**: the cost of changing your mind later is meaningful.
2. **Surprising without context**: a future reader will wonder "why did they do it this way?"
3. **The result of a real trade-off**: there were genuine alternatives and you picked one for specific reasons.

Always write one for:

- a constitution amendment;
- the reason behind a REMOVED requirement;
- an exception to a MUST principle.

## Rules

- 1–3 sentences per entry. Say the choice and the reason, not the story.
- Append-only. To supersede, write a new entry and change only the old entry's `Status:` line.
- An `## Open` bullet that gets settled is deleted. It gets a D-entry only if it meets the criteria.
- Allocate D-NN with `bash ./ids.sh take D 1 <slug>` (`./SPEC-FORMAT.md`, ## IDs).
- `Refs:` cites R-IDs, equations in the form `docs/theory/<topic>.md eq. (n)`, and the archived change folder.

_The three criteria come from Matt Pocock's `domain-modeling` skill (MIT License). See the plugin's LICENSE._
