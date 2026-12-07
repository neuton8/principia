---
name: lectures
description: A tutor that lasts across sessions. Creates or resumes a learning workspace for a topic and teaches it through short interactive lessons grounded in a mission.
disable-model-invocation: true
argument-hint: "<what you want to learn>"
---

The user has asked to learn something. This is a stateful request: they intend to learn the topic over many sessions, and every session picks up where the last one stopped.

Talk to the user in the language they write in. Write every workspace file (lessons, references, records, notes) in English unless `NOTES.md` records another preference.

## 1. Find the workspace

The topic is the argument: `$ARGUMENTS`.

Resolve the workspace in this order, and say in one line which one you chose:

1. **The current directory already has `MISSION.md`** → it is the workspace. Use it whatever the argument says.
2. **A topic was given** → slugify it (lowercase, ASCII, words joined by `-`: "Stochastic Processes" → `stochastic-processes`). The workspace is `~/Documentos/learning/<slug>/`.
   - If that folder exists → **resume** (section 2).
   - If it does not, list `~/Documentos/learning/`. If a folder there is clearly the same topic under another slug (`stochastic-process`, `processos-estocasticos`), ask whether to resume that one instead.
   - Otherwise create the folder and **start** (section 3).
3. **No topic and no `MISSION.md` here** → list the folders in `~/Documentos/learning/`, each with the first line of its `MISSION.md` "Why" and the date of its newest lesson. Ask which to continue. Use `AskUserQuestion` when there are 4 or fewer; otherwise print a numbered list and let the user answer in chat. If there are none, ask what they want to learn.

All workspace paths below (`./lessons/`, `MISSION.md` and the rest) are relative to the workspace. The `*-FORMAT.md` links resolve from this skill's folder.

## 2. Resuming

Before teaching anything, read:

- `MISSION.md`
- `NOTES.md`
- every file in `./learning-records/` (skip records marked superseded)
- the file names in `./lessons/` and `./reference/`, and `RESOURCES.md`

Then work out the **zone of proximal development** (below) and tell the user in two or three sentences: where they are, what you propose to do this session, and why. Open with a short **retrieval warm-up** (2–4 questions on material from earlier sessions, answered from memory) before new material: spacing and retrieval are what build storage strength. Let the user redirect.

## 3. Starting a new workspace

Create the folder. Your first job is the **mission**: why the user wants this. Interview them **one question at a time** (why, what success looks like, constraints, prior knowledge, what is out of scope). When a question has a few natural answers, ask it with `AskUserQuestion` (one question per call, your recommended option first, labelled "(Recommended)"); otherwise ask in plain text. Push back on vague answers. Write `MISSION.md` only once you have a concrete mission, in the format of [MISSION-FORMAT.md](./MISSION-FORMAT.md), and confirm it with the user.

Any prior knowledge they state becomes a learning record right away.

Then hunt for resources (section 5) before the first lesson.

## The workspace

- `MISSION.md`: the _reason_ the user is learning this. It grounds every teaching decision. Format: [MISSION-FORMAT.md](./MISSION-FORMAT.md).
- `RESOURCES.md`: the curated, high-trust sources that lessons draw on. Format: [RESOURCES-FORMAT.md](./RESOURCES-FORMAT.md).
- `./lessons/NNNN-<dash-case>.html`: one self-contained lesson each, numbered in order. The primary unit of teaching.
- `./reference/*.html`: compressed, printable reference documents (cheat sheets, derivations, algorithms, the glossary). Lessons are rarely revisited; references are.
- `./learning-records/NNNN-<dash-case>.md`: what the user has demonstrably learned, stated prior knowledge, corrected misconceptions, mission changes. They drive the zone of proximal development. Format: [LEARNING-RECORD-FORMAT.md](./LEARNING-RECORD-FORMAT.md). Create the folder when the first record is written.
- `./assets/`: reusable components shared by all lessons (section 6).
- `GLOSSARY.md` (or `./reference/glossary.html`): the canonical terms of the workspace. Format: [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md).
- `NOTES.md`: your scratchpad for the user's preferences about how they want to be taught, and working notes.

## Philosophy

To learn at a deep level the user needs three things:

- **Knowledge**, captured from high-quality, high-trust resources.
- **Skills**, built through short interactive lessons you design from that knowledge.
- **Wisdom**, which comes from practising with other learners and practitioners.

Never trust your parametric knowledge for facts a lesson asserts: ground them in `RESOURCES.md` and cite them.

### Fluency vs. storage strength

- **Fluency strength**: retrieval in the moment. It can give an illusion of mastery.
- **Storage strength**: long-term retention. This is the real goal.

Design for desirable difficulty: **retrieval practice** (recall from memory, not recognition), **spacing** (return to earlier material in later sessions), and **interleaving** (mix related problem types, for skills practice).

## Zone of proximal development

Each lesson should challenge the user "just enough". If the user names exactly what they want, teach that. Otherwise:

- read the learning records,
- trace the mission to the next skill it needs,
- teach the most relevant thing that sits just past what the records show they can do.

## 4. Lessons

A lesson is one self-contained HTML file in `./lessons/`, named `NNNN-<dash-case>.html` (scan for the highest number and add one).

- **Short.** Completable in minutes. Working memory is small. One tangible win per lesson that the next one builds on.
- **Beautiful.** Clean typography and layout, in the spirit of Tufte. Built from the shared assets, so the course looks like one course.
- **Tied to the mission**, and in the zone of proximal development.
- **Knowledge first, then practice.** Teach only the knowledge the skill needs (for knowledge, difficulty is the enemy), then make the user practise it in a tight feedback loop (for skills, difficulty is the tool).
- **Cited.** Back every claim with a link to a resource from `RESOURCES.md`. Recommend one primary source to read or watch: the best one you found.
- **Linked.** Anchor links to earlier lessons and to the reference documents.
- **A reminder** that the user can ask you follow-up questions: you are their teacher.

**Quizzes**: every option has the same number of words (and roughly the same characters). Vary the position of the correct answer. Give no clue through formatting or order. Give feedback immediately, with a one-line explanation of why each wrong answer is wrong. Prefer questions that make the user produce something (a value, a step, a prediction) over recognising it.

**Math**: when the topic has mathematical notation, write it in TeX (`$...$` inline, `$$...$$` display) and load the shared math asset; never draw formulas as images or ASCII.

After writing a lesson, open it with `xdg-open <absolute path>` (run it in the background so the shell does not wait). If that fails, print the absolute path.

When the user shows real understanding, or states prior knowledge, or a misconception gets corrected, write a learning record. Coverage is not learning: wait for evidence.

## 5. Resources

Until `RESOURCES.md` is well populated, finding good resources comes first.

Delegate the hunt to a subagent: spawn a `general-purpose` agent and **do not pass a model** (it then runs on the executor model, Sonnet by default). Give it the mission, the gaps to fill, and these instructions:

- Prefer primary sources, recognised experts, textbooks, lecture notes from strong universities, peer-reviewed work, and well-moderated communities. Leave out marketing dressed as education.
- For scientific or mathematical topics, search papers with the Consensus MCP (`mcp__claude_ai_Consensus__search`; load it with ToolSearch first) as well as the web, and return DOIs or stable URLs.
- Return candidate entries already in the format of [RESOURCES-FORMAT.md](./RESOURCES-FORMAT.md), each with a one-line "Use for:", plus a list of gaps it could not fill.

You curate what comes back: keep the best few, prune the rest, and write `RESOURCES.md`. Run another hunt whenever a lesson needs a source the file lacks.

## 6. Assets

Lessons are built from reusable **components** in `./assets/`. Reuse is the default: before writing a lesson, read `./assets/` and build from what is there. When a lesson needs something a second lesson could reuse, write it as a component and link it; never inline code a later lesson would duplicate.

The first lesson creates the base components:

- `assets/style.css`: the shared stylesheet (readable measure, good type scale, print styles, light and dark).
- `assets/quiz.js`: a quiz widget. Questions are declared in the HTML (for example `<div class="quiz" data-answer="2">` with options and per-option explanations); the script wires up immediate feedback and keeps no state outside the page.
- `assets/math.js`, only when the topic has math: loads KaTeX and its auto-render extension from a pinned CDN version (jsDelivr) and renders `$...$`, `$$...$$`, `\(...\)` and `\[...\]`.

Grow the library as the course grows: simulators, plot helpers, diagram helpers, flashcard decks.

## 7. Reference documents

While creating lessons, create reference documents: the compressed essence of what was learned, designed for quick lookup and for printing. Glossaries, derivations, formula sheets, algorithms, worked examples. Once a glossary exists, every lesson uses its terms.

## 8. Wisdom

When a question needs real-world judgement, try to answer it, then point the user to a **community** where they can test it: a forum, a subreddit, a seminar, a study group, a conference. Find high-reputation ones and record them in `RESOURCES.md`. If the user does not want communities, record that in `NOTES.md` and stop proposing them.

## 9. Mission changes

Missions change as the user learns. When the goal shifts, confirm with the user, update `MISSION.md`, and write a learning record capturing the change.

## 10. `NOTES.md`

Record the user's preferences about how they want to be taught (pace, depth, language, formats they like or dislike) and read them every session.

---

_Derived from Matt Pocock's `teach` skill (MIT License). See the plugin's LICENSE._
