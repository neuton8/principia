---
status: done
slug: memory-rule
created: 2026-11-18
lane: feature
mode: classic
extras: []
---

# Plan: a lean auto-memory rule and /prune

> The decisions came from dialogs, so there are no `decisions/` files. No Tree of Thought ran.

## Context

Claude Code's auto memory (`~/.claude/projects/<project>/memory/`) fills up with one-off project state: on the user's machine 36 of 63 memories are of the `project` type. Meanwhile, preferences that hold in every project are stuck in one repo's memory. "No Co-Authored-By in commits" sits in two repos and is missing from the other seven, because auto memory is per git repository and only `~/.claude/CLAUDE.md` loads in every project (and in the executors). The user wants a more stateless Claude Code that saves only general guidance that will matter in an unrelated future task. principia will append a short, always-on rule to the end of Claude Code's own `memory` system-prompt section through a `prompt.section` hook, and ship a `/principia:prune` skill that reviews the current project's memories and applies only the proposals the user accepts.

## Success criteria

- With the engine's `memory` section present, `$.prompt.section({ name: 'memory', text })` returns the engine text unchanged, followed by `## Memory rule (principia)`. The appended rule names `~/.claude/CLAUDE.md`, `README`, `AGENTS.md`, the `project` and `reference` types, and "No dates".
- With auto memory off (the engine's `memory` text is `null`), the result stays `null`.
- Every other section (for example `env_info_simple`) comes back unchanged.
- The appended rule is at most 650 characters.
- `skills/prune/SKILL.md` exists with `name: prune` and `disable-model-invocation: true`. It reads only the current project's memory directory and proposes one action per memory: keep, trim, merge, promote to `~/.claude/CLAUDE.md`, move to the repo's docs, delete, or fix index. It applies only the rows the user accepts and rewrites `MEMORY.md` to match.
- README, the wiki (cheat sheet, commands, concepts) and both manifests describe the rule and `/prune`. Both manifests say version `0.9.0`.
- `claude plugin validate .` exits 0 and `claude plugin test .` reports 172 pass, 0 fail.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Where guidance that holds in every project goes | Proposed for `~/.claude/CLAUDE.md` and written only on the user's yes. Guidance for this project alone stays in this project's memory. | Auto memory is per repository. `~/.claude/CLAUDE.md` loads in every project and in the executors, and the user's memories show cross-project preferences duplicated or stranded. | dialog |
| 2 | How the rule reaches the model | Appended to the end of the engine's `memory` section by `on('prompt.section', { name: 'memory' }, ...)` | It sits next to the text it narrows, disappears when auto memory is off, survives engine wording changes (unlike a full rewrite), and leaves the section-count tests alone. | dialog |
| 3 | On/off option | Always on: no `userConfig` field, no menu card | User's choice: less code. | dialog |
| 4 | The user explicitly asks "remember this" | The same routing applies, and Claude says why. If the user still wants it in memory, Claude saves it there. | The user owns the scope. | dialog |
| 5 | What `/prune` reviews | Only the current project's memory directory | User's choice. | dialog |
| 6 | Skill name | `/principia:prune` | `memory` collides with the built-in `/memory`; principia's skills have one-word names. | dialog |
| 7 | Rule size | At most 650 characters (~140 tokens), checked by a test | Mirrors the 1100-character test of the orchestration section. | orchestrator default |
| 8 | Path in the rule text | The literal `~/.claude/CLAUDE.md`, not computed from `CLAUDE_CONFIG_DIR` | It keeps the cached section text constant and the hook free of `$.env`, as the menu's `KEYBINDINGS_NAME` message does. | orchestrator default |
| 9 | Version | `0.9.0` | A `feat` bumps the minor version (repo convention). | convention |

## Out of scope

- A `tool.call` reminder on Write/Edit inside the memory folder, because it arrives after the file is written and the rule already sits in the memory section itself.
- A `memoryRule` field in `userConfig` and a card in the `/principia` menu, because the user chose always on.
- Sweeping every project's memory folder in `/prune`, because the user chose the current project only.
- Rewriting the engine's whole `memory` section, because it would have to copy the dynamic path and format and would break when the engine changes its text.
- Changing `autoMemoryDirectory` or `autoMemoryEnabled`, because those are the user's settings, not the plugin's.
- Cleaning the user's existing 63 memories in this change, because the user runs `/principia:prune` afterwards, project by project.
- Subagents' own persistent memory (the `memory` frontmatter field), because principia's executors do not use it.

## Risks and open questions

- State of the art not surveyed (Web research unchecked): this leaves untested the assumption that a prompt-level rule at the end of the `memory` section is enough to steer what gets saved. That includes saves by the engine's own background memory fork, which may build its own prompt rather than reuse the main `memory` section.
- The engine's text above the rule still lists the `project` and `reference` types and says to convert relative dates to absolute, so the model may follow the earlier text. Mitigation: the rule opens with "This narrows the rules above", and the manual check below confirms it in a fresh session. If that fails, rewriting the section is the next step, as a new change.
- `prompt.section` is cached. After `/reload-plugins`, the rule reaches only a new thread (`/clear`) or a compaction, so the manual check must start a fresh session.
- If a Claude Code update renames the section id `memory` or the type names, the rule silently disappears or reads oddly. The tests stub the engine and cannot catch this. Re-run the manual check after Claude Code updates.
- A user with `CLAUDE_CONFIG_DIR` set sees `~/.claude/CLAUDE.md` in the rule, not their real path (decision 8).
- Writing `~/.claude/CLAUDE.md` may raise a permission prompt. The rule asks the user first anyway.

## Tolerances

None: no test asserts a computed number (the 650-character budget is an exact integer bound).

## Conventions

- **Repo**: the repository root, a Claude Code plugin. It has no package.json and no node_modules. Add no dependencies.
- **Style** (match `hooks/register.tsx`):
  - TypeScript with two-space indent, no semicolons, single quotes and trailing commas.
  - `UPPER_SNAKE` constants, each with a `/** */` doc.
  - `//` comments only for why.
  - Every non-render hook ends with `.catch(($, e, next) => next(e))`.
- **Mod API reference**: `/tmp/claude-1000/bundled-skills/2.1.327/f9101abeb982791628a49d7a725b4ef0/plugin-authoring/types/claude-code.d.ts`. If it is gone, run `ls /tmp/claude-1000/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts`. Grep it and never read it whole (it is 24k lines long). Anchors:
  - `'prompt.section'` (around line 5023);
  - `PromptSectionInput` (`{ name: string; text: string | null }`, around line 11272);
  - `PromptSectionResult` (`{ text: string | null; breakPromptCache?: boolean }`, around line 11290).
- **Tests**: `tests/*.test.ts` import `expect` and `test` from `'claude-code/testing'`. Nothing sits beneath the plugin: each `on(...)` stub in a test stands for the engine. Start every new test name with `memory rule: `.
- **Commands** (from the repo root):
  - `claude plugin test .` runs every test file. It prints `(pass) <name>` / `(fail) <name>` and an `N pass` / `N fail` total, and exits 1 on any failure. Baseline: 168 pass, 0 fail, 10 files.
  - `claude plugin validate .` checks the manifest, the hooks and the types. Exit 0 means OK.
- **JSON**: edit the manifests in place. Keep their key order and formatting, and change only the named values.
- **Commits**: executors never commit.

### The memory rule text (shared contract; T1 tests it, T2 ships it, T5 describes it)

Exactly these six lines, 629 characters, with no trailing newline:

```text
## Memory rule (principia)
This narrows the rules above: save only guidance on how to work with the user that will matter in an unrelated future task. Never use the `project` or `reference` types.
- Holds in every project: propose it for ~/.claude/CLAUDE.md; write it only on the user's yes. Holds here only: this memory.
- Facts about the project (choices, settings, paths, values): propose them for the repo's README or AGENTS.md.
- No dates, stories or file names in a memory. Update a memory rather than add one.
- Asked to remember something: route it the same way and say why; if the user still wants memory, save it there.
```

## Tasks

### T1: write the memory-rule tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify: append at the end)
  - `hooks/register.tsx` (read only)
- **Instructions**:
  1. Append this block at the end of `tests/principia.test.ts`, after the test `'other tools are untouched'`, unchanged:

     ```ts
     /** The engine's memory section as core computes it when auto memory is on (a short stand-in). */
     const ENGINE_MEMORY = '# Memory\nYou have a persistent file-based memory at `/home/u/.claude/projects/-p/memory/`.'

     /** What principia adds after the engine's memory text, or '' when it adds nothing. */
     const appended = (text: string | null): string =>
       typeof text === 'string' && text.startsWith(ENGINE_MEMORY) ? text.slice(ENGINE_MEMORY.length) : ''

     test('memory rule: the memory section ends with the principia rule', async ($, on) => {
       on('prompt.section', () => ({ text: ENGINE_MEMORY }))
       const r = await $.prompt.section({ name: 'memory', text: ENGINE_MEMORY })
       expect(r.text?.startsWith(ENGINE_MEMORY)).toBe(true)
       const rule = appended(r.text)
       expect(rule).toMatch(/## Memory rule \(principia\)/)
       expect(rule).toMatch(/~\/\.claude\/CLAUDE\.md/)
       expect(rule).toMatch(/README/)
       expect(rule).toMatch(/AGENTS\.md/)
       expect(rule).toMatch(/`project`/)
       expect(rule).toMatch(/`reference`/)
       expect(rule).toMatch(/No dates/)
     })

     test('memory rule: stays within its budget', async ($, on) => {
       on('prompt.section', () => ({ text: ENGINE_MEMORY }))
       const r = await $.prompt.section({ name: 'memory', text: ENGINE_MEMORY })
       const rule = appended(r.text).trim()
       expect(rule.length).toBeGreaterThan(0)
       expect(rule.length).toBeLessThanOrEqual(650)
     })

     test('memory rule: auto memory off leaves the section out', async ($, on) => {
       on('prompt.section', () => ({ text: null }))
       const r = await $.prompt.section({ name: 'memory', text: null })
       expect(r.text).toBeNull()
     })

     test('memory rule: other sections are untouched', async ($, on) => {
       on('prompt.section', () => ({ text: 'Platform: linux' }))
       const r = await $.prompt.section({ name: 'env_info_simple', text: 'Platform: linux' })
       expect(r.text).toBe('Platform: linux')
     })
     ```
  2. If `claude plugin validate .` reports a type error in this block (for example, an `on('prompt.section', ...)` stub that needs a different return shape), fix only the stub's shape, using `PromptSectionResult` in the Mod API reference. Keep every assertion.
- **Acceptance criteria**:
  - [ ] The four tests above are at the end of the file. No existing test changed.
  - [ ] `memory rule: the memory section ends with the principia rule` and `memory rule: stays within its budget` fail, because the plugin does not append anything yet.
  - [ ] `memory rule: auto memory off leaves the section out` and `memory rule: other sections are untouched` pass (they guard behaviour that must not change).
- **Verify**: `claude plugin test . 2>&1 | grep 'memory rule:'` → `(fail)` for the two tests named first, `(pass)` for the other two; the totals read `170 pass` and `2 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/register.tsx`.
  - Change or reorder existing tests.

### T2: append the memory rule to the engine's memory section

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/register.tsx` (modify)
  - `tests/principia.test.ts` (read only)
- **Instructions**:
  1. Below the `REMINDER` constant, add the constant with the exact text of "The memory rule text" from Conventions. Escape the backticks inside the template literal:

     ```ts
     /** Appended to the engine's auto-memory section: memory keeps only durable guidance on how to work with the user. */
     const MEMORY_RULE = `## Memory rule (principia)
     This narrows the rules above: save only guidance on how to work with the user that will matter in an unrelated future task. Never use the \`project\` or \`reference\` types.
     - Holds in every project: propose it for ~/.claude/CLAUDE.md; write it only on the user's yes. Holds here only: this memory.
     - Facts about the project (choices, settings, paths, values): propose them for the repo's README or AGENTS.md.
     - No dates, stories or file names in a memory. Update a memory rather than add one.
     - Asked to remember something: route it the same way and say why; if the user still wants memory, save it there.`
     ```

     The template literal's lines start at column 0 in the file, with no indentation, as in `ORCHESTRATION`.
  2. Inside `register`, right after the `on('prompt.compose', ...)` hook, add:

     ```ts
       on('prompt.section', { name: 'memory' }, async ($, e, next) => {
         const core = await next(e)

         // Core leaves the section out when auto memory is off: then there is nothing to narrow.
         if (core.text === null) return core

         return { ...core, text: `${core.text}\n\n${MEMORY_RULE}` }
       }).catch(($, e, next) => next(e)) // a failure here leaves the engine's memory section as it was
     ```
  3. In the JSDoc at the top of the file, change `Three hooks:` to `Four hooks:` and add this bullet after the `prompt.compose` bullet:
     ` * - prompt.section memory: appends the memory rule to the engine's auto-memory section, so memory keeps`
     ` *   only durable guidance on how to work with the user.`
- **Acceptance criteria**:
  - [ ] All four `memory rule:` tests pass. Every other test still passes.
  - [ ] `MEMORY_RULE` is character for character the text in Conventions.
  - [ ] Only `hooks/register.tsx` changed.
- **Verify**: `claude plugin test .` → `172 pass`, `0 fail`; then `claude plugin validate .` → exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T1.
  - Touch the `prompt.compose`, `agent.spawn` or `ExitPlanMode` hooks.
  - Read `$.env` or compute the CLAUDE.md path.
  - Set `breakPromptCache`.

### T3: create the /prune skill

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/prune/SKILL.md` (create)
- **Instructions**:
  1. Create the file with exactly this content, between the `~~~~` fences (exclusive):

~~~~md
---
name: prune
description: Reviews this project's auto memory and proposes, memory by memory, to keep, trim, merge, promote to ~/.claude/CLAUDE.md, move to the repo's docs or delete. Applies only what the user accepts.
disable-model-invocation: true
argument-hint: "(no arguments)"
---

The user wants this project's auto memory cut down to what will matter in an unrelated future task. Review every memory, propose one action for each, wait for the user's answer, then apply only what they accepted. `$ARGUMENTS` is not used.

Talk to the user in the language they write in. Keep each memory and each doc in the language it is already written in.

## Rules

- **This project only.** The memory directory is the one the `# Memory` section of your system prompt names. Never read or write another project's memory directory.
- **Propose, then apply.** Change no file before the user answers, and then only the rows they accept.
- **What stays.** A memory stays only when it is guidance on how to work with the user in this project that will matter in an unrelated future task. Guidance that holds in every project belongs in `~/.claude/CLAUDE.md`. Facts about the project belong in the repo's docs. The rest goes.
- **No commits.** Leave repo edits uncommitted and list them at the end.
- **Nothing to prune.** If your system prompt has no `# Memory` section (auto memory is off), or the directory holds no memory file, say so in one line and stop.

## 1. Read

- List the memory directory. Read `MEMORY.md` and every other `*.md` file in it.
- Read `~/.claude/CLAUDE.md` if it exists. Note which of `README.md`, `AGENTS.md` and `CLAUDE.md` the repo root has.
- Note index problems: a `MEMORY.md` line that points to a missing file, a memory file with no line in `MEMORY.md`, and a `MEMORY.md` longer than 200 lines (only the first 200 load).

## 2. Classify

Give each memory exactly one action:

| Action | When | What you show |
| --- | --- | --- |
| keep | durable guidance for this project, short, with no dates, stories or file names | nothing |
| trim | durable guidance for this project, but with dates, stories, file names or more words than it needs | the new text |
| merge | it says what another memory says | which memory stays, and its merged text |
| promote | it holds in every project (how the user works anywhere) | the lines to add to `~/.claude/CLAUDE.md` |
| move | a fact about the project: a choice, a setting, a path, a value, a pointer to an outside resource | the repo file and the lines to add |
| delete | one-off state, finished work, history, or something the repo, git or `~/.claude/CLAUDE.md` already says | nothing |

- Before **move**, grep the repo for the fact. If the repo already says it, the action is delete.
- Before **promote**, check `~/.claude/CLAUDE.md`. If it already says it, the action is delete.
- **move** sends a rule that agents must follow to `AGENTS.md` (to `CLAUDE.md` when the repo has no `AGENTS.md`), and anything else to `README.md`.
- Each index problem from step 1 is a row too, with the action `fix index`.

## 3. Propose

Print one numbered table with the columns `#`, memory (its `name`), type, action and why (one line). Below the table, under each row's number, print the text its action needs (the last column of the table in step 2). End with:

`Reply all, a list of numbers (1,3,5), or changes (2: keep, 4: delete).`

Then wait for the answer.

## 4. Apply

Apply only the accepted rows, in this order:

1. **promote**: append the lines to `~/.claude/CLAUDE.md`, creating the file if it is missing. Then delete the memory file.
2. **move**: add the lines to the named repo file, in the section they fit or in a short new section at the end. Then delete the memory file.
3. **merge**: rewrite the memory that stays with the merged text, and delete the other one.
4. **trim**: rewrite the memory file with the new text. Keep its frontmatter as it is, except `description` when the text changes.
5. **delete**: delete the memory file.
6. **Index**: when any row was applied, rewrite `MEMORY.md` with one line per remaining memory (`- [Title](file.md) — hook`) and no line for a deleted file.

## 5. Report

Send one short message: how many memories were kept, trimmed, merged, promoted, moved and deleted; each file changed outside the memory directory (`~/.claude/CLAUDE.md`, repo docs); and that the repo edits are not committed.
~~~~

- **Acceptance criteria**:
  - [ ] `skills/prune/SKILL.md` exists, and its content is exactly the block above.
  - [ ] Its frontmatter has `name: prune`, `disable-model-invocation: true` and `argument-hint: "(no arguments)"`.
- **Verify**: `grep -c -e '^name: prune$' -e '^disable-model-invocation: true$' -e '^## 4. Apply$' skills/prune/SKILL.md && claude plugin validate .` → `3`, then exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Reword, translate or shorten the skill text.
  - Register the skill anywhere else: skills need no registration.

### T4: README and wiki cheat sheet

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/README.md` (modify)
- **Instructions**:
  1. In `README.md`, section `## Why`, replace the line
     `- **Light on context.** Always loaded: one ~245-token section and two agent descriptions. The plan-progress pane costs no model tokens. Every command loads only when you type it.`
     with these two lines:
     `- **Light on context.** Always loaded: one ~245-token section, a ~140-token rule added to Claude Code's memory section, and two agent descriptions. The plan-progress pane costs no model tokens. Every command loads only when you type it.`
     `- **Memory keeps only what lasts.** Claude Code's auto memory saves only guidance on how you work that will matter in an unrelated task. What holds in every project is proposed for \`~/.claude/CLAUDE.md\`, and project facts for the repo's docs. \`/prune\` cleans up what is already there.`
     (The `\`` above stands for a plain backtick in the file.)
  2. In `README.md`, in the `## Commands` table, insert this row between the `/principia` row and the `/learning` row:
     `| [\`/prune\`](https://github.com/neuton8/principia/wiki/Commands#prune) | Reviews this project's auto memory and proposes, memory by memory, to keep, trim, merge, promote to \`~/.claude/CLAUDE.md\`, move to the repo's docs or delete; applies only what you accept. |`
  3. In `docs/wiki/README.md`, in the `## Cheat sheet` table, add this row after the last row (`| \`/learning\` | Lists your learning workspaces ...`):
     `| \`/prune\` | Reviews this project's auto memory: one numbered table of proposals (keep, trim, merge, promote to \`~/.claude/CLAUDE.md\`, move to the repo's docs, delete, fix index), then applies only the rows you accept | memory files rewritten; repo edits left uncommitted |`
- **Acceptance criteria**:
  - [ ] `README.md` has the new "Memory keeps only what lasts" bullet, the reworded "Light on context" bullet and the `/prune` row between `/principia` and `/learning`.
  - [ ] `docs/wiki/README.md` has the `/prune` row as the last row of the cheat sheet.
- **Verify**: `grep -c -e 'Memory keeps only what lasts' -e '~140-token rule' -e 'wiki/Commands#prune' README.md && grep -c '^| `/prune` |' docs/wiki/README.md` → `3`, then `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other row or bullet.

### T5: wiki commands and concepts pages

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/concepts.md` (modify)
- **Instructions**:
  1. In `docs/wiki/commands.md`, in the contents list near the top, insert `- [/prune](#prune)` between `- [/learning](#learning)` and `- [Plugin maintenance](#plugin-maintenance)`.
  2. In `docs/wiki/commands.md`, insert the block below right before the line `## Plugin maintenance`. The `---` line that already sits above `## Plugin maintenance` then follows the new block; the block opens with `## /prune` and ends with its own `---` line and a blank line:

~~~~md
## /prune

Cuts this project's auto memory (`~/.claude/projects/<project>/memory/`) down to what will matter in an unrelated future task. Other projects' memories are never read.

```
/prune
```

- **Proposals first:** one numbered table, one row per memory, with its type, one action and a one-line reason, and below it the new text each action needs. Index problems in `MEMORY.md` (a line with no file, a file with no line, more than 200 lines) are rows too.
- **Actions:** `keep`, `trim` (drop dates, stories, file names, extra words), `merge` (two memories that say the same thing), `promote` (holds in every project: lines for `~/.claude/CLAUDE.md`), `move` (a project fact: lines for `README.md` or `AGENTS.md`), `delete` (one-off state, history, or something already written down), `fix index`.
- **Your answer:** `all`, a list (`1,3,5`) or changes (`2: keep`). Only the accepted rows are applied, and `MEMORY.md` is rewritten to match.
- **Ends with:** a count per action and the files changed outside the memory folder. Repo edits are left uncommitted.

The [memory rule](./concepts.md#memory-rule) keeps new memories in line; `/prune` cleans up the ones saved before it.

---

~~~~

     Check the result: `## /prune` comes right after the `/learning` section's closing `---`, and `## Plugin maintenance` follows the new `---`. If the file now has two `---` lines in a row, delete one.
  3. In `docs/wiki/concepts.md`, under `### Hooks`, replace
     `` `hooks/register.tsx` registers three orchestration hooks, and the plan-progress pane's hooks unless `progressPanel` is `off`: ``
     with
     `` `hooks/register.tsx` registers three orchestration hooks, the memory-rule hook, and the plan-progress pane's hooks unless `progressPanel` is `off`: ``
  4. In the same Hooks table, insert this row right after the row that starts `` | `tool.call` on `ExitPlanMode` | ``:
     `` | `prompt.section` on `memory` | Appends the memory rule (~140 tokens) to the end of Claude Code's auto-memory section. Nothing is added when auto memory is off. See [Memory rule](#memory-rule). | ``
  5. In `docs/wiki/concepts.md`, insert this section right before the line `## /verify severities`, followed by one blank line:

~~~~md
## Memory rule

A short rule that principia appends to Claude Code's own memory section, always on. It limits auto memory (`~/.claude/projects/<project>/memory/`) to guidance on how to work with the user that will matter in an unrelated future task.

- The `project` and `reference` memory types are not used.
- Guidance that holds in every project is proposed for `~/.claude/CLAUDE.md` and written only on your yes. Auto memory is per repository, while `~/.claude/CLAUDE.md` loads in every project and in the executors.
- Facts about the project (choices, settings, paths, values) are proposed for the repo's `README.md` or `AGENTS.md`.
- No dates, stories or file names in a memory. An existing memory is updated rather than a new one added.
- When you ask Claude to remember something, it routes it the same way and says why. If you still want it in memory, it saves it there.

With auto memory off (`autoMemoryEnabled: false`), the rule is not sent. The rule is cached with the system prompt: after `/reload-plugins` it reaches a new thread (`/clear`). [/prune](./commands.md#prune) cleans up memories saved before the rule.
~~~~

- **Acceptance criteria**:
  - [ ] `commands.md` has the contents entry and the `## /prune` section between `/learning` and `Plugin maintenance`, with no doubled `---`.
  - [ ] `concepts.md` has the reworded Hooks sentence, the `prompt.section` row and the `## Memory rule` section before `## /verify severities`.
- **Verify**: `grep -c -e '^- \[/prune\](#prune)$' -e '^## /prune$' docs/wiki/commands.md && grep -c -e '^## Memory rule$' -e 'Appends the memory rule (~140 tokens)' -e 'the memory-rule hook' docs/wiki/concepts.md && ! grep -Pzo '\n---\n\n---\n' docs/wiki/commands.md >/dev/null` → `2`, then `3`, then exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Change the existing `~245 tokens` wording or any other section.

### T6: manifests: version 0.9.0 and descriptions

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In `plugin.json`, set `"version": "0.9.0"` (was `"0.8.4"`).
  2. In `plugin.json`, append this sentence to the end of the `"description"` string, after `... Shift+Enter and settings.` and one space:
     `A memory rule appended to Claude Code's memory section keeps auto memory to durable guidance on how the user works (cross-project guidance goes to ~/.claude/CLAUDE.md, project facts to the repo's docs), and /prune reviews this project's memories.`
  3. In `plugin.json`, add `"memory"` as the last item of `"keywords"` (after `"menu"`).
  4. In `marketplace.json`, in the `principia` plugin entry, set `"version": "0.9.0"` (was `"0.8.4"`) and replace the description `"Opus orchestrates, Sonnet/Haiku execute. /learning, /grill, /constitution, /specify and /verify."` with `"Opus orchestrates, Sonnet/Haiku execute. /learning, /grill, /constitution, /specify, /verify and /prune; a lean auto-memory rule."`.
- **Acceptance criteria**:
  - [ ] Both manifests say `0.9.0`, and neither says `0.8.4`.
  - [ ] Both files are valid JSON with their key order unchanged.
- **Verify**: `grep -c '"version": "0.9.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && ! grep -q '0\.8\.4' .claude-plugin/*.json && python3 -c 'import json; [json.load(open(f)) for f in [".claude-plugin/plugin.json", ".claude-plugin/marketplace.json"]]' && claude plugin validate .` → `plugin.json:1` and `marketplace.json:1`, then exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Add a `userConfig` field.
  - Reformat the JSON.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T3, T4, T5, T6 | Re-run each task's Verify. For T1, exactly the two named tests fail (`170 pass`, `2 fail`) and no other test fails. `claude plugin validate .` exits 0. |
| 2 | T2 | Re-run T2's Verify: `172 pass`, `0 fail`, and validate exits 0. |

## Final verification

- `claude plugin test .` → `172 pass`, `0 fail`.
- `claude plugin validate .` → exit 0.
- `claude plugin test . 2>&1 | grep -c '(pass) memory rule:'` → `4`.
- `grep -c -e '^name: prune$' -e '^disable-model-invocation: true$' skills/prune/SKILL.md` → `2`.
- `grep -c '"version": "0.9.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → `1` in each.
- `grep -c 'wiki/Commands#prune' README.md` → `1`; `grep -c '^## /prune$' docs/wiki/commands.md` → `1`; `grep -c '^## Memory rule$' docs/wiki/concepts.md` → `1`.
- Manual (the user): run `/reload-plugins`, then `/clear`, then ask "quote the last lines of your # Memory section". The answer ends with `## Memory rule (principia)`, its opening sentence and its four bullets.
- Manual (the user, optional): run `/principia:prune` in this repo. It prints a numbered table for this project's memories, changes nothing before the answer, and applies only the accepted rows.

## Closing

1. Run the Final verification commands. Stop and report at the first one that fails.
2. Set `status: done` in this file.
3. Post the `## Commit` block for the user to run. Executors never commit.

## Commit

```bash
git add hooks/register.tsx tests/principia.test.ts skills/prune/SKILL.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  README.md docs/wiki/README.md docs/wiki/commands.md docs/wiki/concepts.md \
  docs/changes/memory-rule
git commit -F - <<'EOF'
feat(memory): a lean auto-memory rule and /prune (v0.9.0)

principia now appends a short rule to the end of Claude Code's own
memory section. Auto memory keeps only guidance on how to work with
the user that will matter in an unrelated future task: no project or
reference memories, no dates, stories or file names, and an existing
memory is updated rather than a new one added. Guidance that holds in
every project is proposed for ~/.claude/CLAUDE.md, and facts about
the project for the repo's README or AGENTS.md. When auto memory is
off, nothing is added.

/principia:prune reviews the current project's memories and proposes
keep, trim, merge, promote, move, delete or fix index for each one,
then applies only the rows the user accepts.
EOF
```
