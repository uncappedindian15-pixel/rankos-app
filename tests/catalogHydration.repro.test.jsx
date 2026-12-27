import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { LazyMotion, domAnimation } from 'framer-motion';

const h = vi.hoisted(() => ({
  authCallback: null,
  deleteGate: null,
  notifyDeleteStarted: null,
  releaseDeleteGate: null,
  passGate: null,
  releasePassGate: null,
  passSettingsReady: null,
  subscriptionReady: null,
  failPurgeKeys: false,
}));

const testRows = [
  { id: 'afcat-block-1', slug: 'afcat-block-1', title: 'Constitution — Set 1', exam_id: 'afcat', category: 'Mock', subject: 'General Awareness', chapter: 'Constitution', content_type: 'block', block_number: 1, total_questions: 20, duration_mins: 24, positive_marks: 3, negative_marks: 1, is_free: false, is_published: true, version: 1 },
  { id: 'afcat-full-1', slug: 'afcat-full-1', title: 'AFCAT Full Mock 01', exam_id: 'afcat', category: 'Mock', content_type: 'mock_full', total_questions: 100, duration_mins: 120, positive_marks: 3, negative_marks: 1, is_free: true, is_published: true, version: 1 },
  { id: 'afcat-pyq-1', slug: 'afcat-pyq-1', title: 'AFCAT 2026 PYQ', exam_id: 'afcat', category: 'PYQ', content_type: 'pyq_full', total_questions: 100, duration_mins: 120, positive_marks: 3, negative_marks: 1, is_free: true, is_published: true, version: 1 },
];
const noteRows = [
  { id: 'afcat-note-1', slug: 'afcat-note-1', exam_id: 'afcat', subject: 'General Awareness', chapter: 'Constitution', title: 'Constitution notes', version: 1, is_free: true, is_published: true, content_json: { sections: [] } },
];

vi.mock('../src/lib/supabase', () => {
  const authUser = { id: 'student-1', email: 'student@example.com', user_metadata: { full_name: 'Test Student' } };
  const makeQuery = (table) => {
    const state = { columns: '' };
    const query = {
      select(columns) { state.columns = columns; return query; },
      eq() { return query; },
      neq() { return query; },
      in() { return query; },
      order() { return query; },
      limit() { return query; },
      range: async () => {
        if (table === 'tests') return { data: testRows, error: null };
        if (table === 'notes' || table === 'notes_catalog') return { data: state.columns.includes('content_json') ? noteRows : noteRows.map(({ content_json, ...row }) => row), error: null };
        return { data: [], error: null };
      },
      maybeSingle: async () => ({ data: null, error: null }),
      then: (onFulfilled, onRejected) => Promise.resolve({ data: [], error: null }).then(onFulfilled, onRejected),
    };
    return query;
  };
  const client = { from: (table) => makeQuery(table), auth: { getSession: async () => ({ data: { session: { user: authUser } } }) }, rpc: vi.fn() };
  return {
    SUPABASE_ENABLED: true,
    BOOTED_FROM_OAUTH: false,
    OWNER_EMAIL: 'owner@example.com',
    getSupabase: () => client,
    initializeAuth: async () => ({ session: { user: authUser }, error: null }),
    signInWithGoogle: vi.fn(),
    signInWithGoogleIdToken: vi.fn(),
    getAuthSession: async () => ({ session: { user: authUser } }),
    getAccessToken: async () => 'token',
    onAuthStateChange: (callback) => {
      h.authCallback = callback;
      Promise.resolve().then(() => callback(authUser, 'INITIAL_SESSION'));
      return () => {};
    },
    signOut: async () => {},
    fetchProfile: async () => ({ status: 'found', data: { id: 'student-1', email: 'student@example.com', full_name: 'Test Student', selected_exam: 'afcat', total_xp: 0, pro_expires_at: null } }),
    saveProfilePatch: async () => true,
    setProfileXp: async () => true,
    addProfileXp: async () => 0,
    isOwnerEmail: () => false,
  };
});

vi.mock('../src/lib/idbCache', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    // Keep the real cache implementation, but make the legacy deletion window
    // controllable so the auth/Pass race is tested deterministically.
    idbDel: async (...args) => {
      if (h.deleteGate) {
        h.notifyDeleteStarted?.();
        await h.deleteGate;
      }
      return actual.idbDel(...args);
    },
    idbKeys: async () => {
      if (h.failPurgeKeys) throw new Error('cache enumeration failed');
      return actual.idbKeys();
    },
  };
});

vi.mock('../src/data/passService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getPassSettings: async (...args) => {
      if (h.passGate) await h.passGate;
      const result = await actual.getPassSettings(...args);
      h.passSettingsReady?.();
      return result;
    },
    fetchMySubscription: async (...args) => {
      if (h.passGate) await h.passGate;
      const result = await actual.fetchMySubscription(...args);
      h.subscriptionReady?.();
      return result;
    },
  };
});

import App from '../src/app/App.jsx';

beforeEach(() => {
  h.deleteGate = null;
  h.notifyDeleteStarted = null;
  h.releaseDeleteGate = null;
  h.passGate = null;
  h.releasePassGate = null;
  h.passSettingsReady = null;
  h.subscriptionReady = null;
  h.failPurgeKeys = false;
  window.history.replaceState({}, '', '/exam/afcat');
  window.localStorage.clear();
});
afterEach(() => {
  h.releasePassGate?.();
  h.releaseDeleteGate?.();
  h.passGate = null;
  h.deleteGate = null;
  cleanup();
});

describe('populated catalog reproduction', () => {
  it('hydrates the signed-in AFCAT workspace', async () => {
    render(<React.StrictMode><LazyMotion features={domAnimation}><App /></LazyMotion></React.StrictMode>);
    await screen.findByText('Chapter Mocks (1)', undefined, { timeout: 10000 });
    await screen.findByText('Full Mocks (1)');
    await screen.findByText('PYQ Vault (1)');
    await screen.findByText('Notes (1)');
    await screen.findByText(/1 free full mock/);
    await screen.findByText(/1 paid row with Pass/);
    await waitFor(() => expect(screen.queryByText('Chapter Mocks (0)')).toBeNull());
    await waitFor(() => {
      const keys = Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index));
      expect(keys.some((key) => key?.startsWith('rankvolt:idb-fb:rankvolt:catalog-manifest:v1:'))).toBe(true);
    });
  }, 20000);

  it('recovers when cache cleanup overlaps Pass initialization', async () => {
    let notifyStarted;
    const deleteStarted = new Promise((resolve) => { notifyStarted = resolve; });
    let releaseDelete;
    h.deleteGate = new Promise((resolve) => { releaseDelete = resolve; });
    h.notifyDeleteStarted = notifyStarted;
    h.releaseDeleteGate = releaseDelete;

    let releasePass;
    h.passGate = new Promise((resolve) => { releasePass = resolve; });
    h.releasePassGate = releasePass;
    let notifySettings;
    let notifySubscription;
    const settingsSettled = new Promise((resolve) => { notifySettings = resolve; });
    const subscriptionSettled = new Promise((resolve) => { notifySubscription = resolve; });
    h.passSettingsReady = notifySettings;
    h.subscriptionReady = notifySubscription;

    render(<React.StrictMode><LazyMotion features={domAnimation}><App /></LazyMotion></React.StrictMode>);
    await deleteStarted;
    // Release Pass initialization while the real legacy cache deletion is
    // still pending. Both sides are now deterministically in flight.
    releasePass();
    h.passGate = null;
    h.releasePassGate = null;
    await Promise.all([settingsSettled, subscriptionSettled]);
    await new Promise((resolve) => { setTimeout(resolve, 0); });

    h.deleteGate = null;
    releaseDelete();
    h.releaseDeleteGate = null;
    await screen.findByText('Chapter Mocks (1)', undefined, { timeout: 10000 });
  }, 20000);

  it('hydrates when the Pass cache purge cannot enumerate entries', async () => {
    h.failPurgeKeys = true;
    render(<React.StrictMode><LazyMotion features={domAnimation}><App /></LazyMotion></React.StrictMode>);
    await screen.findByText('Chapter Mocks (1)', undefined, { timeout: 10000 });
  }, 20000);
});
