import { useMemo, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  Play, ChevronRight, ArrowRight, Layers, FileText, BookOpen, Brain,
  Zap, Trophy, Flame, AlertTriangle, CheckCircle2, Circle, Sparkles,
  Award, ShieldCheck, Clock, SlidersHorizontal, Plus, X, Download
} from 'lucide-react';
import { getExamById } from '../../core/exams.js';
import { isFreeTest } from '../../core/testAccess.js';
import { getTestQuestionCount } from '../../core/marking.js';
import { getChapterRegistryForExam, getRegistryChaptersTotal, matchItemToChapter } from '../../core/syllabi.js';
import { RankosPrimeMetalCard } from '../../ultra/WarPrimitives.jsx';
import {
  ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber
} from '../../ultra/motion.jsx';
import { getLocalDateKey } from '../../shared/testUtils.js';
import { passExpirySummary } from '../../core/passDisplay.js';
import { playTick, playChime, playSuccess, playSoftTap } from '../../shared/sound.js';

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const QUICK_TARGET_PRESETS = [
  'Solve 1 Chapter-Wise Mock (20 Qs)',
  'Practice 25 PYQs',
  'Revise 1 Short Note',
  'Clear Mistake Vault',
];

function normalizeExamId(id) {
  return String(id || '').trim().toLowerCase();
}

function getExamDisplayName(examId, targetExam) {
  return targetExam?.name || getExamById(examId)?.name || String(examId || '').toUpperCase() || 'Your exam';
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
  // No date is not a place for a made-up cycle label ("Live 2026 Cycle" was
  // shown for a Jan-2027 paper). Callers fall back to the registry pattern.
  const dateStr = targetExam?.examDate || targetExam?.nextDate || '';
  if (!dateStr) return { label: '', daysLeft: null };
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return { label: dateStr, daysLeft: null };
  const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return { label: 'Exam cycle active', daysLeft: 0 };
  return { label: `${diff} days left`, daysLeft: diff };
}

function findPrimaryStarterTest(examTests, { hasPass = false } = {}) {
  if (!Array.isArray(examTests)) return null;
  // Free sets first: a Set 1 is not free just because it is Set 1.
  const free = examTests.filter((t) => isFreeTest(t));
  const primaryFree = free.find((t) => t.block_number === 1) || free[0];
  if (primaryFree) return primaryFree;
  // Without a Pass there is no honest free test to launch. Keep the CTA as
  // Browse instead of opening a paid paper and immediately showing a paywall.
  if (!hasPass) return null;
  return examTests.find((t) => t.block_number === 1) || examTests[0] || null;
}

function computeLast7DaysActivity(attempts) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dayIdx = (d.getDay() + 6) % 7;
    buckets.push({
      key: getLocalDateKey(d),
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
    const key = getLocalDateKey(d);
    const entry = map.get(key);
    if (entry) entry.count += 1;
  });
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  return buckets.map((b) => ({
    ...b,
    heightPct: b.count > 0 ? Math.max(26, Math.round((b.count / maxCount) * 100)) : 12,
  }));
}

function normalizeGoalItem(goal, idx) {
  const rawLabel = String(goal?.text || goal?.title || '').trim();
  const cleanLabel = /focus chamber|pomodoro/i.test(rawLabel)
    ? 'Clear 5 Mistake Vault questions'
    : rawLabel;
  return {
    id: goal?.id || `g-${idx + 1}`,
    text: cleanLabel,
    title: cleanLabel,
    done: Boolean(goal?.done),
    custom: Boolean(goal?.custom),
  };
}

// =========================================================================
// HOME STUDENT PROGRESS COCKPIT (Compact 2-Square Bento + Manual Targets)
// =========================================================================
export function MissionCockpit({
  hydrated = true,
  catalogEmpty = false,
  isOwner = false,
  isOwnerBypass = false,
  onOpenOwnerStudio,
  appState,
  setAppState,
  targetExam,
  isDark = false,
  uiLang = 'en',
  hasPass = false,
  // True while the subscription read is still in flight. Prevents the very
  // visible "Free Plan · Get Pass ₹99 → PRO" flip for paying students on
  // refresh (a false negative that reads like the purchase was lost).
  passPending = false,
  passDaysLeft = 0,
  passEndsAt = null,
  passSettings,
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
  showInstallBanner = false,
  onInstallApp,
  onDismissInstallBanner,
}) {
  const [newTargetText, setNewTargetText] = useState('');
  // Paid students see their live Pass + exact expiry right on the Home header.
  const passBadge = hasPass ? passExpirySummary(passEndsAt) : null;
  const passSettled = !passPending;

  const user = appState?.user || {};
  const firstName = useMemo(() => {
    const raw = user.firstName || user.displayName || user.name || 'Aspirant';
    return String(raw).trim().split(/\s+/)[0] || 'Aspirant';
  }, [user.firstName, user.displayName, user.name]);

  const examId = normalizeExamId(targetExam?.id || appState?.targetExamId || '');
  const examDisplayName = getExamDisplayName(examId, targetExam);
  const examDateInfo = useMemo(() => getExamDateInfo(targetExam), [targetExam]);
  // Show a real countdown only when the registry carries a real exam date;
  // otherwise show the real paper pattern. Never a made-up "cycle" label.
  const examMeta = useMemo(() => {
    if (Number.isFinite(examDateInfo.daysLeft)) {
      return { label: examDateInfo.label, a11yLabel: 'Target exam date' };
    }
    const pattern = getExamById(examId)?.tagline || '';
    return { label: pattern, a11yLabel: 'Exam pattern' };
  }, [examDateInfo, examId]);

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
  const starterTest = useMemo(
    () => findPrimaryStarterTest(examTests, { hasPass: hasPass || isOwner || isOwnerBypass }),
    [examTests, hasPass, isOwner, isOwnerBypass]
  );

  const xp = Number(appState?.xp) || 0;
  const weeklyXp = Number(appState?.weeklyXp) || 0;
  const streakDays = Number(appState?.streakDays) || 0;
  const rankTier = rankTierProp || computeRankTierFallback(xp);

  // Accurate student telemetry (honest zeros when no attempts)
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
      const pct = Number(a.scorePct ?? a.accuracy ?? (tot > 0 ? Math.round((c / tot) * 100) : 0));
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
  const totalSyllabusChapters = getRegistryChaptersTotal(registry) || 0;

  const totalChaptersStarted = useMemo(() => {
    const subjects = Array.isArray(registry?.subjects) ? registry.subjects : [];
    const revisedSet = new Set(Array.isArray(appState?.revisedNotes) ? appState.revisedNotes : []);
    const attemptedIds = new Set(examAttempts.map((a) => a.testId));
    const attemptedBlocks = examTests.filter((t) => t.chapter && attemptedIds.has(t.id));
    return subjects.reduce((sum, subj) => {
      const chapters = Array.isArray(subj.chapters) ? subj.chapters : [];
      const doneCount = chapters.filter((ch) => {
        const slug = typeof ch === 'string' ? ch : ch.slug || ch.id || ch.name;
        return revisedSet.has(slug) || attemptedBlocks.some((t) => matchItemToChapter(t, ch));
      }).length;
      return sum + doneCount;
    }, 0);
  }, [registry, appState?.revisedNotes, examAttempts, examTests]);

  const syllabusPct = useMemo(
    () => (totalSyllabusChapters > 0 ? Math.min(100, Math.round((totalChaptersStarted / totalSyllabusChapters) * 100)) : 0),
    [totalChaptersStarted, totalSyllabusChapters]
  );

  const weeklyActivity = useMemo(() => computeLast7DaysActivity(examAttempts), [examAttempts]);

  // Student-editable Today's Targets (supports both `text` and legacy `title` cleanly)
  const dailyGoals = useMemo(() => {
    if (Array.isArray(appState?.dailyGoals)) {
      return appState.dailyGoals
        .map(normalizeGoalItem)
        .filter((g) => g.text.length > 0);
    }
    return [];
  }, [appState?.dailyGoals]);

  const completedGoalsCount = dailyGoals.filter((g) => g.done).length;
  const allTargetsDone = dailyGoals.length > 0 && completedGoalsCount === dailyGoals.length;

  const updateDailyGoals = (updater) => {
    setAppState?.((prev) => {
      const current = Array.isArray(prev.dailyGoals)
        ? prev.dailyGoals.map(normalizeGoalItem).filter((g) => g.text.length > 0)
        : [];
      const next = updater(current);
      const todayKey = getLocalDateKey();
      return { ...prev, dailyGoals: next, dailyGoalsDate: todayKey };
    });
  };

  const handleAddTarget = (rawText) => {
    const clean = String(rawText ?? newTargetText).trim().slice(0, 90);
    if (!clean) return;
    playChime();
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    updateDailyGoals((list) => [...list, { id, text: clean, title: clean, done: false, custom: true }]);
    setNewTargetText('');
  };

  const toggleGoal = (goalId) => {
    playTick();
    updateDailyGoals((list) => {
      const next = list.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
      const toggled = next.find((g) => g.id === goalId);
      if (toggled?.done) playSuccess();
      return next;
    });
  };

  const removeGoal = (goalId) => {
    playSoftTap();
    updateDailyGoals((list) => list.filter((g) => g.id !== goalId));
  };

  const availablePresets = useMemo(() => {
    const existing = new Set(dailyGoals.map((g) => g.text.toLowerCase()));
    return QUICK_TARGET_PRESETS.filter((p) => !existing.has(p.toLowerCase())).slice(0, 3);
  }, [dailyGoals]);

  // Primary CTA action (slim editorial obsidian & gold bar)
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
  const primaryCtaTitle = starterTest && hasTestsForExam ? (starterTest.block_number ? `Start Chapter-Wise Mock · Set ${starterTest.block_number}` : 'Start First Mock') : 'Browse Chapter-Wise Mocks';
  // One short line: the title already names the paper, so the meta only has to
  // answer "how long / how many". (It used to wrap to two lines and made the
  // Home action bar ~80px tall.)
  const primaryCtaMeta = starterTest && hasTestsForExam
    ? `${getTestQuestionCount(starterTest) || 20} questions · timed`
    : `No tests are available for ${shortExamName} yet`;

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-3 sm:space-y-4 pb-5"
    >
      {/* Optional Announcement Banner */}
      <AnimatePresence>
        {globalAnnouncement && (
          <m.div
            /* Height-animated so a late-arriving announcement slides the page
               open instead of snapping every card down after first paint. */
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="rk-surface overflow-hidden border-[var(--rk-accent-border)]"
          >
            <div className="px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[var(--rk-accent)] shrink-0 motion-safe:animate-pulse" />
                <p className="text-[12px] font-semibold text-[var(--rk-ink)] truncate">{globalAnnouncement.message || globalAnnouncement.title}</p>
              </div>
              {onDismissAnnouncement && (
                <button
                  type="button"
                  onClick={onDismissAnnouncement}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] shrink-0"
                >
                  Dismiss
                </button>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Persistent install entry: one clear CTA on every screen size instead of
          a second floating popup competing with the dashboard. */}
      {showInstallBanner && onInstallApp && (
        <m.section
          variants={BENTO_ITEM}
          aria-label="Install RankVolt app"
          className="rk-surface p-3 sm:p-4 border-[var(--rk-accent-border)]"
        >
          <div className="flex items-start gap-2.5">
            <span className="w-10 h-10 rounded-[12px] rk-pill-accent flex items-center justify-center shrink-0">
              <Download size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-extrabold text-[var(--rk-ink)]">
                Download RankVolt App
              </p>
              <p className="text-[12px] font-medium text-[var(--rk-muted)] mt-0.5">
                Install on your Home Screen for quick access to mocks and notes.
              </p>
              <button
                type="button"
                onClick={() => { playChime(); onInstallApp(); }}
                className="rk-btn-primary mt-2.5 w-full sm:w-auto min-h-[44px] px-4 text-[12px] font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Download size={14} aria-hidden="true" />
                Install App
              </button>
            </div>
            {onDismissInstallBanner && (
              <button
                type="button"
                onClick={onDismissInstallBanner}
                aria-label="Dismiss app install option"
                className="w-11 h-11 -my-2 -mr-2 rounded-full flex items-center justify-center shrink-0 text-[var(--rk-muted)] hover:text-[var(--rk-ink)]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </m.section>
      )}

      {/* Unfinished CBT Session Resume Pill */}
      {unfinishedTest && (
        <m.div
          variants={BENTO_ITEM}
          className="rk-surface p-3 flex flex-wrap items-center justify-between gap-3 border-[var(--rk-accent)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[10px] rk-pill-accent flex items-center justify-center shrink-0">
              <Clock size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[var(--rk-ink)] truncate">
                Resume: {unfinishedTest.title || 'In-progress test'}
              </p>
              <p className="text-[11px] text-[var(--rk-muted)]">Saved automatically · continue where you paused</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { playChime(); onResumeUnfinished?.(); }}
              className="rk-btn-primary px-4 min-h-[44px] text-[12px] font-bold"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => { playTick(); onDiscardUnfinished?.(); }}
              className="rk-btn-secondary px-3 min-h-[44px] text-[12px] font-bold"
            >
              Discard
            </button>
          </div>
        </m.div>
      )}

      {/* ============================================================
          1. TIGHT HEADER ROW
         ============================================================ */}
      <m.header
        variants={BENTO_ITEM}
        className="flex items-start justify-between gap-3 pt-0.5"
      >
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-[17px] font-bold tracking-tight text-[var(--rk-ink)] leading-tight">
            {getGreeting(uiLang, firstName)}
          </h1>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] font-medium text-[var(--rk-muted)]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--rk-accent)] shrink-0" />
            <span className="break-words">{examDisplayName}</span>
            {examMeta.label ? (
              <>
                <span aria-hidden="true">·</span>
                <span
                  aria-label={examMeta.a11yLabel}
                  className="font-mono-num text-[var(--rk-accent-ink)] font-bold"
                >
                  {examMeta.label}
                </span>
              </>
            ) : null}
            {/* Plan status is a quiet inline chip — never a second, price-led CTA
                row. The Pass card below is the one surface that offers the Pass. */}
            {!passSettled ? (
              <span
                role="status"
                aria-label="Checking your RankVolt Pass"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full rk-micro border motion-safe:animate-pulse"
                style={{
                  backgroundColor: 'var(--rk-surface-2)',
                  borderColor: 'var(--rk-border)',
                  color: 'var(--rk-muted)',
                }}
              >
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--rk-muted)]" />
                <span>Checking Pass…</span>
              </span>
            ) : passBadge ? (
              <span
                aria-label={`RankVolt Pass active, ${passBadge.headerLabel}`}
                title={`RankVolt Pass · ${passBadge.headerLabel} · ${passBadge.daysLeftLabel}`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full rk-micro font-mono-num border"
                style={{
                  backgroundColor: 'rgba(12,148,104,0.10)',
                  borderColor: 'rgba(12,148,104,0.30)',
                  color: isDark ? '#A7F3D0' : '#0C7A52',
                }}
              >
                <ShieldCheck size={11} aria-hidden="true" />
                <span>PRO</span>
                <span className="normal-case font-sans font-bold tracking-normal">· {passBadge.headerLabel}</span>
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded-full rk-micro border"
                style={{
                  backgroundColor: 'var(--rk-surface-2)',
                  borderColor: 'var(--rk-border)',
                  color: 'var(--rk-muted)',
                }}
              >
                Free plan
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => { playTick(); onOpenTargetPicker?.(); }}
          className="rk-btn-secondary px-2.5 py-1.5 min-h-[44px] text-[12px] font-bold shrink-0 inline-flex items-center gap-1"
        >
          <span>Switch exam</span>
          <ChevronRight size={13} />
        </button>
      </m.header>

      {/* ============================================================
          2. STUDENT REPORT — readiness ring + colour-coded stat rows
          (redesigned 25 Dec 2026: ring is instantly readable, every
          row has its own colour, empty weeks show dots not dead bars)
         ============================================================ */}
      <m.section
        variants={BENTO_ITEM}
        aria-label="Your progress"
        className="rk-surface relative overflow-hidden p-3 sm:p-4 space-y-3"
      >
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[3px]"
          style={{ background: 'linear-gradient(90deg, transparent, #2557F5, #E6BE73, transparent)' }}
        />
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="rk-micro text-[var(--rk-muted)]">
            Your progress so far
          </span>
          <span className="flex items-center gap-1.5">
            {streakDays > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold rk-pill-gold">
                <Flame size={12} /> {streakDays} day streak
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold rk-pill-gold">
              <Zap size={12} /> <AnimatedNumber value={xp} /> XP
            </span>
          </span>
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          {/* Readiness ring */}
          <div className="shrink-0 text-center">
            <div className="relative w-[76px] h-[76px] sm:w-[92px] sm:h-[92px] mx-auto">
              <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="rvReadinessGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2557F5" />
                    <stop offset="100%" stopColor="#E6BE73" />
                  </linearGradient>
                </defs>
                <circle cx="56" cy="56" r="44" fill="none" stroke="var(--rk-surface-3)" strokeWidth="9" />
                <m.circle
                  cx="56"
                  cy="56"
                  r="44"
                  fill="none"
                  stroke="url(#rvReadinessGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 44}
                  initial={{ strokeDashoffset: 2 * Math.PI * 44 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 44 * (1 - (metrics.attemptsCount > 0 ? Math.max(4, metrics.readinessScore) : 0) / 100) }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[18px] sm:text-[20px] font-extrabold text-[var(--rk-ink)] leading-none">
                  {metrics.attemptsCount > 0 ? metrics.readinessScore : 0}
                </span>
                <span className="text-[11px] font-semibold text-[var(--rk-muted)] mt-0.5">/ 100</span>
              </div>
            </div>
            <p className="rk-micro text-[var(--rk-accent)] mt-0.5">Readiness</p>
          </div>

          {/* Colour-coded stat rows — everything wraps inside its row */}
          <div className="flex-1 min-w-0 space-y-1.5">
            {[
              {
                label: 'Accuracy',
                value: metrics.accuracy !== null ? `${metrics.accuracy}%` : '—',
                barPct: metrics.accuracy !== null ? metrics.accuracy : 0,
                color: '#0C9468',
                sub: metrics.accuracy !== null ? 'Across all your tests' : 'Not started yet',
              },
              {
                label: 'Syllabus',
                value: `${totalChaptersStarted}/${totalSyllabusChapters}`,
                barPct: syllabusPct,
                color: '#2557F5',
                sub: `${syllabusPct}% complete`,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="min-w-0 rounded-[12px] px-2.5 py-1.5"
                style={{ backgroundColor: `${row.color}14` }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="rk-micro flex items-center gap-1.5 min-w-0" style={{ color: row.color }}>
                    <span aria-hidden="true" className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                    <span className="truncate">{row.label}</span>
                  </span>
                  <span className="font-display text-[13px] font-bold text-[var(--rk-ink)] leading-none shrink-0">{row.value}</span>
                </div>
                <div className="h-1 rounded-full overflow-hidden mt-1" style={{ backgroundColor: 'var(--rk-surface-3)' }} role="img" aria-label={`${row.label} ${row.sub}`}>
                  <m.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(0, Math.min(100, row.barPct))}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                </div>
                <p className="text-[11px] font-medium text-[var(--rk-muted)] mt-0.5 leading-snug">{row.sub}</p>
              </div>
            ))}

            <div className="rounded-[12px] px-2.5 py-1.5 min-w-0" style={{ backgroundColor: '#B8862814' }}>
              <div className="flex items-baseline justify-between gap-2 min-w-0">
                <span className="rk-micro flex items-center gap-1.5 min-w-0" style={{ color: '#B88628' }}>
                  <span aria-hidden="true" className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: '#B88628' }} />
                  <span className="truncate">Questions Solved</span>
                </span>
                <span className="font-display text-[13px] font-bold text-[var(--rk-ink)] leading-none shrink-0">
                  <AnimatedNumber value={metrics.totalSolved} />
                </span>
              </div>
              <p className="text-[11px] font-medium text-[var(--rk-muted)] leading-snug mt-0.5">
                {metrics.totalCorrect > 0 ? `${metrics.totalCorrect} correct so far` : metrics.attemptsCount > 0 ? 'Keep going — every question counts' : 'Take your first mock to begin'}
              </p>
            </div>
          </div>
        </div>

        {/* Last 7 days activity — dots when a day is empty, bars when active */}
        <div className="pt-2.5 border-t border-[var(--rk-border)]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="rk-micro text-[var(--rk-muted)]">Last 7 days</span>
            <span className="text-[11px] font-semibold text-[var(--rk-muted)]">
              {weeklyActivity.reduce((sum, d) => sum + d.count, 0) > 0
                ? `${weeklyActivity.reduce((sum, d) => sum + d.count, 0)} test${weeklyActivity.reduce((sum, d) => sum + d.count, 0) === 1 ? '' : 's'} this week`
                : 'No tests in the last 7 days'}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 items-end h-[26px]" aria-hidden="true">
            {weeklyActivity.map((day, idx) => (
              <div key={day.key} className="h-full flex items-end justify-center">
                {day.count > 0 ? (
                  <m.span
                    initial={{ height: 4 }}
                    animate={{ height: `${Math.max(24, day.heightPct)}%` }}
                    transition={{ duration: 0.5, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full max-w-[12px] rounded-full block"
                    style={{
                      background: day.isToday
                        ? 'linear-gradient(180deg, #E6BE73 0%, #B88628 100%)'
                        : 'linear-gradient(180deg, #3B7BFF 0%, #1E46C8 100%)',
                    }}
                  />
                ) : (
                  <span
                    className="w-[7px] h-[7px] rounded-full block mb-[3px]"
                    style={{ backgroundColor: day.isToday ? '#E6BE73' : 'var(--rk-surface-3)' }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center mt-1">
            {weeklyActivity.map((day) => (
              <span
                key={day.key}
                className={`text-[11px] font-mono-num font-semibold leading-none ${
                  day.isToday ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)]'
                }`}
              >
                {day.label}
              </span>
            ))}
          </div>
        </div>
      </m.section>

      {/* ============================================================
          3. SLIM EDITORIAL OBSIDIAN & GOLD ACTION BAR (Single .hm-cta)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Your next step">
        <m.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={handlePrimaryAction}
          className="hm-cta w-full min-h-[48px] px-3 py-1.5 rounded-[14px] flex items-center justify-between gap-3 text-left border transition-all"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, #1D3A75 0%, #101E42 55%, #0A1128 100%)'
              : 'linear-gradient(135deg, #2B5CFF 0%, #1B42C4 55%, #0D1B4C 100%)',
            borderColor: 'rgba(230, 190, 115, 0.45)',
            boxShadow: isDark
              ? '0 12px 26px -14px rgba(0,0,0,0.85), inset 0 1px 0 rgba(250,234,172,0.16)'
              : '0 12px 26px -14px rgba(27,66,196,0.55), inset 0 1px 0 rgba(255,255,255,0.18)',
            color: '#FAF8F4',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #FAF0C8 0%, #E6BE73 100%)',
                color: '#07090F',
              }}
            >
              {starterTest && hasTestsForExam ? <Play size={14} fill="currentColor" /> : <Layers size={15} />}
            </span>
            <div className="min-w-0">
              <p className="font-display text-[13px] font-bold text-white leading-snug line-clamp-1">
                {primaryCtaTitle}
              </p>
              <p className="text-[11px] font-medium text-[#B8C4DA] line-clamp-1">
                {primaryCtaMeta}
              </p>
            </div>
          </div>

          <span
            className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: 'rgba(230, 190, 115, 0.14)',
              borderColor: 'rgba(230, 190, 115, 0.38)',
              color: '#FAEAAC',
            }}
          >
            <ArrowRight size={14} />
          </span>
        </m.button>

        {isOwner && !hasTestsForExam && onOpenOwnerStudio && (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={onOpenOwnerStudio}
              className="min-h-[44px] inline-flex items-center text-[var(--rk-type-xs)] font-bold text-[var(--rk-accent)] hover:underline"
            >
              Open Admin Studio to publish {examDisplayName} tests →
            </button>
          </div>
        )}
      </m.section>

      {/* ============================================================
          5. STUDY OPTIONS — plain-language tiles (Chapter-Wise Mocks first)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Study" className="space-y-2.5">
        <div className="px-0.5">
          <p className="rk-micro text-[var(--rk-muted)]">Start practice</p>
          <h2 className="font-display text-[15px] font-bold text-[var(--rk-ink)] leading-snug">
            What do you want to practice today?
          </h2>
          <p className="text-[11px] font-medium text-[var(--rk-muted)] mt-0.5">{examDisplayName} · {totalSyllabusChapters} chapters</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {[
            {
              id: 'blocks',
              label: 'Chapter-Wise Mocks',
              sub: hasTestsForExam ? '20 questions per chapter' : 'Coming soon',
              icon: Layers,
              tone: '#2557F5',
              route: () => onOpenExam?.(examId, 'mock', 'chapter'),
            },
            {
              id: 'pyqs',
              label: 'PYQs',
              sub: hasTestsForExam ? 'Real exam papers' : 'Coming soon',
              icon: FileText,
              tone: '#7C3AED',
              route: () => onOpenExam?.(examId, 'pyq'),
            },
            {
              id: 'mocks',
              label: 'Full Mocks',
              sub: hasTestsForExam ? 'Full paper · real timing' : 'Coming soon',
              icon: Award,
              tone: '#0C9468',
              route: () => onOpenExam?.(examId, 'mock', 'full'),
            },
            {
              id: 'notes',
              label: 'Short Notes',
              sub: examNotes.length > 0 ? `${examNotes.length} notes · quick revision` : 'Coming soon',
              icon: BookOpen,
              tone: '#9A6B14',
              route: () => onOpenExam?.(examId, 'notes'),
            },
            {
              id: 'flashcards',
              label: 'Flashcards',
              sub: hasTestsForExam ? 'Quick revision cards' : 'Starter decks',
              icon: Brain,
              tone: '#DB2777',
              spanFullMobile: true,
              route: () => onOpenExam?.(examId, 'cards'),
            },
          ].map((tile) => {
            const Icon = tile.icon;
            const iconTone = tile.id === 'notes' && isDark ? '#E6BE73' : tile.tone;
            return (
              <m.button
                key={tile.id}
                type="button"
                aria-label={tile.label}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); tile.route(); }}
                className={`rk-surface relative p-2.5 rounded-[14px] h-full min-h-[86px] flex flex-col items-start gap-1.5 text-left transition-colors ${
                  tile.spanFullMobile ? 'col-span-2 sm:col-span-1 min-h-[74px]' : ''
                }`}
                style={{
                  backgroundColor: `${tile.tone}14`,
                  borderColor: `${tile.tone}33`,
                }}
              >
                <span
                  className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${tile.tone}2E`, color: iconTone }}
                >
                  <Icon size={14} />
                </span>
                <span className="min-w-0 w-full">
                  <span className="block font-display text-[13px] font-bold text-[var(--rk-ink)] leading-snug">
                    {tile.label}
                  </span>
                  <span className="block text-[11px] text-[var(--rk-muted)] leading-snug line-clamp-2 mt-0.5">{tile.sub}</span>
                </span>
                <ChevronRight size={13} className="absolute top-2.5 right-2.5 text-[var(--rk-muted)]" aria-hidden="true" />
              </m.button>
            );
          })}
        </div>
      </m.section>

      {/* More tools — three equal tiles below the study options.
          (25 Dec fix: the old single squeezed row truncated labels
          to "Cust… / Ran… / Mist…" on phones — tiles never clip.) */}
      <m.section variants={BENTO_ITEM} aria-label="More tools" className="space-y-2">
        <p className="rk-micro px-0.5 text-[var(--rk-muted)]">More tools</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'custom-test', label: 'Custom Test', icon: SlidersHorizontal, tone: '#2557F5', onClick: () => { playChime(); onOpenTool?.('custom-test'); } },
            { id: 'leaderboard', label: 'Weekly Rankers', icon: Trophy, tone: '#9A6B14', onClick: () => { playTick(); onOpenTool?.('leaderboard'); } },
            { id: 'mistakes', label: 'Mistake Vault', icon: AlertTriangle, tone: '#C4364B', badge: allMistakes.length > 0 ? allMistakes.length : null, onClick: () => { playTick(); onGoRevise?.(); } },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <m.button
                key={tool.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={tool.onClick}
                aria-label={tool.badge ? `${tool.label}, ${tool.badge} due` : tool.label}
                className="rk-surface relative min-w-0 min-h-[70px] rounded-[14px] px-1.5 py-2 flex flex-col items-center justify-center gap-1 text-center transition-all"
                style={{ backgroundColor: `${tool.tone}14`, borderColor: `${tool.tone}33` }}
              >
                <span className="w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0" style={{ backgroundColor: `${tool.tone}2E`, color: tool.id === 'leaderboard' && isDark ? '#E6BE73' : tool.tone }}>
                  <Icon size={13} />
                </span>
                <span className="max-w-full break-words text-[13px] font-bold text-[var(--rk-ink)] leading-tight">{tool.label}</span>
                {tool.badge ? (
                  <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1 rounded-full bg-[#C4364B] text-white text-[var(--rk-type-xs)] font-black flex items-center justify-center">
                    {tool.badge > 99 ? '99+' : tool.badge}
                  </span>
                ) : null}
              </m.button>
            );
          })}
        </div>
      </m.section>

      {/* ============================================================
          6. SOVEREIGN OFFICER PASS CARD + INTERACTIVE TODAY'S TARGETS
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <RankosPrimeMetalCard
            user={user}
            userName={user.displayName || user.name || firstName}
            targetExam={targetExam}
            examName={examDisplayName}
            rankTier={rankTier}
            rankTitle={rankTier?.name || 'Officer Cadet'}
            xp={xp}
            weeklyXp={weeklyXp}
            daysLeft={examDateInfo.daysLeft}
            hasPass={hasPass}
            passPending={passPending}
            isOwnerBypass={isOwnerBypass}
            passDaysLeft={passDaysLeft}
            price3m={passSettings?.price3m || 99}
            price1y={passSettings?.price1y || 249}
            onOpenPass={onOpenPass}
            onAction={(act) => { if (act === 'pass') onOpenPass?.(); }}
          />
        </div>

        {/* Interactive Manual Today's Targets Card */}
        <div className="lg:col-span-5 rk-surface p-3 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="rk-micro text-[var(--rk-muted)]">Daily Discipline</p>
                <h3 className="font-display text-[13px] font-bold text-[var(--rk-ink)]">Today’s Targets</h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full rk-micro font-mono-num ${
                  allTargetsDone ? 'pill-mint' : 'rk-pill-accent'
                }`}
              >
                {completedGoalsCount}/{dailyGoals.length}
              </span>
            </div>

            {/* Thin Live Progress Bar */}
            {dailyGoals.length > 0 && (
              <div className="h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                <m.div
                  animate={{ width: `${Math.round((completedGoalsCount / dailyGoals.length) * 100)}%` }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{
                    background: allTargetsDone
                      ? 'linear-gradient(90deg, #10B981, #34D399)'
                      : 'linear-gradient(90deg, #2557F5, #E6BE73)',
                  }}
                />
              </div>
            )}

            {/* Inline Manual Target Creator */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddTarget();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={newTargetText}
                onChange={(e) => setNewTargetText(e.target.value)}
                maxLength={90}
                aria-label="Add today's study target"
                placeholder="Write your target for today…"
                className="flex-1 min-w-0 h-11 px-3 rounded-[12px] text-[13px] font-medium bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)] text-[var(--rk-ink)] placeholder:text-[var(--rk-muted)] outline-none focus:border-[var(--rk-accent)] transition-colors"
              />
              <m.button
                type="submit"
                whileTap={{ scale: 0.94 }}
                disabled={!newTargetText.trim()}
                aria-label="Add target"
                className="h-11 px-3 rounded-[12px] text-[var(--rk-type-xs)] font-bold inline-flex items-center gap-1 shrink-0 transition-opacity disabled:opacity-40"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)'
                    : 'linear-gradient(135deg, #0D1424 0%, #1B2C52 100%)',
                  color: isDark ? '#07090F' : '#FFFFFF',
                }}
              >
                <Plus size={14} />
                <span>Add</span>
              </m.button>
            </form>

            {/* Student Target List with Interactive Tick & Delete */}
            <div className="space-y-2">
              {dailyGoals.length === 0 ? (
                <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] py-1">
                  Add your own study goals above or tap a quick target below, then tick them off as you finish.
                </p>
              ) : (
                dailyGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className={`w-full px-2 py-1.5 rounded-[12px] flex items-center gap-2 border transition-colors ${
                      goal.done
                        ? 'bg-emerald-500/[0.07] border-emerald-500/25'
                        : 'rk-surface-sunken hover:border-[var(--rk-accent-border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      aria-pressed={goal.done}
                      className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5 text-left"
                    >
                      {goal.done ? (
                        <CheckCircle2 size={16} className="text-[var(--rk-success)] shrink-0" />
                      ) : (
                        <Circle size={16} className="text-[var(--rk-muted)] shrink-0" />
                      )}
                      <span
                        className={`text-[12px] font-semibold leading-snug break-words ${
                          goal.done ? 'line-through text-[var(--rk-muted)]' : 'text-[var(--rk-ink)]'
                        }`}
                      >
                        {goal.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGoal(goal.id)}
                      aria-label={`Remove target ${goal.text}`}
                      className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-3)] shrink-0 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Celebratory All-Done Pill OR 1-Tap Quick Suggestions */}
            {allTargetsDone ? (
              <div className="rounded-[12px] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--rk-success)] bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2">
                <Sparkles size={14} className="shrink-0" />
                <span>All targets completed today! Add one more to push further.</span>
              </div>
            ) : dailyGoals.length < 4 && availablePresets.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {availablePresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddTarget(preset)}
                    className="min-h-[44px] px-2.5 py-1.5 rounded-full text-[var(--rk-type-xs)] font-semibold bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:border-[var(--rk-border-strong)] transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {(showPassPromo || onOpenTool) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0 pt-1 border-t border-[var(--rk-border)]">
              {showPassPromo && passSettled && onOpenPass && (
                <button
                  type="button"
                  onClick={() => { playChime(); onOpenPass(); }}
                  className="min-h-[44px] inline-flex items-center gap-1 text-[var(--rk-type-xs)] font-bold text-[var(--rk-gold-ink)] hover:underline"
                >
                  Unlock all 5 exams
                  <ChevronRight size={12} aria-hidden="true" />
                </button>
              )}
              {onOpenTool && (
                <button
                  type="button"
                  title="Invite friends and earn free Pass days"
                  onClick={() => { playTick(); onOpenTool('refer'); }}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center gap-1 text-[var(--rk-type-xs)] font-bold text-[var(--rk-accent-ink)] hover:underline"
                >
                  Refer &amp; Earn
                  <ChevronRight size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </m.section>

      {/* ============================================================
          7. RECENT CBT RUNS
         ============================================================ */}
      {examAttempts.length > 0 && (
        <m.section variants={BENTO_ITEM} className="rk-surface p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="rk-micro text-[var(--rk-muted)]">Recent Telemetry</p>
              <h3 className="font-display text-[13px] font-bold text-[var(--rk-ink)]">Latest Attempts</h3>
            </div>
            <button
              type="button"
              onClick={() => { playTick(); onOpenExam?.(examId, 'mock', 'chapter'); }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center text-[var(--rk-type-xs)] font-bold text-[var(--rk-accent-ink)] hover:underline"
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
                className="w-full min-h-[44px] px-2.5 py-2 rounded-[12px] rk-surface-sunken flex items-center justify-between gap-3 text-left hover:border-[var(--rk-accent-border)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[var(--rk-ink)] truncate">
                    {att.testTitle || att.title || 'Chapter-Wise Mock'}
                  </p>
                  <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                    {att.correct ?? 0} correct · {att.wrong ?? 0} wrong
                  </p>
                </div>
                {(() => {
                  const acc = Math.round(Number(att.accuracy) || 0);
                  const tone = acc >= 75 ? '#0C9468' : acc >= 40 ? '#2557F5' : '#9A6B14';
                  return (
                    <span
                      className="px-2 py-0.5 rounded-full border text-[11px] font-mono-num font-bold shrink-0"
                      style={{
                        backgroundColor: `${tone}1A`,
                        borderColor: `${tone}40`,
                        color: tone === '#9A6B14' && isDark ? '#E6BE73' : tone,
                      }}
                    >
                      {acc}% acc
                    </span>
                  );
                })()}
              </button>
            ))}
          </div>
        </m.section>
      )}

      {!hydrated && (
        <p className="text-center text-[11px] font-semibold text-[var(--rk-muted)] inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck size={13} /> Syncing telemetry…
        </p>
      )}
    </m.div>
  );
}
