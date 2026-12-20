import crypto from 'node:crypto';
import { z } from 'zod';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { ApiError, asFiniteNumber, cleanId, methodGuard, parseInput, readJson, requireObject, sendError, sendJson } from './_lib/http.js';
import { requireAdminDb, Timestamp, verifyAuth } from './_lib/firebaseAdmin.js';
import { assertAnswerKey, effectiveMarking, loadPrivateAnswerKey, loadPublicTest, loadTestMetadata, normalizeSubject } from './_lib/testData.js';

const submitSchema = z.object({
  testId: z.string().trim().min(1).max(180),
  attemptId: z.string().max(180).optional(),
  responses: z.record(z.unknown()).optional(),
  perQuestionSeconds: z.record(z.unknown()).optional(),
  tabSwitchCount: z.number().finite().min(0).max(10000).optional()
}).passthrough();

function timestampMs(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return Date.parse(value) || 0;
}

function median(values) {
  const sorted = values.filter((value) => Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function numberTimeMap(value) {
  if (!value || typeof value !== 'object') return {};
  const result = {};
  Object.entries(value).slice(0, 500).forEach(([key, seconds]) => {
    const parsed = Math.max(0, Math.min(86400, Math.round(asFiniteNumber(seconds, 0))));
    result[String(key).slice(0, 180)] = parsed;
  });
  return result;
}

function normalizedResponse(value) {
  if (value && typeof value === 'object') return value.selectedIndex ?? value.optionIndex ?? value.answer;
  return value;
}

function normalizedResponses(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result = {};
  Object.entries(value).slice(0, 500).forEach(([key, answer]) => {
    const parsed = Number(normalizedResponse(answer));
    if (Number.isInteger(parsed) && parsed >= 0 && parsed < 32) result[String(key).slice(0, 180)] = parsed;
  });
  return result;
}

function safeAttemptId(uid, testId, supplied) {
  const raw = String(supplied || `attempt_${Date.now()}`).slice(0, 180);
  const digest = crypto.createHash('sha256').update(`${uid}|${testId}|${raw}`).digest('hex').slice(0, 36);
  return `server_${digest}`;
}

function publicQuestion(question = {}, index) {
  return {
    ...question,
    id: String(question.id || `q-${index + 1}`)
  };
}

function resultQuestion(publicQ, answerQ, selectedIndex, questionSeconds) {
  const correctIndex = Number(answerQ.correctOption);
  const explanation = answerQ.explanation ?? publicQ.explanation ?? publicQ.solution?.detailed ?? null;
  const shortTrick = answerQ.short_trick ?? publicQ.short_trick ?? publicQ.solution?.short_trick ?? null;
  const examTrap = answerQ.exam_trap ?? publicQ.exam_trap ?? publicQ.solution?.exam_trap ?? null;
  return {
    ...publicQuestion(publicQ),
    correct_index: correctIndex,
    selected_index: selectedIndex === undefined ? null : selectedIndex,
    is_correct: selectedIndex !== undefined && selectedIndex === correctIndex,
    timeSec: questionSeconds || 0,
    solution: {
      detailed: explanation,
      short_trick: shortTrick,
      exam_trap: examTrap
    }
  };
}

function buildMistakeQuestion(item) {
  return {
    ...item.question,
    correct_index: item.correctIndex,
    solution: item.solution
  };
}

function scoreSubmission({ metadata, publicTest, answerKey, responses, perQuestionSeconds }) {
  const marking = effectiveMarking(metadata || publicTest || {});
  const publicQuestions = Array.isArray(publicTest?.questions) ? publicTest.questions : [];
  const publicMap = new Map(publicQuestions.map((question, index) => [String(question.id || `q-${index + 1}`), question]));
  const questions = answerKey.questions;
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let totalSeconds = 0;
  const records = [];
  const subjectMap = new Map();

  questions.forEach((answerQ, index) => {
    const id = String(answerQ.id || `q-${index + 1}`);
    const selected = responses[id];
    const questionSeconds = perQuestionSeconds[id] || 0;
    const publicQ = publicMap.get(id) || { id };
    const subject = normalizeSubject(publicQ, normalizeSubject(answerQ, metadata?.subject || 'General'));
    const attempted = selected !== undefined;
    const isCorrect = attempted && selected === answerQ.correctOption;
    if (!attempted) skipped += 1;
    else if (isCorrect) correct += 1;
    else wrong += 1;
    totalSeconds += questionSeconds;

    const bucket = subjectMap.get(subject) || { subject, total: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, timeSec: 0 };
    bucket.total += 1;
    bucket.timeSec += questionSeconds;
    if (!attempted) bucket.skipped += 1;
    else {
      bucket.attempted += 1;
      if (isCorrect) bucket.correct += 1;
      else bucket.wrong += 1;
    }
    subjectMap.set(subject, bucket);

    records.push({
      id,
      subject,
      selectedIndex: selected,
      correctIndex: answerQ.correctOption,
      isCorrect,
      attempted,
      seconds: questionSeconds,
      question: resultQuestion(publicQ, answerQ, selected, questionSeconds),
      solution: {
        detailed: answerQ.explanation || null,
        short_trick: answerQ.short_trick || null,
        exam_trap: answerQ.exam_trap || null
      }
    });
  });

  const attemptedCount = correct + wrong;
  const score = Number((correct * marking.positive - wrong * marking.negative).toFixed(2));
  const maxScore = Number((questions.length * marking.positive).toFixed(2));
  const scorePct = maxScore > 0 ? Math.max(0, Math.round((score / maxScore) * 100)) : 0;
  const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
  const questionTimes = Object.fromEntries(records.map((record) => [record.id, record.seconds]));
  const subjectBreakdown = Array.from(subjectMap.values()).map((bucket) => {
    const subjectScore = Number((bucket.correct * marking.positive - bucket.wrong * marking.negative).toFixed(2));
    const subjectMax = Number((bucket.total * marking.positive).toFixed(2));
    return {
      ...bucket,
      score: subjectScore,
      maxScore: subjectMax,
      scorePct: subjectMax > 0 ? Math.max(0, Math.round((subjectScore / subjectMax) * 100)) : 0,
      accuracy: bucket.attempted > 0 ? Math.round((bucket.correct / bucket.attempted) * 100) : 0,
      avgSec: bucket.attempted > 0 ? Math.round(bucket.timeSec / bucket.attempted) : null
    };
  });
  const slowestQuestions = records
    .filter((record) => record.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 5)
    .map(({ id, subject, seconds, question }) => ({ id, subject, seconds, question: question.question }));

  return {
    records,
    questionTimes,
    subjectBreakdown,
    slowestQuestions,
    questions: records.map((record) => record.question),
    answers: responses,
    score,
    maxScore,
    scorePct,
    marksPositive: marking.positive,
    marksNegative: marking.negative,
    correct,
    wrong,
    skipped,
    accuracy,
    avgTimeSec: Math.round(totalSeconds / Math.max(1, questions.length)),
    attemptedCount,
    medianTimeSec: median(records.filter((record) => record.attempted).map((record) => record.seconds))
  };
}

function antiCheat({ result, tabSwitchCount }) {
  const relevant = result.records.filter((record) => {
    const subject = String(record.subject || '').toLowerCase();
    return record.attempted && record.seconds > 0 && (subject.includes('quant') || subject.includes('phys'));
  });
  const relevantAccuracy = relevant.length > 0
    ? (relevant.filter((record) => record.isCorrect).length / relevant.length) * 100
    : 0;
  const fastTechnicalPattern = relevant.length >= 3 && relevantAccuracy > 85 && median(relevant.map((record) => record.seconds)) < 4;
  const excessiveTabs = Math.max(0, Math.round(asFiniteNumber(tabSwitchCount, 0))) >= 6;
  return {
    shadowBanned: fastTechnicalPattern || excessiveTabs,
    reason: fastTechnicalPattern ? 'fast_technical_accuracy' : excessiveTabs ? 'excessive_tab_switches' : null,
    tabSwitchCount: Math.max(0, Math.round(asFiniteNumber(tabSwitchCount, 0)))
  };
}

function clientAttempt(attempt = {}) {
  const { shadowBanned: _shadowBanned, shadowBanReason: _shadowBanReason, ...safeAttempt } = attempt;
  return safeAttempt;
}

function attemptSummary(attempt) {
  return {
    id: attempt.id,
    testId: attempt.testId,
    examId: attempt.examId,
    testTitle: attempt.testTitle,
    score: attempt.score,
    maxScore: attempt.maxScore,
    scorePct: attempt.scorePct,
    correct: attempt.correct,
    wrong: attempt.wrong,
    skipped: attempt.skipped,
    accuracy: attempt.accuracy,
    avgTimeSec: attempt.avgTimeSec,
    date: attempt.date,
    shadowBanned: Boolean(attempt.shadowBanned)
  };
}

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;
  try {
    if (!(await enforceRateLimit(req, res, { name: 'submit-test', limit: 30, windowSeconds: 60 }))) return;
    const decodedToken = await verifyAuth(req);
    const body = parseInput(submitSchema, requireObject(await readJson(req)));
    const testId = cleanId(body.testId, 'testId');
    const responses = normalizedResponses(body.responses);
    const perQuestionSeconds = numberTimeMap(body.perQuestionSeconds);
    const db = requireAdminDb();
    const sessionRef = db.collection('active_sessions').doc(`${decodedToken.uid}_${testId}`.replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 220));
    const sessionSnap = await sessionRef.get();
    if (!sessionSnap.exists) throw new ApiError(409, 'TEST_SESSION_REQUIRED', 'Start the paper again before submitting it.');
    const session = sessionSnap.data() || {};
    const metadata = await loadTestMetadata(testId, db);
    if (!metadata) throw new ApiError(404, 'TEST_NOT_FOUND', 'This test is no longer available.');
    const startedAt = timestampMs(session.serverStartedAt || session.startedAtMs);
    const durationMinutes = Math.max(1, Number(session.durationMinutes || metadata.duration_minutes) || 30);
    if (!startedAt || Date.now() > startedAt + durationMinutes * 60 * 1000 + 60 * 1000) {
      throw new ApiError(408, 'TEST_EXPIRED', 'This paper has expired. Your saved answers were not discarded locally.');
    }

    const [answerKey, publicTest] = await Promise.all([
      loadPrivateAnswerKey(testId, db, metadata),
      loadPublicTest(testId, db, metadata)
    ]);
    assertAnswerKey(answerKey, testId);
    const result = scoreSubmission({ metadata, publicTest, answerKey, responses, perQuestionSeconds });
    const cheat = antiCheat({ result, tabSwitchCount: body.tabSwitchCount });
    const id = safeAttemptId(decodedToken.uid, testId, body.attemptId);
    const attemptRef = db.collection('attempts').doc(id);
    const userRef = db.collection('users').doc(decodedToken.uid);
    const leaderboardRef = db.collection('leaderboard').doc(decodedToken.uid);
    const now = Timestamp.now();
    const date = new Date().toISOString();
    const earnedXp = Math.max(0, Math.min(5000, 50 + result.correct * 10));

    const transactionResult = await db.runTransaction(async (transaction) => {
      const existingSnap = await transaction.get(attemptRef);
      const userSnap = await transaction.get(userRef);
      const leaderboardSnap = await transaction.get(leaderboardRef);
      if (existingSnap.exists) {
        return { duplicate: true, attempt: existingSnap.data() };
      }
      const user = userSnap.exists ? userSnap.data() : {};
      const currentXp = Math.max(0, Number(user.xp) || 0);
      const currentWeek = String(user.weekKey || '');
      const isoWeek = getIsoWeekKey(new Date());
      const currentWeeklyXp = currentWeek === isoWeek ? Math.max(0, Number(user.weeklyXp) || 0) : 0;
      const nextXp = currentXp + earnedXp;
      const nextWeeklyXp = currentWeeklyXp + earnedXp;
      // Keep the transaction below Firestore's 500-write limit even for unusually large papers.
      const wrongRecords = result.records.filter((record) => !record.isCorrect && record.attempted).slice(0, 400);
      const mistakeSummaries = wrongRecords.map((record) => ({
        key: `${testId}__${record.id}`,
        testId,
        examId: metadata.exam_id || metadata.examId || null,
        subject: record.subject,
        question: buildMistakeQuestion(record),
        savedAt: Date.now(),
        intervalDays: 1,
        nextReviewAt: Date.now() + 86400000
      }));
      const previousAttempts = Array.isArray(user.completedAttempts) ? user.completedAttempts : [];
      const attempt = {
        id,
        uid: decodedToken.uid,
        testId,
        examId: metadata.exam_id || metadata.examId || null,
        subject: metadata.subject || 'General',
        topic: metadata.topic || metadata.subject || 'General',
        testTitle: metadata.title || testId,
        date,
        serverVerified: true,
        shadowBanned: cheat.shadowBanned,
        shadowBanReason: cheat.reason,
        tabSwitchCount: cheat.tabSwitchCount,
        earnedXp,
        ...result
      };
      delete attempt.records;
      delete attempt.medianTimeSec;
      transaction.set(attemptRef, { ...attempt, createdAt: now }, { merge: false });
      transaction.set(userRef, {
        uid: decodedToken.uid,
        xp: nextXp,
        weeklyXp: nextWeeklyXp,
        weekKey: isoWeek,
        testsCompletedCount: Math.max(Number(user.testsCompletedCount) || 0, previousAttempts.length) + 1,
        totalSolvedCount: (Number(user.totalSolvedCount) || 0) + result.correct + result.wrong,
        completedAttempts: [attemptSummary(attempt), ...previousAttempts.filter((item) => item?.id !== id)].slice(0, 50),
        savedMistakes: [...mistakeSummaries, ...(Array.isArray(user.savedMistakes) ? user.savedMistakes : [])].slice(0, 100),
        lastActiveDate: date.slice(0, 10),
        updatedAt: now
      }, { merge: true });
      mistakeSummaries.forEach((mistake) => {
        const mistakeRef = db.collection('mistake_vault').doc(`${decodedToken.uid}_${mistake.key}`.replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 220));
        transaction.set(mistakeRef, { uid: decodedToken.uid, ...mistake, updatedAt: now }, { merge: true });
      });
      if (!cheat.shadowBanned) {
        const previousLb = leaderboardSnap.exists ? leaderboardSnap.data() : {};
        transaction.set(leaderboardRef, {
          uid: decodedToken.uid,
          name: user.displayName || user.firstName || decodedToken.name || 'Aspirant',
          photoURL: user.photoURL || decodedToken.picture || '',
          avatarId: user.avatarId || user.avatar || 'sky_fox',
          xp: nextXp,
          weeklyXp: nextWeeklyXp,
          weekKey: isoWeek,
          accuracy: result.accuracy,
          targetExam: user.targetExam || metadata.exam_id || 'RANKOS',
          previousXp: Number(previousLb.xp) || 0,
          updatedAt: now
        }, { merge: true });
      }
      transaction.delete(sessionRef);
      return { duplicate: false, attempt };
    });

    if (transactionResult.duplicate) {
      const duplicateAttempt = clientAttempt(transactionResult.attempt);
      sendJson(res, 200, { ok: true, duplicate: true, attempt: duplicateAttempt, scorecard: duplicateAttempt }, req);
      return;
    }
    const responseAttempt = clientAttempt(transactionResult.attempt);
    sendJson(res, 200, {
      ok: true,
      attempt: responseAttempt,
      scorecard: responseAttempt,
      earnedXp
    }, req);
  } catch (error) {
    sendError(res, error, req);
  }
}

function getIsoWeekKey(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
