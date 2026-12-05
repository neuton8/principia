---
status: done
slug: grill-extras
created: 2026-11-14
lane: feature
mode: classic
extras: [web-research]
---

# Plan: `/grill` asks which extra steps to run (Extras checkboxes)

> Decisions were taken through dialogs (no `decisions/` files). Tree of Thought was skipped at the user's request (no `tree.md`).

## Context

In the FEATURE lane, `/grill` always launches a web state-of-the-art agent right after the lane dialog (plus Consensus paper search for scientific work), and later offers Tree of Thought. The user cannot opt out up front. The user (the plugin's author and main user) often wants a quick plan, and the survey costs time and tokens they did not ask for. Nothing lets them skip it today: the only escape is picking SMALL, which also caps the plan at 3 tasks. This change adds an **Extras** multi-select to the lane dialog in the FEATURE lane: Web research, Paper search, Tree of Thought, None. Only the checked steps run. Approach: edit the `/grill` skill text in place (no hook code), then update the wiki, the README and the version.

## Success criteria

1. In FEATURE, the lane dialog (the first `AskUserQuestion` call) also carries a multi-select question with exactly four options: Web research, Paper search, Tree of Thought, None. A step judged useful for this request gets "(Recommended)" in its label, and each description says why.
2. SMALL and TRIVIAL show no Extras question and behave as today. When the lane becomes FEATURE later, the Extras question is asked then, on its own.
3. Web research unchecked: no state-of-the-art agent and no second research pass. Single-fact web lookups still run, and "research it" runs the survey on demand.
4. Paper search alone runs a papers-only Consensus agent. Web research alone runs no Consensus search.
5. Tree of Thought checked: TREE.md's mode question is asked without a Skip option. Unchecked: the approach is an ordinary question and no `tree.md` is written. "Branch it out" still works.
6. None or an empty answer runs only the codebase agent and the interview. If None is checked together with other steps, those steps win, and Claude says so in one line.
7. A request whose words settle all three steps ("no extras", "only tree of thought") leaves the Extras question out.
8. FEATURE plans record the steps that ran in an `extras:` frontmatter field. When web research did not run, the first line under Risks says the state of the art was not surveyed.
9. The wiki and the README describe the Extras question. Both manifests read version 0.5.0. `claude plugin validate .` and `claude plugin test .` pass. One manual FEATURE `/grill` run with None checked starts no web agent.

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Where does the choice apply? | `/grill` only | It is the only command that runs web research before the user is asked anything. Costs zero always-loaded tokens | dialog |
| 2 | What does it control? | Each heavy step on its own (multi-select) | The user wants per-request control over each step, not a coupled Quick/Full preset | dialog |
| 3 | Which steps are checkboxes? | Web research, Paper search, Tree of Thought (plus None) | The codebase agent stays: the interview needs the code | dialog |
| 4 | Which lanes show it? | FEATURE only; asked on its own if the lane becomes FEATURE later | SMALL is already quick; a box whose default would be "none" only adds a click | dialog |
| 5 | How to say "none"? | An explicit 4th box, None. An empty answer also counts as None | What an empty multi-select submit returns is undocumented | dialog; [AskUserQuestion bug report on multi-select free text](https://claudeissues.com/issue/68235-askuserquestion-multiselect-typed-free-text-answer-is-silently-dropped-recorded) |
| 6 | Which boxes say "(Recommended)"? | Judged per request, with a one-line reason in each description | Boxes cannot be pre-checked, and fixed marks would recommend web research for internal plumbing | dialog; [Agent SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input) |
| 7 | A way to skip the question? | Explicit wording in the request settles it; no flags, no setting | No new syntax. Vague words like "quick" do not count, because keyword triggers guess wrong | dialog; [Anthropic multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) |
| 8 | Web lookups when Web research is unchecked | Single-fact lookups still run; "research it" runs the survey later | Keeps "never ask the user for a fact you could look up". The choice stays reversible, as in Kiro's vibe→spec | dialog; [Kiro vibe mode](https://kiro.dev/docs/chat/vibe/) |
| 9 | How to verify behaviour | Greps plus one manual run | No test reads `skills/`; an eval suite is new infrastructure, and whether it handles AskUserQuestion is unverified | dialog |
| 10 | Approach | A: edit the skill text in place | The smallest change. The research text it gates is ~2 lines, and a hook guard would have to match agents by description, which is brittle | dialog (Tree of Thought skipped) |
| 11 | How does the plan record the choice? | `extras:` frontmatter field and a Risks line when web research did not run | Machine-readable. Follows the precedent of `## Theory: Skipped at the user's request` | final gate, criterion 8 |
| 12 | Version | 0.5.0 | A new user-facing behaviour; the previous release was 0.4.0 | convention |

## Out of scope

- `/learning`, `/specify`, `/verify`, `/constitution`, because the user scoped the change to `/grill`. Curated sources are `/learning`'s core value.
- The always-loaded orchestration section ("ask before every web search"), because only ~67 characters of its 1100-character budget are free, and it would change Claude outside principia.
- A plugin `userConfig` setting or flag syntax (`--quick`), because explicit wording in the request covers the case without new surface.
- Gating the codebase Explore agent, because the interview and the lane classification need the code.
- A hook that enforces the choice in code, because it would match agents by description, which is brittle. It is the fallback if the soft rule fails in practice.
- A `claude plugin eval` suite, because greps plus one manual run cover this text-only change.
- The theory module's paper sourcing, because it keeps its own "Theory doc first / Skip" gate. The Paper search box covers only step 1.
- Letting Claude pick the steps without asking, because practitioners report that models misjudge effort (Anthropic's early research agents spawned 50 subagents for simple queries).

## Risks and open questions

- Question fatigue: every FEATURE `/grill` gets one more question. Mitigation: the "(Recommended)" marks make it one click, and explicit wording skips it. A `userConfig` default is the follow-up if it still grates.
- The rule is enforced only by skill text: Claude may still launch the web agent out of habit. Mitigation: the manual run in Final verification. The hook guard (approach C) is the fallback.
- Multi-select answers are under-documented: an empty submit and free text through "Other" may come back empty. Mitigation: an empty answer means None, and Claude says so in one line so the user can correct it.
- The per-request "(Recommended)" marks may be wrong. Mitigation: each description gives its reason, and the user decides.

## Conventions

- Repository root: the repository root. All paths below are relative to it.
- Every file is English Markdown or JSON. Skill text is imperative second person with short sentences; one paragraph or bullet is one physical line (no hard wrapping).
- Each task gives **Old** and **New** text blocks. Replace the Old text exactly once with the New text, using the Edit tool. Old text is copied verbatim from the current file. If an Old text is not found exactly once, stop and report `BLOCKED: <which edit>`. Do not improvise a different edit.
- Only the quoted text changes. Do not rewrap, reorder or reword other lines.
- Checks: `claude plugin validate .` (expects `✔ Validation passed`) and `claude plugin test .` (expects `65 pass` and `0 fail`).
- Commit policy: executors never commit or stage. The repository has no git principle; the orchestrator posts the commit block in `## Commit` for the user.

## Tasks

### T1: Add the Extras question to the lane dialog (SDD.md) and fix the theory-question wording (THEORY.md)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/grill/SDD.md` (modify)
  - `skills/grill/THEORY.md` (modify)
- **Instructions**:
  1. In `SDD.md`, replace this Old text (in section `## Lanes`) with the New text. The New text is five paragraphs/bullets separated by blank lines, exactly as shown.

     Old:
     ````text
     Ask in one `AskUserQuestion` call with up to two questions:

     - The lane: the recommended lane first, its label ending in "(Recommended)" and its description naming the criterion that decides it; the other lanes after.
     - "Theory doc first (Recommended)" / "Skip", only when `./THEORY.md` says the theory module applies.

     This is the one deliberate exception to one question at a time: the two answers are independent.
     ````

     New:
     ````text
     Ask in one `AskUserQuestion` call with up to three questions:

     - The lane: the recommended lane first, its label ending in "(Recommended)" and its description naming the criterion that decides it; the other lanes after.
     - "Theory doc first (Recommended)" / "Skip", only when `./THEORY.md` says the theory module applies.
     - The extras, only when the recommended lane is FEATURE: header `Extras`, `multiSelect: true`, and exactly four options in this order: **Web research** (the State of the art agent of `SKILL.md` step 1), **Paper search** (papers through the Consensus MCP), **Tree of Thought** (`./TREE.md` at the approach decision) and **None** (only the codebase agent and the interview). Add " (Recommended)" to each label this request calls for: Web research when the request depends on knowledge outside the repo (a library, a protocol, an algorithm, a problem others have solved); Paper search for scientific or mathematical work; Tree of Thought when the approach has a real alternative; None when no step qualifies. Each description says in one line why the step is or is not recommended for this request.

     This is the one deliberate exception to one question at a time: the answers are independent.

     **Extras.** Run exactly the checked steps. None, or an empty answer, means no extra step. None checked together with other steps: run the other steps and say so in one line. When the request's words settle all three steps ("no extras", "only tree of thought"), leave the extras question out and follow the words; when they settle only some, ask it and mark those steps as the words say. A vague word such as "quick" settles nothing. The extras do not apply to TRIVIAL or SMALL: if the user picks a lighter lane than FEATURE, ignore the answer; if the lane becomes FEATURE later (picked over a lighter recommendation, or upgraded), ask the extras question then, on its own, and run the checked steps. Leaving a step unchecked is not a lane downgrade.
     ````
  2. In `THEORY.md` (section `## When it applies`), replace this Old text with the New text.

     Old:
     ````text
     In SDD mode it rides in the same `AskUserQuestion` as the lane question (`./SDD.md`); in classic mode it is the first question.
     ````

     New:
     ````text
     It rides in the same `AskUserQuestion` as the lane question (`./SDD.md`, Lanes), in both modes.
     ````
- **Acceptance criteria**:
  - [ ] `SDD.md` contains `up to three questions` once and `up to two questions` zero times.
  - [ ] `SDD.md` contains ``header `Extras` `` once and the line starting `**Extras.** Run exactly the checked steps.` once.
  - [ ] `SDD.md` still contains the unchanged `TRIVIAL flow:` paragraph and the `Lanes upgrade at any point` paragraph.
  - [ ] `THEORY.md` contains `in classic mode it is the first question` zero times and `(\`./SDD.md\`, Lanes), in both modes` once.
- **Verify**: `cd skills/grill && test "$(grep -c 'up to three questions' SDD.md)" = 1 && test "$(grep -c 'up to two questions' SDD.md)" = 0 && test "$(grep -c 'header `Extras`' SDD.md)" = 1 && test "$(grep -c '^\*\*Extras\.\*\* Run exactly the checked steps\.' SDD.md)" = 1 && test "$(grep -c '^TRIVIAL flow:' SDD.md)" = 1 && test "$(grep -c 'in classic mode it is the first question' THEORY.md)" = 0 && test "$(grep -c 'Lanes), in both modes' THEORY.md)" = 1 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change the TRIVIAL, SMALL or FEATURE criteria paragraphs, or any other section of SDD.md.
  - Reword the New text, translate it or wrap its long lines.

### T2: Gate the step 1 agents, the second pass and step 4 on the Extras answer (SKILL.md)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `skills/grill/SKILL.md` (modify)
- **Instructions**: apply these nine replacements to `SKILL.md`, in order. Each Old text occurs exactly once today.
  1. **S1, step 0: add an Extras bullet.** Old:
     ````text
     - **Theory.** Apply the gate of [THEORY.md](./THEORY.md) (When it applies). When it applies, its question rides in the lane dialog; on "Theory doc first", follow THEORY.md before step 2.
     ````
     New (the same Theory line, then a new bullet on the next line):
     ````text
     - **Theory.** Apply the gate of [THEORY.md](./THEORY.md) (When it applies). When it applies, its question rides in the lane dialog; on "Theory doc first", follow THEORY.md before step 2.
     - **Extras.** In the FEATURE lane the lane dialog also asks which extra steps to run: Web research, Paper search, Tree of Thought or None (SDD.md, Lanes). Keep the answer: it decides which optional agents step 1 sends, whether the second research pass runs, and whether step 4 runs. A request whose words settle all three steps skips the question (SDD.md, Lanes).
     ````
  2. **S2, step 1 scope by lane.** Old:
     ````text
     By lane: TRIVIAL runs no research. SMALL sends only the **Project** agent, scoped to the touched area and its code, with no state-of-the-art pass. FEATURE sends both agents below.
     ````
     New:
     ````text
     By lane: TRIVIAL runs no research. SMALL sends only the **Project** agent, scoped to the touched area and its code. FEATURE sends the **Project** agent plus the agents its extras answer checked (step 0): **State of the art** when Web research is checked, **Papers** when Paper search is checked and Web research is not. With None, FEATURE sends only the Project agent.
     ````
     (The rest of that line, starting ` In SDD mode the Project agent also reads`, stays unchanged.)
  3. **S3, when the agents go out.** Old:
     ````text
     Before the first question, send **both** of these in **one message**, so they run in parallel:
     ````
     New:
     ````text
     After the lane dialog and before the first interview question, send every agent that the lane and the extras call for in **one message**, so they run in parallel:
     ````
  4. **S4, the State of the art bullet, plus a new Papers bullet.** Old (one whole line):
     ````text
     - **State of the art** (`general-purpose` agent, **no model**, so it runs on the executor model): how this problem is solved today. Dominant and emerging approaches, reference libraries and tools with current versions, exemplary repositories, known pitfalls, and what practitioners tried and abandoned. For scientific or mathematical work, also search papers with the Consensus MCP (`mcp__claude_ai_Consensus__search`, loaded with ToolSearch). Every finding with a link. At most ~10 findings.
     ````
     New (two lines):
     ````text
     - **State of the art** (`general-purpose` agent, **no model**, so it runs on the executor model), only when Web research is checked: how this problem is solved today. Dominant and emerging approaches, reference libraries and tools with current versions, exemplary repositories, known pitfalls, and what practitioners tried and abandoned. When Paper search is also checked, it also searches papers with the Consensus MCP (`mcp__claude_ai_Consensus__search`, loaded with ToolSearch). Every finding with a link. At most ~10 findings.
     - **Papers** (`general-purpose` agent, **no model**), only when Paper search is checked and Web research is not: the papers on this problem, found with the Consensus MCP (`mcp__claude_ai_Consensus__search`, loaded with ToolSearch), and no other web search. Every finding with a link. At most ~10 findings.
     ````
  5. **S5, waiting.** Old:
     ````text
     Wait for both before asking anything.
     ````
     New:
     ````text
     Wait for all of them before asking anything.
     ````
  6. **S6, the second pass and "research it".** Old (one whole line):
     ````text
     If the user's answers later change the direction (a new constraint, a different niche), run **one short, focused** second research pass aimed at the new direction. Do not repeat the broad pass.
     ````
     New (two paragraphs separated by one blank line):
     ````text
     If the user's answers later change the direction (a new constraint, a different niche) and Web research is checked, run **one short, focused** second research pass aimed at the new direction. Do not repeat the broad pass.

     When Web research is unchecked, send no State of the art agent and no second pass. If the user says "research it" (or the same in their language) at any point, send the State of the art agent then, aimed at the decisions still open, and fuse its findings into them. The single-fact lookups of step 2 run either way.
     ````
  7. **S7, step 2 lookups.** Old:
     ````text
     Do not block on the lookup: ask another frontier question that does not depend on it meanwhile.
     ````
     New:
     ````text
     Do not block on the lookup: ask another frontier question that does not depend on it meanwhile. These lookups run whatever the extras answer (step 0): each one settles a single fact; it is not a survey.
     ````
  8. **S8, step 4 Tree of Thought.** Old (the whole paragraph under `## 4. Tree of Thought`, one line):
     ````text
     FEATURE lane only. At the **approach decision** (once the problem, the success criteria and the hard constraints are settled), and whenever the user asks you to "branch it out", follow [TREE.md](./TREE.md): a rubric and 3 to 5 competing strategies, then ask how to branch: **inline** (you sketch every branch yourself in one reply; the default), **in parallel on an external orchestrator** (only when one is available), **in parallel on Claude subagents** (one Opus agent per branch; heavy on usage limits), or **skip**. The branches are scored against the success criteria, pruned, optionally expanded one level, and written to `tree.md`. The user picks a branch, a hybrid, or asks for more expansion.
     ````
     New (two paragraphs separated by one blank line):
     ````text
     FEATURE lane only, when Tree of Thought is checked in the extras (step 0). At the **approach decision** (once the problem, the success criteria and the hard constraints are settled), and whenever the user asks you to "branch it out", follow [TREE.md](./TREE.md): a rubric and 3 to 5 competing strategies, then ask how to branch: **inline** (you sketch every branch yourself in one reply; the default), **in parallel on an external orchestrator** (only when one is available), or **in parallel on Claude subagents** (one Opus agent per branch; heavy on usage limits). The branches are scored against the success criteria, pruned, optionally expanded one level, and written to `tree.md`. The user picks a branch, a hybrid, or asks for more expansion.

     When Tree of Thought is unchecked, ask the approach decision through the channel of step 3, with 3 competing strategies as its options and your recommendation first, and write no `tree.md`. "Branch it out" still runs TREE.md on any decision.
     ````
  9. **S9, step 6 frontmatter and the Risks line.** Old:
     ````text
     Fill the frontmatter fields `lane`, `mode`, `areas` and `constitution`, and every section that PLAN-FORMAT's "Sections by mode and lane" requires for this mode and lane, including `## Closing` and `## Commit`.
     ````
     New:
     ````text
     Fill the frontmatter fields `lane`, `mode`, `areas`, `constitution` and, in the FEATURE lane, `extras` (the steps that ran), and every section that PLAN-FORMAT's "Sections by mode and lane" requires for this mode and lane, including `## Closing` and `## Commit`. In the FEATURE lane, when Web research did not run, the first line under `## Risks and open questions` says that the state of the art was not surveyed and names the assumption this leaves untested.
     ````
  10. **S10, anti-patterns.** Make three changes in `## Anti-patterns`:
      - Old: `- Asking before the research came back, or interviewing in a vacuum without reading the code.`
        New: `- Starting the interview before the research the lane and the extras call for came back, or interviewing in a vacuum without reading the code.`
      - Old: `- Fixing the approach without offering to branch it (step 4).`
        New: `- Fixing the approach without branching it when Tree of Thought is checked, or without competing options when it is not (step 4).`
      - Old: `- Spawning Claude subagents for Tree of Thought branches when the user did not pick that mode.`
        New (the same line, then a new line):
        ````text
        - Spawning Claude subagents for Tree of Thought branches when the user did not pick that mode.
        - Sending the State of the art or Papers agent, or running Tree of Thought, when the user did not check it in the extras (step 0) or ask for it later.
        ````
- **Acceptance criteria**:
  - [ ] `- **Extras.** In the FEATURE lane the lane dialog also asks` appears once, directly after the `- **Theory.**` line.
  - [ ] `send **both**` appears zero times; `After the lane dialog and before the first interview question` appears once.
  - [ ] `only when Web research is checked` appears once; `only when Paper search is checked and Web research is not` appears once.
  - [ ] `For scientific or mathematical work, also search papers` appears zero times.
  - [ ] `If the user says "research it"` appears once.
  - [ ] `or **skip**` appears zero times; `When Tree of Thought is unchecked, ask the approach decision` appears once.
  - [ ] `` `extras` (the steps that ran) `` appears once.
  - [ ] `Asking before the research came back` appears zero times; `Sending the State of the art or Papers agent` appears once.
  - [ ] The fuse table (`| Destination | When | Becomes |`) and steps 3 and 5 are unchanged.
- **Verify**: `cd skills/grill && f=SKILL.md && test "$(grep -c '^- \*\*Extras\.\*\* In the FEATURE lane' $f)" = 1 && test "$(grep -c 'send \*\*both\*\*' $f)" = 0 && test "$(grep -c 'After the lane dialog and before the first interview question' $f)" = 1 && test "$(grep -c 'only when Web research is checked' $f)" = 1 && test "$(grep -c 'only when Paper search is checked and Web research is not' $f)" = 1 && test "$(grep -c 'For scientific or mathematical work, also search papers' $f)" = 0 && test "$(grep -c 'If the user says "research it"' $f)" = 1 && test "$(grep -c 'or \*\*skip\*\*' $f)" = 0 && test "$(grep -c 'When Tree of Thought is unchecked, ask the approach decision' $f)" = 1 && test "$(grep -c '`extras` (the steps that ran)' $f)" = 1 && test "$(grep -c 'Asking before the research came back' $f)" = 0 && test "$(grep -c 'Sending the State of the art or Papers agent' $f)" = 1 && test "$(grep -c '^| Destination | When | Becomes |' $f)" = 1 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change the frontmatter (`name`, `description`, `argument-hint`), the fuse table, step 3, step 5 or the credits footer.
  - Reword, merge or wrap the New text; add new sections.

### T3: Run Tree of Thought only when checked; drop its Skip option (TREE.md)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/grill/TREE.md` (modify)
- **Instructions**: apply these six replacements to `TREE.md`.
  1. Old: `the research and the interview are already in your context`
     New: `the codebase findings, any research that ran and the interview are already in your context`
  2. Old (one whole line under `## When`):
     ````text
     - At the approach decision: the problem, the success criteria and the hard constraints are settled. Ask first (step 3).
     ````
     New:
     ````text
     - At the approach decision, when Tree of Thought is checked in the extras question of the lane dialog (`./SDD.md`, Lanes): the problem, the success criteria and the hard constraints are settled. That check is the yes of step 3: still ask for the mode.
     ````
  3. Old (one whole line):
     ````text
     - Whenever the user asks to "branch it out" (or the same in their language) on any decision. That request is the yes of step 3: still ask for the mode, without the Skip option.
     ````
     New (the edited line, then a new bullet on the next line):
     ````text
     - Whenever the user asks to "branch it out" (or the same in their language) on any decision. That request is the yes of step 3: still ask for the mode.
     - Not otherwise. When Tree of Thought is unchecked and the user has not said "branch it out", this file does not run: `SKILL.md` step 4 asks the approach decision as an ordinary question, with the strategies as its options, and no `tree.md` is written.
     ````
  4. Old: `Use the research findings tagged "Option" as seeds.`
     New: `Use the findings tagged "Option" as seeds, when any research ran.`
  5. Delete this whole line (it is the last bullet of the list in `## 3. Ask before branching`), including its line break:
     ````text
     - **Skip**: no Tree of Thought; the strategies become the options of an ordinary approach question. Left out after "branch it out".
     ````
  6. Old:
     ````text
     On Skip, ask the approach decision through the channel of SKILL.md step 3, with the strategies as its options and your recommendation first, and write no `tree.md`.
     ````
     New:
     ````text
     If the user still answers "skip" (through Other), ask the approach decision through the channel of SKILL.md step 3, with the strategies as its options and your recommendation first, and write no `tree.md`.
     ````
- **Acceptance criteria**:
  - [ ] `- **Skip**:` appears zero times; `without the Skip option` appears zero times.
  - [ ] `when Tree of Thought is checked in the extras question` appears once; `- Not otherwise.` appears once.
  - [ ] `If the user still answers "skip" (through Other)` appears once.
  - [ ] The bullets `- **Inline (Recommended)**`, `- **Parallel on <tool>**` and `- **Parallel on Claude subagents**` are still present, in that order.
- **Verify**: `cd skills/grill && f=TREE.md && test "$(grep -c '^- \*\*Skip\*\*:' $f)" = 0 && test "$(grep -c 'without the Skip option' $f)" = 0 && test "$(grep -c 'when Tree of Thought is checked in the extras question' $f)" = 1 && test "$(grep -c '^- Not otherwise\.' $f)" = 1 && test "$(grep -c 'If the user still answers "skip" (through Other)' $f)" = 1 && test "$(grep -c 'when any research ran' $f)" = 1 && test "$(grep -cE '^- \*\*(Inline \(Recommended\)|Parallel on <tool>|Parallel on Claude subagents)\*\*' $f)" = 3 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change steps 1, 2 or 4–8 beyond the edits above, or the sketch and `tree.md` templates.

### T4: Add the `extras` field and the Risks line to the plan format (PLAN-FORMAT.md)

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `skills/grill/PLAN-FORMAT.md` (modify)
- **Instructions**: apply these three edits to `PLAN-FORMAT.md`.
  1. In the template's frontmatter, insert a new line directly after the line `mode: sdd                # sdd | classic`. The new line is exactly (the comment starts at column 26, like the lines above it):
     ````text
     extras: [web-research]   # feature: the extra steps that ran (web-research, paper-search, tree-of-thought); [] for none
     ````
  2. In the template, find the section that reads exactly:
     ````text
     ## Risks and open questions

     - <risk>: <mitigation or what would settle it>
     ````
     Replace it with:
     ````text
     ## Risks and open questions

     - <risk>: <mitigation or what would settle it>

     <In the FEATURE lane, when `extras` lacks `web-research`, the first line is: "- State of the art not surveyed (Web research unchecked): <the assumption this leaves untested>.">
     ````
  3. Old: `- **FEATURE**: every section.`
     New: `- **FEATURE**: every section, and the \`extras\` frontmatter field.` (write real backticks around `extras`, with no backslashes).
- **Acceptance criteria**:
  - [ ] The line `extras: [web-research]   # feature: the extra steps that ran (web-research, paper-search, tree-of-thought); [] for none` appears once, directly after the `mode: sdd` line.
  - [ ] `State of the art not surveyed (Web research unchecked)` appears once.
  - [ ] `` - **FEATURE**: every section, and the `extras` frontmatter field. `` appears once; `- **FEATURE**: every section.` appears zero times.
- **Verify**: `cd skills/grill && f=PLAN-FORMAT.md && test "$(grep -A1 '^mode: sdd' $f | grep -c '^extras: \[web-research\]   # feature: the extra steps that ran')" = 1 && test "$(grep -c 'State of the art not surveyed (Web research unchecked)' $f)" = 1 && test "$(grep -c '^- \*\*FEATURE\*\*: every section, and the `extras` frontmatter field\.$' $f)" = 1 && test "$(grep -c '^- \*\*FEATURE\*\*: every section\.$' $f)" = 0 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change any other template section, the "Sections by mode and lane" table or the "Rules for the tasks".

### T5: Describe the Extras question in the wiki's Commands and Concepts pages

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2, T3
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/concepts.md` (modify)
- **Instructions**:
  1. In `commands.md` (section `### Step 0: mode, lane, theory`), replace this whole line. Old:
     ````text
     - **Lane dialog.** One popup with up to two questions: the lane (recommended first, with the criterion that decides it) and, when the theory module applies, "Theory doc first (Recommended)" / "Skip". See [Concepts: lanes](./concepts.md#lanes).
     ````
     New:
     ````text
     - **Lane dialog.** One popup with up to three questions: the lane (recommended first, with the criterion that decides it); when the theory module applies, "Theory doc first (Recommended)" / "Skip"; and, when FEATURE is recommended, **Extras**: checkboxes for Web research, Paper search, Tree of Thought and None, with "(Recommended)" on the steps this request calls for. Unchecked steps don't run. Words in the request that settle all three steps ("no extras", "only tree of thought") leave the checkboxes out. See [Concepts: lanes](./concepts.md#lanes).
     ````
  2. In `commands.md` (table under `### What each lane does`), replace the Research row. Old:
     ````text
     | Research | none | the Project agent (Explore) on the touched area and its code | the Project agent and a State-of-the-art agent (web, papers through Consensus) in parallel |
     ````
     New:
     ````text
     | Research | none | the Project agent (Explore) on the touched area and its code | the Project agent, plus what you check under Extras: a State-of-the-art agent (web) and a paper search through Consensus, in parallel |
     ````
  3. In the same table, replace the Tree of Thought row. Old:
     ````text
     | Tree of Thought | no | no | yes, at the approach decision (it asks first: inline, parallel on an external orchestrator, parallel on Claude subagents, or skip), or when you say "branch it out" |
     ````
     New:
     ````text
     | Tree of Thought | no | no | when you check it under Extras: at the approach decision (it asks how: inline, parallel on an external orchestrator, or parallel on Claude subagents); unchecked, the approach is one ordinary question. "branch it out" works either way |
     ````
  4. In `commands.md` (section `### Answering questions`), after this line:
     ````text
     - Facts are Claude's to look up (code, library versions); decisions are yours. If it asks you for a fact, say "look it up".
     ````
     insert this new line directly below it:
     ````text
     - Web research left unchecked: say "research it" at any point and the State-of-the-art agent runs then, on what is still open.
     ````
  5. In `concepts.md` (table under `## Lanes`), replace the FEATURE row. Old:
     ````text
     | **FEATURE** | Everything else. | The full interview: research, design tree, Tree of Thought, 4 gate questions. |
     ````
     New:
     ````text
     | **FEATURE** | Everything else. | The full interview: code research plus the extras you check (web research, paper search, Tree of Thought), design tree, 4 gate questions. |
     ````
- **Acceptance criteria**:
  - [ ] `commands.md`: `up to two questions` appears zero times; `up to three questions` appears once; `or skip), or when you say` appears zero times; `say "research it" at any point` appears once; `what you check under Extras` appears once.
  - [ ] `concepts.md`: `the extras you check (web research, paper search, Tree of Thought)` appears once.
- **Verify**: `cd docs/wiki && test "$(grep -c 'up to two questions' commands.md)" = 0 && test "$(grep -c 'up to three questions' commands.md)" = 1 && test "$(grep -c 'or skip), or when you say' commands.md)" = 0 && test "$(grep -c 'say "research it" at any point' commands.md)" = 1 && test "$(grep -c 'what you check under Extras' commands.md)" = 1 && test "$(grep -c 'the extras you check (web research, paper search, Tree of Thought)' concepts.md)" = 1 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change other rows of the lane tables or other sections of either page.

### T6: Describe the Extras question in the wiki's Pipelines, Troubleshooting and cheat-sheet pages

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2, T3
- **Files**:
  - `docs/wiki/pipelines.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `docs/wiki/README.md` (modify)
- **Instructions**:
  1. In `pipelines.md` (the CSV-export pipeline), replace this line. Old:
     ````text
     1. **Lane dialog:** FEATURE (Recommended: a new interface, a design choice on the format).
     ````
     New:
     ````text
     1. **Lane dialog:** FEATURE (Recommended: a new interface, a design choice on the format), with the Extras checkboxes: Web research (Recommended: other tools already export detection lists), Paper search, Tree of Thought (Recommended: more than one format is defensible), None.
     ````
  2. In `pipelines.md`, replace this line. Old:
     ````text
     2. **Research:** one agent reads the code, another looks at how others do it; findings become questions, options, out-of-scope items or risks.
     ````
     New:
     ````text
     2. **Research:** one agent reads the code; with Web research checked, another looks at how others do it. Findings become questions, options, out-of-scope items or risks.
     ````
  3. In `pipelines.md`, in the line that starts `3. **Interview:**`, replace this Old text with the New text (the rest of the line stays).
     Old:
     ````text
     At the approach decision it offers Tree of Thought: inline by default, in parallel on an external orchestrator when one is available, in parallel on Claude subagents (heavy on usage limits), or skip. Say "branch it out" to run it on any other decision.
     ````
     New:
     ````text
     With Tree of Thought checked, at the approach decision it asks how to branch: inline by default, in parallel on an external orchestrator when one is available, or in parallel on Claude subagents (heavy on usage limits); unchecked, the approach is one ordinary question. Say "branch it out" to run it on any decision.
     ````
  4. In `troubleshooting.md`, directly after this table row:
     ````text
     | `/grill` proposed a lane you disagree with | — | Pick another lane in the dialog. A lighter lane than the criteria allow gets one warning, then your choice stands. Any time later: "make it FEATURE". |
     ````
     insert these two new rows:
     ````text
     | `/grill` ran no web research | Web research was unchecked under Extras, or the request said "no extras" | Say "research it" during the interview; the State-of-the-art agent runs then. Next time, check Web research. |
     | `/grill` asks the Extras checkboxes on every FEATURE request | That is the default | Settle the steps in the request: `/grill <request>, no extras` or `/grill <request>, only tree of thought`. |
     ````
  5. In `docs/wiki/README.md`, replace this table row. Old:
     ````text
     | `/grill <request>` | Proposes a lane, then: TRIVIAL edits directly; SMALL and FEATURE interview you and write `docs/changes/<slug>/plan.md` | a plan (or, TRIVIAL, a commit block) |
     ````
     New:
     ````text
     | `/grill <request>` | Proposes a lane (for FEATURE, also the extra steps: web research, paper search, Tree of Thought), then: TRIVIAL edits directly; SMALL and FEATURE interview you and write `docs/changes/<slug>/plan.md` | a plan (or, TRIVIAL, a commit block) |
     ````
- **Acceptance criteria**:
  - [ ] `pipelines.md`: `with the Extras checkboxes` once; `with Web research checked, another looks` once; `parallel on Claude subagents (heavy on usage limits), or skip.` zero times.
  - [ ] `troubleshooting.md`: `` `/grill` ran no web research `` once and `` `/grill` asks the Extras checkboxes `` once, both directly after the lane-disagreement row.
  - [ ] `docs/wiki/README.md`: `Proposes a lane (for FEATURE, also the extra steps` once.
- **Verify**: `cd docs/wiki && test "$(grep -c 'with the Extras checkboxes' pipelines.md)" = 1 && test "$(grep -c 'with Web research checked, another looks' pipelines.md)" = 1 && test "$(grep -c '(heavy on usage limits), or skip\.' pipelines.md)" = 0 && test "$(grep -A2 'proposed a lane you disagree with' troubleshooting.md | grep -c -e 'ran no web research' -e 'asks the Extras checkboxes')" = 2 && test "$(grep -c 'Proposes a lane (for FEATURE, also the extra steps' README.md)" = 1 && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change other pipelines, other troubleshooting rows or other cheat-sheet rows.

### T7: Update the README and bump the version to 0.5.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1, T2, T3
- **Files**:
  - `README.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In `README.md`, replace this Old text with the New text (in the `## Why` list).
     Old: `` `/grill` researches first, then asks you one question at a time, ``
     New: `` `/grill` reads your code first (and the state of the art, when you tick it), then asks you one question at a time, ``
  2. In `README.md` (the `## Commands` table, the `/grill` row), replace this Old text with the New text.
     Old: `Picks a lane (TRIVIAL, SMALL, FEATURE), researches, interviews you down a design tree, and writes the plan with its spec delta.`
     New: `Picks a lane (TRIVIAL, SMALL, FEATURE) and, for FEATURE, the extra steps you tick (web research, paper search, Tree of Thought), researches, interviews you down a design tree, and writes the plan with its spec delta.`
  3. In `.claude-plugin/plugin.json`, change `"version": "0.4.0"` to `"version": "0.5.0"`. Change nothing else.
  4. In `.claude-plugin/marketplace.json`, change the plugin's `"version": "0.4.0"` to `"version": "0.5.0"`. Change nothing else.
- **Acceptance criteria**:
  - [ ] `README.md` contains `when you tick it` once and `the extra steps you tick` once; `researches first` zero times.
  - [ ] Each manifest contains `"0.5.0"` once and `"0.4.0"` zero times, and both are valid JSON.
  - [ ] `claude plugin validate .` prints `✔ Validation passed`.
- **Verify**: `test "$(grep -c 'when you tick it' README.md)" = 1 && test "$(grep -c 'the extra steps you tick' README.md)" = 1 && test "$(grep -c 'researches first' README.md)" = 0 && test "$(grep -c '"0.5.0"' .claude-plugin/plugin.json)" = 1 && test "$(grep -c '"0.5.0"' .claude-plugin/marketplace.json)" = 1 && test "$(grep -c '"0.4.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json | grep -vc ':0$')" = 0 && claude plugin validate . 2>&1 | grep -q 'Validation passed' && echo OK` → `OK`
- **Don't**:
  - Edit files not listed under Files.
  - Change the plugin's `description`, `keywords` or `userConfig`, or the README's "~245-token" claim.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2, T3, T4 | Re-run each Verify (all print `OK`). Read the diffs of `SDD.md`, `SKILL.md` and `TREE.md` together: the Extras rules are stated once (SDD.md, Lanes), and SKILL.md and TREE.md refer to them without contradicting them |
| 2 | T5, T6, T7 | Re-run each Verify (all print `OK`) |

## Final verification

- Every task's Verify, re-run by the orchestrator → `OK` seven times.
- `claude plugin validate .` → `✔ Validation passed`.
- `claude plugin test .` → `65 pass`, `0 fail` (no test changes; this guards the hooks).
- `grep -rnE 'up to two questions|send \*\*both\*\*|or \*\*skip\*\*|researches first' skills/grill docs/wiki README.md` → no output (exit 1).
- Manual (the user, criteria 1, 3, 5, 6): in a new Claude Code session in any repo, run `/grill <a request that needs FEATURE>`. The first dialog shows the Lane question and an `Extras` multi-select with Web research, Paper search, Tree of Thought and None. Check only None. Only an `Explore` agent starts (no `general-purpose` research agent), and the approach decision later comes as one ordinary question with no Tree of Thought mode question.
- Manual (the user, criterion 7): run `/grill <the same request>, no extras`. The first dialog has no `Extras` question.

## Closing

1. Run `## Final verification` in order. Stop and report at the first step that fails.
2. Set `status: done` in this file.
3. Post the block of `## Commit` for the user. This repository has no git principle, so agents do not commit.

## Commit

```bash
git add skills/grill/SDD.md skills/grill/THEORY.md skills/grill/SKILL.md skills/grill/TREE.md skills/grill/PLAN-FORMAT.md docs/wiki/commands.md docs/wiki/concepts.md docs/wiki/pipelines.md docs/wiki/troubleshooting.md docs/wiki/README.md README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/grill-extras
git commit -F - <<'EOF'
feat(grill): ask which extra steps to run in FEATURE (v0.5.0)

In the FEATURE lane the lane dialog now carries an Extras multi-select:
Web research, Paper search, Tree of Thought, None. Only the checked
steps run: the state-of-the-art agent, a papers-only Consensus agent,
and Tree of Thought at the approach decision. The codebase agent and
single-fact lookups always run, and "research it" runs the survey
later. Words in the request that settle all three steps skip the
question. Plans record the steps that ran in an `extras` frontmatter
field.
EOF
```
