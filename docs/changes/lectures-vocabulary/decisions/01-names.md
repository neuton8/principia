# 01: What do the mission and the learning record get called?

Status: decided: C (2026-12-07)
The Newton names are for commands; the files a project or course keeps stay in plain English, for organization. This reason re-opens the "Common to every option" table (next question).
Narrowed in the interview: only `skills/learning/` → `skills/lectures/` follows the command; everything inside a course keeps today's names (`~/Documentos/learning/`, `MISSION.md`, `learning-records/`, `lessons/`, "workspace"), so no migration. Lane FEATURE → SMALL on the user's yes.
Blocks: the migration of the existing courses, the format file names, the record IDs, the wiki's names table, the test of old terms

## Context

The rule (decided in the interview): a term gets a Newton name only when the name recalls Newton or the Principia **and** reads in plain English as what the thing is; every other term keeps its plain name, and the word "learning" goes wherever it names a thing. The mission (`MISSION.md`: Why, Success looks like, Constraints, Out of scope; `skills/learning/MISSION-FORMAT.md:8-21`) and the learning record (`learning-records/NNNN-<slug>.md`, "what the user has demonstrably learned, stated prior knowledge, corrected misconceptions, mission changes", IDs `LR-NNNN`; `skills/learning/SKILL.md:52`, `skills/learning/LEARNING-RECORD-FORMAT.md:21,46`) are the two terms the card names.

**Common to every option** (tweak them in your answer if you disagree):

| Today | Becomes | Why |
| --- | --- | --- |
| `skills/learning/` | `skills/lectures/` | the folder matches the command; no stray `/principia:learning` (I-10 risk, `docs/changes/ideas-rename/plan.md:38`) |
| `~/Documentos/learning/<slug>/` | `~/Documentos/lectures/<slug>/` | `/lectures autoencoders` opens `~/Documentos/lectures/autoencoders/` |
| lesson, `lessons/NNNN-<name>.html` | lecture, `lectures/NNNN-<name>.html` | Newton's Lucasian lectures, written out and deposited in the University Library (ten a year under the 1663 statutes: https://www.cambridge.org/core/books/abs/isaac-newton/professor-of-mathematics-16691673/B7DB99D9546869A1C83186B8B98599AE) |
| "learning workspace", "workspace" | "course" | a course of lectures, as *Lectiones opticae* was (https://www.newtonproject.ox.ac.uk/catalogue/record/NATP00306) |
| `RESOURCES.md`, `GLOSSARY.md`, `NOTES.md`, `reference/`, `assets/` | unchanged | no Newton name reads plainly (Scholium for notes and Quaestiones for records were cut: obscure to most readers) |
| "learn", "learner", "Learning the theory first", the `learning` keyword in `plugin.json` | unchanged | they name the activity, not a thing |

## Options

### A: Preface and Lemmas

`MISSION.md` becomes `PREFACE.md` (`# Preface: {Topic}`, same sections). The Principia's "Author's Preface to the Reader" states what the work is for: "I have in this treatise cultivated Mathematics so far as it regards Philosophy" (https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_(1729)/Author%27s_Preface). A mission change is a new edition's preface, as the 1713 and 1726 editions had.

`learning-records/` becomes `lemmas/` (`lemmas/0007-chain-rule.md`, `Status: superseded by Lemma 0012`). In the Principia a Lemma is a result established first so that later propositions can rest on it (Book 1 opens with eleven, https://en.wikipedia.org/wiki/Philosophi%C3%A6_Naturalis_Principia_Mathematica); a record is what you have shown you know, which the next lecture builds on.

```text
~/Documentos/lectures/autoencoders/
  PREFACE.md  RESOURCES.md  NOTES.md
  lectures/0003-vae-loss.html
  lemmas/0002-kl-divergence.md
```

- **Pros**: both names are Principia-native; "lemma" is exactly the record's role (an established step the next one rests on), and your topics are mathematical, so the word reads plainly to you; prior knowledge fits a lemma well (established before the course starts).
- **Cons**: I-10 cut `/lemmas` as a *command* name for failing the plain-English test (`docs/changes/ideas-rename/decisions/01-command-name.md`); a mission change or a corrected misconception is a stretch for "lemma"; `PREFACE.md` is a common file in a book project, so the "current folder has it" check (`SKILL.md:18`) could pick up a non-course folder.
- **Cost**: S. Text and file renames, the same for every option; migration as per the next question.
- **Risk**: low. The worst case is a friend who does not know the word "lemma"; the skill's description and the format file define it.

### B: Problem and Corollaries

`MISSION.md` becomes `PROBLEM.md` (`# Problem: {Topic}`). The Principia's propositions are Theorems or Problems; a Problem states what is to be found ("To find the orbit…"). The mission states what the learner wants to be able to do.

`learning-records/` becomes `corollaries/` (`Status: superseded by Corollary 0012`). A Corollary is a consequence attached to a proposition (Book 1, Proposition 66 has 22); a record is what follows from a lecture.

```text
~/Documentos/lectures/autoencoders/
  PROBLEM.md  RESOURCES.md  NOTES.md
  lectures/0003-vae-loss.html
  corollaries/0002-kl-divergence.md
```

- **Pros**: Principia-native; "problem" pairs with I-11's applied track (start from the learner's own problem); "corollary" reads plainly as "what follows".
- **Cons**: "problem" first reads as trouble; it collides with I-23, where Propositions are theorems and problems; prior knowledge is not a corollary of any lecture; a `C-` style ID would read like a constitution rule, so IDs stay plain numbers.
- **Cost**: S.
- **Risk**: med. Two Principia words that the planning side (I-23) may also claim.

### C: Plain names, only lectures carry Newton

`MISSION.md` stays (it has no "learning" in it). `learning-records/` becomes `records/` ("record", `Status: superseded by record 0012`). Newton shows only in the root folder, `lectures/` and the command.

```text
~/Documentos/lectures/autoencoders/
  MISSION.md  RESOURCES.md  NOTES.md
  lectures/0003-vae-loss.html
  records/0002-kl-divergence.md
```

- **Pros**: the fewest renames; the plainest words; `MISSION.md` detection keeps working with no migration of that file.
- **Cons**: the card names the mission as a term to rename, and this keeps it; the identity rests on one word.
- **Cost**: S, slightly less migration.
- **Risk**: low.

## Comparison

| | A Preface + Lemmas | B Problem + Corollaries | C Mission + records |
| --- | --- | --- | --- |
| Recalls the Principia | both terms | both terms | neither |
| Reads plainly as what it is | yes to a maths reader; lemma is a stretch for mission changes | "problem" reads as trouble; prior knowledge is no corollary | yes |
| Clashes | `PREFACE.md` in book projects | I-23's "problems" | none |
| Cost | S | S | S |
| Risk | low | med | low |

## Recommendation

**A**, because both names are the Principia's own and each says what the file does: the preface states the course's aim and gets a new edition when the aim changes, and a lemma is a result the next lecture rests on. It would change to C if your friend, or you, would rather read plain words in the file manager than Newton's.

## How to answer

Reply in chat with a letter (`A`), a combination (`A, but records/`), or a tweak to the common table (`A, but keep lessons/`).
