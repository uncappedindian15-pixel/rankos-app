import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_IDS, PAPERS, SYLLABUS_SUMMARY } from '../src/core/exams.js';
import { getChapterRegistryForExam, matchItemToChapter } from '../src/core/syllabi.js';
import { localizeChapter, localizeSubject } from '../src/core/chapterHindi.js';

test('summary counts mirror every chapter registry', () => {
  for (const examId of EXAM_IDS) {
    const registry = getChapterRegistryForExam(examId);
    const summary = SYLLABUS_SUMMARY[examId];
    assert.deepEqual(
      registry.subjects.map((s) => [s.name, s.chapters.length]),
      summary.subjects.map((s) => [s.name, s.chapters]),
      examId,
    );
    const total = summary.subjects.reduce((sum, s) => sum + s.chapters, 0);
    assert.equal(summary.totalChapters, total, examId);
    if (registry.totalChapters !== undefined) assert.equal(registry.totalChapters, total, examId);
  }
});

test('every chapter has a unique slug, a Hindi name and matches only itself', () => {
  for (const examId of EXAM_IDS) {
    for (const subject of getChapterRegistryForExam(examId).subjects) {
      assert.notEqual(localizeSubject(subject.name, 'hi'), subject.name, subject.name);
      assert.equal(new Set(subject.chapters.map((c) => c.slug)).size, subject.chapters.length);
      for (const chapter of subject.chapters) {
        assert.notEqual(localizeChapter(chapter.name, 'hi'), chapter.name, chapter.name);
        const first = subject.chapters.find((c) => matchItemToChapter({ chapter: chapter.name, subject: subject.name }, c, subject.name));
        assert.equal(first, chapter, `${examId}: ${chapter.name}`);
      }
    }
  }
});

test('multi-paper exams assign every subject to exactly one paper', () => {
  for (const examId of EXAM_IDS.filter((id) => PAPERS[id].length > 1)) {
    for (const subject of getChapterRegistryForExam(examId).subjects) {
      assert.equal(PAPERS[examId].filter((p) => p.subjects?.includes(subject.name)).length, 1, `${examId}: ${subject.name}`);
    }
  }
});
