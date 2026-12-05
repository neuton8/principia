# Principles library

Suggestions for `/constitution`. Each `###` group is one multi-select question; recommended entries come first and carry "(Recommended)" in the option label.
Replace every `<…>` placeholder with the project's values. The texts are starting points: the user may reword them.

### Workflow

1. **Plan first** · MUST · Recommended
   - Text: Plan every behaviour change and get the user's approval; a trivial (behaviour-neutral) change takes one message.
   - Check: none
   - Why: an unplanned change to an estimator or a threshold silently shifts every result downstream.
2. **Strong plans, cheap implements** · MUST · Recommended
   - Text: The strongest model plans; a cheaper model implements from a fully explicit plan (exact paths, signatures, equations, done-when commands), and the planner checks the result.
   - Check: none
   - Why: planning is where research mistakes are cheapest to catch, and typing code is where tokens are cheapest to save.
3. **One change, one commit** · MUST · Recommended
   - Text: One commit per change: code, tests, spec and docs together; a task too big for one commit is split into several plans.
   - Check: none
   - Why: every commit then maps to one decision, so a result can be traced to the change that moved it.
4. **Grill first** · SHOULD
   - Text: Every plan starts with an interview that settles the open decisions; if none is open, say so in one line.
   - Check: none
   - Why: it surfaces unstated assumptions (units, windows, estimators) before they are baked into code.

### Git

1. **Never stage or commit** · MUST · Recommended
   - Text: Agents never run `git add`, `git commit` or `git push`; when a change is done, post one commit block: a `git add` line naming every path (never `-A` or `.`), then `git commit -F - <<'EOF'`, the Conventional Commits message and `EOF`.
   - Check: none
   - Why: the researcher reviews every line that enters the history of a thesis or paper.
2. **No agent co-author** · MUST · Recommended
   - Text: Never add an agent as co-author: no `Co-Authored-By` or `Claude-Session` trailers, no "Generated with ..." line in PRs.
   - Check: `! git log -50 --format=%B | grep -qiE '^(co-authored-by|claude-session):'`
   - Why: authorship of the work stays with the researcher.
3. **Conventional Commits** · SHOULD · Recommended
   - Text: Commit messages follow Conventional Commits v1.0.0 (`feat`, `fix`, `docs`, `test`, `refactor`, `chore`).
   - Check: none
   - Why: a typed history makes it easy to find when a quantity started to be computed differently.
4. **One repo per plan** · SHOULD
   - Text: A plan commits in one repo only; a change that spans repos is split into one plan per repo, upstream first.
   - Check: none
   - Why: shared analysis code and its consumers stay in step and each repo's history stays self-contained.

### Reproducibility

1. **Project runner only** · MUST · Recommended
   - Text: Run <language> tools only through `<runner>`; never bare `<tool>`.
   - Check: `! git grep -nE '^\s*(python3?|pytest|ruff) ' -- '*.md' '*.sh' ':!AGENTS.md'`
   - Why: the same locked environment runs every experiment, so results do not depend on the machine. The Check shown is for the `uv run` runner: adapt it to `<runner>`.
2. **Fixed seeds** · MUST · Recommended
   - Text: Every random draw takes an explicit seed; never an unseeded generator.
   - Check: `! git grep -n 'default_rng()' -- '*.py'`
   - Why: a Monte Carlo figure that cannot be regenerated cannot be defended.
3. **Lock file committed** · MUST · Recommended
   - Text: The dependency lock file is committed and updated together with the dependency change.
   - Check: `git ls-files | grep -qE '(^|/)(uv\.lock|poetry\.lock|package-lock\.json|pnpm-lock\.yaml|Cargo\.lock)$'`
   - Why: a library upgrade can change a numerical result; the lock file pins what produced it.
4. **Numbers carry derivations** · SHOULD · Recommended
   - Text: Every number an agent states (in chat, plans, docs, commit messages) carries its derivation beside it: the formula with the inputs substituted, the command that produced it with its seed, or the place it was read (file and line, paper and equation). A number without a derivation is reported as unknown.
   - Check: none
   - Why: it separates computed results from remembered or guessed ones.

### Numerics

1. **Theory first** · MUST · Recommended
   - Text: Theory first for computed quantities (papers: `<papers dir>`, to download: `<to-download file>`).
   - Check: none
   - Why: the user reads the sources and approves each equation before code exists, so the implementation matches the literature.
2. **Tolerances with a reason** · MUST · Recommended
   - Text: Every numerical tolerance and threshold is stated with its reason: the error budget, the paper's value or the measured noise floor.
   - Check: none
   - Why: an unexplained `1e-6` hides whether a test passes by design or by luck.
3. **Degenerate inputs defined** · MUST · Recommended
   - Text: Every function states its behaviour on degenerate input (empty, constant, zero variance, NaN, out of domain) and validates before computing.
   - Check: none
   - Why: real data hits these cases, and silent NaNs propagate into figures.
4. **SI units** · SHOULD
   - Text: Quantities are in SI units inside the code; conversions happen only at input and display, and the unit is in the name or the docstring.
   - Check: none
   - Why: unit slips (dB against linear, MHz against Hz) are a classic source of wrong results.

### Data

1. **Raw data stays out** · MUST · Recommended
   - Text: Raw data never enters the repo: it lives at `<data root>`, set through `<environment variable>`.
   - Check: `! git ls-files | grep -qE '\.(h5|hdf5|bin|mat|npy)$'`
   - Why: datasets are large, often restricted, and git history cannot forget them.
2. **Synthetic test data** · MUST · Recommended
   - Text: Tests use small synthetic fixtures generated in code with a fixed seed, never the raw data.
   - Check: none
   - Why: the test suite runs anywhere and its expected values are known by construction.
3. **Missing data is reported** · MUST · Recommended
   - Text: If a task needs data that is not available, say so instead of inventing numbers.
   - Check: none
   - Why: an invented value in a thesis table is worse than a gap.

### Testing

1. **Every requirement tested** · SHOULD · Recommended
   - Text: Every requirement (`R-…`) in the spec is cited by at least one test (in its name, docstring or marker).
   - Check: none (judged by reading)
   - Why: it ties the written behaviour to executable evidence and shows which requirements nothing exercises.
2. **Tests and eyes** · SHOULD
   - Text: Automated tests validate behaviour; the user validates visuals (plots, UI) by looking at them.
   - Check: none
   - Why: it keeps the test suite to what can be asserted and leaves figure quality to the person who will publish them.

### Layers

1. **Match the generation** · SHOULD
   - Text: Match the code generation you touch: new code follows the current convention (<convention>); legacy modules keep their own.
   - Check: none
   - Why: mixed styles inside one module make a long-lived research codebase harder to read than either style alone.
2. **Never retrofit legacy** · SHOULD
   - Text: Never retrofit legacy code to the new convention unless a plan says so.
   - Check: none
   - Why: old code has results that were validated as it is; a restyle risks changing them without notice.

### Language and docs

1. **English only** · MUST · Recommended
   - Text: English only for code, identifiers, comments, docs and UI text.
   - Check: none
   - Why: one language lets every tool, collaborator and reviewer read the whole project.
2. **Sourced claims** · SHOULD
   - Text: Every technical claim in help text and docs carries a source (paper, equation, page).
   - Check: none
   - Why: readers can verify a claim without trusting the author or the agent.
