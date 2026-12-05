# 01: Where is the graph's layout computed?

Status: decided: A (2026-12-01)
The user chose A after comparing the three prototypes in `prototypes/`: same picture as B, and the layout is testable in shell.
Blocks: the test strategy, the generator's language, the size of the HTML, the "Done hidden" behaviour

## Context

`/ideas graph` turns `docs/BACKLOG.md` into one HTML file opened over `file://`. Over `file://` the browser cannot fetch sibling files, so data and code must be inlined in the one file ([v8.dev](https://v8.dev/features/subsume-json)). The board is already parsed by one POSIX awk program, `AWK_BOARD` in `skills/ideas/backlog.sh:69-274`, which must run on mawk. The I-04 plan banned jq, flock, python and node from the scripts (`docs/changes/idea-graph/plan.md:518`). The repo has no package.json or JS toolchain. Shell tests (`tests/backlog-script.test.sh`) are the only way board scripts are tested. A minimal layered layout has four steps: longest-path layering, dummy nodes for long edges, barycenter sweeps, then coordinates. Pitfalls: keep the best order seen, not the last, and break ties by ID so that runs are deterministic ([layered-layout notes](https://til.desertthunder.dev/notes/2026/08/22/layer-graph-drawing/)).

## Options

### A: Layout in awk, a static SVG, and a little JS for interaction

A new read-only `graph` operation in `backlog.sh` reuses `parse()`, computes each card's column (longest path over `needs`) and its row (barycenter sweeps, ties broken by ID), and writes the HTML with every card already positioned: an `<svg>` holding boxes and arrows, each with `data-id`, `data-col`, `data-row` and `data-state` attributes. About 60 lines of inline JS do only the interaction: focus upstream and downstream on click, the Done toggle, and hover labels.

- **Pros**: the layout is tested in bash like the rest (`grep 'data-id="I-07" data-col="2"'`). The same board always gives the same file. No new runtime.
- **Cons**: barycenter sweeps and dummy nodes in POSIX awk are awkward to write and read. Showing Done changes the depths, so the file must hold two layouts (open cards only, and all cards) and the toggle switches between them.
- **Cost**: M–L (awk layout of about 150 lines plus the HTML template)
- **Risk**: med. mawk quirks (no `asort`, so sorting is done by hand). The two-layout toggle is a little clunky.

### B: Data in awk, layout in the browser's JS

awk only extracts cards and arrows into a `<script type="application/json">` block, escaped. An inline JS template of about 250 lines, kept as a file next to the script (`skills/ideas/graph.html.tpl`), does the layering, the barycenter sweeps and the drawing when the page opens, and redoes them when Done is toggled.

- **Pros**: the layout code is in a language that fits it (arrays, sort, Map). Toggling Done just relays out. awk stays small, at about 40 lines.
- **Cons**: the layout cannot be tested by the shell tests. It needs a JS runner (node, which the scripts must not depend on) or a manual browser check. Bugs in the layout are found by eye.
- **Cost**: M
- **Risk**: med. The layout logic goes untested, or the repo's test runner gains a node dependency.

### C: Data in awk, layout by vendored @dagrejs/dagre

Like B, but the layout is `@dagrejs/dagre` 3.1.4 (MIT; 49 KB minified, 17 KB gzipped; [npm](https://www.npmjs.com/package/@dagrejs/dagre)), vendored once into `skills/ideas/vendor/` and inlined in every generated file. JS only builds the graph, calls `dagre.layout` and draws.

- **Pros**: a proven layout (network-simplex ranking, Brandes-Köpf coordinates) with fewer crossings. The least code of our own.
- **Cons**: 49 KB of third-party code in the repo, pinned by hand. Its ranking is not "column = dependency depth", so the columns lose their meaning ("everything in column 2 waits on exactly one level"). It goes against the card's "No library". Still untestable in shell.
- **Cost**: S–M
- **Risk**: low for the layout, med for the meaning of the columns and for upkeep.

## Comparison

| | A | B | C |
| --- | --- | --- | --- |
| Column = dependency depth | yes | yes | no (network simplex) |
| Layout tested by the repo's shell tests | yes | no | no |
| No library, no new runtime | yes | yes | no |
| Done toggle | two precomputed layouts | relayout | relayout |
| Our own code | ~150 awk + 60 JS | ~40 awk + 250 JS | ~40 awk + 80 JS + 49 KB vendored |
| Cost | M–L | M | S–M |
| Risk | med | med | med |

## Recommendation

**A**, because column and row are the whole point of the view, and A is the only option where the shell tests check them against hand-computed values ("I-07 is in column 2"). In B and C they would be checked by eye. The two-layout cost is small: two passes of the same function. What would change it: if you accept node as a test-only dependency (not used by the scripts), B becomes the better route.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
