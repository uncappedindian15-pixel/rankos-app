import { Suspense } from 'react';
import { lazyWithRetry } from '../utils/lazyWithRetry.js';

const LOADERS = {
  MissionCockpit: () => import('../features/home/MissionCockpit.jsx'),
  ExamDirectory: () => import('../features/study/ExamDirectory.jsx'),
  ExamWorkspace: () => import('../features/study/ExamWorkspace.jsx'),
  CustomTestBuilder: () => import('../features/custom-test/CustomTestBuilder.jsx'),
  TestEngineScreen: () => import('../features/cbt-engine/TestEngine.jsx'),
  ScorecardScreen: () => import('../features/scorecard/Scorecard.jsx'),
  ReviseSuperHub: () => import('../features/revise/ReviseSuperHub.jsx'),
  ProfileScreen: () => import('../features/profile/ProfileScreen.jsx'),
  ReferEarnScreen: () => import('../features/growth/ReferEarnScreen.jsx'),
  PartnerStudioScreen: () => import('../features/growth/PartnerStudioScreen.jsx'),
};

function ScreenFallback() {
  return (
    <div aria-busy="true" aria-live="polite" className="min-h-[42vh] p-4 space-y-4">
      <span className="block h-7 w-2/5 rounded-full animate-pulse bg-[var(--rk-surface-2)]" />
      <div className="rk-surface p-5 space-y-3 animate-pulse">
        <span className="block h-5 w-1/3 rounded-full bg-[var(--rk-surface-2)]" />
        <span className="block h-20 rounded-2xl bg-[var(--rk-surface-2)]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
        <span className="block h-24 rounded-2xl rk-surface" />
        <span className="block h-24 rounded-2xl rk-surface" />
      </div>
      <span className="sr-only">Loading tab…</span>
    </div>
  );
}

function withSuspense(LazyComponent) {
  function SuspendedScreen(props) {
    return <Suspense fallback={<ScreenFallback />}><LazyComponent {...props} /></Suspense>;
  }
  SuspendedScreen.displayName = `Suspended(${LazyComponent.displayName || 'Screen'})`;
  return SuspendedScreen;
}

const named = (loader, key, id) => lazyWithRetry(() => loader().then((module) => ({ default: module[key] })), id);

export const MissionCockpit = withSuspense(named(LOADERS.MissionCockpit, 'MissionCockpit', 'mission-cockpit'));
export const ExamDirectory = withSuspense(named(LOADERS.ExamDirectory, 'ExamDirectory', 'exam-directory'));
export const ExamWorkspace = withSuspense(named(LOADERS.ExamWorkspace, 'ExamWorkspace', 'exam-workspace'));
export const CustomTestBuilder = withSuspense(named(LOADERS.CustomTestBuilder, 'CustomTestBuilder', 'custom-test'));
export const TestEngineScreen = withSuspense(named(LOADERS.TestEngineScreen, 'TestEngineScreen', 'test-engine'));
export const ScorecardScreen = withSuspense(named(LOADERS.ScorecardScreen, 'ScorecardScreen', 'scorecard'));
export const ReviseSuperHub = withSuspense(named(LOADERS.ReviseSuperHub, 'ReviseSuperHub', 'revise-hub'));
export const ProfileScreen = withSuspense(named(LOADERS.ProfileScreen, 'ProfileScreen', 'profile-screen'));
export const ReferEarnScreen = withSuspense(named(LOADERS.ReferEarnScreen, 'ReferEarnScreen', 'refer-earn'));
export const PartnerStudioScreen = withSuspense(named(LOADERS.PartnerStudioScreen, 'PartnerStudioScreen', 'partner-studio'));

let prefetched = false;
let homeScreenPromise = null;

/**
 * Warm the Home cockpit chunk (the default tab) and return a promise that
 * settles when it is available. The boot surface waits on this briefly, so the
 * first screen the student sees is the finished dashboard — never a skeleton
 * that turns into cards a beat later.
 */
export function preloadHomeScreen() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!homeScreenPromise) {
    try {
      homeScreenPromise = LOADERS.MissionCockpit().then(() => true).catch(() => false);
    } catch {
      homeScreenPromise = Promise.resolve(false);
    }
  }
  return homeScreenPromise;
}

/**
 * Warms all high-traffic lazy route chunks during browser idle time right after
 * authentication so tab switches and test launches render with zero spinner lag.
 */
export function prefetchCoreScreens() {
  if (prefetched || typeof window === 'undefined') return;
  prefetched = true;
  const warm = () => {
    Object.values(LOADERS).forEach((load) => {
      try { void load().catch(() => {}); } catch { /* ignore */ }
    });
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(warm, { timeout: 1200 });
  } else {
    window.setTimeout(warm, 200);
  }
}
