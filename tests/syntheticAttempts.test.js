import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMistakePracticeTest,
  getMistakeSourceReference,
  getMistakeSourceTestIds,
  getSyntheticQuestionSources,
} from '../src/core/syntheticAttempts.js';

const FREE = '11111111-1111-4111-8111-111111111111';
const PAID = '22222222-2222-4222-8222-222222222222';
const MISSING = '33333333-3333-4333-8333-333333333333';
const originalQuestion = (id, stem = `Original ${id}`, correctIndex = 0) => ({
  id,
  question: { en: stem },
  correct_index: correctIndex,
});
const snapshot = (id) => ({
  id,
  question: { en: `Tampered vault snapshot ${id}` },
  correct_index: 99,
  sourceTestId: PAID,
  sourceQuestionId: 'forged-source-id',
});
const freeSource = {
  id: FREE,
  exam_id: 'afcat',
  subject: 'English',
  is_free: true,
  is_published: true,
  questions: [originalQuestion('q1')],
};
const paidSource = {
  id: PAID,
  exam_id: 'afcat',
  subject: 'English',
  is_free: false,
  is_published: true,
  questions: [originalQuestion('q2', 'Original paid q2', 1)],
};
const catalog = [freeSource, paidSource];

test('synthetic manifests require a complete unique source mapping', () => {
  const testRow = {
    id: 'weak-drill-1',
    source_tests: [{ id: FREE }],
    questions: [{ id: 'weak-drill-1__q1', sourceKey: 'weak-drill-1__q1', sourceTestId: FREE, sourceQuestionId: 'q1' }],
  };
  assert.deepEqual(getSyntheticQuestionSources(testRow), [
    { id: 'weak-drill-1__q1', sourceTestId: FREE, sourceQuestionId: 'q1' },
  ]);
  assert.equal(getSyntheticQuestionSources({ ...testRow, questions: [{ id: 'weak-drill-1__q1' }] }), null);
  assert.equal(getSyntheticQuestionSources({ ...testRow, questions: [testRow.questions[0], testRow.questions[0]] }), null);
});

test('mistake replay uses original payloads and only accessible sources', () => {
  const mistakes = [
    { key: `${FREE}__q1`, testId: FREE, question: snapshot('q1') },
    { key: `${PAID}__q2`, testId: PAID, question: snapshot('q2') },
    { key: `${MISSING}__q3`, testId: MISSING, question: snapshot('q3') },
    { key: 'weak-drill-old__q4', testId: 'weak-drill-old', question: snapshot('q4') },
  ];
  const freeOnly = buildMistakePracticeTest(mistakes, catalog);
  assert.equal(freeOnly.test.questions.length, 1);
  assert.equal(freeOnly.test.questions[0].question.en, 'Original q1');
  assert.equal(freeOnly.test.questions[0].correct_index, 0);
  assert.equal(freeOnly.test.questions[0].sourceTestId, FREE);
  assert.equal(freeOnly.skipped, 3);
  assert.equal(freeOnly.test.is_free, true);

  const withPass = buildMistakePracticeTest(mistakes, catalog, { hasPass: true });
  assert.deepEqual(withPass.test.questions.map((item) => item.sourceTestId), [FREE, PAID]);
  assert.deepEqual(withPass.test.questions.map((item) => item.question.en), ['Original q1', 'Original paid q2']);
  assert.equal(withPass.test.is_free, false);
  assert.equal(withPass.skipped, 2);
  assert.deepEqual(getSyntheticQuestionSources(withPass.test).map((item) => item.sourceQuestionId), ['q1', 'q2']);
});

test('vault provenance cannot be forged through snapshot fields or a mismatched row', () => {
  const mismatched = {
    key: `${FREE}__q1`,
    testId: PAID,
    question: snapshot('q1'),
  };
  assert.equal(getMistakeSourceReference(mismatched), null);
  assert.equal(buildMistakePracticeTest([mismatched], catalog).test, null);

  // Injected snapshot source fields are ignored; the vault key and original
  // payload determine the drill, not the snapshot's answer key or source ids.
  const validPointer = { key: `${FREE}__q1`, testId: FREE, question: snapshot('q1') };
  const result = buildMistakePracticeTest([validPointer], catalog);
  assert.equal(result.test.questions[0].question.en, 'Original q1');
  assert.equal(result.test.questions[0].sourceQuestionId, 'q1');
  assert.deepEqual(getMistakeSourceTestIds([validPointer, mismatched]), [FREE]);
});

test('mistake replay returns no test when every source is unavailable', () => {
  const result = buildMistakePracticeTest([
    { key: `${PAID}__q2`, testId: PAID, question: snapshot('q2') },
  ], catalog);
  assert.equal(result.test, null);
  assert.equal(result.skipped, 1);
});
