import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const FALLBACK_KEY = 'rankvolt:idb-fb:active_test';

function entry(account, token) {
  return JSON.stringify({ version: 'v1', data: { account }, cachedAt: Date.now(), writeToken: token });
}

describe('recovery cleanup storage races', () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('does not delete a newer localStorage fallback entry while delete is waiting', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const cache = await import('../src/lib/idbCache.ts');
    const generations = await import('../src/services/cacheGeneration.js');
    const generation = generations.getCacheWriteGeneration();
    window.localStorage.setItem(FALLBACK_KEY, entry('old', 'old-write'));

    const removing = cache.idbDel('active_test', generation);
    // idbDel yields at its clear barrier before touching localStorage. Simulate
    // another account's fallback write in that window.
    window.localStorage.setItem(FALLBACK_KEY, entry('new', 'new-write'));

    expect(await removing).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(FALLBACK_KEY)).data.account).toBe('new');
  });

  it('does not remove the fallback after an auth-generation invalidation', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const cache = await import('../src/lib/idbCache.ts');
    const generations = await import('../src/services/cacheGeneration.js');
    const oldGeneration = generations.getCacheWriteGeneration();
    window.localStorage.setItem(FALLBACK_KEY, entry('old', 'old-write'));

    const removing = cache.idbDel('active_test', oldGeneration);
    generations.invalidateCacheWrites();
    window.localStorage.setItem(FALLBACK_KEY, entry('new', 'new-write'));

    expect(await removing).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(FALLBACK_KEY)).data.account).toBe('new');
  });
});
