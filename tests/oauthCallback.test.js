import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOAuthCallbackError, getOAuthCallbackError } from '../src/features/auth/oauthCallback.js';

test('reads OAuth errors from the query string', () => {
  const error = getOAuthCallbackError({
    search: '?error=access_denied&error_code=provider_disabled&error_description=Provider%20disabled',
    hash: ''
  });
  assert.deepEqual(error, {
    error: 'access_denied',
    error_code: 'provider_disabled',
    error_description: 'Provider disabled'
  });
});

test('reads OAuth errors from the URL fragment', () => {
  const error = getOAuthCallbackError({
    search: '',
    hash: '#error=server_error&error_description=Sign-in%20failed'
  });
  assert.equal(error?.error, 'server_error');
  assert.equal(error?.error_description, 'Sign-in failed');
});

test('returns null for a normal URL without OAuth error parameters', () => {
  assert.equal(getOAuthCallbackError({ search: '?ref=friend', hash: '#dashboard' }), null);
});

test('maps common OAuth failures to actionable messages without echoing raw provider details', () => {
  assert.match(formatOAuthCallbackError({ error: 'access_denied' }), /cancelled/i);
  assert.match(formatOAuthCallbackError({ error_code: 'provider_disabled' }), /unavailable/i);
  assert.match(formatOAuthCallbackError({ error_code: 'auth/provider-not-enabled', message: 'Google Sign-In is not enabled yet' }), /unavailable/i);
  assert.match(formatOAuthCallbackError({ error_code: 'redirect_uri_not_allowed' }), /official website/i);
  assert.match(formatOAuthCallbackError({ error_code: 'auth/unauthorized-domain' }), /official website/i);
  assert.match(formatOAuthCallbackError({ message: 'Supabase is not configured in this environment.' }), /not configured/i);
  const generic = formatOAuthCallbackError({ error: 'server_error', error_description: 'private provider detail' });
  assert.match(generic, /server_error/);
  assert.doesNotMatch(generic, /private provider detail/);
});
