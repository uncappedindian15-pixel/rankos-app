import { beforeEach, describe, expect, it, vi } from 'vitest';
import { repairPostLoginViewport, resetPostLoginViewportGuard } from '../src/utils/viewportGuard.js';

const ACCESS_TOKEN = 'access-token-for-viewport-test-123456789012';
const session = { user: { id: 'user-1' }, access_token: ACCESS_TOKEN, expires_at: 1234567890 };

function makeHarness({ href = 'https://rankos-in.vercel.app/', touch = true, clientWidth = 980 } = {}) {
  const localData = new Map([['sb-project-auth-token', JSON.stringify({ access_token: ACCESS_TOKEN })]]);
  const sessionData = new Map();
  const localStorage = {
    get length() { return localData.size; },
    key(index) { return [...localData.keys()][index] || null; },
    getItem(key) { return localData.get(key) ?? null; },
    setItem(key, value) { localData.set(key, String(value)); },
    removeItem(key) { localData.delete(key); }
  };
  const sessionStorage = {
    getItem(key) { return sessionData.get(key) ?? null; },
    setItem(key, value) { sessionData.set(key, String(value)); },
    removeItem(key) { sessionData.delete(key); }
  };
  const viewport = { setAttribute: vi.fn() };
  const win = {
    location: { href, origin: 'https://rankos-in.vercel.app', replace: vi.fn() },
    localStorage,
    sessionStorage,
    screen: { width: 412, height: 915 },
    visualViewport: { scale: 1 },
    matchMedia: vi.fn((query) => ({ matches: touch && query === '(pointer: coarse)' }))
  };
  const doc = {
    documentElement: { clientWidth },
    querySelector: vi.fn(() => viewport),
    createElement: vi.fn(() => ({ setAttribute: vi.fn() })),
    head: { appendChild: vi.fn() }
  };
  const nav = { maxTouchPoints: touch ? 1 : 0 };
  return { win, doc, nav, viewport, sessionData, localData };
}

describe('post-login viewport guard', () => {
  let h;
  beforeEach(() => { h = makeHarness(); });

  it('never reloads while the OAuth callback is unprocessed or the session is null', () => {
    h.win.location.href = 'https://rankos-in.vercel.app/?code=auth-code';
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(false);
    h.win.location.href = 'https://rankos-in.vercel.app/#access_token=opaque-token';
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(false);
    h.win.location.href = 'https://rankos-in.vercel.app/';
    expect(repairPostLoginViewport(null, true, h.win, h.doc, h.nav)).toBe(false);
    expect(h.win.location.replace).not.toHaveBeenCalled();
  });

  it('makes one clean root reload after a persisted mobile OAuth session and skips repeat calls', () => {
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(true);
    expect(h.viewport.setAttribute).toHaveBeenCalledWith(
      'content',
      'width=device-width, initial-scale=1.0, minimum-scale=1.0, viewport-fit=cover'
    );
    expect(h.win.sessionStorage.getItem('rv_oauth_vp_reloaded')).toBe(ACCESS_TOKEN.slice(-12));
    expect(h.win.location.replace).toHaveBeenCalledTimes(1);
    expect(h.win.location.replace).toHaveBeenCalledWith('https://rankos-in.vercel.app/');

    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(false);
    expect(h.win.location.replace).toHaveBeenCalledTimes(1);
  });

  it('clears its marker on logout so the next login cycle can repair again', () => {
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(true);
    resetPostLoginViewportGuard(h.win);
    expect(h.win.sessionStorage.getItem('rv_oauth_vp_reloaded')).toBeNull();
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(true);
    expect(h.win.location.replace).toHaveBeenCalledTimes(2);
  });

  it('does not reload without a persisted matching token or on a non-touch device', () => {
    h.localData.clear();
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(false);
    h = makeHarness({ touch: false });
    expect(repairPostLoginViewport(session, true, h.win, h.doc, h.nav)).toBe(false);
    expect(h.win.location.replace).not.toHaveBeenCalled();
  });
});
