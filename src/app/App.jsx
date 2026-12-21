import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { m, AnimatePresence, MotionConfig, useReducedMotion, useMotionValue, useTransform } from 'framer-motion';
import { LeftRail, TopBar, MobileDock, ResumeSheet, BrowserEnvBanner, NetworkStatus, TargetExamModal, AvatarBadgePicker, ConfirmModal, InstallSheet } from './Shell.jsx';
import { LoginScreen, GoogleG } from '../features/auth/LoginScreen.jsx';
import { ExamPicker } from '../features/auth/ExamPicker.jsx';
import { getBrowserEnv } from '../utils/browserEnv';
import { CatalogEmptyState, AnimatedProgressRing, ScrollToTopPill, SculptedEmptyState, AppToast } from '../design-system/primitives.jsx';
import { safeLower, userVoteKey } from '../shared/sessionSafety';
import { playTick, playChime, playSuccess, playSoftTap } from '../shared/sound.js';
import { EXAMS, EXAM_IDS, EXAM_CATEGORIES, getExamById } from '../core/exams.js';
import { getEffectiveMarking, getTestQuestionCount } from '../core/marking.js';
import { CHAPTER_SET_LADDER, EXAM_CHAPTER_REGISTRY } from '../core/syllabi.js';
import { isSubjectWisePyq, compareFullPyqs, compareSubjectWisePyqs, formatCleanTestTitle, getTestAttemptSummary, getMockType, extractQuestionSubject } from '../core/examHelpers.js';
import { validateTestJson, validateNoteJson, buildChapter5SetPrompt, buildChapterNotePrompt } from '../core/contentSchemas.js';
import { DefenceAvatar, getUserInitials } from '../design-system/avatarBadges.jsx';
import {
  APP_CONFIG,
  APP_NAME,
  OWNER_EMAIL,
  STORAGE_KEY,
  ACTIVE_TEST_KEY,
  IS_LOCAL_DEV,
  authService,
  dbService
} from '../services/backend';
import { offlineCache } from '../services/offlineCache';
import { RichMathText, getBilingualText, isValidBilingualSolutionField } from '../shared/content.jsx';
import { computeUserLevelStats, RANKVOLT_LEVEL_TIERS, formatCount } from '../shared/testUtils';
import { buildRankvoltRoute, currentRankvoltUrl, parseRankvoltRoute } from '../services/router';
import { AppStateProvider } from './AppStateContext.jsx';
// Lazy route/overlay boundaries (see src/app/lazyScreens.jsx). Same names and props as before.
import {
  MissionCockpit,
  ExamDirectory,
  ExamDetailScreen,
  ReviseSuperHub,
  TestEngineScreen,
  ScorecardScreen,
  ProfileScreen
} from './lazyScreens.jsx';

const LazyOwnerAdminStudio = React.lazy(() => import('../features/admin/OwnerAdminStudio.jsx'));

// Phase 1: the app is locked to the 5-exam registry (core/exams.js).
const INITIAL_EXAMS = EXAMS;
import {
  Home,
  Cloud,
  CloudOff,
  Database,
  Loader2,
  BookOpen,
  Layers,
  BarChart3,
  Shield,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  BookmarkCheck,
  Flame,
  Target,
  Sparkles,
  Flag,
  Eye,
  EyeOff,
  Upload,
  Copy,
  Check,
  Edit3,
  Trash2,
  Download,
  RotateCcw,
  LogOut,
  ThumbsUp,
  Play,
  Pause,
  FileJson,
  X,
  Grid,
  Lightbulb,
  AlertTriangle,
  FileText,
  Zap,
  RefreshCw,
  TrendingUp,
  Timer,
  Menu,
  Trophy,
  Compass,
  Brain,
  Share2,
  Calendar,
  Newspaper,
  Cpu,
  Globe,
  Scale,
  Smartphone,
  Folder,
  FolderOpen,
  Lock,
  Crown,
  Users,
  Megaphone,
  Plus,
  Activity,
  Bell,
  BellOff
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



// Official Exam-Authentic Marking Schemes (fallback if omitted in any JSON)
// ================================================================
function detectDeviceType() {
  if (typeof window === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|mobile/i.test(ua) || window.innerWidth < 768) return 'Mobile';
  return 'Desktop';
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const t = Date.parse(val);
    return Number.isNaN(t) ? 0 : t;
  }
  if (typeof val === 'object' && typeof val.seconds === 'number') return val.seconds * 1000;
  if (typeof val === 'object' && typeof val.toMillis === 'function') return val.toMillis();
  return 0;
}

function formatRelativeTime(val) {
  const ms = toTimestampMs(val);
  if (!ms) return 'Unknown';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function downloadCsvFile(filename, headers, rows) {
  try {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {}
}

function getWeeklyResetCountdown() {
  const now = new Date();
  const day = now.getDay(); // 0 Sun, 1 Mon...
  const daysToMon = day === 0 ? 1 : 8 - day;
  const nextMon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToMon, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextMon.getTime() - now.getTime());
  const d = Math.floor(diffMs / 86400000);
  const h = Math.floor((diffMs % 86400000) / 3600000);
  return `${d}d ${h}h`;
}

// ================================================================
// 6 Defence & Aviation vector badges (Phase 1, decision D4) — zero image assets.
const CHARACTER_AVATARS = [
  { id: 'pilot', name: 'Pilot', title: 'AFCAT · NDA (Air)' },
  { id: 'officer', name: 'Officer', title: 'IMA · OTA · ICG' },
  { id: 'navigator', name: 'Navigator', title: 'CDS · AFCAT' },
  { id: 'sailor', name: 'Sailor', title: 'INA · Naval Academy' },
  { id: 'engineer', name: 'Engineer', title: 'AAI JE (ATC)' },
  { id: 'cadet', name: 'Cadet', title: 'NDA · CDS Entry' }
];

function CharacterAvatar({ avatarId, size = 44, fallbackInitial = 'A', className = '' }) {
  return <DefenceAvatar avatarId={avatarId} fallbackInitial={fallbackInitial} size={size} className={className} />;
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

function copyTextSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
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

function getGreetingPrefix() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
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
    { id: 'g1', title: 'Solve 1 PYQ Set', subtitle: 'Build speed & pattern recall', done: false },
    { id: 'g2', title: 'Review 1 Short Note', subtitle: 'Lock in formulas & traps', done: false },
    { id: 'g3', title: 'Clear 2 Mistakes', subtitle: 'Master 2 items in Mistake Vault', done: false }
  ];
}

function createFreshUserProgress() {
  return {
    targetExamId: null,
    hasSelectedExam: false,
    whatsappNumber: '',
    attempts: [],
    mistakes: [],
    masteredMistakeKeys: [],
    mistakesClearedToday: 0,
    mistakesClearedDate: null,
    bookmarkedNotes: [],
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
    avatarId: 'pilot',
    baseSolvedOffset: 0
  };
}

function createDefaultState() {
  return {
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


// ================================================================
// CUSTOM SVG EMBLEM, GOOGLE ICON, ACCURACY RING & CONFETTI BURST
// ================================================================
function RankvoltEmblem({ size = 44, uid = 'main', isDark = false }) {
  const gLeft = `rkLeft_${uid}`;
  const gRight = `rkRight_${uid}`;
  const gPrism = `rkPrism_${uid}`;
  const gShadow = `rkDrop_${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gLeft} x1="8" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? "#F5D993" : "#4936D1"} />
          <stop offset="55%" stopColor={isDark ? "#CFA14E" : "#6352F5"} />
          <stop offset="100%" stopColor={isDark ? "#8D6322" : "#3B28B5"} />
        </linearGradient>
        <linearGradient id={gRight} x1="16" y1="8" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? "#FFF2CC" : "#B2A5FF"} />
          <stop offset="55%" stopColor={isDark ? "#E2BC6D" : "#7C6CFF"} />
          <stop offset="100%" stopColor={isDark ? "#A97D33" : "#5542EC"} />
        </linearGradient>
        <linearGradient id={gPrism} x1="22" y1="10" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="65%" stopColor={isDark ? "#FEF3C7" : "#EDE9FE"} stopOpacity="0.92" />
          <stop offset="100%" stopColor={isDark ? "#E6C77E" : "#C4B5FD"} stopOpacity="0.78" />
        </linearGradient>
        <filter id={gShadow} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={isDark ? "#DFB96E" : "#5542EC"} floodOpacity="0.34" />
        </filter>
      </defs>
      <g filter={`url(#${gShadow})`}>
        <path d="M32 6C21 15 11 26 9 36C18 33 25 36 32 58C29 41 31 25 32 6Z" fill={`url(#${gLeft})`} />
        <path d="M32 6C43 15 53 26 55 36C46 33 39 36 32 58C35 41 33 25 32 6Z" fill={`url(#${gRight})`} />
        <path d="M32 11L44 27.5L32 42L20 27.5L32 11Z" fill={`url(#${gPrism})`} />
        <path d="M32 18L37.5 27.5L32 35L26.5 27.5L32 18Z" fill={`url(#${gLeft})`} fillOpacity="0.90" />
      </g>
    </svg>
  );
}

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

function AccuracyRing({ value = 0, size = 76, isDark = false, onDark = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (clamped / 100) * circ;
  const strokeColor =
    clamped >= 75
      ? (isDark || onDark ? '#22C58B' : '#0D8A61')
      : clamped >= 50
        ? '#6352F5'
        : clamped > 0
          ? (isDark || onDark ? '#F45572' : '#D12C4E')
          : (isDark || onDark ? 'rgba(245,240,230,0.2)' : 'rgba(20,18,38,0.16)');
  const trackColor = onDark
    ? 'rgba(255,255,255,0.14)'
    : isDark
      ? 'rgba(245,240,230,0.10)'
      : 'rgba(20,18,38,0.08)';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <m.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono-num text-base font-bold leading-none ${onDark ? 'text-white' : 'text-[var(--rk-ink)]'}`}>
          {clamped}%
        </span>
      </div>
    </div>
  );
}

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
                  className={`text-[11px] font-semibold leading-tight ${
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
                  <span className={`font-mono-num text-[10px] ${onDark ? 'text-white/45' : 'text-[var(--rk-muted)]'}`}>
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

function RankJourneyRoadmap({ xp = 0, rankTier, isDark = false }) {
  return <RankConduit xp={xp} rankTier={rankTier} variant="hero" isDark={isDark} />;
}

function WeeklyActivityStrip({ attempts = [], streakDays = 0, isDark = false }) {
  const days = useMemo(() => {
    const out = [];
    const today = new Date();
    const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = getLocalDateKey(d);
      const dayAttempts = attempts.filter((a) => a.date && getLocalDateKey(new Date(a.date)) === key);
      const solved = dayAttempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
      out.push({
        key,
        label: dayLetters[d.getDay()],
        isToday: i === 0,
        active: dayAttempts.length > 0,
        count: dayAttempts.length,
        solved
      });
    }
    return out;
  }, [attempts]);

  const activeDays = days.filter((d) => d.active).length;
  const weekSolved = days.reduce((acc, d) => acc + d.solved, 0);

  return (
    <div className="rk-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-rk-sm rk-pill-gold flex items-center justify-center shrink-0">
            <Flame size={16} />
          </div>
          <div className="min-w-0">
            <p className="rk-body font-bold truncate">Last 7 days</p>
            <p className="rk-caption text-[var(--rk-muted)] truncate">
              <span className="font-mono-num font-bold text-[var(--rk-ink)]">{formatCount(streakDays, 'day')}</span> streak · <span className="font-mono-num font-bold text-[var(--rk-ink)]">{formatCount(weekSolved, 'question', 'questions')}</span> solved
            </p>
          </div>
        </div>
        <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2.5 py-1 rounded-rk-sm shrink-0">
          {activeDays}/7d
        </span>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => (
          <div
            key={d.key}
            title={`${d.key}: ${d.count} test(s), ${d.solved} Qs`}
            className={`rounded-rk-sm py-2 flex flex-col items-center justify-center gap-1.5 border ${
              d.active
                ? 'rk-pill-gold'
                : d.isToday
                  ? 'border-dashed border-[var(--rk-action-border)] bg-[var(--rk-surface-2)] text-[var(--rk-ink)]'
                  : 'border-[var(--rk-border)] bg-[var(--rk-surface-2)] text-[var(--rk-muted)]'
            }`}
          >
            <span className="text-[11px] font-bold">{d.label}</span>
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: d.active
                  ? (isDark ? '#DFB96E' : '#B8862D')
                  : 'var(--rk-border-strong)'
              }}
            />
          </div>
        ))}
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
    const cachedCatalog = dbService.readCatalogCache();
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

    // Use the synchronous local catalog cache for the first paint. The network/IndexedDB
    // refresh continues after auth resolves and never needs to cover the home screen.
    if (Array.isArray(cachedCatalog?.tests) && cachedCatalog.tests.length > 0) {
      return {
        ...baseState,
        tests: cachedCatalog.tests,
        notes: Array.isArray(cachedCatalog.notes) && cachedCatalog.notes.length > 0 ? cachedCatalog.notes : baseState.notes
      };
    }
    return baseState;
  });

  // Firebase Auth & Cloud Firestore Live Status.
  // The HTML shell owns the only startup splash; React is guest-first and paints
  // the app immediately instead of mounting a second splash over it.
  const [authChecking, setAuthChecking] = useState(true);
  const [initialBootDone, setInitialBootDone] = useState(true);
  const initialAuthResolvedRef = useRef(false);
  const authUidRef = useRef(null);
  const bootTimeoutRef = useRef(null);
  const catalogHydratedRef = useRef(false);
  const finishInitialBoot = useCallback(() => {
    setInitialBootDone(true);
    setAuthChecking(false);
  }, []);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('checking'); // 'checking' | 'live' | 'fallback'
  const [profileReadyUid, setProfileReadyUid] = useState(null);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [legalModal, setLegalModal] = useState(null); // null | 'privacy' | 'terms'
  const installPromptRef = useRef(null);
  const [installPromptReady, setInstallPromptReady] = useState(false);
  const [isInstalledPwa, setIsInstalledPwa] = useState(() => browserEnv.isStandalone);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const installSheetShownRef = useRef(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    try {
      return Number(window.localStorage.getItem('rankvolt_install_dismissed_until_v1') || 0) > Date.now();
    } catch {
      return false;
    }
  });
  const [showIosInstallModal, setShowIosInstallModal] = useState(false);
  const [visitCount, setVisitCount] = useState(0);
  const isIosDevice = browserEnv.isIos;
  const [unfinishedTest, setUnfinishedTest] = useState(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_TEST_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.testId && (!parsed.endTimeMs || parsed.endTimeMs > Date.now())) return parsed;
      return null;
    } catch { return null; }
  });

  // Navigation & Drawer State
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'practice' | 'revise' | 'insights' (exams remains a direct catalog route)
  const [reviseSegment, setReviseSegment] = useState('mistakes'); // 'mistakes' | 'flashcards' | 'saved'
  const [specialView, setSpecialView] = useState(null); // null | 'blitz' | 'leaderboard' | 'focus'
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickLaunchOpen, setQuickLaunchOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [examInnerTab, setExamInnerTab] = useState('mock');
  const [examInitialFolder, setExamInitialFolder] = useState(null);
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [globalAnnouncement, setGlobalAnnouncement] = useState(null);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState(null);

  // Active Test / Practice Engine State
  const [activeSession, setActiveSession] = useState(null);
  const [scorecardAttempt, setScorecardAttempt] = useState(null);
  const initialRoute = useMemo(() => {
    if (typeof window === 'undefined') return { name: 'home' };
    return parseRankvoltRoute(window.location.pathname, window.location.search);
  }, []);
  const initialRouteRef = useRef(initialRoute);
  const routeHydratedRef = useRef(false);
  const pendingDeepRouteRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (appState.user && !activeSession) {
          setShowQuickSearch((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appState.user, appState.hasSelectedExam, activeSession]);

  // Modals, Confetti & Toasts
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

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

  const awardXp = useCallback((amount, reason) => {
    if (!amount || amount <= 0) return;
    const curWeek = getISOWeekKey();
    setAppState((prev) => {
      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
      return { ...prev, xp: (prev.xp || 0) + amount, weeklyXp: baseWeekly + amount, weekKey: curWeek };
    });
    if (reason) showToast(`+${amount} XP • ${reason}`, 'success');
  }, [showToast]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep rapid UI interactions buttery: persist the small local progress snapshot
  // after a short quiet window instead of synchronously writing on every state tick.
  useEffect(() => {
    const timer = window.setTimeout(() => dbService.saveLocal(appState), 180);
    return () => window.clearTimeout(timer);
  }, [appState]);

  useEffect(() => {
    offlineCache.saveMistakeVault(appState.mistakes || []);
  }, [appState.mistakes]);

  useEffect(() => {
    if (unfinishedTest) return undefined;
    let mounted = true;
    offlineCache.getActiveTest().then((snapshot) => {
      if (!mounted || !snapshot?.testId || (snapshot.endTimeMs && snapshot.endTimeMs <= Date.now())) return;
      setUnfinishedTest(snapshot);
    });
    return () => { mounted = false; };
  }, [unfinishedTest]);

  // IndexedDB is asynchronous, so hydrate it as soon as possible when localStorage
  // did not already provide a catalog for the first authenticated/guest paint.
  useEffect(() => {
    let mounted = true;
    const localCatalog = dbService.readCatalogCache();
    if (Array.isArray(localCatalog?.tests) && localCatalog.tests.length > 0) {
      catalogHydratedRef.current = true;
      return () => { mounted = false; };
    }
    offlineCache.getCatalogManifest().then((manifest) => {
      if (!mounted || catalogHydratedRef.current || !Array.isArray(manifest?.tests) || manifest.tests.length === 0) return;
      catalogHydratedRef.current = true;
      setAppState((prev) => ({
        ...prev,
        tests: manifest.tests,
        notes: Array.isArray(manifest.notes) && manifest.notes.length > 0 ? manifest.notes : prev.notes
      }));
    });
    return () => { mounted = false; };
  }, []);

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
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [browserEnv.isInAppBrowser, showToast]);

  const canShowInstallSheet = !isInstalledPwa && !browserEnv.isInAppBrowser;
  const hasNativeInstallPrompt = typeof window !== 'undefined' && Boolean(window.__rankvoltInstallPrompt);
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
    setInstallBannerDismissed(true);
    setInstallSheetOpen(false);
  }, []);

  const requestInstallSheet = useCallback((force = false) => {
    if (!canShowInstallSheet || (!force && (isInstallDismissed() || installSheetShownRef.current))) return;
    installSheetShownRef.current = true;
    setInstallSheetOpen(true);
  }, [canShowInstallSheet, isInstallDismissed]);

  useEffect(() => {
    if (visitCount !== 2 || !canShowInstallSheet || isInstallDismissed() || installSheetShownRef.current) return undefined;
    const timer = window.setTimeout(() => requestInstallSheet(), 900);
    return () => window.clearTimeout(timer);
  }, [canShowInstallSheet, isInstallDismissed, requestInstallSheet, visitCount]);

  // Count browser visits, not React renders. The second visit is one of the two intentional install moments.
  useEffect(() => {
    try {
      const previous = Number(window.localStorage.getItem('rankvolt_visit_count_v1') || 0);
      const next = previous + 1;
      window.localStorage.setItem('rankvolt_visit_count_v1', String(next));
      setVisitCount(next);
    } catch {
      setVisitCount(1);
    }
  }, []);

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
  // Live Supabase project with zero deployed content → clean empty states only.
  const catalogEmpty = Boolean(APP_CONFIG.SUPABASE_ENABLED) && (appState.tests?.length === 0);
  // Full-screen gate: while the OAuth callback exchanges or public.profiles is
  // still hydrating, render ONLY the RankVolt loader — never a half-hydrated
  // Dashboard/ExamPicker (profileLoadError falls through to cached home).
  const identityLoading = authChecking || (
    Boolean(appState.user) && !profileLoadError && profileReadyUid !== appState.user.uid
  );


  // Sync Catalog (tests, notes, exam_config, exam_votes) with 15-min localStorage cache
  const refreshCloudCatalog = useCallback(async (forceRefresh = false) => {
    const res = await dbService.fetchCatalog({ forceRefresh });
    if (!res.cloudLive) {
      setCloudStatus('fallback');
      return;
    }
    setCloudStatus('live');
    if (Array.isArray(res.tests)) catalogHydratedRef.current = true;
    setAppState((prev) => {
      // An empty database is a valid answer: accept [] so empty stays empty
      // (null/undefined keeps the previous local list).
      const nextTests = Array.isArray(res.tests) ? res.tests : prev.tests;
      const nextNotes = Array.isArray(res.notes) ? res.notes : prev.notes;
      const nextExams = prev.exams.map((ex) => {
        const cfg = res.examConfig?.[ex.id];
        return cfg?.status ? { ...ex, status: cfg.status } : ex;
      });
      return { ...prev, tests: nextTests, notes: nextNotes, exams: nextExams };
    });
    if (res.globalSettings && 'announcement' in res.globalSettings) {
      setGlobalAnnouncement(res.globalSettings.announcement || null);
    }
  }, []);

  // Load the first Firebase Auth result before leaving the single initial splash.
  // Profile/catalog reads remain background work after the shell is visible.
  useEffect(() => {
    let mounted = true;
    const resolveInitialAuth = () => {
      if (initialAuthResolvedRef.current) return;
      initialAuthResolvedRef.current = true;
      if (bootTimeoutRef.current) {
        window.clearTimeout(bootTimeoutRef.current);
        bootTimeoutRef.current = null;
      }
      // Strip the one-time OAuth ?code= / #access_token= from the address bar.
      try {
        const oauthLeftover = /[?&]code=/.test(window.location.search) || /access_token=/.test(window.location.hash);
        if (oauthLeftover) window.history.replaceState({}, '', window.location.pathname);
      } catch { /* history may be unavailable in odd embeds */ }
    };

    const isOAuthCallback = /[?&]code=/.test(window.location.search) || /access_token=/.test(window.location.hash);
    bootTimeoutRef.current = window.setTimeout(() => {
      if (!mounted || initialAuthResolvedRef.current) return;
      if (isOAuthCallback) {
        // Google OAuth callback (?code= / #access_token=) is being exchanged —
        // keep the full-screen RankVolt loader up and wait for onAuthChange
        // instead of flashing a half-hydrated guest shell. Safety valve at 12s.
        bootTimeoutRef.current = window.setTimeout(() => {
          if (!mounted || initialAuthResolvedRef.current) return;
          initialAuthResolvedRef.current = true;
          bootTimeoutRef.current = null;
          finishInitialBoot();
        }, 12000);
        return;
      }
      initialAuthResolvedRef.current = true;
      bootTimeoutRef.current = null;
      // No session resolved within 1.5s → render root shows the RankVolt login screen.
      finishInitialBoot();
    }, 1500);

    const unsub = authService.onAuthChange(async (fbUser) => {
      if (!mounted) return;
      resolveInitialAuth();
      if (fbUser && authUidRef.current === fbUser.uid) {
        // A later callback may only contain the hydrated admin claim. Update the
        // identity without restarting profile/catalog hydration or the boot sequence.
        setAppState((prev) => ({ ...prev, user: fbUser }));
        return;
      }
      authUidRef.current = fbUser?.uid || null;

      if (fbUser) {
        setProfileReadyUid(null);
        // Preserve the local cached stats/catalog for the first authenticated paint.
        // Remote profile hydration below replaces them silently when it arrives.
        setAppState((prev) => ({ ...prev, user: fbUser }));
        setProfileLoadError(false);
        finishInitialBoot();

        // Start catalog sync immediately, but never use it as a full-screen gate.
        void refreshCloudCatalog(false);
        const profileRes = await dbService.fetchUserProfile(fbUser.uid);
        if (!mounted) return;
        if (profileRes.status === 'error') {
          // Keep the cached home visible. Do not overwrite local progress on a network error.
          setProfileLoadError(true);
          return;
        }
        const remoteProfile = profileRes.status === 'found' ? profileRes.data : null;
        if (remoteProfile) {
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
            uiLang: remoteProfile.uiLang === 'hi' ? 'hi' : prev.uiLang,
            liteMode: typeof remoteProfile.liteMode === 'boolean' ? remoteProfile.liteMode : prev.liteMode,
            avatarId: remoteProfile.avatarId || remoteProfile.avatar || prev.avatarId || 'pilot',
            bestBlitzXp: typeof remoteProfile.bestBlitzXp === 'number' ? remoteProfile.bestBlitzXp : prev.bestBlitzXp,
            attempts: mergeRemoteLists(remoteAttempts, prev.attempts, (a) => a?.id),
            mistakes: mergeRemoteLists(remoteMistakes, prev.mistakes, (m) => m?.key),
            whatsappNumber: remoteProfile.whatsappNumber || prev.whatsappNumber || '',
            dailyGoalsDate: todayKey,
            dailyGoals: remoteProfile.dailyGoalsDate === todayKey && Array.isArray(remoteProfile.dailyGoals) && remoteProfile.dailyGoals.length > 0
              ? remoteProfile.dailyGoals
              : getFreshDailyGoals()
          }));
        }
        dbService.recordUserLogin(fbUser, remoteProfile);
        setProfileReadyUid(fbUser.uid);
      } else {
        setProfileReadyUid(null);
        // No session → the render root shows the RankVolt login screen.
        finishInitialBoot();
        void refreshCloudCatalog(false);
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
  }, [finishInitialBoot, refreshCloudCatalog]);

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
  const uiLang = appState.uiLang === 'hi' ? 'hi' : 'en';
  const tUi = UI_I18N[uiLang];
  // Optional WhatsApp number from profile settings (public.profiles.whatsapp_number).
  const handleSaveWhatsapp = useCallback(async (number) => {
    if (!appState.user) return false;
    const ok = await dbService.saveWhatsAppNumber(appState.user.uid, number);
    if (ok) setAppState((prev) => ({ ...prev, whatsappNumber: String(number || '') }));
    return ok;
  }, [appState.user]);

  const toggleTheme = () => setAppState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  const toggleUiLang = () => setAppState((prev) => ({ ...prev, uiLang: prev.uiLang === 'hi' ? 'en' : 'hi' }));
  const toggleLiteMode = () => setAppState((prev) => ({ ...prev, liteMode: !prev.liteMode }));

  // One reset path for every root/dock transition. A tab change must never
  // inherit an old exam child, note reader, modal, or scorecard state.
  const resetSubviewState = useCallback(() => {
    setSelectedExamId(null);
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

  const handleGoogleSignIn = async () => {
    if (googleSigningIn) return;
    setGoogleSigningIn(true);
    try {
      const userObj = await authService.signInWithGoogle();
      // Only a settled, normalized identity may enter app state — the OAuth
      // handshake object {provider,url} must never be stored as the user.
      if (userObj && (userObj.uid || userObj.email)) {
        setAppState((prev) => ({ ...prev, user: userObj }));
        showToast(`Signed in as ${userObj.firstName || 'Aspirant'}`, 'success');
      }
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google Sign-In cancelled', 'info');
      } else {
        showToast(err?.message || 'Google Sign-In failed. Please retry.', 'error');
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };




  const handleSignOut = async () => {
    await authService.signOut();
    // Do not leave account-specific study snapshots in shared-device IndexedDB after logout.
    await Promise.all([offlineCache.clearActiveTest(), offlineCache.clearMistakeVault()]);
    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    setProfileReadyUid(null);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: null }));
    clearOverlayViews();
    setActiveSession(null);
    setScorecardAttempt(null);
    setActiveTab('home');
    showToast('Signed out cleanly', 'info');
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
    const chosen = CHARACTER_AVATARS.find((a) => a.id === avatarId);
    setAppState((prev) => ({ ...prev, avatarId }));
    setShowAvatarPicker(false);
    showToast(`Avatar switched to ${chosen ? chosen.name : 'New Character'}!`, 'success');
  };

  const handleVoteExam = (examId) => {
    if (!appState.user) return;
    const emailKey = userVoteKey(appState.user); // null-safe: never throws on partial users
    const votedList = appState.userVotes[emailKey] || [];
    if (votedList.includes(examId)) {
      showToast('You already voted for this exam', 'info');
      return;
    }
    setAppState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? { ...ex, votes: (ex.votes || 0) + 1 } : ex)),
      userVotes: {
        ...prev.userVotes,
        [emailKey]: [...(prev.userVotes[emailKey] || []), examId]
      }
    }));
    showToast('Vote recorded — thanks for backing this exam!', 'success');
  };

  const handleToggleMistake = (testId, examId, subject, question) => {
    const key = `${testId}__${question.id}`;
    const adding = !appState.mistakes.some((m) => m.key === key);
    setAppState((prev) => {
      const exists = prev.mistakes.some((m) => m.key === key);
      if (exists) return { ...prev, mistakes: prev.mistakes.filter((m) => m.key !== key) };
      return { ...prev, mistakes: [{ key, testId, examId, subject, question, savedAt: Date.now() }, ...prev.mistakes] };
    });
    // Mirror the toggle into public.mistake_vault (own rows only, RLS-enforced).
    if (appState.user) {
      void dbService.syncMistake({ add: adding, key, testId, examId, subject, topic: subject, question });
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

  const handleCompleteTest = async (attemptObj) => {
    const isFirstCompletedTest = (appState.attempts || []).length === 0;
    const earnedXp = typeof attemptObj.earnedXp === 'number' ? attemptObj.earnedXp : 50 + (attemptObj.correct || 0) * 10;
    const sessionAttemptDbId = activeSession?.attemptDbId ?? null;
    const curWeek = getISOWeekKey();
    const catalogTest = appState.tests.find((t) => t.id === attemptObj.testId) || activeSession?.test;
    const verifiedQuestions = Array.isArray(attemptObj.questions) ? attemptObj.questions : [];
    const matchedTest = catalogTest && catalogTest.questions?.some((q) => Number.isInteger(q?.correct_index))
      ? catalogTest
      : verifiedQuestions.length > 0
        ? { ...(catalogTest || {}), questions: verifiedQuestions }
        : catalogTest;
    const historyAttempt = { ...attemptObj };
    delete historyAttempt.questions;
    delete historyAttempt.subjectBreakdown;
    delete historyAttempt.slowestQuestions;
    delete historyAttempt.records;
    let autoSavedWrong = 0;

    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
    setUnfinishedTest(null);

    setAppState((prev) => {
      const nextStreak = computeNextStreak(prev.streakDays, prev.lastActiveDate);
      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
      const existingKeys = new Set(prev.mistakes.map((m) => m.key));
      const addedMistakes = [];
      if (matchedTest && Array.isArray(matchedTest.questions)) {
        matchedTest.questions.forEach((q) => {
          const sel = attemptObj.answers?.[q.id];
          if (sel !== undefined && sel !== null && sel !== q.correct_index) {
            const key = `${matchedTest.id}__${q.id}`;
            if (!existingKeys.has(key)) {
              existingKeys.add(key);
              addedMistakes.push({
                key,
                testId: matchedTest.id,
                examId: matchedTest.exam_id,
                subject: matchedTest.subject || 'General',
                topic: matchedTest.topic || matchedTest.subject || 'General',
                question: q,
                savedAt: Date.now(),
                intervalDays: 1,
                nextReviewAt: Date.now() + 86400000
              });
            }
          }
        });
      }
      autoSavedWrong = addedMistakes.length;
      return {
        ...prev,
        ...nextStreak,
        xp: (prev.xp || 0) + earnedXp,
        weeklyXp: baseWeekly + earnedXp,
        weekKey: curWeek,
        attempts: [historyAttempt, ...prev.attempts],
        mistakes: [...addedMistakes, ...prev.mistakes],
        dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g1' ? { ...g, done: true } : g))
      };
    });
    setActiveSession(null);
    // Resume-safe cloud write: close the in_progress attempt row and add XP to
    // the profile (RLS scopes both to this user). Best-effort — local state is
    // already updated above, so a flaky network never blocks the scorecard.
    if (appState.user) {
      void dbService.completeAttempt({
        attemptDbId: sessionAttemptDbId,
        testId: attemptObj.testId,
        attempt: historyAttempt,
        earnedXp
      });
    }
    setScorecardAttempt({ ...attemptObj, earnedXp });
    const scorePct = Math.round((attemptObj.score / Math.max(1, attemptObj.maxScore)) * 100);
    const wrongSuffix = autoSavedWrong > 0 ? ` • ${autoSavedWrong} wrong auto-saved to Vault` : '';
    if (scorePct >= 75) {
      triggerConfetti();
      showToast(`Awesome ${scorePct}%! +${earnedXp} XP${wrongSuffix}`, 'success');
    } else {
      showToast(`Submitted • +${earnedXp} XP${wrongSuffix}`, 'success');
    }
    if (isFirstCompletedTest) requestInstallSheet();
  };

  const startTestSession = useCallback(async (test, mode = 'timed', returnTo = 'exam', resumeData = null) => {
    let readyTest = test;

    // Load questions on demand: idbCache `test_payload_${id}` (version-checked)
    // first, then `public.test_payloads`. Listings never carry questions.
    if (!Array.isArray(readyTest.questions) || readyTest.questions.length === 0) {
      showToast('Loading test questions...', 'info');
      const payloadVersion = test.version ?? 'latest';
      const loadedQs = await dbService.fetchTestQuestions(test.id, payloadVersion);
      if (loadedQs && loadedQs.length > 0) {
        readyTest = { ...readyTest, questions: loadedQs, questionCount: loadedQs.length };
        setAppState((prev) => ({
          ...prev,
          tests: prev.tests.map((t) => (t.id === test.id ? { ...t, questions: loadedQs, questionCount: loadedQs.length } : t))
        }));
      }
    }

    if (!readyTest.questions?.length) {
      showToast('Could not load questions. Check internet connection.', 'error');
      return;
    }
    setScorecardAttempt(null);
    setSpecialView(null);
    // Resume-safe: open (or reuse) an `in_progress` row in public.attempts so a
    // crash/interruption completes into the same attempt on retry.
    let attemptDbId = null;
    if (appState.user?.uid) {
      attemptDbId = await dbService.beginAttempt(test.id);
    }
    setActiveSession({ test: readyTest, mode, returnTo, resumeData, serverBacked: false, attemptDbId });
  }, [appState.user?.uid, showToast]);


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
      setSpecialView(null);
      setActiveTab('insights');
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
  }, [appState.tests, appState.targetExamId, appState.exams, isOwner, startTestSession, unfinishedTest]);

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
  const activeNavIndex = Math.max(0, NAV_TABS.findIndex((t) => t.id === activeTab));
  const rankvoltRoutePath = useMemo(() => buildRankvoltRoute({
    activeTab,
    selectedExamId,
    activeSession,
    specialView,
    isAdminMode,
    isOwner
  }), [activeTab, selectedExamId, activeSession, specialView, isAdminMode, isOwner]);

  // Every route/tab switch and every CBT launch starts at the top (instant, no half-finished smooth scroll).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const main = document.querySelector('[data-scroll-container="active"]');
    if (main && main.scrollTop > 0) main.scrollTop = 0;
  }, [activeTab, activeSession?.test?.id]);

  useEffect(() => {
    if (!routeHydratedRef.current || authChecking) return;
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
    installSheetOpen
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
    if (installSheetOpen) {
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

  // Normalize initial base history state ONCE on mount (replaceState only — never skippable!)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const baseUrl = window.location.pathname + window.location.search;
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
      data-theme={appState.theme}
      data-accent="soft"
      data-lite={appState.liteMode ? "true" : "false"}
      data-lang={uiLang}
      data-mood={currentMood}
      className="rankvolt-root min-h-screen w-full"
    >

      <ConfettiBurst active={showConfetti && !appState.liteMode} />
      <NetworkStatus />
      <BrowserEnvBanner env={browserEnv} isDark={isDark} />

      {/* Identity gate: OAuth exchange / profile hydration → full-screen loader. */}
      {identityLoading ? (
        <div className="rk-preboot" role="status" aria-live="polite" aria-label="Loading RankVolt">
          <div className="rk-preboot-emblem">
            <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <path d="M27.5 4L10 27h11L18.5 44 38 20H26.5L27.5 4Z" fill="#F8E2A8" stroke="#E6BE73" stroke-width="2" stroke-linejoin="round" />
            </svg>
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.14em' }}>RankVolt</div>
          <div className="rk-preboot-bar"></div>
        </div>
      ) : !appState.user ? (
        <LoginScreen
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onGoogleSignIn={handleGoogleSignIn}
          signingIn={googleSigningIn}
          onOpenLegal={(which) => setLegalModal(which)}
          GoogleGIconComponent={GoogleGIcon}
        />
      ) : !appState.hasSelectedExam && !(isOwner && isAdminMode) ? (
        <ExamPicker
          user={appState.user}
          exams={appState.exams}
          tests={appState.tests}
          notes={appState.notes}
          isOwner={isOwner}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onConfirmExam={handleSelectOnboardingExam}
          onOpenAdmin={() => setIsAdminMode(true)}
          onSignOut={handleRequestSignOut}
        />
      ) : activeSession ? (
        /* CBT TEST / PRACTICE ENGINE */
        <TestEngineScreen
          session={activeSession}
          registerBackHandler={registerBackHandler}
          onBackDepthChange={setChildBackDepth}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onExit={() => setActiveSession(null)}
          onSaveExit={(snapshot) => {
            setUnfinishedTest(snapshot || null);
            setActiveSession(null);
          }}
          onSubmit={handleCompleteTest}
          showToast={showToast}
        />
      ) : scorecardAttempt ? (
        /* POST-TEST SCORECARD & SOLUTIONS */
        <ScorecardScreen
          attempt={scorecardAttempt}
          test={appState.tests.find((t) => t.id === scorecardAttempt.testId)}
          isDark={isDark}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onBack={() => setScorecardAttempt(null)}
          RankConduitComponent={RankConduit}
          userId={appState.user?.uid || null}
          onRetake={() => {
            const t = appState.tests.find((x) => x.id === scorecardAttempt.testId);
            if (t) startTestSession(t, 'timed', 'home');
          }}
        />
      ) : (
        /* AUTHENTICATED SHELL */
        <div className={`min-h-screen flex flex-col ${!isAdminMode ? 'lg:pl-[96px]' : ''}`}>
          {/* Desktop Floating Left OS Icon Rail (Image 3 Signature Architecture!) */}
          {!isAdminMode && (
            <LeftRail
              navTabs={NAV_TABS}
              activeTab={activeTab}
              selectedExamId={selectedExamId}
              specialView={specialView}
              mistakesCount={appState.mistakes.length}
              isDark={isDark}
              tUi={tUi}
              onSelectTab={selectPrimaryTab}
              onOpenDrawer={() => setIsDrawerOpen(true)}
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
            onToggleUiLang={toggleUiLang}
            onToggleTheme={toggleTheme}
            onToggleAdmin={() => {
              const nextAdminMode = !isAdminMode;
              resetSubviewState();
              setIsAdminMode(nextAdminMode);
              if (!nextAdminMode) setActiveTab('home');
            }}
            onOpenAvatarPicker={() => setShowAvatarPicker(true)}
            CharacterAvatarComponent={CharacterAvatar}
            canInstall={canShowInstallSheet}
            onInstallApp={handleInstallApp}
          />

          {/* Main Content Area — no exit gap on route changes, so Android never sees a white frame. */}
          <m.main
            key={`${activeTab}_${specialView || ''}_${resolvedSelectedExamId || ''}_${isAdminMode ? 'admin' : 'user'}`}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            onAnimationStart={() => {
              if (typeof window !== 'undefined' && window.scrollY > 120) {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
            data-scroll-container="active"
            className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-32"
            style={{ paddingBottom: 'calc(8rem + env(safe-area-inset-bottom))' }}
          >
            {isOwner && isAdminMode ? (
              <React.Suspense
                fallback={<div className="rk-surface min-h-[240px] flex items-center justify-center"><Loader2 className="animate-spin" size={22} /></div>}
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
              <ExamDetailScreen
                exam={resolvedSelectedExam}
                registerBackHandler={registerBackHandler}
                onBackDepthChange={setChildBackDepth}
                tests={appState.tests.filter((t) => t.exam_id === resolvedSelectedExamId)}
                notes={appState.notes.filter((n) => n.exam_id === resolvedSelectedExamId)}
                attempts={appState.attempts}
                bookmarkedNotes={appState.bookmarkedNotes}
                catalogEmpty={catalogEmpty}
                isOwner={isOwner}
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
                onNotify={() => showToast(`We’ll notify you when ${resolvedSelectedExam?.name || targetExam?.name || 'this exam'} papers go live.`, 'info')}
                onNoteReadComplete={() => {
                  setAppState((prev) => ({
                    ...prev,
                    xp: (prev.xp || 0) + 20,
                    dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g2' ? { ...g, done: true } : g))
                  }));
                  showToast('Chapter revised! +20 XP', 'success');
                }}
              />
            ) : activeTab === 'home' ? (
              <MissionCockpit
                hydrated={!authChecking}
                catalogEmpty={catalogEmpty}
                isOwner={isOwner}
                onOpenOwnerStudio={() => setIsAdminMode(true)}
                appState={appState}
                setAppState={setAppState}
                targetExam={targetExam}
                isDark={isDark}
                onOpenExam={openExamSurface}
                onStartTest={(test, mode) => startTestSession(test, mode, 'home')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onGoRevise={() => selectPrimaryTab('revise')}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                globalAnnouncement={globalAnnouncement && globalAnnouncement.active && globalAnnouncement.id !== dismissedAnnouncementId ? globalAnnouncement : null}
                onDismissAnnouncement={() => globalAnnouncement?.id && setDismissedAnnouncementId(globalAnnouncement.id)}
                unfinishedTest={unfinishedTest}
                onResumeUnfinished={() => {
                  if (!unfinishedTest) return;
                  const t = appState.tests.find((x) => x.id === unfinishedTest.testId);
                  if (t) startTestSession(t, unfinishedTest.mode || 'timed', 'home', unfinishedTest);
                  else {
                    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
                    setUnfinishedTest(null);
                  }
                }}
                onDiscardUnfinished={() => {
                  try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
                  setUnfinishedTest(null);
                }}
                showInstallBanner={hasNativeInstallPrompt && !isInstalledPwa && !installBannerDismissed}
                onInstallApp={handleInstallApp}
                onDismissInstallBanner={dismissInstallSheet}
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
                onOpenExam={(examId, innerTab = 'pyq') => openExamSurface(examId, innerTab || 'pyq')}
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
                onMasterMistake={(itemKey) => {
                  const todayKey = getLocalDateKey();
                  const alreadyRewarded = (appState.masteredMistakeKeys || []).includes(itemKey);
                  const curWeek = getISOWeekKey();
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
                  showToast(alreadyRewarded ? 'Mistake cleared!' : '+15 XP • Mistake Mastered (1-time reward)', 'success');
                }}
                onOpenNote={(examId, noteId) => {
                  openExamSurface(examId, 'notes');
                  setActiveNoteId(noteId);
                }}
                onExploreShortNotes={() => openExamSurface(targetExam.id, 'notes')}
                onPracticeMistakes={(filteredMistakes) => {
                  if (filteredMistakes.length === 0) return;
                  const virtualTest = {
                    id: 'mistakes-practice',
                    exam_id: filteredMistakes[0].examId,
                    category: 'PYQ',
                    title: 'Mistake Vault Drill',
                    subject: 'Revision',
                    topic: 'Mistake Vault',
                    year: 2025,
                    duration_minutes: Math.max(5, filteredMistakes.length * 2),
                    marks_positive: 2,
                    marks_negative: 0,
                    questions: filteredMistakes.map((m) => m.question)
                  };
                  startTestSession(virtualTest, 'practice', 'revise');
                }}
              />
            ) : activeTab === 'insights' ? (
              <ProfileScreen
                appState={appState}
                isOwner={isOwner}
                targetExam={targetExam}
                isDark={isDark}
                uiLang={uiLang}
                onToggleTheme={toggleTheme}
                onToggleUiLang={toggleUiLang}
                onToggleLiteMode={toggleLiteMode}
                onInstallApp={handleInstallApp}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                onOpenAvatarPicker={() => setShowAvatarPicker(true)}
                onSaveWhatsapp={handleSaveWhatsapp}
                onOpenLegal={(which) => setLegalModal(which)}
                onLaunchWeakDrill={(weakTopic) => {
                  const qs = appState.tests
                    .filter((t) => (t.topic || t.subject || 'General') === weakTopic || t.subject === weakTopic)
                    .flatMap((t) => t.questions || [])
                    .slice(0, 10);
                  if (qs.length === 0) {
                    showToast('No questions found for this topic yet', 'info');
                    return;
                  }
                  startTestSession({
                    id: `weak-drill-${Date.now()}`,
                    exam_id: targetExam.id,
                    category: 'PYQ',
                    title: `Weak Focus Drill: ${weakTopic}`,
                    subject: weakTopic,
                    topic: weakTopic,
                    year: new Date().getFullYear(),
                    duration_minutes: Math.max(5, qs.length * 2),
                    marks_positive: 2,
                    marks_negative: 0,
                    questions: qs
                  }, 'practice', 'insights');
                }}
                onExportMyData={handleExportMyData}
                onDeleteAccount={() => {
                  setConfirmDialog({
                    title: 'Delete My Account & Data?',
                    message: 'This permanently deletes your RankVolt cloud profile, attempts, mistakes, XP, and leaderboard entry (DPDP Act right to erasure).',
                    confirmLabel: 'Delete Permanently',
                    danger: true,
                    onConfirm: async () => {
                      try {
                        const cloudDeleted = appState.user?.uid
                          ? await dbService.deleteUserAccountData(appState.user.uid)
                          : false;
                        try {
                          window.localStorage.removeItem(STORAGE_KEY);
                          window.localStorage.removeItem(ACTIVE_TEST_KEY);
                          offlineCache.clearActiveTest();
                        } catch {}
                        setConfirmDialog(null);
                        await handleSignOut();
                        showToast(
                          cloudDeleted
                            ? 'Account data deleted cleanly'
                            : 'Local data cleared. Secure cloud erasure needs the server deletion workflow.',
                          'info'
                        );
                      } catch (err) {
                        showToast(`Could not delete cloud data: ${err?.message || 'Error'}`, 'error');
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
          </m.main>

          {/* 5-SLOT FLOATING MOBILE DOCK WITH ELEVATED CENTER RankVolt ORB + QUICK LAUNCH SHEET */}
          {!isAdminMode && (
            <>
              <MobileDock
                navTabs={NAV_TABS}
                activeTab={activeTab}
                selectedExamId={selectedExamId}
                specialView={specialView}
                mistakesCount={appState.mistakes.length}
                isDark={isDark}
                tUi={tUi}
                quickMenuOpen={quickLaunchOpen}
                onToggleQuickMenu={() => setQuickLaunchOpen((v) => !v)}
                onSelectTab={selectPrimaryTab}
              />
              <ResumeSheet
                open={quickLaunchOpen}
                onClose={() => setQuickLaunchOpen(false)}
                isDark={isDark}
                unfinishedTest={unfinishedTest}
                mistakesCount={appState.mistakes.length}
                onResumeUnfinished={() => {
                  if (!unfinishedTest) return;
                  const t = appState.tests.find((x) => x.id === unfinishedTest.testId);
                  if (t) startTestSession(t, unfinishedTest.mode || 'timed', 'home', unfinishedTest);
                }}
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
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex"
              onClick={() => setIsDrawerOpen(false)}
            >
              <m.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                drag="x"
                dragConstraints={{ left: -320, right: 0 }}
                dragElastic={{ left: 0.15, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80 || info.velocity.x < -400) {
                    playTick();
                    setIsDrawerOpen(false);
                  }
                }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="rounded-l-none rounded-r-rk-lg w-[314px] max-w-[86vw] h-full flex flex-col overflow-hidden border-r"
                style={{
                  backgroundColor: isDark ? '#090C14' : '#FFFFFF',
                  borderColor: isDark ? 'rgba(230,190,115,0.28)' : 'rgba(11,18,33,0.12)',
                  boxShadow: '24px 0 60px -16px rgba(0, 0, 0, 0.55)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top Profile + XP Tier + Target Exam Strip */}
                <div className="rk-soft-hero rounded-none rounded-tr-rk-lg p-5 space-y-3 shrink-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowAvatarPicker(true); }}
                      className="flex items-center gap-3 min-w-0 text-left group"
                      title="Change Character Avatar"
                    >
                      <div className="relative shrink-0">
                        <CharacterAvatar avatarId={appState.avatarId} size={46} fallbackInitial={getUserInitials(appState.user.displayName || appState.user.photoInitial)} />
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E6BE73] border border-[#07080D] flex items-center justify-center text-[#090A0D]">
                          <Edit3 size={9} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-[var(--rk-ink)] truncate group-hover:text-[var(--rk-bento-accent)] transition-colors">{appState.user.displayName}</p>
                        <p className="text-[11px] text-[var(--rk-muted)] break-all leading-snug" title={appState.user.email || undefined}>{appState.user.email || 'Aspirant'}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); }}
                      aria-label="Close navigation drawer"
                      className="w-8 h-8 rounded-full bg-[var(--rk-surface-2)] text-[var(--rk-ink)] flex items-center justify-center shrink-0 hover:bg-white/20"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* Quick Target Exam Chip inside Drawer */}
                  {targetExam && (
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowTargetPicker(true); }}
                      className="w-full px-3 py-1.5 rounded-rk-sm bg-[var(--rk-surface-2)] hover:bg-[var(--rk-surface-3)] border border-[var(--rk-border)] flex items-center justify-between gap-2 text-[11px] transition-colors"
                    >
                      <span className="flex items-center gap-1.5 font-bold text-[var(--rk-ink)]">
                        <Target size={12} className="text-[var(--rk-bento-accent)] shrink-0" />
                        <span className="break-words text-left">{targetExam.name}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[var(--rk-bento-accent)] shrink-0">Switch ›</span>
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[var(--rk-ink-2)] font-mono-num">
                      LVL {rankTier.level} • {rankTier.name} • {(appState.xp || 0).toLocaleString()} XP
                    </span>
                    <span className="bg-[var(--rk-bento-soft)] text-[var(--rk-ink)] border border-[var(--rk-border)] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 font-mono-num">
                      <Flame size={11} /> {formatCount(appState.streakDays, 'day')}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(8, rankTier.progress)}%`,
                        background: 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2CC)'
                      }}
                    />
                  </div>
                </div>

                {/* Scrollable Drawer Sections (100% Unified Platinum Sapphire / NOVA Obsidian Tokens) */}
                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                  {/* Section 1: Study Hub */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Study Hub</p>
                    {[
                      { label: 'Home Dashboard', icon: Home, active: activeTab === 'home' && !selectedExamId && !specialView, onClick: () => { playTick(); selectPrimaryTab('home'); } },
                      { label: 'Practice', icon: BookOpen, active: activeTab === 'practice' && !specialView, onClick: () => { playTick(); selectPrimaryTab('practice'); } },
                      { label: `All Exams (${appState.exams.length} Defence & Aviation)`, icon: Compass, active: activeTab === 'exams' && !selectedExamId && !specialView, onClick: () => { playTick(); selectPrimaryTab('exams'); } },
                      { label: 'Mock Tests', icon: Play, active: Boolean(selectedExamId) && examInnerTab === 'mock', onClick: () => { playTick(); openExamSurface(targetExam.id, 'mock', 'chapter'); } },
                      { label: 'PYQ Vault', icon: BookOpen, active: Boolean(selectedExamId) && examInnerTab === 'pyq', onClick: () => { playTick(); openExamSurface(targetExam.id, 'pyq'); } },
                      { label: 'Short Notes Library', icon: FileText, active: Boolean(selectedExamId) && examInnerTab === 'notes', onClick: () => { playTick(); openExamSurface(targetExam.id, 'notes'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`w-full px-3 py-2.5 rounded-rk-sm flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={16} className="text-[var(--rk-accent)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.active && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 2: Power Tools & Revision */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Power Tools &amp; Revision</p>
                    {[
                      { label: 'Mistake Vault', icon: AlertTriangle, active: activeTab === 'revise' && reviseSegment === 'mistakes' && !specialView, badge: appState.mistakes.length > 0 ? String(appState.mistakes.length) : null, onClick: () => { playTick(); selectPrimaryTab('revise'); } },
                      { label: '3D Formula Flashcards', icon: Layers, active: activeTab === 'revise' && reviseSegment === 'flashcards' && !specialView, onClick: () => { playTick(); selectPrimaryTab('revise'); setReviseSegment('flashcards'); } },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`w-full px-3 py-2.5 rounded-rk-sm flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={16} className="text-[var(--rk-gold-ink)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.badge && (
                            <span className="rk-pill-gold text-[9px] font-mono-num font-extrabold px-2 py-0.5 rounded-full shrink-0">{row.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 3: Progress & Community */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Progress &amp; Community</p>
                    <button
                      type="button"
                      onClick={() => { playTick(); selectPrimaryTab('insights'); }}
                      className={`w-full px-3 py-2.5 rounded-rk-sm flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                        activeTab === 'insights' && !specialView
                          ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                          : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <BarChart3 size={16} className="text-[var(--rk-accent)] shrink-0" />
                        <span>Stats</span>
                      </span>
                      {activeTab === 'insights' && !specialView && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                    </button>
                  </div>

                  {/* Section 4: STRICTLY OWNER ONLY */}
                  {isOwner && (
                    <div className="space-y-1.5 pt-1">
                      <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Owner Controls</p>
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          clearOverlayViews();
                          setIsAdminMode(true);
                        }}
                        className="rk-btn-primary w-full py-2.5 px-4 rounded-full text-xs flex items-center justify-center gap-2"
                      >
                        <Shield size={15} />
                        <span>Open Admin Studio</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Drawer Bottom Footer */}
                <div className="p-3.5 border-t border-[var(--rk-border)] space-y-2 shrink-0">
                  {!isInstalledPwa && !browserEnv.isInAppBrowser && (
                    <button
                      type="button"
                      onClick={() => { setIsDrawerOpen(false); handleInstallApp(); }}
                      className="rk-btn-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                    >
                      <Smartphone size={14} />
                      <span>Install RankVolt App</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleTheme(); }}
                      className="rk-btn-secondary py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      {isDark ? <Sun size={13} className="text-[#E6BE73]" /> : <Moon size={13} className="text-[#2557F5]" />}
                      <span>{isDark ? 'Light' : 'Dark'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleUiLang(); }}
                      className="rk-btn-secondary py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <Globe size={13} className="text-[var(--rk-accent)]" />
                      <span>{uiLang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestSignOut}
                    className="rk-btn-secondary w-full py-2.5 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5"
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

      {/* DPDP COMPLIANCE: PRIVACY POLICY & TERMS MODAL */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
          <button type="button" aria-label="Close legal dialog" onClick={() => setLegalModal(null)} className="absolute inset-0 w-full h-full cursor-default" />
          <div role="dialog" aria-modal="true" aria-labelledby="legal-modal-title" tabIndex={-1} className="modal-pop rk-glass-modal relative z-10 w-full max-w-lg max-h-[82vh] flex flex-col p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 id="legal-modal-title" className="font-display text-base font-extrabold flex items-center gap-2 text-[var(--rk-ink)]">
                <Scale size={16} className="text-[var(--rk-accent)]" />
                <span>{legalModal === 'privacy' ? 'Privacy Policy (DPDP Compliant)' : 'Terms of Service'}</span>
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} aria-label="Close" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
            </div>
            <div className="overflow-y-auto text-xs leading-relaxed space-y-3 pr-1 text-[var(--rk-muted)]">
              {legalModal === 'privacy' ? (
                <>
                  <p><strong>1. Data We Collect:</strong> When you sign in with Google, RankVolt stores your name, email, profile photo URL, selected target exam, test attempts, XP, saved mistakes, and bookmarks in Supabase Postgres (Mumbai region — ap-south-1).</p>
                  <p><strong>2. Purpose:</strong> Your data is used solely to sync your exam preparation progress across devices and power the optional Weekly Rankers leaderboard. We never sell or share your personal data with third-party advertisers.</p>
                  <p><strong>3. Your Rights (India DPDP Act):</strong> You can export a complete copy of your data (.json) or permanently erase your entire account &amp; cloud profile anytime from <strong>Insights → Account &amp; Privacy</strong>.</p>
                  <p><strong>4. Contact:</strong> For data requests, email <strong>pushpendrasinghnitharwal@gmail.com</strong>.</p>
                </>
              ) : (
                <>
                  <p><strong>1. Educational Purpose:</strong> RankVolt is an independent exam preparation platform for Defence & Aviation officer exams — AAI JE (ATC), AFCAT, ICG AC (CGCAT), UPSC CDS and UPSC NDA. It is not affiliated with AAI, the Indian Air Force, the Indian Coast Guard, or UPSC.</p>
                  <p><strong>2. Fair Use:</strong> Automated scraping, attempting to manipulate leaderboard scores, or abusing database APIs may result in account suspension.</p>
                  <p><strong>3. Content Accuracy:</strong> While every PYQ and short trick is curated carefully, always verify official exam notifications and answer keys on respective government portals.</p>
                </>
              )}
            </div>
            <div className="pt-4 mt-2 flex justify-end">
              <button type="button" onClick={() => setLegalModal(null)} className="rk-btn-primary px-5 py-2 text-xs">Close</button>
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
              <button type="button" onClick={() => setShowIosInstallModal(false)} aria-label="Close" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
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

      {/* 3D COLLECTOR CHARACTER AVATAR SHOWCASE MODAL */}
      <AvatarBadgePicker
        open={showAvatarPicker}
        userName={appState.user?.displayName || appState.user?.full_name || ''}
        currentAvatarId={appState.avatarId || 'pilot'}
        isDark={isDark}
        onSelect={handleSelectAvatar}
        onClose={() => setShowAvatarPicker(false)}
        CharacterAvatarComponent={CharacterAvatar}
      />

      {/* FLOATING BACK-TO-TOP GLASS PILL (hidden during live CBT paper) */}
      {!activeSession && <ScrollToTopPill />}

      <InstallSheet
        open={installSheetOpen}
        isDark={isDark}
        isIos={isIosDevice}
        hasPrompt={installPromptReady}
        onInstall={async () => {
          await handleInstallApp();
          if (!isIosDevice) setInstallSheetOpen(false);
        }}
        onDismiss={dismissInstallSheet}
      />
      {/* APPLE DYNAMIC ISLAND ANIMATED TOAST CAPSULE */}
      <AppToast toast={toast} />
    </div>
    </MotionConfig>
    </AppStateProvider>
  );
}

// ================================================================
// SCREEN C: INSIDE ANY LIVE EXAM (Mock Tests | PYQs | Short Notes)
// Upgraded with Weightage-Wise Chapter Registry, 5-Set Ladder & Notes Hub
// ================================================================
