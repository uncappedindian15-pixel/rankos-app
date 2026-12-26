import test from 'node:test';
import assert from 'node:assert/strict';
import { questionKey, mergeAttempts, isStreakAlive } from '../src/core/progress.js';
import { getMarkingScheme } from '../src/core/marking.js';

test('a synced attempt is not duplicated after reload', () => {
  const date = '2026-12-22T10:00:00.000Z';
  const remote = [
    { id: 'uuid-1', clientId: 'att_1', testId: 't1', date },
    { id: 'uuid-2', testId: 't2', date: '2026-12-22T11:00:02.000Z' }
  ];
  const local = [
    { id: 'att_1', testId: 't1', date },
    { id: 'att_2', testId: 't2', date: '2026-12-22T11:00:00.000Z' },
    { id: 'att_3', testId: 't2', date: '2026-12-21T11:00:00.000Z' }
  ];
  assert.deepEqual(mergeAttempts(remote, local).map((a) => a.id), ['uuid-1', 'uuid-2', 'att_3']);
});

test('client ids dedupe synced attempts even when their timestamps differ', () => {
  const remote = [{ id: 'uuid-1', clientId: 'att_1', testId: 't1', date: '2026-12-22T10:00:00.000Z' }];
  const local = [{ id: 'att_1', testId: 't1', date: '2026-12-22T10:00:05.000Z' }];
  assert.deepEqual(mergeAttempts(remote, local).map((a) => a.id), ['uuid-1']);
});

test('distinct client ids are not merged by a shared timestamp', () => {
  const remote = [{ id: 'uuid-1', clientId: 'att_1', testId: 't1', date: '2026-12-22T10:00:00.000Z' }];
  const local = [{ id: 'att_2', testId: 't1', date: '2026-12-22T10:00:00.000Z' }];
  assert.deepEqual(mergeAttempts(remote, local).map((a) => a.id), ['uuid-1', 'att_2']);
});

test('drill questions keep the key of their source question', () => {
  assert.equal(questionKey('mistakes-practice', { id: 't1__q1', sourceKey: 't1__q1' }), 't1__q1');
  assert.equal(questionKey('t1', { id: 'q1' }), 't1__q1');
});

test('a streak survives only until the day after the last activity', () => {
  assert.equal(isStreakAlive('2026-12-21', '2026-12-22', '2026-12-21'), true);
  assert.equal(isStreakAlive('2026-12-20', '2026-12-22', '2026-12-21'), false);
});

test('CDS and NDA marking follows the paper of the subject', () => {
  assert.equal(getMarkingScheme('upsc-nda', null, 'General Ability Test').positive, 4);
  assert.equal(getMarkingScheme('upsc-cds', null, 'Elementary Mathematics').positive, 1);
  assert.equal(getMarkingScheme('afcat', null, 'General Awareness').positive, 3);
});
