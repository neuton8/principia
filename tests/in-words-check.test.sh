#!/usr/bin/env bash
# S6: check-in-words.sh finds missing and misplaced In-words paragraphs.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CHECK="$ROOT/skills/grill/check-in-words.sh"
FIX="$ROOT/tests/fixtures/in-words"

pass=0
fail=0

ok() {
  echo "ok $1"
  pass=$((pass + 1))
}

bad() {
  echo "FAIL $1: $2"
  fail=$((fail + 1))
}

# run_check <path...>: sets code, stdout, stderr.
run_check() {
  local out err
  out="$(mktemp)"
  err="$(mktemp)"
  bash "$CHECK" "$@" >"$out" 2>"$err"
  code=$?
  stdout="$(cat "$out")"
  stderr="$(cat "$err")"
  rm -f "$out" "$err"
}

# case_ok <id> <fixture>: exit 0 and no output.
case_ok() {
  local id="$1" fixture="$2" code stdout stderr
  run_check "$FIX/$fixture"
  if [ "$code" -eq 0 ] && [ -z "$stdout" ] && [ -z "$stderr" ]; then
    ok "$id"
  else
    bad "$id" "exit $code, output $(printf '%s\n%s\n' "$stdout" "$stderr" | grep -m1 .)"
  fi
}

# case_bad <id> <fixture> <substring> [<absent>]: exit 1, every stdout line has the finding
# shape, stdout contains the substring and, when given, does not contain <absent>.
case_bad() {
  local id="$1" fixture="$2" want="$3" absent="${4:-}" code stdout stderr
  run_check "$FIX/$fixture"
  if [ "$code" -eq 1 ] \
    && printf '%s\n' "$stdout" | grep -qF -- "$want" \
    && [ -z "$(printf '%s\n' "$stdout" | grep -vE '^.*iw-0[0-9]-[a-z-]*\.md:[0-9]+: (missing|misplaced) eq\. \([0-9]+\)')" ] \
    && { [ -z "$absent" ] || ! printf '%s\n' "$stdout" | grep -qF -- "$absent"; }; then
    ok "$id"
  else
    bad "$id" "exit $code, output $(printf '%s\n%s\n' "$stdout" "$stderr" | grep -m1 .)"
  fi
}

case_ok  S6.1 iw-01-complete.md
case_bad S6.2 iw-02-missing.md 'missing eq. (2)'
case_bad S6.3 iw-03-glued.md 'misplaced eq. (1)'
case_bad S6.4 iw-04-after-source.md 'misplaced eq. (1)'
case_bad S6.5 iw-05-adjacent.md 'missing eq. (1)' 'eq. (2)'
case_ok  S6.6 iw-06-one-line.md
case_ok  S6.7 iw-07-no-equations.md

# S6.8: exit 2 for no argument and for a missing file; both must hold.
run_check
code_none=$code
run_check "$FIX/does-not-exist.md"
code_missing=$code
if [ "$code_none" -eq 2 ] && [ "$code_missing" -eq 2 ]; then
  ok S6.8
else
  bad S6.8 "no argument exit $code_none, missing file exit $code_missing, both must be 2"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
