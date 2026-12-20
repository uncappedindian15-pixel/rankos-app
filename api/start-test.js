import { z } from 'zod';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { requireAdminDb, Timestamp, verifyAuth } from './_lib/firebaseAdmin.js';
import { ApiError, cleanId, methodGuard, parseInput, readJson, requireObject, sendError, sendJson } from './_lib/http.js';
import { loadPublicTest, loadTestMetadata, sanitizePublicTest, testPublicUrl } from './_lib/testData.js';

const startSchema = z.object({ testId: z.string().trim().min(1).max(180), mode: z.enum(['timed', 'practice']).optional() }).passthrough();

function timestampMs(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return Date.parse(value) || 0;
}

function entitlementActive(value, now) {
  if (!value) return false;
  if (value === true || value === 'active') return true;
  if (typeof value === 'number') return value > now;
  if (typeof value === 'string') return timestampMs(value) > now || value === 'active';
  if (typeof value === 'object') {
    const expiresAt = timestampMs(value.expiresAt || value.expires_at || value.until);
    if (value.active === true) return !expiresAt || expiresAt > now;
    return expiresAt > now;
  }
  return false;
}

function hasEntitlement(user = {}, test = {}, now = Date.now()) {
  if (!Boolean(test.isPaid || test.is_paid || test.paid)) return true;
  const entitlements = user.entitlements || {};
  const testId = test.id || test.testId;
  const plan = user.plan;
  return entitlementActive(entitlements[testId], now)
    || entitlementActive(entitlements.all, now)
    || entitlementActive(entitlements[plan], now)
    || (typeof plan === 'string' && ['sprint_3m', 'annual_12m', 'pro', 'premium'].includes(plan) && timestampMs(user.planExpiresAt || user.expiresAt) > now);
}

function sessionId(uid, testId) {
  return `${uid}_${testId}`.replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 220);
}

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;
  try {
    if (!(await enforceRateLimit(req, res, { name: 'start-test', limit: 30, windowSeconds: 60 }))) return;
    const decodedToken = await verifyAuth(req);
    const body = parseInput(startSchema, requireObject(await readJson(req)));
    const testId = cleanId(body.testId, 'testId');
    const db = requireAdminDb();
    const metadata = await loadTestMetadata(testId, db);
    if (!metadata) throw new ApiError(404, 'TEST_NOT_FOUND', 'This test is no longer available.');

    const userSnap = await db.collection('users').doc(decodedToken.uid).get();
    const user = userSnap.exists ? userSnap.data() : {};
    if (!hasEntitlement(user, metadata)) {
      throw new ApiError(402, 'ENTITLEMENT_REQUIRED', 'This paper requires an active RANKOS pass.');
    }

    const id = sessionId(decodedToken.uid, testId);
    const sessionRef = db.collection('active_sessions').doc(id);
    const existing = await sessionRef.get();
    const now = Date.now();
    const freshDurationMinutes = Math.max(1, Number(metadata.duration_minutes) || 30);
    const existingData = existing.exists ? existing.data() || {} : {};
    const existingMs = timestampMs(existingData.serverStartedAt || existingData.startedAtMs);
    const existingDurationMinutes = Math.max(1, Number(existingData.durationMinutes) || freshDurationMinutes);
    const activeExisting = existingMs > 0 && now <= existingMs + existingDurationMinutes * 60 * 1000 + 60 * 1000;
    const startedAtMs = activeExisting ? existingMs : now;
    const durationMinutes = activeExisting ? existingDurationMinutes : freshDurationMinutes;
    const serverStartedAt = Timestamp.fromMillis(startedAtMs);

    await sessionRef.set({
      uid: decodedToken.uid,
      testId,
      mode: String(body.mode || 'timed') === 'practice' ? 'practice' : 'timed',
      serverStartedAt,
      startedAtMs,
      durationMinutes,
      expiresAtMs: startedAtMs + durationMinutes * 60 * 1000 + 60 * 1000,
      updatedAt: Timestamp.now()
    }, { merge: true });

    const publicTest = await loadPublicTest(testId, db, metadata);
    const sanitized = publicTest ? sanitizePublicTest(publicTest) : sanitizePublicTest(metadata);
    if (!Array.isArray(sanitized.questions) || sanitized.questions.length === 0) {
      throw new ApiError(503, 'PUBLIC_TEST_UNAVAILABLE', 'The public question pack is not available yet.');
    }
    sendJson(res, 200, {
      ok: true,
      sessionId: id,
      serverStartedAt: new Date(startedAtMs).toISOString(),
      durationMinutes,
      publicUrl: testPublicUrl(testId, metadata.publicPath),
      test: sanitized
    }, req);
  } catch (error) {
    sendError(res, error, req);
  }
}
