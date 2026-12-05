# Theory first

The theory doc is the contract between the user and the code: the user reads the sources and approves the equations, and the implementation follows them exactly. One doc per topic, `docs/theory/<topic>.md`, in the format of `./THEORY-FORMAT.md`.

## When it applies

Both must hold:

- the project's AGENTS.md carries the theory principle (text starting `Theory first`, with `(papers: <dir>, to download: <file>)`);
- the change adds or changes a computed quantity: maths, an estimator, a display reduction, a technical claim in help text.

Pure UI, styling, tooling and refactors skip it in one line; the plan's `## Theory` reads `None: <why>`. Without a theory principle the module is off: say nothing.

The question is "Theory doc first (Recommended)" or "Skip". It rides in the same `AskUserQuestion` as the lane question (`./SDD.md`, Lanes), in both modes. On skip, the plan's `## Theory` reads `Skipped at the user's request`; the rest of this file does not apply, but every other rule holds (help text still gives its equations and a source for every claim).

A request to review or approve a doc that already exists as `Draft` does not ask this question: it follows Reviewing a Draft doc below.

## Where things come from

- **Papers directory and to-download file**: the theory principle (`papers:`, `to download:`).
- **Runner and commands**: the constitution's `## Commands`.
- **Symbolic checks**: the Wolfram MCP (`mcp__wolfram__WolframLanguageEvaluator`, `mcp__wolfram__WolframAlpha`), loaded with ToolSearch.
- **Numerical checks**: a short script run through the project's runner.
- **Papers**: look in the papers directory first, then the Consensus MCP (`mcp__claude_ai_Consensus__search`, `mcp__claude_ai_Consensus__get_full_text`, loaded with ToolSearch) and the web.
- **Doc format**: `./THEORY-FORMAT.md`. The doc lives at `docs/theory/<topic>.md`.

## Steps

1. **Ask.** Ask the question above. Done when the user has answered.
2. **Name the topic.** A kebab-case name for what is computed (`coherence-eigenvalues`). If `docs/theory/<topic>.md` exists, revise it and set its status back to `Draft`. Done when the path is fixed.
3. **Find the sources.** For each quantity, find the primary source that defines it (the paper or textbook that introduces the quantity or the estimator), and a source for each property used (bias, variance, distribution under the null). Read the full text of every source that backs an equation. Done when every equation you expect to write has a full-text source or is marked to be derived here.
4. **File the papers.** Save each new source as `<papers>/<FirstAuthor>_<Year>_<short-title>.pdf`. A paywalled or blocked one gets a row in the to-download file, in that file's own format and language; the user downloads it, and the doc stays `Draft` until the file is on disk. Done when every source backing an equation is on disk or listed in the to-download file.
5. **Write the draft.** Fill every section of the template. Follow each equation with its source or with **Derived here** and its check, run through the Wolfram MCP or the runner, with the result. Between the equation and its source or derivation, write its **In words** paragraph in the same edit (`./THEORY-FORMAT.md`, Rules), with numbers taken only from that equation's Check or Source. Define each symbol once, with its unit and the name the code uses. Put each modelling choice under Choices, with its options and your recommendation. Done when no section is empty, every equation has a source or a derivation, and every equation has its In-words paragraph.
6. **Present.** In chat, in the user's language and in this order: the doc's path; each paper with its DOI link, local path and the equations it backs; each equation explained in 3-5 sentences (what it does to the data, why it is there, how to read its result: the real numbers from its Check first, then any illustrative number, marked as such: "for example 0.30"); the papers still to download; and the open Choices. Give the long form of Explaining an equation only when the user asks. Done when the message is sent.
7. **Revise.** Re-read the file before each revision, since the user may have edited it. Answer every comment by editing the doc, and record the user's answer under each choice. Done when the user approves the doc and every source backing an equation is on disk.
8. **Approve.** Run `bash <this skill's base directory>/check-in-words.sh docs/theory/<topic>.md`; while it prints anything, the doc is not ready: fix the paragraphs and run it again. Set the status line to `Approved YYYY-MM-DD`. Commit the doc on its own, per the git principle of the constitution (see `../constitution/CONSTITUTION-FORMAT.md`, Principles principia parses), with the message `docs(theory): add <topic>` or `docs(theory): revise <topic>`, before the plan. Then grilling resumes: the plan's `## Theory` maps every equation to its requirement, function and test, and its `## Tolerances` fixes every rtol/atol and every seed and acceptance band before any code task runs. Done when the commit block is posted (or the commit exists, when the constitution lets agents commit).

## Reviewing a Draft doc

For a doc that exists with `Status: Draft`: typically one that `/specify adopt` moved from an old spec with `Source: to be found`. The request names it, by path or topic: `/grill approve docs/theory/<topic>.md`. With none named, list the Draft docs (`grep -l '^Status: Draft' docs/theory/*.md`) and ask which first. Several docs go one at a time, each with its own approval and commit.

It needs the theory principle for the paths. Without one, say so, offer `/constitution amend` to add it, and stop.

Keep every `\tag{n}` number: the spec and the code cite them. A wrong equation is corrected under its own number.

1. **Map the citations.** `git grep -nF 'docs/theory/<topic>.md eq. (' -- . ':!docs/theory' ':!docs/changes'` lists the R-lines, functions, tests and help text that cite each equation. For an equation no code cites, send one `Explore` agent to find the code that computes it. Done when every equation has its R-lines, functions and tests listed, or "none".
2. **Sources.** For each equation whose source is `to be found`, read only in abstract, or missing with no derivation, run Steps 3–4 (find, file). Done as in those steps.
3. **Fill the gaps.** Run Step 5 for what is missing only: empty sections, units and code names in Notation, a check for each **Derived here**, and the In-words paragraphs that `check-in-words.sh` (Step 8) reports missing or misplaced. Done when no section is empty, every equation has a source or a derivation, and every equation has its In-words paragraph.
4. **Compare with the code.** Read each function from step 1 against its equation and give a verdict: `matches`, `differs` (path:line and what differs), `no function` or `no test`. Done when every equation has a verdict.
5. **Present.** As in Step 6, plus the table of step 4. For each `differs`, ask which is right, one question at a time: the doc (the code is fixed in the follow-up) or the code (the equation is revised to match it, with a source or a derivation). Done when every `differs` has an answer.
6. **Approve.** Steps 7–8, with the commit message `docs(theory): approve <topic>`. Done as in Step 8.
7. **Follow-up.** If every equation `matches` and has a citing function and test, say so and end `/grill`. Otherwise the rest is a change: open the lane dialog of `./SDD.md` (Lanes) and continue `/grill` from there. Only missing docstring citations: TRIVIAL. Missing tests, or code fixed to match the approved doc: SMALL. The plan's `## Theory` maps every equation, and its tests come before the code (`./PLAN-FORMAT.md`, Tests first). Done when `/grill` ends or the lane is confirmed.

## Explaining an Approved doc

For an `Approved` doc that `check-in-words.sh` (Step 8) flags, typically one approved before In-words paragraphs were required: `/grill explain docs/theory/<topic>.md`. It takes the TRIVIAL lane.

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

## Plan mode

Plan mode blocks writing `docs/theory/<topic>.md`. Do the reading and searching there, then ask the user to leave plan mode so you can write the draft. Once the doc is approved and committed, call `EnterPlanMode` (loaded with ToolSearch) and continue grilling. Reviewing a Draft doc works the same way: map, search and compare in plan mode; edit the doc after leaving it.

## Following the theory

The approved doc is the single source of the maths. Every equation (n) appears in:

- the docstring of the function that computes it: `Implements docs/theory/<topic>.md eq. (n).`;
- at least one test that checks a hand-computed case and names both the citation and the R-ID in its docstring, in a wave before the implementation;
- the help text that states it, if the project has any, with the same symbols and the doc's references.

Cite each equation in exactly that form, one per equation (rules in `./THEORY-FORMAT.md`, Citing an equation). Executors get the equations quoted in their task and treat them as a fixed contract.

**Drift** is any difference between the code and the approved doc: a missing case, a different normalisation, an equation that turns out wrong. On drift, stop. Set the doc back to `Draft`, tell the user what changed and why, and resume only after the user approves it again and the revision is committed.
