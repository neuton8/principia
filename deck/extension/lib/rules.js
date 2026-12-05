// Notification rules and the needs-you count. Pure: no imports.

/** Milliseconds a session must wait before a notification fires. */
export const WAITING_DELAY_MS = 10000;

/** Milliseconds a session must stay idle before a notification fires. */
export const IDLE_DELAY_MS = 60000;

/** Tracks session states over time and decides when to notify or withdraw. */
export class Tracker {
  constructor() {
    this._s = new Map();
  }

  /**
   * Feed the current Session list, the time in ms and the ids whose window has focus.
   * @param {object[]} sessions Session objects (shape in the plan's contracts).
   * @param {number} now Time in ms.
   * @param {Set<string>} focusedIds Session ids whose window has focus.
   * @returns {object[]} Actions {type: 'notify', id, body} or {type: 'withdraw', id}.
   */
  update(sessions, now, focusedIds) {
    const actions = [];
    const present = new Set();
    for (const s of sessions) {
      present.add(s.id);
      let e = this._s.get(s.id);
      const changed = !e || e.status !== s.status ||
        (s.changedAt !== null && s.changedAt !== e.changedAt);
      if (changed) {
        if (e && e.active && s.status === 'busy')
          actions.push({type: 'withdraw', id: s.id});
        const active = Boolean(e && e.active && s.status !== 'busy');
        e = {status: s.status, waitingFor: s.waitingFor, changedAt: s.changedAt ?? now,
          seen: false, notified: false, active};
        this._s.set(s.id, e);
      }
      e.waitingFor = s.waitingFor;
      if (focusedIds.has(s.id))
        e.seen = true;
      const delay = e.status === 'waiting' ? WAITING_DELAY_MS
        : e.status === 'idle' ? IDLE_DELAY_MS : null;
      if (delay !== null && !e.seen && !e.notified && now - e.changedAt >= delay) {
        e.notified = true;
        e.active = true;
        actions.push({type: 'notify', id: s.id, body: e.status === 'waiting'
          ? `Needs you: ${e.waitingFor ?? 'input'}` : 'Finished its turn'});
      }
    }
    for (const [id, e] of this._s) {
      if (present.has(id))
        continue;
      if (e.active)
        actions.push({type: 'withdraw', id});
      this._s.delete(id);
    }
    return actions;
  }

  /**
   * Ms when the session's current state began.
   * @param {string} id Session id.
   * @returns {number|null} Start of the current state, or null.
   */
  changedAt(id) {
    return this._s.get(id)?.changedAt ?? null;
  }

  /**
   * The number of sessions waiting or idle and not seen since their change.
   * @returns {number}
   */
  needsYouCount() {
    let n = 0;
    for (const e of this._s.values()) {
      if ((e.status === 'waiting' || e.status === 'idle') && !e.seen)
        n++;
    }
    return n;
  }

  /**
   * The earliest ms at which a pending notification falls due.
   * @returns {number|null} Deadline in ms, or null.
   */
  nextDeadline() {
    let min = null;
    for (const e of this._s.values()) {
      if (e.seen || e.notified)
        continue;
      const delay = e.status === 'waiting' ? WAITING_DELAY_MS
        : e.status === 'idle' ? IDLE_DELAY_MS : null;
      if (delay === null)
        continue;
      const due = e.changedAt + delay;
      if (min === null || due < min)
        min = due;
    }
    return min;
  }
}
