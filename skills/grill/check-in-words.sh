#!/usr/bin/env bash
# Checks that every display equation (\tag{n}) of a theory doc has its **In words**: paragraph
# (skills/grill/THEORY-FORMAT.md, Rules).
# Usage: check-in-words.sh <doc>...
# Exit 0: all present and placed. Exit 1: one "<file>:<line>: missing eq. (n)" or
# "<file>:<line>: misplaced eq. (n): <reason>" line per problem, <line> being the line of \tag{n}.
# Exit 2: no argument or a missing file.
set -u
[ "$#" -gt 0 ] || { echo "usage: check-in-words.sh <doc>..." >&2; exit 2; }
for f in "$@"; do
  [ -f "$f" ] || { echo "check-in-words: no such file: $f" >&2; exit 2; }
done
awk '
function tags(s,   n, t) {
  while (match(s, /\\tag[{][^}]*[}]/)) {
    t = substr(s, RSTART + 5, RLENGTH - 6)
    nt++; tn[nt] = t; tl[nt] = FNR
    s = substr(s, RSTART + RLENGTH)
  }
}
function flush(   i, why) {
  if (region) {
    for (i = 1; i <= nt; i++) {
      why = ""
      if (!marker) print FILENAME ":" tl[i] ": missing eq. (" tn[i] ")"
      else if (glued) why = "no blank line after $$"
      else if (after) why = "after the Source line"
      else if (noblank) why = "no blank line before the Source line"
      if (why != "") print FILENAME ":" tl[i] ": misplaced eq. (" tn[i] "): " why
      if (!marker || why != "") err = 1
    }
  }
  region = 0; nt = 0
}
function open_region() {
  region = 1; rfirst = 1; marker = 0; glued = 0; after = 0; noblank = 0
}
FNR == 1 { flush(); fence = 0; inblock = 0; prev = "" }
{
  if ($0 ~ /^ *(```|~~~)/) { fence = !fence }
  else if (fence) { }
  else if (inblock) {
    tags($0)
    if ($0 ~ /[$][$]/) { inblock = 0; open_region() }
  }
  else if ($0 ~ /^ *[$][$]/) {
    flush()
    s = $0; sub(/^ */, "", s); s = substr(s, 3)
    tags($0)
    if (s ~ /[$][$]/) open_region(); else inblock = 1
  }
  else if ($0 ~ /^#/) flush()
  else if (region) {
    if (rfirst && $0 != "" && $0 ~ /^[*][*]In words[*][*]:/) glued = 1
    rfirst = 0
    if ($0 ~ /^[*][*]In words[*][*]:/) marker = 1
    else if ($0 ~ /^(Source:|[*][*]Derived here[*][*])/) {
      if (!marker) after = 1
      else if (prev != "") noblank = 1
    }
  }
  prev = $0
}
END { flush(); exit err }
' "$@"
