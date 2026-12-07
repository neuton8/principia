import type { AgentSpawnInput, On, PromptComposeInput } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

// Nothing sits beneath the plugin: each `on` hook here stands for the engine.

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

/** Installs the stand-ins the session-start hooks of the other tests ask the engine for. */
const startStubs = (on: On): void => {
  mock.clock(on)
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.run', () => ({ text: '' }))
  on('fs.list', () => ({ value: [] }))
  on('config.list', () => ({ value: [] }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', () => ({ value: undefined }))
  on('fs.read', (_, e) => {
    throw new Error('no such file: ' + e.path)
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.view', () => ({ value: {} }))
  on('tool.call', () => ({ result: {} }))
}

const COMPOSE: PromptComposeInput = {
  model: 'claude-opus-5-5',
  promptModel: 'claude-opus-5-5',
  surfaces: ['terminal'],
  tools: ['Agent', 'Read'],
  outputStyle: null,
  traits: [],
}

test('a general-purpose spawn with no model runs on sonnet', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({}))
  expect(r.model).toBe('sonnet')
})

test('a claude spawn with no model runs on sonnet', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({ subagentType: 'claude' }))
  expect(r.model).toBe('sonnet')
})

test('an explicit model is kept', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({ model: 'opus' }))
  expect(r.model).toBe('opus')
})

test('Explore is left alone', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({ subagentType: 'Explore' }))
  expect(r.model).toBe('inherit')
})

test('the plugin executors keep their frontmatter model', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({ subagentType: 'principia:executor-fast' }))
  expect(r.model).toBe('inherit')
})

test('a fork is left alone', async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({ fork: true }))
  expect(r.model).toBe('inherit')
})

test('haiku as the executor model', { options: { executorModel: 'haiku' } }, async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({}))
  expect(r.model).toBe('haiku')
})

test('off passes generic spawns through', { options: { executorModel: 'off' } }, async ($, on) => {
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'inherit', agentId: 'a1' }))
  const r = await $.agent.spawn(spawnInput({}))
  expect(r.model).toBe('inherit')
})

test('the system prompt carries the orchestration section, last and session-scoped', async ($, on) => {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'You are Claude.', scope: 'shared' }] }))
  const r = await $.prompt.compose(COMPOSE)
  const last = r.sections[r.sections.length - 1]
  expect(r.sections.length).toBe(2)
  expect(last?.id).toBe('principia:orchestration')
  expect(last?.scope).toBe('session')
  expect(last?.text).toMatch(/principia:executor/)
  expect(last?.text).toMatch(/Closing section/)
  expect(last?.text).toMatch(/task ID/)
  expect(last?.text).toMatch(/status: approved/)
  expect(last?.text).toMatch(/Planning and execution run in separate windows/)
  expect(last?.text).toMatch(/Run \/clear, then paste:/)
  expect(last?.text).toMatch(/implement docs\/changes\/<slug>\/plan\.md/)
  expect(last?.text).toMatch(/"implement here"/)
  expect(last?.text).toMatch(/"approve the plan" or "implement the plan" executes nothing/)
  expect(last?.text).toMatch(/Execute only a plan whose status is `approved`/)
  expect(last?.text).toContain('(/grill, /definitions, ExitPlanMode)')
  // split so the old-name scan of tests/command-names.test.sh passes this line
  expect(last?.text).not.toContain('/' + 'specify')
  expect(last?.text).toMatch(/newest approved plan/)
  expect(last?.text).toMatch(/wave 0/)
})

test('the orchestration section stays within its budget', async ($, on) => {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'You are Claude.', scope: 'shared' }] }))
  const r = await $.prompt.compose(COMPOSE)
  const section = r.sections.find(s => s.id === 'principia:orchestration')
  expect(section?.text.length ?? Infinity).toBeLessThanOrEqual(1700)
})

test('a teammate prompt gets no orchestration section', async ($, on) => {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'You are Claude.', scope: 'shared' }] }))
  const r = await $.prompt.compose({ ...COMPOSE, traits: ['teammate'] })
  expect(r.sections.length).toBe(1)
})

test('an approved plan carries the hand-off reminder', async ($, on) => {
  on('tool.call', () => ({ result: { plan: '# Plan', isAgent: false } }))
  const r = await $.tool.call({ tool: 'ExitPlanMode' })
  expect(r.deny).toBeUndefined()
  const has = (s: string) => r.context?.some(c => c.includes(s)) ?? false
  expect(has('Do not execute it in this window')).toBe(true)
  expect(has('dispatch nothing')).toBe(true)
  expect(has('docs/changes/<slug>/plan.md')).toBe(true)
  expect(has('Run /clear, then paste:')).toBe(true)
  expect(has('"implement here"')).toBe(true)
  expect(has('Orchestrate, do not implement')).toBe(false)
})

test('a rejected plan carries no reminder', async ($, on) => {
  on('tool.call', () => ({ deny: 'The user rejected the plan.' }))
  const r = await $.tool.call({ tool: 'ExitPlanMode' })
  expect(r.deny).toBe('The user rejected the plan.')
  expect(r.context).toBeUndefined()
})

test('other tools are untouched', async ($, on) => {
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  const r = await $.tool.call({ tool: 'Bash', command: 'true' })
  expect(r.context).toBeUndefined()
})

/** The engine's memory section as core computes it when auto memory is on (a short stand-in). */
const ENGINE_MEMORY = '# Memory\nYou have a persistent file-based memory at `/home/u/.claude/projects/-p/memory/`.'

/** What principia adds after the engine's memory text, or '' when it adds nothing. */
const appended = (text: string | null): string =>
  typeof text === 'string' && text.startsWith(ENGINE_MEMORY) ? text.slice(ENGINE_MEMORY.length) : ''

test('memory rule: the memory section ends with the principia rule', async ($, on) => {
  on('prompt.section', () => ({ text: ENGINE_MEMORY }))
  const r = await $.prompt.section({ name: 'memory', text: ENGINE_MEMORY })
  expect(r.text?.startsWith(ENGINE_MEMORY)).toBe(true)
  const rule = appended(r.text)
  expect(rule).toMatch(/## Memory rule \(principia\)/)
  expect(rule).toMatch(/~\/\.claude\/CLAUDE\.md/)
  expect(rule).toMatch(/README/)
  expect(rule).toMatch(/AGENTS\.md/)
  expect(rule).toMatch(/`project`/)
  expect(rule).toMatch(/`reference`/)
  expect(rule).toMatch(/No dates/)
})

test('memory rule: stays within its budget', async ($, on) => {
  on('prompt.section', () => ({ text: ENGINE_MEMORY }))
  const r = await $.prompt.section({ name: 'memory', text: ENGINE_MEMORY })
  const rule = appended(r.text).trim()
  expect(rule.length).toBeGreaterThan(0)
  expect(rule.length).toBeLessThanOrEqual(650)
})

test('memory rule: auto memory off leaves the section out', async ($, on) => {
  on('prompt.section', () => ({ text: null }))
  const r = await $.prompt.section({ name: 'memory', text: null })
  expect(r.text).toBeNull()
})

test('memory rule: other sections are untouched', async ($, on) => {
  on('prompt.section', () => ({ text: 'Platform: linux' }))
  const r = await $.prompt.section({ name: 'env_info_simple', text: 'Platform: linux' })
  expect(r.text).toBe('Platform: linux')
})

/** The plugin's folder: this file sits in <plugin folder>/tests/. */
const PLUGIN_ROOT = new URL('..', (import.meta as { url: string }).url).pathname.replace(/\/$/, '')

test('S2.1 session start sets PRINCIPIA_ROOT to the plugin folder', async ($, on) => {
  startStubs(on)
  const calls: { name: string; value?: string }[] = []
  on('env.set', (_, e) => {
    calls.push({ name: e.name, value: e.value })
    return { value: {} }
  })
  await $.session.start({ cwd: '/home/u/proj', surface: 'terminal', isInteractive: true })
  const set = calls.filter(c => c.name === 'PRINCIPIA_ROOT')
  expect(set.length).toBe(1)
  expect(set[0]?.value).toBe(PLUGIN_ROOT)
})

test('S2.2 a failing env.set never blocks session start', async ($, on) => {
  startStubs(on)
  const calls: string[] = []
  on('env.set', (_, e) => {
    calls.push(e.name)
    throw new Error('denied')
  })
  await $.session.start({ cwd: '/home/u/proj', surface: 'terminal', isInteractive: true })
  expect(calls.filter(n => n === 'PRINCIPIA_ROOT').length).toBe(1)
})
