// Principia Deck: the only module besides extension.js that touches the system.
// Reads session files, `claude agents --json` and transcript tails.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {parseSessionFile, isAlive, parseAgentsJson} from './lib/sessions.js';
import {parseTail, titleOf, previewOf, TAIL_BYTES} from './lib/transcript.js';

Gio._promisify(Gio.File.prototype, 'load_contents_async');
Gio._promisify(Gio.File.prototype, 'enumerate_children_async');
Gio._promisify(Gio.FileEnumerator.prototype, 'next_files_async');
Gio._promisify(Gio.File.prototype, 'query_info_async');
Gio._promisify(Gio.File.prototype, 'read_async');
Gio._promisify(Gio.InputStream.prototype, 'read_bytes_async');
Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

/**
 * Whether an error is a cancellation.
 * @param {Error} e
 * @returns {boolean}
 */
function isCancelled(e) {
  return e instanceof GLib.Error && e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED);
}

/**
 * Names of the children of a folder, or [] when it cannot be listed.
 * A cancellation is rethrown.
 * @param {string} path
 * @param {Gio.Cancellable|null} cancellable
 * @returns {Promise<string[]>}
 */
async function listNames(path, cancellable) {
  const names = [];
  try {
    const dir = Gio.File.new_for_path(path);
    const en = await dir.enumerate_children_async('standard::name', Gio.FileQueryInfoFlags.NONE, GLib.PRIORITY_DEFAULT, cancellable);
    for (;;) {
      const infos = await en.next_files_async(50, GLib.PRIORITY_DEFAULT, cancellable);
      if (infos.length === 0) break;
      for (const info of infos) names.push(info.get_name());
    }
    en.close(null);
  } catch (e) {
    if (isCancelled(e)) throw e;
  }
  return names;
}

/**
 * Reads what Claude Code leaves on disk: session files, the agents command
 * and transcript tails.
 */
export class SessionSource {
  /**
   * @param {string} home the home folder
   */
  constructor(home) {
    this.home = home;
    this._paths = new Map();
    this._cache = new Map();
  }

  /**
   * The folder Claude Code writes session files to.
   * @returns {string}
   */
  sessionsDir() {
    return this.home + '/.claude/sessions';
  }

  /**
   * Read every live session from the session files.
   * @param {Gio.Cancellable|null} cancellable
   * @returns {Promise<{sessions: object[], filePids: number[], shapeOk: boolean}>}
   */
  async readFiles(cancellable) {
    const dir = this.sessionsDir();
    const sessions = [];
    let shapeOk = true;
    for (const name of await listNames(dir, cancellable)) {
      if (!name.endsWith('.json')) continue;
      let session;
      try {
        const [bytes] = await Gio.File.new_for_path(dir + '/' + name).load_contents_async(cancellable);
        session = parseSessionFile(new TextDecoder().decode(bytes));
      } catch (e) {
        if (isCancelled(e)) throw e;
        continue;
      }
      if (session === null) {
        shapeOk = false;
        continue;
      }
      let statText = null;
      try {
        const [stat] = await Gio.File.new_for_path('/proc/' + session.pid + '/stat').load_contents_async(cancellable);
        statText = new TextDecoder().decode(stat);
      } catch (e) {
        if (isCancelled(e)) throw e;
      }
      if (isAlive(session, statText)) sessions.push(session);
    }
    return {sessions, filePids: sessions.map(s => s.pid), shapeOk};
  }

  /**
   * Run `claude agents --json`. Null when the command is missing or fails.
   * @param {Gio.Cancellable|null} cancellable
   * @returns {Promise<{sessions: object[], pids: number[]}|null>}
   */
  async readCommand(cancellable) {
    try {
      let path = GLib.find_program_in_path('claude');
      if (path === null) {
        const p = this.home + '/.local/bin/claude';
        if (!GLib.file_test(p, GLib.FileTest.IS_EXECUTABLE)) return null;
        path = p;
      }
      const proc = Gio.Subprocess.new([path, 'agents', '--json'],
        Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
      const [stdout] = await proc.communicate_utf8_async(null, cancellable);
      if (!proc.get_successful()) return null;
      const sessions = parseAgentsJson(stdout);
      if (sessions === null) return null;
      return {sessions, pids: sessions.map(s => s.pid)};
    } catch (e) {
      if (isCancelled(e)) throw e;
      return null;
    }
  }

  /**
   * Find the transcript path of a session, caching a hit.
   * @param {string} id
   * @param {Gio.Cancellable|null} cancellable
   * @returns {Promise<string|null>}
   */
  async _findPath(id, cancellable) {
    const known = this._paths.get(id);
    if (known) return known;
    const root = this.home + '/.claude/projects';
    for (const folder of await listNames(root, cancellable)) {
      const p = root + '/' + folder + '/' + id + '.jsonl';
      if (GLib.file_test(p, GLib.FileTest.EXISTS)) {
        this._paths.set(id, p);
        return p;
      }
    }
    return null;
  }

  /**
   * Read the title and the preview of a session from its transcript tail.
   * @param {string} id session id
   * @param {string} status session status
   * @param {Gio.Cancellable|null} cancellable
   * @returns {Promise<{title: string, preview: string}>}
   */
  async readTranscript(id, status, cancellable) {
    const none = {title: '', preview: ''};
    try {
      const path = await this._findPath(id, cancellable);
      if (path === null) return none;
      const file = Gio.File.new_for_path(path);
      const info = await file.query_info_async('standard::size', Gio.FileQueryInfoFlags.NONE, GLib.PRIORITY_DEFAULT, cancellable);
      const size = info.get_size();
      const key = size + ':' + status;
      const cached = this._cache.get(id);
      if (cached?.key === key) return cached.info;
      const offset = Math.max(0, size - TAIL_BYTES);
      const stream = await file.read_async(GLib.PRIORITY_DEFAULT, cancellable);
      const chunks = [];
      let total = 0;
      try {
        if (offset > 0) stream.seek(offset, GLib.SeekType.SET, cancellable);
        while (total < size - offset) {
          const bytes = await stream.read_bytes_async(size - offset - total, GLib.PRIORITY_DEFAULT, cancellable);
          if (bytes.get_size() === 0) break;
          chunks.push(bytes.toArray());
          total += bytes.get_size();
        }
      } finally {
        try {
          stream.close(null);
        } catch (e) {
          // closing a read stream: nothing to recover
        }
      }
      const data = new Uint8Array(total);
      let at = 0;
      for (const c of chunks) {
        data.set(c, at);
        at += c.length;
      }
      const text = new TextDecoder('utf-8').decode(data);
      const records = parseTail(text, offset > 0);
      const result = {title: titleOf(records), preview: previewOf(records, status)};
      this._cache.set(id, {key, info: result});
      return result;
    } catch (e) {
      if (isCancelled(e)) throw e;
      return none;
    }
  }

  /**
   * Drop what is cached for a session that ended.
   * @param {string} id
   */
  forget(id) {
    this._paths.delete(id);
    this._cache.delete(id);
  }

  /**
   * Watch the sessions folder. The caller connects 'changed' and calls cancel().
   * @returns {Gio.FileMonitor|null} null when the folder does not exist
   */
  monitor() {
    const dir = Gio.File.new_for_path(this.sessionsDir());
    if (!dir.query_exists(null)) return null;
    return dir.monitor_directory(Gio.FileMonitorFlags.WATCH_MOVES, null);
  }
}
