import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A deliberately small IndexedDB fake. Unlike the localStorage tests, this lets
// us pause a readwrite transaction after its put and choose the commit order.
function createFakeIndexedDB() {
  const values = new Map();
  const pendingWrites = [];
  const pendingClears = [];
  const pendingReads = [];
  let holdClear = false;
  let holdRead = false;
  const clone = (value) => globalThis.structuredClone
    ? globalThis.structuredClone(value)
    : JSON.parse(JSON.stringify(value));

  const db = {
    objectStoreNames: { contains: () => true },
    transaction() {
      const tx = {
        operations: [],
        inRequest: false,
        oncomplete: null,
        onerror: null,
        onabort: null,
      };
      const complete = () => {
        const index = pendingWrites.indexOf(tx);
        if (index >= 0) pendingWrites.splice(index, 1);
        tx.operations.forEach((operation) => operation());
        tx.operations = [];
        tx.oncomplete?.();
      };
      tx.complete = complete;
      const scheduleComplete = () => queueMicrotask(complete);
      const store = {
        put(entry, key) {
          tx.operations.push(() => values.set(key, clone(entry)));
          pendingWrites.push(tx);
        },
        get(key) {
          const req = {};
          const deliver = (result = values.get(key)) => {
            tx.inRequest = true;
            req.result = result;
            req.onsuccess?.();
            tx.inRequest = false;
            queueMicrotask(complete);
          };
          if (holdRead) {
            holdRead = false;
            // A paused read represents a snapshot taken before invalidation.
            const snapshot = values.get(key);
            pendingReads.push({ tx, deliver: () => deliver(snapshot) });
          } else {
            // Normal requests observe the latest committed value when they run.
            queueMicrotask(() => deliver());
          }
          return req;
        },
        delete(key) {
          tx.operations.push(() => values.delete(key));
          if (!tx.inRequest) scheduleComplete();
        },
        clear() {
          tx.operations.push(() => values.clear());
          if (holdClear) {
            holdClear = false;
            pendingClears.push(tx);
          } else if (!tx.inRequest) scheduleComplete();
        },
        getAllKeys() {
          const req = {};
          queueMicrotask(() => {
            tx.inRequest = true;
            req.result = Array.from(values.keys());
            req.onsuccess?.();
            tx.inRequest = false;
            queueMicrotask(complete);
          });
          return req;
        },
      };
      tx.objectStore = () => store;
      return tx;
    },
  };

  return {
    pendingWrites,
    pendingClears,
    pendingReads,
    holdNextClear() {
      holdClear = true;
    },
    holdNextRead() {
      holdRead = true;
    },
    indexedDB: {
      open() {
        const req = { result: db };
        queueMicrotask(() => req.onsuccess?.());
        return req;
      },
    },
    completeNextWrite() {
      const tx = pendingWrites[0];
      if (!tx) throw new Error('No pending write transaction');
      tx.complete();
    },
    completeNextRead() {
      const read = pendingReads.shift();
      if (!read) throw new Error('No pending read transaction');
      read.deliver();
    },
    completeNextClear() {
      const tx = pendingClears.shift();
      if (!tx) throw new Error('No pending clear transaction');
      tx.complete();
    },
    abortNextClear() {
      const tx = pendingClears.shift();
      if (!tx) throw new Error('No pending clear transaction');
      tx.error = new Error('clear aborted for test');
      tx.onabort?.();
    },
  };
}

describe('IndexedDB invalidation timing', () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  async function setup() {
    const fake = createFakeIndexedDB();
    vi.stubGlobal('indexedDB', fake.indexedDB);
    const cache = await import('../src/lib/idbCache.ts');
    const generations = await import('../src/services/cacheGeneration.js');
    return { fake, cache, generations };
  }

  it('removes a stale entry when invalidation happens before the IDB commit', async () => {
    const { fake, cache, generations } = await setup();
    const generation = generations.getCacheWriteGeneration();
    const pending = cache.idbSet('active_test', 'v1', { account: 'old' }, generation);
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));

    generations.invalidateCacheWrites();
    fake.completeNextWrite();

    expect(await pending).toBe(false);
    expect(await cache.idbGet('active_test')).toBeNull();
  });

  it('does not delete a newer write queued behind the invalidated write', async () => {
    const { fake, cache, generations } = await setup();
    const oldGeneration = generations.getCacheWriteGeneration();
    const oldWrite = cache.idbSet('active_test', 'v1', { account: 'old' }, oldGeneration);
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));

    generations.invalidateCacheWrites();
    const newWrite = cache.idbSet('active_test', 'v1', { account: 'new' });
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(2));

    fake.completeNextWrite();
    fake.completeNextWrite();

    expect(await oldWrite).toBe(false);
    expect(await newWrite).toBe(true);
    expect((await cache.idbGet('active_test'))?.data).toEqual({ account: 'new' });
  });

  it('waits for an in-progress clear before committing a newer write', async () => {
    const { fake, cache } = await setup();
    fake.holdNextClear();
    const clearing = cache.idbClearAll();
    await vi.waitFor(() => expect(fake.pendingClears).toHaveLength(1));

    const newWrite = cache.idbSet('active_test', 'v1', { account: 'new' });
    await Promise.resolve();
    expect(fake.pendingWrites).toHaveLength(0);

    fake.completeNextClear();
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));
    fake.completeNextWrite();

    expect(await clearing).toBe(0);
    expect(await newWrite).toBe(true);
    expect((await cache.idbGet('active_test'))?.data).toEqual({ account: 'new' });
  });

  it('fails a pending read on clear and holds a newer read until the clear finishes', async () => {
    const { fake, cache } = await setup();
    const seed = cache.idbSet('active_test', 'v1', { account: 'old' });
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));
    fake.completeNextWrite();
    expect(await seed).toBe(true);

    fake.holdNextRead();
    const oldRead = cache.idbGet('active_test');
    await vi.waitFor(() => expect(fake.pendingReads).toHaveLength(1));
    fake.holdNextClear();
    const clearing = cache.idbClearAll();
    await vi.waitFor(() => expect(fake.pendingClears).toHaveLength(1));
    const newRead = cache.idbGet('active_test');

    fake.completeNextRead();
    expect(await oldRead).toBeNull();
    fake.completeNextClear();

    expect(await clearing).toBe(1);
    expect(await newRead).toBeNull();
  });

  it('does not let an old delete remove a newer account entry', async () => {
    const { fake, cache, generations } = await setup();
    const oldGeneration = generations.getCacheWriteGeneration();
    fake.holdNextRead();
    const removing = cache.idbDel('active_test', oldGeneration);
    await vi.waitFor(() => expect(fake.pendingReads).toHaveLength(1));

    generations.invalidateCacheWrites();
    const newWrite = cache.idbSet('active_test', 'v1', { account: 'new' });
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));
    fake.completeNextRead();

    expect(await removing).toBe(false);
    fake.completeNextWrite();
    expect(await newWrite).toBe(true);
    expect((await cache.idbGet('active_test'))?.data).toEqual({ account: 'new' });
  });

  it('rejects an aborted clear instead of reporting a successful cleanup', async () => {
    const { fake, cache } = await setup();
    const seed = cache.idbSet('active_test', 'v1', { account: 'old' });
    await vi.waitFor(() => expect(fake.pendingWrites).toHaveLength(1));
    fake.completeNextWrite();
    expect(await seed).toBe(true);

    fake.holdNextClear();
    const clearing = cache.idbClearAll();
    await vi.waitFor(() => expect(fake.pendingClears).toHaveLength(1));
    fake.abortNextClear();

    await expect(clearing).rejects.toThrow('clear aborted for test');
  });

  it('serializes a second clear behind the first barrier', async () => {
    const { fake, cache } = await setup();
    fake.holdNextClear();
    const first = cache.idbClearAll();
    await vi.waitFor(() => expect(fake.pendingClears).toHaveLength(1));
    const second = cache.idbClearAll();
    await Promise.resolve();
    expect(fake.pendingClears).toHaveLength(1);

    fake.completeNextClear();
    expect(await first).toBe(0);
    expect(await second).toBe(0);
  });
});
