/**
 * RankVolt — Bandwidth-safe offline cache.
 *
 * Native IndexedDB wrapper (no third-party deps) with a localStorage fallback.
 * Every entry is stored as `{ version, data }` so a newer server `version`
 * invalidates stale copies automatically and students only refetch changed
 * content (test payloads / notes) — saving Supabase Free-tier bandwidth.
 */

import { getCacheWriteGeneration, invalidateCacheWrites } from '../services/cacheGeneration.js';

const DB_NAME = 'rankvolt-cache';
const STORE_NAME = 'kv';
const LS_PREFIX = 'rankvolt:idb-fb:';

function scopeSuffix(scope?: string | null): string {
  const value = String(scope || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return value ? `:${value}` : '';
}

export const TEST_PAYLOAD_PREFIX = 'test_payload_';
export const NOTES_CACHE_KEY = 'notes_payload';
export const CATALOG_MANIFEST_KEY = 'rankvolt:catalog-manifest:v1';

export type VersionedEntry<T = unknown> = {
  version: string;
  data: T;
  cachedAt?: number;
  /** Internal write identity used to avoid deleting a newer account's entry. */
  writeToken?: string;
};

let writeSequence = 0;
function nextWriteToken(): string {
  writeSequence += 1;
  return `${Date.now().toString(36)}-${writeSequence.toString(36)}`;
}

function canUseIndexedDB(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let clearBarrier: Promise<unknown> | null = null;

async function waitForCacheClear(): Promise<boolean> {
  const barrier = clearBarrier;
  if (!barrier) return true;
  try {
    await barrier;
    return true;
  } catch {
    return false;
  }
}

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

function lsRemoveIfWrite(key: string, writeToken: string): void {
  const current = lsGet(key) as VersionedEntry | null;
  if (current?.writeToken === writeToken) lsDel(key);
}

function sameCacheEntry(left: VersionedEntry | null, right: VersionedEntry | null): boolean {
  if (left == null || right == null) return left === right;
  if (left.writeToken || right.writeToken) return left.writeToken === right.writeToken;
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return false;
  }
}

/**
 * Delete the fallback entry only if it is still the entry observed when this
 * delete started. A null expected entry must not delete a value written while
 * this operation was awaiting IndexedDB or its clear barrier.
 */
function lsRemoveIfUnchanged(key: string, expected: VersionedEntry | null): boolean {
  const current = lsGet(key) as VersionedEntry | null;
  if (current == null) return true;
  if (!sameCacheEntry(current, expected)) return false;
  lsDel(key);
  return true;
}

/**
 * Remove a write that lost an invalidation race, but only if it is still the
 * entry that transaction committed. A newer write may already have replaced it;
 * deleting by key alone could erase that newer account's data.
 */
function removeStaleWrite(db: IDBDatabase | null, key: string, entry: VersionedEntry): Promise<void> {
  const writeToken = entry.writeToken;
  if (!writeToken) return Promise.resolve();
  lsRemoveIfWrite(key, writeToken);
  if (!db) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const current = req.result as VersionedEntry | undefined;
        if (current?.writeToken === writeToken) store.delete(key);
      };
      req.onerror = () => resolve();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** Read a raw cache entry (or null). Falls back to localStorage when IDB is unavailable.
 * The generation is captured at invocation so a sign-out/account cleanup cannot
 * resolve a pending read with the previous account's entry.
 */
export async function idbGet<T = unknown>(
  key: string,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<VersionedEntry<T> | null> {
  const readGeneration = expectedGeneration ?? getCacheWriteGeneration();
  const canRead = () => {
    try {
      return readGeneration === getCacheWriteGeneration()
        && (typeof isCurrent !== 'function' || isCurrent());
    } catch {
      return false;
    }
  };
  if (!canRead()) return null;
  if (!await waitForCacheClear() || !canRead()) return null;
  const db = await openDb();
  if (!canRead()) return null;
  if (!db) return lsGet(key) as VersionedEntry<T> | null;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: VersionedEntry<T> | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const fallback = () => finish(canRead() ? lsGet(key) as VersionedEntry<T> | null : null);
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => finish(canRead() ? (req.result as VersionedEntry<T>) || null : null);
      req.onerror = fallback;
      tx.onerror = fallback;
      tx.onabort = fallback;
    } catch {
      fallback();
    }
  });
}

/**
 * Write a raw `{ version, data }` cache entry. `expectedGeneration` is captured
 * by an async read at its start; if sign-out/account cleanup advances the
 * generation while that read is pending, the stale write is rejected.
 */
export async function idbSet<T = unknown>(
  key: string,
  version: string,
  data: T,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<boolean> {
  const writeGeneration = expectedGeneration ?? getCacheWriteGeneration();
  const canWrite = () => {
    try {
      return writeGeneration === getCacheWriteGeneration()
        && (typeof isCurrent !== 'function' || isCurrent());
    } catch {
      return false;
    }
  };
  if (!canWrite()) return false;
  if (!await waitForCacheClear() || !canWrite()) return false;
  const entry: VersionedEntry<T> = {
    version: String(version ?? 'latest'),
    data,
    cachedAt: Date.now(),
    writeToken: nextWriteToken(),
  };
  const db = await openDb();
  if (!await waitForCacheClear() || !canWrite()) return false;
  if (!db) {
    if (!canWrite()) return false;
    lsSet(key, entry);
    return true;
  }
  return new Promise((resolve) => {
    let settled = false;
    let cleaningStaleWrite = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const cleanupStaleWrite = () => {
      if (cleaningStaleWrite) return;
      cleaningStaleWrite = true;
      // The transaction may have committed just before invalidation. Clean up
      // that exact write, but never delete a replacement written by a newer scope.
      void removeStaleWrite(db, key, entry).then(() => finish(false));
    };
    const rejectWrite = () => {
      if (canWrite()) {
        lsSet(key, entry);
        finish(false);
        return;
      }
      cleanupStaleWrite();
    };
    try {
      if (!canWrite()) {
        finish(false);
        return;
      }
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry, key);
      tx.oncomplete = () => {
        if (canWrite()) {
          finish(true);
          return;
        }
        cleanupStaleWrite();
      };
      tx.onerror = rejectWrite;
      tx.onabort = rejectWrite;
    } catch {
      rejectWrite();
    }
  });
}

/** Delete one cache entry from both stores. A generation change invalidates the
 * delete before it touches IndexedDB and prevents a pending transaction from
 * removing an entry written by the next account.
 */
export async function idbDel(
  key: string,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<boolean> {
  const deleteGeneration = expectedGeneration ?? getCacheWriteGeneration();
  const canDelete = () => {
    try {
      return deleteGeneration === getCacheWriteGeneration()
        && (typeof isCurrent !== 'function' || isCurrent());
    } catch {
      return false;
    }
  };
  if (!canDelete()) return false;
  // Capture the fallback value before any await. The subsequent compare prevents
  // an old cleanup from deleting a newer account's localStorage recovery entry.
  const fallbackBefore = lsGet(key) as VersionedEntry | null;
  if (!await waitForCacheClear() || !canDelete()) return false;
  const db = await openDb();
  if (!canDelete()) return false;
  const fallbackRemoved = lsRemoveIfUnchanged(key, fallbackBefore);
  if (!db) return fallbackRemoved;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      tx.oncomplete = () => finish(canDelete() && fallbackRemoved);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
      const req = store.get(key);
      req.onsuccess = () => {
        // Do not issue the delete if invalidation happened while the read was
        // pending. A newer account's entry must survive this old cleanup.
        if (!canDelete()) {
          finish(false);
          return;
        }
        store.delete(key);
      };
      req.onerror = () => finish(false);
    } catch {
      finish(false);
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
export async function idbClearAll(isCurrent: (() => boolean) | null = null): Promise<number> {
  const canClear = () => {
    try {
      return typeof isCurrent !== 'function' || isCurrent();
    } catch {
      return false;
    }
  };
  if (!canClear()) return 0;
  const previousBarrier = clearBarrier;
  // The barrier is installed before the first await. Writes started during the
  // clear wait for it instead of being queued ahead of the clear and deleted.
  const operation = (async () => {
    if (previousBarrier) {
      try {
        await previousBarrier;
      } catch {
        // A later clear may retry after an earlier failed clear.
      }
      if (!canClear()) return 0;
    }
    // Invalidate pending readers before clearing so their late writes cannot
    // recreate entries after this clear completes.
    invalidateCacheWrites();
    const clearGeneration = getCacheWriteGeneration();
    const isClearCurrent = () => canClear() && clearGeneration === getCacheWriteGeneration();
    if (!isClearCurrent()) return 0;
    const keys = await idbKeys();
    if (!isClearCurrent()) return 0;
    const db = await openDb();
    if (!isClearCurrent()) return 0;
    if (db) {
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('IndexedDB cache clear failed'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB cache clear was aborted'));
        } catch (error) {
          reject(error);
        }
      });
    }
    if (!isClearCurrent()) return 0;
    keys.forEach((k) => lsDel(k));
    return keys.length;
  })();
  clearBarrier = operation;
  try {
    return await operation;
  } finally {
    if (clearBarrier === operation) clearBarrier = null;
  }
}

// ---------------------------------------------------------------------------
// Versioned helpers (public API used by the backend service)
// ---------------------------------------------------------------------------

export function testPayloadKey(testId: string, scope?: string | null): string {
  return `${TEST_PAYLOAD_PREFIX}${String(testId)}${scopeSuffix(scope)}`;
}

/** Return cached test questions only when `version` matches exactly. */
export async function getCachedTestPayload<T = unknown>(
  testId: string,
  version: string | number,
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<T | null> {
  const entry = await idbGet<T>(testPayloadKey(testId, scope), expectedGeneration, isCurrent);
  if (!entry || !entry.data) return null;
  return String(entry.version) === String(version) ? entry.data : null;
}

export async function setCachedTestPayload<T = unknown>(
  testId: string,
  version: string | number,
  data: T,
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<boolean> {
  return idbSet(testPayloadKey(testId, scope), String(version), data, expectedGeneration, isCurrent);
}

/** Versioned notes payload — `version` is a signature of every note's id@version. */
export async function getCachedNotes<T = unknown>(
  version: string,
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<T | null> {
  const entry = await idbGet<T>(`${NOTES_CACHE_KEY}${scopeSuffix(scope)}`, expectedGeneration, isCurrent);
  if (!entry || !entry.data) return null;
  return entry.version === version ? entry.data : null;
}

export async function setCachedNotes<T = unknown>(
  version: string,
  data: T,
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<boolean> {
  return idbSet(`${NOTES_CACHE_KEY}${scopeSuffix(scope)}`, version, data, expectedGeneration, isCurrent);
}

/** Long-lived catalog manifest for first-paint / offline shell. */
export async function getCatalogManifest<T = any>(
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<T | null> {
  const entry = await idbGet<T>(`${CATALOG_MANIFEST_KEY}${scopeSuffix(scope)}`, expectedGeneration, isCurrent);
  return entry?.data ?? null;
}

export async function setCatalogManifest<T = any>(
  data: T,
  scope?: string | null,
  expectedGeneration: number | null = null,
  isCurrent: (() => boolean) | null = null,
): Promise<boolean> {
  return idbSet(`${CATALOG_MANIFEST_KEY}${scopeSuffix(scope)}`, 'manifest', data, expectedGeneration, isCurrent);
}

/** Clear every RankVolt offline cache entry (Settings → Clear Offline Cache). */
export async function clearOfflineCache(isCurrent: (() => boolean) | null = null): Promise<number> {
  return idbClearAll(isCurrent);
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
