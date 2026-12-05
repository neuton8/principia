/**
 * principia menu: the pure keybindings merge.
 *
 * - hasNewline says whether `~/.claude/keybindings.json` already maps shift+enter to a newline in Chat.
 * - withNewline returns the new file text with that binding added or removed, and throws when the
 *   text is not a keybindings file, so the caller writes nothing.
 * - terminalSendsShiftEnter says whether the terminal tells shift+enter apart from enter.
 *
 * Every function is pure: no `$`, no I/O, and inputs are never mutated.
 */

/** The JSON schema Claude Code's keybindings file points to. */
export const SCHEMA_URL = 'https://www.schemastore.org/claude-code-keybindings.json'

/** The docs page for the keybindings file. */
export const DOCS_URL = 'https://code.claude.com/docs/en/keybindings'

/** The key the menu binds to a newline. */
export const NEWLINE_KEY = 'shift+enter'

/** The action that inserts a newline in the prompt. */
export const NEWLINE_ACTION = 'chat:newline'

/** The context of the prompt box. */
export const CHAT = 'Chat'

/** TERM_PROGRAM values of terminals that send shift+enter as its own key. */
const SHIFT_ENTER_PROGRAMS = ['ghostty', 'WezTerm', 'iTerm.app']

/** TERM values of terminals that send shift+enter as its own key. */
const SHIFT_ENTER_TERMS = ['xterm-kitty', 'xterm-ghostty']

type Block = { context?: unknown; bindings?: Record<string, unknown> }
type File = { bindings: Block[]; [key: string]: unknown }

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Parses the text, or returns null when it is not an object with a `bindings` array. */
function parse(text: string): File | null {
  try {
    const obj: unknown = JSON.parse(text)
    return isRecord(obj) && Array.isArray(obj.bindings) ? (obj as File) : null
  } catch {
    return null
  }
}

const isChat = (b: unknown): b is Block => isRecord(b) && b.context === CHAT && isRecord(b.bindings)

/** True when some Chat block maps shift+enter to a newline. Missing, empty or invalid text gives false. */
export function hasNewline(text: string | null): boolean {
  if (text === null) return false
  const file = parse(text)
  if (file === null) return false
  return file.bindings.some((b) => isChat(b) && b.bindings![NEWLINE_KEY] === NEWLINE_ACTION)
}

/** The new file text with the shift+enter newline binding on or off. Throws when the text is not valid. */
export function withNewline(text: string | null, on: boolean): string {
  let file: File | null
  if (text === null || text.trim() === '') file = { $schema: SCHEMA_URL, $docs: DOCS_URL, bindings: [] }
  else file = parse(text)
  if (file === null) throw new Error('keybindings.json is not valid')
  if (on) {
    const chat = file.bindings.find(isChat)
    if (chat) chat.bindings![NEWLINE_KEY] = NEWLINE_ACTION
    else file.bindings.push({ context: CHAT, bindings: { [NEWLINE_KEY]: NEWLINE_ACTION } })
  } else {
    for (const b of file.bindings) {
      if (isChat(b) && b.bindings![NEWLINE_KEY] === NEWLINE_ACTION) delete b.bindings![NEWLINE_KEY]
    }
    file.bindings = file.bindings.filter(
      (b) => !(isChat(b) && Object.keys(b.bindings!).length === 0),
    )
  }
  return JSON.stringify(file, null, 2) + '\n'
}

/** True when the terminal sends shift+enter as a key of its own. */
export function terminalSendsShiftEnter(env: { TERM?: string; TERM_PROGRAM?: string }): boolean {
  return (
    (env.TERM_PROGRAM !== undefined && SHIFT_ENTER_PROGRAMS.includes(env.TERM_PROGRAM)) ||
    (env.TERM !== undefined && SHIFT_ENTER_TERMS.includes(env.TERM))
  )
}
