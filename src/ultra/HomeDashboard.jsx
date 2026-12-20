import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Download,
  FileText,
  NotebookPen,
  Play,
  X
} from 'lucide-react';
import { BENTO_CONTAINER, BENTO_ITEM } from './motion';
import { AtmosphericQuoteCard } from './WarPrimitives';
import { ExamCockpitCard } from './ExamCockpitCard';
import { computeUserLevelStats, formatCount } from '../shared/testUtils';
import { playChime, playSoftTap, playTick } from './sound';
import { HomeGreeting, ContinueCard, RevisionDueCard } from './HomeComponents';

function getMockType(test, getTestQuestionCount) {
  if (test?.mock_type === 'full') return 'full';
  if (test?.mock_type === 'chapter' || test?.mock_type === 'sectional') return test.mock_type;
  const questionCount = getTestQuestionCount(test);
  const subject = String(test?.subject || '').toLowerCase();
  const title = String(test?.title || '').toLowerCase();
  const id = String(test?.id || '').toLowerCase();
  if (questionCount >= 80 || subject.includes('full') || title.includes('full-length') || id.includes('full-length')) return 'full';
  if (title.includes('sectional') || id.includes('sectional') || title.includes('booster')) return 'sectional';
  return 'chapter';
}

// Exam-first Home command center. It intentionally keeps one cockpit, one smart
// queue, and one knowledge capsule so the first screen answers "what next?".
export function UltraHomeDashboard({
  hydrated = true,
  appState,
  setAppState,
  targetExam,
  isDark,
  onOpenExam,
  onStartTest,
  onGoRevise,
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
    getEffectiveMarking,
    formatCleanTestTitle,
    getTestQuestionCount
  } = helpers;

  const safeExam = targetExam || { id: 'unselected', name: 'Active Exam', short: 'Exam' };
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
  const [dateDraft, setDateDraft] = useState(examDates[safeExam.id] || '');

  useEffect(() => {
    if (!editingDate) setDateDraft(examDates[safeExam.id] || '');
  }, [editingDate, examDates, safeExam.id]);

  const examTests = useMemo(() => tests.filter((test) => test.exam_id === safeExam.id), [tests, safeExam.id]);
  const examNotes = useMemo(() => notes.filter((note) => note.exam_id === safeExam.id), [notes, safeExam.id]);
  const chapterSets = useMemo(
    () => examTests.filter((test) => test.category === 'Mock' && getMockType(test, getTestQuestionCount) === 'chapter'),
    [examTests, getTestQuestionCount]
  );
  const fullMocks = useMemo(
    () => examTests.filter((test) => test.category === 'Mock' && getMockType(test, getTestQuestionCount) === 'full'),
    [examTests, getTestQuestionCount]
  );
  const officialPyqs = useMemo(
    () => examTests.filter((test) => test.category === 'PYQ' && !isSubjectWisePyq(test)).sort(compareFullPyqs),
    [examTests, isSubjectWisePyq, compareFullPyqs]
  );
  const subjectPyqs = useMemo(
    () => examTests.filter((test) => test.category === 'PYQ' && isSubjectWisePyq(test)).sort(compareSubjectWisePyqs),
    [examTests, isSubjectWisePyq, compareSubjectWisePyqs]
  );
  // Practice's PYQ segment is the union of official papers and subject-wise sets.
  // Keep the Home Bento count sourced from the same partition so it can never drift.
  const allPyqs = useMemo(() => [...officialPyqs, ...subjectPyqs], [officialPyqs, subjectPyqs]);
  const attemptedIds = useMemo(() => new Set(attempts.map((attempt) => attempt.testId).filter(Boolean)), [attempts]);
  const unattemptedChapterSets = useMemo(() => chapterSets.filter((test) => !attemptedIds.has(test.id)), [chapterSets, attemptedIds]);
  const unattemptedOfficialPyqs = useMemo(() => officialPyqs.filter((test) => !attemptedIds.has(test.id)), [officialPyqs, attemptedIds]);
  const remainingPapers = officialPyqs.filter((test) => !attemptedIds.has(test.id)).length;

  const daysLeft = useMemo(() => {
    const raw = examDates[safeExam.id];
    if (!raw) return null;
    const diff = Math.ceil((new Date(raw).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? diff : 0;
  }, [examDates, safeExam.id]);
  const recommendedDailyPace = useMemo(() => {
    if (daysLeft === null || daysLeft <= 0) return null;
    return Math.max(1, Math.min(8, Math.ceil(Math.max(1, remainingPapers) / Math.max(1, daysLeft - 5))));
  }, [daysLeft, remainingPapers]);

  const examTestIds = useMemo(() => new Set(examTests.map((test) => test.id)), [examTests]);
  const examAttempts = useMemo(() => attempts.filter((attempt) => examTestIds.has(attempt.testId)), [attempts, examTestIds]);
  const accuracy = examAttempts.length > 0
    ? Math.round(examAttempts.reduce((sum, attempt) => {
      const explicit = Number(attempt.accuracy);
      if (Number.isFinite(explicit)) return sum + explicit;
      const total = (Number(attempt.correct) || 0) + (Number(attempt.wrong) || 0);
      return sum + (total > 0 ? ((Number(attempt.correct) || 0) / total) * 100 : 0);
    }, 0) / examAttempts.length)
    : 0;
  const masteredTestCount = new Set(examAttempts.map((attempt) => attempt.testId)).size;
  const masteryPct = examTests.length > 0 ? Math.min(100, Math.round((masteredTestCount / examTests.length) * 100)) : 0;
  const bookmarkedNotes = Array.isArray(appState.bookmarkedNotes) ? appState.bookmarkedNotes : [];
  const bookmarkedExamNoteCount = useMemo(
    () => examNotes.filter((note) => bookmarkedNotes.includes(note.id)).length,
    [examNotes, bookmarkedNotes]
  );
  const doneCount = dailyGoals.filter((goal) => goal.done).length;
  // Same rule the Revise hub uses: a mistake is due once its nextReviewAt has passed.
  // Last 7 local days (oldest → today) with mock counts, from existing attempt dates.
  const weekActivity = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = getLocalDateKey(d);
      const count = attempts.filter((a) => a.date && getLocalDateKey(new Date(a.date)) === key).length;
      days.push({ key, count, today: i === 0, label: d.toLocaleDateString('en-US', { weekday: 'narrow' }) });
    }
    return days;
  }, [attempts]);
  const dueRevisionCount = useMemo(
    () => (appState.mistakes || []).filter((m) => Number.isFinite(m.nextReviewAt) && m.nextReviewAt <= Date.now()).length,
    [appState.mistakes]
  );
  const levelStats = useMemo(() => computeUserLevelStats(appState.xp || 0, attempts, streakDays), [appState.xp, attempts, streakDays]);
  const todayKey = getLocalDateKey();
  const solvedToday = attempts
    .filter((attempt) => attempt.date && getLocalDateKey(new Date(attempt.date)) === todayKey)
    .reduce((sum, attempt) => sum + (Number(attempt.correct) || 0) + (Number(attempt.wrong) || 0), 0);

  const makeQueueItem = (test, badge) => {
    const marking = getEffectiveMarking(test);
    return {
      id: test.id,
      kind: 'test',
      badge,
      title: formatCleanTestTitle(test.title, safeExam.name),
      meta: `${formatCount(getTestQuestionCount(test), 'question', 'questions')} · ${formatCount(test.duration_minutes || 0, 'minute')} · +${marking.positive}/${marking.negative > 0 ? `-${marking.negative}` : '0'}`,
      test
    };
  };

  const upNextQueue = useMemo(() => {
    const queue = [];
    if (unattemptedChapterSets[0]) queue.push(makeQueueItem(unattemptedChapterSets[0], 'Chapter set'));
    if (unattemptedOfficialPyqs[0]) queue.push(makeQueueItem(unattemptedOfficialPyqs[0], 'Official PYQ'));
    if (appState.mistakes.length > 0) {
      queue.push({
        id: 'mistake-drill',
        kind: 'mistakes',
        badge: 'Mistake Drill',
        title: 'Clear your Mistake Vault',
        meta: formatCount(appState.mistakes.length, 'saved question'),
        test: null
      });
    } else {
      const alternate = unattemptedChapterSets.find((test) => test.id !== unattemptedChapterSets[0]?.id);
      if (alternate) queue.push(makeQueueItem(alternate, 'Next chapter set'));
    }
    return queue.slice(0, 3);
  }, [unattemptedChapterSets, unattemptedOfficialPyqs, appState.mistakes.length, safeExam.name, getEffectiveMarking, getTestQuestionCount, formatCleanTestTitle]);

  const firstQueueTest = upNextQueue.find((item) => item.kind === 'test')?.test || null;
  const primaryTest = firstQueueTest || unattemptedChapterSets[0] || unattemptedOfficialPyqs[0] || chapterSets[0] || officialPyqs[0] || subjectPyqs[0] || fullMocks[0] || null;
  const capsuleCount = Array.isArray(gkCapsules) ? gkCapsules.length : 0;
  const currentGk = capsuleCount > 0 ? gkCapsules[gkIndex % capsuleCount] : null;

  const launchPrimary = () => {
    if (unfinishedTest) {
      onResumeUnfinished?.();
      return;
    }
    if (primaryTest) onStartTest(primaryTest, 'timed');
    else onOpenExam(safeExam.id, 'mock', 'chapter');
  };

  const saveExamDate = () => {
    playChime();
    setAppState((previous) => ({ ...previous, examDates: { ...(previous.examDates || {}), [safeExam.id]: dateDraft } }));
    setEditingDate(false);
  };
  const clearExamDate = () => {
    playSoftTap();
    setDateDraft('');
    setAppState((previous) => {
      const nextDates = { ...(previous.examDates || {}) };
      delete nextDates[safeExam.id];
      return { ...previous, examDates: nextDates };
    });
    setEditingDate(false);
  };

  const bentoItems = [
    {
      label: 'Chapter Sets',
      count: chapterSets.length,
      done: chapterSets.filter((test) => attemptedIds.has(test.id)).length,
      total: chapterSets.length,
      unit: 'set',
      icon: BookOpen,
      accent: 'blue',
      onClick: () => onOpenExam(safeExam.id, 'mock', 'chapter'),
      detail: '20-question ladders'
    },
    {
      label: 'PYQ Vault',
      count: allPyqs.length,
      done: allPyqs.filter((test) => attemptedIds.has(test.id)).length,
      total: allPyqs.length,
      unit: 'paper',
      icon: FileText,
      accent: 'teal',
      onClick: () => onOpenExam(safeExam.id, 'pyq'),
      detail: 'Official + subject-wise papers'
    },
    {
      label: 'Full Mocks',
      count: fullMocks.length,
      done: fullMocks.filter((test) => attemptedIds.has(test.id)).length,
      total: fullMocks.length,
      unit: 'mock',
      icon: Play,
      accent: 'violet',
      onClick: () => onOpenExam(safeExam.id, 'mock', 'full'),
      detail: 'Timed simulations'
    },
    {
      label: 'Notes & Mistakes',
      count: examNotes.length + appState.mistakes.length,
      done: bookmarkedExamNoteCount,
      total: examNotes.length,
      unit: 'item',
      icon: NotebookPen,
      accent: 'amber-rose',
      onClick: () => (appState.mistakes.length > 0 ? onGoRevise() : onOpenExam(safeExam.id, 'notes')),
      progressLabel: examNotes.length > 0
        ? `${bookmarkedExamNoteCount}/${examNotes.length} notes saved`
        : `${formatCount(appState.mistakes.length, 'mistake')} to review`,
      detail: `${formatCount(examNotes.length, 'note')} written · ${formatCount(appState.mistakes.length, 'mistake')}`
    }
  ];

  return (
    <motion.div variants={BENTO_CONTAINER} initial="hidden" animate="show" className="space-y-5 sm:space-y-6 pb-10">
      <AnimatePresence>
        {(globalAnnouncement?.message || globalAnnouncement?.text) && (
          <motion.div variants={BENTO_ITEM} initial="hidden" animate="show" exit={{ opacity: 0, height: 0 }} className="rk-surface px-4 py-3 flex items-center justify-between gap-3 border-[var(--rk-gold-border)]">
            <div className="flex items-center gap-2.5 min-w-0"><Bell size={15} className="text-[var(--rk-gold)] shrink-0" /><p className="text-xs sm:text-sm font-semibold text-[var(--rk-ink)] break-words">{globalAnnouncement.message || globalAnnouncement.text}</p></div>
            <button type="button" onClick={onDismissAnnouncement} className="text-[var(--rk-muted)] hover:text-[var(--rk-ink)] shrink-0" aria-label="Dismiss announcement"><X size={15} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {showInstallBanner && (
        <motion.div variants={BENTO_ITEM} className="sm:hidden rk-surface px-4 py-3.5 flex items-center justify-between gap-3 border-[var(--rk-gold-border)]">
          <div className="flex items-center gap-2.5 min-w-0"><span className="rk-hardware-squircle w-9 h-9 flex items-center justify-center shrink-0"><Download size={15} /></span><div className="min-w-0"><p className="text-sm font-bold text-[var(--rk-ink)]">Install RANKOS App</p><p className="text-[11px] text-[var(--rk-muted)] mt-0.5">2 MB · Full-screen &amp; offline</p></div></div>
          <div className="flex items-center gap-1.5 shrink-0"><button type="button" onClick={onInstallApp} className="rk-btn-primary h-9 px-4 text-xs font-extrabold">Install</button><button type="button" onClick={onDismissInstallBanner} className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center" aria-label="Dismiss install prompt"><X size={14} /></button></div>
        </motion.div>
      )}

      <motion.section variants={BENTO_ITEM} aria-label="Greeting">
        <HomeGreeting
          name={hydrated ? appState.user?.displayName : undefined}
          streakDays={streakDays}
          goalsDone={doneCount}
          goalsTotal={dailyGoals.length || 3}
          daysLeft={daysLeft}
          examName={safeExam.short || safeExam.name}
          weekActivity={weekActivity}
        />
      </motion.section>

      {unfinishedTest ? (
        <motion.section variants={BENTO_ITEM}>
          <ContinueCard
            title={formatCleanTestTitle(unfinishedTest.testTitle || 'Unfinished paper', safeExam.name)}
            questionNumber={Number.isInteger(unfinishedTest.currentIndex) ? unfinishedTest.currentIndex + 1 : null}
            onResume={() => { playTick(); onResumeUnfinished?.(); }}
          />
        </motion.section>
      ) : null}

      <motion.section variants={BENTO_ITEM} className="space-y-3">
        <ExamCockpitCard
          exam={safeExam}
          isDark={isDark}
          daysLeft={daysLeft}
          dailyPace={recommendedDailyPace}
          accuracy={accuracy}
          dailyGoalDone={doneCount}
          dailyGoalTotal={dailyGoals.length || 3}
          streakDays={streakDays}
          masteryPct={masteryPct}
          primaryLabel={unfinishedTest ? 'Resume unfinished paper' : primaryTest ? 'Start next practice' : 'Open Practice'}
          onPrimary={() => { playTick(); launchPrimary(); }}
          onSetDate={() => { playTick(); setEditingDate(true); }}
          onSwitchExam={() => { playTick(); onOpenTargetPicker(); }}
        />
        <div className="flex items-center justify-between gap-3 px-1 text-[11px] text-[var(--rk-muted)]">
          <span className="break-words">{solvedToday} solved today · Level {levelStats.level} {levelStats.levelName}</span>
          {unfinishedTest ? <button type="button" onClick={onDiscardUnfinished} className="font-bold hover:text-[var(--rk-danger)] shrink-0">Discard saved paper</button> : <span className="font-mono-num shrink-0">{formatCount(remainingPapers, 'paper')} to go</span>}
        </div>
        <AnimatePresence>
          {editingDate && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden">
              <div className="min-w-0"><p className="text-xs font-extrabold text-[var(--rk-ink)] flex items-center gap-2"><Calendar size={14} className="text-[var(--rk-terracotta)]" /> Target exam date</p><p className="text-[11px] text-[var(--rk-muted)] mt-0.5">Countdown and daily pace update instantly.</p></div>
              <div className="flex items-center gap-2 flex-wrap"><input aria-label="Target exam date" type="date" value={dateDraft} onChange={(event) => setDateDraft(event.target.value)} className="rk-input h-9 px-3 text-xs font-mono-num" /><button type="button" onClick={saveExamDate} className="rk-btn-primary h-9 px-4 rounded-full text-xs">Save</button>{examDates[safeExam.id] && <button type="button" onClick={clearExamDate} className="rk-btn-secondary h-9 px-3 rounded-full text-xs text-[var(--rk-danger)]">Clear</button>}<button type="button" onClick={() => setEditingDate(false)} className="rk-btn-secondary h-9 px-3 rounded-full text-xs">Close</button></div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <motion.section variants={BENTO_ITEM}>
        <RevisionDueCard count={dueRevisionCount} onOpen={() => { playTick(); onGoRevise(); }} />
      </motion.section>

      <motion.section variants={BENTO_ITEM} aria-label="Study bento" className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {bentoItems.map((item) => {
          const Icon = item.icon;
          const progress = item.total > 0 ? Math.min(100, Math.round((item.done / item.total) * 100)) : 0;
          const progressLabel = item.progressLabel || (item.total > 0 ? `${item.done}/${item.total} complete` : 'No sets live yet');
          return (
            <motion.button
              key={item.label}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => { playTick(); item.onClick(); }}
              className={`rk-bento-card rk-bento-${item.accent} p-3.5 sm:p-4 text-left min-w-0 flex flex-col justify-between gap-3.5 active:shadow-none`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rk-bento-icon w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0" aria-hidden="true">
                  <span className="rk-bento-icon-layer"><Icon size={17} /></span>
                </span>
                <ArrowRight size={14} className="text-[var(--rk-muted)] shrink-0 mt-1" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[var(--rk-ink)] break-words leading-tight">{item.label}</p>
                <p className="font-mono-num text-lg font-extrabold mt-1 text-[var(--rk-ink)]">{formatCount(item.count, item.unit)}</p>
                <div className="mt-2 space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-[var(--rk-surface-3)] overflow-hidden" aria-label={progressLabel}>
                    {progress > 0 && <span className="block h-full rounded-full rk-bento-progress" style={{ width: `${progress}%` }} />}
                  </div>
                  <p className="text-[10px] font-mono-num font-bold text-[var(--rk-muted)] break-words">{progressLabel}</p>
                </div>
                <p className="text-[10px] text-[var(--rk-muted)] mt-1 break-words">{item.detail}</p>
              </div>
            </motion.button>
          );
        })}
      </motion.section>

      <motion.section variants={BENTO_ITEM} className="rk-surface overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
          <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Smart queue</p><h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">Up Next</h2></div>
          <button type="button" onClick={() => onOpenExam(safeExam.id, 'mock', 'chapter')} className="text-xs font-bold text-[var(--rk-terracotta)] hover:underline flex items-center gap-1 shrink-0">Practice <ArrowRight size={14} /></button>
        </div>
        <div className="rk-scroll-list divide-y divide-[var(--rk-border)]">
          {upNextQueue.length === 0 ? <div className="p-6 text-center text-xs text-[var(--rk-muted)]">You have cleared every queued item. Open Practice for the full catalog.</div> : upNextQueue.map((item, index) => (
            <div key={item.id} className="rk-scroll-list-item px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--rk-surface-2)]/60 transition-colors">
              <div className="flex items-center gap-3 min-w-0"><span className="font-mono-num text-xs font-extrabold text-[var(--rk-muted)] w-5 shrink-0">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0"><div className="flex items-center gap-2 flex-wrap"><span className="rk-pill-terracotta px-2 py-0.5 rounded-md text-[10px] font-bold uppercase whitespace-nowrap">{item.badge}</span></div><h3 className="text-sm font-bold text-[var(--rk-ink)] break-words leading-snug mt-1">{item.title}</h3><p className="text-[11px] font-mono-num text-[var(--rk-muted)]">{item.meta}</p></div></div>
              <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => item.kind === 'mistakes' ? onGoRevise() : onStartTest(item.test, 'timed')} className="rk-btn-primary h-9 px-3.5 text-xs flex items-center gap-1.5 shrink-0"><Play size={11} fill="currentColor" /><span>{item.kind === 'mistakes' ? 'Drill' : 'Start'}</span></motion.button>
            </div>
          ))}
        </div>
      </motion.section>

      {currentGk && (
        <motion.section variants={BENTO_ITEM} aria-label="Knowledge capsule">
          <AtmosphericQuoteCard tag={currentGk.tag} title={currentGk.title} body={currentGk.summary || currentGk.fact} indexLabel={`${(gkIndex % capsuleCount) + 1}/${capsuleCount}`} onPrev={() => setGkIndex((index) => (index - 1 + capsuleCount) % capsuleCount)} onNext={() => setGkIndex((index) => (index + 1) % capsuleCount)} />
        </motion.section>
      )}
    </motion.div>
  );
}
