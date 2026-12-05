/**
 * Pure row helpers for the Principia Deck menu: age text, folder, state text, order.
 * No imports, so `gjs -m` can test it outside the shell.
 */

/**
 * Format an age in milliseconds: under 60 s `<s>s`, under 60 min `<m>m`,
 * else `<h>h<mm>m` with two-digit minutes. Floors; a negative age counts as 0.
 * @param {number} ms
 * @returns {string}
 */
export function formatAge(ms) {
  const s = Math.floor(Math.max(0, ms) / 1000);
  if (s < 60)
    return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60)
    return `${m}m`;
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`;
}

/**
 * The last non-empty path segment of a working directory, `'/'` when none.
 * @param {string} cwd
 * @returns {string}
 */
export function folderOf(cwd) {
  const parts = String(cwd).split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : '/';
}

/**
 * The state text of a session: `waiting: <waitingFor>` (`waiting` when
 * waitingFor is null), else the status.
 * @param {{status: string, waitingFor: (string|null)}} session
 * @returns {string}
 */
export function stateText(session) {
  if (session.status === 'waiting')
    return session.waitingFor ? `waiting: ${session.waitingFor}` : 'waiting';
  return session.status;
}

/**
 * Sort sessions into a new array: waiting, then idle, then busy. Inside a group
 * ascending `changedAt` (null as 0), then ascending id.
 * @param {Array<object>} sessions
 * @returns {Array<object>}
 */
const RANK = {waiting: 0, idle: 1, busy: 2};

export function sortSessions(sessions) {
  return [...sessions].sort((a, b) =>
    (RANK[a.status] ?? 3) - (RANK[b.status] ?? 3) ||
    (a.changedAt ?? 0) - (b.changedAt ?? 0) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
