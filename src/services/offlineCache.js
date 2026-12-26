/**
 * RankVolt offline cache adapter — active-test recovery, mistake vault and the
 * long-lived catalog manifest. Backed by the native IndexedDB wrapper in
 * src/lib/idbCache (localStorage fallback included).
 */
import { idbGet, idbSet, idbDel, idbClearAll, getCatalogManifest as readManifest, setCatalogManifest as writeManifest } from '../lib/idbCache';

export const ACTIVE_TEST_KEY = 'rankvolt_active_test_v1';

async function safeGet(key, expectedGeneration = null, isCurrent = null) {
  try {
    const entry = await idbGet(key, expectedGeneration, isCurrent);
    return entry?.data ?? null;
  } catch {
    return null;
  }
}

async function safeSet(key, value, expectedGeneration = null) {
  try {
    return await idbSet(key, 'v1', value, expectedGeneration);
  } catch {
    return false;
  }
}

export const offlineCache = {
  async saveActiveTest(snapshot, expectedGeneration = null) {
    if (!snapshot || typeof snapshot !== 'object') return false;
    return safeSet('active_test', snapshot, expectedGeneration);
  },
  async getActiveTest(expectedGeneration = null, isCurrent = null) {
    return safeGet('active_test', expectedGeneration, isCurrent);
  },
  async clearActiveTest(expectedGeneration = null, isCurrent = null) {
    try {
      return await idbDel('active_test', expectedGeneration, isCurrent);
    } catch {
      return false;
    }
  },

  async saveMistakeVault(mistakes, expectedGeneration = null) {
    return safeSet('mistake_vault', Array.isArray(mistakes) ? mistakes : [], expectedGeneration);
  },
  async getMistakeVault(expectedGeneration = null, isCurrent = null) {
    return safeGet('mistake_vault', expectedGeneration, isCurrent);
  },
  async clearMistakeVault(expectedGeneration = null, isCurrent = null) {
    try {
      return await idbDel('mistake_vault', expectedGeneration, isCurrent);
    } catch {
      return false;
    }
  },

  // Long-lived catalog manifest (first paint / offline shell).
  async getCatalogManifest(scope = null, expectedGeneration = null, isCurrent = null) {
    try {
      return await readManifest(scope, expectedGeneration, isCurrent);
    } catch {
      return null;
    }
  },
  async saveCatalogManifest(manifest, scope = null, expectedGeneration = null) {
    try {
      return await writeManifest(manifest, scope, expectedGeneration);
    } catch {
      return false;
    }
  },

  // Settings → Clear Offline Cache (everything RankVolt has cached offline).
  async clearAll(isCurrent = null) {
    try {
      return await idbClearAll(isCurrent);
    } catch {
      return 0;
    }
  }
};

export default offlineCache;
