#!/usr/bin/env bash
# S2: card IDs are never given twice; S3: "what can I start?"; S4: the start gate; S5: touches from the plans' file lists.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKLOG="$ROOT/skills/propositions/backlog.sh"
CHECK="$ROOT/skills/propositions/check-board.sh"
FIX="$ROOT/tests/fixtures/backlog"
TODAY="$(date +%F)"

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

# fresh <fixture>: a new temp dir holding the fixture as BACKLOG.md; sets T and B.
fresh() {
  T="$(mktemp -d)"
  TMPS+=("$T")
  B="$T/BACKLOG.md"
  cp "$FIX/$1" "$B"
}

# bl <args>: run backlog.sh on the board B; sets code and out (stdout only).
bl() {
  out="$(bash "$BACKLOG" -b "$B" "$@" 2>/dev/null)"
  code=$?
}

# board_ok: check-board exits 0 on the board B.
board_ok() {
  bash "$CHECK" "$B" >/dev/null 2>&1
}

# unchanged: the board B is byte-identical to the copy taken before.
unchanged() {
  cmp -s "$B" "$T/before.md"
}

snapshot() {
  cp "$B" "$T/before.md"
}

# ---- S2: card IDs are never given twice ----

fresh g-ship.md
bl add user "Tune the ship thrusters"
last="$(awk '/^## /{sec=$0} sec=="## Ideas" && /^- \[/{l=$0} END{print l}' "$B")"
want="- [ ] **I-16** Tune the ship thrusters #source/user #created/$TODAY"
if [ "$code" -eq 0 ] && [ "$out" = "I-16" ] && [ "$last" = "$want" ] && board_ok; then
  ok S2.1
else
  bad S2.1 "exit $code, stdout '$out', last Ideas card '$last'"
fi

fresh g-ship.md
for n in $(seq 1 20); do
  bash "$BACKLOG" -b "$B" add user "Card $n" >"$T/id.$n" 2>/dev/null &
done
wait
ids="$(cat "$T"/id.* 2>/dev/null | sort | tr '\n' ' ')"
want_ids="$(for n in $(seq 16 35); do echo "I-$n"; done | sort | tr '\n' ' ')"
cards="$(grep -c '^- \[' "$B")"
if [ "$ids" = "$want_ids" ] && [ "$cards" -eq 27 ] && board_ok; then
  ok S2.2
else
  bad S2.2 "ids '$ids', $cards cards"
fi

fresh g-ship.md
snapshot
bl add user "Bad # title"
if [ "$code" -eq 1 ] && unchanged; then
  ok S2.3
else
  bad S2.3 "exit $code, board changed or not: $(unchanged && echo same || echo different)"
fi

# ---- S3: "what can I start?" has one answer ----

fresh g-ship.md
bl ready
want="$(printf '%s\n' \
  'Ready (2): I-10, I-13' \
  'Executing (1): I-14' \
  'Blocked (3):' \
  '  I-11 waits for I-10 (Ideas): the ship model' \
  '  I-12 waits for I-10 (Ideas): the ship model' \
  '  I-15 waits for I-14 (Executing): Leo and ship assets, face cells, BlinkSchedule')"
if [ "$code" -eq 0 ] && diff <(printf '%s\n' "$out") <(printf '%s\n' "$want") >/dev/null; then
  ok S3.1
else
  bad S3.1 "exit $code, stdout differs: $(printf '%s\n' "$out" | head -1)"
fi

fresh g-ship.md
bl move I-10 done
mv_code=$code
bl ready
first="$(printf '%s\n' "$out" | head -1)"
if [ "$mv_code" -eq 0 ] && [ "$code" -eq 0 ] && [ "$first" = "Ready (3): I-11, I-12, I-13" ] && ! printf '%s\n' "$out" | grep -q 'I-10'; then
  ok S3.2
else
  bad S3.2 "move exit $mv_code, ready exit $code, first line '$first'"
fi

fresh s3-04-empty.md
bl ready
want="$(printf '%s\n' 'Ready (0):' 'Executing (0):' 'Blocked (0):')"
if [ "$code" -eq 0 ] && [ "$out" = "$want" ]; then
  ok S3.3
else
  bad S3.3 "exit $code, stdout '$(printf '%s' "$out" | tr '\n' '|')'"
fi

# ---- S4: a plan executes only when the graph allows it ----

# line_of <id>: the card line of <id> on the board B.
line_of() {
  grep -F "**$1**" "$B" | head -1
}

# section_of <id>: the column heading the card <id> is under.
section_of() {
  awk -v id="**$1**" '/^## /{sec=$0} index($0, id) && /^- \[/{print sec; exit}' "$B"
}

fresh g-gate.md
snapshot
bl start I-15
if [ "$code" -eq 1 ] && printf '%s\n' "$out" | grep -qF 'I-15 waits for I-14 (Executing): Leo and ship assets, face cells, BlinkSchedule' && unchanged; then
  ok S4.1
else
  bad S4.1 "exit $code, stdout '$(printf '%s' "$out" | head -1)'"
fi

fresh g-gate.md
snapshot
bl start I-12
if [ "$code" -eq 1 ] && printf '%s\n' "$out" | grep -qF 'I-12 touches I-14 (Executing): Assets/Ship/ShipController.cs' && unchanged; then
  ok S4.2
else
  bad S4.2 "exit $code, stdout '$(printf '%s' "$out" | head -1)'"
fi

fresh g-gate.md
bl start I-13
case "$(line_of I-13)" in
  *" #executing/$TODAY") tagged=yes ;;
  *) tagged=no ;;
esac
if [ "$code" -eq 0 ] && [ "$tagged" = yes ] && board_ok; then
  ok S4.3
else
  bad S4.3 "exit $code, I-13 line '$(line_of I-13)'"
fi

fresh g-gate.md
bl move I-14 done
c1=$code
bl start I-15
c2=$code
bl start I-12
c3=$code
case "$(line_of I-15)" in *" #executing/$TODAY") t15=yes ;; *) t15=no ;; esac
case "$(line_of I-12)" in *" #executing/$TODAY") t12=yes ;; *) t12=no ;; esac
l14="$(line_of I-14)"
case "$l14" in *'#executing/'*) t14=yes ;; *) t14=no ;; esac
if [ "$c1" -eq 0 ] && [ "$c2" -eq 0 ] && [ "$c3" -eq 0 ] && [ "$(section_of I-14)" = "## Done" ] && \
   [ "$l14" != "${l14#- \[x\] }" ] && [ "$t14" = no ] && [ "$t15" = yes ] && [ "$t12" = yes ]; then
  ok S4.4
else
  bad S4.4 "exits $c1 $c2 $c3, I-14 in '$(section_of I-14)' line '$l14', tags 15=$t15 12=$t12"
fi

fresh g-gate.md
bl release I-14
c1=$code
bl start I-12
c2=$code
case "$(line_of I-14)" in *'#executing/'*) t14=yes ;; *) t14=no ;; esac
if [ "$c1" -eq 0 ] && [ "$c2" -eq 0 ] && [ "$(section_of I-14)" = "## Planned" ] && [ "$t14" = no ]; then
  ok S4.5
else
  bad S4.5 "exits $c1 $c2, I-14 in '$(section_of I-14)', executing tag on I-14: $t14"
fi

fresh g-gate.md
bl release I-14
c0=$code
bash "$BACKLOG" -b "$B" start I-12 >/dev/null 2>&1 &
p1=$!
bash "$BACKLOG" -b "$B" start I-14 >/dev/null 2>&1 &
p2=$!
wait "$p1"
e1=$?
wait "$p2"
e2=$?
tags="$(grep -c '#executing/' "$B")"
zeros=0
ones=0
[ "$e1" -eq 0 ] && zeros=$((zeros + 1))
[ "$e2" -eq 0 ] && zeros=$((zeros + 1))
[ "$e1" -eq 1 ] && ones=$((ones + 1))
[ "$e2" -eq 1 ] && ones=$((ones + 1))
if [ "$c0" -eq 0 ] && [ "$zeros" -eq 1 ] && [ "$ones" -eq 1 ] && [ "$tags" -eq 1 ]; then
  ok S4.6
else
  bad S4.6 "release exit $c0, start exits $e1 $e2, $tags executing tags"
fi

fresh g-gate.md
snapshot
bl start I-11
if [ "$code" -eq 1 ] && printf '%s\n' "$out" | grep -qF 'I-11 has no plan' && unchanged; then
  ok S4.7
else
  bad S4.7 "exit $code, stdout '$(printf '%s' "$out" | head -1)'"
fi

# ---- S5: touches is computed from the plans' file lists ----

# fresh_plans: ship board plus a copy of the plans fixture; sets T, B and PL.
fresh_plans() {
  fresh g-ship.md
  PL="$T/plans"
  cp -R "$FIX/plans" "$PL"
}

# ov <plan>: run overlap with the plans copy and root /repo; sets code and out.
ov() {
  out="$(cd "$T" && bash "$BACKLOG" -b "$B" -p "$PL" -r /repo overlap "$1" 2>/dev/null)"
  code=$?
}

fresh_plans
ov plans/a/plan.md
if [ "$code" -eq 0 ] && [ "$out" = "I-12 touches I-14: Assets/Ship/ShipController.cs" ]; then
  ok S5.1
else
  bad S5.1 "exit $code, stdout '$out'"
fi

fresh_plans
ov plans/b/plan.md
if [ "$code" -eq 0 ] && [ "$out" = "I-14 touches I-12: Assets/Ship/ShipController.cs" ]; then
  ok S5.2
else
  bad S5.2 "exit $code, stdout '$out'"
fi

fresh_plans
ov plans/d/plan.md
if [ "$code" -eq 0 ] && [ -z "$out" ]; then
  ok S5.3
else
  bad S5.3 "exit $code, stdout '$out'"
fi

fresh_plans
printf '  - %s/repo/Assets/Ship/Flight.cs%s (modify)\n' '`' '`' >>"$PL/d/plan.md"
ov plans/d/plan.md
want="$(printf '%s\n' 'I-13 touches I-12: Assets/Ship/Flight.cs' 'I-16 touches I-12: Assets/Ship/Flight.cs')"
if [ "$code" -eq 0 ] && [ "$out" = "$want" ]; then
  ok S5.4
else
  bad S5.4 "exit $code, stdout '$(printf '%s' "$out" | tr '\n' '|')'"
fi

# ---- I-19 S4: overlap matches plans written with relative paths ----

# hull_plans <path in e> <path in f>: fresh_plans plus plans e (card I-11) and f (card I-15) that both modify Hull.cs, written as given.
hull_plans() {
  fresh_plans
  local d c p
  for d in e f; do
    if [ "$d" = e ]; then c=I-11; p="$1"; else c=I-15; p="$2"; fi
    mkdir -p "$PL/$d"
    printf '%s\n' '---' 'status: approved' "slug: hull-$d" "card: $c" '---' '' "# Plan: hull $d" '' '## Tasks' '' '### T1: hull' '- **Files**:' >"$PL/$d/plan.md"
    printf '  - %s%s%s (modify)\n' '`' "$p" '`' >>"$PL/$d/plan.md"
  done
}

hull_plans Assets/Ship/Hull.cs Assets/Ship/Hull.cs
ov plans/e/plan.md
if [ "$code" -eq 0 ] && [ "$out" = "I-11 touches I-15: Assets/Ship/Hull.cs" ]; then
  ok I19-S4.1
else
  bad I19-S4.1 "exit $code, stdout '$out'"
fi

hull_plans /repo/Assets/Ship/Hull.cs Assets/Ship/Hull.cs
ov plans/e/plan.md
if [ "$code" -eq 0 ] && [ "$out" = "I-11 touches I-15: Assets/Ship/Hull.cs" ]; then
  ok I19-S4.2
else
  bad I19-S4.2 "exit $code, stdout '$out'"
fi

echo "$pass pass, $fail fail"
[ "$fail" -eq 0 ]
