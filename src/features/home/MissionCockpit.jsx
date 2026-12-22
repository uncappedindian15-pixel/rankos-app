import { useMemo, useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  Play, ChevronRight, ArrowRight, Layers, FileText, BookOpen, Brain,
  Zap, Trophy, Flame, AlertTriangle, CheckCircle2, Circle, Sparkles,
  Award, ShieldCheck, Activity, TrendingUp, Target, Clock
} from 'lucide-react';
import { getExamById } from '../../core/exams.js';
import { getChapterRegistryForExam } from '../../core/syllabi.js';
import { TiltSpotlightCard, RankosPrimeMetalCard } from '../../ultra/WarPrimitives.jsx';
import {
  ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber
} from '../../ultra/motion.jsx';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';

const SUBJECT_PALETTE = [
  { bg: 'rgba(37, 87, 245, 0.14)', bar: '#3B7BFF', text: '#60A5FA' },
  { bg: 'rgba(230, 190, 115, 0.16)', bar: '#E6BE73', text: '#FAEAAC' },
  { bg: 'rgba(16, 185, 129, 0.15)', bar: '#10B981', text: '#34D399' },
  { bg: 'rgba(139, 92, 246, 0.16)', bar: '#8B5CF6', text: '#A78BFA' },
];

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function normalizeExamId(id) {
  return String(id || 'aai-je-atc').trim().toLowerCase();
}

function getExamDisplayName(examId, targetExam) {
  return targetExam?.name || getExamById(examId)?.name || 'AAI JE (ATC)';
}

function isItemForExam(item, examId) {
  const raw = item?.exam_id || item?.examId || item?.exam || '';
  if (!raw) return false;
  return normalizeExamId(raw) === examId;
}

function computeRankTierFallback(xp) {
  if (xp >= 2000) return { name: 'Air Marshal', title: 'Air Marshal' };
  if (xp >= 1000) return { name: 'Squadron Leader', title: 'Squadron Leader' };
  if (xp >= 500) return { name: 'Wing Officer', title: 'Wing Officer' };
  if (xp >= 150) return { name: 'Flight Cadet', title: 'Flight Cadet' };
  return { name: 'Officer Cadet', title: 'Officer Cadet' };
}

function getGreeting(uiLang, firstName) {
  if (uiLang === 'hi') return `नमस्ते, ${firstName}`;
  return `Hello, ${firstName}`;
}

function getExamDateInfo(targetExam) {
  const dateStr = targetExam?.examDate || targetExam?.nextDate || '';
  if (!dateStr) return { label: 'Live 2026 Cycle', daysLeft: null };
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return { label: dateStr, daysLeft: null };
  const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return { label: 'Exam cycle active', daysLeft: 0 };
  return { label: `${diff} days left`, daysLeft: diff };
}

function findPrimaryStarterTest(examTests) {
  if (!Array.isArray(examTests) || examTests.length === 0) return null;
  const freeChapterBlock = examTests.find((t) => {
    const cat = String(t.category || '').toLowerCase();
    const isChapter = cat.includes('chapter') || cat.includes('block') || cat.includes('topic') || t.blockNumber === 1 || t.block_number === 1;
    const isFree = t.isFree === true || t.is_free === true || t.blockNumber === 1 || t.block_number === 1;
    return isChapter && isFree;
  });
  if (freeChapterBlock) return freeChapterBlock;
  const anyFree = examTests.find((t) => t.isFree === true || t.is_free === true);
  return anyFree || examTests[0] || null;
}

function computeLast7DaysActivity(attempts) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dayIdx = (d.getDay() + 6) % 7; // Mon=0..Sun=6
    buckets.push({
      key: d.toISOString().slice(0, 10),
      label: WEEK_LABELS[dayIdx],
      count: 0,
      isToday: offset === 0,
    });
  }
  const map = new Map(buckets.map((b) => [b.key, b]));
  (attempts || []).forEach((a) => {
    const raw = a.completedAt || a.createdAt || a.date || a.timestamp;
    if (!raw) return;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return;
    const key = d.toISOString().slice(0, 10);
    const entry = map.get(key);
    if (entry) entry.count += 1;
  });
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  return buckets.map((b) => ({
    ...b,
    heightPct: b.count > 0 ? Math.max(26, Math.round((b.count / maxCount) * 100)) : 12,
  }));
}

// =========================================================================
// HOME STUDENT PROGRESS COCKPIT (Higher Above-the-Fold + Slim Action Bar)
// =========================================================================
export function MissionCockpit({
  hydrated = true,
  catalogEmpty = false,
  isOwner = false,
  onOpenOwnerStudio,
  appState,
  setAppState,
  targetExam,
  isDark = false,
  uiLang = 'en',
  hasPass = false,
  passDaysLeft = 0,
  onOpenExam,
  onOpenTool,
  rankTier: rankTierProp,
  onOpenPass,
  showPassPromo = false,
  onStartTest,
  onViewAttempt,
  onGoRevise,
  onOpenTargetPicker,
  globalAnnouncement,
  onDismissAnnouncement,
  unfinishedTest,
  onResumeUnfinished,
  onDiscardUnfinished,
}) {
  const [pulseTick, setPulseTick] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setPulseTick(1), 60);
    return () => clearTimeout(t);
  }, [targetExam?.id]);

  const user = appState?.user || {};
  const firstName = useMemo(() => {
    const raw = user.firstName || user.displayName || user.name || 'Aspirant';
    return String(raw).trim().split(/\s+/)[0] || 'Aspirant';
  }, [user.firstName, user.displayName, user.name]);

  const examId = normalizeExamId(targetExam?.id || appState?.targetExamId || 'aai-je-atc');
  const examDisplayName = getExamDisplayName(examId, targetExam);
  const examDateInfo = useMemo(() => getExamDateInfo(targetExam), [targetExam]);

  const allTests = useMemo(() => (Array.isArray(appState?.tests) ? appState.tests : []), [appState?.tests]);
  const allAttempts = useMemo(() => (Array.isArray(appState?.attempts) ? appState.attempts : []), [appState?.attempts]);
  const allMistakes = useMemo(() => (Array.isArray(appState?.mistakes) ? appState.mistakes : []), [appState?.mistakes]);
  const allNotes = useMemo(() => (Array.isArray(appState?.notes) ? appState.notes : []), [appState?.notes]);

  const examTests = useMemo(
    () => allTests.filter((t) => isItemForExam(t, examId)),
    [allTests, examId]
  );

  const examNotes = useMemo(
    () => allNotes.filter((n) => isItemForExam(n, examId)),
    [allNotes, examId]
  );

  const examAttempts = useMemo(
    () => allAttempts.filter((a) => !a.examId || normalizeExamId(a.examId) === examId),
    [allAttempts, examId]
  );

  const hasTestsForExam = examTests.length > 0 && !catalogEmpty;
  const starterTest = useMemo(() => findPrimaryStarterTest(examTests), [examTests]);

  const xp = Number(appState?.xp) || 0;
  const streakDays = Number(appState?.streakDays) || 0;
  const rankTier = rankTierProp || computeRankTierFallback(xp);

  // Accurate student telemetry (honest zeros/empty when no attempts)
  const metrics = useMemo(() => {
    const attemptsCount = examAttempts.length;
    if (attemptsCount === 0) {
      return {
        attemptsCount: 0,
        accuracy: null,
        totalSolved: 0,
        totalCorrect: 0,
        bestScorePct: null,
        readinessScore: 0,
      };
    }
    let totalCorrect = 0;
    let totalAttempted = 0;
    let bestPct = 0;
    examAttempts.forEach((a) => {
      const c = Number(a.correct ?? a.correctCount ?? 0);
      const w = Number(a.wrong ?? a.wrongCount ?? 0);
      const tot = Number(a.attempted ?? a.totalAttempted ?? (c + w)) || 0;
      totalCorrect += c;
      totalAttempted += tot;
      const pct = Number(a.accuracy ?? (tot > 0 ? Math.round((c / tot) * 100) : 0));
      if (pct > bestPct) bestPct = pct;
    });
    const accuracy = totalAttempted > 0
      ? Math.round((totalCorrect / totalAttempted) * 100)
      : Math.round(examAttempts.reduce((sum, a) => sum + (Number(a.accuracy) || 0), 0) / attemptsCount);
    const readinessScore = Math.min(99, Math.round(accuracy * 0.75 + Math.min(25, attemptsCount * 5)));
    return {
      attemptsCount,
      accuracy,
      totalSolved: totalAttempted || examAttempts.reduce((s, a) => s + (Number(a.totalQuestions) || 20), 0),
      totalCorrect,
      bestScorePct: Math.round(bestPct),
      readinessScore,
    };
  }, [examAttempts]);

  const registry = useMemo(() => getChapterRegistryForExam(examId), [examId]);
  const totalSyllabusChapters = registry?.totalChapters || 83;

  const subjectStats = useMemo(() => {
    const subjects = Array.isArray(registry?.subjects) ? registry.subjects : [];
    const revisedSet = new Set(Array.isArray(appState?.revisedNotes) ? appState.revisedNotes : []);
    return subjects.map((subj, idx) => {
      const chapters = Array.isArray(subj.chapters) ? subj.chapters : [];
      const total = chapters.length || Number(subj.chapterCount) || 10;
      const completed = chapters.filter((ch) => {
        const slug = typeof ch === 'string' ? ch : ch.slug || ch.id || ch.name;
        return revisedSet.has(slug) || examAttempts.some((a) => String(a.chapter || a.title || '').toLowerCase().includes(String(slug || '').toLowerCase()));
      }).length;
      const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
      return {
        name: subj.name || subj.title || `Subject ${idx + 1}`,
        total,
        completed,
        pct,
        palette: SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length],
      };
    });
  }, [registry, appState?.revisedNotes, examAttempts]);

  const totalChaptersStarted = useMemo(
    () => subjectStats.reduce((sum, s) => sum + s.completed, 0),
    [subjectStats]
  );
  const syllabusPct = useMemo(
    () => (totalSyllabusChapters > 0 ? Math.min(100, Math.round((totalChaptersStarted / totalSyllabusChapters) * 100)) : 0),
    [totalChaptersStarted, totalSyllabusChapters]
  );

  const weeklyActivity = useMemo(() => computeLast7DaysActivity(examAttempts), [examAttempts]);

  const dailyGoals = useMemo(() => {
    if (Array.isArray(appState?.dailyGoals) && appState.dailyGoals.length > 0) {
      return appState.dailyGoals.map((g) =>
        /focus chamber|pomodoro/i.test(String(g.text || ''))
          ? { ...g, text: 'Clear 5 Mistake Vault questions' }
          : g
      );
    }
    return [
      { id: 'g1', text: 'Complete 1 Chapter Block (20 Qs)', done: examAttempts.length > 0 },
      { id: 'g2', text: 'Revise 1 Formula Short Note', done: (appState?.revisedNotes?.length || 0) > 0 },
      { id: 'g3', text: 'Clear 5 Mistake Vault questions', done: false },
    ];
  }, [appState?.dailyGoals, examAttempts.length, appState?.revisedNotes?.length]);

  const toggleGoal = (goalId) => {
    playTick();
    setAppState?.((prev) => {
      const current = Array.isArray(prev.dailyGoals) && prev.dailyGoals.length > 0 ? prev.dailyGoals : dailyGoals;
      const next = current.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
      const toggled = next.find((g) => g.id === goalId);
      if (toggled?.done) playSuccess();
      return { ...prev, dailyGoals: next };
    });
  };

  // Primary CTA action (slim bar below Student Progress Dashboard)
  const handlePrimaryAction = () => {
    playChime();
    if (starterTest && hasTestsForExam) {
      onStartTest?.(starterTest, 'timed');
    } else {
      onOpenExam?.(examId, 'mock', 'chapter');
    }
  };

  const shortExamName = targetExam?.shortName
    || String(examDisplayName).replace(/\s*\([^)]*\)\s*/g, '').trim();
  const primaryCtaTitle = starterTest && hasTestsForExam ? 'Start Block 1' : 'Browse Chapter Blocks';
  const primaryCtaMeta = starterTest && hasTestsForExam
    ? `${starterTest.title || 'Chapter Block 1'} · ${starterTest.totalQuestions || starterTest.questions?.length || 20} Qs`
    : `No tests are available for ${shortExamName} yet`;

  // SVG Gauge geometry (outer radius 44, inner radius 33)
  const outerCirc = 2 * Math.PI * 44;
  const innerCirc = 2 * Math.PI * 33;
  const outerProgress = metrics.attemptsCount > 0 ? Math.max(8, metrics.readinessScore) : 0;
  const innerProgress = Math.max(syllabusPct, metrics.attemptsCount > 0 ? 10 : 0);

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-5 pb-6"
    >
      {/* Optional Announcement Banner */}
      <AnimatePresence>
        {globalAnnouncement && (
          <m.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rk-surface px-4 py-2.5 flex items-center justify-between gap-3 border-[var(--rk-accent-border)]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[var(--rk-accent)] shrink-0 animate-pulse" />
              <p className="text-xs font-bold text-[var(--rk-ink)] truncate">{globalAnnouncement.message || globalAnnouncement.title}</p>
            </div>
            {onDismissAnnouncement && (
              <button
                type="button"
                onClick={onDismissAnnouncement}
                className="text-[11px] font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] shrink-0"
              >
                Dismiss
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>

      {/* Unfinished CBT Session Resume Pill */}
      {unfinishedTest && (
        <m.div
          variants={BENTO_ITEM}
          className="rk-surface p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--rk-accent)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-[12px] rk-pill-accent flex items-center justify-center shrink-0">
              <Clock size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">
                Resume: {unfinishedTest.title || 'In-progress test'}
              </p>
              <p className="text-[11px] text-[var(--rk-muted)]">Saved automatically · continue where you paused</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { playChime(); onResumeUnfinished?.(); }}
              className="rk-btn-primary px-4 min-h-[36px] text-xs"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => { playTick(); onDiscardUnfinished?.(); }}
              className="rk-btn-secondary px-3 min-h-[36px] text-xs"
            >
              Discard
            </button>
          </div>
        </m.div>
      )}

      {/* ============================================================
          1. TIGHT HEADER ROW (Brings Dashboard Card Immediately High!)
         ============================================================ */}
      <m.header
        variants={BENTO_ITEM}
        className="flex items-center justify-between gap-2 pt-0.5"
      >
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--rk-ink)] truncate leading-tight">
            {getGreeting(uiLang, firstName)}
          </h1>
          <p className="text-[11px] sm:text-xs font-semibold text-[var(--rk-muted)] flex items-center gap-1.5 mt-0.5 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-accent)] shrink-0" />
            <span className="truncate">{examDisplayName}</span>
            <span aria-hidden="true">·</span>
            <span
              aria-label="Target exam date"
              className="font-mono-num text-[var(--rk-accent-ink)] font-bold shrink-0"
            >
              {examDateInfo.label}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => { playTick(); onOpenTargetPicker?.(); }}
          className="rk-btn-secondary px-3 py-1.5 min-h-[34px] text-[11px] font-extrabold shrink-0 inline-flex items-center gap-1"
        >
          <span>Switch exam</span>
          <ChevronRight size={13} />
        </button>
      </m.header>

      {/* ============================================================
          2. HERO STUDENT PROGRESS DASHBOARD (Luxury Telemetry Stage)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Your progress">
        <TiltSpotlightCard
          isDark={true}
          className="rounded-[26px] border overflow-hidden relative"
          style={{
            background: 'linear-gradient(142deg, #070C18 0%, #0F1E3F 52%, #070C16 100%)',
            borderColor: 'rgba(230, 190, 115, 0.34)',
            boxShadow: isDark
              ? '0 24px 56px -18px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255,255,255,0.08)'
              : '0 22px 48px -18px rgba(11, 20, 42, 0.42), inset 0 1px 0 rgba(255,255,255,0.12)',
          }}
        >
          {/* Ambient Sapphire & Champagne Gold Glow Orbs */}
          <div
            aria-hidden="true"
            className="absolute -top-16 -right-12 w-56 h-56 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(59,123,255,0.34) 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-14 w-60 h-60 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(230,190,115,0.22) 0%, transparent 70%)' }}
          />

          {/* Top Animated Accent Hairline */}
          <div
            aria-hidden="true"
            className="h-[2px] w-full"
            style={{ background: 'linear-gradient(90deg, transparent, #3B7BFF, #E6BE73, transparent)' }}
          />

          <div className="relative z-10 p-4 sm:p-5 space-y-4">
            {/* Top Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] bg-white/[0.08] border border-white/12 text-[#FAEAAC]">
                  <Activity size={11} className="text-[#34D399]" />
                  <span>Progress Cockpit</span>
                </span>
                <span className="text-[11px] font-bold text-[#B8C2D8] truncate">
                  {rankTier?.name || 'Officer Cadet'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-num font-extrabold bg-[#E6BE73]/16 border border-[#E6BE73]/35 text-[#FAEAAC]">
                  <Zap size={11} />
                  <AnimatedNumber value={xp} /> XP
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-num font-extrabold bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                  <Flame size={11} />
                  {streakDays}d
                </span>
              </div>
            </div>

            {/* Center Telemetry: Animated Dual-Ring Gauge + 2x2 Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-[126px_1fr] gap-4 items-center">
              {/* Dual-Ring SVG Mastery Dial */}
              <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 px-1">
                <div className="relative w-[112px] h-[112px] shrink-0">
                  <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
                    <defs>
                      <linearGradient id="rvOuterArc" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#60A5FA" />
                        <stop offset="55%" stopColor="#3B7BFF" />
                        <stop offset="100%" stopColor="#E6BE73" />
                      </linearGradient>
                      <linearGradient id="rvInnerArc" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="100%" stopColor="#60A5FA" />
                      </linearGradient>
                    </defs>
                    {/* Track rings */}
                    <circle cx="56" cy="56" r="44" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="8" />
                    <circle cx="56" cy="56" r="33" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6" />
                    {/* Animated Outer Readiness Arc */}
                    <m.circle
                      cx="56"
                      cy="56"
                      r="44"
                      fill="none"
                      stroke="url(#rvOuterArc)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={outerCirc}
                      initial={{ strokeDashoffset: outerCirc }}
                      animate={{
                        strokeDashoffset: pulseTick ? outerCirc * (1 - outerProgress / 100) : outerCirc,
                      }}
                      transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                    />
                    {/* Animated Inner Syllabus Arc */}
                    <m.circle
                      cx="56"
                      cy="56"
                      r="33"
                      fill="none"
                      stroke="url(#rvInnerArc)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={innerCirc}
                      initial={{ strokeDashoffset: innerCirc }}
                      animate={{
                        strokeDashoffset: pulseTick ? innerCirc * (1 - innerProgress / 100) : innerCirc,
                      }}
                      transition={{ duration: 1.1, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono-num text-xl font-black text-white leading-none">
                      {metrics.attemptsCount > 0 ? metrics.readinessScore : 0}
                    </span>
                    <span className="text-[9px] font-mono-num font-bold uppercase tracking-[0.14em] text-[#93C5FD] mt-1">
                      Readiness
                    </span>
                  </div>
                </div>

                {/* Mobile side caption next to dial */}
                <div className="sm:hidden flex-1 space-y-1.5 min-w-0">
                  <p className="text-xs font-extrabold text-white leading-snug">
                    {metrics.attemptsCount > 0
                      ? `${metrics.attemptsCount} ${metrics.attemptsCount === 1 ? 'session' : 'sessions'} logged`
                      : `Begin ${examDisplayName} prep`}
                  </p>
                  <p className="text-[11px] text-[#B8C2D8] leading-snug">
                    {metrics.attemptsCount > 0
                      ? 'Outer arc tracks exam readiness; inner emerald ring tracks syllabus coverage.'
                      : 'Complete your first 20-Q block to light up accuracy & readiness telemetry.'}
                  </p>
                  <div className="flex items-center gap-3 pt-0.5 text-[10px] font-bold">
                    <span className="inline-flex items-center gap-1 text-[#93C5FD]">
                      <span className="w-2 h-2 rounded-full bg-[#3B7BFF]" /> Readiness
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" /> Syllabus
                    </span>
                  </div>
                </div>
              </div>

              {/* 2×2 Live Student Telemetry Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[16px] p-3 bg-white/[0.06] border border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#B8C2D8]">
                    <span>Accuracy</span>
                    <Target size={12} className="text-[#93C5FD]" />
                  </div>
                  <p className="font-mono-num text-xl sm:text-2xl font-black text-white mt-1 leading-none">
                    {metrics.accuracy !== null ? `${metrics.accuracy}%` : '—'}
                  </p>
                  <p className="text-[10px] font-semibold text-[#9BA5BA] mt-1">
                    {metrics.accuracy !== null ? `${metrics.totalCorrect} correct answers` : 'Not started'}
                  </p>
                </div>

                <div className="rounded-[16px] p-3 bg-white/[0.06] border border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#B8C2D8]">
                    <span>Qs Solved</span>
                    <TrendingUp size={12} className="text-[#FAEAAC]" />
                  </div>
                  <p className="font-mono-num text-xl sm:text-2xl font-black text-[#FAEAAC] mt-1 leading-none">
                    <AnimatedNumber value={metrics.totalSolved} />
                  </p>
                  <p className="text-[10px] font-semibold text-[#9BA5BA] mt-1">
                    {metrics.attemptsCount} {metrics.attemptsCount === 1 ? 'test run' : 'test runs'}
                  </p>
                </div>

                <div className="rounded-[16px] p-3 bg-white/[0.06] border border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#B8C2D8]">
                    <span>Syllabus</span>
                    <Layers size={12} className="text-emerald-300" />
                  </div>
                  <p className="font-mono-num text-xl sm:text-2xl font-black text-emerald-300 mt-1 leading-none">
                    {totalChaptersStarted}
                    <span className="text-xs font-bold text-[#9BA5BA]">/{totalSyllabusChapters}</span>
                  </p>
                  <p className="text-[10px] font-semibold text-[#9BA5BA] mt-1">
                    {syllabusPct}% chapters covered
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => { playTick(); onGoRevise?.(); }}
                  className="rounded-[16px] p-3 bg-white/[0.06] hover:bg-white/[0.10] border border-white/10 text-left transition-colors"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#B8C2D8]">
                    <span>Mistake Vault</span>
                    <AlertTriangle size={12} className={allMistakes.length > 0 ? 'text-rose-400' : 'text-emerald-300'} />
                  </div>
                  <p className="font-mono-num text-xl sm:text-2xl font-black text-white mt-1 leading-none">
                    {allMistakes.length}
                  </p>
                  <p className="text-[10px] font-semibold text-[#9BA5BA] mt-1">
                    {allMistakes.length > 0 ? 'Tap to clear traps' : 'Zero pending errors'}
                  </p>
                </button>
              </div>
            </div>

            {/* Bottom Telemetry Row: 7-Day Activity Pulse + Top 3 Subject Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
              {/* 7-Day Practice Consistency Bars */}
              <div className="rounded-[16px] p-3 bg-white/[0.04] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[#C8D1E6]">
                    7-Day Activity Pulse
                  </span>
                  <span className="text-[10px] font-semibold text-[#93C5FD]">
                    {weeklyActivity.reduce((s, d) => s + d.count, 0)} runs this week
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 items-end h-[52px] pt-1">
                  {weeklyActivity.map((day, idx) => (
                    <div key={day.key} className="flex flex-col items-center gap-1 h-full justify-end">
                      <div className="w-full h-[34px] rounded-[6px] bg-white/[0.06] flex items-end overflow-hidden p-[2px]">
                        <m.div
                          initial={{ height: 0 }}
                          animate={{ height: `${day.heightPct}%` }}
                          transition={{ duration: 0.55, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full rounded-[4px]"
                          style={{
                            background:
                              day.count > 0
                                ? day.isToday
                                  ? 'linear-gradient(180deg, #FAEAAC 0%, #E6BE73 100%)'
                                  : 'linear-gradient(180deg, #60A5FA 0%, #2557F5 100%)'
                                : 'rgba(255,255,255,0.12)',
                          }}
                        />
                      </div>
                      <span
                        className={`text-[9px] font-mono-num font-bold leading-none ${
                          day.isToday ? 'text-[#FAEAAC]' : 'text-[#8E9AB2]'
                        }`}
                      >
                        {day.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top 3 Subject Progress Bars */}
              <div className="rounded-[16px] p-3 bg-white/[0.04] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[#C8D1E6]">
                    Subject Readiness
                  </span>
                  <button
                    type="button"
                    onClick={() => { playTick(); onOpenExam?.(examId, 'blocks'); }}
                    className="text-[10px] font-bold text-[#FAEAAC] hover:underline"
                  >
                    View all →
                  </button>
                </div>
                <div className="space-y-2">
                  {subjectStats.slice(0, 3).map((subj, idx) => (
                    <div key={subj.name} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white truncate pr-2">{subj.name}</span>
                        <span className="font-mono-num text-[10px] font-bold text-[#B8C2D8] shrink-0">
                          {subj.completed}/{subj.total} ch
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <m.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(subj.pct, subj.completed > 0 ? 8 : 0)}%` }}
                          transition={{ duration: 0.7, delay: 0.1 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: subj.palette.bar }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ============================================================
          3. SLIM HORIZONTAL PRIMARY ACTION BAR (Single .hm-cta below Dashboard)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Your next step">
        <m.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={handlePrimaryAction}
          className="hm-cta w-full min-h-[58px] px-4 sm:px-5 py-3 rounded-[20px] flex items-center justify-between gap-3 text-left border transition-all"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(37,87,245,0.22) 0%, rgba(16,24,46,0.96) 65%, rgba(230,190,115,0.14) 100%)'
              : 'linear-gradient(135deg, #2557F5 0%, #1D45CA 68%, #16339B 100%)',
            borderColor: isDark ? 'rgba(96,165,250,0.48)' : 'rgba(37,87,245,0.35)',
            boxShadow: isDark
              ? '0 14px 32px -14px rgba(37,87,245,0.55)'
              : '0 14px 30px -12px rgba(37,87,245,0.48)',
            color: '#FFFFFF',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #F8E2A8 0%, #E6BE73 100%)',
                color: '#07090F',
              }}
            >
              {starterTest && hasTestsForExam ? <Play size={16} fill="currentColor" /> : <Layers size={16} />}
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-[15px] font-extrabold text-white leading-tight truncate">
                {primaryCtaTitle}
              </p>
              <p className="text-[11px] font-medium text-white/80 truncate mt-0.5">
                {primaryCtaMeta}
              </p>
            </div>
          </div>

          <span className="w-8 h-8 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0 text-white">
            <ArrowRight size={15} />
          </span>
        </m.button>

        {isOwner && !hasTestsForExam && onOpenOwnerStudio && (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={onOpenOwnerStudio}
              className="text-[11px] font-bold text-[var(--rk-accent)] hover:underline"
            >
              Open Admin Studio to publish {examDisplayName} tests →
            </button>
          </div>
        )}
      </m.section>

      {/* ============================================================
          4. BALANCED 3-PILL QUICK LAUNCH STRIP (Zero Clipping, No Focus Chamber)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-3 gap-2">
        {[
          {
            id: 'blitz',
            label: '60s Blitz',
            sub: 'Rapid XP',
            icon: Zap,
            tone: 'rk-pill-accent',
            onClick: () => { playChime(); onOpenTool?.('blitz'); },
          },
          {
            id: 'leaderboard',
            label: 'Rankers',
            sub: 'Podium',
            icon: Trophy,
            tone: 'rk-pill-gold',
            onClick: () => { playTick(); onOpenTool?.('leaderboard'); },
          },
          {
            id: 'mistakes',
            label: 'Mistakes',
            sub: allMistakes.length > 0 ? `${allMistakes.length} due` : 'Vault',
            icon: AlertTriangle,
            tone: allMistakes.length > 0 ? 'rk-pill-danger' : 'rk-pill-success',
            onClick: () => { playTick(); onGoRevise?.(); },
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <m.button
              key={item.id}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={item.onClick}
              className="rk-surface px-2.5 py-2.5 rounded-[18px] flex items-center gap-2 text-left min-w-0"
            >
              <span className={`w-8 h-8 rounded-[11px] ${item.tone} flex items-center justify-center shrink-0`}>
                <Icon size={14} />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] sm:text-xs font-extrabold text-[var(--rk-ink)] truncate leading-tight">
                  {item.label}
                </p>
                <p className="text-[10px] font-semibold text-[var(--rk-muted)] truncate mt-0.5">
                  {item.sub}
                </p>
              </div>
            </m.button>
          );
        })}
      </m.section>

      {/* ============================================================
          5. THE 5 STUDY PILLARS (Zero Orphan Tile on Mobile)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Study" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div>
            <p className="rk-kicker">5-Pillar Exam Workspace</p>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--rk-ink)]">
              Study {examDisplayName}
            </h2>
          </div>
          <span className="text-[11px] font-mono-num font-bold text-[var(--rk-muted)]">
            {totalSyllabusChapters} chapters
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            {
              id: 'blocks',
              label: 'Chapter Blocks',
              sub: hasTestsForExam ? '5×20 Q mastery sets' : 'Coming soon',
              icon: Layers,
              pill: 'rk-pill-accent',
              route: () => onOpenExam?.(examId, 'mock', 'chapter'),
            },
            {
              id: 'pyqs',
              label: 'PYQs',
              sub: hasTestsForExam ? 'Real exam shifts' : 'Coming soon',
              icon: FileText,
              pill: 'rk-pill-gold',
              route: () => onOpenExam?.(examId, 'pyq'),
            },
            {
              id: 'mocks',
              label: 'Full Mocks',
              sub: hasTestsForExam ? 'Timed CBT papers' : 'Coming soon',
              icon: Award,
              pill: 'rk-pill-accent',
              route: () => onOpenExam?.(examId, 'mock', 'full'),
            },
            {
              id: 'notes',
              label: 'Short Notes',
              sub: examNotes.length > 0 ? `${examNotes.length} formula sheets` : 'Coming soon',
              icon: BookOpen,
              pill: 'rk-pill-success',
              route: () => onOpenExam?.(examId, 'notes'),
            },
            {
              id: 'flashcards',
              label: 'Flashcards',
              sub: hasTestsForExam ? 'Rapid active recall' : 'Starter decks',
              icon: Brain,
              pill: 'rk-pill-gold',
              spanFullMobile: true,
              route: () => onOpenExam?.(examId, 'cards'),
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <m.button
                key={tile.id}
                type="button"
                aria-label={tile.label}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); tile.route(); }}
                className={`rk-surface p-3.5 rounded-[20px] flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2.5 text-left transition-all ${
                  tile.spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <span className={`w-10 h-10 rounded-[13px] ${tile.pill} flex items-center justify-center shrink-0`}>
                  <Icon size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[13.5px] font-extrabold text-[var(--rk-ink)] leading-tight truncate">
                    {tile.label}
                  </p>
                  <p className="text-[11px] text-[var(--rk-muted)] truncate mt-0.5">{tile.sub}</p>
                </div>
                <ChevronRight size={14} className="sm:hidden text-[var(--rk-muted)] shrink-0" />
              </m.button>
            );
          })}
        </div>
      </m.section>

      {/* ============================================================
          6. COLLECTOR METAL OFFICER PASS CARD + DAILY CHECKLIST
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <RankosPrimeMetalCard
            userName={user.displayName || user.name || firstName}
            examName={examDisplayName}
            rankTitle={rankTier?.name || 'Officer Cadet'}
            xp={xp}
            streakDays={streakDays}
            hasPass={hasPass}
            passDaysLeft={passDaysLeft}
            isDark={isDark}
            onStartBlitz={() => onOpenTool?.('blitz')}
            onOpenLeaderboard={() => onOpenTool?.('leaderboard')}
            onOpenPass={onOpenPass}
            onAction={(act) => {
              if (act === 'blitz') onOpenTool?.('blitz');
              else if (act === 'leaderboard') onOpenTool?.('leaderboard');
              else if (act === 'pass') onOpenPass?.();
            }}
          />
        </div>

        {/* Daily Discipline Checklist */}
        <div className="lg:col-span-5 rk-surface p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="rk-kicker">Daily Discipline</p>
                <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Today’s Targets</h3>
              </div>
              <span className="rk-pill-accent px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-extrabold">
                {dailyGoals.filter((g) => g.done).length}/{dailyGoals.length}
              </span>
            </div>

            <div className="space-y-2">
              {dailyGoals.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  className="w-full p-2.5 rounded-[14px] rk-surface-sunken flex items-center gap-2.5 text-left transition-colors hover:border-[var(--rk-accent-border)]"
                >
                  {goal.done ? (
                    <CheckCircle2 size={17} className="text-[var(--rk-success)] shrink-0" />
                  ) : (
                    <Circle size={17} className="text-[var(--rk-muted)] shrink-0" />
                  )}
                  <span
                    className={`text-xs font-bold leading-snug ${
                      goal.done ? 'line-through text-[var(--rk-muted)]' : 'text-[var(--rk-ink)]'
                    }`}
                  >
                    {goal.text}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {showPassPromo && onOpenPass && (
            <button
              type="button"
              onClick={() => { playChime(); onOpenPass(); }}
              className="w-full p-3 rounded-[16px] flex items-center justify-between gap-2 border text-left transition-transform active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, rgba(230,190,115,0.14) 0%, rgba(37,87,245,0.10) 100%)',
                borderColor: 'rgba(230,190,115,0.45)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles size={15} className="text-[var(--rk-gold-ink)] shrink-0" />
                <span className="text-xs font-extrabold text-[var(--rk-ink)] truncate">
                  Unlock all 5 exams with RankVolt Pass
                </span>
              </div>
              <ChevronRight size={14} className="text-[var(--rk-gold-ink)] shrink-0" />
            </button>
          )}
        </div>
      </m.section>

      {/* ============================================================
          7. RECENT CBT RUNS (Honest Empty / Live Scorecard Links)
         ============================================================ */}
      {examAttempts.length > 0 && (
        <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="rk-kicker">Recent Telemetry</p>
              <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Latest Attempts</h3>
            </div>
            <button
              type="button"
              onClick={() => { playTick(); onOpenExam?.(examId, 'blocks'); }}
              className="text-xs font-bold text-[var(--rk-accent)] hover:underline"
            >
              Practice more →
            </button>
          </div>

          <div className="space-y-2">
            {examAttempts.slice(0, 3).map((att, idx) => (
              <button
                key={att.id || idx}
                type="button"
                onClick={() => { playTick(); onViewAttempt?.(att); }}
                className="w-full p-3 rounded-[16px] rk-surface-sunken flex items-center justify-between gap-3 text-left hover:border-[var(--rk-accent-border)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">
                    {att.testTitle || att.title || 'Chapter Block Run'}
                  </p>
                  <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                    {att.correct ?? 0} correct · {att.wrong ?? 0} wrong
                  </p>
                </div>
                <span className="rk-pill-accent px-2.5 py-1 rounded-full text-xs font-mono-num font-extrabold shrink-0">
                  {Math.round(Number(att.accuracy) || 0)}% acc
                </span>
              </button>
            ))}
          </div>
        </m.section>
      )}

      {/* Hydration / Sync subtle footer badge */}
      {!hydrated && (
        <p className="text-center text-[11px] font-semibold text-[var(--rk-muted)] inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck size={13} /> Syncing telemetry…
        </p>
      )}
    </m.div>
  );
}
