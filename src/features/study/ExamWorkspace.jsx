/**
 * RankVolt — Exam Workspace (Pass 10 Luxury Edition): the 5 study pillars in
 * Platinum Sapphire (Light) & NOVA Obsidian (Dark) + Champagne Gold.
 *
 *   1. Chapter-Wise drills — rows explicitly marked Free; remaining rows need Pass
 *   2. PYQ Vault — only rows explicitly marked Free; no positional starter inference
 *   3. Full-Length Mocks — only rows explicitly marked Free; remaining rows need Pass
 *   4. Short Notes — rows explicitly marked Free; bilingual KaTeX reader
 *   5. Flashcards — rows explicitly marked Free; 3D bilingual flip cards
 *
 * Scoped Hindi content (`contentLang === 'hi'`): translates chapter names,
 * subjects, short notes, and flashcards while keeping app navigation UI crisp in English.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import {
  Layers, BookOpen, FileText, ScrollText, Sparkles, Play, Clock3,
  ChevronLeft, ChevronRight, Search, Bookmark, BookmarkCheck, Check,
  CheckCircle2, Eye, EyeOff, Lock, RotateCcw,
  Target, Crown, ArrowRight,
} from 'lucide-react';
import { SYLLABUS_SUMMARY, PAPERS, ENGLISH_ONLY_PAPER_NOTE } from '../../core/exams.js';
import {
  CHAPTER_SET_LADDER, getChapterRegistryForExam, getRegistryChaptersTotal,
  matchItemToChapter, normalizeChapterKey, extractChapterSetNumber,
} from '../../core/syllabi.js';
import { localizeSubject, localizeChapter } from '../../core/chapterHindi.js';
import {
  isSubjectWisePyq, compareSubjectWisePyqs, compareFullPyqs, formatCleanTestTitle,
  getMockType, parseShiftMeta,
} from '../../core/examHelpers.js';
import { getContentAccessContext } from '../../core/contentAccess.js';
import { getFreeMockSummary, isFreeTest } from '../../core/testAccess.js';
import { getEffectiveMarking, getTestQuestionCount } from '../../core/marking.js';
import { AnimatedProgressRing, CatalogEmptyState, SculptedEmptyState } from '../../design-system/primitives.jsx';
import { RichMathText } from '../../shared/content.jsx';
import { NoteBody } from './NoteBody.jsx';
import { formatCount } from '../../shared/testUtils.js';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';
import { fetchDecks, loadFlashProgress, saveFlashProgress, cardKey, syncDeckProgress } from '../../data/decks.js';
import { ULTRA_SPRINGS } from '../../ultra/motion.jsx';

// ---------------------------------------------------------------------------
// Shared Helpers
// ---------------------------------------------------------------------------

function derivedBlockNumber(test) {
  if (typeof test?.block_number === 'number' && test.block_number > 0) return test.block_number;
  return extractChapterSetNumber(test);
}

function markingLabel(test) {
  const mk = getEffectiveMarking(test);
  return mk.negative > 0 ? `+${mk.positive} / −${mk.negative}` : `+${mk.positive} · no negative`;
}

function bestAttemptFor(testId, attempts) {
  const list = (attempts || []).filter((a) => a.testId === testId);
  if (list.length === 0) return null;
  return list.reduce((best, a) => {
    const pct = Number(a.scorePct ?? a.accuracy) || 0;
    const bestPct = Number(best?.scorePct ?? best?.accuracy) || 0;
    return pct > bestPct ? a : best;
  }, list[0]);
}

function attemptPct(attempt) {
  if (!attempt) return null;
  const v = Number(attempt.scorePct ?? attempt.accuracy);
  return Number.isFinite(v) ? Math.round(v) : null;
}

function AccessPill({ free, hasPass }) {
  if (free === true) {
    return (
      <span className="pill-mint inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase shrink-0">
        <Check size={10} aria-hidden="true" /> FREE
      </span>
    );
  }
  if (hasPass) {
    return (
      <span className="pill-mint inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase shrink-0">
        <Check size={10} aria-hidden="true" /> PASS
      </span>
    );
  }
  return (
    <span className="rk-pill-gold inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase shrink-0">
      <Lock size={10} aria-hidden="true" /> PASS · LOCKED
    </span>
  );
}

// ---------------------------------------------------------------------------
// Luxury Test Card (shared by PYQs & Full Mocks)
// ---------------------------------------------------------------------------

function TestCard({
  test, examName, attempts, tags = [], isFree, hasPass,
  contentLang = 'en', onStart, onViewAttempt, modeOptions,
}) {
  const best = bestAttemptFor(test.id, attempts);
  const pct = attemptPct(best);
  const qCount = getTestQuestionCount(test);
  const modes = modeOptions || ['practice', 'timed'];
  const locked = !hasPass && isFree !== true;
  const subjectLabel = test.subject ? localizeSubject(test.subject, contentLang) : null;
  const chapterLabel = test.chapter ? localizeChapter(test.chapter, contentLang) : null;

  return (
    <article
      className={`rk-surface p-4 sm:p-5 space-y-3 transition-all ${
        locked ? 'border-[var(--rk-gold-border)]' : 'hover:border-[var(--rk-accent-border)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex-1 min-w-0">
          <h3 className={`font-display text-sm sm:text-[15px] font-extrabold leading-snug break-words text-[var(--rk-ink)] ${contentLang === 'hi' ? 'font-hi' : ''}`}>
            {formatCleanTestTitle(test.title, examName)}
          </h3>
          <p className={`text-[var(--rk-type-xs)] font-semibold mt-1 text-[var(--rk-muted)] ${contentLang === 'hi' ? 'font-hi' : ''}`}>
            {[
              examName,
              qCount ? `${qCount} Qs` : null,
              (test.duration_minutes || test.duration_mins) ? `${test.duration_minutes || test.duration_mins} min` : null,
              subjectLabel,
              chapterLabel,
            ].filter(Boolean).join(' · ')}
          </p>
        </div>
        {typeof isFree === 'boolean' ? <AccessPill free={isFree} hasPass={hasPass} /> : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-bold bg-[var(--rk-surface-2)] text-[var(--rk-ink-2)] border border-[var(--rk-border)]">
          {markingLabel(test)}
        </span>
        {tags.filter(Boolean).map((tag) => (
          <span
            key={tag}
            className="px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-bold bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border border-[var(--rk-border)]"
          >
            {tag}
          </span>
        ))}
        {locked ? (
          <span className="px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-bold bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border border-[var(--rk-border)] inline-flex items-center gap-1">
            <Lock size={10} aria-hidden="true" /> Locked · Pass required
          </span>
        ) : null}
        {best && pct !== null ? (
          <button
            type="button"
            onClick={() => { playTick(); onViewAttempt?.(best); }}
            className="rk-pill-accent min-h-[44px] min-w-[44px] px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold inline-flex items-center justify-center"
            aria-label={`View scorecard, best ${pct} percent`}
          >
            Best {pct}%
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {locked ? (
          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => { playChime(); onStart?.(test, 'timed'); }}
            className="flex-1 min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 px-4 shadow-md"
            style={{
              background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
              color: '#07090F',
            }}
          >
            <Crown size={14} aria-hidden="true" />
            <span>Unlock with Pass</span>
          </m.button>
        ) : (
          <>
            {modes.includes('practice') && (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => { playTick(); onStart?.(test, 'practice'); }}
                className="rk-btn-secondary flex-1 min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 px-3"
              >
                <BookOpen size={14} aria-hidden="true" /> Practice
              </m.button>
            )}
            {modes.includes('timed') && (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => { playTick(); onStart?.(test, 'timed'); }}
                className="rk-btn-primary flex-1 min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 px-3"
              >
                <Play size={14} aria-hidden="true" /> Start Test
              </m.button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Exam Workspace Root
// ---------------------------------------------------------------------------

function mapInitialPillar(innerTab, initialFolder) {
  if (innerTab === 'notes') return 'notes';
  if (innerTab === 'cards' || innerTab === 'flashcards') return 'cards';
  if (innerTab === 'pyq' || innerTab === 'pyqs') return 'pyqs';
  if (innerTab === 'full' || innerTab === 'mocks') return 'mocks';
  if (innerTab === 'blocks') return 'blocks';
  if (initialFolder === 'pyq') return 'pyqs';
  if (initialFolder === 'full') return 'mocks';
  return 'blocks';
}

export function ExamWorkspace({
  exam,
  tests = [],
  notes = [],
  attempts = [],
  bookmarkedNotes = [],
  revisedNotes = [],
  catalogEmpty = false,
  isOwner = false,
  hasPass = false,
  cacheAccountKey = '',
  passSettings,
  contentLang = 'en',
  onOpenPass,
  onOpenOwnerStudio,
  innerTab = 'mock',
  setInnerTab,
  initialFolder = null,
  activeNoteId,
  setActiveNoteId,
  onBack,
  onStartTest,
  onViewAttempt,
  onRequestContentAccess,
  onToggleBookmark,
  onToggleRevised,
  onNoteReadComplete,
  onNotify,
  externalJump = null,
  registerBackHandler,
  onBackDepthChange,
  showToast,
}) {
  const [pillar, setPillar] = useState(() => mapInitialPillar(innerTab, initialFolder));
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [decks, setDecks] = useState([]);
  const [decksLoading, setDecksLoading] = useState(false);

  const papers = useMemo(() => (exam?.id ? (PAPERS[exam.id] || []) : []), [exam?.id]);
  const [paperId, setPaperId] = useState(papers[0]?.id || null);

  useEffect(() => {
    setPaperId(papers[0]?.id || null);
    setSelectedSubject(null);
    setSelectedChapter(null);
    setSearchQuery('');
  }, [exam?.id, papers]);

  useEffect(() => {
    setPillar(mapInitialPillar(innerTab, initialFolder));
  }, [innerTab, initialFolder]);

  useEffect(() => {
    if (!externalJump?.nonce) return;
    if (externalJump.examId && externalJump.examId !== exam?.id) return;
    const p = externalJump.pillar || 'blocks';
    setPillar(p);
    if (externalJump.subject) {
      setSelectedSubject(externalJump.subject);
      const paper = papers.find((x) => x.subjects?.includes(externalJump.subject));
      if (paper) setPaperId(paper.id);
    }
    if (externalJump.chapter) setSelectedChapter(externalJump.chapter);
    else if (p === 'blocks') setSelectedChapter(null);
  }, [externalJump, exam?.id, papers]);

  const deckAccessKey = hasPass ? 'pass' : 'free';

  useEffect(() => {
    if (!exam?.id) return;
    let alive = true;
    setDecksLoading(true);
    Promise.race([
      fetchDecks(exam.id, deckAccessKey, cacheAccountKey),
      new Promise((resolve) => { window.setTimeout(() => resolve([]), 8000); }),
    ])
      .then((list) => { if (alive) { setDecks(Array.isArray(list) ? list : []); setDecksLoading(false); } })
      .catch(() => { if (alive) { setDecks([]); setDecksLoading(false); } });
    return () => { alive = false; };
  }, [exam?.id, deckAccessKey, cacheAccountKey]);

  const activePaper = useMemo(
    () => papers.find((p) => p.id === paperId) || papers[0] || null,
    [papers, paperId]
  );

  const paperTests = useMemo(() => {
    if (papers.length < 2 || !activePaper) return tests;
    const hasSubject = (p, subject) => (p.subjects || []).some((s) => s.toLowerCase() === String(subject || '').toLowerCase());
    return tests.filter((t) => {
      // Tests that cannot be tied to any paper stay visible on every tab.
      const owner = papers.find((p) => p.id === t.paper) || papers.find((p) => hasSubject(p, t.subject));
      return !owner || owner.id === activePaper.id;
    });
  }, [tests, papers, activePaper]);

  const chapterTests = useMemo(() => paperTests.filter((t) => getMockType(t) === 'chapter'), [paperTests]);
  const fullMocks = useMemo(
    () => paperTests.filter((t) => getMockType(t) === 'full')
      .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'en', { numeric: true })),
    [paperTests]
  );
  const pyqTests = useMemo(() => paperTests.filter((t) => t.category === 'PYQ'), [paperTests]);
  const freeMockSummary = useMemo(
    () => getFreeMockSummary(tests, exam?.id),
    [tests, exam?.id],
  );
  const hasFreeTestContent = freeMockSummary.freeMocks + freeMockSummary.freePyqs + freeMockSummary.freeDrills > 0;

  const registry = useMemo(() => {
    const raw = exam?.id ? getChapterRegistryForExam(exam.id) : null;
    if (!raw || !Array.isArray(raw.subjects)) return { subjects: [], totalChapters: 0 };
    if (!activePaper?.subjects?.length) return raw;
    const allowed = new Set(activePaper.subjects.map((s) => String(s).toLowerCase()));
    const filteredSubs = raw.subjects.filter((s) => allowed.has(String(s.name).toLowerCase()));
    return {
      ...raw,
      subjects: filteredSubs.length > 0 ? filteredSubs : raw.subjects,
    };
  }, [exam?.id, activePaper]);

  const totalChapters = getRegistryChaptersTotal(registry);

  const completedTestIds = useMemo(
    () => new Set((attempts || []).map((a) => a.testId).filter(Boolean)),
    [attempts]
  );
  const completedCount = useMemo(
    () => tests.filter((t) => completedTestIds.has(t.id)).length,
    [tests, completedTestIds]
  );
  const masteryPct = tests.length > 0 ? Math.round((completedCount / tests.length) * 100) : 0;

  // Back-button integration (Android / browser)
  const depth = (pillar === 'blocks' && selectedChapter ? 1 : 0) + (pillar === 'notes' && activeNoteId ? 1 : 0);
  useEffect(() => { onBackDepthChange?.(depth); }, [depth, onBackDepthChange]);
  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (pillar === 'notes' && activeNoteId) { setActiveNoteId?.(null); return true; }
      if (pillar === 'blocks' && selectedChapter) { setSelectedChapter(null); return true; }
      return false;
    });
  }, [registerBackHandler, pillar, activeNoteId, selectedChapter, setActiveNoteId]);

  if (!exam) return null;

  const isComingSoon = exam.status === 'coming_soon';
  const selectPillar = (id) => {
    playTick();
    setPillar(id);
    setSelectedChapter(null);
    setInnerTab?.(id);
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-3 pb-10 space-y-5">
      {/* ============================================================
          LUXURY EXAM HERO HEADER (Platinum Sapphire / NOVA Obsidian)
         ============================================================ */}
      <header
        className="rk-foil-slab p-5 sm:p-6 relative overflow-hidden"
        style={{ backgroundColor: '#070B14', color: '#FAF8F4' }}
      >
        <img
          src="/art/platinum-summit-diorama.webp"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(125deg, rgba(6,10,20,0.95) 0%, rgba(14,24,48,0.84) 55%, rgba(6,9,16,0.94) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => { playTick(); onBack?.(); }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-white/10 text-white border border-white/15 hover:bg-white/15 transition-colors"
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rk-micro font-mono-num uppercase text-[#FAEAAC]">
                {exam.category || 'OFFICER EXAM'} · {exam.pattern || 'CBT'}
              </span>
              {contentLang === 'hi' && (
                <span className="px-2 py-0.5 rounded-full text-[var(--rk-type-xs)] font-hi font-extrabold bg-[#E6BE73]/20 text-[#FAEAAC] border border-[#E6BE73]/40">
                  हिंदी Content Mode
                </span>
              )}
              {hasPass ? (
                <span className="px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                  PASS UNLOCKED
                </span>
              ) : hasFreeTestContent ? (
                <span className="px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-white/10 text-[#C3CBE0] border border-white/15">
                  FREE STARTER
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-white/10 text-[#C3CBE0] border border-white/15">
                  NO FREE TEST ROWS
                </span>
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold leading-tight text-white">
              {exam.name}
            </h1>
            <p className="text-xs font-medium text-[#B8C2D8] truncate">
              {totalChapters > 0 ? `${totalChapters} chapters · ` : ''}
              {formatCount(tests.length, 'paper')} · {formatCount(notes.length, 'short note')} · {formatCount(decks.length, 'flashcard deck')}
            </p>
          </div>

          <AnimatedProgressRing
            percentage={masteryPct}
            size={62}
            strokeWidth={5}
            isDark
            label=""
          />
        </div>

        {/* Compact, data-driven access summary; hidden for active Pass holders. */}
        {!hasPass && onOpenPass && (
          <div className="relative z-10 mt-4 pt-3.5 border-t border-white/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[var(--rk-type-xs)] sm:text-xs text-[#C8D1E6]">
                <strong className="text-[#FAEAAC]">Free for all:</strong>{' '}
                {freeMockSummary.freeMocks} free full mock{freeMockSummary.freeMocks === 1 ? '' : 's'} · {freeMockSummary.freePyqs} free PYQ · {freeMockSummary.freeDrills} free chapter drill{freeMockSummary.freeDrills === 1 ? '' : 's'}
              </p>
              <span className="text-[var(--rk-type-xs)] font-bold text-[#FAEAAC]">
                {freeMockSummary.remainingMocks + freeMockSummary.remainingPyqs + freeMockSummary.lockedDrills} paid row{(freeMockSummary.remainingMocks + freeMockSummary.remainingPyqs + freeMockSummary.lockedDrills) === 1 ? '' : 's'} with Pass
              </span>
            </div>
            {freeMockSummary.missingFreePyq ? (
              <p className="text-[var(--rk-type-xs)] text-[#C8D1E6]">
                {freeMockSummary.hasFullPyq ? 'No free full PYQ is designated for this exam.' : 'No full PYQ rows are published for this exam yet.'}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => { playChime(); onOpenPass(); }}
              className="min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-md"
              style={{
                background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                color: '#07090F',
              }}
            >
              <Crown size={12} /> Unlock with Pass · ₹{passSettings?.price3m || 99}
            </button>
          </div>
        )}
      </header>

      {ENGLISH_ONLY_PAPER_NOTE[exam.id] ? (
        <p role="note" className="rk-surface px-3.5 py-2.5 text-xs font-semibold text-[var(--rk-ink-2)]">
          ⚠️ {ENGLISH_ONLY_PAPER_NOTE[exam.id]}
        </p>
      ) : null}

      {/* Multi-paper switch (NDA Math/GAT, CDS English/GK/Maths) */}
      {papers.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Exam papers">
          {papers.map((p) => {
            const active = activePaper?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { playTick(); setPaperId(p.id); setSelectedSubject(null); setSelectedChapter(null); }}
                className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold transition-all border ${
                  active
                    ? 'rk-btn-primary border-transparent'
                    : 'bg-[var(--rk-surface-1)] text-[var(--rk-ink-2)] border-[var(--rk-border-strong)] hover:border-[var(--rk-accent)]'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* ============================================================
          5 LUXURY PILLAR TABS (Crisp Scrollable Rail on Mobile, 5-Col on Desktop)
         ============================================================ */}
      <div
        role="tablist"
        aria-label="Study pillars"
        // Keep the rail scrollable until all five long labels have room. The
        // old sm:grid layout made adjacent labels overlap on narrow screens.
        className="rk-surface p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:grid lg:grid-cols-5"
      >
        {[
          { id: 'blocks', label: `Chapter Mocks (${chapterTests.length})`, icon: Layers, ariaLabel: `Chapter-Wise Mocks (${chapterTests.length})` },
          { id: 'pyqs',   label: `PYQ Vault (${pyqTests.length})`,  icon: ScrollText },
          { id: 'mocks',  label: `Full Mocks (${fullMocks.length})`, icon: FileText },
          { id: 'notes',  label: `Notes (${notes.length})`,         icon: BookOpen },
          { id: 'cards',  label: `Flashcards (${decks.length})`,    icon: Sparkles },
        ].map((p) => {
          const Icon = p.icon;
          const active = pillar === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={p.ariaLabel || p.label}
              onClick={() => selectPillar(p.id)}
              className={`min-h-[44px] rounded-[15px] flex items-center justify-center gap-1.5 px-3.5 lg:px-2.5 text-xs font-extrabold transition-all shrink-0 whitespace-nowrap ${
                active
                  ? 'rk-btn-primary shadow-md'
                  : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
              }`}
            >
              <Icon size={14} aria-hidden="true" className="shrink-0" />
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Coming-soon exam banner */}
      {isComingSoon ? (
        <section className="rk-surface p-6 text-center space-y-3">
          <span className="rk-pill-gold px-3 py-1 rounded-full rk-micro uppercase inline-block">COMING SOON</span>
          <h2 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">
            {exam.name} papers are in quality review
          </h2>
          <p className="text-xs font-medium max-w-md mx-auto text-[var(--rk-muted)]">
            We only publish after verifying official marking, PYQ accuracy, and bilingual formatting.
          </p>
          <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-primary min-h-[44px] px-6 text-xs">
            Notify me when live
          </button>
        </section>
      ) : null}

      {/* ============================================================
          ACTIVE PILLAR BODY
         ============================================================ */}
      {!isComingSoon && pillar === 'blocks' ? (
        <BlocksPillar
          exam={exam}
          registry={registry}
          tests={chapterTests}
          attempts={attempts}
          hasPass={hasPass}
          contentLang={contentLang}
          selectedSubject={selectedSubject}
          setSelectedSubject={setSelectedSubject}
          selectedChapter={selectedChapter}
          setSelectedChapter={setSelectedChapter}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          catalogEmpty={catalogEmpty}
          isOwner={isOwner}
          onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest}
          onViewAttempt={onViewAttempt}
        />
      ) : null}

      {!isComingSoon && pillar === 'pyqs' ? (
        <PyqVault
          exam={exam}
          tests={pyqTests}
          attempts={attempts}
          hasPass={hasPass}
          contentLang={contentLang}
          catalogEmpty={catalogEmpty}
          isOwner={isOwner}
          onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest}
          onViewAttempt={onViewAttempt}
        />
      ) : null}

      {!isComingSoon && pillar === 'mocks' ? (
        <MockList
          exam={exam}
          tests={fullMocks}
          attempts={attempts}
          hasPass={hasPass}
          contentLang={contentLang}
          catalogEmpty={catalogEmpty}
          isOwner={isOwner}
          onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest}
          onViewAttempt={onViewAttempt}
        />
      ) : null}

      {!isComingSoon && pillar === 'notes' ? (
        <NotesPillar
          exam={exam}
          notes={notes}
          registry={registry}
          bookmarkedNotes={bookmarkedNotes}
          revisedNotes={revisedNotes}
          activeNoteId={activeNoteId}
          setActiveNoteId={setActiveNoteId}
          hasPass={hasPass}
          contentLang={contentLang}
          onRequestContentAccess={onRequestContentAccess}
          onToggleBookmark={onToggleBookmark}
          onToggleRevised={onToggleRevised}
          onNoteReadComplete={onNoteReadComplete}
          catalogEmpty={catalogEmpty}
          isOwner={isOwner}
          onOpenOwnerStudio={onOpenOwnerStudio}
        />
      ) : null}

      {!isComingSoon && pillar === 'cards' ? (
        <FlashcardsPillar
          exam={exam}
          decks={decks}
          loading={decksLoading}
          hasPass={hasPass}
          contentLang={contentLang}
          accountKey={cacheAccountKey}
          onRequestContentAccess={onRequestContentAccess}
          showToast={showToast}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pillar 1: Chapter-Wise 20-Q Blocks (Mastery Ladder + Bilingual Chapters)
// ---------------------------------------------------------------------------

function BlocksPillar({
  exam, registry, tests, attempts, hasPass, contentLang,
  selectedSubject, setSelectedSubject, selectedChapter, setSelectedChapter,
  searchQuery, setSearchQuery, catalogEmpty, isOwner, onOpenOwnerStudio,
  onStartTest, onViewAttempt,
}) {
  const setsPerChapter = SYLLABUS_SUMMARY[exam?.id]?.setsPerChapter || 5;
  const freeDrillCount = tests.filter((test) => isFreeTest(test)).length;
  const subjectEntries = useMemo(
    () => (Array.isArray(registry?.subjects) ? registry.subjects : []),
    [registry]
  );
  const subjects = useMemo(() => subjectEntries.map((s) => s.name), [subjectEntries]);
  const activeSubjectObj = useMemo(
    () => subjectEntries.find((s) => s.name === selectedSubject) || subjectEntries[0] || null,
    [subjectEntries, selectedSubject]
  );
  const activeSubject = activeSubjectObj?.name || null;
  const chapters = useMemo(
    () => (Array.isArray(activeSubjectObj?.chapters) ? activeSubjectObj.chapters : []),
    [activeSubjectObj]
  );

  const byChapter = useMemo(() => {
    const map = new Map();
    for (const chObj of chapters) map.set(chObj.slug || normalizeChapterKey(chObj.name), []);
    for (const t of tests) {
      if (activeSubject && t.subject && normalizeChapterKey(t.subject) !== normalizeChapterKey(activeSubject)) continue;
      const matched = chapters.find((chObj) => matchItemToChapter(t, chObj, activeSubject));
      if (matched) {
        const key = matched.slug || normalizeChapterKey(matched.name);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(t);
      }
    }
    for (const [, list] of map) list.sort((a, b) => derivedBlockNumber(a) - derivedBlockNumber(b));
    return map;
  }, [chapters, tests, activeSubject]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const withIdx = chapters.map((chObj, idx) => ({ chObj, name: chObj.name, key: chObj.slug || normalizeChapterKey(chObj.name), idx }));
    if (!q) return withIdx;
    return withIdx.filter(({ name }) => {
      const hiName = localizeChapter(name, 'hi').toLowerCase();
      return name.toLowerCase().includes(q) || hiName.includes(q);
    });
  }, [chapters, searchQuery]);

  if (catalogEmpty && tests.length === 0 && chapters.length === 0) {
    return <CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />;
  }

  // ---- Inside a specific chapter: show the 20-Q Mastery Ladder (Sets 1–5) ----
  if (selectedChapter) {
    const selKey = normalizeChapterKey(typeof selectedChapter === 'string' ? selectedChapter : selectedChapter.name);
    const chapterIndex = Math.max(0, chapters.findIndex((c) => normalizeChapterKey(c.name) === selKey || c.slug === selectedChapter));
    const activeChObj = chapters[chapterIndex] || { name: String(selectedChapter), slug: selKey };
    const chapterName = activeChObj.name;
    const chapterNum = chapterIndex + 1;
    const chTests = byChapter.get(activeChObj.slug || normalizeChapterKey(chapterName)) || [];
    const byBlock = new Map();
    for (const t of chTests) {
      const bn = derivedBlockNumber(t);
      if (!byBlock.has(bn)) byBlock.set(bn, t);
    }
    const maxBlock = Math.max(setsPerChapter, ...Array.from(byBlock.keys()));
    const ladder = [];
    for (let b = 1; b <= maxBlock; b += 1) {
      const meta = CHAPTER_SET_LADDER[b - 1] || { set: b, name: `Set ${b}`, level: 'Mastery', tone: 'gold' };
      ladder.push({ num: b, meta, test: byBlock.get(b) || null });
    }
    const localizedTitle = localizeChapter(chapterName, contentLang);

    return (
      <section className="space-y-4">
        <div className="rk-surface p-4 sm:p-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => { playTick(); setSelectedChapter(null); }}
            aria-label="Back to chapters"
            className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center shrink-0"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="rk-kicker">
              {localizeSubject(activeSubject, contentLang)} · Chapter {String(chapterNum).padStart(2, '0')}
            </p>
            <h2 className={`font-display text-lg sm:text-xl font-extrabold leading-snug text-[var(--rk-ink)] ${contentLang === 'hi' ? 'font-hi' : ''}`}>
              {localizedTitle}
            </h2>
            {contentLang === 'hi' && localizedTitle !== chapterName && (
              <p className="text-[var(--rk-type-xs)] font-medium text-[var(--rk-muted)] truncate">{chapterName}</p>
            )}
          </div>
          <span className="rk-pill-accent px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-bold shrink-0">
            {chTests.length} Sets
          </span>
        </div>

        <div className="space-y-3">
          {ladder.map((step) => {
            if (!step.test) {
              return (
                <div
                  key={step.num}
                  className="rk-surface-sunken p-4 flex items-center justify-between gap-3 opacity-60 border border-[var(--rk-border)]"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[var(--rk-ink)]">
                      Set {step.num} · {step.meta.name}
                    </p>
                    <p className="text-[var(--rk-type-xs)] font-medium text-[var(--rk-muted)]">
                      No published set yet · {step.meta.level}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-bold bg-[var(--rk-surface-1)] text-[var(--rk-muted)] border border-[var(--rk-border)]">
                    Pending
                  </span>
                </div>
              );
            }

            const accessCtx = {
              contentType: 'block',
              content_type: 'block',
              chapterNumber: chapterNum,
              chapter_number: chapterNum,
              blockNumber: step.num,
              block_number: step.num,
            };
            const free = isFreeTest(step.test, chTests);
            const locked = !hasPass && !free;
            const best = bestAttemptFor(step.test.id, attempts);
            const pct = attemptPct(best);
            const qCount = getTestQuestionCount(step.test);

            return (
              <article
                key={step.num}
                className={`rk-surface p-4 sm:p-5 space-y-3 transition-all ${
                  locked ? 'border-[var(--rk-gold-border)]' : 'hover:border-[var(--rk-accent-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-12 h-12 rounded-[16px] flex items-center justify-center font-mono-num text-[15px] font-black shrink-0 ${
                        locked ? 'rk-pill-gold' : 'rk-pill-accent'
                      }`}
                    >
                      {String(step.num).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rk-micro font-mono-num uppercase text-[var(--rk-accent)]">
                          SET {step.num} · {step.meta.level}
                        </span>
                      </div>
                      <h3 className="font-display text-base sm:text-[17px] font-extrabold text-[var(--rk-ink)] break-words leading-snug mt-0.5">
                        {step.meta.name} — {qCount || 20} Questions
                      </h3>
                      <p className="text-xs font-semibold text-[var(--rk-muted)] mt-0.5">
                        {markingLabel(step.test)}
                        {step.test.duration_minutes ? ` · ${step.test.duration_minutes} min timed` : ' · 15–20 min sprint'}
                      </p>
                    </div>
                  </div>
                  <AccessPill free={free} hasPass={hasPass} />
                </div>

                {best && pct !== null && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); onViewAttempt?.(best); }}
                      className="pill-mint min-h-[44px] min-w-[44px] px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold inline-flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 size={12} /> Best {pct}% · View Scorecard
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
                  {locked ? (
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => { playChime(); onStartTest?.({ ...step.test, ...accessCtx }, 'practice'); }}
                      className="flex-1 min-h-[46px] rounded-full text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 px-4 shadow-md"
                      style={{
                        background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                        color: '#07090F',
                      }}
                    >
                      <Crown size={15} aria-hidden="true" />
                      <span>Unlock Set {step.num} with RankVolt Pass</span>
                    </m.button>
                  ) : (
                    <>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playTick(); onStartTest?.({ ...step.test, ...accessCtx }, 'practice'); }}
                        className="rk-btn-secondary flex-1 min-h-[46px] rounded-full text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 px-4"
                      >
                        <BookOpen size={15} aria-hidden="true" /> Practice Mode
                      </m.button>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { playTick(); onStartTest?.({ ...step.test, ...accessCtx }, 'timed'); }}
                        className="rk-btn-primary flex-1 min-h-[46px] rounded-full text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 px-4"
                      >
                        <Clock3 size={15} aria-hidden="true" /> Timed Sprint
                      </m.button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  // ---- Subject Tabs + Luxury Chapter Grid ----
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="rk-kicker">Daily practice · 20 questions each</p>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--rk-ink)]">
            Chapter-Wise Mocks
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[var(--rk-muted)] mt-0.5">Pick a chapter, take its 20-question mock, and see your score instantly.</p>
        </div>
        {!hasPass && (
          <span className="rk-pill-gold px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold">
            {freeDrillCount} free drill{freeDrillCount === 1 ? '' : 's'} · Pass for the rest
          </span>
        )}
      </div>

      {subjects.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Subjects">
          {subjects.map((sub) => {
            const active = sub === activeSubject;
            return (
              <button
                key={sub}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { playTick(); setSelectedSubject(sub); setSearchQuery(''); }}
                className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold border transition-all ${
                  contentLang === 'hi' ? 'font-hi' : ''
                } ${
                  active
                    ? 'rk-btn-primary border-transparent shadow-sm'
                    : 'bg-[var(--rk-surface-1)] text-[var(--rk-ink-2)] border-[var(--rk-border-strong)] hover:border-[var(--rk-accent)]'
                }`}
              >
                {localizeSubject(sub, contentLang)}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Luxury Search Bar */}
      <label className="rk-surface-sunken flex items-center gap-2.5 px-4 min-h-[46px] border border-[var(--rk-border-strong)] focus-within:border-[var(--rk-accent)] transition-colors">
        <Search size={15} className="text-[var(--rk-muted)] shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${chapters.length} chapters in ${localizeSubject(activeSubject, contentLang) || exam.name}…`}
          aria-label="Search chapters"
          className="w-full min-h-[44px] bg-transparent text-xs sm:text-sm font-semibold outline-none text-[var(--rk-ink)] placeholder:text-[var(--rk-muted)]"
        />
      </label>

      {/* Chapter Cards */}
      {filteredChapters.length === 0 ? (
        <SculptedEmptyState
          icon={Target}
          title="No chapters match that search"
          body="Clear the filter to see the complete official syllabus."
          actionLabel="Show all chapters"
          onAction={() => setSearchQuery('')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredChapters.map(({ chObj, name: ch, key, idx }) => {
            const chapterNum = idx + 1;
            const list = byChapter.get(key) || [];
            const done = list.filter((t) => attempts.some((a) => a.testId === t.id)).length;
            const totalSlots = list.length > 0 ? Math.max(setsPerChapter, list.length) : 0;
            const freeTests = list.filter((t) => isFreeTest(t, list));
            const freeBlockNumbers = new Set(freeTests.map(derivedBlockNumber));
            const hasFreeStarter = freeTests.length > 0;
            const displayTitle = localizeChapter(ch, contentLang);

            return (
              <m.button
                key={key}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); setSelectedChapter(ch); }}
                className="rk-surface p-4 sm:p-5 rounded-[22px] min-h-[126px] text-left flex flex-col justify-between gap-3.5 transition-all hover:border-[var(--rk-accent-border)] group"
              >
                {/* Top Row: Sculpted 52x52 Index Emblem + Bold Chapter Title */}
                <span className="flex items-start gap-3.5 w-full">
                  <span
                    className={`w-[52px] h-[52px] rounded-[16px] flex flex-col items-center justify-center font-mono-num shrink-0 border shadow-sm ${
                      hasPass || hasFreeStarter
                        ? 'rk-pill-accent border-[var(--rk-accent-border)]'
                        : 'rk-pill-gold border-[var(--rk-gold-border)]'
                    }`}
                  >
                    <span className="rk-micro uppercase opacity-75">
                      CH
                    </span>
                    <span className="text-[16px] font-black leading-tight mt-0.5">
                      {String(chapterNum).padStart(2, '0')}
                    </span>
                  </span>

                  <span className="flex-1 min-w-0">
                    <span
                      className={`block font-display text-[15px] sm:text-base font-extrabold leading-snug text-[var(--rk-ink)] group-hover:text-[var(--rk-accent)] transition-colors ${
                        contentLang === 'hi' ? 'font-hi' : ''
                      }`}
                    >
                      {displayTitle}
                    </span>
                    {contentLang === 'hi' && displayTitle !== ch && (
                      <span className="block text-[var(--rk-type-xs)] font-medium text-[var(--rk-muted)] truncate mt-0.5">
                        {ch}
                      </span>
                    )}
                    <span className="flex flex-wrap items-center gap-1.5 mt-2">
                      {chObj.priority && (
                        <span className="px-2 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold bg-[var(--rk-surface-2)] text-[var(--rk-ink-2)] border border-[var(--rk-border)]">
                          {chObj.priority}
                        </span>
                      )}
                      {list.length === 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold rk-pill-neutral">
                          No published sets
                        </span>
                      ) : hasPass ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold rk-pill-success">
                          All {setsPerChapter} Sets Unlocked
                        </span>
                      ) : hasFreeStarter ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold rk-pill-success">
                          {`${freeTests.length} free set${freeTests.length === 1 ? '' : 's'}`}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold rk-pill-gold inline-flex items-center gap-1">
                          <Lock size={9} /> Pass required
                        </span>
                      )}
                    </span>
                  </span>

                  <span className="w-8 h-8 rounded-full bg-[var(--rk-surface-2)] border border-[var(--rk-border)] flex items-center justify-center shrink-0 text-[var(--rk-muted)] group-hover:text-[var(--rk-accent)] group-hover:border-[var(--rk-accent-border)] transition-all">
                    <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>

                {/* Bottom Row: Mastery bar, one segment per set */}
                <span className="w-full pt-2.5 border-t border-[var(--rk-border)] flex items-center justify-between gap-3">
                  <span className="grid grid-flow-col auto-cols-fr gap-1.5 flex-1">
                    {Array.from({ length: totalSlots }, (_, i) => i + 1).map((slot) => {
                      const completed = slot <= done;
                      const unlockedSlot = hasPass || freeBlockNumbers.has(slot);
                      return (
                        <span
                          key={slot}
                          className="h-2 rounded-full transition-colors"
                          style={{
                            backgroundColor: completed
                              ? 'var(--rk-success)'
                              : unlockedSlot
                              ? 'var(--rk-accent-soft)'
                              : 'var(--rk-surface-3)',
                            border: completed
                              ? '1px solid var(--rk-success)'
                              : unlockedSlot
                              ? '1px solid var(--rk-accent-border)'
                              : '1px solid var(--rk-border)',
                          }}
                        />
                      );
                    })}
                  </span>
                  <span className="font-mono-num text-[var(--rk-type-xs)] font-extrabold text-[var(--rk-muted)] shrink-0">
                    {list.length > 0 ? `${done}/${totalSlots} sets` : 'No published sets'}
                  </span>
                </span>
              </m.button>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 2: PYQ Vault (only explicitly Free rows are unlocked)
// ---------------------------------------------------------------------------

function PyqVault({
  exam, tests, attempts, hasPass, contentLang,
  onStartTest, onViewAttempt,
}) {
  const [subTab, setSubTab] = useState('full');
  const fullPapers = useMemo(() => tests.filter((t) => !isSubjectWisePyq(t)).sort(compareFullPyqs), [tests]);
  const subjectPapers = useMemo(() => tests.filter((t) => isSubjectWisePyq(t)).sort(compareSubjectWisePyqs), [tests]);
  const list = subTab === 'full' ? fullPapers : subjectPapers;
  const freePaperCount = list.filter((test) => isFreeTest(test, tests)).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2" role="tablist" aria-label="PYQ view">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'full'}
            onClick={() => { playTick(); setSubTab('full'); }}
            className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold border transition-all ${
              subTab === 'full'
                ? 'rk-btn-primary border-transparent'
                : 'bg-[var(--rk-surface-1)] text-[var(--rk-ink-2)] border-[var(--rk-border-strong)]'
            }`}
          >
            Full PYQ Papers ({fullPapers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'subject'}
            onClick={() => { playTick(); setSubTab('subject'); }}
            className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold border transition-all ${
              subTab === 'subject'
                ? 'rk-btn-primary border-transparent'
                : 'bg-[var(--rk-surface-1)] text-[var(--rk-ink-2)] border-[var(--rk-border-strong)]'
            }`}
          >
            Subject-wise PYQs ({subjectPapers.length})
          </button>
        </div>
        {!hasPass && (
          <span className="text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)]">
            {freePaperCount} free {subTab === 'full' ? 'full PYQ' : 'subject-wise PYQ'}{freePaperCount === 1 ? '' : 's'} · Remaining papers with Pass
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <SculptedEmptyState
          icon={ScrollText}
          title="Tests coming soon"
          body="Official shift papers appear here as soon as they pass accuracy verification."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {list.map((t) => {
            const { shiftNum } = parseShiftMeta(t);
            const type = subTab === 'full' ? 'pyq_full' : 'pyq_subject';
            const accessCtx = getContentAccessContext(t, { contentType: type });
            const free = isFreeTest(t, tests);
            return (
              <TestCard
                key={t.id}
                test={t}
                examName={exam.name}
                attempts={attempts}
                isFree={free}
                hasPass={hasPass}
                contentLang={contentLang}
                tags={[t.year, shiftNum < 99 ? `Shift ${shiftNum}` : null, 'PYQ']}
                onStart={(item, mode) => onStartTest?.({ ...item, ...accessCtx }, mode)}
                onViewAttempt={onViewAttempt}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 3: Full-Length Mocks (explicit Free flags, not row position)
// ---------------------------------------------------------------------------

function MockList({
  exam, tests, attempts, hasPass, contentLang,
  onStartTest, onViewAttempt,
}) {
  if (tests.length === 0) {
    return (
      <SculptedEmptyState
        icon={FileText}
        title="Tests coming soon"
        body={`Every ${exam.name} full mock matches exact official duration and marking.`}
      />
    );
  }
  const freeMockCount = tests.filter((test) => isFreeTest(test, tests)).length;
  return (
    <section className="space-y-3.5">
      {!hasPass && (
        <div className="rk-surface-sunken px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[var(--rk-ink)]">{freeMockCount} free full mock{freeMockCount === 1 ? '' : 's'} · Start Test anytime</span>
          <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-bold shrink-0">
            {tests.length - freeMockCount} with Pass
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {tests.map((t, idx) => {
          const accessCtx = getContentAccessContext(t, { contentType: 'mock_full' });
          const free = isFreeTest(t, tests);
          return (
            <TestCard
              key={t.id}
              test={t}
              examName={exam.name}
              attempts={attempts}
              isFree={free}
              hasPass={hasPass}
              contentLang={contentLang}
              tags={[`Mock #${idx + 1}`, 'Full CBT']}
              onStart={(item, mode) => onStartTest?.({ ...item, ...accessCtx }, mode)}
              onViewAttempt={onViewAttempt}
            />
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 4: Short Notes (explicit Free flags · Luxury Bilingual KaTeX Reader)
// ---------------------------------------------------------------------------

function NotesPillar({
  exam, notes, registry, bookmarkedNotes, revisedNotes, activeNoteId, setActiveNoteId,
  hasPass, contentLang = 'en', onRequestContentAccess, onToggleBookmark, onToggleRevised,
  onNoteReadComplete, catalogEmpty, isOwner, onOpenOwnerStudio,
}) {
  const [subject, setSubject] = useState('All');
  const [hideTricks, setHideTricks] = useState(false);
  const [readerLang, setReaderLang] = useState(contentLang);

  useEffect(() => { setReaderLang(contentLang); }, [contentLang]);

  // Subjects retain registry order. Within each subject, rows use the same
  // stable created_at/id order as the free-row designation; chapter numbers
  // are display/routing context only, never access evidence.
  const ordered = useMemo(() => {
    const regSubjects = registry?.subjects || [];
    const rowTime = (note) => {
      const parsed = Date.parse(note?.created_at || '');
      return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
    };
    return notes.map((note) => {
      const si = regSubjects.findIndex((s) => normalizeChapterKey(s.name) === normalizeChapterKey(note.subject));
      const chapters = Array.isArray(regSubjects[si]?.chapters) ? regSubjects[si].chapters : [];
      const pos = note.chapter ? chapters.findIndex((c) => matchItemToChapter(note, c, regSubjects[si].name)) : -1;
      const own = Number.isInteger(note.chapter_number) && note.chapter_number > 0 ? note.chapter_number : null;
      // Never turn an unmatched row's filtered position into a chapter number:
      // that could accidentally make paid legacy content look free.
      return { note, chapterNum: pos >= 0 ? pos + 1 : own, rank: si < 0 ? regSubjects.length : si };
    }).sort((a, b) => a.rank - b.rank
      || rowTime(a.note) - rowTime(b.note)
      || String(a.note.id || '').localeCompare(String(b.note.id || '')));
  }, [notes, registry]);

  const subjects = useMemo(() => ['All', ...new Set(ordered.map(({ note }) => note.subject).filter(Boolean))], [ordered]);

  const filtered = useMemo(
    () => (subject === 'All' ? ordered : ordered.filter(({ note }) => note.subject === subject)),
    [ordered, subject]
  );

  // A locked deep link must not open the reader even if a stale client still
  // has the note id. Paid listings remain visible below with their Pass gate.
  const activeNote = useMemo(() => {
    const note = notes.find((n) => n.id === activeNoteId) || null;
    return note && (hasPass || isFreeTest(note)) ? note : null;
  }, [notes, activeNoteId, hasPass]);

  // ---- Luxury Short Note Reader ----
  if (activeNote) {
    const bookmarked = (bookmarkedNotes || []).includes(activeNote.id);
    const revised = (revisedNotes || []).includes(activeNote.id);
    const localizedChapter = localizeChapter(activeNote.chapter || activeNote.title, readerLang);
    const localizedSub = localizeSubject(activeNote.subject, readerLang);

    return (
      <article className="space-y-4">
        <div className="rk-foil-slab p-5 sm:p-6 flex flex-wrap items-center gap-3" style={{ backgroundColor: '#070B14', color: '#FAF8F4' }}>
          <button
            type="button"
            onClick={() => { playTick(); setActiveNoteId?.(null); }}
            aria-label="Back to notes list"
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-white/10 text-white border border-white/15 hover:bg-white/15"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0">
            <p className={`font-mono-num text-[#FAEAAC] ${readerLang === 'hi' ? 'rk-lang-hi text-[var(--rk-type-xs)]' : 'rk-micro uppercase'}`}>
              {localizedSub || exam.name} · SHORT NOTES
            </p>
            <h2 className={`font-display text-lg sm:text-xl font-extrabold text-white break-words ${readerLang === 'hi' ? 'font-hi' : ''}`}>
              {localizedChapter}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { playTick(); setReaderLang((l) => (l === 'hi' ? 'en' : 'hi')); }}
              aria-label="Toggle note language"
              className="h-11 min-w-[44px] px-3 rounded-full text-xs font-extrabold bg-white/10 text-[#FAEAAC] border border-[#E6BE73]/35 hover:bg-white/15"
            >
              {readerLang === 'hi' ? 'EN' : 'हिंदी'}
            </button>
            <button
              type="button"
              onClick={() => { playTick(); setHideTricks((v) => !v); }}
              aria-label={hideTricks ? 'Show memory tricks' : 'Hide memory tricks for active recall'}
              className="w-11 h-11 rounded-full flex items-center justify-center bg-white/10 text-white border border-white/15 hover:bg-white/15"
            >
              {hideTricks ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button
              type="button"
              onClick={() => { playTick(); onToggleBookmark?.(activeNote.id); }}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark note'}
              className={`w-11 h-11 rounded-full flex items-center justify-center border ${
                bookmarked ? 'bg-[#E6BE73] text-[#07090F] border-[#E6BE73]' : 'bg-white/10 text-white border-white/15'
              }`}
            >
              {bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            </button>
          </div>
        </div>

        <NoteBody note={activeNote} lang={readerLang} hideTricks={hideTricks} />

        <m.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            if (!revised) { playSuccess(); onNoteReadComplete?.(activeNote.id); } else playTick();
            onToggleRevised?.(activeNote.id);
          }}
          className={`w-full min-h-[50px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 ${
            revised ? 'rk-btn-secondary' : 'rk-btn-primary shadow-xl'
          }`}
        >
          <CheckCircle2 size={17} aria-hidden="true" />
          {revised ? 'Marked Revised ✓ (tap to undo)' : 'Mark Chapter Revised (+15 XP)'}
        </m.button>
      </article>
    );
  }

  // ---- Notes List ----
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="rk-kicker">Pattern, Tricks &amp; Traps</p>
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--rk-ink)]">
            Chapter-wise Short Notes
          </h2>
        </div>
        {!hasPass && (
          <span className="text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)]">
            First 5 published rows per subject are free · Pass unlocks the rest
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => {
            const active = s === subject;
            return (
              <button
                key={s}
                type="button"
                onClick={() => { playTick(); setSubject(s); }}
                className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold border transition-all ${
                  contentLang === 'hi' ? 'font-hi' : ''
                } ${
                  active
                    ? 'rk-btn-primary border-transparent'
                    : 'bg-[var(--rk-surface-1)] text-[var(--rk-ink-2)] border-[var(--rk-border-strong)]'
                }`}
              >
                {s === 'All' ? 'All Subjects' : localizeSubject(s, contentLang)}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        catalogEmpty && notes.length === 0 ? (
          <CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
        ) : (
          <SculptedEmptyState
            icon={BookOpen}
            title="No short notes in this subject yet"
            body="Key points, short tricks and exam traps appear here chapter by chapter."
          />
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map(({ note, chapterNum }) => {
            const accessCtx = getContentAccessContext(note, {
              contentType: 'note',
              ...(chapterNum ? { chapterNumber: chapterNum, chapter_number: chapterNum } : {}),
            });
            const free = isFreeTest(note);
            const locked = !hasPass && !free;
            const revised = (revisedNotes || []).includes(note.id);
            const displayChapter = localizeChapter(note.chapter || note.title, contentLang);

            return (
              <m.button
                key={note.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => {
                  playTick();
                  if (onRequestContentAccess && !onRequestContentAccess(note, accessCtx)) return;
                  setActiveNoteId?.(note.id);
                }}
                className={`rk-surface min-h-[44px] p-4 text-left flex items-center gap-3.5 transition-all group ${
                  locked ? 'border-[var(--rk-gold-border)]' : 'hover:border-[var(--rk-accent-border)]'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-[14px] flex items-center justify-center font-mono-num text-xs font-black shrink-0 ${
                    revised ? 'pill-mint' : locked ? 'rk-pill-gold' : 'rk-pill-accent'
                  }`}
                >
                  {revised ? <Check size={16} /> : chapterNum ? String(chapterNum).padStart(2, '0') : '—'}
                </span>

                <span className="flex-1 min-w-0">
                  <span className={`block font-display text-sm font-extrabold truncate text-[var(--rk-ink)] group-hover:text-[var(--rk-accent)] transition-colors ${contentLang === 'hi' ? 'font-hi' : ''}`}>
                    {displayChapter}
                  </span>
                  <span className={`block text-[var(--rk-type-xs)] font-semibold mt-0.5 text-[var(--rk-muted)] ${contentLang === 'hi' ? 'font-hi' : ''}`}>
                    {[localizeSubject(note.subject, contentLang), `${(note.sections || []).length} concepts`, revised ? 'Revised' : null].filter(Boolean).join(' · ')}
                  </span>
                </span>

                <AccessPill free={free} hasPass={hasPass} />
              </m.button>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 5: Flashcards (Starter Decks Free · Luxury 3D Bilingual Flip Deck)
// ---------------------------------------------------------------------------

function cardText(side, lang = 'en') {
  if (!side) return '';
  if (typeof side === 'string') return side;
  return side[lang] || side.en || side.hi || '';
}

function FlashcardsPillar({
  exam, decks, loading, hasPass, contentLang = 'en', accountKey = '', onRequestContentAccess, showToast,
}) {
  const [activeDeckId, setActiveDeckId] = useState(null);
  const [cardLang, setCardLang] = useState(contentLang);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [progress, setProgress] = useState(() => loadFlashProgress(accountKey));
  const progressAccountRef = useRef(accountKey);
  const progressRef = useRef(progress);
  progressAccountRef.current = accountKey;
  progressRef.current = progress;

  useEffect(() => { setCardLang(contentLang); }, [contentLang]);
  useEffect(() => {
    // A different signed-in identity must never inherit the previous user's
    // mastery, deck position, or a pending optimistic rollback.
    setProgress(loadFlashProgress(accountKey));
    setActiveDeckId(null);
    setIndex(0);
    setFlipped(false);
  }, [accountKey]);

  const activeDeck = useMemo(() => decks.find((d) => d.id === activeDeckId) || null, [decks, activeDeckId]);
  // A paid deck already open when Pass expires must not keep rendering its
  // cached cards while the free-only network refresh is still in flight.
  const activeDeckAccessible = activeDeck && (hasPass || isFreeTest(activeDeck));
  const freeDeckCount = decks.filter((deck) => isFreeTest(deck)).length;

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="status" aria-label="Loading flashcards">
        <div className="rk-skeleton h-24" />
        <div className="rk-skeleton h-24" />
      </div>
    );
  }

  if (activeDeckAccessible) {
    const cards = Array.isArray(activeDeck.cards) ? activeDeck.cards : [];
    const card = cards[index];
    const masteredCount = cards.filter((c) => progress[cardKey(activeDeck.id, c.id)] === 'got_it').length;

    const mark = (status) => {
      if (!card) return;
      if (status === 'got_it') playSuccess(); else playTick();
      const localKey = cardKey(activeDeck.id, card.id);
      const previousValue = progress[localKey];
      const next = { ...progress, [localKey]: status };
      progressRef.current = next;
      setProgress(next);
      saveFlashProgress(next, accountKey);
      // Optimistic with rollback: syncDeckProgress is tri-state — false means
      // the cloud write failed (restore prior progress), null means skipped
      // for guests/offline (local progress stands). Never let a late response
      // from another account (or a newer card tap) overwrite this user's state.
      const rollback = () => {
        if (progressAccountRef.current !== accountKey) return;
        const current = progressRef.current;
        if (current[localKey] !== status) return;
        const restored = { ...current };
        if (previousValue === undefined) delete restored[localKey];
        else restored[localKey] = previousValue;
        progressRef.current = restored;
        setProgress(restored);
        saveFlashProgress(restored, accountKey);
        showToast?.('Could not sync this flashcard — progress reverted. Check your connection and try again.', 'error');
      };
      void syncDeckProgress({ deckId: activeDeck.id, cardId: card.id, status, accountKey }).then((ok) => {
        if (ok === false) rollback();
      }).catch(rollback);
      setFlipped(false);
      if (index + 1 < cards.length) setIndex(index + 1);
      else showToast?.(`Deck finished! ${masteredCount + (status === 'got_it' ? 1 : 0)}/${cards.length} mastered.`, 'success');
    };

    return (
      <section className="space-y-4 max-w-2xl mx-auto">
        <div className="rk-surface p-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => { playTick(); setActiveDeckId(null); setIndex(0); setFlipped(false); }}
            aria-label="Back to flashcard decks"
            className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center shrink-0"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className={`font-display text-sm sm:text-base font-extrabold truncate text-[var(--rk-ink)] ${cardLang === 'hi' ? 'font-hi' : ''}`}>
              {localizeChapter(activeDeck.title, cardLang)}
            </h2>
            <p className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[var(--rk-muted)]">
              Card {Math.min(index + 1, cards.length)} / {cards.length} · {masteredCount} mastered
            </p>
          </div>
          <button
            type="button"
            onClick={() => { playTick(); setCardLang((l) => (l === 'hi' ? 'en' : 'hi')); }}
            className="h-11 min-w-[44px] px-3 rounded-full rk-pill-gold text-xs font-extrabold"
          >
            {cardLang === 'hi' ? 'EN' : 'हिंदी'}
          </button>
          <button
            type="button"
            onClick={() => { playTick(); setIndex(0); setFlipped(false); }}
            aria-label="Restart deck"
            className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        {/* Luxury 3D Specular Flip Card */}
        {card ? (
          <div style={{ perspective: '1200px' }}>
            <m.button
              type="button"
              onClick={() => { playChime(); setFlipped((f) => !f); }}
              aria-label={flipped ? 'Show question side' : 'Reveal answer'}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full min-h-[260px] rounded-[28px] relative cursor-pointer text-center"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Front Face (Platinum Crystal) */}
              <div
                className="rk-surface absolute inset-0 rounded-[28px] p-6 sm:p-8 flex flex-col items-center justify-center gap-3 border-2 border-[var(--rk-accent-border)]"
                style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              >
                <span className="rk-pill-accent px-3 py-1 rounded-full rk-micro font-mono-num uppercase">
                  PROMPT · TAP TO FLIP
                </span>
                <div className={`font-display text-lg sm:text-xl font-extrabold leading-relaxed text-[var(--rk-ink)] ${cardLang === 'hi' ? 'font-hi' : ''}`}>
                  <RichMathText text={cardText(card.front, cardLang)} />
                </div>
                {card.tag && (
                  <span className="rk-micro font-mono-num text-[var(--rk-muted)] uppercase">
                    {card.tag}
                  </span>
                )}
              </div>

              {/* Back Face (NOVA Obsidian + Champagne Gold) */}
              <div
                className="rk-foil-slab absolute inset-0 rounded-[28px] p-6 sm:p-8 flex flex-col items-center justify-center gap-3"
                style={{
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  backgroundColor: '#070B14',
                  color: '#FAF8F4',
                }}
              >
                <span className="px-3 py-1 rounded-full rk-micro font-mono-num uppercase bg-[#E6BE73]/20 text-[#FAEAAC] border border-[#E6BE73]/40">
                  ANSWER &amp; MEMORY HOOK
                </span>
                <div className={`font-display text-lg sm:text-xl font-extrabold leading-relaxed text-white ${cardLang === 'hi' ? 'font-hi' : ''}`}>
                  <RichMathText text={cardText(card.back, cardLang)} />
                </div>
                {card.hint && (
                  <p className={`text-xs font-semibold text-[#FAEAAC]/90 max-w-md ${cardLang === 'hi' ? 'font-hi' : ''}`}>
                    {cardText(card.hint, cardLang)}
                  </p>
                )}
              </div>
            </m.button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => mark('again')}
            className="rk-btn-secondary min-h-[48px] rounded-full text-xs sm:text-sm font-extrabold"
          >
            Revise Again
          </m.button>
          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => mark('got_it')}
            className="rk-btn-primary min-h-[48px] rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Check size={16} aria-hidden="true" /> Mastered It
          </m.button>
        </div>
      </section>
    );
  }

  // ---- Deck Picker ----
  if (decks.length === 0) {
    return (
      <SculptedEmptyState
        icon={Sparkles}
        title="Decks coming soon"
        body={`High-yield formula, vocab, and static-GK decks for ${exam.name} will appear here.`}
      />
    );
  }

  return (
    <section className="space-y-3.5">
      {!hasPass && (
        <div className="rk-surface-sunken px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[var(--rk-ink)]">{freeDeckCount} free deck{freeDeckCount === 1 ? '' : 's'} · first 5 rows per subject</span>
          <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-bold shrink-0">
            {decks.length - freeDeckCount} with Pass
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {decks.map((d) => {
          const cards = Array.isArray(d.cards) ? d.cards : [];
          const done = cards.filter((c) => progress[cardKey(d.id, c.id)] === 'got_it').length;
          const accessCtx = getContentAccessContext(d, { contentType: 'deck' });
          const free = isFreeTest(d);
          const locked = !hasPass && !free;

          return (
            <m.button
              key={d.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={() => {
                playTick();
                if (onRequestContentAccess && !onRequestContentAccess(d, accessCtx)) return;
                setActiveDeckId(d.id);
                setIndex(0);
                setFlipped(false);
              }}
              className={`rk-surface min-h-[44px] p-4 text-left flex items-center gap-3.5 transition-all group ${
                locked ? 'border-[var(--rk-gold-border)]' : 'hover:border-[var(--rk-accent-border)]'
              }`}
            >
              <span className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${locked ? 'rk-pill-gold' : 'rk-pill-accent'}`}>
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <span className="flex-1 min-w-0">
                <span className={`block font-display text-sm font-extrabold truncate text-[var(--rk-ink)] group-hover:text-[var(--rk-accent)] transition-colors ${contentLang === 'hi' ? 'font-hi' : ''}`}>
                  {localizeChapter(d.title, contentLang)}
                </span>
                <span className="block text-[var(--rk-type-xs)] font-semibold mt-0.5 text-[var(--rk-muted)]">
                  {localizeSubject(d.subject, contentLang)} · {done}/{cards.length} mastered
                </span>
              </span>
              <AccessPill free={free} hasPass={hasPass} />
              <ArrowRight size={15} className="text-[var(--rk-muted)] shrink-0" aria-hidden="true" />
            </m.button>
          );
        })}
      </div>
    </section>
  );
}
