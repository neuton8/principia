---
status: done
slug: approve-phrase
created: 2026-12-06
lane: small
mode: classic
card: I-20
---

# Plan: Ask to approve the plan, not to implement it

## Context

At the end of /grill, the approval message tells the user to "say implement the plan". In the planning window that phrase runs nothing: it only sets `status: approved` and prints the line to paste after `/clear` (`implement docs/changes/<slug>/plan.md`). The verb promises execution, so the user types it expecting a run, gets only a paste line, and still has to clear and paste. To the user it reads as if the plan were finished without having run. This change makes the message ask the user to "approve the plan". The orchestration rule accepts that phrase and keeps "implement the plan" as a synonym in the planning window. Every doc line where the phrase is typed in the planning window becomes "approve the plan". Fresh-window execution does not change.

## Review

### Assumptions

- A1: C3 is a characterization test: it passes from the start, because `momentOf` (`hooks/title/model.ts`) matches only a whole prompt `implement <path>`. `red.md` records it as green. Tasks: T1. Instead: drop C3.
- A2: In `docs/wiki/pipelines.md`, each example shows the hand-off. The code-block lines get the comment `# then /clear and paste the line it prints`, and the numbered steps say "`approve the plan`, then the pasted line after `/clear`". Tasks: T3. Instead: swap only the verb.
- A3: `README.md` lines 33 (the loop-diagram node) and 37 (the loop sentence) keep "implement the plan": they name the execution step, not the phrase typed in the planning window. Tasks: none. Instead: rename them too.
- A4: The version goes from 0.25.0 to 0.26.0, because a user-facing phrase changes (feat). Tasks: T3.
- A5: The "~420 tokens" in `README.md` and `docs/wiki/concepts.md` stays as it is: the orchestration section grows by 22 characters, about 6 tokens. Tasks: none.

### Files touched

- `tests/`: principia.test.ts, title-model.test.ts. Cases C1 and C3. (A1)
- `hooks/`: register.tsx. The planning-window phrase in the always-loaded orchestration rule.
- `skills/grill/`: SKILL.md, SDD.md. The approval message and the hand-off rules.
- `skills/specify/`: SKILL.md. The tag-tests hand-off after adopt.
- `README.md`, `docs/wiki/`: commands.md, pipelines.md, concepts.md. The docs follow the phrase. (A2, A3)
- `.claude-plugin/`: plugin.json, marketplace.json. The version. (A4)
- `docs/`: BACKLOG.md. Card I-20 moves.

### Risks

- The orchestration section ends at 1698 of the 1700 characters the budget test allows, so the next edit to it will fail that test. Mitigation: that change trims the text or raises the cap on purpose.
- An agent in the planning window could still read "implement the plan" as execution, because the next line of the rule uses it for the fresh window. Mitigation: line 30 of `hooks/register.tsx` names both phrases for the planning window; C6 checks this by hand.
- Riskiest task: T3, because it edits 11 example lines in `docs/wiki/pipelines.md` by hand. Mitigation: the grep counts in its Verify catch a line that was missed or edited twice.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | the `principia:orchestration` section that `$.prompt.compose` appends (`tests/principia.test.ts`) | contains `"approve the plan" or "implement the plan" executes nothing` | user: "approve the plan" is the planning-window phrase; the old phrase stays a synonym there | exact substring |
| C2 | the same section | length ≤ 1700 characters (1698 after this change) | user: the existing budget test, unchanged | ≤ 1700 |
| C3 | `momentOf('approve the plan')` (`tests/title-model.test.ts`) | `null`: approving does not rename the session | property: only a pasted `implement <path>` line renames it | exact |
| C4 | manual: `/principia:grill <a small request>` in a scratch git repo, through to the approval message | the message ends "Reply with an A-ID to change an assumption, or say approve the plan." | user | exact |
| C5 | manual: then reply `approve the plan` | plan.md has `status: approved`; no Agent call; the reply ends with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` alone in a code block | user | exact |
| C6 | manual: in the same state, reply `implement the plan` instead | same result as C5 | user | exact |
| C7 | grep over `README.md`, `docs/wiki/commands.md`, `docs/wiki/pipelines.md`, `docs/wiki/concepts.md`, `skills/grill/`, `skills/specify/` | every planning-window mention says "approve the plan" (the counts in the Verify of T2 and T3); fresh-window lines unchanged | user | exact counts |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | The phrase the approval message asks for | "approve the plan" | it matches `status: approved` and plan mode's "approve"; "implement" then means only execution | interview Q1 |
| 2 | "implement the plan" in the planning window | stays a synonym: it approves and hands off | otherwise an old habit or an old example hits "execute only approved" and gets a confusing refusal of the draft; it costs 22 characters of the 1700 budget | interview Q2 |
| 3 | How far the docs follow | every planning-window use says "approve the plan"; fresh-window uses do not change; the `## implement the plan` heading of commands.md and its anchor stay | otherwise the docs keep teaching the misleading verb, and the README links keep working | interview Q3 |

## Out of scope

- Automating `/clear` and the paste (a hook or button that clears the context and submits the line), because the user asked only to change the wording.
- Running the plan in the planning window by default, because the hand-off of I-09 stays.
- Plan mode's approval (ExitPlanMode) and its reminder, because no phrase is typed there.
- The fresh-window phrases (`implement docs/changes/<slug>/plan.md`, "implement the plan" with no path, "implement here"), because they really execute.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Every edit is an exact text replacement: the task gives the old text and the new text. If an old text is not found exactly once, stop and report BLOCKED with the file and the text; never rephrase around it.
- TypeScript in the style of `hooks/register.tsx`: 2-space indent, no semicolons, single quotes.
- Test commands: `claude plugin test .` runs every `tests/*.test.ts(x)` and exits 1 on a failure; `claude plugin validate .` checks the manifest and hooks.
- Every committed file must pass `bash scripts/privacy-check.sh tree`: no home-folder path, no e-mail address.
- Executors never run `git add`, `git commit` or `git push`.
- (a) Before each wave, read the `#plan/` of every other card in `docs/BACKLOG.md` that carries `#executing/`, and add the create/modify paths of its tasks to every executor's Don't list.
- (b) A failing build or test in a file outside this plan's Files is not fixed: run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md link I-20 touches <other> <file>`.

## Tasks

### T1: Test the approve phrase (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify)
  - `tests/title-model.test.ts` (modify)
- **Instructions**:
  1. In `tests/principia.test.ts`, inside the test `'the system prompt carries the orchestration section, last and session-scoped'`, find this line (it occurs once):
     ```text
       expect(last?.text).toMatch(/"implement here"/)
     ```
     and insert this line directly after it (case C1):
     ```text
       expect(last?.text).toMatch(/"approve the plan" or "implement the plan" executes nothing/)
     ```
  2. In `tests/title-model.test.ts`, inside the test `'momentOf'`, find this line (it occurs once):
     ```text
       expect(momentOf('implement the plan')).toBeNull()
     ```
     and insert this line directly after it (case C3):
     ```text
       expect(momentOf('approve the plan')).toBeNull()
     ```
  3. Run `claude plugin test .` and keep its output for the report.
- **Acceptance criteria**:
  - [ ] `grep -c 'approve the plan" or "implement the plan" executes nothing' tests/principia.test.ts` → `1`
  - [ ] `grep -c "momentOf('approve the plan')" tests/title-model.test.ts` → `1`
  - [ ] `claude plugin test .` exits 1, and exactly one test fails: `the system prompt carries the orchestration section, last and session-scoped`, on the new `toMatch` assertion (a valid red: assertion failure, no syntax or import error). The `momentOf` test passes (C3 is a characterization test).
- **Verify**: `claude plugin test .` → exit 1; the only failing test is `the system prompt carries the orchestration section, last and session-scoped`, failing on `"approve the plan" or "implement the plan" executes nothing`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/register.tsx` or any other non-test file to make the test pass.
  - Change or remove any existing assertion, including the 1700-character budget test (case C2).

### T2: Make the rule and the skills say "approve the plan"

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `hooks/register.tsx` (modify)
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/SDD.md` (modify)
  - `skills/specify/SKILL.md` (modify)
- **Instructions**: make each replacement below. Each old text occurs exactly once in its file.
  1. `hooks/register.tsx` (inside the `ORCHESTRATION` template literal): replace
     ```text
     (/grill, /specify, ExitPlanMode), "implement the plan" executes nothing:
     ```
     with
     ```text
     (/grill, /specify, ExitPlanMode), "approve the plan" or "implement the plan" executes nothing:
     ```
  2. `skills/grill/SKILL.md`, three replacements:
     - replace
       ```text
       "Reply with an A-ID to change an assumption, or say implement the plan."
       ```
       with
       ```text
       "Reply with an A-ID to change an assumption, or say approve the plan."
       ```
     - replace
       ```text
       Tell the user what approval does: "implement the plan" (or approving in plan mode) sets
       ```
       with
       ```text
       Tell the user what approval does: "approve the plan" (or "implement the plan", or approving in plan mode) sets
       ```
     - replace
       ```text
       in the /grill window after "implement the plan" or plan-mode approval:
       ```
       with
       ```text
       in the /grill window after "approve the plan", "implement the plan" or plan-mode approval:
       ```
  3. `skills/grill/SDD.md`: replace
     ```text
     In normal mode, the user's "implement the plan" sets `status: approved`.
     ```
     with
     ```text
     In normal mode, the user's "approve the plan" (or "implement the plan") sets `status: approved`.
     ```
  4. `skills/specify/SKILL.md`, two replacements:
     - replace
       ```text
       The user runs it with "implement the plan" after the adopt commit.
       ```
       with
       ```text
       After the adopt commit the user says "approve the plan", then runs it from the line to paste after /clear.
       ```
     - replace
       ```text
       - After adopt: "implement the plan" to run tag-tests, then
       ```
       with
       ```text
       - After adopt: "approve the plan" and the pasted line after /clear to run tag-tests, then
       ```
- **Acceptance criteria**:
  - [ ] `claude plugin test .` exits 0 (C1, C2 and C3 pass).
  - [ ] `grep -c 'approve the plan' hooks/register.tsx skills/grill/SKILL.md skills/grill/SDD.md skills/specify/SKILL.md` prints `hooks/register.tsx:1`, `skills/grill/SKILL.md:3`, `skills/grill/SDD.md:1`, `skills/specify/SKILL.md:2`.
  - [ ] `grep -c 'say implement the plan' skills/grill/SKILL.md` → `0`; `grep -c 'implement the plan' skills/specify/SKILL.md` → `0`.
- **Verify**: `claude plugin test . && grep -c 'approve the plan' hooks/register.tsx skills/grill/SKILL.md skills/grill/SDD.md skills/specify/SKILL.md` → exit 0; the counts are 1, 3, 1, 2 in that order.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/principia.test.ts` or `tests/title-model.test.ts` (written by T1), with any tool, Bash included.
  - Change the second rule line of `ORCHESTRATION` (`"implement the plan" with no path and no plan in this conversation: ...`), the `REMINDER` constant, or any other wording; the section must stay at most 1700 characters.
  - Fix the missing line break before `6. On final approval` in `skills/specify/SKILL.md`.

### T3: Make the docs say "approve the plan" and bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/concepts.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**: make each replacement below. Each old text occurs exactly once in its file, except where a step says otherwise.
  1. `README.md`, two replacements:
     - replace the commands-table row
       ```text
       | [`implement the plan`](https://github.com/neuton8/principia/wiki/Commands#implement-the-plan) | Approves the plan, then runs it through executors in waves, reviews each task and posts one commit. |
       ```
       with
       ```text
       | [`approve the plan`](https://github.com/neuton8/principia/wiki/Commands#implement-the-plan), then `implement <path>` | In the planning window: approves the plan and gives you one line to paste after `/clear`. In the fresh window: runs it through executors in waves, reviews each task and posts one commit. |
       ```
     - in the `## A change, end to end` code block, replace the line `> implement the plan` with `> approve the plan`. Leave line 33 (the loop-diagram node `executors in waves`) and line 37 (the sentence that starts `Each pass is one change and one commit`) as they are.
  2. `docs/wiki/commands.md`, four replacements:
     - replace
       ```text
       **Next:** commit, then `implement the plan` to run tag-tests.
       ```
       with
       ```text
       **Next:** commit, then `approve the plan` and paste the line it prints after `/clear` to run tag-tests.
       ```
     - replace
       ```text
       or say `implement the plan` to approve it and get the line to paste in a fresh window
       ```
       with
       ```text
       or say `approve the plan` to approve it and get the line to paste in a fresh window
       ```
     - replace the usage line (the `#` stays in column 41)
       ```text
       implement the plan                      # planning window: approve, get the line to paste
       ```
       with
       ```text
       approve the plan                        # planning window: approve, get the line to paste
       ```
     - replace
       ```text
       (`/grill`, `/specify`, plan mode), `implement the plan` runs nothing:
       ```
       with
       ```text
       (`/grill`, `/specify`, plan mode), `approve the plan` (or `implement the plan`) runs nothing:
       ```
     - Leave the table-of-contents link `[implement the plan](#implement-the-plan)`, the heading `## implement the plan`, the `**In a fresh window**` paragraph and every other line as they are.
  3. `docs/wiki/pipelines.md`, eleven lines:
     - replace the line
       ```text
       implement the plan          # the tag-tests plan
       ```
       with
       ```text
       approve the plan            # the tag-tests plan; then /clear and paste the line it prints
       ```
     - replace the line
       ```text
       implement the plan        # only if it opened a follow-up change
       ```
       with
       ```text
       approve the plan          # only if it opened a follow-up change; then /clear and paste the line it prints
       ```
     - replace each of the five lines (today lines 81, 106, 134, 165 and 230) that hold `implement the plan` alone, each the last line of a code block, right before the line that closes the block, with
       ```text
       approve the plan            # then /clear and paste the line it prints
       ```
     - replace
       ```text
       3. **`implement the plan`.** Haiku
       ```
       with
       ```text
       3. **`approve the plan`, then the pasted line after `/clear`.** Haiku
       ```
     - replace
       ```text
       6. **`implement the plan`:**
       ```
       with
       ```text
       6. **`approve the plan`, then the pasted line after `/clear`:**
       ```
     - replace
       ```text
       4. **`implement the plan`.** The tests
       ```
       with
       ```text
       4. **`approve the plan`, then the pasted line after `/clear`.** The tests
       ```
     - replace
       ```text
       3. **`implement the plan`:** the test
       ```
       with
       ```text
       3. **`approve the plan`, then the pasted line after `/clear`:** the test
       ```
  4. `docs/wiki/concepts.md` (the `prompt.compose` row): replace
     ```text
     (in the planning window "implement the plan" approves the plan and prints
     ```
     with
     ```text
     (in the planning window "approve the plan" or "implement the plan" approves it and prints
     ```
     Keep `(~420 tokens)` as it is.
  5. `.claude-plugin/plugin.json`: replace `"version": "0.25.0"` with `"version": "0.26.0"`. `.claude-plugin/marketplace.json`: the same replacement (in `plugins[0]`).
- **Acceptance criteria**:
  - [ ] `grep -c 'approve the plan' README.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md` prints `README.md:2`, `docs/wiki/commands.md:4`, `docs/wiki/pipelines.md:11`, `docs/wiki/concepts.md:1`.
  - [ ] `grep -c 'implement the plan' docs/wiki/pipelines.md` → `0`; `grep -c 'implement the plan' README.md` → `2` (lines 33 and 37); `grep -c 'implement the plan' docs/wiki/commands.md` → `6`.
  - [ ] `grep -c '"version": "0.26.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → `1` each.
  - [ ] `claude plugin validate .` passes; `bash scripts/privacy-check.sh tree` exits 0.
- **Verify**: `grep -c 'approve the plan' README.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md; grep -c 'implement the plan' docs/wiki/pipelines.md README.md docs/wiki/commands.md; claude plugin validate . && bash scripts/privacy-check.sh tree` → approve counts 2, 4, 11, 1; implement counts 0, 2, 6; validate passes; privacy check exits 0.
- **Don't**:
  - Edit files not listed under Files.
  - Rename the `## implement the plan` heading of `docs/wiki/commands.md` or change any `#implement-the-plan` link.
  - Change fresh-window lines: `implement docs/changes/<slug>/plan.md`, "implement the plan" with no path in a fresh window, `implement here`.
  - Change any other version string, or the "~420 tokens" figure.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-20` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1, T3 | T1's red is valid (one failing test, on the `approve the plan` assertion; no syntax error) and recorded in `red.md` with `sha256:` lines for `tests/principia.test.ts` and `tests/title-model.test.ts`; C3 recorded as green (A1); T3's Verify passes |
| 2 | T2 | `claude plugin test .` exits 0; T2's Verify passes |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → exit 0
- `bash scripts/privacy-check.sh tree` → exit 0, no output
- Automated cases: C1, C2 `tests/principia.test.ts` (`the system prompt carries the orchestration section, last and session-scoped`, `the orchestration section stays within its budget`) and C3 `tests/title-model.test.ts` (`momentOf`) → pass in the `claude plugin test .` run above
- C7: `grep -rn 'say implement the plan' README.md docs/wiki skills` → no output; the counts of T2's and T3's Verify hold
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line). Not run: the user marked the plan done without it.
  - [ ] C4: after `/reload-plugins`, in a scratch git repo, `/principia:grill <a small request>` through to the approval message → it ends "Reply with an A-ID to change an assumption, or say approve the plan."
  - [ ] C5: reply `approve the plan` → plan.md has `status: approved`, no Agent call in the transcript, and the reply ends with "Run /clear, then paste:" and `implement docs/changes/<slug>/plan.md` alone in a code block.
  - [ ] C6: run the same toy /grill again (or reset the plan to `status: draft`), reply `implement the plan` instead → same result as C5.

## Closing

1. Run every command of `## Final verification`; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/approve-phrase/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md move I-20 done`; check: `awk '/^## /{c=$0} /\*\*I-20\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user; run it only on their yes.

## Commit

```bash
git add tests/principia.test.ts tests/title-model.test.ts \
  hooks/register.tsx skills/grill/SKILL.md skills/grill/SDD.md skills/specify/SKILL.md \
  README.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  docs/BACKLOG.md docs/changes/approve-phrase
git commit -F - <<'EOF'
feat(grill): ask to approve the plan, not to implement it (v0.26.0)

In the planning window "implement the plan" only set status: approved
and printed the line to paste after /clear, so the verb promised a run
that never came. /grill's approval message now asks for "approve the
plan", the orchestration rule accepts it and keeps "implement the plan"
as a synonym there, and the README, wiki and /specify say "approve the
plan" wherever the phrase is typed in the planning window. Fresh-window
execution is unchanged.

Refs: I-20
EOF
```
