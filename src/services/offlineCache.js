/**
 * RankVolt offline cache adapter — active-test recovery, mistake vault and the
 * long-lived catalog manifest. Backed by the native IndexedDB wrapper in
 * src/lib/idbCache (localStorage fallback included).
 */
import { idbGet, idbSet, idbDel, idbClearAll, getCatalogManifest as readManifest, setCatalogManifest as writeManifest } from '../lib/idbCache';

export const ACTIVE_TEST_KEY = 'rankvolt_active_test_v1';
const MISTAKE_VAULT_KEY = 'rankvolt_mistake_vault_v1';

async function safeGet(key) {
  try {
    const entry = await idbGet(key);
    return entry?.data ?? null;
  } catch {
    return null;
  }
}

async function safeSet(key, value) {
  try {
    return await idbSet(key, 'v1', value);
  } catch {
    return false;
  }
}

export const offlineCache = {
  async saveActiveTest(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return false;
    return safeSet('active_test', snapshot);
  },
  async getActiveTest() {
    return safeGet('active_test');
  },
  async clearActiveTest() {
    try {
      await idbDel('active_test');
      return true;
    } catch {
      return false;
    }
  },

  async saveMistakeVault(mistakes) {
    return safeSet('mistake_vault', Array.isArray(mistakes) ? mistakes : []);
  },
  async getMistakeVault() {
    return safeGet('mistake_vault');
  },
  async clearMistakeVault() {
    try {
      await idbDel('mistake_vault');
      return true;
    } catch {
      return false;
    }
  },

  // Long-lived catalog manifest (first paint / offline shell).
  async getCatalogManifest() {
    try {
      return await readManifest();
    } catch {
      return null;
    }
  },
  async saveCatalogManifest(manifest) {
    try {
      return await writeManifest(manifest);
    } catch {
      return false;
    }
  },

  // Settings → Clear Offline Cache (everything RankVolt has cached offline).
  async clearAll() {
    try {
      return await idbClearAll();
    } catch {
      return 0;
    }
  }
};

export default offlineCache;
