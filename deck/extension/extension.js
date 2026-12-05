// Principia Deck: every running Claude Code session in one top-bar menu.
// The only module that runs inside GNOME Shell; the logic lives in ./lib/.

import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Meta from 'gi://Meta';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {SessionSource} from './source.js';
import {nextMode} from './lib/sessions.js';
import {Tracker} from './lib/rules.js';
import {sortSessions, formatAge, folderOf, stateText} from './lib/rows.js';
import {periodicTimers} from './lib/timers.js';
import {normalizeTitle, matchWindows, clickOutcome} from './lib/windows.js';

/**
 * The Principia Deck extension: a top-bar indicator whose menu lists every
 * running Claude Code session, a needs-you count, notifications for sessions
 * that wait or finished, and a click to raise a session's window.
 * Creates nothing until enable(); disable() undoes everything.
 */
export default class PrincipiaDeck extends Extension {
  /** Build the state, the indicator, the monitor and the timers, then read once. */
  enable() {
    this._source = new SessionSource(GLib.get_home_dir());
    this._tracker = new Tracker();
    this._mode = 'files';
    this._popupOpen = false;
    this._sessions = [];
    this._info = new Map();
    this._rowNotes = new Map();
    this._notes = new Map();
    this._msgSource = null;
    this._timers = new Map();
    this._debounceId = 0;
    this._deadlineId = 0;
    this._cancel = new Gio.Cancellable();
    this._refreshing = false;
    this._again = false;

    this._indicator = new PanelMenu.Button(0.0, 'Principia Deck', false);
    const box = new St.BoxLayout({
      orientation: Clutter.Orientation.HORIZONTAL,
      style_class: 'panel-status-menu-box',
    });
    box.add_child(new St.Icon({
      icon_name: 'utilities-terminal-symbolic',
      style_class: 'system-status-icon',
    }));
    this._label = new St.Label({
      text: '',
      y_align: Clutter.ActorAlign.CENTER,
      visible: false,
    });
    box.add_child(this._label);
    this._indicator.add_child(box);
    Main.panel.addToStatusArea(this.uuid, this._indicator);
    this._indicator.menu.connect('open-state-changed', (_m, open) => {
      this._popupOpen = open;
      if (open)
        this._renderMenu();
      this._applyTimers();
    });
    // PopupMenu.open() refuses an empty menu, so it always holds one item.
    this._renderMenu();

    this._monitor = this._source.monitor();
    if (this._monitor !== null)
      this._monitor.connect('changed', () => this._debounce());

    this._focusId = global.display.connect('notify::focus-window',
      () => this._evaluate());

    this._applyTimers();
    this._refresh();
  }

  /** Remove every timer, signal, notification and actor, then drop all state. */
  disable() {
    this._cancel.cancel();
    for (const id of this._timers.values())
      GLib.Source.remove(id);
    this._timers.clear();
    if (this._debounceId)
      GLib.Source.remove(this._debounceId);
    if (this._deadlineId)
      GLib.Source.remove(this._deadlineId);
    global.display.disconnect(this._focusId);
    this._monitor?.cancel();
    this._msgSource?.destroy();
    this._indicator.destroy();

    this._source = null;
    this._tracker = null;
    this._mode = null;
    this._popupOpen = null;
    this._sessions = null;
    this._info = null;
    this._rowNotes = null;
    this._notes = null;
    this._msgSource = null;
    this._timers = null;
    this._debounceId = null;
    this._deadlineId = null;
    this._cancel = null;
    this._refreshing = null;
    this._again = null;
    this._indicator = null;
    this._label = null;
    this._monitor = null;
    this._focusId = null;
  }

  /** Coalesce bursts of session-folder changes into one refresh after 200 ms. */
  _debounce() {
    if (this._debounceId)
      GLib.Source.remove(this._debounceId);
    this._debounceId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 200, () => {
      this._debounceId = 0;
      this._refresh();
      return GLib.SOURCE_REMOVE;
    });
  }

  /** Make the periodic timers match periodicTimers() for the mode and popup. */
  _applyTimers() {
    // After disable() started, a closing menu must not start new timers.
    if (!this._cancel || this._cancel.is_cancelled())
      return;
    const handlers = {
      poll: () => this._refresh(),
      check: () => this._check(),
      refresh: () => this._renderMenu(),
    };
    const wanted = periodicTimers({mode: this._mode, popupOpen: this._popupOpen});
    const names = new Set(wanted.map(t => t.name));
    for (const [name, id] of this._timers) {
      if (names.has(name))
        continue;
      GLib.Source.remove(id);
      this._timers.delete(name);
    }
    for (const {name, ms} of wanted) {
      if (this._timers.has(name))
        continue;
      const handler = handlers[name];
      this._timers.set(name, GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
        handler();
        return GLib.SOURCE_CONTINUE;
      }));
    }
  }

  /** Read the sessions and their transcripts, then evaluate. One at a time. */
  async _refresh() {
    const cancel = this._cancel;
    if (!cancel || cancel.is_cancelled())
      return;
    if (this._refreshing) {
      this._again = true;
      return;
    }
    this._refreshing = true;
    try {
      let sessions = null;
      if (this._mode === 'poll') {
        const r = await this._source.readCommand(cancel);
        if (cancel.is_cancelled())
          return;
        if (r === null) {
          this._mode = 'files';
          this._applyTimers();
        } else {
          sessions = r.sessions;
        }
      }
      if (sessions === null) {
        sessions = (await this._source.readFiles(cancel)).sessions;
        if (cancel.is_cancelled())
          return;
      }
      for (const s of sessions) {
        const info = await this._source.readTranscript(s.id, s.status, cancel);
        if (cancel.is_cancelled())
          return;
        this._info.set(s.id, info);
      }
      const live = new Set(sessions.map(s => s.id));
      for (const id of new Set([...this._info.keys(), ...this._rowNotes.keys()])) {
        if (live.has(id))
          continue;
        this._info.delete(id);
        this._rowNotes.delete(id);
        this._source.forget(id);
      }
      this._sessions = sessions;
      this._evaluate();
    } catch (e) {
      if (!cancel.is_cancelled() &&
          !e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
        console.warn('Principia Deck:', e.message);
    } finally {
      if (cancel === this._cancel) {
        this._refreshing = false;
        if (this._again) {
          this._again = false;
          this._refresh();
        }
      }
    }
  }

  /** Compare the files with the command and switch between files and poll mode. */
  async _check() {
    const cancel = this._cancel;
    if (!cancel || cancel.is_cancelled())
      return;
    try {
      const files = await this._source.readFiles(cancel);
      const cmd = await this._source.readCommand(cancel);
      if (cancel.is_cancelled())
        return;
      const mode = nextMode({
        fileShapeOk: files.shapeOk,
        filePids: files.filePids,
        commandPids: cmd ? cmd.pids : null,
      });
      if (mode !== this._mode) {
        this._mode = mode;
        this._applyTimers();
        this._refresh();
      }
    } catch (e) {
      if (!cancel.is_cancelled() &&
          !e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
        console.warn('Principia Deck:', e.message);
    }
  }

  /**
   * The normal windows of every workspace.
   * @returns {Meta.Window[]}
   */
  _windows() {
    return global.display.list_all_windows()
      .filter(w => w.get_window_type() === Meta.WindowType.NORMAL);
  }

  /**
   * The transcript title of a session, '' when unknown.
   * @param {{id: string}} s
   * @returns {string}
   */
  _titleOf(s) {
    return this._info.get(s.id)?.title || '';
  }

  /**
   * The ids of the sessions whose title equals the focused window's title.
   * @returns {Set<string>}
   */
  _focusedIds() {
    const fw = global.display.focus_window;
    if (!fw)
      return new Set();
    const t = normalizeTitle(fw.get_title() ?? '');
    return new Set(this._sessions
      .filter(s => {
        const title = this._titleOf(s);
        return title !== '' && title === t;
      })
      .map(s => s.id));
  }

  /** Feed the tracker, apply its actions, update the count and the next deadline. */
  _evaluate() {
    const actions = this._tracker.update(this._sessions, Date.now(), this._focusedIds());
    for (const a of actions) {
      if (a.type === 'notify')
        this._notify(a.id, a.body);
      else if (a.type === 'withdraw')
        this._withdraw(a.id);
    }
    const n = this._tracker.needsYouCount();
    this._label.text = String(n);
    this._label.visible = n > 0;
    if (this._deadlineId) {
      GLib.Source.remove(this._deadlineId);
      this._deadlineId = 0;
    }
    const d = this._tracker.nextDeadline();
    if (d !== null) {
      this._deadlineId = GLib.timeout_add(GLib.PRIORITY_DEFAULT,
        Math.max(0, d - Date.now()) + 50, () => {
          this._deadlineId = 0;
          this._evaluate();
          return GLib.SOURCE_REMOVE;
        });
    }
    if (this._popupOpen)
      this._renderMenu();
  }

  /**
   * Show or update the notification of a session.
   * @param {string} id Session id.
   * @param {string} body Notification body.
   */
  _notify(id, body) {
    const s = this._sessions.find(x => x.id === id);
    if (!s)
      return;
    const title = this._titleOf(s) || folderOf(s.cwd);
    if (this._msgSource === null) {
      const src = new MessageTray.Source({
        title: 'Principia Deck',
        iconName: 'utilities-terminal-symbolic',
      });
      src.connect('destroy', () => {
        this._msgSource = null;
        this._notes?.clear();
      });
      Main.messageTray.add(src);
      this._msgSource = src;
    }
    const old = this._notes.get(id);
    if (old) {
      old.title = title;
      old.body = body;
      old.acknowledged = false;
      return;
    }
    const n = new MessageTray.Notification({source: this._msgSource, title, body});
    n.connect('activated', () => this._raise(id, true));
    n.connect('destroy', () => {
      if (this._notes?.get(id) === n)
        this._notes.delete(id);
    });
    this._notes.set(id, n);
    this._msgSource.addNotification(n);
  }

  /**
   * Remove the notification of a session, if any.
   * @param {string} id Session id.
   */
  _withdraw(id) {
    const n = this._notes.get(id);
    if (!n)
      return;
    this._notes.delete(id);
    n.destroy();
  }

  /**
   * Raise the window of a session, or note why not.
   * @param {string} id Session id.
   * @param {boolean} fromNotification Open the menu when no window matches.
   */
  _raise(id, fromNotification) {
    const wins = this._windows();
    const out = clickOutcome(matchWindows(this._titleOf({id}),
      wins.map(w => w.get_title() ?? '')));
    this._rowNotes.set(id, out.note);
    if (out.raise !== null)
      Main.activateWindow(wins[out.raise]);
    else if (fromNotification)
      this._indicator.menu.open();
    this._evaluate();
  }

  /** Rebuild the menu rows from the current sessions. */
  _renderMenu() {
    const menu = this._indicator.menu;
    menu.removeAll();
    if (this._sessions.length === 0) {
      menu.addMenuItem(new PopupMenu.PopupMenuItem('No Claude Code sessions',
        {reactive: false}));
      return;
    }
    const now = Date.now();
    const rows = sortSessions(this._sessions.map(x =>
      ({...x, changedAt: this._tracker.changedAt(x.id) ?? x.changedAt})));
    for (const s of rows) {
      const item = new PopupMenu.PopupBaseMenuItem({reactive: true, can_focus: true});
      const box = new St.BoxLayout({
        orientation: Clutter.Orientation.VERTICAL,
        x_expand: true,
      });
      box.add_child(new St.Label({
        text: [
          this._titleOf(s) || s.name || folderOf(s.cwd),
          stateText(s),
          formatAge(now - (s.changedAt ?? now)),
        ].join(' · '),
        style_class: 'deck-row-title',
      }));
      box.add_child(new St.Label({
        text: [
          folderOf(s.cwd),
          this._info.get(s.id)?.preview,
          this._rowNotes.get(s.id),
        ].filter(Boolean).join(' · '),
        style_class: 'deck-row-detail',
      }));
      item.add_child(box);
      menu.addMenuItem(item);
      // After the menu's own AFTER handler, so the menu has closed and no
      // re-render destroys this item while it is still emitting 'activate'.
      item.connect_after('activate', () => this._raise(s.id, false));
    }
  }
}
