/**
 * RankVolt — Supabase client, Google Sign-In, and profile helpers.
 *
 * Reads env strictly from import.meta.env.VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
 * Only the public anon key ever reaches the browser — never a service_role key.
 */
import { createClient, type AuthSession, type AuthUser, type SupabaseClient } from '@supabase/supabase-js';
import { resetPostLoginViewportGuard } from '../utils/viewportGuard.js';
import { logger } from './logger.js';
import { SUPABASE_SESSION_STORAGE_KEY } from './sessionHint.js';

export { hasPersistedSessionHint } from './sessionHint.js';

// Capture the redirect marker before createClient's detectSessionInUrl can consume
// OAuth callback parameters. App startup reads this in-memory value after auth settles.
export const BOOTED_FROM_OAUTH = /[?&#](code|access_token|refresh_token)=/.test(window.location.href);

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const SUPABASE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const OWNER_EMAIL = 'pushpendrasinghnitharwal@gmail.com';

const SUPABASE_FETCH_TIMEOUT_MS = 30000;

/**
 * Fetch with a hard timeout so a hung network can never leave a Supabase
 * request pending forever. A caller-supplied AbortSignal is respected
 * untouched; otherwise the request aborts after timeoutMs. (Wave 1 audit:
 * the repo had no AbortController anywhere — UI-level Promise.race timeouts
 * freed the screen but left the underlying requests running.)
 */
export function createTimeoutFetch(timeoutMs = SUPABASE_FETCH_TIMEOUT_MS) {
  return (input: Parameters<typeof fetch>[0], init: Parameters<typeof fetch>[1] = {}) => {
    if (init?.signal) return fetch(input, init);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
  };
}

let client: SupabaseClient | null = null;

if (SUPABASE_ENABLED) {
  try {
    client = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
      global: {
        fetch: createTimeoutFetch(),
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // Supabase JS defaults to implicit in browser apps. Keep it explicit for
        // Android PWA/Custom Tab redirects so callback tokens don't depend on a
        // PKCE verifier surviving a separate browser storage context.
        flowType: 'implicit',
        storageKey: SUPABASE_SESSION_STORAGE_KEY
      }
    });
  } catch (err) {
    logger.error('Supabase init fallback', err);
    client = null;
  }
} else {
  logger.error('Supabase env missing — cloud features disabled (set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)');
}

export const supabase: SupabaseClient = client as SupabaseClient;
export function getSupabase(): SupabaseClient | null {
  return client;
}

let authInitializationPromise: Promise<{ session: AuthSession | null; error: unknown | null }> | null = null;

/** Await Supabase URL callback processing and preserve any initialization/getSession error. */
export function initializeAuth(): Promise<{ session: AuthSession | null; error: unknown | null }> {
  if (!client) return Promise.resolve({ session: null, error: new Error('Supabase is not configured in this environment.') });
  if (!authInitializationPromise) {
    authInitializationPromise = (async () => {
      try {
        const initialization = await client!.auth.initialize();
        const { data, error } = await client!.auth.getSession();
        return { session: data?.session || null, error: initialization?.error || error || null };
      } catch (error) {
        return { session: null, error };
      }
    })();
  }
  return authInitializationPromise;
}

// ---------------------------------------------------------------------------
// Auth (Google OAuth)
// ---------------------------------------------------------------------------

/** Start OAuth in the current browser context so Android callbacks retain their auth storage. */
export async function signInWithGoogle(): Promise<{ provider: string; url: string; flowId?: string }> {
  if (!client) throw new Error('Supabase is not configured in this environment.');
  try {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) throw error;
    if (!data?.url) throw new Error('Google sign-in did not return an authorization URL. Please retry.');
    return data;
  } catch (err: any) {
    const message = String(err?.message || err || '');
    if (/provider is not enabled/i.test(message)) {
      const e: any = new Error('Google Sign-In is not enabled yet on Supabase (Authentication → Providers → Google).');
      e.code = 'auth/provider-not-enabled';
      throw e;
    }
    if (/redirect/i.test(message)) {
      const e: any = new Error(message);
      e.code = 'auth/unauthorized-domain';
      throw e;
    }
    throw err;
  }
}

/**
 * Exchange a Google Identity Services (GIS) ID token directly with Supabase Auth.
 * `nonce` must be the unhashed `rawNonce` whose SHA-256 lowercase hex digest was
 * passed to `google.accounts.id.initialize({ nonce: hashedNonce })`.
 */
export async function signInWithGoogleIdToken(
  idToken: string,
  nonce: string
): Promise<{ user: AuthUser; session: AuthSession | null }> {
  if (!client) throw new Error('Supabase is not configured in this environment.');
  const token = String(idToken || '').trim();
  const rawNonce = String(nonce || '').trim();
  if (!token) throw new Error('Google sign-in did not return an ID token. Please retry.');
  if (!rawNonce) throw new Error('Google sign-in security nonce was missing. Please retry.');

  try {
    const { data, error } = await client.auth.signInWithIdToken({
      provider: 'google',
      token,
      nonce: rawNonce,
    });
    if (error) throw error;
    if (!data?.user) {
      throw new Error('Google sign-in did not return an account session. Please retry.');
    }
    return { user: data.user, session: data.session ?? null };
  } catch (err: any) {
    const message = String(err?.message || err || '');
    if (/provider is not enabled/i.test(message)) {
      const e: any = new Error('Google Sign-In is not enabled yet on Supabase (Authentication → Providers → Google).');
      e.code = 'auth/provider-not-enabled';
      throw e;
    }
    if (/nonce/i.test(message)) {
      const e: any = new Error('Google sign-in security check expired. Please try again.');
      e.code = 'auth/nonce-mismatch';
      throw e;
    }
    if (/bad_id_token|invalid.*token|audience|client_id/i.test(message)) {
      const e: any = new Error(message);
      e.code = 'auth/invalid-id-token';
      throw e;
    }
    throw err;
  }
}

export async function getAuthSession(): Promise<AuthSession | null> {
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    return data?.session || null;
  } catch {
    return null;
  }
}

export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  if (!client) return null;
  try {
    if (forceRefresh) await client.auth.refreshSession();
    const session = await getAuthSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

export function onAuthStateChange(callback: (user: AuthUser | null, event: string) => void): () => void {
  if (!client) {
    callback(null, 'INITIAL_SESSION');
    return () => {};
  }
  const { data } = client.auth.onAuthStateChange((event, session) => {
    callback(session?.user || null, event);
  });
  return () => data.subscription?.unsubscribe();
}

export async function signOut(): Promise<void> {
  resetPostLoginViewportGuard();
  if (!client) return;
  try {
    await client.auth.signOut();
  } catch {
    // Already signed out / offline — local cleanup still proceeds.
  }
}

export function isOwnerEmail(email: string | null | undefined): boolean {
  return String(email || '').trim().toLowerCase() === OWNER_EMAIL;
}

// ---------------------------------------------------------------------------
// Profiles (public.profiles)
// ---------------------------------------------------------------------------

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  avatar_id: string;
  selected_exam: string | null;
  whatsapp_number: string | null;
  total_xp: number;
  badges: unknown[];
  pro_expires_at?: string | null;
  referral_code?: string | null;
  referred_by_code?: string | null;
  referred_by_user_id?: string | null;
  role?: 'student' | 'partner' | 'admin' | string;
  free_referral_days_earned?: number;
  created_at?: string;
  updated_at?: string;
};

export type ProfileResult = { status: 'found' | 'not_found' | 'error'; data: ProfileRow | null; error?: unknown };

/**
 * Load the signed-in user's profile row.
 * Distinguishes `not_found` (fresh account) from `error` (network) so the UI
 * never overwrites local progress on a failed hydration.
 */
export async function fetchProfile(uid: string): Promise<ProfileResult> {
  if (!client || !uid) return { status: 'not_found', data: null };
  try {
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (error) {
      logger.error('fetchProfile failed', error.message);
      return { status: 'error', data: null, error };
    }
    if (data) return { status: 'found', data: data as ProfileRow };
    return { status: 'not_found', data: null };
  } catch (err) {
    logger.error('fetchProfile network error', err);
    return { status: 'error', data: null, error: err };
  }
}

// Only cosmetic/profile-preference columns are writable through the browser's
// own-row table policy. XP, Pass, referral and role fields belong to server
// transactions (or never belong in a client patch).
const PROFILE_PATCH_COLUMNS = new Set([
  'full_name',
  'avatar_id',
  'selected_exam',
  'whatsapp_number',
]);

/** Patch only the provided cosmetic columns on the caller's own profile. */
export async function saveProfilePatch(uid: string, patch: Partial<ProfileRow>): Promise<boolean> {
  if (!client || !uid) return false;
  try {
    const entries = Object.entries(patch || {});
    if (entries.some(([key]) => !PROFILE_PATCH_COLUMNS.has(key))) {
      logger.error('saveProfilePatch rejected a non-cosmetic column');
      return false;
    }
    const clean: Record<string, unknown> = {};
    entries.forEach(([key, value]) => {
      if (value !== undefined) clean[key] = value;
    });
    if (Object.keys(clean).length === 0) return true;
    const { error } = await client.from('profiles').update(clean).eq('id', uid);
    if (error) {
      logger.error('saveProfilePatch failed', error.message);
      return false;
    }
    return true;
  } catch (err) {
    logger.error('saveProfilePatch fallback', err);
    return false;
  }
}

/**
 * Legacy absolute-XP writer, intentionally disabled. Cloud XP has no direct
 * browser write path; attempt/reward RPCs are the only cloud mutation route.
 */
export async function setProfileXp(_uid: string, _totalXp: number): Promise<boolean> {
  return false;
}

/** Legacy non-attempt XP increment, intentionally device-local only. */
export async function addProfileXp(_uid: string, _delta: number): Promise<number | null> {
  return null;
}

// ---------------------------------------------------------------------------
// Exam picker options (shown when profiles.selected_exam is null)
// ---------------------------------------------------------------------------

/** Canonical exam choices — RankVolt v2 is locked to the 5 defence & aviation exams. */
export const EXAM_PICKER_OPTIONS: Array<{ id: string; name: string; group: string }> = [
  { id: 'aai-je-atc', name: 'AAI JE ATC', group: 'Defence & Aviation' },
  { id: 'afcat', name: 'AFCAT', group: 'Defence & Aviation' },
  { id: 'icg-cgcat', name: 'ICG Assistant Commandant (CGCAT)', group: 'Defence & Aviation' },
  { id: 'upsc-cds', name: 'UPSC CDS', group: 'Defence & Aviation' },
  { id: 'upsc-nda', name: 'UPSC NDA', group: 'Defence & Aviation' }
];

/** True when the profile still needs an exam choice (no auto-selection ever). */
const V2_EXAM_IDS = new Set(EXAM_PICKER_OPTIONS.map((o) => o.id));

/** True when the profile still needs an exam choice (no auto-selection ever).
 *  Legacy non-v2 slugs (ssc-cgl, neet-ug, …) also force a fresh pick. */
export function needsExamPicker(profile: ProfileRow | null | undefined): boolean {
  return !profile || !profile.selected_exam || !V2_EXAM_IDS.has(profile.selected_exam);
}
