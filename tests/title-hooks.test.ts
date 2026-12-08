import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

declare const setTimeout: (run: (...args: unknown[]) => void, ms: number) => unknown

// Nothing sits beneath the plugin: each `on` hook here stands for the engine.

const CWD = '/work/principia'
const BOARD = '/work/principia/docs/BACKLOG.md'
const PLAN = '/work/principia/docs/changes/x/plan.md'
const CARD = '- [ ] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03\n'
const NEW_CARD = '- [ ] **I-19** Add offline sync #source/user #created/2026-12-03\n'

type World = {
  files: Record<string, string>
  bashOut: string
  runs: { command: string; args: string }[]
  refuse: boolean
  home: string
}

/** Installs the default stubs, so each test is short. */
const setup = (on: On): World => {
  const world: World = {
    files: {
      [BOARD]: '## Ideas\n\n' + CARD,
      [PLAN]: '---\nstatus: approved\ncard: I-18\n---\n\n# Plan: Name sessions after their card\n',
    },
    bashOut: '',
    runs: [],
    refuse: false,
    home: '/home/u',
  }

  mock.clock(on)
  mock.store(on)

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.run', (_, e) => {
    if (world.refuse) throw new Error('refused')
    world.runs.push({ command: e.command, args: e.args })
    return { text: '' }
  })
  on('fs.list', () => ({ value: [] }))
  on('config.list', () => ({ value: [] }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? world.home : undefined }))
  on('fs.stat', (_, e) => {
    const p = e.path.replace(/\/+$/, '')
    const keys = Object.keys(world.files)
    const kind = p in world.files ? 'file' : keys.some(key => key.startsWith(p + '/')) ? 'dir' : null
    if (kind === null) throw new Error('no such path: ' + e.path)
    return { value: { kind, size: 0, mtimeMs: 0, isLink: false } }
  })
  on('fs.read', (_, e) => {
    const text = world.files[e.path]
    if (text === undefined) throw new Error('no such file: ' + e.path)
    return { value: text }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.view', () => ({ value: {} }))

  on('tool.call', (_, e) =>
    e.tool === 'Bash'
      ? { result: { stdout: world.bashOut, stderr: '', interrupted: false }, text: world.bashOut }
      : { result: {} },
  )
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'sonnet', agentId: 'a9' }))

  on('ui.panes', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true as const } }))
  on('ui.close', () => ({ value: undefined }))

  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.cwd', () => ({ value: CWD }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000, percent: 12 }, rateLimits: [] },
  }))
  on('process.run', () => ({
    value: { exitCode: 0, stdout: 'master\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  }))

  on('classic.UserPromptSubmit', () => ({}))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  return world
}

const submit = ($: Engine, prompt: string, extra: Record<string, unknown> = {}) =>
  $.classic.UserPromptSubmit({ prompt, cwd: CWD, ...extra })

const add = ($: Engine, agentId?: string) =>
  $.tool.call({
    tool: 'Bash',
    command: 'bash /p/skills/grill/../propositions/backlog.sh -b /work/principia/docs/BACKLOG.md add user "Add offline sync"',
    ...(agentId ? { agentId } : {}),
  })

const endTurn = async ($: Engine) => {
  await $.turn.complete({ reason: 'answer', answer: 'ok', durationMs: 1, isAborted: false, turnId: 't' })
  await new Promise(r => setTimeout(r, 0))
}

/** The card the grill adds: the script prints its ID and the board holds its line. */
const addCard = (world: World, id: string, text: string) => {
  world.bashOut = id + '\n'
  world.files[BOARD] += text
}

const GRILL_I18 = 'I-18 grill: Rename the Claude session to recall the card it…'

test('S2: /grill I-NN names the session after the card', async ($, on) => {
  setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill I-18')).sessionTitle).toBe(GRILL_I18)
  expect((await submit($, '/principia:grill I-18.')).sessionTitle).toBe(GRILL_I18)
  expect((await submit($, '/grill I-18')).sessionTitle).toBe(GRILL_I18)
  expect((await submit($, '/principia:grill I-18', { cwd: '/work/principia/docs' })).sessionTitle).toBe(GRILL_I18)
  expect((await submit($, '/principia:grill I-99')).sessionTitle).toBeUndefined()
})

test('S3: implement <plan> names the session after the plan cards', async ($, on) => {
  const world = setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  const exec = 'I-18 exec: Name sessions after their card'
  expect((await submit($, 'implement docs/changes/x/plan.md')).sessionTitle).toBe(exec)
  expect((await submit($, '  implement docs/changes/x/plan.md\n')).sessionTitle).toBe(exec)
  expect((await submit($, 'implement /work/principia/docs/changes/x/plan.md')).sessionTitle).toBe(exec)

  world.files[PLAN] = '---\nstatus: approved\ncard: [I-07, I-08]\n---\n\n# Plan: Plan branches\n'
  expect((await submit($, 'implement docs/changes/x/plan.md')).sessionTitle).toBe('I-07+I-08 exec: Plan branches')

  world.files[PLAN] = '---\nstatus: approved\n---\n\n# Plan: No card\n'
  expect((await submit($, 'implement docs/changes/x/plan.md')).sessionTitle).toBeUndefined()

  expect((await submit($, 'implement docs/changes/missing/plan.md')).sessionTitle).toBeUndefined()
})

test('S4: /grill <plan> names the session after the plan cards', async ($, on) => {
  setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill docs/changes/x/plan.md')).sessionTitle).toBe(
    'I-18 grill: Name sessions after their card',
  )
})

test('S5: a card a free-text grill adds is named once, by the main loop', async ($, on) => {
  const world = setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill add offline sync')).sessionTitle).toBeUndefined()

  addCard(world, 'I-19', NEW_CARD)
  await add($, 'a1')
  await endTurn($)
  expect(world.runs).toEqual([])

  await add($)
  await endTurn($)
  expect(world.runs).toEqual([{ command: 'rename', args: 'I-19 grill: Add offline sync' }])

  world.bashOut = 'I-20\n'
  await add($)
  await endTurn($)
  expect(world.runs).toHaveLength(1)

  await submit($, '/principia:grill another idea')
  await submit($, '/principia:propositions')
  world.bashOut = 'I-21\n'
  await add($)
  await endTurn($)
  expect(world.runs).toHaveLength(1)
})

test('S6: a refused rename lands at the next prompt', async ($, on) => {
  const world = setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  world.refuse = true
  await submit($, '/principia:grill add offline sync')
  addCard(world, 'I-19', NEW_CARD)
  await add($)
  await endTurn($)

  expect((await submit($, 'yes')).sessionTitle).toBe('I-19 grill: Add offline sync')
  expect((await submit($, 'go on')).sessionTitle).toBeUndefined()
})

test('S7: a moment overwrites any name, and only the moments rename', async ($, on) => {
  setup(on)
  await $.session.start({ cwd: CWD, surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill I-18', { session_title: 'alfarag-login' })).sessionTitle).toBe(GRILL_I18)

  expect((await submit($, 'yes')).sessionTitle).toBeUndefined()
  expect((await submit($, '/principia:propositions I-18')).sessionTitle).toBeUndefined()
  expect((await submit($, 'implement the plan')).sessionTitle).toBeUndefined()
})

test('title root: the board at the git root is read from a subfolder', async ($, on) => {
  const world = setup(on)
  world.files = { '/p/r/.git/HEAD': 'ref: refs/heads/master\n', '/p/r/docs/BACKLOG.md': '## Ideas\n\n' + CARD }
  await $.session.start({ cwd: '/p/r/a', surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill I-18', { cwd: '/p/r/a' })).sessionTitle).toBe(GRILL_I18)
})

test('title root: a board above the git root is not read', async ($, on) => {
  const world = setup(on)
  world.files = { '/p/docs/BACKLOG.md': '## Ideas\n\n' + CARD, '/p/r/.git/HEAD': 'ref: refs/heads/master\n' }
  await $.session.start({ cwd: '/p/r/x', surface: 'terminal', isInteractive: true })

  expect((await submit($, '/principia:grill I-18', { cwd: '/p/r/x' })).sessionTitle).toBeUndefined()
})
