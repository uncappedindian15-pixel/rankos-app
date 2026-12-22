/**
 * RankVolt — marking resolution (Phase 1).
 *
 * Priority: explicit per-test marks (tests.positive_marks / negative_marks,
 * surfaced by the backend mapper as marks_positive / marks_negative)
 * → per-paper registry (core/exams.js, by test.paper or sections_meta)
 * → exam's first-paper default → +1 / 0.
 */
import { getExamMarking, getPaperMarking, PAPERS } from './exams.js';

/** Registry marking for an exam: explicit paper, else the paper that holds `subject`. */
export function getMarkingScheme(examId, paperId, subject) {
  const id = paperId || (PAPERS[examId] || []).find((p) => p.subjects?.includes(subject))?.id;
  return id ? getPaperMarking(examId, id) : getExamMarking(examId);
}

function paperIdFromTest(test) {
  if (test?.paper) return test.paper;
  const sections = Array.isArray(test?.sections_meta) ? test.sections_meta : [];
  const first = sections.find((s) => s && (s.paper || s.id));
  return first?.paper || first?.id || null;
}

export function getEffectiveMarking(test) {
  const fallback = getMarkingScheme(test?.exam_id, paperIdFromTest(test), test?.subject);
  const positive =
    typeof test?.marks_positive === 'number' && test.marks_positive > 0
      ? test.marks_positive
      : typeof test?.positive_marks === 'number' && test.positive_marks > 0
        ? test.positive_marks
        : fallback.positive;
  const negative =
    typeof test?.marks_negative === 'number' && test.marks_negative >= 0
      ? test.marks_negative
      : typeof test?.negative_marks === 'number' && test.negative_marks >= 0
        ? test.negative_marks
        : fallback.negative;
  return { positive, negative };
}

export function getTestQuestionCount(test) {
  if (!test) return 0;
  if (Array.isArray(test.questions) && test.questions.length > 0) return test.questions.length;
  if (typeof test.questionCount === 'number' && test.questionCount > 0) return test.questionCount;
  if (typeof test.total_questions === 'number' && test.total_questions > 0) return test.total_questions;
  return 0;
}
