import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOAuthCallbackError, getOAuthCallbackError, hasOAuthCallbackParams, stripOAuthCallbackParams } from '../src/features/auth/oauthCallback.js';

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

test('identifies query and fragment OAuth callbacks without changing their URL', () => {
  const codeCallback = { pathname: '/', search: '?code=one-time&state=nonce', hash: '' };
  const tokenCallback = { pathname: '/', search: '', hash: '#access_token=temporary&token_type=bearer' };
  assert.equal(hasOAuthCallbackParams(codeCallback), true);
  assert.equal(hasOAuthCallbackParams(tokenCallback), true);
  assert.equal(codeCallback.search, '?code=one-time&state=nonce');
  assert.equal(tokenCallback.hash, '#access_token=temporary&token_type=bearer');
});

test('strips callback data only when invoked after processing and preserves unrelated route state', () => {
  const cleanUrl = stripOAuthCallbackParams({
    pathname: '/exam/afcat',
    search: '?mode=practice&code=one-time&state=nonce',
    hash: '#access_token=temporary&token_type=bearer'
  });
  assert.equal(cleanUrl, '/exam/afcat?mode=practice');
  assert.equal(stripOAuthCallbackParams({ pathname: '/', search: '?ref=friend', hash: '#r1' }), '/?ref=friend#r1');
});

test('returns null for a normal URL without OAuth error parameters', () => {
  assert.equal(getOAuthCallbackError({ search: '?ref=friend', hash: '#dashboard' }), null);
  assert.equal(hasOAuthCallbackParams({ search: '?ref=friend', hash: '#dashboard' }), false);
});

test('maps common OAuth failures to actionable messages without echoing raw provider details', () => {
  assert.match(formatOAuthCallbackError({ error: 'access_denied' }), /cancelled/i);
  assert.match(formatOAuthCallbackError({ error_code: 'provider_disabled' }), /unavailable/i);
  assert.match(formatOAuthCallbackError({ error_code: 'auth/provider-not-enabled', message: 'Google Sign-In is not enabled yet' }), /unavailable/i);
  assert.match(formatOAuthCallbackError({ error_code: 'redirect_uri_not_allowed' }), /official website/i);
  assert.match(formatOAuthCallbackError({ error_code: 'auth/unauthorized-domain' }), /official website/i);
  assert.match(formatOAuthCallbackError({ error_code: 'pkce_verifier_not_found' }), /same RankVolt window/i);
  assert.match(formatOAuthCallbackError({ message: 'Supabase is not configured in this environment.' }), /not configured/i);
  const generic = formatOAuthCallbackError({ error: 'server_error', error_description: 'private provider detail' });
  assert.match(generic, /server_error/);
  assert.doesNotMatch(generic, /private provider detail/);
});
