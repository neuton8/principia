## T1: Write the propositions-folder checks (red)  2026-12-08
$ bash tests/plain-names.test.sh
ok C1
ok C2
ok C3
ok C4
ok C5
ok C6
ok C7
ok C8
ok L1
ok L2
ok L3
ok L4
ok L5
ok L6
ok D1
ok D2
ok D3
ok D4
ok D5
ok D6
FAIL P1: line 2 of skills/propositions/SKILL.md is '', want 'name: propositions'
FAIL P2: skills/ideas still exists
FAIL P3: skills/propositions holds [], want [BACKLOG-FORMAT.md BOARD-OPS.md SKILL.md backlog.sh check-board.sh graph.html ]
ok P4
FAIL P5: 18 hits naming the old folder: docs/wiki/commands.md:299:Keeps the project's idea backlog in `docs/BACKLOG.md`: one card per idea, in an [Obsidian Kanban](https://github.com/mgmeyers/obsidian-kanban) board with the columns Ideas, Planned, Done and Dropped. Without Obsidian it is a plain Markdown list. Format: `skills/ideas/BACKLOG-FORMAT.md`.|docs/wiki/commands.md:317:- **Arrows and the gate:** `needs` blocks execution until the needed card is Done; `touches` is computed from plans' Files at approval; `/propositions board` prints Ready, Executing and Blocked; "implement the plan" first runs `backlog.sh start`; see `skills/ideas/BACKLOG-FORMAT.md`, Arrows.|docs/wiki/commands.md:319:- **Board subcommands** (`board`, `graph`, `move`, `drop`, `link`, `unlink`, `release`, first word only): a card is never deleted and a drop records its reason. Procedures: `skills/ideas/BOARD-OPS.md`.|docs/wiki/commands.md:320:- **Checked after every write** by `skills/ideas/check-board.sh` (frontmatter, the four columns, the card line, unique IDs, `[x]` only in Done, `#plan/` on every Planned card). Tags use `/` so Obsidian reads them as tags.|docs/wiki/concepts.md:226:| `session.start` (scripts) | Sets `PRINCIPIA_ROOT` to principia's folder for every command of the session, executors included. Plans call principia's scripts through it (`bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" …`), so a plan holds no absolute path and always runs the loaded version's script. Always on. ||skills/grill/PLAN-FORMAT.md:272:**Backlog card.** When the frontmatter has `card: I-NN` (or a list), the plan is wired to the idea graph (`../ideas/BACKLOG-FORMAT.md`). Let `<backlog>` be `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/ideas/backlog.sh" -b docs/BACKLOG.md`: principia sets `PRINCIPIA_ROOT` to its own folder in every session (`hooks/register.tsx`), so the plan calls the loaded version's script and holds no absolute path.|skills/grill/SKILL.md:26:- **Backlog card.** When `$ARGUMENTS` is only a card ID (`I-07`, matching `^I-[0-9]+$`), read `<root>/docs/BACKLOG.md` in the format of [BACKLOG-FORMAT.md](../ideas/BACKLOG-FORMAT.md). The request is that card's title plus its detail lines; use it as the idea everywhere below and keep the ID for step 7. If the board or the ID does not exist, say so and ask for the idea. If the card is in Planned, Done or Dropped, name its column (and its `#plan/`) and ask whether to grill it again before going on. In the TRIVIAL lane there is no plan: with the edit, move the card straight to `## Done` as `- [x]`, with no `#plan/`, run `bash <this skill's base directory>/../ideas/check-board.sh <root>/docs/BACKLOG.md`, and add `docs/BACKLOG.md` to the commit. In the text below, `<backlog>` stands for `bash <this skill's base directory>/../ideas/backlog.sh -b <root>/docs/BACKLOG.md`. Any other `$ARGUMENTS` is free text. In the SMALL or FEATURE lane it gets a card once the lane is confirmed and before research: create the board from the template of BACKLOG-FORMAT.md if it is missing, run `<backlog> add user "<the request as an English title>"`, say the new ID in one line, and use it as the card from then on. TRIVIAL free text gets no card.|skills/ideas/BACKLOG-FORMAT.md:123:Every write goes through `bash <skills/ideas>/backlog.sh [-b <board>] <operation>`. It takes the lock, allocates IDs and runs the check; on a failed check it leaves the board untouched. The operations:|skills/ideas/backlog.sh:2:# backlog.sh: the one script that reads and writes docs/BACKLOG.md (skills/ideas/BACKLOG-FORMAT.md).|skills/ideas/check-board.sh:2:# Validates a /propositions backlog board (skills/ideas/BACKLOG-FORMAT.md): columns, cards, the|
FAIL P6: 0 occurrences (want at least 10); missing files:
21 pass, 5 fail
$ bash tests/command-names.test.sh | grep '^FAIL'
FAIL S1.1: line 2 of skills/propositions/SKILL.md is '', want 'name: propositions'
sha256: 5a1c3927cb90331e1ab08cbdf66c7e3c34cb5cc38fdfb53d1774e6cec6bfa0c4  tests/plain-names.test.sh
sha256: c2feafed8e9a3155f37343c381a43c9bd54239804b50d1ae4f857395d194284e  tests/command-names.test.sh
