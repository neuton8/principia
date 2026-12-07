---
name: laws
description: Writes or amends the project's constitution in AGENTS.md: numbered MUST/SHOULD principles with checks, a version line and the project's commands, plus a CLAUDE.md that imports it.
disable-model-invocation: true
argument-hint: "[adopt | amend <change>]"
---

The user wants to set up or change the project's constitution: `$ARGUMENTS`.

Before anything else, read `./CONSTITUTION-FORMAT.md`, `./PRINCIPLES.md` and `../definitions/DECISIONS-FORMAT.md` (relative to this skill's base directory). They hold the templates, the rules, the versioning, the principles library and the D-entry format. Point to them; never copy them into the project's files wholesale.

Talk to the user in the language they write in. Write every file in English. Ask one question at a time, each with your recommended answer, worded so that "yes" accepts it.

## Where things go

- `<root>`: the root printed by `bash <this skill's base directory>/../grill/changes.sh root` (the git root; else the nearest parent folder, up to your home folder, with `docs/changes/` or `docs/BACKLOG.md`). On exit 3 ask the user once: `git init` here (Recommended), use this folder without git, or another folder; write nothing before the answer.
- Proposals and `mapping.md` go in `<root>/docs/changes/constitution-<mode>/` (`<mode>` is `new`, `adopt` or `amend`): `proposal/AGENTS.md`, `proposal/CLAUDE.md`, `mapping.md`.
- When done, `bash <this skill's base directory>/../grill/changes.sh archive constitution-<mode>` moves the folder to `<root>/docs/changes/archive/YYYY-MM-DD-constitution-<mode>/`.
- **In plan mode** you can write only the plan-mode file. Put the proposal, the mapping and the D-entry there as sections. After the user approves, write them out before anything else.

## 0. Mode

An explicit `adopt` or `amend <change>` argument wins. Otherwise:

- No `AGENTS.md` and no `CLAUDE.md` with rules: **new**.
- `AGENTS.md` without a `## Constitution (v` line, or a `CLAUDE.md` with rules and no `AGENTS.md`: **adopt**. Read the rules from wherever they are.
- A constitution is present: print its version line and the principle count (`grep -cE '^- \*\*C-[0-9]{2,} (MUST|SHOULD)\*\*' AGENTS.md`), then offer **amend** and ask what to change.

## New

1. **Explore.** One `Explore` agent (thoroughness "medium"): the stack (`pyproject.toml`/`uv.lock`, `package.json`, `Cargo.toml`, `Makefile`, ...), the test/lint/build commands actually in use (CI files, README, scripts) quoted verbatim with their source path, and where things live.
2. **Interview**, in this order:
   - A one-line description of the project.
   - The commands: `AskUserQuestion`, the detected commands as the recommended option.
   - One `AskUserQuestion` call per `###` group of `./PRINCIPLES.md`, with `multiSelect: true`: one option per entry, label = the entry's bold label (+ " (Recommended)" for recommended entries, which come first), description = its level and Text, shortened if needed.
   - Custom principles, in plain text: "any rule of your own?". Reword each into one imperative, checkable line and confirm it.
   - The git policy, only if no chosen principle names `git commit`: "Agents never commit; post a commit block (Recommended)" / "Agents commit after showing the message".
   - Theory first, only if chosen: ask in plain text for the papers directory and the to-download file, default `papers/` and `papers/TO_DOWNLOAD.md`.
3. **Draft.** Number the principles C-01... in group order, custom ones last. Give each the library's Check, adapted to the project's runner and paths, when it has one. Fill Commands and Conventions. Write the draft to `<root>/docs/changes/constitution-new/proposal/AGENTS.md` (and `proposal/CLAUDE.md`), print it in chat, keep it within 80 lines, and ask for approval.
4. **Write.** On approval, copy into place:
   - `AGENTS.md` with `## Constitution (v1.0, amended <today>)`.
   - `CLAUDE.md` only if it is missing (from the template) or does not import `@AGENTS.md` (then add `@AGENTS.md` as its first line and keep the rest).
   - `docs/DECISIONS.md` from the layout of `../definitions/DECISIONS-FORMAT.md` if absent, with the entry `D-NN: Adopt constitution v1.0 (<today>)`, `Status: accepted`, `Refs: AGENTS.md` and 1-3 sentences on why these principles. NN is 01 in a new file, otherwise the ID printed by `bash ../definitions/ids.sh take D 1 constitution-adopt`.
   - Archive the folder as in Adopt step 6.

## Adopt

1. Read `AGENTS.md` and `CLAUDE.md` in full.
2. Classify every sentence:
   - Rule: a C-NN principle. "Never/always/must" is MUST, other rules are SHOULD; confirm each with the user.
   - An existing definition of "trivial": the trivial principle (see CONSTITUTION-FORMAT, Principles principia parses).
   - Command: Commands. Description: Conventions. Claude-specific: `CLAUDE.md`.
   - What the system does: it stays where it is; note it as "spec: for /definitions adopt".
   - Rationale or history: a D-entry candidate.
3. Write `docs/changes/constitution-adopt/mapping.md`, a table `| Source file:line | Text | Destination |`. Destination is one of `AGENTS.md C-NN`, `AGENTS.md Commands`, `AGENTS.md Conventions`, `CLAUDE.md`, `README.md`, `docs/DECISIONS.md D-NN`, `spec: for /definitions adopt`, `dropped (user said yes)`. Every sentence of the source files has a row. Nothing is dropped without a yes. Write the proposal files beside it.
4. Show `git diff --no-index AGENTS.md docs/changes/constitution-adopt/proposal/AGENTS.md`, the same for `CLAUDE.md`, and the mapping rows that are not 1:1.
5. If the proposal is over 80 lines, propose moves to the README or the spec, never deletions.
6. On approval, copy the proposal files into place, write the adoption D-entry (as in New step 4), then `bash <this skill's base directory>/../grill/changes.sh archive constitution-adopt`.

## Amend

1. The change comes from the argument after `amend`; ask if it is empty. Read `AGENTS.md` and `docs/DECISIONS.md`. Draft the change and compute the bump per CONSTITUTION-FORMAT: MAJOR when a principle is removed or redefined, MINOR when one is added or reworded. A new principle takes the C-ID printed by `bash ../definitions/ids.sh take C 1 constitution-amend`; never reuse one.
2. Write the proposal to `docs/changes/constitution-amend/proposal/AGENTS.md` and show `git diff --no-index AGENTS.md docs/changes/constitution-amend/proposal/AGENTS.md`.
3. Write the D-entry: `Status: amends C-NN (vA → vB)`, and say why.
4. Find open plans with `grep -H '^constitution:' docs/changes/*/plan.md 2>/dev/null`. List those whose version is older than the new one: their Constitution check must be re-run before they are implemented.
5. On approval, copy into place with the new version and today's date in the version line, append the D-entry, and archive the folder as in Adopt step 6.

## Done

Commit per the git principle of the constitution just written (CONSTITUTION-FORMAT, Principles principia parses). Paths: `AGENTS.md`, `CLAUDE.md` (if changed), `docs/DECISIONS.md` and the archived folder. Message: `docs(constitution): adopt v1.0` or `docs(constitution): amend to vX.Y (C-NN)`.

Then say the next step in one line: `/definitions` for a project with no spec and little code, `/definitions adopt` for one with code or an old spec. After an amend, name the open plans to re-check.

## Anti-patterns

- Asking several questions at once (one `AskUserQuestion` per group is the exception).
- Losing content in adopt: a sentence with no row in `mapping.md`, or dropped without a yes.
- Uncheckable principles: vague wishes instead of one imperative line.
- History in the constitution: it goes to D-entries.
- A Check that writes or uses the network.
- Copying the whole library instead of choosing.
- A constitution over 80 lines.
