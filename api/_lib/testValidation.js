import crypto from 'node:crypto';
import { ApiError } from './http.js';
import { EXAM_MARKING_SCHEMES } from './testData.js';

function isObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function bilingual(value, label, required = true) {
  if (!required && value == null) return null;
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (isObject(value) && typeof value.en === 'string' && value.en.trim() && typeof value.hi === 'string' && value.hi.trim()) {
    return { en: value.en.trim(), hi: value.hi.trim() };
  }
  throw new ApiError(400, 'INVALID_TEST_JSON', `${label} must be a non-empty bilingual string or bilingual object.`);
}

function questionText(question, index) {
  return bilingual(question.question ?? question.stem ?? question.questionStem, `Question ${index + 1} stem`);
}

function normalizeCorrectIndex(question, index, optionCount) {
  const values = [question.correctOption, question.correct_option, question.correct_index, question.correctIndex]
    .filter((value) => value !== undefined);
  if (values.length !== 1 || values[0] === null || values[0] === '' || !Number.isInteger(Number(values[0]))) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Question ${index + 1} must have one integer correct option index.`);
  }
  const correctIndex = Number(values[0]);
  if (correctIndex < 0 || correctIndex >= optionCount) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Question ${index + 1} correct option is outside the options array.`);
  }
  return correctIndex;
}

function validateQuestion(question, index) {
  if (!isObject(question)) throw new ApiError(400, 'INVALID_TEST_JSON', `Question ${index + 1} must be an object.`);
  const text = questionText(question, index);
  const options = question.options;
  if (!isObject(options) || !Array.isArray(options.en) || !Array.isArray(options.hi) || options.en.length < 2 || options.en.length !== options.hi.length) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Question ${index + 1} options must have matching en/hi arrays.`);
  }
  if (options.en.some((option) => typeof option !== 'string' || !option.trim()) || options.hi.some((option) => typeof option !== 'string' || !option.trim())) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Question ${index + 1} contains an empty option.`);
  }
  const correctIndex = normalizeCorrectIndex(question, index, options.en.length);
  const solution = isObject(question.solution) ? question.solution : {};
  const explanation = bilingual(question.explanation ?? solution.detailed, `Question ${index + 1} explanation`);
  const shortTrick = bilingual(question.short_trick ?? solution.short_trick, `Question ${index + 1} short trick`);
  const examTrap = bilingual(question.exam_trap ?? solution.exam_trap, `Question ${index + 1} exam trap`);
  return {
    ...question,
    id: String(question.id || `q-${index + 1}`),
    question: text,
    options: { en: [...options.en], hi: [...options.hi] },
    correctIndex,
    explanation,
    shortTrick,
    examTrap
  };
}

function normalizeTest(test, index) {
  if (!isObject(test)) throw new ApiError(400, 'INVALID_TEST_JSON', `Test ${index + 1} must be an object.`);
  const id = String(test.id || test.testId || test.test_id || '').trim();
  if (!id || !/^[a-zA-Z0-9._:-]+$/.test(id)) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Test ${index + 1} needs a safe id.`);
  }
  if (!Array.isArray(test.questions) || test.questions.length === 0) {
    throw new ApiError(400, 'INVALID_TEST_JSON', `Test ${id} must contain a non-empty questions array.`);
  }
  const questions = test.questions.map(validateQuestion);
  return {
    ...test,
    id,
    testId: id,
    questions,
    title: String(test.title || id).trim(),
    exam_id: String(test.exam_id || test.examId || '').trim() || null,
    questionCount: questions.length
  };
}

function publicQuestion(question) {
  const blocked = new Set([
    'correct', 'correctIndex', 'correctOption', 'correct_option', 'correct_index',
    'answer', 'answerKey', 'answer_key', 'answerIndex', 'answer_index',
    'correctAnswer', 'correct_answer', 'correctAnswerIndex', 'solution', 'solutions',
    'explanation', 'short_trick', 'exam_trap', 'shortTrick', 'examTrap'
  ]);
  const isBlocked = (key) => blocked.has(key)
    || blocked.has(String(key).replace(/[\s-]/g, '_'))
    || /^(answer|correct)(_|$)/i.test(String(key).replace(/[\s-]/g, '_'));
  const stripPrivate = (value) => {
    if (Array.isArray(value)) return value.map(stripPrivate);
    if (!value || typeof value !== 'object') return value;
    const nestedSafe = {};
    Object.entries(value).forEach(([nestedKey, nestedValue]) => {
      if (!isBlocked(nestedKey)) nestedSafe[nestedKey] = stripPrivate(nestedValue);
    });
    return nestedSafe;
  };
  const safe = stripPrivate(question);
  safe.id = question.id;
  safe.question = question.question;
  safe.options = question.options;
  return safe;
}

function privateQuestion(question) {
  return {
    id: question.id,
    correctOption: question.correctIndex,
    explanation: question.explanation,
    short_trick: question.shortTrick,
    exam_trap: question.examTrap,
    subject: question.subject || question.section || null
  };
}

function resolvedMarking(test) {
  const fallback = EXAM_MARKING_SCHEMES[test.exam_id] || { positive: 1, negative: 0 };
  const positiveValue = Number(test.marks_positive);
  const negativeProvided = test.marks_negative !== undefined && test.marks_negative !== null && test.marks_negative !== '';
  const negativeValue = Number(test.marks_negative);
  return {
    positive: Number.isFinite(positiveValue) && positiveValue > 0 ? positiveValue : fallback.positive,
    negative: negativeProvided && Number.isFinite(negativeValue) && negativeValue >= 0 ? negativeValue : fallback.negative
  };
}

export function validateAndSplitTests(input) {
  let parsed = input;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      throw new ApiError(400, 'INVALID_TEST_JSON', 'Uploaded test JSON is not valid JSON.');
    }
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  if (list.length === 0) throw new ApiError(400, 'INVALID_TEST_JSON', 'At least one test is required.');
  const normalized = list.map(normalizeTest);
  return normalized.map((test) => {
    const marking = resolvedMarking(test);
    const publicArtifact = {
      id: test.id,
      testId: test.id,
      title: test.title,
      exam_id: test.exam_id,
      subject: test.subject || null,
      category: test.category || null,
      topic: test.topic || null,
      year: test.year ?? null,
      duration_minutes: Number(test.duration_minutes) || 30,
      marks_positive: marking.positive,
      marks_negative: marking.negative,
      isPaid: Boolean(test.isPaid || test.is_paid || test.paid),
      versionHash: crypto.createHash('sha256').update(JSON.stringify(test)).digest('hex').slice(0, 16),
      questionCount: test.questions.length,
      questions: test.questions.map(publicQuestion)
    };
    const privateArtifact = {
      id: test.id,
      testId: test.id,
      exam_id: test.exam_id,
      questions: test.questions.map(privateQuestion)
    };
    return { test, publicArtifact, privateArtifact };
  });
}
