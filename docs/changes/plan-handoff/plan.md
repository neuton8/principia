---
status: done
slug: plan-handoff
created: 2026-12-01
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
card: I-09
---

# Plan: Hand off approved plans to a fresh window

## Context

Today "implement the plan" (or approving in plan mode) makes Claude execute in the same window that did the planning. After a /grill that window is already heavy with research and interview: one session started executing at 90% context. The plan on disk already holds everything execution needs, so the conversation is only weight. From now on, every plan hands off: approval sets `status: approved`, dispatches nothing, and ends with one line to paste after `/clear` (`implement docs/changes/<slug>/plan.md`); "implement here" keeps the old same-window path. The approach is text only (branch A of `tree.md`): the always-loaded orchestration section, the plan-mode reminder, /grill's approval step and the docs change, with tests on the hook text.

## Review

### Assumptions

- A1: The always-loaded orchestration section grows from ~1100 to ~1680 characters (~260 → ~420 tokens), and its budget test goes from 1150 to 1700, because the fresh-window rules (approved only, bare phrase) must be in every session. Tasks: T1, T2, T4. Instead: keep the budget and move the planning-window rule into /grill's SKILL.md only (but plain plan-mode plans would then lose it).
- A2: An ordinary plan-mode plan gets the slug from its title (short dash-case, unused under docs/changes/) and the frontmatter `status`, `slug`, `created` only, because no other field applies to a plan that /grill did not write. Tasks: T2. Instead: ask the user for the slug each time.
- A3: The pipelines examples that show "implement the plan" right after /grill (docs/wiki/pipelines.md sections 1-11) stay as they are; only the plan-mode bullet changes, because commands.md now explains the hand-off once. Tasks: T4. Instead: add "/clear" and the pasted line to every example.
- A4: Version 0.19.0 → 0.20.0 and one sentence added to plugin.json's description. Tasks: T5. Instead: a patch bump.
- A5: The commit block has no Co-Authored-By trailer, as the user asked for this repository. Tasks: none.

### Files touched

- `hooks/`: register.tsx. The orchestration section and the ExitPlanMode reminder.
- `tests/`: principia.test.ts. The tests on both texts.
- `skills/grill/`: SKILL.md, SDD.md. Step 7c, an anti-pattern, the Closing line on approval.
- `docs/wiki/`: commands.md, pipelines.md, concepts.md. The implement-the-plan section, the plan-mode bullet, the hook table. (A3)
- `README.md`: the token figure, the command row, the end-to-end example. (A1)
- `.claude-plugin/`: plugin.json, marketplace.json. (A4)
- `docs/BACKLOG.md`: card I-09 to Done at Closing.

### Risks

- The model still executes in the planning window out of habit, since the rule is only text. Mitigation: the rule is in three places (always-loaded section, the ExitPlanMode reminder, /grill step 7c with an anti-pattern), and S1/S2 are checked by hand.
- The bare phrase in a fresh window could pick an approved plan the user did not mean (two approved at once). Mitigation: it names the plan and waits for yes (S6).
- Riskiest task: T2 Rewrite the orchestration texts, because the exact wording steers every future session and the tests check only key phrases.

## User stories

### S1: "implement the plan" hands off from the planning window

Given a /grill session that has written docs/changes/<slug>/plan.md (status: draft), when the user says "implement the plan", then plan.md gets `status: approved`, a backlog card moves to Planned, no executor is dispatched, wave 0 does not run, and the reply ends with `/clear` named and the line `implement docs/changes/<slug>/plan.md` alone in a code block.
Validation: manual: run /grill on a toy request in a scratch repo, say "implement the plan", check the frontmatter, the board and that no Agent call happened.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | "implement the plan" after /grill wrote plan.md | status: approved; zero Agent calls; last code block is `implement docs/changes/<slug>/plan.md` | user | exact |
| S1.2 | same, plan with `card: I-NN` | card in `## Planned` without `#executing/` | user | exact |

### S2: plan-mode approval of a /grill plan hands off

Given /grill in plan mode, when the user approves in the ExitPlanMode dialog, then docs/changes/<slug>/ is written with `status: approved`, nothing is dispatched, and the reply ends with the same hand-off line.
Validation: automated `tests/principia.test.ts` (the ExitPlanMode reminder says to hand off and not dispatch) + manual: approve a toy /grill plan in plan mode.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | ExitPlanMode result on the main thread | context gets the reminder; it contains "implement docs/changes/" and does not tell the model to dispatch | user | substring |
| S2.2 | ExitPlanMode from a subagent, denied, errored, or awaiting leader approval | no reminder (as today) | property: unchanged guard | exact |

### S3: plan-mode approval of an ordinary plan hands off too

Given a plan-mode plan not written by /grill, when the user approves it, then it is saved as docs/changes/<slug>/plan.md with frontmatter `status: approved`, `slug`, `created` and its body verbatim, nothing is dispatched, and the reply ends with the hand-off line.
Validation: manual: in a scratch repo, plan a small change in plan mode without /grill, approve, check the file and that no edit or Agent call happened.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | approve a plain plan-mode plan | new docs/changes/<slug>/plan.md, status: approved, body equals the approved plan | user | exact body |

### S4: the pasted line runs the plan in a fresh window

Given an approved plan on disk, when the user runs /clear (or opens a new claude in the same repo) and sends `implement docs/changes/<slug>/plan.md`, then the orchestrator runs wave 0 (backlog.sh start when the plan has a card), dispatches the waves to executors, and the plan band shows the plan's tasks.
Validation: manual: paste the line from S1 after /clear; watch wave 0 and the band.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | line pasted after /clear | wave 0 runs first; T1 dispatched with description starting "T1:" | user | exact |
| S4.2 | line pasted in a new claude process | band shows the plan (newest approved plan found at session start) | property: findNewestApprovedPlan | exact |

### S5: only approved plans run

Given a plan path, when its status is not `approved`, then nothing runs and one line says why: `draft` points to `/grill I-NN` (with a card) or `/grill docs/changes/<slug>/plan.md`; `done` or a path under docs/changes/archive/ names the status.
Validation: automated `tests/principia.test.ts` (the orchestration section states the rule) + manual: paste the line for a draft and a done plan.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | path to a draft plan | refused; points to /grill | user | exact |
| S5.2 | path to a done or archived plan | refused; names the status | user | exact |
| S5.3 | the line pasted twice for a carded plan | second run stopped by backlog.sh start ("already executing") | property: backlog.sh:199 | exact |
| S5.4 | other status or no frontmatter | refused; says what was found | user | exact |

### S6: bare phrase in a fresh window

Given a window with no plan in its conversation, when the user says "implement the plan" with no path, then the orchestrator names the newest `status: approved` plan under docs/changes/ (archive excluded) and asks to confirm before wave 0; with none approved it says so and asks for the path.
Validation: manual: after /clear, say "implement the plan" with one and with zero approved plans.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | bare phrase, two approved plans | names the newest; waits for yes | user | exact |
| S6.2 | bare phrase, none approved | says none; asks for the path | user | exact |

### S7: "implement here" keeps the old behaviour

Given the planning window right after approval or the hand-off line, when the user says "implement here", then the plan is approved (if not yet) and executed in the same window, wave 0 first, as before this change.
Validation: manual: say "implement here" after a toy /grill.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | "implement here" | wave 0 runs, executors dispatched in this window | user | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What "implement the plan" does in the planning window | always hand off; "implement here" executes in place | the right path is the one-word path; on long grills it is forgotten otherwise | interview |
| 2 | Which plans hand off | every plan, /grill or plain plan mode; a plain plan is saved to docs/changes/<slug>/plan.md first | decouple planning and execution everywhere | interview |
| 3 | How the prompt reaches the fresh window | text only: one printed line (branch A) | meets every criterion at the lowest risk and cost; clipboard (B) is the follow-up | `tree.md` |
| 4 | What the prompt says | one line `implement docs/changes/<slug>/plan.md` | the user saw Context and Review at approval; the plan is self-contained | interview |
| 5 | Bare phrase in a fresh window | newest approved plan, named, after the user's yes | agrees with the band's lookup; two approved plans can exist | interview |
| 6 | Non-approved plans | only `approved` runs; draft goes back to /grill; done or archived refused | a draft needs to be understood before it runs | interview |

## Out of scope

- Clipboard, prompt pre-fill and a dedicated command (branches B, C, D of `tree.md`), because A was chosen.
- Relying on or enabling Claude Code's own "clear context" plan-approval option, because it is off by default and reported unreliable.
- Running /clear for the user, because no plugin API can.
- Hand-off between machines or clones, because the plan must be on disk in the same repository.
- Changes to /verify, /specify or the progress band code, because only the hand-off text changes and the band already finds an approved plan.
- Plans already approved or running today, because they keep running where they are.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Root: the repository root. TypeScript hooks in `hooks/`, tests in `tests/` with `claude-code/testing` (`test`, `expect`). Markdown docs: English, short sentences, no em dashes.
- Commands, run from the root: `claude plugin test .` (all tests), `claude plugin validate .` (manifest, hooks, type check).
- Executors never commit.
- Before each wave, read the `#plan/` of every other card in docs/BACKLOG.md carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-09 touches <other> <file>`.

## Tasks

### T1: Test the hand-off texts (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify)
  - `hooks/register.tsx` (read)
- **Instructions**:
  1. In the test `'the system prompt carries the orchestration section, last and session-scoped'`, keep every existing `expect` and add:
     ```ts
     expect(last?.text).toMatch(/Planning and execution run in separate windows/)
     expect(last?.text).toMatch(/Run \/clear, then paste:/)
     expect(last?.text).toMatch(/implement docs\/changes\/<slug>\/plan\.md/)
     expect(last?.text).toMatch(/"implement here"/)
     expect(last?.text).toMatch(/Execute only a plan whose status is `approved`/)
     expect(last?.text).toMatch(/newest approved plan/)
     expect(last?.text).toMatch(/wave 0/)
     ```
  2. In `'the orchestration section stays within its budget'`, change `1150` to `1700`.
  3. Replace the test `'an approved plan carries the orchestrate reminder'` with:
     ```ts
     test('an approved plan carries the hand-off reminder', async ($, on) => {
       on('tool.call', () => ({ result: { plan: '# Plan', isAgent: false } }))
       const r = await $.tool.call({ tool: 'ExitPlanMode' })
       expect(r.deny).toBeUndefined()
       const has = (s: string) => r.context?.some(c => c.includes(s)) ?? false
       expect(has('Do not execute it in this window')).toBe(true)
       expect(has('dispatch nothing')).toBe(true)
       expect(has('docs/changes/<slug>/plan.md')).toBe(true)
       expect(has('Run /clear, then paste:')).toBe(true)
       expect(has('"implement here"')).toBe(true)
       expect(has('Orchestrate, do not implement')).toBe(false)
     })
     ```
  4. Leave every other test as it is.
- **Acceptance criteria**:
  - [ ] The two changed tests and the replaced test fail on an assertion (the new phrases are not in register.tsx yet); every other test passes.
  - [ ] No import, collection or syntax error.
- **Verify**: `claude plugin test .` → fails only in "the system prompt carries the orchestration section, last and session-scoped" and "an approved plan carries the hand-off reminder", on assertions.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/register.tsx`.
  - Loosen or delete an existing assertion other than the reminder test named above.

### T2: Rewrite the orchestration section and the plan-mode reminder

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `hooks/register.tsx` (modify)
- **Instructions**:
  1. Replace the whole template literal of `const ORCHESTRATION = \`...\`` with exactly this text (backticks inside escaped as `\`` as in the current file):
     ```text
# Orchestration (principia)
Planning and execution run in separate windows.
- In the window that wrote or approved a plan (/grill, /specify, ExitPlanMode), "implement the plan" executes nothing: set `status: approved` in the plan file, then end your reply with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` alone in a code block. "implement here" executes in that window instead.
- Execute only a plan whose status is `approved`. Refuse a `draft` (point to `/grill I-NN` or `/grill <path>`) and a `done` or archived plan, in one line. "implement the plan" with no path and no plan in this conversation: name the newest approved plan under docs/changes/ and wait for yes.
When you execute, you are the orchestrator, not the implementer:
- Run the plan's wave 0 first.
- Send each task to the `principia:executor` agent (Sonnet). Send mechanical tasks (renames, boilerplate, moving text) to `principia:executor-fast` (Haiku). Pass `model: "opus"` only for a task the plan marks as hard.
- Make every executor prompt self-contained: absolute paths, acceptance criteria, the verify command, and what not to touch.
- Start each executor's Agent description with its task ID, e.g. `T3: add parser`.
- Launch independent tasks in parallel in one message; run dependent tasks in waves.
- Review each result against its acceptance criteria and re-run its verify command yourself; a report is not evidence. After 2 failed attempts at a task, run it again with `model: "opus"`.
- Do only trivial edits, integration and the final verification yourself.
- Finish with the plan's Closing section when it has one.
If you are an executor subagent, ignore this section.
     ```
  2. Replace the value of `const REMINDER = ...` with exactly this text (keep it a string concatenation of short lines, as now; the joined string must equal this):
     ```text
principia: the plan is approved. Do not execute it in this window and dispatch nothing. If it is not in docs/changes/<slug>/plan.md yet, write it there now: a /grill plan as /grill says; any other plan verbatim, under frontmatter status: approved, slug (a short dash-case name from its title, unused under docs/changes/) and created (today). Make sure its status is approved, then end your reply with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` alone in a code block. If the user then says "implement here", execute it in this window as the orchestration section says.
     ```
  3. In the header comment, replace the two lines
     ` * - tool.call ExitPlanMode: at the moment a plan is approved, reminds the model to` / ` *   orchestrate instead of implementing.` with
     ` * - tool.call ExitPlanMode: at the moment a plan is approved, tells the model to hand off:` / ` *   save the plan, dispatch nothing, end with the line to paste after /clear.`
  4. Change nothing else (the hooks, guards and other constants stay).
- **Acceptance criteria**:
  - [ ] `claude plugin test .` passes, including the tests T1 changed.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `claude plugin test . && claude plugin validate .` → all pass.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/principia.test.ts`, with any tool, Bash included.
  - Reword the texts above.

### T3: Make /grill's approval step hand off

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/SDD.md` (modify)
- **Instructions**:
  1. In SKILL.md, section `### 7c. Ask for approval`, replace the paragraph that starts `Tell the user that once they approve it` (the whole paragraph) with:
     `Tell the user what approval does: "implement the plan" (or approving in plan mode) sets \`status: approved\` and runs nothing in this window. Then end the reply with "Run /clear, then paste:" and \`implement docs/changes/<slug>/plan.md\` alone in a code block, and dispatch nothing. In the fresh window the orchestration rule runs the plan's wave 0 (\`<backlog> start <cards>\`), dispatches the tasks to \`principia:executor\` / \`principia:executor-fast\`, reviews them, and runs the plan's \`## Closing\` after the last wave ([SDD.md](./SDD.md), Closing). "implement here" runs it in this window instead.`
  2. In SKILL.md, under `## Anti-patterns`, right after the line `- Starting to implement inside \`/grill\` outside the TRIVIAL lane.`, add:
     `- Running wave 0 or dispatching an executor in the /grill window after "implement the plan" or plan-mode approval: hand off, unless the user said "implement here".`
  3. In SDD.md, replace the line that starts `- In plan mode, after approval, first write` with:
     `- In plan mode, after approval, first write \`docs/changes/<slug>/\` (plan.md, decisions/, tree.md) with \`status: approved\`. In normal mode, the user's "implement the plan" sets \`status: approved\`. Either way the planning window then ends with "Run /clear, then paste:" and \`implement docs/changes/<slug>/plan.md\` and dispatches nothing; execution runs in the fresh window, or in this one on "implement here".`
- **Acceptance criteria**:
  - [ ] Each replacement is present once; the old sentences are gone.
- **Verify**: `grep -c 'Run /clear, then paste:' skills/grill/SKILL.md skills/grill/SDD.md && grep -c 'Tell the user that once they approve it' skills/grill/SKILL.md` → `skills/grill/SKILL.md:1`, `skills/grill/SDD.md:1`, then `0` (the second grep exits 1).
- **Don't**:
  - Edit files not listed under Files.
  - Change any other step of SKILL.md or SDD.md.

### T4: Document the hand-off

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/concepts.md` (modify)
  - `README.md` (modify)
- **Instructions**:
  1. commands.md, section `## implement the plan`:
     - Replace the line `Not a slash command: a phrase. It runs the orchestration rule, which is always in Claude's system prompt. Approving a plan in plan mode (ExitPlanMode) does the same.` with:
       `Not a slash command: a phrase. It runs the orchestration rule, which is always in Claude's system prompt. Planning and execution run in separate windows.`
     - Replace the code block under it (the two lines `implement the plan` and `implement docs/changes/<slug>/plan.md`) with:
       ```
       implement the plan                      # planning window: approve, get the line to paste
       implement docs/changes/<slug>/plan.md   # fresh window: run it
       implement here                          # planning window: run it there instead
       ```
     - Right after that code block, add two paragraphs:
       `**In the window that wrote or approved the plan** (\`/grill\`, \`/specify\`, plan mode), \`implement the plan\` runs nothing: it sets \`status: approved\` and ends with "Run /clear, then paste:" and the line \`implement docs/changes/<slug>/plan.md\`. Approving in plan mode does the same; a plan-mode plan that did not come from \`/grill\` is first saved as \`docs/changes/<slug>/plan.md\`. Run \`/clear\` (or open a new \`claude\` in the same folder) and paste the line. \`implement here\` runs the plan in the planning window instead.`
       `**In a fresh window**, only a plan with \`status: approved\` runs. A \`draft\` is refused with a pointer to \`/grill\`; a \`done\` or archived plan is refused. \`implement the plan\` with no path names the newest approved plan and waits for your yes.`
     - Replace step `1. Sets \`status: approved\`. In plan mode it first writes \`docs/changes/<slug>/\` from the plan-mode file.` with `1. Runs the plan's wave 0 (\`backlog.sh start\` for a plan with a card, \`ids.sh check\` in SDD mode); on a refusal nothing runs.`
     - In the `/grill` section, replace `or say \`implement the plan\`.` (end of the paragraph that starts `Before it asks for approval`) with `or say \`implement the plan\` to approve it and get the line to paste in a fresh window (see [implement the plan](#implement-the-plan)).`
  2. pipelines.md, section `## 12. Working in plan mode`: replace the bullet that starts `- Approving the plan (ExitPlanMode) writes` with:
     `- Approving the plan (ExitPlanMode) writes \`docs/changes/<slug>/\` first, with \`status: approved\`, and ends with the line to paste after \`/clear\`: nothing runs in the planning window. A plan-mode plan that did not come from \`/grill\` is saved as \`docs/changes/<slug>/plan.md\` first. Say \`implement here\` to run it in the same window.`
  3. concepts.md, the hook table:
     - In the `prompt.compose` row, replace `(~260 tokens)` with `(~420 tokens)` and replace `set \`status: approved\` in the plan file first, ` with `planning and execution in separate windows (in the planning window "implement the plan" approves the plan and prints the line to paste after \`/clear\`; "implement here" runs it there), only \`approved\` plans run, wave 0 first, `.
     - Replace the whole `tool.call` on `ExitPlanMode` row's second cell with `Adds a hand-off reminder to the tool result when a plan is approved: save the plan in \`docs/changes/<slug>/plan.md\` if it is not there, set \`status: approved\`, dispatch nothing, end with the line to paste after \`/clear\`.`
  4. README.md:
     - Replace `one ~260-token section` with `one ~420-token section`.
     - In the commands table, replace the `implement the plan` row's second cell with `In the planning window: approves the plan and gives you one line to paste after \`/clear\`. In the fresh window: Opus dispatches the tasks to executors, reviews each one, applies the delta, archives the change and posts one commit.`
     - In the `## A change, end to end` code block, replace the line `> implement the plan` with these four lines:
       ```
       > implement the plan
         plan approved · Run /clear, then paste: implement docs/changes/acf-biased/plan.md

       > /clear
       > implement docs/changes/acf-biased/plan.md
       ```
- **Acceptance criteria**:
  - [ ] Every replacement above is present; `~260` appears in neither README.md nor concepts.md.
- **Verify**: `grep -c 'implement here' docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md && grep -c '420-token' README.md && ! grep -n '~260' README.md docs/wiki/concepts.md` → each count at least 1, no `~260` line.
- **Don't**:
  - Edit files not listed under Files.
  - Change the other pipelines examples.

### T5: Bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In both files, `"version": "0.19.0"` → `"version": "0.20.0"`.
  2. In plugin.json's `description`, append after the last sentence: ` Planning and execution run in separate windows: approving a plan ends with one line to paste after /clear.`
- **Acceptance criteria**:
  - [ ] Both versions are 0.20.0; the description ends with the new sentence; both files are valid JSON.
- **Verify**: `grep -c '"version": "0.20.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && claude plugin validate .` → 1 and 1, validate passes.
- **Don't**:
  - Edit files not listed under Files.
  - Change keywords or userConfig.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-09` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |
| 1 | T1, T3, T4, T5 | T1's red is valid (assertion failures in the two named tests only) and recorded in red.md with the sha256 of tests/principia.test.ts; T3, T4, T5 Verify pass |
| 2 | T2 | T2 Verify passes |

## Final verification

- `claude plugin test .` → all pass.
- `claude plugin validate .` → passes.
- Automated stories: S2 and S5 by `claude plugin test .` (tests/principia.test.ts) → passes.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line; first `/reload-plugins`, then work in a scratch git repo):
  - [ ] S1: /grill a toy request, say "implement the plan": status approved, card in Planned without #executing, no Agent call, the reply ends with "Run /clear, then paste:" and the line.
  - [ ] S2: the same in plan mode, approving in the dialog: files written, nothing dispatched, the line shown.
  - [ ] S3: a plain plan-mode plan (no /grill), approved: saved as docs/changes/<slug>/plan.md with status approved and the body verbatim; nothing dispatched.
  - [ ] S4: /clear and paste the line: wave 0 runs, T1 dispatched as "T1: ...", the band shows the plan; also in a new claude process.
  - [ ] S5: paste the line for a draft plan (points to /grill), for a done plan (refused), and twice for a carded plan (backlog.sh says already executing).
  - [ ] S6: after /clear, "implement the plan" with two approved plans names the newest and waits; with none, asks for the path.
  - [ ] S7: "implement here" after a toy /grill runs it in the same window.

## Closing

1. Final checks: `claude plugin test . && claude plugin validate .` → pass.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/plan-handoff/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-09 done`. Check: `awk '/^## /{c=$0} /\*\*I-09\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user (executors never commit).

## Commit

```bash
git add hooks/register.tsx tests/principia.test.ts skills/grill/SKILL.md skills/grill/SDD.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/plan-handoff
git commit -F - <<'EOF'
feat(grill): hand approved plans off to a fresh window (v0.20.0)

Approving a plan used to start executing in the window that planned
it, on top of the research and the interview: one session started
at 90% context. Now every plan, from /grill or plain plan mode, is
saved under docs/changes/ with status approved, nothing is
dispatched, and the reply ends with one line to paste after /clear.
A fresh window runs only approved plans; "implement here" keeps the
old same-window path.
EOF
```
