import type {
  AgentDot,
  AgentListEntry,
  AlertKind,
  DotState,
  EndFacts,
  ParsedPlan,
  PlanTask,
  ReportStatus,
  SpawnFacts,
  ToolActivity,
} from '../../types'

/**
 * principia progress pane: the pure state model.
 *
 * - Tracks one dot per subagent: spawn, activity, end and reconciliation with the agent list.
 * - Derives the plan summary, the status line text and the once-only alert toasts.
 * - Formats durations, model names and tool activity for display.
 * - Derives what a pane row shows: the task's latest attempt, its glyph, its bar and why it needs the person.
 *
 * Every function is pure: no I/O, no timers, and inputs are never mutated.
 */

/** Theme color of each dot state. */
export const DOT_COLOR: Record<DotState, string> = {
  pending: 'subtle',
  running: 'warning',
  done: 'success',
  blocked: 'claude',
  failed: 'error',
  killed: 'inactive',
}

/** The glyph of each state; a running row draws spinnerFrame(now) instead. */
export const STATE_GLYPH: Record<DotState, string> = {
  pending: '○',
  running: '◐',
  done: '✓',
  blocked: '⚠',
  failed: '✗',
  killed: '⊘',
}

/** The running glyph's frames, one per second. */
const SPINNER_FRAMES = ['◐', '◓', '◑', '◒'] as const

/** How many recent tool calls a dot keeps. */
const ACTIVITY_LIMIT = 5

/** The model families modelLabel recognises. */
const MODEL_FAMILIES = ['opus', 'sonnet', 'haiku', 'fable']

/** Longest label a toast uses for a dot without a task id. */
const LABEL_LIMIT = 30

/** The task id a description starts with, such as `T3` in `T3: add parser`. */
export function taskIdOf(description: string): string | undefined {
  return description.trim().match(/^T\d+\b/)?.[0]
}

/** The last `STATUS:` line of an executor's final answer. */
export function parseStatusLine(answer: string): ReportStatus | undefined {
  const matches = [...answer.matchAll(/^STATUS:\s*(DONE|BLOCKED|FAILED)\b/gm)]
  return matches.at(-1)?.[1] as ReportStatus | undefined
}

/** The first bullet under a report heading that is not `none`, reading until the next heading. */
function firstBullet(lines: string[], start: number, heading: string): string | undefined {
  const at = lines.findIndex((l, i) => i >= start && l.trimEnd() === heading)
  if (at === -1) return undefined
  for (const line of lines.slice(at + 1)) {
    if (/^[A-Z][A-Z ]*:/.test(line)) break
    const text = line.match(/^\s*-\s+(.*)$/)?.[1]?.trim()
    if (text === undefined || /^["'`]?none\.?["'`]?\.?$/i.test(text)) continue
    return text
  }
  return undefined
}

/** The one-line reason of a report: its first NOTES bullet that is not `none`, else the first DEVIATIONS one. */
function parseReason(answer: string): string | undefined {
  const lines = answer.split(/\r?\n/)
  const last = lines.findLastIndex(l => /^STATUS:\s*(DONE|BLOCKED|FAILED)\b/.test(l))
  const start = last + 1
  return firstBullet(lines, start, 'NOTES:') ?? firstBullet(lines, start, 'DEVIATIONS:')
}

/** Adds a running dot for a spawned agent, or sets the existing dot running again. */
export function addSpawn(agents: AgentDot[], facts: SpawnFacts, now: number): AgentDot[] {
  if (agents.some(a => a.agentId === facts.agentId)) {
    return agents.map(a => (a.agentId === facts.agentId ? { ...a, state: 'running' as const } : a))
  }
  const taskId = taskIdOf(facts.description)
  const dot: AgentDot = {
    ...facts,
    ...(taskId === undefined ? {} : { taskId }),
    state: 'running',
    startedAt: now,
    activity: [],
    alerted: [],
  }
  return [...agents, dot]
}

/** Settles a dot from how its agent ended; an unknown agent changes nothing. */
export function endAgent(agents: AgentDot[], end: EndFacts, now: number): AgentDot[] {
  const status = parseStatusLine(end.answer)
  const reason = status === 'BLOCKED' || status === 'FAILED' ? parseReason(end.answer) : undefined
  let state: AgentDot['state']
  if (end.reason === 'aborted') state = 'killed'
  else if (end.reason === 'error' || end.reason === 'refusal') state = 'failed'
  else if (status === 'BLOCKED') state = 'blocked'
  else if (status === 'FAILED') state = 'failed'
  else state = 'done'

  return agents.map(a => {
    if (a.agentId !== end.agentId) return a
    return {
      ...a,
      state,
      endedAt: now,
      ...(status === undefined ? {} : { statusLine: status }),
      ...(reason === undefined ? {} : { reason }),
      ...(end.model === undefined ? {} : { model: end.model }),
      activity: a.activity.map(t => ({ ...t, isDone: true })),
    }
  })
}

/** Appends a tool call to a dot's activity, keeping the last few. */
export function addActivity(agents: AgentDot[], agentId: string, act: ToolActivity): AgentDot[] {
  return agents.map(a =>
    a.agentId === agentId ? { ...a, activity: [...a.activity, act].slice(-ACTIVITY_LIMIT) } : a,
  )
}

/** Marks one tool call of a dot as finished. */
export function finishActivity(
  agents: AgentDot[],
  agentId: string,
  toolUseId: string,
  isError: boolean,
): AgentDot[] {
  return agents.map(a => {
    if (a.agentId !== agentId) return a
    return {
      ...a,
      activity: a.activity.map(t => (t.toolUseId === toolUseId ? { ...t, isDone: true, isError } : t)),
    }
  })
}

/** Settles running dots the agent list says have ended, and adds dots for live agents not seen yet. */
export function reconcile(agents: AgentDot[], list: AgentListEntry[], now: number): AgentDot[] {
  const settled = agents.map(a => {
    if (a.state !== 'running') return a
    const entry = list.find(e => e.id === a.agentId)
    if (!entry) return a
    if (entry.status === 'completed') return { ...a, state: 'done' as const, endedAt: now }
    if (entry.status === 'failed') return { ...a, state: 'failed' as const, endedAt: now }
    if (entry.status === 'killed') return { ...a, state: 'killed' as const, endedAt: now }
    return a
  })

  const added: AgentDot[] = []
  for (const entry of list) {
    if (agents.some(a => a.agentId === entry.id)) continue
    if (entry.status !== 'pending' && entry.status !== 'running' && entry.status !== 'waiting') continue
    const taskId = taskIdOf(entry.description)
    added.push({
      agentId: entry.id,
      ...(taskId === undefined ? {} : { taskId }),
      description: entry.description,
      agentType: entry.type,
      model: '',
      state: 'running',
      startedAt: now,
      activity: [],
      alerted: [],
    })
  }
  return [...settled, ...added]
}

/** The state of a task: that of its most recently started dot, `pending` with none. */
function taskState(agents: AgentDot[], taskId: string): DotState {
  let latest: AgentDot | undefined
  for (const a of agents) {
    if (a.taskId !== taskId) continue
    if (!latest || a.startedAt >= latest.startedAt) latest = a
  }
  return latest?.state ?? 'pending'
}

/** The wave label the plan gives tasks no wave schedules. */
const UNSCHEDULED_WAVE = 'unscheduled'

/** The index of the furthest scheduled wave with an attempt, -1 when none; the unscheduled wave never counts. */
function furthestStarted(plan: ParsedPlan, agents: AgentDot[]): number {
  let furthest = -1
  plan.waves.forEach((w, i) => {
    if (w.label === UNSCHEDULED_WAVE) return
    if (w.taskIds.some(id => agents.some(a => a.taskId === id))) furthest = i
  })
  return furthest
}

/**
 * The plan tasks with no attempt that count as done: the orchestrator did them itself.
 * Waves are gated, so a task before the furthest wave that has an attempt passed its gate;
 * a plan with status `done` is finished. The unscheduled wave is inferred only by the status.
 */
export function inferredDone(plan: ParsedPlan, agents: AgentDot[]): Set<string> {
  const out = new Set<string>()
  const attempted = new Set(agents.flatMap(a => (a.taskId === undefined ? [] : [a.taskId])))
  const furthest = furthestStarted(plan, agents)
  const finished = plan.status === 'done'
  plan.waves.forEach((w, i) => {
    const earlier = w.label !== UNSCHEDULED_WAVE && i < furthest
    if (!earlier && !finished) return
    for (const id of w.taskIds) if (!attempted.has(id)) out.add(id)
  })
  if (finished) for (const t of plan.tasks) if (!attempted.has(t.id)) out.add(t.id)
  return out
}

/** The state of a plan task: `done` when inferred from the plan, else that of its latest dot. */
function planTaskState(
  plan: ParsedPlan,
  agents: AgentDot[],
  id: string,
  inferred: Set<string> = inferredDone(plan, agents),
): DotState {
  return inferred.has(id) ? 'done' : taskState(agents, id)
}

/** The running glyph's frame at a moment, one step per second. */
export function spinnerFrame(now: number): string {
  return SPINNER_FRAMES[Math.floor(now / 1000) % 4] as string
}

/** A progress bar of `cells` cells, split into its filled and empty parts. */
export function bar(done: number, total: number, cells: number): { filled: string; empty: string } {
  const n = total <= 0 ? 0 : Math.min(cells, Math.floor((done * cells) / total))
  return { filled: '▰'.repeat(n), empty: '▱'.repeat(cells - n) }
}

/** What one pane row shows: a task, or an agent outside the plan. */
export type TaskRow = {
  id: string
  title: string
  state: DotState
  attempts: number
  model: string
  latest?: AgentDot
  earlier: AgentDot[]
  elapsedMs?: number
  activity?: ToolActivity
  reason?: string
}

/** The row of a dot as the latest attempt: its model, elapsed time, activity and reason. */
function attemptFields(
  latest: AgentDot,
  fallbackModel: string,
  now: number,
): Pick<TaskRow, 'state' | 'model' | 'latest' | 'elapsedMs' | 'activity' | 'reason'> {
  const activity = latest.state === 'running' ? latest.activity.at(-1) : undefined
  const reason = latest.state === 'blocked' || latest.state === 'failed' ? latest.reason : undefined
  return {
    state: latest.state,
    model: modelLabel(latest.model) || modelLabel(fallbackModel),
    latest,
    elapsedMs: (latest.endedAt ?? now) - latest.startedAt,
    ...(activity === undefined ? {} : { activity }),
    ...(reason === undefined ? {} : { reason }),
  }
}

/** The row of a plan task: its latest attempt folded with the earlier ones; `inline` marks a task done without one. */
export function taskRow(task: PlanTask, agents: AgentDot[], now: number, inline = false): TaskRow {
  const attempts = agents.filter(a => a.taskId === task.id)
  let latest: AgentDot | undefined
  for (const a of attempts) {
    if (!latest || a.startedAt >= latest.startedAt) latest = a
  }
  if (!latest) {
    return {
      id: task.id,
      title: task.title,
      state: inline ? 'done' : 'pending',
      attempts: 0,
      model: inline ? 'inline' : modelLabel(task.model ?? ''),
      earlier: [],
    }
  }
  return {
    id: task.id,
    title: task.title,
    attempts: attempts.length,
    earlier: attempts.filter(a => a !== latest),
    ...attemptFields(latest, task.model ?? '', now),
  }
}

/**
 * What the progress pane shows about the plan as a whole.
 *
 * `waveIndex` is 1-based: `waveCount` when every task is done, else the wave of the first open
 * task or of the furthest started one, whichever is later, so it never names a wave earlier than
 * one that is running. `waveLabel` is that wave's label in the plan, which need not be its place
 * (`0`, `2b`, `later`). `tasksDone` counts tasks inferred done from the plan as well.
 */
type ProgressSummary = {
  waveIndex: number
  waveCount: number
  waveLabel: string
  tasksDone: number
  tasksTotal: number
  running: number
  waves: { label: string; durationMs: number }[]
  totalDurationMs: number
}

/** Wall-clock span of a set of dots. */
function totalsOf(dots: AgentDot[], now: number): { durationMs: number } {
  if (dots.length === 0) return { durationMs: 0 }
  const start = Math.min(...dots.map(a => a.startedAt))
  const end = Math.max(...dots.map(a => a.endedAt ?? now))
  return { durationMs: end - start }
}

/** Counts and durations of the plan, per wave and in total. */
export function summarize(plan: ParsedPlan | null, agents: AgentDot[], now: number): ProgressSummary {
  const running = agents.filter(a => a.state === 'running').length
  if (!plan) {
    const all = totalsOf(agents, now)
    return {
      waveIndex: 0,
      waveCount: 0,
      waveLabel: '',
      tasksDone: 0,
      tasksTotal: 0,
      running,
      waves: [],
      totalDurationMs: all.durationMs,
    }
  }

  const inferred = inferredDone(plan, agents)
  const isDone = (id: string): boolean => planTaskState(plan, agents, id, inferred) === 'done'
  const firstOpen = plan.waves.findIndex(w => w.taskIds.some(id => !isDone(id)))
  const planIds = new Set(plan.tasks.map(t => t.id))
  const all = totalsOf(
    agents.filter(a => a.taskId !== undefined && planIds.has(a.taskId)),
    now,
  )
  const current = firstOpen === -1 ? plan.waves.length - 1 : Math.max(firstOpen, furthestStarted(plan, agents))

  return {
    waveIndex: current + 1,
    waveCount: plan.waves.length,
    waveLabel: plan.waves[current]?.label ?? '',
    tasksDone: plan.tasks.filter(t => isDone(t.id)).length,
    tasksTotal: plan.tasks.length,
    running,
    waves: plan.waves.map(w => {
      const ids = new Set(w.taskIds)
      const t = totalsOf(
        agents.filter(a => a.taskId !== undefined && ids.has(a.taskId)),
        now,
      )
      return { label: w.label, durationMs: t.durationMs }
    }),
    totalDurationMs: all.durationMs,
  }
}

/**
 * Which wave the plan is on, as the pane's header and the status line say it: `wave 2/3` when the
 * wave's label is its place in the table, else the label its block shows, then its place:
 * `wave 2b (3/4)`, `unscheduled (2/2)`.
 */
export function waveText(s: ProgressSummary): string {
  const place = `${s.waveIndex}/${s.waveCount}`
  if (s.waveLabel === String(s.waveIndex)) return `wave ${place}`
  const name = s.waveLabel === UNSCHEDULED_WAVE ? UNSCHEDULED_WAVE : `wave ${s.waveLabel}`
  return `${name} (${place})`
}

/** The one-line status text, or undefined when there is nothing to show. */
export function statusLineText(plan: ParsedPlan | null, agents: AgentDot[], now: number): string | undefined {
  const s = summarize(plan, agents, now)
  if (plan && agents.some(a => a.taskId !== undefined && plan.tasks.some(t => t.id === a.taskId))) {
    if (s.tasksDone === s.tasksTotal) return `principia ● plan done · ${s.tasksDone}/${s.tasksTotal}`
    return `principia ● ${waveText(s)} · ${s.tasksDone}/${s.tasksTotal} done · ${s.running} running`
  }
  if (s.running > 0) return `principia ● ${s.running} running`
  return undefined
}

/** Toasts for alerts not raised yet, and the dots with those alerts recorded. */
export function alertsFor(
  agents: AgentDot[],
  now: number,
  slowMs: number | null,
): { toasts: string[]; agents: AgentDot[] } {
  const toasts: string[] = []
  const next = agents.map((a, i) => {
    const label = a.taskId ?? a.description.slice(0, LABEL_LIMIT)
    const raised: AlertKind[] = []
    const raise = (kind: AlertKind, text: string): void => {
      if (a.alerted.includes(kind)) return
      raised.push(kind)
      toasts.push(`principia: ${label} ${text}`)
    }

    if (a.state === 'blocked') raise('blocked', 'BLOCKED')
    if (a.state === 'failed') raise('failed', 'FAILED')
    if (a.state === 'killed') raise('killed', 'killed')
    if (a.state === 'running' && slowMs !== null && now - a.startedAt >= slowMs) {
      raise('slow', `running for ${Math.floor((now - a.startedAt) / 60000)} min`)
    }
    if (
      modelLabel(a.model) === 'opus' &&
      a.taskId !== undefined &&
      agents.slice(0, i).some(b => b.taskId === a.taskId)
    ) {
      raise('opus-retry', 'retried on Opus')
    }

    return raised.length === 0 ? a : { ...a, alerted: [...a.alerted, ...raised] }
  })
  return { toasts, agents: next }
}

/** A duration as `42s`, `1m05s` or `1h03m`. */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  if (total < 60) return `${total}s`
  const minutes = Math.floor(total / 60)
  if (minutes < 60) return `${minutes}m${String(total % 60).padStart(2, '0')}s`
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`
}

/** The model family inside a model id, or the input unchanged when none is found. */
export function modelLabel(model: string): string {
  const lower = model.toLowerCase()
  return MODEL_FAMILIES.find(f => lower.includes(f)) ?? model
}

/** A short description of what a tool call touches. */
export function activitySummary(tool: string, input: Record<string, unknown>): string {
  const text = (key: string): string => {
    const value = input[key]
    return typeof value === 'string' ? value : ''
  }
  if (tool === 'Bash') return text('command').slice(0, 40)
  if (tool === 'Read' || tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
    return text('file_path').split('/').pop() ?? ''
  }
  if (tool === 'Grep' || tool === 'Glob') return text('pattern')
  return ''
}
