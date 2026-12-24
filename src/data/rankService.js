/**
 * RankVolt — official rank data service (Phase 3).
 *
 * Talks to the privacy-safe RPCs drafted in REDESIGN.md §8.5
 * (`get_my_test_rank`, `get_test_leaderboard`). Those RPCs are applied only
 * after owner approval, so EVERY call degrades gracefully to null/[] while
 * the migration is pending — UI shows honest "unlocks soon" states, never
 * fake numbers, never crashes.
 *
 * Question reports (§8.7) try the table first, then queue locally
 * (`rankvolt_question_reports_queue_v1`) for the Phase-4 admin queue.
 */
import { getSupabase } from '../lib/supabase.ts';

const REPORT_QUEUE_KEY = 'rankvolt_question_reports_queue_v1';

function client() {
  try {
    return getSupabase();
  } catch {
    return null;
  }
}

async function rpc(name, args) {
  const c = client();
  if (!c || typeof c.rpc !== 'function') return null;
  try {
    const { data, error } = await c.rpc(name, args);
    if (error) return null; // RPC not migrated yet (by design, Phase 3 draft)
    return data ?? null;
  } catch {
    return null;
  }
}

/**
 * My official standing for one test.
 * → { my_rank, total_1st_attempts, percentile, avg_score, top_score,
 *     avg_time_sec, top_time_sec } or null when unavailable/no field yet.
 */
export async function fetchTestRankStats(testId) {
  if (!testId) return null;
  const data = await rpc('get_my_test_rank', { p_test_id: testId });
  if (!data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') return null;
  const n = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : null;
  };
  return {
    myRank: n(row.my_rank),
    totalFirstAttempts: n(row.total_1st_attempts) ?? 0,
    // With a handful of students the percentile only misleads (the sole topper gets "0th").
    percentile: n(row.total_1st_attempts) >= 10 ? n(row.percentile) : null,
    avgScore: n(row.avg_score),
    topScore: n(row.top_score),
    avgTimeSec: n(row.avg_time_sec),
    topTimeSec: n(row.top_time_sec),
  };
}

/**
 * Privacy-safe 1st-attempt leaderboard for one test (top rows only).
 * Returns rows of { rank, name, avatarId, score, maxScore, timeSec, accuracy }.
 * NEVER includes email/phone/user id — the RPC simply does not return them.
 */
export async function fetchTestLeaderboard({ examId = null, testId = null, limit = 10 } = {}) {
  if (!testId) return [];
  const data = await rpc('get_test_leaderboard', {
    p_exam_id: examId,
    p_test_id: testId,
    p_limit: Math.max(1, Math.min(100, Number(limit) || 10)),
  });
  if (!Array.isArray(data)) return [];
  const n = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : null;
  };
  return data
    .map((r) => ({
      rank: n(r.rank),
      name: typeof r.full_name === 'string' && r.full_name.trim() ? r.full_name.trim() : 'Aspirant',
      avatarId: r.avatar_id || null,
      score: n(r.score),
      maxScore: n(r.max_score),
      timeSec: n(r.time_taken_sec),
      accuracy: n(r.accuracy),
    }))
    .filter((r) => r.rank !== null && r.score !== null);
}

// ---------------------------------------------------------------------------
// Question reports (typo / error flag) — table first, local queue fallback
// ---------------------------------------------------------------------------

export function loadReportQueue() {
  try {
    const raw = window.localStorage.getItem(REPORT_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function queueReport(entry) {
  try {
    const q = loadReportQueue();
    q.push(entry);
    window.localStorage.setItem(REPORT_QUEUE_KEY, JSON.stringify(q.slice(-50)));
  } catch {
    // storage blocked — report is best-effort in beta
  }
}

/** Returns { sent: boolean } — sent=false means safely queued on-device. */
export async function submitQuestionReport({ testId = null, questionId = null, questionKey = null, note = '' } = {}) {
  const entry = {
    test_id: testId || null,
    question_id: questionId != null ? String(questionId) : null,
    question_key: questionKey || (questionId != null && testId ? `${testId}__${questionId}` : null),
    note: String(note || '').slice(0, 500) || null,
    queued_at: new Date().toISOString(),
  };
  const c = client();
  if (c && typeof c.from === 'function') {
    try {
      const { data: sessionData } = await c.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      if (uid) {
        const { error } = await c.from('question_reports').insert({ ...entry, user_id: uid });
        if (!error) return { sent: true };
      }
    } catch {
      // table not migrated yet — fall through to local queue
    }
  }
  queueReport(entry);
  return { sent: false };
}
