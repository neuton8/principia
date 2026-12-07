#!/usr/bin/env bash
# I-26 S4: Closing archives both trees in classic and SDD mode.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PF="$ROOT/skills/grill/PLAN-FORMAT.md"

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

# ---- S4: Closing archives both trees in classic and SDD mode ----

closing_row="$(grep -m1 '^| Closing |' "$PF")"
classic="$(printf '%s\n' "$closing_row" | awk -F ' \\| ' '{print $2}')"
sdd="$(printf '%s\n' "$closing_row" | awk -F ' \\| ' '{print $3}')"
step6="$(awk '/^## Closing/{s=1; next} /^## /{s=0} s && /^6\. /' "$PF")"

if printf '%s\n' "$classic" | grep -qF 'changes.sh" archive'; then
  ok "S4 classic Closing"
else
  bad "S4 classic Closing" "classic Closing cell has no 'changes.sh\" archive': '$classic'"
fi

if { printf '%s\n' "$sdd" | grep -qF 'changes.sh" archive' || printf '%s\n' "$sdd" | grep -qF 'all seven steps'; } && printf '%s\n' "$step6" | grep -qF 'changes.sh" archive'; then
  ok "S4 SDD Closing"
else
  bad "S4 SDD Closing" "SDD Closing cell '$sdd', step 6 '$step6'"
fi

commit_row="$(grep -m1 '^| Commit |' "$PF")"
if printf '%s\n' "$commit_row" | grep -qF 'prototypes/archive/'; then
  ok "S4 commit names both archives"
else
  bad "S4 commit names both archives" "Commit row has no 'prototypes/archive/': '$commit_row'"
fi

if grep -qF 'changes.sh" check <slug>' "$PF"; then
  ok "S4 wave gate checks the layout"
else
  bad "S4 wave gate checks the layout" "PLAN-FORMAT.md has no 'changes.sh\" check <slug>'"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
