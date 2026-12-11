<div align="center">

# principia

**Plan with the strongest model. Build with the cheapest one that can. Keep the spec true.**

A Claude Code plugin for research software: Opus interviews you, plans and reviews; Sonnet and Haiku write the code.<br>
Spec-driven development with a living spec, a constitution and theory-first maths.

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

[**Wiki**](https://github.com/neuton8/principia/wiki) · [Commands](https://github.com/neuton8/principia/wiki/Commands) · [Pipelines](https://github.com/neuton8/principia/wiki/Pipelines) · [Concepts](https://github.com/neuton8/principia/wiki/Concepts) · [Troubleshooting](https://github.com/neuton8/principia/wiki/Troubleshooting)

</div>

---

## Why

- **Planning is where mistakes are cheapest.** `/grill` reads your code first (and the state of the art, when you tick it), then asks you one question at a time, and ends in a plan a weaker model can execute without coming back with questions.
- **Typing code is where tokens are cheapest to save.** Approved plans run on Sonnet and Haiku executors in parallel waves, and Opus re-runs every check itself: a report is not evidence.
- **Research code drifts from its maths.** The spec says what the system does now and changes only through reviewed deltas; equations live in theory docs with their sources; stories and test cases with their expected values are fixed with you, and tests fail first for the right reason, recorded in `red.md`; code, tests, spec and decisions land in one commit.
- **Light on context.** Always loaded: one ~420-token section, a ~140-token rule added to Claude Code's memory section, and two agent descriptions. The plan band costs no model tokens. Every command loads only when you type it.
- **Memory keeps only what lasts.** Claude Code's auto memory saves only guidance on how you work that will matter in an unrelated task. What holds in every project is proposed for `~/.claude/CLAUDE.md`, and project facts for the repo's docs.

## The loop

```mermaid
flowchart LR
    C["/laws<br/>how agents work"] --> S["/definitions<br/>what the system does"]
    S --> G["/grill ‹request›<br/>lane · interview · plan"]
    G --> I["implement the plan<br/>executors in waves"]
    I --> G
```

Each pass is one change and one commit, and after it the spec still says what the code does. Projects without a constitution or a spec use `/grill` and `implement the plan` alone.

## Commands

| Command | What it does |
| --- | --- |
| [`/laws`](https://github.com/neuton8/principia/wiki/Commands#laws) `[adopt \| amend <change>]` | The rules for agents in `AGENTS.md`: numbered MUST/SHOULD principles, a version, the commands. |
| [`/definitions`](https://github.com/neuton8/principia/wiki/Commands#definitions) `[adopt \| split]` | The living spec: one-line EARS requirements with stable IDs, area by area. |
| [`/grill`](https://github.com/neuton8/principia/wiki/Commands#grill) `<request> \| I-NN` | Picks a lane, researches, interviews you and writes the plan with its spec delta. |
| [`approve the plan`](https://github.com/neuton8/principia/wiki/Commands#implement-the-plan), then `implement <path>` | In the planning window: approves the plan and gives you one line to paste after `/clear`. In the fresh window: runs it through executors in waves, reviews each task and posts one commit. |
| [`/momentum`](https://github.com/neuton8/principia/wiki/Commands#momentum) | Shows or hides the plan band above the prompt. |
| [`/principia`](https://github.com/neuton8/principia/wiki/Commands#principia) | Opens the menu: plan progress, model, effort, modes, settings. |
| [`/propositions`](https://github.com/neuton8/principia/wiki/Commands#propositions) `[ideas]` | Keeps your ideas as cards on `docs/BACKLOG.md`, with dependency arrows, and suggests more. |
| [`/lectures`](https://github.com/neuton8/principia/wiki/Commands#lectures) `<topic>` | A tutor that lasts across sessions: a mission, curated sources, short quizzed lessons, theory-first or from your own problem and data. |

The commands are named after the parts of Newton's *Principia*: [the names](https://github.com/neuton8/principia/wiki/Concepts#the-names) says why.

principia draws a status row under the prompt: model, folder, branch, context (against the auto-compact threshold, so 100% means it compacts now), the 5h and 7d limits and the active plan's progress. `statusLine: off` in `/config` turns it off. Another mod that draws the same row (such as extra-mods) takes precedence while it is enabled.

## A change, end to end

```text
> /grill use the biased autocovariance estimator
  lane FEATURE · theory doc first
  docs/theory/acf.md: sources filed, equations checked, approved, committed
  interview → stories and cases → plan: MODIFIED R-ACF-03, tolerances fixed, tests before code

> approve the plan
  plan approved · Run /clear, then paste: implement docs/changes/acf-biased/plan.md

> /clear
> implement docs/changes/acf-biased/plan.md
  wave 1  tests (red)      principia:executor
  wave 2  implementation   principia:executor
  wave 3  spec delta       principia:executor-fast
  closing spec applied · IDs covered · decision recorded · archived
  → one commit: code + tests + spec + decision
```

More situations (a new project, adopting an existing one, bug fixes, removing a behaviour, changing the rules) are in [Pipelines](https://github.com/neuton8/principia/wiki/Pipelines).

## What a project looks like

See [Concepts](./docs/wiki/concepts.md).

## Install

```sh
claude plugin marketplace add neuton8/principia
claude plugin install principia@principia
```

Then run `/reload-plugins` in a session. To pick up a new version: `claude plugin marketplace update principia`, then `/reload-plugins`.

The model that generic subagents get is the `executorModel` option (`sonnet`, `haiku` or `off`) in `/config`.

## Session deck (GNOME)

When several Claude Code sessions run at once, the deck shows them all in the GNOME top bar. Its icon counts the sessions that wait for you and that you have not looked at since. Its menu lists every session with its state, how long it has been in it, and what Claude last said or asks; a click raises that session's window. A notification arrives when a session has waited 10 s on a permission prompt or a question, or sat idle 60 s after its turn, unless you are in its window.

It is a GNOME Shell extension (GNOME 49) that reads the state Claude Code keeps for each session: nothing runs inside the sessions and it costs no tokens. Install it once per PC from principia's marketplace folder, then log out and back in:

```sh
bash ~/.claude/plugins/marketplaces/principia/deck/install.sh   # or <your clone>/deck/install.sh
```

It then shows in Extension Manager's Installed tab, where you can turn it off. A principia update updates it too, after the next logout. To remove it, run the same script with `--remove`.

## Development

To edit the plugin with live reloads, add your clone as the marketplace instead of GitHub:

```sh
claude plugin marketplace add /path/to/your/clone/of/principia
claude plugin install principia@principia
```

The marketplace file sits at the repository root with `"source": "./"`, so Claude Code reads the plugin straight from the folder: edit a file, run `/reload-plugins`, and the change is live, with no push or reinstall. Before each commit:

```sh
claude plugin validate .
claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done
for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done
```

The second line runs the TypeScript suite and every bash test; the third runs the deck's logic tests with gjs.

Nothing personal goes into this repository. Turn on its hooks once per clone, and commit with your GitHub noreply e-mail:

```sh
git config core.hooksPath .githooks
git config user.email <id>+<login>@users.noreply.github.com
```

The pre-commit hook runs `scripts/privacy-check.sh staged` (home-folder paths, e-mail addresses, the words you list in `.git/info/privacy-patterns`) and `gitleaks` when it is installed; the pre-push hook checks every pushed commit's e-mails, message and content. CI runs the same check on every push and pull request. Write paths in plans and docs relative to the repository root. A new command takes its name from the Principia or from Newton's work, and gets a row in [the names](https://github.com/neuton8/principia/wiki/Concepts#the-names). Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English. To report a vulnerability, see [SECURITY.md](./SECURITY.md).

The wiki's source is [`docs/wiki/`](./docs/wiki/README.md): edit it there, in the same change as the command it describes. On every push to `master` that touches it, `.github/workflows/wiki.yml` regenerates the GitHub wiki with `scripts/wiki-sync.sh`, overwriting any edits made in the wiki itself.

## Credits

- The `/lectures` skill is adapted from Matt Pocock's [`teach`](https://github.com/mattpocock/skills) skill. `/grill`'s design tree, frontier and "facts are mine to find, decisions are yours" come from his `grilling` skill, the three criteria for a decision record from his `domain-modeling` skill. All are under the MIT License; see [THIRD_PARTY_NOTICES](./THIRD_PARTY_NOTICES).
- Spec-driven development borrows ideas, not code: the Constitution Check, the cap of three `[NEEDS CLARIFICATION]` markers and the analyze/converge pass from [GitHub Spec Kit](https://github.com/github/spec-kit); ADDED/MODIFIED/REMOVED deltas against a living spec from [OpenSpec](https://github.com/Fission-AI/OpenSpec); the requirement syntax from EARS (A. Mavin, P. Wilkinson, A. Harwood and M. Novak, "Easy Approach to Requirements Syntax (EARS)", 17th IEEE International Requirements Engineering Conference, 2009, doi:10.1109/RE.2009.9).
- The theory module (`skills/grill/THEORY.md`) generalises the theory-first workflow of the author's research code.

## License

[MIT](./LICENSE)
