import {test, eq, done} from './assert.js';
import {periodicTimers} from '../../deck/extension/lib/timers.js';

test('S10.1', () => {
  eq(periodicTimers({mode: 'files', popupOpen: false}), [{name: 'check', ms: 60000}]);
});

test('S10.2', () => {
  eq(periodicTimers({mode: 'files', popupOpen: true}), [{name: 'check', ms: 60000}, {name: 'refresh', ms: 1000}]);
});

test('S10.3', () => {
  eq(periodicTimers({mode: 'poll', popupOpen: false}), [{name: 'poll', ms: 5000}, {name: 'check', ms: 60000}]);
});

done();
