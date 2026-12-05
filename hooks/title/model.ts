/** A prompt that names the session. */
export type Moment =
  | { kind: 'grill-card'; ids: string[] } // /grill I-NN (a trailing period allowed)
  | { kind: 'grill-plan'; path: string } // /grill <…docs/changes/<slug>/plan.md>
  | { kind: 'exec'; path: string } // implement <…docs/changes/<slug>/plan.md>, the whole prompt
  | { kind: 'grill-free' } // /grill with anything else, or nothing

/** '<ids joined by +> <verb>: <text>'; over 60 chars: the first 59, trailing spaces removed, plus '…'. */
export function formatTitle(ids: string[], verb: 'grill' | 'exec', text: string): string {
  const full = ids.join('+') + ' ' + verb + ': ' + text
  return full.length <= 60 ? full : full.slice(0, 59).trimEnd() + '…'
}

/** The moment a prompt is, or null. The command is '/grill' or '/principia:grill'; the prompt is trimmed first. */
export function momentOf(prompt: string): Moment | null {
  const trimmed = prompt.trim()
  const grill = /^\/(?:principia:)?grill(?=\s|$)/.exec(trimmed)
  if (grill) {
    const args = trimmed.slice(grill[0].length).trim()
    const card = /^(I-\d+)\.?$/.exec(args)
    if (card) return { kind: 'grill-card', ids: [card[1] ?? ''] }
    const plan = /^(\S*docs\/changes\/[^/\s]+\/plan\.md)$/.exec(args)
    if (plan) return { kind: 'grill-plan', path: plan[1] ?? '' }
    return { kind: 'grill-free' }
  }
  const exec = /^implement\s+(\S*docs\/changes\/[^/\s]+\/plan\.md)$/.exec(trimmed)
  return exec ? { kind: 'exec', path: exec[1] ?? '' } : null
}

/** The title of card `id` on a board (the text after '**I-NN** ', without its trailing #tags), or null. */
export function cardTitleOf(board: string, id: string): string | null {
  const line = new RegExp('^- \\[[ x]\\] \\*\\*' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\*\\* (.+)$', 'm').exec(board)
  if (!line) return null
  return (line[1] ?? '').replace(/(\s+#\S+)+\s*$/, '').trim()
}

/** The card IDs of a plan's frontmatter 'card:' line (I-07 or [I-07, I-08]) and its '# Plan: ' title, or null without either. */
export function planCardsOf(plan: string): { ids: string[]; title: string } | null {
  const fm = /^---\n([\s\S]*?)\n---/.exec(plan)
  const card = fm ? /^card:(.*)$/m.exec(fm[1] ?? '') : null
  const ids = card ? (card[1] ?? '').match(/I-\d+/g) : null
  const title = /^# Plan: (.+)$/m.exec(plan)
  if (!ids || !title) return null
  return { ids, title: (title[1] ?? '').trim() }
}

/** The ID a 'backlog.sh … add …' command printed (the last non-empty stdout line, when it is I-<digits>), or null for any other command. */
export function addedCardOf(command: string, stdout: string): string | null {
  if (!/backlog\.sh\b/.test(command) || !/\sadd\s/.test(command)) return null
  const lines = stdout.split('\n').map((l) => l.trim()).filter(Boolean)
  const last = lines[lines.length - 1]
  return last && /^I-\d+$/.test(last) ? last : null
}
