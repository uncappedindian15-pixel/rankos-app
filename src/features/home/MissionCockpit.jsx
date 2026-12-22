import { useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import {
  Play, ArrowRight, Layers, History, FileCheck, BookOpen, Brain,
  Calendar, Flame, Zap, Clock, Trophy, CheckSquare, Square,
  ChevronRight, Sparkles, X, TrendingUp, Crown
} from 'lucide-react';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';
import { isContentFree } from '../../core/pass.js';

function daysUntilExam(isoDate) {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.max(0, Math.ceil((target.getTime() - Date.now()) / 86400000));
}

function recommendedDailyPace(daysLeft, remainingSets = 30) {
  if (!daysLeft || daysLeft <= 0) return null;
  return Math.max(1, Math.min(8, Math.ceil(remainingSets / daysLeft)));
}
import {
  ULTRA_SPRINGS,
  BENTO_CONTAINER,
  BENTO_ITEM,
  AnimatedNumber,
  AnimatedProgressRing,
  InteractiveTrendChart,
} from '../../ultra/motion.jsx';
import { TiltSpotlightCard, RankosPrimeMetalCard } from '../../ultra/WarPrimitives.jsx';
import { playTick, playChime } from '../../shared/sound.js';

const COPY = {
  en: {
    hello: 'Hello',
    next: 'Your next step',
    study: 'Study',
    progress: 'Your progress',
    switchExam: 'Switch exam',
    resume: 'Resume your test',
    startFree: 'Start Block 1 — free',
    browse: 'Browse Chapter Blocks',
    empty: (name) => `No tests are available for ${name} yet. We will publish papers soon.`,
    soon: 'Coming soon',
    notStarted: 'Not started',
    blocks: 'Chapter Blocks',
    pyq: 'PYQs',
    full: 'Full Mocks',
    notes: 'Short Notes',
    cards: 'Flashcards',
    accuracy: 'Accuracy',
    streak: 'Focus Streak',
    days: 'days',
    day: 'day',
    dateLabel: 'Target exam date',
    setDate: 'Set exam date',
    todayChecklist: "Today's Missions",
    telemetry: 'Accuracy Telemetry',
  },
  hi: {
    hello: 'नमस्ते',
    next: 'आपका अगला कदम',
    study: 'पढ़ाई',
    progress: 'आपकी प्रगति',
    switchExam: 'परीक्षा बदलें',
    resume: 'परीक्षा जारी रखें',
    startFree: 'ब्लॉक 1 शुरू करें — निःशुल्क',
    browse: 'चैप्टर ब्लॉक देखें',
    empty: (name) => `${name} के लिए अभी कोई टेस्ट उपलब्ध नहीं है। जल्द ही पेपर जोड़े जाएंगे।`,
    soon: 'जल्द आ रहा है',
    notStarted: 'अभी शुरू नहीं',
    blocks: 'Chapter Blocks',
    pyq: 'PYQs',
    full: 'Full Mocks',
    notes: 'Short Notes',
    cards: 'Flashcards',
    accuracy: 'सटीकता',
    streak: 'फोकस स्ट्रीक',
    days: 'दिन',
    day: 'दिन',
    dateLabel: 'परीक्षा तिथि',
    setDate: 'परीक्षा तिथि चुनें',
    todayChecklist: 'आज के लक्ष्य',
    telemetry: 'प्रदर्शन ग्राफ',
  },
};

const isChapter = (test) => {
  const mt = String(test?.mock_type || '').toLowerCase();
  const cat = String(test?.category || '').toLowerCase();
  return mt === 'chapter' || mt === 'section' || cat === 'chapter' || cat === 'subject' || cat === 'sectional';
};
const isPyq = (test) => {
  const mt = String(test?.mock_type || '').toLowerCase();
  const cat = String(test?.category || '').toLowerCase();
  return mt === 'pyq' || cat === 'pyq' || Boolean(test?.year);
};
const isFull = (test) => !isChapter(test) && !isPyq(test);

export function MissionCockpit({
  appState = {},
  user,
  targetExam,
  uiLang = 'en',
  contentLang = 'en',
  theme,
  isDark: isDarkProp,
  inProgress,
  unfinishedTest,
  setAppState,
  onStartTest,
  onResumeTest,
  onResumeUnfinished,
  onOpenExam,
  onOpenTargetPicker,
  onOpenTool,
  onOpenPass,
  onPersistGoals,
  rankTier,
  hasPass = false,
  passDaysLeft = 0,
  passSettings,
  showToast,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const activeInProgress = inProgress || unfinishedTest || null;
  const resumeActive = onResumeTest || onResumeUnfinished;
  const t = COPY[uiLang] || COPY.en;
  const activeUser = user || appState.user || {};
  const rawName = activeUser.firstName || activeUser.displayName || activeUser.name || '';
  const firstName = String(rawName).trim().split(/\s+/)[0] || 'Aspirant';
  const examId = targetExam?.id;
  const examShort = targetExam?.shortName || String(targetExam?.name || 'your exam').replace(/\s*\([^)]*\)\s*/g, '').trim();
  const examName = targetExam?.name || 'your exam';

  const carouselRef = useRef(null);
  const [carouselIdx, setCarouselIdx] = useState(0);

  const examTests = useMemo(
    () => (appState.tests || []).filter((x) => x.exam_id === examId),
    [appState.tests, examId]
  );
  const examNotes = useMemo(
    () => (appState.notes || []).filter((x) => x.exam_id === examId),
    [appState.notes, examId]
  );
  const examAttempts = useMemo(
    () => (appState.attempts || []).filter((a) => (a.examId || a.exam_id) === examId),
    [appState.attempts, examId]
  );

  const blocks = useMemo(() => examTests.filter(isChapter), [examTests]);
  const pyqs = useMemo(() => examTests.filter(isPyq), [examTests]);
  const fulls = useMemo(() => examTests.filter(isFull), [examTests]);

  const starterFree = useMemo(
    () => blocks.find((x) => isContentFree(x)) || examTests.find((x) => isContentFree(x)) || null,
    [blocks, examTests]
  );

  const primary = useMemo(() => {
    if (activeInProgress) {
      return {
        label: t.resume,
        meta: activeInProgress.testTitle || examName,
        eyebrow: 'Resume active session',
        run: () => resumeActive?.(),
      };
    }
    if (starterFree) {
      const qCount = starterFree.question_count || starterFree.questions?.length || 20;
      return {
        label: t.startFree,
        meta: `${starterFree.title || 'Block 1'} · ${qCount} Qs · ${starterFree.duration_minutes || 15} min`,
        eyebrow: 'Recommended next block',
        run: () => onStartTest?.(starterFree, 'timed'),
      };
    }
    return {
      label: t.browse,
      meta: t.empty(examShort),
      eyebrow: 'Syllabus & Chapter Blocks',
      run: () => onOpenExam?.(examId, 'mock', 'chapter'),
    };
  }, [activeInProgress, starterFree, examId, examName, examShort, t, resumeActive, onStartTest, onOpenExam]);

  const syllabusSummary = SYLLABUS_SUMMARY[examId];
  const totalChapters = syllabusSummary?.totalChapters || 0;

  const avgAccuracy = useMemo(() => {
    if (!examAttempts.length) return null;
    const totalCorrect = examAttempts.reduce((acc, a) => acc + (Number(a.correct) || 0), 0);
    const totalWrong = examAttempts.reduce((acc, a) => acc + (Number(a.wrong) || 0), 0);
    if (totalCorrect + totalWrong > 0) {
      return Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100);
    }
    const withAcc = examAttempts.filter((a) => a.accuracy != null);
    if (!withAcc.length) return null;
    return Math.round(withAcc.reduce((acc, a) => acc + (Number(a.accuracy) || 0), 0) / withAcc.length);
  }, [examAttempts]);

  const solvedQuestions = useMemo(
    () => examAttempts.reduce((acc, a) => acc + (Number(a.correct) || 0) + (Number(a.wrong) || 0), 0),
    [examAttempts]
  );

  const trendData = useMemo(() => {
    return examAttempts
      .slice(0, 10)
      .reverse()
      .map((a, i) => ({
        label: a.testTitle ? String(a.testTitle).slice(0, 16) : `Run ${i + 1}`,
        accuracy: Math.max(0, Math.min(100, Math.round(Number(a.accuracy ?? a.scorePct) || 0))),
        score: a.score,
      }));
  }, [examAttempts]);

  const streakDays = Number(appState.streakDays) || 0;
  const examDate = appState.examDates?.[examId] || '';
  const daysLeft = daysUntilExam(examDate);
  const dailyPace = daysLeft != null ? recommendedDailyPace(daysLeft, Math.max(10, totalChapters * 2)) : null;

  const handleDateChange = (value) => {
    if (!setAppState || !examId) return;
    playTick();
    setAppState((prev) => ({
      ...prev,
      examDates: { ...(prev.examDates || {}), [examId]: value },
    }));
  };

  const dailyGoals = useMemo(() => {
    if (Array.isArray(appState.dailyGoals) && appState.dailyGoals.length > 0) return appState.dailyGoals;
    return [
      { id: 'g1', text: 'Complete 1 Chapter Block (20Q)', done: false },
      { id: 'g2', text: 'Review 5 Mistake Vault traps', done: false },
      { id: 'g3', text: 'Run 1 Focus Chamber sprint', done: false },
    ];
  }, [appState.dailyGoals]);

  const toggleGoal = (goalId) => {
    const next = dailyGoals.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
    const toggled = next.find((g) => g.id === goalId);
    if (toggled?.done) playChime();
    else playTick();
    if (setAppState) {
      setAppState((prev) => ({ ...prev, dailyGoals: next }));
    }
    onPersistGoals?.(next);
  };

  const pillars = [
    {
      id: 'chapter',
      title: t.blocks,
      count: blocks.length,
      sub: blocks.length > 0 ? `${blocks.length} sets` : t.soon,
      icon: Layers,
      accent: isDark ? '#E6BE73' : '#2557F5',
      run: () => onOpenExam?.(examId, 'mock', 'chapter'),
    },
    {
      id: 'pyq',
      title: t.pyq,
      count: pyqs.length,
      sub: pyqs.length > 0 ? `${pyqs.length} papers` : t.soon,
      icon: History,
      accent: '#22C58B',
      run: () => onOpenExam?.(examId, 'pyq'),
    },
    {
      id: 'full',
      title: t.full,
      count: fulls.length,
      sub: fulls.length > 0 ? `${fulls.length} mocks` : t.soon,
      icon: FileCheck,
      accent: '#60A5FA',
      run: () => onOpenExam?.(examId, 'mock', 'full'),
    },
    {
      id: 'notes',
      title: t.notes,
      count: examNotes.length,
      sub: examNotes.length > 0 ? `${examNotes.length} notes` : t.soon,
      icon: BookOpen,
      accent: '#A78BFA',
      run: () => onOpenExam?.(examId, 'notes'),
    },
    {
      id: 'cards',
      title: t.cards,
      count: null,
      sub: `${totalChapters || 20}+ topics`,
      icon: Brain,
      accent: '#34D399',
      run: () => onOpenExam?.(examId, 'cards'),
    },
  ];

  const handleCarouselScroll = (e) => {
    const el = e.currentTarget;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / (el.clientWidth * 0.85));
    setCarouselIdx(Math.max(0, Math.min(2, idx)));
  };

  const scrollToSlide = (idx) => {
    setCarouselIdx(idx);
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[idx];
    if (child && typeof child.scrollIntoView === 'function') {
      child.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  const doneGoalsCount = dailyGoals.filter((g) => g.done).length;
  const completedSetCount = examAttempts.length;

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-5 pb-4"
    >
      {/* ============================================================
          1. EDITORIAL GREETING + EXAM COUNTDOWN PILL
         ============================================================ */}
      <m.header variants={BENTO_ITEM} className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="rk-kicker">{isDark ? 'NOVA COMMAND' : 'PLATINUM COCKPIT'}</span>
            <span className="w-1 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            <span className="text-[11px] font-bold text-[var(--rk-muted)] truncate">{examName}</span>
            {contentLang === 'hi' && (
              <span className="rk-pill-gold px-2 py-0.5 rounded-full text-[10px] font-hi font-extrabold">
                हिंदी Content
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--rk-ink)] truncate">
            {t.hello}, {firstName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasPass && onOpenPass && (
            <m.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={() => { playTick(); onOpenPass(); }}
              className="h-9 px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md"
              style={{
                background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                color: '#07090F',
              }}
            >
              <Crown size={13} />
              <span>Pass · ₹{passSettings?.price3m || 99}</span>
            </m.button>
          )}
          {/* Interactive Target Exam Date & Live Countdown Chip */}
          <label
            className="h-9 px-3 rounded-full rk-surface flex items-center gap-2 text-xs font-bold text-[var(--rk-ink)] cursor-pointer hover:border-[var(--rk-border-strong)] transition-colors"
            title={t.dateLabel}
          >
            <Calendar size={13} className="text-[var(--rk-accent)] shrink-0" />
            {daysLeft != null ? (
              <span className="font-mono-num text-[11px] font-extrabold text-[var(--rk-ink)] whitespace-nowrap">
                {daysLeft}d left{dailyPace ? ` · ${dailyPace}/day` : ''}
              </span>
            ) : (
              <span className="text-[11px] text-[var(--rk-muted)] whitespace-nowrap">{t.setDate}</span>
            )}
            <input
              type="date"
              aria-label={t.dateLabel}
              value={examDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="bg-transparent text-[11px] font-mono-num text-[var(--rk-muted)] w-[108px] outline-none cursor-pointer"
            />
            {examDate && (
              <button
                type="button"
                aria-label="Clear exam date"
                onClick={(e) => { e.preventDefault(); handleDateChange(''); }}
                className="w-4 h-4 rounded-full bg-[var(--rk-surface-2)] flex items-center justify-center text-[var(--rk-muted)] hover:text-[var(--rk-ink)]"
              >
                <X size={10} />
              </button>
            )}
          </label>

          {onOpenTargetPicker && (
            <m.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => { playTick(); onOpenTargetPicker(); }}
              className="h-9 px-3.5 rounded-full rk-btn-secondary text-xs font-bold"
            >
              {t.switchExam}
            </m.button>
          )}
        </div>
      </m.header>

      {/* ============================================================
          2. ICONIC 3D ATMOSPHERIC ECLIPSE HERO (Single .hm-cta above the fold!)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label={t.next}>
        <TiltSpotlightCard
          maxTilt={4}
          className="rounded-[28px] overflow-hidden border relative"
          style={{
            backgroundColor: isDark ? '#070910' : '#0B1428',
            borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(37,87,245,0.32)',
            boxShadow: 'var(--rk-elev-2)',
            color: '#FAF8F4',
          }}
        >
          <img
            src={isDark ? '/art/nova-hero-eclipse.jpg' : '/art/platinum-pass-horizon.jpg'}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-40 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isDark
                ? 'linear-gradient(120deg, rgba(6,8,14,0.94) 0%, rgba(9,12,22,0.78) 55%, rgba(6,8,14,0.88) 100%)'
                : 'linear-gradient(120deg, rgba(11,18,33,0.93) 0%, rgba(18,34,68,0.80) 58%, rgba(11,18,33,0.88) 100%)',
            }}
          />

          <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.18em] border"
                  style={{
                    backgroundColor: 'rgba(230,190,115,0.14)',
                    borderColor: 'rgba(230,190,115,0.38)',
                    color: '#FAEAAC',
                  }}
                >
                  <Sparkles size={11} />
                  <span>{primary.eyebrow}</span>
                </span>
                {targetExam?.marking && (
                  <span className="text-[11px] font-mono-num font-bold text-white/70">
                    +{targetExam.marking.correct} / -{targetExam.marking.wrong}
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
                {targetExam?.fullName || examName}
              </h2>
              <p className="text-xs sm:text-sm text-[#C3CBE0] leading-relaxed">
                {primary.meta}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <m.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={ULTRA_SPRINGS.tap}
                  onClick={() => { playChime(); primary.run(); }}
                  className="hm-cta min-h-[46px] px-5 sm:px-6 rounded-full text-sm font-extrabold inline-flex items-center gap-2 shadow-xl transition-all"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)'
                      : 'linear-gradient(135deg, #2557F5 0%, #3B7BFF 100%)',
                    color: isDark ? '#07090F' : '#FFFFFF',
                    boxShadow: isDark
                      ? '0 12px 28px -8px rgba(230,190,115,0.55)'
                      : '0 12px 28px -8px rgba(37,87,245,0.62)',
                  }}
                >
                  <Play size={14} fill="currentColor" />
                  <span>{primary.label}</span>
                  <ArrowRight size={15} />
                </m.button>
              </div>
            </div>

            {/* Right Telemetry Mini-Stack */}
            <div className="grid grid-cols-3 sm:grid-cols-1 gap-2 sm:w-44 shrink-0">
              <div className="rounded-[16px] px-3 py-2.5 bg-white/[0.06] border border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Syllabus</p>
                <p className="font-mono-num text-base font-extrabold text-white mt-0.5">
                  {totalChapters} Ch
                </p>
              </div>
              <div className="rounded-[16px] px-3 py-2.5 bg-white/[0.06] border border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Runs</p>
                <p className="font-mono-num text-base font-extrabold text-[#FAEAAC] mt-0.5">
                  {completedSetCount}
                </p>
              </div>
              <div className="rounded-[16px] px-3 py-2.5 bg-white/[0.06] border border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Rank XP</p>
                <p className="font-mono-num text-base font-extrabold text-[#6EE7B7] mt-0.5">
                  <AnimatedNumber value={Number(appState.xp) || 0} />
                </p>
              </div>
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ============================================================
          3. 1-TAP QUICK-ACTION PILL STRIP (Arcade, Focus, Rankers, Vault)
         ============================================================ */}
      {onOpenTool && (
        <m.div variants={BENTO_ITEM} className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'blitz', label: '60s Speed Blitz', icon: Zap, pill: 'rk-pill-gold' },
            { id: 'focus', label: 'Focus Chamber', icon: Clock, pill: 'pill-mint' },
            { id: 'leaderboard', label: 'Weekly Rankers', icon: Trophy, pill: 'rk-pill-accent' },
            { id: 'revise', label: 'Mistake Vault', icon: Layers, pill: 'rk-btn-secondary' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <m.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => { playTick(); onOpenTool(item.id); }}
                className={`${item.pill} shrink-0 min-h-[38px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 border`}
              >
                <Icon size={13} />
                <span>{item.label}</span>
              </m.button>
            );
          })}
        </m.div>
      )}

      {/* ============================================================
          4. 5 CRYSTAL HARDWARE STUDY PILLARS (Exact accessible names!)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label={t.study} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="rk-kicker">{t.study}</h2>
          <span className="text-[11px] font-semibold text-[var(--rk-muted)]">
            {examTests.length > 0 ? `${examTests.length} papers live` : 'Official blueprint ready'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <m.button
                key={p.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); p.run(); }}
                aria-label={p.title}
                className="rk-crystal-block p-4 text-left flex flex-col justify-between gap-3 min-h-[112px] group"
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className="w-10 h-10 rounded-[14px] flex items-center justify-center border"
                    style={{
                      backgroundColor: `${p.accent}18`,
                      borderColor: `${p.accent}42`,
                      color: p.accent,
                    }}
                  >
                    <Icon size={18} />
                  </span>
                  <ChevronRight size={14} className="text-[var(--rk-muted)] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-[var(--rk-ink)] leading-tight">
                    {p.title}
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--rk-muted)] mt-0.5">
                    {p.sub}
                  </p>
                </div>
              </m.button>
            );
          })}
        </div>
      </m.section>

      {/* ============================================================
          5. MOBILE SNAP-X TELEMETRY CAROUSEL / DESKTOP 12-COL BENTO
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label={t.progress} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="rk-kicker">{t.progress}</h2>
          <div className="flex lg:hidden items-center gap-1.5" aria-label="Progress slides">
            {[0, 1, 2].map((dot) => (
              <button
                key={dot}
                type="button"
                aria-label={`Slide ${dot + 1}`}
                onClick={() => scrollToSlide(dot)}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: carouselIdx === dot ? 18 : 6,
                  backgroundColor: carouselIdx === dot ? 'var(--rk-accent)' : 'var(--rk-border-strong)',
                }}
              />
            ))}
          </div>
        </div>

        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex lg:grid lg:grid-cols-12 gap-3.5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-1 no-scrollbar"
        >
          {/* Card 1: Performance Ring & Honest Accuracy */}
          <div className="snap-start shrink-0 w-[86%] sm:w-[62%] lg:w-auto lg:col-span-4 rk-surface p-5 flex items-center gap-4">
            <AnimatedProgressRing
              value={avgAccuracy ?? 0}
              size={84}
              stroke={7}
              isDark={isDark}
              label="ACC"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="rk-kicker">{t.accuracy}</p>
              <p className="font-display text-lg font-extrabold text-[var(--rk-ink)]">
                {avgAccuracy != null ? `${avgAccuracy}%` : t.notStarted}
              </p>
              <p className="text-xs text-[var(--rk-muted)] leading-snug">
                {examAttempts.length > 0
                  ? `${solvedQuestions} Qs solved across ${examAttempts.length} run${examAttempts.length === 1 ? '' : 's'}`
                  : `Take a ${examName} set to track live accuracy.`}
              </p>
            </div>
          </div>

          {/* Card 2: Today's Interactive Mission Checklist */}
          <div className="snap-start shrink-0 w-[86%] sm:w-[62%] lg:w-auto lg:col-span-4 rk-surface p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="rk-kicker">{t.todayChecklist}</p>
              <span className="text-[11px] font-mono-num font-extrabold text-[var(--rk-accent)]">
                {doneGoalsCount}/{dailyGoals.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {dailyGoals.slice(0, 3).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGoal(g.id)}
                  className="w-full flex items-center gap-2.5 text-left py-1 rounded-lg hover:bg-[var(--rk-surface-2)]/60 px-1 -mx-1 transition-colors"
                >
                  {g.done ? (
                    <CheckSquare size={15} className="text-[var(--rk-success)] shrink-0" />
                  ) : (
                    <Square size={15} className="text-[var(--rk-muted)] shrink-0" />
                  )}
                  <span className={`text-xs font-semibold truncate ${g.done ? 'line-through text-[var(--rk-muted)]' : 'text-[var(--rk-ink)]'}`}>
                    {g.text}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Card 3: Atmospheric Focus Streak Card */}
          <div
            className="snap-start shrink-0 w-[86%] sm:w-[62%] lg:w-auto lg:col-span-4 rounded-[20px] border p-5 relative overflow-hidden flex flex-col justify-between gap-3"
            style={{
              backgroundColor: isDark ? '#0B0E17' : '#0F1B33',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(37,87,245,0.28)',
              color: '#FAF8F4',
              boxShadow: 'var(--rk-elev-1)',
            }}
          >
            <img
              src="/art/nova-streak-ember.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(135deg, rgba(8,11,18,0.92) 0%, rgba(12,18,34,0.72) 100%)',
              }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#E6BE73]">
                {t.streak}
              </span>
              <Flame size={16} className="text-[#E6BE73]" />
            </div>
            <div className="relative z-10 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl font-extrabold text-white">
                {streakDays}
              </span>
              <span className="text-xs font-bold text-[#B6C0D6]">
                {streakDays === 1 ? t.day : t.days} · {streakDays > 0 ? 'Active' : t.notStarted}
              </span>
            </div>
            <div className="relative z-10 flex items-center gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => {
                const lit = i < Math.min(7, streakDays);
                return (
                  <span
                    key={i}
                    className="h-1.5 flex-1 rounded-full transition-colors"
                    style={{
                      backgroundColor: lit ? '#E6BE73' : 'rgba(255,255,255,0.14)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </m.section>

      {/* ============================================================
          6. INTERACTIVE TOUCH-SCRUB TELEMETRY + RANKVOLT PRIME METAL CARD
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Touch-Scrub Cubic-Bezier Accuracy Curve */}
        <div className="lg:col-span-7 rk-surface p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-[10px] rk-pill-accent flex items-center justify-center">
                <TrendingUp size={15} />
              </span>
              <div>
                <p className="rk-kicker">{t.telemetry}</p>
                <p className="text-xs font-semibold text-[var(--rk-muted)]">
                  {trendData.length > 0 ? 'Drag across curve to inspect runs' : 'Complete your first mock to unlock curve'}
                </p>
              </div>
            </div>
            {avgAccuracy != null && (
              <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[11px] font-mono-num font-extrabold">
                Avg {avgAccuracy}%
              </span>
            )}
          </div>

          {trendData.length > 0 ? (
            <InteractiveTrendChart data={trendData} isDark={isDark} height={92} />
          ) : (
            <div className="rk-surface-sunken p-5 text-center space-y-1.5">
              <p className="text-xs font-bold text-[var(--rk-ink)]">{t.notStarted}</p>
              <p className="text-[11px] text-[var(--rk-muted)]">
                Your live cubic-Bezier accuracy curve renders automatically after Attempt #1.
              </p>
            </div>
          )}
        </div>

        {/* Physical Brushed Black-Titanium RANKVOLT OFFICER PASS Metal Card */}
        <div className="lg:col-span-5">
          <RankosPrimeMetalCard
            user={appState.user || { name: firstName, firstName }}
            targetExam={targetExam || { name: examName }}
            xp={Number(appState.xp) || 0}
            weeklyXp={Number(appState.weeklyXp) || Math.min(Number(appState.xp) || 0, completedSetCount * 120)}
            mistakesCount={Array.isArray(appState.mistakes) ? appState.mistakes.length : 0}
            daysLeft={daysLeft}
            rankTier={rankTier}
            hasPass={hasPass}
            passDaysLeft={passDaysLeft}
            price3m={passSettings?.price3m || 99}
            price1y={passSettings?.price1y || 249}
            onOpenPass={onOpenPass}
            onAction={(act) => {
              if (act === 'sprint') onOpenExam?.(examId, 'mock', 'chapter');
              else if (act === 'blitz') onOpenTool?.('blitz');
              else if (act === 'focus') onOpenTool?.('focus');
              else if (act === 'vault') onOpenTool?.('revise');
              else if (act === 'pass') onOpenPass?.();
              else showToast?.('Launching module…', 'info');
            }}
          />
        </div>
      </m.section>
    </m.div>
  );
}
