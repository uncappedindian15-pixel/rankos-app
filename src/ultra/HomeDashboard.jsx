import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Download,
  Flame,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  X,
  Zap
} from 'lucide-react';
import {
  ULTRA_SPRINGS,
  BENTO_CONTAINER,
  BENTO_ITEM,
  AnimatedNumber,
  ExamAdmitPass
} from './motion';
import { AtmosphericQuoteCard } from './WarPrimitives';
import { computeUserLevelStats, formatCount, formatDayCount } from '../shared/testUtils';
import { playChime, playSoftTap, playTick } from './sound';

// RANKOS HOME COMMAND CENTER
// One information architecture for both NOVA Dark and Platinum Light. Visual
// tokens and artwork may change with the theme; controls and content do not.
export function UltraHomeDashboard({
  appState,
  setAppState,
  targetExam,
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
    getTestQuestionCount
  } = helpers;

  const {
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

  useEffect(() => {
    if (!editingDate) setDateDraft(examDates[targetExam.id] || '');
  }, [editingDate, examDates, targetExam.id]);

  const daysLeft = useMemo(() => {
    const raw = examDates[targetExam.id];
    if (!raw) return null;
    const diff = Math.ceil((new Date(raw).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? diff : 0;
  }, [examDates, targetExam.id]);

  const levelStats = useMemo(
    () => computeUserLevelStats(appState.xp || 0, attempts, streakDays),
    [appState.xp, attempts, streakDays]
  );

  const stats = useMemo(() => {
    const todayKey = getLocalDateKey();
    const solvedToday = attempts
      .filter((attempt) => attempt.date && getLocalDateKey(new Date(attempt.date)) === todayKey)
      .reduce((sum, attempt) => sum + (Number(attempt.correct) || 0) + (Number(attempt.wrong) || 0), 0);
    const avgAccuracy = attempts.length > 0
      ? Math.round(attempts.reduce((sum, attempt) => sum + (Number(attempt.accuracy) || 0), 0) / attempts.length)
      : 0;

    return { solvedToday, avgAccuracy };
  }, [attempts, getLocalDateKey]);

  const examTests = useMemo(
    () => tests.filter((test) => test.exam_id === targetExam.id),
    [tests, targetExam.id]
  );
  const examNotes = useMemo(
    () => notes.filter((note) => note.exam_id === targetExam.id),
    [notes, targetExam.id]
  );
  const paperTests = useMemo(
    () => examTests.filter((test) => test.category === 'PYQ'),
    [examTests]
  );
  const setTests = useMemo(() => {
    const getMockType = (test) => {
      if (test.mock_type === 'full') return 'full';
      if (test.mock_type === 'chapter' || test.mock_type === 'sectional') return test.mock_type;
      const questionCount = getTestQuestionCount(test);
      const subject = String(test.subject || '').toLowerCase();
      const title = String(test.title || '').toLowerCase();
      const id = String(test.id || '').toLowerCase();
      if (questionCount >= 80 || subject.includes('full') || title.includes('full-length') || id.includes('full-length')) return 'full';
      if (title.includes('sectional') || id.includes('sectional') || title.includes('booster')) return 'sectional';
      return 'chapter';
    };
    return examTests.filter((test) => test.category === 'Mock' && getMockType(test) !== 'full');
  }, [examTests, getTestQuestionCount]);
  const fullPyqs = useMemo(
    () => paperTests.filter((test) => !isSubjectWisePyq(test)).sort(compareFullPyqs),
    [paperTests, isSubjectWisePyq, compareFullPyqs]
  );
  const subjectPyqs = useMemo(
    () => paperTests.filter((test) => isSubjectWisePyq(test)).sort(compareSubjectWisePyqs),
    [paperTests, isSubjectWisePyq, compareSubjectWisePyqs]
  );

  const upNextQueue = useMemo(() => {
    const firstSubjectSet = [];
    const seenSubjects = new Set();
    subjectPyqs.forEach((test) => {
      const subject = test.subject || 'General';
      if (!seenSubjects.has(subject)) {
        seenSubjects.add(subject);
        firstSubjectSet.push(test);
      }
    });

    const candidates = [
      ...setTests.slice(0, 3),
      ...fullPyqs.slice(0, 4),
      ...firstSubjectSet.slice(0, 3)
    ];
    return [...candidates]
      .sort((a, b) => {
        const aDone = attempts.some((attempt) => attempt.testId === a.id) ? 1 : 0;
        const bDone = attempts.some((attempt) => attempt.testId === b.id) ? 1 : 0;
        return aDone - bDone;
      })
      .slice(0, 5)
      .map((test) => {
        const subjectWise = isSubjectWisePyq(test);
        const summary = getTestAttemptSummary(test.id, attempts);
        const marking = getEffectiveMarking(test);
        return {
          id: test.id,
          badge: test.category === 'Mock' ? 'Practice Set' : subjectWise ? `${test.subject} Set` : 'Official Paper',
          title: formatCleanTestTitle(test.title, targetExam.name),
          meta: `${formatCount(getTestQuestionCount(test), 'question', 'questions')} · ${test.duration_minutes}m · +${marking.positive}/${marking.negative > 0 ? `-${marking.negative}` : '0'}`,
          summary,
          test
        };
      });
  }, [setTests, fullPyqs, subjectPyqs, attempts, targetExam.name, isSubjectWisePyq, getTestAttemptSummary, getEffectiveMarking, formatCleanTestTitle, getTestQuestionCount]);

  const doneCount = dailyGoals.filter((goal) => goal.done).length;
  const primaryTest = upNextQueue[0]?.test || examTests[0] || null;
  const capsuleCount = Array.isArray(gkCapsules) ? gkCapsules.length : 0;
  const currentGk = capsuleCount > 0 ? gkCapsules[gkIndex % capsuleCount] : null;
  const remainingPapers = paperTests.filter((test) => !attempts.some((attempt) => attempt.testId === test.id)).length;
  const recommendedDailyPace = useMemo(() => {
    if (daysLeft === null || daysLeft <= 0) return null;
    const studyWindow = Math.max(1, daysLeft - 5);
    return Math.max(1, Math.min(8, Math.ceil(Math.max(1, remainingPapers) / studyWindow)));
  }, [daysLeft, remainingPapers]);

  const launchPrimarySprint = () => {
    if (unfinishedTest) {
      onResumeUnfinished?.();
      return;
    }
    if (primaryTest) onStartTest(primaryTest, 'timed');
    else onOpenExam(targetExam.id, 'pyq', 'full');
  };

  const saveExamDate = () => {
    playChime();
    setAppState((previous) => ({
      ...previous,
      examDates: { ...(previous.examDates || {}), [targetExam.id]: dateDraft }
    }));
    setEditingDate(false);
  };

  const clearExamDate = () => {
    playSoftTap();
    setDateDraft('');
    setAppState((previous) => {
      const nextDates = { ...(previous.examDates || {}) };
      delete nextDates[targetExam.id];
      return { ...previous, examDates: nextDates };
    });
    setEditingDate(false);
  };

  const quickActions = [
    { label: 'Mocks', icon: BookOpen, onClick: () => onOpenExam(targetExam.id, 'mock', 'chapter'), accent: true },
    { label: '60s Blitz', icon: Zap, onClick: onLaunchBlitz },
    { label: 'Focus', icon: Timer, onClick: onOpenFocus },
    { label: `Vault · ${formatCount(appState.mistakes.length, 'mistake')}`, icon: RotateCcw, onClick: onGoRevise },
    { label: 'Rankers', icon: Trophy, onClick: onOpenLeaderboard }
  ];

  return (
    <motion.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-5 sm:space-y-6 pb-10"
    >
      <AnimatePresence>
        {(globalAnnouncement?.message || globalAnnouncement?.text) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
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
            <button type="button" onClick={onDismissAnnouncement} className="text-[var(--rk-muted)] hover:text-[var(--rk-ink)] shrink-0" aria-label="Dismiss announcement">
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {showInstallBanner && (
        <motion.div variants={BENTO_ITEM} className="sm:hidden rk-surface px-4 py-3.5 flex items-center justify-between gap-3 border-[var(--rk-gold-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rk-hardware-squircle w-9 h-9 flex items-center justify-center shrink-0"><Download size={15} /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--rk-ink)]">Install RANKOS App</p>
              <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">2 MB · Full-screen &amp; offline</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={onInstallApp} className="rk-btn-primary h-9 px-4 text-xs font-extrabold">Install</button>
            <button type="button" onClick={onDismissInstallBanner} className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center" aria-label="Dismiss install prompt"><X size={14} /></button>
          </div>
        </motion.div>
      )}

      {/* 1. Unified hero: the only theme-independent command surface. */}
      <motion.section variants={BENTO_ITEM} className="space-y-3">
        <ExamAdmitPass
          exam={targetExam}
          daysLeft={daysLeft}
          dailyPace={recommendedDailyPace}
          paperCount={paperTests.length}
          noteCount={examNotes.length}
          ctaLabel={unfinishedTest ? 'Continue Paper' : primaryTest ? 'Start Next Paper' : 'Explore Papers'}
          onCta={() => { playTick(); launchPrimarySprint(); }}
          onSwitchExam={() => { playTick(); onOpenTargetPicker(); }}
          onOpenDatePicker={() => { playTick(); setEditingDate(true); }}
          isDark={isDark}
        />
        <div className="rk-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Mission status</p>
            <p className="text-xs sm:text-sm font-semibold text-[var(--rk-ink)] truncate">
              {unfinishedTest
                ? `${unfinishedTest.testTitle || 'Saved CBT Paper'} · ${Object.keys(unfinishedTest.answers || {}).length} answered`
                : `Level ${levelStats.level} · ${levelStats.levelName} · Full-Length Mocks Coming Soon`}
            </p>
          </div>
          {unfinishedTest ? (
            <button type="button" onClick={onDiscardUnfinished} className="text-[11px] font-bold text-[var(--rk-muted)] hover:text-[var(--rk-danger)] shrink-0">Discard saved paper</button>
          ) : (
            <span className="text-[11px] font-mono-num font-bold text-[var(--rk-muted)] shrink-0">{formatCount(remainingPapers, 'paper')} remaining</span>
          )}
        </div>

        <AnimatePresence>
          {editingDate && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[var(--rk-ink)] flex items-center gap-2"><Calendar size={14} className="text-[var(--rk-terracotta)]" /> Target exam date</p>
                <p className="text-[11px] text-[var(--rk-muted)] mt-0.5 truncate">Daily pace is calculated from your remaining papers.</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <input aria-label="Target exam date" type="date" value={dateDraft} onChange={(event) => setDateDraft(event.target.value)} className="rk-input h-9 px-3 text-xs font-mono-num" />
                <button type="button" onClick={saveExamDate} className="rk-btn-primary h-9 px-4 rounded-full text-xs">Save</button>
                {examDates[targetExam.id] && <button type="button" onClick={clearExamDate} className="rk-btn-secondary h-9 px-3 rounded-full text-xs text-[var(--rk-danger)]">Clear</button>}
                <button type="button" onClick={() => setEditingDate(false)} className="rk-btn-secondary h-9 px-3 rounded-full text-xs">Close</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* 2. Accurate catalog KPIs: papers, live sets, and notes. */}
      <motion.section variants={BENTO_ITEM} aria-label="Exam catalog totals" className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: 'Papers', value: paperTests.length, detail: 'Official PYQs', tone: 'text-[var(--rk-terracotta)]' },
          { label: 'Sets', value: setTests.length, detail: 'Chapter practice', tone: 'text-[var(--rk-gold-ink)]' },
          { label: 'Notes', value: examNotes.length, detail: 'Short-note guides', tone: 'text-[var(--rk-success)]' }
        ].map((metric) => (
          <div key={metric.label} className="rk-surface p-3.5 sm:p-4 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--rk-muted)] truncate">{metric.label}</p>
            <AnimatedNumber value={metric.value} className={`text-xl sm:text-2xl font-extrabold mt-1 block ${metric.tone}`} />
            <p className="text-[10px] sm:text-[11px] text-[var(--rk-muted)] mt-1 truncate">{metric.detail}</p>
          </div>
        ))}
      </motion.section>

      {/* 3. One horizontal quick-action strip. */}
      <motion.section variants={BENTO_ITEM} aria-label="Quick actions" className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0 py-0.5">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <motion.button
              key={action.label}
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={() => { playTick(); action.onClick?.(); }}
              className={`min-h-[42px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${action.accent ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
            >
              <Icon size={13} />
              <span>{action.label}</span>
            </motion.button>
          );
        })}
      </motion.section>

      {/* 4. Compact progress + streak telemetry. */}
      <motion.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="rk-surface p-5 flex items-center justify-between gap-4 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Progress</p>
            <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">Daily cadence</h2>
            <p className="text-xs text-[var(--rk-muted)] mt-1 truncate">{stats.solvedToday} solved today · {doneCount}/{dailyGoals.length || 0} goals complete</p>
          </div>
          <div className="text-right shrink-0">
            <AnimatedNumber value={stats.avgAccuracy} suffix="%" className="text-3xl font-extrabold text-[var(--rk-terracotta)]" />
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)] mt-0.5">accuracy</p>
          </div>
        </div>
        <div className={`relative overflow-hidden rounded-[24px] border p-5 flex items-center justify-between gap-4 ${isDark ? 'border-[#E6BE73]/35 bg-[#070A10]' : 'border-[var(--rk-border-strong)] bg-[#0F1E30] text-white'}`}>
          <div className="relative z-10 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E6BE73] flex items-center gap-1.5"><Flame size={13} /> Focus streak</p>
            <p className="text-xs text-white/65 mt-1 truncate">Keep the chain alive across papers and revision.</p>
          </div>
          <div className="relative z-10 text-right shrink-0">
            <div className="flex items-baseline gap-1.5">
              <AnimatedNumber value={streakDays} className="text-4xl font-extrabold leading-none text-white" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E6BE73]">{streakDays === 1 ? 'day' : 'days'}</span>
            </div>
            <button type="button" onClick={onOpenFocus} className="text-[11px] font-bold text-[#E6BE73] hover:underline mt-1">Open Focus →</button>
          </div>
          <div aria-hidden="true" className="absolute -right-8 -bottom-12 w-36 h-36 rounded-full border border-[#E6BE73]/20" />
        </div>
      </motion.section>

      {/* 5. Up Next + Knowledge Capsule. */}
      <motion.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 rk-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Recommended queue</p>
              <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5 truncate">Up Next · {targetExam.short || targetExam.name}</h2>
            </div>
            <button type="button" onClick={() => onOpenExam(targetExam.id, 'pyq', 'full')} className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline flex items-center gap-1 shrink-0">
              <span>All Papers</span><ArrowRight size={14} />
            </button>
          </div>
          <div className="rk-scroll-list divide-y divide-[var(--rk-border)]">
            {upNextQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--rk-muted)]">Open Exams to explore all live catalogs.</div>
            ) : upNextQueue.map((item, index) => {
              const bestScore = item.summary?.bestAccuracy ?? item.summary?.bestPct;
              const hasBestScore = typeof bestScore === 'number' && Number.isFinite(bestScore);
              return (
              <div key={item.id} className="rk-scroll-list-item px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--rk-surface-2)]/60 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-num text-xs font-extrabold text-[var(--rk-muted)] w-6 shrink-0">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rk-pill-terracotta px-2 py-0.5 rounded-md text-[10px] font-bold uppercase whitespace-nowrap">{item.badge}</span>
                      {hasBestScore && <span className="pill-mint px-2 py-0.5 rounded-md text-[10px] font-mono-num font-bold whitespace-nowrap">Best {bestScore}%</span>}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--rk-ink)] line-clamp-2 leading-snug mt-1 min-h-[2.5rem]">{item.title}</h3>
                    <p className="text-[11px] font-mono-num text-[var(--rk-muted)]">{item.meta}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.summary?.latestAttempt && <button type="button" onClick={() => onViewAttempt(item.summary.latestAttempt)} className="rk-btn-secondary h-9 px-3 text-xs font-bold hidden sm:inline-flex">Review</button>}
                  <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => onStartTest(item.test, 'timed')} className="rk-btn-primary h-9 px-3.5 text-xs flex items-center gap-1">
                    <Play size={11} fill="currentColor" /><span>{item.summary ? 'Retake' : 'Start'}</span>
                  </motion.button>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {currentGk && (
          <div className="lg:col-span-5">
            <AtmosphericQuoteCard
              tag={currentGk.tag}
              title={currentGk.title}
              body={currentGk.summary || currentGk.fact}
              indexLabel={`${(gkIndex % capsuleCount) + 1}/${capsuleCount}`}
              onPrev={() => setGkIndex((index) => (index - 1 + capsuleCount) % capsuleCount)}
              onNext={() => setGkIndex((index) => (index + 1) % capsuleCount)}
            />
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}
