import { EXAMS, SYLLABUS_SUMMARY, getExamMarking } from '../../core/exams.js';

export function getAdminExamOptions(examId, chapterRegistry = {}) {
  const exam = EXAMS.find((item) => item.id === examId) || EXAMS[0];
  const registered = chapterRegistry[exam.id];
  const subjects = registered?.subjects?.length
    ? registered.subjects.map((subject) => ({ ...subject, chapters: subject.chapters.map((chapter) => ({ ...chapter, slug: chapter.slug || `${exam.id}-${subject.name}-${chapter.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-') })) }))
    : (SYLLABUS_SUMMARY[exam.id]?.subjects || []).map((subject) => ({
        name: subject.name,
        chapters: Array.from({ length: subject.chapters }, (_, index) => {
          const name = `${subject.name} Topic ${index + 1}`;
          return { name, slug: `${exam.id}-${subject.name}-${index + 1}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), priority: 'Core' };
        }),
      }));
  return { exam, subjects, marking: getExamMarking(exam.id), tracks: exam.tracks || [], papers: exam.papers || [] };
}
