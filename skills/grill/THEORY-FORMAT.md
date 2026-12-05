# Theory doc format

`docs/theory/<topic>.md` is the output of the theory module (`./THEORY.md`). One doc per computed quantity, written and approved before the plan. Its readers are the user, who opens the sources and approves the equations, and the agents that implement and review code against it.

## Template

````md
# <Topic title>

Status: Draft

*`Approved YYYY-MM-DD` once the user approves; back to `Draft` on any revision.*

## Question
*What is computed, from which data (file kind, axes), and what the project shows or returns with it. One paragraph.*

## Notation
| Symbol | Meaning | Unit | Name in the code |
|---|---|---|---|
| $M$ | *number of channels* | *1* | *`n_ch`* |

## Equations
$$
\gamma_{ij} = \frac{\sum_{p} x_i[p]\, x_j^*[p]}{\sqrt{\sum_{p} |x_i[p]|^2 \sum_{p} |x_j[p]|^2}} \tag{1}
$$

**In words**: *What the equation does to the data, as an operation ("multiply each channel by the conjugate of the other and sum over pulses"), why it is there (what it solves, or what would go wrong without it), and how to read its result, with numbers from this equation's Check or Source ("about <value> for noise, close to <value> for one common signal"). 2-4 sentences.*

Source: [1], eq. *<n>*, p. *<page>*.

$$
*<equation>* \tag{2}
$$

**In words**: *<what it does and why>. Read the result from this table, whose values come from the Check:*

| Value | Meaning |
|---|---|
| *<value>* | *<what it means>* |

**Derived here** from (1) and [2], eq. *<n>*: *every step*. Check: *the Wolfram query or the script run through the runner, and its result*.

## Assumptions
*Each condition an equation needs (stationarity, independence, Gaussianity, ...), with the equation it applies to and its source.*

## Choices
1. *<choice>*: *<option a>* or *<option b>*. Recommended: *<a>*, because *<reason, with source>*. User: *<answer>*.

## Edge cases
*What the computation returns for degenerate inputs (zero power, a single sample, NaN), and why.*

## References
[1] *Authors (year), title, venue.* DOI: *<link>*. PDF: `<papers>/<FirstAuthor>_<Year>_<short-title>.pdf`. Read: full text.

[2] *Authors (year), title, venue.* DOI: *<link>*. Listed in `<to-download>`. Read: abstract only (context, no equation).
````

`<papers>` and `<to-download>` are the paths in the theory principle.

## Citing an equation

Docstrings, test docstrings, R-lines and help text cite an equation in exactly this form:

```text
docs/theory/<topic>.md eq. (n)
```

- No backticks inside the citation (a docstring may wrap the whole sentence, never the citation).
- One citation per equation: never `eq. (1) and (2)`; write two citations.
- `n` is the number in the `\tag{n}` of the equation.

A citation must match `git grep -nF "docs/theory/<topic>.md eq. (n)"` for every `\tag{n}`; a form that deviates is a missing citation.

## Rules

- The first `^Status:` line is the status: `Draft`, or `Approved YYYY-MM-DD`. Any revision sets it back to `Draft`, except an edit that only adds In-words paragraphs or moves them into place: the doc stays Approved when the user has read the paragraphs in chat and said yes, and the edit is committed on its own as `docs(theory): explain <topic>`.
- Number every display equation with `\tag{n}`.
- Every display equation is followed by its `**In words**:` paragraph, with a blank line between the closing `$$` and the paragraph and another between the paragraph and the Source or **Derived here** line (some Markdown renderers hide a line glued to a math block). In 2-4 sentences it says what the equation does as an operation on the data, why it is there (what it solves, or what would go wrong without it), and how to read its result with a concrete number. When the result has a few qualitatively different cases, a short `| Value | Meaning |` table may follow the marker line instead of prose.
- The In-words paragraph states no new claim: every number in it appears in that equation's Check or Source. It never replaces the source or the derivation, and nothing cites it: citations stay in the form of Citing an equation. It is written in the doc's language, which follows the project's documentation language rule.
- `./check-in-words.sh <doc>` lists every equation whose In-words paragraph is missing or misplaced. A doc is approved only when it exits 0.
- Every equation has a full-text source or a derivation with its check.
- Each symbol is defined once in Notation, with its unit and its name in the code.
- Every modelling choice sits under Choices, with its options, the recommendation and the user's answer.
- No R-IDs in the doc: the R-line cites the equation, and the plan maps the two.
- A source read only in abstract never backs an equation.
- A reference with a PDF line is on disk; one with `Listed in` keeps the doc at `Draft` if an equation depends on it.
