import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idbGet, idbSet } from '../src/lib/idbCache.ts';
import { getCacheWriteGeneration, invalidateCacheWrites } from '../src/services/cacheGeneration.js';

describe('offline write invalidation', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', undefined);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('rejects a write captured before sign-out invalidation', async () => {
    const generation = getCacheWriteGeneration();
    const pending = idbSet('active_test', 'v1', { testId: 'old-account' }, generation);
    invalidateCacheWrites();

    expect(await pending).toBe(false);
    expect(await idbGet('active_test')).toBeNull();
  });

  it('allows a new write after the invalidation boundary', async () => {
    invalidateCacheWrites();
    expect(await idbSet('active_test', 'v1', { testId: 'new-account' })).toBe(true);
    expect((await idbGet('active_test'))?.data).toEqual({ testId: 'new-account' });
  });

  it('honors a request-validity callback while the cache write is pending', async () => {
    let current = true;
    const pending = idbSet('catalog', 'v1', { tests: [] }, null, () => current);
    current = false;

    expect(await pending).toBe(false);
    expect(await idbGet('catalog')).toBeNull();
  });
});
