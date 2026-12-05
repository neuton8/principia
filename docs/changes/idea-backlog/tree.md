# Tree of Thought: how the idea backlog is built

**Mode**: custom: parallel on Claude subagents (one Opus agent per branch), each building a runnable prototype with a demo

## Rubric

| Criterion | Weight |
| --- | --- |
| R1 User's ideas become cards: meaning kept, duplicates merged, stable I-NN IDs | 3 |
| R2 Grounded suggestions: ≤5, source and case against, only kept ones become cards | 3 |
| R3 `docs/BACKLOG.md` stays a valid Obsidian Kanban board | 3 |
| R4 `/grill I-NN` → Planned with plan link; Closing → Done; `/grill <text>` unchanged | 3 |
| R5 No always-loaded tokens, no new dependency | 3 |
| R6 Fits principia conventions (*-FORMAT.md, README/wiki docs, version bump) | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 2 |

## Branches

### A: one `/ideas` skill

`skills/ideas/SKILL.md` runs the whole session: read the board, capture the user's ideas as `#source:user` cards in their own words (duplicates merged across all columns), ground in README / SPEC / plans' Out of scope and Risks, draft ~10 candidates and cut them to ≤5 with `Source: path:line`, `For:` and `Against:`. One reply applies everything (`1, no, drop I-04`). `skills/ideas/BACKLOG-FORMAT.md` holds the board template, the card grammar, the ID rule, the 90-day stale rule, footer preservation and a grep Check. `/grill` gains `I-NN` in step 0, the move to Planned in step 7, a `card:` frontmatter field, and a Closing step in PLAN-FORMAT. Risks: the model edits the board by hand (caught after the fact by the grep Check); the tags are not real Obsidian tags; suggestions are thin in a young repo. Cost S (2 markdown files of ~100 and ~90 lines, plus ~7 lines in grill).

### B: `/grill backlog` mode, no new skill

Step 0 of grill dispatches `backlog` to a Session that lives in `skills/grill/BACKLOG-FORMAT.md` (79 lines), and `I-NN` to an ordinary request. It adds +5/−3 lines to SKILL.md and +2 to PLAN-FORMAT. Risks: the first-word keyword collides with real design requests; the session gets less of the model's attention inside a 154-line interview skill, so grill habits can leak in; edits to the board are done by hand. Cost S. It gives up discoverability (no `/ideas` in the command list) and puts a procedure in a format file.

### C: `/ideas` + `/backlog`

`/ideas` captures and suggests (it drafts ~12 and shows ≤5). `/backlog` shows the board and handles `move`, `drop` (never delete), `review [days]` (keep adds `#reviewed:`) and an `export` stub that prints `gh issue create` lines. A shared BACKLOG-FORMAT holds an awk Check, tested against 9 broken boards. Moving a card to Planned without `#plan:` is refused. Risks: model edits to the board (caught by the Check); Obsidian rewriting the file mid-edit; dedupe judgement. Cost M (3 skill files). It gives up a small surface (two commands) and adds a `#reviewed:` tag.

### D: `/ideas` + a deterministic board script

The skill does only the wording. Every board read and write goes through `scripts/backlog.sh` (~240 lines of bash/awk: `init`, `check`, `list`, `show`, `next-id`, `add`, `note`, `move`), which keeps the footer byte for byte and rejects exact duplicates with exit 3. 48 shell tests. Risks: the script's path is resolved too late or goes stale when Closing runs in a later session, under the plugin cache; the script dedupes only exact matches; the parser may disagree with Obsidian's own edits. Cost M (2–3× A). It gives up the "no code" property, Windows without bash, and a single test runner (`claude plugin test` cannot spawn processes, so CI needs a second command).

## Scores

| Criterion (weight) | A | B | C | D |
| --- | --- | --- | --- | --- |
| R1 capture (3) | 2 | 2 | 2 | 3 |
| R2 suggestions (3) | 3 | 2 | 3 | 3 |
| R3 valid board (3) | 2 | 2 | 2 | 3 |
| R4 /grill link (3) | 3 | 3 | 3 | 2 |
| R5 no tokens, no dependency (3) | 3 | 3 | 3 | 2 |
| R6 conventions (2) | 3 | 1 | 2 | 2 |
| Risk (2) | 2 | 2 | 2 | 2 |
| Cost (2) | 3 | 3 | 2 | 1 |
| **Weighted total** (max 63) | **55** | 48 | 51 | 49 |

## Pruned

- B: dominated by A. It is equal or worse on every row, and worse on R2 (the session shares the model's attention with the design interview) and R6 (no discoverable command, a procedure in a format file).
- C: dominated by A on this rubric. It is equal on R1–R5, but worse on R6 (two commands) and on cost. Its extra value (`review`, `move`, `export`) is not in the success criteria. Only its tested awk Check survives, in the hybrid below.

## Near-ties

- A (55) vs D (49) differ by about 11%, at the edge of a near-tie. The choice is a value judgement: D buys exact board writes (R1, R3) with code, a bash dependency, a second test runner and a stale-path risk in Closing (R4).

## Hybrid

**A + C's Check**: A's single `/ideas` skill, with C's awk Check (already tested against 9 broken boards) as the BACKLOG-FORMAT Check that runs after every write. This closes most of A's R3 gap with no script to maintain. awk is already on every system that runs principia's `scripts/wiki-sync.sh`. Estimated R3 = 3, total 58.

## Prototypes

| Branch | Location | What it showed |
| --- | --- | --- |
| A | `.claude/worktrees/tot-idea-backlog-a`, branch `tot/idea-backlog/a` (145720d) | One reply applies keeps, merges and drops. The grep Check passes good boards and fails bad ones. Tested by the user. |
| B | `.claude/worktrees/tot-idea-backlog-b`, branch `tot/idea-backlog/b` (b411ad8) | The smallest diff. `scripts/check-backlog.sh` returns ok. Tested by the user. |
| C | `.claude/worktrees/tot-idea-backlog-c`, branch `tot/idea-backlog/c` (38d98f8) | The awk Check catches 9 broken boards. The plugin state rename keeps `claude plugin validate` passing. |
| D | `.claude/worktrees/tot-idea-backlog-d`, branch `tot/idea-backlog/d` (e1685e9) | 48/48 shell tests. Exact IDs, footer preserved. `claude plugin test` cannot run them. |

All four found the same facts:
- Renaming the plugin breaks its `principia.*` state, which is a prototype artifact.
- Obsidian tags stop at `:`, so `#source:user` is not a clickable tag.

## Recommendation

**A + C's Check**, because it scores highest on the rubric (58 with the hybrid): one memorable command, no code, and a board check already proven on 9 broken boards. Pick D instead if exact, script-owned board writes matter more to you than a smaller, code-free change, for example if the board will be edited often from many places or a GitHub export is coming soon.

## Choice

**A + all of C in one command** (user's choice, 2026-11-21). A single `/ideas` skill does the capture and grounded suggestions (A), and also takes C's board operations as subcommands (`/ideas review`, `/ideas move`, `/ideas drop`, `/ideas export`). It uses C's tested awk Check after every write. The user liked C's board management, and wanted it condensed into one command rather than C's two. No prototype built this exact hybrid; it is assembled from A (`tot/idea-backlog/a`) and C (`tot/idea-backlog/c`).

Confirmed after testing prototype E (`.claude/worktrees/tot-idea-backlog-e`, branch `tot/idea-backlog/e`, 52650e0): the user tested it and selected it, including the board subcommands. Estimated total 56: R6 stays 3 and cost drops to 2 against "A + C's Check" alone. E is the reference implementation. The plan rebuilds it on master from scratch, tests first, without the prototype's plugin rename or its hook/type state-owner edits.
