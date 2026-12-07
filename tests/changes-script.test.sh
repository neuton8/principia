#!/usr/bin/env bash
# I-26 S1-S5, S7: changes.sh finds the root, places, checks, archives and drops a change's files.
set -u
export LC_ALL=C

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CH="$ROOT/skills/grill/changes.sh"
IDS="$ROOT/skills/definitions/ids.sh"

pass=0
fail=0
TMPS=()

ok() {
  echo "ok $1"
  pass=$((pass + 1))
}

bad() {
  echo "FAIL $1: $2"
  fail=$((fail + 1))
}

cleanup() {
  local d
  for d in "${TMPS[@]:-}"; do
    [ -n "$d" ] && rm -rf "$d"
  done
}
trap cleanup EXIT

# fresh: a new temp dir T (physical path) holding an empty home T/h.
fresh() {
  T="$(mktemp -d)"
  T="$(cd "$T" && pwd -P)"
  TMPS+=("$T")
  mkdir -p "$T/h"
}

# gitfix <name>: fresh, then a git repo G=$T/h/<name> (default G).
gitfix() {
  fresh
  G="$T/h/${1:-G}"
  mkdir -p "$G"
  git init -q "$G"
}

# run <dir> <args>: run changes.sh from <dir>; sets out (stdout) and code.
run() {
  local d="$1"
  shift
  out="$(cd "$d" && HOME="$T/h" GIT_CEILING_DIRECTORIES="$T" bash "$CH" "$@" 2>/dev/null)"
  code=$?
}

# txt <file>: a text file with one line (folders created).
txt() {
  mkdir -p "$(dirname "$1")"
  echo "text" > "$1"
}

# png <file>: a file with PNG bytes (folders created).
png() {
  mkdir -p "$(dirname "$1")"
  printf '\x89PNG\r\n\x1a\n\0\0\0\rIHDR' > "$1"
}

# is <story> <case> <want>: out equals want and exit 0.
is() {
  if [ "$code" -eq 0 ] && [ "$out" = "$3" ]; then
    ok "$1 $2"
  else
    bad "$1 $2" "exit $code, out [$out], want exit 0, [$3]"
  fi
}

# exits <story> <case> <want-code> [<want-out>]: exit code (and stdout, when given) match.
exits() {
  if [ "$code" -ne "$3" ]; then
    bad "$1 $2" "exit $code, want $3 (out [$out])"
  elif [ "$#" -ge 4 ] && [ "$out" != "$4" ]; then
    bad "$1 $2" "exit $code, out [$out], want [$4]"
  else
    ok "$1 $2"
  fi
}

# clean_s <G>: the clean folder of change s.
clean_s() {
  local g="$1"
  txt "$g/docs/changes/s/plan.md"
  txt "$g/docs/changes/s/tree.md"
  txt "$g/docs/changes/s/red.md"
  txt "$g/docs/changes/s/decisions/01-x.md"
  txt "$g/docs/changes/s/notes/interview.md"
}

HAVE_LFS=1
git lfs version >/dev/null 2>&1 || HAVE_LFS=0

# ---------- S1: one root rule ----------

fresh
mkdir -p "$T/h/R/a/b"
git init -q "$T/h/R"
run "$T/h/R/a/b" root
is S1 "git root from a subfolder" "$T/h/R"

fresh
mkdir -p "$T/h/P/docs/changes" "$T/h/P/R/x"
git init -q "$T/h/P/R"
run "$T/h/P/R/x" root
is S1 "git wins over a marker above" "$T/h/P/R"

fresh
mkdir -p "$T/h/P/docs/changes" "$T/h/P/sub/deeper"
run "$T/h/P/sub/deeper" root
is S1 "marker docs/changes, no git" "$T/h/P"

fresh
mkdir -p "$T/h/P/docs" "$T/h/P/x"
echo "board" > "$T/h/P/docs/BACKLOG.md"
run "$T/h/P/x" root
is S1 "marker docs/BACKLOG.md, no git" "$T/h/P"

fresh
mkdir -p "$T/h/P/docs/changes" "$T/h/P/Q/docs/changes" "$T/h/P/Q/r"
run "$T/h/P/Q/r" root
is S1 "nearest marker wins" "$T/h/P/Q"

fresh
mkdir -p "$T/h/w/x"
before="$(find "$T" | sort)"
run "$T/h/w/x" root
after="$(find "$T" | sort)"
case "$out" in
  *"git init"*"without git"*"another folder"*) choices=1 ;;
  *) choices=0 ;;
esac
if [ "$code" -eq 3 ] && [ "$choices" -eq 1 ] && [ "$before" = "$after" ]; then
  ok "S1 no marker, no git"
else
  bad "S1 no marker, no git" "exit $code (want 3), choices $choices, tree unchanged $([ "$before" = "$after" ] && echo yes || echo no), out [$out]"
fi

fresh
mkdir -p "$T/docs/changes" "$T/h/x"
run "$T/h/x" root
exits S1 "never above HOME" 3

# ---------- S2: every file of a change has one fixed place ----------

gitfix
run "$G" path s prototype a.html
is S2 "path of a prototype" "prototypes/s/a.html"

gitfix
run "$G" path s notes handoff.md
is S2 "path of a note" "docs/changes/s/notes/handoff.md"

gitfix
run "$G" path s plan
is S2 "path of the plan" "docs/changes/s/plan.md"

gitfix
clean_s "$G"
run "$G" check s
exits S2 "clean folder" 0 ""

gitfix
clean_s "$G"
txt "$G/docs/changes/s/interview.md"
run "$G" check s
exits S2 "loose file at the top" 1 "docs/changes/s/interview.md -> docs/changes/s/notes/interview.md"

gitfix
clean_s "$G"
png "$G/docs/changes/s/review/shot.png"
run "$G" check s
exits S2 "binary in the docs" 1 "docs/changes/s/review/shot.png -> prototypes/s/review/shot.png"

gitfix
clean_s "$G"
png "$G/docs/changes/s/notes/frame.png"
run "$G" check s
exits S2 "binary inside notes" 1 "docs/changes/s/notes/frame.png -> prototypes/s/notes/frame.png"

gitfix
clean_s "$G"
txt "$G/docs/changes/s/prototypes/a.html"
run "$G" check s
exits S2 "text prototype in the docs" 1 "docs/changes/s/prototypes/a.html -> prototypes/s/a.html"

gitfix
txt "$G/docs/changes/constitution-amend/proposal/AGENTS.md"
txt "$G/docs/changes/constitution-amend/mapping.md"
run "$G" check constitution-amend
exits S2 "proposal folders" 0

gitfix
txt "$G/docs/changes/s/decisions/01-x.md"
txt "$G/docs/changes/s/notes/interview.md"
run "$G" check s
exits S2 "paused interview, no plan yet" 0

# ---------- S3: binary prototypes reach git only through LFS ----------

skip_lfs() {
  echo "skip S3 $1: git-lfs not installed"
}

# attr <path>: the value git reports for the filter attribute of <path> in G.
attr() {
  git -C "$G" check-attr filter "$1" 2>/dev/null
}

gitfix
run "$G" lfs status
is S3 "fresh repo" "unset"

if [ "$HAVE_LFS" -eq 1 ]; then
  gitfix
  run "$G" lfs on
  on_code=$code
  a="$(attr prototypes/s/x.mp4)"
  run "$G" lfs status
  case "$a" in
    *": lfs") a_ok=1 ;;
    *) a_ok=0 ;;
  esac
  if [ "$on_code" -eq 0 ] && [ "$a_ok" -eq 1 ] && [ "$code" -eq 0 ] && [ "$out" = "lfs" ]; then
    ok "S3 yes"
  else
    bad "S3 yes" "lfs on exit $on_code, attr [$a], status exit $code [$out]"
  fi

  gitfix
  run "$G" lfs on
  on_code=$code
  a="$(attr prototypes/s/a.png)"
  case "$a" in
    *": lfs") a_ok=1 ;;
    *) a_ok=0 ;;
  esac
  if [ "$on_code" -eq 0 ] && [ "$a_ok" -eq 1 ]; then
    ok "S3 png too"
  else
    bad "S3 png too" "lfs on exit $on_code, attr [$a]"
  fi
else
  skip_lfs "yes"
  skip_lfs "png too"
fi

gitfix
run "$G" lfs off
off_code=$code
git -C "$G" check-ignore -q prototypes/s/x.mp4
ign=$?
run "$G" lfs status
if [ "$off_code" -eq 0 ] && [ "$ign" -eq 0 ] && [ "$code" -eq 0 ] && [ "$out" = "ignored" ]; then
  ok "S3 no"
else
  bad "S3 no" "lfs off exit $off_code, check-ignore exit $ign, status exit $code [$out]"
fi

# text untouched: after lfs on (skipped without git-lfs) and after lfs off.
if [ "$HAVE_LFS" -eq 1 ]; then
  gitfix
  run "$G" lfs on
  on_code=$code
  a="$(attr prototypes/s/a.html)"
  gitfix
  run "$G" lfs off
  off_code=$code
  git -C "$G" check-ignore -q prototypes/s/a.html
  ign=$?
  case "$a" in
    *": unspecified") a_ok=1 ;;
    *) a_ok=0 ;;
  esac
  if [ "$on_code" -eq 0 ] && [ "$off_code" -eq 0 ] && [ "$a_ok" -eq 1 ] && [ "$ign" -eq 1 ]; then
    ok "S3 text untouched"
  else
    bad "S3 text untouched" "lfs on exit $on_code attr [$a], lfs off exit $off_code check-ignore exit $ign"
  fi

  gitfix
  run "$G" lfs on
  on_code=$code
  a="$(attr art/a.png)"
  case "$a" in
    *": unspecified") a_ok=1 ;;
    *) a_ok=0 ;;
  esac
  if [ "$on_code" -eq 0 ] && [ "$a_ok" -eq 1 ]; then
    ok "S3 outside prototypes untouched"
  else
    bad "S3 outside prototypes untouched" "lfs on exit $on_code, attr [$a]"
  fi

  gitfix
  run "$G" lfs on
  first=$code
  cp "$G/.gitattributes" "$T/first.attrs" 2>/dev/null
  run "$G" lfs on
  second=$code
  if [ "$first" -eq 0 ] && [ "$second" -eq 0 ] && [ -f "$G/.gitattributes" ] && cmp -s "$G/.gitattributes" "$T/first.attrs"; then
    ok "S3 idempotent"
  else
    bad "S3 idempotent" "lfs on exits $first and $second, .gitattributes $([ -f "$G/.gitattributes" ] && echo present || echo missing)"
  fi
else
  skip_lfs "text untouched"
  skip_lfs "outside prototypes untouched"
  skip_lfs "idempotent"
fi

# git-lfs missing: a PATH with every command but git-lfs.
gitfix
mkdir -p "$T/bin"
for c in bash git sed awk grep find sort mkdir mv rm cat cp cmp date dirname basename printf tr head tail wc env; do
  p="$(command -v "$c" 2>/dev/null)"
  case "$p" in
    /*) ln -s "$p" "$T/bin/$c" ;;
  esac
done
if PATH="$T/bin" git lfs version >/dev/null 2>&1; then
  echo "skip S3 git-lfs missing: git-lfs still found on the reduced PATH"
else
  out="$(cd "$G" && PATH="$T/bin" HOME="$T/h" GIT_CEILING_DIRECTORIES="$T" bash "$CH" lfs on 2>/dev/null)"
  code=$?
  if [ "$code" -eq 4 ] && [ ! -e "$G/.gitattributes" ]; then
    ok "S3 git-lfs missing"
  else
    bad "S3 git-lfs missing" "exit $code (want 4), .gitattributes $([ -e "$G/.gitattributes" ] && echo present || echo missing)"
  fi
fi

fresh
mkdir -p "$T/h/P/docs/changes"
run "$T/h/P" lfs on
if [ "$code" -eq 3 ] && [ ! -e "$T/h/P/.gitattributes" ]; then
  ok "S3 no git"
else
  bad "S3 no git" "exit $code (want 3), .gitattributes $([ -e "$T/h/P/.gitattributes" ] && echo present || echo missing)"
fi

# ---------- S4: closing archives both trees ----------

gitfix
txt "$G/docs/changes/s/plan.md"
txt "$G/docs/changes/s/tree.md"
png "$G/prototypes/s/a.png"
run "$G" archive s --date 2026-12-07
if [ "$code" -eq 0 ] && [ -f "$G/docs/changes/archive/2026-12-07-s/plan.md" ] &&
  [ -f "$G/prototypes/archive/2026-12-07-s/a.png" ] &&
  [ ! -e "$G/docs/changes/s" ] && [ ! -e "$G/prototypes/s" ]; then
  ok "S4 both trees move"
else
  bad "S4 both trees move" "exit $code (want 0), archived files or old folders not as expected"
fi

gitfix
mkdir -p "$G/docs/changes/s"
echo "see prototypes/s/a.png and docs/changes/s/tree.md" > "$G/docs/changes/s/plan.md"
txt "$G/docs/changes/s/tree.md"
png "$G/prototypes/s/a.png"
run "$G" archive s --date 2026-12-07
want="see prototypes/archive/2026-12-07-s/a.png and docs/changes/archive/2026-12-07-s/tree.md"
if [ "$code" -eq 0 ] && grep -qxF "$want" "$G/docs/changes/archive/2026-12-07-s/plan.md" 2>/dev/null; then
  ok "S4 links rewritten"
else
  bad "S4 links rewritten" "exit $code (want 0), archived plan line not [$want]"
fi

gitfix
txt "$G/docs/changes/s/plan.md"
run "$G" archive s --date 2026-12-07
if [ "$code" -eq 0 ] && [ -f "$G/docs/changes/archive/2026-12-07-s/plan.md" ] && [ ! -e "$G/prototypes" ]; then
  ok "S4 no prototypes"
else
  bad "S4 no prototypes" "exit $code (want 0), docs archived or prototypes folder absent not as expected"
fi

gitfix
txt "$G/docs/changes/s/plan.md"
run "$G" lfs off
png "$G/prototypes/s/x.mp4"
run "$G" archive s --date 2026-12-07
if [ "$code" -eq 0 ] && [ -f "$G/prototypes/archive/2026-12-07-s/x.mp4" ]; then
  ok "S4 ignored binaries move too"
else
  bad "S4 ignored binaries move too" "exit $code (want 0), prototypes/archive/2026-12-07-s/x.mp4 missing"
fi

gitfix
txt "$G/docs/changes/s/plan.md"
mkdir -p "$G/docs/changes/archive/2026-12-07-s"
run "$G" archive s --date 2026-12-07
if [ "$code" -eq 1 ] && [ -f "$G/docs/changes/s/plan.md" ]; then
  ok "S4 target exists"
else
  bad "S4 target exists" "exit $code (want 1), docs/changes/s/plan.md $([ -f "$G/docs/changes/s/plan.md" ] && echo kept || echo gone)"
fi

gitfix
txt "$G/docs/changes/s/plan.md"
png "$G/prototypes/s/a.png"
txt "$G/docs/changes/t/plan.md"
txt "$G/prototypes/t/b.txt"
sums_before="$(cd "$G" && find docs/changes/t prototypes/t -type f | sort | xargs sha256sum)"
run "$G" archive s --date 2026-12-07
sums_after="$(cd "$G" && find docs/changes/t prototypes/t -type f | sort | xargs sha256sum)"
if [ "$code" -eq 0 ] && [ "$sums_before" = "$sums_after" ]; then
  ok "S4 other changes untouched"
else
  bad "S4 other changes untouched" "exit $code (want 0), checksums of change t $([ "$sums_before" = "$sums_after" ] && echo same || echo differ)"
fi

# ---------- S5: a dropped change is deleted after one confirmation ----------

drop_fix() {
  gitfix
  txt "$G/docs/changes/s/plan.md"
  png "$G/prototypes/s/a.png"
  txt "$G/docs/changes/t/plan.md"
}

drop_fix
run "$G" drop s
want="docs/changes/s/plan.md
prototypes/s/a.png"
if [ "$code" -eq 0 ] && [ "$out" = "$want" ] && [ -f "$G/docs/changes/s/plan.md" ] && [ -f "$G/prototypes/s/a.png" ]; then
  ok "S5 list only"
else
  bad "S5 list only" "exit $code (want 0), out [$out], want [$want], files must remain"
fi

drop_fix
run "$G" drop s --yes
if [ "$code" -eq 0 ] && [ ! -e "$G/docs/changes/s" ] && [ ! -e "$G/prototypes/s" ] && [ -f "$G/docs/changes/t/plan.md" ]; then
  ok "S5 delete"
else
  bad "S5 delete" "exit $code (want 0), s folders gone and t kept not as expected"
fi

drop_fix
run "$G" drop nope
if [ "$code" -eq 1 ] && [ -f "$G/docs/changes/s/plan.md" ] && [ -f "$G/prototypes/s/a.png" ]; then
  ok "S5 unknown slug"
else
  bad "S5 unknown slug" "exit $code (want 1), nothing may be deleted"
fi

# ---------- S7: the old layout is left alone and still read ----------

gitfix
mkdir -p "$G/docs/changes/archive/2026-11-01-x"
echo '- **R-ACF-09** THE SYSTEM SHALL return 0.' > "$G/docs/changes/archive/2026-11-01-x/plan.md"
out="$(cd "$G" && HOME="$T/h" GIT_CEILING_DIRECTORIES="$T" bash "$IDS" take R-ACF 1 2>/dev/null)"
code=$?
is S7 "IDs in old archives" "R-ACF-10"

gitfix
mkdir -p "$G/docs/changes/old"
printf -- '---\nstatus: done\n---\n' > "$G/docs/changes/old/plan.md"
txt "$G/docs/changes/s/plan.md"
run "$G" archive s --date 2026-12-07
if [ "$code" -eq 0 ] && [ -f "$G/docs/changes/old/plan.md" ]; then
  ok "S7 no sweep"
else
  bad "S7 no sweep" "exit $code (want 0), docs/changes/old/plan.md $([ -f "$G/docs/changes/old/plan.md" ] && echo kept || echo gone)"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ] || exit 1
