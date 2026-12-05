import {test, eq, done} from './assert.js';
import {Tracker} from '../../deck/extension/lib/rules.js';

const S = (id, status, changedAt, waitingFor = null) => ({id, pid: 1, cwd: '/p', kind: 'interactive', name: id, status, waitingFor, changedAt, procStart: '1'});
const NONE = new Set();
const W = S('A', 'waiting', 0, 'permission prompt');
const NEEDS = {type: 'notify', id: 'A', body: 'Needs you: permission prompt'};
const FINISHED = {type: 'notify', id: 'A', body: 'Finished its turn'};
const WITHDRAW = {type: 'withdraw', id: 'A'};

test('S1.1', () => {
  const t = new Tracker();
  t.update([W, S('B', 'idle', 0), S('C', 'busy', 0)], 0, NONE);
  eq(t.needsYouCount(), 2);
});

test('S1.2', () => {
  const t = new Tracker();
  t.update([W, S('B', 'idle', 0), S('C', 'busy', 0)], 0, NONE);
  t.update([W, S('B', 'idle', 0), S('C', 'busy', 0)], 1000, new Set(['A']));
  eq(t.needsYouCount(), 1);
});

test('S1.3', () => {
  const t = new Tracker();
  t.update([], 0, NONE);
  eq(t.needsYouCount(), 0);
});

test('S1.4', () => {
  const t = new Tracker();
  t.update([S('B', 'idle', 0)], 0, new Set(['B']));
  eq(t.needsYouCount(), 0);
  t.update([S('B', 'busy', 100)], 100, NONE);
  t.update([S('B', 'idle', 200)], 200, NONE);
  eq(t.needsYouCount(), 1);
});

test('S1.5', () => {
  const t = new Tracker();
  t.update([W], 0, new Set(['A']));
  eq(t.needsYouCount(), 0);
});

test('S5.1', () => {
  const t = new Tracker();
  eq(t.update([W], 0, NONE), []);
  eq(t.update([W], 10000, NONE), [NEEDS]);
});

test('S5.2', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  eq(t.update([S('A', 'busy', 8000)], 8000, NONE), []);
  eq(t.update([S('A', 'busy', 8000)], 10000, NONE), []);
});

test('S5.3', () => {
  const t = new Tracker();
  t.update([S('A', 'idle', 0)], 0, NONE);
  eq(t.update([S('A', 'idle', 0)], 60000, NONE), [FINISHED]);
});

test('S5.4', () => {
  const t = new Tracker();
  t.update([S('A', 'idle', 0)], 0, NONE);
  eq(t.update([S('A', 'idle', 0)], 59000, NONE), []);
});

test('S5.5', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  eq(t.update([W], 10000, new Set(['A'])), []);
});

test('S5.6', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  t.update([W], 10000, NONE);
  eq(t.update([W], 600000, NONE), []);
});

test('S5.7', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  t.update([W], 10000, NONE);
  eq(t.update([S('A', 'busy', 30000)], 30000, NONE), [WITHDRAW]);
});

test('S5.8', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  t.update([W], 10000, NONE);
  t.update([S('A', 'busy', 30000)], 30000, NONE);
  eq(t.update([S('A', 'waiting', 40000, 'permission prompt')], 40000, NONE), []);
  eq(t.update([S('A', 'waiting', 40000, 'permission prompt')], 50000, NONE), [NEEDS]);
});

test('S5.9', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  t.update([W], 10000, NONE);
  eq(t.update([], 20000, NONE), [WITHDRAW]);
});

test('X1', () => {
  const t = new Tracker();
  t.update([W], 0, NONE);
  eq(t.nextDeadline(), 10000);
  t.update([W], 10000, NONE);
  eq(t.nextDeadline(), null);
});

test('X2', () => {
  const t = new Tracker();
  t.update([S('A', 'idle', null)], 5000, NONE);
  eq(t.changedAt('A'), 5000);
  eq(t.update([S('A', 'idle', null)], 64999, NONE), []);
  eq(t.update([S('A', 'idle', null)], 65000, NONE), [FINISHED]);
});

done();
