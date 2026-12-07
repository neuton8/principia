# Tree of Thought: how principia makes every skill and agent follow the change layout

**Mode**: inline

The layout being enforced (settled in the interview):

- Root: the git root; else the nearest parent folder (up to `$HOME`) holding `docs/changes/` or `docs/BACKLOG.md`; else ask once (`git init` here, use this folder without git, or another folder).
- Docs of a change: `docs/changes/<slug>/` holds only `plan.md`, `tree.md`, `red.md`, `stories.md` (until the plan is written), `decisions/`, `notes/`. No binary anywhere under `docs/changes/`.
- Prototypes: `prototypes/<slug>/` at the root. Text prototypes are committed; binaries are committed only through Git LFS, chosen once per repo (yes: `.gitattributes` lines; no: `.gitignore` lines).
- Closing, every mode: both folders move to `archive/YYYY-MM-DD-<slug>/`; plan links and the card's `#plan/` follow.
- Drop: list the files, ask once, delete both folders. Paused: stays at the top, interview in `notes/interview.md`.
- Existing folders are not moved and stay readable.

## Rubric

| Criterion | Weight |
| --- | --- |
| R1 One root rule shared by skills, scripts and hooks | 3 |
| R2 Fixed places; no binary under docs/changes/ | 3 |
| R3 LFS or .gitignore chosen once per repo | 3 |
| R4 Closing archives both trees in every mode | 3 |
| R7 Old layout untouched and still readable | 3 |
| R5 Drop: list, confirm, delete | 2 |
| R6 Paused change stays at the top | 1 |
| Risk (3 = lowest) | 2 |
| Cost (3 = smallest) | 2 |

## Branches

### Branch A: Rules in prose (conservative)

**Approach**: One shared layout section (a `LAYOUT.md` next to PLAN-FORMAT.md) states where each file goes; `SKILL.md`, `TREE.md`, `OPTIONS-FORMAT.md`, /laws and /definitions point to it instead of naming paths themselves. PLAN-FORMAT's Closing gains spelled-out shell lines (`mkdir -p`, two `git mv`, a `sed` on the plan's links) for classic mode too. The model writes the LFS or ignore lines by hand from a listed block. Only code that already computes a root changes: `backlog.sh`, `ids.sh` and the progress hook get the three-step rule.
**Steps**:
1. Write `skills/grill/LAYOUT.md` (places, LFS block, drop and pause rules).
2. Point grill SKILL.md, TREE.md, OPTIONS-FORMAT.md, constitution and specify SKILL.md at it.
3. Closing rows of PLAN-FORMAT for classic and SDD: archive both trees.
4. Three-step root in `backlog.sh` and `ids.sh` (each its own copy).
5. Root in `hooks/progress/index.tsx` and `hooks/title/index.ts`.
6. Wiki pages and README.
**Reuses**: the SDD Closing lines (PLAN-FORMAT.md:187, :193), `backlog.sh:57-60` root code.
**Risks**: prose drifts: today's `review/`, `lab/`, `interview.md` appeared although TREE.md names `prototypes/` (likelihood high, impact med; mitigation: none beyond review); LFS lines typed by hand diverge between repos (med/low); three copies of the root rule drift apart (med/med).
**Cost**: S, mostly text.
**Gives up**: any check; the layout holds only as long as the model reads the right paragraph.
**Best when**: the layout is expected to change again soon and code would be thrown away.

### Branch B: One script owns the layout

**Approach**: A new `skills/grill/changes.sh`, built like `backlog.sh` (one script, tested in bash), is the only code that knows the layout: `root`, `path <slug> plan|notes|decisions|prototype [name]`, `lfs status|on|off`, `check <slug>`, `archive <slug>`, `drop <slug> [--yes]`. Skills and plans call it instead of composing paths; `backlog.sh` and `ids.sh` take their root from it. The hooks port the same three-step root rule in TypeScript, tested against the same fixture folders. The orchestrator runs `changes.sh check <slug>` at every wave gate (beside red.md), so a misplaced render fails one wave later, not at the end.
**Steps**:
1. `changes.sh` with `root` and its no-git question text (the skill asks; the script exits 3 with the three choices).
2. `path`, `check` (allowed set at the top of a change folder; no binary under docs/changes/<slug>/; old-layout folders reported, never failed).
3. `lfs`: reads .gitattributes / .gitignore, writes one line per binary extension under `prototypes/`.
4. `archive` (both trees, same dated name, rewrites the plan's links) and `drop` (lists; deletes on `--yes`).
5. `backlog.sh` and `ids.sh` call `changes.sh root`; `ids.sh` keeps scanning old archives.
6. Progress and title hooks: same root rule in TS.
7. PLAN-FORMAT: Closing for classic and SDD calls `check` then `archive`; wave gate calls `check`; Commit names both archive paths.
8. SKILL.md, TREE.md, OPTIONS-FORMAT.md, constitution, specify, BOARD-OPS drop: call the script.
9. `tests/changes-script.test.sh`, hook tests, wiki, version.
**Reuses**: `backlog.sh` structure and lock pattern, `ids.sh` root code (`ids.sh:28-44`), `check-paths.sh` style, the progress hook's archive handling (`hooks/progress/index.tsx:142`).
**Risks**: a Bash render written to the wrong place is caught only at the next wave gate (med/low; mitigation: the plan's Files list gives the `prototypes/` path); two implementations of the root rule (bash, TS) drift (low/med; mitigation: shared fixtures); a new script to maintain (low/low).
**Cost**: M: one ~300-line script plus its tests and the callers.
**Gives up**: blocking a misplaced write at the moment it happens.
**Best when**: the layout should hold for every mode and lane without trusting prose, at a moderate cost.

### Branch C: Script plus guard (bold)

**Approach**: Branch B, plus a `tool.call` hook in principia's hook module that denies a Write, Edit or NotebookEdit to a wrong place and names the right one: a binary under `docs/changes/`, a file at the top of a change folder outside the allowed set, a prototype inside the docs. It runs for subagents too (`e.agentId`), so executors are held to it. To leave old layouts alone, it guards only change folders whose plan or notes carry `layout: 2`, which new changes get.
**Steps**:
1. to 9. As in Branch B.
10. `hooks/layout/index.ts`: the allowed-set and binary rules, `deny` with the correct path.
11. A `layout: 2` field written by /grill, /laws and /definitions into every new change.
12. Hook tests for allowed and denied writes, old folders untouched.
**Reuses**: everything of B; the `tool.call` / `deny` path used in `hooks/register.tsx:107`.
**Risks**: a false positive blocks real work in the middle of a wave (med/med; mitigation: the deny message names the right path); Bash writes (Blender, ffmpeg) bypass the guard anyway (high/low; mitigation: the wave-gate `check`); a new frontmatter field and a hook to keep in sync with the script (med/low).
**Cost**: L: B plus a hook, a marker field and its tests.
**Gives up**: simplicity; a second place that encodes the layout.
**Best when**: executors keep writing files in the wrong place even with B's wave-gate check.

## Scores

| Criterion (weight) | A | B | C |
| --- | --- | --- | --- |
| R1 One root (3) | 2 | 3 | 3 |
| R2 Fixed places (3) | 1 | 2 | 3 |
| R3 LFS choice (3) | 1 | 3 | 3 |
| R4 Closing both trees (3) | 2 | 3 | 3 |
| R7 Old layout (3) | 3 | 3 | 2 |
| R5 Drop (2) | 2 | 3 | 3 |
| R6 Paused (1) | 3 | 3 | 3 |
| Risk (2) | 1 | 2 | 1 |
| Cost (2) | 3 | 2 | 1 |
| **Weighted total** | **42** | **59** | **55** |

## Pruned

- None dominated: A keeps the best cost, C the best R2. A trails by 17 points and is kept only as the conservative reference.

## Choice

B, the user's pick (the recommended branch). C stays available as a later addition on top of B.

## Recommendation

B, because it meets every must-have (R1, R3, R4, R7 at 3) with one tested script and no risk of blocking work. B and C are a near-tie (55 vs 59, within 10%): the choice is how strict to be. C wins only if executors still misplace files after B's wave-gate check; it can be added later on top of B without redoing anything. A cheaper hybrid exists: B plus a hook that only *warns* (adds a note naming the right path after a misplaced Write) instead of denying, which catches mistakes at write time without blocking.
