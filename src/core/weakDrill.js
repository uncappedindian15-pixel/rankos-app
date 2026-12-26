import { isContentFree } from './pass.js';

/** Build the subject drill launched from Profile → Practice Now. */
export function findWeakDrillTests(
  tests,
  subject,
  isUnlocked = () => false,
  examId = null,
  contextForTest = () => ({}),
) {
  const topic = String(subject ?? '').trim().toLowerCase();
  if (!topic || !Array.isArray(tests)) return [];
  return tests.filter((test) => {
    if (!test || typeof test !== 'object') return false;
    // Explicit exam metadata prevents a same-named subject from another exam
    // entering the drill. Legacy rows without exam_id remain usable by the
    // pure helper; the app always supplies catalog rows with exam_id.
    if (examId && test.exam_id && test.exam_id !== examId) return false;
    const primaryTopic = String(test.topic || test.subject || 'General').trim().toLowerCase();
    const testSubject = String(test.subject || '').trim().toLowerCase();
    const matches = primaryTopic === topic || testSubject === topic;
    if (!matches) return false;
    try {
      const context = contextForTest(test);
      if (!context || typeof context !== 'object') return false;
      return Boolean(isUnlocked(test, context));
    } catch {
      // A failed access check must fail closed rather than expose a paper.
      return false;
    }
  });
}

/**
 * Load and cap a weak-subject drill. Question IDs are namespaced by their
 * source test so answers and mistake-vault keys cannot collide across papers.
 * Returns null when the topic has no accessible questions.
 */
export async function buildWeakDrill({
  tests = [],
  subject,
  examId,
  isUnlocked = () => false,
  isFree = (test, context) => isContentFree(test, context),
  contextForTest = () => ({}),
  loadQuestions = async (test) => (Array.isArray(test.questions) ? test.questions : []),
  now = Date.now(),
} = {}) {
  const contexts = new Map();
  const contextFor = (test) => {
    if (!contexts.has(test)) contexts.set(test, contextForTest(test));
    return contexts.get(test);
  };
  const matches = findWeakDrillTests(tests, subject, isUnlocked, examId, contextFor);
  const questions = [];
  const contributingTests = new Set();
  const sourceKeys = new Set();

  for (const test of matches) {
    // A source row without a stable id cannot produce a verifiable manifest.
    if (!test || String(test.id ?? '').trim() === '') continue;
    let loaded;
    try {
      loaded = await loadQuestions(test);
    } catch {
      // One unavailable paper should not prevent another accessible paper
      // from producing a useful drill.
      continue;
    }
    if (!Array.isArray(loaded)) continue;
    const context = contextFor(test);
    if (!context || typeof context !== 'object') continue;
    for (const question of loaded) {
      if (questions.length >= 10) break;
      if (!question || typeof question !== 'object') continue;
      const sourceQuestionId = String(question.id ?? '').trim();
      if (!sourceQuestionId) continue;
      const sourceKey = `${test.id}__${sourceQuestionId}`;
      if (sourceKeys.has(sourceKey)) continue;
      sourceKeys.add(sourceKey);
      questions.push({
        ...question,
        id: sourceKey,
        sourceKey,
        sourceTestId: test.id,
        sourceQuestionId,
      });
      contributingTests.add(test);
    }
    if (questions.length >= 10) break;
  }

  if (questions.length === 0) return null;
  return {
    id: `weak-drill-${now}`,
    isSynthetic: true,
    is_published: true,
    exam_id: examId || matches[0]?.exam_id || null,
    category: 'PYQ',
    title: `Weak Focus Drill: ${subject}`,
    subject,
    topic: subject,
    year: new Date(now).getFullYear(),
    // A drill is free only when every source paper that contributed questions
    // is free under the same context used for the unlock check. If it contains
    // a Pass paper, keep it Pass-gated so an old in-memory drill cannot outlive
    // the subscription that unlocked it. Unused/failed papers do not affect it.
    is_free: Array.from(contributingTests).every((test) => {
      try {
        return Boolean(isFree(test, contextFor(test)));
      } catch {
        return false;
      }
    }),
    // Metadata lets start/resume revalidate every contributing source row.
    // The question payload itself remains namespaced inside this drill.
    source_tests: Array.from(contributingTests).map((test) => ({
      id: test.id,
      exam_id: test.exam_id,
      is_free: test.is_free,
      is_published: test.is_published === true,
      version: test.version ?? 1,
    })),
    duration_minutes: Math.max(5, questions.length * 2),
    marks_positive: 2,
    marks_negative: 0,
    questions,
  };
}
