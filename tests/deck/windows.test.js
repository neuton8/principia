import {test, eq, done} from './assert.js';
import {normalizeTitle, matchWindows, clickOutcome} from '../../deck/extension/lib/windows.js';

test('S6.1', () => {
  eq(matchWindows('Principia grill I-03', ['◐ Principia grill I-03', 'Files']), [0]);
  eq(normalizeTitle('◐ Principia grill I-03'), 'Principia grill I-03');
});

test('S6.2', () => {
  eq(matchWindows('01dec_notes', ['✳ 01dec_notes']), [0]);
});

test('S6.4', () => {
  eq(matchWindows('Missing', ['✳ A', '◐ B']), []);
  eq(clickOutcome([]), {raise: null, note: 'window not found'});
});

test('S6.5', () => {
  eq(matchWindows('Claude Code', ['✳ Claude Code', '✳ Claude Code']), [0, 1]);
  eq(clickOutcome([0, 1]), {raise: 0, note: '2 windows share this title'});
});

test('X1', () => {
  eq(clickOutcome([3]), {raise: 3, note: ''});
  eq(matchWindows('', ['✳ ']), []);
});

done();
