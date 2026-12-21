/**
 * Task-5 app-level rendering tests (Vitest + Testing Library + jsdom).
 *
 * (a) logged-out  → ONLY the RankVolt Google Login screen; zero guest mode,
 *                   zero dashboard chrome.
 * (b) logged-in with an EMPTY Supabase catalog → every tab renders
 *     (Home, Practice, Chapter Sets, PYQ Vault, Full Mocks, Revise, Stats,
 *     Owner Studio) with ZERO ErrorBoundary crashes.
 *
 * The real Supabase client and the IndexedDB cache are mocked so the suite is
 * fully offline and deterministic.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { LazyMotion, domAnimation } from 'framer-motion';

const OWNER_EMAIL = 'pushpendrasinghnitharwal@gmail.com';

// Mutable harness shared with the vi.mock factories (hoisted).
const h = vi.hoisted(() => ({
  loggedIn: false,
  profile: null
}));

vi.mock('../src/lib/supabase', () => {
  const OWNER = 'pushpendrasinghnitharwal@gmail.com';
  const authUser = {
    id: 'u-test-00000000-0000-4000-8000-000000000001',
    email: OWNER,
    user_metadata: { full_name: 'Pushpendra Singh', avatar_url: '' }
  };
  const isOwnerEmail = (email) => String(email || '').trim().toLowerCase() === OWNER;

  // Chainable query builder: every list query resolves to an empty result set
  // (empty database), matching the Supabase response shape.
  const makeQuery = () => {
    const q = {};
    [
      'select', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'is',
      'like', 'ilike', 'or', 'and', 'order', 'limit', 'range',
      'insert', 'upsert', 'update', 'delete', 'contains', 'filter'
    ].forEach((m) => { q[m] = () => q; });
    q.maybeSingle = () => Promise.resolve({ data: null, error: null });
    q.single = () => Promise.resolve({ data: null, error: null });
    q.then = (onFulfilled, onRejected) =>
      Promise.resolve({ data: [], error: null }).then(onFulfilled, onRejected);
    return q;
  };

  const client = {
    from: () => makeQuery(),
    rpc: () => {
      const q = {};
      q.then = (onFulfilled, onRejected) =>
        Promise.resolve({ data: [], error: null }).then(onFulfilled, onRejected);
      return q;
    },
    auth: {
      getSession: async () => ({ data: { session: h.loggedIn ? { user: authUser } : null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {}
    }
  };

  return {
    SUPABASE_ENABLED: true,
    OWNER_EMAIL: OWNER,
    supabase: client,
    getSupabase: () => client,
    signInWithGoogle: async () => null,
    getAuthSession: async () => (h.loggedIn ? { user: authUser } : null),
    getAccessToken: async () => 'test-access-token',
    onAuthStateChange: (callback) => {
      // Fire asynchronously like the real SDK.
      setTimeout(() => callback(h.loggedIn ? authUser : null), 0);
      return () => {};
    },
    signOut: async () => {},
    isOwnerEmail,
    fetchProfile: async () => (
      h.loggedIn && h.profile
        ? { status: 'found', data: h.profile }
        : { status: 'not_found', data: null }
    ),
    saveProfilePatch: async () => true,
    setProfileXp: async () => true,
    addProfileXp: async () => 0,
    EXAM_PICKER_OPTIONS: [],
    needsExamPicker: () => false
  };
});

vi.mock('../src/lib/idbCache', () => ({
  idbGet: async () => null,
  idbSet: async () => {},
  idbDel: async () => {},
  idbClearAll: async () => {},
  getCachedTestPayload: async () => null,
  setCachedTestPayload: async () => {},
  getCachedNotes: async () => null,
  setCachedNotes: async () => {},
  getCatalogManifest: async () => null,
  setCatalogManifest: async () => {},
  clearOfflineCache: async () => {}
}));

// eslint-disable-next-line import/first
import App from '../App.jsx';

const OWNER_PROFILE = {
  id: 'u-test-00000000-0000-4000-8000-000000000001',
  email: OWNER_EMAIL,
  full_name: 'Pushpendra Singh',
  avatar_id: 'avatar_1',
  selected_exam: 'neet-ug',
  whatsapp_number: null,
  total_xp: 0,
  badges: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z'
};

function renderApp() {
  return render(
    <LazyMotion features={domAnimation}>
      <App />
    </LazyMotion>
  );
}

const noCrash = () => {
  expect(screen.queryByText('Something went wrong')).toBeNull();
};

beforeEach(() => {
  h.loggedIn = false;
  h.profile = null;
});

describe('logged-out → Google Login only (no guest mode)', () => {
  it('renders ONLY the RankVolt login with Continue with Google; zero guest/dashboard', async () => {
    h.loggedIn = false;
    h.profile = null;
    renderApp();

    // The clean login screen appears after boot resolves.
    await screen.findByText('Continue with Google', undefined, { timeout: 5000 });

    // Zero guest mode / demo fallback anywhere.
    expect(screen.queryByText(/Continue as Guest/i)).toBeNull();
    expect(screen.queryByText(/Explore Live Demo/i)).toBeNull();
    expect(screen.queryByText(/Sign In & Save Progress/i)).toBeNull();
    expect(screen.queryByText(/guest/i)).toBeNull();

    // No dashboard chrome: no bottom dock, no desktop rail, no drawer.
    expect(screen.queryByLabelText('Bottom navigation')).toBeNull();
    expect(screen.queryByTitle('Full navigation drawer')).toBeNull();
    expect(screen.queryByText('Hello,')).toBeNull();

    // Crash-free.
    noCrash();
  });
});

describe('logged-in + empty DB → every tab renders crash-free', () => {
  it('renders Home, Practice, Chapter Sets, PYQ Vault, Full Mocks, Revise, Stats, Owner Studio with ZERO ErrorBoundary crashes', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();

    // ---- Home (target exam preselected → shell, no picker) ----
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    await screen.findByText('Tests coming soon', undefined, { timeout: 5000 });
    noCrash();

    const dock = screen.getByLabelText('Bottom navigation');

    // ---- Practice → auto-opens the target-exam workspace (Chapter Sets cockpit) ----
    fireEvent.click(within(dock).getByText('Practice'));
    await screen.findByText('Chapters (0)', undefined, { timeout: 5000 });
    await screen.findByText('Tests coming soon', undefined, { timeout: 5000 });
    await screen.findByText('Open Owner Studio to Deploy JSON'); // owner-only CTA
    noCrash();

    // ---- Chapter Sets (drawer → Mock Tests → chapter segment) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText('Mock Tests'));
    await screen.findByText('Chapters (0)', undefined, { timeout: 5000 });
    await screen.findByText('Full Mocks (0)');
    await screen.findByText('Tests coming soon'); // chapter registry → catalog empty card
    noCrash();

    // ---- Full Mocks segment ----
    fireEvent.click(screen.getByText('Full Mocks (0)'));
    await screen.findByText('Tests coming soon', undefined, { timeout: 5000 });
    noCrash();

    // ---- PYQ Vault (drawer → PYQ Vault) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText('PYQ Vault'));
    await screen.findByText('Full PYQ Papers', undefined, { timeout: 5000 });
    await screen.findByText('Subject-wise PYQs');
    expect((await screen.findAllByText('Coming Soon')).length).toBeGreaterThan(0);
    noCrash();

    // ---- Short Notes Library (drawer → notes tab, empty catalog) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText('Short Notes Library'));
    await screen.findByText('Tests coming soon', undefined, { timeout: 5000 });
    noCrash();

    // ---- Revise ----
    fireEvent.click(within(dock).getByText('Revise'));
    await screen.findByText(/mistake queue/i, undefined, { timeout: 5000 });
    noCrash();

    // ---- Stats ----
    fireEvent.click(within(dock).getByText('Stats'));
    await screen.findByText('Target Exam Pass', undefined, { timeout: 5000 });
    noCrash();

    // ---- Owner Studio (owner-only, via TopBar Studio button) ----
    fireEvent.click(screen.getByTitle('Owner Admin Studio'));
    await screen.findByText('Admin Studio', undefined, { timeout: 5000 });
    noCrash();

    // Still zero crashes after the full tour.
    expect(screen.queryByText('Something went wrong')).toBeNull();
  }, 30000);
});
