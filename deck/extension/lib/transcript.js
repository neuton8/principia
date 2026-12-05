/**
 * Transcript tail reading: titles and a one-line preview of the last turn.
 * Pure module: no imports, standard JavaScript only.
 */

/** Bytes read from the end of a transcript. */
export const TAIL_BYTES = 262144;

/** Longest preview, in characters. */
export const PREVIEW_MAX = 80;

/**
 * First line of a value, trimmed.
 * @param {*} s
 * @returns {string}
 */
function firstLine(s) {
  return String(s).split('\n')[0].trim();
}

/**
 * Cut a string to PREVIEW_MAX characters, ending in an ellipsis when cut.
 * @param {string} s
 * @returns {string}
 */
function clip(s) {
  return s.length <= PREVIEW_MAX ? s : s.slice(0, PREVIEW_MAX - 1) + '…';
}

/**
 * Content array of an assistant record, else null.
 * @param {object} r
 * @returns {object[]|null}
 */
function content(r) {
  const c = r.type === 'assistant' ? r.message?.content : null;
  return Array.isArray(c) && c.length > 0 ? c : null;
}

/**
 * Split a transcript tail on newlines into JSON records, in file order.
 * When `cut` is true the read started past byte 0, so the first line is
 * partial and is dropped. Lines that are not JSON objects are skipped.
 * @param {string} text
 * @param {boolean} cut
 * @returns {object[]}
 */
export function parseTail(text, cut) {
  const lines = text.split('\n');
  if (cut) lines.shift();
  const out = [];
  for (const line of lines) {
    if (line.trim() === '') continue;
    try {
      const rec = JSON.parse(line);
      if (rec !== null && typeof rec === 'object') out.push(rec);
    } catch (e) {
      // not JSON: skip
    }
  }
  return out;
}

/**
 * Title of a session: `customTitle` of the last `custom-title` record, else
 * `aiTitle` of the last `ai-title` record, else ''.
 * @param {object[]} records
 * @returns {string}
 */
export function titleOf(records) {
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    if (r.type === 'custom-title' && typeof r.customTitle === 'string') return r.customTitle;
  }
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    if (r.type === 'ai-title' && typeof r.aiTitle === 'string') return r.aiTitle;
  }
  return '';
}

/**
 * One-line preview of the last assistant record. For `status === 'waiting'`
 * and a `tool_use` in the last assistant record: an `AskUserQuestion`'s first
 * question, else `<tool name>: <first line of input.command, else
 * input.file_path, else input.description>`. Otherwise the first line of the
 * last assistant text item. Cut to 80 characters as the first 79 plus '…'.
 * '' when there is no assistant record.
 * @param {object[]} records
 * @param {string} status
 * @returns {string}
 */
export function previewOf(records, status) {
  const last = records.findLast(r => content(r) !== null);
  if (!last) return '';
  if (status === 'waiting') {
    const tool = content(last).findLast(it => it && it.type === 'tool_use');
    if (tool) {
      const question = tool.input?.questions?.[0]?.question;
      if (tool.name === 'AskUserQuestion' && typeof question === 'string') {
        return clip(firstLine(question));
      }
      const arg = tool.input?.command ?? tool.input?.file_path ?? tool.input?.description ?? '';
      const line = firstLine(arg);
      return clip(line ? `${tool.name}: ${line}` : tool.name);
    }
  }
  for (let i = records.length - 1; i >= 0; i--) {
    const c = content(records[i]);
    if (c === null) continue;
    const item = c.findLast(it => it && it.type === 'text' && typeof it.text === 'string' && it.text !== '');
    if (item) return clip(firstLine(item.text));
  }
  return '';
}
