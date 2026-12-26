import {
  getChapterRegistryForExam,
  matchItemToChapter,
  normalizeChapterKey,
} from './syllabi.js';

function positiveNumber(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function explicitChapterNumber(item) {
  const direct = positiveNumber(
    item?.chapter_number ?? item?.chapterNumber ?? item?.chapter_no ?? item?.chapterNo,
  );
  if (direct) return direct;
  if (Number.isInteger(item?.chapter_index) && item.chapter_index >= 0) return item.chapter_index + 1;
  if (Number.isInteger(item?.chapterIndex) && item.chapterIndex >= 0) return item.chapterIndex + 1;
  return null;
}

/**
 * Resolve registry context for display and routing without using a row's
 * position in a filtered list. Explicit chapter metadata wins. Registry
 * matching is metadata only; it is never evidence of free access.
 */
function registryChapterNumber(item, registry) {
  const explicit = explicitChapterNumber(item);
  if (explicit) return explicit;
  const subjects = Array.isArray(registry?.subjects) ? registry.subjects : [];
  if (subjects.length === 0) return null;

  const subjectKey = normalizeChapterKey(item?.subject);
  const matches = [];
  subjects.forEach((subject, subjectIndex) => {
    if (subjectKey && normalizeChapterKey(subject?.name) !== subjectKey) return;
    const chapters = Array.isArray(subject?.chapters) ? subject.chapters : [];
    chapters.forEach((chapter, chapterIndex) => {
      if (matchItemToChapter(item, chapter, subject?.name)) {
        matches.push({ subjectIndex, chapterNumber: chapterIndex + 1 });
      }
    });
  });

  // A chapter name can occur in more than one subject. If the row has no
  // subject and the possible numbers differ, guessing would route the row to
  // the wrong chapter. Equal numbers are safe for display/routing only; they
  // never determine free access.
  const numbers = [...new Set(matches.map((match) => match.chapterNumber))];
  return numbers.length === 1 ? numbers[0] : null;
}

/**
 * Build display/routing context for a catalog row. Access decisions use the
 * explicit database flags in testAccess.js, never this inferred chapter number.
 *
 * @param {object} item catalog row
 * @param {object} overrides explicit context (for example contentType or a
 *   chapter number already known by the screen), plus optional registry
 */
export function getContentAccessContext(item = {}, overrides = {}) {
  const { registry: suppliedRegistry, ...contextOverrides } = overrides || {};
  const context = { ...contextOverrides };
  const type = String(
    context.contentType
    || context.content_type
    || item?.content_type
    || item?.contentType
    || (Array.isArray(item?.cards) ? 'deck' : null)
    || (Array.isArray(item?.sections) ? 'note' : null)
    || '',
  ).toLowerCase();
  if (type) {
    context.contentType = type;
    context.content_type = context.content_type || type;
  }

  const examId = item?.exam_id || item?.examId || item?.exam || '';
  const registry = suppliedRegistry !== undefined
    ? suppliedRegistry
    : getChapterRegistryForExam(examId);
  const chapterNumber = explicitChapterNumber(item)
    || positiveNumber(context.chapterNumber ?? context.chapter_number)
    || registryChapterNumber(item, registry);
  if (chapterNumber) {
    context.chapterNumber = chapterNumber;
    context.chapter_number = chapterNumber;
  }
  return context;
}
