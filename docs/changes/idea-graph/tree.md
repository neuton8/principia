# Tree of Thought: where the card graph lives and how chats see each other

**Mode**: inline

Settled before branching: cards are the only nodes and every plan has a card; a plan closes one or more cards and has its own branch `plan/<slug>` and worktree; agents commit on their plan branch and only the user lands the squash-merge on `master`; edges are `needs` (blocks, labelled, confirmed by the user) and `touches` (warns, computed from the plans' Files); planning is allowed on a blocked card, executing is not; all chats run on one machine; the board is no longer bound to the Obsidian Kanban format.

## Rubric

| Criterion | Weight |
| --- | --- |
| Visible at once: a started card is seen by every chat before any merge | 3 |
| No conflicts: the tracker merges without hand fixes and never gets two cards with one ID | 3 |
| One answer to "what can I start?" from any chat | 3 |
| Nothing breaks for a single chat | 2 |
| Readable and reviewable in git and in an editor | 2 |
| Rules enforced by a script, not only by text | 2 |
| Risk (lower is better) | 2 |
| Cost (smaller is better) | 2 |

## Branches

## Branch A: board on every branch, status derived from git

**Approach**: Keep `docs/BACKLOG.md` as it is and write each arrow as a detail line under its card. Every plan branch edits its own copy of the board. "In progress" is not stored; a script lists the `plan/*` branches and reads each branch's board to build a combined view.
**Steps**: 1. Add `needs`/`touches` detail lines to BACKLOG-FORMAT.md and check-board.sh. 2. Write a script that reads the board of every worktree and merges them into one view. 3. Allocate IDs as the highest ID across all worktrees. 4. `/grill` creates the worktree and moves the card on its branch. 5. Add `docs/BACKLOG.md merge=union` to soften append conflicts. 6. `/ideas board` and `/ideas graph` read the combined view.
**Reuses**: the whole board format, check-board.sh and its 14 fixtures, the card moves in SKILL.md and PLAN-FORMAT.md.
**Risks**: card moves under a union merge leave the card in two columns (high likelihood, high impact; no clean mitigation). Two chats allocate the same ID between scans (med, high; needs a lock, which is branch C's script). The combined view disagrees with every single file (high, med).
**Cost**: S. Format lines and one reader script.
**Gives up**: a tracker that merges cleanly; one file that is the truth.
**Best when**: chats rarely add cards and plans land one at a time.

## Branch B: one file per card

**Approach**: Each card becomes `docs/backlog/I-NN-<slug>.md` with frontmatter (`status`, `needs`, `plan`, `branch`). Branches create and edit different files, so git has nothing to conflict on. A card's status is edited only on the branch of the plan that owns it. The board and the graph are generated views over the files of all worktrees.
**Steps**: 1. Define CARD-FORMAT.md and a checker for a card file. 2. Migrate `docs/BACKLOG.md` to files, keeping IDs. 3. Write a script that allocates the next ID under a lock in the shared git directory. 4. Write a script that reads the card files of every worktree and builds the combined view. 5. Rewrite `/ideas` capture, merge, move and drop over files. 6. Rewrite the card steps of `/grill` and of Closing. 7. Replace the 14 board fixtures with card fixtures. 8. `/ideas board` and `/ideas graph` read the combined view.
**Reuses**: the card fields and tags as frontmatter keys; the duplicate rules; Backlog.md's layout as prior art (already examined in `docs/changes/idea-backlog/decisions/01-storage.md`).
**Risks**: a card created in one worktree is visible to others only through the cross-worktree scan, and an uncommitted card is lost with its worktree (med, med; commit card files at once on the plan branch). The same ID can still be given twice without the lock (low with the lock, high impact). Ideas captured in a plan chat ride in that plan's squash commit, unrelated to it (high, low).
**Cost**: L. A new format, a migration, the rewrite of `/ideas` and of every card step, new fixtures.
**Gives up**: one page that shows the whole backlog without running a command; the existing format and tests.
**Best when**: chats will one day run on several machines through a remote, where per-node files are the layout that merges.

## Branch C: single writer on master

**Approach**: `docs/BACKLOG.md` is written only in the main folder (the worktree on the default branch), never on a plan branch. Every write, from any chat, goes through one script that takes a lock, edits the board, checks it and commits that one file. Every chat reads the board from the main folder, so a new card, a new arrow or a claimed card is visible to all chats at the moment it is written. Plan branches never change the board, so merging `master` into them can never conflict on it.
**Steps**: 1. Extend BACKLOG-FORMAT.md with `needs`/`touches` detail lines and a `#branch/` tag, and drop the Obsidian-only rules. 2. Write `backlog.sh`: locate the main folder with `git worktree list`, take a lock in the shared git directory, apply one operation (add, link, claim, move, drop), run the checker, commit `docs/BACKLOG.md` alone. 3. Allocate IDs inside that lock. 4. Add a `ready` operation that prints Ready, In progress and Blocked, and a `gate` operation that exits non-zero when a `needs` is not in Done. 5. `/ideas` and `/grill` call the script and stop editing the board by hand. 6. `/grill` claims the card (Planned, `#plan/`, `#branch/`) before the interview and creates the worktree. 7. The landing block moves the cards to Done through the script, so the move is part of the squash commit. 8. Compute `touches` at approval by reading the other plans with `git show plan/<slug>:...`. 9. `/ideas graph` generates the HTML from the board.
**Reuses**: the board file, its format and check-board.sh with most fixtures; the card moves already described in SKILL.md and PLAN-FORMAT.md; the worktree commands of TREE.md.
**Risks**: a script commits on `master`, which narrows "only the user commits on master" to "only the user commits code on master" (certain, med; the script commits one path and nothing else, and a project with the strict rule gets the block instead). The main folder is not on the default branch, or has a half-finished merge (low, high; the script refuses and says why). Small `chore(backlog)` commits add noise to the history (certain, low).
**Cost**: M. One script with tests, format additions, and edits to the card steps of two skills.
**Gives up**: a board that travels with each branch; a history with only one commit per plan.
**Best when**: all chats share one machine and one repository, which is the settled constraint.

## Branch D: shared store outside the branches

**Approach**: The graph lives in the shared git directory (`<git-common-dir>/principia/graph.json`), which every worktree reads and writes directly, through a script with a lock. Nothing about the backlog is on any branch while work is in progress. A readable `docs/BACKLOG.md` is exported on `master` when a plan lands.
**Steps**: 1. Define the JSON schema for cards and edges. 2. Write the store script (lock, read, write, check). 3. Import the existing board. 4. Write the export to `docs/BACKLOG.md`. 5. Write an import for a fresh clone. 6. Rewrite `/ideas` and the card steps of `/grill` over the store. 7. Replace the board fixtures. 8. `/ideas board` and `/ideas graph` read the store.
**Reuses**: the card fields; little else.
**Risks**: the store is not versioned or pushed, so a lost or re-cloned repository loses every card and arrow since the last export (med, high; export often). The export and the store drift, and nobody knows which is right (high, med). Cards are invisible in an editor and in review (certain, med).
**Cost**: L. A store, an export, an import, and the rewrite of every card step.
**Gives up**: a backlog that is a file in the repository.
**Best when**: the tracker must hold state that should never be committed, such as live locks per file.

## Scores

| Criterion (weight) | A | B | C | D |
| --- | --- | --- | --- | --- |
| Visible at once (3) | 1 | 2 | 3 | 3 |
| No conflicts, no duplicate IDs (3) | 0 | 2 | 3 | 3 |
| One answer (3) | 1 | 2 | 3 | 3 |
| Single chat unaffected (2) | 3 | 2 | 3 | 2 |
| Readable in git and editor (2) | 3 | 2 | 3 | 1 |
| Enforced by script (2) | 1 | 2 | 3 | 3 |
| Risk (2) | 1 | 2 | 1 | 1 |
| Cost (2) | 3 | 1 | 2 | 1 |
| **Weighted total** (max 57) | 28 | 36 | 51 | 43 |

## Pruned

- A: fails a must-have. A card moved on two branches cannot be merged without a hand fix, and it scores 0 on "No conflicts".
- D: dominated by C, which scores at least as well on every row and better on single chat, readability and cost.

## Expansions

The riskiest step of C is the commit on `master`. Three ways to do it:

- **C1, the script commits each board write at once** (`chore(backlog): add I-20`), one path only. The board in git always matches the board on disk. Cost: noise commits, and an agent-run script committing on `master`.
- **C2, the script leaves the board uncommitted** and the next landing block includes it. No agent commit on `master`. Cost: a dirty main folder between landings; a `git checkout` or `git stash` there can lose cards.
- **C3, the board lives on its own `backlog` branch** in a dedicated worktree. The script commits there freely and `master` stays human-only. Cost: the board is not on `master`, a fresh clone needs the worktree set up, and it is the least familiar layout.

C1 is the recommended one: a tracker that can lose cards (C2) fails the purpose, and C3 adds a concept for the sake of a rule that C1 only narrows.

## Recommendation

C, with C1, because it is the only branch that scores 3 on all three must-haves with the existing board and checker kept. B is the runner-up and not dominated: it carries less risk because nothing but the user ever commits on `master`. What would flip the choice to B: chats on more than one machine, or a firm rule that no script may commit on `master`.

**Chosen**: C with C1 (user's choice, 2026-11-30), accepting that the backlog script commits `docs/BACKLOG.md` alone on the default branch.
