#!/usr/bin/env bash
# I-24, I-21: only commands carry Newton's names; the /lectures and /laws skills live in folders named after their commands, and the rule is written down.
# Usage: bash tests/plain-names.test.sh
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

RULE="Only commands carry Newton's names: a skill's folder takes its command's name, and every other folder, file and word stays in plain English."
WIKI="The commands carry Newton's names; the files they write keep plain English names."

# C1: the skill's second line names the command.
got="$(sed -n 2p "$ROOT/skills/lectures/SKILL.md" 2>/dev/null)"
if [ "$got" = "name: lectures" ]; then
  ok C1
else
  bad C1 "line 2 of skills/lectures/SKILL.md is '$got', want 'name: lectures'"
fi

# C2: the old folder is gone.
if [ ! -e "$ROOT/skills/learning" ]; then
  ok C2
else
  bad C2 "skills/learning still exists"
fi

# C3: the new folder holds exactly the five files.
want="GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md RESOURCES-FORMAT.md SKILL.md "
got="$(ls -1 "$ROOT/skills/lectures" 2>/dev/null | sort | tr '\n' ' ')"
if [ "$got" = "$want" ]; then
  ok C3
else
  bad C3 "skills/lectures holds '$got', want '$want'"
fi

# C4: the skill keeps its four path literals.
missing=""
for lit in '~/Documentos/learning/<slug>/' 'MISSION.md' './learning-records/' './lessons/'; do
  if ! grep -qF -- "$lit" "$ROOT/skills/lectures/SKILL.md" 2>/dev/null; then
    missing="$missing $lit"
  fi
done
if [ -z "$missing" ]; then
  ok C4
else
  bad C4 "skills/lectures/SKILL.md lacks:$missing"
fi

# C5: no tracked text file still names skills/learning (change records and the backlog excepted).
hits=""
while IFS= read -r p; do
  f="$ROOT/$p"
  [ -f "$f" ] || continue
  grep -Iq . "$f" 2>/dev/null || continue
  h="$(grep -nF 'skills/learning' "$f" | sed "s|^|$p:|")"
  [ -n "$h" ] && hits="$hits$h"$'\n'
done < <(git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$')
hits="${hits%$'\n'}"
if [ -z "$hits" ]; then
  ok C5
else
  n="$(printf '%s\n' "$hits" | wc -l)"
  bad C5 "$n hits naming skills/learning: $(printf '%s\n' "$hits" | head -n 10 | tr '\n' '|')"
fi

# C6: THIRD_PARTY_NOTICES lists skills/lectures/ and only names folders that exist.
notices="$ROOT/THIRD_PARTY_NOTICES"
why=""
n="$(grep -cF 'skills/lectures/ (SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md,' "$notices" 2>/dev/null)"
[ "$n" = "1" ] || why="the skills/lectures/ line appears ${n:-0} times, want 1;"
dangling=""
while IFS= read -r d; do
  [ -n "$d" ] || continue
  [ -d "$ROOT/$d" ] || dangling="$dangling $d"
done < <(grep -oE 'skills/[A-Za-z0-9_-]+/' "$notices" 2>/dev/null | sort -u)
[ -z "$dangling" ] || why="$why missing folders:$dangling"
if [ -z "$why" ]; then
  ok C6
else
  bad C6 "$why"
fi

# C7: the README states the rule once.
n="$(grep -cF -- "$RULE" "$ROOT/README.md" 2>/dev/null)"
if [ "$n" = "1" ]; then
  ok C7
else
  bad C7 "README.md has the rule ${n:-0} times, want 1"
fi

# C8: the wiki's names section states the sentence once.
n="$(awk '/^## The names$/{s=1;next} /^## /{s=0} s' "$ROOT/docs/wiki/concepts.md" 2>/dev/null | grep -cxF -- "$WIKI")"
if [ "$n" = "1" ]; then
  ok C8
else
  bad C8 "docs/wiki/concepts.md '## The names' has the sentence ${n:-0} times, want 1"
fi

# L1: the laws skill's second line names the command.
got="$(sed -n 2p "$ROOT/skills/laws/SKILL.md" 2>/dev/null)"
if [ "$got" = "name: laws" ]; then
  ok L1
else
  bad L1 "line 2 of skills/laws/SKILL.md is '$got', want 'name: laws'"
fi

# L2: the old folder is gone.
if [ ! -e "$ROOT/skills/constitution" ]; then
  ok L2
else
  bad L2 "skills/constitution still exists"
fi

# L3: the new folder holds exactly the three files.
want="CONSTITUTION-FORMAT.md PRINCIPLES.md SKILL.md "
got="$(ls -1 "$ROOT/skills/laws" 2>/dev/null | sort | tr '\n' ' ')"
if [ "$got" = "$want" ]; then
  ok L3
else
  bad L3 "skills/laws holds '$got', want '$want'"
fi

# L4: the grill's SDD.md keeps the vocabulary the move must not rename.
missing=""
for lit in "grep -qE '^## Constitution \(v' AGENTS.md" '`constitution:` field'; do
  if ! grep -qF -- "$lit" "$ROOT/skills/grill/SDD.md" 2>/dev/null; then
    missing="$missing [$lit]"
  fi
done
if [ -z "$missing" ]; then
  ok L4
else
  bad L4 "skills/grill/SDD.md lacks:$missing"
fi

# L5: no tracked text file still names skills/constitution or ../constitution/ (change records and the backlog excepted).
hits=""
while IFS= read -r p; do
  f="$ROOT/$p"
  [ -f "$f" ] || continue
  grep -Iq . "$f" 2>/dev/null || continue
  h="$(grep -nE 'skills/constitution|\.\./constitution/' "$f" | sed "s|^|$p:|")"
  [ -n "$h" ] && hits="$hits$h"$'\n'
done < <(git -C "$ROOT" ls-files | grep -vE '^docs/changes/|^docs/BACKLOG\.md$|^tests/plain-names\.test\.sh$')
hits="${hits%$'\n'}"
if [ -z "$hits" ]; then
  ok L5
else
  n="$(printf '%s\n' "$hits" | wc -l)"
  bad L5 "$n hits naming the old folder: $(printf '%s\n' "$hits" | head -n 10 | tr '\n' '|')"
fi

# L6: every link into the laws folder reaches a file, and there are at least five.
refs="$( { grep -ohE '\.\./laws/[A-Za-z0-9_.-]+' "$ROOT"/skills/grill/*.md "$ROOT/skills/specify/SKILL.md" 2>/dev/null | sed 's|^\.\./|skills/|'
           grep -ohE 'skills/laws/[A-Za-z0-9_.-]+' "$ROOT/docs/wiki/concepts.md" 2>/dev/null; } )"
if [ -n "$refs" ]; then
  count="$(printf '%s\n' "$refs" | wc -l)"
else
  count=0
fi
absent=""
while IFS= read -r r; do
  [ -n "$r" ] || continue
  [ -f "$ROOT/$r" ] || absent="$absent $r"
done < <(printf '%s\n' "$refs" | sort -u)
if [ "$count" -ge 5 ] && [ -z "$absent" ]; then
  ok L6
else
  bad L6 "$count occurrences (want at least 5); missing files:$absent"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
