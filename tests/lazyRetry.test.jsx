import { describe, expect, it } from 'vitest';
import { retryChunkImport } from '../src/utils/lazyWithRetry.js';

function browserMock() {
  const values = new Map();
  return {
    sessionStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
    location: { reloadCount: 0, reload() { this.reloadCount += 1; } },
  };
}

describe('lazy chunk retry', () => {
  it('retries a chunk failure once per session and resets after success', async () => {
    const browser = browserMock();
    const failure = new Error('Failed to fetch dynamically imported module');
    await expect(retryChunkImport(() => Promise.reject(failure), 'workspace', browser)).rejects.toBe(failure);
    expect(browser.location.reloadCount).toBe(1);
    await expect(retryChunkImport(() => Promise.reject(failure), 'workspace', browser)).rejects.toBe(failure);
    expect(browser.location.reloadCount).toBe(1);
    const module = { default: 'loaded' };
    await expect(retryChunkImport(() => Promise.resolve(module), 'workspace', browser)).resolves.toBe(module);
    await expect(retryChunkImport(() => Promise.reject(failure), 'workspace', browser)).rejects.toBe(failure);
    expect(browser.location.reloadCount).toBe(2);
  });

  it('does not reload for application errors or non-chunk failures', async () => {
    const browser = browserMock();
    const error = new Error('Permission denied');
    await expect(retryChunkImport(() => Promise.reject(error), 'screen', browser)).rejects.toBe(error);
    expect(browser.location.reloadCount).toBe(0);
  });
});
