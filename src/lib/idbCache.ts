/**
 * RankVolt — Bandwidth-safe offline cache.
 *
 * Native IndexedDB wrapper (no third-party deps) with a localStorage fallback.
 * Every entry is stored as `{ version, data }` so a newer server `version`
 * invalidates stale copies automatically and students only refetch changed
 * content (test payloads / notes) — saving Supabase Free-tier bandwidth.
 */

const DB_NAME = 'rankvolt-cache';
const STORE_NAME = 'kv';
const LS_PREFIX = 'rankvolt:idb-fb:';
export const TEST_PAYLOAD_PREFIX = 'test_payload_';
export const NOTES_CACHE_KEY = 'notes_payload';
export const CATALOG_MANIFEST_KEY = 'rankvolt:catalog-manifest:v1';

export type VersionedEntry<T = unknown> = { version: string; data: T; cachedAt?: number };

function canUseIndexedDB(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (!canUseIndexedDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function lsGet(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(LS_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota errors are non-fatal; the cache is best-effort.
  }
}

function lsDel(key: string): void {
  try {
    window.localStorage.removeItem(LS_PREFIX + key);
  } catch {
    // ignore
  }
}

function lsKeys(): string[] {
  try {
    const out: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) out.push(k.slice(LS_PREFIX.length));
    }
    return out;
  } catch {
    return [];
  }
}

/** Read a raw cache entry (or null). Falls back to localStorage when IDB is unavailable. */
export async function idbGet<T = unknown>(key: string): Promise<VersionedEntry<T> | null> {
  const db = await openDb();
  if (!db) return lsGet(key) as VersionedEntry<T> | null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as VersionedEntry<T>) || null);
      req.onerror = () => resolve(lsGet(key) as VersionedEntry<T> | null);
    } catch {
      resolve(lsGet(key) as VersionedEntry<T> | null);
    }
  });
}

/** Write a raw `{ version, data }` cache entry. Returns false when storage is blocked. */
export async function idbSet<T = unknown>(key: string, version: string, data: T): Promise<boolean> {
  const entry: VersionedEntry<T> = { version: String(version ?? 'latest'), data, cachedAt: Date.now() };
  const db = await openDb();
  if (!db) {
    lsSet(key, entry);
    return true;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        lsSet(key, entry);
        resolve(false);
      };
      tx.onabort = () => {
        lsSet(key, entry);
        resolve(false);
      };
    } catch {
      lsSet(key, entry);
      resolve(false);
    }
  });
}

/** Delete one cache entry from both stores. */
export async function idbDel(key: string): Promise<void> {
  lsDel(key);
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** List all keys currently held by the cache (IDB + fallback). */
export async function idbKeys(): Promise<string[]> {
  const db = await openDb();
  const fb = lsKeys();
  if (!db) return fb;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(Array.from(new Set([...(req.result as string[]), ...fb])));
      req.onerror = () => resolve(fb);
    } catch {
      resolve(fb);
    }
  });
}

/** Remove every RankVolt cache entry (used by "Clear Offline Cache" in Settings). */
export async function idbClearAll(): Promise<number> {
  const keys = await idbKeys();
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  keys.forEach((k) => lsDel(k));
  return keys.length;
}

// ---------------------------------------------------------------------------
// Versioned helpers (public API used by the backend service)
// ---------------------------------------------------------------------------

export function testPayloadKey(testId: string): string {
  return `${TEST_PAYLOAD_PREFIX}${String(testId)}`;
}

/** Return cached test questions only when `version` matches exactly. */
export async function getCachedTestPayload<T = unknown>(testId: string, version: string | number): Promise<T | null> {
  const entry = await idbGet<T>(testPayloadKey(testId));
  if (!entry || !entry.data) return null;
  return String(entry.version) === String(version) ? entry.data : null;
}

export async function setCachedTestPayload<T = unknown>(testId: string, version: string | number, data: T): Promise<boolean> {
  return idbSet(testPayloadKey(testId), String(version), data);
}

/** Versioned notes payload — `version` is a signature of every note's id@version. */
export async function getCachedNotes<T = unknown>(version: string): Promise<T | null> {
  const entry = await idbGet<T>(NOTES_CACHE_KEY);
  if (!entry || !entry.data) return null;
  return entry.version === version ? entry.data : null;
}

export async function setCachedNotes<T = unknown>(version: string, data: T): Promise<boolean> {
  return idbSet(NOTES_CACHE_KEY, version, data);
}

/** Long-lived catalog manifest for first-paint / offline shell. */
export async function getCatalogManifest<T = any>(): Promise<T | null> {
  const entry = await idbGet<T>(CATALOG_MANIFEST_KEY);
  return entry?.data ?? null;
}

export async function setCatalogManifest<T = any>(data: T): Promise<boolean> {
  return idbSet(CATALOG_MANIFEST_KEY, 'manifest', data);
}

/** Clear every RankVolt offline cache entry (Settings → Clear Offline Cache). */
export async function clearOfflineCache(): Promise<number> {
  return idbClearAll();
}

export default {
  idbGet,
  idbSet,
  idbDel,
  idbKeys,
  clearAll: idbClearAll,
  testPayloadKey,
  getCachedTestPayload,
  setCachedTestPayload,
  getCachedNotes,
  setCachedNotes,
  getCatalogManifest,
  setCatalogManifest,
  clearOfflineCache
};
