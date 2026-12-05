import { expect, test } from 'claude-code/testing'
import { parsePlan } from '../hooks/progress/plan'

const DEMO_PATH = '/r/docs/changes/demo/plan.md'

const DEMO = [
  '---',
  'status: approved',
  'slug: demo',
  '---',
  '',
  '# Plan: Demo change',
  '',
  '## Context',
  '',
  'Why this change exists, in a few lines.',
  '',
  '## Tasks',
  '',
  '### T1: Write the parser tests',
  '- **Model**: sonnet',
  '- **Agent**: principia:executor',
  '- **Files**:',
  '  - tests/progress-plan.test.ts',
  '- **Depends on**: none',
  '',
  '### T2: Rename the module',
  '- **Files**:',
  '  - hooks/register.ts',
  '  - hooks/index.ts',
  '- **Model**: haiku (mechanical)',
  '- **Agent**: principia:executor-fast',
  '',
  '### T3: Implement the parser',
  '- **Model**: sonnet',
  '- **Agent**: principia:executor',
  '- **Files**:',
  '  - hooks/progress/plan.ts',
  '- **Depends on**: T1, T2',
  '',
  '## Execution waves',
  '',
  '| Wave | Tasks (in parallel) | Gate before the next wave |',
  '| --- | --- | --- |',
  '| 1 | T1, T2 | tests red |',
  '| 2 | T3 | all green |',
  '',
  '## Final verification',
  '',
  'Run the whole suite.',
  '',
].join('\n')

const DEMO_PLAN = {
  path: DEMO_PATH,
  slug: 'demo',
  title: 'Demo change',
  status: 'approved',
  tasks: [
    { id: 'T1', title: 'Write the parser tests', agent: 'principia:executor', model: 'sonnet' },
    { id: 'T2', title: 'Rename the module', agent: 'principia:executor-fast', model: 'haiku' },
    { id: 'T3', title: 'Implement the parser', agent: 'principia:executor', model: 'sonnet' },
  ],
  waves: [
    { label: '1', taskIds: ['T1', 'T2'] },
    { label: '2', taskIds: ['T3'] },
  ],
}

test('plan: a template plan parses tasks, agents, models and waves', () => {
  expect(parsePlan(DEMO, DEMO_PATH)).toEqual(DEMO_PLAN)
})

test('plan: a Review section changes no task or wave', () => {
  const review = [
    '',
    '## Review',
    '',
    '### Assumptions',
    '',
    '- A1 [high]: T3 adds a dependency, because it is shorter. Tasks: T3. Instead: write it by hand.',
    '- A2: bump the version. Tasks: T2. Instead: no bump.',
    '',
    '### Files touched',
    '',
    '- `hooks/progress/`: plan.ts. The parser.',
    '- `hooks/`: register.ts, index.ts. The rename. (A2)',
    '',
    '### Risks',
    '',
    '- The rename breaks an import: two names. Mitigation: grep for the old name.',
    '- Riskiest task: T2 Rename the module, because it touches two files.',
  ]
  const marker = 'Why this change exists, in a few lines.'
  const lines = DEMO.split('\n')
  const at = lines.indexOf(marker)
  expect(at).toBeGreaterThan(-1)
  const withReview = [...lines.slice(0, at + 1), ...review, ...lines.slice(at + 1)].join('\n')
  const parsed = parsePlan(withReview, DEMO_PATH)
  expect(parsed?.tasks).toEqual(DEMO_PLAN.tasks)
  expect(parsed?.waves).toEqual(DEMO_PLAN.waves)
  expect(parsed?.tasks.length).toBe(3)
})

test('plan: deviations a real plan shows are tolerated', () => {
  const text = [
    '---',
    'status: done',
    '---',
    '',
    '# Plan: Hogwarts',
    '',
    '> **Pending: T3.** T1–T2 are done.',
    '',
    '## Tasks',
    '',
    '### T1: First',
    '- **Agent**: principia:executor',
    '',
    '### T2: Second',
    '- **Model**: sonnet',
    '- **Verify**: the eval command of T2 → ok',
    '',
    '### T3: Third',
    '- **Depends on**: T1, and the four files existing',
    '',
    '## Execution waves',
    '',
    '| Wave | Tasks | Gate |',
    '| --- | --- | --- |',
    '| 1 | T1, T2 | ok |',
    '| later | T3 | Only after the user saves |',
    '',
    '## Tolerances',
    '',
    '| Quantity | Tolerance |',
    '| --- | --- |',
    '| T9 | 1e-6 |',
    '',
  ].join('\n')
  const plan = parsePlan(text, '/r/docs/changes/hogwarts/plan.md')
  expect(plan?.slug).toBe('hogwarts')
  expect(plan?.status).toBe('done')
  expect(plan?.tasks.length).toBe(3)
  expect(plan?.waves).toEqual([
    { label: '1', taskIds: ['T1', 'T2'] },
    { label: 'later', taskIds: ['T3'] },
  ])
})

test('plan: a plan-mode file without frontmatter or waves', () => {
  const text = [
    '# Plan: Panel',
    '',
    '## Decision 01: x',
    '',
    'Some reasoning about the decision.',
    '',
    '### T1: A',
    '',
    '### T2: B',
    '',
  ].join('\n')
  const plan = parsePlan(text, '/home/u/.claude/plans/i-want-deep.md')
  expect(plan?.status).toBe('')
  expect(plan?.slug).toBe('i-want-deep')
  expect(plan?.title).toBe('Panel')
  expect(plan?.waves).toEqual([{ label: 'unscheduled', taskIds: ['T1', 'T2'] }])
})

test('plan: tasks missing from the waves table are unscheduled', () => {
  const text = [
    '# Plan: Partial',
    '',
    '### T1: One',
    '',
    '### T2: Two',
    '',
    '## Execution waves',
    '',
    '| Wave | Tasks | Gate |',
    '| --- | --- | --- |',
    '| 1 | T1 | g |',
    '',
  ].join('\n')
  const plan = parsePlan(text, '/r/docs/changes/partial/plan.md')
  expect(plan?.waves).toEqual([
    { label: '1', taskIds: ['T1'] },
    { label: 'unscheduled', taskIds: ['T2'] },
  ])
})

test('plan: a wave that names no task is left out', () => {
  const text = [
    '# Plan: Orchestrator steps',
    '',
    '### T1: One',
    '',
    '### T2: Two',
    '',
    '## Execution waves',
    '',
    '| Wave | Tasks (in parallel) | Gate before the next wave |',
    '| --- | --- | --- |',
    '| 0 | orchestrator: `git switch -c feat/x`; the user runs `./run_dev.sh` | branch is feat/x |',
    '| 1 | T1 | g |',
    '| 2b | orchestrator: save `check.mjs`; T2 | g |',
    '| 3 | Tuning session (below) | ends when the user says "freeze" |',
    '',
  ].join('\n')
  const plan = parsePlan(text, '/r/docs/changes/steps/plan.md')
  expect(plan?.waves).toEqual([
    { label: '1', taskIds: ['T1'] },
    { label: '2b', taskIds: ['T2'] },
  ])
})

test('plan: T1 and T10 are told apart', () => {
  const text = [
    '# Plan: Ten',
    '',
    '### T1: One',
    '',
    '### T10: Ten',
    '',
    '## Execution waves',
    '',
    '| Wave | Tasks | Gate |',
    '| --- | --- | --- |',
    '| 1 | T1, T10 | g |',
    '',
  ].join('\n')
  const plan = parsePlan(text, '/r/docs/changes/ten/plan.md')
  expect(plan?.tasks.length).toBe(2)
  expect(plan?.waves).toEqual([{ label: '1', taskIds: ['T1', 'T10'] }])
})

test('plan: CRLF line endings parse the same', () => {
  expect(parsePlan(DEMO.replace(/\n/g, '\r\n'), DEMO_PATH)).toEqual(DEMO_PLAN)
})

test('plan: text without tasks is not a plan', () => {
  expect(parsePlan('# Notes\n\nnothing here', '/r/notes.md')).toBeNull()
})

/** A plan with no frontmatter, its status stated in the text above the first section. */
function proseStatusPlan(statusLine: string, extra: string[] = []): string {
  return ['# P5b: End-of-mission reward', '', statusLine, 'Depends on: abc123.', '', ...extra, '## Tasks', '', '### T1: A', '', '### T2: B', ''].join('\n')
}

test('plan: with no frontmatter, a Status line above the first section gives the status', () => {
  const path = '/r/docs/changes/end-reward/plan.md'
  expect(parsePlan(proseStatusPlan('Status: proposed (2026-11-28), waiting for approval.'), path)?.status).toBe('proposed')
  expect(parsePlan(proseStatusPlan('Status: Approved (2026-11-28)'), path)?.status).toBe('approved')
  expect(parsePlan(proseStatusPlan('**Status**: done'), path)?.status).toBe('done')
  expect(parsePlan(proseStatusPlan('**Status:** approved'), path)?.status).toBe('approved')
  expect(parsePlan(proseStatusPlan('> Status: approved'), path)?.status).toBe('approved')
})

test('plan: the frontmatter status wins over a Status line in the text', () => {
  const text = ['---', 'status: done', '---', '', proseStatusPlan('Status: approved')].join('\n')
  expect(parsePlan(text, '/r/docs/changes/x/plan.md')?.status).toBe('done')
})

test('plan: a Status line under a section is not the plan status', () => {
  const text = proseStatusPlan('Depends on: nothing.', ['## Decision 01: x', '', 'Status: approved', ''])
  expect(parsePlan(text, '/r/docs/changes/x/plan.md')?.status).toBe('')
})
