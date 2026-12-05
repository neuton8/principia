# Constitution format

The constitution is the set of rules every agent follows in a project. It lives in the project's `AGENTS.md` (shared by Claude Code, Codex, Gemini CLI and Copilot); `CLAUDE.md` only imports it. `/constitution` writes it, `/grill` and `/specify` obey it, and an SDD plan's Closing runs its `Check:` lines.

## AGENTS.md template

````md
# <Project>
Shared rules for every coding agent (Claude Code, Codex, Gemini CLI, Copilot). Claude Code notes: `CLAUDE.md`.
What the system does: `docs/SPEC.md` (read the index, then only the areas you touch). Why: `docs/DECISIONS.md`.

## Constitution (v1.0, amended 2026-11-12)
<!-- The principles below are examples: replace them with the project's own. -->
- **C-01 MUST** Run Python only through `uv run`; never bare `python`, `pytest` or `ruff`.
  - Check: `! git grep -nE '^\s*(python3?|pytest|ruff) ' -- '*.md' '*.sh' ':!AGENTS.md'`
- **C-02 MUST** Plan every behaviour change and get the user's approval; a trivial (behaviour-neutral) change takes one message.
- **C-03 MUST** Agents never run `git add`, `git commit` or `git push`; when a change is done, post one commit block.
- **C-04 MUST** One commit per change: code, tests, spec and docs together.
- **C-05 MUST** Theory first for computed quantities (papers: `<path>`, to download: `<path>/A_BAIXAR.md`).
- **C-06 SHOULD** Every stated number carries its derivation.

## Commands
- Test: `uv run pytest`
- Lint: `uv run ruff check . && uv run ruff format --check .`
- Build: `<command or "none">`

## Conventions
<short, non-normative: stack, where things live>
````

## Rules

- **Version line**: exactly `## Constitution (vMAJOR.MINOR, amended YYYY-MM-DD)`. `/grill` reads it with `grep -m1 -E '^## Constitution \(v[0-9]+\.[0-9]+, amended [0-9-]{10}\)' AGENTS.md`. A new constitution is `v1.0`; its "amended" date is the adoption date.
- **Versioning**: MAJOR when a principle is removed or redefined; MINOR when one is added or reworded. Every amendment bumps the version, sets the date and gets a D-entry in `docs/DECISIONS.md`.
- **One line per principle**: a bullet starting `- **C-NN MUST** ` or `- **C-NN SHOULD** `, then an imperative, checkable sentence. A MUST is never waived by a justification: breaking it takes `/constitution amend` or an exception the user grants, recorded as a D-entry (`Status: exception to C-NN`). A SHOULD may be broken with a one-line reason.
- **Check** (optional): one indented sub-bullet, `  - Check: \`<command>\``. It is read-only (never writes, installs or touches the network), runs from the git root and exits 0 when the principle holds. A principle with no mechanical test has no Check line.
- **C-IDs are never reused**. A removed principle's line is deleted and the removal is recorded in its D-entry.
- **Budget**: AGENTS.md stays at 80 lines or fewer. History never goes in AGENTS.md: it goes to D-entries.
- **Sections**: `Constitution` holds only principles; `Commands` and `Conventions` are non-normative and short.

## Principles principia parses

Skills look for these three by their text, so keep the wording.

- **Git principle**: the principle that names `git commit`.
  - When it forbids agents to commit, a change ends with one commit block for the user: a fenced `bash` block with a `git add` line naming every path (never `-A` or `.`), then `git commit -F - <<'EOF'`, the Conventional Commits message, `EOF`.
  - When it lets agents commit, the agent shows the message and commits.
  - With no git principle, post the commit block.
- **Theory principle**: the principle whose text starts `Theory first` and carries `(papers: <dir>, to download: <file>)`. Its presence turns on the theory module of /grill (`../grill/THEORY.md`). The two paths are where papers are filed and where unavailable ones are listed.
- **Trivial principle**: a principle that spells out which changes count as trivial (a list such as "lint and format fixes, typos, stale comments"). Its list replaces the TRIVIAL lane criteria of /grill (`../grill/SDD.md`). A bare mention, such as "a trivial (behaviour-neutral) change takes one message", defines nothing and leaves the lane criteria as they are.

## CLAUDE.md template

````md
@AGENTS.md

# Claude Code notes
- Models: <which model plans, which implements>
- Skills: <project skills and when to call them>
- Settings: <what `.claude/settings.json` denies or allows>
````

Everything shared with other agents goes in AGENTS.md; CLAUDE.md holds only Claude-only notes.
