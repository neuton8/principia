#!/usr/bin/env bash
# ids.sh: hand out R-, D- and C-IDs without collisions, and find duplicates.
# Usage: ids.sh take <R-PFX|D|C> [count] [slug]   print count new IDs, one per line
#        ids.sh check                            print DUPLICATE lines
# Exit: 0 ok, 1 lock busy or duplicates found, 2 usage error.
#
# State: in a git repo the ledger lives in <git-common-dir>/principia/ids.log, shared by every
# worktree; elsewhere it is <folder>/.principia/ids.log. "take" is the only writer. "check" writes nothing.
set -u
export LC_ALL=C

usage() {
  echo "usage: ids.sh take <R-PFX|D|C> [count] [slug]" >&2
  echo "       ids.sh check" >&2
  exit 2
}

HELD=""
LOCK=""

cleanup() {
  [ -n "$HELD" ] && { rm -f "$LOCK/owner"; rmdir "$LOCK" 2>/dev/null; }
  return 0
}
trap cleanup EXIT
trap 'exit 1' INT TERM HUP

INGIT=0
if ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" && [ -n "$ROOT" ]; then
  INGIT=1
else
  ROOT="$(bash "$(dirname "$0")/../grill/changes.sh" root 2>/dev/null)" || ROOT="$(pwd)"
fi

LEDGERS=()
if [ "$INGIT" -eq 1 ]; then
  COMMON="$(git rev-parse --git-common-dir 2>/dev/null)"
  COMMON="$(cd "$COMMON" && pwd -P)"
  DIR="$COMMON/principia"
else
  DIR="$ROOT/.principia"
fi
LEDGER="$DIR/ids.log"
LOCK="$DIR/ids.lock"

# find_ledgers: the ledgers that exist now (read again under the lock, since another run may have made one).
find_ledgers() {
  LEDGERS=()
  [ -f "$LEDGER" ] && LEDGERS+=("$LEDGER")
  if [ "$INGIT" -eq 1 ] && [ -f "$ROOT/.principia/ids.log" ]; then
    LEDGERS+=("$ROOT/.principia/ids.log")
  fi
  return 0
}

# The worktrees: the main one first. Without git, the folder alone.
WTS=()
if [ "$INGIT" -eq 1 ]; then
  while IFS= read -r line; do
    [ -n "$line" ] && WTS+=("$line")
  done < <(git worktree list --porcelain 2>/dev/null | sed -n 's/^worktree //p')
fi
[ "${#WTS[@]}" -gt 0 ] || WTS=("$ROOT")

# Takes the lock: mkdir, retried every 0.1 s for up to 10 s; a lock directory older than 30 s is stale.
# Some mkdir builds (uutils) report success to two racing callers, so the directory is only the
# lock's home: the holder is whoever creates "$LOCK/owner" with the shell's exclusive redirect (set -C).
acquire_lock() {
  local tries=0 m now
  while :; do
    mkdir "$LOCK" 2>/dev/null
    if ( set -C; : > "$LOCK/owner" ) 2>/dev/null; then
      HELD=1
      return 0
    fi
    m="$(stat -c %Y "$LOCK" 2>/dev/null || stat -f %m "$LOCK" 2>/dev/null)" || m=""
    now="$(date +%s)"
    case "$m" in
      ''|*[!0-9]*) ;;
      *) if [ $((now - m)) -gt 30 ]; then rmdir "$LOCK" 2>/dev/null || rm -rf "$LOCK"; continue; fi ;;
    esac
    tries=$((tries + 1))
    [ "$tries" -le 100 ] || return 1
    sleep 0.1
  done
}

# highest <kind>: the largest number used for the kind in any worktree or ledger (0 when none).
highest() {
  local kind="$1" w p f top paths=() found
  find_ledgers
  for w in "${WTS[@]}"; do
    for p in docs/SPEC.md docs/spec docs/DECISIONS.md AGENTS.md docs/changes; do
      [ -e "$w/$p" ] && paths+=("$w/$p")
    done
  done
  found="$(
    if [ "${#paths[@]}" -gt 0 ]; then
      grep -rhoE "\b$kind-[0-9]{2,}" "${paths[@]}" 2>/dev/null
    fi
    if [ "${#LEDGERS[@]}" -gt 0 ]; then
      for f in "${LEDGERS[@]}"; do
        awk '{ print $1 }' "$f" | grep -E "^$kind-[0-9]{2,}$"
      done
    fi
  )"
  top="$(printf '%s\n' "$found" | sed -n "s/^$kind-\([0-9][0-9]*\)$/\1/p" | sort -n | tail -n 1)"
  [ -n "$top" ] || top=0
  echo $((10#$top))
}

cmd_take() {
  [ $# -ge 1 ] && [ $# -le 3 ] || usage
  local kind="$1" count="${2:-1}" slug="${3:--}" max i id
  case "$kind" in
    D|C) ;;
    R-*) printf '%s\n' "${kind#R-}" | grep -qE '^[A-Z][A-Z0-9]{1,4}$' || usage ;;
    *) usage ;;
  esac
  printf '%s\n' "$count" | grep -qE '^[1-9][0-9]*$' || usage
  slug="$(printf '%s' "$slug" | tr -s '[:space:]' '-')"
  [ -n "$slug" ] || slug="-"

  mkdir -p "$DIR" || { echo "ids.sh: cannot create $DIR" >&2; exit 1; }
  acquire_lock || { echo "ids.sh: lock busy" >&2; exit 1; }
  max="$(highest "$kind")"
  i=1
  while [ "$i" -le "$count" ]; do
    id="$(printf '%s-%02d' "$kind" $((max + i)))"
    echo "$id $slug $(date +%F)" >> "$LEDGER"
    echo "$id"
    i=$((i + 1))
  done
}

# defs: print one record per definition found, tab separated.
#   M <id> <worktree index> <place> <text>   a merged definition
#   P <id> <slug> <place>                    a definition in an open plan
#   L <id> <slug>                            a ledger line
defs() {
  local wi=0 w prefix f rel slug
  for w in "${WTS[@]}"; do
    prefix=""
    [ "$wi" -eq 0 ] || prefix="$(basename "$w")/"
    for f in "$w/docs/SPEC.md" "$w"/docs/spec/*.md; do
      [ -f "$f" ] || continue
      awk -v wi="$wi" -v place="$prefix${f#"$w"/}" '
        /^- \*\*R-[A-Z][A-Z0-9]*-[0-9][0-9]+\*\*/ {
          s = $0; sub(/^- \*\*/, "", s)
          id = s; sub(/\*\*.*/, "", id)
          t = s; sub(/^[^*]*\*\*/, "", t); gsub(/\t/, " ", t)
          printf "M\t%s\t%s\t%s\t%s\n", id, wi, place, t
        }' "$f"
    done
    if [ -f "$w/docs/DECISIONS.md" ]; then
      awk -v wi="$wi" -v place="$prefix""docs/DECISIONS.md" '
        /^## D-[0-9][0-9]+:/ {
          s = substr($0, 4)
          id = s; sub(/:.*/, "", id)
          t = s; sub(/^[^:]*:/, "", t); gsub(/\t/, " ", t)
          printf "M\t%s\t%s\t%s\t%s\n", id, wi, place, t
        }' "$w/docs/DECISIONS.md"
    fi
    if [ -f "$w/AGENTS.md" ]; then
      awk -v wi="$wi" -v place="$prefix""AGENTS.md" '
        /^- \*\*C-[0-9][0-9]+ (MUST|SHOULD)\*\*/ {
          s = $0; sub(/^- \*\*/, "", s)
          id = s; sub(/ .*/, "", id)
          t = s; sub(/^[^*]*\*\*/, "", t); gsub(/\t/, " ", t)
          printf "M\t%s\t%s\t%s\t%s\n", id, wi, place, t
        }' "$w/AGENTS.md"
    fi
    for f in "$w"/docs/changes/*/plan.md; do
      [ -f "$f" ] || continue
      slug="$(basename "$(dirname "$f")")"
      awk -v slug="$slug" '
        function emit(id) { printf "P\t%s\t%s\tplan %s\n", id, slug, slug }
        NR == 1 { if ($0 == "---") fm = 1; else exit; next }
        fm == 1 {
          if ($0 == "---") { fm = 2; act = (st == "draft" || st == "approved"); if (!act) exit }
          else if ($0 ~ /^status:/) {
            st = $0; sub(/^status:[ \t]*/, "", st); gsub("[\"\047]", "", st); sub(/[ \t#\r].*/, "", st)
          }
          next
        }
        fm == 2 {
          if ($0 ~ /^#/) {
            added = ($0 ~ /^### ADDED/)
            if ($0 ~ /^## D-[0-9][0-9]+:/) { s = substr($0, 4); sub(/:.*/, "", s); emit(s) }
            next
          }
          if (added && $0 ~ /^- \*\*R-[A-Z][A-Z0-9]*-[0-9][0-9]+\*\*/) {
            s = $0; sub(/^- \*\*/, "", s); sub(/\*\*.*/, "", s); emit(s)
          }
          if ($0 ~ /^- \*\*C-[0-9][0-9]+ (MUST|SHOULD)\*\*/) {
            s = $0; sub(/^- \*\*/, "", s); sub(/ .*/, "", s); emit(s)
          }
        }' "$f"
    done
    wi=$((wi + 1))
  done
  if [ "${#LEDGERS[@]}" -gt 0 ]; then
    for f in "${LEDGERS[@]}"; do
      awk 'NF >= 2 { printf "L\t%s\t%s\n", $1, $2 }' "$f"
    done
  fi
}

cmd_check() {
  [ $# -eq 0 ] || usage
  local out
  find_ledgers
  out="$(defs | awk -F '\t' '
    $1 == "L" { led[$2 SUBSEP $3] = 1; next }
    $1 == "M" {
      id = $2; ids[id] = 1
      k = ++cnt[id SUBSEP $3 SUBSEP $5]
      key = id SUBSEP $5 SUBSEP k
      if (!(key in seen)) { seen[key] = 1; nm[id]++; mp[id, nm[id]] = $4 }
      next
    }
    $1 == "P" {
      id = $2; ids[id] = 1
      key = id SUBSEP $3
      if (!(key in pseen)) { pseen[key] = 1; np[id]++; pp[id, np[id]] = $4; ps[id, np[id]] = $3 }
    }
    END {
      for (id in ids) {
        bad = (nm[id] > 1 || np[id] > 1)
        if (nm[id] >= 1) for (j = 1; j <= np[id]; j++) if (!((id SUBSEP ps[id, j]) in led)) bad = 1
        if (!bad) continue
        for (j = 1; j <= nm[id]; j++) printf "%s\t%s\n", id, mp[id, j]
        for (j = 1; j <= np[id]; j++) printf "%s\t%s\n", id, pp[id, j]
      }
    }' | sort | awk -F '\t' '
      $1 != last { if (NR > 1) printf "\n"; printf "DUPLICATE %s: %s", $1, $2; last = $1; next }
      { printf ", %s", $2 }
      END { if (NR > 0) printf "\n" }')"
  [ -z "$out" ] && exit 0
  printf '%s\n' "$out"
  exit 1
}

[ $# -ge 1 ] || usage
op="$1"
shift
case "$op" in
  take) cmd_take "$@" ;;
  check) cmd_check "$@" ;;
  *) usage ;;
esac
