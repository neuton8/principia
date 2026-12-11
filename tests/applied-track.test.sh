#!/usr/bin/env bash
# I-11: the /lectures applied track: NUMBERS.md, the ## Track section, the skill text, the docs and the version.
# Usage: bash tests/applied-track.test.sh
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

# A1: NUMBERS-FORMAT.md exists and has the three headings.
f="skills/lectures/NUMBERS-FORMAT.md"
if [ ! -f "$ROOT/$f" ]; then
  bad A1 "$f missing"
else
  why=""
  for h in '## Template' '## Status' '## Rules'; do
    grep -qx -- "$h" "$ROOT/$f" || why="$why lacks heading: $h;"
  done
  if [ -z "$why" ]; then ok A1; else bad A1 "$f:$why"; fi
fi

# A2: NUMBERS-FORMAT.md holds the five field labels and the three status values.
f="skills/lectures/NUMBERS-FORMAT.md"
missing=""
for lit in '- From: ' '- Predicted: ' '- Theory: ' '- Defaults: ' '- Status: ' '`owed`' '`taught (lesson NNNN)`' '`defended (LR-NNNN)`'; do
  grep -qF -- "$lit" "$ROOT/$f" 2>/dev/null || missing="$missing [$lit]"
done
if [ -z "$missing" ]; then ok A2; else bad A2 "$f lacks:$missing"; fi

# A3: MISSION-FORMAT.md template has the five headings in order, and names Applied and Theory-first.
f="skills/lectures/MISSION-FORMAT.md"
got="$(grep -E '^## (Why|Success looks like|Track|Constraints|Out of scope)$' "$ROOT/$f" 2>/dev/null | tr '\n' '|')"
missing=""
for lit in 'Applied: ' 'Theory-first'; do
  grep -qF -- "$lit" "$ROOT/$f" 2>/dev/null || missing="$missing [$lit]"
done
if [ "$got" != "## Why|## Success looks like|## Track|## Constraints|## Out of scope|" ]; then
  bad A3 "template headings are [$got]"
elif [ -n "$missing" ]; then
  bad A3 "$f lacks:$missing"
else
  ok A3
fi

# A4: the skill holds the track vocabulary.
f="skills/lectures/SKILL.md"
missing=""
for lit in '## Track' '`./applied/`' '`NUMBERS.md`' '[NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md)' '`! <command>`' '`taught (lesson NNNN)`' '`defended (LR-NNNN)`' '`Applied: <computation> on <data>`' 'Theory-first' "- Track: left unwritten at the user's request (YYYY-MM-DD)."; do
  grep -qF -- "$lit" "$ROOT/$f" 2>/dev/null || missing="$missing [$lit]"
done
if [ -z "$missing" ]; then ok A4; else bad A4 "$f lacks:$missing"; fi

# A5: the track section sits between section 3 and the workspace section.
f="skills/lectures/SKILL.md"
got="$(grep -E '^## ' "$ROOT/$f" 2>/dev/null | grep -A2 -xF '## 3. Starting a new workspace' | tr '\n' '|')"
if [ "$got" = "## 3. Starting a new workspace|## The applied track|## The workspace|" ]; then
  ok A5
else
  bad A5 "headings after section 3 are [$got]"
fi

# A6: the /lectures section of the commands page names the track.
f="docs/wiki/commands.md"
sec="$(awk '/^## \/lectures$/{s=1; next} /^## /{s=0} s' "$ROOT/$f" 2>/dev/null)"
missing=""
for lit in '`NUMBERS.md`' '`applied/`' '`## Track`'; do
  printf '%s\n' "$sec" | grep -qF -- "$lit" || missing="$missing [$lit]"
done
if [ -z "$missing" ]; then ok A6; else bad A6 "$f /lectures section lacks:$missing"; fi

# A7: pipelines page has the section 16 heading, its table row and the track text.
f="docs/wiki/pipelines.md"
missing=""
grep -qxF -- '## 16. Learning from your own problem' "$ROOT/$f" 2>/dev/null || missing="$missing [heading]"
grep -qxF -- '| 16 | [Learning from your own problem](#16-learning-from-your-own-problem) | `/lectures …` |' "$ROOT/$f" 2>/dev/null || missing="$missing [table row]"
sec="$(awk '/^## 16\. /{s=1; next} /^## /{s=0} s' "$ROOT/$f" 2>/dev/null)"
for lit in '`applied/`' '`NUMBERS.md`'; do
  printf '%s\n' "$sec" | grep -qF -- "$lit" || missing="$missing [$lit]"
done
if [ -z "$missing" ]; then ok A7; else bad A7 "$f lacks:$missing"; fi

# A8: the README row for /lectures names both ways to start.
line="$(grep -F -- '| [`/lectures`]' "$ROOT/README.md" 2>/dev/null | head -n 1)"
if printf '%s\n' "$line" | grep -qF -- 'theory-first or from your own problem and data'; then
  ok A8
else
  bad A8 "README.md /lectures row lacks [theory-first or from your own problem and data]"
fi

# A9: both plugin files carry version 0.29.0.
why=""
for f in .claude-plugin/plugin.json .claude-plugin/marketplace.json; do
  grep -qF -- '"version": "0.29.0"' "$ROOT/$f" 2>/dev/null || why="$why $f"
done
if [ -z "$why" ]; then ok A9; else bad A9 "lacks \"version\": \"0.29.0\":$why"; fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ]
