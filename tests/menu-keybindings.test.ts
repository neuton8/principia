import { expect, test } from 'claude-code/testing'
import { hasNewline, terminalSendsShiftEnter, withNewline } from '../hooks/menu/keybindings'

// Pure tests: they take neither `$` nor `on`.

const ORIGINAL = {
  bindings: [
    { context: 'Global', bindings: { 'ctrl+k ctrl+t': 'app:toggleTodos' } },
    { context: 'Chat', bindings: { 'ctrl+e': 'chat:externalEditor' } },
  ],
}

test('keybindings: no file starts a full keybindings object', () => {
  expect(JSON.parse(withNewline(null, true))).toEqual({
    $schema: 'https://www.schemastore.org/claude-code-keybindings.json',
    $docs: 'https://code.claude.com/docs/en/keybindings',
    bindings: [{ context: 'Chat', bindings: { 'shift+enter': 'chat:newline' } }],
  })
})

test('keybindings: on adds the key to the Chat block and leaves the rest', () => {
  const text = withNewline(JSON.stringify(ORIGINAL), true)
  expect(text.endsWith('\n')).toBe(true)
  expect(JSON.parse(text)).toEqual({
    bindings: [
      { context: 'Global', bindings: { 'ctrl+k ctrl+t': 'app:toggleTodos' } },
      { context: 'Chat', bindings: { 'ctrl+e': 'chat:externalEditor', 'shift+enter': 'chat:newline' } },
    ],
  })
})

test('keybindings: off after on gives the original back', () => {
  const on = withNewline(JSON.stringify(ORIGINAL), true)
  expect(JSON.parse(withNewline(on, false))).toEqual(ORIGINAL)
})

test('keybindings: off removes a Chat block left empty', () => {
  const text = JSON.stringify({ bindings: [{ context: 'Chat', bindings: { 'shift+enter': 'chat:newline' } }] })
  expect(JSON.parse(withNewline(text, false))).toEqual({ bindings: [] })
})

test('keybindings: off keeps shift+enter mapped to something else', () => {
  const obj = { bindings: [{ context: 'Chat', bindings: { 'shift+enter': 'chat:submit' } }] }
  expect(JSON.parse(withNewline(JSON.stringify(obj), false))).toEqual(obj)
})

test('keybindings: invalid JSON throws and has no newline', () => {
  expect(() => withNewline('{ not json', true)).toThrow('keybindings.json is not valid')
  expect(hasNewline('{ not json')).toBe(false)
})

test('keybindings: a file without a bindings array throws', () => {
  expect(() => withNewline('{ "bindings": 3 }', true)).toThrow('keybindings.json is not valid')
})

test('keybindings: the input text is never changed', () => {
  const text = JSON.stringify(ORIGINAL)
  withNewline(text, true)
  expect(text).toBe(JSON.stringify(ORIGINAL))
})

test('keybindings: hasNewline follows on and off', () => {
  const on = withNewline(JSON.stringify(ORIGINAL), true)
  expect(hasNewline(on)).toBe(true)
  expect(hasNewline(withNewline(on, false))).toBe(false)
  expect(hasNewline(null)).toBe(false)
  expect(hasNewline('')).toBe(false)
})

test('keybindings: terminals that send shift+enter', () => {
  expect(terminalSendsShiftEnter({ TERM_PROGRAM: 'ghostty' })).toBe(true)
  expect(terminalSendsShiftEnter({ TERM: 'xterm-kitty' })).toBe(true)
  expect(terminalSendsShiftEnter({ TERM_PROGRAM: 'WezTerm' })).toBe(true)
})

test('keybindings: terminals that do not', () => {
  expect(terminalSendsShiftEnter({ TERM: 'xterm-256color' })).toBe(false)
  expect(terminalSendsShiftEnter({})).toBe(false)
})
