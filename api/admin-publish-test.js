import { z } from 'zod';
import { enforceRateLimit } from './_lib/rateLimit.js';
import { requireAdmin, requireAdminDb, Timestamp } from './_lib/firebaseAdmin.js';
import { ApiError, methodGuard, parseInput, readJson, requireObject, sendError, sendJson } from './_lib/http.js';
import { isR2Configured, putR2Json, readR2Json } from './_lib/r2Client.js';
import { validateAndSplitTests } from './_lib/testValidation.js';

const publishSchema = z.object({
  testJson: z.unknown().optional(), test: z.unknown().optional(), tests: z.unknown().optional(), payload: z.unknown().optional()
}).passthrough().refine((body) => body.testJson != null || body.test != null || body.tests != null || body.payload != null);

const PUBLIC_CACHE = 'public, max-age=31536000, immutable';
const MANIFEST_CACHE = 'public, max-age=60, stale-while-revalidate=300';

export default async function handler(req, res) {
  if (!methodGuard(req, res)) return;
  try {
    if (!(await enforceRateLimit(req, res, { name: 'admin-publish-test', limit: 8, windowSeconds: 60 }))) return;
    const adminToken = await requireAdmin(req);
    const body = parseInput(publishSchema, requireObject(await readJson(req, { maxBytes: 12 * 1024 * 1024 })));
    const input = body.testJson ?? body.test ?? body.tests ?? body.payload;
    if (input == null) throw new ApiError(400, 'INVALID_TEST_JSON', 'Send testJson, test, or tests in the request body.');
    const splitTests = validateAndSplitTests(input);
    const db = requireAdminDb();
    const published = [];

    let manifest = isR2Configured('public')
      ? await readR2Json('catalog_manifest.json', 'public')
      : null;
    if (!manifest || typeof manifest !== 'object') manifest = { version: 1, tests: [] };
    const existingTests = Array.isArray(manifest.tests) ? manifest.tests : [];
    const manifestMap = new Map(existingTests.map((item) => [item.id, item]));

    for (const item of splitTests) {
      const { test, publicArtifact, privateArtifact } = item;
      // Content-addressed keys keep every published paper immutable. A revised paper gets
      // a new versionHash and can never poison a cached older public artifact.
      const publicPath = `${test.id}.${publicArtifact.versionHash}.public.json`;
      const privatePath = `${test.id}.${publicArtifact.versionHash}.private.json`;
      await putR2Json(publicPath, publicArtifact, 'public', { cacheControl: PUBLIC_CACHE });
      await putR2Json(privatePath, privateArtifact, 'private', { cacheControl: 'no-store' });
      // Keep an Admin-only Firestore copy as an operational fallback if R2 has a transient outage.
      await db.collection('test_private').doc(test.id).set({ ...privateArtifact, updatedAt: Timestamp.now() }, { merge: true });
      await db.collection('test_meta').doc(test.id).set({
        id: test.id,
        testId: test.id,
        title: publicArtifact.title,
        exam_id: publicArtifact.exam_id,
        subject: publicArtifact.subject,
        category: publicArtifact.category,
        topic: publicArtifact.topic,
        year: publicArtifact.year,
        duration_minutes: publicArtifact.duration_minutes,
        marks_positive: publicArtifact.marks_positive,
        marks_negative: publicArtifact.marks_negative,
        isPaid: publicArtifact.isPaid,
        questionCount: publicArtifact.questionCount,
        versionHash: publicArtifact.versionHash,
        publicPath,
        privatePath,
        publishedBy: adminToken.uid,
        updatedAt: Timestamp.now()
      }, { merge: true });
      const manifestEntry = {
        id: test.id,
        testId: test.id,
        title: publicArtifact.title,
        exam_id: publicArtifact.exam_id,
        subject: publicArtifact.subject,
        category: publicArtifact.category,
        topic: publicArtifact.topic,
        year: publicArtifact.year,
        duration_minutes: publicArtifact.duration_minutes,
        marks_positive: publicArtifact.marks_positive,
        marks_negative: publicArtifact.marks_negative,
        isPaid: publicArtifact.isPaid,
        questionCount: publicArtifact.questionCount,
        versionHash: publicArtifact.versionHash,
        publicPath
      };
      manifestMap.set(test.id, manifestEntry);
      published.push({ id: test.id, title: test.title, questionCount: test.questions.length, versionHash: publicArtifact.versionHash });
    }

    const nextManifest = {
      version: Number(manifest.version || 1) + 1,
      generatedAt: new Date().toISOString(),
      generatedBy: adminToken.uid,
      tests: Array.from(manifestMap.values()).sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')))
    };
    await putR2Json('catalog_manifest.json', nextManifest, 'public', { cacheControl: MANIFEST_CACHE });
    sendJson(res, 200, { ok: true, published, manifestVersion: nextManifest.version }, req);
  } catch (error) {
    sendError(res, error, req);
  }
}
