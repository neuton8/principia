#!/usr/bin/env bash
# changes.sh: the one script that knows where a change's files live (root, places, check, LFS, archive, drop).
#
# Usage: changes.sh [-r <root>] <command> [args]
#   root                                  print the absolute project root
#   path <slug> <kind> [name]             print the place: plan|tree|red|stories -> docs/changes/<slug>/<kind>.md;
#                                         decisions|notes -> docs/changes/<slug>/<kind>/[name]; prototype -> prototypes/<slug>/[name]
#   check <slug>                          print one line "<from> -> <to>" per misplaced file, sorted by <from>
#   lfs status                            print unset, lfs, ignored or no-git
#   lfs on | lfs off                      write the LFS lines to .gitattributes | the ignore lines to .gitignore
#   archive <slug> [--date YYYY-MM-DD]    move docs/changes/<slug> and prototypes/<slug> to their archive/<date>-<slug>, rewrite links
#   drop <slug> [--yes]                   print every file of both folders, sorted; with --yes delete both folders
# Without -r the root comes from the root rule: the git top level, else the nearest folder (up to $HOME or /)
# holding docs/changes/ or docs/BACKLOG.md. Paths it prints are relative to the root, except root.
# Exit codes: 0 done; 1 refused; 2 usage; 3 no root or no git; 4 git-lfs missing.
set -u
export LC_ALL=C

usage() {
  echo "usage: changes.sh [-r <root>] <command> [args]" >&2
  echo "commands: root path check lfs archive drop" >&2
  exit 2
}

ROOT=""

# find_root: print the project root, or print the no-root lines and exit 3.
find_root() {
  local d home start
  ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" && return 0
  start="$(pwd -P)"
  d="$start"
  home="$(cd "${HOME:-/}" 2>/dev/null && pwd -P)"
  while :; do
    if [ -d "$d/docs/changes" ] || [ -f "$d/docs/BACKLOG.md" ]; then
      ROOT="$d"
      return 0
    fi
    if [ "$d" = "$home" ] || [ "$d" = "/" ]; then
      break
    fi
    d="$(dirname "$d")"
  done
  echo "changes.sh: no project root from $start"
  echo "choices: git init $start | use $start without git | another folder"
  exit 3
}

valid_slug() {
  printf '%s' "$1" | grep -Eq '^[a-z0-9][a-z0-9-]*$'
}

cmd_path() {
  [ $# -ge 2 ] && [ $# -le 3 ] || usage
  local slug="$1" kind="$2" name="${3:-}"
  valid_slug "$slug" || usage
  case "$kind" in
    plan|tree|red|stories) [ $# -eq 2 ] || usage; echo "docs/changes/$slug/$kind.md" ;;
    decisions|notes) echo "docs/changes/$slug/$kind/$name" ;;
    prototype) echo "prototypes/$slug/$name" ;;
    *) usage ;;
  esac
}

cmd_check() {
  [ $# -eq 1 ] || usage
  local slug="$1" dir rel to bad=0 f
  valid_slug "$slug" || usage
  dir="$ROOT/docs/changes/$slug"
  if [ ! -d "$dir" ]; then
    echo "no such change: $slug"
    exit 1
  fi
  while IFS= read -r f; do
    rel="${f#"$dir"/}"
    to=""
    if [ -s "$f" ] && ! grep -Iq . "$f" 2>/dev/null; then
      to="prototypes/$slug/${rel#prototypes/}"
    else
      case "$rel" in
        prototypes/*) to="prototypes/$slug/${rel#prototypes/}" ;;
        plan.md|tree.md|red.md|stories.md|decisions/*|notes/*) ;;
        mapping.md|proposal/*)
          case "$slug" in
            constitution-*|specify-adopt) ;;
            *) to="docs/changes/$slug/notes/$rel" ;;
          esac ;;
        *) to="docs/changes/$slug/notes/$rel" ;;
      esac
    fi
    if [ -n "$to" ]; then
      echo "docs/changes/$slug/$rel -> $to"
      bad=1
    fi
  done < <(find "$dir" -type f | sort)
  [ "$bad" -eq 0 ] || exit 1
}

BIN_EXTS="png jpg jpeg gif webp bmp tif tiff psd exr hdr mp4 mov webm mkv avi wav mp3 ogg flac glb fbx blend obj stl 3mf usdz pdf zip 7z tar gz"

# ends_nl <file>: add a final newline to a non-empty file that lacks one, so appended lines start on their own line.
ends_nl() {
  [ ! -s "$1" ] || [ -z "$(tail -c 1 "$1")" ] || echo >> "$1"
}

has_git() {
  git -C "$ROOT" rev-parse --show-toplevel >/dev/null 2>&1
}

# lfs_state: print unset, lfs, ignored or no-git.
lfs_state() {
  if ! has_git; then
    echo "no-git"
  elif [ -f "$ROOT/.gitattributes" ] && grep -qxF 'prototypes/**/*.png filter=lfs diff=lfs merge=lfs -text' "$ROOT/.gitattributes"; then
    echo "lfs"
  elif [ -f "$ROOT/.gitignore" ] && grep -qxF 'prototypes/**/*.png' "$ROOT/.gitignore"; then
    echo "ignored"
  else
    echo "unset"
  fi
}

cmd_lfs() {
  [ $# -eq 1 ] || usage
  local state ext
  case "$1" in
    status) lfs_state ;;
    on)
      state="$(lfs_state)"
      case "$state" in
        no-git) echo "changes.sh: no git repository"; exit 3 ;;
        ignored) echo "changes.sh: prototypes are ignored; edit .gitignore to switch"; exit 1 ;;
        lfs) exit 0 ;;
      esac
      if ! git lfs version >/dev/null 2>&1; then
        echo "changes.sh: git-lfs is not installed"
        exit 4
      fi
      ends_nl "$ROOT/.gitattributes"
      {
        echo "# principia: binary prototypes through Git LFS (changes.sh lfs on)"
        for ext in $BIN_EXTS; do
          echo "prototypes/**/*.$ext filter=lfs diff=lfs merge=lfs -text"
        done
      } >> "$ROOT/.gitattributes"
      if ! (cd "$ROOT" && git lfs install --local >/dev/null 2>&1); then
        echo "changes.sh: warning: git lfs install --local failed; install the LFS pre-push hook by hand (git lfs update --manual)"
      fi
      ;;
    off)
      state="$(lfs_state)"
      case "$state" in
        no-git) echo "changes.sh: no git repository"; exit 3 ;;
        lfs) echo "changes.sh: prototypes go through LFS; edit .gitattributes to switch"; exit 1 ;;
        ignored) exit 0 ;;
      esac
      ends_nl "$ROOT/.gitignore"
      {
        echo "# principia: binary prototypes stay on disk (changes.sh lfs off)"
        for ext in $BIN_EXTS; do
          echo "prototypes/**/*.$ext"
        done
      } >> "$ROOT/.gitignore"
      ;;
    *) usage ;;
  esac
}

cmd_archive() {
  local slug date="" docs_to proto_to f
  [ $# -ge 1 ] || usage
  slug="$1"
  shift
  while [ $# -gt 0 ]; do
    case "$1" in
      --date) [ $# -ge 2 ] || usage; date="$2"; shift 2 ;;
      *) usage ;;
    esac
  done
  valid_slug "$slug" || usage
  [ "$slug" != "archive" ] || usage
  [ -n "$date" ] || date="$(date +%F)"
  printf '%s' "$date" | grep -Eq '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' || usage
  if [ ! -d "$ROOT/docs/changes/$slug" ]; then
    echo "no such change: $slug"
    exit 1
  fi
  docs_to="docs/changes/archive/$date-$slug"
  proto_to="prototypes/archive/$date-$slug"
  for f in "$docs_to" "$proto_to"; do
    if [ -e "$ROOT/$f" ]; then
      echo "changes.sh: already archived: $f"
      exit 1
    fi
  done
  mkdir -p "$ROOT/docs/changes/archive"
  mv "$ROOT/docs/changes/$slug" "$ROOT/$docs_to" || exit 1
  if [ -d "$ROOT/prototypes/$slug" ]; then
    mkdir -p "$ROOT/prototypes/archive"
    mv "$ROOT/prototypes/$slug" "$ROOT/$proto_to" || exit 1
  fi
  while IFS= read -r -d '' f; do
    if grep -Iq . "$f" 2>/dev/null; then
      sed -E -i "s#(^|[^A-Za-z0-9_.-])docs/changes/$slug/#\1docs/changes/archive/$date-$slug/#g; s#(^|[^A-Za-z0-9_./-])prototypes/$slug/#\1prototypes/archive/$date-$slug/#g" "$f"
    fi
  done < <(find "$ROOT/$docs_to" -type f -print0)
  echo "$docs_to"
  [ ! -d "$ROOT/$proto_to" ] || echo "$proto_to"
}

cmd_drop() {
  local slug yes=0 dirs=() d
  [ $# -ge 1 ] && [ $# -le 2 ] || usage
  slug="$1"
  shift
  if [ $# -eq 1 ]; then
    [ "$1" = "--yes" ] || usage
    yes=1
  fi
  valid_slug "$slug" || usage
  [ "$slug" != "archive" ] || usage
  for d in "docs/changes/$slug" "prototypes/$slug"; do
    [ ! -d "$ROOT/$d" ] || dirs+=("$d")
  done
  if [ "${#dirs[@]}" -eq 0 ]; then
    echo "no such change: $slug"
    exit 1
  fi
  (cd "$ROOT" && find "${dirs[@]}" -type f | sort)
  if [ "$yes" -eq 1 ]; then
    for d in "${dirs[@]}"; do
      rm -rf "${ROOT:?}/$d"
    done
  fi
}

while [ $# -gt 0 ]; do
  case "$1" in
    -r) [ $# -ge 2 ] || usage; ROOT="$2"; shift 2 ;;
    -*) usage ;;
    *) break ;;
  esac
done
[ $# -ge 1 ] || usage
CMD="$1"
shift

case "$CMD" in
  root|path|check|lfs|archive|drop) ;;
  *) usage ;;
esac
if [ -n "$ROOT" ]; then ROOT="${ROOT%/}"; else find_root; fi

case "$CMD" in
  root) echo "$ROOT" ;;
  path) cmd_path "$@" ;;
  check) cmd_check "$@" ;;
  lfs) cmd_lfs "$@" ;;
  archive) cmd_archive "$@" ;;
  drop) cmd_drop "$@" ;;
esac
