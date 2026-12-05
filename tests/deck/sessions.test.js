import {test, eq, done} from './assert.js';
import {
  STATUSES, parseSessionFile, statStartTime, isAlive, parseAgentsJson, nextMode,
} from '../../deck/extension/lib/sessions.js';

const FILE = '{"pid":153428,"sessionId":"s1","cwd":"/home/u/p","kind":"interactive","name":"p-1","status":"waiting","waitingFor":"permission prompt","procStart":"1836698","statusUpdatedAt":1000}';
// comm with a space and a ')' inside, fields 4..21 as numbers, field 22 = start time
const stat = start => '153428 (claude) code) S ' + Array.from({length: 18}, (_, i) => String(i + 4)).join(' ') + ` ${start} 0 0`;
const AGENTS = '[{"pid":1,"sessionId":"a","cwd":"/x","kind":"interactive","status":"idle"},{"pid":2,"sessionId":"b","cwd":"/y","kind":"interactive","status":"waiting","waitingFor":"permission prompt"},{"cwd":"/z","kind":"background","state":"done"}]';

test('X1', () => {
  eq(parseSessionFile(FILE), {id: 's1', pid: 153428, cwd: '/home/u/p', kind: 'interactive', name: 'p-1', status: 'waiting', waitingFor: 'permission prompt', changedAt: 1000, procStart: '1836698'});
});

test('S3.1', () => {
  eq(isAlive(parseSessionFile(FILE), stat('1836698')), true);
  eq(statStartTime(stat('1836698')), '1836698');
});

test('S3.2', () => {
  eq(isAlive(parseSessionFile(FILE), null), false);
});

test('S3.3', () => {
  eq(isAlive(parseSessionFile(FILE), stat('999')), false);
});

test('S4.1', () => {
  eq(nextMode({fileShapeOk: true, filePids: [1, 2], commandPids: [2, 1]}), 'files');
});

test('S4.2', () => {
  eq(nextMode({fileShapeOk: true, filePids: [1], commandPids: [1, 2]}), 'poll');
  eq(parseAgentsJson(AGENTS).map(s => [s.id, s.pid, s.status, s.waitingFor, s.changedAt]), [['a', 1, 'idle', null, null], ['b', 2, 'waiting', 'permission prompt', null]]);
});

test('S4.3', () => {
  eq(parseSessionFile('{"pid":1,"sessionId":"a","procStart":"5"}'), null);
  eq(nextMode({fileShapeOk: false, filePids: [1], commandPids: [1]}), 'poll');
});

test('S4.4', () => {
  eq(nextMode({fileShapeOk: true, filePids: [1, 2], commandPids: [1, 2]}), 'files');
});

test('S4.5', () => {
  eq(nextMode({fileShapeOk: true, filePids: [1], commandPids: null}), 'files');
  eq(parseAgentsJson('not json'), null);
});

done();
