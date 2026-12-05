import {test, eq, done} from './assert.js';
import {parseTail, titleOf, previewOf} from '../../deck/extension/lib/transcript.js';

const rec = o => JSON.stringify(o);
const say = text => rec({type: 'assistant', message: {role: 'assistant', content: [{type: 'text', text}]}});
const tool = (name, input) => rec({type: 'assistant', message: {role: 'assistant', content: [{type: 'tool_use', name, input}]}});
const parse = lines => parseTail(lines.join('\n'), false);

test('S6.3', () => {
  eq(titleOf(parse([rec({type: 'ai-title', aiTitle: 'Login flow'}), rec({type: 'custom-title', customTitle: 'alfarag-login'})])), 'alfarag-login');
});

test('S7.1', () => {
  eq(previewOf(parse([say('Settled: B+A.\nMore')]), 'idle'), 'Settled: B+A.');
});

test('S7.2', () => {
  eq(previewOf(parse([say('Before'), tool('AskUserQuestion', {questions: [{question: 'Which lane fits?'}]})]), 'waiting'), 'Which lane fits?');
});

test('S7.3', () => {
  eq(previewOf(parse([tool('Bash', {command: 'npm test\nls'})]), 'waiting'), 'Bash: npm test');
});

test('S7.4', () => {
  eq(previewOf(parse([say('a'.repeat(120))]), 'idle'), 'a'.repeat(79) + '…');
});

test('S7.5', () => {
  eq(previewOf(parse([rec({type: 'user', message: {role: 'user', content: 'hi'}})]), 'idle'), '');
});

test('X1', () => {
  const records = parseTail('artial line"}\n' + rec({type: 'ai-title', aiTitle: 'T'}) + '\nnot json\n', true);
  eq(records.length, 1);
  eq(titleOf(records), 'T');
});

test('X2', () => {
  eq(titleOf(parse([rec({type: 'custom-title', customTitle: 'mine'}), rec({type: 'ai-title', aiTitle: 'later'})])), 'mine');
});

done();
