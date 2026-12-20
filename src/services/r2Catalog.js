import { offlineCache } from './offlineCache';

const CDN_BASE = String(import.meta.env.VITE_R2_PUBLIC_CDN_URL || '').replace(/\/+$/, '');
const MANIFEST_TTL_MS = 15 * 60 * 1000;

export const hasR2PublicCdn = Boolean(CDN_BASE);

export function r2PublicUrl(path = '') {
  const value = String(path || '');
  if (/^https?:\/\//i.test(value)) return value;
  if (!CDN_BASE) return null;
  return `${CDN_BASE}/${value.split('/').map(encodeURIComponent).join('/')}`;
}

function freshCached(value) {
  return value && typeof value.cachedAt === 'number' && Date.now() - value.cachedAt < MANIFEST_TTL_MS;
}

function normalizeManifest(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const source = Array.isArray(raw.tests)
    ? raw.tests
    : Array.isArray(raw.items)
      ? raw.items
      : raw.tests && typeof raw.tests === 'object'
        ? Object.values(raw.tests)
        : [];
  const tests = source
    .filter((item) => item && (item.id || item.testId))
    .map((item) => ({
      ...item,
      id: item.id || item.testId,
      testId: item.testId || item.id,
      questions: [],
      questionCount: Number(item.questionCount) || 0,
      versionHash: item.versionHash || 'latest'
    }));
  return {
    ...raw,
    tests,
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    examConfig: raw.examConfig && typeof raw.examConfig === 'object' ? raw.examConfig : {},
    voteCounts: raw.voteCounts && typeof raw.voteCounts === 'object' ? raw.voteCounts : {},
    globalSettings: raw.globalSettings || null
  };
}

export async function fetchCatalogManifest({ forceRefresh = false } = {}) {
  const cached = await offlineCache.getCatalogManifest();
  if (!forceRefresh && freshCached(cached)) return normalizeManifest(cached);
  if (!CDN_BASE || typeof fetch !== 'function') return cached ? normalizeManifest(cached) : null;
  try {
    const response = await fetch(r2PublicUrl('catalog_manifest.json'), { cache: 'no-store' });
    if (!response.ok) throw new Error(`R2 manifest HTTP ${response.status}`);
    const manifest = normalizeManifest(await response.json());
    if (manifest) await offlineCache.saveCatalogManifest(manifest);
    return manifest;
  } catch (error) {
    console.warn('[RANKOS] R2 catalog fallback:', error?.message || error);
    return cached ? normalizeManifest(cached) : null;
  }
}

export async function fetchPublicTest(testId, versionHash = 'latest', publicPath = null) {
  const cached = await offlineCache.getPublicTest(testId, versionHash);
  if (cached?.questions?.length) return cached;
  if (!CDN_BASE || typeof fetch !== 'function') return null;
  try {
    const path = publicPath || `${testId}.public.json`;
    const response = await fetch(r2PublicUrl(path), { cache: 'force-cache' });
    if (!response.ok) throw new Error(`R2 test HTTP ${response.status}`);
    const test = await response.json();
    if (!test || !Array.isArray(test.questions)) throw new Error('R2 test has no questions array');
    await offlineCache.savePublicTest(testId, versionHash, test);
    await offlineCache.saveTestPack(testId, versionHash, test.questions);
    return test;
  } catch (error) {
    console.warn('[RANKOS] R2 test fallback:', error?.message || error);
    return null;
  }
}
