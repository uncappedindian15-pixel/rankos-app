/** Pure helpers for locally stored student progress. */

/** Stable Mistake Vault key; drill questions carry the key of the question they came from. */
export function questionKey(testId, question) {
  return question?.sourceKey || `${testId}__${question?.id}`;
}

/**
 * Cloud attempts plus the local ones that never reached the cloud. The same
 * sitting has a different id on each side, so match on `clientId`, or (rows
 * saved before `clientId` existed) on test + completion time.
 */
export function mergeAttempts(remote = [], local = []) {
  const remoteList = Array.isArray(remote) ? remote : [];
  const ids = new Set(remoteList.flatMap((a) => [a?.id, a?.clientId]).filter(Boolean));
  const sameSitting = (a, b) => a.testId === b.testId && Math.abs(Date.parse(a.date) - Date.parse(b.date)) < 60000;
  const extra = (Array.isArray(local) ? local : []).filter(
    (item) => item?.id && !ids.has(item.id) && !remoteList.some((r) => sameSitting(r, item))
  );
  return [...remoteList, ...extra];
}

/** A streak is only alive if the last activity was today or yesterday. */
export function isStreakAlive(lastActiveDate, todayKey, yesterdayKey) {
  return lastActiveDate === todayKey || lastActiveDate === yesterdayKey;
}
