#!/usr/bin/env bash
# P1-P9: scripts/privacy-check.sh refuses personal data and passes placeholders.
set -u
export LC_ALL=C

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CHECK="$ROOT/scripts/privacy-check.sh"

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

# The personal strings are built at run time so this file passes the check itself.
H=/home
AT=@
NOREPLY="1+u${AT}users.noreply.github.com"

# fixture: a new git repo M committed with a noreply e-mail.
fixture() {
  M="$(mktemp -d)"
  TMPS+=("$M")
  git -C "$M" init -q
  git -C "$M" config user.email "$NOREPLY"
  git -C "$M" config user.name tester
  git -C "$M" config commit.gpgsign false
  printf '%s\n' 'clean' > "$M/a.md"
  git -C "$M" add -A
  git -C "$M" commit -q -m fixture
}

# expect <case> <want exit> <mode> [args]: runs the check in M.
expect() {
  local name="$1" want="$2" got
  shift 2
  (cd "$M" && bash "$CHECK" "$@") > /dev/null 2>&1
  got=$?
  if [ "$got" -eq "$want" ]; then ok "$name"; else bad "$name" "exit $got, want $want"; fi
}

# P1: this repository's tracked files are clean.
if (cd "$ROOT" && bash "$CHECK" tree) > /dev/null 2>&1; then ok P1; else bad P1 "the repository's own files carry personal data"; fi

# P2: placeholders pass.
fixture
printf '%s\n' "$H/u/.claude" "t${AT}example.com" "$NOREPLY" "git${AT}github.com" "deck${AT}someone.github.io" "\$tmp$H/.local" > "$M/a.md"
git -C "$M" add -A && git -C "$M" commit -q -m placeholders
expect P2 0 tree

# P3: a home folder fails the tree.
printf '%s\n' "see $H/alice/project" >> "$M/a.md"
git -C "$M" add -A && git -C "$M" commit -q -m home
expect P3 1 tree

# P4: an e-mail fails, only once staged.
fixture
printf '%s\n' "bob${AT}corp.com" > "$M/b.md"
expect P4a 0 staged
git -C "$M" add b.md
expect P4b 1 staged

# P5: a local pattern fails without being in the repository.
fixture
printf '%s\n' 'Alice Doe' > "$M/.git/info/privacy-patterns"
printf '%s\n' 'by alice doe' > "$M/c.md"
git -C "$M" add c.md
expect P5 1 staged

# P6: a commit with a noreply e-mail and clean content passes.
fixture
expect P6 0 commits HEAD

# P7: a commit with another e-mail fails.
git -C "$M" -c user.email="bob${AT}corp.com" commit -q --allow-empty -m other
expect P7 1 commits HEAD~1..HEAD

# P8: personal data in a commit message fails.
fixture
git -C "$M" commit -q --allow-empty -m "from $H/alice/x"
expect P8 1 commits HEAD~1..HEAD

# P9: Dependabot's sign-off line in a commit message passes.
fixture
git -C "$M" commit -q --allow-empty -m "Bump x" -m "Signed-off-by: dependabot[bot] <support${AT}github.com>"
expect P9 0 commits HEAD~1..HEAD

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ]
