---
status: done
slug: hook-guard-intent
created: 2026-12-01
lane: small
mode: classic
card: I-15
---

# Plan: Make the register.tsx guard check intent instead of a pinned commit

## Context

Test S6.2 in `tests/backlog-check.test.sh` (lines 94-99) passes only while `hooks/register.tsx` is byte-identical to commit `c940f89`. It was added by the idea-backlog plan for one constraint: `/ideas` must add no text to the hook, which is loaded into every session (`docs/changes/idea-backlog/plan.md:159`). Since then every legitimate hook change has broken it; `00a8860` (the plan hand-off) did, and it fails on master today. The fix makes S6.2 check that constraint directly: it fails only when the hook mentions `/ideas` or `backlog` (any case).

## Review

### Assumptions

- A1: the cases are checked by a new runner `tests/hook-guard.test.sh`, which runs `backlog-check.test.sh` with `HOOK` pointing at temp copies and reads its S6.2 line. Tasks: T1. Instead: check the cases by hand once and add no runner.
- A2: no version bump and no docs change, because only a test changes and no user-visible behaviour does. Tasks: none. Instead: bump 0.21.0 → 0.21.1.

### Files touched

- `tests/`: `backlog-check.test.sh` (S6.2 rewritten), `hook-guard.test.sh` (new, A1).
- `docs/`: `BACKLOG.md` (the card moves).

### Risks

- A future hook text that names the backlog for a good reason (not `/ideas`) would trip the guard. Mitigation: the FAIL message names the rule, so the fix is a conscious edit of S6.2.
- Riskiest task: T2 Rewrite S6.2, because it must keep the runner's `ok`/`FAIL` line format that T1 reads.

## Test cases

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.2a | the real `hooks/register.tsx` at HEAD | `ok S6.2` (today: `FAIL S6.2: hooks/register.tsx changed since c940f89`) | property: the file has no `/ideas` or `backlog` text (grep at 95870d9) | exact |
| S6.2b | a copy with the line `// see /ideas` appended | `FAIL S6.2: hooks/register.tsx mentions /ideas or the backlog` | user: no always-loaded /ideas text | exact |
| S6.2c | a copy with `// docs/BACKLOG.md` appended | the same FAIL line | user: same constraint, case-insensitive | exact |
| S6.2d | a copy with `// run backlog.sh` appended | the same FAIL line | user: same constraint | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What S6.2 checks | No `/ideas` or `backlog` (any case) in the hook | It is the constraint the guard was written for; a pinned commit breaks on every other hook change, and deleting it drops the protection | interview |

## Out of scope

- Other pinned-commit guards elsewhere in the tests, because none fails today and each needs its own look.
- Changing `hooks/register.tsx`.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Root: the repository root. Shell tests are bash with `set -u`; each prints `ok <case>` or `FAIL <case>: <why>`, then `<n> pass, <m> fail`, and exits 1 on any fail.
- Executors never commit.
- Before each wave, read the `#plan/` of every other card in docs/BACKLOG.md carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-15 touches <other> <file>`.

## Tasks

### T1: Test the S6.2 guard cases (red)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/hook-guard.test.sh` (create)
  - `tests/backlog-check.test.sh` (read)
- **Instructions**:
  1. Create `tests/hook-guard.test.sh`: `#!/usr/bin/env bash`, `set -u`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, `pass=0 fail=0`, a temp dir from `mktemp -d` removed by `trap ... EXIT`.
  2. A helper `line <hook-path>` that runs `HOOK="<hook-path>" bash "$ROOT/tests/backlog-check.test.sh" 2>/dev/null | grep -E '^(ok|FAIL) S6\.2( |:|$)'` and prints that one line.
  3. Case S6.2a: `line "$ROOT/hooks/register.tsx"` must equal exactly `ok S6.2`.
  4. Cases S6.2b, S6.2c, S6.2d: copy `$ROOT/hooks/register.tsx` into the temp dir three times and append one line each: `// see /ideas`, `// docs/BACKLOG.md`, `// run backlog.sh`. For each, `line` must equal exactly `FAIL S6.2: hooks/register.tsx mentions /ideas or the backlog`.
  5. Print `ok <case>` or `FAIL <case>: got '<line>'`, then `<n> pass, <m> fail`; exit 1 on any fail.
- **Acceptance criteria**:
  - [ ] All four cases FAIL today on their comparison (the current S6.2 ignores `HOOK` and prints `FAIL S6.2: hooks/register.tsx changed since c940f89`), with no bash error.
- **Verify**: `bash tests/hook-guard.test.sh` → `0 pass, 4 fail`, exit 1, each FAIL showing `got 'FAIL S6.2: hooks/register.tsx changed since c940f89'`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit `tests/backlog-check.test.sh` or `hooks/register.tsx`.
  - Write outside the temp dir.

### T2: Rewrite S6.2 to check intent

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `tests/backlog-check.test.sh` (modify)
- **Instructions**:
  1. Replace lines 94-99 (the comment `# S6.2: hooks/register.tsx is untouched since c940f89.` and its `if ... fi` block) with exactly:
     ```bash
     # S6.2: the always-loaded hook carries no /ideas or backlog text (no always-loaded tokens for /ideas).
     hook="${HOOK:-$ROOT/hooks/register.tsx}"
     if [ -f "$hook" ] && ! grep -qiE '/ideas|backlog' "$hook"; then
       ok S6.2
     else
       bad S6.2 "hooks/register.tsx mentions /ideas or the backlog"
     fi
     ```
  2. Change nothing else in the file.
- **Acceptance criteria**:
  - [ ] `bash tests/hook-guard.test.sh` → `4 pass, 0 fail`.
  - [ ] `bash tests/backlog-check.test.sh` → `25 pass, 0 fail`.
- **Verify**: `bash tests/hook-guard.test.sh && bash tests/backlog-check.test.sh | tail -1` → `4 pass, 0 fail`, then `25 pass, 0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/hook-guard.test.sh` (written by T1), with any tool, Bash included.
  - Touch `hooks/register.tsx` or any other case of the file.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-15` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |
| 1 | T1 | T1's red is valid (4 FAIL on the comparison, no bash error) and recorded in red.md with the sha256 of `tests/hook-guard.test.sh` |
| 2 | T2 | T2 Verify passes |

## Final verification

- `bash tests/hook-guard.test.sh && bash tests/backlog-check.test.sh && bash tests/backlog-script.test.sh && bash tests/backlog-graph.test.sh && bash tests/ids-script.test.sh` → all pass.
- `claude plugin test . && claude plugin validate .` → pass.

## Closing

1. Final checks: the commands of `## Final verification` → pass.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/hook-guard-intent/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-15 done`. Check: `awk '/^## /{c=$0} /\*\*I-15\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user (executors never commit).

## Commit

```bash
git add tests/backlog-check.test.sh tests/hook-guard.test.sh docs/BACKLOG.md docs/changes/hook-guard-intent
git commit -F - <<'EOF'
test(ideas): guard the hook against /ideas text, not a pinned commit

S6.2 passed only while hooks/register.tsx matched commit c940f89, so
every legitimate hook change broke it. It now checks what it was
written for: the always-loaded hook mentions neither /ideas nor the
backlog. tests/hook-guard.test.sh covers the guard with temp copies.
EOF
```
