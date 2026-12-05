---
status: done
slug: in-words
created: 2026-11-22
lane: feature
mode: classic
extras: []
---

# Plan: A plain-language In-words layer for theory docs

## Context

Theory docs give every equation a source and a check, but a user without the maths background cannot tell what an equation does, why it is there or how to read its result. Today they find out by asking in chat, one equation at a time. The grill interview also asks for thresholds, rates and tolerance bands without explaining them. This change adds a `**In words**:` paragraph under every display equation (rule in THEORY-FORMAT.md, written in THEORY.md step 5, required before approval). It adds a short per-equation explanation to step 6 (Present) and the long form on request, and an "explain a quantity before asking" rule to the `/grill` and `/specify` interviews. A new checker, `skills/verify/check-in-words.sh`, lets `/verify` grade a missing paragraph MEDIUM in Draft docs and LOW in Approved ones.

## Review

### Assumptions

- A1: State of the art not surveyed (Web research unchecked): this leaves untested the assumption that a fixed three-part paragraph (does / why / how to read) is a good shape for plain-language maths explanations. Tasks: none.
- A2 [high]: an Approved doc missing paragraphs is fixed with a new request phrase, `/grill explain docs/theory/<topic>.md`, handled in the TRIVIAL lane by a new THEORY.md section "Explaining an Approved doc", and `/verify`'s Next suggests that phrase. The reason is that it gives the LOW finding a command to type, the way `/grill approve` serves Draft docs. Tasks: T4, T5, T6, T7. Instead: no new phrase; Next says "ask `/grill` to add the In-words paragraphs to `docs/theory/<topic>.md`" in free text.
- A3: the long-form explanation lives once, in a new THEORY.md section `## Explaining an equation`, and the interview rule in grill SKILL.md and the THEORY.md Present step point to it, because one definition avoids drift. Tasks: T4, T5. Instead: repeat the six-part list in each place.
- A4: the checker ignores fenced code blocks and treats all `\tag{}`s in one `$$` block as sharing one paragraph, because a block is one display. Tasks: T1, T2. Instead: one paragraph per tag.
- A5: version bump 0.13.0 → 0.14.0 in both manifests; wiki pages `commands.md`, `pipelines.md` and `concepts.md` updated; README row for `/verify` gets "In-words paragraphs". Tasks: T7. Instead: no docs edits.

### Files touched

- `skills/verify/`: `check-in-words.sh` (new), `SKILL.md`, `REPORT-FORMAT.md`. The checker, and how V8 reads and grades its output.
- `tests/`: `in-words-check.test.sh` (new), `fixtures/in-words/*.md` (new, 7 files). Automated cases for S6.
- `skills/grill/`: `THEORY-FORMAT.md`, `THEORY.md`, `SKILL.md`. The rule, the drafting and presenting steps, the interview rule, the explain route (A2).
- `skills/specify/`: `SKILL.md`. One clause for the interview rule.
- `docs/wiki/`: `commands.md`, `pipelines.md`, `concepts.md` (A5).
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`: the `/verify` row and the version (A5).

### Risks

- The checker's notion of a math block may differ from what real docs contain (`$$` mid-line, `\begin{aligned}` blocks, indented `$$`). Mitigation: fixtures cover multi-line, one-line and adjacent blocks; a `$$` line is matched after trimming leading spaces.
- Agents may put numbers from outside the Check into the paragraph, since no tool checks that. Mitigation: the rule is stated in THEORY-FORMAT Rules and in step 5, and the user's yes in step 7 is the check (out of scope to automate).
- Riskiest task: T2 Implement check-in-words.sh, because the placement rules (glued, after Source, no blank line before Source) interact with multi-line paragraphs and tables.

## User stories

### S1: The format requires an In-words paragraph under every equation

Given `skills/grill/THEORY-FORMAT.md`, when an agent reads it to write a theory doc, then the template shows, under each display equation, a blank line, a `**In words**:` paragraph of 2-4 sentences (what the equation does to the data, why it is there, how to read its result with a number from its own Check or Source), a blank line, and then the `Source:` or `**Derived here**` line; the Rules say a value -> meaning table may follow the marker instead of prose, that the paragraph states no new claim and is never cited, that it is written in the doc's language (the project's documentation language rule), and that an edit adding or fixing only In-words paragraphs keeps an Approved doc Approved (user's yes in chat, commit `docs(theory): explain <topic>` on its own).
Validation: manual: read the THEORY-FORMAT.md diff and check each clause above is present, and that the citation form `docs/theory/<topic>.md eq. (n)` is unchanged.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | `grep -c '^\*\*In words\*\*:' skills/grill/THEORY-FORMAT.md` | at least 2 (one per template equation) | user: every equation has one | exact |
| S1.2 | `grep -cF 'docs/theory/<topic>.md eq. (n)' skills/grill/THEORY-FORMAT.md` | same count as before the change | user: citation form unchanged | exact |
| S1.3 | `bash skills/verify/check-in-words.sh` on a doc made of the template's `## Equations` section | exit 0, no output | property: the template obeys its own rule | exact |

### S2: Drafting writes the paragraph with the equation, and approval waits for it

Given a project with the theory principle, when `/grill` runs THEORY.md step 5 (Write the draft), then every `\tag{n}` it writes has its In-words paragraph in the same edit; and step 8 (Approve) runs `check-in-words.sh` on the doc and does not set `Approved` until it exits 0.
Validation: manual: in a scratch project with the theory principle, run `/grill` on a change that adds one computed quantity; check the draft has a paragraph per equation whose numbers all appear in that equation's Check or Source, and that approving a doc with one paragraph deleted is refused.

### S3: Present explains each equation, short by default, long on request

Given a drafted theory doc, when `/grill` runs step 6 (Present), then the chat message has, in this order: the doc path, the papers with DOI, local path and the equations each backs, one short explanation per equation (3-5 sentences, in the user's language: what it does, why it is there, how to read its result; real numbers first, any illustrative number marked as such), the papers still to download, and the open Choices; and when the user asks to explain one equation, the reply follows the long form: where the inputs come from, what goes wrong without the equation, how to measure it on the data, a value -> meaning table, a one-line summary, and a keep/drop decision with a recommendation when one applies.
Validation: manual: in the scratch project of S2, check the step-6 message order and length, then ask "explain eq. (n)" and check the long form.

### S4: Reviewing a Draft doc fills the missing paragraphs

Given a `Draft` theory doc with an equation lacking its paragraph, when the user runs `/grill approve docs/theory/<topic>.md`, then the "Fill the gaps" step writes the missing In-words paragraphs (numbers from the Check or Source only), and the doc is not approved while `check-in-words.sh` reports anything for it.
Validation: manual: in the scratch project, delete one paragraph, set the doc to Draft, run `/grill approve` on it, and check the paragraph is restored before approval.

### S5: Interview questions on a technical quantity explain it first

Given a `/grill` or `/specify` interview whose next question rests on a technical quantity (a threshold, a false-alarm rate, a tolerance band, a statistic), when the agent asks it, then it first says in 2-4 sentences or a small table what the quantity is, why it is needed, and one numerical example (real values from the code or doc first, any illustrative one marked "for example"), then asks the question with its recommendation; on "explain", it gives the long form of S3.
Validation: manual: start `/grill` on a change involving a detection threshold and check the first question about it.

### S6: The checker finds missing and misplaced paragraphs

Given a theory doc, when `bash skills/verify/check-in-words.sh <doc>` runs, then it prints one `<file>:<line>: missing eq. (n)` or `<file>:<line>: misplaced eq. (n): <reason>` line per problem (line = the line of `\tag{n}`) and exits 1, or prints nothing and exits 0; exit 2 for a missing file or no argument.
Validation: automated `bash tests/in-words-check.test.sh`

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | fixture: two equations, one prose paragraph, one marker followed by a table, blank lines right | exit 0, no output | analytic: built to the rule | exact |
| S6.2 | fixture: eq. (2) has no paragraph before the next equation | exit 1, `missing eq. (2)` | analytic | exact |
| S6.3 | fixture: `**In words**:` on the line right after the closing `$$` | exit 1, `misplaced eq. (1)` | analytic | exact |
| S6.4 | fixture: the paragraph sits after the `Source:` line | exit 1, `misplaced eq. (1)` | analytic | exact |
| S6.5 | fixture: eq. (1) followed directly by eq. (2), one paragraph after (2) | exit 1, `missing eq. (1)`, nothing for (2) | analytic | exact |
| S6.6 | fixture: one-line block `$$ a = b \tag{1} $$` with a correct paragraph | exit 0, no output | analytic | exact |
| S6.7 | fixture: no `\tag{` at all | exit 0, no output | analytic | exact |
| S6.8 | no argument; a path that does not exist | exit 2 | analytic | exact |

### S7: /verify grades the findings by doc status

Given an SDD project with an `Approved` theory doc missing paragraphs and a `Draft` doc missing one and having one misplaced, when the user runs `/verify`, then the report has one LOW finding (V8) for the Approved doc listing its equation numbers, one MEDIUM finding for the Draft doc's missing paragraph, one LOW finding for the misplaced one, and Next suggests `/grill approve` for the Draft doc and the `docs(theory): explain <topic>` route for the Approved one.
Validation: manual: run `/verify` in a scratch SDD project with those two docs and read the Findings table.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Which equations need the paragraph | Every `\tag{n}` | Principia has no notion of which equations a project's help shows; only "every" can be checked with one tool | interview |
| 2 | `/verify` severity | Missing in Draft: MEDIUM; missing in Approved: LOW; one finding per doc | `/verify` has no error/warning scale; a missing explanation does not make code wrong; an Approved doc lacking it predates the rule | interview |
| 3 | Adding paragraphs to an Approved doc | Stays Approved if the diff adds or moves only In-words paragraphs, the user says yes in chat, and it is committed alone as `docs(theory): explain <topic>` | Re-approval would turn every citing function HIGH for text that states no new claim | interview |
| 4 | Numbers in chat vs doc | Doc: only numbers from the Check or Source. Chat (step 6, interview): illustrative numbers allowed, marked "for example", after the real ones | The failure case rarely has a real number, and an illustration is what makes it clear | interview |
| 5 | Step 6 order | path → papers → per-equation explanation → papers to download → Choices | Choices are decisions about the equations; understand first, decide after | interview |
| 6 | Explanation length | Short (3-5 sentences) by default; the long form only when the user asks | A ten-equation doc in long form would bury the Choices | interview |
| 7 | Interview rule | Same two levels; in `/grill` step 2 and one clause in `/specify`; not `/constitution` | `/specify` R-lines carry thresholds and tolerances; `/constitution` asks about working rules | interview |
| 8 | Where the check lives | A standalone script with fixtures and a shell test (`check-board.sh` pattern) | It is the one piece of code in the change; fixtures fix the edge cases | interview |
| 9 | Placement | The script also reports `misplaced` (glued to `$$`, after Source, no blank line before Source): LOW | Some renderers hide a line glued to a math block | interview |

## Out of scope

- `/specify adopt` writing In-words paragraphs, because its Draft docs carry unverified maths; `/verify` flags them MEDIUM and `/grill approve` fills them.
- An interview rule in `/constitution`, because it asks about working rules, not quantities.
- An automatic check that a paragraph's numbers appear in the Check, because matching numbers across prose formats (0.05 vs 5 %) is fragile; the user's yes enforces it.
- Migrating existing docs, because Approved ones get a LOW finding and are explained when convenient (Decision 3).

## Tolerances

None: no test asserts a computed number.

## Conventions

- Repo root: the repository root (written `<P>` below).
- All files are English. Prose style: short sentences, plain words, no em dashes, no marketing tone; match the surrounding file's voice (imperative instructions in skill files).
- Bash scripts: `#!/usr/bin/env bash`, `set -u`, POSIX `awk` (must run on mawk and gawk; no `gensub`, no `match(s, re, arr)`), no python, read-only.
- Commands: `claude plugin validate <P>` (manifests and skills), `bash <P>/tests/in-words-check.test.sh`, `bash <P>/tests/backlog-check.test.sh`, `claude plugin test <P>` (the TS tests).
- The equation citation form `docs/theory/<topic>.md eq. (n)` must not change anywhere.
- Executors never commit, stage or run git write commands.

## Tasks

### T1: Write the in-words checker fixtures, test and stub (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `<P>/tests/in-words-check.test.sh` (create)
  - `<P>/tests/fixtures/in-words/iw-01-complete.md` (create)
  - `<P>/tests/fixtures/in-words/iw-02-missing.md` (create)
  - `<P>/tests/fixtures/in-words/iw-03-glued.md` (create)
  - `<P>/tests/fixtures/in-words/iw-04-after-source.md` (create)
  - `<P>/tests/fixtures/in-words/iw-05-adjacent.md` (create)
  - `<P>/tests/fixtures/in-words/iw-06-one-line.md` (create)
  - `<P>/tests/fixtures/in-words/iw-07-no-equations.md` (create)
  - `<P>/skills/verify/check-in-words.sh` (create, stub)
  - `<P>/tests/backlog-check.test.sh` (read: the pattern to copy)
- **Instructions**:
  1. Create the stub `<P>/skills/verify/check-in-words.sh`, exactly:
     ```bash
     #!/usr/bin/env bash
     # Checks that every display equation (\tag{n}) of a theory doc has its **In words**: paragraph
     # (skills/grill/THEORY-FORMAT.md, Rules).
     # Usage: check-in-words.sh <doc>...
     # Exit 0: all present and placed. Exit 1: one "<file>:<line>: missing eq. (n)" or
     # "<file>:<line>: misplaced eq. (n): <reason>" line per problem, <line> being the line of \tag{n}.
     # Exit 2: no argument or a missing file.
     echo "check-in-words: not implemented" >&2
     exit 3
     ```
     and `chmod +x` it.
  2. Write the 7 fixtures. Each is a small theory-doc excerpt starting with `# Fixture` and `Status: Draft`, then `## Equations`. A "correct paragraph" means: closing `$$` line, one blank line, a line starting `**In words**:` (prose may continue on following lines), one blank line, then a `Source: [1], eq. 3, p. 2.` line. Content per fixture:
     - `iw-01-complete.md`: eq. (1) multi-line block (`$$`, `x = y \tag{1}`, `$$`) with a correct one-line prose paragraph; eq. (2) multi-line block with a correct paragraph whose marker line is `**In words**: read the result from this table.` followed directly (next lines) by a 3-line table `| Value | Meaning |`, `|---|---|`, `| about 1 | noise only |`, then a blank line, then `**Derived here** from (1). Check: 1 + 1 = 2.`. End with `## Assumptions` and one line.
     - `iw-02-missing.md`: eq. (1) correct; eq. (2) block followed by a blank line and `Source: [1], eq. 4, p. 2.` with no marker, then `## Assumptions`.
     - `iw-03-glued.md`: eq. (1) block whose closing `$$` is followed immediately (no blank line) by `**In words**: ...`, then blank, then Source.
     - `iw-04-after-source.md`: eq. (1) block, blank, `Source: ...`, blank, `**In words**: ...`.
     - `iw-05-adjacent.md`: eq. (1) block, blank, eq. (2) block, blank, correct paragraph, blank, Source.
     - `iw-06-one-line.md`: the single line `$$ a = b \tag{1} $$`, blank, correct paragraph, blank, Source.
     - `iw-07-no-equations.md`: headings and prose only, no `$$` and no `\tag{`.
  3. Write `<P>/tests/in-words-check.test.sh` modelled on `<P>/tests/backlog-check.test.sh` (same `ok`/`bad`/`run_check` helpers, `ROOT` from `dirname "$0"`, `CHECK="$ROOT/skills/verify/check-in-words.sh"`, `FIX="$ROOT/tests/fixtures/in-words"`, final `"$pass pass, $fail fail"` line and exit 1 on any failure). Header comment: `# S6: check-in-words.sh finds missing and misplaced In-words paragraphs.` Cases, verbatim from the plan:
     | Case | Input | Expected |
     | --- | --- | --- |
     | S6.1 | `iw-01-complete.md` | exit 0, no output |
     | S6.2 | `iw-02-missing.md` | exit 1, stdout contains `missing eq. (2)` |
     | S6.3 | `iw-03-glued.md` | exit 1, stdout contains `misplaced eq. (1)` |
     | S6.4 | `iw-04-after-source.md` | exit 1, stdout contains `misplaced eq. (1)` |
     | S6.5 | `iw-05-adjacent.md` | exit 1, stdout contains `missing eq. (1)` and does not contain `eq. (2)` |
     | S6.6 | `iw-06-one-line.md` | exit 0, no output |
     | S6.7 | `iw-07-no-equations.md` | exit 0, no output |
     | S6.8 | no argument; and the path `$FIX/does-not-exist.md` | exit 2 in both (two checks under one case id, both must hold) |
     Also assert, in S6.2 to S6.5, that each stdout line matches `^.*iw-0[0-9]-[a-z-]*\.md:[0-9]+: (missing|misplaced) eq\. \([0-9]+\)`.
- **Acceptance criteria**:
  - [ ] The 7 fixtures exist with the content above.
  - [ ] Running the test with the stub fails every case on its assertion (exit 3 is not the expected code), and the script reaches its summary line `0 pass, 8 fail`.
- **Verify**: `bash <P>/tests/in-words-check.test.sh; echo "exit $?"` → 8 `FAIL S6.n` lines, `0 pass, 8 fail`, `exit 1`. This is the red; no syntax error from bash.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the checker beyond the stub.
  - Change `<P>/tests/backlog-check.test.sh`.

### T2: Implement check-in-words.sh

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `<P>/skills/verify/check-in-words.sh` (modify: replace the stub body, keep the header comment)
  - `<P>/skills/ideas/check-board.sh` (read: style to follow)
  - `<P>/tests/in-words-check.test.sh` and `<P>/tests/fixtures/in-words/*.md` (read only)
- **Instructions**:
  1. Arguments: one or more doc paths. No argument: print `usage: check-in-words.sh <doc>...` to stderr, exit 2. Any path not a file: print `check-in-words: no such file: <path>` to stderr, exit 2 (before checking anything).
  2. One `awk` program over all files (reset state on `FNR == 1`). Rules:
     - Lines starting with three backticks or `~~~` (after optional spaces) toggle a fenced-code state; inside a fence nothing counts.
     - A math block opens on a line whose content, after leading spaces, starts with `$$`. If that same line contains a second `$$`, the block opens and closes on that line. Otherwise it closes at the next line containing `$$`.
     - Record every `\tag{N}` inside the block with its line number (several tags in one block share one paragraph).
     - After a block closes, its **region** runs until the next math-block opening line, the next line starting with `#`, or the end of the file. In the region track: `glued` = the first region line is non-empty and starts with `**In words**:`; `marker` = some region line starts with `**In words**:`; `after` = a line starting `Source:` or `**Derived here**` came before the first marker line; `noblank` = the marker was seen, then a line starting `Source:` or `**Derived here**` whose previous line is not empty.
     - When the region ends, for each recorded tag print, in order: no marker → `FILE:LINE: missing eq. (N)`; else glued → `FILE:LINE: misplaced eq. (N): no blank line after $$`; else after → `FILE:LINE: misplaced eq. (N): after the Source line`; else noblank → `FILE:LINE: misplaced eq. (N): no blank line before the Source line`. `LINE` is the tag's line, `FILE` the path as given.
     - A block with no `\tag{` produces nothing.
  3. Exit 1 if anything was printed, else 0. No output on success.
- **Acceptance criteria**:
  - [ ] All 8 cases of `<P>/tests/in-words-check.test.sh` pass.
  - [ ] Works with both `mawk` and `gawk` when available (`awk` resolved by PATH; no gawk-only functions).
- **Verify**: `bash <P>/tests/in-words-check.test.sh` → `8 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `<P>/tests/in-words-check.test.sh` or any file in `<P>/tests/fixtures/in-words/`, with any tool, Bash included.
  - Use python or write any file.

### T3: Add the In-words rule to THEORY-FORMAT.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `<P>/skills/grill/THEORY-FORMAT.md` (modify)
- **Instructions**:
  1. In the template's `## Equations` section, after the closing `$$` of eq. (1), insert a blank line, then:
     `**In words**: *What the equation does to the data, as an operation ("multiply each channel by the conjugate of the other and sum over pulses"), why it is there (what it solves, or what would go wrong without it), and how to read its result, with numbers from this equation's Check or Source ("about <value> for noise, close to <value> for one common signal"). 2-4 sentences.*`
     then a blank line, then the existing `Source: ...` line.
  2. After the closing `$$` of eq. (2), insert a blank line, then:
     ```
     **In words**: *<what it does and why>. Read the result from this table, whose values come from the Check:*

     | Value | Meaning |
     |---|---|
     | *<value>* | *<what it means>* |
     ```
     then a blank line, then the existing `**Derived here** ...` line.
  3. In `## Rules`, change the line `- The first \`^Status:\` line is the status: ... Any revision sets it back to \`Draft\`.` so that its last sentence reads: `Any revision sets it back to \`Draft\`, except an edit that only adds In-words paragraphs or moves them into place: the doc stays Approved when the user has read the paragraphs in chat and said yes, and the edit is committed on its own as \`docs(theory): explain <topic>\`.`
  4. After the Rules line `- Number every display equation with \`\\tag{n}\`.`, add these lines:
     - `- Every display equation is followed by its \`**In words**:\` paragraph, with a blank line between the closing \`$$\` and the paragraph and another between the paragraph and the Source or **Derived here** line (some Markdown renderers hide a line glued to a math block). In 2-4 sentences it says what the equation does as an operation on the data, why it is there (what it solves, or what would go wrong without it), and how to read its result with a concrete number. When the result has a few qualitatively different cases, a short \`| Value | Meaning |\` table may follow the marker line instead of prose.`
     - `- The In-words paragraph states no new claim: every number in it appears in that equation's Check or Source. It never replaces the source or the derivation, and nothing cites it: citations stay in the form of Citing an equation. It is written in the doc's language, which follows the project's documentation language rule.`
     - `- \`../verify/check-in-words.sh <doc>\` lists every equation whose In-words paragraph is missing or misplaced. A doc is approved only when it exits 0.`
  5. In the first paragraph of the file, after "Its readers are the user, who opens the sources and approves the equations,", nothing changes; do not touch `## Citing an equation`.
- **Acceptance criteria**:
  - [ ] `grep -c '^\*\*In words\*\*:' <P>/skills/grill/THEORY-FORMAT.md` → 2.
  - [ ] `grep -cF 'docs/theory/<topic>.md eq. (n)' <P>/skills/grill/THEORY-FORMAT.md` → same as `git -C <P> show HEAD:skills/grill/THEORY-FORMAT.md | grep -cF 'docs/theory/<topic>.md eq. (n)'`.
  - [ ] `grep -c 'docs(theory): explain <topic>' <P>/skills/grill/THEORY-FORMAT.md` → 1.
- **Verify**: `cd <P> && grep -c '^\*\*In words\*\*:' skills/grill/THEORY-FORMAT.md && grep -c 'check-in-words.sh' skills/grill/THEORY-FORMAT.md && [ "$(grep -cF 'docs/theory/<topic>.md eq. (n)' skills/grill/THEORY-FORMAT.md)" = "$(git show HEAD:skills/grill/THEORY-FORMAT.md | grep -cF 'docs/theory/<topic>.md eq. (n)')" ] && echo same` → `2`, `1`, `same`.
- **Don't**:
  - Edit files not listed under Files.
  - Change the citation form, the `\tag` numbers or any other Rules line.

### T4: Write, present, explain and approve In-words paragraphs in THEORY.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `<P>/skills/grill/THEORY.md` (modify)
- **Instructions**:
  1. Step 5 (**Write the draft.**): after "Follow each equation with its source or with **Derived here** and its check, run through the Wolfram MCP or the runner, with the result.", add: `Between the equation and its source or derivation, write its **In words** paragraph in the same edit (\`./THEORY-FORMAT.md\`, Rules), with numbers taken only from that equation's Check or Source.` Change its Done-when to: `Done when no section is empty, every equation has a source or a derivation, and every equation has its In-words paragraph.`
  2. Replace Step 6 (**Present.**) with: `6. **Present.** In chat, in the user's language and in this order: the doc's path; each paper with its DOI link, local path and the equations it backs; each equation explained in 3-5 sentences (what it does to the data, why it is there, how to read its result: the real numbers from its Check first, then any illustrative number, marked as such: "for example 0.30"); the papers still to download; and the open Choices. Give the long form of Explaining an equation only when the user asks. Done when the message is sent.`
  3. Step 8 (**Approve.**): begin it with: `Run \`bash <this skill's base directory>/../verify/check-in-words.sh docs/theory/<topic>.md\`; while it prints anything, the doc is not ready: fix the paragraphs and run it again.` Then the existing text from "Set the status line".
  4. Reviewing a Draft doc, step 3 (**Fill the gaps.**): change "empty sections, units and code names in Notation, a check for each **Derived here**" to "empty sections, units and code names in Notation, a check for each **Derived here**, and the In-words paragraphs that \`check-in-words.sh\` (Step 8) reports missing or misplaced". Change its Done-when to also require "and every equation has its In-words paragraph".
  5. Add a new section after `## Reviewing a Draft doc` and before `## Plan mode`:
     ```
     ## Explaining an Approved doc

     For an `Approved` doc that `check-in-words.sh` (Step 8) flags, typically a LOW finding of `/verify` (V8) on a doc approved before In-words paragraphs were required: `/grill explain docs/theory/<topic>.md`. It takes the TRIVIAL lane.

     1. Write only the missing paragraphs, or move the misplaced ones, as in Step 5. Change no equation, Source, Check, Notation or other line.
     2. Show the new paragraphs in chat, in the user's language, and wait for a yes.
     3. Run `check-in-words.sh` on the doc until it exits 0. The status line stays as it is (`./THEORY-FORMAT.md`, Rules).
     4. Commit the doc on its own as `docs(theory): explain <topic>`, per the git principle. Done when the commit block is posted (or the commit exists).

     ## Explaining an equation

     When the user asks to explain an equation or a quantity, in a theory doc or in the interview, answer in the user's language in this order:

     1. Where its inputs come from (data, a simulation, a paper).
     2. What goes wrong without it, as a concrete scenario on the user's data.
     3. How to measure or compute it on the data, as operations ("take the last range bins, count the cells the mask marks").
     4. A `| What you see | What it means |` table with the expected value and band from the doc first, then the failure cases; an illustrative number is marked as such.
     5. A one-line summary.
     6. When the equation or the quantity could be dropped, the keep or drop decision with your recommendation and a one-line reason.

     Every number from the doc is quoted as the doc states it. An illustrative number never appears in the doc.
     ```
- **Acceptance criteria**:
  - [ ] `grep -c 'In-words paragraph' <P>/skills/grill/THEORY.md` → at least 3.
  - [ ] `grep -c '^## Explaining an Approved doc$' <P>/skills/grill/THEORY.md` → 1 and `grep -c '^## Explaining an equation$'` → 1.
  - [ ] `grep -c 'check-in-words.sh' <P>/skills/grill/THEORY.md` → at least 3.
  - [ ] Step numbers 1-8 and Reviewing steps 1-7 keep their numbers.
- **Verify**: `cd <P> && grep -nE '^## |^[0-9]+\. \*\*' skills/grill/THEORY.md` → headings in order When it applies, Where things come from, Steps (1-8), Reviewing a Draft doc (1-7), Explaining an Approved doc (1-4), Explaining an equation (1-6 as plain list), Plan mode, Following the theory.
- **Don't**:
  - Edit files not listed under Files.
  - Change the citation form or the Following the theory / Drift text.

### T5: Add the explain-before-asking rule to /grill and /specify

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `<P>/skills/grill/SKILL.md` (modify)
  - `<P>/skills/specify/SKILL.md` (modify)
- **Instructions**:
  1. In `<P>/skills/grill/SKILL.md`, step 2, insert this paragraph right after the paragraph that starts `**Facts are yours to find; decisions are the user's.**` (a blank line before and after):
     `**Explain a quantity before asking about it.** When a question rests on a technical quantity (a threshold, a false-alarm rate, a tolerance band, a statistic), first say in 2-4 sentences or a small table what it is, why it is needed, and one numerical example: real values from the code or the docs first, an illustrative one marked "for example". Then ask, with your recommendation. When the user asks for more, give the long form of [THEORY.md](./THEORY.md) (Explaining an equation).`
  2. In the same file, step 0, right after the bullet that starts `- **Draft theory doc.**`, insert this bullet:
     `- **Approved theory doc to explain.** A request to add the missing In-words paragraphs to an \`Approved\` theory doc (\`/grill explain docs/theory/<topic>.md\`, usually after a LOW \`/verify\` finding) takes the TRIVIAL lane: follow [THEORY.md](./THEORY.md) (Explaining an Approved doc).`
  3. In `<P>/skills/specify/SKILL.md`, at the end of the line that starts `Interview as \`/grill\` does:` (line 33), append: ` Before a question that rests on a technical quantity, explain it first, as \`/grill\` does ([SKILL.md](../grill/SKILL.md), step 2).`
- **Acceptance criteria**:
  - [ ] `grep -c 'Explain a quantity before asking about it' <P>/skills/grill/SKILL.md` → 1.
  - [ ] `grep -c 'Approved theory doc to explain' <P>/skills/grill/SKILL.md` → 1.
  - [ ] `grep -c 'explain it first, as `/grill` does' <P>/skills/specify/SKILL.md` → 1.
- **Verify**: `cd <P> && grep -c 'Explain a quantity before asking about it' skills/grill/SKILL.md && grep -c 'Approved theory doc to explain' skills/grill/SKILL.md && grep -c 'explain it first, as `/grill` does' skills/specify/SKILL.md` → `1`, `1`, `1`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword any existing line.

### T6: Run and grade the checker in /verify

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none (the script's interface is fixed below)
- **Files**:
  - `<P>/skills/verify/SKILL.md` (modify)
  - `<P>/skills/verify/REPORT-FORMAT.md` (modify)
- **Instructions**:
  1. The checker `<P>/skills/verify/check-in-words.sh <doc>...` prints `<file>:<line>: missing eq. (n)` or `<file>:<line>: misplaced eq. (n): <reason>` per problem, exit 0 clean, 1 with problems, 2 on usage. Do not change the main `bash <<'VERIFY'` script.
  2. In `<P>/skills/verify/SKILL.md`, right after the closing fence of the VERIFY script and before "How to read each section:", add: `Then, when \`docs/theory/\` has a \`.md\` file, run \`bash <this skill's base directory>/check-in-words.sh docs/theory/*.md\` from the git root as its own call: the In-words lines of V8.`
  3. In the V8 bullet of "How to read each section", append: `The In-words lines: a \`missing\` line in a doc whose status is \`Draft\` is MEDIUM; in an \`Approved\` doc it is LOW (the doc was approved before In-words paragraphs were required); a \`misplaced\` line is LOW. Report one finding per doc and kind, listing its equation numbers.`
  4. In the frontmatter `description`, change "theory citations" to "theory citations and In-words paragraphs".
  5. In `<P>/skills/verify/REPORT-FORMAT.md`, Severity table: in the MEDIUM row's Finding cell, after "an equation with no citing function or test;", add " an equation without its In-words paragraph in a Draft theory doc;"; in its Lane cell, append " A missing In-words paragraph: `/grill approve` of the doc." In the LOW row's Finding cell, append "; an equation without its In-words paragraph in an Approved theory doc; a misplaced In-words paragraph". Lane stays TRIVIAL.
  6. In the template's `## Theory` line, change "per equation the citing function and test" to "per equation the citing function and test, and whether it has its In-words paragraph".
  7. In the template's `## Next` line, after "`/grill approve docs/theory/<topic>.md` for each Draft doc that code cites (V8)", add ", or that lacks In-words paragraphs, `/grill explain docs/theory/<topic>.md` for each Approved doc with In-words findings (V8)".
- **Acceptance criteria**:
  - [ ] `grep -c 'check-in-words.sh' <P>/skills/verify/SKILL.md` → 1.
  - [ ] `grep -c 'In-words' <P>/skills/verify/REPORT-FORMAT.md` → at least 4.
  - [ ] `grep -c '/grill explain docs/theory/<topic>.md' <P>/skills/verify/REPORT-FORMAT.md` → 1.
  - [ ] The VERIFY heredoc is byte-identical: `git -C <P> diff skills/verify/SKILL.md | grep -E '^[-+]' | grep -vE '^(\+\+\+|---)' ` shows no line between `bash <<'VERIFY'` and `VERIFY`.
- **Verify**: `cd <P> && grep -c 'check-in-words.sh' skills/verify/SKILL.md && grep -c 'In-words' skills/verify/REPORT-FORMAT.md && claude plugin validate .` → `1`, a number ≥ 4, validation passes.
- **Don't**:
  - Edit files not listed under Files.
  - Change the VERIFY heredoc or any other severity.

### T7: Document the In-words layer and bump the version

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2, T3, T4, T5, T6
- **Files**:
  - `<P>/docs/wiki/commands.md` (modify)
  - `<P>/docs/wiki/pipelines.md` (modify)
  - `<P>/docs/wiki/concepts.md` (modify)
  - `<P>/README.md` (modify)
  - `<P>/.claude-plugin/plugin.json` (modify)
  - `<P>/.claude-plugin/marketplace.json` (modify)
  - `<P>/skills/grill/THEORY.md`, `<P>/skills/grill/THEORY-FORMAT.md`, `<P>/skills/verify/REPORT-FORMAT.md` (read: the source of truth)
- **Instructions**:
  1. `commands.md`, `### Theory module`: after "draft `docs/theory/<topic>.md`," mention that each equation gets a short **In words** paragraph (what it does, why, how to read the result, numbers from its check), and that "present" explains each equation in chat in a few sentences; "explain eq. (n)" gives the long form. In `### Approving a Draft theory doc` step 3 (**Fill:**), add "missing In-words paragraphs". Add a short subsection `### Explaining an Approved theory doc` after it: `/grill explain docs/theory/<topic>.md` adds only the missing paragraphs, shows them, and commits `docs(theory): explain <topic>`; the status stays Approved. In the V8 row of the `/verify` check table, append "; with `check-in-words.sh`, equations missing or misplacing their In-words paragraph".
  2. `pipelines.md`: in the theory-module walkthrough line that starts "drafts `docs/theory/os-cfar.md`:", add "an **In words** paragraph under each equation" to the list. In section `## 16. Approving a Draft theory doc` step 2, add "including the missing In-words paragraphs".
  3. `concepts.md`, `## /verify severities` table: MEDIUM examples add "an equation without its In-words paragraph in a Draft theory doc"; LOW examples add "an equation without its In-words paragraph in an Approved theory doc; a misplaced In-words paragraph".
  4. `README.md`, the `/verify` row: change "theory citations" to "theory citations and In-words paragraphs".
  5. Both manifests: `"version": "0.13.0"` → `"version": "0.14.0"` (in `marketplace.json`, `plugins[0].version`). Descriptions unchanged.
- **Acceptance criteria**:
  - [ ] `grep -c 'In words\|In-words' <P>/docs/wiki/commands.md` → at least 3; same grep on `pipelines.md` → at least 2, `concepts.md` → at least 2.
  - [ ] `grep -c '"version": "0.14.0"' <P>/.claude-plugin/plugin.json <P>/.claude-plugin/marketplace.json` → 1 each.
- **Verify**: `cd <P> && claude plugin validate . && grep -h '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → validation passes; two `"version": "0.14.0"` lines.
- **Don't**:
  - Edit files not listed under Files.
  - Describe behaviour that the skill files do not state.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T3, T4, T5, T6 | Re-run each Verify; T1's red is valid (8 `FAIL` on assertions, `0 pass, 8 fail`, no bash error) and recorded in `red.md` with sha256 of `tests/in-words-check.test.sh` and the 7 fixtures |
| 2 | T2 | `bash tests/in-words-check.test.sh` → `8 pass, 0 fail`; `red.md` hashes still match |
| 3 | T7 | `claude plugin validate .` passes; version lines read 0.14.0 |

## Final verification

- `bash tests/in-words-check.test.sh` → `8 pass, 0 fail`, exit 0.
- `bash tests/backlog-check.test.sh` → exit 0.
- `claude plugin validate . && claude plugin test .` → both pass.
- S1.3: `awk '/^## Equations/{f=1;next} /^## /{f=0} f' skills/grill/THEORY-FORMAT.md > /tmp/in-words-template.md && bash skills/verify/check-in-words.sh /tmp/in-words-template.md; echo "exit $?"` → no output, `exit 0`.
- S1.1 and S1.2: the T3 Verify command → `2`, `1`, `same`.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [x] S1: read the THEORY-FORMAT.md diff: template paragraphs with blank lines, table allowed, no new claim, not cited, doc language, the Approved exception. (user ok, accepted without a run; revert the commit if it fails in use)
  - [x] S2: scratch project with the theory principle: the draft has a paragraph per equation with numbers from its Check or Source; approval is refused while `check-in-words.sh` reports anything. (user ok, accepted without a run; revert the commit if it fails in use)
  - [x] S3: the step-6 message order (path, papers, explanations, to download, Choices) and length; "explain eq. (n)" gives the long form. (user ok, accepted without a run; revert the commit if it fails in use)
  - [x] S4: `/grill approve` on a Draft doc with one paragraph deleted restores it before approval. (user ok, accepted without a run; revert the commit if it fails in use)
  - [x] S5: a `/grill` question about a detection threshold explains the quantity first. (user ok, accepted without a run; revert the commit if it fails in use)
  - [x] S7: `/verify` in a scratch SDD project grades MEDIUM (Draft missing), LOW (Approved missing, misplaced), and Next names `/grill approve` and `/grill explain`. (user ok, accepted without a run; revert the commit if it fails in use)

## Closing

1. Re-run the commands of `## Final verification`; stop at the first failure.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/in-words/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist: the user answers ok on every line.
3. Set `status: done` in this file.
4. Post the block of `## Commit` for the user (classic mode, no AGENTS.md: the default commit block).

## Commit

```bash
git add skills/verify/check-in-words.sh skills/verify/SKILL.md skills/verify/REPORT-FORMAT.md \
  tests/in-words-check.test.sh tests/fixtures/in-words \
  skills/grill/THEORY-FORMAT.md skills/grill/THEORY.md skills/grill/SKILL.md skills/specify/SKILL.md \
  docs/wiki/commands.md docs/wiki/pipelines.md docs/wiki/concepts.md README.md \
  .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/in-words
git commit -F - <<'EOF'
feat(theory): a plain-language In-words paragraph under every equation (v0.14.0)

Every display equation of a theory doc now carries an In words
paragraph: what it does to the data, why it is there, and how to read
its result with numbers from its own check. /grill writes it with the
equation, explains each equation in chat when presenting the doc (long
form on request), and refuses approval while one is missing. The
/grill and /specify interviews explain a technical quantity before
asking about it.

skills/verify/check-in-words.sh finds missing and misplaced
paragraphs; /verify grades them MEDIUM in Draft docs and LOW in
Approved ones. /grill explain adds them to an Approved doc without
re-approval.
EOF
```
