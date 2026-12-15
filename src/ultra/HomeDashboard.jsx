import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, ArrowRight, Flame, Trophy, Zap, Timer, BookOpen, FileText,
  Layers, Check, Calendar, Sparkles, X, ChevronRight, RotateCcw,
  Target, Download, TrendingUp, Cpu, Bell
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, Tooltip, XAxis
} from 'recharts';
import {
  ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber,
  AnimatedProgressRing, WeeklyCurveSpark, MissionRoadmap, ExamAdmitPass
} from './motion';

// ================================================================
// ULTRA PRO MAX HOME DASHBOARD
// Fuses all 3 signature references:
// - NOVA Dark: Eclipse Hero + Gold Ring + Ember Streak + Mission Roadmap
// - Alabaster Light: Notched Exam Admit Pass + Navy Countdown + Acrylic 4-Engine Conduit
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

  const daysLeft = useMemo(() => {
    const raw = examDates[targetExam.id];
    if (!raw) return null;
    const diff = Math.ceil((new Date(raw).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? diff : 0;
  }, [examDates, targetExam.id]);

  const stats = useMemo(() => {
    const latest = attempts[0];
    const todayKey = getLocalDateKey();
    const totalSolved = attempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const solvedToday = attempts
      .filter((a) => a.date && getLocalDateKey(new Date(a.date)) === todayKey)
      .reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const accuracy = latest ? latest.accuracy : 0;
    const avgAccuracy = attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.accuracy || 0), 0) / attempts.length)
      : 0;

    // Subject accuracy breakdown (for Image 1 top-right subject dot rows!)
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
      .map(([name, v]) => ({
        name,
        pct: Math.round((v.right / v.total) * 100)
      }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4);

    // 7-day sparkline trend
    const trend = [...attempts]
      .slice(0, 7)
      .reverse()
      .map((a, idx) => ({
        name: `M${idx + 1}`,
        score: Math.max(0, Math.round((a.score / Math.max(1, a.maxScore)) * 100))
      }));

    // 7-day calendar activity for Focus Streak bar
    const days7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = getLocalDateKey(d);
      const active = attempts.some((a) => a.date && getLocalDateKey(new Date(a.date)) === key);
      const label = d.toLocaleDateString('en-US', { weekday: 'narrow' });
      return { key, label, active, isToday: i === 6 };
    });

    return { accuracy, avgAccuracy, totalSolved, solvedToday, subjectDots, trend, days7 };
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
      const nextGoals = prev.dailyGoals.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
      const wasDone = prev.dailyGoals.every((g) => g.done);
      const nowDone = nextGoals.every((g) => g.done);
      if (!wasDone && nowDone) {
        setTimeout(() => onAllGoalsCelebration?.(), 60);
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
    setAppState((prev) => ({
      ...prev,
      examDates: { ...(prev.examDates || {}), [targetExam.id]: dateDraft }
    }));
    setEditingDate(false);
  };

  const primaryTest = upNextQueue[0]?.test || examTests[0] || null;
  const currentGk = gkCapsules[gkIndex % Math.max(1, gkCapsules.length)];

  // 4-Module Hardware Conduit Cards (Image 2 Framework!)
  const engineModules = [
    {
      id: 'full',
      tag: 'MODULE 01',
      title: 'Full PYQs',
      count: `${fullPyqs.length} papers`,
      desc: 'Authentic shift-wise papers with exact exam timing',
      icon: FileText,
      onClick: () => onOpenExam(targetExam.id, 'pyq', 'full')
    },
    {
      id: 'subj',
      tag: 'MODULE 02',
      title: 'Subject PYQs',
      count: `${subjPyqs.length} drills`,
      desc: 'Weightage-first chapters sorted by high-yield PYQs',
      icon: Target,
      onClick: () => onOpenExam(targetExam.id, 'pyq', 'subject')
    },
    {
      id: 'mock',
      tag: 'MODULE 03',
      title: '5-Set Mocks',
      count: `${mocksOnly.length} ladders`,
      desc: 'Progressive difficulty: Foundation to Exam Ready',
      icon: Layers,
      onClick: () => onOpenExam(targetExam.id, 'mock', null)
    },
    {
      id: 'notes',
      tag: 'MODULE 04',
      title: 'Short Notes',
      count: `${examNotes.length} guides`,
      desc: 'Crisp KaTeX formulas & last-minute revision sheets',
      icon: BookOpen,
      onClick: () => onOpenExam(targetExam.id, 'notes', null)
    }
  ];

  const defaultSubjects = [
    { name: 'Full PYQ Speed', pct: stats.avgAccuracy || 0 },
    { name: 'Daily Sprint', pct: goalsPct },
    { name: 'Consistency', pct: Math.min(100, (streakDays || 0) * 14) },
    { name: 'Vault Mastery', pct: appState.mistakes.length === 0 ? 100 : Math.max(15, 100 - appState.mistakes.length * 8) }
  ];
  const displaySubjectDots = stats.subjectDots.length >= 2 ? stats.subjectDots : defaultSubjects;

  return (
    <motion.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-8"
    >
      {/* Global Broadcast Banner */}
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

      {/* PWA Install Prompt (Subtle) */}
      {showInstallBanner && (
        <motion.div variants={BENTO_ITEM} className="rk-surface px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rk-hardware-squircle w-8 h-8 flex items-center justify-center shrink-0">
              <Download size={14} />
            </span>
            <p className="text-xs sm:text-sm font-semibold text-[var(--rk-ink)] truncate">
              Install RANKOS on your home screen for full-screen 60fps CBT mocks
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={onInstallApp} className="rk-btn-primary h-8 px-3 text-xs">
              Install
            </button>
            <button type="button" onClick={onDismissInstallBanner} className="rk-btn-secondary w-8 h-8 flex items-center justify-center">
              <X size={13} />
            </button>
          </div>
        </motion.div>
      )}

      {/* URGENT RESUME CBT BANNER (When an unfinished paper exists) */}
      {unfinishedTest && (
        <motion.div
          variants={BENTO_ITEM}
          className="rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border"
          style={{
            backgroundColor: isDark ? '#14110B' : '#0F1E30',
            borderColor: 'rgba(229,186,105,0.48)',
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
          ROW 1: SIGNATURE DUAL-PERSONALITY HERO
          - DARK  -> NOVA ECLIPSE CINEMATIC HERO STAGE (Image 1!)
          - LIGHT -> PHYSICAL NOTCHED EXAM ADMIT PASS + DARK COUNTDOWN TILE (Image 3!)
         ================================================================ */}
      {isDark ? (
        <motion.section
          variants={BENTO_ITEM}
          className="relative rounded-[32px] overflow-hidden border p-6 sm:p-8 lg:p-10 min-h-[310px] flex flex-col justify-between"
          style={{
            backgroundColor: '#07080D',
            borderColor: 'rgba(229,186,105,0.28)',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <motion.img
            src="/art/nova-hero-eclipse.jpg"
            alt=""
            aria-hidden="true"
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 w-full h-full object-cover object-right opacity-90 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(96deg, rgba(5,6,10,0.95) 0%, rgba(5,6,10,0.78) 54%, rgba(5,6,10,0.22) 100%)'
            }}
          />

          {/* Top Metadata Strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] bg-[#E5BA69]/15 border border-[#E5BA69]/40 text-[#F8E1A6]">
                {targetExam.name}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono-num font-bold bg-white/5 border border-white/10 text-[#C9C2B4]">
                {daysLeft !== null ? `${daysLeft} DAYS LEFT` : `${examTests.length} LIVE PAPERS`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingDate((v) => !v)}
              className="text-[11px] font-bold text-[#C9C2B4] hover:text-[#F8E1A6] flex items-center gap-1"
            >
              <Calendar size={12} />
              <span>{daysLeft !== null ? 'Edit Exam Date' : 'Set Exam Date'}</span>
            </button>
          </div>

          {/* Center Editorial Mission Headline + Gold Pill CTA (Image 1!) */}
          <div className="relative z-10 my-6 max-w-xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A8A194]">
              Welcome back, {user?.firstName || 'Aspirant'} · {rankTier?.name || 'Starter'}
            </p>
            <h1 className="font-display text-2xl sm:text-[36px] font-extrabold uppercase italic leading-[1.08] tracking-tight text-[#FAF6EE]">
              The grind looks lonely before it looks{' '}
              <span className="text-[#E5BA69] not-italic">legendary.</span>
            </h1>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => primaryTest ? onStartTest(primaryTest, 'timed') : onOpenExam(targetExam.id, 'pyq', 'full')}
                className="rk-btn-eclipse min-h-[50px] pl-6 pr-2.5 text-xs sm:text-sm tracking-[0.08em] uppercase flex items-center gap-4"
              >
                <span>{primaryTest ? 'Enter Sprint Paper' : 'Open Exam Papers'}</span>
                <span className="w-8 h-8 rounded-full border border-[#E5BA69]/70 bg-[#E5BA69]/15 flex items-center justify-center text-[#F8E1A6]">
                  <Play size={13} fill="currentColor" />
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onOpenFocus}
                className="min-h-[50px] px-4 rounded-full border border-white/15 bg-black/40 text-xs font-bold text-[#E6DFD2] hover:border-[#E5BA69]/50 flex items-center gap-2"
              >
                <Timer size={14} className="text-[#E5BA69]" />
                <span>Focus Mode</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onLaunchBlitz}
                className="min-h-[50px] px-4 rounded-full border border-white/15 bg-black/40 text-xs font-bold text-[#E6DFD2] hover:border-[#E5BA69]/50 flex items-center gap-2"
              >
                <Zap size={14} className="text-[#E5BA69]" />
                <span>60s Blitz</span>
              </motion.button>
            </div>
          </div>

          {/* Bottom Weekly Progress Gold Sparkline Strip (Image 1 Center Bottom!) */}
          <div className="relative z-10 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-7">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-[#A8A194] mb-1">
                <span>Weekly Progress</span>
                <AnimatedNumber value={stats.avgAccuracy || goalsPct} suffix="%" className="text-sm font-extrabold text-[#E5BA69]" />
              </div>
              <WeeklyCurveSpark
                points={stats.trend.length >= 2 ? stats.trend.map((t) => t.score) : [18, 28, 24, 46, 40, 66, 62, Math.max(40, goalsPct)]}
                isDark={true}
              />
            </div>
            <div className="sm:col-span-5 flex items-center justify-between sm:justify-end gap-5 text-right">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#A8A194]">Solved Today</p>
                <AnimatedNumber value={stats.solvedToday} className="text-lg font-extrabold text-[#FAF6EE]" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#A8A194]">Total Solved</p>
                <AnimatedNumber value={stats.totalSolved} className="text-lg font-extrabold text-[#E5BA69]" />
              </div>
            </div>
          </div>
        </motion.section>
      ) : (
        /* LIGHT MODE: Physical Notched Exam Admit Pass + Dark Midnight Navy Telemetry Tile (Image 3!) */
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8">
            <ExamAdmitPass
              exam={targetExam}
              daysLeft={daysLeft}
              testCount={examTests.length}
              noteCount={examNotes.length}
              ctaLabel={primaryTest ? 'Start Next Paper' : 'Browse Papers'}
              onCta={() => primaryTest ? onStartTest(primaryTest, 'timed') : onOpenExam(targetExam.id, 'pyq', 'full')}
              onSwitchExam={onOpenTargetPicker}
              isDark={false}
            />
          </div>

          {/* High-Contrast Dark Telemetry Card (Directly inspired by Image 3's dark 29° weather card!) */}
          <motion.div
            variants={BENTO_ITEM}
            whileHover={{ y: -2, transition: ULTRA_SPRINGS.tap }}
            className="lg:col-span-4 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between gap-4 border"
            style={{
              backgroundColor: '#141D29',
              borderColor: 'rgba(15,30,48,0.2)',
              color: '#FAF6EE',
              boxShadow: 'var(--rk-elev-2)'
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BA69]">
                  Daily Telemetry
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <AnimatedNumber
                    value={daysLeft !== null ? daysLeft : stats.solvedToday}
                    className="text-4xl font-extrabold leading-none text-white"
                  />
                  <span className="text-xs font-semibold text-[#A9B4C2]">
                    {daysLeft !== null ? 'days left' : 'Qs today'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDate((v) => !v)}
                className="w-9 h-9 rounded-[12px] bg-white/10 hover:bg-white/15 flex items-center justify-center text-[#E5BA69]"
                title="Set Exam Date"
              >
                <Calendar size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-white/10 text-center">
              <div>
                <p className="text-[10px] text-[#A9B4C2] uppercase">Streak</p>
                <p className="font-mono-num text-sm font-extrabold text-[#F8E1A6] mt-0.5">{streakDays}d</p>
              </div>
              <div>
                <p className="text-[10px] text-[#A9B4C2] uppercase">XP</p>
                <p className="font-mono-num text-sm font-extrabold text-white mt-0.5">{(appState.xp || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] text-[#A9B4C2] uppercase">Vault</p>
                <p className="font-mono-num text-sm font-extrabold text-white mt-0.5">{appState.mistakes.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onOpenFocus}
                className="min-h-[42px] rounded-[12px] bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <Timer size={13} className="text-[#E5BA69]" />
                <span>Focus</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onLaunchBlitz}
                className="min-h-[42px] rounded-[12px] bg-[#C86A34] hover:bg-[#B25A27] text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <Zap size={13} />
                <span>60s Blitz</span>
              </motion.button>
            </div>
          </motion.div>
        </section>
      )}

      {/* Optional Inline Exam Date Editor */}
      <AnimatePresence>
        {editingDate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-[var(--rk-terracotta)]" />
              <span className="text-xs font-bold text-[var(--rk-ink)]">
                Target Exam Date ({targetExam.name}):
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateDraft}
                onChange={(e) => setDateDraft(e.target.value)}
                className="rk-input h-9 px-3 text-xs font-mono-num"
              />
              <button type="button" onClick={saveExamDate} className="rk-btn-primary h-9 px-4 text-xs">
                Save
              </button>
              <button type="button" onClick={() => setEditingDate(false)} className="rk-btn-secondary h-9 px-3 text-xs">
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================
          ROW 2: OVERALL PROGRESS RING + TODAY'S SPRINT SCHEDULE (Image 1 Top-Right!)
         ================================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Overall Progress Ring + Subject Breakdown Dots + Mini Trend */}
        <motion.div variants={BENTO_ITEM} className="lg:col-span-6 rk-surface p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
                Overall Progress
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                Performance Telemetry
              </h2>
            </div>
            <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[11px] font-mono-num font-bold">
              {attempts.length} Attempts
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <AnimatedProgressRing
              percentage={ringValue}
              size={122}
              strokeWidth={9}
              isDark={isDark}
              label={ringLabel}
            />

            <div className="flex-1 w-full space-y-2.5">
              {displaySubjectDots.map((row, idx) => (
                <div key={row.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: idx === 0
                          ? (isDark ? '#E5BA69' : '#C86A34')
                          : idx === 1
                          ? (isDark ? '#F5D99B' : '#0F1E30')
                          : idx === 2
                          ? 'var(--rk-success)'
                          : 'var(--rk-gold)'
                      }}
                    />
                    <span className="text-xs sm:text-[13px] font-semibold text-[var(--rk-ink-2)] truncate">
                      {row.name}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-extrabold text-[var(--rk-ink)]">
                    {row.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Score Curve OR Directional Empty State */}
          <div className="pt-4 border-t border-[var(--rk-border)]">
            {stats.trend.length >= 2 ? (
              <div className="h-[88px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.trend} margin={{ top: 4, right: 6, left: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ultraScoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isDark ? '#E5BA69' : '#C86A34'} stopOpacity={0.34} />
                        <stop offset="100%" stopColor={isDark ? '#E5BA69' : '#C86A34'} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" hide />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--rk-surface-1)',
                        border: '1px solid var(--rk-border-strong)',
                        borderRadius: 12,
                        fontSize: 12
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={isDark ? '#E5BA69' : '#C86A34'}
                      strokeWidth={2.4}
                      fill="url(#ultraScoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-2 text-xs text-[var(--rk-muted)]">
                  <TrendingUp size={15} className="text-[var(--rk-terracotta)]" />
                  <span>Complete 2 papers to unlock your live score curve</span>
                </div>
                {primaryTest && (
                  <button
                    type="button"
                    onClick={() => onStartTest(primaryTest, 'timed')}
                    className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline shrink-0"
                  >
                    Start #1 →
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Today's Sprint Schedule (Image 1 Middle-Right Gold Checkboxes!) */}
        <motion.div variants={BENTO_ITEM} className="lg:col-span-6 rk-surface p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
                Today&apos;s Schedule
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                Daily Sprint Checklist
              </h2>
            </div>
            <span className="font-mono-num text-xs font-extrabold text-[var(--rk-terracotta)]">
              {doneCount}/{dailyGoals.length} Done
            </span>
          </div>

          <div className="space-y-2.5">
            {dailyGoals.map((goal) => (
              <motion.div
                key={goal.id}
                layout
                whileHover={{ x: 2 }}
                transition={ULTRA_SPRINGS.tap}
                className="flex items-center justify-between gap-3 p-3 rounded-[14px] border border-[var(--rk-border)] bg-[var(--rk-surface-2)]/65"
              >
                <button
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1"
                >
                  <motion.span
                    animate={{ scale: goal.done ? [1, 1.2, 1] : 1 }}
                    transition={ULTRA_SPRINGS.bounce}
                    className="w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0 border transition-colors"
                    style={
                      goal.done
                        ? {
                            backgroundColor: isDark ? '#E5BA69' : '#C86A34',
                            borderColor: isDark ? '#E5BA69' : '#C86A34',
                            color: isDark ? '#090A0D' : '#FFFFFF'
                          }
                        : {
                            backgroundColor: 'var(--rk-surface-1)',
                            borderColor: 'var(--rk-border-strong)'
                          }
                    }
                  >
                    {goal.done && <Check size={14} strokeWidth={3} />}
                  </motion.span>
                  <div className="min-w-0">
                    <span
                      className={`block text-sm font-semibold truncate ${
                        goal.done ? 'line-through text-[var(--rk-muted)]' : 'text-[var(--rk-ink)]'
                      }`}
                    >
                      {goal.title || goal.label}
                    </span>
                    {goal.subtitle && (
                      <span className="block text-[11px] text-[var(--rk-muted)] truncate">
                        {goal.subtitle}
                      </span>
                    )}
                  </div>
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => handleGoalAction(goal.id)}
                  className="px-3 h-8 rounded-[10px] text-[11px] font-bold rk-btn-secondary shrink-0"
                >
                  Open
                </motion.button>
              </motion.div>
            ))}
          </div>

          {/* Mistake Vault Quick Strip */}
          <div className="pt-3 border-t border-[var(--rk-border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[var(--rk-muted)]">
              <RotateCcw size={14} className="text-[var(--rk-terracotta)]" />
              <span>
                Mistake Vault:{' '}
                <strong className="text-[var(--rk-ink)] font-mono-num">{appState.mistakes.length}</strong>{' '}
                queued
              </span>
            </div>
            <button
              type="button"
              onClick={onGoRevise}
              className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline flex items-center gap-1"
            >
              <span>Revise Now</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </motion.div>
      </section>

      {/* ================================================================
          ROW 3: SCULPTED 4-MODULE STUDY ENGINE (Image 2 Hardware Conduit Framework!)
         ================================================================ */}
      <motion.section variants={BENTO_ITEM} className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-[var(--rk-terracotta)]">
              RANKOS STUDY ENGINE
            </p>
            <h2 className="rk-display-sm text-[var(--rk-ink)] mt-0.5">
              {targetExam.name} Core Architecture
            </h2>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-[var(--rk-muted)]">
            <Cpu size={13} className="text-[var(--rk-gold)]" />
            <span>4 Connected Modules</span>
          </span>
        </div>

        <div className="relative">
          {/* Desktop Connecting Hardware Conduit Lines (Image 2 signature!) */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-x-[24%] top-1/2 -translate-y-1/2 h-[2px] pointer-events-none"
            style={{ backgroundColor: isDark ? 'rgba(229,186,105,0.22)' : 'rgba(15,30,48,0.15)' }}
          />
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-y-[24%] left-1/2 -translate-x-1/2 w-[2px] pointer-events-none"
            style={{ backgroundColor: isDark ? 'rgba(229,186,105,0.22)' : 'rgba(15,30,48,0.15)' }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
            {engineModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <motion.button
                  key={mod.id}
                  type="button"
                  whileHover={{ y: -3, transition: ULTRA_SPRINGS.tap }}
                  whileTap={{ scale: 0.98 }}
                  onClick={mod.onClick}
                  className="rk-acrylic-block p-5 text-left flex items-start gap-4 group"
                >
                  <span className="rk-hardware-squircle w-12 h-12 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    <Icon size={20} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-num font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
                        {mod.tag}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-[var(--rk-terracotta)]">
                        {mod.count}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[var(--rk-ink)] mt-0.5 flex items-center gap-1.5">
                      <span>{mod.title}</span>
                      <ArrowRight size={14} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[var(--rk-terracotta)]" />
                    </h3>
                    <p className="text-xs text-[var(--rk-muted)] mt-1 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Central Floating Core Hub Badge (Desktop, evokes Image 2's BOOKING ENGINE center square!) */}
          <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
            <motion.div
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="px-3.5 py-2 rounded-[14px] border text-center shadow-xl"
              style={{
                backgroundColor: isDark ? '#0A0D14' : '#0F1E30',
                borderColor: isDark ? 'rgba(229,186,105,0.65)' : 'rgba(255,255,255,0.22)',
                color: '#F8E1A6'
              }}
            >
              <p className="text-[9px] font-mono-num font-extrabold uppercase tracking-[0.22em] leading-none">
                RANKOS
              </p>
              <p className="text-[8px] font-mono-num uppercase tracking-[0.18em] text-white/70 mt-1 leading-none">
                CORE ENGINE
              </p>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* ================================================================
          ROW 4: FOCUS STREAK EMBER CARD + MISSION ROADMAP (Image 1 Bottom!)
         ================================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Focus Streak Card with Bespoke Liquid-Gold Ember Art (Image 1!) */}
        <motion.div
          variants={BENTO_ITEM}
          whileHover={{ y: -2, transition: ULTRA_SPRINGS.tap }}
          className="lg:col-span-5 relative rounded-[20px] overflow-hidden border p-5 sm:p-6 flex flex-col justify-between min-h-[215px]"
          style={{
            backgroundColor: '#07080C',
            borderColor: isDark ? 'rgba(229,186,105,0.28)' : 'rgba(15,30,48,0.18)',
            color: '#FAF6EE',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <img
            src="/art/nova-streak-ember.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-90 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(96deg, rgba(6,7,11,0.96) 0%, rgba(6,7,11,0.72) 52%, rgba(6,7,11,0.14) 100%)'
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.20em] text-[#E5BA69] flex items-center gap-1.5">
              <Flame size={13} />
              <span>Focus Streak</span>
            </span>
            <button
              type="button"
              onClick={onOpenFocus}
              className="text-[11px] font-bold text-[#F8E1A6] hover:underline"
            >
              Start Timer →
            </button>
          </div>

          <div className="relative z-10 my-3">
            <div className="flex items-baseline gap-2.5">
              <AnimatedNumber
                value={streakDays || 0}
                className="text-5xl font-extrabold leading-none text-[#FAF6EE]"
              />
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#E5BA69]">
                Days
              </span>
            </div>
            <p className="text-xs text-[#B6AFA3] mt-1.5 max-w-[200px]">
              {stats.solvedToday > 0
                ? 'Today’s ember is lit. Keep the rhythm unbroken.'
                : 'Solve 1 paper or 60s Blitz today to ignite your ember.'}
            </p>
          </div>

          {/* 7-Day Activity Dots */}
          <div className="relative z-10 flex items-center gap-2 pt-2">
            {stats.days7.map((d) => (
              <div key={d.key} className="flex flex-col items-center gap-1">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono-num font-bold border"
                  style={
                    d.active
                      ? { backgroundColor: '#E5BA69', borderColor: '#FFF0C2', color: '#090A0D' }
                      : d.isToday
                      ? { backgroundColor: 'rgba(229,186,105,0.16)', borderColor: '#E5BA69', color: '#F8E1A6' }
                      : { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.14)', color: '#8F897E' }
                  }
                >
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Mission Roadmap (Image 1 Bottom Roadmap!) */}
        <motion.div variants={BENTO_ITEM} className="lg:col-span-7 flex flex-col">
          <div className="flex-1">
            <MissionRoadmap
              xp={appState.xp || 0}
              isDark={isDark}
              onAction={onOpenLeaderboard}
            />
          </div>
        </motion.div>
      </section>

      {/* ================================================================
          ROW 5: NUMBERED UP NEXT QUEUE + DAILY GK CAPSULE
         ================================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Up Next Numbered Queue (01 - 05) */}
        <motion.div variants={BENTO_ITEM} className="lg:col-span-8 rk-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
                Recommended Queue
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                Up Next for {targetExam.short || targetExam.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenExam(targetExam.id, 'pyq', 'full')}
              className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="divide-y divide-[var(--rk-border)]">
            {upNextQueue.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--rk-muted)]">
                No papers yet for {targetExam.name}. Browse Exams to explore all live catalogs.
              </div>
            ) : (
              upNextQueue.map((item, idx) => (
                <motion.div
                  key={item.id}
                  whileHover={{ backgroundColor: isDark ? 'rgba(229,186,105,0.05)' : 'rgba(15,30,48,0.03)' }}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-num text-xs font-extrabold text-[var(--rk-muted)] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rk-pill-terracotta px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">
                          {item.badge}
                        </span>
                        {item.summary && (
                          <span className="pill-mint px-2 py-0.5 rounded-md text-[10px] font-mono-num font-bold">
                            Best {item.summary.bestAccuracy}%
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--rk-ink)] truncate mt-1">
                        {item.title}
                      </h3>
                      <p className="text-[11px] font-mono-num text-[var(--rk-muted)]">
                        {item.meta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.summary?.latestAttempt && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onViewAttempt(item.summary.latestAttempt)}
                        className="rk-btn-secondary h-9 px-3 text-xs font-bold hidden sm:inline-flex items-center"
                      >
                        Review
                      </motion.button>
                    )}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => onStartTest(item.test, 'timed')}
                      className="rk-btn-primary h-9 px-3.5 text-xs flex items-center gap-1"
                    >
                      <Play size={11} fill="currentColor" />
                      <span>{item.summary ? 'Retake' : 'Start'}</span>
                    </motion.button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>

        {/* Daily GK / Current Affairs Capsule */}
        {currentGk && (
          <motion.div variants={BENTO_ITEM} className="lg:col-span-4 rk-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles size={11} />
                <span>Daily Capsule</span>
              </span>
              <span className="font-mono-num text-[11px] text-[var(--rk-muted)]">
                {(gkIndex % gkCapsules.length) + 1}/{gkCapsules.length}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentGk.id || gkIndex}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-2"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--rk-terracotta)]">
                  {currentGk.tag || 'High Yield'}
                </p>
                <h3 className="font-display text-base font-bold text-[var(--rk-ink)] leading-snug">
                  {currentGk.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-[var(--rk-muted)] leading-relaxed">
                  {currentGk.fact || currentGk.summary}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--rk-border)]">
              <button
                type="button"
                onClick={() => setGkIndex((i) => (i - 1 + gkCapsules.length) % gkCapsules.length)}
                className="rk-btn-secondary h-8 px-3 text-xs font-bold"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setGkIndex((i) => (i + 1) % gkCapsules.length)}
                className="rk-btn-primary h-8 px-3.5 text-xs"
              >
                Next Fact →
              </button>
            </div>
          </motion.div>
        )}
      </section>
    </motion.div>
  );
}
