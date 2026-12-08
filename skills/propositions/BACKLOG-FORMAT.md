# Backlog format

`<root>/docs/BACKLOG.md` holds the project's ideas, one card per idea. It is plain Markdown, in the list shape of an Obsidian Kanban board (plugin v2.0.51), which still opens it; principia no longer depends on Obsidian. `/propositions` adds cards to Ideas and works the board with its subcommands (`board`, `graph`, `move`, `drop`, `link`, `release`, see [BOARD-OPS.md](./BOARD-OPS.md)), `/grill I-NN` moves a card to Planned, a plan's Closing moves it to Done. The user can also move cards by hand or by dragging them in Obsidian.

## Template

A new board is exactly this (no footer):

```md
---
kanban-plugin: board
---

## Ideas

## Planned

## Done

## Dropped
```

A filled board:

```md
---
kanban-plugin: board
---

## Ideas

- [ ] **I-04** Export Planned cards to GitHub Issues #source/user #created/2026-11-21
    One `gh issue create` per card, title and detail as body.
- [ ] **I-05** Warn in /propositions board when a Planned card's plan is missing #source/claude #created/2026-11-21

## Planned

- [ ] **I-02** Grill a backlog card by its ID #source/user #created/2026-11-02 #plan/docs/changes/grill-card

## Done

- [x] **I-01** Keep ideas in one board file #source/user #created/2026-10-30 #plan/docs/changes/archive/2026-11-01-idea-board

## Dropped

- [ ] **I-03** Sync the board to Trello #source/claude #created/2026-11-02

%% kanban:settings
```
{"kanban-plugin":"board"}
```
%%
```

## Rules

- **Frontmatter.** Exactly `kanban-plugin: board`. Never `basic`: the plugin rewrites it to `board`, and a diff that flips it back and forth is noise.
- **Columns.** The four `##` headings above, in that order, each once, with these exact names. No other `##` heading. The plugin reads the first list after each heading as that column's cards, so nothing but cards goes under a heading: no prose, no second list, no `###`.
- **Blank lines.** One blank line after each heading and after each column's last card. No blank line between two cards of one column (it would start a second list, which the plugin drops).
- **Card line.** One line, fields in this order:

  ```
  - [ ] **I-NN** <title> #source/user|claude #created/YYYY-MM-DD[ #plan/docs/changes/<slug>][ #reviewed/YYYY-MM-DD][ #executing/YYYY-MM-DD]
  ```

  Regex: `^- \[[ x]\] \*\*I-[0-9]{2,}\*\* [^#]+ #source/(user|claude) #created/[0-9]{4}-[0-9]{2}-[0-9]{2}( #plan/docs/changes/[a-z0-9/-]+| #reviewed/[0-9]{4}-[0-9]{2}-[0-9]{2}| #executing/[0-9]{4}-[0-9]{2}-[0-9]{2})*$`, each optional tag at most once. Tags use `/`, never `:`: Obsidian tags stop at `:`, and `#source/user` is a nested tag you can filter on.
- **Checkbox.** `[x]` in Done, `[ ]` everywhere else.
- **Title.** An imperative phrase of at most about 12 words, in the user's own terms ("Export Planned cards to GitHub Issues"). No `#` (it would start a tag) and no trailing period.
- **Detail.** Optional lines right under the card, each indented exactly 4 spaces. Keep them short; anything long goes in a file the line links to.
- **No Dataview fields.** Never write `key:: value`: the plugin may move such fields.
- **IDs.** `I-` plus at least two digits. The next ID is the highest ID anywhere on the board (all four columns) plus 1, padded to two digits (`I-09`, `I-10`, `I-100`). An ID is never reused, renumbered or freed by Dropped.
- **Tags.** `#source/user` for an idea the user wrote, `#source/claude` for a suggestion the user kept. `#created/` is the day the card was written and never changes. `#plan/` is added once, by `/grill`, and updated only when Closing archives the change folder. `#reviewed/YYYY-MM-DD` is an optional tag the check accepts. `#executing/` is set by `backlog.sh start` when a plan starts executing and removed when its cards move or are released; only in Planned. A card in Planned always has `#plan/`.
- **Moving a card.** Cut the card line and its detail lines together and paste them as the last card of the target column. Change nothing else in them, except the checkbox (`[x]` entering Done, `[ ]` leaving it), `#plan/` (Planned, archive) and, for Dropped, one last detail line `    Dropped YYYY-MM-DD: <reason>`. Never delete a card: giving up on one is a move to Dropped.
- **Dropped, not archived.** Move a finished-with card to `## Dropped` (or to Done by a plan). Do not use Obsidian Kanban's Archive action: it writes `***` and `## Archive`, which the check rejects.
- **Footer.** When the plugin saves the file it appends a `%% kanban:settings` block after the last column. Keep it exactly as it is, as the last thing in the file. Never create, edit or move it.
- **Plain Markdown.** The file must stay readable without Obsidian: no HTML, no embeds, no plugin-only syntax beyond the footer the plugin itself writes.

## Arrows

A detail line under a card can be an arrow to another card. Two types:

- **`needs`.** `    needs I-NN: <label>` under the card that needs. The label says what it needs (a file, an asset, an interface). It blocks execution until I-NN is in Done. It is written only on the user's yes, by `/propositions` or `/grill`.
- **`touches`.** `    touches I-NN: <path>, <path>`. Both cards' plans create or modify those files. It has no direction: it is stored under one card and read from either. `backlog.sh overlap` computes it when a plan is approved; it is never guessed.

The check enforces these rules for arrows:

- the target card exists;
- no card points at itself;
- no `needs` to a Dropped card;
- no cycle of `needs`.

**States.** A card is Executing when it is in Planned and its line carries `#executing/YYYY-MM-DD`. A need is met when its target is in Done. A card in Ideas or Planned that is not Executing is Ready when all its needs are met, otherwise Blocked.

**Example.** The ship board: six cards, I-10 to I-15. I-11 and I-12 need I-10 (the ship model); I-15 needs I-14 (Leo and ship assets, face cells, BlinkSchedule). I-14 is Executing. So I-10 and I-13 are Ready, I-14 is Executing, and I-11, I-12 and I-15 are Blocked.

```md
---
kanban-plugin: board
---

## Ideas

- [ ] **I-10** Model the astronaut ship #source/user #created/2026-11-30
- [ ] **I-11** Animate the intro scene #source/user #created/2026-11-30
    needs I-10: the ship model
- [ ] **I-12** Build the ship-flight gameplay #source/user #created/2026-11-30
    needs I-10: the ship model
- [ ] **I-13** Model the astronaut in 3D #source/user #created/2026-11-30
- [ ] **I-15** Add the intro cinematic #source/user #created/2026-11-30
    needs I-14: Leo and ship assets, face cells, BlinkSchedule

## Planned

- [ ] **I-14** Make Leo leave the ship #source/user #created/2026-11-30 #plan/docs/changes/leo-leaves-ship #executing/2026-11-30

## Done

## Dropped
```

## Writing the board

Every write goes through `bash <skills/propositions>/backlog.sh [-b <board>] <operation>`. It takes the lock, allocates IDs and runs the check; on a failed check it leaves the board untouched. The operations:

- `add <user|claude> <title> [<detail>...]`: append a card to Ideas and print its new ID.
- `link <A> needs <B> <label...>` or `link <A> touches <B> <files...>`: write an arrow under A.
- `unlink <A> <B>`: remove the arrows between A and B.
- `move <A> <ideas|planned|done|dropped> [<arg>]`: move a card; `<arg>` is the plan folder for Planned and Done, the reason for Dropped.
- `start <A> [<B>...]`: the gate; mark plans as executing, or refuse and say why.
- `release <A> [<B>...]`: remove `#executing/` from cards left executing.
- `ready`: print the Ready, Executing and Blocked cards.
- `overlap <plan.md>`: print the `touches` arrows a plan has with the other plans.

A hand edit is still allowed for the user, followed by the check.

## Duplicates

Two ideas are the same when their titles, normalised, match, or when they ask for the same change in different words.

- **Normalise:** lower-case; drop the `**I-NN**` and tags; drop punctuation; drop `a`, `an`, `the`, `to`, `of`, `in`, `for`; reduce plurals to singular.
- **Same change, other words:** judge by the outcome the user would see ("export cards to GitHub Issues" and "turn the backlog into GH tickets" are one idea). When in doubt, treat it as a near-duplicate and ask.
- **Against Ideas or Planned:** no new card. Offer to merge the new wording into the existing card as a detail line.
- **Against Done or Dropped:** no new card unless the user says so. Name the card and its column, and ask whether to open it again as a new card (a new ID; the old one stays where it is).

## Check

After every write to the board, run `bash <this skill's base directory>/check-board.sh <root>/docs/BACKLOG.md`. Exit 0 means the board is valid. Exit 1 prints one `<file>:<line>: <message>` line per problem: fix the lines you wrote and run it again until it passes. Never "repair" lines you did not write; report them instead.

The check enforces:

- the frontmatter `kanban-plugin: board`;
- the four columns in order;
- the card line;
- each tag at most once;
- unique IDs;
- no blank line between two cards of a column;
- detail lines indented 4 spaces;
- `[x]` only and always in Done;
- `#plan/` on every Planned card;
- no `::`;
- `#executing/` only in Planned;
- every arrow is well formed (`needs I-NN: <label>`, `touches I-NN: <files>`), its target exists, it does not point at its own card, no `needs` points at a Dropped card, and no cycle of `needs`;
- the footer is skipped.

It also accepts what the Obsidian Kanban plugin itself writes: blank lines inside the frontmatter, a `**Complete**` line under a column heading, and a `%% kanban:settings` footer at the end.
