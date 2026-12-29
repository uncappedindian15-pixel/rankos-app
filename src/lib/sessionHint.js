/**
 * RankVolt — persisted-session hint for the very first paint.
 *
 * Why this exists (the "~1s Google login flash" bug):
 *   `dbService.saveLocal()` deliberately never stores the user object in the
 *   light snapshot, so on every cold start `appState.user` begins as null —
 *   even for a student who is still signed in. Supabase, on the other hand,
 *   persists its own session under `rankvolt-auth` (see `auth.storageKey` in
 *   src/lib/supabase.ts) and removes that key on sign-out.
 *
 *   Boot therefore asks Supabase's key synchronously: if a stored session
 *   exists, the first paint must hold the splash until Supabase confirms who
 *   the student is; if no key exists the visitor is definitely signed out
 *   and Login can paint instantly (no blanket splash wait).
 *
 * This is only a *hint* for choosing splash-vs-login on the first frame. It
 * grants nothing: Supabase still validates/refreshes the session, the auth
 * callback still runs account cleanup, and catalog reads stay gated on the
 * confirmed uid. A stale/corrupt value merely shows the (identical) splash
 * for a moment longer before Login appears.
 */

// Keep in sync with `auth.storageKey` in src/lib/supabase.ts.
export const SUPABASE_SESSION_STORAGE_KEY = 'rankvolt-auth';

// Supabase's default key shape (`sb-<project-ref>-auth-token`), plus the
// chunked suffixes some builds append (`...-auth-token.0`). Accepted here as
// a fallback hint only — the app itself always uses the custom key above.
const DEFAULT_SESSION_KEY_PATTERN = /^sb-.+-auth-token(\.\d+)?$/;

export function isSupabaseSessionStorageKey(key) {
  return key === SUPABASE_SESSION_STORAGE_KEY || DEFAULT_SESSION_KEY_PATTERN.test(key || '');
}

function hasStoredValue(value) {
  const text = String(value || '').trim();
  return text.length > 0 && text !== 'null';
}

/**
 * Synchronously report whether a Supabase session is persisted in storage.
 * @param {Storage} [storage] injectable for tests; defaults to localStorage
 * @returns {boolean} true when a non-empty session value is present
 */
export function hasPersistedSessionHint(storage) {
  try {
    const store = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return false;
    // Real Storage (and test fakes mirroring it) can be enumerated by key.
    if (typeof store.key === 'function' && typeof store.length === 'number') {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && isSupabaseSessionStorageKey(key) && hasStoredValue(store.getItem(key))) {
          return true;
        }
      }
      return false;
    }
    // Minimal storage-like objects: probe our own key directly.
    if (typeof store.getItem === 'function') {
      return hasStoredValue(store.getItem(SUPABASE_SESSION_STORAGE_KEY));
    }
    return false;
  } catch {
    // Storage blocked (private mode / WebView) — no hint; boot falls back to
    // the previous instant-login behaviour and auth still settles normally.
    return false;
  }
}
