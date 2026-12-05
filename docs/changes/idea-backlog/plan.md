---
status: done
slug: idea-backlog
created: 2026-11-21
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
---

# Plan: /ideas, an idea backlog on a kanban board

## Context

The user keeps a to-do list of things to add to a project and wants principia to keep it with them. The user writes their own ideas first. Claude writes them as English cards on `docs/BACKLOG.md`, an Obsidian Kanban board with the columns Ideas, Planned, Done and Dropped, merging duplicates. Claude then suggests up to 5 different ideas grounded in the project's files, each with its source and a case against. Only the ones the user picks are kept. The approach is prototype E, chosen after hands-on testing (`tree.md`): one new skill `/ideas` with board subcommands (`board`, `move`, `drop`, `review`, `export`), a standalone awk check run after every write, and an optional link to `/grill`. `/grill I-NN` plans a card and moves it to Planned, and the plan's Closing moves it to Done. `/grill <text>` is unchanged.

## Review

### Assumptions

- A1 [high]: the board check is a standalone script `skills/ideas/check-board.sh`, tested by a plain bash runner `tests/backlog-check.test.sh` with fixtures in `tests/fixtures/backlog/`. It runs outside `claude plugin test`, whose sandbox cannot spawn processes. Prototype E had the check as an awk block inside BACKLOG-FORMAT.md. Tasks: T1, T2, T3, T4, T5, T6. Instead: keep the awk block in BACKLOG-FORMAT.md and drop the automated S3 test (S3 becomes manual).
- A2: the version goes 0.12.0 → 0.13.0 in `plugin.json` and `marketplace.json`. Both descriptions gain one short mention of `/ideas`. Tasks: T6. Instead: leave the descriptions as they are.
- A3: `/ideas` is documented in the README commands table, `docs/wiki/commands.md` (a new `## /ideas` section, plus `/grill I-07` in the `/grill` usage block) and the `docs/wiki/README.md` cheat sheet. Tasks: T6. Instead: README only.
- A4: `/grill` on a card already in Planned, Done or Dropped names its column and asks before grilling it again. In the TRIVIAL lane the card moves straight to Done with the edit. Tasks: T5. Instead: refuse cards that are not in Ideas.

### Files touched

- `skills/ideas/`: SKILL.md, BACKLOG-FORMAT.md, BOARD-OPS.md and check-board.sh (all new). The new skill, its board format and the check (A1).
- `skills/grill/`: SKILL.md, PLAN-FORMAT.md. The `I-NN` form, the `card:` field and the Backlog card Closing step (A4).
- `tests/`: backlog-check.test.sh, plus 14 fixtures under `fixtures/backlog/` (all new). S3 and S6 (A1).
- `README.md`, `docs/wiki/`: commands.md, README.md. Docs (A3).
- `.claude-plugin/`: plugin.json, marketplace.json. Version and description (A2).

### Risks

- The model edits the board by hand, so it can reword a user's idea or misplace a line. The check catches structure only after the write, and meaning is checked only by the user (S1 is manual). Mitigation: Claude shows every card before writing, and the "no other line changes" rule of S1.3.
- Obsidian Kanban v2.0.51 is community-maintained and seeking maintainers. Its "Archive" action writes `***` / `## Archive`, which the check rejects. Mitigation: BACKLOG-FORMAT.md says to use Dropped instead of archiving, and the file stays plain Markdown without the plugin.
- Riskiest task: T4 (the `/ideas` skill text), because its behaviour (capture, dedupe, grounding, case against) is validated only by the manual stories S1, S2 and S4.

## User stories

Terms used below:
- **Board**: `<root>/docs/BACKLOG.md`.
- **Check**: `bash <plugin>/skills/ideas/check-board.sh <board>`. It exits 0 on a valid board, and 1 with `<file>:<line>: <message>` lines on an invalid one.
- **Card line**: `- [ ] **I-NN** <English title> #source/user|claude #created/YYYY-MM-DD`, optionally followed by `#plan/docs/changes/<slug>` and `#reviewed/YYYY-MM-DD` (each at most once).
- **Seeded board**: frontmatter `kanban-plugin: board`, then the columns `## Ideas`, `## Planned`, `## Done`, `## Dropped`. It holds:
  - **I-01**: created 2026-07-02, so it is stale.
  - **I-02**: `#source/claude`.
  - **I-04**: "Add a /changelog skill that drafts release notes from the commits since the last tag".
  - **I-03**: in Planned, with `#plan/docs/changes/progress-export`.

  The highest ID is I-04. "Today" is the date the story is run.

### S1: The user's ideas become English cards, duplicates merged

Given the seeded board, when the user runs `/ideas rascunhar notas de versão a partir do git log desde a última tag; a /verify check that every SKILL.md has exactly the four frontmatter fields`, then before writing anything Claude shows:
- the first idea as a merge into I-04, because it is the same idea;
- the second as a new card I-05 with an English title that keeps the user's words.

After the user's reply confirms, the board gains exactly one card: `- [ ] **I-05** … #source/user #created/<today>` in `## Ideas`. I-04 gains at most one 4-space detail line, no other line changes, and the Check exits 0.

Validation: manual: run the command in a scratch copy of the repo with the seeded board, confirm the preview, then `git diff docs/BACKLOG.md` and run the Check.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | the release-notes idea, in Portuguese | offered as a merge into I-04; no new card | user: decision 1 (merge duplicates) | exact |
| S1.2 | the frontmatter-check idea | new card `I-05`, English title, `#source/user #created/<today>` | user: decisions 1, 01, English cards | exact |
| S1.3 | `git diff --stat docs/BACKLOG.md` after the reply | only the new I-05 line and at most one detail line under I-04 added | property: no other line rewritten | exact |

### S2: Grounded suggestions, only the kept ones become cards

Given the board after S1, when Claude reaches the suggestion step, then it shows at most 5 numbered suggestions. Each has:
- `Source: <path>:<line>`, pointing to a file that exists and to a line that supports the idea;
- a `For:` line and an `Against:` line.

No suggestion has the same meaning as a card already on the board or as another suggestion. When the user replies `2`, only suggestion 2 becomes a card (I-06, `#source/claude`), and the Check exits 0.

Validation: manual: read each Source line with `sed -n '<line>p' <path>`, then reply with one number and check `git diff docs/BACKLOG.md`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | count of suggestions shown | 1 to 5, or the line "no grounded suggestion" | user: decision 4 | ≤ 5 |
| S2.2 | each `Source:` path and line | the file exists and the line supports the idea | user: decision 4 (grounded) | exact |
| S2.3 | each suggestion | has a `For:` line and an `Against:` line | user: decision 4 (case against) | exact |
| S2.4 | reply `2` | exactly one new card, `I-06 … #source/claude #created/<today>` | user: decision 4 (only the kept ones) | exact |

### S3: The Check accepts valid boards and rejects broken ones

Given `skills/ideas/check-board.sh`, when it runs on each fixture of `tests/fixtures/backlog/`, then it exits 0 on every valid board, and 1 on every broken one with the message below.

Validation: automated `bash tests/backlog-check.test.sh` (each case is one fixture and one assertion)

| Case | Input (fixture) | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | the seeded board | exit 0, no output | property: valid per decision 01 | exact |
| S3.2 | the seeded board plus a `%% kanban:settings` footer as the plugin writes it | exit 0 | reference: obsidian-kanban 2.0.51 `settingsToCodeblock` | exact |
| S3.3 | the seeded board with `**Complete**` under `## Done` | exit 0 | reference: obsidian-kanban 2.0.51 `completeString` | exact |
| S3.4 | an empty board from the template (four columns, no cards) | exit 0 | property: template is valid | exact |
| S3.5 | frontmatter `kanban-plugin: basic` | exit 1, message contains `kanban-plugin: board` | user: decision 01 (always `board`) | exact |
| S3.6 | a card with `#source:user` (colon tags) | exit 1, message contains `malformed card` | user: decision 01 amended (`/` tags) | exact |
| S3.7 | a card holding `status:: idea` | exit 1, message contains `::` | reference: obsidian-kanban inline metadata moves `::` fields | exact |
| S3.8 | two cards `I-02` | exit 1, message contains `duplicate I-02` | property: IDs unique | exact |
| S3.9 | a card in `## Planned` without `#plan/` | exit 1, message contains `Planned card without #plan` | user: decision 3 | exact |
| S3.10 | a `- [x]` card in `## Ideas` | exit 1, message contains `[x] only and always in Done` | property: column/checkbox agree | exact |
| S3.11 | columns `Ideas, Planned, Done, Archive` | exit 1, message contains `columns are` | user: decision 01 (four columns) | exact |
| S3.12 | a detail line indented 2 spaces | exit 1, message contains `unexpected line` | reference: obsidian-kanban dedents 4 spaces or a tab only | exact |
| S3.13 | a blank line between two cards of one column | exit 1, message contains `blank line between two cards` | reference: obsidian-kanban takes the first list after a heading | exact |
| S3.14 | a card with `#plan/` twice | exit 1, message contains `repeated tag` | property: each tag at most once | exact |

### S4: Board subcommands work the board from chat

Given the board after S2, then each subcommand below does what its row says, and the Check exits 0 after every write:
- `/ideas board` shows the four columns and their cards, and writes nothing.
- `/ideas review` lists the stale cards (created, or last reviewed, more than 90 days ago) and asks keep or drop for each. Keep adds `#reviewed/<today>`; drop moves the card to Dropped.
- `/ideas drop I-02 <reason>` moves I-02 to `## Dropped` with a detail line `Dropped <today>: <reason>`. The card is never deleted.
- `/ideas move I-04 planned` is refused, because I-04 has no `#plan/`, and the refusal points to `/grill I-04`.
- `/ideas export` prints one `gh issue create --title … --body …` line per card in Ideas and Planned. It runs no `gh` command and writes nothing.

Validation: manual: run each subcommand in order, then `git diff docs/BACKLOG.md` and the Check after each one.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | `/ideas board` | the four columns shown; `git diff` empty | user: chosen branch E | exact |
| S4.2 | `/ideas review`, reply `1: keep` | I-01 gains `#reviewed/<today>`; nothing else changes | property: stale = older than 90 days (I-01 is 142 days old on 2026-11-21) | exact |
| S4.3 | `/ideas drop I-02 the status row is already full` | I-02 sits under `## Dropped` with `    Dropped <today>: the status row is already full` | user: branch E (drop never deletes) | exact |
| S4.4 | `/ideas move I-04 planned` | refused, names `/grill I-04`; `git diff` empty | user: decision 3 | exact |
| S4.5 | `/ideas export` | `gh issue create` lines printed; no `gh` process run; `git diff` empty | user: branch E (export is a stub) | exact |

### S5: `/grill I-NN` plans a card; `/grill <text>` is unchanged

Given a board with card I-05, when the user runs `/grill I-05` and the plan is written to `docs/changes/<slug>/plan.md`, then:
- the plan's request is I-05's title and detail lines;
- the plan's frontmatter has `card: I-05`;
- I-05 sits under `## Planned` with `#plan/docs/changes/<slug>`.

When the plan's Closing runs, I-05 sits under `## Done` as `- [x]`, and `docs/BACKLOG.md` is in the plan's commit block. Given any request that is not a bare `I-NN`, `/grill` behaves as before and never reads or writes the board. The Check exits 0 after each move.

Validation: manual: run `/grill I-05` to the written plan, then `grep -n 'I-05' docs/BACKLOG.md` and `grep -n '^card:' docs/changes/<slug>/plan.md`. Run `/grill a dark theme for the progress pane` and check that `git diff docs/BACKLOG.md` is empty.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | `/grill I-05`, plan written | `card: I-05` in the plan's frontmatter; I-05 in Planned with `#plan/docs/changes/<slug>` | user: decision 3 | exact |
| S5.2 | the plan's Closing | I-05 in Done as `- [x]`; `docs/BACKLOG.md` in `## Commit` | user: decision 3 | exact |
| S5.3 | `/grill <free text>` | board untouched | user: decision 3 (optional link) | exact |
| S5.4 | `/grill I-99` (no such card) | `/grill` says the card does not exist and asks for the idea; board untouched | property: no invented request | exact |

### S6: Nothing always loaded, nothing committed

Given the change is installed, then:
- `skills/ideas/SKILL.md` has exactly the four frontmatter fields, including `disable-model-invocation: true`;
- `hooks/register.tsx` is unchanged;
- no new package or dependency file is added;
- an `/ideas` session leaves the board uncommitted and says so.

Validation: automated `bash tests/backlog-check.test.sh` (frontmatter and register.tsx assertions), then manual: after S1, `git status --short` shows ` M docs/BACKLOG.md` and `git log -1` is unchanged.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | `sed -n '2,5p' skills/ideas/SKILL.md` | the lines `name: ideas`, `description: …`, `disable-model-invocation: true`, `argument-hint: …` | property: principia skill convention | exact |
| S6.2 | `git diff 56964b6 -- hooks/register.tsx` | empty | user: constraint (no always-loaded tokens) | exact |
| S6.3 | after an `/ideas` session | `git log -1` unchanged; the board modified but not committed | user: no commit outside plans | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Capture, generate, or both? | Both in one session: the user's ideas first, then Claude's suggestions; the user keeps only what they pick | Seeding with the user's ideas is the main fix for homogeneous AI ideas (Wharton study, 94% overlap) | interview |
| 2 | Where and in what shape does the backlog live? | One Obsidian Kanban file `docs/BACKLOG.md` (`kanban-plugin: board`, four `##` columns, one-line cards) | A post-it board in a tool the user already has, one file in the repo, fields that map onto Backlog.md and GitHub Issues for a later export | `decisions/01-storage.md` |
| 3 | Tag syntax | `#source/user`, `#created/YYYY-MM-DD`, `#plan/<path>`, `#reviewed/YYYY-MM-DD` | Obsidian tags stop at `:`; `/` makes them real nested tags | `decisions/01-storage.md` (amended) |
| 4 | Link to `/grill` | Optional: `/grill I-NN` plans a card (→ Planned), Closing → Done; `/grill <text>` unchanged | The board does not rot by hand-moved post-its, and grilling without a card stays possible | interview |
| 5 | Suggestions | At most 5, each with `Source: path:line`, `For:` and `Against:`; no duplicate of a card or of another suggestion; only the numbers the user names are kept | Grounding and a case against counter generic and sycophantic LLM ideas | interview |
| 6 | Approach | Prototype E: one `/ideas` with subcommands, C's awk check after every write | The user tested A, B and E and picked E; it scores 56 of 63 on the rubric | `tree.md` |
| 7 | Commits | `/ideas` never commits; card moves by `/grill` ride in the plan's commit | Capture is frequent; principia commits only at the end of plans | interview |
| 8 | Card language | English; Claude shows each translated title before writing | principia writes every file in English; the preview keeps the user's meaning | interview |

## Out of scope

- A real export to GitHub Issues or other ticket software, because `export` is a stub that only prints `gh issue create` lines.
- Backlog.md's one-file-per-task format, because decision 2 chose one kanban file.
- A script that writes the board, because the model edits and `check-board.sh` verifies (branch D was not chosen).
- A `/verify` check for the board, to keep this change to one skill.
- Concurrent edits by two people or by Obsidian at the same moment, because each write only re-reads the board first.
- Installing or configuring the Obsidian Kanban plugin, because the board is plain Markdown without it.
- `/grill <free text>` offering to create a card, because the link stays optional.
- The prototype's plugin rename and its hook and type state-owner edits, because they exist only so the prototypes could load next to the installed plugin.

## Conventions

- Repo root: the repository root. All paths below are relative to it.
- **Reference implementation:** prototype E is the committed tree `52650e0` on branch `tot/idea-backlog/e`. Read its files with `git show 52650e0:<path>`, for example `52650e0:skills/ideas/SKILL.md`. Never read its working tree, which holds the user's test edits, and never edit anything under `.claude/`.
- **E uses colon tags.** This plan uses slash tags: `#source/user`, `#source/claude`, `#created/YYYY-MM-DD`, `#plan/docs/changes/<slug>`, `#reviewed/YYYY-MM-DD`. Every `#source:`, `#created:`, `#plan:` or `#reviewed:` copied from E becomes its slash form. E's plugin name `principia-tot-e`, its `principia-tot-e:` command prefixes and its hook or type edits are never copied.
- **Card line:** `- [ ] **I-NN** <English title> #source/user|claude #created/YYYY-MM-DD`, optionally followed by ` #plan/docs/changes/<slug>` and ` #reviewed/YYYY-MM-DD`, each at most once. `- [x]` appears in `## Done` only. Detail lines under a card are indented exactly 4 spaces. IDs have at least two digits (`I-01`). The columns are `## Ideas`, `## Planned`, `## Done`, `## Dropped`, in that order. The frontmatter is `kanban-plugin: board`. A `%% kanban:settings` footer, when present, is kept byte for byte and is never created.
- **Skill files** are Markdown in English, in the house style: short sentences, bold lead-ins on bullets, backticks for paths and commands. Each `SKILL.md` has exactly the frontmatter fields `name`, `description`, `disable-model-invocation: true` and `argument-hint`.
- **Commands:**
  - Tests: `claude plugin test .` (baseline: `173 pass`, `0 fail`).
  - Manifest, hooks and type check: `claude plugin validate .`.
  - Board check tests: `bash tests/backlog-check.test.sh`.
- Do not edit `hooks/register.tsx`.
- Executors never commit, push or install anything.

## Tasks

### T1: Write the board check tests and fixtures, with a stub check (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/backlog-check.test.sh` (create)
  - `tests/fixtures/backlog/*.md` (create, 14 files listed below)
  - `skills/ideas/check-board.sh` (create, stub)
- **Instructions**:
  1. Create the stub `skills/ideas/check-board.sh`:
     ```bash
     #!/usr/bin/env bash
     # Validates an /ideas backlog board (skills/ideas/BACKLOG-FORMAT.md).
     # Usage: check-board.sh [board]   (default: docs/BACKLOG.md)
     # Exit 0: valid. Exit 1: invalid, one "<file>:<line>: <message>" line per problem. Exit 2: usage or missing file.
     echo "check-board: not implemented" >&2
     exit 2
     ```
  2. Create `tests/fixtures/backlog/s3-01-seeded.md` with exactly this content:
     ```md
     ---
     kanban-plugin: board
     ---

     ## Ideas

     - [ ] **I-01** Let /verify write a JSON report that CI can read #source/user #created/2026-07-02
         Exit code 1 when any check fails, so a GitHub Action can gate on it.
     - [ ] **I-02** Show the number of open backlog cards in the status line #source/claude #created/2026-11-10
         Source: README.md:56
     - [ ] **I-04** Add a /changelog skill that drafts release notes from the commits since the last tag #source/user #created/2026-11-18

     ## Planned

     - [ ] **I-03** Export the plan-progress pane as a Markdown summary #source/user #created/2026-10-30 #plan/docs/changes/progress-export

     ## Done

     ## Dropped
     ```
  3. Create the other 13 fixtures. Each one is a copy of `s3-01-seeded.md` with the one change given here:
     - `s3-02-footer.md`: append at the end, after one blank line, these 4 lines exactly: `%% kanban:settings`, then a line of three backticks, then `{"kanban-plugin":"board","list-collapse":[false,false,false,false]}`, then a line of three backticks followed directly by `%%`. The last line is therefore three backticks and `%%`, the way the plugin writes it.
     - `s3-03-complete.md`: under `## Done`, after its blank line, insert the line `**Complete**`, then the card `- [x] **I-05** Seed the backlog format #source/user #created/2026-11-01`.
     - `s3-04-empty.md`: not a copy. It is exactly the frontmatter (the 3 lines) followed by the four column headings, each preceded by a blank line, with no cards.
     - `s3-05-basic.md`: `kanban-plugin: board` becomes `kanban-plugin: basic`.
     - `s3-06-colon-tags.md`: in the I-04 line, `#source/user #created/2026-11-18` becomes `#source:user #created:2026-11-18`.
     - `s3-07-dataview.md`: append the detail line `    status:: idea` under the I-04 card.
     - `s3-08-duplicate-id.md`: the I-04 card's ID becomes `I-02`.
     - `s3-09-planned-no-plan.md`: delete ` #plan/docs/changes/progress-export` from the I-03 line.
     - `s3-10-x-outside-done.md`: the I-01 line's `- [ ]` becomes `- [x]`.
     - `s3-11-wrong-columns.md`: `## Dropped` becomes `## Archive`.
     - `s3-12-two-space-detail.md`: the detail line under I-01 is indented 2 spaces instead of 4.
     - `s3-13-blank-between-cards.md`: insert one empty line between the I-02 detail line and the I-04 card.
     - `s3-14-repeated-tag.md`: append ` #plan/docs/changes/other` to the I-03 line, so it has two `#plan/` tags.
  4. Create `tests/backlog-check.test.sh`, a plain bash runner with no dependency:
     - Use `set -u`. Set `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, `CHECK="$ROOT/skills/ideas/check-board.sh"` and `FIX="$ROOT/tests/fixtures/backlog"`.
     - Write a helper `case_ok <id> <fixture>`: run `bash "$CHECK" "$FIX/<fixture>"` and capture its stdout, stderr and exit code. It passes when the exit code is 0 and the output is empty.
     - Write a helper `case_bad <id> <fixture> <substring>`. It passes when the exit code is 1 and stdout contains `<substring>`, compared with `grep -F`.
     - Each case prints `ok <id>` or `FAIL <id>: exit <code>, output <first line>`, and counts toward pass or fail.
     - The cases, in the frozen order:
       - S3.1 `case_ok s3-01-seeded.md`
       - S3.2 `case_ok s3-02-footer.md`
       - S3.3 `case_ok s3-03-complete.md`
       - S3.4 `case_ok s3-04-empty.md`
       - S3.5 `case_bad s3-05-basic.md 'kanban-plugin: board'`
       - S3.6 `case_bad s3-06-colon-tags.md 'malformed card'`
       - S3.7 `case_bad s3-07-dataview.md '::'`
       - S3.8 `case_bad s3-08-duplicate-id.md 'duplicate I-02'`
       - S3.9 `case_bad s3-09-planned-no-plan.md 'Planned card without #plan'`
       - S3.10 `case_bad s3-10-x-outside-done.md '[x] only and always in Done'`
       - S3.11 `case_bad s3-11-wrong-columns.md 'columns are'`
       - S3.12 `case_bad s3-12-two-space-detail.md 'unexpected line'`
       - S3.13 `case_bad s3-13-blank-between-cards.md 'blank line between two cards'`
       - S3.14 `case_bad s3-14-repeated-tag.md 'repeated tag'`
     - **S6.1**: the file `$ROOT/skills/ideas/SKILL.md` exists. Its line 1 and line 6 are `---`. Line 2 matches `^name: ideas$`, line 3 matches `^description: .+`, line 4 is `disable-model-invocation: true`, and line 5 matches `^argument-hint: .+`.
     - **S6.2**: `git -C "$ROOT" diff --quiet 56964b6 -- hooks/register.tsx` exits 0. This is a guard: it already holds before the change and must still hold after it.
     - At the end, print `<pass> pass, <fail> fail` and exit 1 when fail > 0.
     - A comment at the top of the file names the stories: `# S3: the board check accepts valid boards and rejects broken ones; S6: nothing always loaded.`
- **Acceptance criteria**:
  - [ ] 14 fixture files exist under `tests/fixtures/backlog/`. `s3-01-seeded.md` matches the block in step 2 byte for byte.
  - [ ] The runner has 16 assertions: S3.1–S3.14, S6.1 and S6.2.
  - [ ] With the stub in place the runner prints `1 pass, 15 fail` (S6.2 passes) and exits 1, with no bash syntax error.
- **Verify**: `ls tests/fixtures/backlog/*.md | wc -l && bash tests/backlog-check.test.sh; echo "exit $?"` → `14`, then 15 `FAIL` lines, `ok S6.2`, `1 pass, 15 fail` and `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the check: the stub stays a stub.
  - Run the check to obtain an expected value. Every expected value is given above.

### T2: Implement the board check (check-board.sh)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/ideas/check-board.sh` (modify: replace the stub)
- **Instructions**:
  1. Keep the stub's 4 comment lines. Replace its body with:
     ```bash
     set -u
     f="${1:-docs/BACKLOG.md}"
     [ -f "$f" ] || { echo "check-board: no such file: $f" >&2; exit 2; }
     awk '
     function bad(m) { print FILENAME ":" NR ": " m; err = 1 }
     BEGIN { D = "[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]"
       CARD = "^- \\[[ x]\\] \\*\\*I-[0-9][0-9]+\\*\\* [^#]+ #source/(user|claude) #created/" D "( #plan/docs/changes/[a-z0-9/-]+| #reviewed/" D ")*$" }
     NR == 1 { if ($0 != "---") bad("line 1 is not ---"); next }
     !fm { if ($0 == "kanban-plugin: board") kp = 1; if ($0 == "---") fm = 1; next }
     /^%% kanban:settings/ { foot = 1 }
     foot { next }
     /::/ { bad("Dataview field (::)") }
     /^## / { col = substr($0, 4); cols = cols "|" col; last = "head"; next }
     /^- \[[ x]\] / {
       if ($0 !~ CARD) bad("malformed card")
       t = $0; if (gsub(/ #plan\//, "", t) > 1 || gsub(/ #reviewed\//, "", t) > 1) bad("repeated tag")
       match($0, /I-[0-9]+/); id = substr($0, RSTART, RLENGTH); if (seen[id]++) bad("duplicate " id)
       if (col == "") bad("card outside a column")
       if (last == "gap") bad("blank line between two cards")
       if ((col == "Done") != ($0 ~ /^- \[x\]/)) bad("[x] only and always in Done")
       if (col == "Planned" && $0 !~ /#plan\/docs\/changes\//) bad("Planned card without #plan")
       last = "card"; next
     }
     /^    [^ ]/ { if (last != "card") bad("detail line not under a card"); next }
     /^$/ { if (last == "card") last = "gap"; next }
     /^\*\*Complete\*\*$/ { next }
     { bad("unexpected line") }
     END { if (!kp) bad("no kanban-plugin: board"); if (cols != "|Ideas|Planned|Done|Dropped") bad("columns are " cols); exit err }
     ' "$f"
     ```
  2. If a case still fails, fix the awk, not the tests. The script must run on POSIX awk (mawk 1.3.4 is installed): no gawk-only functions and no regex intervals `{n}`.
- **Acceptance criteria**:
  - [ ] `bash tests/backlog-check.test.sh` prints `16 pass, 0 fail` and exits 0.
  - [ ] `bash skills/ideas/check-board.sh /nonexistent` exits 2.
- **Verify**: `bash tests/backlog-check.test.sh | tail -1; bash skills/ideas/check-board.sh /nonexistent 2>/dev/null; echo "exit $?"` → `16 pass, 0 fail` and `exit 2`. S6.1 passes only once T4 has written `skills/ideas/SKILL.md`. If T4 is not done yet, the expected line is `15 pass, 1 fail`, with `FAIL S6.1`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written by T1 (`tests/backlog-check.test.sh`, `tests/fixtures/backlog/*`), with any tool, Bash included.
  - Make a check looser than its case, for example accepting `#source:`.

### T3: Write the board format (BACKLOG-FORMAT.md)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/ideas/BACKLOG-FORMAT.md` (create)
- **Instructions**:
  1. Start from E's file: `git show 52650e0:skills/ideas/BACKLOG-FORMAT.md`. Keep its sections in order: intro, `## Template`, `## Rules`, `## Duplicates`, `## Stale cards`, `## Check`.
  2. Change every tag to its slash form, as Conventions says (`#source/user`, `#created/…`, `#plan/docs/changes/<slug>`, `#reviewed/…`), in the prose and in every example block. Add one sentence to the card rules: "Tags use `/`, never `:`: Obsidian tags stop at `:`, and `#source/user` is a nested tag you can filter on."
  3. Replace the body of `## Check` with this: after every write to the board, run `bash <this skill's base directory>/check-board.sh <root>/docs/BACKLOG.md`. Exit 0 means valid. Exit 1 prints one `<file>:<line>: <message>` line per problem: fix the lines you wrote and run it again until it passes. Never "repair" lines you did not write; report them instead. Then list what the check enforces, one bullet each:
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
     - the footer is skipped.
     Delete E's embedded awk block and its extraction instructions.
  4. In `## Rules`, add one bullet: "**Dropped, not archived.** Move a finished-with card to `## Dropped` (or to Done by a plan). Do not use Obsidian Kanban's Archive action: it writes `***` and `## Archive`, which the check rejects."
  5. Keep E's rules on IDs (highest + 1, never reused), the footer (byte for byte, never created), moving a card (move the card line together with its detail lines), duplicates, and stale cards (older than 90 days by `#created/`, or by `#reviewed/` when present, in Ideas and Planned).
- **Acceptance criteria**:
  - [ ] `grep -cE '#(source|created|plan|reviewed):' skills/ideas/BACKLOG-FORMAT.md` → 0.
  - [ ] `grep -c 'check-board.sh' skills/ideas/BACKLOG-FORMAT.md` → at least 1, and the file contains no line starting with `awk '`.
  - [ ] The template block is exactly the empty board: frontmatter plus the four headings.
- **Verify**: `f=skills/ideas/BACKLOG-FORMAT.md; grep -cE '#(source|created|plan|reviewed):' $f; grep -c 'check-board.sh' $f; grep -c "^awk '" $f; grep -c 'Dropped, not archived' $f` → `0`, `≥1`, `0`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Copy E's plugin name or `principia-tot-e:` prefixes.
  - Add fields beyond the card line in Conventions.

### T4: Write the /ideas skill and its board subcommands (SKILL.md, BOARD-OPS.md)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3
- **Files**:
  - `skills/ideas/SKILL.md` (create)
  - `skills/ideas/BOARD-OPS.md` (create)
  - `skills/ideas/BACKLOG-FORMAT.md` (read)
- **Instructions**:
  1. Start from E's files: `git show 52650e0:skills/ideas/SKILL.md` and `… show 52650e0:skills/ideas/BOARD-OPS.md`. Keep their structure:
     - SKILL.md: the 4 frontmatter fields, the `$ARGUMENTS` line, the subcommand dispatch paragraph, `## Rules`, then steps 1–7 (read the board, capture, show, ground, suggest, apply, report).
     - BOARD-OPS.md: `board`, `move`, `drop`, `review [days]`, `export`.
  2. Change every tag to its slash form, as Conventions says. Replace every reference to "the format's Check (an awk script)" with: run `bash <this skill's base directory>/check-board.sh <root>/docs/BACKLOG.md` after every write, as BACKLOG-FORMAT.md (Check) says.
  3. Make these behaviours explicit, adding a sentence where E's text does not already say it:
     - **English cards.** The user may write in any language. Every card title is English, and step 3 ("Show what was captured") shows each English title before anything is written. The user confirms or corrects the titles in the same reply as the suggestions.
     - **Duplicates.** A duplicate of a card in Ideas or Planned is offered as a merge into that card: at most one 4-space detail line with the user's new wording, and no new card. A duplicate of a Done or Dropped card is named, and reopened only if the user says so.
     - **Only new lines.** Applying an answer adds or moves only the lines it is about. No other line on the board changes.
     - **Suggestions.** At most 5. Each one has `Source: <path>:<line>` (a file read in this session), a `For:` line and an `Against:` line. None duplicates a card or another suggestion. When nothing qualifies, say "no grounded suggestion" and show none.
     - **Kept suggestions.** Only the numbers the user names become cards, with `#source/claude`.
     - **`move I-NN planned`** is refused when the card has no `#plan/`, and the refusal names `/grill I-NN`. `move` and `drop` on an ID that is not on the board say so and change nothing.
     - **`drop`** never deletes a card. It moves the card to `## Dropped` and adds the detail line `    Dropped <today>: <reason>`.
     - **`review [days]`** defaults to 90. Keep adds `#reviewed/<today>`; drop works like `drop`.
     - **`export`** prints one `gh issue create --title "<title>" --body "<detail lines>"` line per card in Ideas and Planned. It runs no `gh` command and writes nothing.
     - **No commits.** The session ends by listing the cards added, merged, moved and dropped. It says the board is left uncommitted.
  4. Set the frontmatter:
     - `description:` "Writes the user's ideas for this project as English cards on docs/BACKLOG.md (an Obsidian Kanban board), merging duplicates, then suggests up to 5 different ideas grounded in the project's files, each with its source and a case against. Only the suggestions the user picks become cards. Subcommands work the board: board, move, drop, review of stale cards, and an export stub."
     - `argument-hint:` `"[your ideas, one per line or ; separated] | board | move I-NN <column> | drop I-NN <reason> | review [days] | export"`.
  5. Keep SKILL.md at or under 120 lines. If the added sentences push it past that, move procedure detail into BOARD-OPS.md.
- **Acceptance criteria**:
  - [ ] `sed -n '1,6p' skills/ideas/SKILL.md` shows `---`, `name: ideas`, the description, `disable-model-invocation: true`, the argument-hint and `---`.
  - [ ] `grep -cE '#(source|created|plan|reviewed):|principia-tot' skills/ideas/SKILL.md skills/ideas/BOARD-OPS.md` → 0 in each file.
  - [ ] Both files name `check-board.sh`. SKILL.md has at most 120 lines.
  - [ ] Each behaviour bullet of step 3 can be found by its key phrase: `English`, `merge`, `For:`, `Against:`, `no grounded suggestion`, `/grill I-NN`, `Dropped <today>`, `90`, `gh issue create`, `uncommitted`.
- **Verify**: `d=skills/ideas; wc -l < $d/SKILL.md; grep -cE '#(source|created|plan|reviewed):|principia-tot' $d/SKILL.md $d/BOARD-OPS.md; grep -l 'check-board.sh' $d/SKILL.md $d/BOARD-OPS.md | wc -l; for p in English merge 'For:' 'Against:' 'no grounded suggestion' '/grill I-NN' 'Dropped <today>' 90 'gh issue create' uncommitted; do cat $d/SKILL.md $d/BOARD-OPS.md | grep -qF -- "$p" || echo "missing: $p"; done; bash tests/backlog-check.test.sh | grep S6.1` → a number ≤ 120; `…SKILL.md:0` and `…BOARD-OPS.md:0`; `2`; no `missing:` line; `ok S6.1`.
- **Don't**:
  - Edit files not listed under Files (BACKLOG-FORMAT.md is read-only here).
  - Add frontmatter fields such as `model` or `allowed-tools`.
  - Make `/ideas` commit, or run `gh`.

### T5: Add the backlog card form to /grill (SKILL.md, PLAN-FORMAT.md)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T3
- **Files**:
  - `skills/grill/SKILL.md` (modify)
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**:
  1. SKILL.md frontmatter: replace `argument-hint: "<idea or feature> | approve docs/theory/<topic>.md"` with `argument-hint: "<request> | I-NN | approve docs/theory/<topic>.md"`.
  2. SKILL.md, under `## 0. Mode and lane`: insert this bullet as the first bullet, before `- **Mode.**`:
     `- **Backlog card.** When `$ARGUMENTS` is only a card ID (`I-07`, matching `^I-[0-9]+$`), read `<root>/docs/BACKLOG.md` in the format of [BACKLOG-FORMAT.md](../ideas/BACKLOG-FORMAT.md). The request is that card's title plus its detail lines; use it as the idea everywhere below and keep the ID for step 7. If the board or the ID does not exist, say so and ask for the idea. If the card is in Planned, Done or Dropped, name its column (and its `#plan/`) and ask whether to grill it again before going on. In the TRIVIAL lane there is no plan: with the edit, move the card straight to `## Done` as `- [x]`, with no `#plan/`, run `bash <this skill's base directory>/../ideas/check-board.sh <root>/docs/BACKLOG.md`, and add `docs/BACKLOG.md` to the commit. Any other `$ARGUMENTS` is free text, as before, and no board is read or written.`
  3. SKILL.md, step 7: replace the sentence that starts `Fill the frontmatter fields `lane`, `mode`, `areas`, `constitution` and,` with: `Fill the frontmatter fields `lane`, `mode`, `areas`, `constitution`, `card` (only for a backlog card, step 0) and, in the FEATURE lane, `extras` (the steps that ran), and every section that PLAN-FORMAT's "Sections by mode and lane" requires for this mode and lane, including `## Closing` and `## Commit`.`. Then add this paragraph right after it, separated by a blank line:
     `**Backlog card.** For a backlog card, once `plan.md` is written (in plan mode, once the real files are written after approval), move the card line and its detail lines to the end of `## Planned` in `<root>/docs/BACKLOG.md` and append ` #plan/docs/changes/<slug>` to the card line (replacing any `#plan/` it had), per BACKLOG-FORMAT.md. Change nothing else on the board, keep its `%% kanban:settings` footer as it is, and run `bash <this skill's base directory>/../ideas/check-board.sh <root>/docs/BACKLOG.md` until it exits 0. The plan's Closing moves the card to Done (PLAN-FORMAT.md, Backlog card).`
  4. PLAN-FORMAT.md, the template frontmatter: after the line `constitution: v1.2       # SDD: the version the Constitution check ran against`, insert `card: I-07               # only when /grill was given a backlog card ID; omit otherwise`.
  5. PLAN-FORMAT.md: right before the paragraph that starts `**Prototype worktrees.**`, insert this paragraph, followed by a blank line:
     `**Backlog card.** When the frontmatter has `card: I-NN`, `## Closing` gets a step right before the commit: in `docs/BACKLOG.md` (format: `../ideas/BACKLOG-FORMAT.md`), move the card line and its detail lines to the end of `## Done`, change `- [ ]` to `- [x]`, and, when an earlier Closing step archived the folder, change its `#plan/docs/changes/<slug>` to `#plan/docs/changes/archive/YYYY-MM-DD-<slug>`. Keep the board's `%% kanban:settings` footer as it is. Check: `awk '/^## /{c=$0} /\*\*I-NN\*\*/{print c}' docs/BACKLOG.md` → `## Done`. `## Commit` then lists `docs/BACKLOG.md` too.`
- **Acceptance criteria**:
  - [ ] `grep -c 'I-NN | approve' skills/grill/SKILL.md` → 1, and `grep -c '^- \*\*Backlog card\.\*\*' skills/grill/SKILL.md` → 1.
  - [ ] `grep -c '^\*\*Backlog card\.\*\*' skills/grill/SKILL.md` → 1, and `grep -c '^\*\*Backlog card\.\*\*' skills/grill/PLAN-FORMAT.md` → 1.
  - [ ] `grep -c '^card: I-07' skills/grill/PLAN-FORMAT.md` → 1.
  - [ ] `grep -cE '#plan:' skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md` → 0 in each.
- **Verify**: `grep -c 'I-NN | approve' skills/grill/SKILL.md; grep -c 'Backlog card\.\*\*' skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md; grep -c '^card: I-07' skills/grill/PLAN-FORMAT.md; grep -c '#plan:' skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md` → `1`; `SKILL.md:2`, `PLAN-FORMAT.md:1`; `1`; `SKILL.md:0`, `PLAN-FORMAT.md:0`.
- **Don't**:
  - Edit files not listed under Files.
  - Change any other step of `/grill` or any other part of PLAN-FORMAT.md.
  - Reword the inserted text.

### T6: Document /ideas and bump the version (README, wiki, manifests)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T4, T5
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. README.md, commands table: in the `/grill` row, replace `` `<request>` `` with `` `<request> \| I-NN` ``. After the `/prune` row, insert:
     `| [`/ideas`](https://github.com/neuton8/principia/wiki/Commands#ideas) `[ideas]` | Writes your ideas as English cards on `docs/BACKLOG.md`, an Obsidian Kanban board (Ideas, Planned, Done, Dropped), merging duplicates; then suggests up to 5 different ideas from the project's files, each with its source and a case against. Only the ones you pick are kept. `/ideas board`, `move`, `drop`, `review [days]` and `export` work the board. `/grill I-NN` plans a card. |`
  2. docs/wiki/README.md: after the `/prune` row of the cheat-sheet table, insert two rows:
     - `| `/ideas [ideas]` | Writes your ideas as English cards on `docs/BACKLOG.md` (an Obsidian Kanban board), merging duplicates, then up to 5 grounded suggestions with a case against each; keeps only the ones you pick | board updated; left uncommitted |`
     - `| `/grill I-NN` | `/grill` on a backlog card; the card moves to Planned with its plan link, and to Done at Closing | a plan |`
  3. docs/wiki/commands.md:
     - In the table of contents, after `- [/prune](#prune)`, insert `- [/ideas](#ideas)`.
     - In the `/grill` usage code block, after the line `/grill <idea or request>`, insert `/grill I-07                               # plan a backlog card (see /ideas)`.
     - Right before the line `## Plugin maintenance`, insert the `## /ideas` section below, followed by a line `---` and a blank line, so it matches the other sections' separators:
     ````md
     ## /ideas

     Keeps the project's idea backlog in `docs/BACKLOG.md`: one card per idea, in an [Obsidian Kanban](https://github.com/mgmeyers/obsidian-kanban) board with the columns Ideas, Planned, Done and Dropped. Without Obsidian it is a plain Markdown list. Format: `skills/ideas/BACKLOG-FORMAT.md`.

     ```
     /ideas export planned cards to GitHub issues; show the card count in the status line
     /ideas                      # asks for your ideas first
     /ideas board                # the columns and their cards
     /ideas move I-04 done       # Planned needs a #plan/ (use /grill I-04)
     /ideas drop I-02 the status row is already full
     /ideas review 60            # stale cards one by one, keep or drop (default 90 days)
     /ideas export               # prints gh issue create lines, sends nothing
     ```

     - **Your ideas first:** each becomes an English card `- [ ] **I-NN** <title> #source/user #created/<date>`, shown to you before it is written. IDs are stable: the next is the highest + 1, never reused.
     - **Duplicates:** an idea already in Ideas or Planned gets no card; it is offered as a merge into that card. One already Done or Dropped is named, and reopened only if you say so.
     - **Then up to 5 suggestions**, read from the README, `docs/SPEC.md` and the Out of scope and Risks of earlier plans. Each has a `Source: path:line`, a line for and a line against. None is kept until you reply with its number (`2, 4`).
     - **Planning a card:** `/grill I-07` grills that card. Once the plan is written the card moves to Planned with `#plan/docs/changes/<slug>`; the plan's Closing moves it to Done. `/grill <text>` never touches the board.
     - **Board subcommands** (`board`, `move`, `drop`, `review`, `export`, first word only): a card is never deleted, a drop records its reason, a kept stale card gets `#reviewed/<date>`. Procedures: `skills/ideas/BOARD-OPS.md`.
     - **Checked after every write** by `skills/ideas/check-board.sh` (frontmatter, the four columns, the card line, unique IDs, `[x]` only in Done, `#plan/` on every Planned card). Tags use `/` so Obsidian reads them as tags.
     - **Ends with:** the cards added, merged, moved and dropped. The board is left uncommitted.
     ````
  4. `.claude-plugin/plugin.json`:
     - Change `"version": "0.12.0"` to `"version": "0.13.0"`.
     - In `description`, replace `and /prune reviews this project's memories.` with `and /prune reviews this project's memories. /ideas keeps an idea backlog as an Obsidian Kanban board, with grounded suggestions and a /grill I-NN hand-off.`
  5. `.claude-plugin/marketplace.json`:
     - Change `"version": "0.12.0"` to `"version": "0.13.0"`.
     - In the plugin's description, replace `/verify and /prune;` with `/verify, /prune and /ideas;`.
- **Acceptance criteria**:
  - [ ] `grep -c '"version": "0.13.0"'` → 1 in each JSON file, and `grep -c '0\.12\.0'` → 0 in each.
  - [ ] `grep -c 'Commands#ideas' README.md` → 1; `grep -c '^## /ideas' docs/wiki/commands.md` → 1; `grep -c '/ideas \[ideas\]' docs/wiki/README.md` → 1.
  - [ ] `grep -cE '#(source|created|plan|reviewed):' README.md docs/wiki/commands.md docs/wiki/README.md` → 0 in each.
- **Verify**: `grep -c '"version": "0.13.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && grep -c 'Commands#ideas' README.md && grep -c '^## /ideas' docs/wiki/commands.md && grep -c '/ideas \[ideas\]' docs/wiki/README.md && claude plugin validate . && echo VALID` → `plugin.json:1`, `marketplace.json:1`, `1`, `1`, `1`, `VALID`.
- **Don't**:
  - Edit files not listed under Files.
  - Change the keywords, userConfig or any other description text.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T3 | Re-run each Verify. T1 is a test task. Its red must be the stub's assertion failures: `1 pass, 15 fail`, exit 1, no bash syntax error, and only `S6.2` ok, because S6.2 is a guard that already holds. Append it to `docs/changes/idea-backlog/red.md` per PLAN-FORMAT.md (The red record), with one `sha256:` line for `tests/backlog-check.test.sh` and one for each of the 14 fixtures. The stub `skills/ideas/check-board.sh` is not hashed. |
| 2 | T2, T4, T5 | Re-run each Verify. `bash tests/backlog-check.test.sh` → `16 pass, 0 fail`. `claude plugin test .` → `173 pass`, `0 fail`. Read T4's SKILL.md against the bullets of T4 step 3, and T5's two paragraphs against T3's format, so the tag names and the check path agree. |
| 3 | T6 | Re-run its Verify. `claude plugin validate .` passes. |

## Final verification

- `bash tests/backlog-check.test.sh` → `16 pass, 0 fail` (S3, S6.1, S6.2).
- `claude plugin test .` → `173 pass`, `0 fail`.
- `claude plugin validate .` → passes.
- `grep -rnE '#(source|created|plan|reviewed):|principia-tot' skills README.md docs/wiki .claude-plugin` → no hit.
- Manual checklist. The orchestrator shows it to the user and waits for "ok" on every line. Setup:
  - Run `git worktree add /tmp/ideas-demo HEAD`.
  - Copy `tests/fixtures/backlog/s3-01-seeded.md` to `/tmp/ideas-demo/docs/BACKLOG.md`.
  - In a new terminal, `cd /tmp/ideas-demo && claude`. The installed principia reads the main checkout, so the new skill is live in a new session.

  The checklist:
  - [ ] S1: `/ideas rascunhar notas de versão a partir do git log desde a última tag; a /verify check that every SKILL.md has exactly the four frontmatter fields` offers the first idea as a merge into I-04 and shows I-05 with an English title before writing. After confirming, `git diff docs/BACKLOG.md` shows only I-05 plus at most one detail line under I-04, and `bash <root>/skills/ideas/check-board.sh docs/BACKLOG.md` exits 0.
  - [ ] S2: at most 5 suggestions, each with a `Source:` whose line (`sed -n '<line>p' <path>`) supports it, plus `For:` and `Against:`. Replying `2` adds exactly one `I-06 … #source/claude` card.
  - [ ] S4: `/ideas board` writes nothing. `/ideas review` with reply `1: keep` adds `#reviewed/<today>` to I-01. `/ideas drop I-02 the status row is already full` moves it to Dropped with the reason line. `/ideas move I-04 planned` is refused and names `/grill I-04`. `/ideas export` prints `gh issue create` lines and changes nothing. The check exits 0 after each write.
  - [ ] S5: `/grill I-05` (stop after the plan is written) gives `card: I-05` in the plan and I-05 in Planned with `#plan/docs/changes/<slug>`. `/grill I-99` says the card does not exist. `/grill a dark theme for the progress pane` (stop at the lane dialog) leaves `git diff docs/BACKLOG.md` unchanged from before. S5.2: the `**Backlog card.**` paragraph of `skills/grill/PLAN-FORMAT.md` moves the card to Done as `- [x]` and adds `docs/BACKLOG.md` to `## Commit`.
  - [ ] S6.3: after S1, `git -C /tmp/ideas-demo log -1` is unchanged, and `docs/BACKLOG.md` is modified but not committed.

## Closing

1. Final checks: every command of `## Final verification` gives its expected result.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/idea-backlog/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist: the user answers ok on every line.
3. Remove the demo and prototype worktrees:
   - `git worktree remove --force /tmp/ideas-demo`. It holds only the manual-test edits.
   - For prototype E: `git worktree remove <path of .claude/worktrees/tot-idea-backlog-e>`, then `git branch -D tot/idea-backlog/e`. The E worktree holds the user's test edits, so `--force` needs the user's yes first.
   - Then `git branch --list 'tot/idea-backlog/*'` → no output.
4. Set `status: done` in this file. The decision file stays `decided`. Classic mode: no archive move.
5. Post the block of `## Commit` for the user. principia's own commits leave out the Co-Authored-By and Claude-Session trailers.

## Commit

```bash
git add skills/ideas skills/grill/SKILL.md skills/grill/PLAN-FORMAT.md tests/backlog-check.test.sh tests/fixtures/backlog README.md docs/wiki/commands.md docs/wiki/README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/idea-backlog
git commit -F - <<'EOF'
feat(ideas): an idea backlog on a kanban board, with grounded suggestions (v0.13.0)

Ideas for a project lived in a to-do list outside the repo, and
nothing connected them to /grill.

/ideas writes the user's ideas as English cards on docs/BACKLOG.md,
an Obsidian Kanban board (Ideas, Planned, Done, Dropped), merging
duplicates, then suggests up to five different ideas grounded in the
project's files, each with its source and a case against; only the
ones the user picks are kept. Subcommands show, move, drop and review
cards, and print an export. check-board.sh validates the board after
every write. /grill I-NN plans a card and moves it to Planned; the
plan's Closing moves it to Done. /ideas never commits.
EOF
```
