import type { AgentDot, ParsedPlan } from '../../types'
import { fit } from './layout'
import type { Segment } from './layout'
import { DOT_COLOR, STATE_GLYPH, formatDuration, inferredDone, modelLabel, spinnerFrame, summarize, taskRow, waveText } from './model'
import type { TaskRow } from './model'

/**
 * principia plan band: the pure layout of the lines above the prompt.
 *
 * - bandVisible says when the band shows: an approved plan with a running task agent.
 * - bandList is every task as a line, in order: alerts (most urgent marker first), running, waiting in the
 *   current wave, other waiting, done. A running task with an unfinished tool call, or a failed or blocked
 *   task with a reason, is followed by a dim `└` sub-line.
 * - layoutBand is a header plus a window of BAND_WINDOW list lines from the scroll offset; the header shows the range
 *   when the list is longer than the window.
 * - A task line with an agent presses `agent:<agentId>` (its latest attempt); a task without one and a sub-line press nothing.
 * - A row drops its model, then its time, then cuts its title, and never drops the glyph, the task ID or the alert.
 * - alertKeys and snapOffset let a new alert snap the window back to the top.
 *
 * Every function is pure: no `$`, no timers, and inputs are never mutated.
 */

/** What the band needs to lay itself out. */
export type BandInput = {
  plan: ParsedPlan
  agents: AgentDot[]
  now: number
  slowMs: number | null
  columns: number
  offset: number
}

/** One band line: `band-header`, `band-task-<id>` or `band-sub-<id>`; `press` is `agent:<agentId>` on a task line with an agent. */
export type BandLine = { key: string; segments: Segment[]; press?: string }

/** True when the band shows: an approved plan (status `approved`) with at least one agent whose taskId is one of the plan's tasks. */
export function bandVisible(plan: ParsedPlan | null, agents: AgentDot[]): boolean {
  return (
    plan !== null &&
    plan.status === 'approved' &&
    agents.some(a => a.taskId !== undefined && plan.tasks.some(t => t.id === a.taskId))
  )
}

/** A task row with the marker it ends with, when it is an alert row. */
type BandRow = { row: TaskRow; marker?: { text: string; color: string } }

/** The alert marker of a row, first that applies: failed, blocked, killed, slow, then respawned on opus. */
function markerOf(row: TaskRow, now: number, slowMs: number | null): BandRow['marker'] {
  if (row.state === 'failed') return { text: '✗ FAILED', color: 'error' }
  if (row.state === 'blocked') return { text: '⚠ BLOCKED', color: 'warning' }
  if (row.state === 'killed') return { text: '⊘ killed', color: 'error' }
  if (row.state === 'running' && slowMs !== null && row.latest !== undefined && now - row.latest.startedAt >= slowMs) {
    return { text: '⚠ slow', color: 'warning' }
  }
  if (row.attempts > 1 && modelLabel(row.model) === 'opus') return { text: '↻ opus', color: 'warning' }
  return undefined
}

/** One task line, fitted to `columns`: it drops the model, then the time, then cuts the title. */
function taskLine(b: BandRow, now: number, columns: number): BandLine {
  const { row, marker } = b
  const glyph = row.state === 'running' ? spinnerFrame(now) : row.state === 'pending' ? '·' : STATE_GLYPH[row.state]
  const markerText = marker ? ` ${marker.text}` : ''
  const model = row.state === 'pending' || row.model === '' ? '' : ` ${row.model}`
  const time = row.state === 'pending' || row.elapsedMs === undefined ? '' : ` ${formatDuration(row.elapsedMs)}`
  const head = `${glyph} ${row.id}`
  const length = (title: string, extra: string): number =>
    head.length + (title === '' ? 0 : 1 + title.length) + extra.length + markerText.length
  let extra = model + time
  if (length(row.title, extra) > columns) extra = time
  if (length(row.title, extra) > columns) extra = ''
  let title = row.title
  if (length(title, extra) > columns) {
    const room = columns - head.length - 1 - markerText.length
    title = room <= 0 ? '' : room === 1 ? '…' : fit(title, room)
  }
  const segments: Segment[] = [
    { text: glyph, color: DOT_COLOR[row.state] },
    { text: title === '' ? ` ${row.id}` : ` ${row.id} ${title}` },
  ]
  if (extra !== '') segments.push({ text: extra, dim: true })
  if (marker) segments.push({ text: markerText, color: marker.color })
  return {
    key: `band-task-${row.id}`,
    segments,
    ...(row.latest ? { press: `agent:${row.latest.agentId}` } : {}),
  }
}

/** The alert markers from most to least urgent, the order of markerOf: the alert group sorts by it. */
const MARKER_ORDER = ['✗ FAILED', '⚠ BLOCKED', '⊘ killed', '⚠ slow', '↻ opus']

/** List lines shown below the header. */
const BAND_WINDOW = 7

/** The band's rows, one per plan task, each with its alert marker when it has one. */
function bandRows(input: BandInput): BandRow[] {
  const { plan, agents, now, slowMs } = input
  const inferred = inferredDone(plan, agents)
  return plan.tasks.map(task => {
    const row = taskRow(task, agents, now, inferred.has(task.id))
    const marker = markerOf(row, now, slowMs)
    return marker ? { row, marker } : { row }
  })
}

/** The rows in band order: alerts (most urgent marker first), running, waiting this wave, other waiting, done; plan order inside a group. */
function orderedRows(input: BandInput): BandRow[] {
  const { plan, agents, now } = input
  const rows = bandRows(input)
  const currentWave = new Set(plan.waves[summarize(plan, agents, now).waveIndex - 1]?.taskIds ?? [])
  const rank = (b: BandRow): number => MARKER_ORDER.indexOf(b.marker?.text ?? '')
  const alerts = rows.filter(b => b.marker).sort((x, y) => rank(x) - rank(y))
  const unmarked = rows.filter(b => !b.marker)
  const running = unmarked.filter(b => b.row.state === 'running')
  const waiting = unmarked.filter(b => b.row.state === 'pending')
  const rest = unmarked.filter(b => b.row.state !== 'running' && b.row.state !== 'pending')
  return [
    ...alerts,
    ...running,
    ...waiting.filter(b => currentWave.has(b.row.id)),
    ...waiting.filter(b => !currentWave.has(b.row.id)),
    ...rest,
  ]
}

/** The sub-line of a row: its unfinished tool call, else its failure or blocked reason, else none. */
function subLine(row: TaskRow, columns: number): BandLine | undefined {
  const act = row.activity
  const text = act && !act.isDone ? `${act.tool}${act.summary ? ` ${act.summary}` : ''}` : row.reason
  if (!text) return undefined
  return { key: `band-sub-${row.id}`, segments: [{ text: fit(`    └ ${text}`, columns), dim: true }] }
}

/** Every list line in band order: alerts, running, waiting this wave, other waiting, done; a task line may be followed by its sub-line. Keys: band-task-<id>, band-sub-<id>. A task line with an agent has press 'agent:<agentId of its latest attempt>'. */
export function bandList(input: BandInput): BandLine[] {
  return orderedRows(input).flatMap(b => {
    const sub = subLine(b.row, input.columns)
    return sub ? [taskLine(b, input.now, input.columns), sub] : [taskLine(b, input.now, input.columns)]
  })
}

/** The offset kept within [0, max(0, length - BAND_WINDOW)]. */
export function clampOffset(offset: number, length: number): number {
  return Math.min(Math.max(0, offset), Math.max(0, length - BAND_WINDOW))
}

/** The band's lines: the header, then a window of BAND_WINDOW list lines from the offset. */
export function layoutBand(input: BandInput): BandLine[] {
  const { plan, agents, now, columns } = input
  const s = summarize(plan, agents, now)
  const list = bandList(input)
  const o = clampOffset(input.offset, list.length)
  const range = list.length > BAND_WINDOW ? ` · ↕ ${o + 1}–${Math.min(o + BAND_WINDOW, list.length)}/${list.length}` : ''
  const header: BandLine = {
    key: 'band-header',
    segments: [
      {
        text: fit(`principia · ${waveText(s)} · ${s.tasksDone}/${s.tasksTotal} done · ${s.running} running${range}`, columns),
        bold: true,
      },
    ],
  }
  return [header, ...list.slice(o, o + BAND_WINDOW)]
}

/** One key per alert row, '<taskId>:<marker text>', in band order. */
export function alertKeys(input: BandInput): string[] {
  return orderedRows(input).flatMap(b => (b.marker ? [`${b.row.id}:${b.marker.text}`] : []))
}

/** 0 when next holds a key prev lacks, else offset. */
export function snapOffset(prev: string[], next: string[], offset: number): number {
  return next.some(k => !prev.includes(k)) ? 0 : offset
}