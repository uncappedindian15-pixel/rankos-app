/**
 * RankVolt — Phase 3 rank/analytics semantics (node:test).
 * Locks: 1st-attempt-only rank eligibility, percentile/rank math with
 * tie-breaks, zero-NaN field summaries for 0/1/multi attempts, time buckets,
 * chapter radar ordering, cutoff verdicts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptKindOf, countsForRank, classifyCompletion, firstOfficialAttempts,
  computePercentile, rankFromField, summarizeField,
  classifyTimeBucket, overtimeThresholdSec, timeBuckets,
  chapterRadar, cutoffVerdict,
} from '../src/core/rank.js';

test('1st-attempt semantics: only first official attempt counts for rank', () => {
  assert.equal(countsForRank({ attemptKind: 'official', isFirstAttempt: true }), true);
  assert.equal(countsForRank({ attemptKind: 'official', isFirstAttempt: false }), false);
  assert.equal(countsForRank({ attemptKind: 'practice', isFirstAttempt: true }), false);
  assert.equal(countsForRank({ attemptKind: 'sprint', isFirstAttempt: true }), false);
  assert.equal(countsForRank({ attemptKind: 'reattempt', isFirstAttempt: false }), false);
  assert.equal(countsForRank({ attemptKind: 'mistake_drill', isFirstAttempt: false }), false);
  // legacy rows (no kind/flag) stay eligible; garbage never counts
  assert.equal(countsForRank({}), true);
  assert.equal(countsForRank(null), false);
  assert.equal(attemptKindOf({ attemptKind: 'bogus' }), 'official');
});

test('classifyCompletion: first official burns the slot, practice never does', () => {
  assert.deepEqual(classifyCompletion({ mode: 'timed', priorAttempts: [], testId: 't1' }),
    { attemptKind: 'official', isFirstAttempt: true });
  const prior = [{ testId: 't1', attemptKind: 'official', isFirstAttempt: true }];
  assert.deepEqual(classifyCompletion({ mode: 'timed', priorAttempts: prior, testId: 't1' }),
    { attemptKind: 'official', isFirstAttempt: false });
  // a prior PRACTICE attempt does not consume the official first attempt
  const practiced = [{ testId: 't1', attemptKind: 'practice', isFirstAttempt: false }];
  assert.deepEqual(classifyCompletion({ mode: 'timed', priorAttempts: practiced, testId: 't1' }),
    { attemptKind: 'official', isFirstAttempt: true });
  assert.deepEqual(classifyCompletion({ mode: 'practice', priorAttempts: [], testId: 't1' }),
    { attemptKind: 'practice', isFirstAttempt: false });
  assert.deepEqual(classifyCompletion({ mode: 'sprint', priorAttempts: [], testId: 't1' }),
    { attemptKind: 'sprint', isFirstAttempt: false });
});

test('firstOfficialAttempts picks earliest official per user+test only', () => {
  const list = [
    { testId: 't1', attemptKind: 'official', isFirstAttempt: true, date: '2026-01-02T00:00:00Z' },
    { testId: 't1', attemptKind: 'official', isFirstAttempt: true, date: '2026-01-01T00:00:00Z' },
    { testId: 't1', attemptKind: 'practice', isFirstAttempt: false, date: '2025-12-31T00:00:00Z' },
    { testId: 't2', attemptKind: 'official', isFirstAttempt: false, date: '2026-01-03T00:00:00Z' },
  ];
  const picked = firstOfficialAttempts(list);
  assert.equal(picked.length, 1); // t1 earliest only; t2 excluded (not first)
  assert.equal(picked[0].date, '2026-01-01T00:00:00Z');
});

test('percentile: zero/one/multi fields, never NaN', () => {
  assert.equal(computePercentile(50, []), null);
  assert.equal(computePercentile(50, [50]), 0);
  assert.equal(computePercentile(80, [10, 50, 80, 90]), 50);
  assert.equal(computePercentile(95, [10, 50, 80, 90]), 100);
  assert.equal(computePercentile(NaN, [1, 2]), null);
  assert.equal(computePercentile(10, [NaN, undefined, 'x']), null);
});

test('rankFromField: score desc, tie-break lower time wins', () => {
  const field = [{ score: 90, timeSec: 3000 }, { score: 80, timeSec: 2000 }, { score: 80, timeSec: 2500 }];
  assert.equal(rankFromField(95, 4000, field), 1);
  assert.equal(rankFromField(80, 1800, field), 2); // beats both 80s on time
  assert.equal(rankFromField(80, 2200, field), 3); // loses to 2000s entry
  assert.equal(rankFromField(10, 100, field), 4);
  assert.equal(rankFromField(80, 2000, []), null);
});

test('summarizeField: 0 attempts → all nulls (no NaN); 1 attempt → sane', () => {
  const empty = summarizeField([]);
  assert.deepEqual(empty, { count: 0, avgScore: null, topScore: null, avgTimeSec: null, topTimeSec: null });
  const one = summarizeField([{ score: 42, timeSec: 900 }]);
  assert.deepEqual(one, { count: 1, avgScore: 42, topScore: 42, avgTimeSec: 900, topTimeSec: 900 });
  const many = summarizeField([{ score: 10, timeSec: 100 }, { score: 30, timeSec: 300 }, { score: bad() }]);
  assert.equal(many.count, 2);
  assert.equal(many.avgScore, 20);
  assert.equal(many.topScore, 30);
  assert.equal(many.topTimeSec, 300);
  function bad() { return { score: 'x', timeSec: NaN }; }
});

test('time buckets: fast/overtime/silly/sink/skipped classification', () => {
  assert.equal(overtimeThresholdSec(10), 60); // floor
  assert.equal(overtimeThresholdSec(45), 90);
  assert.equal(classifyTimeBucket({ selected: 1, correctIndex: 1, seconds: 10, avgSecPerQ: 20 }), 'fastCorrect');
  assert.equal(classifyTimeBucket({ selected: 1, correctIndex: 1, seconds: 120, avgSecPerQ: 20 }), 'overtimeCorrect');
  assert.equal(classifyTimeBucket({ selected: 0, correctIndex: 1, seconds: 5, avgSecPerQ: 20 }), 'sillyMistake');
  assert.equal(classifyTimeBucket({ selected: 0, correctIndex: 1, seconds: 90, avgSecPerQ: 20 }), 'timeSink');
  assert.equal(classifyTimeBucket({ selected: undefined, correctIndex: 1, seconds: 0 }), 'skipped');
  assert.equal(classifyTimeBucket({ selected: 0, correctIndex: 1, seconds: NaN, avgSecPerQ: NaN }), 'sillyMistake');
});

test('timeBuckets sums exactly to question count', () => {
  const qs = [{ id: 'a', correct_index: 0 }, { id: 'b', correct_index: 1 }, { id: 'c', correct_index: 2 }, { id: 'd', correct_index: 3 }];
  const attempt = { answers: { a: 0, b: 0, c: 2 }, questionTimes: { a: 5, b: 8, c: 200 }, avgTimeSec: 30 };
  const buckets = timeBuckets(attempt, qs);
  assert.deepEqual(buckets, { fastCorrect: 1, overtimeCorrect: 1, sillyMistake: 1, timeSink: 0, skipped: 1 });
  assert.equal(Object.values(buckets).reduce((s, v) => s + v, 0), 4);
  assert.deepEqual(timeBuckets({}, []), { fastCorrect: 0, overtimeCorrect: 0, sillyMistake: 0, timeSink: 0, skipped: 0 });
});

test('chapterRadar: weakest first, zero-attempt subjects last-safe, no NaN', () => {
  const qs = [
    { id: 'a', correct_index: 0, subject: 'Physics' },
    { id: 'b', correct_index: 1, subject: 'Physics' },
    { id: 'c', correct_index: 2, subject: 'English' },
  ];
  const attempt = { answers: { a: 0, b: 0 } }; // Physics 1/2, English skipped
  const rows = chapterRadar(attempt, qs, { marks: { positive: 3, negative: 1 } });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].subject, 'English'); // 0 attempted → accuracy 0 → weakest
  assert.equal(rows[0].accuracy, 0);
  assert.equal(rows[1].subject, 'Physics');
  assert.equal(rows[1].accuracy, 50);
  assert.equal(rows[1].score, 2); // 3 - 1
  assert.deepEqual(chapterRadar({}, []), []);
});

test('cutoffVerdict: cleared/missed/null benchmark', () => {
  assert.deepEqual(cutoffVerdict(72.5, 70), { cleared: true, diff: 2.5, benchmark: 70 });
  assert.deepEqual(cutoffVerdict(66, 70), { cleared: false, diff: 4, benchmark: 70 });
  assert.equal(cutoffVerdict(66, null), null);
  assert.equal(cutoffVerdict(66, undefined), null);
});
