import { EXAMS, getExamMarking } from '../../core/exams.js';
import { getChapterRegistryForExam } from '../../core/syllabi.js';

export function getAdminExamOptions(examId, chapterRegistry = {}) {
  const exam = EXAMS.find((item) => item.id === examId) || EXAMS[0];
  const registered = chapterRegistry[exam.id] || getChapterRegistryForExam(exam.id);
  const subjects = (registered?.subjects || []).map((subject) => ({
    ...subject,
    chapters: subject.chapters.map((chapter) => ({ priority: 'Core', ...chapter })),
  }));
  return { exam, subjects, marking: getExamMarking(exam.id), tracks: exam.tracks || [], papers: exam.papers || [] };
}
