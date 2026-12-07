import { expect, test } from 'claude-code/testing'
import { addedCardOf, cardTitleOf, formatTitle, momentOf, planCardsOf } from '../hooks/title/model'

test('formatTitle', () => {
  const outs = [
    formatTitle(['I-18'], 'grill', 'Rename the Claude session to recall the card it grills or executes'),
    formatTitle(['I-18'], 'exec', 'Name sessions after their card'),
    formatTitle(['I-07', 'I-08'], 'exec', 'Plan branches'),
    formatTitle(['I-18'], 'grill', 'x'.repeat(48)),
    formatTitle(['I-18'], 'grill', 'x'.repeat(49)),
    formatTitle(['I-18'], 'grill', 'x'.repeat(46) + ' yyyy'),
  ]
  expect(outs[0]).toBe('I-18 grill: Rename the Claude session to recall the card it…')
  expect(outs[1]).toBe('I-18 exec: Name sessions after their card')
  expect(outs[2]).toBe('I-07+I-08 exec: Plan branches')
  expect(outs[3]).toBe('I-18 grill: ' + 'x'.repeat(48))
  expect(outs[4]).toBe('I-18 grill: ' + 'x'.repeat(47) + '…')
  expect(outs[5]).toBe('I-18 grill: ' + 'x'.repeat(46) + '…')
  for (const out of outs) {
    expect(out.length <= 60).toBe(true)
    expect(/^I-\d+/.test(out)).toBe(true)
  }
})

test('momentOf', () => {
  expect(momentOf('/principia:grill I-18')).toEqual({ kind: 'grill-card', ids: ['I-18'] })
  expect(momentOf('/principia:grill I-18.')).toEqual({ kind: 'grill-card', ids: ['I-18'] })
  expect(momentOf('/grill I-18')).toEqual({ kind: 'grill-card', ids: ['I-18'] })
  expect(momentOf('/principia:grill docs/changes/x/plan.md')).toEqual({
    kind: 'grill-plan',
    path: 'docs/changes/x/plan.md',
  })
  expect(momentOf('implement docs/changes/x/plan.md')).toEqual({ kind: 'exec', path: 'docs/changes/x/plan.md' })
  expect(momentOf('  implement docs/changes/x/plan.md\n')).toEqual({ kind: 'exec', path: 'docs/changes/x/plan.md' })
  expect(momentOf('implement /work/principia/docs/changes/x/plan.md')).toEqual({
    kind: 'exec',
    path: '/work/principia/docs/changes/x/plan.md',
  })
  expect(momentOf('/principia:grill add offline sync')).toEqual({ kind: 'grill-free' })
  expect(momentOf('/principia:grill')).toEqual({ kind: 'grill-free' })
  expect(momentOf('implement the plan')).toBeNull()
  expect(momentOf('approve the plan')).toBeNull()
  expect(momentOf('implement here')).toBeNull()
  expect(momentOf('please implement docs/changes/x/plan.md now')).toBeNull()
  expect(momentOf('/principia:propositions I-18')).toBeNull()
  expect(momentOf('yes')).toBeNull()
})

test('cardTitleOf', () => {
  const board =
    '## Ideas\n\n- [ ] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03\n\n## Done\n\n- [x] **I-17** Add a desk that lists every open Claude Code session and flags the ones waiting for an answer #source/user #created/2026-12-02 #plan/docs/changes/session-deck\n'
  expect(cardTitleOf(board, 'I-18')).toBe('Rename the Claude session to recall the card it grills or executes')
  expect(cardTitleOf(board, 'I-17')).toBe(
    'Add a desk that lists every open Claude Code session and flags the ones waiting for an answer',
  )
  expect(cardTitleOf(board, 'I-1')).toBeNull()
  expect(cardTitleOf(board, 'I-99')).toBeNull()
})

test('planCardsOf', () => {
  expect(planCardsOf('---\nstatus: approved\ncard: I-18\n---\n\n# Plan: Name sessions after their card\n')).toEqual({
    ids: ['I-18'],
    title: 'Name sessions after their card',
  })
  expect(planCardsOf('---\nstatus: approved\ncard: [I-07, I-08]\n---\n\n# Plan: Plan branches\n')).toEqual({
    ids: ['I-07', 'I-08'],
    title: 'Plan branches',
  })
  expect(planCardsOf('---\nstatus: approved\n---\n\n# Plan: No card\n')).toBeNull()
})

test('addedCardOf', () => {
  expect(addedCardOf('bash /p/backlog.sh -b /b add user "Add offline sync"', 'I-19\n')).toBe('I-19')
  expect(addedCardOf('bash /p/backlog.sh -b /b link I-19 needs I-04 the format', 'needs I-04: the format\n')).toBeNull()
  expect(addedCardOf('ls', 'I-19\n')).toBeNull()
})
