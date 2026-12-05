---
status: done
slug: tot-chat-choices
created: 2026-11-21
lane: small
mode: classic
---

# Plan: Tree of Thought choices in chat, with prototypes on request

## Context

In `/grill`'s Tree of Thought, the two choices the user makes are `AskUserQuestion` dialogs: how to branch (TREE.md step 3) and which branch to keep (step 8, when 4 or fewer survive). The dialogs show no reason per option, and a free request such as "make a prototype of each branch" only fits in the cramped "Other" field. Nothing lets a branch become a prototype anyway, because branch prompts forbid editing any file. Both choices move to plain chat: one line per option with a reason tied to the decision at hand, recommended first, and a free reply. A request outside the listed modes runs as a `custom` mode. A prototype (a quick throwaway implementation of a branch, or a quick test of its idea) goes in a git worktree on branch `tot/<slug>/<letter>` when it touches project code, or in `docs/changes/<slug>/prototypes/` when it is a mockup. Prototypes are never merged. The losing branches' worktrees are removed after the pick on the user's yes, and the plan's Closing removes the chosen one.

## Review

### Assumptions

- A1 [high]: prototype worktrees live at `<root>/.claude/worktrees/tot-<slug>-<letter>`, and `.claude/worktrees/` is added to `.git/info/exclude` when it is not already ignored, because a path inside the working directory avoids permission prompts and the exclude keeps `git status` clean (C6). Tasks: T1, T2. Instead: a sibling directory `<root>/../<repo>-tot-<slug>-<letter>`.
- A2: in plan mode, a prototype request gets a one-line notice offering to answer it as text in chat or to continue after the user leaves plan mode, because deferring it past plan approval would come after the branch is already picked. Tasks: T1. Instead: defer it until after approval.
- A3: the `tree.md` template gains `custom: <request>` in its `**Mode**` line and a `## Prototypes` section (branch, location, what it showed), so that the Closing step can find the worktrees. Tasks: T1, T2.
- A4: the wiki pages `commands.md`, `pipelines.md` and `troubleshooting.md` are updated, plus a troubleshooting row for leftover `tot/*` branches. Tasks: T3.
- A5: the version goes from 0.11.0 to 0.12.0 (a feat: a new prototype capability) in both manifests. Tasks: T3. Instead: 0.11.1.

### Files touched

- `skills/grill/`: TREE.md, SKILL.md, PLAN-FORMAT.md. The two choices move to chat; custom requests, prototypes and the worktree cleanup.
- `docs/wiki/`: commands.md, pipelines.md, troubleshooting.md. User docs for the new channel (A4).
- `.claude-plugin/`: plugin.json, marketplace.json. The version bump (A5).

### Risks

- An agent still opens a dialog out of habit, because SKILL.md §3 lists closed choices for `AskUserQuestion`. Mitigation: SKILL.md names both Tree of Thought choices as a chat exception, and C1/C2 grep for leftovers.
- `git worktree remove` fails on a worktree with uncommitted changes. Mitigation: prototype builders commit inside their worktree; on failure the agent reports and never uses `--force` without the user's yes.
- Riskiest task: T1 Rewrite TREE.md steps 3 and 8, because it carries the custom-mode rules that agents must follow without an example run.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | `grep -c AskUserQuestion skills/grill/TREE.md` | `0` | property: no dialog left in TREE.md | exact |
| C2 | `grep -c 'picking a Tree of Thought branch' skills/grill/SKILL.md` | `0` | property: the branch pick is no longer a dialog case | exact |
| C3 | `grep -c 'tot/<slug>/' skills/grill/TREE.md`; `grep -c 'git worktree remove' skills/grill/PLAN-FORMAT.md` | ≥1 each | property: naming and cleanup are specified | exact |
| C4 | `claude plugin test .`; `claude plugin validate .` | both pass | property: nothing else broke | exact |
| C5 | `/grill` with Tree of Thought checked, up to the mode question | the question is in chat, one line of reason per mode, no dialog | user (manual) | — |
| C6 | in a git repo, reply "a prototype of each branch" | `git worktree list` shows one worktree per branch on `tot/<slug>/<letter>`; the current branch's `git status` stays clean; mockups go to `docs/changes/<slug>/prototypes/` | user (manual) | — |
| C7 | pick a branch, say yes to the cleanup | `git branch --list 'tot/*'` shows only the chosen branch; the plan's Closing removes it before the commit | user (manual) | — |
| C8 | the same prototype request in plan mode | a one-line notice; no file written besides the plan-mode file | user (manual) | — |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Scope | Move both choices to chat and honour free requests as a `custom` mode; no formal prototype mode | Solves the case without fixing a prototype format the user may not want every time | interview |
| 2 | Where prototypes go | Project code: a git worktree per branch on `tot/<slug>/<letter>`; mockups and standalone tests: `docs/changes/<slug>/prototypes/`; no git: the folder | A worktree lets the user run the real app per branch and diff it, without touching the current branch | interview |
| 3 | Prototype fate | Never merged; losers removed after the pick on the user's yes; the chosen one removed by the plan's Closing | The plan implements tests first; merged prototype code would skip the red. Cleanup keeps `tot/*` from piling up | interview |
| 4 | Chat format | One line per option with a reason tied to this decision, recommended first; free reply; a non-recommended pick without a reason gets a one-line "why?"; always chat, whatever the number of survivors | A click carries no reason; the user wanted the why per option | interview |
| 5 | How worktrees are made | `git worktree add -b tot/<slug>/<letter>` run explicitly, not the Agent tool's `isolation: "worktree"` | The Agent tool names its branches itself, and the cleanup relies on the `tot/` prefix | fact |

## Out of scope

- A formal prototype mode with its own format and rubric rows, because the user wants to see whether prototypes become routine first.
- The lane and Extras dialog, the final gate and the step 7b dialog, because they are closed choices and stay `AskUserQuestion`.
- Rewriting historical `docs/changes/*/tree.md` files, because they are records.

## Conventions

- Repo: the repository root, a Claude Code plugin whose skills are Markdown prompts. Write in English, plain short sentences, the same tone and heading style as the surrounding text.
- No test reads `skills/`; checks are greps plus `claude plugin test .` and `claude plugin validate .` run from the repo root.
- Executors never commit.
- `<root>`, `<slug>` and `<letter>` are literal placeholders in the skill text; keep them as written.

## Tasks

### T1: Rewrite TREE.md steps 3 and 8 for chat choices and prototypes

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/TREE.md` (modify)
- **Instructions**:
  1. In `## 3. Ask before branching`, keep the paragraph defining an external orchestrator. Replace everything after it (from "Show the rubric and the strategy names…" to the end of the "skip" paragraph) with:
     - "Show the rubric and the strategy names in a few lines, then ask the mode **in chat**, not in a dialog. One line per mode, the recommended one first and marked "(recommended)", each with a one-line reason tied to this decision (how big the branches are, what the sketches must read, the usage cost):"
     - The three modes as bullets: **Inline** (you sketch the N branches yourself in your next reply; no subagents; the usual recommendation); **Parallel on <tool>** (only when an external orchestrator is available; name it; one call per branch, in parallel); **Parallel on Claude subagents** (one `model: "opus"` subagent per branch, N agents each starting cold; say it is heavy on the user's usage limits).
     - A closing line the agent prints: "Reply with a mode, or ask for something else (for example, a prototype of each branch)."
     - A fenced example of the message (a heading line "How to branch?", the three bullets with sample reasons, the closing line).
     - "The reply is free text. A listed mode runs that mode. "Skip" asks the approach decision through the channel of SKILL.md step 3, with the strategies as its options and your recommendation first, and writes no `tree.md`. Anything else (a prototype of each branch, a quick test of one idea, a different split) is a **custom** mode: follow it under step 3a and record it as `custom: <the request in a few words>`. A non-recommended mode chosen without a reason gets one line asking why."
  2. Add a new section `## 3a. Custom requests and prototypes` right after step 3, with these rules:
     - A prototype is a quick, throwaway implementation of a branch, or a quick test of whether its idea holds. It informs the sketch and the scores. It is never merged: the plan implements the chosen branch from scratch, tests first.
     - Who builds it: as the user's words say. When they do not say, ask in one line: inline, or one subagent per branch (`general-purpose`, `model: "opus"`, heavy on usage limits).
     - Prototype that touches project code, when `<root>` is a git repository: one worktree per branch, made with `git worktree add -b tot/<slug>/<letter> <root>/.claude/worktrees/tot-<slug>-<letter>` from the current HEAD. Before the first one, add `.claude/worktrees/` to `<root>/.git/info/exclude` unless `git check-ignore -q .claude/worktrees/` already succeeds. The builder works and commits only inside its worktree and never touches the current branch or working tree. Do not use the Agent tool's `isolation: "worktree"`: it names branches itself, and the cleanup relies on the `tot/` prefix.
     - Mockup or standalone test (HTML, a script, an image, a diagram), or any prototype when `<root>` is not a git repository: `<root>/docs/changes/<slug>/prototypes/<letter>-<name>.<ext>`.
     - In plan mode only the plan-mode file can be written: say so in one line and offer to answer the request as text in chat, or to continue after the user leaves plan mode. Write nothing else.
     - Hand-off for manual testing: when the prototypes are built, print one line per branch with its location and the exact command to try it (the project's run command from its AGENTS.md, CLAUDE.md or README, run inside the worktree, e.g. `cd <path> && npm run dev`; for a file, the command that opens it, e.g. `xdg-open <path>`). When servers would clash on a port, give each branch its own port in the command. Then wait for the user's impressions before scoring: they count in the scores.
     - Record every prototype under `## Prototypes` in `tree.md`: branch letter, location (worktree path and branch, or file path), and what it showed in one line.
     - Any other custom request: do what it asks within these rules (write only inside `docs/changes/<slug>/` or a `tot/<slug>/<letter>` worktree), then continue at step 5.
  3. In step 4, Parallel bullet list, change "Read whatever you need; do not edit any file." to "Read whatever you need; do not edit any file, except inside your prototype location when you are building a prototype (TREE.md step 3a)."
  4. In step 6, after "Do it in the mode the user picked", leave the text as is.
  5. In the step 7 `tree.md` template, change the Mode line to `**Mode**: inline | parallel on <tool> | parallel on Claude subagents | custom: <request>`, and add after `## Expansions` its block: `## Prototypes` / `<only if step 3a built any: letter, location, what it showed>`.
  6. Replace the body of `## 8. Let the user choose` with:
     - "Print the path, then ask **in chat**, not in a dialog, whatever the number of survivors. One line per surviving branch: `<letter> (<total>): <one-line reason tied to the rubric>`, the recommended branch first and marked "(recommended)". End with: "Reply with a letter, a hybrid (`A+C`), `more expansion`, or another request (for example, a prototype of B)." A request for a prototype runs step 3a, then rescore and ask again. A non-recommended pick without a reason gets one line asking why."
     - "**Cleanup.** When step 3a made worktrees, after the pick list the losing branches' worktrees and branches and ask in one line whether to remove them. On yes, run `git worktree remove <path>` and `git branch -D tot/<slug>/<letter>` for each. If one fails, report it; never add `--force` without the user's yes. The chosen branch's worktree and branch stay as a reference: name them in `tree.md` and in the plan's Decisions row. The plan's Closing removes them (PLAN-FORMAT.md, Sections by mode and lane)."
     - Keep the final sentence: "Record the choice and its reason in `tree.md` and in the plan's Decisions table."
- **Acceptance criteria**:
  - [ ] `grep -c AskUserQuestion skills/grill/TREE.md` prints `0`.
  - [ ] TREE.md contains `tot/<slug>/<letter>`, `## 3a. Custom requests and prototypes`, `custom: <request>`, `## Prototypes` and `git worktree remove`.
  - [ ] No remaining text says a hybrid or skip comes "through Other".
- **Verify**: `test "$(grep -c AskUserQuestion skills/grill/TREE.md)" = 0 && grep -c 'tot/<slug>/' skills/grill/TREE.md && grep -c '^## 3a\. ' skills/grill/TREE.md && ! grep -n 'through Other' skills/grill/TREE.md` → exit 0, counts ≥1
- **Don't**:
  - Edit files not listed under Files.
  - Change steps 1, 2, 5 or 6 beyond what is listed.
  - Add a formal prototype mode, a rubric row for prototypes, or any rule to merge a prototype.

### T2: Make SKILL.md and PLAN-FORMAT.md match chat choices and the worktree cleanup

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**:
  1. SKILL.md, `## 3. Choosing the channel for each question`:
     - In the "Default: plain text" bullet, append: "The Tree of Thought mode and branch choices are always asked this way, with one line of reason per option, recommended first ([TREE.md](./TREE.md) steps 3 and 8)."
     - In the "Closed, mechanical choices" bullet, delete "picking a Tree of Thought branch, " from the parenthesised list.
  2. SKILL.md, `## 4. Tree of Thought`: change "then ask how to branch:" to "then ask in chat, one line of reason per mode, how to branch:", and after the Claude-subagents mode add "or a custom request such as a prototype of each branch (TREE.md step 3a: a `tot/<slug>/<letter>` git worktree for project code, `docs/changes/<slug>/prototypes/` for mockups, never merged)". Change "The user picks a branch, a hybrid, or asks for more expansion." to "The user picks in chat a branch, a hybrid, more expansion, or a prototype."
  3. SKILL.md, `## Anti-patterns`: after "Spawning Claude subagents for Tree of Thought branches when the user did not pick that mode." add a bullet: "Asking the Tree of Thought mode or branch in a dialog; building a prototype outside `docs/changes/<slug>/prototypes/` or a `tot/<slug>/<letter>` worktree; merging a prototype."
  4. PLAN-FORMAT.md, `## Sections by mode and lane`: after the bullet list that starts with "- **TRIVIAL**", add a paragraph: "**Prototype worktrees.** When the change's `tree.md` lists a `tot/<slug>/<letter>` worktree under `## Prototypes`, `## Closing` gets a step right before the commit: for each one still in `git worktree list`, `git worktree remove <path>` and `git branch -D tot/<slug>/<letter>`; then `git branch --list 'tot/<slug>/*'` → no output."
- **Acceptance criteria**:
  - [ ] `grep -c 'picking a Tree of Thought branch' skills/grill/SKILL.md` prints `0`.
  - [ ] SKILL.md mentions `tot/<slug>/<letter>` in step 4 and in Anti-patterns.
  - [ ] PLAN-FORMAT.md contains `git worktree remove` and `git branch --list 'tot/<slug>/*'`.
- **Verify**: `test "$(grep -c 'picking a Tree of Thought branch' skills/grill/SKILL.md)" = 0 && grep -c 'tot/<slug>/<letter>' skills/grill/SKILL.md && grep -c 'git worktree remove' skills/grill/PLAN-FORMAT.md` → exit 0, SKILL.md count ≥2, PLAN-FORMAT count ≥1
- **Don't**:
  - Edit files not listed under Files.
  - Touch the lane dialog, the final gate or the step 7b dialog: they stay `AskUserQuestion`.
  - Change the PLAN-FORMAT template block.

### T3: Update the wiki and bump the version to 0.12.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. commands.md, lane table row "Tree of Thought", FEATURE cell: replace "(it asks how: inline, parallel on an external orchestrator, or parallel on Claude subagents)" with "(it asks in chat how: inline, parallel on an external orchestrator, parallel on Claude subagents, or anything you ask, such as a prototype of each branch)".
  2. commands.md, `### Answering questions`: after the "**A plain question**" bullet add: "- **Tree of Thought choices** (how to branch, which branch): asked in chat, one line of reason per option, recommended first. Reply with a mode or a letter, a hybrid (`A+C`), `more expansion`, or a request such as "a prototype of each branch": project code goes to a git worktree on `tot/<slug>/<letter>`, mockups to `docs/changes/<slug>/prototypes/`. Prototypes are never merged; the losers are removed after your pick on your yes, and the plan's Closing removes the chosen one."
  3. pipelines.md, step 3 "Interview": replace "at the approach decision it asks how to branch: inline by default," with "at the approach decision it asks in chat how to branch, with a reason per option: inline by default," and after "(heavy on usage limits)" add ", or anything you ask, such as a prototype of each branch".
  4. troubleshooting.md: in the row "`/grill` offers no `Parallel on <tool>` option for Tree of Thought", replace "and name it under "Other"." with "and name it in your reply.". After that row add a row: `| Leftover \`tot/*\` branches or worktrees | A Tree of Thought prototype run stopped before its cleanup or Closing | \`git worktree list\` and \`git branch --list 'tot/*'\`; then \`git worktree remove <path>\` and \`git branch -D <branch>\` for each one you no longer need. |`
  5. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.11.0"` to `"version": "0.12.0"`.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.12.0"'` prints `1` in each manifest.
  - [ ] `grep -c 'under "Other"' docs/wiki/troubleshooting.md` prints `0`.
  - [ ] commands.md, pipelines.md and troubleshooting.md each contain `tot/` or "in chat" as above.
- **Verify**: `grep -c '"version": "0.12.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && test "$(grep -c 'under "Other"' docs/wiki/troubleshooting.md)" = 0 && grep -c "tot/" docs/wiki/commands.md docs/wiki/troubleshooting.md && grep -c 'asks in chat' docs/wiki/pipelines.md` → exit 0, every count ≥1
- **Don't**:
  - Edit files not listed under Files.
  - Reword other rows or sections of the wiki.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3 | the orchestrator re-runs each Verify and reads the TREE.md diff against T1's instructions |

## Final verification

- C1: `grep -c AskUserQuestion skills/grill/TREE.md` → `0`
- C2: `grep -c 'picking a Tree of Thought branch' skills/grill/SKILL.md` → `0`
- C3: `grep -c 'tot/<slug>/' skills/grill/TREE.md` → ≥1; `grep -c 'git worktree remove' skills/grill/PLAN-FORMAT.md` → ≥1
- C4: `claude plugin test .` → passes; `claude plugin validate .` → passes
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] C5: `/grill` with Tree of Thought checked asks the mode in chat, one line of reason per mode, no dialog.
  - [ ] C6: in a git repo, "a prototype of each branch" makes one worktree per branch on `tot/<slug>/<letter>`; `git status` on the current branch stays clean; mockups land in `docs/changes/<slug>/prototypes/`.
  - [ ] C7: after the pick and a yes to the cleanup, `git branch --list 'tot/*'` shows only the chosen branch.
  - [ ] C8: in plan mode the same request gets a one-line notice and no file is written besides the plan-mode file.

## Closing

1. Final checks: run every command line of `## Final verification` (C1 to C4); stop and report at the first failure.
2. Manual checklist: show C5 to C8 to the user and wait for "ok" on each.
3. Set `status: done` in this file.
4. Commit: post the block of `## Commit` for the user.

## Commit

```bash
git add skills/grill/TREE.md skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/tot-chat-choices
git commit -F - <<'EOF'
feat(grill): Tree of Thought choices in chat, with prototypes (v0.12.0)

The branching mode and the branch pick were dialogs: they showed no
reason per option, and a free request such as "make a prototype of
each branch" only fit in the Other field, while branch prompts forbade
writing any file.

Both choices are now asked in chat, one line of reason per option,
recommended first, with a free reply. A request outside the modes
runs as a custom mode. Prototypes of project code go to a git
worktree on tot/<slug>/<letter>, mockups to the change's prototypes/
folder; they are never merged. The losing worktrees are removed after
the pick on the user's yes, and the plan's Closing removes the chosen
one.
EOF
```
