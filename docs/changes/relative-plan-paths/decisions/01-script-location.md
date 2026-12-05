# 01: How does a plan name principia's own scripts without an absolute path?

Status: decided: A (2026-12-05)
The user took the recommendation: plans call `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/..."`, set by the hook from `$.plugin.root`.
Blocks: the gate and Closing rows of PLAN-FORMAT.md, the hooks/register.tsx task, the tests

## Context

Plans call two of principia's scripts: `backlog.sh` in wave 0 and the Closing, and `ids.sh` in SDD gates. They live in the plugin's folder, not in the project. Today `/grill` writes the absolute path it knows at grill time (`skills/grill/PLAN-FORMAT.md` lines 185, 253, 260: `<abs path of skills/ideas>/backlog.sh`). An installed plugin lives in a versioned cache folder (`~/.claude/plugins/installed_plugins.json`: `.../plugins/cache/principia/principia/0.24.0`; 15 version folders sit side by side). So that path holds the user's home folder, and a plan written at one version keeps calling that version's script after an upgrade. Nothing tells a fresh window where the plugin is today: `hooks/register.tsx` sets no variable and names no folder. The engine offers `$.plugin.root`, "the plugin's directory, absolute" (engine types `index.d.ts` 2360-2363), and `$.env.set`, which "sets the variable for this process and everything it starts after" (`index.d.ts` 3710-3713). Every Bash command of the session runs as a child of that process, executors included. The gate already says "If the script path does not exist, stop and ask; never skip the gate" (`PLAN-FORMAT.md` line 255).

## Options

### A: An environment variable set by the hook

At module load, `hooks/register.tsx` runs `$.env.set('PRINCIPIA_ROOT', $.plugin.root)`. Plans write:

```sh
bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-19
```

- **Pros**: no path in the plan; always the scripts of the version loaded now; one rule for every gate, Closing and `ids.sh` line; the same command works in the orchestrator and in an executor.
- **Cons**: one more variable in every Bash command of the session; the plan's command is longer.
- **Cost**: S: one call in register.tsx, one test, the wording in PLAN-FORMAT.md.
- **Risk**: low: when the variable is missing, `:?` stops the command with "principia is not loaded", and the gate's "stop and ask" rule applies.

### B: A placeholder the orchestrator fills in

Plans write `<principia>/skills/ideas/backlog.sh`. The orchestration section in `hooks/register.tsx` gains a line, built at prompt time: "`<principia>` in a plan is `<$.plugin.root>`." The orchestrator replaces it before running a command or writing an executor prompt.

- **Pros**: no change to the environment; the model sees the real path.
- **Cons**: it works only if the model substitutes every time; a verify command copied as written fails. It adds about 80 characters to the always-loaded section (its test caps it at 1700, `tests/principia.test.ts` line 100), and the home path goes into every session's prompt.
- **Cost**: S: one line in the section, the wording in PLAN-FORMAT.md.
- **Risk**: med: a missed substitution makes the gate fail, and an executor may "fix" it by guessing a path.

### C: The scripts on PATH

At module load the hook adds `<plugin root>/skills/ideas` and `<plugin root>/skills/specify` to `PATH`. Plans write `backlog.sh -b docs/BACKLOG.md start I-19` and `ids.sh check`.

- **Pros**: the shortest commands; no placeholder, no variable to spell.
- **Cons**: `backlog.sh` and `ids.sh` are generic names: a project script or another plugin with the same name shadows them, or is shadowed. It changes `PATH` for every command of the session, and the plan no longer says which script runs.
- **Cost**: S: one call in register.tsx, the wording in PLAN-FORMAT.md.
- **Risk**: med: a name clash silently runs the wrong script.

## Comparison

| | A | B | C |
| --- | --- | --- | --- |
| No home path in the plan | yes | yes | yes |
| Calls the loaded version's script | yes | yes | yes |
| Works without the model rewriting the command | yes | no | yes |
| Says which script runs | yes | yes | no |
| Adds to the always-loaded prompt | no | ~80 chars | no |
| Cost | S | S | S |
| Risk | low | med | med |

## Recommendation

**A**, because the plan's command runs as written in every window and every executor, with no home path and always the loaded version's script, and a missing variable fails loudly at the gate. B would win only if the engine could not set environment variables for Bash commands.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
