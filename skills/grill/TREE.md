# Tree of Thought

Generate competing solutions, score them against what the user already settled, and let the user pick. By default you sketch every branch yourself, in one reply: the codebase findings, any research that ran and the interview are already in your context, and a fresh subagent per branch would pay for all of it again. Branches run in parallel only when the user picks a parallel mode in step 3.

## When

- At the approach decision, when Tree of Thought is checked in the extras question of the lane dialog (`./SDD.md`, Lanes): the problem, the success criteria and the hard constraints are settled. That check is the yes of step 3: still ask for the mode.
- Whenever the user asks to "branch it out" (or the same in their language) on any decision. That request is the yes of step 3: still ask for the mode.
- Not otherwise. When Tree of Thought is unchecked and the user has not said "branch it out", this file does not run: `SKILL.md` step 4 asks the approach decision as an ordinary question, with the strategies as its options, and no `tree.md` is written.

Do not branch before the success criteria exist: without them there is nothing to score against.

## 1. Write the rubric

From the settled decisions, write the scoring rubric: each success criterion and hard constraint as a row, with a weight from 1 to 3 (3 = must have). Add two fixed rows: **risk** (lower is better) and **cost** (smaller is better). Show the rubric to the user in a few lines before branching; they can adjust the weights.

## 2. Choose the strategies

Pick **3** strategies (up to **5** when the space is wide). They must differ on a real axis, not in wording: build vs. reuse/buy, minimal vs. extensible, synchronous vs. event-driven, extend an existing module vs. a new one, analytical vs. learned, and so on. Include one conservative branch (the smallest change that meets the must-haves) and one bold branch. No strawmen: each branch must be one a competent engineer could defend. Use the findings tagged "Option" as seeds, when any research ran.

Name each strategy in one line.

## 3. Ask before branching

An **external orchestrator** is a tool in this session that runs a prompt on a model outside the user's Claude usage: an MCP server, agent type or CLI for another vendor or a local model (Codex, Gemini, OpenAI, OpenRouter, Ollama and the like), or one the user named. Claude subagents (`general-purpose`, `claude`, `Explore`, `principia:executor*`), forks and the Agent tool's `model` parameter do not count, whatever model they run on.

Show the rubric and the strategy names in a few lines, then ask the mode **in chat**, not in a dialog. One line per mode, the recommended one first and marked "(recommended)", each with a one-line reason tied to this decision (how big the branches are, what the sketches must read, the usage cost):

- **Inline**: you sketch the N branches yourself in your next reply; no subagents. The usual recommendation.
- **Parallel on <tool>**: only when an external orchestrator is available; name it. One call per branch, in parallel.
- **Parallel on Claude subagents**: one `model: "opus"` subagent per branch, N agents each starting cold. Say it is heavy on the user's usage limits.

End the message with: "Reply with a mode, or ask for something else (for example, a prototype of each branch)."

Example of the message:

```md
How to branch?

- Inline (recommended): the three branches are small and share the same codebase findings, so one reply covers them at no extra cost.
- Parallel on Claude subagents: each branch would be argued cold by its own agent; heavy on your usage limits.

Reply with a mode, or ask for something else (for example, a prototype of each branch).
```

The reply is free text. A listed mode runs that mode. "Skip" asks the approach decision through the channel of SKILL.md step 3, with the strategies as its options and your recommendation first, and writes no `tree.md`. Anything else (a prototype of each branch, a quick test of one idea, a different split) is a **custom** mode: follow it under step 3a and record it as `custom: <the request in a few words>`. A non-recommended mode chosen without a reason gets one line asking why.

## 3a. Custom requests and prototypes

A prototype is a quick, throwaway implementation of a branch, or a quick test of whether its idea holds. It informs the sketch and the scores. It is never merged: the plan implements the chosen branch from scratch, tests first.

**Who builds it.** As the user's words say. When they do not say, ask in one line: inline, or one subagent per branch (`general-purpose`, `model: "opus"`, heavy on usage limits).

**Where it lives.**

- A prototype that touches project code, when `<root>` is a git repository: one worktree per branch, made with `git worktree add -b tot/<slug>/<letter> <root>/.claude/worktrees/tot-<slug>-<letter>` from the current HEAD. Before the first one, add `.claude/worktrees/` to `<root>/.git/info/exclude` unless `git check-ignore -q .claude/worktrees/` already succeeds. The builder works and commits only inside its worktree and never touches the current branch or working tree. Do not use the Agent tool's `isolation: "worktree"`: it names branches itself, and the cleanup relies on the `tot/` prefix.
- A mockup or standalone test (HTML, a script, an image, a diagram), or any prototype when `<root>` is not a git repository: `<root>/prototypes/<slug>/<letter>-<name>.<ext>` (`bash <this skill's base directory>/changes.sh path <slug> prototype <letter>-<name>.<ext>`).
  Before saving the first binary there, run `bash <this skill's base directory>/changes.sh lfs status`; when it prints `unset`, ask "Turn on Git LFS for prototypes in this repo?" in one `AskUserQuestion` (yes first, Recommended) and run `bash <this skill's base directory>/changes.sh lfs on` or `bash <this skill's base directory>/changes.sh lfs off`; on exit 4 say git-lfs is missing and run `lfs off` until it is installed.
- In plan mode only the plan-mode file can be written: say so in one line and offer to answer the request as text in chat, or to continue after the user leaves plan mode. Write nothing else.

**Hand-off for manual testing.** When the prototypes are built, print one line per branch with its location and the exact command to try it: the project's run command from its AGENTS.md, CLAUDE.md or README, run inside the worktree (for example `cd <path> && npm run dev`); for a file, the command that opens it (for example `xdg-open <path>`). When servers would clash on a port, give each branch its own port in the command. Then wait for the user's impressions before scoring: they count in the scores.

**Record.** List every prototype under `## Prototypes` in `tree.md`: branch letter, location (worktree path and branch, or file path), and what it showed in one line.

**Any other custom request.** Do what it asks within these rules (write only in the change's fixed places (`docs/changes/<slug>/` for docs, `prototypes/<slug>/` for prototypes) or a `tot/<slug>/<letter>` worktree), then continue at step 5.

## 4. Sketch

Sketch format:

```md
## Branch <letter>: <strategy name>

**Approach**: 3–5 sentences.
**Steps**: 5–10 numbered steps, each one line.
**Reuses**: existing code or libraries it builds on (paths, versions).
**Risks**: the top 3, each with likelihood and impact (low/med/high) and a mitigation.
**Cost**: S / M / L, and what drives it.
**Gives up**: what this branch sacrifices compared to the alternatives.
**Best when**: the conditions under which this is clearly the right choice.
```

**Inline.** Write every sketch yourself, in one reply, from what the research and the interview already gave you. Write each one inside its strategy: argue it at its best and be honest about its weaknesses; do not hedge toward the others. When a sketch needs a fact you do not have, settle it with a targeted Read or Grep, not with an agent per branch.

**Parallel** (either parallel mode). In one message, send one call per strategy: to the external orchestrator, or, on Claude subagents, one `general-purpose` agent per strategy with `model: "opus"` set explicitly. Each prompt is self-contained and includes:

- the problem, the settled decisions and the rubric,
- the relevant research findings and the reusable code the Explore pass found (paths relative to the repo root),
- the assigned strategy, with: "Stay inside this strategy. Do not hedge toward the others; argue for it at its best, and be honest about its weaknesses.",
- "Read whatever you need; do not edit any file, except inside your prototype location when you are building a prototype (TREE.md step 3a).",
- the sketch format, and "Return only the sketch."

If a branch fails, sketch it inline. Never switch to Claude subagents unless the user picked that mode.

## 5. Score and prune

Score every branch against every rubric row from 0 to 3 and compute the weighted total. Then:

- **Prune dominated branches**: a branch is dominated when another one scores at least as well on every row and better on at least one. Record each pruned branch with one line on what dominates it.
- **Flag near-ties** (totals within ~10%): the choice between them is a value judgement for the user, not a score.
- **Look for a hybrid**: if one branch's strength fixes another's main weakness and they combine cleanly, describe the hybrid in two or three lines.

## 6. Expand (optional, one level)

For the top 1–2 surviving branches, when their riskiest step or their cost is uncertain, either break the riskiest step into 2–3 sub-options, or run a pre-mortem ("it is six months later and this failed: why?"). Do it in the mode the user picked: inline, or one call per branch in one message to the same orchestrator or as `model: "opus"` subagents. Fold the answer into the branch's sketch. Never go deeper than this one extra level unless the user asks.

## 7. Write `tree.md`

Write `<root>/docs/changes/<slug>/tree.md` (in plan mode, a `## Tree of Thought` section of the plan-mode file):

```md
# Tree of Thought: <decision>

**Mode**: inline | parallel on <tool> | parallel on Claude subagents | custom: <request>

## Rubric
| Criterion | Weight |

## Branches
<each sketch, condensed>

## Scores
| Criterion (weight) | A | B | C |
| ... |
| **Weighted total** | | | |

## Pruned
- <branch>: dominated by <branch> because ...

## Expansions
<only if step 6 ran>

## Prototypes
<only if step 3a built any: letter, location, what it showed>

## Recommendation
<branch or hybrid>, because <reason tied to the rubric>. Near-ties and what would flip the choice.
```

## 8. Let the user choose

Print the path, then ask **in chat**, not in a dialog, whatever the number of survivors. One line per surviving branch: `<letter> (<total>): <one-line reason tied to the rubric>`, the recommended branch first and marked "(recommended)". End with: "Reply with a letter, a hybrid (`A+C`), `more expansion`, or another request (for example, a prototype of B)." A request for a prototype runs step 3a, then rescore and ask again. A non-recommended pick without a reason gets one line asking why.

**Cleanup.** When step 3a made worktrees, after the pick list the losing branches' worktrees and branches and ask in one line whether to remove them. On yes, run `git worktree remove <path>` and `git branch -D tot/<slug>/<letter>` for each. If one fails, report it; never add `--force` without the user's yes. The chosen branch's worktree and branch stay as a reference: name them in `tree.md` and in the plan's Decisions row. The plan's Closing removes them (PLAN-FORMAT.md, Sections by mode and lane).

Record the choice and its reason in `tree.md` and in the plan's Decisions table.
