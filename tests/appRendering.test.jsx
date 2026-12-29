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
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { LazyMotion, domAnimation } from 'framer-motion';

const OWNER_EMAIL = 'pushpendrasinghnitharwal@gmail.com';

// Mutable harness shared with the vi.mock factories (hoisted).
const h = vi.hoisted(() => ({
  loggedIn: false,
  profile: null,
  signInError: null,
  googleUser: null,
  profileRequests: [],
  authInitialization: null,
  authCallback: null,
  clearCount: 0,
  clearFailures: 0,
  profileGate: null,
  profileStarted: null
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
      getSession: async () => ({ data: { session: h.loggedIn ? { user: authUser } : null }, error: null }),
      initialize: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {}
    }
  };

  return {
    SUPABASE_ENABLED: true,
    BOOTED_FROM_OAUTH: false,
    OWNER_EMAIL: OWNER,
    supabase: client,
    getSupabase: () => client,
    initializeAuth: () => h.authInitialization || Promise.resolve({
      session: h.loggedIn ? { user: authUser } : null,
      error: null
    }),
    signInWithGoogle: async () => {
      if (h.signInError) throw h.signInError;
      return h.googleUser || null;
    },
    getAuthSession: async () => (h.loggedIn ? { user: authUser } : null),
    getAccessToken: async () => 'test-access-token',
    onAuthStateChange: (callback) => {
      h.authCallback = callback;
      // INITIAL_SESSION follows auth initialization, just like the real SDK.
      (h.authInitialization || Promise.resolve()).then(() => {
        callback(h.loggedIn ? authUser : null, 'INITIAL_SESSION');
      });
      return () => {
        if (h.authCallback === callback) h.authCallback = null;
      };
    },
    signOut: async () => {},
    isOwnerEmail,
    fetchProfile: async (uid) => {
      h.profileRequests.push(uid);
      h.profileStarted?.();
      if (h.profileGate) await h.profileGate;
      return h.loggedIn && h.profile
        ? { status: 'found', data: h.profile }
        : { status: 'not_found', data: null };
    },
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
  clearOfflineCache: async () => {
    h.clearCount += 1;
    if (h.clearFailures > 0) {
      h.clearFailures -= 1;
      return false;
    }
  }
}));

import App from '../src/app/App.jsx';

const OWNER_PROFILE = {
  id: 'u-test-00000000-0000-4000-8000-000000000001',
  email: OWNER_EMAIL,
  full_name: 'Pushpendra Singh',
  avatar_id: 'avatar_1',
  selected_exam: 'aai-je-atc',
  whatsapp_number: null,
  total_xp: 0,
  badges: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z'
};

const authUserForTest = (overrides = {}) => ({
  id: OWNER_PROFILE.id,
  email: OWNER_EMAIL,
  user_metadata: { full_name: 'Pushpendra Singh', avatar_url: '' },
  ...overrides,
});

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
  window.history.replaceState({}, '', '/');
  h.loggedIn = false;
  h.profile = null;
  h.signInError = null;
  h.googleUser = null;
  h.profileRequests = [];
  h.authInitialization = null;
  h.authCallback = null;
  h.clearCount = 0;
  h.clearFailures = 0;
  h.profileGate = null;
  h.profileStarted = null;
});

afterEach(() => {
  cleanup();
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

describe('returning student: no login flash while the session resolves', () => {
  it('holds the boot splash and never paints Login when a persisted Supabase session is still resolving', async () => {
    // A signed-in student always has Supabase's own session in localStorage.
    // Our light snapshot never stores the user object, so boot must use this
    // hint to wait for auth instead of treating the student as logged out.
    window.localStorage.setItem('rankvolt-auth', JSON.stringify({ access_token: 'stored-token', user: { id: OWNER_PROFILE.id } }));
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    let resolveInitialization;
    h.authInitialization = new Promise((resolve) => { resolveInitialization = resolve; });
    renderApp();

    // Auth is still pending: splash, NOT the Google login screen.
    expect(screen.queryByText('Continue with Google')).toBeNull();
    expect(screen.getByRole('status', { name: 'Loading RankVolt' })).toBeTruthy();

    resolveInitialization({ session: { user: { id: OWNER_PROFILE.id, email: OWNER_EMAIL } }, error: null });
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    expect(screen.queryByText('Continue with Google')).toBeNull();
    noCrash();
  });

  it('still shows Login instantly when no persisted session exists', async () => {
    h.loggedIn = false;
    h.profile = null;
    let resolveInitialization;
    h.authInitialization = new Promise((resolve) => { resolveInitialization = resolve; });
    renderApp();

    // No session hint + no OAuth callback → genuinely logged out, login now.
    expect(screen.queryByText('Continue with Google')).not.toBeNull();

    resolveInitialization({ session: null, error: null });
    await screen.findByText('Continue with Google', undefined, { timeout: 5000 });
    noCrash();
  });
});

describe('Google sign-in failures stay visible and actionable', () => {
  it('shows a callback error after returning from OAuth and removes it from the URL', async () => {
    window.history.replaceState({}, '', '/?error=access_denied&error_description=User%20cancelled');
    renderApp();

    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert.textContent).toMatch(/Google sign-in was cancelled/i);
    await waitFor(() => expect(window.location.search).toBe(''));
    noCrash();
  });

  it('renders a visible banner for OAuth errors in the callback fragment', async () => {
    window.history.replaceState({}, '', '/#error=access_denied&error_description=Sign-in%20was%20blocked');
    renderApp();

    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert.textContent).toMatch(/Google sign-in was cancelled/i);
    await waitFor(() => expect(window.location.hash).toBe(''));
    noCrash();
  });

  it('keeps a query callback intact until Supabase initialization resolves, then hydrates the session', async () => {
    window.history.replaceState({}, '', '/?code=one-time-code&state=oauth-state');
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };

    let resolveInitialization;
    h.authInitialization = new Promise((resolve) => { resolveInitialization = resolve; });
    renderApp();

    expect(window.location.search).toBe('?code=one-time-code&state=oauth-state');
    resolveInitialization({ session: { user: { id: OWNER_PROFILE.id, email: OWNER_EMAIL } }, error: null });

    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    await waitFor(() => expect(window.location.search).toBe(''));
    expect(screen.queryByText('Continue with Google')).toBeNull();
    noCrash();
  });

  it('keeps an implicit-token fragment until Supabase initialization resolves', async () => {
    window.history.replaceState({}, '', '/#access_token=temporary-token&token_type=bearer');
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };

    let resolveInitialization;
    h.authInitialization = new Promise((resolve) => { resolveInitialization = resolve; });
    renderApp();

    expect(window.location.hash).toBe('#access_token=temporary-token&token_type=bearer');
    resolveInitialization({ session: { user: { id: OWNER_PROFILE.id, email: OWNER_EMAIL } }, error: null });
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    await waitFor(() => expect(window.location.hash).toBe(''));
    noCrash();
  });

  it('shows Supabase callback processing errors instead of returning silently to login', async () => {
    window.history.replaceState({}, '', '/?code=one-time-code&state=oauth-state');
    h.authInitialization = Promise.resolve({
      session: null,
      error: Object.assign(new Error('PKCE code verifier not found'), { code: 'pkce_verifier_not_found' })
    });
    renderApp();

    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert.textContent).toMatch(/same RankVolt window/i);
    await waitFor(() => expect(window.location.search).toBe(''));
    noCrash();
  });

  it('shows a persistent message when starting Google sign-in throws', async () => {
    h.signInError = Object.assign(new Error('Google Sign-In is not enabled yet'), { code: 'auth/provider-not-enabled' });
    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: 'Continue with Google' }));

    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert.textContent).toMatch(/Google sign-in is unavailable/i);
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
    await screen.findByRole('button', { name: /Browse Chapter-Wise Mocks/ }, { timeout: 5000 });
    noCrash();

    const dock = screen.getByLabelText('Bottom navigation');

    // ---- Practice → auto-opens the target-exam workspace (Chapter Sets cockpit) ----
    fireEvent.click(within(dock).getByText('Practice'));
    await screen.findByText('Chapter Mocks (0)', undefined, { timeout: 5000 });
    await screen.findByText('Physics'); // AAI subject grid renders (empty catalog)
    noCrash();
    noCrash();

    // ---- Chapter Sets (drawer → Mock Tests → chapter segment) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    const drawer = document.querySelector('.rv-menu-drawer');
    fireEvent.click(await within(drawer).findByText('Chapter-Wise Mocks'));
    await screen.findByText('Chapter Mocks (0)', undefined, { timeout: 5000 });
    await screen.findByText('Full Mocks (0)');
    expect((await screen.findAllByText('Chapter-Wise Mocks')).length).toBeGreaterThan(0);
    noCrash();

    // ---- Full Mocks segment ----
    fireEvent.click(screen.getByText('Full Mocks (0)'));
    await screen.findByText('Tests coming soon', undefined, { timeout: 5000 });
    noCrash();

    // ---- PYQ Vault (drawer → PYQ Vault) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText('PYQ Vault'));
    await screen.findByText(/Full PYQ Papers/, undefined, { timeout: 5000 });
    await screen.findByText(/Subject-wise PYQs/);
    expect((await screen.findAllByText('Tests coming soon')).length).toBeGreaterThan(0);
    noCrash();

    // ---- Short Notes Library (drawer → notes tab; AAI registry subjects render) ----
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText('Short Notes Library'));
    await screen.findByText(/Chapter-wise Short Notes/, undefined, { timeout: 5000 });
    noCrash();

    // ---- Revise ----
    fireEvent.click(within(dock).getByText('Revise'));
    await screen.findByText(/mistake queue/i, undefined, { timeout: 5000 });
    noCrash();

    // ---- Stats ----
    fireEvent.click(within(dock).getByText('Stats'));
    await screen.findByText('Target Exam Pass', undefined, { timeout: 5000 });
    // Phase 3: privacy-safe 1st-Attempt Leaderboard renders honest empty state (no RPC yet)
    await screen.findByText('1st-Attempt Leaderboard', undefined, { timeout: 5000 });
    await screen.findByText(/No papers published for this exam yet/, undefined, { timeout: 5000 });
    noCrash();
    noCrash();

    // ---- Owner Studio (owner-only, via TopBar Studio button) ----
    fireEvent.click(screen.getByTitle('Owner Admin Studio'));
    await screen.findByText('Admin Studio', undefined, { timeout: 5000 });
    noCrash();

    // Phase 4: Admin Studio 2.0 new tabs render crash-free on empty DB.
    fireEvent.click(await screen.findByText('Upload Decks'));
    await screen.findByText('Flashcard Deck Deployer', undefined, { timeout: 5000 });
    noCrash();

    fireEvent.click(await screen.findByText('Pass Manager'));
    await screen.findByText(/Monetization Mode & Pricing/, undefined, { timeout: 5000 });
    await screen.findByText(/One-Time Payment · Zero AutoPay/);
    noCrash();

    fireEvent.click(await screen.findByText('Reports Queue'));
    await screen.findByText('No open reports', undefined, { timeout: 5000 });
    noCrash();

    // Still zero crashes after the full tour.
    expect(screen.queryByText('Something went wrong')).toBeNull();
  }, 30000);
});


describe('header exam switcher stays in sync with Home and Practice', () => {
  it('updates the active exam when selected from the header sheet', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    fireEvent.click(screen.getByLabelText('Active exam. Tap to change.'));
    const dialog = await screen.findByRole('dialog', { name: 'Choose target exam' });
    fireEvent.click(within(dialog).getByRole('button', { name: /AFCAT/ }));
    expect(screen.getByLabelText('Active exam. Tap to change.').textContent).toContain('AFCAT');
    expect(screen.getByLabelText('Active exam. Tap to change.').textContent).toContain('AFCAT');
  });
});

describe('empty DB → all 5 exams × all 5 pillars render crash-free (Phase 2)', () => {
  it('opens every exam workspace and visits Chapter-Wise Mocks, PYQ Vault, Full Mocks, Notes, Flashcards', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });

    // Drawer -> All Exams directory (exactly the 5 v2 exams)
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(await screen.findByText(/All Exams \(5/));
    const examNames = ['AAI JE (ATC)', 'AFCAT', 'ICG AC (CGCAT)', 'UPSC CDS', 'UPSC NDA'];
    for (const name of examNames) {
      await screen.findByLabelText(`Open ${name} workspace`, undefined, { timeout: 5000 });
    }
    noCrash();

    for (const name of examNames) {
      fireEvent.click(screen.getByLabelText(`Open ${name} workspace`));
      // Pillar tabs present
      await screen.findByRole('tab', { name: /Chapter-Wise Mocks \(/ }, { timeout: 5000 });
      await screen.findByRole('tab', { name: /PYQ Vault/ });
      await screen.findByRole('tab', { name: /Full Mocks \(/ });
      await screen.findByRole('tab', { name: /Notes \(/ });
      await screen.findByRole('tab', { name: /Flashcards/ });
      noCrash();

      // Flashcards pillar empty state (no decks migrated/deployed yet)
      fireEvent.click(screen.getByRole('tab', { name: /Flashcards/ }));
      await screen.findByText('Decks coming soon', undefined, { timeout: 5000 });
      noCrash();

      // Notes pillar renders registry subjects
      fireEvent.click(screen.getByRole('tab', { name: /Notes \(/ }));
      await screen.findByText(/Chapter-wise Short Notes/, undefined, { timeout: 5000 });
      noCrash();

      // Back home for the next exam
      fireEvent.click(screen.getByLabelText('Back to Home'));
      await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
      fireEvent.click(screen.getByLabelText('Open navigation menu'));
      fireEvent.click(await screen.findByText(/All Exams \(5/));
      await screen.findByLabelText('Open UPSC NDA workspace', undefined, { timeout: 5000 });
      noCrash();
    }
  }, 60000);
});

describe('external auth sign-out', () => {
  it('detaches the rendered account and dashboard without using the profile button', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    expect(h.authCallback).toBeTypeOf('function');

    h.loggedIn = false;
    await act(async () => {
      await h.authCallback(null, 'SIGNED_OUT');
    });

    await screen.findByText('Continue with Google', undefined, { timeout: 5000 });
    expect(screen.queryByText('Hello, Pushpendra')).toBeNull();
    expect(screen.queryByLabelText('Bottom navigation')).toBeNull();
  });

  it('keeps same-account token refreshes without another cache cleanup', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    const before = h.clearCount;

    await act(async () => {
      await h.authCallback(authUserForTest(), 'TOKEN_REFRESHED');
    });

    expect(h.clearCount).toBe(before);
    expect(screen.getByText('Hello, Pushpendra')).toBeTruthy();
  });

  it('invalidates and cleans the old account on an account switch', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    const before = h.clearCount;
    const otherId = 'u-test-00000000-0000-4000-8000-000000000002';
    h.profile = { ...OWNER_PROFILE, id: otherId, email: 'other@example.com', full_name: 'Other User' };

    await act(async () => {
      await h.authCallback(authUserForTest({
        id: otherId,
        email: 'other@example.com',
        user_metadata: { full_name: 'Other User', avatar_url: '' },
      }), 'SIGNED_IN');
    });

    expect(h.clearCount).toBe(before + 1);
    expect(await screen.findByText('Hello, Other', undefined, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByText('Hello, Pushpendra')).toBeNull();
  });

  it('retries a failed cleanup on the next same-account auth callback', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    h.clearFailures = 1;
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });
    const before = h.clearCount;

    await act(async () => {
      await h.authCallback(authUserForTest(), 'TOKEN_REFRESHED');
    });

    await waitFor(() => expect(h.clearCount).toBe(before + 1));
    expect(h.clearFailures).toBe(0);
  });

  it('ignores a profile response that arrives after sign-out', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    let releaseProfile;
    let markProfileStarted;
    h.profileGate = new Promise((resolve) => { releaseProfile = resolve; });
    h.profileStarted = () => markProfileStarted();
    const profileStarted = new Promise((resolve) => { markProfileStarted = resolve; });
    renderApp();
    await profileStarted;

    h.loggedIn = false;
    await act(async () => {
      await h.authCallback(null, 'SIGNED_OUT');
    });
    await act(async () => {
      releaseProfile();
      await Promise.resolve();
    });

    await screen.findByText('Continue with Google', undefined, { timeout: 5000 });
    expect(screen.queryByText('Hello, Pushpendra')).toBeNull();
  });
});

describe('direct Google sign-in transition', () => {
  it('runs cleanup and profile hydration when Supabase callback arrives after the direct result', async () => {
    const otherId = 'u-test-00000000-0000-4000-8000-000000000002';
    h.loggedIn = false;
    h.googleUser = {
      uid: otherId,
      email: 'other@example.com',
      firstName: 'Other',
      displayName: 'Other User',
      photoURL: '',
      isAdmin: false,
    };
    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: /Continue with Google/i }));
    await waitFor(() => expect(h.googleUser).toBeTruthy());

    h.loggedIn = true;
    h.profile = {
      ...OWNER_PROFILE,
      id: otherId,
      email: 'other@example.com',
      full_name: 'Other User',
    };
    await act(async () => {
      await h.authCallback(authUserForTest({
        id: otherId,
        email: 'other@example.com',
        user_metadata: { full_name: 'Other User', avatar_url: '' },
      }), 'SIGNED_IN');
    });

    expect(await screen.findByText('Hello, Other', undefined, { timeout: 5000 })).toBeTruthy();
    expect(h.profileRequests).toContain(otherId);
    expect(h.clearCount).toBeGreaterThan(0);
  });
});

describe('responsive shell controls', () => {
  it('keeps the drawer sound toggle synchronized with the header', async () => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    renderApp();
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 5000 });

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    await screen.findByRole('button', { name: 'Close navigation drawer' });
    const drawerSound = screen.getByRole('button', { name: 'Mute tactile sound from drawer' });
    fireEvent.click(drawerSound);

    expect(screen.getByRole('button', { name: 'Unmute tactile sound from drawer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unmute tactile sound' })).toBeTruthy();
    expect(window.localStorage.getItem('rankvolt_sound_enabled')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Unmute tactile sound from drawer' }));
    expect(screen.getByRole('button', { name: 'Mute tactile sound from drawer' })).toBeTruthy();
    expect(window.localStorage.getItem('rankvolt_sound_enabled')).toBe('true');
  });
});

describe('deep-link hydration and global keyboard behavior', () => {
  const renderLoggedInAt = (path) => {
    h.loggedIn = true;
    h.profile = { ...OWNER_PROFILE };
    window.history.replaceState({}, '', path);
    return renderApp();
  };

  it.each([
    ['/pass', /One Pass/],
    ['/leaderboard', /RANKVOLT League/],
    ['/custom-test', 'Custom Test Studio'],
    ['/home?view=custom-test', 'Custom Test Studio'],
  ])('restores %s instead of falling back to Stats or Home', async (path, expected) => {
    renderLoggedInAt(path);
    await screen.findByText(expected, undefined, { timeout: 7000 });
    noCrash();
  });

  it('closes Quick Launch on the shell Back event without navigating away', async () => {
    renderLoggedInAt('/');
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 7000 });
    fireEvent.click(screen.getByRole('button', { name: 'Quick Launch actions' }));
    await screen.findByRole('dialog', { name: 'Quick launch actions' });

    fireEvent.popState(window, { state: { rankvoltIdx: 0 } });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Quick launch actions' })).toBeNull());
    expect(screen.getByText('Hello, Pushpendra')).toBeTruthy();
  });

  it('toggles Cmd/Ctrl+K once and ignores key repeat', async () => {
    renderLoggedInAt('/');
    await screen.findByText('Hello, Pushpendra', undefined, { timeout: 7000 });
    const placeholder = 'Jump to exams, chapters, PYQs, notes, Custom Test...';

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await screen.findByPlaceholderText(placeholder);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true, repeat: true });
    expect(screen.getByPlaceholderText(placeholder)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await waitFor(() => expect(screen.queryByPlaceholderText(placeholder)).toBeNull());
  });
});
