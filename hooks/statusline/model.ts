import type { AgentDot, ParsedPlan, StatusSnapshot } from '../../types'
import { fit } from '../progress/layout'
import type { Segment } from '../progress/layout'
import { statusLineText } from '../progress/model'

/**
 * principia status row: the pure row model.
 *
 * - Formats the model name, the usage bars and the reset times the row shows.
 * - Picks the plan text and the background-work pill out of the engine's hint.
 * - layoutRow fits the row into one line for a width, dropping detail as the width shrinks: the
 *   engine gives the hint slot one row, and cuts a second one off when a pane takes the room.
 *
 * Every function is pure: no `$`, no timers, and inputs are never mutated.
 */

/** Cells of a usage bar. */
const BAR_CELLS = 10

/** Columns the engine's permission-mode label takes left of the row. */
const MODE_LABEL_COLUMNS = 22

/** The tab label while the menu is closed. */
export const TAB_CLOSED = '◆ principia ▲'

/** The tab label while the menu is open. */
export const TAB_OPEN = '◆ principia ▼'

/** Columns the tab takes: one space plus the 13-cell label. */
const TAB_COLUMNS = 14

/** The separator between the head and the stats, and between stats. */
const SEP: Segment = { text: ' │ ', dim: true }

/** The separator inside the head. */
const DOT: Segment = { text: ' · ', dim: true }

/** What the view draws before the background pill. */
export const PILL_LEAD = SEP.text

/**
 * What the row gives up as it narrows, in this order: the bars, the 7d reset, the 5h reset, the
 * folder, the 7d figure, the branch, the 5h figure, then the context. The model, the plan text,
 * the pill and the tab stay; the plan text is cut last.
 */
const DROPS = ['bars', 'reset7d', 'reset5h', 'folder', 'sevenDay', 'branch', 'fiveHour', 'ctx'] as const

/** One part of the row that DROPS can take away. */
type Part = (typeof DROPS)[number]

/** Whether a part is still drawn at a level: level n has dropped the first n parts. */
const keeps = (level: number, part: Part): boolean => level <= DROPS.indexOf(part)

/** The fewest columns of plan text worth drawing once only the model is left beside it. */
const MIN_PLAN_COLUMNS = 6

/** The theme color of a usage percent: green below 70, amber below 90, red from there. */
function barColor(percent: number): string {
  if (percent < 70) return 'success'
  if (percent < 90) return 'warning'
  return 'error'
}

/** The filled cells of a usage bar for a percent, clamped to 0..BAR_CELLS. */
function barCells(percent: number): number {
  return Math.min(BAR_CELLS, Math.max(0, Math.floor((percent * BAR_CELLS) / 100)))
}

/** The engine's context reading, as much of it as the row needs (structurally a subset of SessionContextUsage). */
type ContextReading = {
  tokens?: number
  percent?: number
  breakdown?: { percentage: number; totalTokens: number; autoCompactThreshold?: number }
}

/**
 * The context percent the row shows: tokens over the auto-compact threshold, so 100 means auto-compact runs now.
 * Without a usable threshold, the breakdown's percentage (against the compaction window); without a breakdown, the engine's percent; else 0.
 */
export function contextPercent(context: ContextReading): number {
  const b = context.breakdown
  const threshold = b?.autoCompactThreshold
  const tokens = context.tokens ?? b?.totalTokens
  if (b !== undefined && threshold !== undefined && threshold > 0 && tokens !== undefined) return (tokens / threshold) * 100
  if (b !== undefined) return b.percentage
  return context.percent ?? 0
}

/** A time left as `now`, `2m`, `2h36m` or `2d06h`. */
function formatReset(ms: number): string {
  if (ms <= 0) return 'now'
  if (ms < 3_600_000) return `${Math.max(1, Math.floor(ms / 60_000))}m`
  const pad = (n: number): string => String(n).padStart(2, '0')
  if (ms < 86_400_000) {
    const h = Math.floor(ms / 3_600_000)
    const mm = Math.floor((ms % 3_600_000) / 60_000)
    return `${h}h${pad(mm)}m`
  }
  const d = Math.floor(ms / 86_400_000)
  const hh = Math.floor((ms % 86_400_000) / 3_600_000)
  return `${d}d${pad(hh)}h`
}

/** A model id as a short name: `claude-opus-5-5` becomes `Opus 5.5`. */
function prettyModel(id: string): string {
  const parts = id
    .replace(/^claude-/, '')
    .replace(/\[[^\]]*\]$/, '')
    .replace(/-\d{8}$/, '')
    .split('-')
    .filter(p => p !== '')
  const family = parts[0]
  if (family === undefined) return ''
  const name = family.charAt(0).toUpperCase() + family.slice(1)
  return parts.length > 1 ? `${name} ${parts.slice(1).join('.')}` : name
}

/** The plan's status text without its `principia ● ` lead, or undefined when there is nothing to show. */
export function planText(plan: ParsedPlan | null, agents: AgentDot[], now: number): string | undefined {
  return statusLineText(plan, agents, now)?.replace(/^principia ● /, '')
}

/** The phrase naming running background work in the engine's hint, or null; finished groups do not count. */
export function backgroundPill(hint: string): string | null {
  const pill = /\d+ (?:shell|monitor)s?\b(?! commands?)(?:, \d+ (?:shell|monitor)s?\b(?! commands?))*|\d+ background tasks?/
  return hint.match(pill)?.[0] ?? null
}

/** What layoutRow needs: the snapshot, the plan text, the background pill, whether the menu is open, the width and the time. */
type RowInput = {
  snap: StatusSnapshot | null
  plan?: string
  pill?: string
  menuOpen: boolean
  columns: number
  now: number
}

/** The columns a line of segments takes. */
const width = (segs: Segment[]): number => segs.reduce((n, s) => n + s.text.length, 0)

/** One usage figure: label, optional bar, percent and optional reset time. */
function stat(
  label: string,
  percent: number,
  resetsAt: number | undefined,
  withBar: boolean,
  withReset: boolean,
  now: number,
): Segment[] {
  const p = Math.round(percent)
  const c = barColor(p)
  const out: Segment[] = []
  if (withBar) {
    out.push({ text: `${label} `, dim: true })
    const filled = barCells(p)
    if (filled > 0) out.push({ text: '█'.repeat(filled), color: c })
    if (filled < BAR_CELLS) out.push({ text: '░'.repeat(BAR_CELLS - filled), dim: true })
  } else {
    out.push({ text: label, dim: true })
  }
  out.push({ text: ` ${p}%`, color: c })
  if (withReset && resetsAt !== undefined) {
    out.push({ text: ` (resets ${formatReset(resetsAt - now)})`, dim: true })
  }
  return out
}

/** The usage figures a level keeps, joined by separators; empty once the context is dropped too. */
function stats(snap: StatusSnapshot, level: number, now: number): Segment[] {
  const withBar = keeps(level, 'bars')
  const parts: Segment[][] = []
  if (keeps(level, 'ctx')) parts.push(stat('ctx', snap.ctxPercent, undefined, withBar, false, now))
  if (snap.fiveHour && keeps(level, 'fiveHour')) {
    parts.push(stat('5h', snap.fiveHour.percent, snap.fiveHour.resetsAt, withBar, keeps(level, 'reset5h'), now))
  }
  if (snap.sevenDay && keeps(level, 'sevenDay')) {
    parts.push(stat('7d', snap.sevenDay.percent, snap.sevenDay.resetsAt, withBar, keeps(level, 'reset7d'), now))
  }
  return parts.flatMap((part, i) => (i === 0 ? part : [SEP, ...part]))
}

/** The head a level keeps: the model, then the folder and the branch while they are kept. */
function head(snap: StatusSnapshot, level: number): Segment[] {
  const out: Segment[] = [{ text: prettyModel(snap.model), bold: true }]
  if (snap.folder !== '' && keeps(level, 'folder')) out.push(DOT, { text: snap.folder })
  if (snap.branch !== '' && keeps(level, 'branch')) out.push(DOT, { text: snap.branch, color: 'success' })
  return out
}

/**
 * The row's one line, without the pill and the tab the view draws after it. It takes the fullest
 * level that fits beside them, each level dropping one more part (DROPS); when even the model and
 * the plan text do not fit, the plan text is cut, then the model.
 */
export function layoutRow(input: RowInput): Segment[] {
  const { snap, plan, pill, columns, now } = input
  if (!snap) return []
  const budget = columns - MODE_LABEL_COLUMNS - TAB_COLUMNS - (pill ? PILL_LEAD.length + pill.length : 0)
  const planSeg: Segment[] = plan === undefined ? [] : [{ text: plan, color: 'warning' }]

  for (let level = 0; level <= DROPS.length; level++) {
    const groups = [head(snap, level), stats(snap, level, now), planSeg].filter(g => g.length > 0)
    const line = groups.flatMap((g, i) => (i === 0 ? g : [SEP, ...g]))
    if (width(line) <= budget) return line
  }

  const model: Segment = { text: prettyModel(snap.model), bold: true }
  const room = budget - model.text.length - SEP.text.length
  if (plan !== undefined && room >= MIN_PLAN_COLUMNS) return [model, SEP, { text: fit(plan, room), color: 'warning' }]
  return [{ ...model, text: fit(model.text, Math.max(2, budget)) }]
}
