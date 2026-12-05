---
status: done
slug: ctx-vs-autocompact
created: 2026-11-26
lane: small
mode: classic
card: I-03
---

# Plan: Measure the status row's context percent against the auto-compact threshold

## Context

principia's status row shows `ctx N%` as tokens over the model's full context window, so the figure can sit at 75% while auto-compact is about to run, and nothing warns before it does. The engine already knows the token count at which auto-compact runs (`breakdown.autoCompactThreshold`, from `$.session.usage({ breakdown: 'summary' })`, a free local estimate). The row will measure ctx against that threshold, so 100% means "auto-compact runs now"; when auto-compact is off it falls back to /context's figure (`breakdown.percentage`), then to today's `percent`. The label stays `ctx` and the colours stay amber from 70% and red from 90%. The change lives in `hooks/statusline/` with its tests and docs.

## Review

### Assumptions

- A1: The numerator is the API-reported `context.tokens`, falling back to `breakdown.totalTokens` (a local estimate) only when `tokens` is absent, because the reported count is exact. Tasks: T1, T2. Instead: always use `breakdown.totalTokens`, which matches /context but is an estimate.
- A2: `refreshStatus` asks for `breakdown: 'summary'` on every refresh (session start and after each main-loop step) and, if that call throws, repeats the plain `usage()` call, because `summary` sends no request and the row must not freeze. Tasks: T1, T2. Instead: `breakdown: 'full'`, exact but one token-count request per tool and memory file.
- A3: The new pure function `contextPercent` and its input type `ContextReading` are exported from `hooks/statusline/model.ts`, and `setup()` in `tests/statusline.test.tsx` gains an optional usage-stub parameter, because the model file holds the row's pure logic and tests need a per-test stub. Tasks: T1, T2. Instead: put the function in `refresh.ts`.
- A4: Bump the version 0.14.0 → 0.15.0 and update README.md and docs/wiki/commands.md to say what ctx measures, as every feature commit does. Tasks: T3. Instead: no bump, no docs.
- A5: The commit adds `docs/BACKLOG.md`, which is untracked today, so the board (I-01 dropped, I-02 in Ideas, I-03 in Done) is committed for the first time. Tasks: Closing. Instead: leave the board out of the commit.

### Files touched

- `hooks/statusline/`: model.ts (contextPercent), refresh.ts (breakdown call and fallback). The figure the row shows.
- `types/`: index.d.ts (the ctxPercent comment). Says what the field now holds.
- `tests/`: statusline-model.test.ts, statusline.test.tsx. Cases C1-C8.
- `README.md`, `docs/wiki/commands.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`: docs and version (A4).
- `docs/BACKLOG.md`: I-03 to Done (A5).

### Risks

- The engine's auto-compact may compare its threshold with a different count than `context.tokens`, so 100% may not be the exact moment it compacts. Mitigation: A1 names the alternative; the user checks the figure against /context in the manual line of Final verification.
- The test harness may not turn a throwing `session.usage` stub into a rejected `$.session.usage` call. Mitigation: T1 records which calls the stub received, so C8's red is the missing `breakdown` call, not the throw.
- Riskiest task: T1 Write the cases as tests (red), because C8's red depends on recording the stub's calls.

## Test cases

| Case | Input (`usage.context`) | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| C1 against the threshold | tokens 150000, autoCompactThreshold 167000, breakdown.percentage 75, percent 75 | 89.82; the row shows `ctx 90%` in `error` (red) | analytic | ±0.01 |
| C2 auto-compact off | no threshold, isAutoCompactEnabled false, breakdown.percentage 60, percent 50 | 60 | analytic | exact |
| C3 no breakdown (no session bound) | percent 12, no breakdown | 12 | analytic | exact |
| C4 no figures | no percent, no breakdown | 0 | analytic | exact |
| C5 past the threshold | tokens 170000, threshold 167000 | 101.80; the row shows `ctx 102%`, full bar (10 cells), red | analytic | ±0.01 |
| C6 no API tokens | tokens absent, breakdown.totalTokens 100000, threshold 160000 | 62.5 | analytic | exact |
| C7 bad threshold | threshold 0, breakdown.percentage 40 | 40 (no division by zero) | property | exact |
| C8 breakdown call fails | `usage({breakdown})` throws, plain `usage()` gives percent 12 | the row still updates and shows `ctx 12%` | property | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | What 100% means | tokens over `autoCompactThreshold`; else `breakdown.percentage`; else `percent` | 100% = "auto-compact runs now" is the warning the card asks for | interview |
| 2 | Label | `ctx` in every case; meaning explained in README and wiki | auto-compact is on by default; a marker costs columns on a one-line row | interview |
| 3 | Colours | unchanged: amber from 70%, red from 90% | they already sit before 100%; one shared rule for ctx, 5h and 7d | interview |

## Out of scope

- The Compact button (I-02), because it is its own card.
- Rings (I-01), because it was dropped: the terminal has no SVG.
- The 5h and 7d figures and `barColor`, because only ctx changes meaning.
- A marker for the fallback meaning, because decision 2 keeps `ctx`.

## Tolerances

Deterministic:

| Test | rtol | atol | Reason | Derivation |
| --- | --- | --- | --- | --- |
| `tests/statusline-model.test.ts` contextPercent C1, C5 | 0 | 0.01 | float error | expected values are rounded to two decimals (89.8204, 101.7964) |

## Conventions

- TypeScript plugin hooks, no package.json. Each file opens with a `/** principia <area>: <role>. - bullets */` header; every exported constant and function gets a one-line `/** */` doc. Plain English, "colour".
- `hooks/statusline/model.ts` is pure: no `$`, no timers, inputs never mutated. `refresh.ts` reads the engine.
- Theme colour keys only (`success`, `warning`, `error`), never hex.
- Tests use `import { expect, test } from 'claude-code/testing'`; pure tests are named `statusline model: …`, harness tests `statusline: …`.
- Commands, from the repository root: `claude plugin validate .` (manifest, hooks, types) and `claude plugin test .` (all tests; prints `N pass` / `N fail`, exits 1 on a failure).
- Executors never commit.

## Tasks

### T1: Write the cases as tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `hooks/statusline/model.ts` (modify: add the stub only)
  - `tests/statusline-model.test.ts` (modify)
  - `tests/statusline.test.tsx` (modify)
- **Instructions**:
  1. In `model.ts`, add after `barCells`:
     ```ts
     /** The engine's context reading, as much of it as the row needs (structurally a subset of SessionContextUsage). */
     export type ContextReading = {
       tokens?: number
       percent?: number
       breakdown?: { percentage: number; totalTokens: number; autoCompactThreshold?: number }
     }

     /**
      * The context percent the row shows: tokens over the auto-compact threshold, so 100 means auto-compact runs now.
      * Without a usable threshold, the breakdown's percentage (against the compaction window); without a breakdown, the engine's percent; else 0.
      */
     export function contextPercent(context: ContextReading): number {
       throw new Error('contextPercent: not implemented')
     }
     ```
  2. In `tests/statusline-model.test.ts`, import `contextPercent` and add one test per case, named `statusline model: contextPercent C<n> <title>`, with these inputs and expected values verbatim:
     - C1: `{ tokens: 150000, percent: 75, breakdown: { percentage: 75, totalTokens: 150000, autoCompactThreshold: 167000 } }` → within 0.01 of 89.82 (`expect(Math.abs(v - 89.82)).toBeLessThan(0.01)`).
     - C2: `{ percent: 50, breakdown: { percentage: 60, totalTokens: 120000 } }` → exactly 60.
     - C3: `{ percent: 12 }` → exactly 12.
     - C4: `{}` → exactly 0.
     - C5: `{ tokens: 170000, breakdown: { percentage: 85, totalTokens: 170000, autoCompactThreshold: 167000 } }` → within 0.01 of 101.80.
     - C6: `{ breakdown: { percentage: 50, totalTokens: 100000, autoCompactThreshold: 160000 } }` → exactly 62.5.
     - C7: `{ tokens: 80000, breakdown: { percentage: 40, totalTokens: 80000, autoCompactThreshold: 0 } }` → exactly 40.
  3. In the same file add two row tests using the existing `row()` helper and `SNAP`:
     - `statusline model: C1 ctx 89.82 shows 90% in error`: `row(160, { ...SNAP, ctxPercent: 89.82 })`; the segment whose text is ` 90%` has `color` `'error'`.
     - `statusline model: C5 ctx 101.8 shows 102% with a full bar`: `row(160, { ...SNAP, ctxPercent: 101.8 })`; the joined text contains `ctx ██████████ 102%`, and the ` 102%` segment has `color` `'error'`. Also add `expect(barCells(101.8)).toBe(10)` to this test.
  4. In `tests/statusline.test.tsx`, change `setup(on)` to `setup(on, usage?)`, where `usage` is an optional `(args: { breakdown?: string }) => unknown` that returns the `context` object; when absent, `context` stays `{ window: 200000, percent: 12 }`. The `session.usage` stub records each call's `e.breakdown` (or `'none'` when absent) in a new `World.usageCalls: string[]`, calls `usage(e)` when given (which may throw), and keeps `startedAt` and `rateLimits` as today. Existing tests must still pass unchanged.
  5. Add `statusline: C1 the row measures ctx against the auto-compact threshold`: the usage stub returns `{ window: 200000, tokens: 150000, percent: 75, breakdown: { percentage: 75, totalTokens: 150000, autoCompactThreshold: 167000, isAutoCompactEnabled: true } }` when `args.breakdown` is set and `{ window: 200000, tokens: 150000, percent: 75 }` otherwise; after `start($)` and `mountHint($)`, `ui.find({ type: 'Text', text: ' 90%' })` is defined.
  6. Add `statusline: C8 a failing breakdown call falls back to the plain figures`: the usage stub throws `new Error('breakdown failed')` when `args.breakdown` is set and returns `{ window: 200000, percent: 12 }` otherwise; after `start($)` and `mountHint($)`, `world.usageCalls` contains `'summary'` and ends with `'none'`, and `ui.find({ type: 'Text', text: ' 12%' })` is defined.
- **Acceptance criteria**:
  - [ ] The 7 contextPercent tests fail with `contextPercent: not implemented`.
  - [ ] The C1 harness test fails on its ` 90%` assertion, and the C8 harness test fails on its `usageCalls` assertion (today's code never asks for a breakdown).
  - [ ] The two row tests (C1, C5 in the model file) pass: they test existing layout code with the new values.
  - [ ] Every test that existed before still passes; `claude plugin validate .` passes.
- **Verify**: `claude plugin test . 2>&1 | grep -E '\((pass|fail)\).*(contextPercent|C1|C5|C8)|[0-9]+ (pass|fail)'` → 9 `(fail)` lines (7 contextPercent, harness C1, harness C8), the two model-file row tests `(pass)`, and `9 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement `contextPercent` or touch `refresh.ts`.
  - Run the code to obtain an expected value; use the values above verbatim.
  - Change existing tests' assertions.

### T2: Measure ctx against the auto-compact threshold

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/statusline/model.ts` (modify: replace the stub body)
  - `hooks/statusline/refresh.ts` (modify)
  - `types/index.d.ts` (modify: one comment)
- **Instructions**:
  1. Replace the body of `contextPercent` in `model.ts`:
     ```ts
     const b = context.breakdown
     const threshold = b?.autoCompactThreshold
     const tokens = context.tokens ?? b?.totalTokens
     if (b !== undefined && threshold !== undefined && threshold > 0 && tokens !== undefined) return (tokens / threshold) * 100
     if (b !== undefined) return b.percentage
     return context.percent ?? 0
     ```
     Do not round: `stat()` already rounds for display.
  2. In `refresh.ts`, replace `$.session.usage()` in the `Promise.all` with `$.session.usage({ breakdown: 'summary' }).catch(() => $.session.usage())`, and set `ctxPercent: contextPercent(usage.context)` (import it from `./model`). Add a header bullet: "- ctx is measured against the auto-compact threshold (contextPercent); a failing breakdown call falls back to the plain usage call."
  3. In `types/index.d.ts`, change the comment on `ctxPercent` to `// contextPercent(usage.context): tokens over the auto-compact threshold, else the breakdown's percentage, else usage.context.percent, else 0`.
- **Acceptance criteria**:
  - [ ] All T1 tests pass, and every other test passes.
  - [ ] `claude plugin validate .` passes.
- **Verify**: `claude plugin validate . && claude plugin test . 2>&1 | tail -3` → validate passes; `0 fail`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate the test files written by T1 (`tests/statusline-model.test.ts`, `tests/statusline.test.tsx`), with any tool, Bash included.
  - Loosen a tolerance.
  - Change `barColor`, `barCells`, `stat()`, the 5h/7d figures or the label `ctx`.
  - Use `breakdown: 'full'`.

### T3: Document what ctx measures and bump to 0.15.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/commands.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In `README.md`, in the paragraph starting `principia draws a status row under the prompt:`, replace `model, folder, branch, context, the 5h and 7d limits` with `model, folder, branch, context (against the auto-compact threshold, so 100% means it compacts now), the 5h and 7d limits`.
  2. In `docs/wiki/commands.md`, in the bullet starting `- **The status row.**`, replace `the context bar;` with `the context bar, measured against the token count where auto-compact runs, so 100% means it compacts now (with auto-compact off, against the compaction window, as /context shows it);`.
  3. In both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.14.0"` to `"version": "0.15.0"`.
- **Acceptance criteria**:
  - [ ] `grep -c 'auto-compact threshold, so 100% means it compacts now' README.md` → 1.
  - [ ] `grep -c 'where auto-compact runs, so 100% means it compacts now' docs/wiki/commands.md` → 1.
  - [ ] `grep -h '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` shows `0.15.0` twice and no `0.14.0`.
- **Verify**: `grep -c 'auto-compact threshold, so 100% means it compacts now' README.md && grep -c 'where auto-compact runs, so 100% means it compacts now' docs/wiki/commands.md && ! grep -q '0.14.0' .claude-plugin/plugin.json .claude-plugin/marketplace.json && claude plugin validate .` → `1`, `1`, validate passes.
- **Don't**:
  - Edit files not listed under Files.
  - Reword anything else in these files.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T3 | T1's red is valid (9 failing tests, as its Verify says; no import or type error) and recorded in red.md; T3's Verify passes |
| 2 | T2 | `claude plugin validate .` and `claude plugin test .` → 0 fail |

## Final verification

- `claude plugin validate .` → passes.
- `claude plugin test .` → `0 fail`.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] After `/reload-plugins` in a long session, the row's `ctx` is higher than before for the same context and reads close to 100% just before auto-compact runs; `/context` still shows its own figure.

## Closing

1. Final checks: `claude plugin validate . && claude plugin test .` → passes, `0 fail`.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/ctx-vs-autocompact/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. Backlog card: in `docs/BACKLOG.md`, move the I-03 card line and its detail line to the end of `## Done`, change `- [ ]` to `- [x]`, keep its `#plan/docs/changes/ctx-vs-autocompact`. Check: `awk '/^## /{c=$0} /\*\*I-03\*\*/{print c}' docs/BACKLOG.md` → `## Done`; `bash skills/ideas/check-board.sh docs/BACKLOG.md` → exit 0.
5. Commit: post the block of `## Commit` for the user.

## Commit

```bash
git add hooks/statusline/model.ts hooks/statusline/refresh.ts types/index.d.ts tests/statusline-model.test.ts tests/statusline.test.tsx README.md docs/wiki/commands.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/ctx-vs-autocompact docs/BACKLOG.md
git commit -F - <<'EOF'
feat(statusline): measure ctx against the auto-compact threshold (v0.15.0)

The status row showed context as tokens over the model's full window,
so it could read 75% while auto-compact was about to run.

ctx is now tokens over the engine's auto-compact threshold, read from
a local breakdown estimate, so 100% means auto-compact runs now and
the amber (70%) and red (90%) colours warn before it does. With
auto-compact off it falls back to the compaction window, as /context
shows it, then to the plain percent; a failing breakdown call falls
back to the plain usage call.
EOF
```
