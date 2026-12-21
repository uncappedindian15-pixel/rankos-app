/**
 * RankVolt — Exam workspace (Phase 1 extraction from the App.jsx monolith).
 * Chapters (20-Q ladder) | PYQ Vault | Full Mocks | Short Notes inside one exam.
 * Phase 2 splits this further into BlockList / PyqVault / MockList / NotesViewer.
 */
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { ArrowRight, BarChart3, Bell, BookOpen, Bookmark, BookmarkCheck, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Cpu, Brain, Activity, Folder, FolderOpen, Lightbulb, Lock, Play, Search, Target, Upload } from 'lucide-react';
import { CHAPTER_SET_LADDER, EXAM_CHAPTER_REGISTRY, matchItemToChapter, normalizeChapterKey, extractChapterSetNumber } from '../../core/syllabi.js';
import { isSubjectWisePyq, compareSubjectWisePyqs, compareFullPyqs, formatCleanTestTitle, getTestAttemptSummary, getMockType, CANONICAL_PYQ_SUBJECT_ORDER } from '../../core/examHelpers.js';
import { getEffectiveMarking, getTestQuestionCount } from '../../core/marking.js';
import { AnimatedProgressRing, SculptedEmptyState, CatalogEmptyState } from '../../design-system/primitives.jsx';
import { RichMathText, getBilingualText } from '../../shared/content.jsx';
import { formatCount } from '../../shared/testUtils.js';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';
import { safeLower } from '../../shared/sessionSafety.js';

const RK_SPRINGS = {
  tap: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

export function ExamDetailScreen({
  exam,
  tests,
  notes,
  attempts,
  catalogEmpty = false,
  isOwner = false,
  onOpenOwnerStudio,
  bookmarkedNotes,
  onToggleBookmark,
  innerTab,
  setInnerTab,
  initialFolder = null,
  activeNoteId,
  setActiveNoteId,
  isDark,
  onBack,
  onStartTest,
  onViewAttempt,
  onNoteReadComplete,
  onNotify,
  registerBackHandler,
  onBackDepthChange
}) {
  // Drill-down folder navigation states (null = root!)
  const [pyqFolder, setPyqFolder] = useState(innerTab === 'pyq' ? initialFolder : null); // null | 'full' | 'subject'
  const [pyqSubject, setPyqSubject] = useState(null);
  const [pyqYear, setPyqYear] = useState('All');

  const [mockSegment, setMockSegment] = useState(innerTab === 'mock' ? (initialFolder === 'full' ? 'full' : 'chapter') : null); // top-level Practice segment
  const effectiveMockSegment = mockSegment || 'chapter';
  const [mockSubject, setMockSubject] = useState(null);
  const [mockChapterSlug, setMockChapterSlug] = useState(null);
  const [chapterPriorityFilter, setChapterPriorityFilter] = useState('All'); // 'All' | 'High' | 'Medium' | 'Low'
  const [chapterSearch, setChapterSearch] = useState('');

  const [noteSubject, setNoteSubject] = useState(null);
  const [notePriorityFilter, setNotePriorityFilter] = useState('All');
  const [noteSearch, setNoteSearch] = useState('');
  const [hideTricks, setHideTricks] = useState(false);
  const [noteFontScale, setNoteFontScale] = useState(1);
  const [noteScrollPct, setNoteScrollPct] = useState(0);

  const chapterRegistry = useMemo(
    () => (exam ? EXAM_CHAPTER_REGISTRY[exam.id] || null : null),
    [exam]
  );

  useEffect(() => {
    if (!activeNoteId) {
      setNoteScrollPct(0);
      return undefined;
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setNoteScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeNoteId]);

  // Report internal sub-depth to App so every tap pushes a real hash history entry
  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    let depth = 0;
    if (activeNoteId) {
      depth = (noteSubject ? 1 : 0) + 1;
    } else if (innerTab === 'pyq') {
      depth = (pyqFolder ? 1 : 0) + (pyqSubject ? 1 : 0);
    } else if (innerTab === 'mock') {
      // Chapters and Full Mocks are top-level segments, not a parent folder in the back stack.
      depth = (mockSubject ? 1 : 0) + (mockChapterSlug ? 1 : 0);
    } else if (innerTab === 'notes') {
      depth = noteSubject ? 1 : 0;
    }
    onBackDepthChange(depth);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, activeNoteId, innerTab, pyqFolder, pyqSubject, mockSegment, mockSubject, mockChapterSlug, noteSubject]);

  // Handle phone hardware Back step-by-step inside ExamDetailScreen
  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (activeNoteId) {
        setActiveNoteId(null);
        return true;
      }
      if (innerTab === 'pyq') {
        if (pyqSubject) {
          setPyqSubject(null);
          return true;
        }
        if (pyqFolder) {
          setPyqFolder(null);
          setPyqYear('All');
          return true;
        }
      }
      if (innerTab === 'mock') {
        if (mockChapterSlug) {
          setMockChapterSlug(null);
          return true;
        }
        if (mockSubject) {
          setMockSubject(null);
          setChapterPriorityFilter('All');
          setChapterSearch('');
          return true;
        }
        // Chapters and Full Mocks are top-level Practice segments. Their parent is the dock, not a folder screen.
        return false;
      }
      if (innerTab === 'notes') {
        if (noteSubject) {
          setNoteSubject(null);
          setNotePriorityFilter('All');
          setNoteSearch('');
          return true;
        }
      }
      return false;
    });
  }, [registerBackHandler, activeNoteId, setActiveNoteId, innerTab, pyqSubject, pyqFolder, mockChapterSlug, mockSubject, mockSegment, noteSubject]);

  // Sync deep-link folder from Home 1-Tap Hub or reset cleanly when exam/tab changes
  useEffect(() => {
    setPyqSubject(null);
    setPyqYear('All');
    setMockSubject(null);
    setMockChapterSlug(null);
    setChapterPriorityFilter('All');
    setChapterSearch('');
    setNoteSubject(null);
    setNotePriorityFilter('All');
    setNoteSearch('');
    if (innerTab === 'pyq') {
      setPyqFolder(initialFolder || null);
      setMockSegment(null);
    } else if (innerTab === 'mock') {
      setMockSegment((current) => (initialFolder === 'full' ? 'full' : current || 'chapter'));
      setPyqFolder(null);
    } else {
      setPyqFolder(null);
      setMockSegment(null);
    }
  }, [exam?.id, innerTab, initialFolder]);

  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null;

  // STRICT SEPARATION: Mock Tests NEVER show PYQs!
  const attemptedTestIds = useMemo(
    () => new Set(attempts.map((attempt) => attempt.testId).filter(Boolean)),
    [attempts]
  );
  const mockOnlyTests = useMemo(() => tests.filter((test) => test.category === 'Mock'), [tests]);
  const fullMocks = useMemo(
    () => mockOnlyTests.filter((test) => getMockType(test) === 'full'),
    [mockOnlyTests]
  );
  const chapterMocks = useMemo(
    () => mockOnlyTests
      .filter((test) => getMockType(test) === 'chapter')
      .sort((a, b) => {
        const sDiff = extractChapterSetNumber(a) - extractChapterSetNumber(b);
        return sDiff !== 0 ? sDiff : compareSubjectWisePyqs(a, b);
      }),
    [mockOnlyTests]
  );

  // PYQ Folders: Full Official Shifts vs Subject-wise PYQ Sets
  const pyqTests = useMemo(() => tests.filter((test) => test.category === 'PYQ'), [tests]);
  const fullPyqTests = useMemo(() => pyqTests.filter((test) => !isSubjectWisePyq(test)).sort(compareFullPyqs), [pyqTests]);
  const subjectWisePyqTests = useMemo(() => pyqTests.filter((test) => isSubjectWisePyq(test)).sort(compareSubjectWisePyqs), [pyqTests]);

  const countAttemptedIn = useCallback(
    (list) => list.filter((test) => attemptedTestIds.has(test.id)).length,
    [attemptedTestIds]
  );

  const buildSubjectGroups = useCallback((list) => {
    const map = {};
    list.forEach((test) => {
      const subject = test.subject || 'General';
      if (!map[subject]) map[subject] = [];
      map[subject].push(test);
    });
    return Object.keys(map)
      .sort((a, b) => {
        const ia = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((x) => x.toLowerCase() === safeLower(a));
        const ib = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((x) => x.toLowerCase() === safeLower(b));
        const ra = ia === -1 ? 999 : ia;
        const rb = ib === -1 ? 999 : ib;
        return ra !== rb ? ra - rb : a.localeCompare(b);
      })
      .map((subject) => ({
        subject,
        items: map[subject],
        doneCount: countAttemptedIn(map[subject])
      }));
  }, [countAttemptedIn]);

  const pyqSubjectGroups = useMemo(() => buildSubjectGroups(subjectWisePyqTests), [buildSubjectGroups, subjectWisePyqTests]);
  const dynamicMockSubjectGroups = useMemo(() => buildSubjectGroups(chapterMocks), [buildSubjectGroups, chapterMocks]);

  const fullPyqYears = useMemo(
    () => ['All', ...Array.from(new Set(fullPyqTests.map((test) => String(test.year)))).sort((a, b) => Number(b) - Number(a))],
    [fullPyqTests]
  );
  const filteredFullPyqs = useMemo(
    () => fullPyqTests.filter((test) => (pyqYear === 'All' ? true : String(test.year) === pyqYear)),
    [fullPyqTests, pyqYear]
  );
  const activePyqSubjectItems = useMemo(
    () => pyqSubject ? (pyqSubjectGroups.find((group) => group.subject === pyqSubject)?.items || []) : [],
    [pyqSubject, pyqSubjectGroups]
  );
  const activeDynamicMockItems = useMemo(
    () => mockSubject ? (dynamicMockSubjectGroups.find((group) => group.subject === mockSubject)?.items || []) : [],
    [mockSubject, dynamicMockSubjectGroups]
  );

  if (!exam) {
    return (
      <SculptedEmptyState
        icon={Target}
        kicker="PRACTICE"
        title="Choose an exam to start practicing"
        description="The current exam context is unavailable, but your progress is safe. Return Home to choose another target exam."
        actionLabel="Back to Home"
        onAction={() => { playTick(); onBack?.(); }}
      />
    );
  }

  // Registry helpers for structured exams (e.g., AAI JE ATC 83 chapters)
  const totalRegistryChapters = chapterRegistry
    ? chapterRegistry.subjects.reduce((acc, s) => acc + s.chapters.length, 0)
    : 0;

  const getTestsForChapter = (subjectName, chObj) =>
    chapterMocks
      .filter((t) => matchItemToChapter(t, chObj, subjectName))
      .sort((a, b) => extractChapterSetNumber(a) - extractChapterSetNumber(b));

  const getNoteForChapter = (subjectName, chObj) =>
    notes.find((n) => matchItemToChapter(n, chObj, subjectName)) || null;

  const getSubjectAccent = (subj) => {
    const low = String(subj || '').toLowerCase();
    if (low.includes('phys')) return { pill: 'pill-ice', bar: 'from-sky-400 to-blue-600', iconBg: 'pill-ice' };
    if (low.includes('math')) return { pill: 'pill-violet', bar: 'from-violet-400 to-indigo-600', iconBg: 'pill-violet' };
    if (low.includes('eng')) return { pill: 'pill-mint', bar: 'from-emerald-400 to-teal-600', iconBg: 'pill-mint' };
    if (low.includes('reason')) return { pill: 'rk-pill-gold', bar: 'from-[#B88830] to-[#E6BE73]', iconBg: 'rk-pill-gold' };
    if (low.includes('quant')) return { pill: 'pill-coral', bar: 'from-rose-400 to-pink-600', iconBg: 'pill-coral' };
    return { pill: 'pill-ice', bar: 'from-cyan-400 to-blue-600', iconBg: 'pill-ice' };
  };

  const getPriorityBadge = (priority) => {
    if (priority === 'High') return { cls: 'pill-coral', label: 'High Weightage' };
    if (priority === 'Medium') return { cls: 'pill-ice', label: 'Medium' };
    return { cls: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-600', label: 'Low' };
  };

  // Cross-link helper: jump from Note Reader straight into that chapter's 5-Set Mocks
  const jumpToChapterMocks = (subjectName, chapterSlug) => {
    setActiveNoteId(null);
    setInnerTab('mock');
    setTimeout(() => {
                  setMockSegment('chapter');
                  setMockSubject(subjectName);
                  setChapterPriorityFilter('All');
      setMockChapterSlug(chapterSlug);
    }, 0);
  };

  // Clean Test Card (3 Radii, Mono Meta, Gold Completion Pill, Violet Primary Action)
  const renderTestCard = (test, showTopicSubtitle = false, ladderMeta = null) => {
    const summary = getTestAttemptSummary(test.id, attempts);
    const mk = getEffectiveMarking(test);
    const cleanTitle = formatCleanTestTitle(test.title, exam.name);
    const showTopic = showTopicSubtitle && test.topic && !safeLower(test.topic).includes(safeLower(cleanTitle));

    return (
      <div
        key={test.id}
        className={`rk-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
          summary.attempted ? 'border-[var(--rk-gold-border)]' : ''
        }`}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {ladderMeta && (
              <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm">
                Set {ladderMeta.num} · {test.set_level || ladderMeta.level}
              </span>
            )}
            {summary.attempted && summary.bestAttempt && (
              <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm inline-flex items-center gap-1 shrink-0">
                <Check size={11} strokeWidth={3} />
                <span>
                  {Number.isFinite(Number(summary.bestAttempt.score)) ? Number(summary.bestAttempt.score) : '—'}
                  /
                  {Number.isFinite(Number(summary.bestAttempt.maxScore)) ? Number(summary.bestAttempt.maxScore) : '—'}
                  {typeof summary.bestPct === 'number' && Number.isFinite(summary.bestPct) ? ` (${summary.bestPct}%)` : ''}
                </span>
              </span>
            )}
          </div>
          <h3 className="rk-body-lg font-bold leading-snug">{cleanTitle}</h3>
          <p className="font-mono-num rk-caption text-[var(--rk-muted)]">
            {formatCount(getTestQuestionCount(test), 'question', 'questions')} · {test.duration_minutes}m · +{mk.positive} / {mk.negative > 0 ? `-${mk.negative}` : '0'}
          </p>
          {showTopic && (
            <p className="rk-caption text-[var(--rk-muted)] break-words">{test.topic}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {summary.attempted ? (
            <>
              <button
                type="button"
                onClick={() => { playTick(); onViewAttempt && onViewAttempt(summary.latestAttempt); }}
                className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5"
              >
                <BarChart3 size={14} className="text-[var(--rk-action-ink)]" />
                <span>Analysis</span>
              </button>
              <button
                type="button"
                onClick={() => { playTick(); onStartTest(test, 'practice'); }}
                className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold"
              >
                Practice
              </button>
              <button
                type="button"
                onClick={() => { playTick(); onStartTest(test, 'timed'); }}
                className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Re-attempt</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { playTick(); onStartTest(test, 'practice'); }} className="rk-btn-secondary min-h-[44px] px-4 rounded-full rk-caption font-bold">
                Practice
              </button>
              <button type="button" onClick={() => { playTick(); onStartTest(test, 'timed'); }} className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold flex items-center gap-1.5">
                <Play size={13} fill="currentColor" />
                <span>Timed Test</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  // ============================================================
  // FULL-SCREEN NOTE READER (WITH KATEX MATH + CROSS-LINK TO 5 SETS!)
  // ============================================================
  if (activeNote) {
    const isBookmarked = bookmarkedNotes.includes(activeNote.id);
    // Find linked chapter in registry (if any) to offer 1-tap Practice 5 Sets button
    let linkedChapter = null;
    if (chapterRegistry) {
      for (const s of chapterRegistry.subjects) {
        const ch = s.chapters.find((c) => matchItemToChapter(activeNote, c, s.name));
        if (ch) {
          linkedChapter = { subjectName: s.name, ch };
          break;
        }
      }
    }
    return (
      <div className="space-y-5 pb-12">
        {/* Sticky Editorial Top Scroll Reading Progress Ribbon */}
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none"
          style={{ backgroundColor: isDark ? 'rgba(230,190,115,0.12)' : 'rgba(11,18,33,0.08)' }}
        >
          <div
            className="h-full transition-[width] duration-150"
            style={{
              width: `${noteScrollPct}%`,
              background: isDark
                ? 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2C6)'
                : 'linear-gradient(90deg, #0B1221, #2557F5, #6AA1FF)'
            }}
          />
        </div>

        {/* Sticky Reader Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => { playTick(); setActiveNoteId(null); }}
            className="rk-btn-secondary min-h-[40px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5"
          >
            <ChevronLeft size={15} />
            <span>{noteSubject ? `${noteSubject} Notes` : 'Short Notes'}</span>
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="hidden sm:inline-flex font-mono-num text-[11px] font-bold px-2.5 py-1.5 rounded-full rk-pill-neutral">
              {noteScrollPct}% Read
            </span>
            <button
              type="button"
              onClick={() => {
                playTick();
                setNoteFontScale((s) => (s === 0.94 ? 1 : s === 1 ? 1.12 : 0.94));
              }}
              aria-label="Cycle reading font size"
              className="rk-btn-secondary min-h-[38px] px-3 rounded-full font-mono-num text-xs font-bold"
            >
              {noteFontScale > 1 ? 'A+' : noteFontScale < 1 ? 'A-' : 'A'}
            </button>
            <button
              type="button"
              onClick={() => { playTick(); setHideTricks((v) => !v); }}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${hideTricks ? 'rk-pill-gold border border-[var(--rk-gold-border)]' : 'rk-btn-secondary'}`}
            >
              {hideTricks ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{hideTricks ? 'Show Tricks' : 'Self-Test'}</span>
            </button>
            <button
              type="button"
              onClick={() => { playChime(); onToggleBookmark(activeNote.id); }}
              className={`w-9 h-9 rounded-full flex items-center justify-center ${isBookmarked ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
              aria-label="Bookmark Note"
            >
              {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            </button>
          </div>
        </div>

        {/* Magazine Editorial Hero Banner */}
        <div
          className="relative rounded-rk-lg overflow-hidden border p-6 sm:p-7 space-y-3"
          style={{
            backgroundColor: isDark ? '#090C14' : '#0B1221',
            borderColor: isDark ? 'rgba(230,190,115,0.28)' : 'rgba(37,87,245,0.30)',
            color: '#FAF8F4',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isDark
                ? 'radial-gradient(420px 240px at 92% 10%, rgba(230,190,115,0.16), transparent 72%)'
                : 'radial-gradient(420px 240px at 92% 10%, rgba(37,87,245,0.26), transparent 72%)'
            }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] bg-white/10 text-[#FAEAAC] border border-white/15">
                {activeNote.subject}
              </span>
              <span className="font-mono-num text-xs font-semibold text-white/70">
                {activeNote.estimated_read_mins}m read · {activeNote.sections.length} concepts
              </span>
            </div>
            {linkedChapter && (
              <button
                type="button"
                onClick={() => { playTick(); jumpToChapterMocks(linkedChapter.subjectName, linkedChapter.ch.slug); }}
                className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[11px] font-extrabold flex items-center gap-1.5 transition-colors border border-white/15"
              >
                <Target size={12} className="text-[#E6BE73]" />
                <span>Practice 5 Sets →</span>
              </button>
            )}
          </div>
          <h1 className="relative z-10 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            {activeNote.chapter}
          </h1>
        </div>

        {/* Concept Editorial Cards */}
        <div className="space-y-4" style={{ fontSize: `${15 * noteFontScale}px` }}>
          {activeNote.sections.map((sec, idx) => (
            <m.article
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.28 }}
              className="rk-surface p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-rk-sm rk-pill-accent shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--rk-ink)]">
                  {sec.heading}
                </h2>
              </div>

              {/* Core Concept & Glassmorphic Formula Vault */}
              <div className="rounded-rk-md p-4 space-y-3 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] border-l-[3px] border-l-[var(--rk-accent)]">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
                  Core Concept &amp; Formulas
                </p>
                <p className="leading-relaxed font-medium text-[var(--rk-ink)]">
                  <RichMathText text={sec.core_concept} />
                </p>
                {sec.formulas && sec.formulas.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {sec.formulas.map((f, fIdx) => (
                      <li
                        key={fIdx}
                        className="font-bold rounded-rk-sm px-3.5 py-2.5 border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] overflow-x-auto"
                      >
                        <RichMathText text={f} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 10-Second Short Trick */}
              <div className="pill-mint rounded-rk-md p-4 border-l-[3px] border-l-[var(--rk-success)]">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5">
                  <Lightbulb size={14} />
                  <span>10-Second Short Trick</span>
                </div>
                {hideTricks ? (
                  <p className="text-xs font-semibold italic opacity-80">
                    Self-Test Recall active — tap &ldquo;Show Tricks&rdquo; above to verify.
                  </p>
                ) : (
                  <p className="font-semibold leading-relaxed">
                    <RichMathText text={sec.short_trick} />
                  </p>
                )}
              </div>

              {/* Common Exam Trap */}
              <div className="pill-coral rounded-rk-md p-4 border-l-[3px] border-l-[var(--rk-danger)]">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5">
                  <AlertTriangle size={14} />
                  <span>Common Exam Trap</span>
                </div>
                <p className="font-semibold leading-relaxed">
                  <RichMathText text={sec.exam_trap} />
                </p>
              </div>
            </m.article>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <m.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSuccess();
              onNoteReadComplete();
              setActiveNoteId(null);
            }}
            className="rk-btn-primary min-h-[48px] px-6 text-sm flex items-center gap-2"
          >
            <CheckCircle2 size={16} />
            <span>Mark Chapter Revised (+20 XP)</span>
          </m.button>
          {linkedChapter && (
            <button
              type="button"
              onClick={() => { playTick(); jumpToChapterMocks(linkedChapter.subjectName, linkedChapter.ch.slug); }}
              className="rk-btn-secondary min-h-[48px] px-5 text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
            >
              <Play size={14} className="text-[var(--rk-accent)]" />
              <span>Practice Chapter Mocks</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Clean, live-first subject hub. The same renderer powers Notes so the
  // Practice and Revise surfaces share one visual language.
  const renderRegistrySubjectGrid = (mode) => {
    const isMockMode = mode === 'mock';
    const subjectCards = chapterRegistry.subjects
      .map((subject) => {
        const subjectTests = chapterMocks.filter((test) => normalizeChapterKey(test.subject) === normalizeChapterKey(subject.name));
        const subjectNotes = subject.chapters.filter((chapter) => Boolean(getNoteForChapter(subject.name, chapter)));
        const liveCount = isMockMode ? subjectTests.length : subjectNotes.length;
        const doneCount = isMockMode
          ? countAttemptedIn(subjectTests)
          : subjectNotes.filter((chapter) => bookmarkedNotes.includes(getNoteForChapter(subject.name, chapter)?.id)).length;
        const totalTarget = isMockMode ? subject.chapters.length * 5 : Math.max(1, subject.chapters.length);
        return {
          subject,
          liveCount,
          doneCount,
          totalTarget,
          isLive: liveCount > 0,
          pct: liveCount > 0 ? Math.min(100, Math.round((doneCount / Math.max(1, totalTarget)) * 100)) : 0
        };
      })
      .sort((a, b) => {
        const subjectOrder = ['Physics', 'Maths', 'English', 'Reasoning', 'Quant', 'GK'];
        const aRank = subjectOrder.indexOf(a.subject.name);
        const bRank = subjectOrder.indexOf(b.subject.name);
        return Number(b.isLive) - Number(a.isLive) || (aRank === -1 ? 99 : aRank) - (bRank === -1 ? 99 : bRank) || a.subject.name.localeCompare(b.subject.name);
      });
    const selectSubject = (subjectName) => {
      if (!subjectName) return;
      playTick();
      if (isMockMode) {
        setMockSubject(subjectName);
        setMockChapterSlug(null);
        setChapterPriorityFilter('All');
        setChapterSearch('');
      } else {
        setNoteSubject(subjectName);
        setNotePriorityFilter('All');
        setNoteSearch('');
      }
    };

    const getSubjectIcon = (name) => {
      const value = String(name || '').toLowerCase();
      if (value.includes('phys') || value.includes('math') || value.includes('quant')) return Cpu;
      if (value.includes('reason')) return Brain;
      if (value.includes('gk') || value.includes('english')) return BookOpen;
      return Activity;
    };

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {subjectCards.map(({ subject, liveCount, doneCount, totalTarget, isLive, pct }) => {
          const accent = getSubjectAccent(subject.name);
          const Icon = getSubjectIcon(subject.name);
          const weightage = String(subject.marks || '').replace(/\s*Marks?/i, 'M');
          return (
            <m.button
              key={subject.name}
              type="button"
              whileTap={{ scale: 0.97 }}
              whileHover={{ y: -2 }}
              transition={RK_SPRINGS.tap}
              onClick={() => selectSubject(subject.name)}
              aria-label={`${subject.name} — ${isLive ? `${liveCount} live` : 'Coming soon'}`}
              className={`rk-crystal-block min-h-[124px] p-3.5 sm:p-4 text-left flex flex-col justify-between gap-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rk-accent)] ${isLive ? '' : 'opacity-65'}`}
            >
              <div className="flex items-center justify-between gap-3 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-9 h-9 rounded-rk-sm flex items-center justify-center shrink-0 ${accent.pill}`}>
                    <Icon size={16} />
                  </span>
                  <span className="font-display text-[15px] sm:text-base font-extrabold text-[var(--rk-ink)] break-words leading-tight">{subject.name}</span>
                </div>
                <span className="rk-pill-neutral text-[10px] font-mono-num font-extrabold px-2 py-1 rounded-full whitespace-nowrap shrink-0">{weightage}</span>
              </div>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                  {isLive && pct > 0 && <div className={`h-full rounded-full bg-gradient-to-r ${accent.bar} transition-[width] duration-300`} style={{ width: `${pct}%` }} />}
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num font-bold text-[var(--rk-muted)]">
                  <span>{formatCount(subject.chapters.length, 'Chapter')}</span>
                  <span>{isLive ? `${liveCount} live` : 'Coming Soon'}</span>
                </div>
                {isLive && <p className="text-[10px] font-mono-num font-bold text-[var(--rk-muted)]">{doneCount}/{totalTarget} complete</p>}
              </div>
            </m.button>
          );
        })}

      </div>
    );
  };

  // Active Registry Subject & Chapter objects
  const activeMockSubjObj = chapterRegistry && mockSubject
    ? chapterRegistry.subjects.find((s) => s.name === mockSubject) || null
    : null;
  const activeNoteSubjObj = chapterRegistry && noteSubject
    ? chapterRegistry.subjects.find((s) => s.name === noteSubject) || null
    : null;

  const totalExamTestsCount = Math.max(1, tests.length);
  const completedExamTestsCount = countAttemptedIn(tests);
  const examCompletionPct = Math.round((completedExamTestsCount / totalExamTestsCount) * 100);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Ultra Pro Max Exam Cockpit Header — Single Clean Non-Wrapping Row on Mobile */}
      <div className="rk-surface p-3.5 sm:p-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[17px] sm:text-2xl font-extrabold tracking-tight text-[var(--rk-ink)] break-words leading-tight">
                {exam.name}
              </h1>
              <span className="pill-mint text-[9px] sm:text-[10px] font-mono-num font-extrabold uppercase px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                {exam.status}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-[var(--rk-muted)] mt-0.5 leading-relaxed break-words">
              {chapterRegistry?.patternTag || exam.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Paper Mastery</p>
            <p className="font-mono-num text-xs font-extrabold text-[var(--rk-ink)] mt-0.5">
              {completedExamTestsCount} / {tests.length} Completed
            </p>
          </div>
          <div className="flex flex-col items-center">
            <AnimatedProgressRing percentage={examCompletionPct} size={52} strokeWidth={4.5} isDark={isDark} label="" />
            <span className="sm:hidden font-mono-num text-[9px] font-bold text-[var(--rk-muted)] mt-0.5">
              {completedExamTestsCount}/{tests.length}
            </span>
          </div>
        </div>
      </div>

      {/* Practice cockpit segments: Chapters | PYQs | Full Mocks */}
      <div className="rk-surface-sunken p-1.5 rounded-full grid grid-cols-3 gap-1 w-full max-w-lg border border-[var(--rk-border)]">
        {[
          { id: 'chapter', label: `Chapters (${chapterMocks.length})` },
          { id: 'pyq', label: `PYQs (${pyqTests.length})` },
          { id: 'full', label: `Full Mocks (${fullMocks.length})` }
        ].map((tab) => {
          const active = tab.id === 'pyq' ? innerTab === 'pyq' : innerTab === 'mock' && effectiveMockSegment === tab.id;
          return (
            <m.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                playTick();
                if (tab.id === 'pyq') setInnerTab('pyq');
                else {
                  setInnerTab('mock');
                  setMockSegment(tab.id);
                  setMockSubject(null);
                  setMockChapterSlug(null);
                  setChapterPriorityFilter('All');
                  setChapterSearch('');
                }
              }}
              className={`rk-tab-transition relative py-2.5 px-1 rounded-full text-[11px] sm:text-sm font-bold whitespace-nowrap ${
                active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {active && (
                <m.span
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: 'var(--rk-action)' }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </m.button>
          );
        })}
      </div>

      {/* Drill-Down Stage: keep the previous surface mounted during state changes. */}
      <m.div
        key={`${innerTab}|${mockSegment || ''}|${mockSubject || ''}|${pyqFolder || ''}|${pyqSubject || ''}|${noteSubject || ''}`}
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
      >
      {/* ============================================================
          TAB 1: MOCK TESTS (STRICT ZERO PYQs — WEIGHTAGE-WISE CHAPTER LADDER)
          ============================================================ */}
      {innerTab === 'mock' && (
        <div className="space-y-4">
          {/* Inside Full-Length Mocks */}
          {effectiveMockSegment === 'full' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Full mocks</p>
                  <p className="text-sm font-extrabold text-[var(--rk-ink)] mt-0.5">Exam-hall CBT</p>
                </div>
                <span className={`font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full ${fullMocks.length > 0 ? 'pill-mint' : 'rk-pill-neutral'}`}>
                  {fullMocks.length > 0 ? `${fullMocks.length} Live` : 'Coming Soon'}
                </span>
              </div>
              {fullMocks.length > 0 ? (
                <div className="space-y-3">{fullMocks.map((t) => renderTestCard(t, true))}</div>
              ) : catalogEmpty ? (
                <div className="rk-surface"><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>
              ) : (
                <div className="rk-surface p-7 sm:p-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl rk-surface-sunken flex items-center justify-center text-[var(--rk-muted)]">
                    <Target size={22} />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-extrabold text-[var(--rk-ink)]">Full-Length Mocks Arriving Soon</p>
                    <p className="text-xs text-[var(--rk-muted)] max-w-sm mx-auto">
                      Practice live Chapter-wise Mocks or Official Past Papers while full 120-Q simulations are being finalized.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button type="button" onClick={() => { playTick(); setMockSegment('chapter'); }} className="rk-btn-primary px-4 py-2 rounded-full text-xs">
                      Open Chapter Mocks
                    </button>
                    <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                      <Bell size={13} /> Notify me
                    </button>
                    {pyqTests.length > 0 && (
                      <button type="button" onClick={() => { playTick(); setMockSegment(null); setInnerTab('pyq'); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs">
                        Official PYQs ({pyqTests.length})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 1: CHAPTER-WISE MOCKS -> SUBJECT GRID */}
          {effectiveMockSegment === 'chapter' && !mockSubject && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Chapter practice</p>
                  <p className="text-sm font-extrabold text-[var(--rk-ink)] mt-0.5">Subjects</p>
                </div>
                {chapterMocks.length > 0 && (
                  <span className="pill-mint font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0">
                    {countAttemptedIn(chapterMocks)}/{chapterMocks.length} Done
                  </span>
                )}
              </div>

              {catalogEmpty ? (
                <div className="rk-surface"><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>
              ) : chapterRegistry ? (
                renderRegistrySubjectGrid('mock')
              ) : dynamicMockSubjectGroups.length > 0 ? (
                <>
                  <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                    <input
                      type="search"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder="Search subjects or chapter sets..."
                      className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {dynamicMockSubjectGroups.filter((g) => !chapterSearch.trim() || safeLower(g.subject).includes(chapterSearch.trim().toLowerCase())).map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <button
                        key={g.subject}
                        type="button"
                        onClick={() => { playTick(); setMockSubject(g.subject); }}
                        className="rk-crystal-block p-4 text-left space-y-2.5 focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="pill-mint font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-[var(--rk-muted)]" />
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] break-words">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                            {pct > 0 && (
                              <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${pct}%` }} />
                            )}
                          </div>
                          <p className="font-mono-num text-[10px] font-bold text-[var(--rk-muted)]">
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {dynamicMockSubjectGroups.filter((g) => !chapterSearch.trim() || safeLower(g.subject).includes(chapterSearch.trim().toLowerCase())).length === 0 && (
                  <div className="rk-surface p-7 text-center text-xs text-[var(--rk-muted)]">No subjects match that search.</div>
                )}
                </>
              ) : (
                <div className="rk-surface p-8 text-center space-y-2">
                  <svg viewBox="0 0 120 84" width="120" height="84" className="mx-auto" aria-hidden="true" focusable="false">
                    <rect x="14" y="10" width="92" height="20" rx="10" fill="var(--rk-surface-3)" />
                    <rect x="14" y="34" width="92" height="20" rx="10" fill="var(--rk-surface-3)" />
                    <rect x="14" y="58" width="92" height="20" rx="10" fill="var(--rk-surface-3)" opacity="0.6" />
                    <circle cx="92" cy="20" r="11" fill="var(--rk-action)" />
                    <path d="M86.5 20.2l3.6 3.4 6-6.6" fill="none" stroke="var(--rk-action-text)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="24" y="17" width="34" height="6" rx="3" fill="var(--rk-muted)" opacity="0.35" />
                  </svg>
                  <p className="font-display text-sm font-extrabold text-[var(--rk-ink)]">No Chapter-wise Tests published yet</p>
                  <p className="text-xs text-[var(--rk-muted)]">Upload a 5-Set Chapter JSON bundle from Admin Studio.</p>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 2: FIXED WEIGHTAGE-WISE CHAPTER LIST INSIDE SELECTED SUBJECT */}
          {effectiveMockSegment === 'chapter' && mockSubject && activeMockSubjObj && (() => {
            const st = getSubjectAccent(activeMockSubjObj.name);
            const subjTests = chapterMocks.filter((t) => normalizeChapterKey(t.subject) === normalizeChapterKey(activeMockSubjObj.name));
            const subjDone = countAttemptedIn(subjTests);
            const subjPct = Math.round((subjDone / Math.max(1, subjTests.length || activeMockSubjObj.chapters.length * 5)) * 100);
            const q = chapterSearch.trim().toLowerCase();
            const priorityRank = { High: 0, Medium: 1, Low: 2 };
            const filteredChapters = activeMockSubjObj.chapters
              .map((ch, idx) => ({ ...ch, num: idx + 1 }))
              .filter((ch) => (chapterPriorityFilter === 'All' ? true : ch.priority === chapterPriorityFilter))
              .filter((ch) => !q || safeLower(ch.name).includes(q) || safeLower(ch.focus).includes(q))
              .sort((a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9) || a.num - b.num);
            const hiCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'High').length;
            const medCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Medium').length;
            const lowCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Low').length;

            return (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => { playTick(); setMockSubject(null); setChapterPriorityFilter('All'); setChapterSearch(''); }}
                    className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                  >
                    <ChevronLeft size={14} />
                    <span>Subjects</span>
                  </button>
                  <span className="rk-pill-gold font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full whitespace-nowrap">
                    {String(activeMockSubjObj.marks || '').replace(/\s*Marks?/i, 'M')}
                  </span>
                </div>

                {/* Short subject context — no syllabus banner or clipped metadata. */}
                <div className="rk-soft-hero p-4 sm:p-5 space-y-2.5">
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--rk-ink)] break-words leading-tight">
                    {activeMockSubjObj.name} · {formatCount(activeMockSubjObj.chapters.length, 'Chapter')} · {formatCount(subjTests.length, 'Set')} Live
                  </h2>
                  <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                    {subjPct > 0 && (
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
                        style={{ width: `${subjPct}%` }}
                      />
                    )}
                  </div>
                </div>

                {/* Search + Weightage Priority Filter */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                    <input
                      type="text"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder={`Search ${activeMockSubjObj.name} chapters or topics...`}
                      className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {[
                      { id: 'All', label: `All (${activeMockSubjObj.chapters.length})` },
                      { id: 'High', label: `High Priority (${hiCount})` },
                      { id: 'Medium', label: `Medium (${medCount})` },
                      { id: 'Low', label: `Low (${lowCount})` }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => { playTick(); setChapterPriorityFilter(f.id); }}
                        className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-[transform,opacity,background-color,border-color,color,box-shadow] ${
                          chapterPriorityFilter === f.id ? 'rk-btn-primary' : 'rk-btn-secondary'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Weightage-First Chapter Cards (High = heavier anchor, Low = lighter/compact) */}
                <div className="space-y-2.5">
                  {filteredChapters.map((ch) => {
                    const chTests = getTestsForChapter(activeMockSubjObj.name, ch);
                    const chDone = Math.min(5, countAttemptedIn(chTests));
                    const isHigh = ch.priority === 'High';
                    const isExpanded = mockChapterSlug === ch.slug;

                    return (
                      <div key={ch.slug} className="space-y-1.5">
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => { playTick(); setMockChapterSlug(isExpanded ? null : ch.slug); }}
                          className="w-full rk-surface text-left p-4 flex flex-col gap-3 transition-colors hover:bg-[var(--rk-surface-2)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rk-accent)]"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="font-mono-num text-[11px] font-extrabold text-[var(--rk-muted)] pt-0.5 shrink-0">{String(ch.num).padStart(2, '0')}</span>
                            <h3 className="font-display text-[15px] sm:text-base font-extrabold leading-snug text-[var(--rk-ink)] break-words flex-1">
                              {ch.name}
                              {isHigh && <span className="ml-2 align-middle pill-butter text-[9px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap">High</span>}
                            </h3>
                            <ChevronDown size={16} className={`text-[var(--rk-muted)] shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                          </div>
                          <div className="flex items-center justify-between gap-3 pl-7">
                            <div className="flex items-center gap-1.5" aria-label={`${chDone} of 5 sets completed`}>
                              {[1, 2, 3, 4, 5].map((setNum) => {
                                const setTest = chTests.find((test) => extractChapterSetNumber(test) === setNum) || chTests[setNum - 1];
                                const isDone = Boolean(setTest && attempts.some((attempt) => attempt.testId === setTest.id));
                                const isLive = Boolean(setTest);
                                return <span key={setNum} title={`Set ${setNum}${isDone ? ' completed' : isLive ? ' available' : ' coming soon'}`} className={`w-2.5 h-2.5 rounded-full border ${isDone ? 'bg-[var(--rk-gold)] border-[var(--rk-gold)]' : isLive ? 'bg-transparent border-[var(--rk-action)]' : 'bg-transparent border-[var(--rk-border-strong)]'}`} />;
                              })}
                            </div>
                            <span className="font-mono-num text-[11px] font-bold text-[var(--rk-muted)] shrink-0">{chDone}/5</span>
                          </div>
                        </m.button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <m.div
                              initial={{ opacity: 0, height: 0, y: -4 }}
                              animate={{ opacity: 1, height: 'auto', y: 0 }}
                              exit={{ opacity: 0, height: 0, y: -4 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="rounded-rk-md border border-[var(--rk-border)] bg-[var(--rk-surface-2)] p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-5 gap-2">
                                {CHAPTER_SET_LADDER.map((slot) => {
                                  const matchedTest = chTests.find((test) => extractChapterSetNumber(test) === slot.num) || null;
                                  const attempted = Boolean(matchedTest && attempts.some((attempt) => attempt.testId === matchedTest.id));
                                  return (
                                    <div
                                      key={slot.num}
                                      className={`min-h-[68px] rounded-rk-sm border p-3 flex flex-col justify-between gap-2 ${matchedTest ? 'bg-[var(--rk-surface-1)] border-[var(--rk-border-strong)]' : 'bg-transparent border-dashed border-[var(--rk-border)] opacity-55'}`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <span className="block font-mono-num text-[10px] font-extrabold text-[var(--rk-muted)]">Set {slot.num}</span>
                                          <span className="block text-xs font-extrabold text-[var(--rk-ink)] break-words">{slot.level}</span>
                                        </div>
                                        <span className={`shrink-0 text-[10px] font-bold ${matchedTest ? 'text-[var(--rk-action-ink)]' : 'text-[var(--rk-muted)]'}`}>{matchedTest ? `20 Q · ${attempted ? 'Retake' : 'New'}` : '20 Q · Coming Soon'}</span>
                                      </div>
                                      {matchedTest && (
                                        <div className="grid grid-cols-2 gap-2">
                                          <button
                                            type="button"
                                            onClick={() => { playTick(); onStartTest(matchedTest, 'practice'); }}
                                            className="rk-btn-secondary min-h-[40px] px-3 rounded-full rk-caption font-bold"
                                          >
                                            Practice
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => { playTick(); onStartTest(matchedTest, 'timed'); }}
                                            className="rk-btn-primary min-h-[40px] px-3 rounded-full rk-caption font-bold flex items-center justify-center gap-1.5"
                                          >
                                            <Play size={12} fill="currentColor" />
                                            <span>Timed mock</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </m.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                  {filteredChapters.length === 0 && (
                    <div className="rk-surface p-8 text-center space-y-1">
                      <p className="rk-body font-bold">No chapters match this filter</p>
                      <p className="rk-caption text-[var(--rk-muted)]">Switch back to “All” priority or clear search.</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* LEVEL 2 FALLBACK (Non-Registry Exams) */}
          {effectiveMockSegment === 'chapter' && mockSubject && !activeMockSubjObj && (
            <div className="space-y-3.5">
              <button type="button" onClick={() => { playTick(); setMockSubject(null); }} className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                <ChevronLeft size={14} />
                <span>{mockSubject} Chapters ({activeDynamicMockItems.length})</span>
              </button>
              <div className="space-y-3">{activeDynamicMockItems.map((t) => renderTestCard(t, true))}</div>
            </div>
          )}

        </div>
      )}

      {/* ============================================================
          TAB 2: PYQs (REAL DRILL-DOWN FOLDERS + 2x3 SUBJECT GRID)
          ============================================================ */}
      {innerTab === 'pyq' && (
        <div className="space-y-4">
          {pyqFolder === null && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(() => {
                const fullDone = countAttemptedIn(fullPyqTests);
                const fullPct = fullPyqTests.length > 0 ? Math.round((fullDone / fullPyqTests.length) * 100) : 0;
                const subjDone = countAttemptedIn(subjectWisePyqTests);
                const subjPct = subjectWisePyqTests.length > 0 ? Math.round((subjDone / subjectWisePyqTests.length) * 100) : 0;
                return (
                  <>
                    <m.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { playTick(); setPyqFolder('full'); }}
                      className={`rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 focus:outline-none ${fullPyqTests.length === 0 ? 'opacity-80' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-rk-md rk-btn-primary flex items-center justify-center shrink-0">
                          <FolderOpen size={22} />
                        </div>
                        <span className={`text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full ${fullPyqTests.length > 0 ? 'pill-mint' : 'rk-pill-neutral'}`}>
                          {fullPyqTests.length > 0 ? `${fullPyqTests.length} ${fullPyqTests.length === 1 ? 'Paper' : 'Papers'}` : 'Coming Soon'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">Full PYQ Papers</h3>
                        <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                          Complete official shift papers ({fullPyqYears.length > 2 ? `${fullPyqYears[fullPyqYears.length - 1]}–${fullPyqYears[1]}` : 'Official PYQs'})
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2.5 border-t border-[var(--rk-border)]">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={fullPyqTests.length > 0 ? 'text-[var(--rk-success-ink)] font-mono-num' : 'text-[var(--rk-muted)]'}>
                            {fullPyqTests.length > 0 ? `${fullDone}/${fullPyqTests.length} Completed` : 'Uploading Soon'}
                          </span>
                          <ChevronRight size={15} className="text-[var(--rk-muted)]" />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                          {fullPct > 0 && (
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${fullPct}%`,
                                background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)'
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </m.button>

                    <m.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { playTick(); setPyqFolder('subject'); }}
                      className={`rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 focus:outline-none ${subjectWisePyqTests.length === 0 ? 'opacity-80' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-rk-md rk-pill-accent flex items-center justify-center shrink-0">
                          <Folder size={22} />
                        </div>
                        <span className={`text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full ${subjectWisePyqTests.length > 0 ? 'rk-pill-accent' : 'rk-pill-neutral'}`}>
                          {subjectWisePyqTests.length > 0 ? `${subjectWisePyqTests.length} ${subjectWisePyqTests.length === 1 ? 'Set' : 'Sets'}` : 'Coming Soon'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">Subject-wise PYQs</h3>
                        <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                          {pyqSubjectGroups.length > 0 ? `${pyqSubjectGroups.length} Subjects · Focused subject sets` : 'Focused subject sets by subject'}
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2.5 border-t border-[var(--rk-border)]">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={subjectWisePyqTests.length > 0 ? 'text-[var(--rk-success-ink)] font-mono-num' : 'text-[var(--rk-muted)]'}>
                            {subjectWisePyqTests.length > 0 ? `${subjDone}/${subjectWisePyqTests.length} Completed` : 'Uploading Soon'}
                          </span>
                          <ChevronRight size={15} className="text-[var(--rk-muted)]" />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                          {subjPct > 0 && (
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${subjPct}%`,
                                background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)'
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </m.button>
                  </>
                );
              })()}
            </div>
          )}

          {pyqFolder === 'full' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setPyqFolder(null); setPyqYear('All'); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>PYQ Folders</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(fullPyqTests)}/{fullPyqTests.length} Done
                </span>
              </div>

              {fullPyqYears.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {fullPyqYears.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => { playTick(); setPyqYear(y); }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-[transform,opacity,background-color,border-color,color,box-shadow] ${
                        pyqYear === y ? 'rk-btn-primary' : 'rk-btn-secondary'
                      }`}
                    >
                      {y === 'All' ? `All (${fullPyqTests.length})` : y}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {filteredFullPyqs.map((test) => renderTestCard(test, false))}
                {filteredFullPyqs.length === 0 && (catalogEmpty ? (
                  <div className="rk-surface"><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>
                ) : (
                  <div className="rk-surface p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[var(--rk-muted)]">No full PYQ papers found for this year.</p>
                    <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                      <Bell size={13} /> Notify me
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pyqFolder === 'subject' && !pyqSubject && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setPyqFolder(null); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>PYQ Folders</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(subjectWisePyqTests)}/{subjectWisePyqTests.length} Done
                </span>
              </div>

              {pyqSubjectGroups.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pyqSubjectGroups.map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <m.button
                        key={g.subject}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => { playTick(); setPyqSubject(g.subject); }}
                        className="rk-crystal-block p-4 text-left space-y-2.5 focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`${st.pill} font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full`}>
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-[var(--rk-muted)]" />
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] break-words leading-tight">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                            {pct > 0 && (
                              <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${pct}%` }} />
                            )}
                          </div>
                          <p className="font-mono-num text-[10px] font-bold text-[var(--rk-muted)]">
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </m.button>
                    );
                  })}
                </div>
              ) : catalogEmpty ? (
                <div className="rk-surface"><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>
              ) : (
                <div className="rk-surface p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl pill-violet mx-auto flex items-center justify-center">
                    <Folder size={20} />
                  </div>
                  <p className="font-display text-sm font-extrabold text-[var(--rk-ink)]">No Subject-wise PYQs uploaded yet</p>
                  <p className="text-xs max-w-xs mx-auto text-[var(--rk-muted)]">
                    Subject-wise PYQ sets for {exam.name} will appear here once published from Admin Studio.
                  </p>
                  <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                    <Bell size={13} /> Notify me
                  </button>
                </div>
              )}
            </div>
          )}

          {pyqFolder === 'subject' && pyqSubject && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setPyqSubject(null); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>{pyqSubject} PYQs</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(activePyqSubjectItems)}/{activePyqSubjectItems.length} Done
                </span>
              </div>
              <div className="space-y-3">
                {activePyqSubjectItems.map((test) => renderTestCard(test, true))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 3: CHAPTER-WISE SHORT NOTES (SUBJECTS -> FIXED CHAPTER LIST)
          ============================================================ */}
      {innerTab === 'notes' && (
        chapterRegistry ? (
          <div className="space-y-4">
            {!noteSubject ? (
              <>
                <div className="rk-surface p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[var(--rk-ink)] break-words leading-tight">
                      Chapter-wise Short Notes ({formatCount(totalRegistryChapters, 'chapter')})
                    </p>
                    <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                      Formula sheets, 10s tricks &amp; exam traps synced with syllabus
                    </p>
                  </div>
                  <span className="pill-mint font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0">
                    {formatCount(notes.length, 'note')} Live
                  </span>
                </div>
                {renderRegistrySubjectGrid('notes')}
              </>
            ) : activeNoteSubjObj && (() => {
              const st = getSubjectAccent(activeNoteSubjObj.name);
              const q = noteSearch.trim().toLowerCase();
              const filteredChs = activeNoteSubjObj.chapters
                .map((ch, idx) => ({ ...ch, num: idx + 1, note: getNoteForChapter(activeNoteSubjObj.name, ch) }))
                .filter((ch) => (notePriorityFilter === 'All' ? true : ch.priority === notePriorityFilter))
                .filter((ch) => !q || safeLower(ch.name).includes(q) || safeLower(ch.focus).includes(q));
              const liveNotesCount = activeNoteSubjObj.chapters.filter((c) => Boolean(getNoteForChapter(activeNoteSubjObj.name, c))).length;

              return (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); setNoteSubject(null); setNotePriorityFilter('All'); setNoteSearch(''); }}
                      className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                    >
                      <ChevronLeft size={14} />
                      <span>All Subjects</span>
                    </button>
                    <span className="rk-pill-gold font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full">
                      {activeNoteSubjObj.name} · {liveNotesCount}/{activeNoteSubjObj.chapters.length} Live
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                      <input
                        type="text"
                        value={noteSearch}
                        onChange={(e) => setNoteSearch(e.target.value)}
                        placeholder={`Search ${activeNoteSubjObj.name} chapter notes...`}
                        className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {['All', 'High', 'Medium', 'Low'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { playTick(); setNotePriorityFilter(f); }}
                          className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-[transform,opacity,background-color,border-color,color,box-shadow] ${
                            notePriorityFilter === f ? 'rk-btn-primary' : 'rk-btn-secondary'
                          }`}
                        >
                          {f === 'All' ? 'All Priority' : `${f} Priority`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {filteredChs.map((ch) => {
                      const pri = getPriorityBadge(ch.priority);
                      const isBookmarked = ch.note && bookmarkedNotes.includes(ch.note.id);
                      return (
                        <div
                          key={ch.slug}
                          className={`rk-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            ch.note ? 'border-l-[3px] border-l-[var(--rk-success)]' : 'opacity-80'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-num text-[11px] font-bold text-[var(--rk-muted)]">{String(ch.num).padStart(2, '0')}</span>
                              <span className={`${pri.cls} text-[10px] font-extrabold px-2 py-0.5 rounded-full`}>{pri.label}</span>
                              {ch.cls && (
                                <span className="rk-pill-neutral text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  Class {ch.cls}
                                </span>
                              )}
                              <span className="rk-pill-gold font-mono-num text-[10px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap">{ch.pyqs}</span>
                            </div>
                            <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] leading-snug">{ch.name}</h3>
                            <p className="text-[11px] text-[var(--rk-muted)] break-words">
                              {ch.note ? `${formatCount(ch.note.sections.length, 'revision card')} · ${formatCount(ch.note.estimated_read_mins, 'min')} read` : `Focus: ${ch.focus}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {ch.note ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => { playChime(); onToggleBookmark(ch.note.id); }}
                                  className={`w-9 h-9 rounded-full flex items-center justify-center ${isBookmarked ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                                  aria-label="Bookmark chapter"
                                >
                                  {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { playTick(); setActiveNoteId(ch.note.id); }}
                                  className="rk-btn-primary px-4 py-2 rounded-full text-xs flex items-center gap-1.5"
                                >
                                  <span>Read Notes</span>
                                  <ArrowRight size={13} />
                                </button>
                              </>
                            ) : (
                              <span className="rk-pill-neutral px-3 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                                <Lock size={11} />
                                <span>Coming Soon</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {notes.map((note) => {
              const isBookmarked = bookmarkedNotes.includes(note.id);
              return (
                <div key={note.id} className="rk-crystal-block p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">{note.subject}</span>
                      <button type="button" onClick={() => { playChime(); onToggleBookmark(note.id); }} className="text-[var(--rk-accent)]" aria-label="Bookmark chapter">
                        {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                      </button>
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">{note.chapter}</h3>
                    <p className="text-xs text-[var(--rk-muted)] mt-1">{note.sections.length} key sections · {note.estimated_read_mins} min read</p>
                  </div>
                  <button type="button" onClick={() => { playTick(); setActiveNoteId(note.id); }} className="rk-btn-primary w-full py-2.5 rounded-full text-xs flex items-center justify-center gap-1.5">
                    <span>Open Revision Cards</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
            {notes.length === 0 && (
              catalogEmpty ? (
                <div className="sm:col-span-2"><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>
              ) : (
                <div className="rk-surface p-8 text-center text-sm font-semibold text-[var(--rk-muted)] sm:col-span-2">No short notes published yet.</div>
              )
            )}
          </div>
        )
      )}
      </m.div>
    </div>
  );
}
// ================================================================
