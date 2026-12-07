import type { AgentSpawnInput, On, SessionContextUsage } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { parsePlan } from '../hooks/progress/plan'
import { planText } from '../hooks/statusline/model'

// Nothing sits beneath the plugin: each `on` hook here stands for the engine.
// A `$` call the plugin makes is answered `{ value }`; an event by its own result.

const PLUGIN = 'principia'
const CWD = '/work/principia'
const MENU_ID = 'principia-menu'

type Pane = { id: string; title: string; isShown: boolean; isFocused: boolean; isPlaced: boolean }

/** What the plugin's `$` calls reached, and what `ui.panes` answers next. */
type World = {
  opens: { id: string }[]
  closes: unknown[]
  commands: string[]
  panes: Pane[]
  usageCalls: string[]
  plan: string
}

/** What a test's usage stub answers for the `context` field, given the call's arguments. */
type UsageStub = (args: { breakdown?: string }) => unknown

/** A template plan: three tasks, two waves (the same fixture as tests/band.test.tsx). */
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

const T1 = spawnInput({ description: 'T1: Write the parser tests', subagentType: 'principia:executor' })

/** Installs the default stubs, so each test is short. */
const setup = (on: On, usage?: UsageStub): World => {
  const world: World = { opens: [], closes: [], commands: [], panes: [], usageCalls: [], plan: plan3() }

  mock.clock(on)
  mock.store(on)

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.run', (_, e) => {
    world.commands.push(e.command)
    return { text: '' }
  })
  on('fs.list', () => ({ value: [] }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', () => ({ value: undefined }))
  on('fs.read', (_, e) => {
    throw new Error('no such file: ' + e.path)
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.view', () => ({ value: {} }))

  // An approved plan reaches the plugin through the ExitPlanMode tool call.
  on('tool.call', (_, e) =>
    e.tool === 'ExitPlanMode'
      ? { result: { plan: world.plan, isAgent: false, filePath: '/p/plan.md' } }
      : { result: {} },
  )
  on('agent.spawn', (_, e) => {
    const id = /^T(\d+)/.exec(e.description)?.[1]
    return { model: e.model ?? 'sonnet', agentId: id ? 'a' + id : 'a9' }
  })

  on('ui.panes', () => ({ value: world.panes }))
  on('ui.open', (_, e) => {
    world.opens.push({ id: e.id })
    return { value: { isPlaced: true as const } }
  })
  on('ui.close', (_, e) => {
    world.closes.push(e)
    return { value: undefined }
  })

  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.cwd', () => ({ value: CWD }))
  on('session.usage', (_, e) => {
    world.usageCalls.push(e.breakdown ?? 'none')
    const context = (usage ? usage(e) : { window: 200000, percent: 12 }) as SessionContextUsage
    return {
    value: {
      startedAt: 0,
      context,
      rateLimits: [
        { kind: 'five_hour', percentUsed: 55, resetsAt: new Date(Date.now() + 9_360_000).toISOString() },
        { kind: 'seven_day', percentUsed: 76 },
      ],
    },
    }
  })
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'master\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))

  return world
}

const start = ($: Engine) => $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

const mountHint = ($: Engine, hint = '? for shortcuts') =>
  $.ui.mount({
    plugin: PLUGIN,
    surface: 'terminal',
    component: 'PromptHint',
    props: { isDraft: false, isWorking: false, hint },
    viewport: { columns: 200, rows: 40 },
  })

test('statusline: the row shows model, folder, branch and limits', async ($, on) => {
  setup(on)
  await start($)

  const ui = await mountHint($)
  expect(await ui.find({ type: 'Text', text: 'Opus 5.5' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'principia' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'master' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' 55%' })).toBeDefined()
  expect((await ui.find({ key: 'principia-tab' }))?.text).toBe(' ◆ principia ▲')
  await ui.unmount()
})

test('statusline: the tab opens the menu', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await mountHint($)
  await ui.press({ key: 'principia-tab' })
  expect(world.opens.map(o => o.id)).toContain(MENU_ID)
  await ui.unmount()
})

test('statusline: the background pill runs /tasks', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await mountHint($, '? for shortcuts · 2 shells')
  expect((await ui.find({ key: 'principia-pill' }))?.text).toBe('2 shells')
  await ui.press({ key: 'principia-pill' })
  expect(world.commands).toContain('tasks')
  await ui.unmount()
})

test('statusline: a narrow terminal keeps the pill and the tab on one line', async ($, on) => {
  setup(on)
  await start($)

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: 'terminal',
    component: 'PromptHint',
    props: { isDraft: false, isWorking: false, hint: '? for shortcuts · 1 shell' },
    viewport: { columns: 80, rows: 17 },
  })
  expect((await ui.find({ key: 'principia-pill' }))?.text).toBe('1 shell')
  expect((await ui.find({ key: 'principia-tab' }))?.text).toBe(' ◆ principia ▲')
  expect(await ui.find({ type: 'Text', text: 'Opus 5.5' })).toBeDefined()
  // 80 columns less the mode label, the pill and the tab leave the model, ctx and 5h: no branch.
  expect(await ui.find({ type: 'Text', text: 'master' })).toBeUndefined()
  await ui.unmount()
})

test('statusline: no pill without background work', async ($, on) => {
  setup(on)
  await start($)

  const ui = await mountHint($)
  expect(await ui.find({ key: 'principia-pill' })).toBeUndefined()
  await ui.unmount()
})

test("statusline: off leaves the engine's line", { options: { statusLine: 'off' } }, async ($, on) => {
  setup(on)
  await start($)

  const ui = await mountHint($)
  expect(await ui.find({ key: 'principia-tab' })).toBeUndefined()
  await ui.unmount()
})

test('statusline: C1 the row measures ctx against the auto-compact threshold', async ($, on) => {
  setup(on, args =>
    args.breakdown
      ? {
          window: 200000,
          tokens: 150000,
          percent: 75,
          breakdown: { percentage: 75, totalTokens: 150000, autoCompactThreshold: 167000, isAutoCompactEnabled: true },
        }
      : { window: 200000, tokens: 150000, percent: 75 },
  )
  await start($)

  const ui = await mountHint($)
  expect(await ui.find({ type: 'Text', text: ' 90%' })).toBeDefined()
  await ui.unmount()
})

test('statusline: C8 a failing breakdown call falls back to the plain figures', async ($, on) => {
  const world = setup(on, args => {
    if (args.breakdown) throw new Error('breakdown failed')
    return { window: 200000, percent: 12 }
  })
  await start($)

  const ui = await mountHint($)
  expect(world.usageCalls).toContain('summary')
  expect(world.usageCalls[world.usageCalls.length - 1]).toBe('none')
  expect(await ui.find({ type: 'Text', text: ' 12%' })).toBeDefined()
  await ui.unmount()
})

const approvePlan = ($: Engine) => $.tool.call({ tool: 'ExitPlanMode' })

/** The text of the whole row: every Text of it, joined. */
const rowText = async (ui: Awaited<ReturnType<typeof mountHint>>) =>
  (await ui.findAll({ type: 'Text' })).map(t => t.text).join('')

test('statusline: S10.1 with the band up the row does not repeat the plan text', async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)

  const ui = await mountHint($)
  const text = await rowText(ui)
  expect(text).not.toContain('running')
  expect(text).not.toContain('done')
  await ui.unmount()
})

test('statusline: S10.2 after /momentum the row shows the plan text', async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  await $.command.run({
    command: 'momentum',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 160 },
  })

  const ui = await mountHint($)
  expect(await rowText(ui)).toContain('1 running')
  await ui.unmount()
})

test('statusline: S10.4 an approved plan with no agent shows what planText gives', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)

  const expected = planText(parsePlan(world.plan, '/p/plan.md'), [], 0)
  const ui = await mountHint($)
  const text = await rowText(ui)
  if (expected !== undefined) expect(text).toContain(expected)
  else expect(text).not.toContain('running')
  await ui.unmount()
})
