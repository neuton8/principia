#!/usr/bin/env bash
# Publish docs/wiki/ into a checkout of the repository's GitHub wiki.
#
# Usage: scripts/wiki-sync.sh <source dir> <wiki checkout> <repo URL> <branch>
#   e.g. scripts/wiki-sync.sh docs/wiki /tmp/wiki https://github.com/OWNER/REPO master
#
# docs/wiki/ is the source of truth; the wiki is generated and every *.md in the
# checkout is replaced. Pages: README.md -> Home, commands.md -> Commands, ...
# Links: ./x.md#a -> <repo>/wiki/X#a, ./README.md -> <repo>/wiki/Home,
# ../../<path> -> <repo>/blob/<branch>/<path>. The first "# " heading is dropped
# (the wiki shows the page name as the title). Commits nothing.
set -euo pipefail

if [ $# -ne 4 ]; then
  echo "usage: $0 <source dir> <wiki checkout> <repo URL> <branch>" >&2
  exit 2
fi
src=$1 dst=$2 repo=${3%/} branch=$4
wiki="$repo/wiki"
blob="$repo/blob/$branch"

page() {
  local b
  b=$(basename "$1" .md)
  if [ "$b" = README ]; then echo Home; else echo "${b^}"; fi
}

find "$dst" -maxdepth 1 -name '*.md' -delete

pages=()
for f in "$src"/*.md; do
  name=$(page "$f")
  pages+=("$name")
  sed -E \
    -e '1{/^# /d}' \
    -e "s|\]\(\./README\.md|]($wiki/Home|g" \
    -e "s|\]\(\./([A-Za-z0-9_-]+)\.md|]($wiki/\u\1|g" \
    -e "s|\]\(\.\./\.\./|]($blob/|g" \
    "$f" > "$dst/$name.md"
done

{
  echo '**principia**'
  echo
  echo "- [Home]($wiki/Home)"
  for p in "${pages[@]}"; do
    [ "$p" = Home ] || echo "- [$p]($wiki/$p)"
  done
} > "$dst/_Sidebar.md"

echo "Generated from [\`docs/wiki/\`]($blob/docs/wiki) on every push. Edit the files there: changes made here are overwritten." > "$dst/_Footer.md"

echo "wrote ${#pages[@]} pages to $dst"
