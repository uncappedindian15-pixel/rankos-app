import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRankvoltRoute, parseRankvoltRoute } from '../src/services/router.js';

test('malformed percent-encoding in route segments does not crash route parsing', () => {
  assert.deepEqual(parseRankvoltRoute('/exam/%E0%A4%A/test/paper'), {
    name: 'test', examId: '%E0%A4%A', testId: 'paper', mode: 'timed'
  });
});

test('route parser decodes valid encoded identifiers', () => {
  assert.deepEqual(parseRankvoltRoute('/exam/ssc%20cgl'), { name: 'exam', examId: 'ssc cgl' });
});

test('home query and clean URLs restore Custom Test Studio', () => {
  assert.deepEqual(parseRankvoltRoute('/home', '?view=custom-test'), { name: 'custom-test' });
  assert.deepEqual(parseRankvoltRoute('/home', '?view=blitz'), { name: 'custom-test' });
  assert.deepEqual(parseRankvoltRoute('/custom-test'), { name: 'custom-test' });
  assert.equal(buildRankvoltRoute({ specialView: 'custom-test' }), '/home?view=custom-test');
});

test('Pass and leaderboard deep links have matching parsers and builders', () => {
  assert.deepEqual(parseRankvoltRoute('/pass'), { name: 'pass' });
  assert.deepEqual(parseRankvoltRoute('/leaderboard'), { name: 'leaderboard' });
  assert.equal(buildRankvoltRoute({ specialView: 'pass' }), '/pass');
  assert.equal(buildRankvoltRoute({ specialView: 'leaderboard' }), '/leaderboard');
});

test('retired focus view cannot override the home route', () => {
  assert.deepEqual(parseRankvoltRoute('/home', '?view=focus'), { name: 'home' });
  assert.equal(buildRankvoltRoute({ specialView: 'focus' }), '/');
});

test('an active CBT session keeps its deep-link route ahead of special views', () => {
  assert.equal(buildRankvoltRoute({
    specialView: 'pass',
    activeSession: { test: { id: 'paper 1', exam_id: 'aai-je-atc' }, mode: 'practice' },
  }), '/exam/aai-je-atc/test/paper%201?mode=practice');
});
