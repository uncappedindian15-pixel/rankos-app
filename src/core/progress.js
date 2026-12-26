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
  const localList = Array.isArray(local) ? local : [];
  const identities = (attempt) => [
    attempt?.id,
    attempt?.clientId,
    attempt?.client_attempt_id,
  ].filter(Boolean);
  const hasClientIdentity = (attempt, isLocal = false) => Boolean(
    attempt?.clientId || attempt?.client_attempt_id
    || (isLocal && typeof attempt?.id === 'string' && attempt.id.startsWith('att_'))
  );
  const sameSitting = (a, b) => {
    const aTime = Date.parse(a?.date);
    const bTime = Date.parse(b?.date);
    return a?.testId === b?.testId
      && Number.isFinite(aTime) && Number.isFinite(bTime)
      && Math.abs(aTime - bTime) < 60000;
  };
  const extra = localList.filter((item) => {
    if (!item?.id) return false;
    const itemIds = new Set(identities(item));
    const matchedIdentity = remoteList.some((remoteAttempt) => (
      identities(remoteAttempt).some((key) => itemIds.has(key))
    ));
    if (matchedIdentity) return false;
    // The timestamp fallback is only for legacy rows. Two attempts that both
    // have distinct client ids are different sittings even when submitted in
    // the same minute; a changed clock must not create a duplicate either.
    return !remoteList.some((remoteAttempt) => {
      if (hasClientIdentity(remoteAttempt) && hasClientIdentity(item, true)) return false;
      return sameSitting(remoteAttempt, item);
    });
  });
  return [...remoteList, ...extra];
}

/** A streak is only alive if the last activity was today or yesterday. */
export function isStreakAlive(lastActiveDate, todayKey, yesterdayKey) {
  return lastActiveDate === todayKey || lastActiveDate === yesterdayKey;
}
