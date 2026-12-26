import { canStartTest, isFreeTest } from './testAccess.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value) {
  return value == null ? '' : String(value);
}

function validSourceId(value) {
  return UUID_PATTERN.test(text(value));
}

function sourceReferenceFromKey(key) {
  const value = text(key);
  const separator = value.indexOf('__');
  if (separator <= 0) return null;
  const sourceTestId = value.slice(0, separator);
  const sourceQuestionId = value.slice(separator + 2);
  if (!validSourceId(sourceTestId) || !sourceQuestionId) return null;
  return { sourceTestId, sourceQuestionId };
}

/**
 * A vault row is only a pointer to a real source question. Never use the
 * snapshot's text, answer key, or injected source fields as grading metadata.
 * The key must contain a UUID source id and a non-empty original question id;
 * if the row also has a real test_id, the two identities must agree.
 */
export function getMistakeSourceReference(mistake) {
  if (!mistake || typeof mistake !== 'object') return null;
  const reference = sourceReferenceFromKey(mistake.key);
  if (!reference) return null;
  const rowTestId = text(mistake.testId);
  if (validSourceId(rowTestId) && rowTestId !== reference.sourceTestId) return null;
  return {
    ...reference,
    drillId: `${reference.sourceTestId}__${reference.sourceQuestionId}`,
  };
}

/** Source ids needed to load original payloads before constructing a drill. */
export function getMistakeSourceTestIds(mistakes) {
  const ids = new Set();
  (Array.isArray(mistakes) ? mistakes : []).forEach((mistake) => {
    const reference = getMistakeSourceReference(mistake);
    if (reference) ids.add(reference.sourceTestId);
  });
  return [...ids];
}

function sourceFromKey(question, sourceTests) {
  const key = text(question?.sourceKey);
  if (!key) return null;
  const source = sourceTests.find((row) => row?.id && key.startsWith(`${row.id}__`));
  if (!source) return null;
  return {
    sourceTestId: text(source.id),
    sourceQuestionId: key.slice(text(source.id).length + 2),
  };
}

/**
 * Return the server-verification manifest for a synthetic paper. Every drill
 * question must identify both its source row and original question id. Returning
 * null for an incomplete manifest is intentional: silently grading a subset
 * could award XP for questions the student did not actually receive.
 */
export function getSyntheticQuestionSources(test) {
  if (!test || !Array.isArray(test.questions) || test.questions.length === 0) return null;
  const sourceTests = Array.isArray(test.source_tests) ? test.source_tests : [];
  const sources = [];
  const drillIds = new Set();
  const sourceKeys = new Set();

  for (const question of test.questions) {
    if (!question || typeof question !== 'object') return null;
    const drillId = text(question.id);
    let sourceTestId = text(question.sourceTestId);
    let sourceQuestionId = text(question.sourceQuestionId);
    if (!sourceTestId || !sourceQuestionId) {
      const derived = sourceFromKey(question, sourceTests);
      sourceTestId ||= derived?.sourceTestId || '';
      sourceQuestionId ||= derived?.sourceQuestionId || '';
    }
    if (!drillId || !validSourceId(sourceTestId) || !sourceQuestionId || drillIds.has(drillId)) return null;
    const sourceKey = `${sourceTestId}::${sourceQuestionId}`;
    if (sourceKeys.has(sourceKey)) return null;
    drillIds.add(drillId);
    sourceKeys.add(sourceKey);
    sources.push({ id: drillId, sourceTestId, sourceQuestionId });
  }
  return sources;
}

/**
 * Build a mistake drill only from original payloads in accessible source rows.
 * The vault snapshot is deliberately not spread into the drill: it remains
 * own-row display data, but cannot become a grading key or replace the original
 * question. This helper does not change the vault's own-row read policy.
 */
export function buildMistakePracticeTest(mistakes, tests, {
  hasPass = false,
  isOwner = false,
} = {}) {
  const catalog = Array.isArray(tests) ? tests : [];
  const questions = [];
  const sourceTests = new Map();
  let skipped = 0;

  for (const mistake of Array.isArray(mistakes) ? mistakes : []) {
    const reference = getMistakeSourceReference(mistake);
    if (!reference) {
      skipped += 1;
      continue;
    }
    const source = catalog.find((row) => row?.id === reference.sourceTestId);
    if (!source || !Array.isArray(source.questions) || !canStartTest(source, {
      hasPass,
      isOwner,
      publishedTests: catalog,
    })) {
      skipped += 1;
      continue;
    }
    const original = source.questions.find((question) => (
      question && typeof question === 'object'
      && String(question.id) === reference.sourceQuestionId
      && typeof question.correct_index === 'number'
      && Number.isFinite(question.correct_index)
    ));
    if (!original) {
      skipped += 1;
      continue;
    }
    if (questions.some((item) => item.id === reference.drillId)) {
      skipped += 1;
      continue;
    }
    questions.push({
      ...original,
      id: reference.drillId,
      sourceKey: reference.drillId,
      sourceTestId: reference.sourceTestId,
      sourceQuestionId: reference.sourceQuestionId,
      subject: source.subject || original.subject || mistake.subject || 'General',
      chapter: source.chapter || original.chapter || mistake.topic || '',
    });
    sourceTests.set(source.id, source);
  }

  if (questions.length === 0) return { test: null, skipped };
  const sources = [...sourceTests.values()];
  const examIds = new Set(sources.map((source) => text(source.exam_id)).filter(Boolean));
  const examId = examIds.size === 1 ? [...examIds][0] : null;
  return {
    skipped,
    test: {
      id: 'mistakes-practice',
      isSynthetic: true,
      is_published: true,
      is_free: sources.every((source) => isFreeTest(source)),
      exam_id: examId,
      category: 'PYQ',
      title: 'Mistake Vault Drill',
      subject: 'Revision',
      topic: 'Mistake Vault',
      duration_minutes: Math.max(5, questions.length * 2),
      marks_positive: 2,
      marks_negative: 0,
      positive_marks: 2,
      negative_marks: 0,
      source_tests: sources.map((source) => ({
        id: source.id,
        exam_id: source.exam_id,
        is_free: source.is_free,
        is_published: source.is_published === true,
        version: source.version ?? 1,
      })),
      questions,
    },
  };
}
