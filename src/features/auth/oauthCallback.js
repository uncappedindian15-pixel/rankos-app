const OAUTH_ERROR_KEYS = ['error', 'error_code', 'error_description'];

function readParams(value) {
  return new URLSearchParams(String(value || '').replace(/^#/, ''));
}

/** Read Supabase/Google OAuth error parameters from either query or fragment. */
export function getOAuthCallbackError(locationLike) {
  const query = readParams(locationLike?.search);
  const hash = readParams(locationLike?.hash);
  const result = {};

  for (const key of OAUTH_ERROR_KEYS) {
    result[key] = query.get(key) || hash.get(key) || '';
  }

  return Object.values(result).some(Boolean) ? result : null;
}

/** Return a short, safe message; don't surface raw provider text to the UI. */
export function formatOAuthCallbackError(error) {
  if (!error) return '';
  const code = String(error.error_code || error.error || '').toLowerCase();
  const description = String(error.error_description || error.message || '').toLowerCase();

  if (code.includes('access_denied') || code.includes('cancel') || description.includes('user cancelled')) {
    return 'Google sign-in was cancelled. You can try again.';
  }
  if (code.includes('provider_disabled') || code.includes('provider-not-enabled') || /google sign-in is not enabled|provider.{0,30}not enabled/.test(description)) {
    return 'Google sign-in is unavailable right now. Please contact support.';
  }
  if (code.includes('redirect') || code.includes('unauthorized-domain') || /redirect.{0,40}(not allowed|invalid|unauthorized)|redirect_uri/.test(description)) {
    return 'This site is not allowed for Google sign-in. Open RankVolt from its official website and retry.';
  }
  if (code.includes('email_not_confirmed') || code.includes('signup_disabled')) {
    return 'This Google account could not be signed in. Please contact support.';
  }
  if (description.includes('supabase is not configured')) {
    return 'Sign-in is not configured in this environment. Please use the official RankVolt website.';
  }

  const safeCode = code.replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  return safeCode
    ? `Google sign-in could not complete (${safeCode}). Please try again.`
    : 'Google sign-in could not complete. Please try again.';
}
