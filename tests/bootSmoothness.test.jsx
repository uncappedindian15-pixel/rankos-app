/**
 * App-open feel regressions (26 Dec 2026).
 *
 * Owner report: "app open karte hi hallucination feel hoti hai, smooth nahi
 * khulta". Three concrete causes are locked down here:
 *
 *  1. TWO different splash designs (HTML preboot → React UltraBootSplash) — now
 *     one surface, rendered outside #root, cross-faded after first paint.
 *  2. A paying student briefly read a price-led "Free Plan · Get Pass ₹99"
 *     pill (plus the metal card's ₹ price and the upsell orb) while the
 *     subscription read was in flight.
 *  3. A long, scaling bento cascade that read as "still loading".
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { UltraBootSplash } from '../src/ultra/BootSplash.jsx';
import { BOOT_READY_EVENT, signalAppReady } from '../src/app/bootSurface.js';
import { BENTO_CONTAINER, BENTO_ITEM } from '../src/ultra/motion.jsx';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { hasPersistedSessionHint } from '../src/lib/sessionHint.js';
import { getExamById } from '../src/core/exams.js';

const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const afcat = getExamById('afcat');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.__rankvoltAppReadyFlag;
});

const baseState = {
  tests: [],
  attempts: [],
  mistakes: [],
  dailyGoals: [],
  streakDays: 0,
  targetExamId: 'afcat',
};

const renderHome = (overrides = {}) => render(
  <MissionCockpit
    appState={{ ...baseState, ...overrides.appState }}
    setAppState={() => {}}
    targetExam={afcat}
    hasPass={false}
    passEndsAt={null}
    {...overrides}
  />
);

describe('one splash surface', () => {
  it('keeps the boot splash outside #root so React can never swap it', () => {
    expect(html).toContain('id="rk-boot"');
    expect(html).toContain('class="rk-preboot"');
    // #root ships empty — the splash is a sibling, not React children.
    expect(html).toMatch(/<div id="root"><\/div>/);
    expect(html.indexOf('id="rk-boot"')).toBeLessThan(html.indexOf('<div id="root"></div>'));
  });

  it('cross-fades instead of cutting, and can always clear itself', () => {
    expect(html).toContain('.rk-boot--out');
    expect(html).toMatch(/transition:[^;]*opacity/);
    // Fail-safe lives in public/preboot.js (a 'self' script) so even a stale
    // cached bundle cannot trap the user behind the splash.
    const preboot = fs.readFileSync(path.resolve(__dirname, '..', 'public', 'preboot.js'), 'utf8');
    expect(preboot).toContain("getElementById('rk-boot')");
    expect(preboot).toContain('data-done');
    expect(preboot).toContain('rk-boot--out');
  });

  it('ships no inline executable script (production CSP is script-src self)', () => {
    const inlineTags = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)].map((match) => match[0]);
    expect(inlineTags.length).toBeGreaterThan(0); // the JSON-LD data block
    expect(inlineTags.every((tag) => tag.includes('application/ld+json'))).toBe(true);
  });

  it('honours prefers-reduced-motion for the splash animations', () => {
    expect(html).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    const reducedBlock = html.slice(html.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedBlock).toMatch(/\.rk-preboot-orbit/);
    expect(reducedBlock).toMatch(/animation: none/);
  });

  it('renders the identical composition from React (no second, different splash)', () => {
    render(<UltraBootSplash isDark={false} />);
    const surface = screen.getByRole('status');
    expect(surface.getAttribute('data-boot-surface')).toBe('react');
    expect(surface.getAttribute('aria-label')).toBe('Loading RankVolt');
    expect(within(surface).getByText('RANKVOLT')).toBeTruthy();
    expect(within(surface).getByText('Officer CBT Command')).toBeTruthy();
    // The old rotating "telemetry" copy is gone: it read as invented status.
    expect(document.body.textContent).not.toMatch(/Calibrating CBT exam engine/);
    expect(document.body.textContent).not.toMatch(/Entering command cockpit/);
    expect(document.body.textContent).not.toMatch(/Defence & Aviation Command/);
    // Same CSS classes as index.html → same geometry, same theme tokens.
    expect(surface.className).toContain('rk-preboot');
    expect(surface.querySelector('.rk-preboot-stage')).toBeTruthy();
    expect(surface.querySelector('.rk-preboot-bar')).toBeTruthy();
  });

  it('signals readiness with one event + flag', () => {
    const listener = vi.fn();
    window.addEventListener(BOOT_READY_EVENT, listener);
    expect(signalAppReady()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(window.__rankvoltAppReadyFlag).toBe(true);
    window.removeEventListener(BOOT_READY_EVENT, listener);
    // Safe when there is no window (SSR / node).
    expect(signalAppReady(null)).toBe(false);
  });
});

describe('no false plan state while the Pass is loading', () => {
  it('never shows Free plan, PRO or the ₹ price before the subscription settles', () => {
    renderHome({ hasPass: false, passPending: true, showPassPromo: true });
    expect(screen.getByText(/Checking Pass/)).toBeTruthy();
    expect(screen.queryByText('Free plan')).toBeNull();
    const header = screen.getByRole('banner');
    expect(within(header).queryByText('PRO')).toBeNull();
    // Metal card is neutral too: no price pill, no Unlock CTA, no promo row.
    expect(screen.queryByText('Unlock')).toBeNull();
    expect(screen.queryByText(/Unlock all 5 exams/)).toBeNull();
    expect(screen.queryByText('₹99')).toBeNull();
  });

  it('falls back to the real state once settled (paid → PRO, free → Free plan)', () => {
    const paid = renderHome({ hasPass: true, passPending: false, passEndsAt: '2027-06-23T00:00:00.000Z' });
    expect(within(screen.getByRole('banner')).getAllByText('PRO').length).toBe(1);
    expect(screen.queryByText(/Checking Pass/)).toBeNull();
    paid.unmount();

    renderHome({ hasPass: false, passPending: false });
    expect(screen.getByText('Free plan')).toBeTruthy();
    expect(screen.queryByText(/Checking Pass/)).toBeNull();
  });
});

describe('persisted-session hint (no login flash for returning students)', () => {
  const storageWith = (entries) => ({
    length: entries.length,
    key: (i) => entries[i]?.[0] ?? null,
    getItem: (k) => entries.find(([key]) => key === k)?.[1] ?? null,
  });

  it('detects the app Supabase session key with a stored value', () => {
    expect(hasPersistedSessionHint(storageWith([['rankvolt-auth', '{"access_token":"x"}']]))).toBe(true);
  });

  it('detects Supabase default and chunked session keys', () => {
    expect(hasPersistedSessionHint(storageWith([['sb-abc123-auth-token', '{}']]))).toBe(true);
    expect(hasPersistedSessionHint(storageWith([['sb-abc123-auth-token.0', 'chunk']]))).toBe(true);
  });

  it('ignores unrelated keys and empty/null session values', () => {
    expect(hasPersistedSessionHint(storageWith([['rankvolt_sound_enabled', 'true']]))).toBe(false);
    expect(hasPersistedSessionHint(storageWith([['rankvolt-auth', '']]))).toBe(false);
    expect(hasPersistedSessionHint(storageWith([['rankvolt-auth', 'null']]))).toBe(false);
    expect(hasPersistedSessionHint(storageWith([]))).toBe(false);
  });

  it('never throws when storage is blocked', () => {
    const blocked = {
      length: 1,
      key: () => 'rankvolt-auth',
      getItem: () => { throw new Error('storage unavailable'); },
    };
    expect(hasPersistedSessionHint(blocked)).toBe(false);
  });

  it('reads the real localStorage by default', () => {
    window.localStorage.clear();
    expect(hasPersistedSessionHint()).toBe(false);
    window.localStorage.setItem('rankvolt-auth', '{"user":{"id":"u1"}}');
    expect(hasPersistedSessionHint()).toBe(true);
    window.localStorage.removeItem('rankvolt-auth');
    expect(hasPersistedSessionHint()).toBe(false);
  });
});

describe('calm bento choreography', () => {
  it('settles the whole grid quickly and never scales card text', () => {
    expect(BENTO_CONTAINER.show.transition.staggerChildren).toBeLessThanOrEqual(0.04);
    expect(BENTO_CONTAINER.show.transition.delayChildren).toBe(0);
    expect(BENTO_ITEM.hidden.scale).toBeUndefined();
    expect(BENTO_ITEM.hidden.y).toBeLessThanOrEqual(12);
  });
});
