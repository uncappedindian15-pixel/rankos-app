import React, { Suspense, lazy } from 'react';

/*
 * Route-level code splitting (Phase 1 paths).
 * Each export keeps the component's props contract; every wrapper owns its
 * own <Suspense> boundary so a slow chunk never blanks the whole app.
 */

function withSuspense(LazyComponent, fallback = null) {
  function SuspendedScreen(props) {
    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );
  }
  SuspendedScreen.displayName = `Suspended(${LazyComponent.displayName || 'Screen'})`;
  return SuspendedScreen;
}

const ScreenFallback = () => (
  <div aria-busy="true" aria-live="polite" className="min-h-[40vh] bg-[var(--rk-bg-0)]" />
);

const named = (loader, key) => lazy(() => loader().then((m) => ({ default: m[key] })));

// Heavy full screens (lazy chunks)
export const MissionCockpit = withSuspense(
  named(() => import('../features/home/MissionCockpit.jsx'), 'MissionCockpit'),
  <ScreenFallback />
);
export const ExamDirectory = withSuspense(
  named(() => import('../features/study/ExamDirectory.jsx'), 'ExamDirectory'),
  <ScreenFallback />
);
export const ExamDetailScreen = withSuspense(
  named(() => import('../features/study/ExamDetailScreen.jsx'), 'ExamDetailScreen'),
  <ScreenFallback />
);
export const TestEngineScreen = withSuspense(
  named(() => import('../features/cbt-engine/TestEngine.jsx'), 'TestEngineScreen'),
  <ScreenFallback />
);
export const ScorecardScreen = withSuspense(
  named(() => import('../features/scorecard/Scorecard.jsx'), 'ScorecardScreen'),
  <ScreenFallback />
);
export const ReviseSuperHub = withSuspense(
  named(() => import('../features/revise/ReviseSuperHub.jsx'), 'ReviseSuperHub'),
  <ScreenFallback />
);
export const ProfileScreen = withSuspense(
  named(() => import('../features/profile/ProfileScreen.jsx'), 'ProfileScreen'),
  <ScreenFallback />
);
