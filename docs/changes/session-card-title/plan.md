---
status: done
slug: session-card-title
created: 2026-12-04
lane: feature
mode: classic
extras: [web-research]
card: I-18
---

# Plan: Name each session after the card it grills or executes

## Context

With several Claude Code sessions open (the I-17 deck lists them), titles are AI-generated or a default, so you cannot tell which session grills or executes which card. From now on every session working on a card carries a title that starts with the card ID, live in the deck row, the terminal tab (which the deck matches to raise the window) and `/resume`: `I-NN grill: <card title>` and `I-NN exec: <plan title>`, cut to 60 characters. A new mod module, `hooks/title/`, always on, returns `sessionTitle` from `classic.UserPromptSubmit` for `/grill I-NN`, `/grill <plan path>` and the pasted `implement <path>/plan.md`; for a free-text `/grill` it watches the first `backlog.sh … add` and runs the built-in `/rename` when that turn ends, with the next prompt as fallback.

## Review

### Assumptions

- A1: `$.command.run` is called without `await` inside the `turn.complete` hook, and the waiting title is cleared only when the call resolves, because the queued `/rename` runs once the session is idle and awaiting it could hold the end of the turn. Tasks: T4. Instead: await it.
- A2: Two state keys, `titlePending` (string or null) and `titleGrill` (boolean), declared in `types/index.d.ts` under `PluginState.principia`, because the engine refuses a `$.state` key the module scan did not see declared. Tasks: T2, T4. Instead: module-level variables (lost on a hot reload).
- A3: Version 0.23.0 → 0.24.0 in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, because a new feature is a minor bump. Tasks: T5. Instead: no bump.
- A4: Wiki edits in `docs/wiki/concepts.md` (Hooks table), `docs/wiki/commands.md` (`/grill`, implement the plan) and `docs/wiki/troubleshooting.md` (two rows), because the README says the wiki changes with the command it describes. Tasks: T5. Instead: no docs.

### Files touched

- `hooks/title/`: `model.ts` (pure functions), `index.ts` (the three hooks). The new module.
- `hooks/register.tsx`: imports and calls `registerTitle`; one doc-comment line.
- `types/index.d.ts`: two state keys (A2).
- `tests/`: `title-model.test.ts`, `title-hooks.test.ts`.
- `docs/wiki/`: `concepts.md`, `commands.md`, `troubleshooting.md` (A4).
- `.claude-plugin/`: `plugin.json`, `marketplace.json` (A3).
- `docs/BACKLOG.md`: I-18 moves to Planned, then Done.

### Risks

- The `prompt` of `classic.UserPromptSubmit` for a slash command is the typed line `/principia:grill I-18`: read from the minified 2.1.336 binary, not confirmed by a run. If it were the expanded skill text, S2 and S4 would never fire. Mitigation: S8 checks it by hand; the fix would be to read the command from `prompt.submit` (`e.command.name`, `e.command.args`) and hand it over in state.
- A `/rename` may not refresh the tab title on VTE terminals (anthropics/claude-code#111156, Ptyxis and GNOME Terminal), so a free-text grill's deck click could say `window not found`. Mitigation: S8 checks it; moments 1 and 2 use the hook route, which recomputes the terminal title.
- The un-awaited `$.command.run` (A1) may settle after `$.turn.complete(...)` resolves in the test harness. Mitigation: the S5 and S6 tests flush pending promises before asserting.
- Riskiest task: T4 Implement the title hooks, because it carries state across three events whose engine semantics were read from minified code.

## User stories

Fixtures shared by the hook stories (S2-S7), all through the test harness of `claude-code/testing`:

- Session cwd `/work/principia` unless a case says otherwise.
- Board `/work/principia/docs/BACKLOG.md` holds the line `- [ ] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03` (and, from S5 on, `- [ ] **I-19** Add offline sync #source/user #created/2026-12-03` once the add has run).
- Plan `/work/principia/docs/changes/x/plan.md` has frontmatter `card: I-18` and the line `# Plan: Name sessions after their card`.
- "Main loop" means the event carries no `agentId`.

### S1: The title names the card IDs first, then the phase, then a short text

Given card IDs, a verb (`grill` or `exec`) and a text, when the title is built, then it reads `<IDs joined by +> <verb>: <text>`, and a result longer than 60 characters is cut to its first 59, trailing spaces removed, plus `…`.
Validation: automated `tests/title-model.test.ts::formatTitle`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | `formatTitle(['I-18'], 'grill', 'Rename the Claude session to recall the card it grills or executes')` | `'I-18 grill: Rename the Claude session to recall the card it…'` (60 chars) | analytic: 12 + 66 = 78 > 60, first 59 chars + `…` | exact |
| S1.2 | `formatTitle(['I-18'], 'exec', 'Name sessions after their card')` | `'I-18 exec: Name sessions after their card'` | analytic: 41 chars, no cut | exact |
| S1.3 | `formatTitle(['I-07', 'I-08'], 'exec', 'Plan branches')` | `'I-07+I-08 exec: Plan branches'` | user: format agreed for plans with several cards | exact |
| S1.4 | `formatTitle(['I-18'], 'grill', 'x'.repeat(48))` | `'I-18 grill: ' + 'x'.repeat(48)` (exactly 60, no cut) | analytic: boundary, 12 + 48 = 60 | exact |
| S1.5 | `formatTitle(['I-18'], 'grill', 'x'.repeat(49))` | `'I-18 grill: ' + 'x'.repeat(47) + '…'` (60) | analytic: 61 > 60 | exact |
| S1.6 | `formatTitle(['I-18'], 'grill', 'x'.repeat(46) + ' yyyy')` | `'I-18 grill: ' + 'x'.repeat(46) + '…'` (59) | analytic: char 59 is a space, trimmed before `…` | exact |
| S1.7 | every output of S1.1-S1.6 | length ≤ 60 and matches `/^I-\d+/` (the deck strips a leading non-letter, non-digit run before matching the window) | property: deck `normalizeTitle` keeps the title whole | exact |

### S2: `/grill I-NN` names the session after the card when the prompt is sent

Given the board holds I-18, when the user submits `/principia:grill I-18`, then the `classic.UserPromptSubmit` result carries `sessionTitle` `I-18 grill: <card title, cut>`; when the card is not on the board or no board is found, no `sessionTitle` is returned.
Validation: automated `tests/title-hooks.test.ts::S2`, `tests/title-model.test.ts::momentOf`, `tests/title-model.test.ts::cardTitleOf`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | prompt `/principia:grill I-18` | `sessionTitle: 'I-18 grill: Rename the Claude session to recall the card it…'` | user: format of S1 applied to the card title | exact |
| S2.2 | prompt `/principia:grill I-18.` (trailing period, as typed in the grill of this very card) | same as S2.1 | user: this session's own prompt | exact |
| S2.3 | prompt `/grill I-18` | same as S2.1 | user: the short command name is the same command | exact |
| S2.4 | prompt `/principia:grill I-18`, session cwd `/work/principia/docs` (a subfolder) | same as S2.1 (the board is found by walking up to the folder holding `docs/BACKLOG.md`) | property: cwd inside the repo | exact |
| S2.5 | prompt `/principia:grill I-99` (not on the board) | no `sessionTitle` | user: rename only a card that exists | exact |
| S2.6 | `momentOf('/principia:grill I-18')` | `{ kind: 'grill-card', ids: ['I-18'] }` | analytic | exact |
| S2.7 | `cardTitleOf(<board above>, 'I-18')` | `'Rename the Claude session to recall the card it grills or executes'` (tags stripped) | analytic | exact |
| S2.8 | `cardTitleOf('- [x] **I-17** Add a desk that lists every open Claude Code session and flags the ones waiting for an answer #source/user #created/2026-12-02 #plan/docs/changes/session-deck', 'I-17')` | `'Add a desk that lists every open Claude Code session and flags the ones waiting for an answer'` | analytic: a Done card | exact |
| S2.9 | `cardTitleOf(<board above>, 'I-1')` | `null` (`I-1` must not match `I-18`) | property | exact |

### S3: The pasted `implement …/plan.md` names the session after the plan's cards

Given the plan has `card:`, when the user submits `implement docs/changes/x/plan.md` (the hand-off line pasted after `/clear`), then the result carries `sessionTitle` `<cards> exec: <plan title, cut>`; a plan without `card:`, or a path that does not exist, returns no `sessionTitle`.
Validation: automated `tests/title-hooks.test.ts::S3`, `tests/title-model.test.ts::momentOf`, `tests/title-model.test.ts::planCardsOf`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | prompt `implement docs/changes/x/plan.md` | `sessionTitle: 'I-18 exec: Name sessions after their card'` | user: format of S1 | exact |
| S3.2 | same, plan frontmatter `card: [I-07, I-08]`, title `# Plan: Plan branches` | `sessionTitle: 'I-07+I-08 exec: Plan branches'` | user | exact |
| S3.3 | prompt `  implement docs/changes/x/plan.md\n` (spaces and a newline around it) | same as S3.1 | property: pasted text | exact |
| S3.4 | prompt `implement /work/principia/docs/changes/x/plan.md` (absolute path) | same as S3.1 | property | exact |
| S3.5 | plan without a `card:` line | no `sessionTitle` | user: only card sessions are renamed | exact |
| S3.6 | prompt `implement docs/changes/missing/plan.md` | no `sessionTitle` | property | exact |
| S3.7 | `momentOf('implement the plan')`, `momentOf('implement here')`, `momentOf('please implement docs/changes/x/plan.md now')` | `null` each | user: "implement here" left out; only the exact hand-off line | exact |
| S3.8 | `planCardsOf('---\nstatus: approved\ncard: [I-07, I-08]\n---\n\n# Plan: Plan branches\n')` | `{ ids: ['I-07', 'I-08'], title: 'Plan branches' }` | analytic | exact |

### S4: Re-grilling a draft plan by path names the session after its cards

Given the plan has `card:`, when the user submits `/principia:grill docs/changes/x/plan.md`, then the result carries `sessionTitle` `<cards> grill: <plan title, cut>`.
Validation: automated `tests/title-hooks.test.ts::S4`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | prompt `/principia:grill docs/changes/x/plan.md` | `sessionTitle: 'I-18 grill: Name sessions after their card'` | user | exact |
| S4.2 | `momentOf('/principia:grill docs/changes/x/plan.md')` | `{ kind: 'grill-plan', path: 'docs/changes/x/plan.md' }` | analytic | exact |

### S5: A free-text `/grill` is renamed when its first turn ends, after it creates its card

Given the user submitted a free-text `/principia:grill …`, when the model (main loop) runs `backlog.sh … add …` and it prints the new ID, then at the end of that turn the mod runs `/rename <ID> grill: <card title, cut>` once; later adds in the same session (prerequisite cards) rename nothing, and an add run by a subagent or after another slash command renames nothing.
Validation: automated `tests/title-hooks.test.ts::S5`, `tests/title-model.test.ts::addedCardOf`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | prompt `/principia:grill add offline sync` | no `sessionTitle` | user: the ID is not known yet | exact |
| S5.2 | then Bash `bash /p/skills/grill/../ideas/backlog.sh -b /work/principia/docs/BACKLOG.md add user "Add offline sync"`, stdout `I-19\n`, then `turn.complete` | `$.command.run` called once with `{ command: 'rename', args: 'I-19 grill: Add offline sync' }` | user: approach A of decisions/01 | exact |
| S5.3 | after S5.2, a second add printing `I-20`, then `turn.complete` | no further `$.command.run` | user: prerequisite cards keep the grill title | exact |
| S5.4 | S5.1, then the add of S5.2 with `agentId: 'a1'`, then `turn.complete` | no `$.command.run` | property: subagents never rename | exact |
| S5.5 | S5.1, then prompt `/principia:ideas`, then the add of S5.2, then `turn.complete` | no `$.command.run` | user: /ideas sessions are out of scope | exact |
| S5.6 | `addedCardOf('bash /p/backlog.sh -b /b add user "Add offline sync"', 'I-19\n')` | `'I-19'` | analytic | exact |
| S5.7 | `addedCardOf('bash /p/backlog.sh -b /b link I-19 needs I-04 the format', 'needs I-04: the format\n')` | `null` | analytic | exact |
| S5.8 | `addedCardOf('ls', 'I-19\n')` | `null` | analytic | exact |
| S5.9 | `momentOf('/principia:grill add offline sync')` and `momentOf('/principia:grill')` | `{ kind: 'grill-free' }` each | analytic | exact |

### S6: A refused `/rename` lands at the next prompt instead

Given S5.2's title is waiting and `$.command.run` rejects (the engine refuses plugin input after an interrupt), when the user submits any prompt, then that prompt's result carries the waiting title as `sessionTitle`, once.
Validation: automated `tests/title-hooks.test.ts::S6`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | S5.1 and S5.2 with `command.run` throwing, then prompt `yes` | `sessionTitle: 'I-19 grill: Add offline sync'` | user: C's fallback of decisions/01 | exact |
| S6.2 | then prompt `go on` | no `sessionTitle` | property: applied once | exact |

### S7: The rename overwrites any name, and only the moments rename

Given a session already named, when one of the moments happens, then the title is replaced; any other prompt returns no `sessionTitle`, so a `/rename` typed afterwards stays.
Validation: automated `tests/title-hooks.test.ts::S7`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | `session_title: 'alfarag-login'`, prompt `/principia:grill I-18` | `sessionTitle: 'I-18 grill: Rename the Claude session to recall the card it…'` | user: always overwrite | exact |
| S7.2 | then prompts `yes`, `/principia:ideas I-18`, `implement the plan` | no `sessionTitle` on any | user: only the moments rename | exact |

### S8: In a real session the tab, the deck row and the click agree

Given principia is installed and the deck is running in GNOME, when the user runs `/principia:grill I-NN` on a real card, then the terminal tab shows `✳ I-NN grill: …`, the deck row shows `I-NN grill: …` and a click on the row raises that window; after `/clear` and pasting `implement docs/changes/<slug>/plan.md` for a plan with that card, the tab and the row read `I-NN exec: <plan title>`; a free-text `/grill` shows `Session renamed to: I-NN grill: …` when it asks its first interview question.
Validation: manual: run the three moments in a GNOME terminal with the deck enabled and check tab, row and click for each.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Where must the title show? | Deck row and notifications, terminal tab, `/resume`, live | The deck raises a window by matching its title; a title only in the transcript breaks the click | interview Q1 |
| 2 | At which moments? | `/grill I-NN`, the pasted `implement <path>/plan.md`, a free-text `/grill` once its card exists, and `/grill docs/changes/<slug>/plan.md` | Every session that works on one card; `/ideas` touches several | Q2, Q5 |
| 3 | Title format | `<IDs joined by +> <grill\|exec>: <card or plan title>`, cut to 60 with `…` | ID and phase first, where a narrow tab still shows them; the deck needs a leading letter | Q3 |
| 4 | Overwrite a name the user gave? | Always, but only at the moments | Each moment is a deliberate act on a card; a later `/rename` stays | Q4 |
| 5 | A setting to turn it off? | No; on with the plugin | Better-organised titles than the default ones; a toggle nobody flips is code to keep tested | Q6 |
| 6 | Rename mechanism | Hook `sessionTitle` at submit; `/rename` from `turn.complete` for a free-text grill; the next prompt as fallback | Every session is named by the time the deck first shows it waiting | `decisions/01-rename-mechanism.md` |
| 7 | Defaults for edge cases | Unknown card renames nothing; only the exact hand-off line; later cards keep the first title | Each avoids a title that names the wrong card | Q8 (S2.5, S3.7, S5.3) |

## Out of scope

- `/ideas` sessions, because one session touches several cards.
- `implement here` and `implement the plan` without a path, because no plan path is in the prompt and the grill title still names the right card.
- A setting to turn titles off, because the user wants them on with the plugin.
- Renaming at `SessionStart` or changing the hand-off to `claude -n`, because `SessionStart` ignores `sessionTitle` after `/clear` and the hand-off flow stays as it is.
- Retitling when a card changes column or a plan finishes, because only the three moments rename.
- Subagent sessions, because they are not deck rows.
- Writing `custom-title` records to the transcript by hand, because a live session ignores them.
- Changes to the deck extension, because it already reads `custom-title`.
- Terminal multiplexers (tmux) that override the tab title, because principia cannot control them.

## Tolerances

None: every test compares exact strings or exact calls.

## Conventions

- Repository root: the repository root. All paths below are relative to it.
- TypeScript in the style of `hooks/statusline/index.tsx` and `hooks/progress/index.tsx`: 2-space indent, no semicolons, single quotes, a JSDoc comment on every export, and every hook ends with `.catch(($, e, next) => next(e))` so a failure never blocks the event.
- Engine API reference (read-only): `~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` declares the modules `claude-code` and `claude-code/testing`. The repo's `.claude-plugin/types/` is generated and gitignored: never edit or commit it.
- Test command: `claude plugin test .` runs every `tests/*.test.ts(x)` (no filter option), prints each test as pass or fail, and exits 1 on any failure. Each test file loads the whole plugin, so a hooks test installs the default stubs that the `setup` function of `tests/statusline.test.tsx` installs.
- `hooks/register.tsx` must never contain `/ideas` or `backlog` in any case: `tests/backlog-check.test.sh` (S6.2) fails otherwise.
- Executors never commit.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` in `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-18 touches <other> <file>`.

## Tasks

### T1: Write the title model tests and stubs (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/title/model.ts` (create: stubs)
  - `tests/title-model.test.ts` (create)
  - `tests/progress-plan.test.ts` (read: an example of a pure-function test file)
- **Instructions**:
  1. Create `hooks/title/model.ts` with these exports, each with a JSDoc comment and the body `throw new Error('not implemented')`:
     ```ts
     /** A prompt that names the session. */
     export type Moment =
       | { kind: 'grill-card'; ids: string[] }   // /grill I-NN (a trailing period allowed)
       | { kind: 'grill-plan'; path: string }    // /grill <…docs/changes/<slug>/plan.md>
       | { kind: 'exec'; path: string }          // implement <…docs/changes/<slug>/plan.md>, the whole prompt
       | { kind: 'grill-free' }                  // /grill with anything else, or nothing
     /** '<ids joined by +> <verb>: <text>'; over 60 chars: the first 59, trailing spaces removed, plus '…'. */
     export function formatTitle(ids: string[], verb: 'grill' | 'exec', text: string): string
     /** The moment a prompt is, or null. The command is '/grill' or '/principia:grill'; the prompt is trimmed first. */
     export function momentOf(prompt: string): Moment | null
     /** The title of card `id` on a board (the text after '**I-NN** ', without its trailing #tags), or null. */
     export function cardTitleOf(board: string, id: string): string | null
     /** The card IDs of a plan's frontmatter 'card:' line (I-07 or [I-07, I-08]) and its '# Plan: ' title, or null without either. */
     export function planCardsOf(plan: string): { ids: string[]; title: string } | null
     /** The ID a 'backlog.sh … add …' command printed (the last non-empty stdout line, when it is I-<digits>), or null for any other command. */
     export function addedCardOf(command: string, stdout: string): string | null
     ```
  2. Create `tests/title-model.test.ts` importing `{ expect, test }` from `'claude-code/testing'` and the five functions from `'../hooks/title/model'`. Write exactly five tests named `formatTitle`, `momentOf`, `cardTitleOf`, `planCardsOf`, `addedCardOf`, each asserting every case below with `toBe` / `toEqual` / `toBeNull`. Copy inputs and expected values exactly; `'x'.repeat(n)` is literal JavaScript.
     - formatTitle:
       - `formatTitle(['I-18'], 'grill', 'Rename the Claude session to recall the card it grills or executes')` → `'I-18 grill: Rename the Claude session to recall the card it…'`
       - `formatTitle(['I-18'], 'exec', 'Name sessions after their card')` → `'I-18 exec: Name sessions after their card'`
       - `formatTitle(['I-07', 'I-08'], 'exec', 'Plan branches')` → `'I-07+I-08 exec: Plan branches'`
       - `formatTitle(['I-18'], 'grill', 'x'.repeat(48))` → `'I-18 grill: ' + 'x'.repeat(48)`
       - `formatTitle(['I-18'], 'grill', 'x'.repeat(49))` → `'I-18 grill: ' + 'x'.repeat(47) + '…'`
       - `formatTitle(['I-18'], 'grill', 'x'.repeat(46) + ' yyyy')` → `'I-18 grill: ' + 'x'.repeat(46) + '…'`
       - for each of the six outputs above: `length <= 60` and it matches `/^I-\d+/`.
     - momentOf:
       - `'/principia:grill I-18'`, `'/principia:grill I-18.'`, `'/grill I-18'` → `{ kind: 'grill-card', ids: ['I-18'] }` each
       - `'/principia:grill docs/changes/x/plan.md'` → `{ kind: 'grill-plan', path: 'docs/changes/x/plan.md' }`
       - `'implement docs/changes/x/plan.md'` and `'  implement docs/changes/x/plan.md\n'` → `{ kind: 'exec', path: 'docs/changes/x/plan.md' }` each
       - `'implement /work/principia/docs/changes/x/plan.md'` → `{ kind: 'exec', path: '/work/principia/docs/changes/x/plan.md' }`
       - `'/principia:grill add offline sync'` and `'/principia:grill'` → `{ kind: 'grill-free' }` each
       - `'implement the plan'`, `'implement here'`, `'please implement docs/changes/x/plan.md now'`, `'/principia:ideas I-18'`, `'yes'` → `null` each
     - cardTitleOf, with `const board = '## Ideas\n\n- [ ] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03\n\n## Done\n\n- [x] **I-17** Add a desk that lists every open Claude Code session and flags the ones waiting for an answer #source/user #created/2026-12-02 #plan/docs/changes/session-deck\n'`:
       - `cardTitleOf(board, 'I-18')` → `'Rename the Claude session to recall the card it grills or executes'`
       - `cardTitleOf(board, 'I-17')` → `'Add a desk that lists every open Claude Code session and flags the ones waiting for an answer'`
       - `cardTitleOf(board, 'I-1')` → `null`; `cardTitleOf(board, 'I-99')` → `null`
     - planCardsOf:
       - `'---\nstatus: approved\ncard: I-18\n---\n\n# Plan: Name sessions after their card\n'` → `{ ids: ['I-18'], title: 'Name sessions after their card' }`
       - `'---\nstatus: approved\ncard: [I-07, I-08]\n---\n\n# Plan: Plan branches\n'` → `{ ids: ['I-07', 'I-08'], title: 'Plan branches' }`
       - `'---\nstatus: approved\n---\n\n# Plan: No card\n'` → `null`
     - addedCardOf:
       - `addedCardOf('bash /p/backlog.sh -b /b add user "Add offline sync"', 'I-19\n')` → `'I-19'`
       - `addedCardOf('bash /p/backlog.sh -b /b link I-19 needs I-04 the format', 'needs I-04: the format\n')` → `null`
       - `addedCardOf('ls', 'I-19\n')` → `null`
  3. Run Verify.
- **Acceptance criteria**:
  - [ ] `tests/title-model.test.ts` holds exactly the five tests above, with every case listed.
  - [ ] All five fail with `not implemented`; every test in the other test files still passes.
- **Verify**: `claude plugin test .` → exit 1; the five `title-model` tests fail with `Error: not implemented`; no other test fails; no import, type or syntax error.
- **Don't**:
  - Edit files not listed under Files.
  - Implement any function body.
  - Run the stubs or any other code to obtain an expected value.

### T2: Write the title hook tests, stub the module and wire it in (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/title/index.ts` (create: stub)
  - `hooks/register.tsx` (modify)
  - `types/index.d.ts` (modify)
  - `tests/title-hooks.test.ts` (create)
  - `tests/statusline.test.tsx` (read: copy its `setup` stubs)
- **Instructions**:
  1. Create `hooks/title/index.ts` exporting `export function registerTitle(on: On, options: PluginOptions): void` (types from `'claude-code'`) with a JSDoc comment describing the module (it names the session after the card it grills or executes) and an empty body: it registers nothing yet.
  2. In `hooks/register.tsx`: add `import { registerTitle } from './title'` after the `registerStatusLine` import; add `registerTitle(on, options)` after `registerMenu(on, options)`; in the top doc comment, after the line starting `Plus, unless statusLine is 'off'`, add ` * Plus, always, the session title hooks (hooks/title/): name the session after the card it grills or executes.`. The file must still contain neither `/ideas` nor `backlog` in any case.
  3. In `types/index.d.ts`, inside `interface PluginState { principia: { … } }`, add after `terminalOk`: `titlePending: Shaped<string | null>` and `titleGrill: Shaped<boolean>`.
  4. Create `tests/title-hooks.test.ts`. Install the default stubs of `tests/statusline.test.tsx`'s `setup` (copy them), with these differences: `fs.read` answers from a `files: Record<string, string>` map and throws `no such file` for any other path; `tool.call` answers a Bash call with `{ result: { stdout: world.bashOut, stderr: '', interrupted: false }, text: world.bashOut }`; `command.run` pushes `{ command: e.command, args: e.args }` to `world.runs` and returns `{ text: '' }`, or throws `new Error('refused')` when `world.refuse` is true; `on('classic.UserPromptSubmit', () => ({}))` and `on('turn.complete', (_, e) => ({ text: e.answer }))` are the bottoms. `session.cwd` answers `'/work/principia'`.
  5. Fixtures: `BOARD = '/work/principia/docs/BACKLOG.md'` holding `'## Ideas\n\n- [ ] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03\n'`; `PLAN = '/work/principia/docs/changes/x/plan.md'` holding `'---\nstatus: approved\ncard: I-18\n---\n\n# Plan: Name sessions after their card\n'`. Helpers: `submit = (prompt, extra = {}) => $.classic.UserPromptSubmit({ prompt, cwd: '/work/principia', ...extra })`; `add = (agentId?) => $.tool.call({ tool: 'Bash', command: 'bash /p/skills/grill/../ideas/backlog.sh -b /work/principia/docs/BACKLOG.md add user "Add offline sync"', ...(agentId ? { agentId } : {}) })`; `endTurn = async () => { await $.turn.complete({ reason: 'answer', answer: 'ok', durationMs: 1, isAborted: false, turnId: 't' }); await new Promise(r => setTimeout(r, 0)) }`. When a case "adds I-19", first set `world.bashOut = 'I-19\n'` and append `'- [ ] **I-19** Add offline sync #source/user #created/2026-12-03\n'` to `files[BOARD]`.
  6. Write six tests, named `S2` to `S7` (the name starts with that ID). Each test holds at least one case that expects a title or a run, so it fails on an assertion while `registerTitle` is empty. "no sessionTitle" means `r.sessionTitle` is `undefined`.
     - S2: `submit('/principia:grill I-18')` → `sessionTitle` `'I-18 grill: Rename the Claude session to recall the card it…'`; same for `'/principia:grill I-18.'` and `'/grill I-18'`; same for `'/principia:grill I-18'` with `cwd: '/work/principia/docs'`; `submit('/principia:grill I-99')` → no sessionTitle.
     - S3: `submit('implement docs/changes/x/plan.md')` → `'I-18 exec: Name sessions after their card'`; same for `'  implement docs/changes/x/plan.md\n'` and `'implement /work/principia/docs/changes/x/plan.md'`; with `files[PLAN]` set to `'---\nstatus: approved\ncard: [I-07, I-08]\n---\n\n# Plan: Plan branches\n'` → `'I-07+I-08 exec: Plan branches'`; with `files[PLAN]` set to `'---\nstatus: approved\n---\n\n# Plan: No card\n'` → no sessionTitle; `submit('implement docs/changes/missing/plan.md')` → no sessionTitle.
     - S4: `submit('/principia:grill docs/changes/x/plan.md')` → `'I-18 grill: Name sessions after their card'`.
     - S5, in this order: `submit('/principia:grill add offline sync')` → no sessionTitle; add I-19 with `add('a1')` (a subagent), `endTurn()` → `world.runs` is `[]`; `add()` (main loop), `endTurn()` → `world.runs` equals `[{ command: 'rename', args: 'I-19 grill: Add offline sync' }]`; set `world.bashOut = 'I-20\n'`, `add()`, `endTurn()` → `world.runs` still has length 1; `submit('/principia:grill another idea')`, `submit('/principia:ideas')`, set `world.bashOut = 'I-21\n'`, `add()`, `endTurn()` → `world.runs` still has length 1.     - S6: `world.refuse = true`; `submit('/principia:grill add offline sync')`; add I-19 with `add()`; `endTurn()`; `submit('yes')` → `sessionTitle` `'I-19 grill: Add offline sync'`; then `submit('go on')` → no sessionTitle.
     - S7: `submit('/principia:grill I-18', { session_title: 'alfarag-login' })` → `'I-18 grill: Rename the Claude session to recall the card it…'`; then `submit('yes')`, `submit('/principia:ideas I-18')`, `submit('implement the plan')` → no sessionTitle on any.
  7. Run Verify.
- **Acceptance criteria**:
  - [ ] `registerTitle` is imported and called in `hooks/register.tsx`; `grep -ciE '/ideas|backlog' hooks/register.tsx` prints `0`.
  - [ ] The six tests S2-S7 exist and each fails on an assertion (a missing title or a missing run), not on an error thrown by the plugin.
  - [ ] Every test in the other test files still passes.
- **Verify**: `claude plugin test . ; bash tests/backlog-check.test.sh` → the six `title-hooks` tests fail on assertions; no other TypeScript test fails; the backlog check prints `ok S6.2`.
- **Don't**:
  - Edit files not listed under Files.
  - Register any hook in `registerTitle` or implement any behaviour.
  - Write `backlog` or `/ideas` anywhere in `hooks/register.tsx`.
  - Run the plugin to obtain an expected value.

### T3: Implement the title model

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/title/model.ts` (modify)
- **Instructions**:
  1. Replace each stub in `hooks/title/model.ts`; keep the signatures and JSDoc.
  2. `formatTitle`: `full = ids.join('+') + ' ' + verb + ': ' + text`; return `full` when `full.length <= 60`, else `full.slice(0, 59).trimEnd() + '…'`.
  3. `momentOf`: trim the prompt. If it matches `/^\/(?:principia:)?grill(?=\s|$)/`, take the rest, trimmed, as `args`: `/^(I-\d+)\.?$/` → `{ kind: 'grill-card', ids: [ID] }`; `/^(\S*docs\/changes\/[^/\s]+\/plan\.md)$/` → `{ kind: 'grill-plan', path }`; anything else, empty included → `{ kind: 'grill-free' }`. Else, `/^implement\s+(\S*docs\/changes\/[^/\s]+\/plan\.md)$/` → `{ kind: 'exec', path }`. Else `null`.
  4. `cardTitleOf`: find the line matching `^- \[[ x]\] \*\*<id>\*\* (.+)$` (multiline, the ID escaped); strip trailing `#tag` words with `/(\s+#\S+)+\s*$/` and trim. No line → `null`.
  5. `planCardsOf`: the frontmatter is the text between the first two `---` lines; its `card:` line gives the IDs (`/I-\d+/g`); the title is the first line matching `^# Plan: (.+)$`, trimmed. Return `null` when there are no IDs or no title.
  6. `addedCardOf`: when `command` matches `/backlog\.sh\b/` and `/\sadd\s/`, take the last non-empty line of `stdout`, trimmed; return it when it matches `/^I-\d+$/`, else `null`.
- **Acceptance criteria**:
  - [ ] The five `title-model` tests pass.
  - [ ] `tests/title-model.test.ts` is byte-identical to the T1 version.
- **Verify**: `claude plugin test .` → the five `title-model` tests pass; only the six `title-hooks` tests fail (T4 makes them pass).
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/title-model.test.ts`, with any tool, Bash included.
  - Change a signature or an export name.

### T4: Implement the title hooks

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T3
- **Files**:
  - `hooks/title/index.ts` (modify)
  - `hooks/title/model.ts` (read)
  - `hooks/statusline/index.tsx` (read: atoms, `read`, `update`, a classic hook)
  - `hooks/progress/index.tsx` (read: `tool.call` and `turn.complete` hooks)
- **Instructions**:
  1. In `hooks/title/index.ts`, import `{ atom, read, update }` from `'claude-code'` and the model functions from `'./model'`. Declare in this file (the engine's scan accepts only state references written in the file):
     ```ts
     const pending = atom({ plugin: 'principia', key: 'titlePending' } as const, null, { shape: 'title-pending-1' })
     const grillOpen = atom({ plugin: 'principia', key: 'titleGrill' } as const, false, { shape: 'title-grill-1' })
     ```
     `pending` holds a title waiting for `/rename`; `grillOpen` is true between a free-text `/grill` and its first card.
  2. A helper `findUp($, cwd, rel)`: for `dir` = `cwd`, then each parent up to `/`, try `$.fs.read(dir + '/' + rel)` and return `{ path, text }` for the first that reads; return `null` when none does. An absolute `rel` is read as is, once.
  3. `on('classic.UserPromptSubmit', async ($, e, next) => { … })`: `const ran = await next(e)`; `m = momentOf(e.prompt)`.
     - `grill-card`: read the board with `findUp($, e.cwd, 'docs/BACKLOG.md')`; `text = cardTitleOf(board, ids[0])`; title = `text ? formatTitle(ids, 'grill', text) : null`; set `pending` to null and `grillOpen` to false.
     - `grill-plan` and `exec`: read the plan with `findUp($, e.cwd, path)`; `p = planCardsOf(text)`; title = `p ? formatTitle(p.ids, m.kind === 'exec' ? 'exec' : 'grill', p.title) : null`; set `pending` to null and `grillOpen` to false.
     - `grill-free`: set `grillOpen` to true and `pending` to null; no title.
     - `null`: when the trimmed prompt starts with `/`, set `grillOpen` to false; title = the value of `pending`, then set `pending` to null.
     - Return `title ? { ...ran, sessionTitle: title } : ran`. End the hook with `.catch(($, e, next) => next(e))`.
  4. `on('tool.call', { tool: 'Bash' }, async ($, e, next) => { … })`: `const ran = await next(e)`; return `ran` untouched when `e.agentId` is set, `ran.isError` is true, `ran.deny !== undefined`, or `grillOpen` is false. Otherwise `id = addedCardOf(e.command, typeof ran.result?.stdout === 'string' ? ran.result.stdout : (ran.text ?? ''))`; when `id`, read the board with `findUp($, await $.session.cwd(), 'docs/BACKLOG.md')`, and when `cardTitleOf` gives a text, set `pending` to `formatTitle([id], 'grill', text)` and `grillOpen` to false. Always return `ran`. End with `.catch(($, e, next) => next(e))`.
  5. `on('turn.complete', async ($, e, next) => { … })`: `const ran = await next(e)`; when `e.agentId` is undefined and `pending` holds a title `t`, call `void $.command.run({ command: 'rename', args: t }).then(() => update($, pending, cur => (cur === t ? null : cur))).catch(() => {})` **without awaiting it** (the queued `/rename` runs once the session is idle; a refused call leaves `pending` for the next prompt). Return `ran`. End with `.catch(($, e, next) => next(e))`.
  6. Update the JSDoc of `registerTitle` to list the three hooks in one line each.
- **Acceptance criteria**:
  - [ ] The six `title-hooks` tests and the five `title-model` tests pass; every other test passes.
  - [ ] `tests/title-hooks.test.ts` is byte-identical to the T2 version.
- **Verify**: `claude plugin test .` → exit 0, every test passes.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/title-hooks.test.ts` or `tests/title-model.test.ts`, with any tool, Bash included.
  - Change `hooks/register.tsx` or `types/index.d.ts`.
  - Return a `sessionTitle` from any prompt that is not a moment and finds no waiting title.
  - Write to the transcript or call `$.session.append`.

### T5: Document the session titles and bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `docs/wiki/concepts.md`, section `### Hooks`: replace `registers three orchestration hooks and the memory-rule hook.` with `registers three orchestration hooks, the memory-rule hook and the session-title hooks.`; then add this row at the end of the Hooks table (after the row starting `| \`session.start\`, \`command.run\`, \`ui.close\``):
     `| \`classic.UserPromptSubmit\`, \`tool.call\` on \`Bash\`, \`turn.complete\` (session title) | Name the session after the card it works on. \`/grill I-NN\` and \`/grill docs/changes/<slug>/plan.md\` give \`I-NN grill: <card or plan title>\`; the pasted \`implement docs/changes/<slug>/plan.md\` gives \`I-NN exec: <plan title>\` (\`I-07+I-08\` for several cards); titles are cut to 60 characters. A free-text \`/grill\` is renamed with the built-in \`/rename\` when its first turn ends, after it creates its card. Always on; no other prompt renames, so a \`/rename\` of your own afterwards stays. |`
  2. `docs/wiki/commands.md`: right before the line `### Step 0: mode, lane, theory`, insert this paragraph followed by a blank line:
     `**Session title.** \`/grill I-NN\` and \`/grill docs/changes/<slug>/plan.md\` rename the session \`I-NN grill: <card or plan title>\` when you send the prompt. A free-text \`/grill\` is renamed the same way when it asks its first question, after it creates its card (you see a \`Session renamed to:\` line). The deck and the terminal tab show that title.`
     Then, at the end of the `## implement the plan` section (right before the line `## /progress`), insert this paragraph followed by a blank line:
     `Pasting \`implement docs/changes/<slug>/plan.md\` renames the session \`I-NN exec: <plan title>\`, with the plan's \`card:\` IDs joined by \`+\`. It replaces the grill title that \`/clear\` carries over.`
  3. `docs/wiki/troubleshooting.md`: after the row starting `| A deck row says \`2 windows share this title\``, add these two rows:
     `| A \`Session renamed to: I-NN grill: …\` line appears during \`/grill\` | A free-text \`/grill\` created its card, and principia names the session after it | Nothing to do; \`/rename <name>\` to choose another name. |`
     `| Your own session name was replaced by \`I-NN grill: …\` or \`I-NN exec: …\` | \`/grill I-NN\`, \`/grill <plan path>\` and the pasted \`implement …/plan.md\` always rename the session | \`/rename <name>\` afterwards; nothing renames it again until the next of those prompts. |`
  4. `.claude-plugin/plugin.json` line 3 and `.claude-plugin/marketplace.json` line 11: `"version": "0.23.0"` → `"version": "0.24.0"`.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.24.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` prints 1 for each file.
  - [ ] `grep -c 'session title' docs/wiki/concepts.md` ≥ 1; `grep -c 'Session title' docs/wiki/commands.md` = 1; `grep -c 'Session renamed to: I-NN grill' docs/wiki/troubleshooting.md` = 1.
- **Verify**: `claude plugin validate . && grep -c '"version": "0.24.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && grep -c 'Session renamed to: I-NN grill' docs/wiki/troubleshooting.md` → validate passes; `1`, `1`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword, reorder or delete existing rows or paragraphs.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-18` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for |
| 1 | T1, T2, T5 | T1 and T2 reds are valid (failing on `not implemented` or assertions, no other test failing) and recorded in `red.md`; T5's Verify passes |
| 2 | T3 | `claude plugin test .`: only the six `title-hooks` tests fail |
| 3 | T4 | `claude plugin test .` exits 0 |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → exit 0
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → exit 0
- `grep -ciE '/ideas|backlog' hooks/register.tsx` → `0`
- Automated stories: S1 `tests/title-model.test.ts::formatTitle`; S2 `tests/title-hooks.test.ts::S2`, `tests/title-model.test.ts::momentOf`, `::cardTitleOf`; S3 `tests/title-hooks.test.ts::S3`, `tests/title-model.test.ts::planCardsOf`; S4 `tests/title-hooks.test.ts::S4`; S5 `tests/title-hooks.test.ts::S5`, `tests/title-model.test.ts::addedCardOf`; S6 `tests/title-hooks.test.ts::S6`; S7 `tests/title-hooks.test.ts::S7` → all pass in the `claude plugin test .` run above
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S8: after `/reload-plugins`, in a GNOME terminal with the deck running: `/principia:grill I-NN` on a real card → the tab shows `✳ I-NN grill: …`, the deck row shows `I-NN grill: …`, and a click on the row raises that window.
  - [ ] S8: `/clear`, then paste `implement docs/changes/<slug>/plan.md` for a plan with that card → tab and row read `I-NN exec: <plan title>`.
  - [ ] S8: a free-text `/principia:grill <idea>` → `Session renamed to: I-NN grill: …` appears when it asks its first interview question, and tab and row follow.

- S8 deferred: the user checks it in daily use (2026-12-04).

## Closing

1. Run every command of `## Final verification`; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/session-card-title/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-18 done`; check: `awk '/^## /{c=$0} /\*\*I-18\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user; run it only on their yes.

## Commit

```bash
git add hooks/title/model.ts hooks/title/index.ts hooks/register.tsx types/index.d.ts \
  tests/title-model.test.ts tests/title-hooks.test.ts \
  docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/troubleshooting.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  docs/BACKLOG.md docs/changes/session-card-title
git commit -F - <<'EOF'
feat(title): name each session after the card it grills or executes (v0.24.0)

/grill I-NN, /grill <plan path> and the pasted implement line now set
the session title (I-NN grill: <card title>, I-NN exec: <plan title>)
through the UserPromptSubmit sessionTitle, so the deck row, the
terminal tab and /resume tell parallel sessions apart. A free-text
/grill is renamed with /rename when its first turn ends, after it
creates its card; a refused rename lands at the next prompt.

Refs: I-18
EOF
```
