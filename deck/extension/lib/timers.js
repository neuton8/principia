/**
 * Pure timer plan for the Principia Deck extension.
 * No imports, so `gjs -m` can test it outside the shell.
 */

/** Interval of the stale-process check, in milliseconds. */
export const CHECK_MS = 60000;

/** Interval of the `claude agents --json` poll, in milliseconds. */
export const POLL_MS = 5000;

/** Interval of the open-menu age refresh, in milliseconds. */
export const REFRESH_MS = 1000;

/**
 * The periodic timers for a mode (`'files'` or `'poll'`) and popup state,
 * in the order poll, check, refresh.
 * @param {{mode: ('files'|'poll'), popupOpen: boolean}} state
 * @returns {Array<{name: string, ms: number}>}
 */
export function periodicTimers({mode, popupOpen}) {
  const out = [];
  if (mode === 'poll')
    out.push({name: 'poll', ms: POLL_MS});
  out.push({name: 'check', ms: CHECK_MS});
  if (popupOpen)
    out.push({name: 'refresh', ms: REFRESH_MS});
  return out;
}
