#!/usr/bin/env bash
# S1-S7: ids.sh hands out IDs without collisions and finds duplicates.
set -u
export LC_ALL=C

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IDS="$ROOT/skills/definitions/ids.sh"
TODAY="$(date +%F)"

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

# fixture: a new temp dir T holding the git repo M (= T/main) with a spec, decisions and constitution.
fixture() {
  T="$(mktemp -d)"
  TMPS+=("$T")
  M="$T/main"
  mkdir -p "$M/docs/changes"
  : > "$M/docs/changes/.gitkeep"
  printf '%s\n' \
    '- **R-NET-01** THE SYSTEM SHALL a.' \
    '- **R-NET-02** THE SYSTEM SHALL b.' > "$M/docs/SPEC.md"
  printf '%s\n' \
    '## D-01: a (2026-01-01)' 'Status: accepted' \
    '## D-02: b (2026-01-01)' 'Status: accepted' \
    '## D-03: c (2026-01-01)' 'Status: accepted' > "$M/docs/DECISIONS.md"
  printf '%s\n' \
    '## Constitution (v1.0)' \
    '- **C-01 MUST** a.' \
    '- **C-02 MUST** b.' \
    '- **C-03 MUST** c.' \
    '- **C-04 SHOULD** d.' > "$M/AGENTS.md"
  git -C "$M" init -q
  git -C "$M" config user.email t@example.com
  git -C "$M" config user.name tester
  git -C "$M" config commit.gpgsign false
  git -C "$M" add -A
  git -C "$M" commit -q -m fixture
}

# worktree: a second worktree W2 (= T/wt2) on branch w2.
worktree() {
  git -C "$M" worktree add -q -b w2 "$T/wt2"
}

# plan <dir> <slug> <status> <body>: write <dir>/docs/changes/<slug>/plan.md.
plan() {
  mkdir -p "$1/docs/changes/$2"
  {
    echo '---'
    echo "status: $3"
    echo '---'
    printf '%s\n' "$4"
  } > "$1/docs/changes/$2/plan.md"
}

# ledger_dir: the absolute shared ledger directory of the repo M.
ledger_dir() {
  local c
  c="$(cd "$M" && cd "$(git rev-parse --git-common-dir)" && pwd -P)"
  echo "$c/principia"
}

# ledger_state <file>: the file's content, or ABSENT.
ledger_state() {
  if [ -f "$1" ]; then cat "$1"; else echo ABSENT; fi
}

# run <dir> <args>: run ids.sh in dir; sets out (stdout), err (stderr), code.
run() {
  local d="$1"
  shift
  out="$(cd "$d" && bash "$IDS" "$@" 2>"$T/err")"
  code=$?
  err="$(cat "$T/err")"
}

# parallel <dir>: 20 parallel "take D 1 p<n>" in dir; sets got (sorted) and want (D-04..D-23).
parallel() {
  local n
  for n in $(seq 1 20); do
    (cd "$1" && bash "$IDS" take D 1 "p$n" >"$T/id.$n" 2>/dev/null) &
  done
  wait
  got="$(cat "$T"/id.* 2>/dev/null | sort | tr '\n' ' ')"
  want="$(for n in $(seq 4 23); do printf 'D-%02d\n' "$n"; done | sort | tr '\n' ' ')"
}

# ---- S1: parallel chats in one folder get distinct IDs ----

fixture
run "$M" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-04" ]; then
  ok S1.1
else
  bad S1.1 "exit $code, stdout '$out'"
fi

fixture
run "$M" take R-NET 2
if [ "$code" -eq 0 ] && [ "$out" = $'R-NET-03\nR-NET-04' ]; then
  ok S1.2
else
  bad S1.2 "exit $code, stdout '$out'"
fi

fixture
run "$M" take C
if [ "$code" -eq 0 ] && [ "$out" = "C-05" ]; then
  ok S1.3
else
  bad S1.3 "exit $code, stdout '$out'"
fi

fixture
parallel "$M"
L="$(ledger_dir)/ids.log"
lines="$( [ -f "$L" ] && wc -l < "$L" | tr -d ' ' || echo 0 )"
if [ "$got" = "$want" ] && [ "$lines" = "20" ]; then
  ok S1.4
else
  bad S1.4 "ids '$got', ledger lines $lines"
fi

fixture
L="$(ledger_dir)/ids.log"
mkdir -p "$(dirname "$L")"
echo 'D-09 x 2026-01-01' > "$L"
run "$M" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-10" ]; then
  ok S1.5
else
  bad S1.5 "exit $code, stdout '$out'"
fi

fixture
L="$(ledger_dir)/ids.log"
before="$(ledger_state "$L")"
run "$M" take X-Y
c1=$code
e1="$err"
run "$M" take
c2=$code
e2="$err"
after="$(ledger_state "$L")"
if [ "$c1" -eq 2 ] && [ "$c2" -eq 2 ] && [ -n "$e1" ] && [ -n "$e2" ] && [ "$before" = "$after" ]; then
  ok S1.6
else
  bad S1.6 "exits $c1 $c2, stderr '$e1' '$e2', ledger before '$before' after '$after'"
fi

# ---- S2: an ID taken in one worktree is never given in another ----

fixture
worktree
run "$M" take D
o1="$out"
run "$T/wt2" take D
if [ "$o1" = "D-04" ] && [ "$out" = "D-05" ]; then
  ok S2.1
else
  bad S2.1 "main '$o1', wt2 '$out'"
fi

fixture
worktree
plan "$T/wt2" x draft '## D-07: x (2026-01-01)'
run "$M" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-08" ]; then
  ok S2.2
else
  bad S2.2 "exit $code, stdout '$out'"
fi

fixture
worktree
run "$M" take D
run "$T/wt2" take D
L="$(ledger_dir)/ids.log"
L2="$(cd "$T/wt2" && cd "$(git rev-parse --git-common-dir)" && pwd -P)/principia/ids.log"
n="$( [ -f "$L" ] && wc -l < "$L" | tr -d ' ' || echo 0 )"
if [ "$L" = "$L2" ] && [ -f "$L" ] && [ "$n" = "2" ] && [ ! -e "$M/.principia" ] && [ ! -e "$T/wt2/.principia" ]; then
  ok S2.3
else
  bad S2.3 "main ledger '$L', wt2 ledger '$L2', lines $n"
fi

# ---- S3: an ID taken before plan.md exists is never given again ----

fixture
run "$M" take R-NET 1 cache
o1="$out"
run "$M" take R-NET 1 auth
o2="$out"
L="$(ledger_dir)/ids.log"
if [ "$o1" = "R-NET-03" ] && [ "$o2" = "R-NET-04" ]; then
  ok S3.1
else
  bad S3.1 "first '$o1', second '$o2'"
fi
want=$'R-NET-03 cache '"$TODAY"$'\nR-NET-04 auth '"$TODAY"
if [ "$(ledger_state "$L")" = "$want" ]; then
  ok S3.2
else
  bad S3.2 "ledger '$(ledger_state "$L")'"
fi

# ---- S4: abandoned IDs are never reused, and gaps are fine ----

fixture
run "$M" take D 1 gone
run "$M" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-05" ]; then
  ok S4.1
else
  bad S4.1 "exit $code, stdout '$out'"
fi

fixture
printf '%s\n' \
  '## D-01: a (2026-01-01)' 'Status: accepted' \
  '## D-02: b (2026-01-01)' 'Status: accepted' \
  '## D-05: e (2026-01-01)' 'Status: accepted' > "$M/docs/DECISIONS.md"
run "$M" check
if [ "$code" -eq 0 ] && [ -z "$out" ]; then
  ok S4.2
else
  bad S4.2 "exit $code, stdout '$out'"
fi

# ---- S5: a check flags duplicate IDs before the second plan closes ----

fixture
worktree
plan "$M" cache draft '## D-04: Cache tiles (2026-01-01)'
plan "$T/wt2" auth approved '## D-04: Use OAuth (2026-01-01)'
run "$M" check
if [ "$code" -eq 1 ] && [ "$out" = "DUPLICATE D-04: plan auth, plan cache" ]; then
  ok S5.1
else
  bad S5.1 "exit $code, stdout '$out'"
fi

fixture
plan "$M" net draft $'### ADDED\n- **R-NET-02** THE SYSTEM SHALL z.\n### MODIFIED\nnone'
run "$M" check
if [ "$code" -eq 1 ] && [ "$out" = "DUPLICATE R-NET-02: docs/SPEC.md, plan net" ]; then
  ok S5.2
else
  bad S5.2 "exit $code, stdout '$out'"
fi

fixture
echo '- **R-NET-03** THE SYSTEM SHALL c.' >> "$M/docs/SPEC.md"
plan "$M" cache approved $'### ADDED\n- **R-NET-03** THE SYSTEM SHALL c.'
mkdir -p "$(ledger_dir)"
echo 'R-NET-03 cache 2026-01-01' > "$(ledger_dir)/ids.log"
run "$M" check
if [ "$code" -eq 0 ] && [ -z "$out" ]; then
  ok S5.3
else
  bad S5.3 "exit $code, stdout '$out'"
fi

fixture
plan "$M" mod draft $'### MODIFIED\n- **R-NET-01**\n  - Was: a\n  - Now: b\n### REMOVED\n- **R-NET-02** Reason: x. Migration: y. Record: D-03.'
run "$M" check
if [ "$code" -eq 0 ]; then
  ok S5.4
else
  bad S5.4 "exit $code, stdout '$out'"
fi

fixture
printf '%s\n' \
  '## D-02: b (2026-01-01)' 'Status: accepted' \
  '## D-02: again (2026-01-01)' 'Status: accepted' > "$M/docs/DECISIONS.md"
run "$M" check
if [ "$code" -eq 1 ] && [ "$out" = "DUPLICATE D-02: docs/DECISIONS.md, docs/DECISIONS.md" ]; then
  ok S5.5
else
  bad S5.5 "exit $code, stdout '$out'"
fi

fixture
plan "$M" amend draft '- **C-03 SHOULD** z.'
run "$M" check
if [ "$code" -eq 1 ] && printf '%s\n' "$out" | grep -q 'DUPLICATE C-03:'; then
  ok S5.6
else
  bad S5.6 "exit $code, stdout '$out'"
fi

fixture
plan "$M" old done '## D-02: again (2026-01-01)'
run "$M" check
if [ "$code" -eq 0 ]; then
  ok S5.7
else
  bad S5.7 "exit $code, stdout '$out'"
fi

fixture
worktree
echo '- **R-NET-03** THE SYSTEM SHALL wt2.' >> "$T/wt2/docs/SPEC.md"
git -C "$T/wt2" commit -q -a -m wt2-spec
echo '- **R-NET-03** THE SYSTEM SHALL main.' >> "$M/docs/SPEC.md"
run "$M" check
case "$out" in
  "DUPLICATE R-NET-03:"*"docs/SPEC.md"*"wt2/docs/SPEC.md"*) found=1 ;;
  *) found=0 ;;
esac
if [ "$code" -eq 1 ] && [ "$found" -eq 1 ]; then
  ok S5.8
else
  bad S5.8 "exit $code, stdout '$out'"
fi

# ---- S6: a folder that is not a git repo keeps the ledger in .principia/ ----

# plain_copy: copy the fixture's files (not .git) to T/plain.
plain_copy() {
  mkdir -p "$T/plain"
  cp -r "$M/docs" "$M/AGENTS.md" "$T/plain/"
}

fixture
plain_copy
run "$T/plain" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-04" ] && [ -f "$T/plain/.principia/ids.log" ]; then
  ok S6.1
else
  bad S6.1 "exit $code, stdout '$out', ledger present: $([ -f "$T/plain/.principia/ids.log" ] && echo yes || echo no)"
fi

fixture
plain_copy
parallel "$T/plain"
if [ "$got" = "$want" ]; then
  ok S6.2
else
  bad S6.2 "ids '$got'"
fi

# ---- S7: the lock survives a crash and a race ----

fixture
LD="$(ledger_dir)"
mkdir -p "$LD/ids.lock"
touch -d '60 seconds ago' "$LD/ids.lock"
run "$M" take D
if [ "$code" -eq 0 ] && [ "$out" = "D-04" ]; then
  ok S7.1
else
  bad S7.1 "exit $code, stdout '$out', stderr '$err'"
fi

fixture
LD="$(ledger_dir)"
mkdir -p "$LD/ids.lock"
echo 1 > "$LD/ids.lock/owner"
before="$(ledger_state "$LD/ids.log")"
t0="$(date +%s)"
run "$M" take D
t1="$(date +%s)"
elapsed=$((t1 - t0))
after="$(ledger_state "$LD/ids.log")"
if [ "$code" -eq 1 ] && printf '%s\n' "$err" | grep -q 'lock busy' && [ "$elapsed" -ge 7 ] && [ "$elapsed" -le 13 ] && [ "$before" = "$after" ]; then
  ok S7.2
else
  bad S7.2 "exit $code, stderr '$err', elapsed ${elapsed}s, ledger before '$before' after '$after'"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
