# Options file format

An options file holds one decision that is too big for the question dialog: more than 4 options, or options that need long text, code or a comparison. It lives at `<root>/docs/changes/<slug>/decisions/NN-<topic>.md`, numbered from `01` in the order the decisions were asked. Images or other binaries an option shows go under `prototypes/<slug>/` and are linked from the file.

## Template

````md
# NN: <Decision title, as a question>

Status: open
Blocks: <the decisions that wait on this one, or "none">

## Context

<2–5 sentences: what is being decided and why it has to be decided now. The facts it rests on, each with its source: a path and line, or a link.>

## Options

### A: <short name>

<What it is, in a few sentences. Code or a config snippet when it makes the option concrete.>

- **Pros**: ...
- **Cons**: ...
- **Cost**: S / M / L, and what drives it
- **Risk**: low / med / high, and what could go wrong

### B: <short name>

...

## Comparison

| | A | B | C |
| --- | --- | --- | --- |
| <success criterion or constraint> | | | |
| Cost | | | |
| Risk | | | |

## Recommendation

**<letter, or a combination such as A+C>**, because <reason tied to the success criteria>. <What would change the recommendation.>

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
````

## Rules

- **Options are real alternatives.** Each one is something a competent engineer could choose. No strawmen to make the recommendation look good.
- **Same depth for every option.** Do not describe the recommended one in detail and the others in a line.
- **Combinations are allowed** only when the options do not exclude each other; say so in the Recommendation when they do.
- **Facts are cited.** Anything that is not a judgement call has a path or a link.
- **Close it.** After the user answers, change the status line to `Status: decided: <choice> (<YYYY-MM-DD>)` and add one line under it with the user's reason or tweak. Do not delete the options that lost: they record why.
