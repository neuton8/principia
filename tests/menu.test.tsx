import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

// The test runtime has timers; the mod API's types leave them out.
declare const setTimeout: (run: (...args: unknown[]) => void, ms: number) => unknown

// Nothing sits beneath the plugin: each `on` hook here stands for the engine.
// A `$` call the plugin makes is answered `{ value }`; an event by its own result.

const PLUGIN = 'principia'
const MENU = 'principia-menu'
const KEYBINDINGS = '/home/u/.claude/keybindings.json'

const PANE = {
  plugin: PLUGIN,
  surface: 'terminal',
  component: 'Pane',
  requestId: MENU,
  props: {
    title: 'principia',
    isFocused: true,
    bodyColumns: 56,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 24 },
    view: {},
  },
} as const

/** What the plugin's `$` calls reached, and the files it can read. */
type World = {
  toasts: string[]
  opens: unknown[]
  closes: unknown[]
  registered: string[]
  commands: { command: string; args: string }[]
  sets: { key: string; value: unknown }[]
  writes: { path: string; text: string }[]
  files: Record<string, string>
}

/** A `/config` row with only the fields the menu reads. */
const row = (key: string, value: string, options?: string[]) => ({
  key,
  label: key,
  kind: 'choice' as const,
  value,
  ...(options ? { options } : {}),
  provider: { plugin: PLUGIN, tier: 'core' as const },
  isLocked: false,
})

/** Installs the default stubs, so each test is short; the test may change `world` later. */
const setup = (on: On): World => {
  const world: World = { toasts: [], opens: [], closes: [], registered: [], commands: [], sets: [], writes: [], files: {} }

  mock.clock(on)
  mock.store(on)

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => {
    world.registered.push(e.name)
    return { value: { command: e.name } }
  })
  on('command.run', (_, e) => {
    world.commands.push({ command: e.command, args: e.args })
    return { text: '' }
  })
  on('fs.list', () => ({ value: [] }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/u' : e.name === 'TERM' ? 'xterm-256color' : undefined }))
  on('fs.read', (_, e) => {
    const text = world.files[e.path]
    if (text === undefined) throw new Error(`no such file: ${e.path}`)
    return { value: text }
  })
  on('fs.write', (_, e) => {
    world.files[e.path] = e.text
    world.writes.push({ path: e.path, text: e.text })
    return { value: undefined }
  })
  on('config.list', () => ({
    value: [
      row('model', 'opus', ['default', 'opus', 'sonnet']),
      row('permissionMode', 'plan', ['default', 'acceptEdits', 'plan']),
      row('principia.statusLine', 'on', ['on', 'off']),
    ],
  }))
  on('config.set', (_, e) => {
    world.sets.push({ key: e.key, value: e.value })
    return { value: e.value }
  })
  on('ui.panes', () => ({ value: [] }))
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
  on('ui.status', () => ({ value: undefined }))

  return world
}

const start = ($: Engine) => $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })

const runPrincipia = ($: Engine) =>
  $.command.run({
    command: 'principia',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 160 },
  })

/** Presses a chip, then lets the async action settle. */
const press = async (ui: { press: (target: { key: string }) => Promise<unknown> }, key: string) => {
  await ui.press({ key })
  await new Promise(resolve => setTimeout(resolve, 20))
}

test('menu: /principia registers and opens the pane', async ($, on) => {
  const world = setup(on)
  await start($)
  expect(world.registered).toContain('principia')

  await runPrincipia($)
  expect(world.opens).toHaveLength(1)
  expect((world.opens[0] as { id: string }).id).toBe(MENU)
})

test('menu: tabs switch sections', async ($, on) => {
  setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  expect(await ui.find({ key: 'model-opus' })).toBeDefined()
  await press(ui, 'tab-settings')
  expect(await ui.find({ key: 'status-on' })).toBeDefined()
  await ui.unmount()
})

test('menu: a model chip sets the model', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  await press(ui, 'model-sonnet')
  expect(world.sets).toContainEqual({ key: 'model', value: 'sonnet' })
  await ui.unmount()
})

test('menu: an effort chip runs /effort', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  await press(ui, 'effort-max')
  expect(world.commands).toContainEqual({ command: 'effort', args: 'max' })
  await ui.unmount()
})

test('menu: a settings chip sets the plugin field', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-settings')
  await press(ui, 'status-off')
  expect(world.sets).toContainEqual({ key: 'principia.statusLine', value: 'off' })
  await ui.unmount()
})

test('menu: Shift+Enter on writes the binding and keeps others', async ($, on) => {
  const world = setup(on)
  world.files[KEYBINDINGS] = JSON.stringify({ bindings: [{ context: 'Global', bindings: { 'ctrl+t': 'app:toggleTodos' } }] })
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  await press(ui, 'newline-on')
  expect(world.writes).toHaveLength(1)
  expect(world.writes[0]?.path).toBe(KEYBINDINGS)
  const written = JSON.parse(world.writes[0]?.text ?? '{}')
  expect(written.bindings).toContainEqual({ context: 'Global', bindings: { 'ctrl+t': 'app:toggleTodos' } })
  expect(written.bindings).toContainEqual({ context: 'Chat', bindings: { 'shift+enter': 'chat:newline' } })
  await ui.unmount()
})

test('menu: Shift+Enter off removes only that entry', async ($, on) => {
  const world = setup(on)
  world.files[KEYBINDINGS] = JSON.stringify({
    bindings: [
      { context: 'Global', bindings: { 'ctrl+t': 'app:toggleTodos' } },
      { context: 'Chat', bindings: { 'shift+enter': 'chat:newline', 'ctrl+k': 'chat:killLine' } },
    ],
  })
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  await press(ui, 'newline-off')
  expect(world.writes).toHaveLength(1)
  const written = JSON.parse(world.writes[0]?.text ?? '{}')
  expect(written.bindings).toContainEqual({ context: 'Global', bindings: { 'ctrl+t': 'app:toggleTodos' } })
  const chat = written.bindings.find((b: { context: string }) => b.context === 'Chat')
  expect(chat.bindings['shift+enter']).toBeUndefined()
  expect(chat.bindings['ctrl+k']).toBe('chat:killLine')
  await ui.unmount()
})

test('menu: invalid keybindings JSON is left unchanged', async ($, on) => {
  const world = setup(on)
  world.files[KEYBINDINGS] = '{ nope'
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  await press(ui, 'newline-on')
  expect(world.writes).toHaveLength(0)
  expect(world.toasts).toHaveLength(1)
  expect(world.toasts[0]).toContain('not valid JSON')
  await ui.unmount()
})

test('menu: the terminal note shows in Terminator', async ($, on) => {
  setup(on)
  // the default stubs answer TERM xterm-256color, which sends Shift+Enter as Enter
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  expect(await ui.find({ key: 'newline-note' })).toBeDefined()
  await ui.unmount()
})

test('menu: the progress chip runs /progress', async ($, on) => {
  const world = setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'progress-toggle')
  expect(world.commands).toContainEqual({ command: 'progress', args: '' })
  await ui.unmount()
})

test('menu: the General tab draws one card per setting', async ($, on) => {
  setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  for (const key of ['card-model', 'card-effort', 'card-mode', 'card-newline']) {
    expect(await ui.find({ key })).toBeDefined()
  }
  await ui.unmount()
})

test('menu: options are drawn three per line', async ($, on) => {
  setup(on)
  await start($)

  const ui = await $.ui.mount(PANE)
  await press(ui, 'tab-general')
  // five effort levels: low medium high / xhigh max
  expect(await ui.find({ key: 'effort-line-0' })).toBeDefined()
  expect(await ui.find({ key: 'effort-line-1' })).toBeDefined()
  expect(await ui.find({ key: 'effort-line-2' })).toBeUndefined()
  expect(await ui.find({ key: 'effort-max' })).toBeDefined()
  await ui.unmount()
})
