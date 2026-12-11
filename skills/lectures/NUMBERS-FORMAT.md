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
