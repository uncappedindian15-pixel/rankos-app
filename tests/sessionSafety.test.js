import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeStr,
  safeLower,
  userVoteKey,
  simulatePartialSessionRender
} from '../src/shared/sessionSafety.js';

// Regression suite for the production crash:
//   TypeError: Cannot read properties of undefined (reading 'toLowerCase')
// fired ~1s after Google login when a partial user ({provider,url} OAuth
// handshake object with no email) reached render-time .toLowerCase() calls.

test('userVoteKey never throws for partial/empty users', () => {
  assert.equal(userVoteKey(null), '');
  assert.equal(userVoteKey(undefined), '');
  assert.equal(userVoteKey({}), '');
  assert.equal(userVoteKey({ email: undefined }), '');
  assert.equal(userVoteKey({ email: 'Pushpendra@Example.COM' }), 'pushpendra@example.com');
  // The exact shape that crashed production: OAuth handshake result stored as user.
  assert.equal(userVoteKey({ provider: 'google', url: 'https://accounts.google.com/o/oauth2/auth' }), '');
});

test('safeLower/safeStr tolerate null, undefined, numbers and objects', () => {
  assert.equal(safeLower(undefined), '');
  assert.equal(safeLower(null), '');
  assert.equal(safeLower(42), '42');
  assert.equal(safeStr(undefined), '');
  assert.equal(safeStr(['A']), 'A');
});

test('login render with email: undefined, selected_exam: null, empty tests → no throws', () => {
  const result = simulatePartialSessionRender({
    user: { uid: 'u1', email: undefined, firstName: undefined },
    profile: { selectedExam: null, selected_exam: null, whatsappNumber: '' },
    tests: [],
    userVotes: {}
  });
  assert.equal(result.hasSelectedExam, false); // exam picker must show
  assert.equal(result.testCount, 0); // empty catalog → clean empty state
  assert.equal(result.voteKey, '');
  assert.equal(result.voteCount, 0);
  assert.equal(result.emailDisplay, 'Guest Mode');
  assert.equal(result.ownerCheck, false);
});

test('login render with raw snake_case profile row stays null-safe', () => {
  const result = simulatePartialSessionRender({
    user: { uid: 'u2', email: 'user@gmail.com' },
    profile: { selected_exam: null, full_name: null, avatar_id: null },
    tests: [{ title: undefined, subject: null }, { title: 'SSC CGL Mock 1', subject: 'Quant' }],
    userVotes: { 'user@gmail.com': ['aai-je-atc'] }
  });
  assert.equal(result.hasSelectedExam, false);
  assert.equal(result.testCount, 2);
  assert.deepEqual(result.titles, ['', 'ssc cgl mock 1']);
  assert.deepEqual(result.subjects, ['quant']);
  assert.equal(result.voteCount, 1);
  assert.equal(result.ownerCheck, false);
});

test('owner email detection is case-insensitive and safe', () => {
  const result = simulatePartialSessionRender({
    user: { uid: 'own', email: 'PushpendraSinghNitharwal@Gmail.com' }
  });
  assert.equal(result.ownerCheck, true);
});

test('empty tests array (live Supabase DB, nothing deployed) stays empty', () => {
  const result = simulatePartialSessionRender({ user: { uid: 'u3', email: 'a@b.co' }, tests: [] });
  assert.equal(result.testCount, 0);
  assert.deepEqual(result.subjects, []);
});
