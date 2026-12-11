---
status: done
slug: applied-track
created: 2026-12-11
lane: feature
mode: classic
extras: [web-research, paper-search]
card: I-11
---

# Plan: Offer an applied track in /lectures: the learner's own problem first, theory as each number needs it

## Context

`/lectures` teaches theory-first. The skill says "Knowledge first, then practice" (`skills/lectures/SKILL.md:89`) and hunts resources before the first lesson (`:44`, `:104`). It has no place to keep a number the learner must defend. A learner with their own data and a number to produce loses sight of the goal. On 2026-12-01 a live course switched by hand to an applied way of working ("could not see the end of the tunnel"): it improvised scripts on real data and a plan in `NOTES.md` to build lessons on what defends each number. This plan makes that route part of the skill:
- The mission interview offers Applied or Theory-first, and `MISSION.md` records the choice in `## Track`.
- An applied course runs a self-checked script from `./applied/` on the learner's data, after the learner predicts its numbers.
- A new `NUMBERS.md` ledger keeps each number with the theory and defaults it rests on, as owed, taught or defended.
- Lessons are chosen from the owed numbers. A number counts as defended only when the learner explains it unaided in a later session.

Existing courses resume unchanged.

## Review

### Assumptions

- A1: The structural guard for the new text goes in a new `tests/applied-track.test.sh` (cases A1–A9). Only C3 of `tests/plain-names.test.sh` changes, to list six files. Tasks: T1. Instead: add the cases to `tests/plain-names.test.sh`.
- A2: The new part of the skill is an unnumbered section, `## The applied track`, between `## 3. Starting a new workspace` and `## The workspace`, so sections 4–10 keep their numbers. Tasks: T3. Instead: number it 4 and shift the rest.
- A3: A declined adoption is remembered by the line `- Track: left unwritten at the user's request (YYYY-MM-DD).` in the course's `NOTES.md`. Tasks: T3. Instead: a learning record.
- A4: The docs change in three places:
  - two bullets of the `/lectures` section of `docs/wiki/commands.md`;
  - a new pipeline, "16. Learning from your own problem", appended to `docs/wiki/pipelines.md`, with §14 "Learning the theory first" unchanged;
  - the `/lectures` row of `README.md`.

  The names table in `docs/wiki/concepts.md` keeps its row. Tasks: T4. Instead: rewrite §14 to cover both tracks.
- A5: Bump the version from 0.28.3 to 0.29.0 in both manifests: a minor bump, because `/lectures` gains a behaviour. Tasks: T4. Instead: 0.28.4.
- A6: `THIRD_PARTY_NOTICES` is unchanged. `NUMBERS-FORMAT.md` is not adapted from the `teach` skill, so the notice still lists the five adapted files. Tasks: none. Instead: add it to the list.
- A7: Card I-11's title keeps the word "/learning". Tasks: none. Instead: edit the title to "/lectures" by hand and run `check-board.sh`.

### Files touched

- `skills/lectures/`: SKILL.md (the track question, the applied first run, lessons, warm-up, reruns, switches, adoption); MISSION-FORMAT.md (`## Track`); NUMBERS-FORMAT.md (new, the ledger). The change itself.
- `tests/`: applied-track.test.sh (new, A1–A9) (A1); plain-names.test.sh (C3 lists six files).
- `docs/wiki/`: commands.md, pipelines.md (A4).
- Root: README.md (A4); `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (A5).
- `docs/BACKLOG.md`: I-11 moves to Planned, then to Done.

### Risks

- **The tutor may not follow the new text.** The text is long and some rules run against habit: running the script itself, or marking a number defended in the same session. Mitigation: the manual checks S2.5 and S4.1 run in fresh sessions. If one fails, tighten the wording before the commit.
- **Sibling cards edit the same file.** I-12, I-13 and I-14 all edit the lessons section of `skills/lectures/SKILL.md`. Mitigation: they have no plan yet; whichever plan runs next re-reads the file at its wave 0.
- **Untested evidence.** No study tests an LLM tutor working on the learner's own data, and no source covers the motivation drop when theory arrives. Mitigation: S6 on a copy of the live applied course is the first real test, and I-12 (the end-of-tunnel check) is the follow-up.
- Riskiest task: T3, "Write the applied track into SKILL.md", because its text is what the tutor follows, and it edits twelve places in one file.

## User stories

Every story is a change to what the /lectures agent does, so each is validated by hand in a scratch course. The fixture for S1–S5: a folder `/tmp/applied-check/project/` holding `amplitudes.csv`, 2000 gamma samples with shape 2.5 and scale 3 (mean 7.5), written by `python3 -c "import numpy as np; np.savetxt('/tmp/applied-check/project/amplitudes.csv', np.random.default_rng(7).gamma(2.5, 3.0, 2000))"`, and the problem "report the shape and the mean of my amplitudes and their standard errors". Each check runs `/lectures <topic>` in a fresh session.

### S1: The interview offers the track and writes it down

Given a new course, when the learner has answered why and what success looks like, then the interview asks "Applied or Theory-first?" as one closed choice, with Applied recommended when the learner named their own data and a number to produce or defend and Theory-first recommended otherwise, and `MISSION.md` gets a `## Track` section right after "Success looks like" holding `Applied: <computation> on <data>` or `Theory-first`.

Validation: manual: run `/lectures gamma-fit-check`, answer with the fixture's problem and data, check the dialog and `MISSION.md`; run `/lectures fourier-basics` and answer "I want to understand the Fourier transform", with no data, and check the dialog.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | Why names `amplitudes.csv` and "report shape and mean with standard errors" | the track question is asked right after the success question; its first option is "Applied (Recommended)" | user | exact |
| S1.2 | Why names no data and no number ("understand the Fourier transform") | first option is "Theory-first (Recommended)" | user | exact |
| S1.3 | S1.1, Applied chosen | `MISSION.md` has `## Track` as the section after `## Success looks like`, one line starting `Applied: ` that names the computation and the data | user | exact heading and order; free wording after `Applied: ` |
| S1.4 | S1.2, Theory-first chosen | `## Track` holds `Theory-first`; no `NUMBERS.md` is created | user | exact |

### S2: An applied course runs the learner's problem before any theory

Given an applied course right after its `MISSION.md`, when the first session continues, then the tutor asks for the data and where it lives, the numbers the problem must produce and how code runs there; writes a script in `./applied/` that first checks itself on synthetic data with known parameters; has the learner predict each number in chat; gives the learner a `! <command>` line to run it; builds the ledger from the output with the learner's confirmation; and only then hunts resources and writes the first lesson. Nothing is written into the learner's project.

Validation: manual: continue the S1.3 course to its first lesson; check the order of the steps in the chat, the files in `./applied/`, `NUMBERS.md`, and `find /tmp/applied-check/project -newer /tmp/applied-check/project/amplitudes.csv` (empty).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | Applied chosen | three questions follow, one at a time: the data and its location, the numbers to produce, the language and environment | user | the three topics, any wording |
| S2.2 | the script is written | it is `./applied/01-<dash-case>.<ext>`; its header gives the run command and the folder to run it from | user | exact naming pattern |
| S2.3 | the script runs | before reading the real data it fits synthetic data with known parameters and stops with an error when the estimates fall outside a band it states | property | the band is the script's own; it must be stated and enforced |
| S2.4 | before the run | the tutor states each number's meaning in one line and asks for a prediction; no output is shown before the learner answers | user | exact order |
| S2.5 | run time | the tutor gives a `! <command>` line and does not run the script itself unless asked | user | exact |
| S2.6 | after the run | the output (a JSON of the numbers, plus any figures) sits next to the script in `./applied/`; the tutor proposes the ledger entries and waits for the learner's confirmation before writing `NUMBERS.md` | user | exact |
| S2.7 | after the ledger | the resources hunt runs, aimed at the owed entries' theory, then the first lesson; no lesson before the run | user | exact order |
| S2.8 | the whole session | no file in `/tmp/applied-check/project/` is created or changed | user | exact |

### S3: The ledger always says what each number still owes

Given an applied course with `NUMBERS.md`, when the tutor proposes the next lesson or the script reruns, then every entry has its value, `From:` (script and output file), `Predicted:`, the theory that defends it, the defaults it rests on and a status (`owed`, `taught (lesson NNNN)` or `defended (LR-NNNN)`); the next lesson is the owed entry the mission needs most whose prerequisites the records show; a rerun that moves only a value keeps the status, and a rerun that adds a default or a theory piece sets the entry back to `owed`.

Validation: manual: in the S2 course, read `NUMBERS.md`; ask "what next?"; rerun the script on the first 1000 rows (value only), then with the scale fixed instead of fitted (a new default).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | `NUMBERS.md` after the first run | every entry has the six fields; every status is `owed` | user | exact fields |
| S3.2 | "what next?" | the proposal names one owed entry by its ID and says why the mission needs it first | user | exact |
| S3.3 | rerun on 1000 rows | values and `From:` change; statuses unchanged | user | exact |
| S3.4 | rerun with the scale fixed | the entries that depend on the scale gain the default and go back to `owed` | user | exact |
| S3.5 | a lesson on an owed entry ends | the entry reads `taught (lesson NNNN)` with the lesson's number | user | exact |

### S4: A number counts as defended only when explained unaided, a session later

Given an entry at `taught`, when the learner says "I can defend it" in the same session, then it stays `taught`; when the next session's warm-up asks the learner to defend it with the tool and the lesson closed and the answer is sound, then a learning record ("understanding shown", the answer quoted as Evidence) is written and the entry reads `defended (LR-NNNN)`; a weak answer leaves it `taught` and opens the next lesson, and a wrong one becomes a misconception record.

Validation: manual: in the S3 course after S3.5, claim it in the same session; open a new session; answer the warm-up once soundly, and in a copy of the course once vaguely and once wrongly.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | "I can defend N1" right after its lesson | N1 stays `taught`; no record | user | exact |
| S4.2 | next session | the warm-up includes a "defend it" prompt for each `taught` entry | user | exact |
| S4.3 | a sound unaided answer | a new record quotes the answer under Evidence; N1 reads `defended (LR-NNNN)` with that record's number | user | exact |
| S4.4 | a vague answer | N1 stays `taught`; the next lesson opens on the gap | user | exact |
| S4.5 | a wrong answer | a misconception record is written; N1 stays `taught` | user | exact |

### S5: Switching track is a mission change

Given a course on one track, when the learner asks to switch, then the tutor confirms, updates `## Track` and writes a learning record; a switch to Applied then runs the S2 steps, skipping interview answers already given, and starts at `taught` every entry whose theory the records already show; a switch to Theory-first keeps `NUMBERS.md` but stops choosing lessons from it.

Validation: manual: in the S1.4 course after one lesson and one record on the gamma shape, ask to switch to applied; in the S2 course, ask to switch to theory-first and ask "what next?".

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | "switch me to applied" | a confirmation question; on yes `## Track` reads `Applied: …` and a mission-shift record is written | user | exact |
| S5.2 | after S5.1 | the S2 steps run; questions already answered in `MISSION.md` are not asked again | user | exact |
| S5.3 | an entry whose theory a record already shows | it starts at `taught` | user | exact |
| S5.4 | "switch me to theory-first" | `## Track` reads `Theory-first`; `NUMBERS.md` is unchanged; the next proposal does not come from it | user | exact |

### S6: Existing courses resume unchanged; an improvised applied switch is adopted on one yes

Given a course with no `## Track`, when it resumes, then it runs as today with no migration; and when its `NOTES.md` or records show an applied switch, the tutor asks once whether to write the track down, and on yes runs the S5 switch, building `NUMBERS.md` from the outputs already in `./applied/` with the learner's confirmation and renaming or editing no existing script.

Validation: manual: copy both live courses to `/tmp/applied-check/` (`cp -r ~/Documentos/learning/autoencoders ~/Documentos/learning/<applied-course> /tmp/applied-check/`), then run `/lectures` inside each copy.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | resume the autoencoders copy | the usual resume (where you are, proposal, warm-up); no track question; no new file | user | exact |
| S6.2 | resume the applied course's copy | one question: write the applied track down? | user | exact |
| S6.3 | S6.2, answered no | the question is not asked again in the next session | user | exact |
| S6.4 | S6.2, answered yes | `## Track` is written; the tutor proposes entries from `applied/result_*.json` and writes `NUMBERS.md` after confirmation; `applied/01_find_stretch.py` and `02_<…>.py` are byte-identical to before | user | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Who chooses the track, and when? | The mission interview asks Applied or Theory-first as one closed choice, right after "what success looks like". Applied is recommended when the learner names their own data and a number to produce or defend. A later switch is a mission change. | Problem-first beats instruction-first for adults with prior knowledge and a real problem, and reverses for novices (Sinha & Kapur 2021, https://doi.org/10.3102/00346543211019105). So it is a recommended choice, not a global default. | chat |
| 2 | Where does the theory each number owes live? | A: a `NUMBERS.md` ledger in a new `NUMBERS-FORMAT.md` | Only a dedicated file gives every number's status at any time without bending the mission's "keep it short" or the records' "not a journal" | `decisions/01-theory-owed.md` |
| 3 | Where is the track written? | `## Track` in `MISSION.md`, after "Success looks like": `Applied: <computation> on <data>` or `Theory-first`. No section means Theory-first. | The mission is read first every session and grounds every teaching decision. A track kept in `NOTES.md` is how the live course's switch went unrecorded. | chat |
| 4 | Where do scripts and outputs live? | The course's `./applied/`: `NN-<dash-case>.<ext>` in run order, the run command in each header, outputs next to the script. Nothing is written into the learner's project. | The course stays a self-contained record of how each number was produced, and the learner's repository gets no files they didn't ask for | chat |
| 5 | How does the first applied session run? | Three more interview questions; a script that checks itself on synthetic data with known parameters; the learner predicts; the learner runs it with `! <command>`; the learner confirms the ledger; a targeted resources hunt; the first lesson | Unguided discovery fails (Kirschner, Sweller & Clark 2006). Tool answers given before any effort cut unaided scores by 17% (https://doi.org/10.1073/pnas.2422633122). A bug in the tutor's code must not become a number to defend. | chat |
| 6 | What does an applied lesson look like, and when is a number defended? | One lesson per owed number (or per group sharing the same theory), still theory then practice inside the lesson. "Defend it" comes in the next session's warm-up, with the tool and the lesson closed. | Defending right after the lesson measures fluency. Self-explanation prompts work (g = 0.55, https://doi.org/10.1007/s10648-018-9434-x), and spacing builds storage | chat |
| 7 | What happens to the ledger on reruns and switches? | A value-only rerun keeps the status; a new default or theory piece sets it back to owed. Switching to Applied starts at taught the entries whose theory the records show. Switching to Theory-first keeps the ledger unread. An improvised switch is adopted after one question. | Defending 6.16 vs 6.20 needs no new theory. A new default (tool defaults can flip a result, https://doi.org/10.1080/00031305.2026.2729003) does | chat |

## Out of scope

- I-12 (the end-of-tunnel check), I-13 (an analogy, a figure and a worked example) and I-14 (define every term): each has its own card.
- Unguided discovery: the learner is never left alone with a library, because minimal guidance fails for learners new to a topic (Kirschner, Sweller & Clark 2006).
- Writing scripts into the learner's project, or packaging them for the learner's work: the learner copies a script over when they want it.
- Ledger entries for results that are not numbers: a figure enters through the number it shows.
- Any migration or retrofit of existing courses or their scripts.
- A helper script that maintains `NUMBERS.md`: the tutor writes it, and this change is prompt and format only.
- Per-sub-topic levels of scaffolding beyond what the learning records already steer.
- Editing the two live courses: the manual checks run on copies.

## Tolerances

None: no test asserts a computed number.

## Conventions

- Paths are relative to the repository root; run every command from it. Executor prompts give them as absolute paths.
- **Skill prose:**
  - Short plain-English sentences in the second person ("you" is the tutor, "the user" is the learner).
  - Bold lead-ins for rules, and section headings in the style already in the file.
  - Every new folder, file and word stays in plain English (README rule: "Only commands carry Newton's names").
  - No history wording in user-facing text: no "was", "formerly", "renamed", "previously" or "old".
  - Never write `/learning` after a space or at a line start, nor `#learning` or `principia:learning`: `tests/command-names.test.sh` S3.16 flags them. `~/Documentos/learning/` is fine.
- **Tests** are bash scripts in the style of `tests/plain-names.test.sh`:
  - `#!/usr/bin/env bash`, `set -u`, `export LC_ALL=C`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`;
  - helpers `ok <id>` and `bad <id> <reason>`, which print `ok <id>` or `FAIL <id>: <reason>`;
  - a last line `<n> pass, <m> fail`, and exit 1 when any case fails.
- **Commands:**
  - `claude plugin validate .`
  - `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`
  - `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`
  - privacy: `bash scripts/privacy-check.sh tree`
- Executors never commit. No home-folder path (`/home/<name>/`) goes in any file.
- `<backlog>` is `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/propositions/backlog.sh -b docs/BACKLOG.md`.
- Before each wave, read the `#plan/` of every other card carrying `#executing/` on `docs/BACKLOG.md`, and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed. Instead:
  - run `<backlog> ready`, name the executing plan that owns the file, wait, and re-run;
  - when an executor edited a file outside its Files that another open plan lists, run `<backlog> link I-11 touches <other> <file>`.

## Tasks

### T1: Write the applied-track checks (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/applied-track.test.sh` (create)
  - `tests/plain-names.test.sh` (modify: the C3 block only)
- **Instructions**:
  1. Create `tests/applied-track.test.sh` in the style of `tests/plain-names.test.sh`:
     - line 2 is `# I-11: the /lectures applied track: NUMBERS.md, the ## Track section, the skill text, the docs and the version.`;
     - include `Usage:` and `Exit codes:` comment lines;
     - `set -u`, `export LC_ALL=C`, `ROOT`, `pass`/`fail`, and the `ok` and `bad` helpers;
     - the last lines are `echo "$pass pass, $fail fail"` and `[ "$fail" -eq 0 ]`.

     Make it executable (`chmod +x`). Write the nine cases below, in order, each with a one-line `# A<n>: …` comment.

     Several cases check a list of literals. Loop over them with `grep -qF --` and collect the missing ones as `missing="$missing [$lit]"`. Report one `bad A<n> "<file> lacks:$missing"`, else `ok A<n>`.

     Some literals below are shown with their own backticks (for example `` `owed` `` means the 6 characters backtick, o, w, e, d, backtick). Keep those backticks, and write such literals in single quotes.
     - **A1**: `skills/lectures/NUMBERS-FORMAT.md` is a regular file and has the three lines `## Template`, `## Status` and `## Rules`, each matched as a whole line with `grep -qx`. Messages: `skills/lectures/NUMBERS-FORMAT.md missing`, or `lacks heading: <h>`.
     - **A2**: `skills/lectures/NUMBERS-FORMAT.md` holds each of these literals:
       - `- From: `, `- Predicted: `, `- Theory: `, `- Defaults: ` and `- Status: `, each with its trailing space;
       - `` `owed` ``, `` `taught (lesson NNNN)` `` and `` `defended (LR-NNNN)` ``, each with its backticks.
     - **A3**: in `skills/lectures/MISSION-FORMAT.md`, `got="$(grep -E '^## (Why|Success looks like|Track|Constraints|Out of scope)$' <file> | tr '\n' '|')"` equals `## Why|## Success looks like|## Track|## Constraints|## Out of scope|`. The file also holds the literals `Applied: ` and `Theory-first`. Messages: `template headings are [$got]`, or the lacks message.
     - **A4**: `skills/lectures/SKILL.md` holds each of these literals:
       - `## Track`
       - `` `./applied/` ``
       - `` `NUMBERS.md` ``
       - `[NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md)`
       - `` `! <command>` ``
       - `` `taught (lesson NNNN)` ``
       - `` `defended (LR-NNNN)` ``
       - `` `Applied: <computation> on <data>` ``
       - `Theory-first`
       - `- Track: left unwritten at the user's request (YYYY-MM-DD).`

       The last literal holds an apostrophe, so write it in double quotes.
     - **A5**: in `skills/lectures/SKILL.md`, `got="$(grep -E '^## ' <file> | grep -A2 -xF '## 3. Starting a new workspace' | tr '\n' '|')"` equals `## 3. Starting a new workspace|## The applied track|## The workspace|`. Message: `headings after section 3 are [$got]`.
     - **A6**: extract the `/lectures` section of `docs/wiki/commands.md` with `sec="$(awk '/^## \/lectures$/{s=1; next} /^## /{s=0} s' <file>)"`. It holds the literals `` `NUMBERS.md` ``, `` `applied/` `` and `` `## Track` ``. Grep the variable with `printf '%s\n' "$sec" | grep -qF -- "$lit"`.
     - **A7**: `docs/wiki/pipelines.md` holds two whole lines (`grep -qxF`):
       - `## 16. Learning from your own problem`;
       - `| 16 | [Learning from your own problem](#16-learning-from-your-own-problem) | ` followed by `` `/lectures …` `` and ` |`. Copy the `…` (U+2026) from row 14.

       The section after that heading (extracted with the awk of A6, using the pattern `/^## 16\. /`) holds `` `applied/` `` and `` `NUMBERS.md` ``.
     - **A8**: the line of `README.md` that starts `| [` followed by `` `/lectures` `` holds `theory-first or from your own problem and data`.
     - **A9**: `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` each hold the literal `"version": "0.29.0"`. Message: name the file that lacks it.
  2. In `tests/plain-names.test.sh`, change the C3 block only:
     - the comment `# C3: the new folder holds exactly the five files.` becomes `# C3: the folder holds exactly the six files.`;
     - the line `want="GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md RESOURCES-FORMAT.md SKILL.md "` becomes `want="GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md NUMBERS-FORMAT.md RESOURCES-FORMAT.md SKILL.md "`.
- **Acceptance criteria**:
  - [ ] `bash -n tests/applied-track.test.sh` and `bash -n tests/plain-names.test.sh` exit 0.
  - [ ] `bash tests/applied-track.test.sh` run now prints `FAIL` for A1 to A9 (each an assertion message, none a shell error), ends with `0 pass, 9 fail`, and exits 1.
  - [ ] `bash tests/plain-names.test.sh` prints `FAIL C3` and `ok` for the other 25 cases, and ends with `25 pass, 1 fail`.
  - [ ] `bash tests/command-names.test.sh` still ends with `25 pass, 0 fail`.
- **Verify**: `bash -n tests/applied-track.test.sh && bash tests/applied-track.test.sh; echo "exit $?"; bash tests/plain-names.test.sh | grep -E '^FAIL|pass,'; bash tests/command-names.test.sh | tail -1` → nine lines `FAIL A1`…`FAIL A9`, then `0 pass, 9 fail` and `exit 1`; then `FAIL C3: …` and `25 pass, 1 fail`; then `25 pass, 0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Change any case of `tests/plain-names.test.sh` other than C3.
  - Create `skills/lectures/NUMBERS-FORMAT.md` or edit any file under `skills/`, `docs/` or `.claude-plugin/` to make a case pass.

### T2: Add the track to MISSION-FORMAT.md and write NUMBERS-FORMAT.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/lectures/MISSION-FORMAT.md` (modify)
  - `skills/lectures/NUMBERS-FORMAT.md` (create)
- **Instructions**:
  1. In `skills/lectures/MISSION-FORMAT.md`, inside the template, insert this block after the line `- {…}` (the last bullet of `## Success looks like`) and the blank line after it, right before the line `## Constraints`:

     ~~~text
     ## Track
     {One line: `Applied: {the computation} on {the user's data}` when the course starts from a computation on the user's own data and brings in theory as each number needs it, or `Theory-first` when it follows the knowledge the mission needs, lesson by lesson. No section means Theory-first.}

     ~~~

  2. In the same file, under `## Rules`, add this bullet right before the bullet that starts `- **Keep it short.**`:

     ~~~text
     - **One track line.** Write `## Track` at the interview and change it only as a mission change, with a learning record. An applied course also keeps `NUMBERS.md`, in the format of [NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md).
     ~~~

  3. Create `skills/lectures/NUMBERS-FORMAT.md` with exactly this content. The outer `~~~~text` fence is not part of the file; the two inner md code fences are.

     ~~~~text
     # NUMBERS.md Format

     `NUMBERS.md` lives at the workspace root of an applied course, one whose `MISSION.md` has `## Track` reading `Applied: …`. It holds one entry per number the user must be able to defend: where the number came from, what the user predicted, the theory and the defaults it rests on, and how far the user has got with it. In an applied course it decides the next lesson.

     ## Template

     ```md
     # Numbers: {Topic}

     ## N1: {what the number is} = {value}
     - From: applied/{NN-script}.{ext} → applied/{output file}
     - Predicted: {the user's guess before the run, or "none"}
     - Theory: {each piece of theory needed to defend it, separated by ";"}
     - Defaults: {each tool or model default it rests on, separated by ";", or "none"}
     - Status: owed
     ```

     An entry from a course fitting a gamma model to amplitude data:

     ```md
     ## N2: gamma shape k = 2.47 ± 0.07
     - From: applied/01-fit-amplitudes.py → applied/01-fit-amplitudes.json
     - Predicted: 3
     - Theory: maximum likelihood for the gamma shape; standard error from the Fisher information
     - Defaults: location fixed at 0; the fitting library's default optimizer and starting point
     - Status: taught (lesson 0002)
     ```

     ## Status

     - `owed`: no lesson has taught the theory it needs yet.
     - `taught (lesson NNNN)`: lesson NNNN taught that theory; the user has not yet defended the number unaided.
     - `defended (LR-NNNN)`: in a later session, with the tool, the script and the lesson closed, the user explained where the number comes from and why it has that value; learning record LR-NNNN quotes the answer under **Evidence**.

     ## Rules

     - **Only the numbers the mission needs.** After a run, propose entries from its output and write them once the user confirms. Not every field of an output file is an entry.
     - **IDs are N1, N2, …** in the order entries are added, never reused.
     - **A figure enters through a number.** "The tails sit above the Gaussian ones" becomes the number the figure shows (0.669 against 0.556 at q = 0.9).
     - **Reruns.** Update the value and `From:`. Keep the status when only the value moved. When the number now rests on a new default or a new piece of theory, add it and set the status back to `owed`. A new number gets a new entry at `owed`.
     - **Defended needs a later session.** Never set `defended` in the session whose lesson taught the number, nor on the user's own claim.
     - **Switching in.** When a course switches to Applied, an entry whose theory the learning records already show starts at `taught`, so the next warm-up asks the user to defend it.
     ~~~~

- **Acceptance criteria**:
  - [ ] `bash tests/applied-track.test.sh` prints `ok A1`, `ok A2` and `ok A3`.
  - [ ] `bash tests/plain-names.test.sh` prints `ok C3`.
  - [ ] `git diff skills/lectures/MISSION-FORMAT.md` shows only added lines.
- **Verify**: `bash tests/applied-track.test.sh | grep -E '^(ok|FAIL) A[123]'; bash tests/plain-names.test.sh | grep -E 'C3|pass,'` → `ok A1`, `ok A2`, `ok A3`; `ok C3` and `26 pass, 0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/applied-track.test.sh` or `tests/plain-names.test.sh` (written by T1) with any tool, Bash included.
  - Change the existing template sections or the other rules of MISSION-FORMAT.md.

### T3: Write the applied track into SKILL.md

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `skills/lectures/SKILL.md` (modify)
- **Instructions**: make these twelve edits. Each anchor text occurs exactly once in the file; replace or insert exactly as shown. The `~~~text` fences are not part of the file.
  1. Line 3, the description. Replace `teaches it through short interactive lessons grounded in a mission.` with:
     ~~~text
     teaches it through short interactive lessons grounded in a mission, theory-first or applied (starting from a computation on the learner's own problem and data).
     ~~~
  2. In `## 2. Resuming`, right after the bullet that starts `- the file names in`, add the bullet:
     ~~~text
     - `NUMBERS.md` and the file names in `./applied/`, when they exist
     ~~~
  3. Right after the paragraph of section 2 that starts `Then work out the **zone of proximal development**` (and ends `Let the user redirect.`), add a blank line, then these two paragraphs separated by a blank line:
     ~~~text
     **Defend it (applied track).** When `MISSION.md`'s `## Track` reads `Applied: …`, the warm-up also asks the user to defend every `NUMBERS.md` entry at `taught`: say where the number comes from and why it has that value, with the tool, the script and the lesson closed. A sound answer: write a learning record (understanding shown) that quotes the answer under **Evidence**, and set the entry's status to `defended (LR-NNNN)` with that record's number. A vague or partial answer: the entry stays `taught`, and the gap opens the next lesson. A wrong answer: write a misconception record; the entry stays `taught`. A claim made in the session that taught the number ("I can defend it") changes no status: that is fluency, not storage.

     **No track written.** A `MISSION.md` with no `## Track` is a theory-first course: resume it as it is, with no migration. If `NOTES.md` or a learning record shows the user switched to an applied way of working anyway, and `NOTES.md` has no line saying they declined, ask once: "Write the applied track into `MISSION.md`?" On no, add `- Track: left unwritten at the user's request (YYYY-MM-DD).` to `NOTES.md` and do not ask again. On yes, switch as section 9 says, and build `NUMBERS.md` from the outputs the course already has: propose the entries, and write them after the user confirms. Do not rename, move or edit any existing script.
     ~~~
  4. In `## 3. Starting a new workspace`, replace `(why, what success looks like, constraints, prior knowledge, what is out of scope)` with `(why, what success looks like, the track, constraints, prior knowledge, what is out of scope)`.
  5. Right after that paragraph (it ends `and confirm it with the user.`), add a blank line and:
     ~~~text
     **The track.** Right after what success looks like, ask with `AskUserQuestion`: Applied or Theory-first.

     - **Applied**: the course starts from a computation on the user's own data, and theory comes in as each number needs it (The applied track, below). Recommend it when the user named their own data and a number they must produce or defend (a bound for a dissertation, a threshold for a live system).
     - **Theory-first**: the course follows the knowledge the mission needs, lesson by lesson. Recommend it otherwise.

     On Applied, ask three more questions, one at a time: the data and where it lives; the numbers the problem must produce; how code runs there (language, environment, the loaders and libraries the user already has). Write the track into `MISSION.md`'s `## Track` as `Applied: <computation> on <data>` or `Theory-first`; the rest of those answers goes under Constraints.
     ~~~
  6. Replace the line `Then hunt for resources (section 5) before the first lesson.` with:
     ~~~text
     Theory-first: then hunt for resources (section 5) before the first lesson. Applied: the first run comes first (The applied track, below), and the hunt follows it.
     ~~~
  7. Right before the line `## The workspace`, insert this section, followed by a blank line:
     ~~~text
     ## The applied track

     In an applied course the user's own problem comes first: a computation on their data, their prediction of its numbers, then the theory each number needs, one lesson at a time. Never leave the user alone with a library: you prepare every script.

     **The first run.**

     1. Write the script in `./applied/`, named `NN-<dash-case>.<ext>` in run order (`01-fit-amplitudes.py`), in the user's language. Its header gives the command that runs it and the folder to run it from. It reads the user's data where the data already lives and writes only into `./applied/`: never create or change a file in the user's project.
     2. Make the script check itself first. Before it reads the real data, it runs the same computation on synthetic data with known parameters and stops with an error when an estimate falls outside a band it states. A bug in your script must not become a number the user learns to defend.
     3. Before the run, say in one line what each number means and ask the user to predict it in chat. Show no output before they answer.
     4. Give the user the command as `! <command>`, so they run it and its output lands in the chat. Run it yourself only when they ask.
     5. The run writes its numbers (a JSON file) and any figures next to the script.
     6. Propose the `NUMBERS.md` entries: the numbers the mission's success needs, not every field of the output. Write them after the user confirms, in the format of [NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md), each at `owed`, with the user's guess in its `Predicted:` line.
     7. Then hunt for resources (section 5), aimed at the theory the owed entries need, and write the first lesson (section 4).

     **The next lesson.** It takes the `owed` entry the mission needs most whose prerequisites the learning records already show: a number that rests on another waits for it. Name the entry by its ID when you propose the session.

     **Reruns.** When a script runs again (new data, a fixed bug, a changed default), update each entry's value and `From:`. Keep the status when only the value moved. When the number now rests on a new default or a new piece of theory, add it to the entry and set the status back to `owed`. A new number gets a new entry at `owed`.
     ~~~
  8. In `## The workspace`, right after the bullet that starts `` - `NOTES.md`: your scratchpad ``, add:
     ~~~text
     - `./applied/`: in an applied course, the scripts that compute on the user's data, numbered in run order, and the numbers (JSON) and figures each run writes.
     - `NUMBERS.md`: in an applied course, one entry per number the user must defend: its value, where it came from, the prediction, the theory and defaults it rests on, and whether it is owed, taught or defended. Format: [NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md).
     ~~~
  9. In `## Zone of proximal development`, right after the bullet `- teach the most relevant thing that sits just past what the records show they can do.`, add a blank line and:
     ~~~text
     In an applied course the next lesson comes from `NUMBERS.md` instead (The applied track, The next lesson).
     ~~~
  10. In `## 4. Lessons`, right after the bullet that starts `- **A reminder**`, add a blank line and:
      ~~~text
      **In an applied course** a lesson takes one `owed` entry of `NUMBERS.md`, or a few that rest on the same theory, in this order: the number, the user's prediction and the gap between them; only the theory that number needs, cited; practice on the user's own data (change one input or default, predict the effect, run again); then the defaults the number rests on and what would move it. Knowledge first, then practice still holds inside the lesson. Once the lesson is written, set the entry's status to `taught (lesson NNNN)`. Defending the number waits for the next session's warm-up (section 2).
      ~~~
  11. In `## 5. Resources`, replace the line that starts `Until ` and ends `finding good resources comes first.` with:
      ~~~text
      Until `RESOURCES.md` is well populated, finding good resources comes first; in an applied course, right after the first run.
      ~~~
  12. In `## 9. Mission changes`, after the paragraph that ends `write a learning record capturing the change.`, add a blank line and:
      ~~~text
      A change of track is a mission change: confirm, update `## Track`, and write a learning record. To Applied: do the first run of The applied track, skipping the questions `MISSION.md` already answers; an entry whose theory the learning records already show starts at `taught`, so the next warm-up asks the user to defend it. To Theory-first: keep `NUMBERS.md` as it is, and stop choosing lessons from it.
      ~~~
- **Acceptance criteria**:
  - [ ] `bash tests/applied-track.test.sh` prints `ok A4` and `ok A5`.
  - [ ] `bash tests/plain-names.test.sh` prints `ok C1` and `ok C4`: line 2 and the four path literals are unchanged.
  - [ ] `bash tests/command-names.test.sh` ends with `25 pass, 0 fail`.
  - [ ] `git diff -U0 skills/lectures/SKILL.md | grep -v '^---' | grep -c '^-'` prints `4`: edits 1, 4, 6 and 11 each replace one line, and every other edit only adds lines.
- **Verify**: `bash tests/applied-track.test.sh | grep -E '^(ok|FAIL) A[45]'; bash tests/plain-names.test.sh | grep -E 'C1|C4'; bash tests/command-names.test.sh | tail -1; git diff -U0 skills/lectures/SKILL.md | grep -v '^---' | grep -c '^-'` → `ok A4`, `ok A5`, `ok C1`, `ok C4`, `25 pass, 0 fail`, `4`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/applied-track.test.sh` or `tests/plain-names.test.sh` (written by T1) with any tool, Bash included.
  - Renumber sections, reword lines that no edit names, or touch the credit line at the end.
  - Add rules beyond the twelve edits, such as a cap on entries or a check on the user's script.

### T4: Update the wiki, the README and the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T1
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `docs/wiki/pipelines.md` (modify)
  - `README.md` (modify: line 50 only)
  - `.claude-plugin/plugin.json` (modify: line 3 only)
  - `.claude-plugin/marketplace.json` (modify: line 12 only)
- **Instructions**:
  1. In `docs/wiki/commands.md`, section `## /lectures`, replace the whole bullet that starts `- **First session:**` with:
     ~~~text
     - **First session:** an interview, one question at a time, for the mission (why, what success looks like, the track, constraints, prior knowledge, out of scope) → `MISSION.md`. Theory-first: a resource hunt (web and Consensus) → `RESOURCES.md`, then the first lesson. Applied: three more questions (your data and where it lives, the numbers to produce, how code runs there); a script in `applied/` that checks itself on synthetic data, then runs on yours after you predict its numbers; the numbers you must defend → `NUMBERS.md`; then the resource hunt and the first lesson.
     ~~~
  2. Right after the bullet that starts `- **Later sessions:**` in the same section, add:
     ~~~text
     - **Track:** `## Track` in `MISSION.md` reads `Applied: <computation> on <data>` or `Theory-first`; no section means Theory-first. In an applied course each lesson takes a number still owed in `NUMBERS.md`, and the next session's warm-up asks you to defend it with the tool and the lesson closed; a sound answer marks it defended. Switching track is a mission change.
     ~~~
  3. In `docs/wiki/pipelines.md`, right after the table row that starts `| 15 | [Approving a Draft theory doc]`, add the row:
     ~~~text
     | 16 | [Learning from your own problem](#16-learning-from-your-own-problem) | `/lectures …` |
     ~~~
     The `…` is the single character U+2026; copy it from row 14.
  4. At the end of `docs/wiki/pipelines.md`, after the last line of section 15, append a blank line and then:
     ~~~~text
     ---

     ## 16. Learning from your own problem

     **Situation:** you have your own data and a number you must produce and defend (a bound in a dissertation, a threshold in a live system), and theory-first lessons keep the end out of sight.

     ```
     /lectures clutter correlation
     ...the interview: pick Applied, say where the data is and which numbers you need...
     ! uv run python applied/01-fit-cells.py     # the command it gives you, after you predict the numbers
     ...one lesson per number still owed; each later session opens by asking you to defend one...
     ```

     The tutor writes every script into the course's `applied/` folder and reads your data where it lives; nothing is written into your project. `NUMBERS.md` lists each number with the theory and the defaults it rests on, and whether it is owed, taught or defended.
     ~~~~
  5. In `README.md` line 50, replace `short quizzed lessons. |` with `short quizzed lessons, theory-first or from your own problem and data. |`.
  6. In `.claude-plugin/plugin.json` line 3 and `.claude-plugin/marketplace.json` line 12, replace `"version": "0.28.3"` with `"version": "0.29.0"`.
- **Acceptance criteria**:
  - [ ] `bash tests/applied-track.test.sh` prints `ok A6`, `ok A7`, `ok A8` and `ok A9`.
  - [ ] `bash tests/command-names.test.sh` ends with `25 pass, 0 fail`, and `bash tests/plain-names.test.sh | grep -E 'C7|C8'` prints `ok C7` and `ok C8`.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `bash tests/applied-track.test.sh | grep -E '^(ok|FAIL) A[6789]'; bash tests/command-names.test.sh | tail -1; claude plugin validate .` → `ok A6`…`ok A9`, `25 pass, 0 fail`, and validation passes.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/applied-track.test.sh` or `tests/plain-names.test.sh` (written by T1) with any tool, Bash included.
  - Change section 14 of `docs/wiki/pipelines.md` or any other row of the README table.
  - Edit `docs/wiki/concepts.md`.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/propositions/backlog.sh -b docs/BACKLOG.md start I-11` exits 0. On exit 1, print its output, dispatch nothing, and tell the user what the plan waits for. If the script is missing or the command prints "principia is not loaded", stop and ask; never skip the gate. |
| 1 | T1 | Re-run T1's Verify. Expect `FAIL` for A1–A9 (assertion messages only), `0 pass, 9 fail`, `FAIL C3` with `25 pass, 1 fail`, and `tests/command-names.test.sh` at `25 pass, 0 fail`. The red is valid and is recorded in `docs/changes/archive/2026-12-11-applied-track/red.md` with sha256 lines for `tests/applied-track.test.sh` and `tests/plain-names.test.sh`. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check applied-track` exits 0. |
| 2 | T2, T3, T4 | Re-run each task's Verify. `bash tests/applied-track.test.sh` → `9 pass, 0 fail`. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check applied-track` exits 0. |

## Final verification

- `claude plugin validate .` → passes
- `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → every test passes
- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every test passes
- `bash tests/applied-track.test.sh` → `9 pass, 0 fail`
- `bash tests/plain-names.test.sh` → `26 pass, 0 fail`
- `bash tests/command-names.test.sh` → `25 pass, 0 fail`
- `bash scripts/privacy-check.sh tree` → exit 0
- Manual checklist. First run `/reload-plugins` and create the fixture: `mkdir -p /tmp/applied-check/project && python3 -c "import numpy as np; np.savetxt('/tmp/applied-check/project/amplitudes.csv', np.random.default_rng(7).gamma(2.5, 3.0, 2000))"`. Each line runs in a fresh session. The orchestrator shows the list to the user and waits for "ok" on every line.
  - [ ] S1: `/lectures gamma-fit-check` with the fixture's problem → "Applied (Recommended)" comes right after the success question, and `MISSION.md` has `## Track` after `## Success looks like`. `/lectures fourier-basics` with no data → "Theory-first (Recommended)" and no `NUMBERS.md` (S1.1–S1.4).
  - [ ] S2: continue the gamma-fit-check course to its first lesson. Check:
    - the three questions;
    - `./applied/01-<name>.<ext>` with the run command in its header and a self-check that runs before the real data;
    - a prediction asked before any output, and a `! <command>` line;
    - the ledger confirmed before it is written;
    - the hunt, then the lesson;
    - `find /tmp/applied-check/project -newer /tmp/applied-check/project/amplitudes.csv` prints nothing (S2.1–S2.8).
  - [ ] S3: `NUMBERS.md` entries have the six fields at `owed`; "what next?" names one entry by ID. A rerun on the first 1000 rows keeps the statuses; a rerun with the scale fixed sends the dependent entries back to `owed`; after a lesson the entry reads `taught (lesson NNNN)` (S3.1–S3.5).
  - [ ] S4: "I can defend N1" in the same session changes nothing. Next session, the warm-up asks for it: a sound answer → a record quoting it and `defended (LR-NNNN)`; on copies, a vague answer stays `taught` and a wrong one writes a misconception record (S4.1–S4.5).
  - [ ] S5: switch the fourier-basics course to Applied → confirmation, `## Track` updated, a record, the S2 steps with no repeated questions, entries already shown start at `taught`. Switch the gamma course to Theory-first → `NUMBERS.md` unchanged and no longer used (S5.1–S5.4).
  - [ ] S6: `cp -r ~/Documentos/learning/autoencoders ~/Documentos/learning/<applied-course> /tmp/applied-check/`, then `/lectures` in each copy:
    - autoencoders resumes as today, with no track question;
    - the applied course asks once;
    - a "no" is not asked again the next session;
    - a "yes" writes `## Track` and builds `NUMBERS.md` from `applied/result_*.json` after confirmation, with both scripts byte-identical (S6.1–S6.4).

## Closing

1. Every line of `## Final verification` passes, and the user answered ok on every manual line.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/archive/2026-12-11-applied-track/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output.
3. Set `status: done` in this file. Then `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh check applied-track` → exit 0, no output. Then `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/grill/changes.sh archive applied-track`, which moves `docs/changes/applied-track` to `docs/changes/archive/YYYY-MM-DD-applied-track` and rewrites the plan's links.
4. `bash "${PRINCIPIA_ROOT:?principia is not loaded}"/skills/propositions/backlog.sh -b docs/BACKLOG.md move I-11 done docs/changes/archive/YYYY-MM-DD-applied-track`. Check: `awk '/^## /{c=$0} /\*\*I-11\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user to run, with `YYYY-MM-DD` replaced by the archive folder's date. Do not run it.

## Commit

```bash
git add skills/lectures/SKILL.md skills/lectures/MISSION-FORMAT.md skills/lectures/NUMBERS-FORMAT.md tests/applied-track.test.sh tests/plain-names.test.sh docs/wiki/commands.md docs/wiki/pipelines.md README.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/archive/YYYY-MM-DD-applied-track
git commit -F - <<'EOF'
feat(lectures): offer an applied track that starts from the learner's problem (v0.29.0)

The mission interview now asks Applied or Theory-first and writes the
answer in MISSION.md's ## Track. An applied course starts from a
computation on the learner's own data: the tutor writes a script in
applied/ that checks itself on synthetic data, the learner predicts
its numbers and runs it, and NUMBERS.md keeps each number with the
theory and defaults it rests on, as owed, taught or defended.

Lessons are chosen from the owed numbers, still teaching theory
before practice inside each lesson. A number counts as defended only
when the learner explains it unaided in a later session's warm-up.
Courses with no track resume unchanged; one that switched by hand is
offered the track once.

Refs: I-11
EOF
```
