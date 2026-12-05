---
status: done
slug: board-graph
created: 2026-12-01
lane: feature
mode: classic
extras: [web-research]
card: I-06
---

# Plan: /ideas graph, an offline HTML graph of the board

## Context

When you choose which card to grill or start next, `/ideas board` prints columns and lists in chat, and the shape of the `needs` chains and of the `touches` collisions is lost. This change adds `/ideas graph`: a read-only, offline, self-contained HTML file that draws `docs/BACKLOG.md` for you in a browser, not for agents. Cards are boxes in columns by dependency depth (column 0 = can start now), ordered to cut crossings, with status symbols; a click focuses a card's upstream and downstream, Done is hidden behind a toggle, labels show on hover. Approach: a new read-only `graph` operation in `skills/ideas/backlog.sh` reuses its awk parser, computes the layout itself (longest path plus barycenter sweeps, no library, no node) and writes `<git-common-dir>/principia/board.html`; every later board write regenerates the file once it exists.

## Review

### Assumptions

- A1 [high]: a write regenerates the graph only when the existing file's first comment names the same board (`<!-- principia board: <abs board path> -->`), so test runs on temp boards never overwrite this repo's real graph; this adds case S5.5 to the frozen stories. Tasks: T1, T3, T4. Instead: regenerate whenever the file at the computed path exists, and have every test pass `-r <temp dir>`.
- A2 [high]: the page's CSS and JS live in a new template file `skills/ideas/graph.html`, which awk copies line by line and fills at the marker line `<!--GRAPH-->`, instead of being embedded in `backlog.sh`. Tasks: T2, T3. Instead: a third heredoc inside `backlog.sh`.
- A3: `/ideas graph` opens the file with the first of `xdg-open` or `open` found by `command -v`, in the background, and only prints the path when neither exists. Tasks: T5. Instead: print the path only.
- A4: the box shows the title cut to 24 bytes (23 plus `…`) as in the prototypes, and the layout spacing is the prototypes' (column 230 px, row 58 px, box 190 × 40 px). Tasks: T2, T3. Instead: wrap the title on two lines.
- A5: version 0.20.0 → 0.21.0, with the README, `docs/wiki/commands.md`, `docs/wiki/README.md` and the plugin description updated. Tasks: T6. Instead: no docs change.
- A6: the three prototypes and their inputs in `docs/changes/board-graph/prototypes/` are committed with the change, as earlier changes did. Tasks: none (Commit). Instead: delete them in Closing.

### Files touched

- `skills/ideas/`: `backlog.sh` (the `graph` operation, the path, the regeneration after writes), `graph.html` (new, A2), `SKILL.md`, `BOARD-OPS.md`, `BACKLOG-FORMAT.md`. The view and the subcommand.
- `tests/`: `backlog-graph.test.sh` (new), `fixtures/backlog/g-graph.md`, `fixtures/backlog/g-cross.md` (new).
- `docs/`: `wiki/commands.md`, `wiki/README.md` (A5), `BACKLOG.md` (the card moves).
- root: `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (A5).

### Risks

- I-09 (plan-handoff) is executing and has uncommitted edits in `README.md`, `docs/wiki/commands.md`, `.claude-plugin/plugin.json` and `marketplace.json`; the same edits by T6 would mix two changes in one diff. Mitigation: the wave-0 gate and the `touches` arrows; T6 runs after I-09 is committed, and its edits are additive.
- The barycenter sweeps and the hand-written sorts must run on mawk (no `asort`, no `length(array)` guarantees, byte-based `length`/`substr`). Mitigation: POSIX awk only, the tests run under the system awk, S6.1 bounds the time.
- `tests/backlog-check.test.sh` S6.2 already fails (it freezes `hooks/register.tsx` at `c940f89`, which I-09 changed). It is I-09's, not this plan's. Mitigation: Conventions (b); Final verification names it.
- Riskiest task: T3 Implement `backlog.sh graph`, because it holds the whole layout, the HTML contract that T2's JS and T1's tests read, and the escaping.

## User stories

Fixture `g-graph.md` = the 14 cards of `prototypes/board.json` as a board: Done I-09, I-16 (I-16 needs I-09); Planned I-14 (#executing, needs I-09); Ideas I-10, I-13 (need I-09), I-18, I-11 and I-12 (need I-10), I-19 (needs I-18), I-15 (needs I-14, I-11), I-17 (needs I-16, I-12), I-20 (needs I-15), I-21 (needs I-17, I-20, I-19); Dropped I-22; I-12 touches I-14: Assets/Scripts/Ship.cs; I-18 touches I-17: Assets/Scripts/GameState.cs.
"open view" = the `<svg id="open">` (Done hidden); "all view" = the `<svg id="all">` (Done shown). Dropped cards are in neither.

### S1: Columns by dependency depth

Given a board, when `backlog.sh graph` runs, then each card's `data-col` is the length of the longest `needs` chain behind it among the cards of that view, so column 0 holds exactly the cards that need nothing visible.
Validation: automated `tests/backlog-graph.test.sh` (S1.*)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | g-graph, open view | I-10, I-13, I-14, I-18 → 0; I-11, I-12, I-19 → 1; I-15, I-17 → 2; I-20 → 3; I-21 → 4 | analytic: longest path by hand, Done cards removed | exact |
| S1.2 | g-graph, all view | I-09, I-18 → 0; I-16, I-10, I-13, I-14, I-19 → 1; I-11, I-12 → 2; I-15, I-17 → 3; I-20 → 4; I-21 → 5 | analytic: longest path by hand | exact |
| S1.3 | g-graph, I-17 (needs Done I-16 and open I-12) | open view col 2, all view col 3 | analytic | exact |

### S2: Row order cuts crossings and is deterministic

Given two cards in one column whose ID order would cross their arrows, when the graph is generated, then barycenter ordering swaps them; and the same board always gives the same bytes.
Validation: automated `tests/backlog-graph.test.sh` (S2.*)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | `g-cross.md`: I-01, I-02 need nothing; I-03 needs I-02; I-04 needs I-01 | open view: I-01 row 0, I-02 row 1, I-04 row 0, I-03 row 1 | analytic: barycenter of I-04 = 0, of I-03 = 1 | exact |
| S2.2 | g-graph, `graph` run twice | the two files are byte-identical (`cmp -s`) | property: determinism, ties broken by ID | exact |
| S2.3 | g-graph, open view | no two cards share a (col, row) pair | property | exact |

### S3: What is drawn

Given g-graph, when the graph is generated, then cards carry their state, Dropped cards never appear, Done cards appear only in the all view, arrows to hidden cards are not drawn, `touches` arrows and hover labels are present, and board text is HTML-escaped.
Validation: automated `tests/backlog-graph.test.sh` (S3.*)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | g-graph | `data-state`: I-10 ready, I-14 exec, I-17 blocked, I-21 blocked, I-09 done (all view) | analytic: BACKLOG-FORMAT.md states | exact |
| S3.2 | g-graph | no `data-id="I-22"` anywhere in the file | user: Dropped always hidden | exact |
| S3.3 | g-graph | `data-id="I-09"` and `data-id="I-16"` only inside the all view; no edge with `data-from="I-09"` or `data-from="I-16"` in the open view | user: Done hidden by default | exact |
| S3.4 | g-graph | an edge with `data-label="I-15 needs I-14: Leo and ship assets, BlinkSchedule"`; a touches path with `data-label="I-12 touches I-14: Assets/Scripts/Ship.cs"` | user: labels on hover | exact |
| S3.5 | a card titled `Fix <script>alert(1)</script> & "q"` | the file contains `Fix &lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;q&quot;` and no `<script>alert` | property: HTML escaping | exact |
| S3.6 | g-graph, card I-14 hover label | contains `executing since 2026-11-30` and `docs/changes/leo-leaves-ship`; I-17's contains `blocked by I-12` | user: hover content | exact |

### S4: Where the file goes

Given a project, when `backlog.sh graph` runs, then it writes `<git-common-dir>/principia/board.html` (or `<root>/.principia/board.html` outside git), prints that path as its last line, exits 0, and leaves the board byte-identical.
Validation: automated `tests/backlog-graph.test.sh` (S4.*)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | temp dir with `git init`, g-graph as docs/BACKLOG.md | `.git/principia/board.html` exists; last stdout line is its absolute path; exit 0 | user: decision 2 | exact |
| S4.2 | temp dir without git | `.principia/board.html` exists | reference: `skills/specify/ids.sh` fallback | exact |
| S4.3 | either | board unchanged (`cmp -s` with the copy) and no `docs/BACKLOG.md.lock` left | property | exact |
| S4.4 | the generated file | contains no `src=` or `href=` pointing at http(s) | user: offline, no library | exact |

### S5: Regenerated after every board write, once it exists

Given the graph file exists, when any write (`add`, `link`, `unlink`, `move`, `start`, `release`) succeeds, then the file is regenerated; given it does not exist, no write creates it; and a graph failure never fails the write.
Validation: automated `tests/backlog-graph.test.sh` (S5.*)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | graph generated, then `link I-13 needs I-10 the ship model` | file contains `data-label="I-13 needs I-10: the ship model"`; I-13 open view col 1 | analytic | exact |
| S5.2 | no graph file, then `link I-13 needs I-10 x` | exit 0; graph file still absent | user: only if it exists | exact |
| S5.3 | graph file exists, its directory made read-only (chmod 555), then `add user "New idea"` | exit 0; board has the new card; stderr has a line starting `backlog.sh: graph not updated` | user: failure never fails the write | exact |
| S5.4 | a refused write (`link I-10 needs I-21 x`, a cycle) | exit 1; graph file byte-identical | property | exact |

### S6: Scale

Given a board of 200 open cards in a chain of 20 levels with 10 cards per level, each needing 2 cards of the level before, when `graph` runs under the system awk (mawk), then it finishes in under 5 s.
Validation: automated `tests/backlog-graph.test.sh` (S6.1)

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | generated 200-card board | exit 0, wall time < 5 s, the last level's cards at col 19 | property: longest path = 19 | 5 s |

### S7: /ideas graph in the browser

Given this repository's board, when the user runs `/ideas graph`, then the agent runs `backlog.sh graph`, prints the path, and opens it with `xdg-open` (or `open`) when present; in the browser a click on a card dims everything not upstream or downstream of it, a click on the background clears it, hovering a card or an arrow shows its label, "show Done" switches to the all view, and long arrows do not pass under cards.
Validation: manual: run `/ideas graph` here and on `tests/fixtures/backlog/g-graph.md`, and check each behaviour above in the browser.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | click I-12 on g-graph | highlighted: I-10, I-12, I-17, I-21; the rest dimmed | analytic: upstream + downstream of I-12 in the open view | exact |
| S7.2 | `/ideas graph` with no board | "No board yet: run /ideas <your ideas> first." and nothing written | reference: BOARD-OPS.md, Missing board | exact |

S5 gets one more case, from A1:

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.5 | graph generated for board B1 in dir T; then a second board B2 (copy of g-graph) in dir T2 with `-r T` (same graph path) and `link I-13 needs I-10 x` on B2 | exit 0; the graph file is byte-identical to before | user: A1 | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Read-only or editable | Read-only; the board changes only through chat | A `file://` page cannot write the board, and every write goes through `backlog.sh` under its lock | interview |
| 2 | AI help with arrows | None here; `/ideas` and `/grill` already propose `needs` arrows | The user said the existing proposals cover it | interview |
| 3 | Where the layout is computed | A: in awk, static SVG, small JS for interaction | Columns and rows are tested in shell; same picture as B; dagre (C) breaks "column = depth" | `decisions/01-layout-engine.md`, `prototypes/` |
| 4 | Where the file goes | `<git-common-dir>/principia/board.html`, else `<root>/.principia/board.html` | Never committed, no ignore edit, shared by worktrees; precedent `skills/specify/ids.sh` | interview |
| 5 | When it is regenerated | On `/ideas graph`, and after every successful board write once the file exists; a graph failure never fails the write | Keep the tab open, press F5 after each change in chat | interview |
| 6 | What is drawn | Symbol, ID, cut title on the box; full title, state, plan, details on hover; arrow labels on hover; Dropped never; focus follows `needs` only | What you need to choose, without clutter | interview |

## Out of scope

- Editing the board from the browser (drag, buttons, copy-command buttons), because the page cannot write the board and writes belong to `backlog.sh`.
- An AI review proposing missing `needs` arrows, because `/ideas` and `/grill` already propose them.
- Dropped cards in the view, because they have no live arrows.
- A critical-path highlight, because without durations it is the longest chain, which the columns already show.
- Transitive reduction, because every `needs` arrow carries a label the user wrote.
- Search, filters, a minimap, because boards hold dozens of cards, not hundreds.
- Any JS library (dagre, d3-dag, mermaid, elkjs), because the layout is ours and offline.
- Committing the HTML, and live reload inside the page (the user presses F5).

## Tolerances

Deterministic:

| Test | rtol | atol | Reason | Derivation |
| --- | --- | --- | --- | --- |
| `tests/backlog-graph.test.sh` S6.1 | n/a | 5 s wall time | model approximation | a 200-card board is about 10× the boards in use; 5 s is far above the milliseconds the layout needs, so only a quadratic blow-up fails it |

Every other case asserts exact strings or integers.

## Conventions

- Root: the repository root. Shell scripts are bash with `#!/usr/bin/env bash` and `set -u`; board parsing is POSIX awk that must run on mawk (the system awk here is `/usr/bin/mawk` 1.3.4): no `asort`, `gensub`, `length(arr)`, `delete arr` of a whole array is allowed. No new dependency: no jq, flock, python, node, or JS library.
- Shell tests print `ok <case>` or `FAIL <case>: <why>`, then `<n> pass, <m> fail`, and exit 1 on any fail (see `tests/backlog-script.test.sh`). Commands, from the root: `bash tests/backlog-graph.test.sh`, `bash tests/backlog-script.test.sh`, `bash tests/backlog-check.test.sh`, `bash tests/ids-script.test.sh`, `claude plugin test .`, `claude plugin validate .`.
- Markdown docs: English, short sentences, no em dashes.
- Executors never commit.
- Before each wave, read the `#plan/` of every other card in docs/BACKLOG.md carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-06 touches <other> <file>`.

### The HTML contract (T1, T2, T3 all rely on it)

The file is the template `skills/ideas/graph.html` with one change: its line `<!--GRAPH-->` is replaced by the generated lines below. Its second line is `<!-- principia board: <absolute board path> -->`.

```html
<svg id="open" width="W" height="H">
<path class="edge" data-from="I-14" data-to="I-15" data-label="I-15 needs I-14: Leo and ship assets, BlinkSchedule" d="..." marker-end="url(#ar)"/>
<path class="touch" data-from="I-12" data-to="I-14" data-label="I-12 touches I-14: Assets/Scripts/Ship.cs" d="..."/>
<g class="card exec" data-id="I-14" data-col="0" data-row="2" data-state="exec" data-label="I-14 Make Leo leave the ship | executing since 2026-11-30 | plan: docs/changes/leo-leaves-ship" transform="translate(20,156)"><rect width="190" height="40"/><text class="id" x="8" y="17">▶ I-14</text><text x="8" y="32">Make Leo leave the ship</text></g>
</svg>
<svg id="all" style="display:none" width="W" height="H">
...the same lines for the all view...
</svg>
```

- Each `<svg ...>`, `<path .../>`, `<g ...>...</g>` and `</svg>` is on its own line. Inside one svg: column headers (`<text class="colh" ...>depth N</text>`), then all edges, then all touches, then all cards, then the `<defs>` marker `<marker id="ar">` (in the open svg only; the all svg reuses it).
- `data-state` is `ready`, `exec`, `blocked` or `done`. Symbol: ○ ready, ▶ exec, ■ blocked, ✓ done.
- Card `data-label`: `<id> <title>`, then ` | ` and the state text (`ready`, `executing since <date>`, `blocked by <ids of needs targets not in Done, comma-space separated, in board order>`, `done`), then ` | plan: <path>` when the card has `#plan/`, then ` | <text>` for each detail line that is not a `needs`/`touches` line (leading spaces removed).
- Every text from the board inserted into the file is escaped: `&` → `&amp;` first, then `<` → `&lt;`, `>` → `&gt;`, `"` → `&quot;`.

## Tasks

### T1: Test the graph operation (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/backlog-graph.test.sh` (create)
  - `tests/fixtures/backlog/g-graph.md` (create)
  - `tests/fixtures/backlog/g-cross.md` (create)
  - `skills/ideas/backlog.sh` (modify: stub only)
  - `tests/backlog-script.test.sh` (read: the helper style to copy)
  - `skills/ideas/BACKLOG-FORMAT.md` (read: the card and arrow grammar)
  - `docs/changes/board-graph/plan.md` (read: `## User stories` and `### The HTML contract`)
- **Instructions**:
  1. Create `g-graph.md`, a board in the format of BACKLOG-FORMAT.md (frontmatter `kanban-plugin: board`, columns `## Ideas`, `## Planned`, `## Done`, `## Dropped`; every card `#source/user #created/2026-11-30`), with exactly these cards and arrows. Detail lines are indented 4 spaces.
     - Ideas: I-10 Model the astronaut ship (needs I-09: the project); I-13 Model the astronaut in 3D (needs I-09: the project); I-18 Add the pause menu, with `touches I-17: Assets/Scripts/GameState.cs`; I-11 Animate the intro scene (needs I-10: the ship model); I-12 Build the ship-flight gameplay (needs I-10: the ship model), with `touches I-14: Assets/Scripts/Ship.cs`; I-19 Localize the menus (needs I-18: the menu strings); I-15 Add the intro cinematic (needs I-14: Leo and ship assets, BlinkSchedule; needs I-11: the intro animation); I-17 Add checkpoints (needs I-16: SaveSlot API; needs I-12: the flight loop); I-20 Record the voice lines (needs I-15: the final cinematic cut); I-21 Ship the demo build (needs I-17: checkpoints; needs I-20: voice lines; needs I-19: localized menus).
     - Planned: I-14 Make Leo leave the ship `#plan/docs/changes/leo-leaves-ship #executing/2026-11-30` (needs I-09: the project).
     - Done (`[x]`): I-09 Set up the Unity project; I-16 Write the save system (needs I-09: the project).
     - Dropped: I-22 Add a photo mode, detail line `Dropped 2026-11-30: out of budget`.
     Then `bash skills/ideas/check-board.sh tests/fixtures/backlog/g-graph.md` must exit 0.
  2. Create `g-cross.md`: Ideas I-01 First base, I-02 Second base, I-03 Built on the second (needs I-02: base two), I-04 Built on the first (needs I-01: base one); other columns empty. It must pass check-board.sh.
  3. In `backlog.sh`, add the stub only: `graph` in the usage comment and the `operations:` line, and a case `graph) echo "backlog.sh: graph: not implemented" >&2; exit 3 ;;` before `*) usage ;;`. Change nothing else.
  4. Write `tests/backlog-graph.test.sh` in the style of `backlog-script.test.sh` (`ok`, `bad`, `fresh` copying a fixture into a `mktemp -d` dir as `docs/BACKLOG.md`, cleanup trap, summary line, exit 1 on fail). Always call `bash skills/ideas/backlog.sh -r "$T" -b "$T/docs/BACKLOG.md" ...` so nothing is written outside the temp dir. Without git in `$T`, the graph is `$T/.principia/board.html`. Helpers: `view open|all` prints the lines between `<svg id="<view>"` and the next `</svg>`; `attr <view> <id> <name>` prints that attribute of the `<g class="card ..." data-id="<id>"` line in that view.
  5. Write one check per case of `## User stories` S1.1–S6.1 and S5.5, named by its case ID, with the Expected values copied verbatim. Every check first asserts that the graph file exists, so a missing file is a FAIL, never a skip. Specifics:
     - S2.3: no two `data-col`/`data-row` pairs repeat in the open view.
     - S3.5: `fresh g-cross.md`, then `backlog.sh add user 'Fix <script>alert(1)</script> & "q"'` before `graph`.
     - S4.1: `git init -q "$T"` first; the path is `$T/.git/principia/board.html`.
     - S5.2: link with no graph file, assert the file is absent, then run `graph` and assert it now exists (both in the one check).
     - S5.3: generate, `chmod 555 "$T/.principia"`, run the add capturing stderr, `chmod 755` it back.
     - S5.5: dirs T and T2 both from g-graph; `graph` with `-r "$T" -b "$T/docs/BACKLOG.md"`; copy the file; then `link` with `-r "$T" -b "$T2/docs/BACKLOG.md"`; `cmp -s`.
     - S6.1: build the board in the test: cards I-01…I-200 in `## Ideas` (two-digit minimum: I-01…I-09), level k = 0…19 holds cards k·10+1…k·10+10; card number k·10+j (j = 1…10, k ≥ 1) needs I-<(k−1)·10+j> and I-<(k−1)·10+(j mod 10)+1>, label `x`; time `graph` with `date +%s%N`; assert exit 0, under 5 s, and `data-col="19"` for I-200.
- **Acceptance criteria**:
  - [ ] Both fixtures pass check-board.sh.
  - [ ] Every check of S1.1–S6.1 and S5.5 is present, named by its case ID, and FAILs on an assertion (graph file missing, or exit 3).
  - [ ] `bash tests/backlog-script.test.sh` still passes (the stub changes nothing else).
- **Verify**: `bash tests/backlog-graph.test.sh; bash tests/backlog-script.test.sh` → the first prints `0 pass, 22 fail` (every case FAIL, no bash syntax error); the second exits 0.
- **Don't**:
  - Edit files not listed under Files.
  - Implement any of the graph in `backlog.sh`.
  - Write to any path outside `mktemp -d` dirs in the test.
  - Use node, python or jq in the test.

### T2: Write the page template

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/ideas/graph.html` (create)
  - `docs/changes/board-graph/prototypes/A-awk-static.html` (read: the target look and the interaction JS)
  - `docs/changes/board-graph/prototypes/style.css` (read)
  - `docs/changes/board-graph/plan.md` (read: `### The HTML contract`)
- **Instructions**:
  1. Create `graph.html`: line 1 `<!doctype html>`, line 2 `<!-- principia board: BOARD -->` (the generator replaces it), then `<meta charset=utf-8><title>Backlog graph</title>`, a `<style>` with the CSS of `prototypes/style.css`, a header (`<h1>Backlog graph</h1>`, a checkbox `<input type=checkbox id=done>` labelled "show Done", the legend ○ ready, ▶ executing, ■ blocked, ✓ done, ┄ touches), `<div id=tip></div>`, `<main>`, then a line holding exactly `<!--GRAPH-->`, then `</main>` and one inline `<script>`.
  2. The script is the prototype's interaction code, adapted: hover on any `[data-label]` shows `tip.textContent = el.dataset.label` at the pointer; click on a `.card` adds `dim` to every card not upstream or downstream of it through `path.edge` (`data-from` → `data-to`), `hl` to the kept ones, `sel` to the clicked one, dims edges whose ends are not both kept and touches not attached to the clicked card; a click elsewhere in the svg clears the classes; the `#done` checkbox shows `svg#all` and hides `svg#open` when checked, and the reverse.
  3. Set only `textContent` and classes from JS, never `innerHTML`. No external `src` or `href`, no `fetch`.
- **Acceptance criteria**:
  - [ ] `grep -c '^<!--GRAPH-->$' skills/ideas/graph.html` → 1; line 2 is `<!-- principia board: BOARD -->`.
  - [ ] No `innerHTML`, `fetch`, `http`, `src=` in the file.
  - [ ] Replacing the `<!--GRAPH-->` line with the two svgs cut from `prototypes/A-awk-static.html` gives a page where click, hover and the toggle work in a browser.
- **Verify**: `grep -c '^<!--GRAPH-->$' skills/ideas/graph.html && sed -n 2p skills/ideas/graph.html && ! grep -nE 'innerHTML|fetch|https?:|src=' skills/ideas/graph.html` → `1`, the line-2 comment, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Add a JS library or a module script.
  - Compute any layout in JS.

### T3: Implement backlog.sh graph

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1, T2
- **Files**:
  - `skills/ideas/backlog.sh` (modify)
  - `skills/ideas/graph.html` (read)
  - `tests/backlog-graph.test.sh` (read)
  - `skills/specify/ids.sh` (read: lines 35-42, the git-common-dir path)
  - `docs/changes/board-graph/plan.md` (read: `### The HTML contract`)
- **Instructions**:
  1. Path. Add a shell function `graph_path`: if `git -C "$ROOT" rev-parse --git-common-dir` succeeds, make it absolute (relative results are relative to `$ROOT`) and print `<it>/principia/board.html`; else print `$ROOT/.principia/board.html`.
  2. Operation. Replace the T1 stub with `graph)`: no arguments (else usage); no lock; run awk with `BL_OP=graph`, `BL_TPL=$HERE/graph.html`, `BL_BOARDPATH=<absolute board path>`, `BL_OUT=<dir>/board.html.tmp.$$` after `mkdir -p <dir>`; on success `mv` the temp file over `board.html` and print the absolute path as the last stdout line; exit 0. Any failure: remove the temp file, print `backlog.sh: graph not updated: <reason>` on stderr, exit 1.
  3. In `AWK_BOARD`, add `op_graph()`, dispatched like `ready` (`else if (op == "graph") { op_graph(); exit 0 }`). It reuses `parse()`, `ccol`, `cs`, `ce`, `atype`/`asrc`/`atgt`/`alabel` and `isexec`/`isdone`. For each view, `open` then `all`:
     - Visible: not Dropped; in `open`, also not Done.
     - Edges: each `needs` arrow whose source and target are both visible, drawn from the target (the prerequisite) to the source.
     - Column: 0 if the card has no visible prerequisite, else 1 + the largest column of its visible prerequisites (memoised recursion; the checker guarantees no cycle).
     - Dummies: an edge spanning more than one column gets one dummy node in each column between, each occupying its own row slot.
     - Initial order per column: real cards by numeric ID, then dummies by (numeric source ID, numeric target ID).
     - Sweeps: 8 passes; even pass = down (columns 1…max, neighbours in the column to the left), odd pass = up (columns max−1…0, neighbours in the column to the right). Key = mean position of the neighbours in that column; a node with none keeps its current position as its key. Sort each column by (key, initial order) with a hand-written insertion sort.
     - Crossings: after the initial order and after each pass, count the pairs of segments between the same two adjacent columns with (pu − pu′)(pv − pv′) < 0; keep the order with strictly fewer crossings than the best so far. Row = position in the kept order.
     - Coordinates: x = 20 + 230·col, y = 40 + 58·row; box 190 × 40; an edge path starts at the right middle of its first box, passes through each dummy's slot centre, ends at the left middle of its last box (cubic segments, as in `prototypes/A-awk-static.html`).
     - Touches: one `path.touch` per `touches` arrow whose two cards are visible.
     - Output: copy `BL_TPL` line by line to `BL_OUT` with `getline`; replace line 2 with `<!-- principia board: <BL_BOARDPATH> -->` and the `<!--GRAPH-->` line with the two svgs, exactly as `### The HTML contract` says (states, symbols, labels, escaping, one element per line). Title on the box: the first 23 bytes plus `…` when longer than 24 bytes.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-graph.test.sh` passes every case except S5.1–S5.5 (T4's).
  - [ ] `bash tests/backlog-script.test.sh` and `bash tests/backlog-check.test.sh` give the same results as before this task.
  - [ ] `graph` never writes the board or takes the lock.
- **Verify**: `bash tests/backlog-graph.test.sh | grep -E '^(ok|FAIL)' | grep -v ' S5\.' | grep -c '^FAIL'` → `0`; `bash tests/backlog-script.test.sh` → exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/backlog-graph.test.sh` or the fixtures written by T1, with any tool, Bash included.
  - Loosen a tolerance (the 5 s of S6.1).
  - Change `parse()` or any existing operation's output.
  - Use gawk-only functions (`asort`, `gensub`, `length(array)`), node, python or jq.

### T4: Regenerate the graph after every board write

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3
- **Files**:
  - `skills/ideas/backlog.sh` (modify)
  - `tests/backlog-graph.test.sh` (read)
- **Instructions**:
  1. In `write_op`, after the `mv "$TMP" "$BOARD"` succeeds and while the lock is still held: let `G=$(graph_path)`. If `G` exists and its second line is exactly `<!-- principia board: <absolute board path> -->` for this `$BOARD`, run the same generation as `graph` (factor it into a shell function `gen_graph` that both use). On failure print `backlog.sh: graph not updated: <reason>` on stderr and go on.
  2. The write's stdout and exit code do not change: the path line is printed only by `graph`, never by a write.
  3. A refused write (exit 1) never touches the graph.
- **Acceptance criteria**:
  - [ ] S5.1–S5.5 pass; every other case of `backlog-graph.test.sh` still passes.
  - [ ] `bash tests/backlog-script.test.sh` exits 0 (its stdout checks see no extra line).
- **Verify**: `bash tests/backlog-graph.test.sh && bash tests/backlog-script.test.sh` → both exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files or fixtures written by T1.
  - Make a graph failure change a write's exit code.

### T5: Document /ideas graph in the skill

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/ideas/SKILL.md` (modify)
  - `skills/ideas/BOARD-OPS.md` (modify)
  - `skills/ideas/BACKLOG-FORMAT.md` (modify)
- **Instructions**:
  1. `SKILL.md`: in `description` (one line) add "and graph, an offline HTML view of the arrows" to the subcommand list; in `argument-hint` (one line) add ` | graph` after `board`; in the **Subcommands** paragraph add `graph` to the word list and "nothing after `board`, `graph` or `export`". In **Rules**, "One file", add: "`/ideas graph` also writes its generated HTML (BOARD-OPS.md, graph); it is never committed." Keep the frontmatter exactly 6 lines.
  2. `BOARD-OPS.md`: after `## board`, add `## graph`: "Run `backlog.sh graph` (no lock, the board is not written). On exit 1, print its output and stop. Its last line is the file's path. Open it with the first of `xdg-open` or `open` that `command -v` finds, in the background with its output discarded; when neither exists, say "Open it in a browser." Print the path. The file is `<git-common-dir>/principia/board.html` (outside git `<root>/.principia/board.html`), never committed. Once it exists, every `backlog.sh` write regenerates it: press F5 in the open tab." Then one line saying what the page shows: columns by dependency depth (column 0 can start now), ○ ready, ▶ executing, ■ blocked, ✓ done, dotted `touches`, click to focus a card's upstream and downstream, hover for labels, "show Done" for Done cards; Dropped cards are never drawn. Add `graph` to the `Commands:` line of `## board`, after `board`.
  3. `BACKLOG-FORMAT.md` line 3: add `graph` after `board` in the subcommand list.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-check.test.sh` S6.1 passes (frontmatter 6 lines).
  - [ ] `grep -c '^## graph$' skills/ideas/BOARD-OPS.md` → 1.
- **Verify**: `bash tests/backlog-check.test.sh | grep -E 'S6\.1' && grep -c '^## graph$' skills/ideas/BOARD-OPS.md && grep -c 'graph' skills/ideas/SKILL.md` → `ok S6.1`, `1`, at least 3.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other subcommand's procedure.

### T6: Docs and version 0.21.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. `README.md` line with `[`/ideas`]`: change "`board` shows Ready, Executing and Blocked." to "`board` shows Ready, Executing and Blocked; `graph` opens an offline HTML graph of the cards and arrows."
  2. `docs/wiki/commands.md`, `## /ideas`: in the code block after `/ideas board ...` add the line `/ideas graph                # offline HTML graph, opened in the browser`; after the "Arrows and the gate" bullet add: "- **Graph:** `/ideas graph` writes `.git/principia/board.html` and opens it: columns by dependency depth (column 0 can start now), ○ ready, ▶ executing, ■ blocked, ✓ done, dotted `touches`; click a card to focus its upstream and downstream, hover for labels, "show Done" for Done cards. Every later board write regenerates it; press F5. Never committed."
  3. `docs/wiki/README.md` `/ideas` row: after "`board` shows Ready, Executing and Blocked" add "; `graph` draws them as an HTML graph".
  4. `plugin.json`: `"version": "0.21.0"`; in the description, after "answers what can start" add ", and /ideas graph draws the board as an offline HTML graph".
  5. `marketplace.json`: `"version": "0.21.0"`.
- **Acceptance criteria**:
  - [ ] Both JSON files parse and say 0.21.0.
- **Verify**: `grep -c '"version": "0.21.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && claude plugin validate .` → `1` per file, validate passes.
- **Don't**:
  - Edit files not listed under Files.
  - Reword anything else in these files.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-06` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script path does not exist, stop and ask; never skip the gate. |
| 1 | T1, T2, T5, T6 | T1's red is valid (every case FAILs on an assertion, no syntax error) and recorded in red.md with the sha256 of `tests/backlog-graph.test.sh`, `tests/fixtures/backlog/g-graph.md`, `tests/fixtures/backlog/g-cross.md`; T2, T5, T6 Verify pass |
| 2 | T3 | T3 Verify passes |
| 3 | T4 | T4 Verify passes |

## Final verification

- `bash tests/backlog-graph.test.sh && bash tests/backlog-script.test.sh && bash tests/ids-script.test.sh` → all pass.
- `bash tests/backlog-check.test.sh` → all pass except S6.2 while I-09 is uncommitted (it is I-09's; see Risks).
- `claude plugin test . && claude plugin validate .` → pass.
- Automated stories: S1–S6 by `bash tests/backlog-graph.test.sh` → passes.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line; first `/reload-plugins`):
  - [ ] S7: `/ideas graph` here prints the path and opens the browser; on a copy of `tests/fixtures/backlog/g-graph.md` (`bash skills/ideas/backlog.sh -r /tmp/gg -b /tmp/gg/docs/BACKLOG.md graph`), a click on I-12 keeps I-10, I-12, I-17, I-21 and dims the rest (S7.1); a background click clears; hover on a card and on an arrow shows its label; "show Done" shows I-09 and I-16; no arrow passes under a card.
  - [ ] S7.2: `/ideas graph` in a folder with no board says "No board yet: run /ideas <your ideas> first." and writes nothing.

## Closing

1. Final checks: the commands of `## Final verification` → as stated there.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/board-graph/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-06 done`. Check: `awk '/^## /{c=$0} /\*\*I-06\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user (executors never commit).

## Commit

```bash
git add skills/ideas/backlog.sh skills/ideas/graph.html skills/ideas/SKILL.md skills/ideas/BOARD-OPS.md skills/ideas/BACKLOG-FORMAT.md tests/backlog-graph.test.sh tests/fixtures/backlog/g-graph.md tests/fixtures/backlog/g-cross.md README.md docs/wiki/commands.md docs/wiki/README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/board-graph
git commit -F - <<'EOF'
feat(ideas): draw the board as an offline HTML graph (v0.21.0)

/ideas board lists the cards in chat and loses the shape of the
needs chains. /ideas graph writes one self-contained HTML file in
the git directory: cards in columns by dependency depth, ordered by
barycenter sweeps to cut crossings, with status symbols, touches
lines, hover labels, click-to-focus and a Done toggle. The layout
is computed in backlog.sh's awk, so the shell tests check columns
and rows; no library, no node. Every later board write regenerates
the file once it exists.
EOF
```
