import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import { getISOWeekKey, getLocalDateKey } from '../shared/testUtils';
import { offlineCache } from './offlineCache';

export const APP_CONFIG = {
  APP_NAME: 'RANKOS',
  OWNER_EMAIL: 'pushpendrasinghnitharwal@gmail.com',
  ONESIGNAL_APP_ID: 'd22489fd-5052-40ca-ae1b-dc6ad052da32',
  FIREBASE_ENABLED: true,
  FIREBASE_CONFIG: {
    apiKey: 'AIzaSyD-TmU-FFl4rS8zC_Aw2DaPbvh45xtL5JI',
    authDomain: 'rankos-app.firebaseapp.com',
    projectId: 'rankos-app',
    storageBucket: 'rankos-app.firebasestorage.app',
    messagingSenderId: '679050512482',
    appId: '1:679050512482:web:df82da73457f803491a93b'
  }
};

export const APP_NAME = APP_CONFIG.APP_NAME;
export const OWNER_EMAIL = APP_CONFIG.OWNER_EMAIL;
export const STORAGE_KEY = 'rankos_prod_state_v4';
export const ACTIVE_TEST_KEY = 'rankos_active_test_v1';
export const GUEST_ID_KEY = 'rankos_guest_id_v1';
export const GUEST_HANDOFF_KEY = 'rankos_guest_handoff_v1';
export const IS_LOCAL_DEV = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
export const IS_PREVIEW_HOST = IS_LOCAL_DEV || (typeof window !== 'undefined' && window.location.hostname.endsWith('.e2b.app'));
const CATALOG_CACHE_KEY = 'rankos_firestore_catalog_cache_v2';
const CATALOG_CACHE_TTL_MS = 15 * 60 * 1000;

function detectDeviceType() {
  if (typeof window === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  return /android|iphone|ipad|ipod|mobile/i.test(ua) || window.innerWidth < 768 ? 'Mobile' : 'Desktop';
}

// Safe Firebase App / Auth / Firestore Initialization (Vite HMR safe)
let firebaseApp = null;
let firebaseAuth = null;
let firestoreDb = null;
let googleProvider = null;

if (APP_CONFIG.FIREBASE_ENABLED) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(APP_CONFIG.FIREBASE_CONFIG);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('[RANKOS] Firebase init fallback:', err);
  }
}

// ================================================================
// PRODUCTION AUTH & CLOUD FIRESTORE SERVICES
// ================================================================
const authService = {
  isOwner(user) {
    return Boolean(
      user &&
      !user.isDemo &&
      user.provider === 'firebase_google' &&
      typeof user.email === 'string' &&
      user.email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase()
    );
  },
  normalizeFirebaseUser(fbUser) {
    if (!fbUser) return null;
    const email = (fbUser.email || '').trim().toLowerCase();
    const rawName = fbUser.displayName || email.split('@')[0] || 'Aspirant';
    const nameParts = rawName.trim().split(/\s+/).filter(Boolean);
    const parsedFirst =
      nameParts.length > 1 && nameParts[0].toLowerCase() === 'the'
        ? nameParts[1]
        : nameParts[0] || 'Aspirant';
    const firstName =
      email === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra'
        : parsedFirst;
    return {
      uid: fbUser.uid,
      email,
      firstName,
      displayName: email === OWNER_EMAIL.toLowerCase() ? 'Pushpendra Singh' : rawName,
      photoURL: fbUser.photoURL || '',
      photoInitial: firstName.charAt(0).toUpperCase(),
      provider: 'firebase_google',
      isDemo: false
    };
  },
  buildGuestUser() {
    let uid = 'guest_local';
    try {
      uid = window.localStorage.getItem(GUEST_ID_KEY) || `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.localStorage.setItem(GUEST_ID_KEY, uid);
    } catch {
      // A stable-enough in-memory guest id is fine when storage is blocked.
    }
    return {
      uid,
      email: 'guest@local.rankos',
      firstName: 'Guest',
      displayName: 'Guest Aspirant',
      photoURL: '',
      photoInitial: 'G',
      provider: 'guest_local',
      isDemo: true,
      isGuest: true
    };
  },
  saveGuestHandoff({ state, activeTest = null, pendingAction = null } = {}) {
    if (!state || typeof state !== 'object') return false;
    const progress = {
      targetExamId: state.targetExamId || null,
      hasSelectedExam: Boolean(state.hasSelectedExam),
      attempts: Array.isArray(state.attempts) ? state.attempts.slice(0, 50) : [],
      mistakes: Array.isArray(state.mistakes) ? state.mistakes.slice(0, 100) : [],
      masteredMistakeKeys: Array.isArray(state.masteredMistakeKeys) ? state.masteredMistakeKeys.slice(0, 500) : [],
      mistakesClearedToday: state.mistakesClearedToday || 0,
      mistakesClearedDate: state.mistakesClearedDate || null,
      bookmarkedNotes: Array.isArray(state.bookmarkedNotes) ? state.bookmarkedNotes : [],
      examDates: state.examDates || {},
      dailyGoals: Array.isArray(state.dailyGoals) ? state.dailyGoals : [],
      dailyGoalsDate: state.dailyGoalsDate || getLocalDateKey(),
      streakDays: state.streakDays || 0,
      lastActiveDate: state.lastActiveDate || null,
      xp: state.xp || 0,
      weeklyXp: state.weeklyXp || 0,
      weekKey: state.weekKey || getISOWeekKey(),
      focusSessionsCompleted: state.focusSessionsCompleted || 0,
      bestBlitzXp: state.bestBlitzXp || 0,
      avatarId: state.avatarId || 'sky_fox',
      equippedBadgeId: state.equippedBadgeId || null,
      userVotes: state.userVotes || {},
      theme: state.theme || 'dark',
      uiLang: state.uiLang || 'en',
      liteMode: Boolean(state.liteMode)
    };
    const payload = { version: 1, savedAt: Date.now(), progress, activeTest, pendingAction };
    try {
      const serialized = JSON.stringify(payload);
      window.sessionStorage?.setItem(GUEST_HANDOFF_KEY, serialized);
      window.localStorage?.setItem(GUEST_HANDOFF_KEY, serialized);
      return true;
    } catch {
      return false;
    }
  },
  readGuestHandoff() {
    try {
      const raw = window.sessionStorage?.getItem(GUEST_HANDOFF_KEY) || window.localStorage?.getItem(GUEST_HANDOFF_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  },
  clearGuestHandoff() {
    try {
      window.sessionStorage?.removeItem(GUEST_HANDOFF_KEY);
      window.localStorage?.removeItem(GUEST_HANDOFF_KEY);
    } catch {
      // Best-effort cleanup only.
    }
  },
  buildDemoUserFromEmail(email) {
    const clean = email.trim().toLowerCase();
    const prefix = clean.split('@')[0] || 'aspirant';
    const parts = prefix.replace(/[._-]+/g, ' ').split(' ').filter(Boolean);
    const firstName =
      clean === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra'
        : parts[0]
          ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
          : 'Aspirant';
    const displayName =
      clean === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra Singh'
        : parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') || 'Aspirant';
    return {
      uid: `demo_${clean.replace(/[^a-z0-9]/g, '_')}`,
      email: clean,
      firstName,
      displayName,
      photoURL: '',
      photoInitial: firstName.charAt(0).toUpperCase(),
      provider: 'demo_preview',
      isDemo: true
    };
  },
  async signInWithGoogle() {
    if (!firebaseAuth || !googleProvider) {
      const err = new Error('Firebase Auth unavailable in this environment.');
      err.code = 'auth/unauthorized-domain';
      throw err;
    }
    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      return this.normalizeFirebaseUser(result.user);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        await signInWithRedirect(firebaseAuth, googleProvider);
        return null;
      }
      throw err;
    }
  },
  async checkRedirectResult() {
    if (!firebaseAuth) return null;
    try {
      const result = await getRedirectResult(firebaseAuth);
      return result?.user ? this.normalizeFirebaseUser(result.user) : null;
    } catch {
      return null;
    }
  },
  onAuthChange(callback) {
    if (!firebaseAuth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(firebaseAuth, (fbUser) => {
      callback(this.normalizeFirebaseUser(fbUser));
    });
  },
  async signOut() {
    if (firebaseAuth) {
      try {
        await firebaseSignOut(firebaseAuth);
      } catch {
        // ignore if already signed out or demo mode
      }
    }
    return true;
  }
};

const dbService = {
  // Local fallback state persistence
  loadLocal() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveLocal(state) {
    try {
      // Scalability fix: never dump full tests/notes catalog into STORAGE_KEY (prevents 5MB quota overflow)
      const light = {
        theme: state.theme,
        uiLang: state.uiLang,
        liteMode: state.liteMode,
        targetExamId: state.targetExamId,
        hasSelectedExam: state.hasSelectedExam,
        examDates: state.examDates || {},
        attempts: (state.attempts || []).slice(0, 50),
        mistakes: (state.mistakes || []).slice(0, 100),
        masteredMistakeKeys: (state.masteredMistakeKeys || []).slice(0, 500),
        mistakesClearedToday: state.mistakesClearedToday || 0,
        mistakesClearedDate: state.mistakesClearedDate || null,
        bookmarkedNotes: state.bookmarkedNotes || [],
        dailyGoals: state.dailyGoals || [],
        streakDays: state.streakDays || 0,
        lastActiveDate: state.lastActiveDate || null,
        xp: state.xp || 0,
        weeklyXp: state.weeklyXp || 0,
        weekKey: state.weekKey || getISOWeekKey(),
        focusSessionsCompleted: state.focusSessionsCompleted || 0,
        dailyGoalsDate: state.dailyGoalsDate || getLocalDateKey(),
        avatarId: state.avatarId || 'sky_fox',
        equippedBadgeId: state.equippedBadgeId || null,
        bestBlitzXp: state.bestBlitzXp || 0
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
      return true;
    } catch {
      return false;
    }
  },
  // 15-Minute Catalog Cache helpers
  readCatalogCache() {
    try {
      const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.cachedAt !== 'number') return null;
      if (Date.now() - parsed.cachedAt > CATALOG_CACHE_TTL_MS) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  writeCatalogCache(payload) {
    try {
      window.localStorage.setItem(
        CATALOG_CACHE_KEY,
        JSON.stringify({ ...payload, cachedAt: Date.now() })
      );
    } catch {
      // ignore quota errors
    }
  },
  clearCatalogCache() {
    try {
      window.localStorage.removeItem(CATALOG_CACHE_KEY);
    } catch {
      // ignore
    }
  },

  // Fetch tests, notes, exam_config (with 15-min localStorage cache) + exam_votes
  async fetchCatalog({ forceRefresh = false } = {}) {
    if (!forceRefresh) {
      const cached = this.readCatalogCache();
      if (cached) {
        return { ...cached, fromCache: true, cloudLive: true };
      }
    }
    if (!firestoreDb) {
      return { tests: null, notes: null, examConfig: {}, voteCounts: {}, cloudLive: false };
    }
    try {
      const [testsSnap, metaSnap, notesSnap, configSnap, votesSnap, globalSettingsSnap] = await Promise.all([
        getDocs(collection(firestoreDb, 'tests')),
        getDocs(collection(firestoreDb, 'test_meta')),
        getDocs(collection(firestoreDb, 'notes')),
        getDocs(collection(firestoreDb, 'exam_config')),
        getDocs(collection(firestoreDb, 'exam_votes')),
        getDoc(doc(firestoreDb, 'app_settings', 'global')).catch(() => null)
      ]);
      const globalSettings = globalSettingsSnap && globalSettingsSnap.exists() ? globalSettingsSnap.data() : null;

      const testsMap = new Map();
      testsSnap.docs.forEach((d) => {
        const data = d.data();
        const qs = Array.isArray(data.questions) ? data.questions : [];
        testsMap.set(d.id, {
          id: d.id,
          ...data,
          questions: qs,
          questionCount: qs.length > 0 ? qs.length : (data.questionCount || 0)
        });
      });
      metaSnap.docs.forEach((d) => {
        const meta = d.data();
        const existing = testsMap.get(d.id);
        const existingQs = existing && Array.isArray(existing.questions) ? existing.questions : [];
        testsMap.set(d.id, {
          ...(existing || {}),
          ...meta,
          id: d.id,
          questions: existingQs,
          questionCount: typeof meta.questionCount === 'number' && meta.questionCount > 0
            ? meta.questionCount
            : (existingQs.length || existing?.questionCount || 0)
        });
      });

      const tests = Array.from(testsMap.values()).sort((a, b) => {
        const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
        if (yearDiff !== 0) return yearDiff;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
      const notes = notesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const examConfig = {};
      configSnap.docs.forEach((d) => {
        examConfig[d.id] = d.data();
      });
      const voteCounts = {};
      const votedByUid = {};
      votesSnap.docs.forEach((d) => {
        const data = d.data();
        if (data?.examId) {
          voteCounts[data.examId] = (voteCounts[data.examId] || 0) + 1;
          if (data.uid) {
            if (!votedByUid[data.uid]) votedByUid[data.uid] = [];
            votedByUid[data.uid].push(data.examId);
          }
        }
      });

      const payload = { tests, notes, examConfig, voteCounts, votedByUid, globalSettings };
      this.writeCatalogCache(payload);
      return { ...payload, fromCache: false, cloudLive: true };
    } catch (err) {
      console.warn('[RANKOS] Firestore catalog fetch fallback:', err);
      return { tests: null, notes: null, examConfig: {}, voteCounts: {}, votedByUid: {}, cloudLive: false };
    }
  },

  // Student Profile Sync: users/{uid} (Distinguishes 'not_found' vs network 'error' to prevent progress overwrite!)
  async fetchUserProfile(uid) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return { status: 'not_found', data: null };
    try {
      const snap = await getDoc(doc(firestoreDb, 'users', uid));
      if (snap.exists()) return { status: 'found', data: snap.data() };
      return { status: 'not_found', data: null };
    } catch (err) {
      console.warn('[RANKOS] fetchUserProfile network error:', err);
      return { status: 'error', data: null, error: err };
    }
  },
  async saveUserProfile(uid, profileData) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return false;
    try {
      const attemptsArr = Array.isArray(profileData.attempts) ? profileData.attempts : [];
      const totalSolvedCount = attemptsArr.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
      const identityPatch = profileData.user
        ? {
            uid,
            email: (profileData.user.email || '').trim().toLowerCase(),
            displayName: profileData.user.displayName || profileData.user.firstName || 'Aspirant',
            firstName: profileData.user.firstName || 'Aspirant',
            photoURL: profileData.user.photoURL || ''
          }
        : { uid };
      await setDoc(
        doc(firestoreDb, 'users', uid),
        {
          ...identityPatch,
          deviceType: detectDeviceType(),
          targetExam: profileData.targetExamId || null,
          hasSelectedExam: Boolean(profileData.hasSelectedExam),
          xp: profileData.xp || 0,
          weeklyXp: profileData.weeklyXp || 0,
          weekKey: profileData.weekKey || getISOWeekKey(),
          streak: profileData.streakDays || 0,
          lastActiveDate: profileData.lastActiveDate || null,
          focusSessionsCompleted: profileData.focusSessionsCompleted || 0,
          testsCompletedCount: attemptsArr.length,
          totalSolvedCount,
          completedAttempts: attemptsArr.slice(0, 50),
          savedMistakes: (profileData.mistakes || []).slice(0, 100),
          masteredMistakeKeys: (profileData.masteredMistakeKeys || []).slice(0, 500),
          mistakesClearedToday: profileData.mistakesClearedToday || 0,
          mistakesClearedDate: profileData.mistakesClearedDate || null,
          bookmarkedNotes: profileData.bookmarkedNotes || [],
          dailyGoals: profileData.dailyGoals || [],
          examDates: profileData.examDates || {},
          uiLang: profileData.uiLang || 'en',
          liteMode: Boolean(profileData.liteMode),
          dailyGoalsDate: profileData.dailyGoalsDate || getLocalDateKey(),
          avatarId: profileData.avatarId || 'sky_fox',
          equippedBadgeId: profileData.equippedBadgeId || null,
          bestBlitzXp: profileData.bestBlitzXp || 0,
          cleanProfileV2: true,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] saveUserProfile fallback:', err);
      return false;
    }
  },
  async recordUserLogin(userObj, existingProfile = null) {
    if (!firestoreDb || !userObj?.uid || userObj.isDemo) return false;
    try {
      const nowIso = new Date().toISOString();
      const prevCount = typeof existingProfile?.loginCount === 'number' ? existingProfile.loginCount : 0;
      const joinedAt = existingProfile?.joinedAt || nowIso;
      await setDoc(
        doc(firestoreDb, 'users', userObj.uid),
        {
          uid: userObj.uid,
          email: (userObj.email || '').trim().toLowerCase(),
          displayName: userObj.displayName || userObj.firstName || 'Aspirant',
          firstName: userObj.firstName || 'Aspirant',
          photoURL: userObj.photoURL || '',
          deviceType: detectDeviceType(),
          lastLoginAt: nowIso,
          joinedAt,
          loginCount: prevCount + 1,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] recordUserLogin fallback:', err);
      return false;
    }
  },
  async fetchAllUsers() {
    if (!firestoreDb) return { status: 'offline', users: [], error: 'Firestore not connected' };
    try {
      const [usersSnap, lbSnap] = await Promise.all([
        getDocs(collection(firestoreDb, 'users')),
        getDocs(collection(firestoreDb, 'leaderboard')).catch(() => null)
      ]);
      const lbMap = new Map();
      if (lbSnap) {
        lbSnap.docs.forEach((d) => lbMap.set(d.id, d.data()));
      }
      const mergedMap = new Map();
      usersSnap.docs.forEach((d) => {
        const u = d.data() || {};
        const lb = lbMap.get(d.id) || {};
        const resolvedName = u.displayName || u.firstName || lb.name || '';
        mergedMap.set(d.id, {
          id: d.id,
          ...u,
          displayName: resolvedName,
          firstName: u.firstName || (resolvedName ? resolvedName.split(/\s+/)[0] : ''),
          photoURL: u.photoURL || lb.photoURL || '',
          avatarId: u.avatarId || lb.avatarId || 'sky_fox',
          equippedBadgeId: u.equippedBadgeId || lb.equippedBadgeId || null,
          xp: typeof u.xp === 'number' ? u.xp : (Number(lb.xp) || 0),
          targetExam: u.targetExam || lb.targetExam || null
        });
      });
      if (lbSnap) {
        lbSnap.docs.forEach((d) => {
          if (!mergedMap.has(d.id)) {
            const lb = d.data() || {};
            mergedMap.set(d.id, {
              id: d.id,
              uid: d.id,
              displayName: lb.name || '',
              firstName: lb.name ? lb.name.split(/\s+/)[0] : '',
              photoURL: lb.photoURL || '',
              avatarId: lb.avatarId || 'sky_fox',
              equippedBadgeId: lb.equippedBadgeId || null,
              xp: Number(lb.xp) || 0,
              targetExam: lb.targetExam || null,
              updatedAt: lb.updatedAt || null
            });
          }
        });
      }
      return { status: 'ok', users: Array.from(mergedMap.values()), error: null };
    } catch (err) {
      const code = err?.code || '';
      if (code === 'permission-denied' || String(err?.message || '').toLowerCase().includes('permission')) {
        return { status: 'permission_denied', users: [], error: 'Firestore rules block reading users collection for owner.' };
      }
      return { status: 'error', users: [], error: err?.message || 'Failed to fetch users' };
    }
  },
  async saveGlobalSettings(settingsPatch) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(
      doc(firestoreDb, 'app_settings', 'global'),
      { ...settingsPatch, updatedAt: serverTimestamp() },
      { merge: true }
    );
    this.clearCatalogCache();
  },
  async deleteUserAccountData(uid) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return true;
    await Promise.all([
      deleteDoc(doc(firestoreDb, 'users', uid)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'leaderboard', uid)).catch(() => {})
    ]);
    return true;
  },

  // Lazy-load full questions for split tests and warm an IndexedDB paper pack.
  async fetchTestQuestions(testId, versionHash = 'latest') {
    const cached = await offlineCache.getTestPack(testId, versionHash);
    if (cached?.questions?.length) return cached.questions;
    if (!firestoreDb) return null;
    try {
      const qSnap = await getDoc(doc(firestoreDb, 'test_questions', testId));
      if (qSnap.exists() && Array.isArray(qSnap.data().questions)) {
        const questions = qSnap.data().questions;
        await offlineCache.saveTestPack(testId, versionHash, questions);
        return questions;
      }
      const legacySnap = await getDoc(doc(firestoreDb, 'tests', testId));
      if (legacySnap.exists() && Array.isArray(legacySnap.data().questions)) {
        const questions = legacySnap.data().questions;
        await offlineCache.saveTestPack(testId, versionHash, questions);
        return questions;
      }
      return null;
    } catch {
      return null;
    }
  },

  async reportQuestionIssue({ testId, questionId, uid = null, issueType = 'content', message = '' } = {}) {
    if (!firestoreDb || !testId || !questionId) return false;
    try {
      const reportId = `report_${testId}_${questionId}_${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      await setDoc(doc(firestoreDb, 'question_reports', reportId), {
        reportId,
        testId,
        questionId,
        uid: uid || null,
        issueType,
        message: String(message || '').trim().slice(0, 500),
        status: 'open',
        createdAt: serverTimestamp()
      });
      return true;
    } catch (err) {
      console.warn('[RANKOS] question report fallback:', err);
      return false;
    }
  },

  async fetchQuestionReports(limitCount = 100) {
    if (!firestoreDb) return { status: 'offline', reports: [], error: 'Firestore not connected' };
    try {
      const reportsQuery = query(collection(firestoreDb, 'question_reports'), orderBy('createdAt', 'desc'), limit(limitCount));
      const snap = await getDocs(reportsQuery);
      return { status: 'ok', reports: snap.docs.map((item) => ({ id: item.id, ...item.data() })), error: null };
    } catch (err) {
      return { status: 'error', reports: [], error: err?.message || 'Could not load question reports' };
    }
  },

  // Public Leaderboard Sync: leaderboard/{uid} (tracks both Weekly XP & All-Time XP)
  async syncLeaderboardEntry(user, { xp, weeklyXp, weekKey, accuracy, targetExam, avatarId, equippedBadgeId }) {
    if (!firestoreDb || !user?.uid || user.isDemo) return false;
    try {
      await setDoc(
        doc(firestoreDb, 'leaderboard', user.uid),
        {
          uid: user.uid,
          name: user.displayName || user.firstName || 'Aspirant',
          photoURL: user.photoURL || '',
          avatarId: avatarId || 'sky_fox',
          equippedBadgeId: equippedBadgeId || null,
          xp: Math.max(0, Number(xp) || 0),
          weeklyXp: Math.max(0, Number(weeklyXp) || 0),
          weekKey: weekKey || getISOWeekKey(),
          accuracy: Math.max(0, Math.min(100, Number(accuracy) || 0)),
          targetExam: targetExam || 'SSC CGL',
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] syncLeaderboardEntry fallback:', err);
      return false;
    }
  },
  async fetchLeaderboard() {
    if (!firestoreDb) return null;
    try {
      const q = query(collection(firestoreDb, 'leaderboard'), orderBy('xp', 'desc'), limit(25));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.warn('[RANKOS] fetchLeaderboard fallback:', err);
      return null;
    }
  },

  // Vote-to-Unlock: exam_votes/{examId}_{uid}
  async castExamVote(examId, uid, referralUid = null) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return false;
    try {
      await setDoc(doc(firestoreDb, 'exam_votes', `${examId}_${uid}`), {
        examId,
        uid,
        referralUid: referralUid || null,
        createdAt: serverTimestamp()
      });
      this.clearCatalogCache();
      return true;
    } catch (err) {
      console.warn('[RANKOS] castExamVote fallback:', err);
      return false;
    }
  },

  // Owner Admin Writes (immediately invalidate 15-min catalog cache)
  async saveTest(testObj) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    const { questions, ...meta } = testObj;
    await Promise.all([
      setDoc(doc(firestoreDb, 'test_meta', testObj.id), { ...meta, questionCount: (questions || []).length, updatedAt: serverTimestamp() }),
      setDoc(doc(firestoreDb, 'test_questions', testObj.id), { id: testObj.id, questions: questions || [], updatedAt: serverTimestamp() }),
      // Backward compatibility for small tests (<40 questions)
      (questions || []).length <= 40
        ? setDoc(doc(firestoreDb, 'tests', testObj.id), { ...testObj, updatedAt: serverTimestamp() })
        : Promise.resolve()
    ]);
    this.clearCatalogCache();
  },
  async deleteTest(testId) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await Promise.all([
      deleteDoc(doc(firestoreDb, 'tests', testId)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'test_meta', testId)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'test_questions', testId)).catch(() => {})
    ]);
    this.clearCatalogCache();
  },
  async saveNote(noteObj) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(doc(firestoreDb, 'notes', noteObj.id), { ...noteObj, updatedAt: serverTimestamp() });
    this.clearCatalogCache();
  },
  async deleteNote(noteId) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await deleteDoc(doc(firestoreDb, 'notes', noteId));
    this.clearCatalogCache();
  },
  async saveExamStatus(examId, status) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(
      doc(firestoreDb, 'exam_config', examId),
      { examId, status, updatedAt: serverTimestamp() },
      { merge: true }
    );
    this.clearCatalogCache();
  },
  async uploadStarterSeedPacks(exams, tests, notes) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    const ops = [];
    tests.forEach((t) => {
      ops.push(setDoc(doc(firestoreDb, 'tests', t.id), { ...t, updatedAt: serverTimestamp() }));
    });
    notes.forEach((n) => {
      ops.push(setDoc(doc(firestoreDb, 'notes', n.id), { ...n, updatedAt: serverTimestamp() }));
    });
    exams.forEach((ex) => {
      ops.push(
        setDoc(
          doc(firestoreDb, 'exam_config', ex.id),
          { examId: ex.id, status: ex.status, updatedAt: serverTimestamp() },
          { merge: true }
        )
      );
    });
    await Promise.all(ops);
    this.clearCatalogCache();
  }
};

export { authService, dbService, firebaseAuth, firestoreDb };
