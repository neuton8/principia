import type { AgentSpawnInput, On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { AgentDot, ParsedPlan } from '../types'
import { alertKeys, bandList, bandVisible, clampOffset, layoutBand, snapOffset } from '../hooks/progress/band'
import type { BandInput } from '../hooks/progress/band'
import { fit } from '../hooks/progress/layout'
import { STATE_GLYPH, formatDuration, spinnerFrame, summarize, waveText } from '../hooks/progress/model'

// Pure tests call the band's layout with hand-built plans and dots. Harness tests mount the
// AbovePrompt hook with nothing beneath the plugin: each `on` hook stands for the engine.

const NOW = 1_000_000

/** A plan of tasks T1..Tn titled "Task <i>", with the given waves (one wave of all tasks by default). */
const mkPlan = (n: number, waves?: string[][], status = 'approved'): ParsedPlan => {
  const ids = Array.from({ length: n }, (_, i) => 'T' + (i + 1))
  return {
    path: '/p/plan.md',
    slug: 'demo',
    title: 'Demo',
    status,
    tasks: ids.map(id => ({ id, title: 'Task ' + id.slice(1) })),
    waves: (waves ?? [ids]).map((taskIds, i) => ({ label: String(i + 1), taskIds })),
  }
}

/** A dot of a task: it started `ageMs` ago, and ended `endedAgoMs` ago when that is given. */
const mkDot = (
  taskId: string,
  state: AgentDot['state'],
  over: { model?: string; ageMs?: number; endedAgoMs?: number; agentId?: string } = {},
): AgentDot => ({
  agentId: over.agentId ?? 'a' + taskId.slice(1),
  taskId,
  description: taskId + ': work',
  agentType: 'principia:executor',
  model: over.model ?? 'sonnet',
  state,
  startedAt: NOW - (over.ageMs ?? 72_000),
  ...(over.endedAgoMs === undefined ? {} : { endedAt: NOW - over.endedAgoMs }),
  activity: [],
  alerted: [],
})

/** A finished dot: it ran 72 s and ended now. */
const ended = (taskId: string, state: AgentDot['state'] = 'done'): AgentDot => mkDot(taskId, state, { endedAgoMs: 0 })

const input = (plan: ParsedPlan, agents: AgentDot[], over: Partial<BandInput> = {}): BandInput => ({
  plan,
  agents,
  now: NOW,
  slowMs: null,
  columns: 80,
  offset: 0,
  ...over,
})

const bandText = (line: { segments: { text: string }[] }): string => line.segments.map(s => s.text).join('')

const lineOf = (lines: ReturnType<typeof layoutBand>, key: string) => lines.find(l => l.key === key)
const textOf = (lines: ReturnType<typeof layoutBand>, key: string) => {
  const line = lineOf(lines, key)
  return line ? bandText(line) : undefined
}

/** A failed dot of a task, with the reason its report gave. */
const failed = (taskId: string, reason: string): AgentDot => ({ ...ended(taskId, 'failed'), reason })

/** Nine tasks in three waves: T1..T3 done, T6 failed with a reason, T5 running past slowMs, T4 running, T7..T9 waiting. */
const nine = (over: Partial<BandInput> = {}): BandInput =>
  input(
    mkPlan(9, [
      ['T1', 'T2', 'T3'],
      ['T4', 'T5', 'T6', 'T7'],
      ['T8', 'T9'],
    ]),
    [
      ended('T1'),
      ended('T2'),
      ended('T3'),
      failed('T6', 'verify: 2 tests failing in tests/band.test.tsx'),
      {
        ...mkDot('T5', 'running', { ageMs: 660_000 }),
        activity: [{ toolUseId: 'u5', tool: 'Bash', summary: 'claude plugin test .', isDone: false, isError: false }],
      },
      {
        ...mkDot('T4', 'running'),
        activity: [{ toolUseId: 'u4', tool: 'Edit', summary: 'band.ts', isDone: false, isError: false }],
      },
    ],
    { slowMs: 600_000, ...over },
  )

/** The keys of nine()'s list, in band order. */
const NINE_KEYS = [
  'band-task-T6',
  'band-sub-T6',
  'band-task-T5',
  'band-sub-T5',
  'band-task-T4',
  'band-sub-T4',
  'band-task-T7',
  'band-task-T8',
  'band-task-T9',
  'band-task-T1',
  'band-task-T2',
  'band-task-T3',
]

/** A sub-line's text without its indent. */
const subText = (lines: ReturnType<typeof layoutBand>, key: string) => textOf(lines, key)?.trimStart()

/** 10 tasks, T1..T8 failed with a reason, T9 and T10 without an agent. */
const eightFailed = () =>
  input(
    mkPlan(10),
    ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'].map(id => failed(id, 'verify: ' + id + ' failing')),
  )

test('band model: the header counts the wave, the done and the running tasks', () => {
  const plan = mkPlan(3)
  const agents = [mkDot('T1', 'running')]
  const lines = layoutBand(input(plan, agents))
  expect(waveText(summarize(plan, agents, NOW))).toBe('wave 1/1')
  expect(textOf(lines, 'band-header')).toBe('principia · wave 1/1 · 0/3 done · 1 running')
  expect(lines[0]?.key).toBe('band-header')
})

test('band model: a list that fits the window has no scroll mark in the header', () => {
  const lines = layoutBand(input(mkPlan(3), [mkDot('T1', 'running')]))
  expect(lines).toHaveLength(4)
  expect(textOf(lines, 'band-header')?.includes('↕')).toBe(false)
})

test('band model: a running row is spinner, ID, title, model and time', () => {
  const lines = bandList(input(mkPlan(3), [mkDot('T1', 'running')]))
  expect(textOf(lines, 'band-task-T1')).toBe(spinnerFrame(NOW) + ' T1 Task 1 sonnet ' + formatDuration(72_000))
  expect(textOf(lines, 'band-task-T1')).toBe(spinnerFrame(NOW) + ' T1 Task 1 sonnet 1m12s')
})

test('band model: rows go running, then waiting, then done, with their glyphs', () => {
  const lines = bandList(input(mkPlan(3), [ended('T1'), mkDot('T2', 'running')]))
  expect(lines.map(l => l.key)).toEqual(['band-task-T2', 'band-task-T3', 'band-task-T1'])
  expect(textOf(lines, 'band-task-T1')).toBe('✓ T1 Task 1 sonnet 1m12s')
  expect(textOf(lines, 'band-task-T2')).toBe(spinnerFrame(NOW) + ' T2 Task 2 sonnet 1m12s')
  expect(textOf(lines, 'band-task-T3')).toBe('· T3 Task 3')
})

test('band model: the list holds alerts, running, waiting this wave, other waiting, then done, with sub-lines', () => {
  const lines = bandList(nine())
  expect(lines.map(l => l.key)).toEqual(NINE_KEYS)
  expect(subText(lines, 'band-sub-T6')).toBe('└ verify: 2 tests failing in tests/band.test.tsx')
  expect(subText(lines, 'band-sub-T5')).toBe('└ Bash claude plugin test .')
  expect(subText(lines, 'band-sub-T4')).toBe('└ Edit band.ts')
  expect(lines.some(l => l.key.startsWith('band-done'))).toBe(false)
  expect(lines.some(l => l.key.startsWith('band-waiting'))).toBe(false)
})

test('band model: the band is a header and the first seven list lines, with the range in the header', () => {
  const lines = layoutBand(nine())
  expect(lines).toHaveLength(8)
  expect(textOf(lines, 'band-header')?.endsWith(' · ↕ 1–7/12')).toBe(true)
  expect(lines.slice(1).map(l => l.key)).toEqual(NINE_KEYS.slice(0, 7))
})

test('band model: eight failed tasks still make a band of eight lines, at any offset', () => {
  expect(layoutBand(eightFailed())).toHaveLength(8)
  for (const offset of [0, 3, 50]) {
    expect(layoutBand({ ...eightFailed(), offset }).length).toBeLessThanOrEqual(8)
  }
})

test('band model: a running task whose only activity is done has no sub-line', () => {
  const dot = {
    ...mkDot('T4', 'running'),
    activity: [{ toolUseId: 'u4', tool: 'Edit', summary: 'band.ts', isDone: true, isError: false }],
  }
  const lines = bandList(input(mkPlan(4), [dot]))
  expect(lineOf(lines, 'band-task-T4')).toBeDefined()
  expect(lineOf(lines, 'band-sub-T4')).toBeUndefined()
})

test('band model: a blocked task with no reason has no sub-line', () => {
  const lines = bandList(input(mkPlan(4), [ended('T4', 'blocked')]))
  expect(lineOf(lines, 'band-task-T4')).toBeDefined()
  expect(lineOf(lines, 'band-sub-T4')).toBeUndefined()
})

test('band model: a done task is one line that starts with the done glyph', () => {
  const lines = bandList(input(mkPlan(4), [ended('T2')]))
  expect(textOf(lines, 'band-task-T2')?.startsWith(STATE_GLYPH.done)).toBe(true)
  expect(lineOf(lines, 'band-sub-T2')).toBeUndefined()
})

test('band model: a failed task ends its row with ✗ FAILED', () => {
  const lines = bandList(input(mkPlan(5), [ended('T5', 'failed')]))
  expect(textOf(lines, 'band-task-T5')?.startsWith('✗ T5 ')).toBe(true)
  expect(textOf(lines, 'band-task-T5')?.endsWith(' ✗ FAILED')).toBe(true)
})

test('band model: a blocked task ends its row with ⚠ BLOCKED', () => {
  const lines = bandList(input(mkPlan(3), [ended('T2', 'blocked')]))
  expect(textOf(lines, 'band-task-T2')?.endsWith(' ⚠ BLOCKED')).toBe(true)
})

test('band model: a killed task ends its row with ⊘ killed', () => {
  const lines = bandList(input(mkPlan(4), [ended('T4', 'killed')]))
  expect(textOf(lines, 'band-task-T4')?.endsWith(' ⊘ killed')).toBe(true)
})

test('band model: a task running past slowMs ends its row with ⚠ slow', () => {
  const lines = bandList(input(mkPlan(4), [mkDot('T4', 'running', { ageMs: 660_000 })], { slowMs: 600_000 }))
  expect(textOf(lines, 'band-task-T4')?.endsWith(' ⚠ slow')).toBe(true)
})

test('band model: with slowMs null a long run has no marker', () => {
  const lines = bandList(input(mkPlan(4), [mkDot('T4', 'running', { ageMs: 660_000 })], { slowMs: null }))
  expect(textOf(lines, 'band-task-T4')).toBe(spinnerFrame(NOW) + ' T4 Task 4 sonnet 11m00s')
})

test('band model: a task respawned on opus after a sonnet attempt ends its row with ↻ opus', () => {
  const agents = [
    mkDot('T3', 'failed', { model: 'sonnet', ageMs: 200_000, endedAgoMs: 100_000, agentId: 'a3' }),
    mkDot('T3', 'running', { model: 'claude-opus-5-5', ageMs: 90_000, agentId: 'a3r' }),
  ]
  const lines = bandList(input(mkPlan(3), agents))
  expect(textOf(lines, 'band-task-T3')?.endsWith(' ↻ opus')).toBe(true)
})

test('band model: bandVisible needs an approved plan and an agent of one of its tasks', () => {
  const plan = mkPlan(3)
  expect(bandVisible(plan, [])).toBe(false)
  expect(bandVisible(null, [mkDot('T1', 'running')])).toBe(false)
  expect(bandVisible(plan, [mkDot('T9', 'running')])).toBe(false)
  expect(bandVisible(plan, [mkDot('T1', 'running')])).toBe(true)
})

test('band model: a plan whose agents all ended keeps the band while approved', () => {
  const plan = mkPlan(5)
  const agents = [ended('T1'), ended('T2'), ended('T3'), ended('T4'), ended('T5', 'failed')]
  expect(bandVisible(plan, agents)).toBe(true)
  const lines = bandList(input(plan, agents))
  expect(textOf(lines, 'band-task-T5')?.endsWith(' ✗ FAILED')).toBe(true)
})

test('band model: a done plan passes the band', () => {
  const plan = mkPlan(5, undefined, 'done')
  const agents = [ended('T1'), ended('T2'), ended('T3'), ended('T4'), ended('T5', 'failed')]
  expect(bandVisible(plan, agents)).toBe(false)
})

test('band model: six tasks make seven lines', () => {
  const lines = layoutBand(
    input(mkPlan(6), [ended('T1'), mkDot('T2', 'running'), ended('T3', 'failed'), ended('T4', 'blocked')]),
  )
  expect(lines).toHaveLength(7)
})

test('band model: a task with an agent presses its latest attempt, a task without one and a sub-line press nothing', () => {
  const lines = bandList(nine())
  expect(lineOf(lines, 'band-task-T7')?.press).toBeUndefined()
  expect(lineOf(lines, 'band-task-T4')?.press).toBe('agent:a4')
  expect(lineOf(lines, 'band-task-T6')?.press).toBe('agent:a6')
  for (const id of ['T4', 'T5', 'T6']) expect(lineOf(lines, 'band-sub-' + id)?.press).toBeUndefined()
})

test('band model: clampOffset keeps the offset within the list', () => {
  expect(clampOffset(3, 12)).toBe(3)
  expect(clampOffset(9, 12)).toBe(5)
  expect(clampOffset(-1, 12)).toBe(0)
  expect(clampOffset(1, 5)).toBe(0)
  expect(clampOffset(5, 9)).toBe(2)
})

test('band model: the header range follows the offset', () => {
  expect(textOf(layoutBand(nine({ offset: 3 })), 'band-header')?.endsWith('↕ 4–10/12')).toBe(true)
  expect(textOf(layoutBand(nine({ offset: 5 })), 'band-header')?.endsWith('↕ 6–12/12')).toBe(true)
})

test('band model: a new alert snaps the offset to the top, an unchanged set keeps it', () => {
  expect(snapOffset(['T6:✗ FAILED'], ['T6:✗ FAILED', 'T8:✗ FAILED'], 4)).toBe(0)
  expect(snapOffset(['T6:✗ FAILED'], ['T6:✗ FAILED'], 4)).toBe(4)
})

test('band model: alertKeys names each alert row by task and marker, in band order', () => {
  expect(alertKeys(nine())).toEqual(['T6:✗ FAILED', 'T5:⚠ slow'])
})

test('band model: at 80 columns a slow row carries model and time', () => {
  const lines = bandList(input(mkPlan(4), [mkDot('T4', 'running', { ageMs: 660_000 })], { slowMs: 600_000 }))
  expect(textOf(lines, 'band-task-T4')).toBe(spinnerFrame(NOW) + ' T4 Task 4 sonnet 11m00s ⚠ slow')
})

test('band model: at 30 columns a failed row cuts the title and drops model and time', () => {
  const title = 'Wire the band into register and menu'
  const plan = mkPlan(5)
  plan.tasks[4] = { id: 'T5', title }
  const lines = bandList(input(plan, [ended('T5', 'failed')], { columns: 30 }))
  const text = textOf(lines, 'band-task-T5') as string
  expect(text).toBe('✗ T5 ' + fit(title, 16) + ' ✗ FAILED')
  expect(text.length).toBe(30)
  expect(text.includes('…')).toBe(true)
  expect(text.includes('sonnet')).toBe(false)
  expect(text.includes('1m12s')).toBe(false)
})

test('band model: no line is wider than the band, from 20 columns up', () => {
  const plan = mkPlan(5)
  plan.tasks[4] = { id: 'T5', title: 'Wire the band into register and menu' }
  const inputs = [
    input(plan, [ended('T1'), mkDot('T2', 'running'), ended('T5', 'failed')]),
    input(plan, [mkDot('T4', 'running', { ageMs: 660_000 })], { slowMs: 600_000 }),
    nine(),
  ]
  for (const columns of [20, 30, 50, 80]) {
    for (const i of inputs) {
      for (const line of layoutBand({ ...i, columns })) {
        expect(bandText(line).length).toBeLessThanOrEqual(columns)
      }
    }
  }
})

// ---------------------------------------------------------------------------------------------
// Harness tests

const PLUGIN = 'principia'
const CWD = '/work'

/** An Agent tool call as the engine raises it; `over` sets what the call said. */
const spawnInput = (over: Partial<AgentSpawnInput>): AgentSpawnInput => ({
  tool_use_id: 'toolu_1',
  prompt: 'do it',
  description: 'a task',
  subagentType: 'general-purpose',
  provider: { plugin: 'engine', tier: 'core' },
  parentModel: 'claude-opus-5-5',
  background: false,
  fork: false,
  ...over,
})

/** A template plan: three tasks, two waves. */
const plan3 = () => `---
status: approved
---

# Plan: Demo

## Tasks

### T1: Write the parser tests

Tests first.

### T2: Rename the module

Mechanical.

### T3: Implement the parser

Make the tests pass.

## Execution waves

| Wave | Tasks | Gate |
| --- | --- | --- |
| 1 | T1, T2 | g |
| 2 | T3 | g |
`

/** A plan of nine tasks in two waves, so the band list is longer than its window. */
const plan9 = () =>
  [
    '---',
    'status: approved',
    '---',
    '',
    '# Plan: Big',
    '',
    '## Tasks',
    '',
    ...Array.from({ length: 9 }, (_, i) => '### T' + (i + 1) + ': Step ' + (i + 1) + '\n\nDo it.\n'),
    '## Execution waves',
    '',
    '| Wave | Tasks | Gate |',
    '| --- | --- | --- |',
    '| 1 | T1, T2, T3, T4, T5 | g |',
    '| 2 | T6, T7, T8, T9 | g |',
    '',
  ].join('\n')

const T1 = spawnInput({ description: 'T1: Write the parser tests', subagentType: 'principia:executor' })
const taskSpawn = (n: number) =>
  spawnInput({ description: 'T' + n + ': Step ' + n, subagentType: 'principia:executor' })
const GENERIC = spawnInput({ description: 'look around', subagentType: 'general-purpose' })

type World = { opens: unknown[]; views: unknown[]; plan: string; files: Record<string, string> }

/** Installs the default stubs; the test may change `world` later. */
const setup = (on: On): World => {
  const world: World = { opens: [], views: [], plan: plan3(), files: {} }

  mock.clock(on)
  mock.store(on)

  // the status row's session.start reads the environment
  on('env.get', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.run', () => ({ text: '' }))
  on('fs.list', () => ({ value: [] }))
  on('agent.list', () => ({ value: [] }))
  on('fs.read', (_, e) => {
    const text = world.files[e.path]
    if (text === undefined) throw new Error('no such file: ' + e.path)
    return { value: text }
  })

  on('ui.panes', () => ({ value: [] }))
  on('ui.open', (_, e) => {
    world.opens.push(e)
    return { value: { isPlaced: true as const } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.view', (_, e) => {
    world.views.push(e)
    return { value: {} }
  })

  on('tool.call', (_, e) =>
    e.tool === 'ExitPlanMode'
      ? { result: { plan: world.plan, isAgent: false, filePath: '/p/plan.md' } }
      : { result: {} },
  )

  // A respawn on opus gets its own agent id, so the band can tell the attempts apart.
  on('agent.spawn', (_, e) => {
    const id = /^T(\d+)/.exec(e.description)?.[1]
    return { model: e.model ?? 'sonnet', agentId: id ? 'a' + id + (e.model === 'opus' ? 'r' : '') : 'a9' }
  })

  on('turn.complete', (_, e) => ({ text: e.answer }))

  return world
}

const start = ($: Engine) => $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

const approvePlan = ($: Engine) => $.tool.call({ tool: 'ExitPlanMode' })

/** Ends an agent with a report: DONE, or FAILED with a reason. */
const endAgent = ($: Engine, agentId: string, failedReason?: string) =>
  $.turn.complete({
    reason: 'answer',
    answer:
      failedReason === undefined ? 'done\nSTATUS: DONE' : 'no\nSTATUS: FAILED\nNOTES:\n- ' + failedReason,
    durationMs: 1000,
    isAborted: false,
    turnId: 'turn-' + agentId,
    agentId,
  })

/** Mounts the band above the prompt, 80 cells wide. */
const mountBand = ($: Engine, hasSurvey = false) =>
  $.ui.mount({
    plugin: PLUGIN,
    surface: 'terminal',
    component: 'AbovePrompt',
    requestId: 'band',
    props: {
      hasSurvey,
      isCollapsed: false,
      isWorking: true,
      maxRows: 17,
      bodyColumns: 80,
      scroll: { offset: 0, bodyRows: 16 },
      view: {},
    },
    viewport: { columns: 140, rows: 40 },
  })

/** True when the band draws nothing of its own: no header. */
const bandPasses = async ($: Engine, hasSurvey = false) => {
  const ui = await mountBand($, hasSurvey)
  const header = await ui.find({ key: 'band-header' })
  await ui.unmount()
  return header === undefined
}

/** The agent ids of the transcript views the test saw. */
const viewedIds = (world: World) => world.views.map(v => (v as { agentId?: string }).agentId)

test('band: with no task agent yet the band passes, then shows once one spawns', async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  expect(await bandPasses($)).toBe(true)

  await $.agent.spawn(T1)
  expect(await bandPasses($)).toBe(false)
})

test('band: with no plan a generic subagent does not show the band', async ($, on) => {
  setup(on)
  await start($)
  await $.agent.spawn(GENERIC)
  expect(await bandPasses($)).toBe(true)

  // The same session shows the band once a plan is approved and a task agent runs.
  await approvePlan($)
  await $.agent.spawn(T1)
  expect(await bandPasses($)).toBe(false)
})

test('band: the band steps aside while a survey holds it', async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)

  expect(await bandPasses($, false)).toBe(false)
  expect(await bandPasses($, true)).toBe(true)
})

test('band: a plan done on disk passes the band', async ($, on) => {
  const world = setup(on)
  await start($)
  const path = CWD + '/docs/changes/demo/plan.md'
  await $.tool.call({ tool: 'Write', file_path: path, content: world.plan })
  await $.agent.spawn(T1)
  expect(await bandPasses($)).toBe(false)

  await $.tool.call({ tool: 'Write', file_path: path, content: world.plan.replace('status: approved', 'status: done') })
  expect(await bandPasses($)).toBe(true)
})

test('band: progressPanel off passes the band', { options: { progressPanel: 'off' } }, async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  expect(await bandPasses($)).toBe(true)
})

test('band: pressing a task row opens that agent in a view and nothing else', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  const { agentId } = await $.agent.spawn(T1)

  const ui = await mountBand($)
  await ui.press({ key: 'band-task-T1' })
  await ui.unmount()

  expect(viewedIds(world)).toEqual([agentId])
  expect(world.opens).toEqual([])
})

test('band: after a respawn a task row opens the latest attempt', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  const first = await $.agent.spawn(T1)
  await endAgent($, first.agentId as string, 'verify: tests failing')
  const second = await $.agent.spawn({ ...T1, model: 'opus' })
  expect(second.agentId).not.toBe(first.agentId)

  const ui = await mountBand($)
  await ui.press({ key: 'band-task-T1' })
  await ui.unmount()

  expect(viewedIds(world)).toEqual([second.agentId])
})

// plan9 with T1..T3 done, T4..T6 failed with a reason, T7 running, T8 and T9 waiting:
// three alerts with a sub-line (6 lines), one running (1), two waiting (2), three done (3) = 12 lines.
test('band: a scroll of three rows moves the window and the header range', async ($, on) => {
  const world = setup(on)
  world.plan = plan9()
  await start($)
  await approvePlan($)
  for (const n of [1, 2, 3]) {
    await $.agent.spawn(taskSpawn(n))
    await endAgent($, 'a' + n)
  }
  for (const n of [4, 5, 6]) {
    await $.agent.spawn(taskSpawn(n))
    await endAgent($, 'a' + n, 'verify: step ' + n + ' failing')
  }
  await $.agent.spawn(taskSpawn(7))

  // A refused scroll (no hook yet) reads as undefined, so the check below fails on the assertion.
  const result = await $.ui.scroll({
    component: 'AbovePrompt',
    requestId: 'band',
    offset: 0,
    by: 3,
    bodyRows: 16,
    contentRows: 8,
    origin: { kind: 'person' },
  }).catch(() => undefined)
  expect(result).toEqual({})

  const ui = await mountBand($)
  expect(await ui.find({ type: 'Text', text: /↕ 4–10\/12$/ })).toBeDefined()
  await ui.unmount()
})


// The engine's agent list under the prompt: each test hook beneath the plugin records whether the row arrives hidden.

/** An agent row's props, as the engine asks for it. */
const agentRowProps = (id: string, description: string) => ({
  id,
  description,
  type: 'principia:executor',
  status: 'running' as const,
  kind: 'local_agent' as const,
  taskStatus: 'running' as const,
  label: '',
  startTime: NOW,
  cwd: CWD,
  tokenCount: 0,
  tokenSamples: [],
  hasRow: true,
  rowIds: [id],
  columns: 80,
  isHidden: false,
})

/** Whether the engine's row for an agent ends up hidden, on a surface. */
const rowHidden = async ($: Engine, seen: boolean[], id: string, description: string, surface: 'terminal' | 'desktop' = 'terminal') => {
  seen.length = 0
  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface,
    component: 'AgentRow',
    requestId: id,
    props: agentRowProps(id, description),
    viewport: { columns: 140, rows: 40 },
  })
  await ui.unmount()
  return seen.at(-1)
}

/** Records the isHidden each AgentRow reaches the engine with. */
const watchRows = (on: On): boolean[] => {
  const seen: boolean[] = []
  on('ui.render', { component: 'AgentRow' }, ($, e) => {
    seen.push(e.props.isHidden)
    const { Text } = $.ui.resolve(e)
    return <Text>{e.props.description}</Text>
  })
  return seen
}

test('agent rows: a task agent has no engine row while the band shows it', async ($, on) => {
  setup(on)
  const seen = watchRows(on)
  await start($)
  await approvePlan($)
  expect(await rowHidden($, seen, 'a1', T1.description)).toBe(false)

  const { agentId } = await $.agent.spawn(T1)
  expect(await rowHidden($, seen, agentId as string, T1.description)).toBe(true)
})

test('agent rows: an agent outside the plan keeps its engine row', async ($, on) => {
  setup(on)
  const seen = watchRows(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  const { agentId } = await $.agent.spawn(GENERIC)
  expect(await rowHidden($, seen, agentId as string, GENERIC.description)).toBe(false)
})

test('agent rows: /momentum hiding the band gives the rows back', async ($, on) => {
  setup(on)
  const seen = watchRows(on)
  await start($)
  await approvePlan($)
  const { agentId } = await $.agent.spawn(T1)
  await $.command.run({
    command: 'momentum',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 160 },
  })
  expect(await rowHidden($, seen, agentId as string, T1.description)).toBe(false)
})

test('agent rows: the desktop keeps its rows', async ($, on) => {
  setup(on)
  const seen = watchRows(on)
  await start($)
  await approvePlan($)
  const { agentId } = await $.agent.spawn(T1)
  expect(await rowHidden($, seen, agentId as string, T1.description, 'desktop')).toBe(false)
})
