import { expect, test } from 'claude-code/testing'
import { layoutMenu } from '../hooks/menu/layout'
import type { MenuLayout, MenuState } from '../hooks/menu/layout'

// Pure layout tests: they take neither `$` nor `on`.

const BASE: MenuState = {
  tab: 'progress',
  progressPanel: 'on',
  choices: {
    modelValue: 'opus',
    modelOptions: ['default', 'opus', 'sonnet'],
    modeValue: 'plan',
    modeOptions: ['default', 'acceptEdits', 'plan'],
  },
  effort: 'high',
  mode: 'auto',
  newline: false,
  terminalOk: false,
  settings: { executorModel: 'sonnet', progressPanel: 'on', slowAgentMinutes: '10', statusLine: 'on' },
  configPrefix: 'principia.',
}
const rows = (l: MenuLayout) => l.cards.flatMap(c => c.rows)
const rowKeys = (l: MenuLayout, cardKey: string) => l.cards.find(c => c.key === cardKey)?.rows.map(r => r.key)
const cardKeys = (l: MenuLayout) => l.cards.map(c => c.key)
const row = (l: MenuLayout, key: string) => [...rows(l), ...l.notes].find(r => r.key === key)
const chip = (l: MenuLayout, key: string) =>
  [...rows(l), ...l.notes].flatMap(r => [...(r.chips ?? []), ...(r.button ? [r.button] : [])]).find(c => c.key === key)

test('menu layout: tab chips and the selected one', () => {
  const { tabs } = layoutMenu(BASE, 56)
  expect(tabs.map(c => [c.key, c.label, c.selected])).toEqual([
    ['tab-progress', 'Progress', true],
    ['tab-general', 'General', false],
    ['tab-settings', 'Settings', false],
  ])
  expect(tabs[1]?.action).toEqual({ kind: 'tab', tab: 'general' })
  expect(layoutMenu({ ...BASE, tab: 'general' }, 56).tabs.filter(c => c.selected).map(c => c.key)).toEqual(['tab-general'])
  expect(layoutMenu({ ...BASE, tab: 'settings' }, 56).tabs.filter(c => c.selected).map(c => c.key)).toEqual(['tab-settings'])
})

test('menu layout: width is 55 and inner 51 at 56 columns', () => {
  for (const tab of ['progress', 'general', 'settings'] as const) {
    const l = layoutMenu({ ...BASE, tab }, 56)
    expect(l.width).toBe(55)
    expect(l.inner).toBe(51)
  }
  expect(layoutMenu(BASE, 0)).toMatchObject({ width: 0, inner: 0 })
})

test('menu layout: progress tab card and rows', () => {
  const l = layoutMenu(BASE, 56)
  expect(cardKeys(l)).toEqual(['card-plan'])
  expect(l.cards[0]?.title).toBe('Active plan')
  expect(rowKeys(l, 'card-plan')).toEqual(['plan-title', 'plan-status', 'progress'])
  expect(row(l, 'plan-title')?.segments).toEqual([{ text: 'No active plan', dim: true }])
  expect(row(l, 'plan-status')?.segments).toEqual([{ text: 'idle', dim: true }])
  expect(row(l, 'progress')?.button?.key).toBe('progress-toggle')
  expect(row(l, 'progress')?.button?.label).toBe('Show or hide the plan band')
  expect(row(l, 'progress')?.button?.action).toEqual({ kind: 'progress' })
  expect(l.notes).toEqual([])
})

test('menu layout: progress tab shows the plan', () => {
  const l = layoutMenu({ ...BASE, planTitle: 'Demo plan', planText: '2/5 tasks' }, 56)
  expect(row(l, 'plan-title')?.segments).toEqual([{ text: 'Demo plan', bold: true }])
  expect(row(l, 'plan-status')?.segments).toEqual([{ text: '2/5 tasks' }])
  expect(chip(l, 'progress-toggle')?.action).toEqual({ kind: 'progress' })
})

test('menu layout: progress pane off gives progress-off and no button', () => {
  const l = layoutMenu({ ...BASE, progressPanel: 'off' }, 56)
  expect(rowKeys(l, 'card-plan')).toEqual(['plan-title', 'plan-status', 'progress-off'])
  expect(row(l, 'progress-off')?.segments).toEqual([{ text: 'Plan progress is off (see Settings).', dim: true }])
  expect(chip(l, 'progress-toggle')).toBeUndefined()
})

test('menu layout: general tab cards, titles and rows', () => {
  const l = layoutMenu({ ...BASE, tab: 'general' }, 56)
  expect(cardKeys(l)).toEqual(['card-model', 'card-effort', 'card-mode', 'card-newline'])
  expect(l.cards.map(c => c.title)).toEqual(['Model', 'Effort', 'Permission mode', 'Shift+Enter inserts a newline'])
  expect(rowKeys(l, 'card-model')).toEqual(['model'])
  expect(rowKeys(l, 'card-effort')).toEqual(['effort'])
  expect(rowKeys(l, 'card-mode')).toEqual(['mode-now', 'mode-label', 'mode'])
  expect(rowKeys(l, 'card-newline')).toEqual(['newline', 'newline-note', 'newline-note-2'])
  expect(l.notes).toEqual([])
})

test('menu layout: general tab selections and actions', () => {
  const l = layoutMenu({ ...BASE, tab: 'general' }, 56)
  expect(chip(l, 'model-opus')?.selected).toBe(true)
  expect(chip(l, 'model-default')?.selected).toBe(false)
  expect(chip(l, 'model-sonnet')?.action).toEqual({ kind: 'config', key: 'model', value: 'sonnet' })
  expect(chip(l, 'effort-high')?.selected).toBe(true)
  expect(chip(l, 'effort-max')?.action).toEqual({ kind: 'effort', value: 'max' })
  expect(chip(l, 'mode-plan')?.action).toEqual({ kind: 'config', key: 'permissionMode', value: 'plan' })
  expect(chip(l, 'mode-plan')?.selected).toBe(true)
  expect(chip(l, 'newline-off')?.selected).toBe(true)
  expect(chip(l, 'newline-on')?.selected).toBe(false)
  expect(chip(l, 'newline-on')?.action).toEqual({ kind: 'newline', on: true })
})

test('menu layout: mode-now segments and the label', () => {
  const l = layoutMenu({ ...BASE, tab: 'general' }, 56)
  expect(row(l, 'mode-now')?.segments).toEqual([{ text: 'Now: ' }, { text: 'auto', bold: true }, { text: ' · shift+tab to change', dim: true }])
  expect(row(l, 'mode-label')?.segments).toEqual([{ text: 'New sessions start in:', dim: true }])
  const unknown = layoutMenu({ ...BASE, tab: 'general', mode: null }, 56)
  expect(row(unknown, 'mode-now')?.segments[1]).toEqual({ text: 'unknown', bold: true })
})

test('menu layout: terminalOk removes both note rows', () => {
  const l = layoutMenu({ ...BASE, tab: 'general', terminalOk: true }, 56)
  expect(rowKeys(l, 'card-newline')).toEqual(['newline'])
  expect(row(l, 'newline-note')).toBeUndefined()
  expect(row(l, 'newline-note-2')).toBeUndefined()
})

test('menu layout: terminal notes read as before', () => {
  const l = layoutMenu({ ...BASE, tab: 'general' }, 56)
  expect(row(l, 'newline-note')?.segments).toEqual([{ text: 'This terminal sends Shift+Enter as Enter.', dim: true }])
  expect(row(l, 'newline-note-2')?.segments).toEqual([{ text: 'Use Ctrl+J, or \\ then Enter, for a newline.', dim: true }])
})

test('menu layout: settings tab cards, rows and note', () => {
  const l = layoutMenu({ ...BASE, tab: 'settings' }, 56)
  expect(cardKeys(l)).toEqual(['card-executor', 'card-panel', 'card-slow', 'card-status'])
  expect(l.cards.map(c => c.title)).toEqual([
    'Executor model',
    'Plan progress',
    'Slow-agent toast (minutes)',
    'Status line and menu tab',
  ])
  expect(l.cards.map(c => c.rows.map(r => r.key))).toEqual([['executor'], ['panel'], ['slow'], ['status']])
  expect(l.notes.map(r => r.key)).toEqual(['settings-note'])
  expect(l.notes[0]?.segments).toEqual([{ text: 'A change reloads principia.', dim: true }])
})

test('menu layout: settings tab selections and actions', () => {
  const l = layoutMenu({ ...BASE, tab: 'settings' }, 56)
  expect(chip(l, 'status-off')?.action).toEqual({ kind: 'config', key: 'principia.statusLine', value: 'off' })
  expect(chip(l, 'status-on')?.selected).toBe(true)
  expect(chip(l, 'slow-10')?.selected).toBe(true)
  expect(chip(l, 'slow-5')?.selected).toBe(false)
  expect(chip(l, 'executor-sonnet')?.selected).toBe(true)
  expect(chip(l, 'executor-haiku')?.action).toEqual({ kind: 'config', key: 'principia.executorModel', value: 'haiku' })
  expect(chip(l, 'panel-on')?.selected).toBe(true)
  expect(chip(l, 'slow-off')?.action).toEqual({ kind: 'config', key: 'principia.slowAgentMinutes', value: 'off' })
})

test('menu layout: null choices give loading rows without chips', () => {
  const l = layoutMenu({ ...BASE, tab: 'general', choices: null }, 56)
  for (const key of ['model', 'mode']) {
    const r = row(l, key)
    expect(r?.segments).toEqual([{ text: 'loading…', dim: true }])
    expect(r?.chips).toBeUndefined()
  }
})

test('menu layout: model chip keys are made safe', () => {
  const choices = { ...(BASE.choices as NonNullable<MenuState['choices']>), modelOptions: ['claude opus/4.5[1m]'] }
  const l = layoutMenu({ ...BASE, tab: 'general', choices }, 56)
  expect(chip(l, 'model-claude_opus_4.5_1m_')?.label).toBe('claude opus/4.5[1m]')
})

test('menu layout: every segment and card title fits the inner width', () => {
  const long = 'x'.repeat(200)
  for (const tab of ['progress', 'general', 'settings'] as const) {
    for (const l of [layoutMenu({ ...BASE, tab, planTitle: long }, 56), layoutMenu({ ...BASE, tab, terminalOk: true }, 56)]) {
      for (const c of l.cards) expect(c.title.length).toBeLessThanOrEqual(l.inner)
      for (const r of [...rows(l), ...l.notes]) for (const seg of r.segments) expect(seg.text.length).toBeLessThanOrEqual(l.inner)
    }
  }
  expect(row(layoutMenu({ ...BASE, planTitle: long }, 56), 'plan-title')?.segments[0]?.text.length).toBe(51)
})

test('menu layout: chip rows are grids of three options across the card', () => {
  const general = layoutMenu({ ...BASE, tab: 'general' }, 56)
  for (const key of ['model', 'effort', 'mode', 'newline']) {
    expect(row(general, key)).toMatchObject({ perLine: 3, cell: 16 })
  }
  const settings = layoutMenu({ ...BASE, tab: 'settings' }, 56)
  for (const key of ['executor', 'panel', 'slow', 'status']) {
    expect(row(settings, key)).toMatchObject({ perLine: 3, cell: 16 })
  }
  // indent + one line of cells stays inside the card
  expect(2 + 3 * 16).toBeLessThanOrEqual(general.inner)
})

test('menu layout: long option labels drop to fewer per line and fit their cell', () => {
  const long = (n: number) => 'x'.repeat(n)
  const choices = { modelValue: '', modelOptions: [long(20), 'opus'], modeValue: '', modeOptions: [long(200)] }
  const l = layoutMenu({ ...BASE, tab: 'general', choices }, 56)
  expect(row(l, 'model')).toMatchObject({ perLine: 2, cell: 24 })
  expect(row(l, 'mode')).toMatchObject({ perLine: 1, cell: 49 })
  for (const key of ['model', 'mode']) {
    const r = row(l, key)
    for (const c of r?.chips ?? []) expect(c.label.length + 2).toBeLessThanOrEqual(r?.cell ?? 0)
  }
})

test('menu layout: loading rows carry no grid', () => {
  const l = layoutMenu({ ...BASE, tab: 'general', choices: null }, 56)
  expect(row(l, 'model')?.perLine).toBeUndefined()
  expect(row(l, 'mode')?.cell).toBeUndefined()
})
