---
name: propositions
description: Writes the user's ideas for this project as English cards on docs/BACKLOG.md (an Obsidian Kanban board), merging duplicates, then suggests up to 5 different ideas grounded in the project's files, each with its source and a case against. Only the suggestions the user picks become cards. Dependency arrows (`needs`, `touches`) link cards, and the board shows what can start. Subcommands work the board: board, move, drop, link, unlink, release, and graph, an offline HTML view of the arrows.
disable-model-invocation: true
argument-hint: "[your ideas, one per line or ; separated] | board | graph | move I-NN <column> | drop I-NN <reason> | link I-NN needs|touches I-MM <label|files> | unlink I-NN I-MM | release I-NN"
---

The user wants their ideas for this project written down as cards, and then a few more ideas from you, keeping only the ones they pick: `$ARGUMENTS`. If that is empty, ask the user to list their ideas (one per line), then continue. If they answer that they have none, skip to step 4.

**Subcommands.** When the first word of `$ARGUMENTS` is exactly `board`, `graph`, `move`, `drop`, `link`, `unlink` or `release` (any case) and the rest fits that subcommand's arguments (`move I-NN <column>`, `drop I-NN [reason]`, `link I-NN needs|touches I-MM <label|files>`, `unlink I-NN I-MM`, `release I-NN`, nothing after `board` or `graph`), read [BOARD-OPS.md](./BOARD-OPS.md) and BACKLOG-FORMAT.md, run that subcommand only, and stop: no capture, no suggestions. Anything else, including an idea that merely starts with one of those words ("review the README tone"), is the capture session below.

Talk to the user in the language they write in. The user may write ideas in any language, but every card title is English.

The board is `<root>/docs/BACKLOG.md`, where `<root>` is the root printed by `bash <this skill's base directory>/../grill/changes.sh root` (the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`; on exit 3 ask once: `git init` here, use this folder without git, or another folder). Read [BACKLOG-FORMAT.md](./BACKLOG-FORMAT.md) (path relative to this skill's base directory) in full before step 1: it fixes the card line, the columns, the IDs, the footer and what counts as a duplicate.

## Rules

- **One file.** Write only `<root>/docs/BACKLOG.md`. Read anything; edit nothing else. `/propositions graph` also writes its generated HTML (BOARD-OPS.md, graph); it is never committed.
- **The user's ideas are theirs.** Keep each idea's meaning and the user's key words. Shorten, never reinterpret, never improve, never praise. Split a line that holds two ideas; join two lines that say one.
- **English cards.** Every card title is English, whatever language the user wrote in. Step 3 shows each English title before anything is written.
- **Only new lines.** Applying an answer adds or moves only the lines it is about. No other line on the board changes.
- **Suggestions must earn their place.** At most 5. Each cites a `path:line` you read in this session, differs from every card and every other suggestion, and carries a real case against it. No source, no suggestion.
- **Nothing kept by default.** A suggestion becomes a card, with `#source/claude`, only when the user names its number.
- **IDs never move.** Never renumber, never reuse. The next ID comes from `backlog.sh add`.
- **Footer untouched.** Keep a `%% kanban:settings` block exactly as it is, last in the file. Never create one.
- **Write through the script.** Every board write is `bash <this skill's base directory>/backlog.sh -b <root>/docs/BACKLOG.md <operation>`. It allocates IDs, takes the lock and runs the check. Never edit the board by hand.
- **No commits.** Never commit and never run `gh`. Leave the board uncommitted and say so at the end.

## 1. Read the board

- If `<root>/docs/BACKLOG.md` is missing, create it from the empty template of BACKLOG-FORMAT.md.
- Read it. Note every card (ID, title, column, `#created/`), the highest ID and whether a footer is present.
- Run `bash <this skill's base directory>/check-board.sh <root>/docs/BACKLOG.md`. If the board fails it, tell the user what is wrong in one line per problem and stop. Do not repair a board the plugin or the user wrote.

## 2. Capture the user's ideas

- Turn the user's text into a list of ideas: one idea per card. A line of context that belongs to an idea becomes its detail line (4 spaces), not a card.
- Write each title in English per the format (imperative, at most about 12 words, the user's terms), whatever language the idea came in.
- Check each idea against every card in all four columns, and against the other new ideas, with the format's Duplicates rules:
  - a duplicate of a card in Ideas or Planned gets no card: offer a merge into that card (at most one 4-space detail line with the user's new wording) in step 3;
  - a duplicate of a card in Done or Dropped gets no card: name it in step 3 and reopen it only if the user says so;
  - two of the user's own lines that are one idea become one card.
- Give the rest `#source/user`, in the order the user wrote them. Their IDs come from `backlog.sh add` in step 6. Write nothing yet: step 6 appends them to the end of `## Ideas` once the user has seen their titles.
- **Arrows.** After the titles, look at the new cards against the existing Ideas and Planned cards. Where the titles and detail lines make a dependency likely, propose a `needs` arrow, each as `I-NN needs I-MM: <label>. Keep? (yes / no)`. Never propose `touches`.

## 3. Show what was captured

One short message, before anything is written. It shows each English title, so the user can confirm or correct it:

```
To add to Ideas:
- I-05 Export Planned cards to GitHub Issues
- I-06 Show the board's card count in the status line

Already on the board:
- "turn ideas into GH tickets" is I-04 (Ideas). Merge your wording into it as a detail line? (yes / no)

Proposed arrows:
- I-06 needs I-04: the export command. Keep? (yes / no)
```

Leave out a block that is empty. The arrows are shown under `Proposed arrows:` and answered in the same reply. Then go straight on to step 4 in the same turn; the user confirms or corrects the titles in the same reply as the suggestions.

## 4. Ground the suggestions

Read, with line numbers (`grep -n` or Read):

- `<root>/README.md`;
- `<root>/docs/SPEC.md` (and `<root>/docs/spec/*.md`) if present;
- the `## Out of scope` section and the `### Risks` subsection of every `<root>/docs/changes/*/plan.md` and `<root>/docs/changes/archive/*/plan.md`. These hold ideas that were deferred on purpose.

Read nothing else for ideas. If none of these files exists, say so in one line, skip to step 6, and suggest nothing.

## 5. Suggest

1. **Draft wide.** Draft about 10 candidates from what you read, spread across different kinds: a deferred item from an Out of scope list, a risk that could be removed, a gap between the README's promise and the spec, a missing check, a missing doc, a removal. Never draft from the user's new cards: a suggestion that extends or restates an idea the user just gave is flattery, not a new idea.
2. **Cut.** Drop every candidate that duplicates a card (any column) or another candidate. Drop every candidate whose source line does not say what it claims. A candidate close to a card in Ideas or Planned becomes a merge offer into that card.
3. **Keep at most 5**, the ones most different from each other and from the board. Fewer is fine. When nothing qualifies, say "no grounded suggestion" with the reason and show none.
4. **Print them**, numbered from 1:

   ```
   Suggestions (none is kept until you pick it):

   1. Warn in /propositions board when a Planned card's plan file is missing
      Source: docs/changes/plan-review/plan.md:41
      For: a Planned card that points nowhere is caught before anyone grills it again.
      Against: adds a check for a case `check-board.sh` already rejects at write time.
   ```

   Each suggestion: one title line, one `Source: path:line`, one `For:` line, one `Against:` line. The case against is a real cost (work, tokens, scope, a rule it bends), never "none" or "it may take time". A merge offer starts its title with `Merge into I-NN:`.
5. End with: `Reply with the numbers you keep (2, 4), none, and any of: yes/no to the merges above, drop I-NN, or a fix to a card title (I-05: <new title>).`

Then wait.

## 6. Apply the answer

Apply only what the user named, in this order. Add or move only the lines each item is about.

1. **The user's cards.** Add the cards of step 3 with `backlog.sh add user "<title>" ["<detail>"...]`, in order, with the titles the user corrected (`I-05: <new title>`) in place of yours. Use the ID each call prints, in place of the provisional one. A title fix for a card already on the board rewrites only its title.
2. **Merges.** For each accepted merge (the user's own, or a kept `Merge into` suggestion), add one detail line (4 spaces) under that card with the new wording. No new card, no new ID.
3. **Kept suggestions.** Add only the numbers the user named with `backlog.sh add claude "<title>"`, in the order of their numbers.
4. **Reopened.** A Done or Dropped duplicate the user wants back becomes a new card with `backlog.sh add user`; the old card stays.
5. **Arrows.** For each accepted arrow, after the cards exist: `backlog.sh link <A> needs <B> <label>`.
6. **Drops.** For each `drop I-NN`: `backlog.sh move <A> dropped <reason>` (the user's reason).

Each `backlog.sh` call runs the check. If one exits 1, print its output and stop; never repair the user's or the plugin's lines.

## 7. Report

One short message: the cards added, merged, moved and dropped (ID and title); the board's path; and that the board is left uncommitted. If the user wants to plan a card now, the next command is `/grill I-NN`; `/propositions board` shows the board.
