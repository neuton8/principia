#!/usr/bin/env bash
# I-10 S1, S3, S4: the commands carry their Newton names, no old command name is left, and the wiki explains the names.
# Usage: bash tests/command-names.test.sh
# Exit codes: 0 all cases pass, 1 at least one case fails.
set -u
export LC_ALL=C

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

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

N='(ideas|constitution|specify|learning|progress)'
# flag [file...]: prints the lines (grep -n) that name an old command; reads stdin with no file.
flag() {
  grep -nE "(^|[^A-Za-z0-9_./~>-])/$N([^A-Za-z0-9_/-]|\$)|principia:$N([^A-Za-z0-9_-]|\$)|#$N([^A-Za-z0-9_-]|\$)|[Cc][Oo][Mm][Mm][Aa][Nn][Dd]( =|:) '$N'|^name: $N\$" "$@"
}

# case_flag <id> <flagged|clean> <text>: the matcher flags (exit 0) or passes the text.
case_flag() {
  local id="$1" want="$2" text="$3" code
  printf '%s\n' "$text" | flag >/dev/null
  code=$?
  if { [ "$want" = flagged ] && [ "$code" -eq 0 ]; } || { [ "$want" = clean ] && [ "$code" -ne 0 ]; }; then
    ok "$id"
  else
    bad "$id" "expected $want, grep exit $code for: $text"
  fi
}

case_flag S3.1 flagged '/ideas board'
case_flag S3.2 flagged '/principia:specify adopt'
case_flag S3.3 flagged '[/learning](#learning)'
case_flag S3.4 flagged 'Commands#constitution'
case_flag S3.5 flagged "command: 'progress'"
case_flag S3.6 clean 'bash ../ideas/backlog.sh'
case_flag S3.7 clean 'skills/specify/ids.sh'
case_flag S3.8 clean 'hooks/progress/index.tsx'
case_flag S3.9 clean '#plan/docs/changes/progress-export'
case_flag S3.10 clean '<root>/learning-records/'
case_flag S3.11 clean "{ kind: 'progress' }"
case_flag S3.12 clean 'the Ideas column'
case_flag S3.13 clean '## Constitution (v1.0, amended 2026-11-12)'
case_flag S3.14 clean '(#14-learning-the-theory-first)'
case_flag S3.15 clean '/grill I-10'

# S3.16: no tracked text file outside the history names an old command.
NL=$'\n'
hits=""
while IFS= read -r f; do
  [ -f "$ROOT/$f" ] || continue
  grep -Iq . "$ROOT/$f" || continue
  h="$(flag "$ROOT/$f" | sed "s|^|$f:|")"
  [ -n "$h" ] && hits="${hits}${h}$NL"
done < <(git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/command-names\.test\.sh$')
hits="${hits%$NL}"
if [ -z "$hits" ]; then
  ok S3.16
else
  count="$(printf '%s\n' "$hits" | wc -l | tr -d ' ')"
  bad S3.16 "$count lines still name an old command; first 10:"
  printf '%s\n' "$hits" | head -10 | sed 's/^/  /'
fi

# S1.1-S1.4: the skill names.
check_name() {
  local id="$1" file="$2" want="$3" got
  got="$(sed -n 2p "$ROOT/$file" 2>/dev/null)"
  if [ "$got" = "$want" ]; then
    ok "$id"
  else
    bad "$id" "line 2 of $file is '$got', want '$want'"
  fi
}
check_name S1.1 skills/propositions/SKILL.md 'name: propositions'
check_name S1.2 skills/laws/SKILL.md 'name: laws'
check_name S1.3 skills/definitions/SKILL.md 'name: definitions'
check_name S1.4 skills/lectures/SKILL.md 'name: lectures'

# S1.5: the hook command.
n="$(grep -c "^const COMMAND = 'momentum'$" "$ROOT/hooks/progress/index.tsx" 2>/dev/null)"
if [ "$n" = 1 ]; then
  ok S1.5
else
  bad S1.5 "hooks/progress/index.tsx has $n lines \"const COMMAND = 'momentum'\", want 1"
fi

# S4: the wiki names section.
CONCEPTS="$ROOT/docs/wiki/concepts.md"
section="$(awk '/^## The names$/{s=1;next} /^## /{s=0} s' "$CONCEPTS" 2>/dev/null)"

n="$(grep -c '^## The names$' "$CONCEPTS" 2>/dev/null)"
if [ "$n" = 1 ]; then
  ok S4.1
else
  bad S4.1 "docs/wiki/concepts.md has $n '## The names' headings, want 1"
fi

cells="$(printf '%s\n' "$section" | grep '^| `/' | sed -e 's/^| //' -e 's/ |.*$//' -e 's/`//g' | tr '\n' ' ' | sed 's/ $//')"
want='/definitions /laws /propositions /momentum /lectures /principia /grill'
if [ "$cells" = "$want" ]; then
  ok S4.2
else
  bad S4.2 "names section lists '$cells', want '$want'"
fi

n="$(grep -c 'wiki/Concepts#the-names' "$ROOT/README.md" 2>/dev/null)"
if [ "$n" = 2 ]; then
  ok S4.3
else
  bad S4.3 "README.md has $n links to wiki/Concepts#the-names, want 2"
fi

if [ -z "$section" ]; then
  bad S4.4 "the names section is empty"
else
  text="$(printf '%s\n' "$section"; grep 'Concepts#the-names' "$ROOT/README.md")"
  words="$(printf '%s\n' "$text" | grep -inwE 'was|formerly|renamed|previously' | head -3)"
  if [ -z "$words" ]; then
    ok S4.4
  else
    bad S4.4 "history words in the section or the README links: $words"
  fi
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
