import { expect, test } from 'claude-code/testing'
import type { AgentDot, AgentListEntry, EndFacts, ParsedPlan, PlanTask, SpawnFacts, ToolActivity } from '../types'
import {
  DOT_COLOR,
  STATE_GLYPH,
  activitySummary,
  addActivity,
  addSpawn,
  alertsFor,
  bar,
  endAgent,
  finishActivity,
  formatDuration,
  inferredDone,
  modelLabel,
  parseStatusLine,
  reconcile,
  spinnerFrame,
  statusLineText,
  summarize,
  taskIdOf,
  taskRow,
  waveText,
} from '../hooks/progress/model'

// Pure state-model tests: they take neither `$` nor `on`.

/** An AgentDot with sensible defaults; `over` sets what the test cares about. */
const dot = (over: Partial<AgentDot> = {}): AgentDot => ({
  agentId: 'a1',
  description: 'a task',
  agentType: 'principia:executor',
  model: 'claude-sonnet-5-5',
  state: 'running',
  startedAt: 1000,
  activity: [],
  alerted: [],
  ...over,
})

const act = (n: number, over: Partial<ToolActivity> = {}): ToolActivity => ({
  toolUseId: `toolu_${n}`,
  tool: 'Read',
  summary: `f${n}.ts`,
  isDone: false,
  isError: false,
  ...over,
})

const PLAN: ParsedPlan = {
  path: '/p/plan.md',
  slug: 'plan',
  title: 'A plan',
  status: 'approved',
  tasks: [
    { id: 'T1', title: 'one' },
    { id: 'T2', title: 'two' },
    { id: 'T3', title: 'three' },
  ],
  waves: [
    { label: '1', taskIds: ['T1', 'T2'] },
    { label: '2', taskIds: ['T3'] },
  ],
}

const snapshot = <T>(value: T): T => JSON.parse(JSON.stringify(value))

test('model: taskIdOf reads the T<n> at the start of the description', () => {
  expect(taskIdOf('T3: add parser')).toBe('T3')
  expect(taskIdOf('T12 add')).toBe('T12')
  expect(taskIdOf('  T4: x')).toBe('T4')
  expect(taskIdOf('Explore code')).toBeUndefined()
  expect(taskIdOf('Txt')).toBeUndefined()
})

test('model: parseStatusLine reads the last STATUS line', () => {
  expect(parseStatusLine('x\nSTATUS: BLOCKED\nFILES CHANGED: none')).toBe('BLOCKED')
  expect(parseStatusLine('no status')).toBeUndefined()
  expect(parseStatusLine('STATUS: FAILED\n...\nSTATUS: DONE')).toBe('DONE')
})

test('model: addSpawn appends a running dot', () => {
  const facts: SpawnFacts = {
    agentId: 'a2',
    description: 'T3: add parser',
    agentType: 'principia:executor',
    model: 'sonnet',
  }
  const before = [dot({ agentId: 'a1' })]
  const snap = snapshot(before)
  const after = addSpawn(before, facts, 5000)
  expect(after).toHaveLength(2)
  expect(after[1]).toMatchObject({
    ...facts,
    taskId: 'T3',
    state: 'running',
    startedAt: 5000,
    activity: [],
    alerted: [],
  })
  expect(before).toEqual(snap)
  expect(after).not.toBe(before)
})

test('model: addSpawn does not duplicate a dot that exists', () => {
  const facts: SpawnFacts = {
    agentId: 'a1',
    description: 'T1: one',
    agentType: 'principia:executor',
    model: 'sonnet',
  }
  const before = [dot({ agentId: 'a1', description: 'T1: one', taskId: 'T1', state: 'done', startedAt: 1000, endedAt: 2000 })]
  const after = addSpawn(before, facts, 5000)
  expect(after).toHaveLength(1)
  expect(after[0]).toMatchObject({ agentId: 'a1', state: 'running', taskId: 'T1', startedAt: 1000 })
})

test('model: endAgent maps the end reason and the status line to a state', () => {
  const end = (over: Partial<EndFacts>): EndFacts => ({ agentId: 'a1', reason: 'answer', answer: '', ...over })
  const state = (e: EndFacts) => endAgent([dot()], e, 9000)[0]?.state
  expect(state(end({ reason: 'aborted' }))).toBe('killed')
  expect(state(end({ reason: 'error' }))).toBe('failed')
  expect(state(end({ reason: 'refusal' }))).toBe('failed')
  expect(state(end({ answer: 'ok\nSTATUS: DONE' }))).toBe('done')
  expect(state(end({ answer: 'ok\nSTATUS: BLOCKED' }))).toBe('blocked')
  expect(state(end({ answer: 'ok\nSTATUS: FAILED' }))).toBe('failed')
  expect(state(end({ answer: 'no status line' }))).toBe('done')
})

test('model: endAgent records the end facts and finishes the activity', () => {
  const before = [dot({ activity: [act(1), act(2)] }), dot({ agentId: 'a2' })]
  const snap = snapshot(before)
  const after = endAgent(
    before,
    { agentId: 'a1', reason: 'answer', answer: 'STATUS: BLOCKED', model: 'claude-haiku-5-5' },
    9000,
  )
  expect(after[0]).toMatchObject({
    state: 'blocked',
    endedAt: 9000,
    statusLine: 'BLOCKED',
    model: 'claude-haiku-5-5',
  })
  expect(after[0]?.activity.map((a) => a.isDone)).toEqual([true, true])
  expect(after[1]).toEqual(before[1])
  expect(before).toEqual(snap)
})

test('model: endAgent leaves an unknown agentId alone', () => {
  const before = [dot()]
  expect(endAgent(before, { agentId: 'nope', reason: 'aborted', answer: '' }, 9000)).toEqual(before)
})

test('model: addActivity keeps the last 5 entries', () => {
  let agents = [dot()]
  for (let n = 1; n <= 7; n++) agents = addActivity(agents, 'a1', act(n))
  expect(agents[0]?.activity.map((a) => a.toolUseId)).toEqual([3, 4, 5, 6, 7].map((n) => `toolu_${n}`))
  const before = [dot()]
  expect(addActivity(before, 'nope', act(1))).toEqual(before)
})

test('model: finishActivity marks one entry done', () => {
  const before = [dot({ activity: [act(1), act(2)] })]
  const snap = snapshot(before)
  const after = finishActivity(before, 'a1', 'toolu_2', true)
  expect(after[0]?.activity[0]).toMatchObject({ toolUseId: 'toolu_1', isDone: false, isError: false })
  expect(after[0]?.activity[1]).toMatchObject({ toolUseId: 'toolu_2', isDone: true, isError: true })
  expect(before).toEqual(snap)
})

test('model: reconcile settles running dots from the agent list', () => {
  const entry = (over: Partial<AgentListEntry>): AgentListEntry => ({
    id: 'a1',
    description: 'a task',
    type: 'principia:executor',
    status: 'running',
    ...over,
  })
  const run = (status: AgentListEntry['status'], state: AgentDot['state'] = 'running') =>
    reconcile([dot({ state })], [entry({ status })], 9000)[0]
  expect(run('completed')).toMatchObject({ state: 'done', endedAt: 9000 })
  expect(run('failed')).toMatchObject({ state: 'failed' })
  expect(run('killed')).toMatchObject({ state: 'killed' })
  expect(run('waiting')).toMatchObject({ state: 'running' })
  expect(run('idle')).toMatchObject({ state: 'running' })
  expect(run('running', 'done')).toMatchObject({ state: 'done' })
  const before = [dot()]
  const snap = snapshot(before)
  reconcile(before, [entry({ status: 'completed' })], 9000)
  expect(before).toEqual(snap)
})

test('model: reconcile adds running dots for unknown live agents only', () => {
  const entry = (status: AgentListEntry['status']): AgentListEntry => ({
    id: 'a9',
    description: 'T5: new work',
    type: 'general-purpose',
    status,
  })
  for (const status of ['pending', 'running', 'waiting'] as const) {
    const after = reconcile([], [entry(status)], 7000)
    expect(after).toHaveLength(1)
    expect(after[0]).toMatchObject({
      agentId: 'a9',
      description: 'T5: new work',
      agentType: 'general-purpose',
      model: '',
      taskId: 'T5',
      state: 'running',
      startedAt: 7000,
    })
  }
  expect(reconcile([], [entry('completed')], 7000)).toEqual([])
})

const doneFixture = (): AgentDot[] => [
  dot({
    agentId: 'a1',
    taskId: 'T1',
    state: 'done',
    startedAt: 1000,
    endedAt: 5000,
  }),
  dot({
    agentId: 'a2',
    taskId: 'T2',
    state: 'done',
    startedAt: 2000,
    endedAt: 9000,
  }),
]

const runningFixture = (): AgentDot[] => [
  ...doneFixture().slice(0, 1),
  dot({ agentId: 'a2', taskId: 'T2', state: 'running', startedAt: 2000 }),
]

test('model: summarize totals the waves and durations', () => {
  const agents = doneFixture()
  const snap = snapshot(agents)
  expect(summarize(PLAN, agents, 10000)).toEqual({
    waveIndex: 2,
    waveCount: 2,
    waveLabel: '2',
    tasksDone: 2,
    tasksTotal: 3,
    running: 0,
    waves: [
      { label: '1', durationMs: 8000 },
      { label: '2', durationMs: 0 },
    ],
    totalDurationMs: 8000,
  })
  expect(agents).toEqual(snap)
})

test('model: summarize stays on the wave with a task not done', () => {
  expect(summarize(PLAN, runningFixture(), 10000)).toMatchObject({
    waveIndex: 1,
    waveCount: 2,
    tasksDone: 1,
    tasksTotal: 3,
    running: 1,
  })
})

test('model: summarize reports the last wave once every task is done', () => {
  const all = [...doneFixture(), dot({ agentId: 'a3', taskId: 'T3', state: 'done', startedAt: 9500, endedAt: 9800 })]
  expect(summarize(PLAN, all, 10000)).toMatchObject({ waveIndex: 2, waveCount: 2, tasksDone: 3, tasksTotal: 3 })
})

test('model: summarize without a plan totals every dot', () => {
  expect(summarize(null, doneFixture(), 10000)).toEqual({
    waveIndex: 0,
    waveCount: 0,
    waveLabel: '',
    tasksDone: 0,
    tasksTotal: 0,
    running: 0,
    waves: [],
    totalDurationMs: 8000,
  })
})

test('model: statusLineText shows the wave while a plan runs', () => {
  expect(statusLineText(PLAN, runningFixture(), 10000)).toBe('principia ● wave 1/2 · 1/3 done · 1 running')
})

test('model: a wave whose label is not its place is named by its label, then its place', () => {
  const plan: ParsedPlan = {
    ...PLAN,
    tasks: [...PLAN.tasks, { id: 'T4', title: 'four' }],
    waves: [
      { label: '1', taskIds: ['T1'] },
      { label: '2', taskIds: ['T2'] },
      { label: '2b', taskIds: ['T3'] },
      { label: '3', taskIds: ['T4'] },
    ],
  }
  const t3 = [dot({ agentId: 'a3', taskId: 'T3', startedAt: 9000 })]
  expect(summarize(plan, t3, 10000)).toMatchObject({ waveIndex: 3, waveCount: 4, waveLabel: '2b' })
  expect(statusLineText(plan, t3, 10000)).toBe('principia ● wave 2b (3/4) · 2/4 done · 1 running')
  const t4 = [dot({ agentId: 'a4', taskId: 'T4', startedAt: 9000 })]
  expect(statusLineText(plan, t4, 10000)).toBe('principia ● wave 3 (4/4) · 3/4 done · 1 running')
  expect(waveText(summarize(PLAN, runningFixture(), 10000))).toBe('wave 1/2')
})

test('model: the unscheduled wave is named unscheduled', () => {
  const plan: ParsedPlan = {
    ...PLAN,
    tasks: [...PLAN.tasks, { id: 'T4', title: 'four' }],
    waves: [...PLAN.waves, { label: 'unscheduled', taskIds: ['T4'] }],
  }
  const agents = [
    ...doneFixture(),
    dot({ agentId: 'a3', taskId: 'T3', state: 'done', startedAt: 9500, endedAt: 9800 }),
    dot({ agentId: 'a4', taskId: 'T4', startedAt: 9900 }),
  ]
  expect(statusLineText(plan, agents, 10000)).toBe('principia ● unscheduled (3/3) · 3/4 done · 1 running')
})

test('model: statusLineText says the plan is done once every task is', () => {
  const all = [...doneFixture(), dot({ agentId: 'a3', taskId: 'T3', state: 'done', startedAt: 9500, endedAt: 9800 })]
  expect(statusLineText(PLAN, all, 10000)).toBe('principia ● plan done · 3/3')
})

test('model: statusLineText falls back to the running count', () => {
  const loose = [dot({ agentId: 'a1', description: 'Explore code' })]
  expect(statusLineText(PLAN, loose, 10000)).toBe('principia ● 1 running')
  expect(statusLineText(null, loose, 10000)).toBe('principia ● 1 running')
})

test('model: statusLineText is undefined with nothing to show', () => {
  expect(statusLineText(null, [], 10000)).toBeUndefined()
  expect(statusLineText(PLAN, [], 10000)).toBeUndefined()
  expect(statusLineText(null, [dot({ state: 'done' })], 10000)).toBeUndefined()
})

test('model: alertsFor toasts a blocked, failed or killed dot once', () => {
  const agents = [
    dot({ agentId: 'a1', taskId: 'T2', state: 'blocked' }),
    dot({ agentId: 'a2', taskId: 'T2', state: 'failed' }),
    dot({ agentId: 'a3', taskId: 'T2', state: 'killed' }),
  ]
  const snap = snapshot(agents)
  const first = alertsFor(agents, 10000, null)
  expect(first.toasts).toEqual(['principia: T2 BLOCKED', 'principia: T2 FAILED', 'principia: T2 killed'])
  expect(first.agents[0]?.alerted).toContain('blocked')
  expect(first.agents[1]?.alerted).toContain('failed')
  expect(first.agents[2]?.alerted).toContain('killed')
  expect(agents).toEqual(snap)
  expect(alertsFor(first.agents, 10000, null).toasts).toEqual([])
})

test('model: alertsFor toasts a slow running dot once', () => {
  const agents = [dot({ taskId: 'T2', startedAt: 0 })]
  const now = 10 * 60000 + 5000
  const first = alertsFor(agents, now, 10 * 60000)
  expect(first.toasts).toEqual(['principia: T2 running for 10 min'])
  expect(first.agents[0]?.alerted).toContain('slow')
  expect(alertsFor(first.agents, now, 10 * 60000).toasts).toEqual([])
  expect(alertsFor(agents, now, null).toasts).toEqual([])
  expect(alertsFor(agents, 9 * 60000, 10 * 60000).toasts).toEqual([])
})

test('model: alertsFor toasts a task retried on Opus', () => {
  const agents = [
    dot({ agentId: 'a1', taskId: 'T4', state: 'failed', startedAt: 1, alerted: ['failed'] }),
    dot({ agentId: 'a2', taskId: 'T4', state: 'running', startedAt: 2, model: 'claude-opus-5-5' }),
  ]
  const first = alertsFor(agents, 10, null)
  expect(first.toasts).toEqual(['principia: T4 retried on Opus'])
  expect(first.agents[1]?.alerted).toContain('opus-retry')
  expect(alertsFor(first.agents, 10, null).toasts).toEqual([])
  const firstTry = [dot({ agentId: 'a1', taskId: 'T4', state: 'running', startedAt: 1, model: 'opus' })]
  expect(alertsFor(firstTry, 10, null).toasts).toEqual([])
})

test('model: alertsFor labels a dot without a task by its description', () => {
  const agents = [dot({ description: 'Explore code', state: 'failed' })]
  expect(alertsFor(agents, 10, null).toasts).toEqual(['principia: Explore code FAILED'])
  const long = [dot({ description: 'Explore the whole code base for parsers', state: 'failed' })]
  expect(alertsFor(long, 10, null).toasts).toEqual(['principia: Explore the whole code base fo FAILED'])
})

test('model: formatDuration shows seconds, minutes and hours', () => {
  expect(formatDuration(42000)).toBe('42s')
  expect(formatDuration(65000)).toBe('1m05s')
  expect(formatDuration(252000)).toBe('4m12s')
  expect(formatDuration(3780000)).toBe('1h03m')
})

test('model: modelLabel finds the model family', () => {
  expect(modelLabel('claude-sonnet-5-5')).toBe('sonnet')
  expect(modelLabel('opus')).toBe('opus')
  expect(modelLabel('claude-haiku-5-5')).toBe('haiku')
  expect(modelLabel('inherit')).toBe('inherit')
  expect(modelLabel('')).toBe('')
})

test('model: activitySummary says what a tool call touches', () => {
  expect(activitySummary('Bash', { command: 'a'.repeat(60) })).toBe('a'.repeat(40))
  expect(activitySummary('Bash', { command: 'ls -la' })).toBe('ls -la')
  expect(activitySummary('Read', { file_path: '/a/b/parser.py' })).toBe('parser.py')
  expect(activitySummary('Edit', { file_path: '/a/b/parser.py' })).toBe('parser.py')
  expect(activitySummary('Write', { file_path: '/a/b/parser.py' })).toBe('parser.py')
  expect(activitySummary('NotebookEdit', { file_path: '/a/b/nb.ipynb' })).toBe('nb.ipynb')
  expect(activitySummary('Grep', { pattern: 'foo.*bar' })).toBe('foo.*bar')
  expect(activitySummary('Glob', { pattern: '**/*.ts' })).toBe('**/*.ts')
  expect(activitySummary('Agent', { prompt: 'x' })).toBe('')
})

test('model: DOT_COLOR maps each state to a theme color', () => {
  expect(DOT_COLOR).toEqual({
    pending: 'subtle',
    running: 'warning',
    done: 'success',
    blocked: 'claude',
    failed: 'error',
    killed: 'inactive',
  })
})

test('model: STATE_GLYPH marks each state', () => {
  expect(STATE_GLYPH).toEqual({ pending: '○', running: '◐', done: '✓', blocked: '⚠', failed: '✗', killed: '⊘' })
})

test('model: spinnerFrame steps once per second', () => {
  expect(spinnerFrame(0)).toBe('◐')
  expect(spinnerFrame(999)).toBe('◐')
  expect(spinnerFrame(1000)).toBe('◓')
  expect(spinnerFrame(2000)).toBe('◑')
  expect(spinnerFrame(3000)).toBe('◒')
  expect(spinnerFrame(4000)).toBe('◐')
  expect(spinnerFrame(73000)).toBe('◓')
})

test('model: bar fills done over total cells', () => {
  expect(bar(3, 7, 16)).toEqual({ filled: '▰▰▰▰▰▰', empty: '▱▱▱▱▱▱▱▱▱▱' })
  expect(bar(0, 0, 6)).toEqual({ filled: '', empty: '▱▱▱▱▱▱' })
  expect(bar(2, 2, 6)).toEqual({ filled: '▰▰▰▰▰▰', empty: '' })
  expect(bar(5, 3, 6)).toEqual({ filled: '▰▰▰▰▰▰', empty: '' })
})

const REPORT =
  'work\nSTATUS: BLOCKED\nFILES CHANGED:\n- none\nVERIFICATION:\n$ claude plugin test .\n1 fail\nDEVIATIONS:\n- none\nNOTES:\n- fixture for T2 missing\n- second note'

test('model: endAgent keeps the reason of a BLOCKED or FAILED report', () => {
  const end = (answer: string): EndFacts => ({ agentId: 'a1', reason: 'answer', answer })
  const blocked = endAgent([dot()], end(REPORT), 5000)[0]
  expect(blocked?.reason).toBe('fixture for T2 missing')
  expect(blocked?.state).toBe('blocked')
  const failed = endAgent([dot()], end(REPORT.replace('STATUS: BLOCKED', 'STATUS: FAILED')), 5000)[0]
  expect(failed?.reason).toBe('fixture for T2 missing')
  expect(failed?.state).toBe('failed')
  const done = endAgent([dot()], end(REPORT.replace('STATUS: BLOCKED', 'STATUS: DONE')), 5000)[0]
  expect(done?.reason).toBeUndefined()
})

test('model: taskRow of a task not started', () => {
  const task: PlanTask = { id: 'T9', title: 'x', model: 'haiku' }
  expect(taskRow(task, [], 0)).toEqual({
    id: 'T9',
    title: 'x',
    state: 'pending',
    attempts: 0,
    model: 'haiku',
    earlier: [],
  })
})

test('model: taskRow of a running task shows its latest tool call', () => {
  const a = dot({ taskId: 'T1', startedAt: 1000, activity: [act(1, { isDone: true }), act(2)] })
  expect(taskRow(PLAN.tasks[0] as PlanTask, [a], 73000)).toEqual({
    id: 'T1',
    title: 'one',
    state: 'running',
    attempts: 1,
    model: 'sonnet',
    latest: a,
    earlier: [],
    elapsedMs: 72000,
    activity: act(2),
  })
})

test('model: taskRow folds a retry into the latest attempt', () => {
  const a1 = dot({ agentId: 'a1', taskId: 'T1', state: 'failed', startedAt: 1000, endedAt: 5000, reason: 'tests red' })
  const a2 = dot({ agentId: 'a2', taskId: 'T1', model: 'claude-opus-5-5', startedAt: 6000 })
  const row = taskRow(PLAN.tasks[0] as PlanTask, [a1, a2], 10000)
  expect(row.attempts).toBe(2)
  expect(row.latest).toEqual(a2)
  expect(row.earlier).toEqual([a1])
  expect(row.model).toBe('opus')
  expect(row.state).toBe('running')
  expect(row.elapsedMs).toBe(4000)
  expect(row.reason).toBeUndefined()
})

test('model: taskRow keeps the reason only while blocked or failed', () => {
  const blocked = dot({ taskId: 'T1', state: 'blocked', endedAt: 2000, reason: 'r' })
  const row = taskRow(PLAN.tasks[0] as PlanTask, [blocked], 5000)
  expect(row.reason).toBe('r')
  expect(row.elapsedMs).toBe(1000)
  expect(row.activity).toBeUndefined()
  const done = taskRow(PLAN.tasks[0] as PlanTask, [{ ...blocked, state: 'done' }], 5000)
  expect(done.reason).toBeUndefined()
})

test("model: taskRow falls back to the plan's model", () => {
  const task: PlanTask = { id: 'T1', title: 'one', model: 'sonnet' }
  const row = taskRow(task, [dot({ model: '', taskId: 'T1' })], 5000)
  expect(row.model).toBe('sonnet')
})

const t3Running = (): AgentDot[] => [dot({ agentId: 'a3', taskId: 'T3', startedAt: 9000 })]

test('model: inferredDone counts tasks of earlier waves that have no attempt', () => {
  const agents = t3Running()
  const inferred = inferredDone(PLAN, agents)
  expect([...inferred].sort()).toEqual(['T1', 'T2'])
  expect(summarize(PLAN, agents, 10000)).toMatchObject({ waveIndex: 2, tasksDone: 2, tasksTotal: 3, running: 1 })
  expect(inferredDone(PLAN, [])).toEqual(new Set())
  const row = taskRow(PLAN.tasks[0] as PlanTask, agents, 10000, true)
  expect(row).toEqual({ id: 'T1', title: 'one', state: 'done', attempts: 0, model: 'inline', earlier: [] })
})

test('model: inferredDone keeps the state of a task with an attempt', () => {
  const agents = [dot({ agentId: 'a1', taskId: 'T1', state: 'failed', startedAt: 1000, endedAt: 2000 }), ...t3Running()]
  expect([...inferredDone(PLAN, agents)]).toEqual(['T2'])
  expect(summarize(PLAN, agents, 10000)).toMatchObject({ waveIndex: 2, tasksDone: 1 })
})

test('model: a plan with status done counts every task done', () => {
  const plan: ParsedPlan = { ...PLAN, status: 'done' }
  const agents = doneFixture().slice(0, 1)
  expect([...inferredDone(plan, agents)].sort()).toEqual(['T2', 'T3'])
  expect(summarize(plan, agents, 10000)).toMatchObject({ waveIndex: 2, waveCount: 2, tasksDone: 3, tasksTotal: 3 })
  expect(statusLineText(plan, agents, 10000)).toBe('principia ● plan done · 3/3')
})

test('model: an attempt of an unscheduled task infers nothing', () => {
  const plan: ParsedPlan = {
    ...PLAN,
    tasks: [...PLAN.tasks, { id: 'T4', title: 'four' }],
    waves: [...PLAN.waves, { label: 'unscheduled', taskIds: ['T4'] }],
  }
  const agents = [dot({ agentId: 'a4', taskId: 'T4', startedAt: 9000 })]
  expect(inferredDone(plan, agents)).toEqual(new Set())
  expect(summarize(plan, agents, 10000)).toMatchObject({ tasksDone: 0, waveIndex: 1 })
  expect([...inferredDone({ ...plan, status: 'done' }, agents)].sort()).toEqual(['T1', 'T2', 'T3'])
})
