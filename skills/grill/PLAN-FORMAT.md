# Plan format

`plan.md` is the output of `/grill`. It has two readers. The user reads its first two sections, `## Context` and `## Review`, to approve it: they hold everything the final gate did not show. The rest is for an orchestrator that will hand each task, alone, to a weaker model (Sonnet or Haiku) that never saw the interview. Write the rest so that each task can be done correctly by someone who reads **only that task and the Conventions section**.

In SDD mode (the project has a constitution in AGENTS.md and a docs/SPEC.md) the plan also carries the SDD sections; see "Sections by mode and lane" below.

## Template

````md
---
status: draft            # draft | approved | done
slug: <slug>
created: <YYYY-MM-DD>
lane: feature            # trivial | small | feature
mode: sdd                # sdd | classic
extras: [web-research]   # feature: the extra steps that ran (web-research, paper-search, tree-of-thought); [] for none
areas: [ACF]             # SDD: prefixes of the areas touched
constitution: v1.2       # SDD: the version the Constitution check ran against
card: I-07               # only when the plan closes backlog cards: I-07 or [I-07, I-08]
---

# Plan: <title>

## Context

<3–6 sentences: the problem, who has it, why now, and the chosen approach in one sentence.>

## Review

<What the user approves besides Context. Everything here is something the final gate did not show them. Rules: "The Review section" below.>

### Assumptions

- A1 [high]: <the choice, in one line>, because <reason>. Tasks: T<n>. Instead: <the obvious alternative>.
- A2: <a routine choice, e.g. bump the version 0.10.0 → 0.11.0>, because <reason>. Tasks: T<n>. Instead: <the alternative>.

<Or: "None: every file and choice traces to the gate or to Decisions.">

### Files touched

- `<dir>/`: <files>. <why, one line>
- `<dir>/`: <files>. <why, one line> (A2)

### Risks

- <risk>: <why it might happen>. Mitigation: <one line>.
- Riskiest task: T<n> <title>, because <reason>.

## User stories

<FEATURE. One story per success criterion, numbered S1, S2, …, copied verbatim from the `stories.md` the user confirmed at the final gate and frozen from then on. Or: "None: <why no observable behaviour changes>". Prompt, skill or help text that changes what an agent does has stories, validated `manual`.>

### S1: <short title>

Given <state>, when <action>, then <observable outcome>.
Validation: automated `<test path::name>` | manual: <what the user runs and checks>
Refs: <SDD: the ADDED/MODIFIED R-IDs this story covers>

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | `acf(white_noise(1000, seed=0), biased=True)[0]` | `1.0` | analytic: lag 0 of a normalised ACF | rtol 1e-12 |
| S1.2 | lags 1–20 of the same call | all within ±1.96/√1000 | property: white-noise band, seed 0 | 95% band |

## Test cases

<SMALL, instead of User stories: the case table alone, as the user confirmed it at the final gate. A bug fix has at least one case that reproduces the bug, with the value the code should return.>

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | <question> | <answer> | <one line> | `decisions/01-<topic>.md`, `tree.md` |

## Out of scope

- <item>, because <reason>

## Areas touched

| Area | Prefix | File | Why |
| --- | --- | --- | --- |
| Autocorrelation | ACF | `docs/spec/acf.md` | <one line> |

## Constitution check

| Principle | Level | Applies because | Result |
| --- | --- | --- | --- |
| C-05 | MUST | <one line> | pass |
| C-06 | SHOULD | <one line> | deviation: <one-line justification> |

<Only the principles this change touches. A failing MUST blocks the plan until `/laws amend` or an exception the user grants (a D-entry with `Status: exception to C-NN`).>

## Spec delta

Area: ACF (`docs/spec/acf.md`)
### ADDED
- **R-ACF-07** WHEN `remove_mean=true` THE SYSTEM SHALL subtract each bin's pulse mean before the autocovariance.
### MODIFIED
- **R-ACF-03**
  - Was: THE SYSTEM SHALL use the unbiased autocovariance estimator.
  - Now: THE SYSTEM SHALL use the biased autocovariance estimator of docs/theory/acf.md eq. (2).
### REMOVED
- **R-ACF-05** Reason: replaced by the fixed lag count of R-ACF-06. Migration: callers drop `max_lag`; it now returns 400. Record: D-14.
### Index and glossary
- none

<Line rules, ID allocation and how the delta is applied: `../definitions/SPEC-FORMAT.md`. One `Area:` block per touched area; an empty subsection reads `none`.>

## Decision records

<The full text of each D-entry, with its allocated ID, in the format of `../definitions/DECISIONS-FORMAT.md`. Or: "None: no decision met all three criteria.">

## Theory

Doc: `docs/theory/acf.md` (Approved YYYY-MM-DD)

| Eq. | Requirement | Function (path) | Test (path::name) |
| --- | --- | --- | --- |
| (2) | R-ACF-03 | `src/acf.py::autocov` | `tests/test_acf.py::test_biased_autocov` |

<Or "Skipped at the user's request", or "None: <why no computed quantity changes>". The procedure is `./THEORY.md`.>

## Tolerances

Deterministic:

| Test | rtol | atol | Reason | Derivation |
| --- | --- | --- | --- | --- |
| `tests/test_acf.py::test_biased_autocov` | 1e-11 | 0 | float error | 1e4 terms × 2.2e-16 = 2.2e-12 → rtol 1e-11 |

Monte Carlo:

| Test | Seed | Trials N | Statistic | Acceptance band | False-failure rate |
| --- | --- | --- | --- | --- | --- |
| `tests/test_cfar.py::test_pfa` | 1234 | 1e6 | empirical P_fa | p ± 4√(p(1−p)/N) | α ≈ 6.3e-5 |

<Reason is "float error" or "model approximation". Or: "None: no test asserts a computed number.">

## Conventions

<The first line: "Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths." Then only what every task needs: language and style rules, where things live, the test/lint/build commands, the commit policy (by default: executors never commit). Keep it short.>

## Tasks

### T1: <imperative title>

- **Model**: sonnet | haiku | opus (opus only with "Hard because: ...")
- **Agent**: principia:executor | principia:executor-fast
- **Depends on**: none | T<n>, T<n>
- **Files**:
  - `path/from/the/repo/root` (create | modify | read)
- **Instructions**:
  1. <A concrete step. Name the function, the signature, the data shape. Show the target code or schema when it matters.>
  2. ...
- **Acceptance criteria**:
  - [ ] <an observable, checkable fact>
- **Verify**: `<exact command>` → <expected result>
- **Don't**:
  - Edit files not listed under Files.
  - <task-specific don'ts>

### T2: ...

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T2 | <what the orchestrator checks>; `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check <slug>` exits 0; after a test task: its red is valid and recorded in red.md |
| 2 | T3 | ... |

## Final verification

- `<command>` → <expected result>
- Automated stories: <each story's acceptance test command> → passes
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] S<n>: <what the user runs and checks>

## Closing

<Run by the orchestrator after the last wave, in order. Stop and report at the first step that fails.>

1. Spec applied: `grep -c '^- \*\*R-ACF-07\*\*' docs/spec/acf.md` → 1; `grep -cF 'THE SYSTEM SHALL use the biased autocovariance estimator of docs/theory/acf.md eq. (2).' docs/spec/acf.md` → 1; `grep -c '^Retired:.*R-ACF-05' docs/spec/acf.md` → 1.
2. Delta coverage: `grep -rnwE 'R-ACF-07|R-ACF-03' tests` → at least one hit per ID; `grep -rnw 'R-ACF-05' tests` → no hit (no test cites a REMOVED ID); then the constitution's Test command (`uv run pytest`) passes.
3. Frozen tests unchanged: `grep '^sha256: ' docs/changes/acf-biased/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
4. Decision records present: `grep -c '^## D-14:' docs/DECISIONS.md` → 1; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/definitions/ids.sh" check` → exit 0, no output.
5. Constitution checks: for each `- Check: `<cmd>`` line under a principle in AGENTS.md, run `<cmd>` from the git root. Every one exits 0 → go on; no Check line → print "no Check lines" and go on. A non-zero exit stops the Closing: report the principle's C-NN, the command and its output, and leave the plan open.
6. Set `status: done` in this file, then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check acf-biased` → exit 0, no output; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" archive acf-biased`, which moves `docs/changes/acf-biased` and, when it exists, `prototypes/acf-biased` to `docs/changes/archive/YYYY-MM-DD-acf-biased` and `prototypes/archive/YYYY-MM-DD-acf-biased` and rewrites the plan's links.
7. Commit per C-03 (the constitution's git principle): post the block of `## Commit` for the user, or run it when the constitution lets agents commit.

## Commit

```bash
git add src/acf.py tests/test_acf.py docs/spec/acf.md docs/DECISIONS.md docs/changes/archive/YYYY-MM-DD-acf-biased prototypes/archive/YYYY-MM-DD-acf-biased   # the prototypes path only when it exists
git commit -F - <<'EOF'
feat(acf): use the biased autocovariance estimator

<body: what changed and why, wrapped at 72 columns>

Refs: R-ACF-03, R-ACF-07, D-14
EOF
```
````

## Where a change's files go

| What | Where |
| --- | --- |
| The plan, Tree of Thought, red record, stories while grilling | `docs/changes/<slug>/plan.md`, `tree.md`, `red.md`, `stories.md` |
| Option files | `docs/changes/<slug>/decisions/NN-<topic>.md` |
| Working files: interview notes, hand-offs, check scripts, hashes, before/after copies of text | `docs/changes/<slug>/notes/` |
| /laws and /definitions proposals (only in `constitution-*` and `specify-adopt` folders) | `docs/changes/<slug>/proposal/`, `mapping.md` |
| Every prototype, mockup, render, image, video, model, and any binary | `prototypes/<slug>/` (sub-folders allowed) |
| A closed change | `docs/changes/archive/YYYY-MM-DD-<slug>/` and `prototypes/archive/YYYY-MM-DD-<slug>/` |

No other file or folder sits at the top of `docs/changes/<slug>/`, and no binary sits anywhere under `docs/changes/`.

`bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" path <slug> <kind> [name]` prints each place.

Every wave gate runs `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check <slug>`. On exit 1 the orchestrator moves each listed file to the place its line names (`mkdir -p`, `mv`) and runs it again. When `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" lfs status` prints `unset` and `prototypes/<slug>/` holds a binary, it asks the user "Turn on Git LFS for prototypes in this repo?" and runs `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" lfs on` or `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" lfs off`; exit 4 means git-lfs is missing: say so and run `lfs off` until it is installed.

Binary extensions (the LFS and ignore lines, one per extension, lower case): `png jpg jpeg gif webp bmp tif tiff psd exr hdr mp4 mov webm mkv avi wav mp3 ogg flac glb fbx blend obj stl 3mf usdz pdf zip 7z tar gz`. An LFS line reads `prototypes/**/*.<ext> filter=lfs diff=lfs merge=lfs -text`; an ignore line reads `prototypes/**/*.<ext>`.

## The red record

`docs/changes/<slug>/red.md` is written by the orchestrator, never by an executor. At the gate after each wave that holds a test task, it re-runs that task's Verify and appends:

```md
## T1: <task title>  <YYYY-MM-DD>
$ <the Verify command>
<one failing line per new test, showing NotImplementedError or the assertion>
<the runner's summary line, e.g. 2 failed>
sha256: <hash>  <path of a test file, relative to the git root>
```

- One `sha256:` line per test file the task wrote: `sha256sum <path>` run from the git root, prefixed `sha256: `. Stubs are not hashed: the code task replaces them.
- A red that is not valid (an import, collection or syntax error, or a new test that passes) stops the wave: the task goes back to its executor, and nothing is appended.
- A test file may change after its red only with the user's ok (e.g. the user changed a story). The orchestrator then replaces that file's `sha256:` line and adds `changed: <path>: <reason>` under it.
- `red.md` stays in the change folder and is committed with the change. Closing re-checks its hashes.

## The Review section

`## Review` comes right after `## Context` in every SMALL and FEATURE plan. It holds three subsections, in this order: `### Assumptions`, `### Files touched`, `### Risks`. Never put a `### T<n>:` heading in it: the plan band would read it as a task.

- **Assumptions.** An assumption is a choice that changes what lands in the repo, or what the user must do, and that no confirmed gate item (problem, stories or cases, approach, out of scope) and no `## Decisions` row pins down. Find them with one tracing pass after the tasks are written:
  - every path in the union of the tasks' Files traces to the approach, a story or case, or a Decisions row;
  - every line of `## Conventions` you chose yourself (not copied from AGENTS.md, CLAUDE.md or the constitution);
  - every default nobody asked about: a name, a limit, a migration path, a version bump, a docs or changelog edit;
  - in the FEATURE lane, when `extras` lacks `web-research`, the first line is `- A1: State of the art not surveyed (Web research unchecked): <the assumption this leaves untested>. Tasks: none.`

  Whatever does not trace becomes an `A<n>` line, numbered from A1, naming the tasks that carry it and the obvious alternative.
- **High impact.** Tag an assumption `[high]` when it is one of: a file outside the areas confirmed at the gate; a new or changed public interface or name; a new dependency; a deleted or moved file. Everything else (a version bump, wiki, README or changelog edits, a default inside one task) is routine and gets no tag. `/grill` asks the `[high]` ones before approval; routine ones are only listed.
- **Files touched.** One line per module or directory, from the union of the tasks' Files. A line that exists only because of an assumption ends with its A-ID.
- **Risks.** At most 3, each at most 3 lines with its reason and mitigation, then one `- Riskiest task: T<n> <title>, because <reason>.` line. A risk past the top 3 that an executor must know about goes into that task's Don't list.
- **After the user decides.** An assumption the user changed reads `A<n> changed: <new choice> (user's choice). Tasks: ...`. One they dropped reads `A<n> changed: dropped (user's choice)`.

## Sections by mode and lane

| Section | Classic mode | SDD mode |
| --- | --- | --- |
| Context, Review | always (SMALL and FEATURE) | always (SMALL and FEATURE) |
| User stories / Test cases | FEATURE: User stories; SMALL: Test cases | FEATURE: User stories; SMALL: Test cases; every ADDED or MODIFIED R-ID is in a story's Refs line |
| Areas touched, Constitution check, Spec delta, Decision records | omit | always |
| Theory | only when the constitution has a theory principle (otherwise omit) | only when the constitution has a theory principle (otherwise omit) |
| Tolerances | when a test asserts a computed number, otherwise "None: ..." | when a test asserts a computed number, otherwise "None: ..." |
| Closing | final checks, frozen-test hashes and manual checklist, `status: done`, `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" check <slug>` then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/grill/changes.sh" archive <slug>`, commit (no spec steps) | all seven steps |
| Commit | always; the paths come from every task's Files plus `docs/changes/archive/YYYY-MM-DD-<slug>` and, when it exists, `prototypes/archive/YYYY-MM-DD-<slug>` (name the old `docs/changes/<slug>` path too only if it was already tracked: `git ls-files docs/changes/<slug>` prints something) | always; the paths come from every task's Files plus `docs/changes/archive/YYYY-MM-DD-<slug>` and, when it exists, `prototypes/archive/YYYY-MM-DD-<slug>` (name the old `docs/changes/<slug>` path too only if it was already tracked: `git ls-files docs/changes/<slug>` prints something) |

- **TRIVIAL**: no plan file; one chat message (in plan mode, the same lines in the plan-mode file).
- **SMALL**: at most 3 tasks (tests, code, apply delta); Decisions, Out of scope, and the Assumptions and Risks of Review may each be one line or "none"; Files touched is always filled.
- **FEATURE**: every section, and the `extras` frontmatter field.

**Backlog card.** When the frontmatter has `card: I-NN` (or a list), the plan is wired to the idea graph (`../propositions/BACKLOG-FORMAT.md`). Let `<backlog>` be `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/propositions/backlog.sh" -b docs/BACKLOG.md`: principia sets `PRINCIPIA_ROOT` to its own folder in every session (`hooks/register.tsx`), so the plan calls the loaded version's script and holds no absolute path.

- **Gate.** The first row of `## Execution waves` is `| 0 | none | `<backlog> start <cards>` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |`.
- **Conventions.** The plan's `## Conventions` gets two lines. (a) Before each wave, read the `#plan/` of every other card carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list. (b) A failing build or test in a file outside this plan's Files is not fixed: run `<backlog> ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `<backlog> link <card> touches <other> <file>`.
- **Closing.** A step right before the commit: `<backlog> move <id> done docs/changes/archive/YYYY-MM-DD-<slug>` for each card (the archive path always, since Closing archives in every mode); this also removes `#executing/`. Check: `awk '/^## /{c=$0} /\*\*I-NN\*\*/{print c}' docs/BACKLOG.md` → `## Done`. `## Commit` lists `docs/BACKLOG.md`.
- **Abandoned plan.** A plan abandoned mid-execution: `<backlog> release <cards>`.

**ID check (SDD mode).** The first row of `## Execution waves` is `| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/definitions/ids.sh" check` exits 0; on exit 1 print its output, dispatch nothing, and ask the user to renumber this plan's IDs |`. With a backlog card, both commands go in that one row: `backlog.sh start` first, then `ids.sh check`.

**Prototype worktrees.** When the change's `tree.md` lists a `tot/<slug>/<letter>` worktree under `## Prototypes`, `## Closing` gets a step right before the commit: for each one still in `git worktree list`, `git worktree remove <path>` and `git branch -D tot/<slug>/<letter>`; then `git branch --list 'tot/<slug>/*'` → no output.

In classic mode the commit policy comes from the project's AGENTS.md/CLAUDE.md, or by default the commit block described in `../laws/CONSTITUTION-FORMAT.md` (Principles principia parses).

## Rules for the tasks

- **Self-contained.** No "as discussed", "the approach above", or references to the interview. Repeat the fact the task needs instead of pointing at it.
- **Repo-relative paths and exact names.** Every file is written relative to the repository root (`hooks/register.tsx`, never `/home/<name>/…/hooks/register.tsx`), every command runs from the root (no `cd <root> &&`), and principia's own scripts are called as `"${PRINCIPIA_ROOT:?principia is not loaded}/skills/…"`. Every function, type and command is spelled out. When the task creates something, show its shape (signature, schema, an example).
- **Where files go.** A task that writes a prototype, mockup, render, image, video, model or any binary puts it under `prototypes/<slug>/`; working files (hand-offs, check scripts, hashes, notes) go under `docs/changes/<slug>/notes/`. Its Files list names those paths.
- **One concern per task.** About 1–3 files and a change a reviewer can read in a few minutes. Split anything larger.
- **Parallel tasks never share a file.** Tasks in the same wave touch disjoint files; otherwise they go in different waves.
- **Pick the cheapest model that can do it**:
  - `haiku` / `principia:executor-fast`: mechanical work with no judgement: a spelled-out edit, a rename, boilerplate from a template, moving text.
  - `sonnet` / `principia:executor`: the default for ordinary implementation.
  - `opus`: only when the task needs design judgement that cannot be specified in advance. Write why under the model line. A plan with many opus tasks is under-specified: specify more instead.
- **Verify is a command.** Prefer one that exits non-zero on failure (a test, a type check, a grep that must match). Give the expected output.
- **Acceptance criteria are facts, not hopes.** "`parse('')` returns `[]`", not "parsing works".
- **The Don't list is real.** Always include "Edit files not listed under Files"; add what the executor is likely to be tempted to do (refactor nearby code, change a public interface, add a dependency, update snapshots).
- **Waves follow dependencies.** A task's wave comes after every task it depends on. The gate says what the orchestrator checks before releasing the next wave.
- **Final verification covers every story.** An automated story by its acceptance test; a manual story by a line of the manual checklist.
- **Tests first.** Every story (FEATURE), every case (SMALL), every ADDED or MODIFIED requirement and every theory equation the plan implements is covered by a test task in an earlier wave than its implementation. A test task's title ends in `(red)`. It copies each case's Input, Expected and Tolerance verbatim into the tests and never runs the code to obtain an expected value. It writes the stubs of the interface the tests call (signature, types, docstring, body `raise NotImplementedError` or the language's equivalent, which the task names) and lists them under Files.
- **A valid red.** The test task's Verify states which red it expects. New behaviour: every new test is collected and fails with `NotImplementedError` from a stub, or with an assertion. A bug fix: the reproducing case fails on its assertion, and the message shows today's wrong value. An import error, a collection error, a syntax error or a new test that passes is not red: the task has failed. The orchestrator records each valid red in `red.md` (see The red record).
- **Frozen tests, green, then stop.** The implementation task's Don't list includes "Edit, overwrite or regenerate the test files written by T<n>, with any tool, Bash included" and "Loosen a tolerance". It replaces the stubs and ends at green. Cleanup is a separate refactor task in a later wave, planned only for a concrete reason; its Verify is "the same tests still pass" and its Don't list carries the same test files.
- **Expected values have an origin.** Each case's Origin is one of: `analytic` (exact by hand), `published` (the paper or book, with table or figure), `reference` (another implementation, with name and version, e.g. `scipy.signal.correlate` 1.14), `property` (an invariant, a bound, a symmetry, or a distribution under the null with its seed and band), `user` (a value the user gave). The output of the code being written is never an expected value: no snapshot, no golden file generated from it, no "ran it and got this".
- **Quote the contract.** A task that tests or implements a requirement quotes its R-line in full, plus the equations it needs (with their `docs/theory/<topic>.md eq. (n)` citation) and the tolerances from `## Tolerances`. Executors read nothing but their task and Conventions; test docstrings cite the R-ID and the equation.
- **The last task applies the delta** (SDD mode; `haiku` / `principia:executor-fast`). Its Instructions give, verbatim: each ADDED line and the group it goes to; each MODIFIED Was/Now pair; each REMOVED line to delete and the resulting `Retired:` line; the full text of each D-entry to append to `docs/DECISIONS.md` (and any `## Open` bullet to delete); the index and glossary edits. Its Acceptance criteria include "If a Was line or a REMOVED line is not found verbatim, stop with BLOCKED". Its Verify is the greps of Closing step 1. Its Don't list includes "Reword any line".
