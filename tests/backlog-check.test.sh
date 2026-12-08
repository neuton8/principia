#!/usr/bin/env bash
# S3: the board check accepts valid boards and rejects broken ones; S6: nothing always loaded.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CHECK="$ROOT/skills/propositions/check-board.sh"
FIX="$ROOT/tests/fixtures/backlog"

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

run_check() {
  local out err
  out="$(mktemp)"
  err="$(mktemp)"
  bash "$CHECK" "$FIX/$1" >"$out" 2>"$err"
  code=$?
  stdout="$(cat "$out")"
  stderr="$(cat "$err")"
  rm -f "$out" "$err"
}

# case_ok <id> <fixture>: exit 0 and no output.
case_ok() {
  local id="$1" fixture="$2" code stdout stderr
  run_check "$fixture"
  if [ "$code" -eq 0 ] && [ -z "$stdout" ] && [ -z "$stderr" ]; then
    ok "$id"
  else
    bad "$id" "exit $code, output $(printf '%s\n%s\n' "$stdout" "$stderr" | grep -m1 .)"
  fi
}

# case_bad <id> <fixture> <substring>: exit 1 and stdout contains the substring.
case_bad() {
  local id="$1" fixture="$2" want="$3" code stdout stderr
  run_check "$fixture"
  if [ "$code" -eq 1 ] && printf '%s\n' "$stdout" | grep -qF -- "$want"; then
    ok "$id"
  else
    bad "$id" "exit $code, output $(printf '%s\n%s\n' "$stdout" "$stderr" | grep -m1 .)"
  fi
}

case_ok  S3.1  s3-01-seeded.md
case_ok  S3.2  s3-02-footer.md
case_ok  S3.3  s3-03-complete.md
case_ok  S3.4  s3-04-empty.md
case_bad S3.5  s3-05-basic.md 'kanban-plugin: board'
case_bad S3.6  s3-06-colon-tags.md 'malformed card'
case_bad S3.7  s3-07-dataview.md '::'
case_bad S3.8  s3-08-duplicate-id.md 'duplicate I-02'
case_bad S3.9  s3-09-planned-no-plan.md 'Planned card without #plan'
case_bad S3.10 s3-10-x-outside-done.md '[x] only and always in Done'
case_bad S3.11 s3-11-wrong-columns.md 'columns are'
case_bad S3.12 s3-12-two-space-detail.md 'unexpected line'
case_bad S3.13 s3-13-blank-between-cards.md 'blank line between two cards'
case_bad S3.14 s3-14-repeated-tag.md 'repeated tag'

case_ok  S1.1 g-ship.md
case_ok  S1.2 g1-02-touches.md
case_bad S1.3 g1-03-unknown.md 'unknown card I-99'
case_bad S1.4 g1-04-self.md 'needs itself'
case_bad S1.5 g1-05-cycle.md 'cycle: '
case_bad S1.6 g1-06-no-label.md 'malformed needs'
case_bad S1.7 g1-07-needs-dropped.md 'needs a dropped card'
case_bad S1.8 g1-08-executing-ideas.md '#executing only in Planned'
case_bad S1.9 g1-09-touches-no-files.md 'malformed touches'

# S6.1: SKILL.md exists with the exact frontmatter shape.
skill="$ROOT/skills/propositions/SKILL.md"
if [ -f "$skill" ] \
  && [ "$(sed -n 1p "$skill")" = '---' ] \
  && [ "$(sed -n 6p "$skill")" = '---' ] \
  && sed -n 2p "$skill" | grep -qE '^name: propositions$' \
  && sed -n 3p "$skill" | grep -qE '^description: .+' \
  && [ "$(sed -n 4p "$skill")" = 'disable-model-invocation: true' ] \
  && sed -n 5p "$skill" | grep -qE '^argument-hint: .+'; then
  ok S6.1
else
  bad S6.1 "skills/propositions/SKILL.md missing or its frontmatter is not name, description, disable-model-invocation, argument-hint"
fi

# S6.2: the always-loaded hook carries no /propositions or backlog text (no always-loaded tokens for /propositions).
hook="${HOOK:-$ROOT/hooks/register.tsx}"
if [ -f "$hook" ] && ! grep -qiE '/propositions|backlog' "$hook"; then
  ok S6.2
else
  bad S6.2 "hooks/register.tsx mentions /propositions or the backlog"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
