import { del, get, set } from 'idb-keyval';

export const ACTIVE_TEST_KEY = 'rankos_active_test_v1';
export const MISTAKE_VAULT_KEY = 'rankos_mistake_vault_v1';
export const TEST_PACK_PREFIX = 'rankos:test-pack:';
export const PUBLIC_TEST_PREFIX = 'rankos:public-test:';
export const CATALOG_MANIFEST_KEY = 'rankos:catalog-manifest:v1';

function canUseIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function versionPart(versionHash = 'latest') {
  return String(versionHash || 'latest').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'latest';
}

export function makeTestPackKey(testId, versionHash = 'latest') {
  return `${TEST_PACK_PREFIX}${String(testId)}:${versionPart(versionHash)}`;
}

async function safeGet(key) {
  if (!canUseIndexedDb()) return null;
  try {
    return await get(key);
  } catch {
    return null;
  }
}

async function safeSet(key, value) {
  if (!canUseIndexedDb()) return false;
  try {
    await set(key, value);
    return true;
  } catch {
    return false;
  }
}

export async function getTestPack(testId, versionHash = 'latest') {
  const cached = await safeGet(makeTestPackKey(testId, versionHash));
  return Array.isArray(cached?.questions) ? cached : null;
}

export async function saveTestPack(testId, versionHash = 'latest', questions = []) {
  if (!Array.isArray(questions) || questions.length === 0) return false;
  return safeSet(makeTestPackKey(testId, versionHash), {
    testId,
    versionHash: versionPart(versionHash),
    questions,
    cachedAt: Date.now()
  });
}

export async function deleteTestPack(testId, versionHash = 'latest') {
  if (!canUseIndexedDb()) return false;
  try {
    await del(makeTestPackKey(testId, versionHash));
    return true;
  } catch {
    return false;
  }
}

export function makePublicTestKey(testId, versionHash = 'latest') {
  return `${PUBLIC_TEST_PREFIX}${String(testId)}:${versionPart(versionHash)}`;
}

export async function getPublicTest(testId, versionHash = 'latest') {
  const cached = await safeGet(makePublicTestKey(testId, versionHash));
  return cached && typeof cached === 'object' ? cached : null;
}

export async function savePublicTest(testId, versionHash = 'latest', test = null) {
  if (!test || typeof test !== 'object') return false;
  return safeSet(makePublicTestKey(testId, versionHash), {
    ...test,
    testId,
    versionHash: versionPart(versionHash),
    cachedAt: Date.now()
  });
}

export async function getCatalogManifest() {
  return safeGet(CATALOG_MANIFEST_KEY);
}

export async function saveCatalogManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') return false;
  return safeSet(CATALOG_MANIFEST_KEY, { ...manifest, cachedAt: Date.now() });
}

export async function getMistakeVault() {
  const cached = await safeGet(MISTAKE_VAULT_KEY);
  return Array.isArray(cached?.mistakes) ? cached : null;
}

export async function saveMistakeVault(mistakes = []) {
  if (!Array.isArray(mistakes)) return false;
  return safeSet(MISTAKE_VAULT_KEY, {
    mistakes,
    cachedAt: Date.now()
  });
}

export async function getActiveTest() {
  return safeGet(ACTIVE_TEST_KEY);
}

export async function saveActiveTest(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  return safeSet(ACTIVE_TEST_KEY, {
    ...snapshot,
    savedAt: Date.now()
  });
}

export async function clearActiveTest() {
  if (!canUseIndexedDb()) return false;
  try {
    await del(ACTIVE_TEST_KEY);
    return true;
  } catch {
    return false;
  }
}

export async function clearMistakeVault() {
  if (!canUseIndexedDb()) return false;
  try {
    await del(MISTAKE_VAULT_KEY);
    return true;
  } catch {
    return false;
  }
}

export const offlineCache = {
  makeTestPackKey,
  getTestPack,
  saveTestPack,
  deleteTestPack,
  makePublicTestKey,
  getPublicTest,
  savePublicTest,
  getCatalogManifest,
  saveCatalogManifest,
  getMistakeVault,
  saveMistakeVault,
  clearMistakeVault,
  getActiveTest,
  saveActiveTest,
  clearActiveTest
};

export default offlineCache;
