import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMS, EXAM_IDS, PAPERS, SYLLABUS_SUMMARY, getExamMarking, getPaperMarking } from '../src/core/exams.js';
import { getEffectiveMarking } from '../src/core/marking.js';

test('v2 registry locks exactly the 5 defence & aviation exams', () => {
  assert.deepEqual(EXAM_IDS, ['aai-je-atc', 'afcat', 'icg-cgcat', 'upsc-cds', 'upsc-nda']);
  assert.equal(EXAMS.length, 5);
  for (const exam of EXAMS) assert.equal(exam.category, 'Defence & Aviation');
});

test('official marking schemes incl. ICG CGCAT +4/-1 (Phase 0 audit bug)', () => {
  assert.deepEqual(getExamMarking('aai-je-atc'), { positive: 1, negative: 0 });
  assert.deepEqual(getExamMarking('afcat'), { positive: 3, negative: 1 });
  assert.deepEqual(getExamMarking('icg-cgcat'), { positive: 4, negative: 1 });
  assert.deepEqual(getPaperMarking('upsc-nda', 'nda-maths'), { positive: 2.5, negative: 0.83 });
  assert.deepEqual(getPaperMarking('upsc-nda', 'nda-gat'), { positive: 4, negative: 1.33 });
  for (const paperId of ['cds-eng', 'cds-gk']) {
    assert.deepEqual(getPaperMarking('upsc-cds', paperId), { positive: 0.833, negative: 0.278 });
  }
  assert.deepEqual(getPaperMarking('upsc-cds', 'cds-maths'), { positive: 1, negative: 0.333 });
});

test('paper shapes match official patterns (Qs/minutes)', () => {
  assert.deepEqual(PAPERS['upsc-nda'].map((p) => [p.questions, p.minutes]), [[120, 150], [150, 150]]);
  assert.deepEqual(PAPERS['upsc-cds'].map((p) => p.questions), [120, 120, 100]);
  assert.deepEqual(PAPERS['aai-je-atc'].map((p) => [p.questions, p.minutes]), [[120, 120]]);
});

test('per-test stored marks win over registry fallback', () => {
  assert.deepEqual(
    getEffectiveMarking({ exam_id: 'icg-cgcat', marks_positive: 4, marks_negative: 1 }),
    { positive: 4, negative: 1 }
  );
  assert.deepEqual(getEffectiveMarking({ exam_id: 'unknown-exam' }), { positive: 1, negative: 0 });
});

test('syllabus summaries carry chapter counts for all 5 exams', () => {
  assert.equal(SYLLABUS_SUMMARY['aai-je-atc'].totalChapters, 83);
  assert.equal(SYLLABUS_SUMMARY.afcat.totalChapters, 40);
  assert.equal(SYLLABUS_SUMMARY['icg-cgcat'].totalChapters, 52);
  assert.equal(SYLLABUS_SUMMARY['upsc-cds'].totalChapters, 36);
  assert.equal(SYLLABUS_SUMMARY['upsc-nda'].totalChapters, 31);
  for (const id of EXAM_IDS) assert.ok(SYLLABUS_SUMMARY[id].subjects.length > 0);
});
