/**
 * RankVolt — 1st-attempt rank math + scorecard analytics (Phase 3).
 *
 * Pure functions only (no React, no DOM) so the node test suite can lock the
 * semantics: official rank counts ONLY a student's first official attempt per
 * test; practice/sprint/reattempt/mistake-drill attempts never pollute rank.
 * Every helper is zero-NaN safe: empty inputs yield nulls/zeros, never NaN.
 */

export function num(v, fallback = 0) {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Legacy attempts (pre-Phase-3 rows) have no kind → treated as official. */
export function attemptKindOf(attempt) {
  const k = typeof attempt?.attemptKind === 'string' ? attempt.attemptKind : null;
  if (k === 'practice' || k === 'sprint' || k === 'reattempt' || k === 'mistake_drill') return k;
  return 'official';
}

/** Rank-eligible iff official kind AND flagged as the first official attempt. */
export function countsForRank(attempt) {
  if (!attempt || typeof attempt !== 'object') return false;
  if (attemptKindOf(attempt) !== 'official') return false;
  // Legacy rows predating the flag: the earliest official attempt per user+test
  // is computed by firstOfficialAttempts(); a lone stored attempt without the
  // flag is still rank-eligible so historical data never silently drops out.
  if (attempt.isFirstAttempt === false) return false;
  if (attempt.isFirstAttempt === true) return true;
  return true;
}

/**
 * Decide kind + first-attempt for a new completion.
 * `priorAttempts` = the student's stored attempts for ANY test.
 */
export function classifyCompletion({ mode = 'timed', priorAttempts = [], testId = null } = {}) {
  const attemptKind = mode === 'practice' ? 'practice' : mode === 'sprint' ? 'sprint' : 'official';
  if (attemptKind !== 'official') return { attemptKind, isFirstAttempt: false };
  const hasPriorOfficial = (priorAttempts || []).some(
    (a) => a && a.testId === testId && attemptKindOf(a) === 'official'
  );
  return { attemptKind, isFirstAttempt: !hasPriorOfficial };
}

/** First official attempt per (user,test) key from a mixed attempt list. */
export function firstOfficialAttempts(attempts = []) {
  const byKey = new Map();
  for (const a of attempts || []) {
    if (!countsForRank(a)) continue;
    const key = `${a.userId || a.user_id || 'me'}__${a.testId}`;
    const prev = byKey.get(key);
    if (!prev) { byKey.set(key, a); continue; }
    const tA = Date.parse(a.date || a.completedAt || a.createdAt || '') || 0;
    const tP = Date.parse(prev.date || prev.completedAt || prev.createdAt || '') || 0;
    if (tA > 0 && (tP === 0 || tA < tP)) byKey.set(key, a);
  }
  return [...byKey.values()];
}

/** Percentile (0–100) of myScore within field scores. Null when no field. */
export function computePercentile(myScore, fieldScores = []) {
  const mine = num(myScore, NaN);
  const scores = (fieldScores || []).map((s) => num(s, NaN)).filter(Number.isFinite);
  if (!Number.isFinite(mine) || scores.length === 0) return null;
  const below = scores.filter((s) => s < mine).length;
  return Math.round((below / scores.length) * 100);
}

/**
 * Rank within a field of {score, timeSec} entries (1 = topper).
 * Tie-break: higher score wins; equal score → lower time wins (Decision D5).
 */
export function rankFromField(myScore, myTimeSec, field = []) {
  const mine = num(myScore, NaN);
  if (!Number.isFinite(mine)) return null;
  const myTime = num(myTimeSec, Number.POSITIVE_INFINITY);
  const entries = (field || []).filter((e) => e && Number.isFinite(num(e.score, NaN)));
  if (entries.length === 0) return null;
  let rank = 1;
  for (const e of entries) {
    const s = num(e.score);
    const t = num(e.timeSec, Number.POSITIVE_INFINITY);
    if (s > mine || (s === mine && t < myTime)) rank += 1;
  }
  return rank;
}

/** Field summary for You-vs-Avg-vsTopper. All-null (never NaN) when empty. */
export function summarizeField(entries = []) {
  const clean = (entries || [])
    .map((e) => ({ score: num(e?.score, NaN), timeSec: num(e?.timeSec, NaN) }))
    .filter((e) => Number.isFinite(e.score));
  if (clean.length === 0) {
    return { count: 0, avgScore: null, topScore: null, avgTimeSec: null, topTimeSec: null };
  }
  const scores = clean.map((e) => e.score);
  const times = clean.map((e) => e.timeSec).filter(Number.isFinite);
  const top = clean.reduce((best, e) => {
    if (e.score > best.score) return e;
    if (e.score === best.score && num(e.timeSec, Infinity) < num(best.timeSec, Infinity)) return e;
    return best;
  }, clean[0]);
  const avg = (arr) => (arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : null);
  return {
    count: clean.length,
    avgScore: avg(scores),
    topScore: top.score,
    avgTimeSec: avg(times),
    topTimeSec: Number.isFinite(num(top.timeSec, NaN)) ? top.timeSec : null,
  };
}

// ---------------------------------------------------------------------------
// Time-vs-accuracy buckets
// ---------------------------------------------------------------------------

export const OVERTIME_FLOOR_SEC = 60;

/** Overtime threshold: max(60s, 2× this paper's average seconds/question). */
export function overtimeThresholdSec(avgSecPerQ = 0) {
  const avg = num(avgSecPerQ, 0);
  return Math.max(OVERTIME_FLOOR_SEC, Math.round(avg * 2));
}

/**
 * Classify one question:
 *  - fastCorrect    correct, within overtime threshold
 *  - overtimeCorrect correct, slower than threshold
 *  - sillyMistake   wrong, answered fast (≤20s — rushed/careless)
 *  - timeSink       wrong, slower than threshold
 *  - skipped        unattempted (or wrong at mid speed folds into timeSink)
 */
export function classifyTimeBucket({ selected, correctIndex, seconds = 0, avgSecPerQ = 0 } = {}) {
  if (selected === undefined || selected === null) return 'skipped';
  const sec = Math.max(0, num(seconds, 0));
  const ot = overtimeThresholdSec(avgSecPerQ);
  const isCorrect = selected === correctIndex;
  if (isCorrect) return sec > ot ? 'overtimeCorrect' : 'fastCorrect';
  if (sec <= 20) return 'sillyMistake';
  return 'timeSink';
}

export const TIME_BUCKET_META = {
  fastCorrect: { label: 'Fast & Correct', hint: 'Locked in quickly' },
  overtimeCorrect: { label: 'Overtime Correct', hint: 'Right, but slow — speed drills help' },
  sillyMistake: { label: 'Silly Mistake', hint: 'Rushed answers — re-read & verify' },
  timeSink: { label: 'Time Sink', hint: 'Stuck too long — concept gap, revise notes' },
  skipped: { label: 'Skipped', hint: 'Left unattempted' },
};

/** Aggregate bucket counts for an attempt. Sums exactly to questions.length. */
export function timeBuckets(attempt, questions = []) {
  const answers = attempt?.answers || {};
  const times = attempt?.questionTimes || attempt?.perQuestionSeconds || {};
  const avgSecPerQ = num(attempt?.avgTimeSec, 0);
  const counts = { fastCorrect: 0, overtimeCorrect: 0, sillyMistake: 0, timeSink: 0, skipped: 0 };
  for (const q of questions || []) {
    if (!q || q.id === undefined) continue;
    const bucket = classifyTimeBucket({
      selected: answers[q.id],
      correctIndex: q.correct_index,
      seconds: times[q.id],
      avgSecPerQ,
    });
    counts[bucket] += 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// Strong / weak radar (per subject-chapter breakdown, weakest first)
// ---------------------------------------------------------------------------

/**
 * Per-subject accuracy rows sorted weakest-first (accuracy asc, then most
 * wrong desc). `subjectOf(q)` defaults to q.subject → fallback subject.
 */
export function chapterRadar(attempt, questions = [], { subjectOf, fallbackSubject = 'General', marks } = {}) {
  const answers = attempt?.answers || {};
  const positive = num(marks?.positive, 1) || 1;
  const negative = num(marks?.negative, 0);
  const map = new Map();
  for (const q of questions || []) {
    if (!q || q.id === undefined) continue;
    const subject = (subjectOf ? subjectOf(q) : q.subject) || fallbackSubject;
    if (!map.has(subject)) {
      map.set(subject, { subject, total: 0, correct: 0, wrong: 0, skipped: 0 });
    }
    const row = map.get(subject);
    row.total += 1;
    const sel = answers[q.id];
    if (sel === undefined || sel === null) row.skipped += 1;
    else if (sel === q.correct_index) row.correct += 1;
    else row.wrong += 1;
  }
  const rows = [...map.values()].map((r) => {
    const attempted = r.correct + r.wrong;
    const score = Number((r.correct * positive - r.wrong * negative).toFixed(2));
    const maxScore = Number((r.total * positive).toFixed(2));
    return {
      ...r,
      attempted,
      score,
      maxScore,
      accuracy: attempted > 0 ? Math.round((r.correct / attempted) * 100) : 0,
      scorePct: maxScore > 0 ? Math.max(0, Math.round((score / maxScore) * 100)) : 0,
    };
  });
  rows.sort((a, b) => (a.accuracy - b.accuracy) || (b.wrong - a.wrong) || (b.total - a.total));
  return rows;
}

/** Cutoff verdict: {cleared, diff} or null when no benchmark is set. */
export function cutoffVerdict(score, cutoffBenchmark) {
  const bench = num(cutoffBenchmark, NaN);
  const mine = num(score, NaN);
  if (!Number.isFinite(bench) || !Number.isFinite(mine)) return null;
  const diff = Number((mine - bench).toFixed(2));
  return { cleared: diff >= 0, diff: Math.abs(diff), benchmark: bench };
}
