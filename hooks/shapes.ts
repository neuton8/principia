/**
 * The shape tag of each principia state value that more than one module declares.
 *
 * An atom reads a value stored under any other tag as its initial value, so every module that
 * declares a key must give it the same tag: a module left on an old tag reads the value as empty.
 * Change a tag here when the meaning of its value changes.
 */
export const SHAPES = {
  // plan-2: waves that name no task are left out, so a plan parsed before that is declined and read again.
  plan: 'plan-2',
  agents: 'agents-1',
  now: 'now-1',
  mode: 'mode-1',
  effort: 'effort-1',
  menuOpen: 'menu-open-1',
  bandHidden: 'band-hidden-1',
} as const
