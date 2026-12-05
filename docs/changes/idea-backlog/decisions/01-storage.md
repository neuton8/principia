# 01: Where and in what shape does the idea backlog live?

Status: decided: A (2026-11-21)
The user accepted the recommendation as is.
Amended 2026-11-21: tags use `/` instead of `:` (`#source/user`, `#created/YYYY-MM-DD`, `#plan/<path>`), because Obsidian tags stop at `:` (found by the prototypes in `../tree.md`); the user agreed.
Blocks: the card fields, how `/grill` takes a backlog item, how ideas are reviewed and pruned, the format file of the new skill

## Context

The user writes ideas for a project, Claude suggests more, the user keeps only what they want. The user wants to see them as a kanban board of post-its, and later possibly move them into backlog software as tickets. Nothing in principia stores ideas today. The closest are `## Open` bullets in `docs/DECISIONS.md` (`skills/specify/DECISIONS-FORMAT.md:10`, SDD only) and `/verify` handing findings to `/grill` by number (`skills/verify/REPORT-FORMAT.md:49`). Two outside formats matter. Backlog.md keeps one Markdown file per task with YAML frontmatter (`id`, `title`, `status`, `labels`, `priority`, `created_date`, `dependencies`) and ships a terminal and web kanban (https://github.com/MrLesk/Backlog.md, v1.57.0). The Obsidian Kanban plugin reads one Markdown file where `##` headings are columns and `- [ ]` list items are cards (https://github.com/mgmeyers/obsidian-kanban). GitHub Issues can be created from text with `gh issue create --title … --body …` (https://cli.github.com/manual/gh_issue_create).

## Options

### A: One kanban file, `docs/BACKLOG.md`

A single file whose `##` headings are the columns (`Ideas`, `Planned`, `Done`, `Dropped`) and whose cards are one line each. Each card has a stable ID, a title and `key:value` tags. It follows the Obsidian Kanban layout, so the same file opens as a post-it board in Obsidian and reads as a plain list on GitHub. Moving a card means moving its line to another column.

```md
---
kanban-plugin: basic
---

## Ideas

- [ ] **I-07** Export the backlog to GitHub Issues #source:user #created:2026-11-21
- [ ] **I-08** Show backlog count in the status line #source:claude #created:2026-11-21

## Planned

- [ ] **I-03** Grill a backlog card by ID #plan:docs/changes/grill-card #created:2026-11-02

## Done

## Dropped
```

- **Pros**: one file to read, grep and diff. A kanban view with no new tool for an Obsidian user. The fields map 1:1 to Backlog.md frontmatter and GitHub issue fields, so a later export is a mechanical script.
- **Cons**: a card holds one line, so longer notes need a short indented line or a link. A real board in a browser needs Obsidian or a later export. Two people moving cards at the same time can conflict in git.
- **Cost**: S: one format file and the skill text.
- **Risk**: low. It depends on a plugin's layout only for the board view, and the file stays valid Markdown if the plugin changes.

### B: Backlog.md-compatible, one file per idea

The skill writes `backlog/drafts/idea-7 - <Title>.md` (or `backlog/tasks/`) in Backlog.md's own frontmatter. Installing Backlog.md (`npm i -g backlog.md`) then gives a terminal board (`backlog board`) and a web board (`backlog browser`) on the same files. Promoting an idea is changing its `status`.

```md
---
id: idea-7
title: Export the backlog to GitHub Issues
status: To Do
labels: [source:user]
created_date: '2026-11-21'
dependencies: []
---

## Description
Turn each Planned card into an issue with gh.
```

- **Pros**: it is already real backlog software, with tickets, a board, an MCP server and acceptance criteria. Each idea has room for a long description.
- **Cons**: it ties principia to an outside tool's schema, which is at v1.57 and still changing. It needs an npm install for the board. There are many small files, and seeing all ideas at once needs the tool or an `ls`. principia would duplicate what Backlog.md's own CLI already does.
- **Cost**: M: the format must track Backlog.md's frontmatter and its config.yml statuses.
- **Risk**: med. A schema change upstream breaks the files the skill writes.

### C: One line per idea, todo.txt style, `docs/BACKLOG.txt`

One idea per line, with status in a prefix and fields as `key:value`, as in todo.txt (https://github.com/todotxt/todo.txt). It can be appended to, sorted and grepped. There is no column layout. A board would come from a later converter.

```text
I-07 2026-11-21 Export the backlog to GitHub Issues +principia source:user status:idea
x 2026-11-25 I-03 2026-11-02 Grill a backlog card by ID status:planned plan:grill-card
```

- **Pros**: it is the simplest to append to and parse, and todo.txt apps already read it.
- **Cons**: it has no kanban view, which is the thing the user asked for. It is the hardest of the three to read as a whole.
- **Cost**: S
- **Risk**: low, but it misses the board.

## Comparison

| | A | B | C |
| --- | --- | --- | --- |
| Post-it board view | Obsidian Kanban, no install beyond the plugin | `backlog board` / `backlog browser` after npm install | none |
| Later move to tickets | mechanical script (fields map 1:1) | already tickets | script |
| All ideas at a glance | one file | tool or many files | one file |
| Depends on an outside schema | only for the view | yes, for the data | no |
| Cost | S | M | S |
| Risk | low | med | low |

## Recommendation

**A**, because it gives the post-it board today in a tool the user already uses, keeps every idea in one readable file in the repo, and its fields map onto Backlog.md and GitHub Issues, so moving to tickets later is an export. B would win if you want real ticket software now and do not mind an npm install.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
