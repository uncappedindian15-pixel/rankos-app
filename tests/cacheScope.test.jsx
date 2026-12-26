import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCachedNotes,
  getCachedTestPayload,
  setCachedNotes,
  setCachedTestPayload,
  testPayloadKey,
} from '../src/lib/idbCache.ts';

describe('access-scoped offline payload caches', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', undefined);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('does not share question payloads between accounts or access tiers', async () => {
    const freeScope = 'user-a:ready:restricted:manual_upi';
    const passScope = 'user-a:ready:unlocked:manual_upi';
    await setCachedTestPayload('paper-1', 4, [{ id: 'paid-q' }], passScope);

    expect(testPayloadKey('paper-1', freeScope)).not.toBe(testPayloadKey('paper-1', passScope));
    expect(await getCachedTestPayload('paper-1', 4, freeScope)).toBeNull();
    expect(await getCachedTestPayload('paper-1', 4, passScope)).toEqual([{ id: 'paid-q' }]);
  });

  it('does not share note bodies between access scopes', async () => {
    const freeScope = 'user-a:ready:restricted:manual_upi';
    const passScope = 'user-a:ready:unlocked:manual_upi';
    await setCachedNotes('note-1@2', [{ id: 'note-1', is_free: false }], passScope);

    expect(await getCachedNotes('note-1@2', freeScope)).toBeNull();
    expect(await getCachedNotes('note-1@2', passScope)).toEqual([{ id: 'note-1', is_free: false }]);
  });
});
