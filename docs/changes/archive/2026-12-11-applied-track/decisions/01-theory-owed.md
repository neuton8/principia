# 01: Where does the applied track keep the theory each number still owes?

Status: decided: A (2026-12-11)
The user took the recommendation: a dedicated ledger is the only place that gives every number's status at any time.
Blocks: 02 (where the track line goes), the lesson shape in the applied track, the zone-of-proximal-development rule, the record trigger for "defended"

## Context

Success criterion 3 says the tutor can always say, for every number a computation produced, what theory defends it, which tool defaults it depends on, and whether it is owed, taught or defended; the next lesson is picked from the owed ones. Criterion 4 says "defended" needs an unaided explanation, recorded as a learning record's Evidence. Today the skill has no place for a number: `MISSION.md` is the reason (`skills/lectures/MISSION-FORMAT.md:31`: past a screen it "has stopped being a compass"), learning records hold only what was learned (`skills/lectures/LEARNING-RECORD-FORMAT.md:40-42`: "Coverage is not learning", "not a journal"), and the zone rule reads records and the mission (`skills/lectures/SKILL.md:74-80`). A live course improvised the track in its `NOTES.md` ("Track change (2026-12-01)", `~/Documentos/learning/<applied-course>/NOTES.md:34`), with scripts in `applied/` writing a JSON of about 15 numbers per run. Research: an unaided "defend it" prompt is the best-supported trigger (self-explanation meta-analysis, g = 0.55, https://doi.org/10.1007/s10648-018-9434-x); tool defaults hide assumptions that can flip a result (https://doi.org/10.1080/00031305.2026.2729003).

## Options

### A: A numbers ledger, `NUMBERS.md`

A new workspace file, one entry per number the learner must defend, in a new `skills/lectures/NUMBERS-FORMAT.md`. The tutor adds entries after each run; the zone rule picks the next lesson from the owed entries the mission needs most; "defended" cites the learning record that holds the unaided explanation.

```md
## N3: N_eff (Fisher) = 6.16 ± 0.09
- From: applied/02_<…>.py, run 2 (applied/result_a0v8.json)
- Predicted: 8 (before the run)
- Theory to defend it: Fisher information of correlated cells; J_c = (N-1) j2 under a Markov dependence model
- Defaults it rests on: Gaussian dependence model; first-order Markov (pacf2 = -0.41 questions it); gamma MLE with loc = 0
- Status: defended (LR-0006) | taught (lesson 0005) | owed
```

- **Pros**: criterion 3 is one file read at resume; status lives in one place; the defaults list is a ready source of lesson topics; matches the course habit "every number carries its derivation" (the applied course's `NOTES.md:8`).
- **Cons**: one more workspace file and format file; `tests/plain-names.test.sh` C3 ("exactly the five files", line 41) must list six; "defended" points at a record, so the two can drift if a record is superseded.
- **Cost**: M: a format file, SKILL.md edits in sections 2, 3, 4 and the zone rule, the test update.
- **Risk**: low-med: a rerun on new data changes the values; the format needs a rule for that (value updated, status kept or reset).

### B: Learning records only

No new file. A run writes a record of a new kind, "5. A computation ran", listing its numbers with theory and defaults; later records ("understanding shown", Evidence = the unaided explanation) mark a number defended. The zone rule already reads every record.

- **Pros**: no new workspace file, no format file, no test change; reuses the reading the zone rule already does.
- **Cons**: breaks the record format's own rules: an owed number is not learning and a run log is a journal (`LEARNING-RECORD-FORMAT.md:40-42`); the current status of a number means replaying all records and supersessions, so criterion 3's "can always say" costs a full read every time.
- **Cost**: S: a fifth trigger in LEARNING-RECORD-FORMAT.md and SKILL.md edits.
- **Risk**: med: with ~15 numbers per run, records multiply and status drifts.

### C: The mission holds the numbers

`MISSION.md` gains `## Numbers to defend`, one bullet per number with a status mark and its theory; the run details stay in the scripts' output files.

- **Pros**: one compass file, read first every session; no new file or format file; criterion 3 is in the file every session already reads.
- **Cons**: breaks "keep it short" (`MISSION-FORMAT.md:31`) at ~15 numbers per run; status churns a file meant to change only with the goal, and section 9 makes every mission edit a confirmation plus a learning record.
- **Cost**: S: MISSION-FORMAT.md template and rules, SKILL.md edits.
- **Risk**: med: the mission turns into a progress log and stops steering.

## Comparison

| | A: ledger | B: records only | C: in the mission |
| --- | --- | --- | --- |
| Criterion 3 (status of each number, always) | one file | replay all records | one file, crowded |
| Criterion 4 (defended = unaided, in a record) | ledger cites the record | native | mission cites the record |
| Criterion 6 (old courses unchanged) | file absent = theory-first | no new file | section absent = theory-first |
| Fits the existing formats' rules | yes | breaks "not a journal" | breaks "keep it short" |
| Test change | C3: five → six files | none | none |
| Cost | M | S | S |
| Risk | low-med | med | med |

## Recommendation

**A**, because criterion 3 asks for the status of every number at any time, and only a dedicated file gives it without bending the mission's or the records' own rules. B would win if courses had only a handful of numbers; C if you want no new file per course and accept a cap of about 5 numbers in the mission.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
