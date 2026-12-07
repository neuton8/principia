import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, Register } from 'claude-code'

import { SHAPES } from '../shapes'
import type { AgentListEntry, ParsedPlan } from '../../types'
import {
  activitySummary,
  addActivity,
  addSpawn,
  alertsFor,
  endAgent,
  finishActivity,
  reconcile,
  statusLineText,
  taskIdOf,
} from './model'
import { alertKeys, bandList, bandVisible, clampOffset, layoutBand, snapOffset } from './band'
import { renderBand } from './band-view'
import { parsePlan } from './plan'
import { projectRoot } from '../root'

/**
 * principia plan progress: the state and the hooks that keep it, and the plan band above the prompt.
 *
 * - Keeps the active plan, one dot per subagent, the time, the plan the person hid the band for,
 *   the band's scroll offset and the alert keys last seen.
 * - session.start / classic.SessionStart: registers /momentum, finds the newest approved plan,
 *   starts the 1 s tick and closes a leftover pane of an older version; /clear forgets the dots and
 *   the scroll offset and keeps the plan.
 * - agent.spawn / tool.call / turn.complete: add, update and settle dots; a plan approved in plan
 *   mode or written to docs/changes/<slug&gt;/plan.md becomes the active plan; a write of the active
 *   plan's own file with status: done replaces it too, a done write to any other plan is ignored.
 *   The active plan's file is also re-read from disk at the end of each main-session turn, so a
 *   status changed to approved or done by any means (sed, an editor, a script) is applied.
 * - refresh: a new alert row snaps the band's window back to the top.
 * - command.run /momentum: a switch that hides the band for the active plan, or shows it again.
 * - ui.render AbovePrompt: while an approved plan has a task agent, draws the plan band (see band.ts,
 *   band-view.tsx) unless a survey holds the band or /momentum hid it; a row press opens that
 *   agent's transcript.
 * - ui.scroll AbovePrompt: scrolls the band's window over the plan's task list, in step with the band.
 * - ui.render AgentRow: in the terminal, while the band shows, hides the engine's own row under the prompt
 *   for each agent of a plan task, so the band is the only place it is listed; other agents keep their rows.
 * - progressPanel 'off' registers nothing.
 */

// Change a tag when its value's fields change: it declines what an earlier version stored.
// A key another module declares too takes its tag from SHAPES, so the modules never disagree.
const plan = atom({ plugin: 'principia', key: 'plan' } as const, null, { shape: SHAPES.plan })
const agents = atom({ plugin: 'principia', key: 'agents' } as const, [], { shape: SHAPES.agents })
const now = atom({ plugin: 'principia', key: 'now' } as const, 0, { shape: SHAPES.now })
const bandHidden = atom({ plugin: 'principia', key: 'bandHidden' } as const, null, { shape: SHAPES.bandHidden })
const bandOffset = atom({ plugin: 'principia', key: 'bandOffset' } as const, 0, { shape: 'band-offset-1' })
const bandAlerts = atom({ plugin: 'principia', key: 'bandAlerts' } as const, [], { shape: 'band-alerts-1' })

const COMMAND = 'momentum'

/** The slow-agent toast threshold when the setting is left out. */
const DEFAULT_SLOW_MS = 600_000

/** Every Nth tick asks the engine for its agent list. */
const RECONCILE_EVERY = 5

/** A plan file the model writes: docs/changes/<slug>/plan.md. */
const PLAN_FILE = /\/docs\/changes\/[^/]+\/plan\.md$/

type Dollar = EngineInterface

/** A band row press: opens the pressed task's agent transcript; any other press does nothing. */
async function onPress($: Dollar, press: string): Promise<void> {
  if (press.startsWith('agent:')) await $.ui.view({ agentId: press.slice('agent:'.length) })
}

/** The newest approved plan under docs/changes, or null when there is none. */
async function findNewestApprovedPlan($: Dollar, cwd: string): Promise<ParsedPlan | null> {
  let entries
  try {
    entries = await $.fs.list(`${cwd}/docs/changes`)
  } catch {
    return null
  }

  let newest: { plan: ParsedPlan; mtimeMs: number } | null = null
  for (const entry of entries) {
    if (entry.kind !== 'dir' || entry.name === 'archive') continue
    const path = `${cwd}/docs/changes/${entry.name}/plan.md`
    try {
      const parsed = parsePlan(await $.fs.read(path), path)
      if (parsed?.status !== 'approved') continue
      const { mtimeMs } = await $.fs.stat(path)
      if (!newest || mtimeMs > newest.mtimeMs) newest = { plan: parsed, mtimeMs }
    } catch {
      continue
    }
  }
  return newest?.plan ?? null
}

/** What the hooks share beyond the state values: the slow-agent threshold, the last status text set, the tick count, the cwd and whether the status row owns the status text. */
type Ctx = { slowMs: number | null; lastStatus: string | undefined; ticks: number; cwd: string; ownsRow: boolean }

/** Sets the status line when its text changed, then raises the alerts not raised yet. */
async function refresh($: Dollar, ctx: Ctx): Promise<void> {
  const time = await $.clock.now()
  const dots = await read($, agents)

  const active = await read($, plan)
  const text = statusLineText(active, dots, time)
  if (text !== ctx.lastStatus) {
    ctx.lastStatus = text
    // the status row (hooks/statusline) shows the plan while statusLine is on
    if (!ctx.ownsRow) $.ui.status(text)
  }

  // A new alert row snaps the band's window back to the top.
  if (active) {
    const keys = alertKeys({ plan: active, agents: dots, now: time, slowMs: ctx.slowMs, columns: 80, offset: 0 })
    const stored = await read($, bandAlerts)
    const offset = await read($, bandOffset)
    if (snapOffset(stored, keys, offset) !== offset) await update($, bandOffset, () => 0)
    if (keys.length !== stored.length || keys.some((k, i) => k !== stored[i])) await update($, bandAlerts, () => keys)
  }

  // A cheap check first: most refreshes raise nothing, and update always writes.
  if (alertsFor(dots, time, ctx.slowMs).toasts.length === 0) return
  // Raised inside the update: it retries on a concurrent write, so a dot changed meanwhile is kept and no alert fires twice.
  let toasts: string[] = []
  await update($, agents, current => {
    const alerts = alertsFor(current, time, ctx.slowMs)
    toasts = alerts.toasts
    return alerts.agents
  })
  for (const toast of toasts) $.ui.toast(toast)
}

/** Re-reads the active plan's file: a status changed on disk to approved or done replaces the plan; a file gone or unreadable keeps it. */
async function syncPlanFromDisk($: Dollar, ctx: Ctx): Promise<void> {
  const active = await read($, plan)
  if (!active) return
  let onDisk: ParsedPlan | null
  try {
    onDisk = parsePlan(await $.fs.read(active.path), active.path)
  } catch {
    return // moved to archive/, deleted or unreadable: keep the last state
  }
  if (!onDisk || onDisk.status === active.status) return
  if (onDisk.status !== 'approved' && onDisk.status !== 'done') return
  const fresh = onDisk
  // Another hook may have replaced the plan meanwhile: only the same file is replaced.
  await update($, plan, old => (old?.path === fresh.path ? fresh : old))
  await refresh($, ctx)
}

/** One second of the clock: advances the time, now and then reconciles with the engine's agent list. */
async function tick($: Dollar, ctx: Ctx): Promise<void> {
  try {
    ctx.ticks += 1
    if ((await read($, agents)).some(a => a.state === 'running')) {
      const time = await $.clock.now()
      await update($, now, () => time)
    }
    if (ctx.ticks % RECONCILE_EVERY === 0) {
      const list: AgentListEntry[] = (await $.agent.list()).map(a => ({
        id: a.id,
        description: a.description,
        type: a.type,
        status: a.status,
      }))
      const time = await $.clock.now()
      await update($, agents, dots => reconcile(dots, list, time))
    }
    await refresh($, ctx)
  } catch {
    // A failed tick must not stop the timer.
  }
}

export function registerProgress(on: On, options: Parameters<Register>[1]): void {
  if (options.progressPanel === 'off') return

  const slowSetting = String(options.slowAgentMinutes)
  const slowMs =
    slowSetting === 'off'
      ? null
      : ['5', '10', '20'].includes(slowSetting)
        ? Number(slowSetting) * 60_000
        : DEFAULT_SLOW_MS
  const ownsRow = options.statusLine !== 'off'
  const ctx: Ctx = { slowMs, lastStatus: undefined, ticks: 0, cwd: '', ownsRow }

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: COMMAND, description: "Show or hide principia's plan band" })
    ctx.cwd = (await projectRoot($, e.cwd)) ?? e.cwd
    if ((await read($, plan)) === null) {
      const found = await findNewestApprovedPlan($, ctx.cwd)
      await update($, plan, () => found)
    }
    $.clock.every(1000, () => void tick($, ctx))

    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks the session from starting

  on('classic.SessionStart', async ($, e, next) => {
    const ran = await next(e)
    // /clear starts a new session with no session.start: the dots belong to the old one, the plan stays.
    if (e.source === 'clear') {
      await update($, agents, () => [])
      await update($, bandOffset, () => 0)
    }
    return ran
  }).catch(($, e, next) => next(e)) // a failure here never blocks the session from starting

  on('command.run', { command: COMMAND }, async $ => {
    if ((await read($, plan)) === null && ctx.cwd) {
      const found = await findNewestApprovedPlan($, ctx.cwd)
      await update($, plan, () => found)
    }

    const active = await read($, plan)
    if (!active) return { text: 'No active plan.' }
    if ((await read($, bandHidden)) === active.path) {
      await update($, bandHidden, () => null)
      return { text: 'Plan band shown.' }
    }
    await update($, bandHidden, () => active.path)
    return { text: 'Plan band hidden.' }
  }).catch(() => ({ text: 'principia: the plan band switch failed.' })) // nothing sits beneath this command

  // The matcher matches every type: register.tsx's own agent.spawn hook has none, and a repeat without one throws.
  on('agent.spawn', { subagentType: /.*/ }, async ($, e, next) => {
    const r = await next(e)
    if (r.deny !== undefined || !r.agentId) return r

    const time = await $.clock.now()
    const facts = {
      agentId: r.agentId,
      description: e.description,
      agentType: e.subagentType,
      model: r.model ?? e.model ?? '',
    }
    await update($, agents, dots => addSpawn(dots, facts, time))

    await refresh($, ctx)

    return r
  }).catch(($, e, next) => next(e)) // a failure here never blocks a spawn

  on('tool.call', async ($, e, next) => {
    const input: Record<string, unknown> = { ...e }
    const dot = e.agentId ? (await read($, agents)).find(a => a.agentId === e.agentId) : undefined

    if (e.agentId && dot) {
      await update($, agents, dots =>
        addActivity(dots, dot.agentId, {
          toolUseId: e.tool_use_id,
          tool: e.tool,
          summary: activitySummary(e.tool, input),
          isDone: false,
          isError: false,
        }),
      )
    }

    const ran = await next(e)

    if (dot) {
      await update($, agents, dots => finishActivity(dots, dot.agentId, e.tool_use_id, ran.isError === true))
      return ran
    }
    if (e.agentId || ran.deny !== undefined || ran.isError) return ran

    let parsed: ParsedPlan | null = null
    if (e.tool === 'ExitPlanMode') {
      const result = ran.result as { plan?: string | null; filePath?: string; awaitingLeaderApproval?: boolean } | undefined
      if (result?.awaitingLeaderApproval || typeof result?.plan !== 'string') return ran
      parsed = parsePlan(result.plan, result.filePath ?? 'plan-mode')
    } else if (e.tool === 'Write' || e.tool === 'Edit') {
      const path = input.file_path
      if (typeof path !== 'string' || !PLAN_FILE.test(path)) return ran
      const text = e.tool === 'Write' ? input.content : await $.fs.read(path)
      const written = typeof text === 'string' ? parsePlan(text, path) : null
      // A done write counts only for the active plan's own file; a done write to another plan is ignored.
      const accepted =
        written?.status === 'approved' || (written?.status === 'done' && (await read($, plan))?.path === path)
      parsed = accepted ? written : null
    }

    if (parsed) {
      const fresh = parsed
      await update($, plan, () => fresh)
      await refresh($, ctx)
    }
    return ran
  }).catch(($, e, next) => next(e)) // a failure here never blocks a tool call

  on('turn.complete', async ($, e, next) => {
    if (e.agentId) {
      const id = e.agentId
      const time = await $.clock.now()
      const usage = e.usage
      await update($, agents, dots =>
        endAgent(
          dots,
          {
            agentId: id,
            reason: e.reason,
            answer: e.answer,
            ...(usage ? { model: usage.model } : {}),
          },
          time,
        ),
      )
      await refresh($, ctx)
    } else await syncPlanFromDisk($, ctx)

    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks a turn from ending

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const active = await read($, plan)
    const dots = await read($, agents)
    if (!active || !bandVisible(active, dots) || (await read($, bandHidden)) === active.path) return next(e)
    // Reading the values here is what draws the band again when one changes; a press or a scroll writes, never this hook.
    const lines = layoutBand({
      plan: active,
      agents: dots,
      now: Math.max(await read($, now), await $.clock.now()),
      slowMs: ctx.slowMs,
      columns: e.props.bodyColumns,
      offset: await read($, bandOffset),
    })
    return renderBand($, e, lines, press => onPress($, press))
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's own band

  on('ui.scroll', { component: 'AbovePrompt' }, async ($, e, next) => {
    const active = await read($, plan)
    const dots = await read($, agents)
    if (!active || !bandVisible(active, dots) || (await read($, bandHidden)) === active.path) return next(e)
    const { length } = bandList({
      plan: active,
      agents: dots,
      now: Math.max(await read($, now), await $.clock.now()),
      slowMs: ctx.slowMs,
      columns: 80,
      offset: 0,
    })
    await update($, bandOffset, o => clampOffset(clampOffset(o, length) + e.by, length))
    $.ui.invalidate('ui.render')
    return {}
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's own scroll

  // The engine's agent list under the prompt repeats the band's task rows: hide those, keep the rest.
  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    if (e.surface !== 'terminal') return next(e)
    const active = await read($, plan)
    const dots = await read($, agents)
    if (!active || !bandVisible(active, dots) || (await read($, bandHidden)) === active.path) return next(e)
    const taskId = dots.find(a => a.agentId === e.props.id)?.taskId ?? taskIdOf(e.props.description)
    if (taskId === undefined || !active.tasks.some(t => t.id === taskId)) return next(e)
    return next({ ...e, props: { ...e.props, isHidden: true } })
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's own row
}
