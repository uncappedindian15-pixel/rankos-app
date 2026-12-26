import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeakDrill, findWeakDrillTests, getMistakeDrillFreeStatus } from '../src/core/weakDrill.js';
import { resolveAccess } from '../src/core/pass.js';

const tests = [
  { id: 'physics-1', subject: 'Physics', topic: 'Magnetism', is_free: true, questions: [{ id: 'q1' }] },
  { id: 'physics-paid', subject: 'Physics', topic: 'Optics', is_free: false, questions: [{ id: 'q2' }] },
  { id: 'maths-1', subject: 'Maths', topic: 'Algebra', is_free: true, questions: [{ id: 'q3' }] },
];

test('Practice Now selects only the requested subject and unlocked papers', () => {
  const matches = findWeakDrillTests(tests, 'Physics', (test) => test.is_free);
  assert.deepEqual(matches.map((test) => test.id), ['physics-1']);
});

test('weak drill builds a real CBT test with namespaced ids and a ten-question cap', async () => {
  const many = Array.from({ length: 12 }, (_, index) => ({ id: `q${index}` }));
  const now = Date.parse('2026-12-26T00:00:00Z');
  const drill = await buildWeakDrill({
    tests: [{ id: 'physics-1', subject: 'Physics', is_free: true }],
    subject: 'Physics',
    examId: 'aai-je-atc',
    isUnlocked: (test) => test.is_free,
    loadQuestions: async () => many,
    now,
  });
  assert.equal(drill.id, `weak-drill-${now}`);
  assert.equal(drill.exam_id, 'aai-je-atc');
  assert.equal(drill.subject, 'Physics');
  assert.equal(drill.questions.length, 10);
  assert.equal(drill.questions[0].id, 'physics-1__q0');
  assert.equal(drill.questions[0].sourceKey, 'physics-1__q0');
  assert.equal(drill.questions[0].sourceTestId, 'physics-1');
  assert.equal(drill.duration_minutes, 20);
});

test('weak drill excludes explicit cross-exam papers and survives a failed paper load', async () => {
  const drill = await buildWeakDrill({
    tests: [
      { id: 'other-exam', exam_id: 'afcat', subject: 'Physics', is_free: true },
      { id: 'broken-paper', exam_id: 'aai-je-atc', subject: 'Physics', is_free: true },
      { id: 'working-paper', exam_id: 'aai-je-atc', subject: 'Physics', is_free: true, questions: [{ id: 'ok' }] },
    ],
    subject: 'Physics',
    examId: 'aai-je-atc',
    loadQuestions: async (paper) => {
      if (paper.id === 'broken-paper') throw new Error('offline');
      return paper.questions || [];
    },
  });
  assert.equal(drill.exam_id, 'aai-je-atc');
  assert.deepEqual(drill.questions.map((question) => question.id), ['working-paper__ok']);
});

test('weak drill keeps a Pass source paper gated after the drill is built', async () => {
  const drill = await buildWeakDrill({
    tests: [{ id: 'paid-paper', subject: 'Physics', is_free: false }],
    subject: 'Physics',
    isUnlocked: () => true,
    loadQuestions: async () => [{ id: 'paid-q' }],
  });
  assert.equal(drill.is_free, false);
});

test('weak drill returns null instead of starting an empty test', async () => {
  let loaded = false;
  const drill = await buildWeakDrill({
    tests,
    subject: 'Physics',
    isUnlocked: () => false,
    loadQuestions: async () => { loaded = true; return tests[0].questions; },
  });
  assert.equal(drill, null);
  assert.equal(loaded, false);
});

test('weak drill reuses starter context for unlock and final free status', async () => {
  const now = Date.parse('2026-12-26T00:00:00Z');
  const context = { contentType: 'pyq_full', pyq_number: 2 };
  const source = { id: 'context-paper', subject: 'Physics', content_type: 'pyq_full', title: 'Paper 1' };
  const drill = await buildWeakDrill({
    tests: [source],
    subject: 'Physics',
    contextForTest: () => context,
    isUnlocked: (test, receivedContext) => resolveAccess({
      mode: 'manual_upi',
      test,
      context: receivedContext,
      subscription: { status: 'active', plan: 'pass_3m', ends_at: '2027-02-21T00:00:00Z' },
      nowMs: now,
    }).unlocked,
    loadQuestions: async () => [{ id: 'context-q' }],
    now,
  });
  assert.ok(drill);
  assert.equal(drill.is_free, false);
});

test('weak drill ignores unused paid papers when calculating free status', async () => {
  const drill = await buildWeakDrill({
    tests: [
      { id: 'free-paper', subject: 'Physics', is_free: true, questions: [{ id: 'free-q' }] },
      { id: 'unused-paid-paper', subject: 'Physics', is_free: false, questions: [] },
    ],
    subject: 'Physics',
    isUnlocked: () => true,
  });
  assert.ok(drill);
  assert.equal(drill.is_free, true);
  assert.deepEqual(drill.questions.map((question) => question.sourceKey), ['free-paper__free-q']);
});

test('Mistake Vault drill does not turn unknown or unattempted paid provenance into free content', () => {
  const paid = { id: 'paid-paper', is_free: false };
  const free = { id: 'free-paper', is_free: true };
  const mistakes = [{ testId: 'paid-paper', key: 'paid-paper__q1' }];
  assert.equal(getMistakeDrillFreeStatus({ mistakes, tests: [paid] }), false);
  assert.equal(getMistakeDrillFreeStatus({ mistakes: [{ testId: 'missing', key: 'missing__q1' }], tests: [free] }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper', status: 'completed', completionVerified: true }],
  }), true);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper', status: 'completed' }],
  }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper', status: 'in_progress' }],
  }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper' }],
  }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper', date: '2026-12-26T00:00:00.000Z' }],
  }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes,
    tests: [paid],
    attempts: [{ testId: 'paid-paper', status: 'completed', completionVerified: true, test_id: 'other-paper' }],
  }), false);
  assert.equal(getMistakeDrillFreeStatus({
    mistakes: [{ testId: 'free-paper', key: 'free-paper__q1' }],
    tests: [free],
  }), true);
});
