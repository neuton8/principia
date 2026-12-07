---
status: done
slug: change-layout
created: 2026-12-07
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
card: I-26
---

# Plan: Give every file of a change a fixed place

## Context

`/grill` and plan execution leave a mess in the user's projects. Finished changes stay at the top of `docs/changes/` next to open ones, because only SDD mode archives: principia holds 24 done folders there, another project 5. Without git, the root is whatever folder Claude started in, so a project folder and one of its subfolders each grew a `docs/changes/`. Change folders also collect files no format names (`interview.md`, `review/`, `lab/`, `before/`, scripts), and one project's archive holds 55 MB of committed binaries. This plan gives every file one default place: docs in `docs/changes/<slug>/`, prototypes in `prototypes/<slug>/`, binaries committed only through Git LFS, both trees archived at Closing in every mode, and one root rule. One new script, `skills/grill/changes.sh`, owns that layout, and the skills, plans and hooks call it. Existing folders stay as they are.

## Review

### Assumptions

- A1 [high]: `changes.sh lfs on` also runs `git lfs install --local` in the repo, which adds Git LFS's `pre-push` hook to the repo's hooks folder, because without that hook a push leaves the LFS files behind. When the install fails, for example because a `pre-push` hook already exists (principia's own `.githooks/`), `lfs on` prints a warning and still writes the lines. Tasks: T12. Instead: write only the `.gitattributes` lines and rely on a global `git lfs install`.
- A2: Scripts and hooks never ask the user. When no root is found, `backlog.sh`, `ids.sh` and the hooks fall back to the current folder as they do today; only the skills ask the three-choice question. Tasks: T5, T13. Instead: the scripts exit 3 too.
- A3: The `$HOME` bound: the marker walk stops after checking `$HOME` or `/`, whichever comes first, so a folder outside `$HOME` is searched up to `/`. Tasks: T4, T5. Instead: search only the start folder when it is outside `$HOME`.
- A4: `check` finds binaries by content (`grep -I`), while the LFS and ignore lines go by the user's extension list, in lower case only. Tasks: T4, T12. Instead: extensions for both.
- A5: `archive` rewrites the links in every text file of the archived docs folder (`plan.md`, `tree.md`, `decisions/`, `notes/`), not only in `plan.md`. Tasks: T12. Instead: `plan.md` only.
- A6: `lfs on` or `lfs off` when the other choice is already recorded exits 1 and changes nothing; switching is a hand edit. Tasks: T12. Instead: switch automatically.
- A7: The LFS question is asked by /grill when it saves the first binary Tree of Thought prototype, or writes a plan whose task Files name a binary under `prototypes/`; and by the orchestrator at a wave gate when a binary appears there while the status is `unset`. Tasks: T6, T7. Instead: only at plan time.
- A8: Exit codes of `changes.sh`: 0 done, 1 refused (reason on stdout), 2 usage, 3 no root or no git, 4 git-lfs missing, 99 a stub not yet written. Tasks: T1, T4, T12.
- A9: This plan's own Closing archives its folder with the new script, so principia's first archived classic change is this one. Tasks: none (Closing).
- A10: The version goes from 0.27.0 to 0.28.0 in both manifests. Tasks: T11. Instead: 0.27.1.
- A11: The wiki is updated: the Concepts layout block, the Commands and Pipelines texts (classic mode now archives), and the Troubleshooting rows. Tasks: T10.

### Files touched

- `skills/grill/`: changes.sh (new), SKILL.md, TREE.md, OPTIONS-FORMAT.md, PLAN-FORMAT.md, SDD.md. The script that owns the layout, and the texts that call it.
- `skills/constitution/`, `skills/specify/`: SKILL.md each, and `skills/specify/ids.sh`. The root rule, and archiving through the script.
- `skills/ideas/`: backlog.sh, BOARD-OPS.md, SKILL.md. The root rule, and dropping a change.
- `hooks/`: root.ts (new), progress/index.tsx, title/index.ts. The same root rule in TypeScript (A2).
- `tests/`: changes-script.test.sh (new), plan-format.test.sh (new), progress-hooks.test.tsx, title-hooks.test.ts.
- `docs/wiki/`: concepts.md, commands.md, pipelines.md, troubleshooting.md (A11).
- `.claude-plugin/`: plugin.json, marketplace.json (A10).
- `docs/BACKLOG.md`: I-26 moves to Done.

### Risks

- The rename cards I-21 to I-25 are being grilled in other windows and will edit the same skill files; I-23 may rename `docs/BACKLOG.md`, one of the two root markers. Mitigation: the wave-0 start gate and the backlog's touches arrows; whichever plan runs second re-reads the marker and the script path.
- The root rule exists twice, in bash and in TypeScript, and the two can drift apart. Mitigation: T1 and T3 test the same folder shapes with the same expected roots.
- Riskiest task: T12 (lfs, archive, drop), because it moves and deletes user files, and a dropped change's untracked files cannot be recovered. Mitigation: `drop` deletes only with `--yes`, after the skill has shown the list and the user said yes.

## User stories

Script under test: `skills/grill/changes.sh` (Branch B of tree.md). Fixtures are temp folders built by the test; `$HOME` is set to a temp folder per case.

### S1: One root rule everywhere

Given a project folder with or without git, when any principia skill, script or hook looks for the project root from a folder inside it, then it gets the git root; else the nearest parent folder (searching no higher than `$HOME`) that holds `docs/changes/` or `docs/BACKLOG.md`; else no root, and the caller asks the user once (`git init` here, use this folder without git, or another folder) and writes nothing before the answer.

Validation: `tests/changes-script.test.sh` (S1 cases on `changes.sh root`), and the progress and title hook tests run the same folder shapes and expect the same roots.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| git root from a subfolder | git repo `R`; run from `R/a/b` | prints `R`, exit 0 | analytic | exact |
| git wins over a marker above | no-git `P` with `P/docs/changes/`, git repo `P/R`; run from `P/R/x` | prints `P/R` | analytic | exact |
| marker docs/changes, no git | `P/docs/changes/`; run from `P/sub/deeper` | prints `P` | analytic | exact |
| marker docs/BACKLOG.md, no git | `P/docs/BACKLOG.md`; run from `P/x` | prints `P` | analytic | exact |
| nearest marker wins | `P/docs/changes/` and `P/Q/docs/changes/`; run from `P/Q/r` | prints `P/Q` | analytic | exact |
| no marker, no git | empty `$HOME/w/x`; run from it | exit 3, the three choices on stdout, no file or folder created | property | exact |
| never above `$HOME` | marker at `/tmp/t/docs/changes`, `HOME=/tmp/t/h`; run from `/tmp/t/h/x` | exit 3 | analytic | exact |
| hook agrees with the script | each folder shape above, session cwd = the run folder | progress hook lists `<printed root>/docs/changes` | property | exact |

### S2: Every file of a change has one fixed place

Given a change `s`, when a skill asks `changes.sh path` for a place, or the orchestrator runs `changes.sh check s` at a wave gate or at Closing, then docs go to `docs/changes/s/` (top level only `plan.md`, `tree.md`, `red.md`, `stories.md`, `decisions/`, `notes/`), prototypes go to `prototypes/s/`, and `check` fails naming each misplaced file with the place it belongs.

Validation: `tests/changes-script.test.sh` (S2 cases).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| path of a prototype | `path s prototype a.html` | `prototypes/s/a.html` | analytic | exact |
| path of a note | `path s notes handoff.md` | `docs/changes/s/notes/handoff.md` | analytic | exact |
| path of the plan | `path s plan` | `docs/changes/s/plan.md` | analytic | exact |
| clean folder | `plan.md`, `tree.md`, `red.md`, `decisions/01-x.md`, `notes/interview.md` | exit 0, no output | analytic | exact |
| loose file at the top | clean folder + `interview.md` | exit 1; line `docs/changes/s/interview.md -> docs/changes/s/notes/interview.md` | analytic | exact |
| binary in the docs | clean folder + `review/shot.png` (PNG bytes) | exit 1; line `docs/changes/s/review/shot.png -> prototypes/s/review/shot.png` | analytic | exact |
| binary inside notes | clean folder + `notes/frame.png` (PNG bytes) | exit 1; line `docs/changes/s/notes/frame.png -> prototypes/s/notes/frame.png` | analytic | exact |
| text prototype in the docs | clean folder + `prototypes/a.html` | exit 1; line `docs/changes/s/prototypes/a.html -> prototypes/s/a.html` | analytic | exact |
| proposal folders | `constitution-amend` with `proposal/AGENTS.md` and `mapping.md` | exit 0 | analytic | exact |
| paused interview, no plan yet | only `decisions/01-x.md` and `notes/interview.md` | exit 0 | analytic | exact |

### S3: Binary prototypes reach git only through LFS, chosen once per repo

Given a git repo, when the first binary prototype is about to be saved and the skill asks "Turn on Git LFS for prototypes in this repo?", then a yes writes `.gitattributes` lines and a no writes `.gitignore` lines, one per binary extension, scoped to `prototypes/`; the question is not asked again because the lines record the answer; text prototypes match neither.

Binary extensions (user's choice): images `png jpg jpeg gif webp bmp tif tiff psd exr hdr`; video `mp4 mov webm mkv avi`; audio `wav mp3 ogg flac`; 3D `glb fbx blend obj stl 3mf usdz`; other `pdf zip 7z tar gz`. Everything else under `prototypes/` is text.

Validation: `tests/changes-script.test.sh` (S3 cases on `changes.sh lfs`); `manual: in a scratch git repo, ask /grill for a Tree of Thought with an image prototype; it asks the LFS question once, and a second image does not ask again`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| fresh repo | `lfs status` | `unset` | analytic | exact |
| yes | `lfs on`, git-lfs on PATH | `git check-attr filter prototypes/s/x.mp4` ends in `lfs`; `lfs status` prints `lfs` | user | exact |
| png too | after `lfs on` | `git check-attr filter prototypes/s/a.png` ends in `lfs` | user | exact |
| no | `lfs off` | `git check-ignore -q prototypes/s/x.mp4` exits 0; `lfs status` prints `ignored` | user | exact |
| text untouched | after `lfs on`, and after `lfs off` | `prototypes/s/a.html`: filter `unspecified`, not ignored | user | exact |
| outside prototypes untouched | after `lfs on` | `git check-attr filter art/a.png` ends in `unspecified` | analytic | exact |
| idempotent | `lfs on` twice | `.gitattributes` byte-identical after the second run | property | exact |
| git-lfs missing | `lfs on` with a PATH lacking git-lfs | exit 4, `.gitattributes` unchanged | analytic | exact |
| no git | `lfs on` in a folder without git | exit 3, nothing written | analytic | exact |

### S4: Closing archives both trees, in every mode

Given an open change `s` whose plan links to its docs and prototypes, when Closing runs `changes.sh archive s --date 2026-12-07` (classic or SDD), then `docs/changes/s/` becomes `docs/changes/archive/2026-12-07-s/`, `prototypes/s/` becomes `prototypes/archive/2026-12-07-s/`, the plan's links point to the new paths, and the top of both trees no longer lists `s`.

Validation: `tests/changes-script.test.sh` (S4 cases); `tests/plan-format.test.sh` greps the classic and SDD Closing rows of PLAN-FORMAT.md for the `archive` call.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| both trees move | `docs/changes/s/{plan.md,tree.md}`, `prototypes/s/a.png` | `docs/changes/archive/2026-12-07-s/plan.md` and `prototypes/archive/2026-12-07-s/a.png` exist; `docs/changes/s` and `prototypes/s` do not | analytic | exact |
| links rewritten | plan line `see prototypes/s/a.png and docs/changes/s/tree.md` | becomes `see prototypes/archive/2026-12-07-s/a.png and docs/changes/archive/2026-12-07-s/tree.md` | analytic | exact |
| no prototypes | only `docs/changes/s/` | docs archived; no `prototypes/` folder created | analytic | exact |
| ignored binaries move too | `prototypes/s/x.mp4` ignored by `lfs off` | `prototypes/archive/2026-12-07-s/x.mp4` exists | analytic | exact |
| target exists | `docs/changes/archive/2026-12-07-s/` already there | exit 1, nothing moved | analytic | exact |
| other changes untouched | a second open change `t` | file list and checksums of `docs/changes/t` unchanged | property | exact |
| classic Closing | PLAN-FORMAT.md "Sections by mode and lane", classic Closing cell | contains `changes.sh" archive` | analytic | exact |

### S5: A dropped change is deleted after one confirmation

Given an open change `s`, when the user drops its card or says "drop this change", then the skill lists every file of `docs/changes/s/` and `prototypes/s/`, asks once, and on yes deletes both folders; the board keeps the card in Dropped with its reason.

Validation: `tests/changes-script.test.sh` (S5 cases); `manual: /propositions drop I-NN <reason> on a card with a plan folder lists the files, asks, and deletes them on yes`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| list only | `drop s` | prints every file path of both folders, exit 0, nothing deleted | analytic | exact |
| delete | `drop s --yes` | `docs/changes/s` and `prototypes/s` gone; other changes unchanged | user | exact |
| unknown slug | `drop nope` | exit 1, nothing deleted | analytic | exact |

### S6: A paused change stays at the top

Given a /grill interview the user pauses before the plan exists, when the interview stops, then `docs/changes/s/notes/interview.md` holds the settled decisions and the open items, the folder stays at the top of `docs/changes/`, and `changes.sh check s` passes.

Validation: S2 case "paused interview, no plan yet"; `manual: pause a /grill interview; notes/interview.md exists and no file is loose at the top`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| pause | user says "pause" during /grill | `docs/changes/s/notes/interview.md` written; nothing archived | user | exact |

### S7: The old layout is left alone and still read

Given projects with folders in the old layout (done plans at the top, `prototypes/`, `review/`, `lab/` inside change folders, archives under `docs/changes/archive/` only), when the new release runs, then nothing moves them, and every reader still finds what it found before.

Validation: the existing suite (`claude plugin test .` and `tests/*.test.sh`) passes unchanged, plus the S7 cases in `tests/changes-script.test.sh` and `tests/progress-hooks.test.tsx`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| IDs in old archives | `docs/changes/archive/2026-11-01-x/plan.md` citing `R-ACF-09` | `ids.sh take R-ACF 1` returns `R-ACF-10` | analytic | exact |
| old open change | approved plan in `docs/changes/old/` with `prototypes/a.png` inside | progress hook shows it as the active plan | analytic | exact |
| no sweep | a done plan at the top of `docs/changes/` | after `archive s` of another change, still at the top | property | exact |
| overlap | old-layout approved plans | `backlog.sh overlap` output unchanged | property | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What is the mess | Finished changes mixed with open ones, and whole working sets left behind | The user's answer after seeing the counts per project | |
| 2 | What a finished change keeps | Everything, organized; nothing deleted except a dropped change | "sometimes is good mantain images, videos of what we prototyped" | |
| 3 | Where each file goes | Docs in `docs/changes/<slug>/` (`plan.md`, `tree.md`, `red.md`, `stories.md`, `decisions/`, `notes/`); prototypes in `prototypes/<slug>/` | "All docs in one location, prototypes on other" | |
| 4 | Commit prototypes | Yes by default; text prototypes always | Committing is what keeps them from being lost | |
| 5 | Binaries without LFS | Never in plain git: one question per repo, yes writes `.gitattributes` LFS lines, no writes `.gitignore` lines | "git was not made for that purpose" | |
| 6 | Root without git | Git root; else the nearest parent up to `$HOME` with `docs/changes/` or `docs/BACKLOG.md`; else ask once | Stops stray `docs/changes` in subfolders | |
| 7 | Archive of prototypes | Mirrors the docs: `prototypes/archive/YYYY-MM-DD-<slug>/`, moved in the same step | One name for a change in both trees | |
| 8 | Paused and dropped changes | Paused stays at the top with `notes/interview.md`; dropped is deleted after one confirmation | The board's Dropped line is the record | |
| 9 | Existing folders | Left as they are; new changes follow the layout | User's choice: no migration | |
| 10 | Approach | Branch B: one script, `skills/grill/changes.sh`, owns the layout (59 against 55 for B plus a blocking hook, 42 for prose) | Meets every must-have without blocking work; the hook can come later | `tree.md` |
| 11 | Binary extensions | `png jpg jpeg gif webp bmp tif tiff psd exr hdr mp4 mov webm mkv avi wav mp3 ogg flac glb fbx blend obj stl 3mf usdz pdf zip 7z tar gz` | What the user's projects produce | |

## Out of scope

- Moving or tidying any existing folder, because the user chose to keep what exists; old layouts stay as they are.
- Rewriting git history (`git lfs migrate import`) to shrink repos that already hold binaries, because it rewrites every commit.
- Merging nested roots or boards (a project inside another project's folder), because two boards risk I-ID collisions.
- A hook that blocks misplaced writes (Branch C), because B's wave-gate check comes first; it can be added on top of B later.
- A resume command for paused interviews: only the place of `notes/interview.md` is defined.
- Renaming `docs/changes` or any vocabulary, because I-21 to I-25 do the renames.
- Code prototypes in `.claude/worktrees/tot-<slug>-<letter>` and the /lectures workspace, which stay where they are.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- **The layout.** For a change named `<slug>` (dash-case, `^[a-z0-9][a-z0-9-]*$`):

  | What | Where |
  | --- | --- |
  | The plan, Tree of Thought, red record, stories while grilling | `docs/changes/<slug>/plan.md`, `tree.md`, `red.md`, `stories.md` |
  | Option files | `docs/changes/<slug>/decisions/NN-<topic>.md` |
  | Working files: interview notes, hand-offs, check scripts, hashes, before/after copies of text | `docs/changes/<slug>/notes/` |
  | /laws and /definitions proposals (only in `constitution-*` and `specify-adopt` folders) | `docs/changes/<slug>/proposal/`, `mapping.md` |
  | Every prototype, mockup, render, image, video, model, and any binary | `prototypes/<slug>/` (sub-folders allowed) |
  | A closed change | `docs/changes/archive/YYYY-MM-DD-<slug>/` and `prototypes/archive/YYYY-MM-DD-<slug>/` |

  No other file or folder sits at the top of `docs/changes/<slug>/`, and no binary sits anywhere under `docs/changes/`.
- **The root rule.** From a start folder: (1) the git top level (`git rev-parse --show-toplevel`), when there is one; (2) otherwise the nearest folder, starting with the start folder and going up, that holds a `docs/changes/` folder or a `docs/BACKLOG.md` file; the walk stops after checking `$HOME` or `/`, whichever comes first; (3) otherwise no root. Skills then ask the user once: `git init` in the start folder (recommended), use the start folder without git, or name another folder. Scripts other than `changes.sh`, and the hooks, use the current folder instead.
- **The script.** `skills/grill/changes.sh`, called as `bash <path>/changes.sh [-r <root>] <command> [args]`. Without `-r` it finds the root with the root rule. Paths it prints are relative to the root, except `root`.

  | Command | Does | Exit |
  | --- | --- | --- |
  | `root` | prints the absolute root | 0; 3 with the lines `changes.sh: no project root from <start>` and `choices: git init <start> \| use <start> without git \| another folder` on stdout |
  | `path <slug> <kind> [name]` | prints the place: `plan`, `tree`, `red`, `stories` → `docs/changes/<slug>/<kind>.md`; `decisions`, `notes` → `docs/changes/<slug>/<kind>/[name]`; `prototype` → `prototypes/<slug>/[name]` | 0; 2 bad slug or kind |
  | `check <slug>` | one line `<from> -> <to>` per misplaced file, sorted by `<from>` | 0 clean (no output); 1 misplaced; 1 `no such change: <slug>` |
  | `lfs status` | prints `unset`, `lfs`, `ignored` or `no-git` | 0 |
  | `lfs on` / `lfs off` | writes the LFS lines to `.gitattributes` / the ignore lines to `.gitignore` | 0; 1 the other choice is recorded; 3 no git; 4 (on) git-lfs missing |
  | `archive <slug> [--date YYYY-MM-DD]` | moves `docs/changes/<slug>` and, when present, `prototypes/<slug>` to their `archive/<date>-<slug>`; rewrites links; prints the new paths | 0; 1 target exists or no `docs/changes/<slug>` |
  | `drop <slug> [--yes]` | prints every file of both folders, sorted; with `--yes` deletes both | 0; 1 neither folder exists |

  Every command but `root` exits 3 (with the `root` lines) when there is no root.
- **Binary extensions** (the LFS and ignore lines, one per extension, lower case): `png jpg jpeg gif webp bmp tif tiff psd exr hdr mp4 mov webm mkv avi wav mp3 ogg flac glb fbx blend obj stl 3mf usdz pdf zip 7z tar gz`. An LFS line reads `prototypes/**/*.<ext> filter=lfs diff=lfs merge=lfs -text`; an ignore line reads `prototypes/**/*.<ext>`.
- **Calling it.** From grill text: `bash <this skill's base directory>/changes.sh`. From another skill: `bash <this skill's base directory>/../grill/changes.sh`. In a plan: `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh`.
- Bash scripts follow `skills/ideas/backlog.sh`: a header comment with the usage and exit codes, `set -u`, `export LC_ALL=C`. Skill text follows its surrounding style: short imperative sentences, no history wording ("was", "now", "new").
- Tests: `claude plugin test .` runs the TypeScript suite; `bash tests/<name>.test.sh` runs one bash test; `claude plugin validate .` checks the manifests and the skills' frontmatter.
- Executors never commit.
- Backlog: let `<backlog>` be `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/ideas/backlog.sh -b docs/BACKLOG.md`. (a) Before each wave, read the `#plan/` of every other card carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list. (b) A failing build or test in a file outside this plan's Files is not fixed: run `<backlog> ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `<backlog> link I-26 touches <other> <file>`.

## Tasks

### T1: Write the changes.sh tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/changes-script.test.sh` (create)
  - `skills/grill/changes.sh` (create: the stub)
  - `tests/backlog-script.test.sh` (read: the ok/bad/fresh style to copy)
  - `skills/specify/ids.sh` (read: how `take` is called)
- **Instructions**:
  1. Create the stub `skills/grill/changes.sh`: `#!/usr/bin/env bash`, a header comment holding the command table of Conventions (The script) as usage lines and the exit codes `0 done; 1 refused; 2 usage; 3 no root or no git; 4 git-lfs missing`, `set -u`, then `echo "changes.sh: not implemented" >&2` and `exit 99`.
  2. Create `tests/changes-script.test.sh` in the style of `tests/backlog-script.test.sh`: header `# I-26 S1-S5, S7: changes.sh finds the root, places, checks, archives and drops a change's files.`, `set -u`, `export LC_ALL=C`, `ROOT` the repo, `CH="$ROOT/skills/grill/changes.sh"`, `ok`/`bad` with the `pass`/`fail` counters, a cleanup trap for temp dirs, and at the end `echo "$pass pass, $fail fail"` and `[ "$fail" -eq 0 ] || exit 1`. Name each check `<story> <case name>` with the case names of the plan's User stories (for example `ok S2 loose file at the top`).
  3. Each case gets its own `T="$(mktemp -d)"`, `T="$(cd "$T" && pwd -P)"`, sets `HOME="$T/h"` (created) and `GIT_CEILING_DIRECTORIES="$T"` for its commands, and runs the script as `(cd "<run folder>" && HOME="$T/h" GIT_CEILING_DIRECTORIES="$T" bash "$CH" <args>)`, capturing stdout and the exit code. A git fixture is `git init -q <dir>`. A PNG file is `printf '\x89PNG\r\n\x1a\n\0\0\0\rIHDR' > <file>`. A text file holds one line of text.
  4. S1 cases (command `root`), expected path written as `$(cd <dir> && pwd -P)`:
     - git root from a subfolder: `git init` `$T/h/R`, run from `$T/h/R/a/b` → stdout `$T/h/R`, exit 0.
     - git wins over a marker above: `$T/h/P/docs/changes/`, `git init` `$T/h/P/R`, run from `$T/h/P/R/x` → `$T/h/P/R`.
     - marker docs/changes, no git: `$T/h/P/docs/changes/`, run from `$T/h/P/sub/deeper` → `$T/h/P`.
     - marker docs/BACKLOG.md, no git: `$T/h/P/docs/BACKLOG.md`, run from `$T/h/P/x` → `$T/h/P`.
     - nearest marker wins: `$T/h/P/docs/changes/` and `$T/h/P/Q/docs/changes/`, run from `$T/h/P/Q/r` → `$T/h/P/Q`.
     - no marker, no git: run from `$T/h/w/x` → exit 3; stdout contains `git init`, `without git` and `another folder`; `find "$T" | sort` is the same before and after.
     - never above $HOME: `$T/docs/changes/`, `HOME=$T/h`, run from `$T/h/x` → exit 3.
  5. S2 cases, in a git fixture `G="$T/h/G"`, run from `G`. The clean folder is `docs/changes/s/` with text files `plan.md`, `tree.md`, `red.md`, `decisions/01-x.md`, `notes/interview.md`:
     - path of a prototype: `path s prototype a.html` → `prototypes/s/a.html`.
     - path of a note: `path s notes handoff.md` → `docs/changes/s/notes/handoff.md`.
     - path of the plan: `path s plan` → `docs/changes/s/plan.md`.
     - clean folder: `check s` → exit 0, empty stdout.
     - loose file at the top: clean folder plus text `docs/changes/s/interview.md` → exit 1, stdout exactly `docs/changes/s/interview.md -> docs/changes/s/notes/interview.md`.
     - binary in the docs: clean folder plus PNG `docs/changes/s/review/shot.png` → exit 1, stdout exactly `docs/changes/s/review/shot.png -> prototypes/s/review/shot.png`.
     - binary inside notes: clean folder plus PNG `docs/changes/s/notes/frame.png` → exit 1, stdout exactly `docs/changes/s/notes/frame.png -> prototypes/s/notes/frame.png`.
     - text prototype in the docs: clean folder plus `docs/changes/s/prototypes/a.html` → exit 1, stdout exactly `docs/changes/s/prototypes/a.html -> prototypes/s/a.html`.
     - proposal folders: `docs/changes/constitution-amend/proposal/AGENTS.md` and `docs/changes/constitution-amend/mapping.md` → `check constitution-amend` exit 0.
     - paused interview, no plan yet: only `docs/changes/s/decisions/01-x.md` and `docs/changes/s/notes/interview.md` → `check s` exit 0.
  6. S3 cases, each in a fresh git fixture `G`, run from `G`. When `git lfs version` fails on the test machine, print `skip S3 <case>: git-lfs not installed` for the cases that run `lfs on` and count them as neither pass nor fail.
     - fresh repo: `lfs status` → `unset`.
     - yes: `lfs on` exit 0; `git -C "$G" check-attr filter prototypes/s/x.mp4` ends in `lfs`; `lfs status` → `lfs`.
     - png too: after `lfs on`, `git -C "$G" check-attr filter prototypes/s/a.png` ends in `lfs`.
     - no: `lfs off` exit 0; `git -C "$G" check-ignore -q prototypes/s/x.mp4` exits 0; `lfs status` → `ignored`.
     - text untouched: after `lfs on`, `check-attr filter prototypes/s/a.html` ends in `unspecified`; in another fixture after `lfs off`, `check-ignore -q prototypes/s/a.html` exits 1.
     - outside prototypes untouched: after `lfs on`, `check-attr filter art/a.png` ends in `unspecified`.
     - idempotent: `lfs on` twice; `.gitattributes` after the second run is byte-identical (`cmp`) to a copy taken after the first.
     - git-lfs missing: make `$T/bin` holding a symlink to every command the script may use (`bash git sed awk grep find sort mkdir mv rm cat cp cmp date dirname basename printf tr head tail wc env`, located with `command -v`) and none to `git-lfs`; if `PATH="$T/bin" git lfs version` still succeeds, print `skip`; otherwise `PATH="$T/bin" bash "$CH" lfs on` → exit 4, and `.gitattributes` does not exist.
     - no git: a folder `$T/h/P` with `docs/changes/` and no git → `lfs on` exit 3, `$T/h/P/.gitattributes` does not exist.
  7. S4 cases, in a git fixture `G`, run from `G`, command `archive s --date 2026-12-07`:
     - both trees move: `docs/changes/s/plan.md`, `docs/changes/s/tree.md`, PNG `prototypes/s/a.png` → exit 0; `docs/changes/archive/2026-12-07-s/plan.md` and `prototypes/archive/2026-12-07-s/a.png` exist; `docs/changes/s` and `prototypes/s` do not.
     - links rewritten: `plan.md` holds the line `see prototypes/s/a.png and docs/changes/s/tree.md` → the archived `plan.md` holds `see prototypes/archive/2026-12-07-s/a.png and docs/changes/archive/2026-12-07-s/tree.md`.
     - no prototypes: only `docs/changes/s/plan.md` → docs archived; `prototypes` does not exist.
     - ignored binaries move too: `lfs off`, then PNG-content `prototypes/s/x.mp4` → `prototypes/archive/2026-12-07-s/x.mp4` exists.
     - target exists: `docs/changes/archive/2026-12-07-s/` already made → exit 1; `docs/changes/s/plan.md` still exists.
     - other changes untouched: a second change `docs/changes/t/plan.md` and `prototypes/t/b.txt` → the output of `find docs/changes/t prototypes/t -type f | sort | xargs sha256sum` is the same before and after.
  8. S5 cases, in a git fixture `G` with `docs/changes/s/plan.md`, PNG `prototypes/s/a.png` and a second change `docs/changes/t/plan.md`:
     - list only: `drop s` → exit 0; stdout exactly the two lines `docs/changes/s/plan.md` and `prototypes/s/a.png`; both files still exist.
     - delete: `drop s --yes` → `docs/changes/s` and `prototypes/s` do not exist; `docs/changes/t/plan.md` exists.
     - unknown slug: `drop nope` → exit 1.
  9. S7 cases:
     - IDs in old archives: git fixture `G` with `docs/changes/archive/2026-11-01-x/plan.md` holding the line `- **R-ACF-09** THE SYSTEM SHALL return 0.`; from `G`, `bash "$ROOT/skills/specify/ids.sh" take R-ACF 1` → `R-ACF-10`.
     - no sweep: `docs/changes/old/plan.md` (`status: done`) and `docs/changes/s/plan.md` → after `archive s --date 2026-12-07`, `docs/changes/old/plan.md` still exists.
  10. Run it.
- **Acceptance criteria**:
  - [ ] `bash tests/changes-script.test.sh` exits 1
  - [ ] It prints `ok S7 IDs in old archives` (`ids.sh` already does this: a regression guard)
  - [ ] Every other case prints `FAIL` with the stub's exit 99 in its message, or `skip` as step 6 allows
- **Verify**: `bash tests/changes-script.test.sh` → exit 1; ok S7 IDs in old archives; FAIL on every S1–S5 case and S7 no sweep (the valid red: `changes.sh` is a stub)
- **Don't**:
  - Edit files not listed under Files.
  - Write any of `changes.sh`'s behaviour beyond the stub.
  - Change a case's input or expected value.

### T2: Write the plan-format test (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/plan-format.test.sh` (create)
  - `skills/grill/PLAN-FORMAT.md` (read)
- **Instructions**:
  1. Create `tests/plan-format.test.sh` with the same skeleton as the other bash tests (`set -u`, `ROOT`, `ok`/`bad`, the summary line, `exit 1` on any fail). Header: `# I-26 S4: Closing archives both trees in classic and SDD mode.` Let `PF="$ROOT/skills/grill/PLAN-FORMAT.md"`.
  2. Case `S4 classic Closing`: take the line of `$PF` that starts with `| Closing |`, split on ` | `; its second cell (the classic one) contains the text `changes.sh" archive`.
  3. Case `S4 SDD Closing`: the third cell of the same line contains `changes.sh" archive` or the text `all seven steps`, and the template's Closing step that starts with `6. ` contains `changes.sh" archive`.
  4. Case `S4 commit names both archives`: the line of `$PF` that starts with `| Commit |` contains `prototypes/archive/`.
  5. Case `S4 wave gate checks the layout`: `$PF` contains `changes.sh" check <slug>` at least once.
  6. Run it.
- **Acceptance criteria**:
  - [ ] `bash tests/plan-format.test.sh` exits 1 with `FAIL` on all four cases (PLAN-FORMAT.md still has the old Closing)
- **Verify**: `bash tests/plan-format.test.sh` → exit 1; FAIL on the four cases (the valid red)
- **Don't**:
  - Edit files not listed under Files.
  - Edit `skills/grill/PLAN-FORMAT.md`.

### T3: Write the hook root tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/root.ts` (create: the stub)
  - `tests/progress-hooks.test.tsx` (modify: new tests and world handlers)
  - `tests/title-hooks.test.ts` (modify: new tests and world handlers)
  - `hooks/progress/index.tsx`, `hooks/title/index.ts`, `tests/menu.test.tsx` (read: how `$.env.get` is answered)
- **Instructions**:
  1. Create the stub `hooks/root.ts`:
     ```ts
     import type { EngineInterface } from 'claude-code'

     /**
      * The project root of the root rule: the nearest folder from `cwd` up holding `.git`; else the nearest
      * one, up to `$HOME` or `/` whichever comes first, holding `docs/changes/` or `docs/BACKLOG.md`; else null.
      */
     export async function projectRoot($: EngineInterface, cwd: string): Promise<string | null> {
       throw new Error('projectRoot: not implemented')
     }
     ```
  2. In both test files, extend the world so that: `fs.stat` answers `{ value: { kind, mtimeMs: 0 } }` for a path that is a key of `world.files` (`kind: 'file'`) or a folder prefix of one (`kind: 'dir'`), and throws otherwise; `fs.list` (progress) answers the entries under the path derived from `world.files` keys (`{ name, kind }`, a folder when the key goes deeper) while still pushing the path to `world.listed`; `env.get` answers `world.home` for `HOME` (default `'/home/u'`). Mark a folder that only exists as a folder with a key ending in `/.keep`. Every existing test must keep passing.
  3. In `tests/progress-hooks.test.tsx` add one test per shape, each starting the session with `cwd` = the run folder and asserting `world.listed` contains `<root>/docs/changes` (`.git` is a key `<dir>/.git/HEAD`):
     - `progress root: git root from a subfolder`: `/p/r/.git/HEAD`; cwd `/p/r/a/b` → `/p/r/docs/changes`.
     - `progress root: git wins over a marker above`: `/p/docs/changes/.keep`, `/p/r/.git/HEAD`; cwd `/p/r/x` → `/p/r/docs/changes`.
     - `progress root: marker docs/changes`: `/p/docs/changes/.keep`; cwd `/p/sub/deeper` → `/p/docs/changes`.
     - `progress root: marker docs/BACKLOG.md`: `/p/docs/BACKLOG.md`; cwd `/p/x` → `/p/docs/changes`.
     - `progress root: nearest marker wins`: `/p/docs/changes/.keep`, `/p/q/docs/changes/.keep`; cwd `/p/q/r` → `/p/q/docs/changes`.
     - `progress root: no root falls back to the session folder`: home `/home/u`; cwd `/home/u/w/x`, no files → `/home/u/w/x/docs/changes`.
     - `progress root: never above HOME`: `/t/docs/changes/.keep`, home `/t/h`; cwd `/t/h/x` → `/t/h/x/docs/changes` and not `/t/docs/changes`.
     - `progress: an old-layout open change is the active plan` (S7): `/work/docs/changes/old/plan.md` holds the template plan with `status: approved`, `/work/docs/changes/old/prototypes/a.png` exists; cwd `/work` → the active plan is that plan (assert the way the existing tests read the plan state).
  4. In `tests/title-hooks.test.ts` add:
     - `title root: the board at the git root is read from a subfolder`: `/p/r/.git/HEAD` and the test's board at `/p/r/docs/BACKLOG.md`; a `/principia:grill I-18` prompt with cwd `/p/r/a` gets the same `sessionTitle` the existing I-18 test expects.
     - `title root: a board above the git root is not read`: the board at `/p/docs/BACKLOG.md` only, `/p/r/.git/HEAD`; the same prompt with cwd `/p/r/x` gets no card title (assert the way the existing tests assert "no title").
  5. Run `claude plugin test .`.
- **Acceptance criteria**:
  - [ ] Every test that existed before still passes
  - [ ] These new tests fail on an assertion: `progress root: git root from a subfolder`, `git wins over a marker above`, `marker docs/changes`, `marker docs/BACKLOG.md`, `nearest marker wins`, and `title root: a board above the git root is not read`
  - [ ] These pass already, as regression guards: `progress root: no root falls back to the session folder`, `progress root: never above HOME`, `progress: an old-layout open change is the active plan`, `title root: the board at the git root is read from a subfolder`
- **Verify**: `claude plugin test .` → the six tests above fail on their assertions and nothing else fails (the valid red: the hooks still use the session folder)
- **Don't**:
  - Edit files not listed under Files.
  - Import `hooks/root.ts` from a hook (T5 wires it).
  - Change an existing test's assertion.

### T4: Implement changes.sh root, path and check

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/grill/changes.sh` (modify: replace the stub for `root`, `path`, `check`)
  - `tests/changes-script.test.sh` (read)
- **Instructions**:
  1. Parse `[-r <root>] <command> [args]`; a bad command or argument prints the usage to stderr and exits 2. Keep the header comment (Conventions, The script). Validate a slug against `^[a-z0-9][a-z0-9-]*$` (exit 2).
  2. `find_root`: if `git rev-parse --show-toplevel` succeeds in the current folder, print it. Otherwise set `d="$(pwd -P)"` and `home="$(cd "$HOME" 2>/dev/null && pwd -P)"`; loop: if `$d/docs/changes` is a folder or `$d/docs/BACKLOG.md` is a file, print `$d` and return 0; if `$d` equals `$home` or `/`, stop; else `d="$(dirname "$d")"`. On stop, print `changes.sh: no project root from <start>` and `choices: git init <start> | use <start> without git | another folder` (start = the physical current folder) to stdout and exit 3. `-r <root>` skips the search.
  3. `root` prints the root. Every other command first finds the root (exit 3 as above) and works with paths relative to it.
  4. `path <slug> <kind> [name]`: as the Conventions table says; a missing `name` prints the folder with a trailing `/` for `decisions`, `notes`, `prototype`.
  5. `check <slug>`: exit 1 with `no such change: <slug>` when `docs/changes/<slug>` is not a folder. Walk every file under it (`find ... -type f`, sorted). Let `rel` be the path under `docs/changes/<slug>/`. A file is binary when it is non-empty and `grep -Iq . <file>` fails. Destination: a binary, or any file whose `rel` starts with `prototypes/` → `prototypes/<slug>/${rel#prototypes/}`; otherwise the file is allowed when `rel` is `plan.md`, `tree.md`, `red.md` or `stories.md`, or starts with `decisions/` or `notes/`, or (only for a slug matching `constitution-*` or equal to `specify-adopt`) is `mapping.md` or starts with `proposal/`; any other file → `docs/changes/<slug>/notes/<rel>`. Print `docs/changes/<slug>/<rel> -> <destination>` for each misplaced file; exit 1 if any, else exit 0 with no output.
  6. `lfs`, `archive` and `drop` stay stubs: `echo "changes.sh: not implemented" >&2; exit 99`.
- **Acceptance criteria**:
  - [ ] `bash tests/changes-script.test.sh` prints `ok` for every S1 and S2 case and for `S7 IDs in old archives`
  - [ ] S3, S4, S5 and `S7 no sweep` still fail with exit 99
- **Verify**: `bash tests/changes-script.test.sh` → ok on every S1, S2 case and S7 IDs; FAIL only on S3, S4, S5 cases and S7 no sweep
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/changes-script.test.sh`, with any tool, Bash included.
  - Write `lfs`, `archive` or `drop` (T12 does).

### T5: Implement the root rule in the hooks

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3
- **Files**:
  - `hooks/root.ts` (modify: implement)
  - `hooks/progress/index.tsx` (modify)
  - `hooks/title/index.ts` (modify)
- **Instructions**:
  1. Implement `projectRoot($, cwd)` (signature and docstring of the stub unchanged). Walk the folders from `cwd` (trailing `/` removed) up to `/`: the first that holds `.git` (`$.fs.stat(dir + '/.git')` resolves) is the root. If none, walk again from `cwd`: the first folder where `$.fs.stat(dir + '/docs/changes')` resolves or `$.fs.read(dir + '/docs/BACKLOG.md')` resolves is the root; stop after checking the folder equal to `await $.env.get('HOME')` (trailing `/` removed) or `/`, whichever comes first. Otherwise return null. Wrap each `$.fs` and `$.env` call in try/catch: a failure means "not there".
  2. `hooks/progress/index.tsx`: in the `session.start` handler, set `ctx.cwd = (await projectRoot($, e.cwd)) ?? e.cwd` instead of `ctx.cwd = e.cwd`. Nothing else changes: `findNewestApprovedPlan($, ctx.cwd)` then lists `<root>/docs/changes`.
  3. `hooks/title/index.ts`: in `findUp`, keep the absolute-path branch; for a relative `rel`, read `<base>/<rel>` with `base = (await projectRoot($, cwd)) ?? cwd` and return null when it is missing, instead of walking up to `/`. Update its docstring to say so.
- **Acceptance criteria**:
  - [ ] `claude plugin test .` → 0 fail (the six red tests of T3 pass, nothing else breaks)
- **Verify**: `claude plugin test .` → `0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/progress-hooks.test.tsx` or `tests/title-hooks.test.ts`, with any tool, Bash included.
  - Change `findNewestApprovedPlan`, the `PLAN_FILE` pattern or the title model.

### T6: Make Closing archive both trees in every mode

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
  - `skills/grill/SDD.md` (modify)
- **Instructions**: Let `<CH>` stand for `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh` (write it out in full each time).
  1. PLAN-FORMAT template, `## Closing` step 6: replace `mkdir -p docs/changes/archive && mv docs/changes/acf-biased docs/changes/archive/YYYY-MM-DD-acf-biased` with: `<CH> check acf-biased` → exit 0, no output; then `<CH> archive acf-biased`, which moves `docs/changes/acf-biased` and, when it exists, `prototypes/acf-biased` to `docs/changes/archive/YYYY-MM-DD-acf-biased` and `prototypes/archive/YYYY-MM-DD-acf-biased` and rewrites the plan's links.
  2. Template `## Commit`: the `git add` line ends with `docs/changes/archive/YYYY-MM-DD-acf-biased` followed by `prototypes/archive/YYYY-MM-DD-acf-biased` and a comment `# the prototypes path only when it exists`.
  3. Template `## Execution waves`: the gate of wave 1 reads `` <what the orchestrator checks>; `<CH> check <slug>` exits 0; after a test task: its red is valid and recorded in red.md ``.
  4. Add, right after the template (before `## The red record`), a section `## Where a change's files go` with: the layout table of this plan's Conventions (The layout) verbatim; one line saying `<CH> path <slug> <kind> [name]` prints each place; the wave-gate rule: "Every wave gate runs `<CH> check <slug>`. On exit 1 the orchestrator moves each listed file to the place its line names (`mkdir -p`, `mv`) and runs it again. When `<CH> lfs status` prints `unset` and `prototypes/<slug>/` holds a binary, it asks the user "Turn on Git LFS for prototypes in this repo?" and runs `<CH> lfs on` or `<CH> lfs off`; exit 4 means git-lfs is missing: say so and run `lfs off` until it is installed."; and the binary extension list of this plan's Conventions.
  5. Sections table: the Closing row's classic cell becomes `` final checks, frozen-test hashes and manual checklist, `status: done`, `<CH> check <slug>` then `<CH> archive <slug>`, commit (no spec steps) ``; the SDD cell stays `all seven steps`. The Commit row's two cells both read: `` always; the paths come from every task's Files plus `docs/changes/archive/YYYY-MM-DD-<slug>` and, when it exists, `prototypes/archive/YYYY-MM-DD-<slug>` (name the old `docs/changes/<slug>` path too only if it was already tracked: `git ls-files docs/changes/<slug>` prints something) ``.
  6. Backlog card, Closing bullet: `<backlog> move <id> done docs/changes/archive/YYYY-MM-DD-<slug>` for each card (the archive path always, since Closing archives in every mode).
  7. Rules for the tasks: add a bullet after "Repo-relative paths and exact names": "**Where files go.** A task that writes a prototype, mockup, render, image, video, model or any binary puts it under `prototypes/<slug>/`; working files (hand-offs, check scripts, hashes, notes) go under `docs/changes/<slug>/notes/`. Its Files list names those paths."
  8. `skills/grill/SDD.md`, `## Closing`, third bullet: replace "and the move to `docs/changes/archive/YYYY-MM-DD-<slug>/`" with "and the archive of both trees (`changes.sh archive <slug>`: `docs/changes/archive/YYYY-MM-DD-<slug>/` and `prototypes/archive/YYYY-MM-DD-<slug>/`)"; fourth bullet: "the archived folder" becomes "the archived folders".
- **Acceptance criteria**:
  - [ ] `bash tests/plan-format.test.sh` → `0 fail`
  - [ ] `grep -c 'mkdir -p docs/changes/archive' skills/grill/PLAN-FORMAT.md` → `0`
- **Verify**: `bash tests/plan-format.test.sh` → `4 pass, 0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Edit `tests/plan-format.test.sh`.
  - Change the red record, the Review rules or any other section.

### T7: Point /grill's texts at the layout

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/TREE.md` (modify)
  - `skills/grill/OPTIONS-FORMAT.md` (modify)
- **Instructions**: Let `<CH>` be `bash <this skill's base directory>/changes.sh`.
  1. SKILL.md `## Where things go`: replace the `<root>` bullet with the root rule of this plan's Conventions in one bullet, ending: "Run `<CH> root` to find it. On exit 3 ask the user once, in one `AskUserQuestion`: `git init` here (Recommended), use this folder without git, or another folder; write nothing before the answer." Replace the "Files go in" bullet with: "A change's files go in fixed places (PLAN-FORMAT.md, Where a change's files go): docs in `<root>/docs/changes/<slug>/` (`plan.md`, `tree.md`, `stories.md`, `decisions/NN-<topic>.md`, `notes/`), prototypes in `<root>/prototypes/<slug>/`. `<CH> path <slug> <kind> [name]` prints each place." Replace the last bullet ("In an SDD project a finished change moves…") with: "In every mode, Closing archives a finished change: both trees move to `archive/YYYY-MM-DD-<slug>/` (`<CH> archive <slug>`)."
  2. SKILL.md: add to `## Where things go` two bullets: "**Pause.** When the user pauses the interview before the plan exists, write `docs/changes/<slug>/notes/interview.md`: a `Status: paused <YYYY-MM-DD>` line, the lane, mode and extras, the settled decisions with their why, and the open items. The folder stays at the top of `docs/changes/`." and "**Drop.** When the user drops the change, run `<CH> drop <slug>`, show its list, ask once, and on yes run `<CH> drop <slug> --yes`; then `<backlog> move <id> dropped <reason>` for its card."
  3. SKILL.md step 7: after the sentence that deletes `stories.md`, add: "When a task's Files name a binary under `prototypes/` and `<CH> lfs status` prints `unset`, ask the LFS question of PLAN-FORMAT.md (Where a change's files go) before asking for approval."
  4. SKILL.md Anti-patterns: in the bullet about Tree of Thought, replace `` building a prototype outside `docs/changes/<slug>/prototypes/` or a `tot/<slug>/<letter>` worktree `` with `` building a prototype outside `prototypes/<slug>/` or a `tot/<slug>/<letter>` worktree ``. Add a bullet: "Writing a file of a change outside its fixed place, or a binary under `docs/changes/`."
  5. TREE.md step 3a, "Where it lives", second bullet: the location becomes `<root>/prototypes/<slug>/<letter>-<name>.<ext>` (`<CH> path <slug> prototype <letter>-<name>.<ext>`), and add: "Before saving the first binary there, run `<CH> lfs status`; when it prints `unset`, ask "Turn on Git LFS for prototypes in this repo?" in one `AskUserQuestion` (yes first, Recommended) and run `<CH> lfs on` or `<CH> lfs off`; on exit 4 say git-lfs is missing and run `lfs off` until it is installed." In "Any other custom request", replace "write only inside `docs/changes/<slug>/` or a `tot/<slug>/<letter>` worktree" with "write only in the change's fixed places (`docs/changes/<slug>/` for docs, `prototypes/<slug>/` for prototypes) or a `tot/<slug>/<letter>` worktree".
  6. OPTIONS-FORMAT.md line 3: keep the path `<root>/docs/changes/<slug>/decisions/NN-<topic>.md` and add "Images or other binaries an option shows go under `prototypes/<slug>/` and are linked from the file."
- **Acceptance criteria**:
  - [ ] `grep -c 'docs/changes/<slug>/prototypes' skills/grill/SKILL.md skills/grill/TREE.md` → `0` for each file
  - [ ] `grep -c 'changes.sh' skills/grill/SKILL.md` → at least 4; `grep -c 'changes.sh' skills/grill/TREE.md` → at least 2
  - [ ] `grep -c 'notes/interview.md' skills/grill/SKILL.md` → at least 1
- **Verify**: `grep -c 'docs/changes/<slug>/prototypes' skills/grill/SKILL.md skills/grill/TREE.md; grep -c 'changes.sh' skills/grill/SKILL.md skills/grill/TREE.md; grep -c 'notes/interview.md' skills/grill/SKILL.md` → `0`, `0`, ≥4, ≥2, ≥1
- **Don't**:
  - Edit files not listed under Files.
  - Change the interview steps, the lanes or the plan-mode rules.

### T8: Point /laws and /definitions at the root rule and the archive

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/constitution/SKILL.md` (modify)
  - `skills/specify/SKILL.md` (modify)
- **Instructions**: Let `<CH>` be `bash <this skill's base directory>/../grill/changes.sh`.
  1. In both files, replace the bullet `` - `<root>`: the git root of the current project, or the current directory when there is none. `` with: `` - `<root>`: the root printed by `<CH> root` (the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`). On exit 3 ask the user once: `git init` here (Recommended), use this folder without git, or another folder; write nothing before the answer. ``
  2. constitution/SKILL.md: the bullet "When done, the folder moves to `<root>/docs/changes/archive/YYYY-MM-DD-constitution-<mode>/`." becomes "When done, `<CH> archive constitution-<mode>` moves the folder to `<root>/docs/changes/archive/YYYY-MM-DD-constitution-<mode>/`." In Adopt step 6, replace `mkdir -p docs/changes/archive && mv docs/changes/constitution-adopt docs/changes/archive/<today>-constitution-adopt` with `<CH> archive constitution-adopt`.
  3. specify/SKILL.md: in the "Adopt proposals go in" bullet, "When done they are archived to `docs/changes/archive/YYYY-MM-DD-specify-adopt/`" becomes "When done, `<CH> archive specify-adopt` archives them to `docs/changes/archive/YYYY-MM-DD-specify-adopt/`". In Adopt, the text glued after "after /clear." starting `6. On final approval` moves to its own line as step 6, and its `mkdir -p docs/changes/archive && mv docs/changes/specify-adopt docs/changes/archive/<today>-specify-adopt` becomes `<CH> archive specify-adopt`.
- **Acceptance criteria**:
  - [ ] `grep -c 'mkdir -p docs/changes/archive' skills/constitution/SKILL.md skills/specify/SKILL.md` → `0` each
  - [ ] `grep -c 'changes.sh' skills/constitution/SKILL.md` → at least 3; `skills/specify/SKILL.md` → at least 3
  - [ ] `grep -c 'or the current directory when there is none' skills/constitution/SKILL.md skills/specify/SKILL.md` → `0` each
- **Verify**: `grep -c 'mkdir -p docs/changes/archive' skills/constitution/SKILL.md skills/specify/SKILL.md; grep -c 'changes.sh' skills/constitution/SKILL.md skills/specify/SKILL.md` → `0`, `0`, ≥3, ≥3
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other step.

### T9: Make /propositions drop a change and use the root rule

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/ideas/BOARD-OPS.md` (modify)
  - `skills/ideas/SKILL.md` (modify)
- **Instructions**: Let `<CH>` be `bash <this skill's base directory>/../grill/changes.sh`.
  1. BOARD-OPS.md, `## drop I-NN <reason>`: replace the bullet "A card in Planned: name its `#plan/` folder and say the plan stays where it is; drop it only on the user's yes." with: "A card with a `#plan/docs/changes/<slug>` that is not under `archive/`: run `<CH> drop <slug>`, show the files it lists (the change's docs and prototypes), and say they will be deleted; drop the card and delete them only on the user's yes, deleting with `<CH> drop <slug> --yes` before the `move`."
  2. ideas/SKILL.md: replace "where `<root>` is the git root of the current project (the current directory when there is none)" with "where `<root>` is the root printed by `<CH> root` (the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`; on exit 3 ask once: `git init` here, use this folder without git, or another folder)".
- **Acceptance criteria**:
  - [ ] `grep -c 'says the plan stays\|say the plan stays' skills/ideas/BOARD-OPS.md` → `0`
  - [ ] `grep -c 'drop <slug> --yes' skills/ideas/BOARD-OPS.md` → `1`
  - [ ] `grep -c 'changes.sh' skills/ideas/SKILL.md` → at least 1
- **Verify**: `grep -c 'drop <slug> --yes' skills/ideas/BOARD-OPS.md; grep -c 'changes.sh' skills/ideas/SKILL.md` → `1`, ≥1
- **Don't**:
  - Edit files not listed under Files.
  - Change `backlog.sh` or the board format.

### T10: Update the wiki

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
- **Instructions**:
  1. concepts.md, `## Project layout` code block: replace the two `changes/` lines with `changes/<slug>/         plan.md, tree.md, red.md, decisions/, notes/ while the change is open` and `changes/archive/        closed changes, YYYY-MM-DD-<slug>/`; add after the `docs/` block, at the top level, `prototypes/<slug>/        prototypes, renders, images, videos of a change (binaries through Git LFS, or ignored)` and `prototypes/archive/      closed changes' prototypes, YYYY-MM-DD-<slug>/`. Under the block add two sentences: the root rule of this plan's Conventions, and "`skills/grill/changes.sh` prints each place, checks a change folder, archives and drops a change."
  2. commands.md: line 5's "All run in the project's git root (`<root>`)." becomes "All run in the project root (`<root>`): the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`; else they ask once." In the execution steps (the list holding "`status: done`, and the folder moves to `docs/changes/archive/YYYY-MM-DD-<slug>/`"), say both trees move (`docs/changes/archive/` and `prototypes/archive/`), in every mode; the commit line says "the archived folders". In the /grill section's Tree of Thought line, prototypes go to `prototypes/<slug>/`.
  3. pipelines.md: line 95 "archive to `docs/changes/archive/<date>-export-csv/`" becomes "archive to `docs/changes/archive/<date>-export-csv/` (and `prototypes/archive/` when it has prototypes)"; line 234's "without archiving" becomes "then archives both trees like an SDD change"; line 251 stays; add after line 246's `ls docs/changes/` line: `ls prototypes/          # open changes' prototypes (archive/ holds the closed ones)`.
  4. troubleshooting.md: the row "A change folder has `status: done` but sits outside `archive/`" gets the fix `bash skills/grill/changes.sh archive <slug>` from the plugin folder, or `bash "$PRINCIPIA_ROOT/skills/grill/changes.sh" archive <slug>` in a session, and include both archive folders in the commit. Add three rows: "`changes.sh check` lists misplaced files | A file was written outside its place | Move each file to the place its line names (`mkdir -p`, `mv`) and run it again."; "A skill asks for a root (`git init` here, this folder, or another) | No git repository and no `docs/changes/` or `docs/BACKLOG.md` up to your home folder | Pick `git init` for a project you will commit; this folder for a scratch one."; "Images show as 3-line text files after a clone | The repo stores prototypes through Git LFS and this machine lacks git-lfs | Install git-lfs, run `git lfs install`, then `git lfs pull`."
- **Acceptance criteria**:
  - [ ] `grep -c 'prototypes/archive' docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/pipelines.md` → at least 1 each
  - [ ] `grep -c 'without archiving' docs/wiki/pipelines.md` → `0`
  - [ ] `grep -c 'changes.sh' docs/wiki/troubleshooting.md` → at least 2
- **Verify**: `grep -c 'prototypes/archive' docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/pipelines.md; grep -c 'without archiving' docs/wiki/pipelines.md; grep -c 'changes.sh' docs/wiki/troubleshooting.md` → ≥1, ≥1, ≥1, `0`, ≥2
- **Don't**:
  - Edit files not listed under Files.
  - Touch `## The names` or the command names.

### T11: Bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In both files change `"version": "0.27.0"` to `"version": "0.28.0"` (in marketplace.json, under `plugins[0]`).
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.28.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → `1` each
- **Verify**: `claude plugin validate .` → passes; the grep above → `1`, `1`
- **Don't**:
  - Edit files not listed under Files.
  - Change the description or keywords.

### T12: Implement changes.sh lfs, archive and drop

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4
- **Files**:
  - `skills/grill/changes.sh` (modify: replace the remaining stubs)
  - `tests/changes-script.test.sh` (read)
- **Instructions**:
  1. `lfs status`: no git (`git rev-parse --show-toplevel` fails) → `no-git`; `.gitattributes` at the root holds the line `prototypes/**/*.png filter=lfs diff=lfs merge=lfs -text` → `lfs`; `.gitignore` holds the line `prototypes/**/*.png` → `ignored`; else `unset`. Exit 0.
  2. `lfs on`: no git → the message `changes.sh: no git repository` and exit 3. Status `ignored` → `changes.sh: prototypes are ignored; edit .gitignore to switch`, exit 1. Status `lfs` → exit 0, nothing written. `git lfs version` fails → `changes.sh: git-lfs is not installed`, exit 4, nothing written. Otherwise append to `.gitattributes` (created when missing) the line `# principia: binary prototypes through Git LFS (changes.sh lfs on)` and one line `prototypes/**/*.<ext> filter=lfs diff=lfs merge=lfs -text` per extension of the Conventions list, in that order; then run `git lfs install --local`; when it fails, print `changes.sh: warning: git lfs install --local failed; install the LFS pre-push hook by hand (git lfs update --manual)` and still exit 0.
  3. `lfs off`: no git → exit 3. Status `lfs` → `changes.sh: prototypes go through LFS; edit .gitattributes to switch`, exit 1. Status `ignored` → exit 0. Otherwise append to `.gitignore` the line `# principia: binary prototypes stay on disk (changes.sh lfs off)` and one line `prototypes/**/*.<ext>` per extension.
  4. `archive <slug> [--date YYYY-MM-DD]`: the date defaults to `date +%F`. No `docs/changes/<slug>` folder → `no such change: <slug>`, exit 1. `docs/changes/archive/<date>-<slug>` or `prototypes/archive/<date>-<slug>` exists → `changes.sh: already archived: <path>`, exit 1, nothing moved. Otherwise `mkdir -p docs/changes/archive` and `mv docs/changes/<slug> docs/changes/archive/<date>-<slug>`; when `prototypes/<slug>` exists, `mkdir -p prototypes/archive` and `mv` it to `prototypes/archive/<date>-<slug>` (plain `mv`, so ignored files move too). Then, in every text file (`grep -Iq .`) under the archived docs folder, replace `docs/changes/<slug>/` with `docs/changes/archive/<date>-<slug>/` and `prototypes/<slug>/` with `prototypes/archive/<date>-<slug>/` when the character before it is not a letter, digit, `_`, `.` or `-` (and, for the prototypes pattern, not `/`), for example `sed -E -i "s#(^|[^A-Za-z0-9_.-])docs/changes/$slug/#\1docs/changes/archive/$date-$slug/#g; s#(^|[^A-Za-z0-9_./-])prototypes/$slug/#\1prototypes/archive/$date-$slug/#g"`. Print the archived paths, one per line.
  5. `drop <slug> [--yes]`: neither `docs/changes/<slug>` nor `prototypes/<slug>` exists → `no such change: <slug>`, exit 1. Print every file under the existing ones (`find ... -type f | sort`), relative to the root. With `--yes`, then `rm -rf` both. Exit 0.
- **Acceptance criteria**:
  - [ ] `bash tests/changes-script.test.sh` → `0 fail` (S3 cases may print `skip` only on a machine without git-lfs)
- **Verify**: `bash tests/changes-script.test.sh` → `0 fail`
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/changes-script.test.sh`, with any tool, Bash included.
  - Touch any folder other than the named change's two folders in `archive` or `drop`.

### T13: Take the root of backlog.sh and ids.sh from the root rule

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4
- **Files**:
  - `skills/ideas/backlog.sh` (modify)
  - `skills/specify/ids.sh` (modify)
- **Instructions**:
  1. backlog.sh: replace `ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || ROOT="$(pwd)"` with `ROOT="$(bash "$(dirname "$0")/../grill/changes.sh" root 2>/dev/null)" || ROOT="$(pwd)"`. Update the header line "`<root>` defaults to the git top level (else the current directory)" to "`<root>` defaults to the root of `skills/grill/changes.sh root` (else the current directory)".
  2. ids.sh: keep `INGIT` and the ledger logic as they are. In the `else` branch (no git), replace `ROOT="$(pwd)"` with `ROOT="$(bash "$(dirname "$0")/../grill/changes.sh" root 2>/dev/null)" || ROOT="$(pwd)"`.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-script.test.sh`, `bash tests/backlog-graph.test.sh`, `bash tests/backlog-check.test.sh` and `bash tests/ids-script.test.sh` exit 0
  - [ ] `bash tests/changes-script.test.sh` still prints `ok S7 IDs in old archives`
- **Verify**: `for t in tests/backlog-script.test.sh tests/backlog-graph.test.sh tests/backlog-check.test.sh tests/ids-script.test.sh; do bash "$t" || exit 1; done` → exit 0
- **Don't**:
  - Edit files not listed under Files.
  - Change any operation, output or exit code of either script.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/ideas/backlog.sh -b docs/BACKLOG.md start I-26` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1, T2, T3 | The three reds are valid (T1: ok only S7 IDs in old archives, FAIL with exit 99 elsewhere; T2: FAIL on four cases; T3: the six listed tests fail on assertions, nothing else) and recorded in `docs/changes/archive/2026-12-07-change-layout/red.md` with one `sha256:` line each for `tests/changes-script.test.sh`, `tests/plan-format.test.sh`, `tests/progress-hooks.test.tsx`, `tests/title-hooks.test.ts` |
| 2 | T4, T5, T6, T7, T8, T9, T10, T11 | Each task's Verify passes when re-run by the orchestrator; `git diff --stat` shows only the files the tasks list |
| 3 | T12, T13 | Each task's Verify passes; `bash skills/grill/changes.sh check change-layout` exits 0 with no output |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → `0 fail`, then every bash test exits 0
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → exit 0
- Automated stories: `bash tests/changes-script.test.sh` (S1–S5, S7) → `0 fail`; `bash tests/plan-format.test.sh` (S4) → `0 fail`; `claude plugin test .` (S1 hooks, S7) → `0 fail`; `bash tests/backlog-script.test.sh` (S7 overlap) → exit 0
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S3: in a scratch git repo, ask /grill for a Tree of Thought with an image prototype; it asks the LFS question once, and a second image does not ask again
  - [ ] S5: `/propositions drop I-NN <reason>` on a card with a plan folder lists the files, asks, and deletes them on yes
  - [ ] S6: pause a /grill interview; `notes/interview.md` exists and no file is loose at the top

## Closing

1. Final checks: run every command of `## Final verification`; each gives its expected result.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/archive/2026-12-07-change-layout/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Layout of this change: `bash skills/grill/changes.sh check change-layout` → exit 0, no output.
4. Set `status: done` in this file.
5. Archive this change with the script it ships: `bash skills/grill/changes.sh archive change-layout` → prints `docs/changes/archive/<today>-change-layout`.
6. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/ideas/backlog.sh -b docs/BACKLOG.md move I-26 done docs/changes/archive/<today>-change-layout`. Check: `awk '/^## /{c=$0} /\*\*I-26\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
7. Post the block of `## Commit` for the user to run, with `<today>` filled in.

## Commit

```bash
git add skills/grill/changes.sh skills/grill/SKILL.md skills/grill/TREE.md skills/grill/OPTIONS-FORMAT.md \
  skills/grill/PLAN-FORMAT.md skills/grill/SDD.md \
  skills/constitution/SKILL.md skills/specify/SKILL.md skills/specify/ids.sh \
  skills/ideas/backlog.sh skills/ideas/BOARD-OPS.md skills/ideas/SKILL.md \
  hooks/root.ts hooks/progress/index.tsx hooks/title/index.ts \
  tests/changes-script.test.sh tests/plan-format.test.sh tests/progress-hooks.test.tsx tests/title-hooks.test.ts \
  docs/wiki/concepts.md docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  docs/BACKLOG.md docs/changes/archive/<today>-change-layout
git commit -F - <<'EOF'
feat(grill): give every file of a change a fixed place (v0.28.0)

Finished changes stayed next to open ones, stray docs/changes folders
appeared wherever Claude started without git, and change folders
collected binaries and loose working files. skills/grill/changes.sh
now owns the layout: docs in docs/changes/<slug>/, prototypes in
prototypes/<slug>/, binaries only through Git LFS or ignored, and one
root rule shared with backlog.sh, ids.sh and the hooks. Closing checks
the layout and archives both trees in every mode; a dropped change is
deleted after one confirmation. Existing folders are left as they are.

Refs: I-26
EOF
```
