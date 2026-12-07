# Board operations

The subcommands of `/propositions`, chosen by the first word of `$ARGUMENTS`. Each one works the existing board in the format of [BACKLOG-FORMAT.md](./BACKLOG-FORMAT.md). Adding cards is the default session's; planning one is `/grill I-NN`'s.

Common to all of them:

- **Missing board.** If `<root>/docs/BACKLOG.md` does not exist, say "No board yet: run /propositions <your ideas> first." and stop.
- **Re-read before you write.** The user may have moved cards in Obsidian since you last read the file.
- **One command, one write.** One `backlog.sh` call per change: `bash <this skill's base directory>/backlog.sh -b <root>/docs/BACKLOG.md <operation>`. It runs the check. On exit 1, print its output and stop. Change only the cards the command names; no other line on the board changes.
- **Unknown ID.** An ID that is not on the board: say so and change nothing.
- **Never delete a card.** Giving up on one is a drop.
- **No commits.** Never commit and never run `gh`. End by listing the cards moved or dropped and say the board is left uncommitted.

## board

Read the board. Write nothing. Print, in this order:

1. One line per column, `Ideas (3): I-01, I-02, I-04`.
2. The output of `backlog.sh ready`, verbatim.
3. For each pair of Ready cards joined by a `touches` arrow: `I-AA and I-BB touch <files>: run one after the other, or accept a merge.`
4. `Commands: /propositions <ideas>, board, graph, move I-NN <column>, drop I-NN <reason>, link, unlink, release.`

## graph

Run `backlog.sh graph` (no lock, the board is not written). On exit 1, print its output and stop. Its last line is the file's path. Open it with the first of `xdg-open` or `open` that `command -v` finds, in the background with its output discarded; when neither exists, say "Open it in a browser." Print the path. The file is `<git-common-dir>/principia/board.html` (outside git `<root>/.principia/board.html`), never committed. Once it exists, every `backlog.sh` write regenerates it: press F5 in the open tab.

The page shows the cards in columns by dependency depth (column 0 can start now): ○ ready, ▶ executing, ■ blocked, ✓ done, dotted lines for `touches`. Click a card to focus its upstream and downstream, hover for labels, and use "show Done" for Done cards. Dropped cards are never drawn.

## move I-NN <column>

- `<column>` is one of `ideas`, `planned`, `done`, `dropped`, in any case. Anything else: name the four and stop.
- **Planned** needs a plan. A card with no `#plan/` tag is refused and not moved: say "Plan it with /grill I-NN: that writes the plan and moves the card." and stop.
- **Done** sets `[x]`. Leaving Done sets `[ ]`.
- **Dropped** is a drop: follow `drop` below, and ask for the reason if none was given.
- Carry the move out with `backlog.sh move I-NN <column> [<arg>]` (the plan folder for Planned and Done, the reason for Dropped). It moves the card's whole block (BACKLOG-FORMAT.md, Moving a card) to the end of the target column. A card already in that column: say so and change nothing. An ID not on the board: say so and change nothing.
- Print `I-NN: <from> -> <to>`.

## drop I-NN <reason>

- No reason: ask for one line, then continue.
- A card with a `#plan/docs/changes/<slug>` that is not under `archive/`: run `bash <this skill's base directory>/../grill/changes.sh drop <slug>`, show the files it lists (the change's docs and prototypes), and say they will be deleted; drop the card and delete them only on the user's yes, deleting with `bash <this skill's base directory>/../grill/changes.sh drop <slug> --yes` before the `move`.
- List the cards that `need` it (`grep -n 'needs I-NN:'` on the board). Drop only on the user's yes, and then first `backlog.sh unlink` each of those arrows.
- A drop never deletes the card. Carry it out with `backlog.sh move I-NN dropped <reason>`: it adds `    Dropped <today>: <reason>` as the last detail line, sets `[ ]` and moves the block to the end of `## Dropped`.
- Print `I-NN dropped: <reason>`.

## link I-NN needs|touches I-MM <label|files>

- A `needs` needs a label that says what it needs (a file, an asset, an interface). Without one, ask for it.
- A `touches` by hand is allowed, but say that it is written by hand: `backlog.sh overlap` computes it from the plans.
- Run `backlog.sh link I-NN needs I-MM <label>` or `backlog.sh link I-NN touches I-MM <files>`.
- Print the arrow line written.

## unlink I-NN I-MM

- Run `backlog.sh unlink I-NN I-MM`. It removes the arrows between the two cards.
- Print what was removed.

## release I-NN

For a card left executing by a chat that stopped.

- Name the card's `#plan/` folder and ask "Is that chat closed?".
- On yes, run `backlog.sh release I-NN`. On no, change nothing.
- Print `I-NN released`.
