#!/usr/bin/env bash
# Prints the lines of a plan that hold a path a committed plan must not carry
# (skills/grill/PLAN-FORMAT.md, Rules for the tasks: repo-relative paths).
# Usage: check-paths.sh <plan> <root>
#   <root>: the repository's absolute path, as git rev-parse --show-toplevel prints it.
# A line is flagged when it holds <root> not followed by a name character, a home
# folder (/home/<name>/ or /Users/<name>/ with a name of 2 or more characters, so the
# placeholder /home/u/ passes) or a "cd <absolute dir> &&".
# Exit 0: none. Exit 1: one "<plan>:<line>: <text>" line per flagged line, in file order.
# Exit 2: not exactly two arguments, or no such plan file.
set -u
[ "$#" -eq 2 ] || { echo "usage: check-paths.sh <plan> <root>" >&2; exit 2; }
[ -f "$1" ] || { echo "check-paths: no such file: $1" >&2; exit 2; }
root="${2%/}"
awk -v root="$root" -v f="$1" '
function hasroot(s,   i, c) {
  if (root == "") return 0
  while ((i = index(s, root)) > 0) {
    c = substr(s, i + length(root), 1)
    if (c == "" || c !~ /[A-Za-z0-9._-]/) return 1
    s = substr(s, i + length(root))
  }
  return 0
}
{
  hit = hasroot($0)
  if ($0 ~ /\/home\/[A-Za-z0-9_-][A-Za-z0-9._-]+\//) hit = 1
  if ($0 ~ /\/Users\/[A-Za-z0-9_-][A-Za-z0-9._-]+\//) hit = 1
  if ($0 ~ /(^|[^A-Za-z0-9_])cd[ \t]+\/[^ \t]*[ \t]*&&/) hit = 1
  if (hit) { print f ":" FNR ": " $0; bad = 1 }
}
END { exit bad ? 1 : 0 }' "$1"
