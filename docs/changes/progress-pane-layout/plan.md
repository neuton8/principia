---
status: done
slug: progress-pane-layout
created: 2026-11-15
lane: small
mode: classic
---

# Plan: Title on top, centred plan bar, rules and gaps in the /progress pane

> Decisions were taken through dialogs (no `decisions/` files, no `tree.md`).

## Context

In the `/progress` pane (`hooks/progress/`, v0.6.1) the plan title shares its first line with the summary (wave, done count, time, tokens). A long title is cut off with `…` and pushes the summary out of view. The title, the plan bar, the waves and the legend run together with no visual separation, and the legend takes 2 lines because of its `press a row for its card` hint. This change lays out the head as: the title alone (wrapped), a rule, the centred plan bar, a centred summary line, the needs-you line, and a second rule. Wave blocks get a blank line between them, and a rule sets off a shorter legend. Only the pure layout (`layout.ts`) and one case in the view (`view.tsx`) change.

## Success criteria

1. With a plan, the pane opens with the plan title alone, in bold, word-wrapped to the pane width (`columns − 1`), on at most 3 lines (keys `title`, `title-1`, `title-2`). A longer title ends its 3rd line with `…`.
2. Below the title, in order: a dim rule of `─` (`columns − 1` cells, key `rule-head`), the plan bar `▰…▱ n/m` centred (`bar`), a centred dim line `wave i/k · <time> · <tokens> tok` (`stats`), the needs-you line when something is blocked, failed or killed (`needs`), then a second rule (`rule-waves`).
3. One blank line (`gap-<label>`) separates consecutive wave blocks, whether they are folded or not. One blank line (`gap-other`) comes before the `Other` block.
4. A dim rule (`rule-legend`) sits above the legend. The legend lists the 6 states (`◐ running ✓ done ⚠ blocked ✗ failed ⊘ killed ○ to do`) with no `press a row for its card` hint, and fits on one line at 56 columns.
5. Without a plan, the pane keeps its `Agents · N running` header. Only the legend changes: the rule above it and no hint.
6. Rows, wave headers, cards, the needs-you text and folding behave as before. `claude plugin test .` and `claude plugin validate .` pass. Version 0.7.0, and the wiki describes the new layout.

## Decisions

| # | Decision | Choice | Why |
| --- | --- | --- | --- |
| 1 | Head layout | Title left-aligned and wrapped (≤3 lines). Then a rule, the centred bar with `n/m`, a centred dim stats line (wave, time, tokens), the needs-you line and a rule | User's pick from the mockups. Every line fits even at narrow widths. |
| 2 | Legend | All 6 states, no hint, rule above | User's pick. |
| 3 | How to centre | Leading spaces computed in `layout.ts`, not `justifyContent` in the view | The pane already assumes monospace cells (padded columns, rules), and the layout text stays exactly testable. |
| 4 | Blank line | A `Line` with no segments, which the view draws as `<Text> </Text>` | An empty Box has zero height in Ink. |
| 5 | Rules | Dim `'─'.repeat(columns − 1)` | The engine has no divider component, and this keeps the one-cell right slack every line already has. |

## Out of scope

- Row, wave-header, card and needs-you content; the status line; toasts; the dock width (56); the bar width (16 cells). The user asked only for the head, the gaps and the legend.
- The no-plan header (`Agents · N running`). The user asked to restyle the plan view.

## Risks and open questions

- Below 53 columns the legend still wraps to 2 rows in the view while the layout counts it as 1 line. This was already true, so folding may keep one row too many at narrow widths. Accepted.
- On the desktop surface (proportional font), centring by spaces and the rule lengths are only approximate. The same is already true of the padded row columns. Accepted.

## Tolerances

None: no test asserts a computed number.

## Conventions

- **Repo**: the repository root, a Claude Code plugin. There is no package.json and no node_modules. Add no dependencies.
- **Style** (match `hooks/progress/layout.ts`):
  - TypeScript, two-space indent, no semicolons, single quotes, trailing commas.
  - `UPPER_SNAKE` constants with `/** */` docs.
  - A file-top JSDoc bullet list says what the file does.
  - `//` comments only for why.
  - Optional fields are omitted rather than set to `undefined`.
  - `layout.ts` is pure: only `import type` from `'claude-code'`, no `$`, no timers.
- **Mod API reference**: `/tmp/claude-1000/bundled-skills/2.1.325/1a5b281c4a3d36a44ca155813a00a455/plugin-authoring/types/claude-code.d.ts` (if gone: `ls /tmp/claude-1000/bundled-skills/*/*/plugin-authoring/types/claude-code.d.ts`). In tests, `FoundElement.text` is the element's string children in document order.
- **Commands** (from the repo root):
  - `claude plugin test .` runs every `tests/*.test.ts(x)`. It prints `(pass) <name>` / `(fail) <name>` and `N pass / N fail`, and exits 1 on any failure. Baseline: 96 pass, 0 fail, 5 files.
  - `claude plugin validate .` checks the manifest, the hooks and the types; exit 0 means ok.
- **Commits**: executors never commit.
- **Shared contract: the new layout.** Both T1 and T2 build on it. Never rename these keys.
  - `usable = columns - 1`. `R(n)` below means `'─'.repeat(n)`.
  - **With a plan**, the lines in order are:
    1. **Title.** `title`, `title-1`, `title-2`: the plan title word-wrapped to `usable`, one bold segment per line (`{ text, bold: true }`).
       - Wrapping is greedy. Words are split on whitespace and joined by one space. A word longer than `usable` is cut into chunks of `usable` characters.
       - If the wrap gives more than 3 lines, the third line is `fit(lines.slice(2).join(' '), usable)`.
    2. **`rule-head`**: `[{ text: R(usable), dim: true }]`.
    3. **`bar`**, centred.
       - Segments: the bar segments `bar(tasksDone, tasksTotal, 16)` (filled `color: 'success'`, empty `color: 'subtle'`, an empty part left out), then `{ text: ' ${tasksDone}/${tasksTotal}', dim: true }`.
    4. **`stats`**, centred.
       - Text: `wave ${waveIndex}/${waveCount}`. Add ` · ${formatDuration(totalDurationMs)}` when any agent belongs to a plan task, and ` · ${formatTokens(totalTokens)} tok` when the tokens are above 0.
       - It is `fit` to `usable` and becomes one segment `{ text, dim: true }`.
    5. **`needs`**: exactly as today, and only when something needs the person.
    6. **`rule-waves`**: same shape as `rule-head`.
    7. **The wave blocks**: exactly as today. Before every block except the first comes a blank line `{ key: 'gap-${wave.label}', segments: [] }`, whether the block is folded or not.
    8. **Other**: when agents outside the plan exist, `{ key: 'gap-other', segments: [] }`, then `other` and those agent rows, as today.
    9. **`rule-legend`**: same shape as `rule-head`.
    10. **`legend`** (`wrap: true`): the 6 state segments as today, without the `press a row for its card` segment.
  - **Centred** means: prepend `{ text: ' '.repeat(lead) }`, with no other props, where `lead = Math.max(0, Math.floor((usable - L) / 2))` and `L` is the total length of the line's other segments. Leave the pad out when `lead` is 0.
  - **Without a plan**: `header` (as today), the agent rows, `rule-legend`, `legend`. With no agents, the single `empty` line, as today.
  - **Folding**: as today, but the line count includes the head lines above, the gap lines and the two tail lines.
  - **Example**: S1 at 56 columns in `tests/progress-layout.test.ts`:
    ```
    title        Demo
    rule-head    ───────────────────────────────────────────────────────   (55)
    bar          ' '×17 + ▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱ 1/3
    stats        ' '×13 + wave 2/2 · 3m20s · 33.0k tok
    needs        ⚠ needs you: T3 BLOCKED
    rule-waves   (55 × ─)
    wave-1 … act-task-T2      (unchanged)
    gap-2        ''
    wave-2 … reason-task-T3   (unchanged)
    rule-legend  (55 × ─)
    legend       ◐ running ✓ done ⚠ blocked ✗ failed ⊘ killed ○ to do
    ```

## Tasks

### T1: Write the tests for the new pane layout

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/progress-layout.test.ts` (modify)
  - `tests/progress-pane.test.tsx` (modify)
  - `hooks/progress/layout.ts` (read)
- **Instructions**:
  1. In `tests/progress-layout.test.ts`, replace the `LEGEND` constant (line 34) with:
     ```ts
     const LEGEND = '◐ running ✓ done ⚠ blocked ✗ failed ⊘ killed ○ to do'
     const R55 = '─'.repeat(55)
     const R31 = '─'.repeat(31)
     const pad = (n: number) => ' '.repeat(n)
     ```
  2. `layout: S1 at 56 columns`: the expected list becomes:
     ```ts
     ['title', 'Demo'],
     ['rule-head', R55],
     ['bar', pad(17) + '▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱ 1/3'],
     ['stats', pad(13) + 'wave 2/2 · 3m20s · 33.0k tok'],
     ['needs', '⚠ needs you: T3 BLOCKED'],
     ['rule-waves', R55],
     ['wave-1', 'Wave 1 ▰▰▰▱▱▱ 1/2 · 3m20s · 33.0k tok'],
     ['task-T1', '  ✓ T1 Write the parser tests              sonnet 1m30s'],
     ['task-T2', '  ◐ T2 Rename the module                   haiku  1m12s'],
     ['act-task-T2', '    └ Edit view.tsx'],
     ['gap-2', ''],
     ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
     ['task-T3', '  ⚠ T3 Implement the pars… ×2→opus opus   2m10s BLOCKED'],
     ['reason-task-T3', '    └ fixture for T2 missing'],
     ['rule-legend', R55],
     ['legend', LEGEND],
     ```
  3. `layout: S1 at 32 columns drops model and time`: the expected list becomes the following. Keep the length loop below it unchanged.
     ```ts
     ['title', 'Demo'],
     ['rule-head', R31],
     ['bar', pad(5) + '▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱ 1/3'],
     ['stats', pad(1) + 'wave 2/2 · 3m20s · 33.0k tok'],
     ['needs', '⚠ needs you: T3 BLOCKED'],
     ['rule-waves', R31],
     ['wave-1', 'Wave 1 ▰▰▰▱▱▱ 1/2 · 3m20s · 33…'],
     ['task-T1', '  ✓ T1 Write the parser tests'],
     ['task-T2', '  ◐ T2 Rename the module'],
     ['act-task-T2', '    └ Edit view.tsx'],
     ['gap-2', ''],
     ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
     ['task-T3', '  ⚠ T3 Impleme… ×2→opus BLOCKED'],
     ['reason-task-T3', '    └ fixture for T2 missing'],
     ['rule-legend', R31],
     ['legend', LEGEND],
     ```
  4. `layout: segments carry the state colours`:
     - The `bar.segments` expectation becomes `[{ text: pad(17) }, { text: '▰▰▰▰▰', color: 'success' }, { text: '▱▱▱▱▱▱▱▱▱▱▱', color: 'subtle' }, { text: ' 1/3', dim: true }]`.
     - Add these expectations to the same test:
       - The `title` line's segments equal `[{ text: 'Demo', bold: true }]`.
       - The `stats` line's segments equal `[{ text: pad(13) }, { text: 'wave 2/2 · 3m20s · 33.0k tok', dim: true }]`.
       - The `rule-head` line's segments equal `[{ text: R55, dim: true }]`.
       - The `gap-2` line's segments equal `[]`.
  5. `layout: an open card sits under its row`: the expected list is the 56-column list of step 2, with these 4 entries (the same card entries as today) inserted between `['reason-task-T3', …]` and `['rule-legend', R55]`:
     ```ts
     ['card-0', '    principia:executor · opus · blocked · 2m10s'],
     ['card-1', '    STATUS: BLOCKED · fixture for T2 missing'],
     ['card-2', '    attempt 1 · sonnet · failed · 1m00s · tests still …'],
     ['open-a4', 'Open transcript'],
     ```
     Keep the `transcript` expectation.
  6. `layout: done waves fold when the pane overflows`: unfolded, S2 now takes 15 lines.
     - `layoutPane(S2, 56, 14)` must equal:
       ```ts
       ['title', 'Demo'],
       ['rule-head', R55],
       ['bar', pad(17) + '▰▰▰▰▰▰▰▰▰▰▱▱▱▱▱▱ 2/3'],
       ['stats', pad(13) + 'wave 2/2 · 3m20s · 33.0k tok'],
       ['needs', '⚠ needs you: T3 BLOCKED'],
       ['rule-waves', R55],
       ['wave-1', '✓ Wave 1 ▰▰▰▰▰▰ 2/2 · 2m30s · 33.0k tok'],
       ['gap-2', ''],
       ['wave-2', 'Wave 2 ▱▱▱▱▱▱ 0/1 · 3m10s'],
       ['task-T3', '  ⚠ T3 Implement the pars… ×2→opus opus   2m10s BLOCKED'],
       ['reason-task-T3', '    └ fixture for T2 missing'],
       ['rule-legend', R55],
       ['legend', LEGEND],
       ```
     - The `at10` check becomes `at15 = layoutPane(S2, 56, 15)`, with the same two expectations (it contains `task-T1`, and the `task-T2` text is unchanged).
     - The open-card check uses `layoutPane({ ...S2, card: 'task:T1' }, 56, 14)`.
  7. `layout: agents outside the plan sit under Other`: replace the slice expectation with:
     ```ts
     const other = keys.indexOf('other')
     expect(texts(lines).slice(other - 1, other + 4)).toEqual([
       ['gap-other', ''],
       ['other', 'Other'],
       ['agent-a9', '  ◐ refactor stuff                         sonnet 1m12s'],
       ['rule-legend', R55],
       ['legend', LEGEND],
     ])
     expect(lines[other + 1]!.press).toBe('agent:a9')
     ```
     Drop the now-unused `legend` index variable.
  8. `layout: without a plan the agents sit under Agents`: the expected list becomes `[['header', 'Agents · 1 running'], ['agent-a9', '  ◐ refactor stuff                         sonnet 1m12s'], ['rule-legend', R55], ['legend', LEGEND]]`.
  9. `layout: tasks the orchestrator did itself show as done inline`: replace the `header` expectation (line 199) with:
     ```ts
     expect(lineText(byKey('title'))).toBe('Demo')
     expect(lineText(byKey('bar'))).toBe(pad(17) + '▰▰▰▰▰▰▰▰▰▰▱▱▱▱▱▱ 2/3')
     expect(lineText(byKey('stats'))).toBe(pad(19) + 'wave 2/2 · 1m00s')
     ```
  10. Add a new test at the end of the file:
      ```ts
      test('layout: a long title wraps to at most three lines', () => {
        const at = (title: string, columns: number) =>
          texts(layoutPane({ plan: { ...PLAN, title }, agents: [], card: null, now: 0 }, columns, 40))
            .filter(([key]) => String(key).startsWith('title'))
        const long = 'Real crest SVGs plus Harry and the Deathly Hallows on the part 02 page'
        expect(at(long, 56)).toEqual([
          ['title', 'Real crest SVGs plus Harry and the Deathly Hallows on'],
          ['title-1', 'the part 02 page'],
        ])
        expect(at(long, 20)).toEqual([
          ['title', 'Real crest SVGs'],
          ['title-1', 'plus Harry and the'],
          ['title-2', 'Deathly Hallows on…'],
        ])
        expect(at('A'.repeat(40), 32)).toEqual([
          ['title', 'A'.repeat(31)],
          ['title-1', 'A'.repeat(9)],
        ])
      })
      ```
  11. In `tests/progress-pane.test.tsx`, test `pane: a running task is a row with a spinner, model and time`, replace the `header` and `bar` expectations (lines 237–238) with:
      ```ts
      expect(await ui.find({ key: 'header' })).toBeUndefined()
      expect((await ui.find({ key: 'title' }))?.text).toBe('Demo')
      expect((await ui.find({ key: 'rule-head' }))?.text).toBe('─'.repeat(55))
      expect((await ui.find({ key: 'bar' }))?.text).toBe(' '.repeat(17) + '▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱▱ 0/3')
      expect((await ui.find({ key: 'stats' }))?.text).toMatch(/^ +wave 1\/2 · \d+s$/)
      expect((await ui.find({ key: 'gap-2' }))?.type).toBe('Text')
      ```
- **Acceptance criteria**:
  - [ ] Every expectation in steps 1–11 is in the files exactly as written.
  - [ ] Before T2, `claude plugin test .` reports 87 pass and 10 fail. The failing tests are exactly these 10:
    - `layout: S1 at 56 columns`
    - `layout: S1 at 32 columns drops model and time`
    - `layout: segments carry the state colours`
    - `layout: an open card sits under its row`
    - `layout: done waves fold when the pane overflows`
    - `layout: agents outside the plan sit under Other`
    - `layout: without a plan the agents sit under Agents`
    - `layout: tasks the orchestrator did itself show as done inline`
    - `layout: a long title wraps to at most three lines`
    - `pane: a running task is a row with a spinner, model and time`
- **Verify**: `claude plugin test . 2>&1 | grep -E '^\(fail\)|pass$|fail$'` → the 10 `(fail)` names above, `87 pass`, `10 fail`.
- **Don't**:
  - Edit files not listed under Files (never `hooks/progress/*`).
  - Change tests other than the ones named in steps 2–11.
  - Loosen an exact expectation into a regex, except the `stats` one in step 11, which holds a live duration.

### T2: Lay out the title, rules, centred bar and stats, gaps and short legend

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `hooks/progress/layout.ts` (modify)
  - `hooks/progress/view.tsx` (modify)
  - `tests/progress-layout.test.ts` (read)
  - `tests/progress-pane.test.tsx` (read)
- **Instructions**:
  1. In `layout.ts`, add these constants:
     - `/** Lines the plan title may take; the last one ends with an ellipsis when cut. */ const TITLE_MAX_LINES = 3`
     - `/** The character a rule repeats. */ const RULE_CHAR = '─'`
  2. Add these internal helpers:
     ```ts
     /** Greedy word wrap to `width`; a word longer than `width` is cut into chunks. */
     function wrapWords(text: string, width: number): string[] {
       const lines: string[] = []
       let current = ''
       for (const word of text.split(/\s+/).filter(w => w !== '')) {
         for (let i = 0; i < word.length; i += width) {
           const chunk = word.slice(i, i + width)
           if (current === '') current = chunk
           else if (current.length + 1 + chunk.length <= width) current += ` ${chunk}`
           else {
             lines.push(current)
             current = chunk
           }
         }
       }
       if (current !== '') lines.push(current)
       return lines
     }

     /** The plan title as bold lines, at most TITLE_MAX_LINES; the last is cut with an ellipsis. */
     function titleLines(title: string, usable: number): Line[] {
       const wrapped = wrapWords(title, Math.max(1, usable))
       const shown =
         wrapped.length > TITLE_MAX_LINES
           ? [...wrapped.slice(0, TITLE_MAX_LINES - 1), fit(wrapped.slice(TITLE_MAX_LINES - 1).join(' '), usable)]
           : wrapped
       return shown.map((text, i) => oneSegment(i === 0 ? 'title' : `title-${i}`, { text, bold: true }))
     }

     /** A dim rule across the usable width. */
     const ruleLine = (key: string, usable: number): Line =>
       oneSegment(key, { text: RULE_CHAR.repeat(Math.max(0, usable)), dim: true })

     /** A blank line; the view draws it as one space. */
     const gapLine = (key: string): Line => ({ key, segments: [] })

     /** A line whose segments are centred in the usable width by a leading pad segment. */
     function centred(key: string, segments: Segment[], usable: number): Line {
       const length = segments.reduce((n, s) => n + s.text.length, 0)
       const lead = Math.max(0, Math.floor((usable - length) / 2))
       return { key, segments: lead > 0 ? [{ text: ' '.repeat(lead) }, ...segments] : segments }
     }
     ```
  3. In `layoutPane`, with a plan, replace the `header` string and the `head` array with:
     ```ts
     const stats =
       `wave ${sum.waveIndex}/${sum.waveCount}` +
       (inPlan ? ` · ${formatDuration(sum.totalDurationMs)}` : '') +
       (sum.totalTokens > 0 ? ` · ${formatTokens(sum.totalTokens)} tok` : '')
     const head: Line[] = [
       ...titleLines(plan.title, usable),
       ruleLine('rule-head', usable),
       centred('bar', [...barSegments(sum.tasksDone, sum.tasksTotal, PLAN_BAR_CELLS), { text: ` ${sum.tasksDone}/${sum.tasksTotal}`, dim: true }], usable),
       centred('stats', [{ text: fit(stats, usable), dim: true }], usable),
     ]
     const needs = needsLine(s, usable)
     if (needs) head.push(needs)
     head.push(ruleLine('rule-waves', usable))
     ```
  4. The `Other` tail:
     - Make it start with `gapLine('gap-other')` before the `other` line.
     - After the Other block (or with no Other block), the tail ends with `ruleLine('rule-legend', usable)` then `legendLine()`.
  5. Gaps between wave blocks:
     - The total becomes `head.length + blocks.reduce((n, b) => n + b.lines.length, 0) + Math.max(0, blocks.length - 1) + tail.length`.
     - The return becomes `[...head, ...blocks.flatMap((b, i) => (i === 0 ? b.lines : [gapLine(`gap-${b.wave.label}`), ...b.lines])), ...tail]`.
     - The folding loop itself is unchanged.
  6. Without a plan (and with agents), return `header`, the agent rows, `ruleLine('rule-legend', usable)`, `legendLine()`. The `header` line itself is unchanged.
  7. In `legendLine()`, remove the `{ text: 'press a row for its card', dim: true }` segment. Keep `wrap: true` and the 6 state segments.
  8. Update the file-top JSDoc bullets of `layout.ts` to describe the new head: the title wrapped to 3 lines, rules, the centred bar and stats, the needs-you line. Also mention the blank lines between blocks, and the rule and legend at the end.
  9. In `view.tsx`, inside `lines.map`, right after the `empty` check, add `if (line.segments.length === 0) return <Text key={line.key}>{' '}</Text>`. Add a JSDoc bullet: "A line with no segments draws as a blank row."
- **Acceptance criteria**:
  - [ ] `claude plugin test .` reports 97 pass, 0 fail.
  - [ ] `claude plugin validate .` exits 0.
  - [ ] `grep -c "press a row for its card" hooks/progress/layout.ts` → 0.
- **Verify**: `claude plugin test . 2>&1 | tail -3 && claude plugin validate . && echo VALID` → `97 pass`, `0 fail`, `VALID`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit the tests written by T1.
  - Change row, wave-header, card or needs-you text, the bar width, `PANE_COLUMNS`, or anything in `model.ts`/`index.tsx`.
  - Centre with `justifyContent` in the view; the centring lives in `layout.ts`.

### T3: Document the new layout and bump to 0.7.0

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `docs/wiki/commands.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In `docs/wiki/commands.md` (`## /progress` section), in the bullet starting `- **Progress and attention.**`, replace `a \`⚠ needs you:\` line under the plan bar names it` with `a \`⚠ needs you:\` line under the plan summary names it`.
  2. In the same section, replace the whole bullet that starts `- **Header and status line.**` with:
     `- **Layout and status line.** The plan title sits alone at the top, wrapped to at most three lines. Under it, between two rules, the plan bar with tasks done/total and a line with the wave n/m, the duration and the tokens of the plan, both centred. Each wave header carries its own duration and tokens; a blank line separates wave blocks, and a rule and the legend of the six state glyphs close the pane. The status line reads \`principia ● wave 2/3 · 4/7 done · 1 running\`. The wave shown is the furthest one reached (never earlier than a wave that is running).`
  3. In `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, change `"version": "0.6.1"` to `"version": "0.7.0"`.
- **Acceptance criteria**:
  - [ ] `grep -c 'Layout and status line' docs/wiki/commands.md` → 1, and `grep -c 'Header and status line' docs/wiki/commands.md` → 0.
  - [ ] `grep -c 'under the plan summary names it' docs/wiki/commands.md` → 1.
  - [ ] Both JSON files contain `"version": "0.7.0"` and no `0.6.1`.
- **Verify**: `grep -c 'Layout and status line' docs/wiki/commands.md && grep -c 'under the plan summary' docs/wiki/commands.md && grep -h '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → `1`, `1`, two lines with `0.7.0`.
- **Don't**:
  - Edit files not listed under Files.
  - Reword other bullets of the wiki or the README.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 1 | T1, T3 | Re-run T1's Verify: exactly the 10 named failures, 87 pass. Re-run T3's Verify. |
| 2 | T2 | Re-run T2's Verify: 97 pass, 0 fail, validate exits 0. |

## Final verification

- `claude plugin test .` → `97 pass`, `0 fail` (criteria 1–6, through the layout and pane tests).
- `claude plugin validate .` → exit 0.
- `git diff --stat` → only the files under the tasks' Files, plus this plan folder.
- Manual (the user): `/reload-plugins`, run a plan, and look at `/progress`. The title is alone on top, the bar and stats are centred between the rules, there is a blank line between waves, and a one-line legend sits under a rule.

## Closing

1. Run every command of Final verification; stop and report at the first failure.
2. Set `status: done` in `docs/changes/progress-pane-layout/plan.md`.
3. Post the block of `## Commit` for the user. This repo has no git principle, so agents do not commit.

## Commit

```bash
git add hooks/progress/layout.ts hooks/progress/view.tsx tests/progress-layout.test.ts tests/progress-pane.test.tsx docs/wiki/commands.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/changes/progress-pane-layout
git commit -F - <<'EOF'
feat(progress): title on top, centred plan bar, rules and gaps (v0.7.0)

The plan title now sits alone at the top of the progress pane,
wrapped to at most three lines, instead of sharing a cut-off line
with the summary. Two rules frame the plan bar and a summary line
(wave, duration, tokens), both centred; the needs-you line sits
just above the lower rule. A blank line separates wave blocks and
the Other block, and a rule sets off the legend, which drops the
"press a row for its card" hint so it fits on one line at 56
columns.
EOF
```

## Deviations

- T1 step 11 / T2 step 9: the test harness reports `key` on `Box` and `Button` elements but never on `Text`, so a bare `<Text key>` gap cannot be found by key. The view draws a gap as `<Box key={line.key}><Text>{' '}</Text></Box>`, and the pane test expects `gap-2` to be a `Box`.
