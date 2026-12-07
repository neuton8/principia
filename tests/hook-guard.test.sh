#!/usr/bin/env bash
# S6.2: the hook guard reports a hook that mentions /propositions or the backlog.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOOK_SRC="$ROOT/hooks/register.tsx"

pass=0
fail=0
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

ok() {
  echo "ok $1"
  pass=$((pass + 1))
}

bad() {
  echo "FAIL $1: got '$2'"
  fail=$((fail + 1))
}

# line <hook-path>: the one S6.2 line the backlog check prints for that hook.
line() {
  HOOK="$1" bash "$ROOT/tests/backlog-check.test.sh" 2>/dev/null | grep -E '^(ok|FAIL) S6\.2( |:|$)'
}

# case_hook <id> <hook-path> <want>: the S6.2 line for <hook-path> must equal <want>.
case_hook() {
  local id="$1" hook="$2" want="$3" got
  got="$(line "$hook")"
  if [ "$got" = "$want" ]; then
    ok "$id"
  else
    bad "$id" "$got"
  fi
}

case_hook S6.2a "$HOOK_SRC" "ok S6.2"

want_bad="FAIL S6.2: hooks/register.tsx mentions /propositions or the backlog"

cp "$HOOK_SRC" "$tmp/b.tsx"
echo '// see /propositions' >> "$tmp/b.tsx"
case_hook S6.2b "$tmp/b.tsx" "$want_bad"

cp "$HOOK_SRC" "$tmp/c.tsx"
echo '// docs/BACKLOG.md' >> "$tmp/c.tsx"
case_hook S6.2c "$tmp/c.tsx" "$want_bad"

cp "$HOOK_SRC" "$tmp/d.tsx"
echo '// run backlog.sh' >> "$tmp/d.tsx"
case_hook S6.2d "$tmp/d.tsx" "$want_bad"

echo "$pass pass, $fail fail"
if [ "$fail" -ne 0 ]; then
  exit 1
fi
exit 0
