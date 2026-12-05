# 01: How does the mod rename the session at each moment?

Status: decided: A, with C's fallback (2026-12-03)
The user took the recommendation: every session is named by the time the deck first shows it waiting.
Blocks: the task list (which hooks the new module registers), the tests

## Context

The session is renamed at three moments: the prompt `/principia:grill I-NN` (or `/grill docs/changes/<slug>/plan.md`), the pasted prompt `implement docs/changes/<slug>/plan.md`, and the moment a free-text `/grill` creates its card with `backlog.sh add`, in the middle of a turn. The model cannot rename a session; only the mod can. The engine offers two routes, and they differ in timing and in what they show:

- **Hook title**: a `classic.UserPromptSubmit` hook returns `sessionTitle` (`~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` lines 1331-1334, 1397). The engine applies it before the model reads the prompt, every time it differs from the current title, and updates the transcript `custom-title`, the live title, the terminal title and `~/.claude/sessions/<pid>.json` (binary 2.1.336, function at offset ~362991980, "Hook sessionTitle applied"). Silent: nothing is shown to the user or the model. It only exists at prompt submit (and SessionStart, which ignores it after `/clear`).
- **`$.command.run` of the built-in `/rename`** (`~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` 3150-3162): queued with priority "later", runs when the session is idle. Refused from any hook that holds the turn (`tool.call`, `prompt.submit`, `classic.UserPromptSubmit`, `classic.PostToolUse`); allowed from `turn.complete` (`~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` 4598-4609). The user sees `Session renamed to: <name>`; the model gets a hidden note `The user named this session "<name>"`.
- The card ID of moment 3 is visible to a `tool.call` hook on `{ tool: 'Bash' }`: `e.command` holds the command and `(await next(e)).result.stdout` the printed ID (`~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` 4071-4082, 13526-13620). `$.state` holds a value for the session (`~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` 3466-3472).
- The deck flags a session the moment it waits for an answer (I-17). For a `/grill` that is the end of its first turn, when it asks the first interview question.

## Options

### A: Hook title at submit; `/rename` at the end of the turn for moment 3

Moments 1 and 2: a `classic.UserPromptSubmit` hook matches the prompt and returns `{ sessionTitle }`. Moment 3: a `tool.call` hook on Bash sees `backlog.sh … add`, reads the new ID from stdout, and stores the title in `$.state`; a `turn.complete` hook (main loop only, `e.agentId === undefined`) takes it and calls `$.command.run({ command: 'rename', args: title })`.

- **Pros**: moments 1 and 2 are named before the model starts; a free-text grill is named exactly when it starts waiting for the user, which is when the deck flags it.
- **Cons**: two mechanisms; moment 3 shows one `Session renamed to:` line and gives the model a hidden note that says "The user named this session" (harmless, slightly untrue).
- **Cost**: M: three hooks (UserPromptSubmit, tool.call, turn.complete) and one state key.
- **Risk**: low-med: `/rename` is refused "past a Stop" (after an interrupt, until the user types), so an interrupted turn falls back to C's behaviour if the hook also returns the stored title at the next prompt.

### B: `/rename` everywhere, from `turn.complete`

Every moment stores its title in `$.state`; a `turn.complete` hook runs `/rename`.

- **Pros**: one mechanism; the same visible `Session renamed to:` line each time.
- **Cons**: the title lands only when the first turn ends. A grill's first turn runs the research agents (minutes); an execution often runs all its waves in one turn, so the exec title would appear when the work is already done. The model gets the hidden note at every moment.
- **Cost**: M: three hooks and one state key, same as A.
- **Risk**: med: fails the "from the first prompt" criterion for the execute window, the one that runs longest.

### C: Hook title only; moment 3 waits for the next prompt

Moments 1 and 2 as in A. Moment 3: the `tool.call` hook stores the title in `$.state`; the next `classic.UserPromptSubmit` (the user's answer to the first interview question) returns it as `sessionTitle`.

- **Pros**: one mechanism, fully silent; no `/rename` line, no note to the model; nothing is refused after an interrupt.
- **Cons**: a free-text grill stays unnamed while it waits for its first answer, which is exactly when the deck notifies you about it.
- **Cost**: S-M: two hooks and one state key.
- **Risk**: low.

## Comparison

| | A | B | C |
| --- | --- | --- | --- |
| Moments 1-2 named before the model starts | yes | no (end of first turn) | yes |
| Free-text grill named when it first waits for you | yes | yes | no (after your answer) |
| Visible noise | one line at moment 3 | one line at every moment | none |
| Cost | M | M | S-M |
| Risk | low-med | med | low |

## Recommendation

**A, with C's fallback**: the `UserPromptSubmit` hook also returns any title still stored in `$.state`, so a `/rename` refused after an interrupt still lands at the next prompt. It is the only option that names every session by the time the deck first shows it waiting. C would be my pick if the `Session renamed to:` line or the hidden note bothers you.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
