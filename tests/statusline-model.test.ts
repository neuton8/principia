import { expect, test } from 'claude-code/testing'
import type { StatusSnapshot } from '../types'
import type { Segment } from '../hooks/progress/layout'
import {
  backgroundPill,
  contextPercent,
  layoutRow,
  planText,
  PILL_LEAD,
} from '../hooks/statusline/model'

// Pure row-model tests: they take neither `$` nor `on`.

/** The cells the engine's mode label and the tab take beside the row. */
const MODE_LABEL_COLUMNS = 22
const TAB_COLUMNS = 14

const NOW = 1_000_000_000_000

const SNAP: StatusSnapshot = {
  model: 'claude-opus-5-5',
  folder: 'principia',
  branch: 'master',
  ctxPercent: 0,
  fiveHour: { percent: 55, resetsAt: NOW + 9_360_000 },
  sevenDay: { percent: 76, resetsAt: NOW + 194_400_000 },
}

const text = (line: Segment[]): string => line.map(s => s.text).join('')

const row = (columns: number, snap: StatusSnapshot | null = SNAP, plan?: string, pill?: string): Segment[] =>
  layoutRow({
    snap,
    ...(plan === undefined ? {} : { plan }),
    ...(pill === undefined ? {} : { pill }),
    menuOpen: false,
    columns,
    now: NOW,
  })

/** The line fits beside the engine's mode label, the pill and the tab. */
function expectFits(line: Segment[], columns: number, pill?: string): void {
  const budget = columns - MODE_LABEL_COLUMNS - TAB_COLUMNS - (pill ? PILL_LEAD.length + pill.length : 0)
  expect(text(line).length).toBeLessThanOrEqual(budget)
}

test('statusline model: 160 columns draw bars and both resets', () => {
  const line = row(160)
  expect(text(line)).toBe(
    'Opus 5.5 · principia · master │ ctx ░░░░░░░░░░ 0% │ 5h █████░░░░░ 55% (resets 2h36m) │ 7d ███████░░░ 76% (resets 2d06h)',
  )
  expectFits(line, 160)
})

test('statusline model: 120 columns drop the bars and the 7d reset', () => {
  const line = row(120)
  expect(text(line)).toBe('Opus 5.5 · principia · master │ ctx 0% │ 5h 55% (resets 2h36m) │ 7d 76%')
  expectFits(line, 120)
})

test('statusline model: 80 columns drop the resets and the folder', () => {
  const line = row(80)
  expect(text(line)).toBe('Opus 5.5 · master │ ctx 0% │ 5h 55% │ 7d 76%')
  expectFits(line, 80)
})

test('statusline model: 60 columns keep the model and the context', () => {
  const line = row(60)
  expect(text(line)).toBe('Opus 5.5 │ ctx 0%')
  expectFits(line, 60)
})

test('statusline model: the pill takes its room from the line', () => {
  const line = row(80, SNAP, undefined, '1 shell')
  expect(text(line)).toBe('Opus 5.5 │ ctx 0% │ 5h 55%')
  expectFits(line, 80, '1 shell')
})

test('statusline model: the plan text is kept to the end, then cut', () => {
  const plan = 'wave 3 (4/4) · 10/11 done · 1 running'
  expect(text(row(100, SNAP, plan))).toBe(`Opus 5.5 │ ctx 0% │ ${plan}`)
  const line = row(60, SNAP, plan)
  expect(text(line)).toBe('Opus 5.5 │ wave 3 (4/4)…')
  expectFits(line, 60)
})

test('statusline model: a 101-column terminal with a pill draws one line, as in the bug report', () => {
  const snap: StatusSnapshot = {
    model: 'claude-opus-5-5',
    folder: 'my-project',
    branch: 'main',
    ctxPercent: 9,
    fiveHour: { percent: 26, resetsAt: NOW + 9_780_000 },
    sevenDay: { percent: 12, resetsAt: NOW + 15_180_000 },
  }
  const line = row(101, snap, '2 running', '1 shell')
  expect(text(line)).toBe('Opus 5.5 · main │ ctx 9% │ 5h 26% │ 7d 12% │ 2 running')
  expectFits(line, 101, '1 shell')
})

test('statusline model: every width from 20 to 200 draws one line that fits', () => {
  for (let columns = 20; columns <= 200; columns++) {
    for (const plan of [undefined, 'wave 2b (3/4) · 5/9 done · 2 running']) {
      for (const pill of [undefined, '2 shells, 1 monitor']) {
        const line = row(columns, SNAP, plan, pill)
        expect(line.length).toBeGreaterThan(0)
        const budget = columns - MODE_LABEL_COLUMNS - TAB_COLUMNS - (pill ? PILL_LEAD.length + pill.length : 0)
        // Below the model's own width only the cut model is left, two cells at least.
        if (budget >= 'Opus 5.5'.length) expectFits(line, columns, pill)
      }
    }
  }
})

test('statusline model: percents are coloured by level', () => {
  const segs = row(160)
  const colourOf = (needle: string): (string | undefined)[] =>
    segs.filter(s => s.text.includes(needle)).map(s => s.color)
  expect(colourOf('55%')).toEqual(['success'])
  expect(colourOf('76%')).toEqual(['warning'])
  const bar55 = segs.find(s => s.text === '█████')
  expect(bar55?.color).toBe('success')
  const bar76 = segs.find(s => s.text === '███████')
  expect(bar76?.color).toBe('warning')
  const hot = row(160, { ...SNAP, ctxPercent: 95 }).filter(s => s.text.includes('95%'))
  expect(hot.map(s => s.color)).toEqual(['error'])
})

test('statusline model: the plan text joins the line', () => {
  const line = row(160, SNAP, 'wave 1/2 · 0/3 done · 1 running')
  expect(text(line)).toBe(
    'Opus 5.5 · principia · master │ ctx 0% │ 5h 55% (resets 2h36m) │ 7d 76% (resets 2d06h) │ wave 1/2 · 0/3 done · 1 running',
  )
  expectFits(line, 160)
})

test('statusline model: without rate limits only the context shows', () => {
  const { fiveHour: _f, sevenDay: _s, ...bare } = SNAP
  expect(text(row(160, bare))).toBe('Opus 5.5 · principia · master │ ctx ░░░░░░░░░░ 0%')
})

test('statusline model: no snapshot draws an empty line', () => {
  expect(row(160, null)).toEqual([])
})

test('statusline model: contextPercent C1 tokens over the auto-compact threshold', () => {
  const v = contextPercent({
    tokens: 150000,
    percent: 75,
    breakdown: { percentage: 75, totalTokens: 150000, autoCompactThreshold: 167000 },
  })
  expect(Math.abs(v - 89.82)).toBeLessThan(0.01)
})

test('statusline model: contextPercent C2 no threshold uses the breakdown percentage', () => {
  expect(contextPercent({ percent: 50, breakdown: { percentage: 60, totalTokens: 120000 } })).toBe(60)
})

test('statusline model: contextPercent C3 no breakdown uses the engine percent', () => {
  expect(contextPercent({ percent: 12 })).toBe(12)
})

test('statusline model: contextPercent C4 an empty reading is 0', () => {
  expect(contextPercent({})).toBe(0)
})

test('statusline model: contextPercent C5 past the threshold exceeds 100', () => {
  const v = contextPercent({
    tokens: 170000,
    breakdown: { percentage: 85, totalTokens: 170000, autoCompactThreshold: 167000 },
  })
  expect(Math.abs(v - 101.8)).toBeLessThan(0.01)
})

test('statusline model: contextPercent C6 falls back to breakdown tokens when tokens are missing', () => {
  expect(
    contextPercent({ breakdown: { percentage: 50, totalTokens: 100000, autoCompactThreshold: 160000 } }),
  ).toBe(62.5)
})

test('statusline model: contextPercent C7 a zero threshold is not usable', () => {
  expect(
    contextPercent({
      tokens: 80000,
      breakdown: { percentage: 40, totalTokens: 80000, autoCompactThreshold: 0 },
    }),
  ).toBe(40)
})

test('statusline model: C1 ctx 89.82 shows 90% in error', () => {
  const segs = row(160, { ...SNAP, ctxPercent: 89.82 })
  expect(segs.find(s => s.text === ' 90%')?.color).toBe('error')
})

test('statusline model: C5 ctx 101.8 shows 102% with a full bar', () => {
  const segs = row(160, { ...SNAP, ctxPercent: 101.8 })
  expect(text(segs)).toContain('ctx ██████████ 102%')
  expect(segs.find(s => s.text === ' 102%')?.color).toBe('error')
})

test('statusline model: backgroundPill finds running background work only', () => {
  expect(backgroundPill('? for shortcuts · 2 shells, 1 monitor')).toBe('2 shells, 1 monitor')
  expect(backgroundPill('1 shell')).toBe('1 shell')
  expect(backgroundPill('3 background tasks')).toBe('3 background tasks')
  expect(backgroundPill('ran 2 shell commands')).toBeNull()
  expect(backgroundPill('? for shortcuts')).toBeNull()
})

test('statusline model: planText is undefined with nothing to show', () => {
  expect(planText(null, [], 0)).toBeUndefined()
})
