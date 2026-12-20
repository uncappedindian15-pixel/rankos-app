import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Flame, Zap, Timer, Check, Calendar, X, ChevronRight,
  RotateCcw, Download, TrendingUp, Bell, Trophy, BookOpen
} from 'lucide-react';
import {
  ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber,
  AnimatedProgressRing, WeeklyCurveSpark, InteractiveTrendChart, ExamAdmitPass
} from './motion';
import {
  TiltSpotlightCard, RankosPrimeMetalCard, CrystalCircuitEngine,
  SummitDioramaStage, KaizenDisciplineMonolith, AtmosphericQuoteCard
} from './WarPrimitives';
import { playTick, playChime, playSuccess, playSoftTap } from './sound';

// ================================================================
// RANKOS WAR-LEVEL HOME COMMAND CENTER
// Zero generic cards — fuses all 3 bespoke physical worlds:
// 1. NOVA Eclipse Warrior Hero + 3D Titanium Prime Card + Kaizen Monolith + Ember Streak
// 2. Crystal-Bevel Acrylic 4-Module Circuit Engine with Flowing Energy Pipes
// 3. 3D Isometric Clay Summit Island Diorama + Physical Notched Exam Admit Pass
// ================================================================
export function UltraHomeDashboard({
  appState,
  setAppState,
  targetExam,
  rankTier,
  isDark,
  onOpenExam,
  onStartTest,
  onViewAttempt,
  onGoRevise,
  onLaunchBlitz,
  onOpenLeaderboard,
  onOpenFocus,
  onOpenTargetPicker,
  globalAnnouncement,
  onDismissAnnouncement,
  unfinishedTest,
  onResumeUnfinished,
  onDiscardUnfinished,
  showInstallBanner,
  onInstallApp,
  onDismissInstallBanner,
  onAllGoalsCelebration,
  helpers
}) {
  const {
    INITIAL_GK_CAPSULES,
    getLocalDateKey,
    isSubjectWisePyq,
    compareFullPyqs,
    compareSubjectWisePyqs,
    getTestAttemptSummary,
    getEffectiveMarking,
    formatCleanTestTitle,
    getTestQuestionCount,
    extractQuestionSubject
  } = helpers;

  const {
    user,
    attempts = [],
    tests = [],
    notes = [],
    dailyGoals = [],
    streakDays = 0,
    gkCapsules = INITIAL_GK_CAPSULES,
    examDates = {}
  } = appState;

  const [gkIndex, setGkIndex] = useState(0);
  const [editingDate, setEditingDate] = useState(false);
  const [dateDraft, setDateDraft] = useState(examDates[targetExam.id] || '');
  const [telemetrySlide, setTelemetrySlide] = useState(0);
  const telemetryScrollRef = useRef(null);

  // Keep the exam countdown editor aligned when the user switches missions.
  useEffect(() => {
    if (!editingDate) setDateDraft(examDates[targetExam.id] || '');
  }, [editingDate, examDates, targetExam.id]);

  const daysLeft = useMemo(() => {
    const raw = examDates[targetExam.id];
    if (!raw) return null;
    const diff = Math.ceil((new Date(raw).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? diff : 0;
  }, [examDates, targetExam.id]);

  const stats = useMemo(() => {
    const todayKey = getLocalDateKey();
    const totalSolved = attempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const solvedToday = attempts
      .filter((a) => a.date && getLocalDateKey(new Date(a.date)) === todayKey)
      .reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const avgAccuracy = attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.accuracy || 0), 0) / attempts.length)
      : 0;

    const subjMap = {};
    attempts.slice(0, 12).forEach((att) => {
      const t = tests.find((x) => x.id === att.testId);
      if (!t || !Array.isArray(t.questions)) return;
      t.questions.forEach((q, qi) => {
        const sub = extractQuestionSubject ? extractQuestionSubject(q, t) : (q.subject || t.subject || 'General');
        if (!subjMap[sub]) subjMap[sub] = { right: 0, total: 0 };
        const ans = att.answers?.[q.id] ?? att.answers?.[qi];
        if (ans !== undefined && ans !== null) {
          subjMap[sub].total += 1;
          if (ans === q.correct_index) subjMap[sub].right += 1;
        }
      });
    });

    const subjectDots = Object.entries(subjMap)
      .filter(([, v]) => v.total > 0)
      .map(([name, v]) => ({ name, pct: Math.round((v.right / v.total) * 100) }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4);

    const trend = [...attempts]
      .slice(0, 7)
      .reverse()
      .map((a, idx) => ({
        name: `M${idx + 1}`,
        score: Math.max(0, Math.round((a.score / Math.max(1, a.maxScore)) * 100))
      }));

    const days7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = getLocalDateKey(d);
      const active = attempts.some((a) => a.date && getLocalDateKey(new Date(a.date)) === key);
      return {
        key,
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        active,
        isToday: i === 6
      };
    });

    return { avgAccuracy, totalSolved, solvedToday, subjectDots, trend, days7 };
  }, [attempts, tests, getLocalDateKey, extractQuestionSubject]);

  const examTests = useMemo(() => tests.filter((t) => t.exam_id === targetExam.id), [tests, targetExam.id]);
  const examNotes = useMemo(() => notes.filter((n) => n.exam_id === targetExam.id), [notes, targetExam.id]);
  const mocksOnly = useMemo(() => examTests.filter((t) => t.category === 'Mock'), [examTests]);
  const fullPyqs = useMemo(() => examTests.filter((t) => t.category === 'PYQ' && !isSubjectWisePyq(t)).sort(compareFullPyqs), [examTests, isSubjectWisePyq, compareFullPyqs]);
  const subjPyqs = useMemo(() => examTests.filter((t) => isSubjectWisePyq(t)).sort(compareSubjectWisePyqs), [examTests, isSubjectWisePyq, compareSubjectWisePyqs]);

  const upNextQueue = useMemo(() => {
    const firstPerSubj = [];
    const seen = new Set();
    subjPyqs.forEach((t) => {
      if (!seen.has(t.subject)) {
        seen.add(t.subject);
        firstPerSubj.push(t);
      }
    });
    const combined = [...mocksOnly.slice(0, 4), ...fullPyqs.slice(0, 6), ...firstPerSubj.slice(0, 4)];
    const sorted = [...combined].sort((a, b) => {
      const aDone = attempts.some((x) => x.testId === a.id) ? 1 : 0;
      const bDone = attempts.some((x) => x.testId === b.id) ? 1 : 0;
      return aDone - bDone;
    }).slice(0, 5);

    return sorted.map((t) => {
      const isSubj = isSubjectWisePyq(t);
      const summary = getTestAttemptSummary(t.id, attempts);
      const mk = getEffectiveMarking(t);
      return {
        id: t.id,
        badge: t.category === 'Mock' ? '5-Set Mock' : isSubj ? `${t.subject} PYQ` : 'Full PYQ',
        title: formatCleanTestTitle(t.title, targetExam.name),
        meta: `${getTestQuestionCount(t)} Qs · ${t.duration_minutes}m · +${mk.positive}/${mk.negative > 0 ? `-${mk.negative}` : '0'}`,
        summary,
        test: t
      };
    });
  }, [mocksOnly, fullPyqs, subjPyqs, attempts, targetExam.name, isSubjectWisePyq, getTestAttemptSummary, getEffectiveMarking, formatCleanTestTitle, getTestQuestionCount]);

  const doneCount = dailyGoals.filter((g) => g.done).length;
  const goalsPct = dailyGoals.length > 0 ? Math.round((doneCount / dailyGoals.length) * 100) : 0;
  const ringValue = stats.avgAccuracy > 0 ? stats.avgAccuracy : goalsPct;
  const ringLabel = stats.avgAccuracy > 0 ? 'ACCURACY' : 'SPRINT';

  const toggleGoal = (goalId) => {
    setAppState((prev) => {
      const target = prev.dailyGoals.find((g) => g.id === goalId);
      const nextGoals = prev.dailyGoals.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
      const wasDone = prev.dailyGoals.every((g) => g.done);
      const nowDone = nextGoals.every((g) => g.done);
      if (!wasDone && nowDone) {
        playSuccess();
        setTimeout(() => onAllGoalsCelebration?.(), 60);
      } else if (target && !target.done) {
        playChime();
      } else {
        playSoftTap();
      }
      return { ...prev, dailyGoals: nextGoals, dailyGoalsDate: getLocalDateKey() };
    });
  };

  const handleGoalAction = (goalId) => {
    if (goalId === 'g1') onOpenExam(targetExam.id, 'pyq', 'full');
    else if (goalId === 'g2') onOpenExam(targetExam.id, 'notes', null);
    else onGoRevise();
  };

  const saveExamDate = () => {
    playChime();
    setAppState((prev) => ({
      ...prev,
      examDates: { ...(prev.examDates || {}), [targetExam.id]: dateDraft }
    }));
    setEditingDate(false);
  };

  const clearExamDate = () => {
    playSoftTap();
    setDateDraft('');
    setAppState((prev) => {
      const next = { ...(prev.examDates || {}) };
      delete next[targetExam.id];
      return { ...prev, examDates: next };
    });
    setEditingDate(false);
  };

  const remainingExamTests = useMemo(() => {
    const doneIds = new Set(attempts.map((a) => a.testId));
    return examTests.filter((t) => !doneIds.has(t.id)).length;
  }, [examTests, attempts]);

  const recommendedDailyPace = useMemo(() => {
    if (daysLeft === null || daysLeft <= 0) return null;
    const studyWindow = Math.max(1, daysLeft - 5);
    return Math.max(1, Math.min(8, Math.ceil(Math.max(1, remainingExamTests) / studyWindow)));
  }, [daysLeft, remainingExamTests]);

  const handleTelemetryScroll = () => {
    const el = telemetryScrollRef.current;
    if (!el) return;
    const cardW = el.scrollWidth / 3;
    const idx = Math.min(2, Math.max(0, Math.round(el.scrollLeft / Math.max(1, cardW))));
    if (idx !== telemetrySlide) setTelemetrySlide(idx);
  };

  const scrollToTelemetrySlide = (idx) => {
    const el = telemetryScrollRef.current;
    if (!el) return;
    playTick();
    setTelemetrySlide(idx);
    const cardW = el.scrollWidth / 3;
    el.scrollTo({ left: idx * cardW, behavior: 'smooth' });
  };

  const primaryTest = upNextQueue[0]?.test || examTests[0] || null;
  const currentGk = gkCapsules[gkIndex % Math.max(1, gkCapsules.length)];

  const defaultSubjects = [
    { name: 'PYQ Precision', pct: stats.avgAccuracy || 0 },
    { name: 'Daily Sprint', pct: goalsPct },
    { name: 'Consistency', pct: Math.min(100, (streakDays || 0) * 14) },
    { name: 'Vault Mastery', pct: appState.mistakes.length === 0 ? 100 : Math.max(15, 100 - appState.mistakes.length * 8) }
  ];
  const displaySubjectDots = stats.subjectDots.length >= 2 ? stats.subjectDots : defaultSubjects;

  const launchPrimarySprint = () => {
    if (primaryTest) onStartTest(primaryTest, 'timed');
    else onOpenExam(targetExam.id, 'pyq', 'full');
  };

  return (
    <motion.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-10"
    >
      {/* Broadcast & PWA Install Strips */}
      <AnimatePresence>
        {(globalAnnouncement?.message || globalAnnouncement?.text) && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="rk-surface px-4 py-3 flex items-center justify-between gap-3 border-[var(--rk-gold-border)]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell size={15} className="text-[var(--rk-gold)] shrink-0" />
              <p className="text-xs sm:text-sm font-semibold text-[var(--rk-ink)] truncate">
                {globalAnnouncement.message || globalAnnouncement.text}
              </p>
            </div>
            <button type="button" onClick={onDismissAnnouncement} className="text-[var(--rk-muted)] hover:text-[var(--rk-ink)] shrink-0">
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {showInstallBanner && (
        <motion.div variants={BENTO_ITEM} className="sm:hidden rk-surface px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[var(--rk-gold-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rk-hardware-squircle w-9 h-9 flex items-center justify-center shrink-0">
              <Download size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--rk-ink)]">Install RANKOS App</p>
              <p className="text-[11px] sm:text-xs text-[var(--rk-muted)] mt-0.5">2 MB · Full-screen &amp; offline</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={onInstallApp} className="rk-btn-primary h-9 px-4 text-xs font-extrabold">Install</button>
            <button type="button" onClick={onDismissInstallBanner} aria-label="Dismiss install card" className="rk-btn-secondary w-9 h-9 flex items-center justify-center shrink-0"><X size={13} /></button>
          </div>
        </motion.div>
      )}

      {/* URGENT RESUME CBT PASS */}
      {unfinishedTest && (
        <motion.div
          variants={BENTO_ITEM}
          className="rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border"
          style={{
            backgroundColor: isDark ? '#14110B' : '#0F1E30',
            borderColor: 'rgba(229,186,105,0.52)',
            color: '#FAF6EE',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-11 h-11 rounded-[14px] bg-[#E5BA69]/18 border border-[#E5BA69]/55 text-[#F8E1A6] flex items-center justify-center shrink-0"
            >
              <Play size={18} fill="currentColor" />
            </motion.span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BA69]">
                Unfinished CBT Paper Saved
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold truncate mt-0.5">
                {unfinishedTest.testTitle || 'Active Mock Paper'}
              </h3>
              <p className="text-xs text-[#C6C0B4] font-mono-num">
                {Object.keys(unfinishedTest.answers || {}).length} answered · Timer paused cleanly
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onResumeUnfinished}
              className="min-h-[44px] px-5 rounded-full bg-[#E5BA69] text-[#090A0D] text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
            >
              <Play size={14} fill="currentColor" />
              <span>Resume Paper</span>
            </motion.button>
            <button
              type="button"
              onClick={onDiscardUnfinished}
              className="min-h-[44px] px-3 rounded-full border border-white/15 text-xs font-bold text-[#C6C0B4] hover:text-white"
            >
              Discard
            </button>
          </div>
        </motion.div>
      )}

      {/* ================================================================
          ROW 1: SIGNATURE 3D HERO STAGE + BRUSHED-TITANIUM "RANKOS PRIME" CARD
         ================================================================ */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <motion.div variants={BENTO_ITEM} className="xl:col-span-7 flex flex-col">
          {isDark ? (
            <TiltSpotlightCard
              maxTilt={3.5}
              spotlightColor="rgba(229, 186, 105, 0.16)"
              className="flex-1 rounded-[28px] sm:rounded-[32px] border p-5 sm:p-8 min-h-[268px] sm:min-h-[365px] flex flex-col justify-between"
              style={{
                backgroundColor: '#06070B',
                borderColor: 'rgba(229,186,105,0.32)',
                boxShadow: 'var(--rk-elev-2)'
              }}
            >
              <img
                src="/art/nova-hero-eclipse.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-92 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(96deg, rgba(5,6,10,0.96) 0%, rgba(5,6,10,0.74) 55%, rgba(5,6,10,0.18) 100%)'
                }}
              />

              {/* Subtle Floating Gold Micro-Embers (Disabled in Lite Mode via CSS) */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                {[18, 42, 68, 84].map((left, i) => (
                  <span
                    key={left}
                    className="rk-ember-dot absolute bottom-6 w-1 h-1 rounded-full bg-[#F8E1A6]"
                    style={{ left: `${left}%`, animationDelay: `${i * 1.3}s` }}
                  />
                ))}
              </div>

              {/* Top Exam Status Bar + Interactive Countdown Pace Pill */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => { playTick(); onOpenTargetPicker(); }}
                    className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] bg-[#E6BE73]/15 border border-[#E6BE73]/45 text-[#FAEAAC] hover:bg-[#E6BE73]/25 transition-colors"
                  >
                    {targetExam.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => { playTick(); setEditingDate((v) => !v); }}
                    className="px-2.5 py-1 rounded-full text-[10px] font-mono-num font-bold bg-white/8 border border-white/15 text-[#E8E2D5] hover:border-[#E6BE73]/50 flex items-center gap-1.5 transition-colors"
                  >
                    <Calendar size={11} className="text-[#E6BE73]" />
                    <span>
                      {daysLeft !== null
                        ? `${daysLeft}d left${recommendedDailyPace ? ` · ${recommendedDailyPace} sets/day` : ''}`
                        : `Set Exam Date`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Editorial Manifesto + Gold-Rimmed Obsidian Pill CTA */}
              <div className="relative z-10 my-4 sm:my-6 max-w-lg space-y-3 sm:space-y-4">
                <span className="hidden sm:block text-3xl font-serif leading-none text-[#E6BE73]">&ldquo;</span>
                <h1 className="font-display text-[22px] sm:text-[36px] font-extrabold uppercase italic leading-[1.08] tracking-tight text-[#FAF6EE]">
                  The grind looks lonely before it looks{' '}
                  <span className="text-[#E6BE73] not-italic">legendary.</span>
                </h1>
                <p className="text-[11px] sm:text-xs font-mono-num uppercase tracking-[0.18em] text-[#9A9386]">
                  — Keep Building · {user?.firstName || 'Aspirant'}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { playTick(); launchPrimarySprint(); }}
                    className="rk-btn-eclipse min-h-[48px] pl-5 pr-2 text-xs sm:text-sm tracking-[0.1em] uppercase flex items-center gap-3.5"
                  >
                    <span>{primaryTest ? 'Enter Sprint Paper' : 'Open Exam Vault'}</span>
                    <span className="w-8 h-8 rounded-full border border-[#E6BE73]/70 bg-[#E6BE73]/18 flex items-center justify-center text-[#FAEAAC]">
                      <Play size={13} fill="currentColor" />
                    </span>
                  </motion.button>
                </div>
              </div>

              {/* Weekly Progress Dotted Gold Climbing Curve */}
              <div className="relative z-10 pt-3 sm:pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.20em] text-[#A8A194] mb-1">
                  <span>Weekly Progress</span>
                  <AnimatedNumber value={stats.avgAccuracy || goalsPct} suffix="%" className="text-sm font-extrabold text-[#E6BE73]" />
                </div>
                <WeeklyCurveSpark
                  points={stats.trend.length >= 2 ? stats.trend.map((t) => t.score) : [18, 30, 26, 48, 44, 68, 64, Math.max(42, goalsPct)]}
                  isDark={true}
                />
              </div>
            </TiltSpotlightCard>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4 sm:gap-5">
              <ExamAdmitPass
                exam={targetExam}
                daysLeft={daysLeft}
                testCount={examTests.length}
                noteCount={examNotes.length}
                ctaLabel={primaryTest ? 'Start Next Paper' : 'Browse Papers'}
                onCta={() => { playTick(); launchPrimarySprint(); }}
                onSwitchExam={onOpenTargetPicker}
                isDark={false}
              />

              {/* Compact Platinum Sapphire Quick Stats Strip */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rk-crystal-block p-3.5 sm:p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)]">Today</p>
                  <AnimatedNumber value={stats.solvedToday} className="text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1 block" />
                </div>
                <div className="rk-crystal-block p-3.5 sm:p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)]">Solved</p>
                  <AnimatedNumber value={stats.totalSolved} className="text-xl sm:text-2xl font-extrabold text-[var(--rk-terracotta)] mt-1 block" />
                </div>
                <button
                  type="button"
                  onClick={() => { playTick(); setEditingDate((v) => !v); }}
                  className="rk-crystal-block p-3.5 sm:p-4 text-left hover:border-[var(--rk-terracotta)]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)] flex items-center gap-1">
                    <Calendar size={11} className="text-[var(--rk-terracotta)]" /> Countdown
                  </p>
                  <p className="font-mono-num text-xs sm:text-sm font-extrabold text-[var(--rk-ink)] mt-1.5 truncate">
                    {daysLeft !== null ? `${daysLeft}d · ${recommendedDailyPace || 1}/day` : 'Set Date →'}
                  </p>
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Right: 3D Tilting Physical Black-Titanium "RANKOS PRIME" Card */}
        <motion.div variants={BENTO_ITEM} className="xl:col-span-5">
          <RankosPrimeMetalCard
            user={user}
            targetExam={targetExam}
            rankTier={rankTier}
            xp={appState.xp || 0}
            weeklyXp={appState.weeklyXp || 0}
            mistakesCount={appState.mistakes.length}
            daysLeft={daysLeft}
            onStartSprint={launchPrimarySprint}
            onLaunchBlitz={onLaunchBlitz}
            onOpenFocus={onOpenFocus}
            onGoRevise={onGoRevise}
          />
        </motion.div>
      </section>

      {/* 1-TAP MOBILE QUICK-ACTION PILL STRIP (Instant Above-the-Fold Thumb Access) */}
      <motion.div variants={BENTO_ITEM} className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5 lg:hidden">
        {[
          { label: 'Mocks', icon: BookOpen, onClick: () => onOpenExam(targetExam.id, 'mock', 'chapter'), accent: true },
          { label: '60s Blitz', icon: Zap, onClick: onLaunchBlitz },
          { label: 'Focus', icon: Timer, onClick: onOpenFocus },
          { label: 'Rankers', icon: Trophy, onClick: onOpenLeaderboard },
          { label: `Vault (${appState.mistakes.length})`, icon: RotateCcw, onClick: onGoRevise }
        ].map((chip) => {
          const Icon = chip.icon;
          return (
            <motion.button
              key={chip.label}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); chip.onClick(); }}
              className={`min-h-[40px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                chip.accent ? 'rk-btn-primary' : 'rk-btn-secondary'
              }`}
            >
              <Icon size={13} />
              <span>{chip.label}</span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Inline Exam Date Editor + Auto Daily Pace Preview */}
      <AnimatePresence>
        {editingDate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden"
          >
            <div className="space-y-0.5">
              <span className="text-xs font-extrabold text-[var(--rk-ink)] flex items-center gap-2">
                <Calendar size={15} className="text-[var(--rk-terracotta)]" />
                Target Exam Date ({targetExam.name})
              </span>
              <p className="text-[11px] text-[var(--rk-muted)]">
                Auto-calculates your daily mock pace to finish 5 days before exam day.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input type="date" value={dateDraft} onChange={(e) => setDateDraft(e.target.value)} className="rk-input h-9 px-3 text-xs font-mono-num" />
              <button type="button" onClick={saveExamDate} className="rk-btn-primary h-9 px-4 rounded-full text-xs">Save</button>
              {examDates[targetExam.id] && (
                <button type="button" onClick={clearExamDate} className="rk-btn-secondary h-9 px-3 rounded-full text-xs text-[var(--rk-danger)]">Clear</button>
              )}
              <button type="button" onClick={() => setEditingDate(false)} className="rk-btn-secondary h-9 px-3 rounded-full text-xs">Close</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================
          ROW 2: LIVE TELEMETRY TRIO (Mobile Snap-Carousel -> Desktop 12-Col Bento)
         ================================================================ */}
      <section className="space-y-3">
        <div
          ref={telemetryScrollRef}
          onScroll={handleTelemetryScroll}
          className="flex lg:grid lg:grid-cols-12 gap-3.5 lg:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 pb-1 lg:pb-0 no-scrollbar items-stretch"
        >
        {/* Card 1: Overall Progress Ring + Subject Matrix + Zero-Dep Interactive Touch-Scrub Chart */}
        <motion.div variants={BENTO_ITEM} className="w-[86vw] max-w-[360px] lg:w-auto lg:max-w-none shrink-0 snap-center lg:col-span-4 rk-surface p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
                Overall Progress
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                Performance Ring
              </h2>
            </div>
            <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[11px] font-mono-num font-bold">
              {attempts.length} {attempts.length === 1 ? 'Mock' : 'Mocks'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <AnimatedProgressRing percentage={ringValue} size={112} strokeWidth={9} isDark={isDark} label={ringLabel} />
            <div className="flex-1 min-w-0 space-y-2">
              {displaySubjectDots.map((row, idx) => (
                <div key={row.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: idx === 0 ? 'var(--rk-terracotta)' : idx === 1 ? 'var(--rk-gold)' : idx === 2 ? 'var(--rk-success)' : 'var(--rk-ink)'
                      }}
                    />
                    <span className="text-[11px] font-semibold text-[var(--rk-ink-2)] truncate">{row.name}</span>
                  </div>
                  <span className="font-mono-num text-[11px] font-extrabold text-[var(--rk-ink)]">{row.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--rk-border)]">
            {stats.trend.length >= 2 ? (
              <InteractiveTrendChart data={stats.trend} isDark={isDark} height={64} />
            ) : (
              <div className="flex items-center justify-between text-xs text-[var(--rk-muted)]">
                <span className="flex items-center gap-1.5"><TrendingUp size={14} className="text-[var(--rk-terracotta)]" /> Solve 2 mocks for trend</span>
                <button type="button" onClick={launchPrimarySprint} className="font-bold text-[var(--rk-terracotta)] hover:underline">Start →</button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Card 2: Today's Sprint Schedule */}
        <motion.div variants={BENTO_ITEM} className="w-[86vw] max-w-[360px] lg:w-auto lg:max-w-none shrink-0 snap-center lg:col-span-4 rk-surface p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
                Daily Cadence
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                Today&apos;s Schedule
              </h2>
            </div>
            <span className="rk-pill-terracotta px-2.5 py-1 rounded-full font-mono-num text-[11px] font-extrabold">
              {doneCount}/{dailyGoals.length}
            </span>
          </div>

          <div className="space-y-2.5 flex-1">
            {dailyGoals.map((goal) => (
              <div
                key={goal.id}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-[14px] bg-[var(--rk-surface-2)]/70 border border-[var(--rk-border)]"
              >
                <button type="button" onClick={() => toggleGoal(goal.id)} className="flex items-center gap-2.5 min-w-0 text-left flex-1">
                  <motion.span
                    animate={{ scale: goal.done ? [1, 1.18, 1] : 1 }}
                    transition={ULTRA_SPRINGS.bounce}
                    className="w-5 h-5 rounded-[7px] flex items-center justify-center shrink-0 border"
                    style={
                      goal.done
                        ? { backgroundColor: isDark ? '#E6BE73' : '#2557F5', borderColor: isDark ? '#E6BE73' : '#2557F5', color: isDark ? '#06070B' : '#FFF' }
                        : { backgroundColor: 'var(--rk-surface-1)', borderColor: 'var(--rk-border-strong)' }
                    }
                  >
                    {goal.done && <Check size={12} strokeWidth={3} />}
                  </motion.span>
                  <span className={`text-xs font-semibold truncate ${goal.done ? 'line-through text-[var(--rk-muted)]' : 'text-[var(--rk-ink)]'}`}>
                    {goal.title || goal.label}
                  </span>
                </button>
                <button type="button" onClick={() => handleGoalAction(goal.id)} className="text-[11px] font-bold text-[var(--rk-terracotta)] hover:underline shrink-0">
                  Go →
                </button>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--rk-border)] flex items-center justify-between text-xs">
            <span className="text-[var(--rk-muted)]">Mistake Vault</span>
            <button type="button" onClick={onGoRevise} className="font-mono-num font-extrabold text-[var(--rk-ink)] hover:text-[var(--rk-terracotta)]">
              {appState.mistakes.length} pending →
            </button>
          </div>
        </motion.div>

        {/* Card 3: Liquid-Gold Ember Focus Streak */}
        <motion.div
          variants={BENTO_ITEM}
          className="w-[86vw] max-w-[360px] lg:w-auto lg:max-w-none shrink-0 snap-center lg:col-span-4 relative rounded-[24px] overflow-hidden border p-5 sm:p-6 min-h-[240px] flex flex-col justify-between"
          style={{
            backgroundColor: '#05070C',
            borderColor: 'rgba(230,190,115,0.32)',
            color: '#F5F7FA',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <img src="/art/nova-streak-ember.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover object-right opacity-90 pointer-events-none" />
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(104deg, rgba(5,7,12,0.96) 0%, rgba(5,7,12,0.68) 54%, rgba(5,7,12,0.16) 100%)' }} />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.20em] text-[#E6BE73] flex items-center gap-1.5">
              <Flame size={13} /> Focus Streak
            </span>
            <button type="button" onClick={onOpenLeaderboard} className="text-[11px] font-bold text-[#F8E2A8] hover:underline">
              League →
            </button>
          </div>

          <div className="relative z-10 my-3">
            <div className="flex items-baseline gap-2.5">
              <AnimatedNumber value={streakDays || 0} className="text-6xl font-extrabold leading-none text-white" />
              <span className="text-xs font-bold uppercase tracking-[0.20em] text-[#E6BE73]">Days</span>
            </div>
            <p className="text-xs text-[#A3AEBE] mt-2 max-w-[230px]">
              Keep your daily streak ignited across mocks, PYQs, and Pomodoro drills.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-2 pt-3 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              {stats.days7.map((d) => (
                <span
                  key={d.key}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-mono-num font-bold border"
                  style={
                    d.active
                      ? { backgroundColor: '#E6BE73', borderColor: '#FFF2C6', color: '#06070B' }
                      : d.isToday
                      ? { backgroundColor: 'rgba(230,190,115,0.18)', borderColor: '#E6BE73', color: '#FAEAAC' }
                      : { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.14)', color: '#8F9BB0' }
                  }
                >
                  {d.label}
                </span>
              ))}
            </div>
            <button type="button" onClick={onOpenFocus} className="text-[11px] font-bold text-[#E6BE73] hover:underline shrink-0">
              Timer
            </button>
          </div>
        </motion.div>
        </div>

        {/* Mobile Carousel Pill Indicators */}
        <div className="flex lg:hidden items-center justify-center gap-2 pt-0.5" role="tablist" aria-label="Telemetry cards">
          {['Progress', 'Schedule', 'Streak'].map((label, idx) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={telemetrySlide === idx}
              aria-label={`View ${label}`}
              onClick={() => scrollToTelemetrySlide(idx)}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: telemetrySlide === idx ? 22 : 7,
                backgroundColor:
                  telemetrySlide === idx
                    ? isDark ? '#E6BE73' : '#2557F5'
                    : 'var(--rk-border-strong)'
              }}
            />
          ))}
        </div>
      </section>

      {/* ================================================================
          ROW 3: CRYSTAL-ACRYLIC 4-MODULE CIRCUIT ENGINE
         ================================================================ */}
      <motion.div variants={BENTO_ITEM}>
        <CrystalCircuitEngine
          targetExam={targetExam}
          fullCount={fullPyqs.length}
          subjCount={subjPyqs.length}
          mockCount={mocksOnly.length}
          noteCount={examNotes.length}
          isDark={isDark}
          onOpenModule={(tab, folder) => onOpenExam(targetExam.id, tab, folder)}
        />
      </motion.div>

      {/* ================================================================
          ROW 4: 3D CRYSTAL SUMMIT DIORAMA + SANKALP WARRIOR MONOLITH
         ================================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.div variants={BENTO_ITEM} className="lg:col-span-8">
          <SummitDioramaStage
            xp={appState.xp || 0}
            targetExam={targetExam}
            isDark={isDark}
            onExplorePath={() => onOpenExam(targetExam.id, 'mock', null)}
          />
        </motion.div>
        <motion.div variants={BENTO_ITEM} className="lg:col-span-4">
          <KaizenDisciplineMonolith
            accuracy={stats.avgAccuracy}
            focusSessions={appState.focusSessionsCompleted || 0}
            streakDays={streakDays}
            onStartFocus={onOpenFocus}
          />
        </motion.div>
      </section>

      {/* ================================================================
          ROW 5: NUMBERED UP NEXT QUEUE + ATMOSPHERIC QUOTE / GK CAPSULE DECK
         ================================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <motion.div variants={BENTO_ITEM} className="lg:col-span-7 rk-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Recommended Queue</p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">Up Next · {targetExam.short || targetExam.name}</h2>
            </div>
            <button type="button" onClick={() => onOpenExam(targetExam.id, 'pyq', 'full')} className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline flex items-center gap-1">
              <span>All Papers</span> <ChevronRight size={14} />
            </button>
          </div>
          <div className="divide-y divide-[var(--rk-border)]">
            {upNextQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--rk-muted)]">Open Exams to explore all live catalogs.</div>
            ) : (
              upNextQueue.map((item, idx) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--rk-surface-2)]/60 transition-colors">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-num text-xs font-extrabold text-[var(--rk-muted)] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rk-pill-terracotta px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">{item.badge}</span>
                        {item.summary && (
                          <span className="pill-mint px-2 py-0.5 rounded-md text-[10px] font-mono-num font-bold">
                            Best {item.summary.bestAccuracy}%
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--rk-ink)] truncate mt-1">{item.title}</h3>
                      <p className="text-[11px] font-mono-num text-[var(--rk-muted)]">{item.meta}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.summary?.latestAttempt && (
                      <button type="button" onClick={() => onViewAttempt(item.summary.latestAttempt)} className="rk-btn-secondary h-9 px-3 text-xs font-bold hidden sm:inline-flex items-center">
                        Review
                      </button>
                    )}
                    <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => onStartTest(item.test, 'timed')} className="rk-btn-primary h-9 px-3.5 text-xs flex items-center gap-1">
                      <Play size={11} fill="currentColor" />
                      <span>{item.summary ? 'Retake' : 'Start'}</span>
                    </motion.button>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {currentGk && (
          <motion.div variants={BENTO_ITEM} className="lg:col-span-5">
            <AtmosphericQuoteCard
              tag={currentGk.tag}
              title={currentGk.title}
              body={currentGk.summary || currentGk.fact}
              indexLabel={`${(gkIndex % gkCapsules.length) + 1}/${gkCapsules.length}`}
              onPrev={() => setGkIndex((i) => (i - 1 + gkCapsules.length) % gkCapsules.length)}
              onNext={() => setGkIndex((i) => (i + 1) % gkCapsules.length)}
            />
          </motion.div>
        )}
      </section>
    </motion.div>
  );
}
