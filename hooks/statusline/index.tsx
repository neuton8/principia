import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, Register } from 'claude-code'

import { SHAPES } from '../shapes'
import { toggleMenu } from '../menu/open'
import { bandVisible } from '../progress/band'
import { backgroundPill, layoutRow, planText, TAB_CLOSED, TAB_OPEN } from './model'
import { refreshStatus } from './refresh'
import { renderRow } from './view'

/**
 * principia status row: the hooks that keep it and draw it in the engine's PromptHint slot.
 *
 * - session.start (interactive): reads the first figures, then refreshes the countdown clock every 15 s.
 * - turn.step: after each main-loop response, records its effort and refreshes the figures.
 * - classic.UserPromptSubmit / classic.PostToolUse: record the live permission mode.
 * - ui.render PromptHint: draws the row, the menu tab and the background-work pill; it never calls next,
 *   so the slot is principia's, and it only reads state.
 * - The plan text is left out of the row while the plan band shows.
 * - statusLine 'off' registers nothing, so the engine draws its own line.
 */

// Declared here, not imported: the engine's scan accepts only a $.state reference written in this file.
// A key another module declares too takes its tag from SHAPES, so the modules never disagree.
const status = atom({ plugin: 'principia', key: 'status' } as const, null, { shape: 'status-1' })
const clock = atom({ plugin: 'principia', key: 'clock' } as const, 0, { shape: 'clock-1' })
const mode = atom({ plugin: 'principia', key: 'mode' } as const, null, { shape: SHAPES.mode })
const effort = atom({ plugin: 'principia', key: 'effort' } as const, null, { shape: SHAPES.effort })
const plan = atom({ plugin: 'principia', key: 'plan' } as const, null, { shape: SHAPES.plan })
const agents = atom({ plugin: 'principia', key: 'agents' } as const, [], { shape: SHAPES.agents })
const bandHidden = atom({ plugin: 'principia', key: 'bandHidden' } as const, null, { shape: SHAPES.bandHidden })
const now = atom({ plugin: 'principia', key: 'now' } as const, 0, { shape: SHAPES.now })
const menuOpen = atom({ plugin: 'principia', key: 'menuOpen' } as const, false, { shape: SHAPES.menuOpen })

/** How often the countdown clock moves, in ms: the row shows minutes. */
const CLOCK_MS = 15_000

/** The row's width when the engine gives no viewport. */
const DEFAULT_COLUMNS = 120

/** Writes the time into the clock; a failed tick must not stop the timer. */
async function tickClock($: EngineInterface): Promise<void> {
  try {
    const time = await $.clock.now()
    await update($, clock, () => time)
  } catch {
    // The row keeps its last time.
  }
}

export function registerStatusLine(on: On, options: Parameters<Register>[1]): void {
  if (options.statusLine === 'off') return

  // A matcher of its own: progress's session.start has none, and a repeat without one throws.
  on('session.start', { isInteractive: true }, async ($, e, next) => {
    await refreshStatus($)
    const time = await $.clock.now()
    await update($, clock, () => time)
    $.clock.every(CLOCK_MS, () => void tickClock($))

    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks the session from starting

  on('turn.step', async function* ($, e, next) {
    const r = yield* next(e)
    // Only the main loop: a subagent's step says nothing about the session's figures.
    if (e.agentId === undefined) {
      try {
        if (e.effort !== undefined) await update($, effort, () => String(e.effort))
        void refreshStatus($)
      } catch {
        // The row keeps what it had.
      }
    }
    return r
  })

  on('classic.UserPromptSubmit', async ($, e, next) => {
    const live = e.permission_mode
    if (typeof live === 'string') await update($, mode, () => live)
    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks a prompt

  on('classic.PostToolUse', async ($, e, next) => {
    const live = e.permission_mode
    if (typeof live === 'string') await update($, mode, () => live)
    return next(e)
  }).catch(($, e, next) => next(e)) // a failure here never blocks a tool result

  // No next: this hook owns the slot. Reading the values here is what draws the row again; a press writes, never this hook.
  on('ui.render', { component: 'PromptHint' }, async ($, e) => {
    const snap = await read($, status)
    const t = Math.max(await read($, clock), await read($, now))
    const activePlan = await read($, plan)
    const dots = await read($, agents)
    const hidden = await read($, bandHidden)
    const bandShown = bandVisible(activePlan, dots) && hidden !== activePlan?.path
    const text = bandShown ? undefined : planText(activePlan, dots, t)
    const open = await read($, menuOpen)
    const pill = backgroundPill(e.props.hint)
    const line = layoutRow({
      snap,
      ...(text ? { plan: text } : {}),
      ...(pill === null ? {} : { pill }),
      menuOpen: open,
      columns: e.viewport?.columns ?? DEFAULT_COLUMNS,
      now: t,
    })
    return renderRow(
      $,
      e,
      line,
      open ? TAB_OPEN : TAB_CLOSED,
      pill,
      () => void toggleMenu($),
      () => void $.command.run({ command: 'tasks' }),
    )
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's own line
}
