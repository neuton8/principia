import type { MenuChoices, MenuTab } from '../../types'
import { fit } from '../progress/layout'
import type { Segment } from '../progress/layout'

/**
 * principia menu pane: the pure layout.
 *
 * - layoutMenu turns the menu state into a layout: the tab chips, then the cards of the selected
 *   tab (Progress, General or Settings), then dim notes under the cards.
 * - A card is a bordered box: the setting's name as its title, then its rows. A row is text
 *   (`segments`), a grid of options (`chips`, up to three per line, spread across the card), or a
 *   button; each chip carries the action the view runs when it is pressed.
 * - Cards are `columns - 1` cells wide so one never touches the pane's border; text inside a
 *   card fits the cells left after its border and padding.
 *
 * Every function is pure: no `$`, no timers, and inputs are never mutated.
 */

/** What pressing a chip does; the view maps each kind to a `$` call. */
export type MenuAction =
  | { kind: 'tab'; tab: MenuTab }
  | { kind: 'progress' } // run /progress (show or hide the plan band)
  | { kind: 'config'; key: string; value: string } // $.config.set
  | { kind: 'effort'; value: string } // /effort <value>
  | { kind: 'newline'; on: boolean } // keybindings.json

/** A pressable option; `selected` marks the current value. */
export type Chip = { key: string; label: string; selected: boolean; action: MenuAction }

/**
 * One row of a card: text, a grid of options, or a button. A grid row also carries `perLine`, the
 * options on each line, and `cell`, the cells each option takes, so the options span the card.
 */
export type MenuRow = { key: string; segments: Segment[]; chips?: Chip[]; button?: Chip; perLine?: number; cell?: number }

/** A bordered card: the setting's name, then its rows. */
export type MenuCard = { key: string; title: string; rows: MenuRow[] }

/** The menu: tab chips, the selected tab's cards, dim notes under them, the card width and its inner width. */
export type MenuLayout = { tabs: Chip[]; cards: MenuCard[]; notes: MenuRow[]; width: number; inner: number }

/** The principia userConfig values the Settings tab shows. */
export type MenuSettings = { executorModel: string; progressPanel: string; slowAgentMinutes: string; statusLine: string }

/** What the menu draws. */
export type MenuState = {
  tab: MenuTab
  planTitle?: string
  planText?: string
  progressPanel: string
  choices: MenuChoices | null
  effort: string | null
  mode: string | null
  newline: boolean | null
  terminalOk: boolean
  settings: MenuSettings
  configPrefix: string // e.g. 'principia.'
}

/** The effort levels the General tab offers. */
export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const

/** Cells left unused at the right edge, so a card never touches the pane's border. */
const ROW_SLACK = 1

/** Cells a card spends on its border and padding: 2 for the border, 2 for the padding. */
const CARD_CHROME = 4

/** The most options on one line of a grid; fewer when the longest label would not fit. */
const GRID_COLUMNS = 3

/** Cells a grid is indented under its card's title. */
export const GRID_INDENT = 2

/** Cells an option spends besides its label: the `●`/`○` mark and its space. */
const MARK_WIDTH = 2

/** What a chip row shows while the options are not known yet. */
const LOADING_TEXT = 'loading…'

/** The Settings tab: a card title, the field it sets, the chip values, and the keys of its card and row. */
const SETTING_CARDS = [
  { title: 'Executor model', field: 'executorModel', values: ['sonnet', 'haiku', 'off'], cardKey: 'card-executor', key: 'executor' },
  { title: 'Plan progress', field: 'progressPanel', values: ['on', 'off'], cardKey: 'card-panel', key: 'panel' },
  { title: 'Slow-agent toast (minutes)', field: 'slowAgentMinutes', values: ['5', '10', '20', 'off'], cardKey: 'card-slow', key: 'slow' },
  { title: 'Status line and menu tab', field: 'statusLine', values: ['on', 'off'], cardKey: 'card-status', key: 'status' },
] as const

/** A row of dim text. */
const dimRow = (key: string, text: string): MenuRow => ({ key, segments: [{ text, dim: true }] })

/** A row made only of chips. */
const chipRow = (key: string, chips: Chip[]): MenuRow => ({ key, segments: [], chips })

/**
 * Lays a chip row out as a grid across `inner` cells: up to GRID_COLUMNS options per line, all of
 * one cell width, so the columns line up from card to card; a label too long for its cell is fitted.
 */
function grid(row: MenuRow, inner: number): MenuRow {
  if (row.chips === undefined) return row
  const space = Math.max(0, inner - GRID_INDENT)
  const widest = Math.max(0, ...row.chips.map(c => c.label.length)) + MARK_WIDTH + 1 // + 1: the gap to the next column
  const perLine = Math.max(1, Math.min(GRID_COLUMNS, Math.floor(space / widest)))
  const cell = Math.floor(space / perLine)
  const chips = row.chips.map(c => ({ ...c, label: fit(c.label, Math.max(0, cell - MARK_WIDTH)) }))
  return { ...row, chips, perLine, cell }
}

/** A card whose title fits `inner` cells and whose chip rows are grids across them. */
const card = (key: string, title: string, rows: MenuRow[], inner: number): MenuCard => ({
  key,
  title: fit(title, inner),
  rows: rows.map(r => grid(r, inner)),
})

/** Replaces every character outside [A-Za-z0-9._-] with `_`. */
const safeKey = (text: string): string => text.replace(/[^A-Za-z0-9._-]/g, '_')

/** The chip row for options that may not be known yet. */
function optionsRow(key: string, options: string[] | null, current: string | null, action: (opt: string) => MenuAction): MenuRow {
  if (options === null) return dimRow(key, LOADING_TEXT)
  return chipRow(
    key,
    options.map(opt => ({ key: `${key}-${safeKey(opt)}`, label: opt, selected: opt === current, action: action(opt) })),
  )
}

/** The card of the Progress tab. */
function progressCards(s: MenuState, inner: number): MenuCard[] {
  return [
    card(
      'card-plan',
      'Active plan',
      [
        s.planTitle !== undefined
          ? { key: 'plan-title', segments: [{ text: fit(s.planTitle, inner), bold: true }] }
          : dimRow('plan-title', 'No active plan'),
        s.planText !== undefined ? { key: 'plan-status', segments: [{ text: fit(s.planText, inner) }] } : dimRow('plan-status', 'idle'),
        s.progressPanel === 'off'
          ? dimRow('progress-off', 'Plan progress is off (see Settings).')
          : {
              key: 'progress',
              segments: [],
              button: { key: 'progress-toggle', label: 'Show or hide the plan band', selected: false, action: { kind: 'progress' } },
            },
      ],
      inner,
    ),
  ]
}

/** The cards of the General tab. */
function generalCards(s: MenuState, inner: number): MenuCard[] {
  const c = s.choices
  const newlineRows: MenuRow[] = [
    chipRow('newline', [
      { key: 'newline-on', label: 'on', selected: s.newline === true, action: { kind: 'newline', on: true } },
      { key: 'newline-off', label: 'off', selected: s.newline === false, action: { kind: 'newline', on: false } },
    ]),
  ]
  if (!s.terminalOk) {
    newlineRows.push(
      dimRow('newline-note', 'This terminal sends Shift+Enter as Enter.'),
      dimRow('newline-note-2', 'Use Ctrl+J, or \\ then Enter, for a newline.'),
    )
  }
  return [
    card(
      'card-model',
      'Model',
      [optionsRow('model', c ? c.modelOptions : null, c ? c.modelValue : null, opt => ({ kind: 'config', key: 'model', value: opt }))],
      inner,
    ),
    card(
      'card-effort',
      'Effort',
      [
        chipRow(
          'effort',
          EFFORT_LEVELS.map(v => ({ key: `effort-${v}`, label: v, selected: v === s.effort, action: { kind: 'effort', value: v } })),
        ),
      ],
      inner,
    ),
    card(
      'card-mode',
      'Permission mode',
      [
        {
          key: 'mode-now',
          segments: [{ text: 'Now: ' }, { text: s.mode ?? 'unknown', bold: true }, { text: ' · shift+tab to change', dim: true }],
        },
        dimRow('mode-label', 'New sessions start in:'),
        optionsRow('mode', c ? c.modeOptions : null, c ? c.modeValue : null, opt => ({ kind: 'config', key: 'permissionMode', value: opt })),
      ],
      inner,
    ),
    card('card-newline', 'Shift+Enter inserts a newline', newlineRows, inner),
  ]
}

/** The cards of the Settings tab. */
function settingsCards(s: MenuState, inner: number): MenuCard[] {
  return SETTING_CARDS.map(setting =>
    card(
      setting.cardKey,
      setting.title,
      [
        chipRow(
          setting.key,
          setting.values.map(value => ({
            key: `${setting.key}-${safeKey(value)}`,
            label: value,
            selected: value === s.settings[setting.field],
            action: { kind: 'config', key: s.configPrefix + setting.field, value } as MenuAction,
          })),
        ),
      ],
      inner,
    ),
  )
}

/** The menu as a layout: the tab chips, the cards of the selected tab, then its notes. */
export function layoutMenu(s: MenuState, columns: number): MenuLayout {
  const width = Math.max(0, columns - ROW_SLACK)
  const inner = Math.max(0, width - CARD_CHROME)
  const tab = (key: MenuTab, label: string): Chip => ({
    key: `tab-${key}`,
    label,
    selected: s.tab === key,
    action: { kind: 'tab', tab: key },
  })
  const tabs = [tab('progress', 'Progress'), tab('general', 'General'), tab('settings', 'Settings')]
  if (s.tab === 'progress') return { tabs, cards: progressCards(s, inner), notes: [], width, inner }
  if (s.tab === 'general') return { tabs, cards: generalCards(s, inner), notes: [], width, inner }
  return { tabs, cards: settingsCards(s, inner), notes: [dimRow('settings-note', 'A change reloads principia.')], width, inner }
}
