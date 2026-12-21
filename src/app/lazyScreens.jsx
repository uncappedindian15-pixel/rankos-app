import React, { Suspense, lazy } from 'react';

/*
 * Route-level code splitting for App.jsx.
 *
 * Each export keeps the exact name and props of the component it replaces, so App.jsx
 * only needs its import lines changed. Every wrapper owns its own <Suspense> boundary,
 * so a slow chunk never suspends the whole app (no blank-screen flash on other tabs).
 *
 * Only modules that App.jsx imports are split here. Shared modules that other code paths
 * need synchronously stay in the entry chunk.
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

// Full-screen fallback keeps the app background so there is no white flash while a chunk loads.
const ScreenFallback = () => (
  <div aria-busy="true" aria-live="polite" className="min-h-screen bg-[var(--rk-bg-0)]" />
);

// Overlays and sheets: render nothing while loading, then animate in when ready.
const noFallback = null;

const named = (loader, key) => lazy(() => loader().then((m) => ({ default: m[key] })));

// Heavy full screens
export const UltraHomeDashboard = withSuspense(
  named(() => import('../ultra/HomeDashboard.jsx'), 'UltraHomeDashboard'),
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
export const UltraFocusTimerScreen = withSuspense(
  named(() => import('../ultra/ArcadeAndFocus.jsx'), 'UltraFocusTimerScreen'),
  <ScreenFallback />
);
export const UltraSpeedBlitzScreen = withSuspense(
  named(() => import('../ultra/ArcadeAndFocus.jsx'), 'UltraSpeedBlitzScreen'),
  <ScreenFallback />
);
export const UltraLeaderboardScreen = withSuspense(
  named(() => import('../ultra/ArcadeAndFocus.jsx'), 'UltraLeaderboardScreen'),
  <ScreenFallback />
);
export const UltraProfileScreen = withSuspense(
  named(() => import('../ultra/ProfileAndRevise.jsx'), 'UltraProfileScreen'),
  <ScreenFallback />
);
export const UltraExamsDirectory = withSuspense(
  named(() => import('../ultra/ExamsExperience.jsx'), 'UltraExamsDirectory'),
  <ScreenFallback />
);

// Overlays, sheets and palettes
export const UltraCommandPalette = withSuspense(
  named(() => import('../ultra/CommandPalette.jsx'), 'UltraCommandPalette'),
  noFallback
);
export const PassModal = withSuspense(
  named(() => import('../features/billing/PassModal.jsx'), 'PassModal'),
  noFallback
);
export const InstallBottomSheet = withSuspense(
  named(() => import('../ultra/InstallBottomSheet.jsx'), 'InstallBottomSheet'),
  noFallback
);
export const DynamicIslandToast = withSuspense(
  named(() => import('../ultra/CollectorOverlays.jsx'), 'DynamicIslandToast'),
  noFallback
);
export const UltraAvatarShowcaseModal = withSuspense(
  named(() => import('../ultra/CollectorOverlays.jsx'), 'UltraAvatarShowcaseModal'),
  noFallback
);
export const UltraTargetExamModal = withSuspense(
  named(() => import('../ultra/CollectorOverlays.jsx'), 'UltraTargetExamModal'),
  noFallback
);
export const UltraConfirmModal = withSuspense(
  named(() => import('../ultra/CollectorOverlays.jsx'), 'UltraConfirmModal'),
  noFallback
);

// "My Progress" hub: charts and analytics only load when the profile is opened.
export const ProgressHub = withSuspense(
  named(() => import('../features/progress/ProgressHub.jsx'), 'ProgressHub'),
  <div aria-busy="true" className="rk-skeleton h-72 w-full" />
);
