#!/usr/bin/env bash
# I-19 S1, S3, S5: plans hold paths relative to the repo root.
# Usage: bash tests/plan-paths.test.sh
# Exit codes: 0 all cases pass, 1 at least one case fails.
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
  'bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/propositions/backlog.sh" -b docs/BACKLOG.md start I-19'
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
