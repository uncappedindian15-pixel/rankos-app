import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRankvoltRoute } from '../src/services/router.js';

test('malformed percent-encoding in route segments does not crash route parsing', () => {
  assert.deepEqual(parseRankvoltRoute('/exam/%E0%A4%A/test/paper'), {
    name: 'test', examId: '%E0%A4%A', testId: 'paper', mode: 'timed'
  });
});

test('route parser decodes valid encoded identifiers', () => {
  assert.deepEqual(parseRankvoltRoute('/exam/ssc%20cgl'), { name: 'exam', examId: 'ssc cgl' });
});
