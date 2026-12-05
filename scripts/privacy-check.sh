#!/usr/bin/env bash
# Refuse personal data in what this repository publishes.
#
# Usage: scripts/privacy-check.sh tree             every tracked text file
#        scripts/privacy-check.sh staged           the lines the next commit adds
#        scripts/privacy-check.sh commits <range>  author and committer e-mails,
#                                                  messages and added lines of <range>
# Exit: 0 clean, 1 personal data found, 2 usage error.
#
# Flags a home folder (/home/<name>/, /Users/<name>/, C:\Users\<name>) and any
# e-mail address except *@users.noreply.github.com, noreply@github.com,
# noreply@anthropic.com, support@github.com (Dependabot's sign-off),
# *@example.com|org|net, git@github.com and GNOME extension UUIDs
# (*.github.io). The test placeholder /home/u/ passes.
# Commits must be authored and committed with a GitHub noreply address.
#
# Your own words to refuse (real name, other projects) go in
# .git/info/privacy-patterns, one extended regex per line, matched without
# case. That file stays on your machine: it is never committed.
set -u
set -f
export LC_ALL=C

HOME_RE='/home/[A-Za-z0-9_-][A-Za-z0-9._-]+/|/Users/[A-Za-z0-9_-][A-Za-z0-9._-]+/|[A-Za-z]:\\Users\\[^\\]+\\'
EMAIL_RE='[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}'
ALLOW_RE='@users\.noreply\.github\.com$|^noreply@github\.com$|^noreply@anthropic\.com$|^support@github\.com$|@example\.(com|org|net)$|^git@github\.com$|\.github\.io$'
COMMIT_EMAIL_RE='@users\.noreply\.github\.com$|^noreply@github\.com$'
LOCAL="$(git rev-parse --git-common-dir 2>/dev/null)/info/privacy-patterns"

tmp="$(mktemp)"
trap 'rm -f "$tmp" "$tmp.p"' EXIT
found=0

# scan: reads "<where>: <text>" lines on stdin, prints every line with personal data.
scan() {
  cat > "$tmp"
  local line e
  if grep -E "$HOME_RE" "$tmp"; then found=1; fi
  while IFS= read -r line; do
    for e in $(printf '%s\n' "$line" | grep -oE "$EMAIL_RE"); do
      if ! printf '%s\n' "$e" | grep -qE "$ALLOW_RE"; then
        printf '%s\n' "$line"
        found=1
        break
      fi
    done
  done < <(grep -E "$EMAIL_RE" "$tmp")
  if [ -s "$LOCAL" ]; then
    grep -vE '^[[:space:]]*(#|$)' "$LOCAL" > "$tmp.p"
    if [ -s "$tmp.p" ] && grep -iEf "$tmp.p" "$tmp"; then found=1; fi
  fi
  return 0
}

# added: turns a unified diff on stdin into "<file>:<line>: <added text>" lines.
added() {
  awk '/^\+\+\+ /{f=substr($0,7); next}
       /^@@/{split($3,a,/[+,]/); n=a[2]; next}
       /^\+/{print f ":" n ": " substr($0,2); n++}'
}

case "${1:-}" in
  tree)
    scan < <(git grep -nI -e '' -- .)
    ;;
  staged)
    scan < <(git diff --cached -U0 --no-color --no-ext-diff | added)
    ;;
  commits)
    [ $# -eq 2 ] || { echo "usage: $0 commits <range>" >&2; exit 2; }
    while read -r c ae ce; do
      for e in "$ae" "$ce"; do
        if ! printf '%s\n' "$e" | grep -qE "$COMMIT_EMAIL_RE"; then
          echo "$c: commit e-mail $e is not a GitHub noreply address"
          found=1
        fi
      done
    done < <(git log --format='%h %ae %ce' $2)
    scan < <(for c in $(git log --format=%h $2); do
      git log -1 --format=%B "$c" | sed "s/^/$c message: /"
      git show --format= -U0 --no-color --no-ext-diff "$c" | added | sed "s/^/$c /"
    done)
    ;;
  *)
    echo "usage: $0 tree | staged | commits <range>" >&2
    exit 2
    ;;
esac

if [ "$found" -ne 0 ]; then
  cat >&2 <<'EOF'

privacy-check: personal data above. Write paths relative to the repository
root, use a placeholder such as /home/u/ or you@example.com, and commit with
your GitHub noreply e-mail (git config user.email <id>+<login>@users.noreply.github.com).
EOF
  exit 1
fi
exit 0
