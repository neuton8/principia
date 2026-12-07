import type { AgentSpawnInput, On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

// Nothing sits beneath the plugin: each `on` hook here stands for the engine.
// A `$` call the plugin makes is answered `{ value }`; an event by its own result.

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

/** A template plan: three tasks, two waves. `extra` adds task headings after T3. */
const plan = (extra = '') => `---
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
${extra}
## Execution waves

| Wave | Tasks | Gate |
| --- | --- | --- |
| 1 | T1, T2 | g |
| 2 | T3 | g |
`

const T1 = spawnInput({ description: 'T1: Write the parser tests', subagentType: 'principia:executor' })
const T2 = spawnInput({ description: 'T2: Rename the module', subagentType: 'principia:executor' })

type Pane = { id: string; title: string; isShown: boolean; isFocused: boolean; isPlaced: boolean }

/** What the plugin's `$` calls reached, and what `ui.panes` answers next. */
type World = {
  toasts: string[]
  statuses: (string | undefined)[]
  opens: unknown[]
  closes: unknown[]
  views: unknown[]
  registered: string[]
  listed: string[]
  panes: Pane[]
  plan: string
  files: Record<string, string>
  home: string
}

/** The entries under `path` that the keys of `files` imply: a folder when a key goes deeper. */
const listUnder = (files: Record<string, string>, path: string): { name: string; kind: 'file' | 'dir' }[] => {
  const prefix = path.replace(/\/+$/, '') + '/'
  const seen = new Map<string, 'file' | 'dir'>()
  for (const key of Object.keys(files)) {
    if (!key.startsWith(prefix)) continue
    const rest = key.slice(prefix.length)
    const slash = rest.indexOf('/')
    const name = slash === -1 ? rest : rest.slice(0, slash)
    if (name === '') continue
    if (slash !== -1) seen.set(name, 'dir')
    else if (!seen.has(name)) seen.set(name, 'file')
  }
  return [...seen].filter(([name]) => name !== '.keep').map(([name, kind]) => ({ name, kind }))
}

/** A key of `files` is a file; a folder prefix of one is a folder (a `/.keep` key only marks its folder); else null. */
const statKind = (files: Record<string, string>, path: string): 'file' | 'dir' | null => {
  const p = path.replace(/\/+$/, '')
  if (p in files) return 'file'
  return Object.keys(files).some(key => key.startsWith(p + '/')) ? 'dir' : null
}

/** Installs the default stubs, so each test is short; the test may change `world` later. */
const setup = (on: On): World => {
  const world: World = {
    toasts: [],
    statuses: [],
    opens: [],
    closes: [],
    views: [],
    registered: [],
    listed: [],
    panes: [],
    plan: plan(),
    files: {},
    home: '/home/u',
  }

  // The plugin's own timers (a 1 s tick) wait on a clock the test never moves.
  mock.clock(on)
  mock.store(on)

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => {
    world.registered.push(e.name)
    return { value: { command: e.name } }
  })
  on('command.run', () => ({ text: '' }))
  on('fs.list', (_, e) => {
    world.listed.push(e.path)
    return { value: listUnder(world.files, e.path).map(entry => ({ ...entry, size: 0, mtimeMs: 0, isLink: false })) }
  })
  on('fs.stat', (_, e) => {
    const kind = statKind(world.files, e.path)
    if (kind === null) throw new Error(`no such path: ${e.path}`)
    return { value: { kind, size: 0, mtimeMs: 0, isLink: false } }
  })
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? world.home : undefined }))
  on('agent.list', () => ({ value: [] }))
  on('fs.read', (_, e) => {
    const text = world.files[e.path]
    if (text === undefined) throw new Error(`no such file: ${e.path}`)
    return { value: text }
  })

  on('ui.panes', () => ({ value: world.panes }))
  on('ui.open', (_, e) => {
    world.opens.push(e)
    return { value: { isPlaced: true as const } }
  })
  on('ui.close', (_, e) => {
    world.closes.push(e)
    return { value: undefined }
  })
  on('ui.toast', (_, e) => {
    world.toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.status', (_, e) => {
    world.statuses.push(e.text)
    return { value: undefined }
  })
  on('ui.view', (_, e) => {
    world.views.push(e)
    return { value: {} }
  })

  // An approved plan: the main thread's ExitPlanMode answers its text and file.
  on('tool.call', (_, e) =>
    e.tool === 'ExitPlanMode'
      ? { result: { plan: world.plan, isAgent: false, filePath: '/p/plan.md' } }
      : { result: {} },
  )

  // The engine starts the subagent: T1 is a1, T2 is a2, anything else a9.
  on('agent.spawn', (_, e) => {
    const id = /^T(\d+)/.exec(e.description)?.[1]

    return { model: e.model ?? 'sonnet', agentId: id ? `a${id}${/\(retry\)$/.test(e.description) ? 'r' : ''}` : 'a9' }
  })

  on('turn.complete', (_, e) => ({ text: e.answer }))

  return world
}

const start = ($: Engine, cwd = CWD) => $.session.start({ cwd, surface: 'terminal', isInteractive: true })

const approvePlan = ($: Engine) => $.tool.call({ tool: 'ExitPlanMode' })

const endAgent = ($: Engine, agentId: string, answer: string) =>
  $.turn.complete({
    reason: 'answer',
    answer,
    durationMs: 1000,
    isAborted: false,
    turnId: `turn-${agentId}`,
    agentId,
  })

/** The main session's turn ends: no agentId. */
const endMainTurn = ($: Engine) =>
  $.turn.complete({ reason: 'answer', answer: 'ok', durationMs: 1000, isAborted: false, turnId: 'turn-main' })

/** The person types `/momentum`: the engine raises the command with its origin and presentation. */
const runProgress = ($: Engine) =>
  $.command.run({
    command: 'momentum',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 160 },
  })

/** Mounts the band above the prompt, 80 cells wide. */
const mountBand = ($: Engine) =>
  $.ui.mount({
    plugin: PLUGIN,
    surface: 'terminal',
    component: 'AbovePrompt',
    props: {
      hasSurvey: false,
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
const bandPasses = async ($: Engine) => {
  const ui = await mountBand($)
  const header = await ui.find({ key: 'band-header' })
  await ui.unmount()
  return header === undefined
}

const replyText = (ran: unknown) => (ran as { text?: string }).text

const DONE_REPORT = 'done\nSTATUS: DONE\nFILES CHANGED:\n- none\nVERIFICATION:\n$ x\nok\nDEVIATIONS:\n- none\nNOTES:\n- none'

test('progress: session start registers momentum and lists docs/changes', async ($, on) => {
  const world = setup(on)
  await start($)

  expect(world.registered).toContain('momentum')
  expect(world.registered).not.toContain('progress')
  expect(world.listed).toContain(`${CWD}/docs/changes`)
})

test('progress: the status line counts waves, done and running tasks', { options: { statusLine: 'off' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)

  expect(world.statuses.at(-1)).toBe('principia ● wave 1/2 · 0/3 done · 1 running')
})

test('progress: a done plan counts its unstarted tasks as done', { options: { statusLine: 'off' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  const path = `${CWD}/docs/changes/demo/plan.md`
  await $.tool.call({ tool: 'Write', file_path: path, content: world.plan })
  await $.agent.spawn(T1)
  await endAgent($, 'a1', DONE_REPORT)
  const before = world.statuses.at(-1)
  const done = world.plan.replace('status: approved', 'status: done')

  // A done write to another plan leaves the active plan, and the status line, as it was.
  await $.tool.call({ tool: 'Write', file_path: `${CWD}/docs/changes/other/plan.md`, content: done })
  expect(world.statuses.at(-1)).toBe(before)
  expect(before).not.toBe('principia ● plan done · 3/3')

  await $.tool.call({ tool: 'Write', file_path: path, content: done })
  expect(world.statuses.at(-1)).toBe('principia ● plan done · 3/3')
})

test('progress: no plain status text while the status row is on', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)

  expect(world.statuses).toEqual([])
})

test('progress: a BLOCKED report toasts once', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  await endAgent(
    $,
    'a1',
    'done\nSTATUS: BLOCKED\nFILES CHANGED:\n- none\nVERIFICATION:\n$ x\nok\nDEVIATIONS:\n- none\nNOTES:\n- fixture for T2 missing',
  )
  expect(world.toasts).toEqual(['principia: T1 BLOCKED'])

  const ui = await mountBand($)
  expect((await ui.find({ key: 'band-task-T1' }))?.text).toMatch(/ ⚠ BLOCKED$/)
  await ui.unmount()
})

test('progress: progressPanel off registers, shows and toasts nothing', { options: { progressPanel: 'off' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  await $.agent.spawn(T1)
  await approvePlan($)
  await $.agent.spawn(T2)
  await endAgent($, 'a1', 'done\nSTATUS: BLOCKED')

  expect(world.statuses).toEqual([])
  expect(world.toasts).toEqual([])
  expect(world.registered).not.toContain('momentum')
  expect(world.registered).not.toContain('progress')
  expect(await bandPasses($)).toBe(true)
})

test('progress: a plan set to done on disk is applied when the main turn ends', { options: { statusLine: 'off' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  const path = `${CWD}/docs/changes/demo/plan.md`
  world.files[path] = world.plan
  await $.tool.call({ tool: 'Write', file_path: path, content: world.plan })
  await $.agent.spawn(T1)
  await endAgent($, 'a1', DONE_REPORT)
  expect(await bandPasses($)).toBe(false)

  // sed -i, an editor or a script: no Write or Edit call of the session.
  world.files[path] = world.plan.replace('status: approved', 'status: done')
  await endMainTurn($)

  expect(await bandPasses($)).toBe(true)
  expect(world.statuses.at(-1)).toBe('principia ● plan done · 3/3')
})

test('progress: a plan file gone from disk keeps the last state when the main turn ends', { options: { statusLine: 'off' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  const path = `${CWD}/docs/changes/demo/plan.md`
  world.files[path] = world.plan
  await $.tool.call({ tool: 'Write', file_path: path, content: world.plan })
  await $.agent.spawn(T1)
  await endAgent($, 'a1', DONE_REPORT)
  const before = world.statuses.at(-1)

  delete world.files[path] // moved to archive/
  expect(await endMainTurn($)).toEqual({ text: 'ok' })

  expect(await bandPasses($)).toBe(false)
  expect(world.statuses.at(-1)).toBe(before)
})

test('progress: autoOpenProgress on opens no pane', { options: { autoOpenProgress: 'on' } }, async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  await $.agent.spawn(T2)

  expect(world.opens).toEqual([])
})

test('progress: the momentum command opens no pane', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  await runProgress($)

  expect(world.opens).toEqual([])
})

test('progress: the momentum command hides the band, then shows it again', async ($, on) => {
  setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)

  expect(replyText(await runProgress($))).toBe('Plan band hidden.')
  expect(await bandPasses($)).toBe(true)

  expect(replyText(await runProgress($))).toBe('Plan band shown.')
  const ui = await mountBand($)
  expect(await ui.find({ key: 'band-header' })).toBeDefined()
  await ui.unmount()
})

test('progress: a hidden band shows again for a plan at a different path', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  expect(replyText(await runProgress($))).toBe('Plan band hidden.')

  await $.tool.call({ tool: 'Write', file_path: `${CWD}/docs/changes/other/plan.md`, content: world.plan })
  await $.agent.spawn(T1)
  const ui = await mountBand($)
  expect(await ui.find({ key: 'band-header' })).toBeDefined()
  await ui.unmount()
})

test('progress: a FAILED report keeps a hidden band hidden and toasts once', async ($, on) => {
  const world = setup(on)
  await start($)
  await approvePlan($)
  await $.agent.spawn(T1)
  await runProgress($)
  await endAgent($, 'a1', 'x\nSTATUS: FAILED')

  expect(await bandPasses($)).toBe(true)
  expect(world.toasts.filter(text => text.includes('FAILED'))).toHaveLength(1)
})

test('progress: the momentum command with no plan says so', async ($, on) => {
  setup(on)
  await start($)

  expect(replyText(await runProgress($))).toBe('No active plan.')
})

test('progress root: git root from a subfolder', async ($, on) => {
  const world = setup(on)
  world.files['/p/r/.git/HEAD'] = 'ref: refs/heads/master\n'
  await start($, '/p/r/a/b')

  expect(world.listed).toContain('/p/r/docs/changes')
})

test('progress root: git wins over a marker above', async ($, on) => {
  const world = setup(on)
  world.files['/p/docs/changes/.keep'] = ''
  world.files['/p/r/.git/HEAD'] = 'ref: refs/heads/master\n'
  await start($, '/p/r/x')

  expect(world.listed).toContain('/p/r/docs/changes')
})

test('progress root: marker docs/changes', async ($, on) => {
  const world = setup(on)
  world.files['/p/docs/changes/.keep'] = ''
  await start($, '/p/sub/deeper')

  expect(world.listed).toContain('/p/docs/changes')
})

test('progress root: marker docs/BACKLOG.md', async ($, on) => {
  const world = setup(on)
  world.files['/p/docs/BACKLOG.md'] = '## Ideas\n'
  await start($, '/p/x')

  expect(world.listed).toContain('/p/docs/changes')
})

test('progress root: nearest marker wins', async ($, on) => {
  const world = setup(on)
  world.files['/p/docs/changes/.keep'] = ''
  world.files['/p/q/docs/changes/.keep'] = ''
  await start($, '/p/q/r')

  expect(world.listed).toContain('/p/q/docs/changes')
})

test('progress root: no root falls back to the session folder', async ($, on) => {
  const world = setup(on)
  world.home = '/home/u'
  await start($, '/home/u/w/x')

  expect(world.listed).toContain('/home/u/w/x/docs/changes')
})

test('progress root: never above HOME', async ($, on) => {
  const world = setup(on)
  world.files['/t/docs/changes/.keep'] = ''
  world.home = '/t/h'
  await start($, '/t/h/x')

  expect(world.listed).toContain('/t/h/x/docs/changes')
  expect(world.listed).not.toContain('/t/docs/changes')
})

test('progress: an old-layout open change is the active plan', async ($, on) => {
  const world = setup(on)
  world.files['/work/docs/changes/old/plan.md'] = world.plan
  world.files['/work/docs/changes/old/prototypes/a.png'] = 'png'
  await start($, '/work')

  expect(replyText(await runProgress($))).toBe('Plan band hidden.')
})
