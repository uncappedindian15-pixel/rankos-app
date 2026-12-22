const OAUTH_ERROR_KEYS = ['error', 'error_code', 'error_description'];
const OAUTH_QUERY_KEYS = new Set([
  'code',
  'state',
  'error',
  'error_code',
  'error_description',
  'access_token',
  'refresh_token',
  'id_token',
  'token_type',
  'expires_in',
  'expires_at',
  'provider_token',
  'provider_refresh_token',
  'sb_flow_id'
]);

function readParams(value) {
  return new URLSearchParams(String(value || '').replace(/^#/, ''));
}

function hasAnyOAuthParam(params) {
  return [...OAUTH_QUERY_KEYS].some((key) => params.has(key));
}

/** True for Supabase/Google callback URLs in either query or fragment. */
export function hasOAuthCallbackParams(locationLike) {
  const query = readParams(locationLike?.search);
  const hash = readParams(locationLike?.hash);
  return hasAnyOAuthParam(query) || hasAnyOAuthParam(hash);
}

/** Remove only OAuth callback material; preserve unrelated route/query/hash state. */
export function stripOAuthCallbackParams(locationLike) {
  const href = locationLike?.href || `${locationLike?.pathname || '/'}${locationLike?.search || ''}${locationLike?.hash || ''}`;
  const url = new URL(href, 'https://callback.invalid');
  for (const key of OAUTH_QUERY_KEYS) url.searchParams.delete(key);

  const hash = readParams(url.hash);
  if (hasAnyOAuthParam(hash)) url.hash = '';
  return `${url.pathname}${url.search}${url.hash}`;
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

  if (code.includes('pkce') || /code verifier|verifier.{0,20}(missing|not found)/.test(description)) {
    return 'Google sign-in could not complete in this browser. Please close the sign-in tab and retry from the same RankVolt window.';
  }
  if (code.includes('access_denied') || code.includes('cancel') || description.includes('user cancelled')) {
    return 'Google sign-in was cancelled. You can try again.';
  }
  if (code.includes('provider_disabled') || code.includes('provider-not-enabled') || /google sign-in is not enabled|provider.{0,30}not enabled/.test(description)) {
    return 'Google sign-in is unavailable right now. Please contact support.';
  }
  if (code.includes('redirect') || code.includes('unauthorized-domain') || /redirect.{0,40}(not allowed|invalid|unauthorized)|redirect_uri/.test(description)) {
    return 'This site is not allowed for Google sign-in. Open RankVolt from its official website and retry.';
  }
  if (code.includes('nonce') || /nonce/.test(description)) {
    return 'Google sign-in security check expired. Please tap Continue with Google again.';
  }
  if (code.includes('invalid-id-token') || code.includes('bad_id_token') || /invalid.*id.*token|audience mismatch/.test(description)) {
    return 'Google sign-in token could not be verified. Please try again or continue via browser redirect.';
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
