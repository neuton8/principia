import {test, eq, done} from './assert.js';
import {formatAge, folderOf, stateText, sortSessions} from '../../deck/extension/lib/rows.js';

const S = (id, status, changedAt, waitingFor = null) => ({id, pid: 1, cwd: '/p', kind: 'interactive', name: id, status, waitingFor, changedAt, procStart: '1'});
const NOW = 10000000;

test('S2.1', () => {
  eq(sortSessions([S('X', 'busy', NOW - 300000), S('Y', 'idle', NOW - 120000), S('Z', 'waiting', NOW - 60000), S('W', 'idle', NOW - 1800000)]).map(s => s.id), ['Z', 'W', 'Y', 'X']);
});

test('S2.2', () => {
  eq(formatAge(45000), '45s');
});

test('S2.3', () => {
  eq(formatAge(750000), '12m');
});

test('S2.4', () => {
  eq(formatAge(7500000), '2h05m');
});

test('S2.5', () => {
  eq(folderOf('/home/u/code/principia'), 'principia');
});

test('S2.6', () => {
  eq(stateText(S('A', 'waiting', 0, 'permission prompt')), 'waiting: permission prompt');
});

done();
