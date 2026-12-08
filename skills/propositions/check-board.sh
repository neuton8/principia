#!/usr/bin/env bash
# Validates a /propositions backlog board (skills/propositions/BACKLOG-FORMAT.md): columns, cards, the
# `#executing/` mark (Planned only) and the `needs` / `touches` arrows under a card
# (target exists, no self arrow, no `needs` a dropped card, no cycle of `needs`).
# Usage: check-board.sh [board]   (default: docs/BACKLOG.md)
# Exit 0: valid. Exit 1: invalid, one "<file>:<line>: <message>" line per problem. Exit 2: usage or missing file.
set -u
f="${1:-docs/BACKLOG.md}"
[ -f "$f" ] || { echo "check-board: no such file: $f" >&2; exit 2; }
awk '
function bad(m) { print FILENAME ":" NR ": " m; err = 1 }
function badat(n, m) { print FILENAME ":" n ": " m; err = 1 }
# Depth-first search over the needs arrows; a grey target closes a cycle. i, v, k, s are locals.
function dfs(u,   i, v, k, s) {
  color[u] = 1; sp++; path[sp] = u
  for (i = 1; i <= na; i++) {
    if (atype[i] != "needs" || asrc[i] != u) continue
    v = atgt[i]
    if (v == u || !(v in idcol)) continue
    if (color[v] == 1) {
      s = ""
      for (k = 1; k <= sp; k++) if (path[k] == v) break
      for (; k <= sp; k++) s = s path[k] " -> "
      badat(aline[i], "cycle: " s v)
    } else if (color[v] == 0) dfs(v)
  }
  color[u] = 2; sp--
}
BEGIN { D = "[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]"
  CARD = "^- \\[[ x]\\] \\*\\*I-[0-9][0-9]+\\*\\* [^#]+ #source/(user|claude) #created/" D "( #plan/docs/changes/[a-z0-9/-]+| #reviewed/" D "| #executing/" D ")*$" }
NR == 1 { if ($0 != "---") bad("line 1 is not ---"); next }
!fm { if ($0 == "kanban-plugin: board") kp = 1; if ($0 == "---") fm = 1; next }
/^%% kanban:settings/ { foot = 1 }
foot { next }
/::/ { bad("Dataview field (::)") }
/^## / { col = substr($0, 4); cols = cols "|" col; last = "head"; next }
/^- \[[ x]\] / {
  if ($0 !~ CARD) bad("malformed card")
  t = $0; if (gsub(/ #plan\//, "", t) > 1 || gsub(/ #reviewed\//, "", t) > 1 || gsub(/ #executing\//, "", t) > 1) bad("repeated tag")
  match($0, /I-[0-9]+/); id = substr($0, RSTART, RLENGTH); if (seen[id]++) bad("duplicate " id)
  cur = id; idcol[id] = col; ids[++ni] = id
  if ($0 ~ / #executing\// && col != "Planned") bad("#executing only in Planned")
  if (col == "") bad("card outside a column")
  if (last == "gap") bad("blank line between two cards")
  if ((col == "Done") != ($0 ~ /^- \[x\]/)) bad("[x] only and always in Done")
  if (col == "Planned" && $0 !~ /#plan\/docs\/changes\//) bad("Planned card without #plan")
  last = "card"; next
}
/^    [^ ]/ {
  if (last != "card") { bad("detail line not under a card"); next }
  if ($0 ~ /^    needs I-/ || $0 ~ /^    touches I-/) {
    ty = ($0 ~ /^    needs /) ? "needs" : "touches"
    if ($0 !~ "^    " ty " I-[0-9][0-9]+: [^ ].*$") bad("malformed " ty)
    else {
      match($0, /I-[0-9]+/); na++
      atype[na] = ty; asrc[na] = cur; atgt[na] = substr($0, RSTART, RLENGTH); aline[na] = NR
    }
  }
  next
}
/^$/ { if (last == "card") last = "gap"; next }
/^\*\*Complete\*\*$/ { next }
{ bad("unexpected line") }
END {
  for (i = 1; i <= na; i++) {
    s = asrc[i]; g = atgt[i]
    if (!(g in idcol)) badat(aline[i], "unknown card " g)
    else if (g == s) badat(aline[i], s " " atype[i] " itself")
    else if (atype[i] == "needs" && idcol[g] == "Dropped" && idcol[s] != "Dropped") badat(aline[i], "needs a dropped card")
  }
  for (j = 1; j <= ni; j++) if (color[ids[j]] == 0) dfs(ids[j])
  if (!kp) bad("no kanban-plugin: board"); if (cols != "|Ideas|Planned|Done|Dropped") bad("columns are " cols); exit err }
' "$f"
