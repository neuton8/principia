import { atom, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { LimitReading, StatusSnapshot } from '../../types'
import { contextPercent } from './model'

/**
 * principia status row: reads the engine's figures into the status snapshot.
 *
 * - Model, cwd and usage come from $.session; the branch from git; a failure leaves the snapshot as it was.
 * - ctx is measured against the auto-compact threshold (contextPercent); a failing breakdown call falls back to the plain usage call.
 */

// Declared here, not imported: the engine's scan accepts only a $.state reference written in this file.
const status = atom({ plugin: 'principia', key: 'status' } as const, null, { shape: 'status-1' })

/** The rate-limit kinds the row shows. */
const FIVE_HOUR = 'five_hour'
const SEVEN_DAY = 'seven_day'

export async function refreshStatus($: EngineInterface): Promise<void> {
  try {
    const [model, cwd, usage] = await Promise.all([$.session.model(), $.session.cwd(), $.session.usage({ breakdown: 'summary' }).catch(() => $.session.usage())])
    const git = await $.process.run(['git', '-C', cwd, 'branch', '--show-current']).catch(() => null)
    const limit = (kind: string): LimitReading | undefined => {
      const r = usage.rateLimits.find(l => l.kind === kind)
      if (!r) return undefined
      const at = r.resetsAt === undefined ? NaN : Date.parse(r.resetsAt)
      return Number.isNaN(at) ? { percent: r.percentUsed } : { percent: r.percentUsed, resetsAt: at }
    }
    const fiveHour = limit(FIVE_HOUR)
    const sevenDay = limit(SEVEN_DAY)
    const snap: StatusSnapshot = {
      model,
      folder: cwd.split(/[\\/]/).filter(Boolean).pop() ?? '',
      branch: git && git.exitCode === 0 ? git.stdout.trim() : '',
      ctxPercent: contextPercent(usage.context),
      ...(fiveHour ? { fiveHour } : {}),
      ...(sevenDay ? { sevenDay } : {}),
    }
    await update($, status, () => snap)
  } catch {
    // No figures yet (a fresh session, a test without stubs): the row keeps what it had.
  }
}
