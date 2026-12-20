#!/usr/bin/env node
import process from 'node:process';
import { getAdminAuth, getFirebaseConfigError } from '../api/_lib/firebaseAdmin.js';

function arg(name) {
  const prefix = `--${name}=`;
  const inline = process.argv.find((value) => value.startsWith(prefix));
  if (inline) return inline.slice(prefix.length).trim();
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? String(process.argv[index + 1] || '').trim() : '';
}

const email = arg('email');
let uid = arg('uid');
const revoke = process.argv.includes('--revoke');

if (!email && !uid) {
  console.error('Usage: node scripts/set-admin-claim.mjs --uid=<firebase-uid> [--revoke]');
  console.error('   or: node scripts/set-admin-claim.mjs --email=<firebase-email> [--revoke]');
  process.exit(1);
}
if (getFirebaseConfigError()) {
  console.error('Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY in the server environment.');
  process.exit(1);
}

const auth = getAdminAuth();
if (!auth) {
  console.error('Firebase Admin could not initialize. Check the server-only credentials.');
  process.exit(1);
}

try {
  if (!uid) uid = (await auth.getUserByEmail(email)).uid;
  const current = await auth.getUser(uid);
  const claims = { ...(current.customClaims || {}) };
  if (revoke) delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(uid, claims);
  console.log(`${revoke ? 'Revoked' : 'Granted'} admin claim for ${current.email || uid}.`);
  console.log('The user must refresh/sign in again before a new ID token contains the claim.');
} catch (error) {
  console.error(`Could not update admin claim: ${error.message}`);
  process.exit(1);
}
