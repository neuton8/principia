import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, PluginOptions } from 'claude-code'

import { projectRoot } from '../root'
import { addedCardOf, cardTitleOf, formatTitle, momentOf, planCardsOf } from './model'

// Declared here, not imported: the engine's scan accepts only a state reference written in this file.

/** A title waiting for /rename. */
const pending = atom({ plugin: 'principia', key: 'titlePending' } as const, null, { shape: 'title-pending-1' })
/** True between a free-text /grill and its first card. */
const grillOpen = atom({ plugin: 'principia', key: 'titleGrill' } as const, false, { shape: 'title-grill-1' })

/** The file `rel` names in the project root of `cwd` (the root rule), or `cwd` itself without a root; null when it is missing. An absolute `rel` is read as is. */
async function findUp($: EngineInterface, cwd: string, rel: string): Promise<{ path: string; text: string } | null> {
  if (rel.startsWith('/')) {
    try {
      return { path: rel, text: await $.fs.read(rel) }
    } catch {
      return null
    }
  }
  const base = ((await projectRoot($, cwd)) ?? cwd).replace(/\/+$/, '')
  const path = base + '/' + rel
  try {
    return { path, text: await $.fs.read(path) }
  } catch {
    return null
  }
}

/**
 * principia session title: names the session after the card it grills or executes.
 *
 * - classic.UserPromptSubmit: a /grill or an implement prompt that names a card or a plan
 *   answers a sessionTitle such as "I-18 grill: Rename the Claude session…".
 * - tool.call (Bash, main loop): a card added by /grill is named once its turn ends.
 * - turn.complete: renames the session with /rename, or leaves the title to the next prompt
 *   when the engine refuses the command.
 */
export function registerTitle(on: On, options: PluginOptions): void {
  // A matcher of its own (every prompt): the statusline's UserPromptSubmit has none, and a repeat without one throws.
  on('classic.UserPromptSubmit', { prompt: /^/ }, async ($, e, next) => {
    const ran = await next(e)
    const m = momentOf(e.prompt)
    let title: string | null = null
    if (m === null) {
      if (e.prompt.trim().startsWith('/')) await update($, grillOpen, () => false)
      title = await read($, pending)
      await update($, pending, () => null)
    } else if (m.kind === 'grill-free') {
      await update($, grillOpen, () => true)
      await update($, pending, () => null)
    } else {
      if (m.kind === 'grill-card') {
        const board = await findUp($, e.cwd, 'docs/BACKLOG.md')
        const text = board ? cardTitleOf(board.text, m.ids[0] ?? '') : null
        title = text ? formatTitle(m.ids, 'grill', text) : null
      } else {
        const plan = await findUp($, e.cwd, m.path)
        const p = plan ? planCardsOf(plan.text) : null
        title = p ? formatTitle(p.ids, m.kind === 'exec' ? 'exec' : 'grill', p.title) : null
      }
      await update($, pending, () => null)
      await update($, grillOpen, () => false)
    }
    return title ? { ...ran, sessionTitle: title } : ran
  }).catch(($, e, next) => next(e)) // a failure here never blocks a prompt

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (e.agentId || ran.isError || ran.deny !== undefined || !(await read($, grillOpen))) return ran
    const stdout = ran.result?.stdout
    const id = addedCardOf(e.command, typeof stdout === 'string' ? stdout : (ran.text ?? ''))
    if (id) {
      const board = await findUp($, await $.session.cwd(), 'docs/BACKLOG.md')
      const text = board ? cardTitleOf(board.text, id) : null
      if (text) {
        await update($, pending, () => formatTitle([id], 'grill', text))
        await update($, grillOpen, () => false)
      }
    }
    return ran
  }).catch(($, e, next) => next(e)) // a failure here never blocks a tool call

  // A matcher of its own (every turn): progress's turn.complete has none, and a repeat without one throws.
  on('turn.complete', { reason: /^/ }, async ($, e, next) => {
    const ran = await next(e)
    const t = e.agentId === undefined ? await read($, pending) : null
    if (t) {
      // Not awaited: the queued /rename runs once the session is idle; a refused call leaves the title for the next prompt.
      void $.command
        .run({ command: 'rename', args: t })
        .then(() => update($, pending, (cur) => (cur === t ? null : cur)))
        .catch(() => {})
    }
    return ran
  }).catch(($, e, next) => next(e)) // a failure here never blocks a turn from ending
}
