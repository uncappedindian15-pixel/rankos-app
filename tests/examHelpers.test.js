import test from 'node:test';
import assert from 'node:assert/strict';
import { extractQuestionSubject, getMockType, isSubjectWisePyq } from '../src/core/examHelpers.js';
import { SYLLABUS_SUMMARY } from '../src/core/exams.js';

test('official section names are never renamed', () => {
  for (const { subjects } of Object.values(SYLLABUS_SUMMARY)) {
    for (const { name } of subjects) assert.equal(extractQuestionSubject({ subject: name }), name);
  }
  assert.equal(extractQuestionSubject({ subject: 'Quantitative Aptitude' }), 'Quant');
});

test('content_type decides the kind of paper', () => {
  assert.equal(getMockType({ category: 'Mock', content_type: 'mock_full', total_questions: 50 }), 'full');
  assert.equal(getMockType({ category: 'Mock', content_type: 'block', total_questions: 20 }), 'chapter');
  assert.equal(isSubjectWisePyq({ category: 'PYQ', content_type: 'pyq_subject', subject: 'Reasoning & Numerical Ability' }), true);
  assert.equal(isSubjectWisePyq({ category: 'PYQ', content_type: 'pyq_full', subject: 'English' }), false);
});
