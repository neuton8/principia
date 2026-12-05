---
status: done
slug: relative-plan-paths
created: 2026-12-05
lane: feature
mode: classic
extras: []
card: I-19
---

# Plan: Write plan paths relative to the repo root

## Context

Plans that `/grill` writes and commits hold absolute paths: the repo root (a home folder) in Files, Verify and `cd <root> &&` lines, and principia's own scripts as `<abs path of skills/ideas>/backlog.sh`, which points into one version's plugin-cache folder. That puts the user's home folder into committed docs (this repo's privacy hook now refuses such a commit), breaks a plan in another clone, worktree or machine, and makes an old plan call an older version's scripts after an upgrade. It matters now: the repo is public, and its pre-commit hook would block the next plan commit. The change: plans store every path relative to the repo root, call principia's scripts through a `PRINCIPIA_ROOT` variable that a new session-start hook sets from `$.plugin.root`, and `/grill` checks each plan with a new `skills/grill/check-paths.sh` before it asks for approval.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): assumes an environment variable is the usual way for a plugin's committed docs to name its own scripts. Tasks: none.
- A2: Cases S1 C5 and C6 write their home-folder inputs through `$H` (`/home`) and `$U` (`/Users`), here and in the test, because this repo's privacy hook refuses a committed home path; the strings under test are the same. Tasks: T1. Instead: keep the literal paths and commit with `--no-verify`.
- A3: S4's two cases are characterization tests: they pass from the start, since `skills/ideas/backlog.sh` already strips `$ROOT/` (lines 527-536); `red.md` records them as green, and no task changes `backlog.sh`. Tasks: T3. Instead: no automated test for S4.
- A4: S2's expected value is the plugin folder computed in the test as `new URL('..', import.meta.url).pathname` without its trailing `/`, because the test engine's `$` has no `$.plugin`; a probe plugin showed that `$.plugin.root` and that URL name the same folder, and that the test's `env.set` stand-in must answer `{ value: {} }`. Tasks: T2. Instead: only check that the value is an absolute path.
- A5: The red stub of `check-paths.sh` prints `check-paths: not implemented` and exits 99, bash's stand-in for NotImplementedError. Tasks: T1.
- A6: The new test cases are named `S1.1` to `S1.9b`, `S3.1`, `S3.2`, `S5.1`, `S5.2` in `tests/plan-paths.test.sh` (`S<story>.<case>`), and `I19-S4.1`, `I19-S4.2` in `tests/backlog-script.test.sh`, whose own `S5.x` names come from an older plan. Tasks: T1, T3.
- A7: The S3 test reads the `<backlog>` definition out of `skills/grill/PLAN-FORMAT.md` and runs it, so it tests the documented command itself. Tasks: T1, T6. Instead: hard-code the command in the test.
- A8: Version 0.24.0 → 0.25.0. Tasks: T8.

### Files touched

- `skills/grill/`: check-paths.sh (new), PLAN-FORMAT.md, SKILL.md, TREE.md. The rule, the check and the research prompts.
- `hooks/`: register.tsx. The session-start hook that sets `PRINCIPIA_ROOT`.
- `tests/`: plan-paths.test.sh (new), principia.test.ts, backlog-script.test.sh. Stories S1 to S5. (A3, A6)
- `docs/wiki/`: concepts.md, troubleshooting.md. The new hook and the "principia is not loaded" row.
- `.claude-plugin/`: plugin.json, marketplace.json. The version. (A8)
- `docs/`: BACKLOG.md. Card I-19 moves.

### Risks

- A session started before 0.25.0 runs a new plan: wave 0 stops with `principia is not loaded`. Mitigation: the gate stops and asks; the new troubleshooting row says `/reload-plugins` or a new session.
- `check-paths.sh` flags every `cd <absolute dir> &&`, including a legitimate `cd /tmp/demo && …` in a manual demo step. Mitigation: `/grill` rewrites it (a subshell with a variable, or `git -C`); the rule was agreed at the gate.
- Riskiest task: T2 Write the PRINCIPIA_ROOT hook tests, because the test loads the whole plugin and must stub every session-start hook of the band, the status row, the menu and the title.

## User stories

### S1: An absolute path in a plan is caught before approval

Given a plan file and its repo root, when `/grill` runs `skills/grill/check-paths.sh <plan> <root>` before asking for approval, then every line holding the root's absolute path, a home folder (`/home/<name>/`, `/Users/<name>/`) or a `cd <absolute dir> &&` is printed as `<plan>:<line>: <text>` and the script exits 1; a plan with none prints nothing and exits 0.

Validation: `tests/plan-paths.test.sh`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | root `/work/proj`; line `` - `skills/grill/SKILL.md` (modify) `` | exit 0, no output | user (Q1: plans store repo-relative paths) | exact |
| C2 | root `/work/proj`; line `` - `/work/proj/skills/grill/SKILL.md` (modify) `` | exit 1; prints `<plan>:<n>: ` followed by the line | user (Q3) | exact |
| C3 | root `/work/proj`; line `Verify: cd /work/proj && bash tests/a.test.sh` | exit 1; the line printed | user (Q3) | exact |
| C4 | line `cd /opt/build && make` | exit 1; the line printed | user (Q5: `cd <abs> &&`) | exact |
| C5 | line `see $H/alice/notes.md`, `$H` being `/home` (A2) | exit 1; the line printed | user (Q3) | exact |
| C6 | line `see $U/bob/notes.md`, `$U` being `/Users` (A2) | exit 1; the line printed | user (Q3) | exact |
| C7 | lines `/home/u/.claude/keybindings.json`, `https://github.com/a/b`, `/tmp/demo`, `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-19` | exit 0, no output | user (Q5: placeholders pass) | exact |
| C8 | a plan holding the C2 line, then the C5 line | exit 1; two lines, in file order | property (one line per hit) | exact |
| C9 | no argument; or a plan path that does not exist | exit 2; a usage or `no such file` line on stderr | reference: `skills/grill/check-in-words.sh` exit codes | exact |

### S2: The hook tells every command where principia is

Given principia is loaded, when the session starts, then the hook sets `PRINCIPIA_ROOT` to the plugin's folder (`$.plugin.root`), so every Bash command of the session sees it, executors included.

Validation: `tests/principia.test.ts`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | `$.session.start(...)` with a test `env.set` hook that records each call | one call: name `PRINCIPIA_ROOT`, value equal to `$.plugin.root` | user (decision 01: A) | exact |
| C2 | the same, with the test `env.set` hook throwing | `$.session.start` still resolves | property (principia's hooks never block the engine: the `.catch` of `hooks/register.tsx`) | exact |

### S3: A plan's gate calls the loaded version's script, and stops loudly without it

Given a plan whose wave 0 runs `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md <cmd>` from the repo root, when it runs, then it runs the script under `PRINCIPIA_ROOT`; with the variable unset it prints `principia is not loaded` and exits non-zero.

Validation: `tests/plan-paths.test.sh`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | `PRINCIPIA_ROOT` = this repository; a temp git repo whose `docs/BACKLOG.md` is a valid board; `<cmd>` = `ready` | exit 0 | user (decision 01: A) | exact |
| C2 | `PRINCIPIA_ROOT` unset; the same command | stderr contains `principia is not loaded` | property (bash `${var:?word}`) | any non-zero exit |

### S4: Overlap matches plans written with relative paths

Given two open plans with cards that both modify one file, when `backlog.sh overlap` runs, then it prints one `touches` line naming that file relative to the root, whether both plans write it relative or one writes it absolute.

Validation: `tests/backlog-script.test.sh` (new cases)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | two fixture plans, both listing `` `Assets/Ship/Hull.cs` (modify) `` | `<card A> touches <card B>: Assets/Ship/Hull.cs` | property (`skills/ideas/backlog.sh` 527-536 strips `$ROOT/`, 572 compares the strings) | exact |
| C2 | one plan lists `` `/repo/Assets/Ship/Hull.cs` (modify) ``, the other `` `Assets/Ship/Hull.cs` (modify) ``; run with `-r /repo` | the same line | property (same) | exact |

### S5: The grill texts ask for repo-relative paths

Given the skill files of `skills/grill/`, when they are read, then none tells an agent to write or return absolute paths: no `abs path of`, no `/absolute/path`, no "Absolute paths and exact names", no "(absolute paths". `PLAN-FORMAT.md` defines `<backlog>` and the ID check with `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/..."`.

Validation: `tests/plan-paths.test.sh`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | `grep -nE 'abs path of|/absolute/path|Absolute paths|\(absolute paths' skills/grill/*.md` | no output | user (Q1, Q4) | exact |
| C2 | `grep -c 'PRINCIPIA_ROOT:?principia is not loaded' skills/grill/PLAN-FORMAT.md` | at least 2 (`<backlog>` and the ID check) | user (decision 01: A) | exact |

### S6: /grill writes a plan that passes the check

Given principia 0.25.0 loaded in a scratch git repo, when `/grill` plans a small change with a backlog card, then the plan's Files, Verify and Commit lines are relative to the repo root, its wave-0 row starts `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh"`, and `check-paths.sh` on it exits 0.

Validation: manual: in a scratch git repo, run `/grill <a small request>`; then `bash <principia clone>/skills/grill/check-paths.sh docs/changes/<slug>/plan.md "$PWD"` and read the wave-0 row.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | the scratch plan | `check-paths.sh` exits 0; the wave-0 row as above | user (Q1-Q5) | exact |

### S7: Executors still get absolute paths

Given an approved plan with repo-relative paths, when the orchestrator in a fresh window dispatches a task, then the executor's prompt names every file by its absolute path under the repo root.

Validation: manual: in the scratch repo, `/clear`, `implement docs/changes/<slug>/plan.md`, then read the first executor's prompt in the transcript (ctrl+o).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 | the first executor prompt | every file path starts with the repo root | user (Q1) | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What are plan paths relative to? | The repo root; the orchestrator makes them absolute in executor prompts | Only the plan is committed; executors stay independent of the session's folder | interview Q1 |
| 2 | How does a plan name principia's scripts? | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/..."`; a session-start hook sets `PRINCIPIA_ROOT` from `$.plugin.root` | Runs as written in every window and executor, always the loaded version, fails loudly when missing | `decisions/01-script-location.md` |
| 3 | How is the rule enforced in other projects? | A written rule in PLAN-FORMAT.md plus a check `/grill` runs before approval | A rule alone fades under the habit of absolute paths; a check reads the result | interview Q3 |
| 4 | What paths does the research return? | Repo-relative, with line numbers | The plan copies from them | interview Q4 |
| 5 | What form does the check take? | `skills/grill/check-paths.sh <plan> <root>` with a bash test | Testable, like `check-in-words.sh` | interview Q5 |
| 6 | Does the always-loaded orchestration text change? | No; each plan's Conventions say its paths are relative | It is at 1676 of its 1700 characters and loads in every session | interview Q6 |

## Out of scope

- The always-loaded orchestration text in `hooks/register.tsx`, because it already asks for absolute paths in executor prompts and sits at 1676 of its 1700 characters.
- Plans already written in other projects, because they still run while their version's cache folder exists.
- How the skills call scripts live while grilling (`<this skill's base directory>/../ideas/backlog.sh`, `./ids.sh`), because those commands are never written into a plan.
- The executors' report format (`/absolute/path` lines), because reports are never committed.
- A git hook in other projects, because the privacy check stays this repo's and `check-paths.sh` is the guard elsewhere.
- `/learning`'s `xdg-open` absolute path, and the plan band finding plans only from the session's folder, because they put no path into a committed plan.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- Bash scripts and tests: `#!/usr/bin/env bash`, a header comment with usage and exit codes, `set -u` only (not `-e`, not `pipefail`), POSIX awk that runs on mawk (no `gensub`, `asort`, `length(arr)`). Tests print `ok <case>` or `FAIL <case>: <why>`, then `<n> pass, <m> fail`, and exit 1 on any fail, like `tests/in-words-check.test.sh`.
- TypeScript in the style of `hooks/register.tsx`: 2-space indent, no semicolons, single quotes; every hook ends with `.catch(($, e, next) => next(e))` so a failure never blocks the event.
- Engine API reference (read-only): `~/.claude/plugins/cache/claude-code-filetree/filetree/0.9.0/types/engine/claude-code/index.d.ts` declares `claude-code` and `claude-code/testing`. `.claude-plugin/types/` is generated and gitignored: never edit or commit it.
- Test commands: `claude plugin test .` runs every `tests/*.test.ts(x)` and exits 1 on a failure; `bash tests/<name>.test.sh` runs one bash suite; `claude plugin validate .` checks the manifest and hooks.
- `hooks/register.tsx` must never contain `/ideas` or `backlog` in any case: `tests/backlog-check.test.sh` (S6.2) fails otherwise.
- Every committed file must pass `bash scripts/privacy-check.sh tree`: no home-folder path (`/home/<name>/` or `/Users/<name>/` with a name of 2 or more characters; `/home/u/` is the placeholder) and no e-mail outside the allowed placeholders. Test strings that need a home folder are built at run time (`H=/home`, then `"$H/alice/notes.md"`), as `tests/privacy.test.sh` does.
- Markdown: English, short sentences, no em dashes.
- Executors never commit.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` in `docs/BACKLOG.md` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-19 touches <other> <file>`. (This repository is principia itself, so its scripts are called by their repo path here.)

## Tasks

### T1: Write the check-paths, gate-form and grill-text tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/plan-paths.test.sh` (create)
  - `skills/grill/check-paths.sh` (create: stub)
  - `tests/in-words-check.test.sh` (read: style)
  - `skills/grill/PLAN-FORMAT.md` (read)
- **Instructions**:
  1. Create the stub `skills/grill/check-paths.sh` and make it executable (`chmod +x`):
     ```bash
     #!/usr/bin/env bash
     # Prints the lines of a plan that hold an absolute path (stub).
     # Usage: check-paths.sh <plan> <root>
     echo "check-paths: not implemented" >&2
     exit 99
     ```
  2. Create `tests/plan-paths.test.sh` (executable) with this content. Keep every case and every expected value exactly as written; you may only fix bash errors.
     ```bash
     #!/usr/bin/env bash
     # I-19 S1, S3, S5: plans hold paths relative to the repo root.
     set -u
     export LC_ALL=C

     ROOT="$(cd "$(dirname "$0")/.." && pwd)"
     CHECK="$ROOT/skills/grill/check-paths.sh"
     FORMAT="$ROOT/skills/grill/PLAN-FORMAT.md"

     pass=0
     fail=0
     TMPS=()

     ok() {
       echo "ok $1"
       pass=$((pass + 1))
     }

     bad() {
       echo "FAIL $1: $2"
       fail=$((fail + 1))
     }

     cleanup() {
       local d
       for d in "${TMPS[@]:-}"; do
         [ -n "$d" ] && rm -rf "$d"
       done
     }
     trap cleanup EXIT

     T="$(mktemp -d)"
     TMPS+=("$T")

     # Home folders are built at run time so this file passes scripts/privacy-check.sh.
     H=/home
     U=/Users
     BT='`'
     PROOT=/work/proj

     # plan <line>...: writes the lines to $T/plan.md and sets P.
     plan() {
       P="$T/plan.md"
       printf '%s\n' "$@" >"$P"
     }

     # run_check <arg>...: runs check-paths.sh; sets code, out and err.
     run_check() {
       bash "$CHECK" "$@" >"$T/out" 2>"$T/err"
       code=$?
       out="$(cat "$T/out")"
       err="$(cat "$T/err")"
     }

     # clean <case>: the last run exited 0 with no output.
     clean() {
       if [ "$code" -eq 0 ] && [ -z "$out" ]; then ok "$1"; else bad "$1" "exit $code, stdout '$out'"; fi
     }

     # hits <case> <want>: the last run exited 1 and printed exactly <want>.
     hits() {
       if [ "$code" -eq 1 ] && [ "$out" = "$2" ]; then ok "$1"; else bad "$1" "exit $code, stdout '$out'"; fi
     }

     L1="  - ${BT}skills/grill/SKILL.md${BT} (modify)"
     L2="  - ${BT}$PROOT/skills/grill/SKILL.md${BT} (modify)"
     L3="Verify: cd $PROOT && bash tests/a.test.sh"
     L4="cd /opt/build && make"
     L5="see $H/alice/notes.md"
     L6="see $U/bob/notes.md"

     # ---- S1: check-paths.sh flags absolute paths ----
     plan "$L1"; run_check "$P" "$PROOT"; clean S1.1
     plan "$L2"; run_check "$P" "$PROOT"; hits S1.2 "$P:1: $L2"
     plan "$L3"; run_check "$P" "$PROOT"; hits S1.3 "$P:1: $L3"
     plan "$L4"; run_check "$P" "$PROOT"; hits S1.4 "$P:1: $L4"
     plan "$L5"; run_check "$P" "$PROOT"; hits S1.5 "$P:1: $L5"
     plan "$L6"; run_check "$P" "$PROOT"; hits S1.6 "$P:1: $L6"
     plan "$H/u/.claude/keybindings.json" "https://github.com/a/b" "/tmp/demo" \
       'bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md start I-19'
     run_check "$P" "$PROOT"; clean S1.7
     plan "$L2" "$L5"; run_check "$P" "$PROOT"; hits S1.8 "$(printf '%s\n%s' "$P:1: $L2" "$P:2: $L5")"

     run_check
     if [ "$code" -eq 2 ] && [ -z "$out" ] && [ -n "$err" ]; then ok S1.9a; else bad S1.9a "exit $code, stderr '$err'"; fi
     run_check "$T/missing.md" "$PROOT"
     if [ "$code" -eq 2 ] && printf '%s' "$err" | grep -qF 'no such file'; then ok S1.9b; else bad S1.9b "exit $code, stderr '$err'"; fi

     # ---- S3: the documented gate command runs the script under PRINCIPIA_ROOT ----
     DEF="$(sed -n 's/.*Let `<backlog>` be `\([^`]*\)`.*/\1/p' "$FORMAT" | head -1)"
     R="$T/repo"
     mkdir -p "$R/docs"
     git -C "$R" init -q
     cp "$ROOT/tests/fixtures/backlog/g-ship.md" "$R/docs/BACKLOG.md"

     (cd "$R" && PRINCIPIA_ROOT="$ROOT" bash -c "$DEF ready") >/dev/null 2>"$T/err3"
     code=$?
     if [ "$code" -eq 0 ]; then ok S3.1; else bad S3.1 "exit $code for '$DEF ready': $(head -1 "$T/err3")"; fi

     (cd "$R" && env -u PRINCIPIA_ROOT bash -c "$DEF ready") >/dev/null 2>"$T/err3"
     code=$?
     if [ "$code" -ne 0 ] && grep -qF 'principia is not loaded' "$T/err3"; then ok S3.2; else bad S3.2 "exit $code, stderr '$(head -1 "$T/err3")'"; fi

     # ---- S5: the grill texts ask for repo-relative paths ----
     found="$(grep -nE 'abs path of|/absolute/path|Absolute paths|\(absolute paths' "$ROOT"/skills/grill/*.md)"
     if [ -z "$found" ]; then ok S5.1; else bad S5.1 "$(printf '%s' "$found" | head -1)"; fi
     n="$(grep -c 'PRINCIPIA_ROOT:?principia is not loaded' "$FORMAT")"
     if [ "$n" -ge 2 ]; then ok S5.2; else bad S5.2 "$n lines in PLAN-FORMAT.md"; fi

     echo "$pass pass, $fail fail"
     [ "$fail" -eq 0 ]
     ```
- **Acceptance criteria**:
  - [ ] Both files exist and are executable; `bash -n` accepts both.
  - [ ] The test prints one line for each of S1.1 to S1.8, S1.9a, S1.9b, S3.1, S3.2, S5.1, S5.2, and every one is `FAIL` now: S1 because the stub exits 99, S3 because PLAN-FORMAT.md still defines `<backlog>` with `<abs path of ...>`, S5 because the texts still ask for absolute paths.
  - [ ] `grep -nE '/home/[A-Za-z0-9_-][A-Za-z0-9._-]+/|/Users/[A-Za-z0-9_-][A-Za-z0-9._-]+/' tests/plan-paths.test.sh skills/grill/check-paths.sh` prints nothing.
- **Verify**: `bash tests/plan-paths.test.sh; echo "exit $?"` → 14 `FAIL` lines, then `0 pass, 14 fail` and `exit 1`; no `syntax error` in the output.
- **Don't**:
  - Edit files not listed under Files.
  - Implement `check-paths.sh` beyond the stub.
  - Edit `skills/grill/PLAN-FORMAT.md`, `SKILL.md` or `TREE.md` to make a test pass.
  - Write a literal home-folder path such as `/home/<name>/` with a real-looking name: build it from `$H` or `$U`.
  - Use `set -e`.

### T2: Write the PRINCIPIA_ROOT hook tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/principia.test.ts` (modify)
  - `tests/title-hooks.test.ts` (read: the stand-ins its setup installs, lines 25-60)
- **Instructions**:
  1. Loading the plugin runs the session-start hooks of the plan band, the status row, the menu and the session title, so the new tests need stand-ins. Add a helper `startStubs(on)` to `tests/principia.test.ts` that installs the same stand-ins as the setup of `tests/title-hooks.test.ts` (lines 33-60): `mock.clock(on)`, `mock.store(on)`, and `on(...)` answers for `session.start` (`({ cwd: e.cwd })`), `command.register`, `command.run`, `fs.list` (`{ value: [] }`), `config.list`, `agent.list`, `env.get` (`{ value: undefined }`), `fs.read` (throw `no such file` for every path), `ui.toast`, `ui.status`, `ui.view` and `tool.call`. Import `mock` from `claude-code/testing` the way `tests/title-hooks.test.ts` does. Give the helper a one-line JSDoc comment.
  2. Add at the end of the file:
     ```ts
     /** The plugin's folder: this file sits in <plugin folder>/tests/. */
     const PLUGIN_ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '')

     test('S2.1 session start sets PRINCIPIA_ROOT to the plugin folder', async ($, on) => {
       startStubs(on)
       const calls: { name: string; value?: string }[] = []
       on('env.set', (_, e) => {
         calls.push({ name: e.name, value: e.value })
         return { value: {} }
       })
       await $.session.start({ cwd: '/home/u/proj', surface: 'terminal', isInteractive: true })
       const set = calls.filter(c => c.name === 'PRINCIPIA_ROOT')
       expect(set.length).toBe(1)
       expect(set[0]?.value).toBe(PLUGIN_ROOT)
     })

     test('S2.2 a failing env.set never blocks session start', async ($, on) => {
       startStubs(on)
       const calls: string[] = []
       on('env.set', (_, e) => {
         calls.push(e.name)
         throw new Error('denied')
       })
       await $.session.start({ cwd: '/home/u/proj', surface: 'terminal', isInteractive: true })
       expect(calls.filter(n => n === 'PRINCIPIA_ROOT').length).toBe(1)
     })
     ```
     The test engine `$` has no `$.plugin`; `import.meta.url` is `file://<plugin folder>/tests/principia.test.ts` under `claude plugin test .`, so `PLUGIN_ROOT` is the folder `$.plugin.root` gives the hook.
- **Acceptance criteria**:
  - [ ] `claude plugin test .` reports S2.1 and S2.2 as `(fail)` on the count assertion (0 calls), not on a type error, a missing stand-in or an unhandled `fs.read`.
  - [ ] Every other test in the run still passes.
- **Verify**: `claude plugin test . 2>&1 | grep -E 'S2\.[12]|^ *[0-9]+ (pass|fail)'` → `(fail) S2.1 ...`, `(fail) S2.2 ...`, and `2 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `hooks/register.tsx`.
  - Change or delete an existing test.
  - Write a home-folder path other than the placeholder `/home/u/`.

### T3: Write the overlap characterization tests (green)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/backlog-script.test.sh` (modify)
- **Instructions**:
  1. These cases pass on today's code: `skills/ideas/backlog.sh` already strips `$ROOT/` from plan paths (lines 527-536) and compares the strings (line 572). They lock that behaviour in. Cards I-11 and I-15 are on the `g-ship.md` board and no plan of the `plans` fixture uses them.
  2. Insert this block right before the final `echo "$pass pass, $fail fail"` line. It reuses the file's `fresh_plans` and `ov` helpers.
     ```bash
     # ---- I-19 S4: overlap matches plans written with relative paths ----

     # hull_plans <path in e> <path in f>: fresh_plans plus plans e (card I-11) and f (card I-15) that both modify Hull.cs, written as given.
     hull_plans() {
       fresh_plans
       local d c p
       for d in e f; do
         if [ "$d" = e ]; then c=I-11; p="$1"; else c=I-15; p="$2"; fi
         mkdir -p "$PL/$d"
         printf '%s\n' '---' 'status: approved' "slug: hull-$d" "card: $c" '---' '' "# Plan: hull $d" '' '## Tasks' '' '### T1: hull' '- **Files**:' >"$PL/$d/plan.md"
         printf '  - %s%s%s (modify)\n' '`' "$p" '`' >>"$PL/$d/plan.md"
       done
     }

     hull_plans Assets/Ship/Hull.cs Assets/Ship/Hull.cs
     ov plans/e/plan.md
     if [ "$code" -eq 0 ] && [ "$out" = "I-11 touches I-15: Assets/Ship/Hull.cs" ]; then
       ok I19-S4.1
     else
       bad I19-S4.1 "exit $code, stdout '$out'"
     fi

     hull_plans /repo/Assets/Ship/Hull.cs Assets/Ship/Hull.cs
     ov plans/e/plan.md
     if [ "$code" -eq 0 ] && [ "$out" = "I-11 touches I-15: Assets/Ship/Hull.cs" ]; then
       ok I19-S4.2
     else
       bad I19-S4.2 "exit $code, stdout '$out'"
     fi
     ```
  3. If either case prints `FAIL`, stop and report BLOCKED with the output: it would mean overlap does not handle relative paths.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-script.test.sh` prints `ok I19-S4.1` and `ok I19-S4.2` and exits 0; every earlier case still prints `ok`.
- **Verify**: `bash tests/backlog-script.test.sh | grep -E 'I19-S4|pass,'` → `ok I19-S4.1`, `ok I19-S4.2`, and a summary with `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `skills/ideas/backlog.sh` or any file under `tests/fixtures/`.
  - Change an existing case.

### T4: Implement check-paths.sh

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/grill/check-paths.sh` (modify: replace the stub)
  - `skills/grill/check-in-words.sh` (read: style)
- **Instructions**:
  1. Replace the stub with a script of this shape (keep it executable):
     ```bash
     #!/usr/bin/env bash
     # Prints the lines of a plan that hold a path a committed plan must not carry
     # (skills/grill/PLAN-FORMAT.md, Rules for the tasks: repo-relative paths).
     # Usage: check-paths.sh <plan> <root>
     #   <root>: the repository's absolute path, as git rev-parse --show-toplevel prints it.
     # A line is flagged when it holds <root> not followed by a name character, a home
     # folder (/home/<name>/ or /Users/<name>/ with a name of 2 or more characters, so the
     # placeholder /home/u/ passes) or a "cd <absolute dir> &&".
     # Exit 0: none. Exit 1: one "<plan>:<line>: <text>" line per flagged line, in file order.
     # Exit 2: not exactly two arguments, or no such plan file.
     set -u
     [ "$#" -eq 2 ] || { echo "usage: check-paths.sh <plan> <root>" >&2; exit 2; }
     [ -f "$1" ] || { echo "check-paths: no such file: $1" >&2; exit 2; }
     root="${2%/}"
     awk -v root="$root" -v f="$1" '
     function hasroot(s,   i, c) {
       if (root == "") return 0
       while ((i = index(s, root)) > 0) {
         c = substr(s, i + length(root), 1)
         if (c == "" || c !~ /[A-Za-z0-9._-]/) return 1
         s = substr(s, i + length(root))
       }
       return 0
     }
     {
       hit = hasroot($0)
       if ($0 ~ /\/home\/[A-Za-z0-9_-][A-Za-z0-9._-]+\//) hit = 1
       if ($0 ~ /\/Users\/[A-Za-z0-9_-][A-Za-z0-9._-]+\//) hit = 1
       if ($0 ~ /(^|[^A-Za-z0-9_])cd[ \t]+\/[^ \t]*[ \t]*&&/) hit = 1
       if (hit) { print f ":" FNR ": " $0; bad = 1 }
     }
     END { exit bad ? 1 : 0 }' "$1"
     ```
  2. Run `bash tests/plan-paths.test.sh`; every `S1.*` case must print `ok`. Run it with `mawk` as the system awk (`awk -W version` shows which awk runs); use no gawk-only function.
- **Acceptance criteria**:
  - [ ] `bash tests/plan-paths.test.sh` prints `ok` for S1.1 to S1.8, S1.9a and S1.9b.
  - [ ] `bash skills/grill/check-paths.sh skills/grill/PLAN-FORMAT.md "$PWD"; echo $?` prints no line that holds a real path (the format's placeholders such as `/home/<name>/` pass).
- **Verify**: `bash tests/plan-paths.test.sh | grep -E '^(ok|FAIL) S1\.'` → 10 lines, all starting `ok`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/plan-paths.test.sh` (written by T1), with any tool, Bash included.
  - Use `gensub`, `asort`, `length(arr)` or any other gawk-only feature; add no dependency.

### T5: Set PRINCIPIA_ROOT at session start

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `hooks/register.tsx` (modify)
- **Instructions**:
  1. In the header comment, change `* Four hooks:` to `* Five hooks:` and add, after the `tool.call ExitPlanMode` bullet (which ends `end with the line to paste after /clear.`):
     ```text
      * - session.start: sets PRINCIPIA_ROOT to the plugin's folder ($.plugin.root), so a plan calls
      *   principia's scripts by a path that holds no home folder and always names the loaded version.
     ```
  2. Inside `register`, right after the `on('tool.call', { tool: 'ExitPlanMode' }, ...)` hook and before `registerProgress(on, options)`, add:
     ```ts
       // Plans call principia's scripts as "${PRINCIPIA_ROOT:?principia is not loaded}/skills/...":
       // every Bash command of the session, executors included, inherits this variable.
       // A matcher, because the plan band already hooks session.start without one.
       on('session.start', { cwd: /.*/ }, async ($, e, next) => {
         try {
           await $.env.set('PRINCIPIA_ROOT', $.plugin.root)
         } catch {
           // No variable: a plan's gate then stops with "principia is not loaded".
         }
         return next(e) // always passed on, so the band, row, menu and title still start
       }).catch(($, e, next) => next(e)) // a failure here never blocks the session
     ```
- **Acceptance criteria**:
  - [ ] `claude plugin test .` reports S2.1 and S2.2 as `(pass)` and `0 fail`.
  - [ ] `claude plugin validate .` passes, and its `env writes:` line names `PRINCIPIA_ROOT`.
  - [ ] `grep -ciE '/ideas|backlog' hooks/register.tsx` → `0`.
- **Verify**: `claude plugin test . 2>&1 | grep -E 'S2\.[12]|^ *[0-9]+ fail' && claude plugin validate . | grep 'env writes' && bash tests/backlog-check.test.sh | tail -1` → two `(pass)` lines, `0 fail`, a line naming `PRINCIPIA_ROOT`, and `... pass, 0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/principia.test.ts` (written by T2), with any tool, Bash included.
  - Change the `ORCHESTRATION`, `REMINDER` or `MEMORY_RULE` texts.
  - Write `backlog` or `/ideas` anywhere in the file, comments included.

### T6: Make PLAN-FORMAT.md write repo-relative paths

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**: make exactly these replacements; each old text appears once.
  1. Old: ``  - `/absolute/path/to/file` (create | modify | read) ``
     New: ``  - `path/from/the/repo/root` (create | modify | read) ``
  2. Old: ``then `bash <abs path of skills/specify>/ids.sh check` → exit 0, no output.``
     New: ``then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/specify/ids.sh" check` → exit 0, no output.``
  3. Old: ``Let `<backlog>` be `bash <abs path of skills/ideas>/backlog.sh -b <root>/docs/BACKLOG.md`, with the absolute path resolved by `/grill` when it writes the plan.``
     New: ``Let `<backlog>` be `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md`: principia sets `PRINCIPIA_ROOT` to its own folder in every session (`hooks/register.tsx`), so the plan calls the loaded version's script and holds no absolute path.``
  4. Old: `If the script path does not exist, stop and ask; never skip the gate.`
     New: `If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate.`
  5. Old: ``| 0 | none | `bash <abs path of skills/specify>/ids.sh check` exits 0;``
     New: ``| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/specify/ids.sh" check` exits 0;``
  6. Old: ``- **Absolute paths and exact names.** Every file, function, type and command spelled out.``
     New: ``- **Repo-relative paths and exact names.** Every file is written relative to the repository root (`hooks/register.tsx`, never `/home/<name>/…/hooks/register.tsx`), every command runs from the root (no `cd <root> &&`), and principia's own scripts are called as `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/…"`. Every function, type and command is spelled out.``
  7. Old: `<Only what every task needs: language and style rules,`
     New: `<The first line: "Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths." Then only what every task needs: language and style rules,`
- **Acceptance criteria**:
  - [ ] `grep -nE 'abs path of|/absolute/path|Absolute paths' skills/grill/PLAN-FORMAT.md` prints nothing.
  - [ ] `grep -c 'PRINCIPIA_ROOT:?principia is not loaded' skills/grill/PLAN-FORMAT.md` prints 4.
  - [ ] If an old text is not found verbatim, stop with BLOCKED.
- **Verify**: `bash tests/plan-paths.test.sh | grep -E '^(ok|FAIL) S(3\.[12]|5\.2)'` → `ok S3.1`, `ok S3.2`, `ok S5.2`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other line.
  - Edit `tests/plan-paths.test.sh`.

### T7: Make the research prompts and /grill's Review use repo-relative paths

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/TREE.md` (modify)
- **Instructions**: make exactly these edits; each old text appears once.
  1. `skills/grill/SKILL.md`. Old: `(absolute paths and line numbers)`. New: `(paths relative to the repo root, with line numbers)`.
  2. `skills/grill/SKILL.md`, section `### 7a. Review`. After the paragraph that ends ``add a `### Risks` line naming the other card and the files.`` (the overlap paragraph), insert one blank line and this paragraph:
     ```text
     Then run `bash <this skill's base directory>/check-paths.sh <plan> <root>` on the plan (in plan mode, on the plan-mode file). While it prints lines, rewrite each one: a path in the project relative to the repo root, principia's scripts as `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/…"`, a home folder in test data as `/home/u/`, a `cd <dir> &&` as a command run from the root. Then run it again. Ask for approval only once it exits 0.
     ```
  3. `skills/grill/TREE.md`. Old: `the reusable code the Explore pass found (absolute paths),`. New: `the reusable code the Explore pass found (paths relative to the repo root),`.
- **Acceptance criteria**:
  - [ ] `grep -nE 'abs path of|/absolute/path|Absolute paths|\(absolute paths' skills/grill/SKILL.md skills/grill/TREE.md` prints nothing.
  - [ ] `grep -c 'check-paths.sh' skills/grill/SKILL.md` prints 1.
  - [ ] If an old text is not found verbatim, stop with BLOCKED.
- **Verify**: the two greps above → no output, then `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other line, including the `<backlog>` definition of `SKILL.md` step 0.

### T8: Document the hook and bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/concepts.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `docs/wiki/concepts.md`, section `### Hooks`. Old: `registers three orchestration hooks, the memory-rule hook and the session-title hooks.` New: `registers three orchestration hooks, the memory-rule hook, the scripts hook and the session-title hooks.`
  2. Same table: after the row that starts ``| `prompt.section` on `memory` |``, insert this row:
     ```text
     | `session.start` (scripts) | Sets `PRINCIPIA_ROOT` to principia's folder for every command of the session, executors included. Plans call principia's scripts through it (`bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" …`), so a plan holds no absolute path and always runs the loaded version's script. Always on. |
     ```
  3. `docs/wiki/troubleshooting.md`: after the row that starts ``| `principia:executor` is not offered as an agent type |``, insert this row:
     ```text
     | Wave 0 or the Closing stops with `principia is not loaded` | `PRINCIPIA_ROOT` is not set: the session started before principia 0.25.0 was loaded, or the plugin is disabled | `/reload-plugins`, or start a new session, then paste the `implement docs/changes/<slug>/plan.md` line again. Check `claude plugin list` (is `principia@principia` enabled?). |
     ```
  4. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.24.0"` to `"version": "0.25.0"`.
- **Acceptance criteria**:
  - [ ] `grep -c 'PRINCIPIA_ROOT' docs/wiki/concepts.md docs/wiki/troubleshooting.md` → at least 1 per file.
  - [ ] `grep -c '"version": "0.25.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → 1 per file.
  - [ ] If an old text is not found verbatim, stop with BLOCKED.
- **Verify**: the two greps above, then `claude plugin validate .` → passes.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any other row.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-19` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |
| 1 | T1, T2, T3 | T1's red (14 FAIL, no syntax error) and T2's red (S2.1 and S2.2 fail on the count) are valid and recorded in `red.md` with their `sha256:` lines; T3 is recorded as green (characterization, A3) with its `sha256:` line |
| 2 | T4, T5, T6, T7, T8 | `bash tests/plan-paths.test.sh` → `14 pass, 0 fail`; `claude plugin test .` → `0 fail`; every task's Verify passes |

## Final verification

- `claude plugin validate .` → passes, and its `env writes:` line names `PRINCIPIA_ROOT`
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → exit 0
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → exit 0
- `grep -ciE '/ideas|backlog' hooks/register.tsx` → `0`
- `bash scripts/privacy-check.sh tree` → exit 0, no output
- Automated stories: S1, S3, S5 `bash tests/plan-paths.test.sh` → `14 pass, 0 fail`; S2 `tests/principia.test.ts::S2.1`, `::S2.2` → pass in the `claude plugin test .` run above; S4 `bash tests/backlog-script.test.sh` → `ok I19-S4.1`, `ok I19-S4.2`
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S6: after `/reload-plugins`, in a scratch git repo with principia 0.25.0 loaded: `/principia:grill <a small request>` through to the plan; then `bash <principia clone>/skills/grill/check-paths.sh docs/changes/<slug>/plan.md "$PWD"` → exit 0, and the wave-0 row starts `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh"`.
  - [ ] S7: in that repo, `/clear`, paste `implement docs/changes/<slug>/plan.md`; open the first executor's prompt in the transcript (ctrl+o) → every file path starts with the repo root.

## Closing

1. Run every command of `## Final verification`; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/relative-plan-paths/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-19 done`; check: `awk '/^## /{c=$0} /\*\*I-19\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user; run it only on their yes.

## Commit

```bash
git add skills/grill/check-paths.sh skills/grill/PLAN-FORMAT.md skills/grill/SKILL.md skills/grill/TREE.md \
  hooks/register.tsx \
  tests/plan-paths.test.sh tests/principia.test.ts tests/backlog-script.test.sh \
  docs/wiki/concepts.md docs/wiki/troubleshooting.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json \
  docs/BACKLOG.md docs/changes/relative-plan-paths
git commit -F - <<'EOF'
feat(grill): write plan paths relative to the repo root (v0.25.0)

Plans held the repo root and principia's own scripts as absolute
paths: a home folder in committed docs, a plan that broke in another
clone, and an old plan calling an older version's scripts. Plans now
write paths relative to the repo root and call principia's scripts
as "${PRINCIPIA_ROOT:?principia is not loaded}/skills/...", which a new
session-start hook sets from the plugin's folder. /grill runs the new
skills/grill/check-paths.sh on each plan before asking for approval,
and its research prompts return repo-relative paths.

Refs: I-19
EOF
```
