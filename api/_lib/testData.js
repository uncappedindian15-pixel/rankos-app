import { ApiError } from './http.js';
import { getAdminDb } from './firebaseAdmin.js';
import { isR2Configured, publicObjectUrl, readR2Json } from './r2Client.js';

export const EXAM_MARKING_SCHEMES = {
  'neet-ug': { positive: 4, negative: 1 },
  'jee-main': { positive: 4, negative: 1 },
  'jee-advanced': { positive: 4, negative: 1 },
  'ssc-cgl': { positive: 2, negative: 0.5 },
  'ssc-chsl': { positive: 2, negative: 0.5 },
  'ssc-cpo': { positive: 1, negative: 0.25 },
  'ssc-mts': { positive: 3, negative: 1 },
  'ssc-gd': { positive: 2, negative: 0.25 },
  'ssc-je': { positive: 1, negative: 0.25 },
  'ssc-steno': { positive: 1, negative: 0.25 },
  'sbi-po': { positive: 1, negative: 0.25 },
  'sbi-clerk': { positive: 1, negative: 0.25 },
  'ibps-po': { positive: 1, negative: 0.25 },
  'ibps-clerk': { positive: 1, negative: 0.25 },
  'ibps-rrb-po': { positive: 1, negative: 0.25 },
  'rbi-grade-b': { positive: 1, negative: 0.25 },
  'lic-aao': { positive: 1, negative: 0 },
  'rrb-ntpc': { positive: 1, negative: 0.33 },
  'rrb-alp': { positive: 1, negative: 0.33 },
  'rrb-je': { positive: 1, negative: 0.33 },
  'rrb-group-d': { positive: 1, negative: 0.33 },
  'upsc-cds': { positive: 1, negative: 0.33 },
  afcat: { positive: 3, negative: 1 },
  'upsc-nda': { positive: 2.5, negative: 0.83 },
  'capf-ac': { positive: 2, negative: 0.66 },
  'aai-je-atc': { positive: 1, negative: 0 },
  'upsc-cse': { positive: 2, negative: 0.66 },
  ctet: { positive: 1, negative: 0 }
};

export function effectiveMarking(test = {}) {
  const fallback = EXAM_MARKING_SCHEMES[test.exam_id || test.examId] || { positive: 1, negative: 0 };
  const positive = Number(test.marks_positive);
  const negative = Number(test.marks_negative);
  const negativeProvided = test.marks_negative !== undefined && test.marks_negative !== null && test.marks_negative !== '';
  return {
    positive: Number.isFinite(positive) && positive > 0 ? positive : fallback.positive,
    negative: negativeProvided && Number.isFinite(negative) && negative >= 0 ? negative : fallback.negative
  };
}

export function normalizeSubject(question = {}, fallback = 'General') {
  const raw = String(question.section || question.subject || '').trim() || fallback;
  const low = raw.toLowerCase();
  if (low.startsWith('english')) return 'English';
  if (low === 'gk' || low.includes('general knowledge') || low.includes('general awareness')) return 'GK';
  if (low.includes('reason') || low.includes('intelligence')) return 'Reasoning';
  if (low.includes('quant') || low.includes('aptitude') || low.includes('numerical')) return 'Quant';
  if (low.includes('phys')) return 'Physics';
  if (low.includes('math')) return 'Maths';
  if (low.includes('chem')) return 'Chemistry';
  if (low.includes('bio')) return 'Biology';
  return raw;
}

const PRIVATE_KEYS = new Set([
  'correct', 'correct_index', 'correctOption', 'correct_option', 'correctIndex', 'answer', 'answerKey',
  'answer_key', 'answerIndex', 'answer_index', 'correctAnswer', 'correct_answer', 'correctAnswerIndex',
  'solution', 'solutions', 'explanation', 'short_trick', 'exam_trap', 'shortTrick', 'examTrap'
]);

function isPrivateKey(key) {
  const normalized = String(key).replace(/[\s-]/g, '_');
  return PRIVATE_KEYS.has(key) || PRIVATE_KEYS.has(normalized) || /^(answer|correct)(_|$)/i.test(normalized);
}

function stripPrivate(value) {
  if (Array.isArray(value)) return value.map(stripPrivate);
  if (!value || typeof value !== 'object') return value;
  const safe = {};
  Object.entries(value).forEach(([key, nested]) => {
    if (!isPrivateKey(key)) safe[key] = stripPrivate(nested);
  });
  return safe;
}

function publicQuestion(question = {}, index) {
  const stripped = stripPrivate(question);
  const result = stripped && typeof stripped === 'object' && !Array.isArray(stripped) ? stripped : {};
  result.id = question?.id || `q-${index + 1}`;
  return result;
}

export function sanitizePublicTest(test = {}) {
  const { questions = [], ...metadata } = test;
  const safeMetadata = stripPrivate(metadata);
  return {
    ...safeMetadata,
    id: test.id || test.testId,
    testId: test.testId || test.id,
    questions: Array.isArray(questions) ? questions.map(publicQuestion) : []
  };
}

function normalizeQuestionKey(question = {}, index) {
  const correct = question.correctOption ?? question.correct_option ?? question.correct_index ?? question.correctIndex;
  const parsedCorrect = correct === null || correct === '' || correct === undefined ? NaN : Number(correct);
  return {
    id: String(question.id || `q-${index + 1}`),
    correctOption: parsedCorrect,
    explanation: question.explanation ?? question.solution?.detailed ?? question.solution?.explanation ?? null,
    short_trick: question.short_trick ?? question.shortTrick ?? question.solution?.short_trick ?? question.solution?.shortTrick ?? null,
    exam_trap: question.exam_trap ?? question.examTrap ?? question.solution?.exam_trap ?? question.solution?.examTrap ?? null,
    subject: question.subject || question.section || null
  };
}

export function normalizeAnswerKey(data = {}) {
  const questions = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(questions)) return null;
  return {
    ...data,
    questions: questions.map(normalizeQuestionKey)
  };
}

async function firestoreDoc(db, collectionName, id) {
  if (!db) return null;
  const snap = await db.collection(collectionName).doc(id).get();
  return snap.exists ? { id: snap.id, ...snap.data() } : null;
}

export async function loadTestMetadata(testId, db = getAdminDb()) {
  const meta = await firestoreDoc(db, 'test_meta', testId);
  if (meta) return meta;
  return firestoreDoc(db, 'tests', testId);
}

function hasQuestions(test) {
  return Array.isArray(test?.questions) && test.questions.length > 0;
}

function artifactPath(metadata, field, fallback) {
  const path = String(metadata?.[field] || '').trim();
  return path || fallback;
}

export async function loadPublicTest(testId, db = getAdminDb(), metadata = null) {
  const meta = metadata || await loadTestMetadata(testId, db);
  const publicPath = artifactPath(meta, 'publicPath', `${testId}.public.json`);
  if (isR2Configured('public')) {
    try {
      const fromR2 = await readR2Json(publicPath, 'public');
      if (fromR2) return sanitizePublicTest(fromR2);
    } catch (error) {
      console.warn('[RANKOS API] R2 public paper fallback:', error?.message || error);
    }
  }
  if (hasQuestions(meta)) return sanitizePublicTest(meta);
  // The legacy tests collection may contain the full public pack when test_meta only
  // contains catalog metadata. It is sanitized before it ever leaves the server.
  const legacy = await firestoreDoc(db, 'tests', testId);
  return legacy ? sanitizePublicTest(legacy) : (meta ? sanitizePublicTest(meta) : null);
}

export async function loadPrivateAnswerKey(testId, db = getAdminDb(), metadata = null) {
  const meta = metadata || await loadTestMetadata(testId, db);
  const privatePath = artifactPath(meta, 'privatePath', `${testId}.private.json`);
  if (isR2Configured('private')) {
    try {
      const fromR2 = await readR2Json(privatePath, 'private');
      if (fromR2) return normalizeAnswerKey(fromR2);
    } catch (error) {
      console.warn('[RANKOS API] R2 private answer-key fallback:', error?.message || error);
    }
  }
  for (const collectionName of ['test_private', 'test_keys', 'private_tests']) {
    const fallback = await firestoreDoc(db, collectionName, testId);
    if (fallback) return normalizeAnswerKey(fallback);
  }
  return null;
}

export function testPublicUrl(testId, publicPath = null) {
  return publicObjectUrl(publicPath || `${testId}.public.json`);
}

export function assertAnswerKey(answerKey, testId) {
  if (!answerKey?.questions?.length) {
    throw new ApiError(503, 'ANSWER_KEY_UNAVAILABLE', `Answer key for ${testId} is not available yet.`);
  }
  answerKey.questions.forEach((question, index) => {
    if (!Number.isInteger(question.correctOption) || question.correctOption < 0) {
      throw new ApiError(502, 'INVALID_ANSWER_KEY', `Answer key question ${index + 1} is invalid.`);
    }
  });
  return answerKey;
}
