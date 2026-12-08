#!/usr/bin/env bash
# backlog.sh: the one script that reads and writes docs/BACKLOG.md (skills/propositions/BACKLOG-FORMAT.md).
#
# Usage: backlog.sh [-b <board>] [-p <plans-dir>] [-r <root>] <operation> [args]
#   add <user|claude> <title> [<detail>...]   append a card to Ideas under the lock, print its ID
#   link <A> needs <B> <label...>             write a needs line under A
#   link <A> touches <B> <files...>           write or replace a touches line between A and B
#   unlink <A> <B>                            remove the arrows between A and B
#   move <A> <ideas|planned|done|dropped> [<arg>]   move a card to a column (plan folder or reason in <arg>)
#   start <A> [<B>...]                        tag Planned cards #executing/<today> if the graph allows
#   release <A> [<B>...]                      remove #executing/ from the cards
#   ready                                     print the Ready, Executing and Blocked cards
#   overlap <plan.md>                         print the cards whose open plans share files with this plan
#   graph                                     write the board as an HTML graph and print its path
# <root> defaults to the root of `skills/grill/changes.sh root` (else the current directory), <board> to <root>/docs/BACKLOG.md,
# <plans-dir> to <root>/docs/changes.
# Writes take the lock <board>.lock, build the new board in a temp file and mv it over the board only
# if check-board.sh accepts it. Reads (ready, overlap) take no lock and never write.
# Exit codes: 0 done; 1 refused or invalid (reason on stdout, board unchanged); 2 usage error or missing board.
set -u

HERE="$(cd "$(dirname "$0")" && pwd)"
BOARD=""
PLANS=""
ROOT=""
LOCK=""
TMP=""
HELD=""

usage() {
  echo "usage: backlog.sh [-b <board>] [-p <plans-dir>] [-r <root>] <operation> [args]" >&2
  echo "operations: add link unlink move start release ready overlap graph" >&2
  exit 2
}

cleanup() {
  [ -n "$TMP" ] && rm -f "$TMP"
  [ -n "$HELD" ] && { rm -f "$LOCK/owner"; rmdir "$LOCK" 2>/dev/null; }
  return 0
}
trap cleanup EXIT
trap 'exit 1' INT TERM HUP

while [ $# -gt 0 ]; do
  case "$1" in
    -b) [ $# -ge 2 ] || usage; BOARD="$2"; shift 2 ;;
    -p) [ $# -ge 2 ] || usage; PLANS="$2"; shift 2 ;;
    -r) [ $# -ge 2 ] || usage; ROOT="$2"; shift 2 ;;
    -*) usage ;;
    *) break ;;
  esac
done
[ $# -ge 1 ] || usage
OP="$1"
shift

if [ -z "$ROOT" ]; then
  ROOT="$(bash "$(dirname "$0")/../grill/changes.sh" root 2>/dev/null)" || ROOT="$(pwd)"
fi
ROOT="${ROOT%/}"
[ -n "$BOARD" ] || BOARD="$ROOT/docs/BACKLOG.md"
[ -n "$PLANS" ] || PLANS="$ROOT/docs/changes"
LOCK="$BOARD.lock"

[ -f "$BOARD" ] || { echo "backlog.sh: no such board: $BOARD" >&2; exit 2; }

# The board work, in awk (POSIX). The shell passes the operation through the environment, so no
# argument is ever read as an awk escape: BL_OP, BL_IDS (card IDs, space separated), BL_ARG, BL_SRC,
# BL_DETAILS (one per line), BL_KIND, BL_COL, BL_TODAY, BL_OUT (the temp file a write is built in).
IFS= read -r -d '' AWK_BOARD <<'EOF' || true
function tagdel(s, tag) {
  while (match(s, " #" tag "/[^ ]*")) s = substr(s, 1, RSTART - 1) substr(s, RSTART + RLENGTH)
  return s
}
function setplan(s, p) {
  if (match(s, / #plan\/[^ ]*/)) return substr(s, 1, RSTART) "#plan/" p substr(s, RSTART + RLENGTH)
  return s " #plan/" p
}
function setbox(s, m) { return "- [" m "]" substr(s, 6) }
function isexec(id) { return (id in ccol) && ccol[id] == "Planned" && index(L[cs[id]], " #executing/") > 0 }
function isdone(id) { return (id in ccol) && ccol[id] == "Done" }
function state(id) {
  if (!(id in ccol)) return "unknown"
  return isexec(id) ? "Executing" : ccol[id]
}
function msg(s) { mt[++nm] = s }
function flush(   i) { for (i = 1; i <= nm; i++) print mt[i] }
function parse(   i, t, col, cur, id, num) {
  i = 1
  if (L[1] == "---") {
    for (i = 2; i <= n; i++) if (L[i] == "---") break
    i++
  }
  for (; i <= n; i++) {
    t = L[i]
    if (t ~ /^%% kanban:settings/) break
    if (t ~ /^## /) { col = substr(t, 4); if (!(col in chead)) chead[col] = i; cur = ""; continue }
    if (t ~ /^- \[[ x]\] \*\*I-[0-9]+\*\*/) {
      match(t, /I-[0-9]+/); id = substr(t, RSTART, RLENGTH)
      num = substr(id, 3) + 0; if (num > maxn) maxn = num
      cn++; cid[cn] = id; cur = id
      if (!(id in ccol)) { ccol[id] = col; cs[id] = i; ce[id] = i }
      if (col != "") { colend[col] = i; ncards[col]++ }
      continue
    }
    if (cur != "" && t ~ /^    [^ ]/) {
      ce[cur] = i; if (ccol[cur] != "") colend[ccol[cur]] = i
      if (t ~ /^    (needs|touches) I-[0-9]+: /) {
        na++; atype[na] = (t ~ /^    needs /) ? "needs" : "touches"; asrc[na] = cur; aline[na] = i
        match(t, /I-[0-9]+/); atgt[na] = substr(t, RSTART, RLENGTH); alabel[na] = substr(t, RSTART + RLENGTH + 2)
      }
      continue
    }
    cur = ""
  }
}
function insert_into(c, blk,   p, h) {
  if (!(c in chead)) { print "no column " c; exit 1 }
  if (c in colend) p = colend[c]
  else {
    h = chead[c]; p = h
    if (h + 1 <= n && L[h + 1] == "") p = h + 1
    else blk = "\n" blk
  }
  if (p + 1 <= n && L[p + 1] != "") blk = blk "\n"
  ins[p] = blk
}
function emit(   i) {
  for (i = 1; i <= n; i++) {
    if (!(i in del)) print ((i in repl) ? repl[i] : L[i]) > out
    if (i in ins) printf "%s", ins[i] > out
  }
  close(out)
}
function op_add(   id, k, nd, d, blk) {
  id = sprintf("I-%02d", maxn + 1)
  blk = "- [ ] **" id "** " arg " #source/" src " #created/" today "\n"
  nd = split(ENVIRON["BL_DETAILS"], d, "\n")
  for (k = 1; k <= nd; k++) blk = blk "    " d[k] "\n"
  insert_into("Ideas", blk)
  print id
}
function op_link(   a, b, i, first, w) {
  a = ids[1]; b = ids[2]
  if (kind == "needs") {
    for (i = 1; i <= na; i++) if (atype[i] == "needs" && asrc[i] == a && atgt[i] == b) del[aline[i]] = 1
    w = "needs " b ": " arg
    ins[ce[a]] = "    " w "\n"
  } else {
    first = 0
    for (i = 1; i <= na; i++) {
      if (atype[i] != "touches") continue
      if (!((asrc[i] == a && atgt[i] == b) || (asrc[i] == b && atgt[i] == a))) continue
      if (!first) { first = aline[i]; w = "touches " atgt[i] ": " arg; repl[first] = "    " w }
      else del[aline[i]] = 1
    }
    if (!first) { w = "touches " b ": " arg; ins[ce[a]] = "    " w "\n" }
  }
  print w
}
function op_unlink(   a, b, i, k) {
  a = ids[1]; b = ids[2]
  for (i = 1; i <= na; i++) {
    if ((atype[i] == "needs" && asrc[i] == a && atgt[i] == b) ||
        (atype[i] == "touches" && ((asrc[i] == a && atgt[i] == b) || (asrc[i] == b && atgt[i] == a)))) {
      del[aline[i]] = 1; k++
    }
  }
  if (!k) { print "no arrow between " a " and " b; exit 1 }
}
function op_move(   a, from, to, t, blk, k, hasplan) {
  a = ids[1]; from = ccol[a]; to = ENVIRON["BL_COL"]
  hasplan = index(L[cs[a]], " #plan/") > 0
  if (from == to) {
    if (arg == "" || (to != "Planned" && to != "Done")) { print a " is already in " to; exit 1 }
    repl[cs[a]] = setplan(L[cs[a]], arg)
    print a ": " from " -> " to
    return
  }
  if (to == "Planned" && arg == "" && !hasplan) { print a " needs a plan folder to move to Planned"; exit 1 }
  if (to == "Dropped" && arg == "") { print a " needs a reason to move to Dropped"; exit 1 }
  t = L[cs[a]]
  if (from == "Planned") t = tagdel(t, "executing")
  t = setbox(t, (to == "Done") ? "x" : " ")
  if ((to == "Planned" || to == "Done") && arg != "") t = setplan(t, arg)
  blk = t "\n"
  for (k = cs[a] + 1; k <= ce[a]; k++) blk = blk L[k] "\n"
  if (to == "Dropped") blk = blk "    Dropped " today ": " arg "\n"
  for (k = cs[a]; k <= ce[a]; k++) del[k] = 1
  if (ncards[from] == 1 && cs[a] - 1 >= 1 && L[cs[a] - 1] == "" && ce[a] + 1 <= n && L[ce[a] + 1] == "") del[ce[a] + 1] = 1
  insert_into(to, blk)
  print a ": " from " -> " to
}
function op_start(   k, a, i, x) {
  for (k = 1; k <= nid; k++) inset[ids[k]] = 1
  for (k = 1; k <= nid; k++) {
    a = ids[k]
    if (seen[a]++) continue
    if (ccol[a] != "Planned") { msg(a " has no plan"); continue }
    if (isexec(a)) { msg(a " is already executing"); continue }
    for (i = 1; i <= na; i++) {
      if (atype[i] == "needs" && asrc[i] == a && !isdone(atgt[i]))
        msg(a " waits for " atgt[i] " (" state(atgt[i]) "): " alabel[i])
      if (atype[i] == "touches") {
        if (asrc[i] == a) x = atgt[i]
        else if (atgt[i] == a) x = asrc[i]
        else continue
        if (isexec(x) && !(x in inset)) msg(a " touches " x " (Executing): " alabel[i])
      }
    }
  }
  if (nm) { flush(); exit 1 }
  for (k = 1; k <= nid; k++) {
    a = ids[k]
    if (done[a]++) continue
    repl[cs[a]] = L[cs[a]] " #executing/" today
  }
}
function op_release(   k, a) {
  for (k = 1; k <= nid; k++) {
    a = ids[k]
    if (seen[a]++) continue
    if (!isexec(a)) msg(a " is not executing")
  }
  if (nm) { flush(); exit 1 }
  for (k = 1; k <= nid; k++) {
    a = ids[k]
    if (done[a]++) continue
    repl[cs[a]] = tagdel(L[cs[a]], "executing")
  }
}
function op_ready(   ci, c, k, j, id, um, nr, rd, ne, ex, nb, bl, nbl, line) {
  for (ci = 1; ci <= 2; ci++) {
    c = (ci == 1) ? "Ideas" : "Planned"
    for (k = 1; k <= cn; k++) {
      id = cid[k]
      if (ccol[id] != c) continue
      if (isexec(id)) { ne++; ex = ex (ex == "" ? "" : ", ") id; continue }
      um = 0
      for (j = 1; j <= na; j++) {
        if (asrc[j] == id && atype[j] == "needs" && !isdone(atgt[j])) {
          bl[++nb] = "  " id " waits for " atgt[j] " (" state(atgt[j]) "): " alabel[j]; um = 1
        }
      }
      if (um) nbl++
      else { nr++; rd = rd (rd == "" ? "" : ", ") id }
    }
  }
  line = "Ready (" nr + 0 "):"; if (nr) line = line " " rd; print line
  line = "Executing (" ne + 0 "):"; if (ne) line = line " " ex; print line
  print "Blocked (" nbl + 0 "):"
  for (j = 1; j <= nb; j++) print bl[j]
}
function esc(s) {
  gsub(/&/, "\\&amp;", s); gsub(/</, "\\&lt;", s); gsub(/>/, "\\&gt;", s); gsub(/"/, "\\&quot;", s)
  return s
}
function idn(id) { return substr(id, 3) + 0 }
function ctitle(i,   t, p) {
  t = L[i]
  sub(/^- \[[ x]\] \*\*I-[0-9]+\*\* */, "", t)
  p = index(t, " #")
  if (p) t = substr(t, 1, p - 1)
  return t
}
function boxtitle(t,   cut, k) {
  if (length(t) <= 24) return t
  cut = 23
  while (cut > 0 && (substr(t, cut + 1, 1) in cont)) cut--
  return substr(t, 1, cut) "…"
}
function gstates(   k, id, i, bl, s, t) {
  for (k = 1; k <= cn; k++) {
    id = cid[k]; t = L[cs[id]]
    if (isdone(id)) { gst[id] = "done"; gtx[id] = "done"; continue }
    if (isexec(id)) {
      match(t, / #executing\/[^ ]*/)
      gst[id] = "exec"; gtx[id] = "executing since " substr(t, RSTART + 12, RLENGTH - 12); continue
    }
    bl = ""
    for (i = 1; i <= na; i++) {
      if (atype[i] == "needs" && asrc[i] == id && !isdone(atgt[i]) && index(" " bl ",", " " atgt[i] ",") == 0)
        bl = bl (bl == "" ? "" : ", ") atgt[i]
    }
    if (bl == "") { gst[id] = "ready"; gtx[id] = "ready" }
    else { gst[id] = "blocked"; gtx[id] = "blocked by " bl }
  }
}
function glabel(id,   t, s, k, d) {
  t = L[cs[id]]
  s = id " " ctitle(cs[id]) " | " gtx[id]
  if (match(t, / #plan\/[^ ]*/)) s = s " | plan: " substr(t, RSTART + 7, RLENGTH - 7)
  for (k = cs[id] + 1; k <= ce[id]; k++) {
    d = L[k]
    if (d ~ /^    (needs|touches) I-[0-9]+: /) continue
    sub(/^ +/, "", d)
    s = s " | " d
  }
  return esc(s)
}
function gcolof(id,   i, c, best) {
  if (id in gcol) return gcol[id]
  best = -1
  for (i = 1; i <= ne; i++) if (eto[i] == id) { c = gcolof(efrom[i]); if (c > best) best = c }
  gcol[id] = best + 1
  return gcol[id]
}
function gafter(a, b) { return key[a] > key[b] || (key[a] == key[b] && ginit[a] > ginit[b]) }
function dafter(a, b) {
  if (dsrc[a] != dsrc[b]) return dsrc[a] > dsrc[b]
  if (dtgt[a] != dtgt[b]) return dtgt[a] > dtgt[b]
  if (de[a] != de[b]) return de[a] > de[b]
  return dcol[a] > dcol[b]
}
function greorder(c, dir,   k, j, m, s, nd, cnt, t) {
  cnt = colcnt[c]
  for (k = 1; k <= cnt; k++) {
    nd = colnodes[c, k]
    m = dir ? nl[nd] : nr[nd]
    if (m == 0) key[nd] = pos[nd]
    else {
      s = 0
      for (j = 1; j <= m; j++) s += pos[dir ? lnb[nd, j] : rnb[nd, j]]
      key[nd] = s / m
    }
  }
  for (k = 2; k <= cnt; k++) {
    t = colnodes[c, k]; j = k - 1
    while (j >= 1 && gafter(colnodes[c, j], t)) { colnodes[c, j + 1] = colnodes[c, j]; j-- }
    colnodes[c, j + 1] = t
  }
  for (k = 1; k <= cnt; k++) pos[colnodes[c, k]] = k - 1
}
function gcross(   g, a, b, x, m) {
  x = 0
  for (g = 0; g < maxc; g++) {
    m = gapn[g]
    for (a = 1; a < m; a++)
      for (b = a + 1; b <= m; b++)
        if ((pos[su[gapseg[g, a]]] - pos[su[gapseg[g, b]]]) * (pos[sv[gapseg[g, a]]] - pos[sv[gapseg[g, b]]]) < 0) x++
  }
  return x
}
function gpath(e,   c0, c1, c, nx, x0, y0, x1, y1, d) {
  c0 = gcol[efrom[e]]; c1 = gcol[eto[e]]
  x0 = 20 + 230 * c0 + 190; y0 = 40 + 58 * pos[efrom[e]] + 20
  d = "M" x0 " " y0
  for (c = c0 + 1; c <= c1; c++) {
    if (c == c1) { nx = eto[e]; x1 = 20 + 230 * c }
    else { nx = "~" e "." c; x1 = 20 + 230 * c }
    y1 = 40 + 58 * pos[nx] + 20
    d = d " C" (x0 + 40) " " y0 " " (x1 - 40) " " y1 " " x1 " " y1
    if (c < c1) { x0 = x1 + 190; y0 = y1; d = d " L" x0 " " y0 }
  }
  return d
}
function gview(view,   k, i, j, e, c, id, nd, nv, nn, nde, v, t, u, p, x, best, cnt, m, g, mr, sym, cls, sx, sy, tx, ty, q) {
  delete vis; delete gcol; delete colcnt; delete nl; delete nr; delete gapn; delete colnodes
  delete lnb; delete rnb; delete gapseg; delete pos; delete ncol; delete ginit; delete bestpos
  nv = 0
  for (k = 1; k <= cn; k++) {
    id = cid[k]
    if (ccol[id] == "Dropped") continue
    if (view == "open" && ccol[id] == "Done") continue
    vis[id] = 1; vl[++nv] = id
  }
  for (i = 2; i <= nv; i++) {
    t = vl[i]; j = i - 1
    while (j >= 1 && idn(vl[j]) > idn(t)) { vl[j + 1] = vl[j]; j-- }
    vl[j + 1] = t
  }
  ne = 0
  for (i = 1; i <= na; i++) {
    if (atype[i] == "needs" && (asrc[i] in vis) && (atgt[i] in vis)) { ne++; efrom[ne] = atgt[i]; eto[ne] = asrc[i]; earrow[ne] = i }
  }
  maxc = 0
  for (k = 1; k <= nv; k++) { c = gcolof(vl[k]); if (c > maxc) maxc = c }
  nn = 0
  for (k = 1; k <= nv; k++) { id = vl[k]; nn++; ginit[id] = nn; ncol[id] = gcol[id] }
  nde = 0
  for (e = 1; e <= ne; e++)
    for (c = gcol[efrom[e]] + 1; c < gcol[eto[e]]; c++) {
      nde++; dn[nde] = "~" e "." c; dsrc[dn[nde]] = idn(eto[e]); dtgt[dn[nde]] = idn(efrom[e]); de[dn[nde]] = e; dcol[dn[nde]] = c
    }
  for (i = 2; i <= nde; i++) {
    t = dn[i]; j = i - 1
    while (j >= 1 && dafter(dn[j], t)) { dn[j + 1] = dn[j]; j-- }
    dn[j + 1] = t
  }
  for (k = 1; k <= nde; k++) { nn++; ginit[dn[k]] = nn; ncol[dn[k]] = dcol[dn[k]] }
  for (k = 1; k <= nv; k++) { id = vl[k]; c = gcol[id]; colcnt[c]++; colnodes[c, colcnt[c]] = id; pos[id] = colcnt[c] - 1 }
  for (k = 1; k <= nde; k++) { id = dn[k]; c = ncol[id]; colcnt[c]++; colnodes[c, colcnt[c]] = id; pos[id] = colcnt[c] - 1 }
  ns = 0
  for (e = 1; e <= ne; e++) {
    u = efrom[e]
    for (c = gcol[efrom[e]] + 1; c <= gcol[eto[e]]; c++) {
      v = (c == gcol[eto[e]]) ? eto[e] : "~" e "." c
      ns++; su[ns] = u; sv[ns] = v
      g = c - 1; gapn[g]++; gapseg[g, gapn[g]] = ns
      nr[u]++; rnb[u, nr[u]] = v
      nl[v]++; lnb[v, nl[v]] = u
      u = v
    }
  }
  best = gcross()
  for (k in pos) bestpos[k] = pos[k]
  for (p = 0; p < 8 && best > 0; p++) {
    if (p % 2 == 0) { for (c = 1; c <= maxc; c++) greorder(c, 1) }
    else { for (c = maxc - 1; c >= 0; c--) greorder(c, 0) }
    x = gcross()
    if (x < best) { best = x; for (k in pos) bestpos[k] = pos[k] }
  }
  for (k in pos) pos[k] = bestpos[k]
  mr = 0
  for (c = 0; c <= maxc; c++) if (colcnt[c] > mr) mr = colcnt[c]
  if (view == "open") print "<svg id=\"open\" width=\"" (20 + 230 * (maxc + 1)) "\" height=\"" (40 + 58 * mr + 10) "\">" > out
  else print "<svg id=\"all\" style=\"display:none\" width=\"" (20 + 230 * (maxc + 1)) "\" height=\"" (40 + 58 * mr + 10) "\">" > out
  for (c = 0; c <= maxc; c++) print "<text class=\"colh\" x=\"" (20 + 230 * c) "\" y=\"22\">depth " c "</text>" > out
  for (e = 1; e <= ne; e++) {
    i = earrow[e]
    print "<path class=\"edge\" data-from=\"" efrom[e] "\" data-to=\"" eto[e] "\" data-label=\"" esc(eto[e] " needs " efrom[e] ": " alabel[i]) "\" d=\"" gpath(e) "\" marker-end=\"url(#ar)\"/>" > out
  }
  for (i = 1; i <= na; i++) {
    if (atype[i] != "touches" || !(asrc[i] in vis) || !(atgt[i] in vis)) continue
    sx = 20 + 230 * gcol[asrc[i]] + 95; sy = 40 + 58 * pos[asrc[i]] + 40
    tx = 20 + 230 * gcol[atgt[i]] + 95; ty = 40 + 58 * pos[atgt[i]] + 40
    print "<path class=\"touch\" data-from=\"" asrc[i] "\" data-to=\"" atgt[i] "\" data-label=\"" esc(asrc[i] " touches " atgt[i] ": " alabel[i]) "\" d=\"M" sx " " sy " Q" ((sx + tx) / 2) " " ((sy > ty ? sy : ty) + 40) " " tx " " ty "\"/>" > out
  }
  for (c = 0; c <= maxc; c++)
    for (q = 1; q <= colcnt[c]; q++) {
      id = colnodes[c, q]
      if (!(id in vis)) continue
      cls = gst[id]
      sym = (cls == "ready") ? "○" : (cls == "exec") ? "▶" : (cls == "blocked") ? "■" : "✓"
      print "<g class=\"card " cls "\" data-id=\"" id "\" data-col=\"" c "\" data-row=\"" pos[id] "\" data-state=\"" cls "\" data-label=\"" glabel(id) "\" transform=\"translate(" (20 + 230 * c) "," (40 + 58 * pos[id]) ")\"><rect width=\"190\" height=\"40\"/><text class=\"id\" x=\"8\" y=\"17\">" sym " " id "</text><text x=\"8\" y=\"32\">" esc(boxtitle(ctitle(cs[id]))) "</text></g>" > out
    }
  if (view == "open") print "<defs><marker id=\"ar\" viewBox=\"0 0 10 10\" refX=\"9\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto\"><path d=\"M0 0L10 5L0 10z\" fill=\"#7f849c\"/></marker></defs>" > out
  print "</svg>" > out
}
function op_graph(   tpl, bp, ln, line, i) {
  tpl = ENVIRON["BL_TPL"]; bp = ENVIRON["BL_BOARDPATH"]
  if (out == "") { print "backlog.sh: no output file" > "/dev/stderr"; exit 1 }
  for (i = 128; i < 192; i++) cont[sprintf("%c", i)] = 1
  gstates()
  while ((getline line < tpl) > 0) {
    ln++
    if (ln == 2) print "<!-- principia board: " bp " -->" > out
    else if (line == "<!--GRAPH-->") { gview("open"); gview("all") }
    else print line > out
  }
  if (!ln) { print "backlog.sh: cannot read template " tpl > "/dev/stderr"; exit 1 }
  close(tpl)
  close(out)
}
{ L[NR] = $0 }
END {
  n = NR
  op = ENVIRON["BL_OP"]; arg = ENVIRON["BL_ARG"]; src = ENVIRON["BL_SRC"]; kind = ENVIRON["BL_KIND"]
  today = ENVIRON["BL_TODAY"]; out = ENVIRON["BL_OUT"]
  nid = split(ENVIRON["BL_IDS"], ids, " ")
  parse()
  bad = 0
  for (k = 1; k <= nid; k++) if (!(ids[k] in ccol)) { print "unknown card " ids[k]; bad = 1 }
  if (bad) exit 1
  if (op == "add") op_add()
  else if (op == "link") op_link()
  else if (op == "unlink") op_unlink()
  else if (op == "move") op_move()
  else if (op == "start") op_start()
  else if (op == "release") op_release()
  else if (op == "ready") { op_ready(); exit 0 }
  else if (op == "graph") { op_graph(); exit 0 }
  else { print "backlog.sh: unknown operation " op > "/dev/stderr"; exit 2 }
  emit()
  exit 0
}
EOF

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

# A write: lock, build the new board in a temp file, check it, mv it over the board.
write_op() {
  local res rc chk mode
  acquire_lock || { echo "backlog.sh: could not lock $BOARD" >&2; exit 2; }
  TMP="$BOARD.tmp.$$"
  export BL_OP="$OP" BL_TODAY="$(date +%F)" BL_OUT="$TMP"
  res="$(awk "$AWK_BOARD" "$BOARD")"
  rc=$?
  if [ "$rc" -eq 1 ]; then
    [ -n "$res" ] && printf '%s\n' "$res"
    exit 1
  fi
  [ "$rc" -eq 0 ] || exit 2
  if ! chk="$(bash "$HERE/check-board.sh" "$TMP" 2>&1)"; then
    printf '%s\n' "$chk"
    exit 1
  fi
  mode="$(stat -c %a "$BOARD" 2>/dev/null || stat -f %Lp "$BOARD" 2>/dev/null)" && chmod "$mode" "$TMP" 2>/dev/null
  mv "$TMP" "$BOARD" || exit 2
  TMP=""
  refresh_graph
  [ -n "$res" ] && printf '%s\n' "$res"
  return 0
}

# The paths a plan creates or modifies (a (read) entry is ignored), root prefix removed.
plan_paths() {
  BL_ROOT="$ROOT" awk '
    /^ *- `[^`]+` \((create|modify)\)/ {
      s = $0; sub(/^ *- `/, "", s); sub(/`.*/, "", s)
      r = ENVIRON["BL_ROOT"] "/"
      if (index(s, r) == 1) s = substr(s, length(r) + 1)
      print s
    }' "$1" | LC_ALL=C sort -u
}

# The card IDs of a plan's frontmatter "card:" line, in order.
plan_cards() {
  awk '
    NR == 1 { fm = ($0 == "---"); next }
    fm && $0 == "---" { exit }
    fm && /^card:/ { s = $0; while (match(s, /I-[0-9]+/)) { print substr(s, RSTART, RLENGTH); s = substr(s, RSTART + RLENGTH) } }
  ' "$1"
}

# The first word of a plan's frontmatter "status:" line.
plan_status() {
  awk '
    NR == 1 { fm = ($0 == "---"); next }
    fm && $0 == "---" { exit }
    fm && /^status:/ { s = $0; sub(/^status:[ ]*/, "", s); split(s, w, " "); print w[1]; exit }
  ' "$1"
}

op_overlap() {
  local plan="$1" thisdir other od st mycards ocards mypaths opaths shared a b
  [ -f "$plan" ] || { echo "backlog.sh: no such plan: $plan" >&2; exit 2; }
  thisdir="$(cd "$(dirname "$plan")" && pwd -P)"
  mycards="$(plan_cards "$plan")"
  [ -n "$mycards" ] || { echo "$plan has no card"; exit 1; }
  mypaths="$(plan_paths "$plan")"
  for other in "$PLANS"/*/plan.md; do
    [ -f "$other" ] || continue
    od="$(cd "$(dirname "$other")" && pwd -P)"
    [ "$od" = "$thisdir" ] && continue
    st="$(plan_status "$other")"
    case "$st" in draft|approved) ;; *) continue ;; esac
    ocards="$(plan_cards "$other")"
    [ -n "$ocards" ] || continue
    opaths="$(plan_paths "$other")"
    shared="$(LC_ALL=C comm -12 <(printf '%s\n' "$mypaths") <(printf '%s\n' "$opaths") |
      awk 'NF { s = s (s == "" ? "" : ", ") $0 } END { if (s != "") print s }')"
    [ -n "$shared" ] || continue
    for a in $mycards; do
      for b in $ocards; do
        echo "$a touches $b: $shared"
      done
    done
  done
  return 0
}

# Where the graph file goes: next to the id ledger (the git common dir), else under the root.
graph_path() {
  local c r="$ROOT"
  case "$r" in /*) ;; *) r="$PWD/$r" ;; esac
  if c="$(git -C "$ROOT" rev-parse --git-common-dir 2>/dev/null)" && [ -n "$c" ]; then
    case "$c" in /*) ;; *) c="$r/$c" ;; esac
    printf '%s\n' "$c/principia/board.html"
  else
    printf '%s\n' "$r/.principia/board.html"
  fi
}

# Build the graph HTML in a temp file next to the target and mv it over. Prints the reason on stderr and returns 1 on failure.
gen_graph() {
  local gp gdir bp res
  gp="$(graph_path)"
  gdir="$(dirname "$gp")"
  bp="$(cd "$(dirname "$BOARD")" 2>/dev/null && pwd)/$(basename "$BOARD")"
  TMP="$gdir/board.html.tmp.$$"
  if ! res="$(mkdir -p "$gdir" 2>&1)"; then
    echo "backlog.sh: graph not updated: ${res:-cannot create $gdir}" >&2
    TMP=""
    return 1
  fi
  if ! res="$(BL_OP=graph BL_TPL="$HERE/graph.html" BL_BOARDPATH="$bp" BL_OUT="$TMP" awk "$AWK_BOARD" "$BOARD" 2>&1)"; then
    echo "backlog.sh: graph not updated: ${res:-awk failed}" >&2
    rm -f "$TMP"
    TMP=""
    return 1
  fi
  if ! res="$(mv "$TMP" "$gp" 2>&1)"; then
    echo "backlog.sh: graph not updated: ${res:-cannot write $gp}" >&2
    rm -f "$TMP"
    TMP=""
    return 1
  fi
  TMP=""
  return 0
}

# graph: print the path of the regenerated graph file. No lock, never writes the board.
op_graph_file() {
  gen_graph || exit 1
  printf '%s\n' "$(graph_path)"
  exit 0
}

# After a board write, refresh the graph file when it exists and was made for this board.
refresh_graph() {
  local gp bp
  gp="$(graph_path)"
  [ -f "$gp" ] || return 0
  bp="$(cd "$(dirname "$BOARD")" 2>/dev/null && pwd)/$(basename "$BOARD")"
  [ "$(sed -n 2p "$gp")" = "<!-- principia board: $bp -->" ] || return 0
  gen_graph || true
  return 0
}

export BL_IDS="" BL_ARG="" BL_SRC="" BL_DETAILS="" BL_KIND="" BL_COL=""
case "$OP" in
  add)
    [ $# -ge 2 ] || usage
    case "$1" in user|claude) ;; *) usage ;; esac
    [ -n "$2" ] || usage
    BL_SRC="$1"
    BL_ARG="$2"
    shift 2
    BL_DETAILS="$(printf '%s\n' "$@")"
    [ $# -gt 0 ] || BL_DETAILS=""
    write_op
    ;;
  link)
    [ $# -ge 4 ] || usage
    case "$2" in needs|touches) ;; *) usage ;; esac
    BL_IDS="$1 $3"
    BL_KIND="$2"
    BL_ARG="${*:4}"
    [ -n "$BL_ARG" ] || usage
    write_op
    ;;
  unlink)
    [ $# -eq 2 ] || usage
    BL_IDS="$1 $2"
    write_op
    ;;
  move)
    [ $# -ge 2 ] || usage
    case "$(printf '%s' "$2" | tr '[:upper:]' '[:lower:]')" in
      ideas) BL_COL="Ideas" ;;
      planned) BL_COL="Planned" ;;
      done) BL_COL="Done" ;;
      dropped) BL_COL="Dropped" ;;
      *) usage ;;
    esac
    BL_IDS="$1"
    BL_ARG="${*:3}"
    write_op
    ;;
  start|release)
    [ $# -ge 1 ] || usage
    BL_IDS="$*"
    write_op
    ;;
  ready)
    [ $# -eq 0 ] || usage
    BL_OP=ready awk "$AWK_BOARD" "$BOARD"
    exit $?
    ;;
  overlap)
    [ $# -eq 1 ] || usage
    op_overlap "$1"
    ;;
  graph)
    [ $# -eq 0 ] || usage
    op_graph_file
    ;;
  *) usage ;;
esac
exit 0
