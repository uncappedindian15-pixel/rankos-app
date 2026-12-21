import { describe, expect, it } from 'vitest';
import { EXAMS, SYLLABUS_SUMMARY, needsExamSelection } from '../src/core/exams.js';
import { getAdminExamOptions } from '../src/features/admin/adminExamOptions.js';

describe('exam-driven admin selectors and session routing', () => {
  it('cascades exam to a valid subject and chapter for all five exams', () => {
    for (const exam of EXAMS) {
      const options = getAdminExamOptions(exam.id);
      expect(options.subjects.length).toBeGreaterThan(0);
      expect(options.subjects.map((subject) => subject.name)).toEqual(SYLLABUS_SUMMARY[exam.id].subjects.map((subject) => subject.name));
      for (const subject of options.subjects) {
        expect(subject.chapters.length).toBeGreaterThan(0);
        expect(subject.chapters.every((chapter) => chapter.slug && chapter.name)).toBe(true);
      }
    }
  });
  it('routes null and legacy neet-ug profiles to the exam picker', () => {
    expect(needsExamSelection({ selected_exam: null })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'neet-ug' })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'aai-je-atc' })).toBe(false);
  });
});
