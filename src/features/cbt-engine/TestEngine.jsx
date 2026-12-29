import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Grid,
  Lightbulb,
  Moon,
  Play,
  Sparkles,
  Sun,
  Timer,
  X,
  XCircle
} from 'lucide-react';
import { playChime, playSoftTap, playSuccess, playTick } from '../../shared/sound.js';
import { QuestionFigure, RichMathText, getBilingualText } from '../../shared/content.jsx';
import { ENGLISH_ONLY_PAPER_NOTE } from '../../core/exams.js';
import { extractQuestionSubject, getEffectiveMarking, formatCount } from '../../shared/testUtils';
import { offlineCache, ACTIVE_TEST_KEY } from '../../services/offlineCache';
import { QuestionPalette } from './QuestionPalette.jsx';
import { submitQuestionReport } from '../../data/rankService.js';
import { StopwatchPill } from './StopwatchPill.jsx';
import { localizeSubject } from '../../core/chapterHindi.js';
import { questionKey } from '../../core/progress.js';
import { getCacheWriteGeneration } from '../../services/cacheGeneration.js';
import { clampResumeIndex, createAttemptId, recordOrEmpty, testDurationMinutes, timestampOr } from './sessionSafety.js';

const RK_SPRINGS = {
  tap: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

/*
 * Isolated timer displays. Each owns its own interval and re-renders only itself.
 * Timing source of truth is unchanged: the exam end time lives in endTimeRef, the
 * per-question clock reads qEnteredAtRef + the stored question time. Expiry and
 * auto-submit remain in TestEngineScreen (see its timer effect).
 */
const ExamClock = memo(function ExamClock({ mode, showStartBrief, endTimeRef }) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    mode === 'timed' ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)) : 0
  );
  useEffect(() => {
    if (mode !== 'timed' || showStartBrief) return undefined;
    const sync = () => setSecondsLeft(Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)));
    sync();
    const id = setInterval(sync, 500);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [mode, showStartBrief, endTimeRef]);
  return <StopwatchPill mode={mode} secondsLeft={secondsLeft} showStartBrief={showStartBrief} />;
});

const QuestionTimePill = memo(function QuestionTimePill({ baseSec, enteredAtRef, paused }) {
  const [sec, setSec] = useState(baseSec);
  useEffect(() => {
    if (paused) return undefined;
    // No immediate call: on a question change the parent resets enteredAtRef only after this effect.
    const update = () => setSec(baseSec + Math.max(0, Math.floor((Date.now() - enteredAtRef.current) / 1000)));
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [baseSec, enteredAtRef, paused]);
  const over = sec >= 60;
  return (
    <span
      title={over ? 'Over 60s spent on this question — consider pacing' : 'Time spent on current question'}
      className={`font-mono-num rk-caption font-bold px-2 py-1 rounded-rk-sm inline-flex items-center gap-1 transition-colors ${
        over ? 'rk-pill-gold' : 'rk-pill-neutral'
      }`}
    >
      <Timer size={11} />
      <span>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
    </span>
  );
});

export function TestEngineScreen({
  session,
  isDark,
  contentLang = 'en',
  onToggleTheme,
  mistakes,
  onToggleMistake,
  onExit,
  onSaveExit,
  onSubmit,
  showToast,
  registerBackHandler,
  onBackDepthChange,
  canPersist = null,
}) {
  const { test, mode, resumeData, serverBacked = false } = session;
  const questions = useMemo(() => (Array.isArray(test.questions) ? test.questions : []), [test.questions]);
  const marking = useMemo(() => getEffectiveMarking(test), [test]);
  const marksPositive = marking.positive;
  const marksNegative = marking.negative;

  // Build subject/section groups so students can jump directly to any subject (GK, Reasoning, Quant, English, Physics, Maths...)
  const { questionSubjects, subjectSections } = useMemo(() => {
    const qSubs = questions.map((q) => extractQuestionSubject(q, test.subject || 'General'));
    const order = [];
    const map = {};
    qSubs.forEach((sub, idx) => {
      if (!map[sub]) {
        map[sub] = [];
        order.push(sub);
      }
      map[sub].push(idx);
    });
    return {
      questionSubjects: qSubs,
      subjectSections: order.map((name) => ({ name, indices: map[name] }))
    };
  }, [questions, test.subject]);

  const hasMultipleSections = subjectSections.length > 1;
  const [showStartBrief, setShowStartBrief] = useState(!resumeData);
  const [activeSection, setActiveSection] = useState('All');
  const [currentIndex, setCurrentIndex] = useState(() => clampResumeIndex(resumeData?.currentIndex, questions.length));
  const [answers, setAnswers] = useState(() => recordOrEmpty(resumeData?.answers));
  const [visited, setVisited] = useState(() => (
    Object.keys(recordOrEmpty(resumeData?.visited)).length > 0
      ? recordOrEmpty(resumeData?.visited)
      : { [questions[0]?.id]: true }
  ));
  const [marked, setMarked] = useState(() => recordOrEmpty(resumeData?.marked));
  const [questionTimes, setQuestionTimes] = useState(() => recordOrEmpty(resumeData?.questionTimes));
  const [lang, setLang] = useState(contentLang === 'hi' ? 'hi' : 'en');
  const [fontScale, setFontScale] = useState(1);

  useEffect(() => {
    setLang(contentLang === 'hi' ? 'hi' : 'en');
  }, [contentLang]);

  // A resumed paper keeps its original deadline; if that has passed it submits at once.
  // Corrupt/old snapshots must not produce NaN timers or a paper that never expires.
  const endTimeRef = useRef(timestampOr(
    resumeData?.endTimeMs,
    Date.now() + testDurationMinutes(test) * 60 * 1000,
  ));
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [slideDir, setSlideDir] = useState(1);

  const swipeStartRef = useRef(null);
  const startTimeRef = useRef(timestampOr(resumeData?.startedAt, Date.now()));
  const qEnteredAtRef = useRef(Date.now());
  const lastQIdRef = useRef(questions[clampResumeIndex(resumeData?.currentIndex, questions.length)]?.id);
  const submittedRef = useRef(false);
  const submitInFlightRef = useRef(false);
  const submitBlockedRef = useRef(false);
  const attemptIdRef = useRef(resumeData?.attemptId || null);
  const persistenceGenerationRef = useRef(getCacheWriteGeneration());
  const canPersistRef = useRef(canPersist);
  canPersistRef.current = canPersist;
  const activeSaveRef = useRef(Promise.resolve(true));
  const persistenceAllowed = useCallback(() => (
    persistenceGenerationRef.current === getCacheWriteGeneration()
    && (!canPersistRef.current || canPersistRef.current())
  ), []);
  const tabSwitchCountRef = useRef(0);
  const desktopPaletteBtnRefs = useRef({});
  const mobilePaletteBtnRefs = useRef({});
  const currentQ = questions[currentIndex];
  const currentSubject = questionSubjects[currentIndex] || test.subject || 'General';

  const visibleIndices = useMemo(() => {
    if (activeSection === 'All' || !hasMultipleSections) {
      return questions.map((_, i) => i);
    }
    const found = subjectSections.find((s) => s.name === activeSection);
    return found ? found.indices : questions.map((_, i) => i);
  }, [activeSection, hasMultipleSections, questions, subjectSections]);

  const posInVisible = visibleIndices.indexOf(currentIndex);
  const activeSectionIdx = subjectSections.findIndex((s) => s.name === activeSection);
  const nextSectionObj = activeSection !== 'All' && activeSectionIdx >= 0 && activeSectionIdx < subjectSections.length - 1
    ? subjectSections[activeSectionIdx + 1]
    : null;

  const handleBeginTest = () => {
    const now = Date.now();
    startTimeRef.current = now;
    qEnteredAtRef.current = now;
    if (mode === 'timed') {
      endTimeRef.current = now + testDurationMinutes(test) * 60 * 1000; // ExamClock re-syncs from this ref
    }
    setShowStartBrief(false);
  };

  const handleSelectSection = (sectionName) => {
    playTick();
    setActiveSection(sectionName);
    if (sectionName === 'All') return;
    const sec = subjectSections.find((s) => s.name === sectionName);
    if (sec && sec.indices.length > 0 && !sec.indices.includes(currentIndex)) {
      setSlideDir(sec.indices[0] >= currentIndex ? 1 : -1);
      setCurrentIndex(sec.indices[0]);
    }
  };

  // Toggle option: clicking an already selected option cleanly DESELECTS it!
  const handleToggleOption = useCallback((idx) => {
    if (!currentQ) return;
    setAnswers((prev) => {
      if (prev[currentQ.id] === idx) {
        playSoftTap();
        const next = { ...prev };
        delete next[currentQ.id];
        return next;
      }
      playTick();
      return { ...prev, [currentQ.id]: idx };
    });
  }, [currentQ]);

  const handleGoPrev = useCallback(() => {
    if (posInVisible > 0) {
      playTick();
      setSlideDir(-1);
      setCurrentIndex(visibleIndices[posInVisible - 1]);
    } else if (activeSection === 'All' && currentIndex > 0) {
      playTick();
      setSlideDir(-1);
      setCurrentIndex(currentIndex - 1);
    }
  }, [posInVisible, visibleIndices, activeSection, currentIndex]);

  const handleGoNext = useCallback(() => {
    if (posInVisible >= 0 && posInVisible < visibleIndices.length - 1) {
      playTick();
      setSlideDir(1);
      setCurrentIndex(visibleIndices[posInVisible + 1]);
    } else if (nextSectionObj && nextSectionObj.indices.length > 0) {
      playTick();
      setSlideDir(1);
      setActiveSection(nextSectionObj.name);
      setCurrentIndex(nextSectionObj.indices[0]);
    } else if (activeSection === 'All' && currentIndex < questions.length - 1) {
      playTick();
      setSlideDir(1);
      setCurrentIndex(currentIndex + 1);
    }
  }, [posInVisible, visibleIndices, nextSectionObj, activeSection, currentIndex, questions.length]);

  const handleCardTouchStart = (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    // Ignore swipes starting inside scrollable KaTeX display formulas
    if (e.target?.closest?.('.katex-display')) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = { x: t.clientX, y: t.clientY, ts: Date.now() };
  };

  const handleCardTouchEnd = (e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const elapsed = Date.now() - start.ts;
    if (elapsed < 550 && Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) handleGoNext();
      else handleGoPrev();
    }
  };

  useEffect(() => {
    const prevId = lastQIdRef.current;
    const now = Date.now();
    if (prevId && currentQ && prevId !== currentQ.id) {
      const deltaSec = Math.max(0, Math.round((now - qEnteredAtRef.current) / 1000));
      setQuestionTimes((prev) => ({ ...prev, [prevId]: (prev[prevId] || 0) + deltaSec }));
      qEnteredAtRef.current = now;
      lastQIdRef.current = currentQ.id;
    }
  }, [currentQ]);


  const buildActiveSnapshot = useCallback(() => {
    const nextQuestionTimes = { ...questionTimes };
    if (currentQ && !showStartBrief) {
      const liveSeconds = Math.max(0, Math.round((Date.now() - qEnteredAtRef.current) / 1000));
      nextQuestionTimes[currentQ.id] = (nextQuestionTimes[currentQ.id] || 0) + liveSeconds;
    }
    if (!attemptIdRef.current) attemptIdRef.current = createAttemptId(test);
    return {
      attemptId: attemptIdRef.current,
      testId: test.id,
      testTitle: test.title,
      examId: test.exam_id || test.examId || null,
      mode,
      currentIndex,
      answers,
      visited,
      marked,
      questionTimes: nextQuestionTimes,
      endTimeMs: mode === 'timed' ? endTimeRef.current : null,
      startedAt: startTimeRef.current
    };
  }, [answers, currentIndex, currentQ, marked, mode, questionTimes, showStartBrief, test, visited]);

  const persistActiveSnapshotNow = useCallback(() => {
    if (!persistenceAllowed()) return null;
    const snapshot = buildActiveSnapshot();
    if (!persistenceAllowed()) return null;
    let localSaved = false;
    try {
      window.localStorage.setItem(ACTIVE_TEST_KEY, JSON.stringify(snapshot));
      localSaved = true;
    } catch {
      // IndexedDB remains the recovery path when localStorage is unavailable.
    }
    activeSaveRef.current = Promise.resolve()
      .then(() => offlineCache.saveActiveTest(snapshot, persistenceGenerationRef.current))
      .then((saved) => Boolean(saved || localSaved))
      .catch(() => localSaved);
    return snapshot;
  }, [buildActiveSnapshot, persistenceAllowed]);

  const requestExit = useCallback(() => {
    if (showStartBrief) {
      onExit();
      return;
    }
    const snapshot = persistActiveSnapshotNow();
    if (!snapshot) {
      showToast?.('Could not save this paper. Stay here and try again.', 'error');
      return;
    }
    setShowExitModal(true);
  }, [onExit, persistActiveSnapshotNow, showStartBrief, showToast]);

  const requestSubmit = useCallback(() => {
    setShowSubmitModal(true);
  }, []);

  const handleSubmitReport = useCallback(async () => {
    if (!currentQ || reportBusy) return;
    setReportBusy(true);
    try {
      const res = await submitQuestionReport({
        testId: test.id,
        questionId: currentQ.id,
        questionKey: `${test.id}__${currentQ.id}`,
        note: reportNote,
      });
      showToast(res.sent ? 'Report sent — thank you, we will fix it.' : 'Report noted on this device — will sync when reports open.', 'success');
      playSuccess();
      setReportNote('');
      setShowReport(false);
    } catch {
      showToast('Could not send report just now.', 'error');
    } finally {
      setReportBusy(false);
    }
  }, [currentQ, reportBusy, reportNote, showToast, test.id]);

  // Every question starts from the top, even if the previous one was scrolled down
  useEffect(() => {
    const main = document.querySelector('.rv-cbt-main');
    if (main) main.scrollTop = 0;
  }, [currentIndex]);

  // Auto-scroll active question button into view inside the desktop & mobile palettes
  useEffect(() => {
    const dBtn = desktopPaletteBtnRefs.current[currentIndex];
    if (dBtn && typeof dBtn.scrollIntoView === 'function') {
      dBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (showPaletteMobile) {
      const t = setTimeout(() => {
        const mBtn = mobilePaletteBtnRefs.current[currentIndex];
        if (mBtn && typeof mBtn.scrollIntoView === 'function') {
          mBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
      return () => clearTimeout(t);
    }
  }, [currentIndex, activeSection, showPaletteMobile]);

  useEffect(() => {
    if (submittedRef.current || showStartBrief) return;
    persistActiveSnapshotNow();
  }, [persistActiveSnapshotNow, showStartBrief]);

  const finalizeSubmit = useCallback(async (force = false) => {
    if (submittedRef.current || submitInFlightRef.current) return false;
    if (submitBlockedRef.current && !force) return false;
    submitInFlightRef.current = true;
    submitBlockedRef.current = false;
    const now = Date.now();
    const finalQTimes = { ...questionTimes };
    if (currentQ) {
      finalQTimes[currentQ.id] = (finalQTimes[currentQ.id] || 0) + Math.max(1, Math.round((now - qEnteredAtRef.current) / 1000));
    }
    if (!attemptIdRef.current) attemptIdRef.current = createAttemptId(test);
    const wallSec = Math.max(1, Math.round((now - startTimeRef.current) / 1000));
    const elapsedSec = mode === 'timed' ? Math.min(wallSec, testDurationMinutes(test) * 60) : wallSec;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    questions.forEach((q) => {
      const sel = answers[q.id];
      if (sel === undefined || sel === null) skipped += 1;
      else if (sel === q.correct_index) correct += 1;
      else wrong += 1;
    });

    const rawScore = Number((correct * marksPositive - wrong * marksNegative).toFixed(2));
    const maxScore = Number((questions.length * marksPositive).toFixed(2));
    const attemptedCount = correct + wrong;
    const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
    const avgTimeSec = Math.round(elapsedSec / Math.max(1, questions.length));
    const scorePct = maxScore > 0 ? Math.max(0, Math.round((rawScore / maxScore) * 100)) : 0;

    const fallbackAttempt = {
      id: attemptIdRef.current,
      testId: test.id,
      examId: test.exam_id,
      subject: test.subject || 'General',
      topic: test.topic || test.subject || 'General',
      testTitle: test.title,
      date: new Date().toISOString(),
      score: rawScore,
      maxScore,
      scorePct,
      marksPositive,
      marksNegative,
      correct,
      wrong,
      skipped,
      accuracy,
      avgTimeSec,
      timeTakenSec: elapsedSec,
      questionTimes: finalQTimes,
      answers,
      mode,
      bookmarkedQuestions: [...new Set((mistakes || [])
        .filter((m) => m.testId === test.id)
        .map((m) => m.question?.id ?? String(m.key || '').split('__').pop())
        .filter(Boolean))],
      markedQuestions: Object.keys(marked).filter((id) => marked[id])
    };
    const snapshot = persistActiveSnapshotNow();
    try {
      const result = await onSubmit(serverBacked ? {
        ...fallbackAttempt,
        __serverSubmit: true,
        responses: answers,
        perQuestionSeconds: finalQTimes,
        tabSwitchCount: tabSwitchCountRef.current,
      } : fallbackAttempt);
      // Undefined is not confirmation: the app must explicitly report a
      // successful local/cloud transaction before recovery data is cleared.
      if (result !== true && result?.ok !== true) throw new Error('Submission not confirmed');
      submittedRef.current = true;
      if (persistenceAllowed()) {
        const clearGeneration = persistenceGenerationRef.current;
        await Promise.resolve()
          .then(() => offlineCache.clearActiveTest(clearGeneration, persistenceAllowed))
          .catch(() => false);
        if (persistenceAllowed()) {
          try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
        }
      }
      return true;
    } catch {
      // Keep both the in-memory session and the last recoverable snapshot.
      // A manual retry uses the same attempt id for idempotent cloud writes.
      submittedRef.current = false;
      submitBlockedRef.current = true;
      if (snapshot) persistActiveSnapshotNow();
      showToast?.('Could not confirm your result. Your progress was not cleared — retry Submit & Score.', 'error');
      return false;
    } finally {
      submitInFlightRef.current = false;
    }
  }, [answers, currentQ, marked, marksNegative, marksPositive, mistakes, mode, onSubmit, persistActiveSnapshotNow, persistenceAllowed, questionTimes, questions, serverBacked, showToast, test]);


  useEffect(() => {
    if (mode !== 'timed' || showStartBrief) return;
    const syncTimer = () => {
      const rem = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (rem <= 0) {
        finalizeSubmit();
      }
    };
    const interval = setInterval(syncTimer, 500);
    document.addEventListener('visibilitychange', syncTimer);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncTimer);
    };
  }, [mode, showStartBrief, finalizeSubmit]);

  useEffect(() => {
    if (mode !== 'timed') return undefined;
    const handleVisibility = () => {
      if (!showStartBrief && document.visibilityState === 'hidden') {
        tabSwitchCountRef.current += 1;
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [mode, showStartBrief]);

  useEffect(() => {
    if (currentQ && !showStartBrief) setVisited((prev) => ({ ...prev, [currentQ.id]: true }));
  }, [currentQ, showStartBrief]);

  // Report internal sub-depth to App so Start Test Now & Palette/Modals get genuine user-activated hash entries
  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    const depth = (!showStartBrief ? 1 : 0) + (showPaletteMobile || showSubmitModal || showExitModal || showReport ? 1 : 0);
    onBackDepthChange(depth);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, showStartBrief, showPaletteMobile, showSubmitModal, showExitModal, showReport]);

  // Handle phone hardware Back inside Test Engine safely (never lose a live timed test accidentally!)
  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (showReport) {
        setShowReport(false);
        return true;
      }
      if (showPaletteMobile) {
        setShowPaletteMobile(false);
        return true;
      }
      if (showSubmitModal) {
        setShowSubmitModal(false);
        return true;
      }
      if (showExitModal) {
        setShowExitModal(false);
        return true;
      }
      if (showStartBrief) {
        onExit();
        return true;
      }
      requestExit();
      return true;
    });
  }, [registerBackHandler, showPaletteMobile, showReport, showSubmitModal, showExitModal, showStartBrief, onExit, requestExit]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showStartBrief || showSubmitModal || showExitModal || showReport || !currentQ) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (['1', '2', '3', '4'].includes(e.key)) handleToggleOption(Number(e.key) - 1);
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') handleGoNext();
      else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p') handleGoPrev();
      else if (e.key.toLowerCase() === 'm') {
        playTick();
        setMarked((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, handleGoNext, handleGoPrev, handleToggleOption, showExitModal, showReport, showStartBrief, showSubmitModal]);

  const selectedOpt = currentQ ? answers[currentQ.id] : undefined;
  const isPracticeAnswered = mode === 'practice' && selectedOpt !== undefined && Number.isInteger(currentQ?.correct_index);
  const mistakeKey = currentQ ? questionKey(test.id, currentQ) : '';
  const isSavedMistake = mistakes.some((m) => m.key === mistakeKey);
  const attemptedCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const unattemptedCount = questions.length - attemptedCount;
  const maxPossibleMarks = Number((questions.length * marksPositive).toFixed(2));
  const isLastInAll = activeSection === 'All' && currentIndex >= questions.length - 1;
  const isLastOverall = isLastInAll || (activeSection !== 'All' && posInVisible >= visibleIndices.length - 1 && !nextSectionObj);

  const paletteCounts = useMemo(() => {
    let ans = 0;
    let mrk = 0;
    let notAns = 0;
    let notVis = 0;
    questions.forEach((q) => {
      const isAns = answers[q.id] !== undefined;
      const isMrk = Boolean(marked[q.id]);
      const isVis = Boolean(visited[q.id]);
      if (isMrk) mrk += 1;
      else if (isAns) ans += 1;
      else if (isVis) notAns += 1;
      else notVis += 1;
    });
    return { ans, mrk, notAns, notVis };
  }, [questions, answers, marked, visited]);

  if (!currentQ) return null;

  const getPaletteStyle = (q) => {
    const isCurrent = q.id === currentQ.id;
    const isAns = answers[q.id] !== undefined;
    const isMrk = Boolean(marked[q.id]);
    const isVis = Boolean(visited[q.id]);
    let base = 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border-strong)]';
    if (isMrk) base = 'bg-[var(--rk-action)] text-[var(--rk-action-text)] border-[var(--rk-action)]';
    else if (isAns) base = 'bg-[var(--rk-success)] text-white border-[var(--rk-success)]';
    else if (isVis) base = 'bg-[var(--rk-danger)] text-white border-[var(--rk-danger)]';
    return `${base} ${isCurrent ? 'ring-2 ring-[var(--rk-ink)] ring-offset-2 ring-offset-[var(--rk-surface-1)]' : ''}`;
  };

  return (
    <div data-mood="calm" className="rv-cbt-screen h-[100dvh] flex flex-col overflow-hidden bg-[var(--rk-bg-0)] text-[var(--rk-ink)]">
      {/* CALM MODE CBT HEADER (360px-SAFE, ZERO ORNAMENT) */}
      <header className="rv-cbt-header sticky top-0 z-30 shrink-0 bg-[var(--rk-surface-1)] border-b border-[var(--rk-border-strong)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-0 min-h-14 sm:h-14 grid grid-cols-[auto_1fr] items-center gap-2 sm:flex sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => { playTick(); requestExit(); }}
              aria-label="Exit test"
              className="rk-btn-secondary min-h-[44px] px-3 rounded-rk-sm rk-caption font-bold shrink-0"
            >
              Exit
            </button>
            <span className="hidden sm:inline text-xs sm:text-sm font-bold truncate max-w-[260px]" title={test.title}>{test.title}</span>
          </div>

          {/* Dynamic Pressure Timer Pill: Calm Sapphire/Gold -> Gold (<5m) -> Pulse Critical (<60s) */}
          <div className="justify-self-end">
            <ExamClock mode={mode} showStartBrief={showStartBrief} endTimeRef={endTimeRef} />
          </div>

          {/* Fixed-width EN/HI toggle (zero layout jump) + Palette + Submit */}
          <div className="col-span-2 flex flex-wrap items-center justify-end gap-1.5 sm:col-span-1 sm:flex-nowrap sm:shrink-0">
            <button
              type="button"
              onClick={() => { playTick(); setLang((l) => (l === 'en' ? 'hi' : 'en')); }}
              aria-label={`Switch question language. Current: ${lang === 'en' ? 'English' : 'Hindi'}`}
              className="rk-btn-secondary min-h-[44px] w-[62px] rounded-rk-sm rk-caption font-bold flex items-center justify-center shrink-0"
            >
              {lang === 'en' ? 'EN · हिं' : 'हिं · EN'}
            </button>
            <button
              type="button"
              onClick={() => { playTick(); setShowPaletteMobile(true); }}
              aria-label="Open Question Palette"
              className="lg:hidden rk-btn-secondary min-h-[44px] min-w-[44px] px-2 rounded-rk-sm flex items-center justify-center gap-1 shrink-0"
            >
              <Grid size={15} />
              <span className="font-mono-num text-[var(--rk-type-xs)] font-bold hidden min-[400px]:inline">{currentIndex + 1}/{questions.length}</span>
            </button>
            {mode === 'timed' && (
              <button
                type="button"
                onClick={() => { playTick(); requestSubmit(); }}
                className="rk-btn-primary min-h-[44px] px-3.5 rk-caption shrink-0"
              >
                Submit
              </button>
            )}
            {mode === 'practice' && !showStartBrief && (
              <button
                type="button"
                onClick={() => { playTick(); requestSubmit(); }}
                className="rk-btn-primary min-h-[44px] px-3.5 rk-caption shrink-0"
              >
                Finish
              </button>
            )}
          </div>
        </div>

        {/* Section Switcher Bar (TCS iON / NTA CBT Fidelity) */}
        {hasMultipleSections && (
          <div className="border-t border-[var(--rk-border)] bg-[var(--rk-bg-0)]">
            <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => handleSelectSection('All')}
                className={`min-h-[44px] px-3 rounded-rk-sm rk-caption font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeSection === 'All' ? 'rk-btn-primary' : 'rk-btn-secondary'
                }`}
              >
                <span>All</span>
                <span className="font-mono-num text-[var(--rk-type-xs)] opacity-85">{attemptedCount}/{questions.length}</span>
              </button>
              {subjectSections.map((sec) => {
                const secDone = sec.indices.filter((idx) => answers[questions[idx].id] !== undefined).length;
                const isActiveSec = activeSection === sec.name;
                const isCurrentHere = activeSection === 'All' && currentSubject === sec.name;
                return (
                  <button
                    key={sec.name}
                    type="button"
                    onClick={() => handleSelectSection(sec.name)}
                    className={`min-h-[44px] px-3 rounded-rk-sm rk-caption font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isActiveSec
                        ? 'rk-btn-primary'
                        : isCurrentHere
                          ? 'pill-ice'
                          : 'rk-btn-secondary'
                    }`}
                  >
                    <span className={lang === 'hi' ? 'font-hi' : ''}>{localizeSubject(sec.name, lang)}</span>
                    <span className="font-mono-num text-[var(--rk-type-xs)] opacity-85">{secDone}/{sec.indices.length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Multi-Segment CBT Telemetry Micro-Ribbon (Answered · Marked · Remaining) */}
        <div className="w-full h-[3px] bg-[var(--rk-border)] flex overflow-hidden">
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.ans / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-success)'
            }}
          />
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.mrk / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-accent)'
            }}
          />
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.notAns / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-danger)'
            }}
          />
        </div>
      </header>

      {/* MAIN CBT STAGE (Touch-Swipe Enabled on Mobile) */}
      <main data-scroll-container="active" className="rv-cbt-main flex-1 min-h-0 overflow-y-auto max-w-6xl w-full mx-auto px-3 sm:px-4 pt-4 pb-28 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className="lg:col-span-8 space-y-4 min-w-0"
          onTouchStart={handleCardTouchStart}
          onTouchEnd={handleCardTouchEnd}
        >
          <m.div
            key={currentIndex}
            initial={{ opacity: 0, x: slideDir * 22 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={`rv-question-card rk-surface p-4 sm:p-6 space-y-4 min-w-0 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}
          >
            {/* Question Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rk-border)]">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono-num rk-caption font-bold px-2.5 py-1 rounded-rk-sm bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border border-[var(--rk-border-strong)]">
                  Q {currentIndex + 1} / {questions.length}
                </span>
                <span className={`rk-pill-accent rk-caption font-bold px-2.5 py-1 rounded-rk-sm ${lang === 'hi' ? 'font-hi' : ''}`}>
                  {localizeSubject(currentSubject, lang)}
                </span>
                <span className="pill-mint font-mono-num rk-caption font-bold px-2 py-1 rounded-rk-sm">+{marksPositive}</span>
                <span className={`${marksNegative > 0 ? 'pill-coral' : 'rk-pill-neutral'} font-mono-num rk-caption font-bold px-2 py-1 rounded-rk-sm`}>
                  {marksNegative > 0 ? `-${marksNegative}` : '0'}
                </span>
                <QuestionTimePill
                  key={currentQ.id}
                  baseSec={questionTimes[currentQ.id] || 0}
                  enteredAtRef={qEnteredAtRef}
                  paused={Boolean(showStartBrief || showSubmitModal || showExitModal)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-full sm:flex-nowrap sm:justify-start sm:shrink-0">
                <button
                  type="button"
                  onClick={() => { playTick(); setFontScale((s) => (s === 0.92 ? 1 : s === 1 ? 1.14 : 0.92)); }}
                  aria-label="Cycle question font size"
                  className="rk-btn-secondary min-h-[44px] min-w-[44px] px-2 rounded-rk-sm font-mono-num rk-caption font-bold"
                >
                  {fontScale > 1 ? 'A+' : fontScale < 1 ? 'A-' : 'A'}
                </button>
                <button
                  type="button"
                  onClick={() => { playTick(); onToggleTheme(); }}
                  aria-label="Toggle Light or Dark Theme"
                  className="rk-btn-secondary min-h-[44px] min-w-[44px] rounded-rk-sm flex items-center justify-center"
                >
                  {isDark ? <Sun size={14} /> : <Moon size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    isSavedMistake ? playSoftTap() : playChime();
                    onToggleMistake(test.id, test.exam_id, currentSubject, currentQ);
                    showToast(isSavedMistake ? 'Bookmark removed' : 'Bookmarked — saved to Mistake Vault', 'info');
                  }}
                  aria-label={isSavedMistake ? 'Remove bookmark' : 'Bookmark this question'}
                  className={`min-h-[44px] px-2.5 rounded-rk-sm rk-caption font-bold flex items-center gap-1 ${isSavedMistake ? 'pill-coral' : 'rk-btn-secondary'}`}
                >
                  <Bookmark size={13} />
                  <span>{isSavedMistake ? 'Bookmarked' : 'Bookmark'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playTick(); setShowReport(true); }}
                  aria-label="Report a typo or error in this question"
                  className="rk-btn-secondary min-h-[44px] min-w-[44px] px-2.5 rounded-rk-sm rk-caption font-bold flex items-center gap-1.5"
                >
                  <Flag size={13} />
                  <span className="hidden min-[400px]:inline">Report</span>
                </button>
              </div>
            </div>

            {currentQ.pyq_tag && (
              <p className="rk-caption font-mono-num font-semibold text-[var(--rk-muted)]">{currentQ.pyq_tag}</p>
            )}

            {/* Question Stem — KaTeX Overflow Safe */}
            <div
              className="font-semibold text-[var(--rk-ink)] space-y-3 whitespace-pre-line min-w-0 max-w-full overflow-x-auto"
              style={{ fontSize: `${15 * fontScale}px`, lineHeight: lang === 'hi' ? 1.72 : 1.56 }}
            >
              <RichMathText text={currentQ.question[lang] || currentQ.question.en} />
              <QuestionFigure src={currentQ.image_url} />
            </div>

            {/* Options — Large Min 52px Tap Targets, KaTeX Overflow Safe */}
            <div className="space-y-2.5 pt-1" role="radiogroup" aria-label="Answer options">
              {(currentQ.options[lang] || currentQ.options.en).map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === currentQ.correct_index;
                let stateClass = 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)] hover:bg-[var(--rk-surface-3)]';
                if (isPracticeAnswered) {
                  if (isCorrect) stateClass = 'pill-mint border-[var(--rk-success)] rk-reveal-pulse';
                  else if (isSelected && !isCorrect) stateClass = 'pill-coral border-[var(--rk-danger)] rk-reveal-nudge';
                } else if (isSelected) {
                  stateClass = 'bg-[var(--rk-action-soft)] border-[var(--rk-action)] text-[var(--rk-ink)]';
                }
                return (
                  <m.button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    whileTap={{ scale: 0.985 }}
                    transition={RK_SPRINGS.tap}
                    onClick={() => handleToggleOption(idx)}
                    className={`rk-gpu-tap w-full min-h-[54px] px-3.5 py-3 rounded-rk-sm border text-left flex items-center gap-3 transition-colors ${stateClass}`}
                    style={{ fontSize: `${14.5 * fontScale}px`, lineHeight: lang === 'hi' ? 1.68 : 1.5 }}
                  >
                    <span
                      className={`w-8 h-8 rounded-rk-sm font-mono-num rk-caption font-bold flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[var(--rk-action)] text-[var(--rk-action-text)] border-[var(--rk-action)]'
                          : 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border-[var(--rk-border-strong)]'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="rk-option-math font-medium flex-1 min-w-0">
                      <RichMathText text={opt} />
                    </span>
                    {isPracticeAnswered && isCorrect && <CheckCircle2 size={18} className="text-[var(--rk-success)] shrink-0" />}
                    {isPracticeAnswered && isSelected && !isCorrect && <XCircle size={18} className="text-[var(--rk-danger)] shrink-0" />}
                  </m.button>
                );
              })}
            </div>

            {/* Subtle Desktop Keyboard Pro Keycaps */}
            <div className="hidden lg:flex items-center justify-between gap-2 pt-3 border-t border-[var(--rk-border)] text-[var(--rk-type-xs)] text-[var(--rk-muted)]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[var(--rk-type-xs)]">1–4</kbd> Select Option</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[var(--rk-type-xs)]">N / P</kbd> Next / Prev</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[var(--rk-type-xs)]">M</kbd> Mark Review</span>
              </div>
              <span className="font-mono-num font-bold">{attemptedCount}/{questions.length} Answered</span>
            </div>
          </m.div>

          {/* Instant Solution Cards (Practice Mode) */}
          {isPracticeAnswered && (
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
              className={`space-y-3 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}
            >
              <div className="pill-mint rounded-rk-md p-4 space-y-1">
                <div className="flex items-center gap-1.5 rk-caption font-bold">
                  <Lightbulb size={14} />
                  <span>{lang === 'hi' ? 'ट्रिक और सीधा उत्तर' : 'Quick Trick & Answer'}</span>
                </div>
                <p className="rk-body font-semibold min-w-0 overflow-x-auto">
                  <RichMathText text={getBilingualText(currentQ.solution.short_trick, lang)} />
                </p>
              </div>
              <div className="rk-sol-blue rounded-rk-md p-4 space-y-1">
                <p className="rk-caption font-bold">
                  {lang === 'hi' ? 'विस्तृत हल' : 'Step-by-Step Solution'}
                </p>
                <p className="rk-body min-w-0 overflow-x-auto whitespace-pre-line">
                  <RichMathText text={getBilingualText(currentQ.solution.detailed, lang)} />
                </p>
              </div>
              <div className="pill-coral rounded-rk-md p-4 space-y-1">
                <div className="flex items-center gap-1.5 rk-caption font-bold">
                  <AlertTriangle size={14} />
                  <span>{lang === 'hi' ? 'सामान्य परीक्षा जाल' : 'Common Exam Trap'}</span>
                </div>
                <p className="rk-body font-semibold min-w-0 overflow-x-auto">
                  <RichMathText text={getBilingualText(currentQ.solution.exam_trap, lang)} />
                </p>
              </div>
            </m.div>
          )}
        </div>

        {/* Desktop Sticky CBT Question Palette (120-Question Ready) */}
        <aside className="hidden lg:block lg:col-span-4">
          <QuestionPalette
            questions={questions}
            visibleIndices={visibleIndices}
            currentIndex={currentIndex}
            answers={answers}
            marked={marked}
            getPaletteStyle={getPaletteStyle}
            onSelect={setCurrentIndex}
            activeSection={activeSection}
            paletteCounts={paletteCounts}
            marksPositive={marksPositive}
            marksNegative={marksNegative}
          />
        </aside>
      </main>

      {/* THUMB-REACHABLE CBT BOTTOM BAR (ALL TARGETS >= 48px) */}
      <footer
        className="rv-cbt-footer fixed bottom-0 inset-x-0 z-30 rk-glass-dock border-t border-[var(--rk-border-strong)]"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 pt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setAnswers((prev) => { const next = { ...prev }; delete next[currentQ.id]; return next; });
              }}
              className="rk-btn-secondary min-h-[48px] px-2.5 sm:px-4 rounded-rk-sm rk-caption font-bold"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                setMarked((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
              }}
              aria-pressed={Boolean(marked[currentQ.id])}
              className={`min-h-[48px] px-2.5 sm:px-4 rounded-rk-sm rk-caption font-bold flex items-center gap-1 sm:gap-1.5 border ${
                marked[currentQ.id]
                  ? 'bg-[var(--rk-action-soft)] border-[var(--rk-action)] text-[var(--rk-action-ink)]'
                  : 'rk-btn-secondary'
              }`}
            >
              <Flag size={15} />
              <span>{marked[currentQ.id] ? 'Marked' : 'Mark'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0 sm:flex-none justify-end">
            <button
              type="button"
              disabled={posInVisible <= 0}
              onClick={handleGoPrev}
              aria-label="Previous question"
              className="rk-btn-secondary min-h-[48px] min-w-[48px] px-3 rounded-rk-sm rk-caption font-bold disabled:opacity-40 flex items-center justify-center"
            >
              <ChevronLeft size={18} />
              <span className="hidden sm:inline ml-0.5">Prev</span>
            </button>

            {!isLastOverall ? (
              <button
                type="button"
                onClick={handleGoNext}
                className="rk-btn-primary min-h-[48px] min-w-0 overflow-hidden px-3 sm:px-6 text-xs sm:text-[15px] sm:leading-[1.56] font-bold flex-1 sm:flex-none flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <span className="truncate">{posInVisible >= visibleIndices.length - 1 && nextSectionObj ? 'Next Section' : 'Save & Next'}</span>
                <ChevronRight size={16} className="hidden sm:block shrink-0" />
              </button>
            ) : mode === 'timed' || mode === 'practice' || serverBacked ? (
              <button
                type="button"
                onClick={requestSubmit}
                className="rk-btn-primary min-h-[48px] min-w-0 px-3 sm:px-5 text-xs sm:text-[15px] sm:leading-[1.56] font-bold flex-1 sm:flex-none"
              >
                {mode === 'timed' ? 'Finish Test' : 'Finish Practice'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onExit}
                className="rk-btn-primary min-h-[48px] min-w-0 px-3 sm:px-5 text-xs sm:text-[15px] sm:leading-[1.56] font-bold flex-1 sm:flex-none"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* QUESTION REPORT (typo / error flag → question_reports, §8.7 draft) */}
      <AnimatePresence>
        {showReport && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <button
              type="button"
              aria-label="Close report dialog"
              onClick={() => { playTick(); setShowReport(false); }}
              className="absolute inset-0 w-full h-full cursor-default"
            />
            <m.div
              role="dialog"
              aria-modal="true"
              aria-label="Report question"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={RK_SPRINGS.layout}
              className="relative rk-surface w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain p-5 space-y-3.5"
              tabIndex={0}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>Report this question</h2>
                  <p className="rk-caption mt-0.5" style={{ color: 'var(--rk-muted)' }}>Typo, wrong option or wrong answer key? Tell us — it goes straight to the review queue.</p>
                </div>
                <button type="button" onClick={() => { playTick(); setShowReport(false); }} aria-label="Close" className="rk-btn-secondary min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0">
                  <X size={16} />
                </button>
              </div>
              <label htmlFor="rv-report-note" className="rk-caption font-bold block" style={{ color: 'var(--rk-muted)' }}>What is wrong? (optional)</label>
              <textarea
                id="rv-report-note"
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="e.g. Option B text is cut off in Hindi"
                className="rk-inset w-full min-h-[44px] rounded-rk-sm px-3.5 py-3 text-sm font-medium outline-none resize-none"
                style={{ color: 'var(--rk-ink)' }}
              />
              <div className="flex gap-2.5">
                <button type="button" onClick={() => { playTick(); setShowReport(false); }} className="rk-btn-secondary rk-press rk-focus-ring flex-1 min-h-[48px] rounded-full rk-caption font-bold">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={() => { void handleSubmitReport(); }}
                  className="rk-btn-primary rk-press rk-focus-ring flex-1 min-h-[48px] rounded-full rk-caption font-bold disabled:opacity-50"
                >
                  {reportBusy ? 'Sending…' : 'Send report'}
                </button>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Cinematic Pre-Test Exam Hall Admit Launchpad */}
      <AnimatePresence>
      {showStartBrief && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <m.div
            initial={{ opacity: 0, scale: 0.93, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={RK_SPRINGS.layout}
            className="rv-cbt-brief w-full max-w-md max-h-[90dvh] rounded-rk-lg overflow-x-hidden overflow-y-auto overscroll-contain border"
            tabIndex={0}
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)'
            }}
          >
            {/* Dark Obsidian Top Admit Banner */}
            <div
              className="relative p-5 sm:p-6 border-b overflow-hidden"
              style={{
                backgroundColor: 'var(--rk-brief-head-bg, #05070D)',
                borderColor: 'var(--rk-brief-head-border, rgba(230,190,115,0.22))'
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'var(--rk-brief-head-glow, radial-gradient(320px 180px at 88% 15%, rgba(230,190,115,0.18), rgba(37,87,245,0.12) 55%, transparent 80%))'
                }}
              />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <span className="rv-cbt-brief-chip inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase">
                    <Sparkles size={10} />
                    <span>{mode === 'timed' ? 'CBT Exam Hall Launchpad' : 'Guided Practice Brief'}</span>
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[color:var(--rk-brief-title,#FFFFFF)] leading-snug">
                    {test.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onExit}
                  aria-label="Close brief"
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* 4 Sculpted Marking & Duration Telemetry Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="pill-mint rounded-rk-md p-3.5">
                  <p className="rk-micro uppercase opacity-80">Correct Answer</p>
                  <p className="font-mono-num text-2xl font-extrabold mt-0.5">+{marksPositive}</p>
                </div>
                <div className={`${marksNegative > 0 ? 'pill-coral' : 'rk-pill-neutral'} rounded-rk-md p-3.5`}>
                  <p className="rk-micro uppercase opacity-80">Negative Marking</p>
                  <p className="font-mono-num text-2xl font-extrabold mt-0.5">
                    {marksNegative > 0 ? `-${marksNegative}` : '0'}
                  </p>
                </div>
                <div className="rk-surface-sunken p-3.5">
                  <p className="rk-micro uppercase text-[var(--rk-muted)]">Paper Blueprint</p>
                  <p className="font-mono-num text-sm font-extrabold text-[var(--rk-ink)] mt-1">{formatCount(questions.length, 'question', 'questions')} · {maxPossibleMarks}M</p>
                </div>
                <div className="rk-surface-sunken p-3.5">
                  <p className="rk-micro uppercase text-[var(--rk-muted)]">Duration</p>
                  <p className="font-mono-num text-sm font-extrabold text-[var(--rk-ink)] mt-1">{mode === 'timed' ? `${testDurationMinutes(test)} mins` : 'Untimed'}</p>
                </div>
              </div>

              {hasMultipleSections && (
                <div className="space-y-2">
                  <p className="rk-micro uppercase text-[var(--rk-muted)]">Sections Included</p>
                  <div className="flex flex-wrap gap-1.5">
                    {subjectSections.map((sec) => (
                      <span key={sec.name} className="rk-pill-accent px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-bold">
                        {sec.name} <span className="font-mono-num opacity-80">({sec.indices.length})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {ENGLISH_ONLY_PAPER_NOTE[test.exam_id] ? (
                <p role="note" className="rounded-rk-sm px-3.5 py-2.5 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-[var(--rk-type-xs)] font-semibold text-[var(--rk-ink)] leading-relaxed">
                  ⚠️ {ENGLISH_ONLY_PAPER_NOTE[test.exam_id]}
                </p>
              ) : null}

              <div className="rounded-rk-sm px-3.5 py-2.5 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] flex flex-wrap items-center justify-between gap-2 text-[var(--rk-type-xs)] text-[var(--rk-muted)]">
                <span>
                  Question language: <strong className="text-[var(--rk-ink)]">{lang === 'hi' ? 'हिंदी (Hindi)' : 'English'}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => { playTick(); setLang((l) => (l === 'hi' ? 'en' : 'hi')); }}
                  className="rk-pill-gold min-h-[44px] px-3 py-2 rounded-full text-xs font-extrabold inline-flex items-center"
                >
                  Switch to {lang === 'hi' ? 'English' : 'हिंदी'}
                </button>
              </div>

              <div className="rounded-rk-sm px-3.5 py-2.5 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-[var(--rk-type-xs)] text-[var(--rk-muted)] leading-relaxed">
                Tap a selected option again to clear it. Desktop pro keys: <span className="font-mono-num font-bold text-[var(--rk-ink)]">1–4</span> options · <span className="font-mono-num font-bold text-[var(--rk-ink)]">N/P</span> navigate · <span className="font-mono-num font-bold text-[var(--rk-ink)]">M</span> mark.
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button type="button" onClick={onExit} className="rk-btn-secondary min-h-[48px] px-4 text-xs font-bold">Cancel</button>
                <m.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => { playChime(); handleBeginTest(); }}
                  className="rk-btn-primary min-h-[48px] px-6 text-sm font-bold flex items-center gap-2"
                >
                  <Play size={14} fill="currentColor" />
                  <span>{mode === 'timed' ? 'Enter Exam Hall →' : 'Start Practice →'}</span>
                </m.button>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
      </AnimatePresence>

      {/* Mobile 120-Question CBT Palette Drawer (Spring Animated) */}
      <AnimatePresence>
      {showPaletteMobile && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
          onClick={() => setShowPaletteMobile(false)}
        >
          <m.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.85 }}
            className="bg-[var(--rk-surface-1)] border-l border-[var(--rk-border-strong)] w-[320px] max-w-[90vw] h-full p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 space-y-3 pb-3 border-b border-[var(--rk-border)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[17px] font-bold">Question Palette</h3>
                  <p className="font-mono-num rk-caption text-[var(--rk-muted)]">
                    +{marksPositive} / {marksNegative > 0 ? `-${marksNegative}` : '0'} · {formatCount(questions.length, 'question', 'questions')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaletteMobile(false)}
                  aria-label="Close Question Palette"
                  className="w-11 h-11 rounded-rk-sm rk-btn-secondary flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              {hasMultipleSections && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => handleSelectSection('All')}
                    className={`min-h-[44px] px-3 rounded-rk-sm rk-caption font-bold whitespace-nowrap shrink-0 ${activeSection === 'All' ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                  >
                    All ({questions.length})
                  </button>
                  {subjectSections.map((sec) => (
                    <button
                      key={sec.name}
                      type="button"
                      onClick={() => handleSelectSection(sec.name)}
                      className={`min-h-[44px] px-3 rounded-rk-sm rk-caption font-bold whitespace-nowrap shrink-0 ${activeSection === sec.name ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                    >
                      {sec.name} ({sec.indices.length})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Scrollable 5-column 120-Q Grid */}
            <div className="flex-1 overflow-y-auto min-h-0 py-3 pr-1">
              <div className="grid grid-cols-5 gap-2">
                {visibleIndices.map((qIdx) => {
                  const q = questions[qIdx];
                  const isAnsAndMrk = Boolean(marked[q.id]) && answers[q.id] !== undefined;
                  return (
                    <button
                      key={q.id}
                      ref={(el) => { mobilePaletteBtnRefs.current[qIdx] = el; }}
                      type="button"
                      onClick={() => {
                        playTick();
                        setSlideDir(qIdx >= currentIndex ? 1 : -1);
                        setCurrentIndex(qIdx);
                        setShowPaletteMobile(false);
                      }}
                      aria-label={`Jump to question ${qIdx + 1}`}
                      className={`rk-palette-cell relative min-h-[44px] rounded-rk-sm border font-mono-num rk-caption font-bold flex items-center justify-center ${getPaletteStyle(q)}`}
                    >
                      <span>{qIdx + 1}</span>
                      {isAnsAndMrk && (
                        <span className="w-2 h-2 rounded-full bg-[var(--rk-success)] ring-1 ring-white absolute top-1 right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Official CBT States Legend */}
            <div className="grid grid-cols-2 gap-2 rk-caption font-semibold pt-3 border-t border-[var(--rk-border)] shrink-0">
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-rk-xs bg-[var(--rk-success)]" /> Answered ({paletteCounts.ans})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-rk-xs bg-[var(--rk-danger)]" /> Not Answered ({paletteCounts.notAns})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-rk-xs bg-[var(--rk-action)]" /> Marked ({paletteCounts.mrk})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-rk-xs bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)]" /> Not Visited ({paletteCounts.notVis})</div>
            </div>
          </m.div>
        </m.div>
      )}
      </AnimatePresence>

      {/* Enhanced Visual Pre-Submit Summary Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="modal-pop rk-glass-modal w-full max-w-md p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="rk-micro uppercase text-[var(--rk-muted)]">Pre-Submit Check</p>
                <h3 className="font-display text-xl font-extrabold text-[var(--rk-ink)] mt-0.5">Ready to Submit Test?</h3>
              </div>
              <span className="rk-pill-gold px-2.5 py-1 rounded-full font-mono-num text-xs font-extrabold">
                {Math.round((attemptedCount / Math.max(1, questions.length)) * 100)}% Filled
              </span>
            </div>

            {/* Proportional Breakdown Bar */}
            <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[var(--rk-surface-2)]">
              <div style={{ width: `${Math.round((attemptedCount / Math.max(1, questions.length)) * 100)}%`, backgroundColor: 'var(--rk-success)' }} />
              <div style={{ width: `${Math.round((markedCount / Math.max(1, questions.length)) * 100)}%`, backgroundColor: 'var(--rk-accent)' }} />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="pill-mint rounded-rk-sm p-3">
                <p className="font-mono-num text-2xl font-extrabold">{attemptedCount}</p>
                <p className="rk-caption font-semibold">Answered</p>
              </div>
              <div className="pill-coral rounded-rk-sm p-3">
                <p className="font-mono-num text-2xl font-extrabold">{unattemptedCount}</p>
                <p className="rk-caption font-semibold">Skipped</p>
              </div>
              <div className="rk-pill-accent rounded-rk-sm p-3">
                <p className="font-mono-num text-2xl font-extrabold">{markedCount}</p>
                <p className="rk-caption font-semibold">Marked</p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={() => setShowSubmitModal(false)} className="rk-btn-secondary min-h-[46px] px-4 rk-caption font-bold">Resume Paper</button>
              <button type="button" onClick={() => { playSuccess(); void finalizeSubmit(true); }} className="rk-btn-primary min-h-[46px] px-5 rk-body font-bold">Submit &amp; Score</button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal — progress is intentionally retained for both CBT modes */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="leave-test-title">
          <div className="modal-pop rk-glass-modal w-full max-w-sm p-6 space-y-4">
            <div>
              <p className="rk-micro uppercase text-[var(--rk-muted)]">{mode === 'timed' ? 'Timed CBT' : 'Practice CBT'}</p>
              <h3 id="leave-test-title" className="rk-display-sm mt-1">Leave test?</h3>
            </div>
            <p className="rk-body text-[var(--rk-muted)]">Your progress is auto-saved</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowExitModal(false)} className="rk-btn-secondary min-h-[48px] px-4 rk-caption font-bold">Continue Test</button>
              <button
                type="button"
                onClick={async () => {
                  const snapshot = persistActiveSnapshotNow();
                  if (!snapshot) {
                    showToast?.('Could not save this paper. Stay here and try again.', 'error');
                    return;
                  }
                  const saved = await activeSaveRef.current;
                  if (!saved || !persistenceAllowed()) {
                    showToast?.('Could not save this paper. Your progress was not cleared.', 'error');
                    return;
                  }
                  setShowExitModal(false);
                  onSaveExit?.(snapshot);
                  if (!onSaveExit) onExit(snapshot);
                }}
                className="rk-btn-primary min-h-[48px] px-5 rk-body font-bold"
              >
                Save &amp; Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
