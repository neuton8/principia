// Session source: parse Claude Code session files, liveness, and the files/poll mode choice.
// Pure module: no imports.

/** The three session states Claude Code reports. */
export const STATUSES = ['busy', 'waiting', 'idle'];

/**
 * Parse one ~/.claude/sessions/<pid>.json text.
 * Returns null when it is not JSON or lacks a numeric pid, a string sessionId,
 * a status in STATUSES or a string procStart.
 * @param {string} text
 * @returns {{id: string, pid: number, cwd: string, kind: string, name: string, status: string, waitingFor: (string|null), changedAt: (number|null), procStart: (string|null)}|null}
 */
export function parseSessionFile(text) {
  let v;
  try {
    v = JSON.parse(text);
  } catch (e) {
    return null;
  }
  if (v === null || typeof v !== 'object') return null;
  if (typeof v.pid !== 'number' || typeof v.sessionId !== 'string') return null;
  if (!STATUSES.includes(v.status) || typeof v.procStart !== 'string') return null;
  return {
    id: v.sessionId,
    pid: v.pid,
    cwd: typeof v.cwd === 'string' ? v.cwd : '',
    kind: typeof v.kind === 'string' ? v.kind : 'interactive',
    name: typeof v.name === 'string' ? v.name : '',
    status: v.status,
    waitingFor: typeof v.waitingFor === 'string' ? v.waitingFor : null,
    changedAt: typeof v.statusUpdatedAt === 'number' ? v.statusUpdatedAt : null,
    procStart: v.procStart,
  };
}

/**
 * Field 22 (start time) of a /proc/<pid>/stat text, counted after the last ')'.
 * @param {string} statText
 * @returns {string|null}
 */
export function statStartTime(statText) {
  if (typeof statText !== 'string') return null;
  const i = statText.lastIndexOf(')');
  if (i === -1) return null;
  const fields = statText.slice(i + 1).trim().split(/\s+/);
  return fields[19] ?? null;
}

/**
 * Whether the session's process is still the one that wrote the file.
 * statText is the /proc/<pid>/stat text, or null when the file does not exist.
 * True when statStartTime(statText) === session.procStart.
 * @param {{procStart: (string|null)}} session
 * @param {string|null} statText
 * @returns {boolean}
 */
export function isAlive(session, statText) {
  return statText !== null && statStartTime(statText) === session.procStart;
}

/**
 * Parse the output of `claude agents --json` into sessions.
 * Returns null when the text is not a JSON array.
 * @param {string} text
 * @returns {Array<object>|null}
 */
export function parseAgentsJson(text) {
  let v;
  try {
    v = JSON.parse(text);
  } catch (e) {
    return null;
  }
  if (!Array.isArray(v)) return null;
  return v
    .filter(e => e !== null && typeof e === 'object' && typeof e.pid === 'number' && STATUSES.includes(e.status))
    .map(e => ({
      id: typeof e.sessionId === 'string' ? e.sessionId : String(e.pid),
      pid: e.pid,
      cwd: typeof e.cwd === 'string' ? e.cwd : '',
      kind: typeof e.kind === 'string' ? e.kind : 'interactive',
      name: typeof e.name === 'string' ? e.name : '',
      status: e.status,
      waitingFor: typeof e.waitingFor === 'string' ? e.waitingFor : null,
      changedAt: null,
      procStart: null,
    }));
}

/**
 * Choose how to read sessions: 'files' or 'poll'.
 * check = {fileShapeOk: boolean, filePids: number[], commandPids: number[] | null};
 * commandPids is null when the command is missing or failed.
 * @param {{fileShapeOk: boolean, filePids: number[], commandPids: (number[]|null)}} check
 * @returns {'files'|'poll'}
 */
export function nextMode(check) {
  if (check.commandPids === null) return 'files';
  if (!check.fileShapeOk) return 'poll';
  const a = new Set(check.filePids);
  const b = new Set(check.commandPids);
  if (a.size !== b.size) return 'poll';
  for (const pid of a) if (!b.has(pid)) return 'poll';
  return 'files';
}
