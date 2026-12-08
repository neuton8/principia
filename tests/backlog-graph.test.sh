#!/usr/bin/env bash
# The graph operation: S1 columns, S2 rows, S3 what is drawn, S4 where the file goes, S5 regeneration, S6 scale.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKLOG="$ROOT/skills/propositions/backlog.sh"
FIX="$ROOT/tests/fixtures/backlog"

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
    if [ -n "$d" ]; then
      chmod -R u+rwX "$d" 2>/dev/null
      rm -rf "$d"
    fi
  done
}
trap cleanup EXIT

# fresh <fixture>: a new temp dir T holding the fixture as docs/BACKLOG.md; sets T, B and GP (the graph outside git).
fresh() {
  T="$(mktemp -d)"
  TMPS+=("$T")
  mkdir -p "$T/docs"
  B="$T/docs/BACKLOG.md"
  cp "$FIX/$1" "$B"
  GP="$T/.principia/board.html"
}

# gr <args>: run backlog.sh on T and B; sets code, out (stdout) and err (stderr).
gr() {
  out="$(bash "$BACKLOG" -r "$T" -b "$B" "$@" 2>"$T/err.txt")"
  code=$?
  err="$(cat "$T/err.txt")"
}

# gen <fixture>: fresh, then graph.
gen() {
  fresh "$1"
  gr graph
}

# have <case>: the graph file GP exists, else FAIL the case (returns 1).
have() {
  [ -f "$GP" ] && return 0
  bad "$1" "graph file missing (exit $code)"
  return 1
}

# verdict <case> <message>: ok when the message is empty, else FAIL with it.
verdict() {
  if [ -z "$2" ]; then ok "$1"; else bad "$1" "$2"; fi
}

# view <open|all>: the lines of that svg in GP.
view() {
  awk -v v="<svg id=\"$1\"" 'index($0, v) == 1 { on = 1 } on { print } on && /^<\/svg>/ { exit }' "$GP"
}

# attr <view> <id> <name>: that attribute of the card line of <id> in that view.
attr() {
  view "$1" | grep -F '<g class="card' | grep -F "data-id=\"$2\"" | sed -n "s/^.* $3=\"\([^\"]*\)\".*\$/\1/p" | head -1
}

# cols_check <view> <spec>...: spec is "I-10,I-13=0"; prints every mismatch and a wrong card count.
cols_check() {
  local v="$1" spec ids want id got total msg="" count=0
  shift
  for spec in "$@"; do
    want="${spec##*=}"
    ids="${spec%=*}"
    for id in ${ids//,/ }; do
      got="$(attr "$v" "$id" data-col)"
      count=$((count + 1))
      [ "$got" = "$want" ] || msg="$msg $id:'$got'!='$want'"
    done
  done
  total="$(view "$v" | grep -c '<g class="card')"
  [ "$total" -eq "$count" ] || msg="$msg cards:$total!=$count"
  printf '%s' "$msg"
}

# ---- S1: columns by dependency depth ----

gen g-graph.md
if have S1.1; then
  verdict S1.1 "$(cols_check open 'I-10,I-13,I-14,I-18=0' 'I-11,I-12,I-19=1' 'I-15,I-17=2' 'I-20=3' 'I-21=4')"
fi

gen g-graph.md
if have S1.2; then
  verdict S1.2 "$(cols_check all 'I-09,I-18=0' 'I-16,I-10,I-13,I-14,I-19=1' 'I-11,I-12=2' 'I-15,I-17=3' 'I-20=4' 'I-21=5')"
fi

gen g-graph.md
if have S1.3; then
  o="$(attr open I-17 data-col)"
  a="$(attr all I-17 data-col)"
  if [ "$o" = "2" ] && [ "$a" = "3" ]; then ok S1.3; else bad S1.3 "I-17 open col '$o' (want 2), all col '$a' (want 3)"; fi
fi

# ---- S2: row order cuts crossings and is deterministic ----

gen g-cross.md
if have S2.1; then
  msg=""
  for spec in I-01=0 I-02=1 I-04=0 I-03=1; do
    got="$(attr open "${spec%=*}" data-row)"
    [ "$got" = "${spec#*=}" ] || msg="$msg ${spec%=*}:'$got'!='${spec#*=}'"
  done
  verdict S2.1 "$msg"
fi

gen g-graph.md
if have S2.2; then
  cp "$GP" "$T/first.html"
  gr graph
  if [ "$code" -eq 0 ] && cmp -s "$GP" "$T/first.html"; then ok S2.2; else bad S2.2 "second run exit $code, files differ or not: $(cmp -s "$GP" "$T/first.html" && echo same || echo different)"; fi
fi

gen g-graph.md
if have S2.3; then
  pairs="$(view open | grep -F '<g class="card' | sed -n 's/^.* data-col="\([0-9]*\)" data-row="\([0-9]*\)".*$/\1,\2/p')"
  n="$(printf '%s\n' "$pairs" | grep -c .)"
  dup="$(printf '%s\n' "$pairs" | sort | uniq -d | tr '\n' ' ')"
  if [ "$n" -eq 11 ] && [ -z "$dup" ]; then ok S2.3; else bad S2.3 "$n pairs, repeated: '$dup'"; fi
fi

# ---- S3: what is drawn ----

gen g-graph.md
if have S3.1; then
  msg=""
  for spec in open:I-10=ready open:I-14=exec open:I-17=blocked open:I-21=blocked all:I-09=done; do
    v="${spec%%:*}"
    rest="${spec#*:}"
    got="$(attr "$v" "${rest%=*}" data-state)"
    [ "$got" = "${rest#*=}" ] || msg="$msg $v/${rest%=*}:'$got'!='${rest#*=}'"
  done
  verdict S3.1 "$msg"
fi

gen g-graph.md
if have S3.2; then
  if grep -qF 'data-id="I-22"' "$GP"; then bad S3.2 "I-22 is drawn"; else ok S3.2; fi
fi

gen g-graph.md
if have S3.3; then
  msg=""
  for id in I-09 I-16; do
    view open | grep -qF "data-id=\"$id\"" && msg="$msg $id in open view"
    view open | grep -qF "data-from=\"$id\"" && msg="$msg edge from $id in open view"
    view all | grep -qF "data-id=\"$id\"" || msg="$msg $id missing from all view"
  done
  verdict S3.3 "$msg"
fi

gen g-graph.md
if have S3.4; then
  msg=""
  view open | grep -F 'class="edge"' | grep -qF 'data-label="I-15 needs I-14: Leo and ship assets, BlinkSchedule"' || msg="$msg edge label missing"
  view open | grep -F 'class="touch"' | grep -qF 'data-label="I-12 touches I-14: Assets/Scripts/Ship.cs"' || msg="$msg touches label missing"
  verdict S3.4 "$msg"
fi

fresh g-cross.md
bash "$BACKLOG" -r "$T" -b "$B" add user 'Fix <script>alert(1)</script> & "q"' >/dev/null 2>&1
gr graph
if have S3.5; then
  msg=""
  grep -qF 'Fix &lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;q&quot;' "$GP" || msg="$msg escaped title missing"
  grep -qF '<script>alert' "$GP" && msg="$msg raw <script>alert present"
  verdict S3.5 "$msg"
fi

gen g-graph.md
if have S3.6; then
  l14="$(attr open I-14 data-label)"
  l17="$(attr open I-17 data-label)"
  msg=""
  case "$l14" in *'executing since 2026-11-30'*) ;; *) msg="$msg I-14 label lacks 'executing since 2026-11-30': '$l14'" ;; esac
  case "$l14" in *'docs/changes/leo-leaves-ship'*) ;; *) msg="$msg I-14 label lacks the plan path" ;; esac
  case "$l17" in *'blocked by I-12'*) ;; *) msg="$msg I-17 label lacks 'blocked by I-12': '$l17'" ;; esac
  verdict S3.6 "$msg"
fi

# ---- S4: where the file goes ----

fresh g-graph.md
git init -q "$T"
GP="$T/.git/principia/board.html"
gr graph
if have S4.1; then
  last="$(printf '%s\n' "$out" | tail -1)"
  if [ "$code" -eq 0 ] && [ "$last" = "$GP" ]; then ok S4.1; else bad S4.1 "exit $code, last stdout line '$last', want '$GP'"; fi
fi

gen g-graph.md
if have S4.2; then
  ok S4.2
fi

msg=""
for kind in plain git; do
  fresh g-graph.md
  if [ "$kind" = git ]; then
    git init -q "$T"
    GP="$T/.git/principia/board.html"
  fi
  cp "$B" "$T/before.md"
  gr graph
  [ -f "$GP" ] || msg="$msg ($kind) graph file missing (exit $code)"
  cmp -s "$B" "$T/before.md" || msg="$msg ($kind) board changed"
  [ -e "$B.lock" ] && msg="$msg ($kind) lock left behind"
done
verdict S4.3 "$msg"

gen g-graph.md
if have S4.4; then
  if grep -Eiq "(src|href)[[:space:]]*=[[:space:]]*[\"']?https?:" "$GP"; then bad S4.4 "an http(s) src or href is present"; else ok S4.4; fi
fi

# ---- S5: regenerated after every board write, once it exists ----

gen g-graph.md
if have S5.1; then
  gr link I-13 needs I-10 the ship model
  lcode=$code
  c13="$(attr open I-13 data-col)"
  if [ "$lcode" -eq 0 ] && grep -qF 'data-label="I-13 needs I-10: the ship model"' "$GP" && [ "$c13" = "1" ]; then
    ok S5.1
  else
    bad S5.1 "link exit $lcode, I-13 open col '$c13' (want 1), label present or not: $(grep -qF 'data-label="I-13 needs I-10: the ship model"' "$GP" && echo yes || echo no)"
  fi
fi

fresh g-graph.md
gr link I-13 needs I-10 x
lcode=$code
absent=0
[ -e "$GP" ] || absent=1
gr graph
if [ "$lcode" -eq 0 ] && [ "$absent" -eq 1 ] && [ -f "$GP" ]; then
  ok S5.2
else
  bad S5.2 "link exit $lcode, graph absent after link: $absent, graph present after graph (exit $code): $([ -f "$GP" ] && echo yes || echo no)"
fi

gen g-graph.md
if have S5.3; then
  chmod 555 "$T/.principia"
  gr add user "New idea"
  acode=$code
  chmod 755 "$T/.principia"
  msg=""
  [ "$acode" -eq 0 ] || msg="$msg add exit $acode"
  grep -qF 'New idea' "$B" || msg="$msg new card missing from the board"
  printf '%s\n' "$err" | grep -q '^backlog.sh: graph not updated' || msg="$msg no 'backlog.sh: graph not updated' line on stderr: '$err'"
  verdict S5.3 "$msg"
fi

gen g-graph.md
if have S5.4; then
  cp "$GP" "$T/before.html"
  cp "$B" "$T/before.md"
  gr link I-10 needs I-21 x
  msg=""
  [ "$code" -eq 1 ] || msg="$msg exit $code"
  cmp -s "$GP" "$T/before.html" || msg="$msg graph changed"
  cmp -s "$B" "$T/before.md" || msg="$msg board changed"
  verdict S5.4 "$msg"
fi

fresh g-graph.md
T1="$T"
fresh g-graph.md
T2="$T"
T="$T1"
B="$T1/docs/BACKLOG.md"
GP="$T1/.principia/board.html"
gr graph
if have S5.5; then
  cp "$GP" "$T1/before.html"
  out="$(bash "$BACKLOG" -r "$T1" -b "$T2/docs/BACKLOG.md" link I-13 needs I-10 x 2>/dev/null)"
  code=$?
  msg=""
  [ "$code" -eq 0 ] || msg="$msg exit $code"
  cmp -s "$GP" "$T1/before.html" || msg="$msg graph file changed"
  verdict S5.5 "$msg"
fi

# ---- S6: scale ----

fresh g-cross.md
awk 'BEGIN {
  print "---"; print "kanban-plugin: board"; print "---"; print ""; print "## Ideas"; print ""
  for (n = 1; n <= 200; n++) {
    printf "- [ ] **I-%02d** Card %d #source/user #created/2026-11-30\n", n, n
    k = int((n - 1) / 10); j = n - k * 10
    if (k >= 1) {
      printf "    needs I-%02d: x\n", (k - 1) * 10 + j
      printf "    needs I-%02d: x\n", (k - 1) * 10 + (j % 10) + 1
    }
  }
  print ""; print "## Planned"; print ""; print "## Done"; print ""; print "## Dropped"
}' >"$B"
t0="$(date +%s%N)"
gr graph
t1="$(date +%s%N)"
ms=$(((t1 - t0) / 1000000))
if have S6.1; then
  c200="$(attr open I-200 data-col)"
  if [ "$code" -eq 0 ] && [ "$ms" -lt 5000 ] && [ "$c200" = "19" ]; then
    ok S6.1
  else
    bad S6.1 "exit $code, $ms ms (limit 5000), I-200 open col '$c200' (want 19)"
  fi
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ]
