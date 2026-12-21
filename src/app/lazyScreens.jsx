import { Suspense } from 'react';
import { lazyWithRetry } from '../utils/lazyWithRetry.js';

function ScreenFallback() {
  return (
    <div aria-busy="true" aria-live="polite" className="min-h-[42vh] p-4 space-y-3">
      <span className="block h-7 w-2/5 rounded-xl animate-pulse bg-[var(--rk-surface-2)]" />
      <span className="block h-24 rounded-2xl animate-pulse bg-[var(--rk-surface-2)]" />
      <span className="block h-24 rounded-2xl animate-pulse bg-[var(--rk-surface-2)]" />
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

export const MissionCockpit = withSuspense(named(() => import('../features/home/MissionCockpit.jsx'), 'MissionCockpit', 'mission-cockpit'));
export const ExamDirectory = withSuspense(named(() => import('../features/study/ExamDirectory.jsx'), 'ExamDirectory', 'exam-directory'));
export const ExamWorkspace = withSuspense(named(() => import('../features/study/ExamWorkspace.jsx'), 'ExamWorkspace', 'exam-workspace'));
export const TestEngineScreen = withSuspense(named(() => import('../features/cbt-engine/TestEngine.jsx'), 'TestEngineScreen', 'test-engine'));
export const ScorecardScreen = withSuspense(named(() => import('../features/scorecard/Scorecard.jsx'), 'ScorecardScreen', 'scorecard'));
export const ReviseSuperHub = withSuspense(named(() => import('../features/revise/ReviseSuperHub.jsx'), 'ReviseSuperHub', 'revise-hub'));
export const ProfileScreen = withSuspense(named(() => import('../features/profile/ProfileScreen.jsx'), 'ProfileScreen', 'profile-screen'));
