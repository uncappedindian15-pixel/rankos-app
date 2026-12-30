import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { m, AnimatePresence, MotionConfig, useReducedMotion } from 'framer-motion';
import { LeftRail, TopBar, MobileDock, ResumeSheet, BrowserEnvBanner, NetworkStatus, UpdateReadyPill, TargetExamModal, AvatarBadgePicker, ConfirmModal, InstallSheet } from './Shell.jsx';
import { LoginScreen } from '../features/auth/LoginScreen.jsx';
import { LegalPage, LegalDocContent } from '../features/legal/LegalPage.jsx';
import { PublicInfoPage } from '../features/legal/PublicPages.jsx';
import { LEGAL_DOCS, LEGAL_CONFIG } from '../core/legal.js';
import { ExamPicker } from '../features/auth/ExamPicker.jsx';
import { formatOAuthCallbackError, getOAuthCallbackError, hasOAuthCallbackParams, stripOAuthCallbackParams } from '../features/auth/oauthCallback.js';
import { getBrowserEnv } from '../utils/browserEnv';
import { ScrollToTopPill, SculptedEmptyState } from '../design-system/primitives.jsx';
import { isSoundMuted, playChime, playTick, toggleSoundMuted } from '../shared/sound.js';
import { UltraBootSplash } from '../ultra/BootSplash.jsx';
import { signalAppReady } from './bootSurface.js';
import { BUILD_STAMP } from '../lib/buildInfo.js';
import { RankVoltLogo } from '../ultra/motion.jsx';
import { DynamicIslandToast } from '../ultra/CollectorOverlays.jsx';
import { UltraCommandPalette } from '../ultra/CommandPalette.jsx';
import { applyDocumentSeo, resolveRouteSeo } from '../utils/seoMeta.js';
import {
  UltraLeaderboardScreen,
} from '../ultra/ArcadeAndFocus.jsx';
import { EXAMS, EXAM_IDS, getExamById } from '../core/exams.js';
import { classifyCompletion } from '../core/rank.js';
import { questionKey, mergeAttempts, isStreakAlive } from '../core/progress.js';
import { subscriptionState } from '../core/pass.js';
import { getContentAccessContext } from '../core/contentAccess.js';
import { canStartTest, isSyntheticTest } from '../core/testAccess.js';
import { buildWeakDrill } from '../core/weakDrill.js';
import { buildMistakePracticeTest, getMistakeSourceTestIds, getSyntheticQuestionSources } from '../core/syntheticAttempts.js';
import { isEligibleReferralQualificationTest, mergeEffectiveSubscription, resolvePartnerAccess } from '../core/growth.js';
import { idbKeys, idbDel, TEST_PAYLOAD_PREFIX, NOTES_CACHE_KEY, CATALOG_MANIFEST_KEY } from '../lib/idbCache.ts';
import { getPassSettings, fetchMySubscription, openRazorpayCheckout } from '../data/passService.js';
import {
  bindReferralOnSignup,
  fetchMyPartnerStatus,
  qualifyStudentReferralOnTestSubmit,
} from '../data/growthService.js';
import {
  captureReferralAttributionFromUrl,
  readStoredReferral,
  clearStoredReferral,
} from '../services/attribution.js';
import { BOOTED_FROM_OAUTH } from '../lib/supabase.ts';
import { hasPersistedSessionHint } from '../lib/sessionHint.js';
import { repairPostLoginViewport } from '../utils/viewportGuard.js';
import { lazyWithRetry } from '../utils/lazyWithRetry.js';
import { SectionErrorBoundary } from './SectionErrorBoundary.jsx';
import { PaywallModal } from '../features/pass/PaywallModal.jsx';
import { PassScreen } from '../features/pass/PassScreen.jsx';
import { PassActivatedModal } from '../features/pass/PassActivatedModal.jsx';
import { estimatedPassEnd } from '../core/passDisplay.js';
import { getEffectiveMarking, getTestQuestionCount } from '../core/marking.js';
import { EXAM_CHAPTER_REGISTRY } from '../core/syllabi.js';
import { isSubjectWisePyq, compareFullPyqs, compareSubjectWisePyqs, formatCleanTestTitle, getTestAttemptSummary, extractQuestionSubject } from '../core/examHelpers.js';
import { validateTestJson, validateNoteJson, buildChapter5SetPrompt, buildChapterNotePrompt } from '../core/contentSchemas.js';
import { DefenceAvatar, getUserInitials, resolveCharacterAvatarId } from '../design-system/avatarBadges.jsx';
import {
  APP_CONFIG,
  STORAGE_KEY,
  ACTIVE_TEST_KEY,
  authService,
  dbService,
  isUuid
} from '../services/backend';
import { offlineCache } from '../services/offlineCache';
import { getCacheWriteGeneration, invalidateCacheWrites } from '../services/cacheGeneration.js';
import { computeUserLevelStats, RANKVOLT_LEVEL_TIERS, formatCount } from '../shared/testUtils';
import { buildRankvoltRoute, currentRankvoltUrl, parseRankvoltRoute } from '../services/router';
import { AppStateProvider } from './AppStateContext.jsx';
// Lazy route/overlay boundaries (see src/app/lazyScreens.jsx). Same names and props as before.
import {
  MissionCockpit,
  preloadHomeScreen,
  ExamDirectory,
  ExamWorkspace,
  CustomTestBuilder,
  ReviseSuperHub,
  TestEngineScreen,
  ScorecardScreen,
  ProfileScreen,
  ReferEarnScreen,
  PartnerStudioScreen,
  prefetchCoreScreens
} from './lazyScreens.jsx';

const LazyOwnerAdminStudio = lazyWithRetry(() => import('../features/admin/OwnerAdminStudio.jsx'), 'owner-admin-studio');

// Phase 1: the app is locked to the 5-exam registry (core/exams.js).
const INITIAL_EXAMS = EXAMS;
import {
  Home,
  BookOpen,
  Layers,
  BarChart3,
  Shield,
  Sun,
  Moon,
  Flame,
  Target,
  Sparkles,
  Edit3,
  LogOut,
  Play,
  X,
  AlertTriangle,
  FileText,
  RefreshCw,
  Compass,
  Globe,
  Scale,
  Smartphone,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Gift,
  Briefcase,
  Volume2,
  VolumeX,
} from 'lucide-react';

const UI_I18N = {
  en: {
    home: 'Home', exams: 'Exams', practice: 'Practice', revise: 'Revise', insights: 'Stats', stats: 'Stats',
    accuracy: 'Accuracy', solved: 'Questions Solved', bestScore: 'Score %',
    scoreTrend: 'Score Trend (%)', quickLaunch: 'Quick Launch', dailySprint: 'Daily Sprint',
    dailyGk: 'Daily GK & Current Affairs', blitz: '60s Blitz', rankers: 'Rankers', focus: 'Focus',
    seeAll: 'See all', start: 'Start', admin: 'Admin', student: 'Student'
  },
  hi: {
    home: 'होम', exams: 'परीक्षाएँ', practice: 'अभ्यास', revise: 'रिवीजन', insights: 'स्टैट्स', stats: 'स्टैट्स',
    accuracy: 'सटीकता', solved: 'हल किए प्रश्न', bestScore: 'स्कोर %',
    scoreTrend: 'स्कोर ट्रेंड (%)', quickLaunch: 'त्वरित अभ्यास', dailySprint: 'दैनिक लक्ष्य',
    dailyGk: 'दैनिक जीके व करंट अफेयर्स', blitz: '60s ब्लिट्ज़', rankers: 'रैंकर्स', focus: 'फोकस',
    seeAll: 'सभी देखें', start: 'शुरू करें', admin: 'एडमिन', student: 'छात्र'
  }
};


function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getWeeklyResetCountdown() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun ... 6 = Sat
  const daysToMon = day === 0 ? 1 : 8 - day;
  const hrsLeft = Math.max(1, 24 - now.getHours());
  return daysToMon > 1 ? `in ${daysToMon - 1}d ${hrsLeft}h` : `in ${hrsLeft}h`;
}



// Official Exam-Authentic Marking Schemes (fallback if omitted in any JSON)
// ================================================================





function CharacterAvatar({ avatarId, name = '', size = 44, fallbackInitial = getUserInitials(name), className = '' }) {
  return <DefenceAvatar avatarId={avatarId} name={name} fallbackInitial={fallbackInitial} size={size} className={className} />;
}

function getRankTier(xp = 0, attempts = [], streak = 0) {
  const stats = computeUserLevelStats(xp, attempts, streak);
  return {
    level: stats.level,
    name: stats.levelName,
    min: stats.levelFloorXp,
    next: stats.levelNextXp,
    progress: stats.levelProgressPct
  };
}



function downloadJsonFile(filename, data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // ignore
  }
}


// ================================================================

// ================================================================
// PRE-LOADED ULTRA-QUALITY BILINGUAL SEED DATA (6 LIVE EXAMS)
// ================================================================





// ================================================================
// JSON SCHEMAS, SAMPLES & AI PROMPT FOR ADMIN STUDIO
// ================================================================


function mergeRemoteLists(remote, local, keyFn) {
  const remoteList = Array.isArray(remote) ? remote : [];
  const localList = Array.isArray(local) ? local : [];
  const seen = new Set(remoteList.map(keyFn).filter(Boolean));
  const extra = localList.filter((item) => item && keyFn(item) && !seen.has(keyFn(item)));
  return [...remoteList, ...extra];
}

function getLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeNextStreak(prevStreak = 0, lastActiveDate = null) {
  const today = getLocalDateKey();
  if (lastActiveDate === today) {
    return { streakDays: Math.max(1, prevStreak), lastActiveDate: today };
  }
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);
  if (lastActiveDate === yesterday) {
    return { streakDays: Math.max(1, prevStreak) + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

function getFreshDailyGoals() {
  return [
    { id: 'g1', text: 'Solve 1 Chapter-Wise Mock (20 Qs)', title: 'Solve 1 Chapter-Wise Mock (20 Qs)', done: false },
    { id: 'g2', text: 'Revise 1 Formula Short Note', title: 'Revise 1 Formula Short Note', done: false },
    { id: 'g3', text: 'Clear 2 Mistake Vault questions', title: 'Clear 2 Mistake Vault questions', done: false }
  ];
}

function createFreshUserProgress() {
  return {
    targetExamId: null,
    hasSelectedExam: false,
    attempts: [],
    mistakes: [],
    masteredMistakeKeys: [],
    mistakesClearedToday: 0,
    mistakesClearedDate: null,
    bookmarkedNotes: [],
    revisedNotes: [],
    rewardedNoteIds: [],
    examDates: {},
    dailyGoals: getFreshDailyGoals(),
    dailyGoalsDate: getLocalDateKey(),
    streakDays: 0,
    lastActiveDate: null,
    xp: 0,
    weeklyXp: 0,
    weekKey: getISOWeekKey(),
    focusSessionsCompleted: 0,
    bestBlitzXp: 0,
    avatarId: 'sky_fox',
    baseSolvedOffset: 0
  };
}

function createDefaultState() {
  return {
    // Light is the default for exam-day readability. Deep Dark Navy remains
    // available as the opt-in night-study theme through the shared toggle.
    theme: 'light',
    uiLang: 'en',
    liteMode: false,
    user: null,
    exams: INITIAL_EXAMS,
    // No bundled demo catalog: an empty database renders clean empty states.
    tests: [],
    notes: [],
    userVotes: {},
    ...createFreshUserProgress()
  };
}

// Catalog listings and locked-content state are metadata-only. If an older
// cache contains a body, keep the metadata but never resurrect that payload in
// app state or hand it to the paywall. Notes and decks use different body keys.
function stripContentPayload(content) {
  if (!content || typeof content !== 'object') return content;
  const metadata = { ...content };
  [
    'questions', 'questions_json', 'question_json', 'question', 'answers', 'payload',
    'cards', 'cards_json', 'content_json', 'sections', 'body',
  ].forEach((key) => { delete metadata[key]; });
  return metadata;
}

function noteListingMetadata(note) {
  return {
    id: note?.id,
    slug: note?.slug,
    exam_id: note?.exam_id,
    subject: note?.subject,
    chapter: note?.chapter,
    title: note?.title,
    version: note?.version ?? 1,
    is_free: note?.is_free === true,
    is_published: note?.is_published === true,
    created_at: note?.created_at,
    updated_at: note?.updated_at,
  };
}

function filterNotesForCatalog(notes, allowPaid) {
  const list = Array.isArray(notes) ? notes : [];
  if (allowPaid) return list;
  // Paid rows stay visible as locked listings. Keep only relational metadata:
  // note JSON can contain many body keys beyond sections/content_json.
  return list.map((note) => (
    note?.is_published === true && note?.is_free === true
      ? note
      : noteListingMetadata(note)
  ));
}

const CACHE_OWNER_KEY = 'rankvolt_cache_owner_v1';

function readCacheOwner() {
  try { return window.localStorage.getItem(CACHE_OWNER_KEY) || null; } catch { return null; }
}

function writeCacheOwner(uid) {
  try {
    if (uid) window.localStorage.setItem(CACHE_OWNER_KEY, uid);
    else window.localStorage.removeItem(CACHE_OWNER_KEY);
  } catch { /* storage may be unavailable */ }
}

// These legacy keys predate account-scoped IndexedDB entries. They must be
// removed before another identity can hydrate local progress or resume a test.
// The deletions are awaited by clearAccountCaches so an old deletion cannot
// race with the next account's first cache write.
async function clearLegacyAccountStorage(expectedGeneration = null, isCurrent = null) {
  const valid = () => typeof isCurrent !== 'function' || isCurrent();
  if (!valid()) return false;
  let localCleared = true;
  try {
    const previousOwner = readCacheOwner();
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(ACTIVE_TEST_KEY);
    // Flashcard mastery used to be one global key. Remove that legacy value
    // and the previous identity's scoped mirror before another account boots.
    window.localStorage.removeItem('rankvolt_flash_progress_v1');
    if (previousOwner) {
      const account = String(previousOwner).replace(/[^a-zA-Z0-9_-]/g, '_');
      window.localStorage.removeItem(`rankvolt_flash_progress_v1:${account}`);
    }
  } catch {
    localCleared = false;
  }
  const results = await Promise.all([
    offlineCache.clearActiveTest(expectedGeneration, isCurrent).catch(() => false),
    offlineCache.clearMistakeVault(expectedGeneration, isCurrent).catch(() => false),
  ]);
  return valid() && localCleared && results.every((result) => result !== false);
}


// ================================================================
// CUSTOM SVG EMBLEM, GOOGLE ICON, ACCURACY RING & CONFETTI BURST
// ================================================================

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const RK_SPRINGS = {
  tap: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};


const RANK_JOURNEY_TIERS = RANKVOLT_LEVEL_TIERS.map((tier) => ({
  level: tier.level,
  name: tier.name,
  short: tier.level === 5 ? 'AIR' : tier.name,
  xp: tier.minXp
}));

function computeRankConduitProgress(xp = 0, rankTier) {
  const tier = rankTier || getRankTier(xp);
  const curIdx = Math.max(0, Math.min(RANK_JOURNEY_TIERS.length - 1, (tier.level || 1) - 1));
  const nextTier = RANK_JOURNEY_TIERS[curIdx + 1] || null;
  const xpRemaining = nextTier ? Math.max(0, nextTier.xp - xp) : 0;
  const tierProgress = Math.min(100, Math.max(0, tier.progress || 0));
  const overallProgress = nextTier
    ? ((curIdx + tierProgress / 100) / (RANK_JOURNEY_TIERS.length - 1)) * 100
    : 100;
  return { tier, curIdx, nextTier, xpRemaining, tierProgress, overallProgress };
}

// THE PRODUCT SPINE: One Rising Line answering "Kitna upar gaya main?"
// Appears on Home (hero), Dock (dock), Scorecard (scorecard), and Profile (profile).
function RankConduit({
  xp = 0,
  rankTier,
  variant = 'hero',
  isDark = false,
  fromPct = null,
  toPct = null,
  earnedXp = 0,
  onDark = false
}) {
  const reduced = useReducedMotion();
  const { tier, curIdx, nextTier, xpRemaining, overallProgress } = computeRankConduitProgress(xp, rankTier);

  // Rising polyline waypoints across 5 tiers (bottom-left -> top-right)
  const nodes = [
    { x: 16, y: 38 },
    { x: 108, y: 31 },
    { x: 200, y: 24 },
    { x: 292, y: 17 },
    { x: 384, y: 10 }
  ];

  const getPointAtPct = (pct) => {
    const p = Math.max(0, Math.min(100, pct)) / 100;
    const segFloat = p * (nodes.length - 1);
    const segIdx = Math.min(nodes.length - 2, Math.floor(segFloat));
    const localT = segFloat - segIdx;
    const a = nodes[segIdx];
    const b = nodes[segIdx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT
    };
  };

  if (variant === 'dock') {
    const scaleVal = Math.max(0.08, Math.min(1, overallProgress / 100));
    return (
      <div className="w-full px-6 pt-0 pointer-events-none" aria-hidden="true">
        <div className="relative h-[3px] w-full rounded-full overflow-hidden bg-[var(--rk-border)]">
          <m.div
            className="h-full w-full origin-left rounded-full"
            style={{ backgroundColor: 'var(--rk-gold)' }}
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: scaleVal }}
            transition={RK_SPRINGS.reward}
          />
        </div>
      </div>
    );
  }

  const targetPct = variant === 'scorecard' && typeof toPct === 'number' ? toPct : overallProgress;
  const startPct = variant === 'scorecard' && typeof fromPct === 'number' ? fromPct : Math.max(0, targetPct - 12);
  const fullPath = `M ${nodes.map((n) => `${n.x} ${n.y}`).join(' L ')}`;
  const activePt = getPointAtPct(targetPct);
  const trackStroke = onDark
    ? 'rgba(255,255,255,0.16)'
    : isDark
      ? 'rgba(245,240,230,0.13)'
      : 'rgba(20,18,38,0.12)';
  const goldStroke = isDark || onDark ? '#DFB96E' : '#B8862D';

  const compact = variant === 'hero' || variant === 'scorecard';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: goldStroke }}
          />
          <span className={`rk-caption font-semibold truncate ${onDark ? 'text-white/90' : 'text-[var(--rk-ink)]'}`}>
            {variant === 'scorecard'
              ? (earnedXp > 0 ? `+${earnedXp} XP climbed` : 'Rank Journey')
              : nextTier
                ? `Lv ${tier.level} ${tier.name} · ${xpRemaining.toLocaleString()} XP to ${nextTier.name}`
                : `Lv 5 ${tier.name} · Peak Tier`}
          </span>
        </div>
        <span
          className="font-mono-num rk-caption font-bold shrink-0"
          style={{ color: goldStroke }}
        >
          {variant === 'scorecard' ? `${Math.round(targetPct)}%` : `${xp.toLocaleString()} XP`}
        </span>
      </div>

      {/* Rising SVG Conduit Line */}
      <div className="relative">
        <svg
          viewBox="0 0 400 48"
          className={compact ? 'w-full h-11 overflow-visible' : 'w-full h-14 overflow-visible'}
          role="img"
          aria-label={`Rank Journey progress ${Math.round(targetPct)} percent`}
        >
          {/* Baseline rising track */}
          <path
            d={fullPath}
            fill="none"
            stroke={trackStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Achieved gold rising conduit */}
          <m.path
            d={fullPath}
            fill="none"
            stroke={goldStroke}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? { pathLength: targetPct / 100 } : { pathLength: startPct / 100 }}
            animate={{ pathLength: Math.max(0.02, targetPct / 100) }}
            transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 5 Tier Waypoint Nodes */}
          {RANK_JOURNEY_TIERS.map((t, idx) => {
            const pt = nodes[idx];
            const nodePct = (idx / (RANK_JOURNEY_TIERS.length - 1)) * 100;
            const reached = variant === 'scorecard' ? targetPct >= nodePct - 0.5 : idx <= curIdx;
            const isCurrent = variant !== 'scorecard' && idx === curIdx;
            return (
              <g key={t.level}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isCurrent ? 5.5 : 3.5}
                  fill={reached ? goldStroke : (onDark ? '#151329' : 'var(--rk-surface-1)')}
                  stroke={reached ? goldStroke : trackStroke}
                  strokeWidth={isCurrent ? 2.5 : 1.8}
                />
              </g>
            );
          })}

          {/* Leading Active Position Marker */}
          <m.g
            initial={reduced ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={RK_SPRINGS.reward}
            style={{ transformOrigin: `${activePt.x}px ${activePt.y}px` }}
          >
            <circle cx={activePt.x} cy={activePt.y} r="7.5" fill={goldStroke} fillOpacity="0.22" />
            <circle cx={activePt.x} cy={activePt.y} r="4" fill={goldStroke} />
          </m.g>
        </svg>

        {/* Tier Labels */}
        <div className="grid grid-cols-5 mt-0.5">
          {RANK_JOURNEY_TIERS.map((t, idx) => {
            const isCurrent = variant !== 'scorecard' && idx === curIdx;
            const passed = variant !== 'scorecard' && idx < curIdx;
            return (
              <div
                key={t.level}
                className={`flex flex-col ${idx === 0 ? 'items-start' : idx === 4 ? 'items-end' : 'items-center'}`}
              >
                <span
                  className={`text-[var(--rk-type-xs)] font-semibold leading-tight ${
                    isCurrent
                      ? 'font-bold'
                      : passed
                        ? (onDark ? 'text-white/80' : 'text-[var(--rk-ink-2)]')
                        : (onDark ? 'text-white/45' : 'text-[var(--rk-muted)]')
                  }`}
                  style={isCurrent ? { color: goldStroke } : undefined}
                >
                  {t.short}
                </span>
                {variant === 'profile' && (
                  <span className={`font-mono-num text-[var(--rk-type-xs)] ${onDark ? 'text-white/45' : 'text-[var(--rk-muted)]'}`}>
                    {t.xp >= 1000 ? `${t.xp / 1000}k` : t.xp}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}



function ConfettiBurst({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: `${(i * 3.7) % 100}%`,
    delay: `${(i % 7) * 0.08}s`,
    color: ['#38BDF8', '#2563EB', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'][i % 6]
  }));
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{ left: p.left, animationDelay: p.delay, backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}

// ================================================================
// MAIN APPLICATION
// ================================================================
const NAV_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'practice', label: 'Practice', icon: BookOpen },
  { id: 'revise', label: 'Revise', icon: Layers },
  { id: 'insights', label: 'Stats', icon: BarChart3 }
];

export default function App() {
  const browserEnv = useMemo(() => getBrowserEnv(), []);
  const [appState, setAppState] = useState(() => {
    const saved = dbService.loadLocal();
    const baseState = saved && typeof saved === 'object'
      ? (() => {
          const todayKey = getLocalDateKey();
          const goalsFresh = saved.dailyGoalsDate === todayKey && Array.isArray(saved.dailyGoals) && saved.dailyGoals.length > 0
            ? saved.dailyGoals
            : getFreshDailyGoals();
          // Only a real Google identity may resume from disk — guest/demo users are gone.
          const persistedUser = saved.user && !saved.user.isGuest && !saved.user.isDemo ? saved.user : null;
          return { ...createDefaultState(), ...saved, user: persistedUser, dailyGoals: goalsFresh, dailyGoalsDate: todayKey };
        })()
      : { ...createDefaultState(), user: null };
      // Phase 1 (5-exam lock): legacy target slugs (ssc-cgl, neet-ug, …) force a fresh pick.
      if (!EXAM_IDS.includes(baseState.targetExamId)) {
        baseState.targetExamId = null;
        baseState.hasSelectedExam = false;
      }
      baseState.exams = INITIAL_EXAMS;

    // Only catalog metadata is safe for the pre-auth first paint. Note bodies
    // and question payloads must wait for an authenticated, access-scoped read.
    // Unscoped catalog/manifest caches are deliberately not hydrated here.
    baseState.notes = [];
    baseState.tests = (Array.isArray(baseState.tests) ? baseState.tests : []).map(stripContentPayload);
    return baseState;
  });

  // Firebase Auth & Cloud Firestore Live Status.
  // The HTML shell owns the only startup splash; React is guest-first and paints
  // the app immediately instead of mounting a second splash over it.
  const [authChecking, setAuthChecking] = useState(true);
  // Does Supabase already have a persisted session for this browser? Read
  // once, synchronously, before auth settles. saveLocal() never stores the
  // user, so appState.user starts null on every cold start — without this
  // hint a signed-in student would paint Login for ~1s until Supabase
  // resolved, then swap to the dashboard. Supabase removes its storage key
  // on sign-out, so the hint can never outlive the real session.
  const [hasSessionHint] = useState(() => hasPersistedSessionHint());
  // BOOTED_FROM_OAUTH was captured before Supabase consumed the callback
  // params; the URL check alone goes false the moment we strip them, which
  // could re-open a one-frame login window before onAuthChange lands.
  const [bootedFromOAuth] = useState(() => BOOTED_FROM_OAUTH);
  const [initialBootDone, setInitialBootDone] = useState(true);
  const initialAuthResolvedRef = useRef(false);
  const authUidRef = useRef(null);
  const bootTimeoutRef = useRef(null);
  const catalogHydratedRef = useRef(false);
  const catalogRequestRef = useRef(0);
  const catalogAccessRef = useRef({ allowPaid: false });
  const catalogScopeRef = useRef(null);
  const catalogCleanupBlockRef = useRef(false);
  // Unlike the UID, this generation changes on every real identity transition.
  // Token refreshes for the same account deliberately leave it untouched.
  const authGenerationRef = useRef(0);
  const cleanupGenerationRef = useRef(0);
  const cleanupPromiseRef = useRef(null);
  const [catalogAuthRevision, setCatalogAuthRevision] = useState(0);
  const finishInitialBoot = useCallback(() => {
    setInitialBootDone(true);
    setAuthChecking(false);
  }, []);

  const invalidateAuthSession = useCallback((nextUid) => {
    authUidRef.current = nextUid;
    authGenerationRef.current += 1;
    cleanupGenerationRef.current += 1;
    catalogRequestRef.current += 1;
    catalogScopeRef.current = null;
    catalogAccessRef.current.allowPaid = false;
    catalogCleanupBlockRef.current = true;
    invalidateCacheWrites();
    setCatalogAuthRevision((revision) => revision + 1);
    return authGenerationRef.current;
  }, []);

  const isAuthWorkCurrent = useCallback((uid, generation) => (
    authUidRef.current === uid
    && authGenerationRef.current === generation
    && !catalogCleanupBlockRef.current
  ), []);

  const clearAccountCaches = useCallback(() => {
    const authGeneration = authGenerationRef.current;
    const uid = authUidRef.current;
    const existing = cleanupPromiseRef.current;
    if (existing && existing.authGeneration === authGeneration && existing.uid === uid) {
      return existing.promise;
    }

    const cleanupGeneration = ++cleanupGenerationRef.current;
    catalogRequestRef.current += 1;
    catalogScopeRef.current = null;
    catalogAccessRef.current.allowPaid = false;
    catalogCleanupBlockRef.current = true;
    invalidateCacheWrites();
    const cacheGeneration = getCacheWriteGeneration();
    const isStale = () => cleanupGenerationRef.current !== cleanupGeneration
      || authGenerationRef.current !== authGeneration
      || authUidRef.current !== uid;

    const promise = (async () => {
      let legacyCleared = false;
      try {
        legacyCleared = await clearLegacyAccountStorage(cacheGeneration, () => !isStale());
      } catch {
        legacyCleared = false;
      }
      let cacheResult = false;
      try {
        cacheResult = await dbService.clearOfflineCache(() => !isStale());
      } catch {
        cacheResult = false;
      }
      // An older cleanup must never unblock or alter a newer identity's state.
      if (isStale()) return false;
      const cleared = legacyCleared && cacheResult !== false;
      // A failed deletion stays blocked; a later auth callback can retry it.
      catalogCleanupBlockRef.current = !cleared;
      return cleared;
    })();
    cleanupPromiseRef.current = { authGeneration, uid, promise };
    promise.finally(() => {
      if (cleanupPromiseRef.current?.promise === promise) cleanupPromiseRef.current = null;
    }).catch(() => {});
    return promise;
  }, []);

  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleSignInError, setGoogleSignInError] = useState('');
  const [cloudStatus, setCloudStatus] = useState('checking'); // 'checking' | 'live' | 'fallback'
  const [profileReadyUid, setProfileReadyUid] = useState(null);
  const [profileLoadError, setProfileLoadError] = useState(false);
  // Server-truth Creator Partner access. A saved partner row is enough — the
  // cached profile role (or a failed profile hydration) can never hide the
  // Partner Studio again. `get_my_partner_status` also self-heals the role.
  const [partnerAccess, setPartnerAccess] = useState(null);
  const partnerGateRef = useRef(false); // one-shot /partner denial probe
  const [legalModal, setLegalModal] = useState(null); // null | 'privacy' | 'terms'
  const installPromptRef = useRef(null);
  const [installPromptReady, setInstallPromptReady] = useState(false);
  const [isInstalledPwa, setIsInstalledPwa] = useState(() => browserEnv.isStandalone);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const installSheetShownRef = useRef(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    try {
      // Keep this separate from the floating sheet's snooze. Dismissing the
      // automatic sheet must not remove the persistent Home install option.
      return Number(window.localStorage.getItem('rankvolt_install_banner_dismissed_until_v1') || 0) > Date.now();
    } catch {
      return false;
    }
  });
  const [showIosInstallModal, setShowIosInstallModal] = useState(false);
  const isIosDevice = browserEnv.isIos;
  const [unfinishedTest, setUnfinishedTest] = useState(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_TEST_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      // An expired timed draft is still recoverable: resuming it lets the
      // engine submit the preserved answers instead of silently losing them.
      if (parsed && parsed.testId) return parsed;
      return null;
    } catch { return null; }
  });

  // Navigation & Drawer State
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'practice' | 'revise' | 'insights' (exams remains a direct catalog route)
  const [reviseSegment, setReviseSegment] = useState('mistakes'); // 'mistakes' | 'flashcards' | 'saved'
  const [specialView, setSpecialView] = useState(null); // null | 'custom-test' | 'blitz' | 'leaderboard' | 'pass' | 'refer' | 'partner'
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [previewAsFreeStudent, setPreviewAsFreeStudent] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(() => isSoundMuted());
  const [quickLaunchOpen, setQuickLaunchOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [examInnerTab, setExamInnerTab] = useState('mock');
  const [examInitialFolder, setExamInitialFolder] = useState(null);
  const [workspaceJump, setWorkspaceJump] = useState(null); // {examId, subject, nonce} — Scorecard radar deep-link

  const [activeNoteId, setActiveNoteId] = useState(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [cloudLeaderboard, setCloudLeaderboard] = useState([]);
  const [globalAnnouncement, setGlobalAnnouncement] = useState(null);
  // A fresh service worker took over while this page is still open (typical for
  // the installed PWA): offer an instant refresh instead of silently serving
  // yesterday's bundle.
  const [updateReady, setUpdateReady] = useState(false);
  useEffect(() => {
    const onUpdate = () => setUpdateReady(true);
    window.addEventListener('rankvolt:update-ready', onUpdate);
    return () => window.removeEventListener('rankvolt:update-ready', onUpdate);
  }, []);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState(null);

  // Active Test / Practice Engine State
  const [activeSession, setActiveSession] = useState(null);
  const [scorecardAttempt, setScorecardAttempt] = useState(null);
  const [lastCompletedTest, setLastCompletedTest] = useState(null);
  const [passSettings, setPassSettings] = useState({ mode: 'manual_upi', price3m: 99, price1y: 249, upiId: '', razorpayKeyId: '' });
  const [mySubscription, setMySubscription] = useState(null);
  // Subscribe the cached subscription to its owner as well as its value. A
  // different uid must never inherit the previous account's Pass for even one
  // render while the new subscription request is in flight.
  const [mySubscriptionOwnerUid, setMySubscriptionOwnerUid] = useState(null);
  const [paywallTest, setPaywallTest] = useState(null); // locked test awaiting Pass (Phase 4)
  const [passActivation, setPassActivation] = useState(null); // Razorpay success → confirmation card
  const [passReady, setPassReady] = useState(false); // settings+subscription settled (Phase 5)

  useEffect(() => {
    let alive = true;
    const uid = appState.user?.uid || null;
    // The derived subscription is owner-scoped below, so this reset is also
    // safe during the render immediately following an account change.
    setMySubscription(null);
    setMySubscriptionOwnerUid(null);
    setPassReady(false);
    Promise.allSettled([
      getPassSettings().then(({ settings }) => { if (alive) setPassSettings(settings); }),
      uid ? fetchMySubscription(uid).then((sub) => {
        if (!alive) return;
        setMySubscription(sub);
        setMySubscriptionOwnerUid(uid);
      }) : Promise.resolve(),
    ]).then(() => { if (alive) setPassReady(true); });
    return () => { alive = false; };
  }, [appState.user?.uid]);
  const effectiveSubscription = useMemo(() => {
    const uid = appState.user?.uid || null;
    const ownedSubscription = uid && mySubscriptionOwnerUid === uid ? mySubscription : null;
    return mergeEffectiveSubscription(ownedSubscription, appState.user?.proExpiresAt);
  }, [mySubscription, mySubscriptionOwnerUid, appState.user?.uid, appState.user?.proExpiresAt]);

  // A draft from another exam must not surface on this dashboard: the student
  // would resume ICG content while the header says AFCAT (and its +4/-1
  // marking). The draft is kept, not deleted — switching back re-offers it.
  const resumeCandidate = useMemo(() => {
    if (!unfinishedTest) return null;
    const testId = String(unfinishedTest.testId || '');
    if (/^(custom-|weak-drill-|mistakes-practice)/.test(testId)) return unfinishedTest;
    const test = (appState.tests || []).find((t) => String(t.id) === testId);
    const paperExamId = String(test?.examId || test?.exam_id || unfinishedTest.examId || '').trim().toLowerCase();
    const targetExamId = String(appState.targetExamId || '').trim().toLowerCase();
    if (paperExamId && targetExamId && paperExamId !== targetExamId) return null;
    return unfinishedTest;
  }, [unfinishedTest, appState.tests, appState.targetExamId]);

  const initialRoute = useMemo(() => {
    if (typeof window === 'undefined') return { name: 'home' };
    return parseRankvoltRoute(window.location.pathname, window.location.search);
  }, []);
  const initialRouteRef = useRef(initialRoute);
  // Public legal pages (/privacy-policy etc.) render instantly, login-free —
  // payment gateways/app stores/students must open them without an account.
  const legalRouteDoc = initialRoute?.name === 'legal' ? (initialRoute.doc || 'privacy') : null;
  const publicInfoPage = initialRoute?.name === 'public' ? (initialRoute.page || 'pricing') : null;
  const routeHydratedRef = useRef(false);
  const pendingDeepRouteRef = useRef(null);

  // Modals, Confetti & Toasts
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  // Phase 2 Global Attribution Engine: capture ?ref=CODE on arrival, persist
  // 30-day TTL in localStorage, clean URL without disturbing OAuth tokens, and
  // fire session-deduped partner click tracking.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('vote')) return;
    captureReferralAttributionFromUrl();
  }, []);

  // Post-auth silent referral binding: links stored ?ref=CODE once per user.
  // Grants +3 Days Free Pro Trial for student referrals or locks partner code.
  const referralBindAttemptedUidRef = useRef(null);
  useEffect(() => {
    const uid = appState.user?.uid;
    if (!uid || profileReadyUid !== uid) return;
    if (appState.user?.referredByCode) {
      clearStoredReferral();
      return;
    }
    const stored = readStoredReferral();
    if (!stored?.code) return;
    if (referralBindAttemptedUidRef.current === `${uid}:${stored.code}`) return;
    referralBindAttemptedUidRef.current = `${uid}:${stored.code}`;

    let alive = true;
    void bindReferralOnSignup(stored.code).then(async (res) => {
      if (!alive || !res) return;
      if (res.bound === true && res.type === 'student') {
        clearStoredReferral();
        setAppState((prev) => ({
          ...prev,
          user: prev.user
            ? {
                ...prev.user,
                referredByCode: res.code || stored.code,
                proExpiresAt: res.pro_expires_at || prev.user.proExpiresAt,
              }
            : prev.user,
        }));
        showToast('Referral unlocked! 3-Day Free Pro Trial added to your account.', 'success');
      } else if (res.bound === true && res.type === 'partner') {
        clearStoredReferral();
        setAppState((prev) => ({
          ...prev,
          user: prev.user
            ? { ...prev.user, referredByCode: res.code || stored.code }
            : prev.user,
        }));
      } else if (['already_bound', 'self_referral', 'not_found', 'invalid_code'].includes(res.reason)) {
        clearStoredReferral();
      }
    });
    return () => { alive = false; };
  }, [appState.user?.uid, appState.user?.referredByCode, profileReadyUid, showToast]);

  // Creator Partner access (server truth). Runs on every identity change, when
  // the profile finishes hydrating, and when the tab becomes visible again, so
  // an owner's promotion shows up without a re-login. A partners row wins even
  // if profiles.role is still stale.
  const refreshPartnerAccess = useCallback(async () => {
    if (!appState.user?.uid) {
      setPartnerAccess(null);
      return null;
    }
    const res = await fetchMyPartnerStatus();
    if (res.ok && res.status) setPartnerAccess(res.status);
    return res;
  }, [appState.user?.uid]);

  useEffect(() => {
    const uid = appState.user?.uid;
    if (!uid) {
      setPartnerAccess(null);
      return undefined;
    }
    let alive = true;
    const load = async () => {
      const res = await fetchMyPartnerStatus();
      if (!alive || !res.ok || !res.status) return;
      setPartnerAccess(res.status);
      // Keep the rest of the app (SEO, referral copy, future gates) in sync
      // with the server: the owner keeps the admin role, partners get partner.
      if (res.status.is_partner === true && res.status.role !== 'admin') {
        setAppState((prev) => (
          prev.user && prev.user.uid === uid && prev.user.role !== 'partner'
            ? { ...prev, user: { ...prev.user, role: 'partner' } }
            : prev
        ));
      }
    };
    void load();
    const onVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') void load();
    };
    window.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      alive = false;
      window.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [appState.user?.uid, profileReadyUid]);

  // Dynamic route SEO: per-view document.title + noindex on Owner Admin Studio & Partner Studio.
  useEffect(() => {
    const activeExamObj = selectedExamId
      ? appState.exams.find((e) => e.id === selectedExamId)
      : null;
    applyDocumentSeo(
      resolveRouteSeo({
        legalDoc: legalRouteDoc,
        publicPage: publicInfoPage,
        loggedIn: Boolean(appState.user),
        isAdminMode,
        specialView,
        activeTab,
        selectedExamName: activeExamObj?.name || '',
      })
    );
  }, [appState.user, appState.exams, isAdminMode, specialView, activeTab, selectedExamId, legalRouteDoc, publicInfoPage]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const referrerUid = params.get('ref');
    const voteExamId = params.get('vote');
    if (!referrerUid || !voteExamId) return;
    try {
      window.localStorage.setItem('rankvolt_exam_referral_v1', JSON.stringify({
        referrerUid,
        examId: voteExamId,
        visitedAt: new Date().toISOString()
      }));
    } catch {
      // Referral tracking is best-effort and must never block boot.
    }
  }, []);


  const triggerConfetti = useCallback(() => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2600);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep rapid UI interactions buttery: persist the small local progress snapshot
  // after a short quiet window instead of synchronously writing on every state tick.
  useEffect(() => {
    // A debounced write from the previous identity must not recreate the
    // local-progress snapshot after account cleanup has removed it.
    if (catalogCleanupBlockRef.current) return undefined;
    const generation = authGenerationRef.current;
    const uid = authUidRef.current;
    const timer = window.setTimeout(() => {
      if (authGenerationRef.current === generation && authUidRef.current === uid
        && !catalogCleanupBlockRef.current) {
        dbService.saveLocal(appState);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [appState]);

  // Keep the HTML shell, native browser chrome, and React root on the same
  // theme. preboot.js does this before first paint; this effect keeps it in
  // sync after a toggle without waiting for the debounced state save.
  useEffect(() => {
    const theme = appState.theme === 'dark' ? 'dark' : 'light';
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('rk-pre-light', theme === 'light');
    root.style.colorScheme = theme;
    const syncThemeColor = () => {
      const lightCanvas = window.getComputedStyle(root)
        .getPropertyValue('--rv-boot-canvas').trim() || '#F4F6FA';
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        'content',
        theme === 'light' ? lightCanvas : '#090E1A'
      );
    };
    syncThemeColor();
    window.addEventListener('resize', syncThemeColor);
    return () => window.removeEventListener('resize', syncThemeColor);
  }, [appState.theme]);

  // Show 0 once a day has been missed (the stored count only changes on submit).
  useEffect(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (appState.streakDays > 0 && !isStreakAlive(appState.lastActiveDate, getLocalDateKey(), getLocalDateKey(yesterday))) {
      setAppState((prev) => ({ ...prev, streakDays: 0 }));
    }
  }, [appState.streakDays, appState.lastActiveDate]);

  useEffect(() => {
    const generation = authGenerationRef.current;
    const uid = authUidRef.current;
    const cacheGeneration = getCacheWriteGeneration();
    if (catalogCleanupBlockRef.current || authGenerationRef.current !== generation
      || authUidRef.current !== uid) return;
    void offlineCache.saveMistakeVault(appState.mistakes || [], cacheGeneration);
  }, [appState.mistakes, appState.user?.uid, catalogAuthRevision]);

  useEffect(() => {
    if (unfinishedTest || catalogCleanupBlockRef.current || !appState.user?.uid) return undefined;
    const generation = authGenerationRef.current;
    const uid = appState.user.uid;
    const cacheGeneration = getCacheWriteGeneration();
    const isCurrentRead = () => !catalogCleanupBlockRef.current
      && authGenerationRef.current === generation
      && authUidRef.current === uid
      && getCacheWriteGeneration() === cacheGeneration;
    let mounted = true;
    offlineCache.getActiveTest(cacheGeneration, isCurrentRead).then((snapshot) => {
      if (!mounted || !isCurrentRead() || !snapshot?.testId) return;
      // Keep expired drafts too; TestEngine handles their deadline on resume.
      setUnfinishedTest(snapshot);
    });
    return () => { mounted = false; };
  }, [unfinishedTest, appState.user?.uid, catalogAuthRevision]);

  // Catalog manifests are written only with an explicit access scope. Do not
  // hydrate an unscoped manifest during boot: it may contain another tier's or
  // account's note bodies. refreshCloudCatalog performs the safe scoped read.

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onBeforeInstall = (event) => {
      // Android WebViews expose a partial install API that cannot complete the prompt.
      if (browserEnv.isInAppBrowser) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      installPromptRef.current = event;
      window.__rankvoltInstallPrompt = event;
      setInstallPromptReady(true);
    };
    const onAppInstalled = () => {
      installPromptRef.current = null;
      window.__rankvoltInstallPrompt = null;
      setInstallPromptReady(false);
      setInstallSheetOpen(false);
      setIsInstalledPwa(true);
      showToast('RankVolt installed on your device!', 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    // main.jsx captures the very first beforeinstallprompt before React loads;
    // adopt that stashed prompt now so Install buttons can prompt() in 1 tap.
    if (typeof window !== 'undefined' && window.__rankvoltInstallPrompt) {
      installPromptRef.current = window.__rankvoltInstallPrompt;
      setInstallPromptReady(true);
    }
    const onStashedPrompt = () => {
      installPromptRef.current = window.__rankvoltInstallPrompt || installPromptRef.current;
      if (installPromptRef.current) setInstallPromptReady(true);
    };
    window.addEventListener('rankvolt:installprompt', onStashedPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('rankvolt:installprompt', onStashedPrompt);
    };
  }, [browserEnv.isInAppBrowser, showToast]);

  const canShowInstallSheet = !isInstalledPwa && !browserEnv.isInAppBrowser;
  const isInstallDismissed = useCallback(() => {
    try {
      return Number(window.localStorage.getItem('rankvolt_install_dismissed_until_v1') || 0) > Date.now();
    } catch {
      return false;
    }
  }, []);

  const dismissInstallSheet = useCallback(() => {
    try {
      window.localStorage.setItem('rankvolt_install_dismissed_until_v1', String(Date.now() + 7 * 86400000));
    } catch {
      // Best effort — the in-memory guard still prevents repeat prompts this session.
    }
    installSheetShownRef.current = true;
    setInstallSheetOpen(false);
  }, []);

  const dismissHomeInstallBanner = useCallback(() => {
    const until = String(Date.now() + 7 * 86400000);
    try {
      window.localStorage.setItem('rankvolt_install_banner_dismissed_until_v1', until);
      // Also snooze the automatic sheet after an explicit Home dismissal.
      window.localStorage.setItem('rankvolt_install_dismissed_until_v1', until);
    } catch {
      // The in-memory state still dismisses the card for this session.
    }
    installSheetShownRef.current = true;
    setInstallBannerDismissed(true);
    setInstallSheetOpen(false);
  }, []);

  const requestInstallSheet = useCallback((force = false) => {
    if (!canShowInstallSheet || (!force && (isInstallDismissed() || installSheetShownRef.current))) return;
    installSheetShownRef.current = true;
    setInstallSheetOpen(true);
  }, [canShowInstallSheet, isInstallDismissed]);

  // Keep the existing first-login nudge. The Home card is hidden while this
  // floating sheet is open, so the student never sees two install CTAs at once.
  useEffect(() => {
    if (!appState.user || authChecking || !appState.hasSelectedExam) return undefined;
    if (!canShowInstallSheet || isInstallDismissed() || installSheetShownRef.current) return undefined;
    const timer = window.setTimeout(() => requestInstallSheet(), 750);
    return () => window.clearTimeout(timer);
  }, [appState.user, authChecking, appState.hasSelectedExam, canShowInstallSheet, isInstallDismissed, requestInstallSheet]);

  // ================================================================
  // Push notifications removed in v2 Phase 1 (owner decision D3) — re-add cleanly later.

  const handleInstallApp = async () => {
    if (browserEnv.isInAppBrowser) {
      showToast('Tap ⋮ → Open in Chrome to install RankVolt', 'info');
      return;
    }
    if (isIosDevice) {
      requestInstallSheet(true);
      return;
    }
    const promptEvent = installPromptRef.current
      || (typeof window !== 'undefined' ? window.__rankvoltInstallPrompt : null);
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      installPromptRef.current = null;
      window.__rankvoltInstallPrompt = null;
      setInstallPromptReady(false);
      if (choice?.outcome === 'accepted') {
        showToast('Installing RankVolt...', 'success');
      }
      return;
    }
    requestInstallSheet(true);
  };

  const isOwner = authService.isOwner(appState.user);
  // Partner Studio is invite-only: the server probe wins as soon as it answers
  // (active row + same login email). The cached role is only a first-paint
  // fallback while the probe is still unknown, never an override.
  const partnerGate = resolvePartnerAccess(partnerAccess, appState.user?.role);
  const isPartner = partnerGate.isPartner;
  const passState = subscriptionState(effectiveSubscription);
  const [passClockRevision, setPassClockRevision] = useState(0);
  const passEndsAt = effectiveSubscription?.ends_at || effectiveSubscription?.endsAt || appState.user?.proExpiresAt || null;

  // A subscription can expire while the tab remains open. Wake at the exact
  // boundary so locked content and its caches are revoked without a reload.
  useEffect(() => {
    const endMs = Date.parse(passEndsAt || '');
    if (!Number.isFinite(endMs) || endMs <= Date.now()) return undefined;
    const timer = window.setTimeout(
      () => setPassClockRevision((revision) => revision + 1),
      Math.min(endMs - Date.now() + 100, 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [passEndsAt, passClockRevision]);

  const hasPaidPass = !previewAsFreeStudent && passState.status === 'active';
  const isOwnerBypass = !previewAsFreeStudent && isOwner;
  // A legacy beta mode must never become a substitute for a real Pass when
  // reading protected question payloads or unlocking paid mock content.
  const hasPassForContent = hasPaidPass || isOwnerBypass;
  const hasActivePass = hasPassForContent;
  const catalogAccessKey = `${passReady ? 'ready' : 'pending'}:${hasPassForContent ? 'unlocked' : 'restricted'}:${passSettings.mode}`;
  const catalogUserId = appState.user?.uid || null;
  const subscriptionSettled = passReady && (
    mySubscriptionOwnerUid === catalogUserId || passSettings.mode === 'free_beta' || isOwnerBypass
  );
  const catalogScope = catalogUserId && subscriptionSettled
    ? `${catalogUserId}:${catalogAccessKey}`
    : null;
  catalogScopeRef.current = catalogCleanupBlockRef.current ? null : catalogScope;
  catalogAccessRef.current.allowPaid = !catalogCleanupBlockRef.current && hasPassForContent;
  // Live Supabase project with zero deployed content → clean empty states only.
  const catalogEmpty = Boolean(APP_CONFIG.SUPABASE_ENABLED) && (appState.tests?.length === 0);
  // Full-screen gate: while OAuth exchanges or a first-time user's profile
  // hydrates, show the RankVolt boot stage. Returning cached users with an
  // already-selected exam boot straight into the Dashboard while profile syncs
  // silently in the background (eliminates slow perceived screen loads).
  const hasCachedBootTarget = Boolean(appState.hasSelectedExam && appState.targetExamId);
  const oauthPending = typeof window !== 'undefined' && hasOAuthCallbackParams(window.location);
  const profileGate = Boolean(appState.user) && !hasCachedBootTarget && !profileLoadError && profileReadyUid !== appState.user.uid;
  // Smooth open (25 Dec audit): returning cached students go straight to their
  // dashboard and logged-out visitors see Login instantly — but only once we
  // actually know which case this is. The light snapshot never stores the
  // user, so `appState.user` is null on the first frame of EVERY cold start;
  // treating that as "logged out" painted the Google login screen for ~1s
  // until Supabase resolved the persisted session and swapped to the
  // dashboard (the reported login flash). When Supabase's own session key is
  // present (hasSessionHint) or an OAuth callback is in flight, hold the
  // splash until authChecking settles — the HTML boot surface and this React
  // splash are the identical design, so the wait is invisible. With no hint
  // the visitor is definitely signed out and Login still paints instantly.
  const identityLoading = (oauthPending || bootedFromOAuth || hasSessionHint)
    ? (authChecking || profileGate)
    : (Boolean(appState.user) ? profileGate : false);

  // Hand the screen over: index.html owns the only boot surface (#rk-boot) and
  // fades it out when this fires. We wait until the identity gate is resolved so
  // the user never sees splash → splash → login/Home. main.jsx has a 6s
  // fail-safe, so a missed signal can't trap anyone behind the splash.
  const bootHasUser = Boolean(appState.user);
  useEffect(() => {
    if (identityLoading || typeof window === 'undefined') return undefined;
    let cancelled = false;
    // Hold the boot surface until the default tab's chunk is parsed, capped so
    // a slow network can never delay the reveal. Two tasks of slack on top:
    // React commits, then the browser paints that frame, then we fade.
    const cap = new Promise((resolve) => { window.setTimeout(resolve, 1200); });
    // Guests never see the cockpit, so don't spend their bandwidth warming it.
    const homeReady = bootHasUser ? preloadHomeScreen() : Promise.resolve();
    Promise.race([homeReady, cap]).then(() => {
      if (cancelled) return;
      window.setTimeout(() => { if (!cancelled) signalAppReady(); }, 32);
    });
    return () => { cancelled = true; };
  }, [identityLoading, bootHasUser]);

  // Warm all high-traffic screen chunks right after boot so tab switches are instant.
  useEffect(() => {
    if (!identityLoading && appState.user) {
      prefetchCoreScreens();
    }
  }, [identityLoading, appState.user]);


  // Sync Catalog (tests, notes, exam_config, exam_votes) with 15-min localStorage cache
  const refreshCloudCatalog = useCallback(async (forceRefresh = false) => {
    const requestId = ++catalogRequestRef.current;
    const requestUid = authUidRef.current || null;
    const requestGeneration = authGenerationRef.current;
    const requestScope = catalogScopeRef.current;
    const requestAllowPaid = catalogAccessRef.current.allowPaid;
    const isCurrentRequest = () => requestId === catalogRequestRef.current
      && requestUid === (authUidRef.current || null)
      && requestGeneration === authGenerationRef.current
      && requestScope === catalogScopeRef.current
      && !catalogCleanupBlockRef.current;
    // Catalog reads are scoped to a settled identity/access state. In
    // particular, never use an unscoped response as a paid-content fallback.
    if (!requestUid || !requestScope || catalogCleanupBlockRef.current) return null;
    let res;
    try {
      res = await dbService.fetchCatalog({ forceRefresh, cacheScope: requestScope, isCurrent: isCurrentRequest });
    } catch {
      if (isCurrentRequest()) setCloudStatus('fallback');
      return null;
    }
    // Ignore a response from a previous account, request, access scope, or a
    // cleanup that is still in progress. Otherwise a slow response can
    // repopulate notes after sign-out/account switch or a Pass expiry.
    if (!res || !isCurrentRequest()) return res;
    if (!res.cloudLive) {
      setCloudStatus('fallback');
      return;
    }
    setCloudStatus('live');
    if (Array.isArray(res.tests)) catalogHydratedRef.current = true;
    setAppState((prev) => {
      if (!isCurrentRequest()) return prev;
      // An empty database is a valid answer: accept [] so empty stays empty
      // (null/undefined keeps the previous local list).
      const nextTests = Array.isArray(res.tests) ? res.tests.map(stripContentPayload) : prev.tests;
      const nextNotes = Array.isArray(res.notes)
        ? filterNotesForCatalog(res.notes, requestAllowPaid)
        : prev.notes;
      const nextExams = prev.exams.map((ex) => {
        const cfg = res.examConfig?.[ex.id];
        return cfg?.status ? { ...ex, status: cfg.status } : ex;
      });
      return { ...prev, tests: nextTests, notes: nextNotes, exams: nextExams };
    });
    if (!isCurrentRequest()) return;
    if (res.globalSettings && 'announcement' in res.globalSettings) {
      setGlobalAnnouncement(res.globalSettings.announcement || null);
    }
  }, []);

  // Load only after React has rendered the settled account/access scope. The
  // auth revision covers reauthentication even when the scope string is
  // unchanged; scope changes cover Pass activation, expiry, beta mode, and
  // Owner free-student preview without re-running auth.
  useEffect(() => {
    if (
      !catalogScope
      || !catalogUserId
      || authUidRef.current !== catalogUserId
      || catalogCleanupBlockRef.current
    ) return;
    void refreshCloudCatalog(false);
  }, [catalogScope, catalogUserId, catalogAuthRevision, refreshCloudCatalog]);

  // Razorpay verify success → crisp activation card (status + plan + exact
  // validity), never a fleeting toast. Refreshes the subscription right after.
  const finishPassActivation = useCallback((result, planId) => {
    if (!result?.ok) return;
    const resolvedPlan = result.planId || planId || 'pass_3m';
    setPassActivation({
      planId: resolvedPlan,
      endsAt: result.proExpiresAt || estimatedPassEnd(resolvedPlan),
      paymentId: result.paymentId || '',
    });
    setPaywallTest(null);
    triggerConfetti();
    const uid = appState.user?.uid || null;
    const generation = authGenerationRef.current;
    void fetchMySubscription(uid).then((subscription) => {
      if (!uid || authUidRef.current !== uid || authGenerationRef.current !== generation) return;
      setMySubscription(subscription);
      setMySubscriptionOwnerUid(uid);
    }).catch(() => {});
  }, [appState.user?.uid, triggerConfetti]);


  // Phase 5: in gated modes (manual_upi/razorpay) without an active Pass,
  // purge cached PRO payloads/notes from IndexedDB (cached during beta) so
  // offline access cannot bypass the server-side RLS gate. Refetch of free
  // content afterwards is automatic and cheap.
  useEffect(() => {
    // Account cleanup also invalidates cache writes. Let that cleanup finish
    // before starting the Pass purge; otherwise it can cancel its own deletes
    // and leave catalogCleanupBlockRef set forever. The auth revision reruns
    // this effect after a successful cleanup.
    if (
      !passReady
      || !appState.user?.uid
      || hasPassForContent
      || catalogCleanupBlockRef.current
    ) return undefined;
    // Fail closed before awaiting IndexedDB: paid note/question bodies must not
    // remain renderable while the asynchronous purge is in progress.
    invalidateCacheWrites();
    const purgeGeneration = getCacheWriteGeneration();
    const purgeAuthGeneration = authGenerationRef.current;
    const purgeUid = appState.user.uid;
    const isCurrentPurge = () => purgeGeneration === getCacheWriteGeneration()
      && purgeAuthGeneration === authGenerationRef.current
      && purgeUid === (authUidRef.current || null);
    dbService.clearCatalogCache();
    setAppState((prev) => ({
      ...prev,
      notes: [],
      tests: (Array.isArray(prev.tests) ? prev.tests : []).map(stripContentPayload),
    }));
    (async () => {
      try {
        const keys = await idbKeys();
        if (!isCurrentPurge()) return;
        const doomed = keys.filter((k) => (
          k.startsWith(TEST_PAYLOAD_PREFIX)
          || k.startsWith('flashcard_decks_')
          || k === NOTES_CACHE_KEY
          || k.startsWith(`${NOTES_CACHE_KEY}:`)
          || k === CATALOG_MANIFEST_KEY
          || k.startsWith(`${CATALOG_MANIFEST_KEY}:`)
        ));
        // Wait for every delete before revalidating the catalog. A rejected
        // delete must not let a new manifest be removed by a pending older delete.
        await Promise.allSettled(doomed.map((k) => idbDel(k, purgeGeneration, isCurrentPurge)));
      } catch {
        // Cache purge is best-effort; server RLS remains the hard gate.
      } finally {
        // The scoped catalog request started before this purge was invalidated.
        // Always revalidate metadata after the purge attempt, even when IndexedDB
        // enumeration or deletion fails.
        if (isCurrentPurge()) {
          try {
            await refreshCloudCatalog(true);
          } catch {
            // refreshCloudCatalog handles request errors; keep cleanup best-effort.
          }
        }
      }
    })();
    return undefined;
  }, [passReady, hasPassForContent, passState.status, passSettings.mode, appState.user?.uid, refreshCloudCatalog, catalogAuthRevision]);

  // Await Supabase callback processing before resolving the first auth state.
  // Profile/catalog reads remain background work after the shell is visible.
  useEffect(() => {
    let mounted = true;
    const oauthError = getOAuthCallbackError(window.location);
    const isOAuthCallback = hasOAuthCallbackParams(window.location);
    if (oauthError) setGoogleSignInError(formatOAuthCallbackError(oauthError));

    const resolveInitialAuth = () => {
      if (initialAuthResolvedRef.current) return;
      initialAuthResolvedRef.current = true;
      if (bootTimeoutRef.current) {
        window.clearTimeout(bootTimeoutRef.current);
        bootTimeoutRef.current = null;
      }
    };

    const finishOAuthCallback = (result) => {
      if (!mounted) return;
      const authError = result?.error;
      if (authError) {
        setGoogleSignInError(formatOAuthCallbackError({ error_code: authError.code || authError.name, message: authError.message }));
      } else if (isOAuthCallback && !result?.session && !oauthError) {
        setGoogleSignInError('Google sign-in returned without an active session. Please retry in the same browser window.');
      } else if (result?.session && !oauthError) {
        setGoogleSignInError('');
      }
      if (isOAuthCallback) {
        // Supabase initialization has finished URL processing (success or error).
        // Only now may the app remove callback parameters from browser history.
        try {
          window.history.replaceState(window.history.state, '', stripOAuthCallbackParams(window.location));
        } catch { /* history may be unavailable in embedded browsers */ }
      }
      resolveInitialAuth();
      // Supabase initialization settled with NO session: this visitor is
      // logged out, so the initial auth check is finished. Settle it here
      // instead of depending solely on the sign-out auth callback (whose
      // 1.5s timer resolveInitialAuth() just cleared — without this, a
      // missed/raced callback could leave authChecking true forever
      // behind the session-hint splash gate). With a session we
      // deliberately do NOT settle here: onAuthChange runs account
      // cleanup first, then calls finishInitialBoot().
      if (!result?.session) finishInitialBoot();
      if (result?.session?.user && !authError && !oauthError) {
        // Session initialization has completed, and the helper independently
        // verifies that Supabase persisted this exact token before navigating.
        repairPostLoginViewport(result.session, BOOTED_FROM_OAUTH);
      }
    };

    const authInitialization = authService.initializeAuth();
    authInitialization.then(finishOAuthCallback, (error) => finishOAuthCallback({ error }));
    bootTimeoutRef.current = window.setTimeout(() => {
      if (!mounted || initialAuthResolvedRef.current) return;
      if (isOAuthCallback || hasSessionHint) {
        // A session plausibly exists — an OAuth callback (?code= /
        // #access_token=) is being exchanged, or Supabase still holds a
        // persisted session that has not resolved yet (slow token refresh
        // on a weak connection). Keep the full-screen RankVolt loader up
        // and wait for onAuthChange instead of flashing the Login screen
        // at a signed-in student. Safety valve so a hung refresh can
        // never trap anyone on the splash forever.
        bootTimeoutRef.current = window.setTimeout(() => {
          if (!mounted || initialAuthResolvedRef.current) return;
          initialAuthResolvedRef.current = true;
          bootTimeoutRef.current = null;
          setGoogleSignInError(isOAuthCallback
            ? 'Google sign-in is taking too long. Keep this browser window open and retry; callback data has been preserved.'
            : 'Checking your sign-in is taking too long. Reopen RankVolt, or sign in again if this keeps happening.');
          finishInitialBoot();
        }, isOAuthCallback ? 12000 : 8000);
        return;
      }
      initialAuthResolvedRef.current = true;
      bootTimeoutRef.current = null;
      // No OAuth callback and no persisted session → genuinely logged out;
      // render root shows the RankVolt login screen.
      finishInitialBoot();
    }, 1500);

    const unsub = authService.onAuthChange(async (fbUser) => {
      if (!mounted) return;
      if (fbUser && authUidRef.current === fbUser.uid && !catalogCleanupBlockRef.current) {
        // A later callback may only contain the hydrated admin claim. Update the
        // identity without restarting profile/catalog hydration or the boot sequence.
        // A blocked cleanup is different: direct Google sign-in can set the UID
        // before Supabase emits its callback, so that callback must still run the
        // full transition/cleanup path rather than skipping it as a token refresh.
        setAppState((prev) => ({
          ...prev,
          user: {
            ...(prev.user || {}),
            ...fbUser,
          },
        }));
        return;
      }
      const previousUid = authUidRef.current;
      const nextUid = fbUser?.uid || null;
      const storedCacheOwner = readCacheOwner();
      const wasCleanupBlocked = catalogCleanupBlockRef.current;
      const isAccountSwitch = Boolean(previousUid && nextUid && previousUid !== nextUid);
      // A fresh auth callback has no previous in-memory uid. Use the persisted
      // cache owner to detect a different account after a browser restart;
      // legacy caches without an owner are cleared once as a safe migration.
      const shouldClear = fbUser
        ? wasCleanupBlocked || isAccountSwitch || (!previousUid && storedCacheOwner !== nextUid)
        : Boolean(previousUid || storedCacheOwner || dbService.hasCatalogCache());
      // A duplicate SIGNED_OUT callback must not invalidate a newer login or
      // restart an already-running cleanup. Every other identity transition
      // advances both the auth and offline-write generations.
      const isDuplicateSignOut = !fbUser && !previousUid && wasCleanupBlocked;
      if (!isDuplicateSignOut) {
        invalidateAuthSession(nextUid);
      } else {
        authUidRef.current = nextUid;
        catalogRequestRef.current += 1;
        catalogScopeRef.current = null;
        catalogAccessRef.current.allowPaid = false;
        setCatalogAuthRevision((revision) => revision + 1);
      }
      // Detach sensitive content and personal progress before awaiting cleanup.
      // The new identity is rendered with fresh progress; same-account hydration
      // retains its local snapshot only when the persisted owner matches.
      setAppState((prev) => ({
        ...prev,
        ...(shouldClear ? createFreshUserProgress() : {}),
        user: fbUser || null,
        notes: [],
        tests: (Array.isArray(prev.tests) ? prev.tests : []).map(stripContentPayload),
      }));
      setActiveSession(null);
      setScorecardAttempt(null);
      setPaywallTest(null);
      if (shouldClear || !fbUser) {
        setUnfinishedTest(null);
        setLastCompletedTest(null);
        setPassActivation(null);
        setActiveNoteId(null);
        setSelectedExamId(null);
        setSpecialView(null);
        setIsAdminMode(false);
      }
      catalogCleanupBlockRef.current = shouldClear || (!fbUser && wasCleanupBlocked);

      if (fbUser) {
        const authGeneration = authGenerationRef.current;
        const cleared = shouldClear ? await clearAccountCaches() : true;
        if (!mounted || authUidRef.current !== fbUser.uid || authGenerationRef.current !== authGeneration) return;
        if (shouldClear && cleared) setCatalogAuthRevision((revision) => revision + 1);
        if (shouldClear) setUnfinishedTest(null);
        if (cleared) writeCacheOwner(fbUser.uid);
        setProfileReadyUid(null);
        // Preserve local cached stats for the same account; if switching accounts on
        // the same browser, clear target exam so first-time ExamPicker runs cleanly.
        setAppState((prev) => shouldClear
          ? { ...prev, ...createFreshUserProgress(), user: fbUser, notes: [], tests: [] }
          : { ...prev, user: fbUser });
        setProfileLoadError(false);
        finishInitialBoot();

        // Catalog sync is triggered by the scoped effect after this identity
        // render. If cleanup failed, the cleanup block keeps it disabled.
        const profileRes = await Promise.race([
          dbService.fetchUserProfile(fbUser.uid),
          new Promise((resolve) => { window.setTimeout(() => resolve({ status: 'error', data: null }), 7000); }),
        ]);
        if (!mounted || authUidRef.current !== fbUser.uid || authGenerationRef.current !== authGeneration) return;
        if (profileRes.status === 'error') {
          // Keep the cached home visible. Do not overwrite local progress on a network error.
          setProfileLoadError(true);
          return;
        }
        const remoteProfile = profileRes.status === 'found' ? profileRes.data : null;
        if (profileRes.status === 'not_found') {
          // Brand-new account: always prompt Target Exam selection on first login.
          setAppState((prev) => ({
            ...prev,
            targetExamId: null,
            hasSelectedExam: false,
          }));
        } else if (remoteProfile) {
          const chosenExamFlag = EXAM_IDS.includes(remoteProfile.targetExam);
          const remoteExamDates = remoteProfile.examDates && typeof remoteProfile.examDates === 'object'
            ? remoteProfile.examDates
            : remoteProfile.targetExam && remoteProfile.examDate
              ? { [remoteProfile.targetExam]: remoteProfile.examDate }
              : {};
          const curWeek = getISOWeekKey();
          const todayKey = getLocalDateKey();
          const remoteAttempts = Array.isArray(remoteProfile.completedAttempts) ? remoteProfile.completedAttempts : [];
          const remoteMistakes = Array.isArray(remoteProfile.savedMistakes) ? remoteProfile.savedMistakes : [];
          setAppState((prev) => ({
            ...prev,
            user: prev.user
              ? {
                  ...prev.user,
                  proExpiresAt: remoteProfile.proExpiresAt ?? prev.user.proExpiresAt ?? null,
                  referralCode: remoteProfile.referralCode ?? prev.user.referralCode ?? null,
                  referredByCode: remoteProfile.referredByCode ?? prev.user.referredByCode ?? null,
                  referredByUserId: remoteProfile.referredByUserId ?? prev.user.referredByUserId ?? null,
                  role: remoteProfile.role || prev.user.role || 'student',
                  freeReferralDaysEarned: Number(remoteProfile.freeReferralDaysEarned ?? prev.user.freeReferralDaysEarned) || 0,
                }
              : prev.user,
            targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
            hasSelectedExam: chosenExamFlag,
            xp: typeof remoteProfile.xp === 'number' ? remoteProfile.xp : prev.xp,
            weeklyXp: remoteProfile.weekKey === curWeek && typeof remoteProfile.weeklyXp === 'number' ? remoteProfile.weeklyXp : prev.weeklyXp,
            weekKey: curWeek,
            streakDays: typeof remoteProfile.streak === 'number' ? remoteProfile.streak : prev.streakDays,
            lastActiveDate: remoteProfile.lastActiveDate || prev.lastActiveDate,
            focusSessionsCompleted: typeof remoteProfile.focusSessionsCompleted === 'number' ? remoteProfile.focusSessionsCompleted : prev.focusSessionsCompleted,
            masteredMistakeKeys: Array.isArray(remoteProfile.masteredMistakeKeys) ? remoteProfile.masteredMistakeKeys : prev.masteredMistakeKeys,
            mistakesClearedToday: remoteProfile.mistakesClearedDate === todayKey ? (remoteProfile.mistakesClearedToday || 0) : 0,
            mistakesClearedDate: remoteProfile.mistakesClearedDate || null,
            bookmarkedNotes: Array.isArray(remoteProfile.bookmarkedNotes) ? remoteProfile.bookmarkedNotes : prev.bookmarkedNotes,
            examDates: remoteExamDates,
            revisedNotes: [...new Set([...(prev.revisedNotes || []), ...(remoteProfile.revisedNotes || [])])],
            rewardedNoteIds: [...new Set([...(prev.rewardedNoteIds || []), ...(remoteProfile.revisedNotes || [])])],
            uiLang: remoteProfile.uiLang === 'hi' ? 'hi' : prev.uiLang,
            liteMode: typeof remoteProfile.liteMode === 'boolean' ? remoteProfile.liteMode : prev.liteMode,
            avatarId: (remoteProfile.avatarId && remoteProfile.avatarId !== 'monogram')
              ? remoteProfile.avatarId
              : (remoteProfile.avatar && remoteProfile.avatar !== 'monogram')
              ? remoteProfile.avatar
              : (prev.avatarId && prev.avatarId !== 'monogram' ? prev.avatarId : 'sky_fox'),
            bestBlitzXp: typeof remoteProfile.bestBlitzXp === 'number' ? remoteProfile.bestBlitzXp : prev.bestBlitzXp,
            attempts: mergeAttempts(remoteAttempts, prev.attempts),
            mistakes: mergeRemoteLists(remoteMistakes, prev.mistakes, (m) => m?.key),
            dailyGoalsDate: todayKey,
            dailyGoals: remoteProfile.dailyGoalsDate === todayKey && Array.isArray(remoteProfile.dailyGoals) && remoteProfile.dailyGoals.length > 0
              ? remoteProfile.dailyGoals
              : (prev.dailyGoalsDate === todayKey && Array.isArray(prev.dailyGoals) ? prev.dailyGoals : getFreshDailyGoals())
          }));
        }
        dbService.recordUserLogin(fbUser, remoteProfile);
        setProfileReadyUid(fbUser.uid);
      } else {
        const authGeneration = authGenerationRef.current;
        const cleared = shouldClear ? await clearAccountCaches() : true;
        if (!mounted || authUidRef.current !== null || authGenerationRef.current !== authGeneration) return;
        if (shouldClear && cleared) setCatalogAuthRevision((revision) => revision + 1);
        setUnfinishedTest(null);
        setAppState((prev) => shouldClear
          ? { ...prev, ...createFreshUserProgress(), user: null, notes: [], tests: [] }
          : { ...prev, user: null, notes: [], tests: [] });
        setMySubscription(null);
        setMySubscriptionOwnerUid(null);
        setPassReady(false);
        setActiveSession(null);
        setScorecardAttempt(null);
        setPaywallTest(null);
        if (cleared) writeCacheOwner(null);
        setProfileReadyUid(null);
        // No session → the render root shows the RankVolt login screen.
        finishInitialBoot();
      }
    });

    return () => {
      mounted = false;
      if (bootTimeoutRef.current) {
        window.clearTimeout(bootTimeoutRef.current);
        bootTimeoutRef.current = null;
      }
      unsub();
    };
  }, [finishInitialBoot, refreshCloudCatalog, showToast, clearAccountCaches, invalidateAuthSession, hasSessionHint]);

  // Debounced Student Profile Sync to Firestore users/{uid} (only after profile load finishes)
  const profileSyncTimerRef = useRef(null);
  useEffect(() => {
    if (!appState.user || cloudStatus !== 'live' || profileLoadError || profileReadyUid !== appState.user.uid) return;
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    profileSyncTimerRef.current = setTimeout(() => {
      dbService.saveUserProfile(appState.user.uid, {
        user: appState.user,
        targetExamId: appState.targetExamId,
        examDates: appState.examDates,
        liteMode: appState.liteMode,
        avatarId: appState.avatarId,
        accentSkin: 'soft' // Soft Ivory is the only colour skin
      });
    }, 900);
    return () => {
      if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    };
  }, [
    appState.user,
    appState.targetExamId,
    appState.examDates,
    appState.liteMode,
    appState.avatarId,
    cloudStatus,
    profileLoadError,
    profileReadyUid
  ]);

  useEffect(() => {
    if (!isOwner && isAdminMode) setIsAdminMode(false);
  }, [isOwner, isAdminMode]);

  const isDark = appState.theme === 'dark';
  // Scoped Study Content Language: `uiLang` controls ONLY study content data
  // (chapters, questions, options, solutions, short notes & flashcards).
  // App navigation, chrome, and Dashboard labels stay crisp in English.
  const uiLang = appState.uiLang === 'hi' ? 'hi' : 'en';
  const tUi = UI_I18N.en;
  const toggleTheme = () => setAppState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  const toggleUiLang = () => {
    const nextLang = appState.uiLang === 'hi' ? 'en' : 'hi';
    setAppState((prev) => ({ ...prev, uiLang: nextLang }));
    showToast(
      nextLang === 'hi'
        ? 'Study content set to हिंदी (Chapters, Questions, Notes & Flashcards)'
        : 'Study content set to English',
      'info'
    );
  };
  const toggleLiteMode = () => setAppState((prev) => ({ ...prev, liteMode: !prev.liteMode }));
  const handleToggleSound = () => {
    const nextMuted = toggleSoundMuted();
    setSoundMuted(nextMuted);
    if (!nextMuted) playChime();
  };

  // One reset path for every root/dock transition. A tab change must never
  // inherit an old exam child, note reader, modal, or scorecard state.
  const resetSubviewState = useCallback(() => {
    setSelectedExamId(null);
    setWorkspaceJump(null);
    setExamInitialFolder(null);
    setExamInnerTab('mock');
    setActiveNoteId(null);
    setReviseSegment('mistakes');
    setScorecardAttempt(null);
    setSpecialView(null);
    setIsAdminMode(false);
    setIsDrawerOpen(false);
    setQuickLaunchOpen(false);
    setShowQuickSearch(false);
    setShowTargetPicker(false);
    setChildBackDepth(0);
    subBackHandlerRef.current = null;
    setToast(null);
  }, []);

  const selectPrimaryTab = useCallback((tabId) => {
    const nextTab = ['home', 'practice', 'revise', 'insights', 'exams'].includes(tabId) ? tabId : 'home';
    resetSubviewState();
    if (nextTab === 'practice') {
      const nextExamId = appState.targetExamId
        || appState.exams.find((exam) => exam.status === 'LIVE')?.id
        || appState.exams[0]?.id
        || null;
      setSelectedExamId(nextExamId);
      setExamInnerTab('mock');
    }
    setActiveTab(nextTab);
  }, [appState.exams, appState.targetExamId, resetSubviewState]);

  const openExamSurface = useCallback((examId, tab = 'mock', folder = null) => {
    resetSubviewState();
    setActiveTab('practice');
    setSelectedExamId(examId);
    setExamInnerTab(tab);
    setExamInitialFolder(folder);
  }, [resetSubviewState]);

  const clearOverlayViews = useCallback(() => {
    resetSubviewState();
  }, [resetSubviewState]);



  const handleExportMyData = () => {
    downloadJsonFile(`rankvolt-my-data-${getLocalDateKey()}.json`, {
      user: { email: appState.user?.email, name: appState.user?.displayName },
      exportedAt: new Date().toISOString(),
      xp: appState.xp,
      weeklyXp: appState.weeklyXp,
      streakDays: appState.streakDays,
      attempts: appState.attempts,
      mistakes: appState.mistakes,
      bookmarkedNotes: appState.bookmarkedNotes
    });
    showToast('Your personal data exported (.json)', 'success');
  };

  const handleGoogleIdToken = async (credential, rawNonce) => {
    if (googleSigningIn) return false;
    setGoogleSigningIn(true);
    setGoogleSignInError('');
    try {
      const userObj = await authService.signInWithGoogleIdToken(credential, rawNonce);
      if (userObj && (userObj.uid || userObj.email)) {
        if (userObj.uid && authUidRef.current !== userObj.uid) invalidateAuthSession(userObj.uid);
        setAppState((prev) => (prev.user?.uid === userObj.uid ? prev : { ...prev, user: userObj }));
        showToast(`Signed in as ${userObj.firstName || 'Aspirant'}`, 'success');
        return true;
      }
      setGoogleSignInError('Google sign-in did not return an account session. Please try again.');
      return false;
    } catch (err) {
      const code = err?.code || '';
      setGoogleSignInError(formatOAuthCallbackError({ error_code: code, message: err?.message }));
      return false;
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleSigningIn) return;
    setGoogleSigningIn(true);
    setGoogleSignInError('');
    try {
      // Stay in the initiating context. Opening a second tab can isolate the
      // Supabase callback's storage from an Android PWA/Custom Tab.
      const userObj = await authService.signInWithGoogle();
      // Only a settled, normalized identity may enter app state — the OAuth
      // handshake object {provider,url} must never be stored as the user.
      if (userObj && (userObj.uid || userObj.email)) {
        if (userObj.uid && authUidRef.current !== userObj.uid) invalidateAuthSession(userObj.uid);
        setAppState((prev) => ({ ...prev, user: userObj }));
        showToast(`Signed in as ${userObj.firstName || 'Aspirant'}`, 'success');
      }
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google Sign-In cancelled', 'info');
      } else {
        setGoogleSignInError(formatOAuthCallbackError({ error_code: code, message: err?.message }));
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };




  const handleSignOut = async () => {
    // Invalidate synchronously, before Supabase's later auth callback. Old
    // profile/catalog/test work can no longer write into the signed-out UI.
    const signOutGeneration = invalidateAuthSession(null);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: null, notes: [], tests: [] }));
    setMySubscription(null);
    setMySubscriptionOwnerUid(null);
    setPassReady(false);
    setActiveSession(null);
    setScorecardAttempt(null);
    setPaywallTest(null);
    setUnfinishedTest(null);
    setLastCompletedTest(null);
    setPassActivation(null);
    setActiveNoteId(null);
    setSelectedExamId(null);
    setSpecialView(null);
    setIsAdminMode(false);

    let signOutFailed = false;
    try {
      await authService.signOut();
    } catch {
      signOutFailed = true;
    }
    // A new account may have signed in while the remote sign-out was pending.
    // In that case its auth callback owns cleanup and this handler must not
    // clear the new session's state or owner marker.
    if (authGenerationRef.current !== signOutGeneration || authUidRef.current !== null) return false;
    const cacheCleared = await clearAccountCaches();
    if (authGenerationRef.current !== signOutGeneration || authUidRef.current !== null) return false;
    if (cacheCleared) writeCacheOwner(null);
    setProfileReadyUid(null);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: null, notes: [], tests: [] }));
    setMySubscription(null);
    setMySubscriptionOwnerUid(null);
    clearOverlayViews();
    setActiveSession(null);
    setScorecardAttempt(null);
    setActiveTab('home');
    if (cacheCleared && !signOutFailed) showToast('Signed out cleanly', 'info');
    else showToast('Signed out, but local cache cleanup needs attention', 'error');
    return true;
  };

  const handleRequestSignOut = () => {
    setIsDrawerOpen(false);
    setConfirmDialog({
      title: 'Sign out of RankVolt?',
      message: 'Your XP, streak, attempts, avatar, and Mistake Vault stay safely synced in the cloud.',
      confirmLabel: 'Sign Out',
      danger: false,
      onConfirm: async () => {
        setConfirmDialog(null);
        await handleSignOut();
      }
    });
  };

  const handleSelectAvatar = (avatarId) => {
    setAppState((prev) => ({ ...prev, avatarId }));
    setShowAvatarPicker(false);
    showToast(avatarId === 'monogram' ? 'Initials shield selected' : 'Exam shield selected', 'success');
    // Persist to the cloud profile too (own row only, RLS-enforced). The local
    // choice is already applied, so a failed sync only risks cross-device
    // drift until the next profile update — hence info-level feedback.
    const uid = appState.user?.id || appState.user?.uid;
    if (uid) {
      void dbService.saveUserProfile(uid, { avatarId }).then((ok) => {
        if (ok === false) showToast('Avatar choice could not sync — it will save with your next profile update.', 'info');
      });
    }
  };


  const handleToggleMistake = (testId, examId, subject, question) => {
    const key = questionKey(testId, question);
    const adding = !appState.mistakes.some((m) => m.key === key);
    const entry = { key, testId, examId, subject, question, savedAt: Date.now() };
    setAppState((prev) => {
      const exists = prev.mistakes.some((m) => m.key === key);
      if (exists) return { ...prev, mistakes: prev.mistakes.filter((m) => m.key !== key) };
      return { ...prev, mistakes: [entry, ...prev.mistakes] };
    });
    // Mirror the toggle into public.mistake_vault (own rows only, RLS-enforced).
    // Optimistic with rollback: a failed cloud write restores the prior toggle.
    if (appState.user) {
      void dbService.syncMistake({ add: adding, key, testId, examId, subject, topic: subject, question }).then((ok) => {
        if (ok === false) {
          setAppState((prev) => {
            if (adding) return { ...prev, mistakes: prev.mistakes.filter((m) => m.key !== key) };
            if (prev.mistakes.some((m) => m.key === key)) return prev;
            return { ...prev, mistakes: [entry, ...prev.mistakes] };
          });
          showToast('Could not sync this Vault change — reverted. Check your connection and try again.', 'error');
        }
      });
    }
  };

  const handleToggleBookmarkNote = (noteId) => {
    setAppState((prev) => {
      const exists = prev.bookmarkedNotes.includes(noteId);
      return {
        ...prev,
        bookmarkedNotes: exists ? prev.bookmarkedNotes.filter((id) => id !== noteId) : [...prev.bookmarkedNotes, noteId]
      };
    });
  };

  const handleToggleRevised = (noteId) => {
    const wasRevised = (appState.revisedNotes || []).includes(noteId);
    setAppState((prev) => {
      const exists = (prev.revisedNotes || []).includes(noteId);
      return {
        ...prev,
        revisedNotes: exists ? prev.revisedNotes.filter((id) => id !== noteId) : [...(prev.revisedNotes || []), noteId]
      };
    });
    if (appState.user) {
      void dbService.syncNoteProgress({ noteId, revised: !wasRevised }).then((ok) => {
        if (ok === false) {
          setAppState((prev) => ({
            ...prev,
            revisedNotes: wasRevised
              ? [...new Set([...(prev.revisedNotes || []), noteId])]
              : (prev.revisedNotes || []).filter((id) => id !== noteId)
          }));
          showToast('Could not sync your revision tick — reverted. Check your connection and try again.', 'error');
        }
      });
    }
  };

  const handleJumpToChapterBlocks = useCallback((examId, subjectName) => {
    if (!examId) return;
    setScorecardAttempt(null);
    setSpecialView(null);
    setSelectedExamId(examId);
    setActiveTab('practice');
    setExamInnerTab('mock');
    setExamInitialFolder('chapter');
    setWorkspaceJump({ examId, subject: subjectName || null, nonce: Date.now() });
  }, []);

  const handleCompleteTest = async (attemptObj) => {
    const isFirstCompletedTest = (appState.attempts || []).length === 0;
    const completionUid = activeSession?.authUid || appState.user?.uid || authUidRef.current || null;
    const completionAuthGeneration = activeSession?.authGeneration ?? authGenerationRef.current;
    const completionCacheGeneration = getCacheWriteGeneration();
    const isCompletionIdentityCurrent = () => isAuthWorkCurrent(completionUid, completionAuthGeneration);
    const isCompletionCacheCurrent = () => isCompletionIdentityCurrent()
      && completionCacheGeneration === getCacheWriteGeneration();
    const earnedXp = typeof attemptObj.earnedXp === 'number' ? attemptObj.earnedXp : 50 + (attemptObj.correct || 0) * 10;
    const sessionAttemptDbId = activeSession?.attemptDbId ?? null;
    const curWeek = getISOWeekKey();
    const catalogTest = appState.tests.find((t) => t.id === attemptObj.testId) || activeSession?.test;
    const verifiedQuestions = Array.isArray(attemptObj.questions) ? attemptObj.questions : (activeSession?.test?.questions || []);
    // A catalog refresh during a long paper drops loaded questions, so fall back to the running session.
    const matchedTest = catalogTest && catalogTest.questions?.some((q) => Number.isInteger(q?.correct_index))
      ? catalogTest
      : verifiedQuestions.length > 0
        ? { ...(catalogTest || {}), questions: verifiedQuestions }
        : catalogTest;
    const completionTest = matchedTest || activeSession?.test || attemptObj;
    const syntheticCompletion = isSyntheticTest(completionTest);
    const starterBankPractice = syntheticCompletion
      && completionTest?.starterBank === true
      && completionTest?.localOnly === true;
    const cloudPracticeRequired = Boolean(completionUid) && APP_CONFIG.SUPABASE_ENABLED && !starterBankPractice;
    const syntheticQuestionSources = syntheticCompletion && cloudPracticeRequired
      ? getSyntheticQuestionSources(completionTest)
      : null;
    if (syntheticCompletion && cloudPracticeRequired && !syntheticQuestionSources) {
      showToast('This drill has no verifiable source questions. Your progress was not cleared; try rebuilding it.', 'error');
      return false;
    }
    // The bundled starter bank is explicitly practice-only in a signed-in
    // cloud session: it has no original database payload to verify and must
    // not create either a cloud attempt or an XP reward.
    const practiceOnlySynthetic = starterBankPractice
      && Boolean(completionUid) && APP_CONFIG.SUPABASE_ENABLED;
    const completionKind = classifyCompletion({
      mode: activeSession?.mode || attemptObj.mode || 'timed',
      priorAttempts: appState.attempts || [],
      testId: attemptObj.testId
    });
    const historyAttempt = {
      ...attemptObj,
      attemptKind: completionKind.attemptKind,
      isFirstAttempt: completionKind.isFirstAttempt,
      ...(practiceOnlySynthetic ? { practiceOnly: true } : {}),
    };
    if (syntheticQuestionSources) historyAttempt.questionSources = syntheticQuestionSources;
    delete historyAttempt.questions;
    delete historyAttempt.subjectBreakdown;
    delete historyAttempt.slowestQuestions;
    delete historyAttempt.records;
    const addedMistakes = [];
    const existingKeys = new Set((appState.mistakes || []).map((m) => m.key));
    (matchedTest?.questions || []).forEach((q) => {
      const sel = attemptObj.answers?.[q.id];
      if (sel === undefined || sel === null || sel === q.correct_index) return;
      const key = questionKey(matchedTest.id, q);
      if (existingKeys.has(key)) return;
      existingKeys.add(key);
      addedMistakes.push({
        key,
        testId: matchedTest.id,
        examId: matchedTest.exam_id,
        subject: extractQuestionSubject(q, matchedTest.subject || 'General'),
        topic: matchedTest.topic || extractQuestionSubject(q, 'General'),
        question: q,
        savedAt: Date.now(),
        intervalDays: 1,
        nextReviewAt: Date.now() + 86400000
      });
    });
    const autoSavedWrong = addedMistakes.length;

    // Do not show a completed scorecard or clear recovery data until the
    // attempt write has been confirmed. With cloud sync disabled, completing
    // locally is the explicit fallback; with cloud sync enabled, failure keeps
    // the active session and its last snapshot available for retry.
    // Only the explicitly marked bundled starter bank is practice-only. Every
    // database-backed synthetic drill requires the verified-source transaction.
    const cloudSaveRequired = cloudPracticeRequired;
    let confirmedXp = practiceOnlySynthetic ? 0 : earnedXp;
    let confirmedTotalXp = null;
    if (cloudSaveRequired) {
      if (!isCompletionIdentityCurrent()) return false;
      let saveResult = false;
      try {
        saveResult = await dbService.completeAttempt({
          attemptDbId: sessionAttemptDbId,
          testId: attemptObj.testId,
          attempt: historyAttempt,
          earnedXp,
          synthetic: syntheticCompletion,
          expectedUid: completionUid,
        });
      } catch {
        saveResult = false;
      }
      const saved = saveResult === true || saveResult?.ok === true;
      if (!isCompletionIdentityCurrent()) return false;
      if (!saved) {
        showToast('Cloud sync failed — your paper was not cleared. Retry Submit & Score.', 'error');
        return false;
      }
      // The cloud transaction may have confirmed just as the identity changed.
      // Defer the stale-identity return until before any cache/state updates.
      if (saveResult && typeof saveResult === 'object') {
        const rpcXp = saveResult.xp_granted == null ? NaN : Number(saveResult.xp_granted);
        const rpcTotalXp = saveResult.total_xp == null ? NaN : Number(saveResult.total_xp);
        if (Number.isFinite(rpcXp) && rpcXp >= 0) confirmedXp = rpcXp;
        if (Number.isFinite(rpcTotalXp) && rpcTotalXp >= 0) confirmedTotalXp = rpcTotalXp;
        if (isUuid(saveResult.attempt_id)) historyAttempt.attemptDbId = saveResult.attempt_id;
        if (saveResult.verified === true) {
          historyAttempt.syntheticVerified = true;
          const gradeFields = {
            correct: 'correct_count',
            wrong: 'wrong_count',
            skipped: 'unattempted_count',
            score: 'score',
            maxScore: 'max_score',
            accuracy: 'accuracy',
          };
          Object.entries(gradeFields).forEach(([target, source]) => {
            if (saveResult[source] == null) return;
            const value = Number(saveResult[source]);
            if (Number.isFinite(value)) historyAttempt[target] = value;
          });
          if (Number.isFinite(Number(historyAttempt.maxScore)) && Number(historyAttempt.maxScore) > 0) {
            historyAttempt.scorePct = Math.max(0, Math.round((Number(historyAttempt.score) / Number(historyAttempt.maxScore)) * 100));
          }
        }
      }
      if (isCompletionIdentityCurrent()
        && isEligibleReferralQualificationTest(matchedTest || activeSession?.test)) {
        void qualifyStudentReferralOnTestSubmit();
      }
    }

    // A confirmed old-account submission must not modify the next account's
    // progress, recovery entry, or scorecard after the auth generation changes.
    if (!isCompletionIdentityCurrent()) return true;
    historyAttempt.earnedXp = confirmedXp;
    if (isCompletionCacheCurrent()) {
      try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    }
    void offlineCache.clearActiveTest(completionCacheGeneration, isCompletionCacheCurrent);
    setUnfinishedTest(null);

    setAppState((prev) => {
      const nextStreak = computeNextStreak(prev.streakDays, prev.lastActiveDate);
      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
      const known = new Set(prev.mistakes.map((m) => m.key));
      return {
        ...prev,
        ...nextStreak,
        xp: confirmedTotalXp ?? ((prev.xp || 0) + confirmedXp),
        weeklyXp: Math.max(baseWeekly + confirmedXp, prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0),
        weekKey: curWeek,
        attempts: mergeAttempts([historyAttempt], prev.attempts),
        mistakes: [...addedMistakes.filter((m) => !known.has(m.key)), ...prev.mistakes],
        dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g1' ? { ...g, done: true } : g))
      };
    });
    setActiveSession(null);
    // The attempt and XP write completed above. Mirror any newly derived
    // Mistake Vault entries independently; a vault failure must not undo a
    // confirmed attempt or erase its recovery snapshot.
    if (appState.user && !practiceOnlySynthetic) {
      addedMistakes.forEach((m) => {
        void dbService.syncMistake({ add: true, key: m.key, testId: m.testId, examId: m.examId, subject: m.subject, topic: m.topic, question: m.question });
      });
    }
    setLastCompletedTest(matchedTest || activeSession?.test || null);
    setScorecardAttempt({ ...historyAttempt, earnedXp: confirmedXp });
    const scorePct = Number.isFinite(Number(historyAttempt.scorePct))
      ? Number(historyAttempt.scorePct)
      : Math.round((Number(historyAttempt.score) / Math.max(1, Number(historyAttempt.maxScore))) * 100);
    const wrongSuffix = autoSavedWrong > 0 ? ` • ${autoSavedWrong} wrong auto-saved to Vault` : '';
    if (practiceOnlySynthetic) {
      showToast(`Submitted • Practice only · no XP${wrongSuffix}`, 'info');
    } else if (scorePct >= 75) {
      triggerConfetti();
      showToast(`Awesome ${scorePct}%! +${confirmedXp} XP${wrongSuffix}`, 'success');
    } else {
      showToast(`Submitted • +${confirmedXp} XP${wrongSuffix}`, 'success');
    }
    if (isFirstCompletedTest) requestInstallSheet();
    return true;
  };

  const canPersistActiveTest = useCallback(() => {
    const uid = appState.user?.uid || null;
    return Boolean(uid) && !catalogCleanupBlockRef.current && authUidRef.current === uid;
  }, [appState.user?.uid]);

  const recoveryAuthSnapshot = useMemo(() => ({
    uid: appState.user?.uid || authUidRef.current || null,
    generation: authGenerationRef.current,
    // Including the revision makes the snapshot change on every identity
    // transition, including sign-out and sign-in of the same UID.
    revision: catalogAuthRevision,
  }), [appState.user?.uid, catalogAuthRevision]);

  const discardActiveRecovery = useCallback(() => {
    // Capture identity and generation at render time. Reading only the refs at
    // click time would let a stale callback discard the next account's recovery.
    const { uid, generation: authGeneration } = recoveryAuthSnapshot;
    const isCurrent = () => isAuthWorkCurrent(uid, authGeneration);
    if (!isCurrent()) return;
    const cacheGeneration = getCacheWriteGeneration();
    const isCacheCurrent = () => isCurrent() && cacheGeneration === getCacheWriteGeneration();
    if (!isCacheCurrent()) return;
    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    void offlineCache.clearActiveTest(cacheGeneration, isCacheCurrent);
    setUnfinishedTest(null);
  }, [recoveryAuthSnapshot, isAuthWorkCurrent]);

  const activeSessionAccess = useMemo(() => {
    if (!activeSession) return true;
    return canStartTest(activeSession.test, {
      hasPass: hasPassForContent,
      isOwner: isOwnerBypass,
      publishedTests: Array.isArray(appState.tests) ? appState.tests : [],
    });
  }, [activeSession, appState.tests, hasPassForContent, isOwnerBypass]);

  useEffect(() => {
    if (!activeSession || !passReady || activeSessionAccess) return;
    // The render guard above removes the engine immediately. Keep the
    // question-free recovery snapshot, but do not leave paid questions in an
    // active session after a Pass expires or row metadata changes.
    const lockedMetadata = activeSession.test ? stripContentPayload(activeSession.test) : null;
    setActiveSession(null);
    setPaywallTest(lockedMetadata);
    showToast('Pass required to continue this paper. Your saved progress is still here.', 'info');
  }, [activeSession, activeSessionAccess, passReady, showToast]);

  const startTestSession = useCallback(async (test, mode = 'timed', returnTo = 'exam', resumeData = null) => {
    const requestUid = appState.user?.uid || null;
    const requestGeneration = authGenerationRef.current;
    const requestScope = catalogScopeRef.current;
    const isCurrentRequest = () => isAuthWorkCurrent(requestUid, requestGeneration)
      && (!requestScope || catalogScopeRef.current === requestScope);
    if (!isCurrentRequest()) return;
    // Exam fence: a paper from another exam must never open under the current
    // target exam (it showed ICG +4/-1 content on an AFCAT dashboard). Custom
    // and drill sessions have no exam id and are intentionally unfenced.
    const paperExamId = String(test?.examId || test?.exam_id || '').trim().toLowerCase();
    const targetExamId = String(appState.targetExamId || '').trim().toLowerCase();
    if (paperExamId && targetExamId && paperExamId !== targetExamId) {
      const examName = getExamById(paperExamId)?.name || paperExamId.toUpperCase();
      showToast(`This paper belongs to ${examName}. Switch exam to attempt it — your current exam is ${getExamById(targetExamId)?.name || targetExamId.toUpperCase()}.`, 'info');
      return;
    }
    // Revalidate a database row before trusting even an already-embedded
    // question array. Otherwise a stale free row could reopen a payload after
    // an owner makes that paper paid or unpublishes it.
    let accessTest = test;
    const needsCurrentRow = !isSyntheticTest(test) && APP_CONFIG.SUPABASE_ENABLED && isUuid(test?.id);
    if (needsCurrentRow) {
      const currentMetadata = await dbService.fetchCurrentTestMetadata(test.id, isCurrentRequest);
      if (!isCurrentRequest()) return;
      if (!currentMetadata) {
        setPaywallTest(stripContentPayload(test));
        showToast('This paper is unavailable or its access could not be verified.', 'info');
        return;
      }
      accessTest = { ...test, ...currentMetadata };
    }
    const syntheticSession = isSyntheticTest(test);
    const starterBankSession = syntheticSession
      && test?.starterBank === true && test?.localOnly === true;
    const sourceEntries = syntheticSession && Array.isArray(test?.source_tests)
      ? test.source_tests
      : [];
    const sourceIds = [...new Set(sourceEntries.map((source) => source?.id).filter(isUuid))];
    const incompleteSyntheticSources = syntheticSession && !starterBankSession
      && APP_CONFIG.SUPABASE_ENABLED
      && (sourceEntries.length === 0 || sourceEntries.length > 1000
        || sourceIds.length !== sourceEntries.length);
    if (incompleteSyntheticSources) {
      showToast('This drill has incomplete source metadata. Rebuild it before continuing.', 'error');
      return;
    }

    let publishedTests = needsCurrentRow
      ? [accessTest]
      : (Array.isArray(appState.tests) ? appState.tests : [accessTest]);
    if (sourceIds.length > 0 && APP_CONFIG.SUPABASE_ENABLED) {
      // A drill is not a permanent entitlement. Re-read every contributing
      // source row before opening or resuming it, so a paid/unpublished source
      // cannot remain usable through an old in-memory drill.
      const currentSources = await Promise.all(sourceIds.map((sourceId) => (
        dbService.fetchCurrentTestMetadata(sourceId, isCurrentRequest)
      )));
      if (!isCurrentRequest()) return;
      if (currentSources.some((source) => !source)) {
        setPaywallTest(stripContentPayload(accessTest));
        showToast('A source paper is unavailable or its access could not be verified.', 'info');
        return;
      }
      const currentById = new Map(currentSources.map((source) => [source.id, source]));
      accessTest = {
        ...accessTest,
        source_tests: sourceEntries.map((source) => ({
          ...source,
          ...currentById.get(source.id),
        })),
      };
      publishedTests = [
        ...(Array.isArray(appState.tests) ? appState.tests : []).filter((row) => !sourceIds.includes(row?.id)),
        ...currentSources,
      ];
    }

    // Test access is deliberately separate from legacy content modes: only an
    // active Pass (or the owner) opens a locked paper. Free papers and synthetic
    // free drills remain available to every authenticated student.
    const allowed = canStartTest(accessTest, {
      hasPass: hasPassForContent,
      isOwner: isOwnerBypass,
      publishedTests,
    });
    if (!allowed) {
      setPaywallTest(stripContentPayload(accessTest));
      return;
    }
    if (needsCurrentRow) {
      setAppState((prev) => {
        if (!isCurrentRequest()) return prev;
        const tests = Array.isArray(prev.tests) ? prev.tests : [];
        const exists = tests.some((row) => row?.id === accessTest.id);
        const nextTests = exists
          ? tests.map((row) => (row?.id === accessTest.id ? { ...row, ...stripContentPayload(accessTest) } : row))
          : [...tests, stripContentPayload(accessTest)];
        return { ...prev, tests: nextTests };
      });
    }
    let readyTest = accessTest;

    // Load questions on demand: idbCache `test_payload_${id}` (version-checked)
    // first, then `public.test_payloads`. Listings never carry questions.
    if (!Array.isArray(readyTest.questions) || readyTest.questions.length === 0) {
      showToast('Loading test questions...', 'info');
      const payloadVersion = accessTest.version ?? 'latest';
      const loadedQs = await Promise.race([
        dbService.fetchTestQuestions(accessTest.id, payloadVersion, null, requestScope, accessTest, isCurrentRequest),
        new Promise((resolve) => { window.setTimeout(() => resolve(null), 12000); }),
      ]);
      if (!isCurrentRequest()) return;
      if (loadedQs && loadedQs.length > 0) {
        readyTest = { ...readyTest, questions: loadedQs, questionCount: loadedQs.length };
        setAppState((prev) => {
          if (!isCurrentRequest()) return prev;
          return {
            ...prev,
            tests: prev.tests.map((t) => (t.id === test.id ? { ...t, questions: loadedQs, questionCount: loadedQs.length } : t))
          };
        });
      }
    }

    if (!isCurrentRequest()) return;
    if (!readyTest.questions?.length) {
      showToast('Could not load questions. Check internet connection.', 'error');
      return;
    }
    setScorecardAttempt(null);
    setSpecialView(null);
    // Resume-safe: open (or reuse) an `in_progress` row in public.attempts so a
    // crash/interruption completes into the same attempt on retry.
    let attemptDbId = null;
    if (appState.user?.uid && isCurrentRequest()) {
      attemptDbId = await dbService.beginAttempt(test.id);
    }
    if (!isCurrentRequest()) return;
    setActiveSession({
      test: readyTest,
      mode,
      returnTo,
      resumeData,
      serverBacked: false,
      attemptDbId,
      authUid: appState.user?.uid || authUidRef.current || null,
      authGeneration: authGenerationRef.current,
    });
  }, [appState.user?.uid, appState.targetExamId, appState.tests, hasPassForContent, isOwnerBypass, showToast, isAuthWorkCurrent]);


  const resumeUnfinishedTest = () => {
    if (!unfinishedTest) return;
    const t = appState.tests.find((x) => x.id === unfinishedTest.testId);
    if (t) {
      const paperExamId = String(t.examId || t.exam_id || '').trim().toLowerCase();
      const targetExamId = String(appState.targetExamId || '').trim().toLowerCase();
      if (paperExamId && targetExamId && paperExamId !== targetExamId) {
        showToast(`That draft is from ${getExamById(paperExamId)?.name || paperExamId.toUpperCase()}. Switch back to that exam to resume it.`, 'info');
        return;
      }
      startTestSession(t, unfinishedTest.mode || 'timed', 'home', unfinishedTest);
      return;
    }
    // Do not delete a draft merely because its in-memory source is unavailable.
    // The explicit Discard action remains the only non-completion cleanup path.
    if (/^(custom-|weak-drill-|mistakes-practice)/.test(String(unfinishedTest.testId))) {
      showToast('That custom or drill draft cannot be rebuilt right now. Its saved progress has been kept; use Discard if you want to remove it.', 'info');
      return;
    }
    showToast('This test is not available right now.', 'info');
  };

  const applyRankvoltRoute = useCallback((route) => {
    if (!route) return;
    setIsDrawerOpen(false);
    setScorecardAttempt(null);
    setExamInitialFolder(null);
    setActiveNoteId(null);

    if (route.name === 'home') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('home');
      return;
    }
    if (route.name === 'exams') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('exams');
      return;
    }
    if (route.name === 'practice') {
      setActiveSession(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      setExamInnerTab('mock');
      setSelectedExamId(appState.targetExamId || appState.exams.find((exam) => exam.status === 'LIVE')?.id || appState.exams[0]?.id || null);
      return;
    }
    if (route.name === 'revise') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('revise');
      return;
    }
    if (route.name === 'profile' || route.name === 'insights') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('insights');
      return;
    }
    if (route.name === 'leaderboard') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      setActiveTab('home');
      setSpecialView('leaderboard');
      return;
    }
    if (route.name === 'pass') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      setActiveTab('home');
      setSpecialView('pass');
      return;
    }
    if (route.name === 'custom-test') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      setActiveTab('home');
      setSpecialView('custom-test');
      return;
    }
    if (route.name === 'refer') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      setSpecialView('refer');
      return;
    }
    if (route.name === 'partner') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      if (isPartner) {
        setSpecialView('partner');
        void refreshPartnerAccess();
        return;
      }
      // /partner is not a public page. Probe once (a just-promoted creator may
      // still be hydrating), then stay on the app with a clear explanation.
      setSpecialView(null);
      if (!partnerGateRef.current) {
        partnerGateRef.current = true;
        void refreshPartnerAccess().then((res) => {
          if (res?.ok && res.status?.is_partner === true) {
            setSpecialView('partner');
          } else {
            showToast?.('Partner Studio sirf approved creators ke liye hai. Access owner Admin Studio → Partners se milta hai.', 'info');
          }
        });
      }
      return;
    }
    if (route.name === 'admin') {
      if (isOwner) {
        setActiveSession(null);
        setSelectedExamId(null);
        setSpecialView(null);
        setIsAdminMode(true);
      }
      return;
    }
    if (route.name === 'exam') {
      setActiveSession(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      setSelectedExamId(route.examId);
      if (appState.exams.some((exam) => exam.id === route.examId)) {
        setAppState((prev) => ({ ...prev, targetExamId: route.examId, hasSelectedExam: true }));
      }
      return;
    }
    if (route.name === 'test' || route.name === 'live-mock') {
      const testId = route.testId || route.mockId;
      const test = appState.tests.find((item) => item.id === testId);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      const routedExamId = route.examId || test?.exam_id || null;
      setSelectedExamId(routedExamId);
      if (routedExamId && appState.exams.some((exam) => exam.id === routedExamId)) {
        setAppState((prev) => ({ ...prev, targetExamId: routedExamId, hasSelectedExam: true }));
      }
      if (test) {
        pendingDeepRouteRef.current = route;
        const resumeData = unfinishedTest?.testId === test.id ? unfinishedTest : null;
        startTestSession(test, route.mode || 'timed', 'exam', resumeData).finally(() => {
          pendingDeepRouteRef.current = null;
        });
      } else {
        pendingDeepRouteRef.current = route;
      }
    }
  }, [appState.tests, appState.targetExamId, appState.exams, isOwner, isPartner, refreshPartnerAccess, showToast, startTestSession, unfinishedTest]);

  useEffect(() => {
    const route = initialRouteRef.current;
    if (routeHydratedRef.current || !initialBootDone || authChecking || !appState.user) return;
    const needsExamSelection = route.name !== 'home' && route.name !== 'admin' && !appState.hasSelectedExam;
    if (needsExamSelection && route.name !== 'test' && route.name !== 'live-mock') return;
    if ((route.name === 'test' || route.name === 'live-mock') && !appState.tests.some((item) => item.id === (route.testId || route.mockId))) return;
    if (route.name === 'admin' && !isOwner) {
      routeHydratedRef.current = true;
      return;
    }
    applyRankvoltRoute(route);
    routeHydratedRef.current = true;
  }, [appState.user, appState.hasSelectedExam, appState.tests, isOwner, initialBootDone, authChecking, applyRankvoltRoute]);

  const handleSelectOnboardingExam = (examId) => {
    const picked = appState.exams.find((e) => e.id === examId);
    setAppState((prev) => ({
      ...prev,
      targetExamId: examId,
      hasSelectedExam: true
    }));
    if (appState.user && cloudStatus === 'live') {
      dbService.saveUserProfile(appState.user.uid, {
        ...appState,
        targetExamId: examId,
        hasSelectedExam: true
      });
    }
    setActiveTab('home');
    showToast(`Target exam set to ${picked ? picked.name : examId}`, 'success');
    // Right after first-login exam selection, surface the floating Install App prompt cleanly.
    // The persistent Home card stays hidden until this sheet is closed.
    if (canShowInstallSheet && !installBannerDismissed) {
      try { window.localStorage.removeItem('rankvolt_install_dismissed_until_v1'); } catch {}
      installSheetShownRef.current = false;
      window.setTimeout(() => requestInstallSheet(true), 550);
    }
  };

  const targetExam = useMemo(
    () => appState.exams.find((e) => e.id === appState.targetExamId)
      || appState.exams.find((e) => e.status === 'LIVE')
      || appState.exams[0]
      || {
        id: '__catalog_pending__',
        name: 'Exam Catalog',
        short: 'Catalog',
        fullName: 'Exam catalog is syncing',
        status: 'SYNCING',
        category: 'EXAM'
      },
    [appState.exams, appState.targetExamId]
  );

  const resolvedSelectedExam = useMemo(() => {
    if (!selectedExamId) return null;
    const exact = appState.exams.find((exam) => exam.id === selectedExamId);
    if (exact) return exact;
    // Catalog refreshes can briefly replace the exam array. Keep the workspace
    // on a real exam instead of rendering a false loading/dead-end surface.
    return appState.exams.length > 0 ? targetExam : null;
  }, [appState.exams, selectedExamId, targetExam]);
  const resolvedSelectedExamId = resolvedSelectedExam?.id || null;

  useEffect(() => {
    if (activeTab !== 'practice' || selectedExamId || appState.exams.length === 0) return;
    const nextExamId = appState.targetExamId
      || appState.exams.find((exam) => exam.status === 'LIVE')?.id
      || appState.exams[0]?.id;
    if (nextExamId) {
      setSelectedExamId(nextExamId);
      setExamInnerTab('mock');
    }
  }, [activeTab, appState.exams, appState.targetExamId, selectedExamId]);

  useEffect(() => {
    if (selectedExamId && resolvedSelectedExamId && selectedExamId !== resolvedSelectedExamId) {
      setSelectedExamId(resolvedSelectedExamId);
    }
  }, [selectedExamId, resolvedSelectedExamId]);

  const rankTier = useMemo(
    () => getRankTier(appState.xp || 0, appState.attempts || [], appState.streakDays || 0),
    [appState.xp, appState.attempts, appState.streakDays]
  );
  const rankvoltRoutePath = useMemo(() => buildRankvoltRoute({
    activeTab,
    selectedExamId,
    activeSession,
    specialView,
    isAdminMode,
    isOwner
  }), [activeTab, selectedExamId, activeSession, specialView, isAdminMode, isOwner]);

  // Every route/tab switch, Pass/Profile sheet, exam switch, and CBT launch starts cleanly at the top.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const main = document.querySelector('[data-scroll-container="active"]');
    if (main && main.scrollTop > 0) main.scrollTop = 0;
  }, [activeTab, activeSession?.test?.id, specialView, resolvedSelectedExamId, isAdminMode]);

  useEffect(() => {
    if (initialRouteRef.current?.name === 'legal' || initialRouteRef.current?.name === 'public') return; // keep public URLs intact
    if (!routeHydratedRef.current || authChecking || hasOAuthCallbackParams(window.location)) return;
    if (pendingDeepRouteRef.current && !activeSession) return;
    if (currentRankvoltUrl() === rankvoltRoutePath) return;
    const currentState = typeof window !== 'undefined' ? (window.history.state || {}) : {};
    window.history.replaceState({ ...currentState, rankvoltRoute: true }, '', rankvoltRoutePath);
  }, [rankvoltRoutePath, authChecking, activeSession]);

  // ================================================================
  // NATIVE ANDROID / PWA HARDWARE BACK BUTTON MANAGER (V2 — HASH STACK)
  // Uses genuine user-activated unique hash entries (#r1, #r2...) so
  // Android Chrome / Installed PWA NEVER skips entries or closes early.
  // ================================================================
  const [childBackDepth, setChildBackDepth] = useState(0);
  const subBackHandlerRef = useRef(null);
  const historyDepthRef = useRef(0);
  const historySeqRef = useRef(0);
  const ignorePopCountRef = useRef(0);
  const handlingPopRef = useRef(false);
  const handleHardwareBackRef = useRef(() => false);

  const registerBackHandler = useCallback((fn) => {
    subBackHandlerRef.current = fn;
    return () => {
      if (subBackHandlerRef.current === fn) subBackHandlerRef.current = null;
    };
  }, []);

  const hasGlobalModalOpen = Boolean(
    confirmDialog ||
    showQuickSearch ||
    showAvatarPicker ||
    showTargetPicker ||
    legalModal ||
    showIosInstallModal ||
    quickLaunchOpen ||
    paywallTest ||
    passActivation ||
    (installSheetOpen && !activeSession)
  );

  // One history level represents one visible surface, not every piece of
  // React state. An exam workspace is one level (Practice + selected exam),
  // which prevents Android Back from landing in a phantom intermediate page.
  let currentNavDepth = 0;
  if (appState.user) {
    if (activeSession || scorecardAttempt) currentNavDepth = selectedExamId ? 2 : 1;
    else if (isOwner && isAdminMode) currentNavDepth = 1;
    else if (specialView) currentNavDepth = 1;
    else if (selectedExamId) currentNavDepth = 1;
    else if (activeTab !== 'home') currentNavDepth = 1;
    currentNavDepth += childBackDepth;
    if (isDrawerOpen) currentNavDepth += 1;
    if (hasGlobalModalOpen) currentNavDepth += 1;
  } else if (hasGlobalModalOpen) {
    currentNavDepth = 1;
  }

  // Always points to latest React state (zero stale closures!)
  handleHardwareBackRef.current = (targetHistoryIdx) => {
    // Priority 1: Global modals & Left Navigation Drawer
    if (confirmDialog) {
      setConfirmDialog(null);
      return true;
    }
    if (showQuickSearch) {
      setShowQuickSearch(false);
      return true;
    }
    if (showAvatarPicker) {
      setShowAvatarPicker(false);
      return true;
    }
    if (showTargetPicker) {
      setShowTargetPicker(false);
      return true;
    }
    if (legalModal) {
      setLegalModal(null);
      return true;
    }
    if (showIosInstallModal) {
      setShowIosInstallModal(false);
      return true;
    }
    if (passActivation) {
      setPassActivation(null);
      return true;
    }
    if (paywallTest) {
      setPaywallTest(null);
      return true;
    }
    if (quickLaunchOpen) {
      setQuickLaunchOpen(false);
      return true;
    }
    if (installSheetOpen && !activeSession) {
      dismissInstallSheet();
      return true;
    }
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      return true;
    }

    // Priority 2: Active screen's internal sub-navigation (Test Engine modals/guard, Exam folders/subjects/notes, Admin QuickEdit)
    if (typeof subBackHandlerRef.current === 'function') {
      // If user jumped directly from Home via a 1-tap shortcut (so history popped straight back to idx 0)
      // and is NOT in an active test, return cleanly to Home so 1 tap forward = 1 back press!
      if (targetHistoryIdx <= 0 && !activeSession && !scorecardAttempt && selectedExamId) {
        resetSubviewState();
        setActiveTab('home');
        return true;
      }
      const childHandled = subBackHandlerRef.current();
      if (childHandled) return true;
    }

    // Priority 3: Screen-level navigation stack
    if (activeSession) {
      setActiveSession(null);
      return true;
    }
    if (scorecardAttempt) {
      setScorecardAttempt(null);
      return true;
    }
    if (isOwner && isAdminMode) {
      resetSubviewState();
      setActiveTab('home');
      return true;
    }
    if (specialView) {
      resetSubviewState();
      setActiveTab('home');
      return true;
    }
    if (selectedExamId) {
      resetSubviewState();
      setActiveTab('home');
      return true;
    }
    if (appState.user && activeTab !== 'home') {
      setActiveTab('home');
      return true;
    }

    return false;
  };

  // Normalize initial history state without dropping OAuth callback tokens or fragments.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const baseUrl = window.location.pathname + window.location.search + window.location.hash;
    window.history.replaceState({ rankvoltIdx: 0, seq: 0 }, '', baseUrl);
    historyDepthRef.current = 0;
  }, []);

  // Push ONE genuine user-activated hash entry per forward step; pop back cleanly on inbuilt '<' buttons
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState || authChecking) return;

    if (handlingPopRef.current) {
      handlingPopRef.current = false;
      return;
    }

    if (currentNavDepth > historyDepthRef.current) {
      // A dock shortcut can move from Home straight to an exam workspace. Push
      // every semantic level, not just one, so the next Android Back lands on
      // a real state instead of re-rendering the same page or a blank frame.
      const stepsForward = currentNavDepth - historyDepthRef.current;
      for (let step = 0; step < stepsForward; step += 1) {
        const nextDepth = historyDepthRef.current + 1;
        const nextSeq = historySeqRef.current + 1;
        historyDepthRef.current = nextDepth;
        historySeqRef.current = nextSeq;
        window.history.pushState({ rankvoltIdx: nextDepth, seq: nextSeq, rankvoltRoute: true }, '', `${rankvoltRoutePath}#r${nextSeq}`);
      }
    } else if (currentNavDepth < historyDepthRef.current) {
      // User clicked an inbuilt Back button or Home tab -> keep browser history 100% synced!
      const stepsBack = historyDepthRef.current - currentNavDepth;
      historyDepthRef.current = currentNavDepth;
      ignorePopCountRef.current += 1;
      window.history.go(-stepsBack);
    }
  }, [currentNavDepth, authChecking, rankvoltRoutePath]);

  // Listen for Android hardware Back button / swipe-back gesture
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (event) => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }
      const nextIdx = typeof event?.state?.rankvoltIdx === 'number'
        ? event.state.rankvoltIdx
        : Math.max(0, historyDepthRef.current - 1);
      historyDepthRef.current = nextIdx;
      handlingPopRef.current = true;
      handleHardwareBackRef.current(nextIdx);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleResetDemoConfirm = () => {
    setIsDrawerOpen(false);
    setConfirmDialog({
      title: 'Reset My Progress?',
      message: 'This clears your attempts, XP, streak, mistakes, bookmarks, and daily goals back to zero. Published exams and tests stay intact.',
      confirmLabel: 'Reset Progress',
      danger: true,
      onConfirm: () => {
        const fresh = createFreshUserProgress();
        setAppState((prev) => ({
          ...prev,
          ...fresh,
          targetExamId: prev.targetExamId,
          hasSelectedExam: prev.hasSelectedExam
        }));
        if (appState.user && cloudStatus === 'live') {
          dbService.saveUserProfile(appState.user.uid, {
            ...fresh,
            user: appState.user,
            targetExamId: appState.targetExamId,
            hasSelectedExam: appState.hasSelectedExam
          });
        }
        setConfirmDialog(null);
        showToast('Progress reset to zero', 'info');
      }
    });
  };

  // Global ⌘K / Ctrl+K Spotlight Command Palette shortcut. Register only once:
  // two toggle handlers cancel each other and make the shortcut appear broken.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if ((e.metaKey || e.ctrlKey) && e.key?.toLowerCase() === 'k' && appState.user && !activeSession) {
        e.preventDefault();
        setShowQuickSearch((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appState.user, activeSession]);

  // Hydrate live Supabase leaderboard whenever the Olympic Podium view opens
  useEffect(() => {
    if (specialView !== 'leaderboard' || !appState.user) return undefined;
    let alive = true;
    dbService.fetchLeaderboard().then((rows) => {
      if (alive && Array.isArray(rows)) setCloudLeaderboard(rows);
    }).catch(() => {});
    return () => { alive = false; };
  }, [specialView, appState.user]);

  const openPowerTool = useCallback((toolId, payload) => {
    setIsDrawerOpen(false);
    setQuickLaunchOpen(false);
    if (toolId === 'revise') {
      selectPrimaryTab('revise');
      return;
    }
    if (toolId === 'note' && payload?.examId) {
      openExamSurface(payload.examId, 'notes');
      if (payload.noteId) setActiveNoteId(payload.noteId);
      return;
    }
    const normalizedTool = toolId === 'blitz' ? 'custom-test' : toolId;
    if (['custom-test', 'leaderboard', 'pass', 'refer', 'partner'].includes(normalizedTool)) {
      if (normalizedTool === 'partner' && !isPartner) {
        // Owner-granted tool only. Anyone else gets a toast, never the studio.
        void refreshPartnerAccess().then((res) => {
          if (res?.ok && res.status?.is_partner === true) {
            resetSubviewState();
            setIsAdminMode(false);
            setSpecialView('partner');
          } else {
            showToast?.('Partner Studio sirf approved creators ke liye hai.', 'info');
          }
        });
        return;
      }
      resetSubviewState();
      setIsAdminMode(false);
      setSpecialView(normalizedTool);
      // Opening the studio re-probes access so a just-promoted partner sees
      // live data on the first tap.
      if (normalizedTool === 'partner') void refreshPartnerAccess();
    }
  }, [openExamSurface, isPartner, refreshPartnerAccess, resetSubviewState, selectPrimaryTab, showToast]);

  // ================================================================
  // RENDER ROOT (CALM vs REWARD MOOD + MOTIONCONFIG FOR LITE/REDUCED)
  // ================================================================
  const currentMood = activeSession || (!selectedExamId && !specialView && !isAdminMode && activeTab === 'revise')
    ? 'calm'
    : scorecardAttempt
      ? 'reward'
      : 'default';

  return (
    <AppStateProvider value={{ appState, setAppState }}>
    <MotionConfig reducedMotion={appState.liteMode ? 'always' : 'user'}>
    <div
      data-theme={isDark ? 'dark' : 'light'}
      data-accent="sapphire"
      data-lite={appState.liteMode ? "true" : "false"}
      data-lang={uiLang}
      data-mood={currentMood}
      className="rankvolt-root min-h-screen w-full"
    >

      <ConfettiBurst active={showConfetti && !appState.liteMode} />
      <NetworkStatus />
      <UpdateReadyPill visible={updateReady} buildStamp={BUILD_STAMP} />
      <BrowserEnvBanner env={browserEnv} isDark={isDark} />

      {/* Public pages first — no login, no boot splash, instant paint. */}
      {publicInfoPage ? (
        <PublicInfoPage
          page={publicInfoPage}
          isDark={isDark}
          onBackHome={() => { try { window.location.assign('/'); } catch { window.location.href = '/'; } }}
        />
      ) : legalRouteDoc ? (
        <LegalPage
          initialDoc={legalRouteDoc}
          isDark={isDark}
          onBackHome={() => { try { window.location.assign('/'); } catch { window.location.href = '/'; } }}
        />
      ) : identityLoading ? (
        <UltraBootSplash isDark={isDark} />
      ) : !appState.user ? (
        <LoginScreen
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleIdToken={handleGoogleIdToken}
          signingIn={googleSigningIn}
          authError={googleSignInError}
          onOpenLegal={(which) => setLegalModal(which)}
          GoogleGIconComponent={GoogleGIcon}
          canInstall={canShowInstallSheet}
          isInstalledPwa={isInstalledPwa}
          onInstallApp={handleInstallApp}
        />
      ) : !appState.hasSelectedExam && !(isOwner && isAdminMode) ? (
        <ExamPicker
          user={appState.user}
          exams={appState.exams}
          tests={appState.tests}
          notes={appState.notes}
          isOwner={isOwner}
          isDark={isDark}
          canInstall={canShowInstallSheet}
          onInstallApp={handleInstallApp}
          onToggleTheme={toggleTheme}
          onConfirmExam={handleSelectOnboardingExam}
          onOpenAdmin={() => setIsAdminMode(true)}
          onSignOut={handleRequestSignOut}
        />
      ) : activeSession && activeSessionAccess ? (
        /* CBT TEST / PRACTICE ENGINE */
        <TestEngineScreen
          session={activeSession}
          registerBackHandler={registerBackHandler}
          onBackDepthChange={setChildBackDepth}
          isDark={isDark}
          contentLang={uiLang}
          onToggleTheme={toggleTheme}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onExit={() => setActiveSession(null)}
          canPersist={canPersistActiveTest}
          onSaveExit={(snapshot) => {
            if (!snapshot || catalogCleanupBlockRef.current
              || authUidRef.current !== (appState.user?.uid || null)) return;
            setUnfinishedTest(snapshot);
            setActiveSession(null);
          }}
          onSubmit={handleCompleteTest}
          showToast={showToast}
        />
      ) : scorecardAttempt ? (
        /* POST-TEST SCORECARD & SOLUTIONS */
        <ScorecardScreen
          attempt={scorecardAttempt}
          test={appState.tests.find((t) => t.id === scorecardAttempt.testId) || (lastCompletedTest?.id === scorecardAttempt.testId ? lastCompletedTest : undefined)}
          isDark={isDark}
          contentLang={uiLang}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onBack={() => setScorecardAttempt(null)}
          RankConduitComponent={RankConduit}
          userId={appState.user?.uid || null}
          onRetake={() => {
            const t = appState.tests.find((x) => x.id === scorecardAttempt.testId)
              || (lastCompletedTest?.id === scorecardAttempt.testId ? lastCompletedTest : null);
            if (t) startTestSession(t, 'timed', 'home');
          }}
          onJumpToChapterBlocks={handleJumpToChapterBlocks}
        />
      ) : (
        /* AUTHENTICATED SHELL */
        <div className={`min-h-screen flex flex-col ${!isAdminMode ? 'lg:pl-64' : ''}`}>
          {/* Desktop Sidebar (w-64) */}
          {!isAdminMode && (
            <LeftRail
              navTabs={NAV_TABS}
              activeTab={activeTab}
              selectedExamId={selectedExamId}
              specialView={specialView}
              mistakesCount={appState.mistakes.length}
              isDark={isDark}
              hasPass={hasActivePass}
              passPending={Boolean(appState.user) && !subscriptionSettled}
              isPartner={isPartner}
              tUi={tUi}
              userName={appState.user?.displayName || appState.user?.name || appState.user?.firstName}
              userMeta={targetExam?.shortName || 'Aspiring Officer'}
              avatarId={appState.avatarId}
              onOpenProfile={() => selectPrimaryTab('insights')}
              onSelectTab={selectPrimaryTab}
              onOpenDrawer={() => setIsDrawerOpen(true)}
              onOpenTool={openPowerTool}
              onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
            />
          )}

          {/* Ultra Pro Max Top Architectural Header */}
          <TopBar
            appState={appState}
            targetExam={targetExam}
            navTabs={NAV_TABS}
            activeTab={activeTab}
            selectedExamId={selectedExamId}
            specialView={specialView}
            isAdminMode={isAdminMode}
            isOwner={isOwner}
            isDark={isDark}
            uiLang={uiLang}
            tUi={tUi}
            onOpenDrawer={() => setIsDrawerOpen(true)}
            onSelectTab={selectPrimaryTab}
            onOpenTargetPicker={() => setShowTargetPicker(true)}
            onOpenSearch={() => setShowQuickSearch(true)}
            onOpenLeaderboard={() => openPowerTool('leaderboard')}
            onToggleUiLang={toggleUiLang}
            onToggleTheme={toggleTheme}
            onToggleAdmin={() => {
              const nextAdminMode = !isAdminMode;
              resetSubviewState();
              setIsAdminMode(nextAdminMode);
              if (!nextAdminMode) setActiveTab('home');
            }}
            hasPass={hasPaidPass}
            passEndsAt={passState.endsAt}
            onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
            onOpenProfile={() => selectPrimaryTab('insights')}
            onOpenAvatarPicker={() => setShowAvatarPicker(true)}
            onOpenNotifications={() => selectPrimaryTab('home')}
            notificationCount={globalAnnouncement && globalAnnouncement.active && globalAnnouncement.id !== dismissedAnnouncementId ? 1 : 0}
            CharacterAvatarComponent={CharacterAvatar}
            canInstall={canShowInstallSheet}
            onInstallApp={handleInstallApp}
            soundMuted={soundMuted}
            onToggleSound={handleToggleSound}
          />

          {/* Main Content Area — tighter top spacing brings the Student Dashboard card higher above the fold. */}
          <main
            data-scroll-container="active"
            className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-2.5 sm:pt-4 pb-32"
            style={{ paddingBottom: 'calc(8rem + env(safe-area-inset-bottom))' }}
          >
            {previewAsFreeStudent ? <div className="rk-inset rounded-2xl px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-2" role="status"><span className="text-xs font-extrabold">FREE STUDENT PREVIEW · content gates are active</span><button type="button" className="rk-btn-primary rounded-full px-4 min-h-[44px] text-xs font-extrabold" onClick={() => { setPreviewAsFreeStudent(false); setIsAdminMode(true); }}>Return to Admin</button></div> : null}
            <SectionErrorBoundary>
            {specialView === 'custom-test' || specialView === 'blitz' ? (
              <CustomTestBuilder
                tests={appState.tests}
                exams={appState.exams}
                targetExam={targetExam}
                isDark={isDark}
                contentLang={uiLang}
                hasPass={hasActivePass}
                passSettings={passSettings}
                cacheScope={catalogScope}
                onBack={() => setSpecialView(null)}
                onOpenPass={() => setSpecialView('pass')}
                onLaunchCustomTest={(customTest, mode) => startTestSession(customTest, mode, 'home')}
                showToast={showToast}
              />
            ) : specialView === 'leaderboard' ? (
              <UltraLeaderboardScreen
                appState={appState}
                cloudLeaderboard={cloudLeaderboard}
                rankTier={rankTier}
                targetExam={targetExam}
                isDark={isDark}
                onBack={() => setSpecialView(null)}
                onLaunchBlitz={() => setSpecialView('custom-test')}
                helpers={{ getISOWeekKey, getWeeklyResetCountdown }}
                CharacterAvatarComponent={CharacterAvatar}
              />
            ) : specialView === 'refer' ? (
              <ReferEarnScreen
                user={appState.user}
                referralCode={appState.user?.referralCode || ''}
                proExpiresAt={appState.user?.proExpiresAt || null}
                freeDaysEarned={appState.user?.freeReferralDaysEarned || 0}
                onBack={() => setSpecialView(null)}
                onOpenPass={() => setSpecialView('pass')}
                showToast={showToast}
              />
            ) : specialView === 'partner' ? (
              <PartnerStudioScreen
                onBack={() => setSpecialView(null)}
                showToast={showToast}
                partnerAccess={partnerAccess}
                onRefreshAccess={refreshPartnerAccess}
              />
            ) : specialView === 'pass' ? (
              <PassScreen
                settings={passSettings}
                onOpenLegal={(which) => setLegalModal(which)}
                hasPass={hasPaidPass}
                isOwnerBypass={isOwnerBypass}
                daysLeft={passState.daysLeft || 0}
                endsAt={passState.endsAt || null}
                passEndsAt={passState.endsAt || null}
                referredByCode={appState.user?.referredByCode || null}
                onBack={() => setSpecialView(null)}
                onCheckout={(plan, opts = {}) => {
                  return openRazorpayCheckout({
                    plan,
                    user: {
                      name: appState.user?.displayName || '',
                      email: appState.user?.email || '',
                      contact: appState.user?.phone || appState.user?.contact || '',
                    },
                    appliedCode: opts?.appliedCode || null,
                    onStage: opts?.onStage,
                    onVerifying: (verifyingNow) => {
                      if (verifyingNow) showToast('Payment done — verifying…', 'info');
                    },
                  }).then((result) => {
                    if (result.ok) {
                      finishPassActivation(result, plan);
                    } else if (result.reason === 'not_configured') showToast('Online checkout opens soon — founding prices locked.', 'info');
                    else if (result.reason === 'invalid_code') showToast('That code is no longer valid — remove it and try again.', 'info');
                    else if (result.reason === 'dismissed') showToast('Checkout cancelled — no charge made.', 'info');
                    else showToast('Payment could not be completed. If an amount was debited, your Pass activates within a few minutes.', 'info');
                    return result;
                  });
                }}
              />
            ) : isOwner && isAdminMode ? (
              <React.Suspense
                fallback={<div aria-busy="true" className="min-h-[42vh] p-4 space-y-3"><div className="h-7 w-2/5 rounded-xl animate-pulse bg-[var(--rk-surface-2)]" /><div className="h-24 rounded-2xl animate-pulse bg-[var(--rk-surface-2)]" /><div className="h-24 rounded-2xl animate-pulse bg-[var(--rk-surface-2)]" /></div>}
              >
                <LazyOwnerAdminStudio
                  appState={appState}
                  registerBackHandler={registerBackHandler}
                  onBackDepthChange={setChildBackDepth}
                  setAppState={setAppState}
                  cloudStatus={cloudStatus}
                  globalAnnouncement={globalAnnouncement}
                  setGlobalAnnouncement={setGlobalAnnouncement}
                  onRefreshCloud={() => refreshCloudCatalog(true)}
                  isDark={isDark}
                  showToast={showToast}
                  setConfirmDialog={setConfirmDialog}
                  onPreviewAsFreeStudent={() => { setPreviewAsFreeStudent(true); setIsAdminMode(false); setActiveTab('home'); showToast('Free-student preview active. Use the banner to return to Admin.', 'info'); }}
                  CharacterAvatarComponent={CharacterAvatar}
                  adminData={{
                    INITIAL_EXAMS,
                    EXAM_CHAPTER_REGISTRY,
                    validateTestJson,
                    validateNoteJson,
                    buildChapter5SetPrompt,
                    buildChapterNotePrompt
                  }}
                />
              </React.Suspense>
            ) : resolvedSelectedExamId ? (
              <ExamWorkspace
                exam={resolvedSelectedExam}
                externalJump={workspaceJump}
                registerBackHandler={registerBackHandler}
                onBackDepthChange={setChildBackDepth}
                tests={appState.tests.filter((t) => t.exam_id === resolvedSelectedExamId)}
                notes={appState.notes.filter((n) => n.exam_id === resolvedSelectedExamId)}
                attempts={appState.attempts}
                bookmarkedNotes={appState.bookmarkedNotes}
                catalogEmpty={catalogEmpty}
                isOwner={isOwner}
                hasPass={hasActivePass}
                cacheAccountKey={appState.user?.uid || 'guest'}
                passSettings={passSettings}
                contentLang={uiLang}
                onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
                onOpenOwnerStudio={() => setIsAdminMode(true)}
                onToggleBookmark={handleToggleBookmarkNote}
                innerTab={examInnerTab}
                setInnerTab={(tab) => {
                  setExamInnerTab(tab);
                  setExamInitialFolder(null);
                  setActiveNoteId(null);
                }}
                initialFolder={examInitialFolder}
                activeNoteId={activeNoteId}
                setActiveNoteId={setActiveNoteId}
                isDark={isDark}
                onBack={() => selectPrimaryTab('home')}
                onStartTest={(test, mode) => startTestSession(test, mode, 'exam')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onRequestContentAccess={(content, context) => {
                  const contentType = context?.contentType || content.content_type || content.contentType;
                  const allowed = canStartTest(content, {
                    hasPass: hasPassForContent,
                    isOwner: isOwnerBypass,
                  });
                  if (!allowed) {
                    setPaywallTest(stripContentPayload({
                      ...content,
                      ...context,
                      category: contentType === 'note' ? 'Notes' : content.category,
                      content_type: contentType,
                      title: content.chapter || content.title || 'Premium study content',
                    }));
                    return false;
                  }
                  return true;
                }}
                onNotify={() => showToast(`We’ll notify you when ${resolvedSelectedExam?.name || targetExam?.name || 'this exam'} papers go live.`, 'info')}
                showToast={showToast}
                revisedNotes={appState.revisedNotes || []}
                onToggleRevised={handleToggleRevised}
                onNoteReadComplete={(noteId) => {
                  if ((appState.rewardedNoteIds || []).includes(noteId)) return;
                  setAppState((prev) => ({
                    ...prev,
                    rewardedNoteIds: [...(prev.rewardedNoteIds || []), noteId],
                    xp: (prev.xp || 0) + 20,
                    dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g2' ? { ...g, done: true } : g))
                  }));
                  // Note-read rewards are not server-verified attempt rewards.
                  // Keep them on this device instead of uploading a local total.
                  showToast('Chapter revised! +20 XP · saved on this device', 'success');
                }}
              />
            ) : activeTab === 'home' ? (
              <MissionCockpit
                hydrated={!authChecking}
                catalogEmpty={catalogEmpty}
                isOwner={isOwner}
                isOwnerBypass={isOwnerBypass}
                onOpenOwnerStudio={() => setIsAdminMode(true)}
                appState={appState}
                setAppState={setAppState}
                targetExam={targetExam}
                isDark={isDark}
                uiLang="en"
                contentLang={uiLang}
                hasPass={hasActivePass}
                passPending={Boolean(appState.user) && !subscriptionSettled}
                passDaysLeft={passState.daysLeft || 0}
                passEndsAt={passState.endsAt || null}
                onOpenExam={openExamSurface}
                onOpenTool={openPowerTool}
                rankTier={rankTier}
                showToast={showToast}
                onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
                passSettings={passSettings}
                showPassPromo={!hasActivePass}
                onStartTest={(test, mode) => startTestSession(test, mode, 'home')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onGoRevise={() => selectPrimaryTab('revise')}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                globalAnnouncement={globalAnnouncement && globalAnnouncement.active && globalAnnouncement.id !== dismissedAnnouncementId ? globalAnnouncement : null}
                onDismissAnnouncement={() => globalAnnouncement?.id && setDismissedAnnouncementId(globalAnnouncement.id)}
                unfinishedTest={resumeCandidate}
                onResumeUnfinished={resumeUnfinishedTest}
                onDiscardUnfinished={discardActiveRecovery}
                showInstallBanner={canShowInstallSheet && !installBannerDismissed && !installSheetOpen}
                onInstallApp={handleInstallApp}
                onDismissInstallBanner={dismissHomeInstallBanner}
                helpers={{
                  getLocalDateKey,
                  isSubjectWisePyq,
                  compareFullPyqs,
                  compareSubjectWisePyqs,
                  getTestAttemptSummary,
                  getEffectiveMarking,
                  formatCleanTestTitle,
                  getTestQuestionCount,
                  extractQuestionSubject
                }}
              />
            ) : activeTab === 'exams' ? (
              <ExamDirectory
                exams={appState.exams}
                tests={appState.tests}
                notes={appState.notes}
                attempts={appState.attempts}
                targetExamId={appState.targetExamId}
                isDark={isDark}
                onOpenExam={(examId, innerTab = 'pyq', folder = null) => openExamSurface(examId, innerTab || 'pyq', folder)}
                onSetTarget={(examId) => {
                  const found = appState.exams.find((e) => e.id === examId);
                  setAppState((prev) => ({ ...prev, targetExamId: examId, hasSelectedExam: true }));
                  if (found) showToast(`Active exam set to ${found.name}`, 'success');
                }}
                onBack={() => selectPrimaryTab('home')}
              />
            ) : activeTab === 'revise' ? (
              <ReviseSuperHub
                appState={appState}
                setAppState={setAppState}
                segment={reviseSegment}
                setSegment={setReviseSegment}
                isDark={isDark}
                showToast={showToast}
                catalogEmpty={catalogEmpty}
                hasPass={hasActivePass}
                onMasterMistake={(itemKey) => {
                  const todayKey = getLocalDateKey();
                  const alreadyRewarded = (appState.masteredMistakeKeys || []).includes(itemKey);
                  const curWeek = getISOWeekKey();
                  const prevEntry = (appState.mistakes || []).find((m) => m.key === itemKey) || null;
                  if (appState.user) {
                    // Optimistic with rollback: a failed Vault delete restores
                    // the entry. The local mastery reward is never uploaded.
                    void dbService.syncMistake({ add: false, key: itemKey }).then((ok) => {
                      if (ok === false) {
                        setAppState((prev) => ({
                          ...prev,
                          mistakes: prevEntry ? [prevEntry, ...prev.mistakes.filter((m) => m.key !== itemKey)] : prev.mistakes,
                          masteredMistakeKeys: alreadyRewarded ? (prev.masteredMistakeKeys || []) : (prev.masteredMistakeKeys || []).filter((k) => k !== itemKey),
                          xp: alreadyRewarded ? (prev.xp || 0) : Math.max(0, (prev.xp || 0) - 15),
                          weeklyXp: alreadyRewarded ? (prev.weeklyXp || 0) : Math.max(0, (prev.weeklyXp || 0) - 15)
                        }));
                        showToast('Could not sync — mistake restored to your Vault. Check your connection and try again.', 'error');
                        return;
                      }
                    });
                  }
                  setAppState((prev) => {
                    const prevToday = prev.mistakesClearedDate === todayKey ? (prev.mistakesClearedToday || 0) : 0;
                    const nextCleared = prevToday + 1;
                    const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
                    return {
                      ...prev,
                      mistakes: prev.mistakes.filter((m) => m.key !== itemKey),
                      masteredMistakeKeys: alreadyRewarded ? (prev.masteredMistakeKeys || []) : [...(prev.masteredMistakeKeys || []), itemKey],
                      mistakesClearedToday: nextCleared,
                      mistakesClearedDate: todayKey,
                      xp: alreadyRewarded ? (prev.xp || 0) : (prev.xp || 0) + 15,
                      weeklyXp: alreadyRewarded ? baseWeekly : baseWeekly + 15,
                      weekKey: curWeek,
                      dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g3' ? { ...g, done: nextCleared >= 2 } : g))
                    };
                  });
                  showToast(alreadyRewarded ? 'Mistake cleared!' : '+15 XP • Mistake Mastered · saved on this device', 'success');
                }}
                onOpenNote={(examId, noteId) => {
                  openExamSurface(examId, 'notes');
                  setActiveNoteId(noteId);
                }}
                onExploreShortNotes={() => openExamSurface(targetExam.id, 'notes')}
                onPracticeMistakes={async (filteredMistakes) => {
                  if (!Array.isArray(filteredMistakes) || filteredMistakes.length === 0) return;
                  const requestUid = appState.user?.uid || null;
                  const requestGeneration = authGenerationRef.current;
                  const requestScope = catalogScopeRef.current;
                  const isCurrentRequest = () => isAuthWorkCurrent(requestUid, requestGeneration)
                    && (!requestScope || catalogScopeRef.current === requestScope);
                  if (!isCurrentRequest()) return;
                  const catalog = Array.isArray(appState.tests) ? appState.tests : [];
                  const sourceRows = new Map(catalog.map((row) => [row?.id, row]));
                  const sourceIds = getMistakeSourceTestIds(filteredMistakes);
                  try {
                    await Promise.all(sourceIds.map(async (sourceId) => {
                      const source = sourceRows.get(sourceId);
                      if (!source) return;
                      try {
                        // Cloud drills always load the current original payload;
                        // embedded catalog data is only an offline fallback.
                        const questions = APP_CONFIG.SUPABASE_ENABLED
                          ? await dbService.fetchTestQuestions(
                            sourceId,
                            source.version ?? 'latest',
                            null,
                            requestScope,
                            source,
                            isCurrentRequest,
                            { admin: isOwnerBypass === true },
                          )
                          : (Array.isArray(source.questions) ? source.questions : null);
                        if (!isCurrentRequest()) return;
                        if (Array.isArray(questions)) {
                          sourceRows.set(sourceId, { ...source, questions });
                        } else {
                          sourceRows.set(sourceId, { ...source, questions: [] });
                        }
                      } catch {
                        if (isCurrentRequest()) sourceRows.set(sourceId, { ...source, questions: [] });
                      }
                    }));
                    if (!isCurrentRequest()) return;
                    const { test: virtualTest, skipped } = buildMistakePracticeTest(
                      filteredMistakes,
                      [...sourceRows.values()],
                      { hasPass: hasPassForContent, isOwner: isOwnerBypass },
                    );
                    if (!virtualTest) {
                      showToast('No vault questions have an accessible original source payload. The vault entries were kept.', 'info');
                      return;
                    }
                    if (skipped > 0) {
                      showToast(`${skipped} vault ${skipped === 1 ? 'entry was' : 'entries were'} skipped because its source is unavailable or locked.`, 'info');
                    }
                    await startTestSession(virtualTest, 'practice', 'revise');
                  } catch {
                    if (isCurrentRequest()) {
                      showToast('Could not build this vault drill from original sources. Please try again.', 'error');
                    }
                  }
                }}
              />
            ) : activeTab === 'insights' ? (
              <ProfileScreen
                appState={appState}
                isOwner={isOwner}
                isPartner={isPartner}
                partnerAccess={partnerAccess}
                onOpenPartner={() => openPowerTool('partner')}
                targetExam={targetExam}
                isDark={isDark}
                uiLang={uiLang}
                liteMode={appState.liteMode}
                onToggleTheme={toggleTheme}
                onToggleUiLang={toggleUiLang}
                onToggleLiteMode={toggleLiteMode}
                onInstallApp={handleInstallApp}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onOpenAvatarPicker={() => setShowAvatarPicker(true)}
                onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
                onOpenLeaderboard={() => openPowerTool('leaderboard')}
                onOpenLegal={(which) => setLegalModal(which)}
                onLaunchWeakDrill={async (weakTopic) => {
                  const requestUid = appState.user?.uid || null;
                  const requestGeneration = authGenerationRef.current;
                  const requestScope = catalogScopeRef.current;
                  const isCurrentRequest = () => isAuthWorkCurrent(requestUid, requestGeneration)
                    && (!requestScope || catalogScopeRef.current === requestScope);
                  if (!isCurrentRequest()) return;
                  try {
                    const drill = await buildWeakDrill({
                      tests: appState.tests,
                      subject: weakTopic,
                      examId: targetExam.id,
                      // Use stable row metadata, never the filtered array position.
                      // The same context is reused for the drill's is_free decision.
                      contextForTest: (test) => test.accessContext || getContentAccessContext(test),
                      isUnlocked: (test) => canStartTest(test, {
                        hasPass: hasPassForContent,
                        isOwner: isOwnerBypass,
                        publishedTests: Array.isArray(appState.tests) ? appState.tests : [test],
                      }),
                      isFree: (test) => canStartTest(test, {
                        hasPass: false,
                        isOwner: false,
                        publishedTests: Array.isArray(appState.tests) ? appState.tests : [test],
                      }),
                      loadQuestions: async (test) => {
                        if (test.questions?.length) return test.questions;
                        return Promise.race([
                          dbService.fetchTestQuestions(test.id, test.version ?? 'latest', null, requestScope, test, isCurrentRequest),
                          new Promise((resolve) => { window.setTimeout(() => resolve(null), 12000); }),
                        ]);
                      },
                    });
                    if (!isCurrentRequest()) return;
                    if (!drill) {
                      showToast('No questions found for this topic yet', 'info');
                      return;
                    }
                    await startTestSession(drill, 'practice', 'insights');
                  } catch {
                    if (isCurrentRequest()) showToast('Could not build this subject drill. Please try again.', 'error');
                  }
                }}
                onExportMyData={handleExportMyData}
                onDeleteAccount={() => {
                  setConfirmDialog({
                    title: 'Delete My Account & Data?',
                    message: 'This permanently deletes your RankVolt cloud profile, attempts, mistakes, XP, and leaderboard entry (DPDP Act right to erasure).',
                    confirmLabel: 'Delete Permanently',
                    danger: true,
                    onConfirm: async () => {
                      const deleteUid = appState.user?.uid || authUidRef.current || null;
                      const deleteAuthGeneration = authGenerationRef.current;
                      const isDeleteCurrent = () => isAuthWorkCurrent(deleteUid, deleteAuthGeneration);
                      try {
                        const cloudDeleted = deleteUid
                          ? await dbService.deleteUserAccountData(deleteUid)
                          : false;
                        // Do not sign out or clear a different account if identity
                        // changed while the cloud deletion was pending. The normal
                        // sign-out path performs the guarded recovery/cache cleanup.
                        if (!isDeleteCurrent()) return;
                        setConfirmDialog(null);
                        const signedOut = await handleSignOut();
                        if (!signedOut) return;
                        showToast(
                          cloudDeleted
                            ? 'Account data deleted cleanly'
                            : 'Local data cleared. Secure cloud erasure needs the server deletion workflow.',
                          'info'
                        );
                      } catch (err) {
                        if (isDeleteCurrent()) {
                          showToast(`Could not delete cloud data: ${err?.message || 'Error'}`, 'error');
                        }
                      }
                    }
                  });
                }}
                onSignOut={handleRequestSignOut}
                onResetProgress={handleResetDemoConfirm}
              />
            ) : activeTab === 'practice' ? (
              <SculptedEmptyState
                icon={Target}
                kicker="PRACTICE"
                title="Choose an exam to start practicing"
                description="Your target-exam context is preserved. Open Home to switch exams or try Practice again when the catalog is available."
                actionLabel="Open Home"
                onAction={() => selectPrimaryTab('home')}
              />
            ) : (
              <SculptedEmptyState
                icon={RefreshCw}
                kicker="RankVolt · RECOVERED"
                title="This workspace was reset safely"
                description="Choose a primary tab to continue. Your cached catalog and progress remain intact."
                actionLabel="Open Home"
                onAction={() => selectPrimaryTab('home')}
              />
            )}
            </SectionErrorBoundary>
          </main>

          {/* 5-SLOT FLOATING MOBILE DOCK: Center Gold PASS Orb (Non-Pass) → Functional Quick-Launch Orb (Pass Holders) */}
          {!isAdminMode && (
            <>
              <MobileDock
                navTabs={NAV_TABS}
                activeTab={activeTab}
                selectedExamId={selectedExamId}
                specialView={specialView}
                mistakesCount={appState.mistakes.length}
                isDark={isDark}
                hasPass={hasActivePass}
                passPending={Boolean(appState.user) && !subscriptionSettled}
                tUi={tUi}
                quickMenuOpen={quickLaunchOpen}
                onToggleQuickMenu={() => setQuickLaunchOpen((v) => !v)}
                onOpenPass={() => { resetSubviewState(); setSpecialView('pass'); }}
                onSelectTab={selectPrimaryTab}
              />
              <ResumeSheet
                open={quickLaunchOpen}
                onClose={() => setQuickLaunchOpen(false)}
                isDark={isDark}
                targetExam={targetExam}
                unfinishedTest={resumeCandidate}
                mistakesCount={appState.mistakes.length}
                onResumeUnfinished={resumeUnfinishedTest}
                onDiscard={discardActiveRecovery}
                onOpenExam={openExamSurface}
                onOpenTool={openPowerTool}
                onGoRevise={() => selectPrimaryTab('revise')}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
              />
            </>
          )}

          {/* UPPER-LEFT FULL SLIDE-OUT CRYSTAL NAVIGATION DRAWER */}
          <AnimatePresence>
          {isDrawerOpen && (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 bg-black/45 flex"
              onClick={() => setIsDrawerOpen(false)}
            >
              <m.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="rv-menu-drawer rounded-l-none rounded-r-rk-lg w-[314px] max-w-[86vw] h-full flex flex-col overflow-hidden border-r"
                style={{
                  willChange: 'transform',
                  backgroundColor: isDark
                    ? 'var(--rv-drawer-dark-bg, #090C14)'
                    : 'var(--rv-drawer-light-bg, #FFFFFF)',
                  borderColor: 'var(--rk-border)',
                  boxShadow: '24px 0 60px -16px rgba(0, 0, 0, 0.55)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top Profile + XP Tier + Target Exam Strip */}
                <div className="rk-soft-hero rv-drawer-profile rounded-none rounded-tr-rk-lg p-4 space-y-2.5 shrink-0">
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--rk-border)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <RankVoltLogo size={26} className="rounded-[7px]" alt="RankVolt" />
                      <div className="min-w-0">
                        <p className="font-display rk-micro text-[var(--rk-ink)] leading-tight">
                          RankVolt
                        </p>
                        <p className="rk-micro text-[var(--rk-muted)] mt-0.5 truncate">
                          Officer CBT Command
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); }}
                      aria-label="Close navigation drawer"
                      className="w-11 h-11 rounded-full bg-[var(--rk-surface-2)] text-[var(--rk-ink)] flex items-center justify-center shrink-0 hover:bg-white/20"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowAvatarPicker(true); }}
                      className="flex items-center gap-2.5 min-w-0 text-left group flex-1 min-h-[48px]"
                      title="Switch 3D Officer Character"
                    >
                      <div className="relative shrink-0">
                        <CharacterAvatar
                          avatarId={resolveCharacterAvatarId(appState.avatarId)}
                          size={46}
                          shape="rounded"
                          fallbackInitial={getUserInitials(appState.user.displayName || appState.user.photoInitial)}
                        />
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--rk-action)] border-2 border-[var(--rk-bg-0)] flex items-center justify-center text-[var(--rk-action-text)] shadow-sm">
                          <Edit3 size={10} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="rv-drawer-name text-[13px] font-bold text-[var(--rk-ink)] truncate group-hover:text-[var(--rk-accent)] transition-colors">{appState.user.displayName}</p>
                        <p className="rv-drawer-email text-[var(--rk-type-xs)] text-[var(--rk-muted)] truncate leading-snug" title={appState.user.email || undefined}>{appState.user.email || 'Aspirant'}</p>
                        <p className="rv-drawer-character-action text-[var(--rk-type-xs)] font-semibold text-[var(--rk-gold-ink)] mt-0.5">Change 3D character</p>
                      </div>
                    </button>
                  </div>

                  {/* Quick Target Exam Chip inside Drawer */}
                  {targetExam && (
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowTargetPicker(true); }}
                      className="rv-drawer-exam-switcher w-full min-h-[44px] px-3 py-1.5 rounded-rk-sm bg-[var(--rk-surface-2)] hover:bg-[var(--rk-surface-3)] border border-[var(--rk-border)] flex items-center justify-between gap-2 text-[var(--rk-type-xs)] transition-colors max-lg:text-[var(--rk-ink)]"
                    >
                      <span className="flex items-center gap-1.5 font-bold text-[var(--rk-ink)]">
                        <Target size={12} className="text-[var(--rk-bento-accent)] shrink-0 max-lg:text-[var(--rk-accent)]" />
                        <span className="break-words text-left">{targetExam.name}</span>
                      </span>
                      <span className="text-[var(--rk-type-xs)] font-bold text-[var(--rk-bento-accent)] shrink-0 max-lg:text-[var(--rk-accent)]">Switch ›</span>
                    </button>
                  )}

                  <div className="rv-drawer-meta flex items-center justify-between gap-2 rk-micro font-bold">
                    <span className="text-[var(--rk-ink-2)] font-mono-num">
                      LVL {rankTier.level} • {rankTier.name} • {(appState.xp || 0).toLocaleString()} XP
                    </span>
                    <span className="bg-[var(--rk-bento-soft)] text-[var(--rk-ink)] border border-[var(--rk-border)] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 font-mono-num max-lg:bg-[var(--rk-accent-soft)]">
                      <Flame size={11} /> {formatCount(appState.streakDays, 'day')}
                    </span>
                  </div>
                  <div className="rv-drawer-progress w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(8, rankTier.progress)}%`,
                        background: 'linear-gradient(90deg, var(--rk-action), var(--rk-gold-bright))'
                      }}
                    />
                  </div>
                </div>

                {/* Scrollable Drawer Sections (100% Unified Platinum Sapphire / NOVA Obsidian Tokens) */}
                <div className="rv-menu-drawer-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3.5">
                  {/* Section 1: Study Hub */}
                  <div className="space-y-1">
                    <p className="rv-drawer-section-label px-3 rk-micro text-[var(--rk-muted)]">Study Hub</p>
                    {[
                      { label: 'Home Dashboard', icon: Home, active: activeTab === 'home' && !selectedExamId && !specialView, onClick: () => { playTick(); selectPrimaryTab('home'); } },
                      { label: 'Practice', icon: BookOpen, active: activeTab === 'practice' && !selectedExamId && !specialView, onClick: () => { playTick(); selectPrimaryTab('practice'); } },
                      { label: `All Exams (${appState.exams.length} Defence & Aviation)`, icon: Compass, active: activeTab === 'exams' && !selectedExamId && !specialView, onClick: () => { playTick(); selectPrimaryTab('exams'); } },
                      { label: 'Chapter-Wise Mocks', icon: Play, active: Boolean(selectedExamId) && examInnerTab === 'mock' && !specialView, onClick: () => { playTick(); openExamSurface(targetExam.id, 'mock', 'chapter'); } },
                      { label: 'PYQ Vault', icon: BookOpen, active: Boolean(selectedExamId) && examInnerTab === 'pyq' && !specialView, onClick: () => { playTick(); openExamSurface(targetExam.id, 'pyq'); } },
                      { label: 'Short Notes Library', icon: FileText, active: Boolean(selectedExamId) && examInnerTab === 'notes' && !specialView, onClick: () => { playTick(); openExamSurface(targetExam.id, 'notes'); } },
                      { label: 'Flashcards', icon: Sparkles, active: Boolean(selectedExamId) && examInnerTab === 'cards' && !specialView, onClick: () => { playTick(); openExamSurface(targetExam.id, 'cards'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`rv-drawer-row w-full min-h-[40px] px-2.5 py-1.5 rounded-[10px] flex items-center justify-between gap-2 text-[12px] font-semibold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={15} className="text-[var(--rk-accent)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.active && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 2: Power Tools & Revision */}
                  <div className="space-y-1">
                    <p className="rv-drawer-section-label px-3 rk-micro text-[var(--rk-muted)]">Power Tools &amp; Revision</p>
                    {[
                      { label: 'Refer & Earn Free Pro', icon: Gift, active: specialView === 'refer', badge: 'FREE PRO', onClick: () => { playTick(); openPowerTool('refer'); } },
                      ...(isPartner ? [{ label: 'Partner Studio', icon: Briefcase, active: specialView === 'partner', badge: 'CREATOR', onClick: () => { playTick(); openPowerTool('partner'); } }] : []),
                      { label: 'Custom Test Studio', icon: SlidersHorizontal, active: specialView === 'custom-test' || specialView === 'blitz', badge: 'NEW', onClick: () => { playTick(); openPowerTool('custom-test'); } },
                      { label: 'Weekly Rankers Podium', icon: Trophy, active: specialView === 'leaderboard', badge: null, onClick: () => { playTick(); openPowerTool('leaderboard'); } },
                      { label: 'Mistake Vault', icon: AlertTriangle, active: activeTab === 'revise' && reviseSegment === 'mistakes' && !specialView, badge: appState.mistakes.length > 0 ? String(appState.mistakes.length) : null, onClick: () => { playTick(); selectPrimaryTab('revise'); } },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`rv-drawer-row w-full min-h-[40px] px-2.5 py-1.5 rounded-[10px] flex items-center justify-between gap-2 text-[12px] font-semibold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={15} className="text-[var(--rk-gold-ink)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.badge && (
                            <span className="rk-pill-gold rk-micro font-mono-num px-1.5 py-0.5 rounded-full shrink-0">{row.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 3: Progress & Community */}
                  <div className="space-y-1">
                    <p className="rv-drawer-section-label px-3 rk-micro text-[var(--rk-muted)]">Progress &amp; Community</p>
                    <button
                      type="button"
                      onClick={() => { playTick(); selectPrimaryTab('insights'); }}
                      className={`rv-drawer-row w-full min-h-[40px] px-2.5 py-1.5 rounded-[10px] flex items-center justify-between gap-2 text-[12px] font-semibold transition-colors border ${
                        activeTab === 'insights' && !specialView
                          ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                          : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <BarChart3 size={15} className="text-[var(--rk-accent)] shrink-0" />
                        <span>Stats</span>
                      </span>
                      {activeTab === 'insights' && !specialView && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => { playTick(); resetSubviewState(); setSpecialView('pass'); setIsDrawerOpen(false); }}
                      aria-current={specialView === 'pass' ? 'page' : undefined}
                      className={`rv-menu-item rv-drawer-row w-full min-h-[40px] px-2.5 py-1.5 rounded-[10px] flex items-center justify-between gap-2 text-[12px] font-semibold transition-colors border ${specialView === 'pass' ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]' : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'}`}
                    >
                      <span className="flex items-center gap-3 min-w-0"><ShieldCheck size={15} className="text-[var(--rk-gold-ink)] shrink-0" /><span>RankVolt Pass</span></span>
                      <span className="rv-menu-pass-badge">PRO</span>
                    </button>
                  </div>

                  {/* Section 4: STRICTLY OWNER ONLY */}
                  {isOwner && (
                    <div className="space-y-1.5 pt-1">
                      <p className="rv-drawer-section-label px-3 rk-micro text-[var(--rk-muted)]">Owner Controls</p>
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          clearOverlayViews();
                          setIsAdminMode(true);
                        }}
                        className="rk-btn-primary w-full min-h-[40px] py-1.5 px-3 rounded-full text-[12px] font-bold flex items-center justify-center gap-2"
                      >
                        <Shield size={15} />
                        <span>Open Admin Studio</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Drawer Bottom Footer */}
                <div className="rv-menu-drawer-footer p-3 border-t border-[var(--rk-border)] space-y-2 shrink-0">
                  {!isInstalledPwa && !browserEnv.isInAppBrowser && (
                    <button
                      type="button"
                      onClick={() => { setIsDrawerOpen(false); handleInstallApp(); }}
                      className="rv-drawer-pill rk-btn-primary w-full min-h-[42px] py-1.5 px-3 text-[12px] font-bold flex items-center justify-center gap-2"
                    >
                      <Smartphone size={14} />
                      <span>Install RankVolt App</span>
                    </button>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleTheme(); }}
                      className="rv-drawer-pill rk-btn-secondary min-h-[40px] py-1.5 px-1.5 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1"
                    >
                      {isDark ? <Sun size={13} className="text-[var(--rk-action)]" /> : <Moon size={13} className="text-[var(--rk-accent)]" />}
                      <span>{isDark ? 'Light' : 'Dark'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleUiLang(); }}
                      className="rv-drawer-pill rk-btn-secondary min-h-[40px] py-1.5 px-1.5 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1"
                    >
                      <Globe size={13} className="text-[var(--rk-accent)]" />
                      <span>{uiLang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleSound}
                      aria-label={soundMuted ? 'Unmute tactile sound from drawer' : 'Mute tactile sound from drawer'}
                      className="rv-drawer-pill rk-btn-secondary min-h-[40px] py-1.5 px-1.5 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1"
                    >
                      {soundMuted
                        ? <VolumeX size={13} className="text-[var(--rk-muted)]" />
                        : <Volume2 size={13} className="text-[var(--rk-accent)]" />}
                      <span>{soundMuted ? 'Muted' : 'Sound'}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestSignOut}
                    className="rv-drawer-pill rk-btn-secondary w-full min-h-[40px] py-1.5 rounded-full text-[12px] font-bold flex items-center justify-center gap-1.5"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </m.aside>
            </m.div>
          )}
          </AnimatePresence>
        </div>
      )}

      {/* CRYSTAL TARGET EXAM PICKER MODAL */}
      <TargetExamModal
        open={showTargetPicker}
        exams={appState.exams}
        targetExamId={appState.targetExamId}
        isDark={isDark}
        onClose={() => setShowTargetPicker(false)}
        onSelect={(exam) => {
          setAppState((prev) => ({ ...prev, targetExamId: exam.id, hasSelectedExam: true }));
          if (activeTab === 'practice' || selectedExamId) {
            openExamSurface(exam.id, 'mock', 'chapter');
          }
          setShowTargetPicker(false);
          showToast(`Active exam set to ${exam.name}`, 'success');
        }}
      />

      {/* CRYSTAL CONFIRMATION MODAL */}
      <ConfirmModal
        dialog={confirmDialog}
        isDark={isDark}
        onCancel={() => setConfirmDialog(null)}
      />

      {/* LEGAL: Privacy / Terms / Refund — full readable docs (src/core/legal.js),
          same content as the public /privacy-policy, /terms-of-service, /refund-policy pages. */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md">
          <button type="button" aria-label="Close legal dialog" onClick={() => setLegalModal(null)} className="absolute inset-0 w-full h-full cursor-default" />
          <div role="dialog" aria-modal="true" aria-labelledby="legal-modal-title" tabIndex={-1} className="modal-pop rk-glass-modal relative z-10 w-full max-w-2xl max-h-[92dvh] sm:max-h-[85vh] flex flex-col p-5 sm:p-7 rounded-t-[26px] sm:rounded-[26px]">
            <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
              <div className="min-w-0">
                <h3 id="legal-modal-title" className="font-display text-lg sm:text-xl font-extrabold flex items-center gap-2 text-[var(--rk-ink)]">
                  <Scale size={18} className="text-[var(--rk-accent)] shrink-0" />
                  <span className="truncate">{LEGAL_DOCS[legalModal]?.title || 'Legal'}</span>
                </h3>
                <p className="text-xs font-semibold text-[var(--rk-muted)] mt-1">Last updated 25 December 2026 · RankVolt, India</p>
              </div>
              <button type="button" onClick={() => setLegalModal(null)} aria-label="Close" className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center shrink-0"><X size={16} /></button>
            </div>
            <div className="flex flex-wrap gap-2 mb-4 shrink-0" role="tablist" aria-label="Legal documents">
              {['privacy', 'terms', 'refund'].map((docId) => (
                <button
                  key={docId}
                  type="button"
                  role="tab"
                  aria-selected={legalModal === docId}
                  onClick={() => setLegalModal(docId)}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-extrabold border transition-all ${legalModal === docId ? 'rk-btn-primary border-transparent' : 'rk-btn-secondary'}`}
                >
                  {LEGAL_DOCS[docId].title}
                </button>
              ))}
            </div>
            <div className="overflow-y-auto overscroll-contain pr-1 flex-1 min-h-0">
              <LegalDocContent docId={legalModal} />
            </div>
            <div className="pt-4 mt-3 border-t border-[var(--rk-border)] flex items-center justify-between gap-2 shrink-0">
              <p className="text-[var(--rk-type-xs)] font-semibold text-[var(--rk-muted)] leading-snug">Questions? Email: {LEGAL_CONFIG.supportEmail}</p>
              <button type="button" onClick={() => setLegalModal(null)} className="rk-btn-primary px-5 min-h-[44px] rounded-full text-sm shrink-0">Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* iOS SAFARI INSTALL GUIDE MODAL */}
      {showIosInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
          <button type="button" aria-label="Close install guide" onClick={() => setShowIosInstallModal(false)} className="absolute inset-0 w-full h-full cursor-default" />
          <div role="dialog" aria-modal="true" aria-labelledby="ios-install-title" tabIndex={-1} className="modal-pop rk-glass-modal relative z-10 w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="ios-install-title" className="font-display text-base font-extrabold flex items-center gap-2 text-[var(--rk-ink)]">
                <Smartphone size={16} className="text-[var(--rk-accent)]" />
                <span>Install RankVolt on iPhone</span>
              </h3>
              <button type="button" onClick={() => setShowIosInstallModal(false)} aria-label="Close" className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
            </div>
            <ol className="text-xs space-y-2.5 list-decimal pl-4 leading-relaxed text-[var(--rk-muted)]">
              <li>Open this site in <strong>Safari</strong> browser.</li>
              <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom bar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
            </ol>
            <div className="flex justify-end pt-1">
              <button type="button" onClick={() => setShowIosInstallModal(false)} className="rk-btn-primary px-5 py-2 text-xs">Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* 3D Collector Character Avatar Showcase */}
      <AvatarBadgePicker
        open={showAvatarPicker}
        userName={appState.user?.displayName || appState.user?.full_name || ''}
        currentAvatarId={resolveCharacterAvatarId(appState.avatarId)}
        isDark={isDark}
        onSelect={handleSelectAvatar}
        onClose={() => setShowAvatarPicker(false)}
        CharacterAvatarComponent={CharacterAvatar}
      />

      {/* FLOATING BACK-TO-TOP GLASS PILL (hidden during live CBT paper) */}
      {!activeSession && <ScrollToTopPill />}
      <PaywallModal
        testTitle={paywallTest ? (paywallTest.title || 'PRO paper') : null}
        test={paywallTest}
        settings={passSettings}
        hasPass={hasPaidPass}
        passEndsAt={passState.endsAt}
        onViewPass={() => { setPaywallTest(null); setSpecialView('pass'); }}
        onClose={() => setPaywallTest(null)}
        showToast={showToast}
        onPayOnline={(plan) => {
          const storedCode = readStoredReferral()?.code || appState.user?.referredByCode || null;
          return openRazorpayCheckout({
            plan,
            user: {
              name: appState.user?.displayName || '',
              email: appState.user?.email || '',
              contact: appState.user?.phone || appState.user?.contact || '',
            },
            appliedCode: storedCode,
            onVerifying: (verifyingNow) => {
              if (verifyingNow) showToast('Payment done — verifying…', 'info');
            },
          }).then((res) => {
            if (res.ok) {
              finishPassActivation(res, plan);
            } else if (res.reason === 'not_configured') showToast('Online checkout opens soon — founding prices locked.', 'info');
            else if (res.reason === 'invalid_code') showToast('That code is no longer valid — please open the Pass page to continue.', 'info');
            else if (res.reason === 'dismissed') showToast('Checkout cancelled — no charge made.', 'info');
            else showToast('Payment could not be completed. If an amount was debited, your Pass activates within a few minutes.', 'info');
            return res;
          });
        }}
      />

      {/* POST-PAYMENT CONFIRMATION — crisp activation card, not a toast */}
      <PassActivatedModal
        activation={passActivation}
        onClose={() => setPassActivation(null)}
        onStartStudying={() => {
          setPassActivation(null);
          setPaywallTest(null);
          resetSubviewState();
          setActiveTab('home');
          showToast('RankVolt Pass active — every chapter, mock and note is unlocked.', 'success');
        }}
      />

      <InstallSheet
        open={installSheetOpen && !activeSession}
        isDark={isDark}
        isIos={isIosDevice}
        hasPrompt={installPromptReady}
        onInstall={async () => {
          await handleInstallApp();
          if (!isIosDevice) setInstallSheetOpen(false);
        }}
        onDismiss={dismissInstallSheet}
      />
      {/* RAYCAST / SPOTLIGHT ⌘K COMMAND PALETTE */}
      <UltraCommandPalette
        open={showQuickSearch}
        onClose={() => setShowQuickSearch(false)}
        exams={appState.exams}
        tests={appState.tests}
        notes={appState.notes}
        targetExam={targetExam}
        isDark={isDark}
        examChapterRegistry={EXAM_CHAPTER_REGISTRY}
        getTestQuestionCount={getTestQuestionCount}
        onJumpExam={(examId) => openExamSurface(examId, 'mock')}
        onJumpChapter={(examId, subject, slug) => {
          openExamSurface(examId, 'mock', 'chapter');
          setWorkspaceJump({ examId, subject, chapter: slug, nonce: Date.now() });
        }}
        onStartTest={(test, mode) => startTestSession(test, mode, 'home')}
        onJumpTool={openPowerTool}
      />

      {/* APPLE DYNAMIC ISLAND ANIMATED TOAST CAPSULE */}
      <DynamicIslandToast toast={toast} isDark={isDark} />
    </div>
    </MotionConfig>
    </AppStateProvider>
  );
}

// ================================================================
// SCREEN C: INSIDE ANY LIVE EXAM (Mock Tests | PYQs | Short Notes)
// Upgraded with Weightage-Wise Chapter Registry, 5-Set Ladder & Notes Hub
// ================================================================
