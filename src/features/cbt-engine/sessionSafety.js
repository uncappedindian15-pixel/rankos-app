/** Defensive resume/timer values shared by the CBT screen and its tests. */
export function recordOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function testDurationMinutes(test) {
  const value = Number(test?.duration_minutes ?? test?.duration_mins);
  return Number.isFinite(value) && value > 0 ? value : 120;
}

export function timestampOr(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function clampResumeIndex(value, questionCount) {
  const index = Number(value);
  if (!Number.isInteger(index) || !Number.isInteger(questionCount) || questionCount <= 0) return 0;
  return Math.min(Math.max(index, 0), questionCount - 1);
}

/**
 * Create a stable id for a new sitting, and only for a new sitting. Existing
 * snapshots keep their original id so a retry remains idempotent. Randomness
 * avoids cross-tab collisions from Date.now(); the namespace also prevents a
 * real paper and a synthetic drill from sharing a reward-ledger identity.
 */
export function createAttemptId(test = null) {
  const synthetic = test?.isSynthetic === true || test?.isCustomTest === true
    || /^(custom-|weak-drill-|mistakes-practice)/.test(String(test?.id || ''));
  const random = globalThis.crypto?.randomUUID?.()
    || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const safeRandom = String(random).replace(/[^a-zA-Z0-9_-]/g, '');
  return `att_${synthetic ? 'synthetic' : 'real'}_${Date.now().toString(36)}_${safeRandom}`;
}
