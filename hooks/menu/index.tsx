import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, Register } from 'claude-code'

import type { ConfigRow } from 'claude-code'

import { SHAPES } from '../shapes'
import { refreshStatus } from '../statusline/refresh'
import { planText } from '../statusline/model'
import { hasNewline, terminalSendsShiftEnter, withNewline } from './keybindings'
import { layoutMenu } from './layout'
import type { MenuAction, MenuState } from './layout'
import { MENU_ID, toggleMenu } from './open'
import { renderMenu } from './view'

/**
 * principia menu: the state and the hooks behind the /principia menu.
 *
 * - session.start: registers /principia, tells whether the terminal sends Shift+Enter, reads
 *   the keybindings file and the /config rows the General tab shows.
 * - command.run /principia: refreshes the rows, then opens or closes the menu pane.
 * - ui.close: when the menu pane closes (by any hand), the open flag follows.
 * - ui.render Pane principia-menu: draws the tabs (see view.tsx); a press goes through `act`.
 * - act: settings change only through $.config.set; effort through /effort; Shift+Enter through
 *   keybindings.json; never settings.json.
 * - It registers even when statusLine is off, because /principia still opens the menu.
 */

// Declared here, not imported: the engine's scan accepts only a $.state reference written in this file.
// A key another module declares too takes its tag from SHAPES, so the modules never disagree.
const menuTab = atom({ plugin: 'principia', key: 'menuTab' } as const, 'progress', { shape: 'menu-tab-1' })
const menuOpen = atom({ plugin: 'principia', key: 'menuOpen' } as const, false, { shape: SHAPES.menuOpen })
const choices = atom({ plugin: 'principia', key: 'choices' } as const, null, { shape: 'choices-1' })
const newline = atom({ plugin: 'principia', key: 'newline' } as const, null, { shape: 'newline-1' })
const terminalOk = atom({ plugin: 'principia', key: 'terminalOk' } as const, false, { shape: 'terminal-ok-1' })
const mode = atom({ plugin: 'principia', key: 'mode' } as const, null, { shape: SHAPES.mode })
const effort = atom({ plugin: 'principia', key: 'effort' } as const, null, { shape: SHAPES.effort })
const plan = atom({ plugin: 'principia', key: 'plan' } as const, null, { shape: SHAPES.plan })
const agents = atom({ plugin: 'principia', key: 'agents' } as const, [], { shape: SHAPES.agents })
const now = atom({ plugin: 'principia', key: 'now' } as const, 0, { shape: SHAPES.now })

/** The slash command that opens the menu. */
const COMMAND = 'principia'

/** The /config key the plugin's fields start with when no row says otherwise. */
const DEFAULT_PREFIX = 'principia.'

/** The /config key of the plugin's status-line field, whose row names the prefix. */
const STATUS_LINE_FIELD = 'statusLine'

/** Where the keybindings file lives, as the person reads it in a message. */
const KEYBINDINGS_NAME = '~/.claude/keybindings.json'

/** The /config prefix of this plugin's fields; the hooks keep it here because it is not drawing state. */
let configPrefix = DEFAULT_PREFIX

type Dollar = EngineInterface

/** `<config dir>/keybindings.json`: CLAUDE_CONFIG_DIR, else ~/.claude. */
async function keybindingsPath($: Dollar): Promise<string> {
  const dir = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? `${await $.env.get('HOME')}/.claude`
  return `${dir}/keybindings.json`
}

/** Reads whether the keybindings file already maps Shift+Enter to a newline. */
async function refreshNewline($: Dollar): Promise<void> {
  const text = await $.fs.read(await keybindingsPath($)).catch(() => null)
  await update($, newline, () => hasNewline(typeof text === 'string' ? text : null))
}

/** A row's value as the chip text. */
const valueText = (row: ConfigRow | undefined): string => (row ? String(row.value ?? 'default') : '')

/** A row's options as chip texts: each option may be a string or an object with a `value`. */
const optionTexts = (row: ConfigRow | undefined): string[] =>
  (row?.options ?? []).map(o => String((o as unknown as { value?: unknown })?.value ?? o))

/** Reads the model and permission-mode rows, and the prefix of this plugin's rows. */
async function refreshChoices($: Dollar): Promise<void> {
  const rows = await $.config.list()
  const model = rows.find(r => r.key === 'model')
  const permission = rows.find(r => r.key === 'permissionMode')
  const own = rows.find(r => r.key.startsWith('principia') && r.key.endsWith(`.${STATUS_LINE_FIELD}`))
  configPrefix = own ? own.key.slice(0, own.key.length - STATUS_LINE_FIELD.length) : DEFAULT_PREFIX
  await update($, choices, () =>
    model && permission
      ? {
          modelValue: model.value === null || model.value === undefined ? 'default' : valueText(model),
          modelOptions: optionTexts(model),
          modeValue: valueText(permission),
          modeOptions: optionTexts(permission),
        }
      : null,
  )
}

/** Runs what a pressed chip stands for; a failure becomes a toast. */
async function act($: Dollar, a: MenuAction): Promise<void> {
  try {
    if (a.kind === 'tab') {
      await update($, menuTab, () => a.tab)
    } else if (a.kind === 'progress') {
      await $.command.run({ command: 'momentum' })
    } else if (a.kind === 'config') {
      const r = await $.config.set({ key: a.key, value: a.value })
      if ('deny' in r && r.deny) $.ui.toast(`principia: ${r.deny}`)
      await refreshChoices($)
      if (a.key === 'model') await refreshStatus($)
    } else if (a.kind === 'effort') {
      await $.command.run({ command: 'effort', args: a.value })
      await update($, effort, () => a.value)
    } else {
      const path = await keybindingsPath($)
      const text = await $.fs.read(path).catch(() => null)
      let out: string
      try {
        out = withNewline(typeof text === 'string' ? text : null, a.on)
      } catch {
        $.ui.toast(`principia: ${KEYBINDINGS_NAME} is not valid JSON; left unchanged.`)
        return
      }
      await $.fs.write(path, out)
      await update($, newline, () => a.on)
    }
  } catch (error) {
    $.ui.toast(`principia: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export function registerMenu(on: On, options: Parameters<Register>[1]): void {
  const setting = (value: unknown, fallback: string): string => String(value ?? fallback)

  on('session.start', { cwd: /.*/ }, async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: "Open principia's menu: plan progress, model, effort, modes, Shift+Enter and settings",
    })
    const term = (await $.env.get('TERM')) ?? undefined
    const program = (await $.env.get('TERM_PROGRAM')) ?? undefined
    const env = { ...(term === undefined ? {} : { TERM: term }), ...(program === undefined ? {} : { TERM_PROGRAM: program }) }
    await update($, terminalOk, () => terminalSendsShiftEnter(env))
    await refreshNewline($)
    await refreshChoices($)
    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks the session from starting

  on('command.run', { command: COMMAND }, async $ => {
    await refreshChoices($)
    await toggleMenu($)
    return { text: '' }
  }).catch(() => ({ text: 'principia: the menu failed.' })) // nothing sits beneath this command

  on('ui.close', { id: MENU_ID }, async ($, e, next) => {
    const closed = await next(e)
    await update($, menuOpen, () => false)
    return closed
  }).catch(($, e, next) => next(e)) // a failure here never blocks a close

  on('ui.render', { component: 'Pane', requestId: MENU_ID }, async ($, e) => {
    // Reading the values here is what draws the pane again when one changes; a press writes, never this hook.
    const active = await read($, plan)
    const text = planText(active, await read($, agents), await read($, now))
    const state: MenuState = {
      tab: await read($, menuTab),
      ...(active ? { planTitle: active.title } : {}),
      ...(text === undefined ? {} : { planText: text }),
      progressPanel: setting(options.progressPanel, 'on'),
      choices: await read($, choices),
      effort: await read($, effort),
      mode: await read($, mode),
      newline: await read($, newline),
      terminalOk: await read($, terminalOk),
      settings: {
        executorModel: setting(options.executorModel, 'sonnet'),
        progressPanel: setting(options.progressPanel, 'on'),
        slowAgentMinutes: setting(options.slowAgentMinutes, '10'),
        statusLine: setting(options.statusLine, 'on'),
      },
      configPrefix,
    }
    return renderMenu($, e, layoutMenu(state, e.props.bodyColumns), a => act($, a))
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's own pane
}
