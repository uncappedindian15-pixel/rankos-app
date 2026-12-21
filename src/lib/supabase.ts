/**
 * RankVolt — Supabase client, Google Sign-In, and profile helpers.
 *
 * Reads env strictly from import.meta.env.VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
 * Only the public anon key ever reaches the browser — never a service_role key.
 */
import { createClient, type AuthSession, type AuthUser, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const SUPABASE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const OWNER_EMAIL = 'pushpendrasinghnitharwal@gmail.com';

let client: SupabaseClient | null = null;

if (SUPABASE_ENABLED) {
  try {
    client = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'rankvolt-auth'
      }
    });
  } catch (err) {
    console.warn('[RankVolt] Supabase init fallback:', err);
    client = null;
  }
} else {
  console.warn('[RankVolt] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing — cloud features disabled.');
}

export const supabase: SupabaseClient = client as SupabaseClient;
export function getSupabase(): SupabaseClient | null {
  return client;
}

// ---------------------------------------------------------------------------
// Auth (Google OAuth)
// ---------------------------------------------------------------------------

/** Exact Google Sign-In flow required by the RankVolt spec. */
export async function signInWithGoogle(): Promise<{ provider: string; url: string } | null> {
  if (!client) throw new Error('Supabase is not configured in this environment.');
  try {
    return await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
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

export function onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
  if (!client) {
    callback(null);
    return () => {};
  }
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session?.user || null);
  });
  return () => data.subscription?.unsubscribe();
}

export async function signOut(): Promise<void> {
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
      console.warn('[RankVolt] fetchProfile error:', error.message);
      return { status: 'error', data: null, error };
    }
    if (data) return { status: 'found', data: data as ProfileRow };
    return { status: 'not_found', data: null };
  } catch (err) {
    console.warn('[RankVolt] fetchProfile network error:', err);
    return { status: 'error', data: null, error: err };
  }
}

/** Patch only the provided columns on the caller's own profile (RLS: profiles_update_own). */
export async function saveProfilePatch(uid: string, patch: Partial<ProfileRow>): Promise<boolean> {
  if (!client || !uid) return false;
  try {
    const clean: Record<string, unknown> = {};
    Object.entries(patch).forEach(([key, value]) => {
      if (value !== undefined) clean[key] = value;
    });
    if (Object.keys(clean).length === 0) return true;
    const { error } = await client.from('profiles').update(clean).eq('id', uid);
    if (error) {
      console.warn('[RankVolt] saveProfilePatch error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[RankVolt] saveProfilePatch fallback:', err);
    return false;
  }
}

/** Set absolute total XP (own row only). */
export async function setProfileXp(uid: string, totalXp: number): Promise<boolean> {
  return saveProfilePatch(uid, { total_xp: Math.max(0, Math.round(Number(totalXp) || 0)) });
}

/** Atomic-ish XP increment: read current total, add delta, write back (own row only). */
export async function addProfileXp(uid: string, delta: number): Promise<number | null> {
  if (!client || !uid || !Number.isFinite(delta) || delta === 0) return null;
  try {
    const current = await fetchProfile(uid);
    const base = current.status === 'found' ? Number(current.data?.total_xp) || 0 : 0;
    const next = Math.max(0, base + Math.round(delta));
    const ok = await setProfileXp(uid, next);
    return ok ? next : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Exam picker options (shown when profiles.selected_exam is null)
// ---------------------------------------------------------------------------

/** Canonical exam choices offered on first login / from the target-exam modal. */
export const EXAM_PICKER_OPTIONS: Array<{ id: string; name: string; group: string }> = [
  // Active-launch priority order — mirrors the onboarding picker.
  { id: 'aai-je-atc', name: 'AAI JE ATC', group: 'Govt' },
  { id: 'afcat', name: 'AFCAT', group: 'Defence' },
  { id: 'icg-cgcat', name: 'ICG Assistant Commandant (CGCAT)', group: 'Defence' },
  { id: 'upsc-cds', name: 'UPSC CDS', group: 'Defence' },
  { id: 'upsc-nda', name: 'UPSC NDA', group: 'Defence' },
  { id: 'ssc-cgl', name: 'SSC CGL', group: 'Govt' },
  { id: 'ssc-chsl', name: 'SSC CHSL', group: 'Govt' },
  { id: 'rrb-ntpc', name: 'RRB NTPC', group: 'Govt' },
  { id: 'neet-ug', name: 'NEET UG', group: 'Medical' },
  { id: 'jee-main', name: 'JEE Main', group: 'Engineering' },
  { id: 'rrb-group-d', name: 'RRB Group D', group: 'Govt' },
  { id: 'sbi-po', name: 'Banking — SBI PO', group: 'Banking' },
  { id: 'ibps-po', name: 'Banking — IBPS PO', group: 'Banking' },
  { id: 'ibps-clerk', name: 'Banking — IBPS Clerk', group: 'Banking' },
  { id: 'upsc-cse', name: 'UPSC CSE', group: 'Govt' },
  { id: 'ctet', name: 'CTET', group: 'Teaching' }
];

/** True when the profile still needs an exam choice (no auto-selection ever). */
export function needsExamPicker(profile: ProfileRow | null | undefined): boolean {
  return !profile || !profile.selected_exam;
}
