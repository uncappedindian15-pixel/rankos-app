import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { ApiError } from './http.js';

let cachedServices;

function serviceAccountFromEnv() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      if (parsed?.project_id && parsed?.client_email && parsed?.private_key) return parsed;
    } catch {
      // Fall through to the three explicit server-only variables.
    }
  }

  const projectId = String(process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = String(process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (!projectId || !clientEmail || !privateKey) return null;
  return { project_id: projectId, client_email: clientEmail, private_key: privateKey };
}

export function getAdminServices() {
  if (cachedServices) return cachedServices;
  const serviceAccount = serviceAccountFromEnv();
  if (!serviceAccount) return null;

  try {
    const app = getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id
        });
    cachedServices = {
      app,
      auth: getAuth(app),
      db: getFirestore(app)
    };
    return cachedServices;
  } catch (error) {
    console.error('[RANKOS API] Firebase Admin initialization failed:', error.message);
    return null;
  }
}

export function getAdminAuth() {
  return getAdminServices()?.auth || null;
}

export function getAdminDb() {
  return getAdminServices()?.db || null;
}

export function getFirebaseConfigError() {
  return serviceAccountFromEnv() ? null : 'FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY are required.';
}

function bearerToken(req) {
  const header = req?.headers?.authorization || req?.headers?.Authorization || '';
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function verifyAuth(req) {
  const token = bearerToken(req);
  if (!token) throw new ApiError(401, 'AUTH_REQUIRED', 'A Firebase Bearer ID token is required.');
  const auth = getAdminAuth();
  if (!auth) throw new ApiError(503, 'AUTH_NOT_CONFIGURED', 'Server authentication is not configured yet.');
  try {
    return await auth.verifyIdToken(token, true);
  } catch (error) {
    const expired = error?.code === 'auth/id-token-expired';
    throw new ApiError(401, expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN', 'Your sign-in session is invalid or expired.');
  }
}

export async function requireAdmin(req) {
  const decodedToken = await verifyAuth(req);
  if (decodedToken.admin !== true) {
    throw new ApiError(403, 'ADMIN_REQUIRED', 'Admin access is required for this operation.');
  }
  return decodedToken;
}

export function requireAdminDb() {
  const db = getAdminDb();
  if (!db) throw new ApiError(503, 'FIREBASE_NOT_CONFIGURED', 'Server Firestore is not configured yet.');
  return db;
}

export { FieldValue, Timestamp };
