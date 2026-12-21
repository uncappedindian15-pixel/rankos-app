/**
 * RankVolt — Exam Workspace (Phase 2): the 5 study pillars in Tactile Soft-UI.
 *
 *   1. Chapter-Wise 20-Q Blocks — mastery ladder, Practice / Timed Sprint modes
 *   2. PYQ Vault — full papers (year/shift) + subject-wise PYQs
 *   3. Full-Length Mocks — exact pattern & marking badges
 *   4. Short Notes — KaTeX reader, PYQ traps, Mark Revised (IDB-cached upstream)
 *   5. Flashcards — 3D flip decks (IDB-cached, Revise Again / Got It loop)
 *
 * Replaces the extracted ExamDetailScreen. Data arrives via props from App
 * (tests/notes already IDB-cached by dbService; decks via data/decks.js).
 * Future columns (block_number/content_type/is_free) are read when present
 * and derived from legacy title/id patterns otherwise.
 */
import { useEffect, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import {
  Layers, BookOpen, FileText, ScrollText, Sparkles, Play, Clock3,
  ChevronLeft, ChevronRight, Search, Bookmark, BookmarkCheck, Check,
  CheckCircle2, Eye, EyeOff, Lightbulb, AlertTriangle, Lock, RotateCcw, Target,
} from 'lucide-react';
import { PAPERS } from '../../core/exams.js';
import {
  CHAPTER_SET_LADDER, getChapterRegistryForExam, getRegistryChaptersTotal,
  matchItemToChapter, normalizeChapterKey, extractChapterSetNumber,
} from '../../core/syllabi.js';
import {
  isSubjectWisePyq, compareSubjectWisePyqs, compareFullPyqs, formatCleanTestTitle,
  getMockType, parseShiftMeta,
} from '../../core/examHelpers.js';
import { getEffectiveMarking, getTestQuestionCount } from '../../core/marking.js';
import { AnimatedProgressRing, CatalogEmptyState, SculptedEmptyState } from '../../design-system/primitives.jsx';
import { RichMathText } from '../../shared/content.jsx';
import { formatCount } from '../../shared/testUtils.js';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';
import { fetchDecks, loadFlashProgress, saveFlashProgress, cardKey, syncDeckProgress } from '../../data/decks.js';

// ---------------------------------------------------------------------------
// Small shared bits
// ---------------------------------------------------------------------------

function derivedBlockNumber(test) {
  if (typeof test?.block_number === 'number' && test.block_number > 0) return test.block_number;
  return extractChapterSetNumber(test);
}

function isFreeTest(test, blockNum) {
  if (test?.is_free === true) return true;
  return blockNum === 1; // Block 1 is the free starter everywhere (Phase 4 gates the rest)
}

function markingLabel(test) {
  const mk = getEffectiveMarking(test);
  return mk.negative > 0 ? `+${mk.positive} / −${mk.negative}` : `+${mk.positive} · no negative`;
}

function bestAttemptFor(testId, attempts) {
  const list = (attempts || []).filter((a) => a.testId === testId);
  if (list.length === 0) return null;
  return list.reduce((best, a) => {
    const acc = Number(a.accuracy ?? a.scorePct) || 0;
    const bestAcc = Number(best?.accuracy ?? best?.scorePct) || 0;
    return acc > bestAcc ? a : best;
  }, list[0]);
}

function attemptPct(attempt) {
  if (!attempt) return null;
  const v = Number(attempt.accuracy ?? attempt.scorePct);
  return Number.isFinite(v) ? Math.round(v) : null;
}

function FreeProBadge({ free }) {
  return free ? (
    <span className="rv-access-badge rv-access-free shrink-0" style={{ minHeight: 26, padding: '2px 10px', fontSize: 10 }}>FREE</span>
  ) : (
    <span className="rv-access-badge rv-access-pro shrink-0" style={{ minHeight: 26, padding: '2px 10px', fontSize: 10 }}>
      <Lock size={11} aria-hidden="true" /> PRO
    </span>
  );
}

// ---------------------------------------------------------------------------
// Test card (shared by Blocks / PYQ / Mocks)
// ---------------------------------------------------------------------------

function TestCard({ test, examName, attempts, tags = [], isFree, onStart, onViewAttempt, modeOptions }) {
  const best = bestAttemptFor(test.id, attempts);
  const pct = attemptPct(best);
  const qCount = getTestQuestionCount(test);
  const modes = modeOptions || ['practice', 'timed'];
  return (
    <article className="rk-raised p-4 space-y-2.5">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-extrabold leading-snug break-words" style={{ color: 'var(--rk-ink)' }}>
            {formatCleanTestTitle(test.title, examName)}
          </h3>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>
            {[qCount ? `${qCount} Qs` : null, test.duration_minutes ? `${test.duration_minutes} min` : null,
              test.subject, test.chapter].filter(Boolean).join(' · ')}
          </p>
        </div>
        {typeof isFree === 'boolean' ? <FreeProBadge free={isFree} /> : null}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rk-chip-soft" style={{ minHeight: 26, padding: '2px 10px', fontSize: 10.5 }}>{markingLabel(test)}</span>
        {tags.filter(Boolean).map((tag) => (
          <span key={tag} className="rk-chip-soft" style={{ minHeight: 26, padding: '2px 10px', fontSize: 10.5 }}>{tag}</span>
        ))}
        {best && pct !== null ? (
          <button
            type="button"
            onClick={() => { playTick(); onViewAttempt?.(best); }}
            className="rk-chip-soft rk-focus-ring"
            style={{ minHeight: 26, padding: '2px 10px', fontSize: 10.5 }}
            aria-label={`View scorecard, best ${pct} percent`}
          >
            Best {pct}%
          </button>
        ) : null}
      </div>
      <div className="flex gap-2 pt-0.5">
        {modes.includes('practice') ? (
          <button
            type="button"
            onClick={() => { playTick(); onStart?.(test, 'practice'); }}
            className="rk-btn-secondary rk-press rk-focus-ring flex-1 min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <BookOpen size={14} aria-hidden="true" /> Practice
          </button>
        ) : null}
        {modes.includes('timed') ? (
          <button
            type="button"
            onClick={() => { playTick(); onStart?.(test, 'timed'); }}
            className="rk-btn-primary rk-press rk-focus-ring flex-1 min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Play size={14} aria-hidden="true" /> {modes.length === 1 ? 'Start' : 'Timed Sprint'}
          </button>
        ) : null}
      </div>
    </article>
  );
}

function EmptyCard({ isOwner, onOpenOwnerStudio }) {
  return (
    <div className="rk-raised">
      <CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Workspace shell
// ---------------------------------------------------------------------------

const PILLARS = [
  { id: 'blocks', label: 'Blocks', icon: Layers },
  { id: 'pyq', label: 'PYQ Vault', icon: BookOpen },
  { id: 'mocks', label: 'Full Mocks', icon: FileText },
  { id: 'notes', label: 'Notes', icon: ScrollText },
  { id: 'cards', label: 'Flashcards', icon: Sparkles },
];

export function ExamWorkspace({
  exam, registerBackHandler, onBackDepthChange,
  tests = [], notes = [], attempts = [], bookmarkedNotes = [], revisedNotes = [],
  catalogEmpty = false, isOwner = false, onOpenOwnerStudio,
  onToggleBookmark, onToggleRevised, showToast,
  innerTab = 'mock', setInnerTab, initialFolder, externalJump = null,
  activeNoteId, setActiveNoteId,
  onBack, onStartTest, onViewAttempt, onNoteReadComplete, onRequestContentAccess,
}) {
  const [folder, setFolder] = useState(initialFolder === 'full' ? 'full' : 'chapter');
  const [blockJump, setBlockJump] = useState(null); // {subject, slug} from Notes "Practice this chapter"
  // Scorecard radar deep-link (Phase 3): land on Blocks at a subject/chapter.
  useEffect(() => {
    if (externalJump?.subject && (!externalJump.examId || externalJump.examId === exam?.id)) {
      setFolder('chapter');
      setBlockJump({ subject: externalJump.subject, slug: externalJump.slug || null });
    }
  }, [externalJump, exam?.id]);
  const pillar = innerTab === 'notes' ? 'notes'
    : innerTab === 'cards' ? 'cards'
    : innerTab === 'pyq' ? 'pyq'
    : folder === 'full' ? 'mocks' : 'blocks';

  const registry = useMemo(() => getChapterRegistryForExam(exam?.id), [exam?.id]);
  const totalChapters = useMemo(() => getRegistryChaptersTotal(registry), [registry]);

  const chapterTests = useMemo(
    () => tests.filter((t) => t.category === 'Mock' && getMockType(t) !== 'full' && t.content_type !== 'mock_full'),
    [tests]
  );
  const pyqTests = useMemo(() => tests.filter((t) => t.category === 'PYQ'), [tests]);
  const fullMocks = useMemo(
    () => tests.filter((t) => t.content_type === 'mock_full' || (t.category === 'Mock' && getMockType(t) === 'full')),
    [tests]
  );

  const completedCount = useMemo(() => {
    const done = new Set((attempts || []).map((a) => a.testId));
    return tests.filter((t) => done.has(t.id)).length;
  }, [tests, attempts]);
  const completionPct = tests.length > 0 ? Math.round((completedCount / tests.length) * 100) : 0;

  const goPillar = (id) => {
    playTick();
    if (id === 'blocks') { setFolder('chapter'); setInnerTab?.('mock'); }
    else if (id === 'mocks') { setFolder('full'); setInnerTab?.('mock'); }
    else if (id === 'pyq') setInnerTab?.('pyq');
    else if (id === 'notes') setInnerTab?.('notes');
    else if (id === 'cards') setInnerTab?.('cards');
  };

  const pillarCounts = {
    blocks: chapterTests.length,
    pyq: pyqTests.length,
    mocks: fullMocks.length,
    notes: notes.length,
    cards: null,
  };
  const pillarLabel = (p) => (pillarCounts[p.id] !== null ? `${p.label} (${pillarCounts[p.id]})` : p.label);

  return (
    <div className="rv-exam-workspace space-y-4">
      {/* Header */}
      <header className="rv-workspace-header rk-raised p-4 flex items-start gap-3">
        <button
          type="button"
          onClick={() => { playTick(); onBack?.(); }}
          aria-label="Back to Home"
          className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center shrink-0"
        >
          <ChevronLeft size={19} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-xl font-extrabold leading-tight break-words" style={{ color: 'var(--rk-ink)' }}>
            {exam?.name}
          </h1>
          <p className="text-[11px] font-bold leading-snug mt-0.5 break-words" style={{ color: 'var(--rk-muted)' }}>
            {registry?.patternTag || exam?.tagline || exam?.fullName}
          </p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--rk-muted)' }}>
            {completedCount}/{tests.length} papers completed{totalChapters ? ` · ${totalChapters} chapters` : ''}
          </p>
        </div>
        <AnimatedProgressRing percentage={completionPct} size={52} strokeWidth={5} label="" />
      </header>

      {/* Pillar tabs */}
      <nav className="rk-exam-switcher" aria-label="Study pillars">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          const active = pillar === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active ? 'true' : undefined}
              onClick={() => goPillar(p.id)}
              className="rk-exam-chip rk-focus-ring inline-flex items-center gap-1.5"
            >
              <Icon size={15} aria-hidden="true" /> {pillarLabel(p)}
            </button>
          );
        })}
      </nav>

      {pillar === 'blocks' && (
        <BlocksPillar
          key={blockJump ? `${blockJump.subject}|${blockJump.slug}` : 'blocks'}
          initialSubject={blockJump?.subject || null} initialSlug={blockJump?.slug || null}
          exam={exam} registry={registry} tests={chapterTests} attempts={attempts}
          registerBackHandler={registerBackHandler} onBackDepthChange={onBackDepthChange}
          isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest} onViewAttempt={onViewAttempt} showToast={showToast}
        />
      )}
      {pillar === 'pyq' && (
        <PyqVault
          exam={exam} tests={pyqTests} attempts={attempts}
          isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest} onViewAttempt={onViewAttempt}
        />
      )}
      {pillar === 'mocks' && (
        <MockList
          exam={exam} tests={fullMocks} attempts={attempts}
          isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio}
          onStartTest={onStartTest} onViewAttempt={onViewAttempt}
        />
      )}
      {pillar === 'notes' && (
        <NotesPillar
          exam={exam} registry={registry} notes={notes}
          bookmarkedNotes={bookmarkedNotes} revisedNotes={revisedNotes}
          activeNoteId={activeNoteId} setActiveNoteId={setActiveNoteId}
          registerBackHandler={registerBackHandler} onBackDepthChange={onBackDepthChange}
          isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio}
          onToggleBookmark={onToggleBookmark} onToggleRevised={onToggleRevised}
          onNoteReadComplete={onNoteReadComplete}
          onRequestContentAccess={onRequestContentAccess}
          onPracticeChapter={(subjectName, slug) => {
            setBlockJump({ subject: subjectName, slug });
            setFolder('chapter');
            setInnerTab?.('mock');
          }}
        />
      )}
      {pillar === 'cards' && (
        <FlashcardsPillar exam={exam} showToast={showToast} onRequestContentAccess={onRequestContentAccess} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pillar 1 — Chapter-wise 20-Q Blocks
// ---------------------------------------------------------------------------

function BlocksPillar({
  exam, registry, tests, attempts, registerBackHandler, onBackDepthChange,
  isOwner, onOpenOwnerStudio, onStartTest, onViewAttempt,
  initialSubject = null, initialSlug = null,
}) {
  const [mode, setMode] = useState('practice'); // 'practice' | 'sprint'
  const [subject, setSubject] = useState(initialSubject);
  const [chapterSlug, setChapterSlug] = useState(initialSlug);
  const [search, setSearch] = useState('');

  useEffect(() => {
    onBackDepthChange?.(chapterSlug ? 2 : subject ? 1 : 0);
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (chapterSlug) { setChapterSlug(null); return true; }
      if (subject) { setSubject(null); return true; }
      return false;
    });
  }, [chapterSlug, subject, registerBackHandler, onBackDepthChange]);

  const matchesChapter = (test, chapterObj, subjectName) => matchItemToChapter(test, chapterObj, subjectName);

  const chapterBlocks = useMemo(() => {
    if (!registry) return [];
    return registry.subjects.map((s) => {
      const chapters = s.chapters.map((ch) => {
        const items = tests.filter((t) => matchesChapter(t, ch, s.name));
        const doneIds = new Set(attempts.filter((a) => items.some((t) => t.id === a.testId)).map((a) => a.testId));
        return { ...ch, items, doneCount: doneIds.size };
      });
      return { ...s, chapters, doneCount: chapters.reduce((a, c) => a + c.doneCount, 0) };
    });
  }, [registry, tests, attempts]);

  const activeSubject = chapterBlocks.find((s) => s.name === subject) || null;
  const activeChapter = activeSubject?.chapters.find((c) => c.slug === chapterSlug) || null;

  // Tests that match no registry chapter (safety net for ad-hoc deploys)
  const unmatched = useMemo(() => {
    if (!registry) return tests;
    return tests.filter((t) => !registry.subjects.some((s) => s.chapters.some((c) => matchesChapter(t, c, s.name))));
  }, [registry, tests]);

  const modeToggle = (
    <div className="rk-inset rounded-full p-1 grid grid-cols-2 gap-1" role="tablist" aria-label="Block mode">
      {[['practice', 'Practice', 'Instant solutions'], ['sprint', 'Timed Sprint', 'Race the clock']].map(([id, label]) => (
        <button
          key={id} type="button" role="tab" aria-selected={mode === id}
          onClick={() => { playTick(); setMode(id); }}
          className="rk-press rk-focus-ring min-h-[44px] rounded-full text-xs font-extrabold"
          style={mode === id ? { background: 'var(--rk-action)', color: 'var(--rk-action-text)' } : { color: 'var(--rk-muted)' }}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (activeChapter && activeSubject) {
    const ladderRows = CHAPTER_SET_LADDER.map((step) => {
      const test = activeChapter.items.find((t) => derivedBlockNumber(t) === step.num);
      return { step, test };
    });
    const extraBlocks = activeChapter.items.filter((t) => {
      const n = derivedBlockNumber(t);
      return !(n >= 1 && n <= 5);
    });
    return (
      <section className="space-y-3" aria-label={`${activeChapter.name} blocks`}>
        <button type="button" onClick={() => { playTick(); setChapterSlug(null); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5">
          <ChevronLeft size={15} aria-hidden="true" /> {activeSubject.name}
        </button>
        <div>
          <h2 className="font-display text-lg font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{activeChapter.name}</h2>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>
            20-question blocks · {activeChapter.doneCount} completed · {mode === 'practice' ? 'Practice mode — solutions after every answer' : 'Timed Sprint — full clock, race mode'}
          </p>
        </div>
        {modeToggle}
        {ladderRows.map(({ step, test }) => {
          if (!test) {
            return (
              <div key={step.num} className="rk-inset p-4 flex items-center gap-3 opacity-80">
                <span className="font-mono-num text-sm font-extrabold w-8 shrink-0" style={{ color: 'var(--rk-muted)' }}>B{step.num}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-extrabold" style={{ color: 'var(--rk-ink)' }}>Block {step.num} · {step.level}</span>
                  <span className="block text-[11px]" style={{ color: 'var(--rk-muted)' }}>Coming soon</span>
                </span>
                <FreeProBadge free={step.num === 1} />
              </div>
            );
          }
          const best = bestAttemptFor(test.id, attempts);
          const pct = attemptPct(best);
          return (
            <div key={step.num} className="space-y-1.5">
              <p className="text-[11px] font-extrabold px-1" style={{ color: 'var(--rk-muted)' }}>
                Block {step.num} · {step.level}
                {pct !== null ? ` · best ${pct}%${pct >= 70 ? ' · mastered' : ''}` : ''}
              </p>
              <TestCard
                test={test} examName={exam?.name} attempts={attempts}
                isFree={isFreeTest(test, step.num)}
                modeOptions={mode === 'practice' ? ['practice'] : ['timed']}
                onStart={onStartTest} onViewAttempt={onViewAttempt}
                tags={[]}
              />
            </div>
          );
        })}
        {extraBlocks.map((test) => (
          <TestCard key={test.id} test={test} examName={exam?.name} attempts={attempts} isFree={test.is_free === true}
            modeOptions={mode === 'practice' ? ['practice'] : ['timed']} onStart={onStartTest} onViewAttempt={onViewAttempt} />
        ))}
        {activeChapter.items.length === 0 ? <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /> : null}
      </section>
    );
  }

  if (activeSubject) {
    const q = search.trim().toLowerCase();
    const visible = activeSubject.chapters.filter((c) => !q || c.name.toLowerCase().includes(q) || normalizeChapterKey(c.name).includes(normalizeChapterKey(q)));
    return (
      <section className="space-y-3" aria-label={`${activeSubject.name} chapters`}>
        <button type="button" onClick={() => { playTick(); setSubject(null); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5">
          <ChevronLeft size={15} aria-hidden="true" /> All subjects
        </button>
        <div>
          <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>{activeSubject.name}</h2>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>{activeSubject.chapters.length} chapters · pick a chapter to open its 20-Q blocks</p>
        </div>
        <div className="rk-inset rounded-full flex items-center gap-2 px-4 min-h-[48px]">
          <Search size={16} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeSubject.name} chapters…`} aria-label="Search chapters"
            className="flex-1 min-w-0 bg-transparent outline-none text-sm font-bold"
            style={{ color: 'var(--rk-ink)' }}
          />
        </div>
        <div className="space-y-2">
          {visible.map((ch) => (
            <button
              key={ch.slug} type="button"
              onClick={() => { playTick(); setChapterSlug(ch.slug); }}
              className="rk-press rk-focus-ring rk-raised w-full p-4 flex items-center gap-3 text-left min-h-[64px]"
              aria-label={`${ch.name}, ${ch.doneCount} blocks completed`}
            >
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{ch.name}</span>
                <span className="block text-[11px] mt-0.5" style={{ color: 'var(--rk-muted)' }}>
                  {[ch.priority ? `${ch.priority} priority` : null, ch.pyqs || null, `${ch.doneCount} blocks done`].filter(Boolean).join(' · ')}
                </span>
              </span>
              <ChevronRight size={17} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
            </button>
          ))}
          {visible.length === 0 ? <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /> : null}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Chapter blocks">
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>Chapter-Wise 20-Q Blocks</h2>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>
            Bite-size mastery ladder · Block 1 free in every chapter
          </p>
        </div>
      </div>
      {modeToggle}
      <div className="grid sm:grid-cols-2 gap-3">
        {chapterBlocks.map((s) => {
          const live = s.chapters.filter((c) => c.items.length > 0).length;
          return (
            <button
              key={s.name} type="button"
              onClick={() => { playTick(); setSubject(s.name); }}
              className="rk-press rk-focus-ring rk-raised w-full p-4 text-left min-h-[96px] flex flex-col gap-1"
              aria-label={`${s.name}, ${s.chapters.length} chapters`}
            >
              <span className="font-display text-[15px] font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{s.name}</span>
              <span className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>
                {live > 0 ? `${live}/${s.chapters.length} chapters live · ${s.doneCount} blocks done` : `${s.chapters.length} chapters · blocks coming soon`}
              </span>
            </button>
          );
        })}
      </div>
      {chapterBlocks.length === 0 ? <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /> : null}
      {unmatched.length > 0 ? (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] px-1" style={{ color: 'var(--rk-muted)' }}>More sets</h3>
          {unmatched.map((test) => (
            <TestCard key={test.id} test={test} examName={exam?.name} attempts={attempts} isFree={test.is_free === true}
              modeOptions={mode === 'practice' ? ['practice'] : ['timed']} onStart={onStartTest} onViewAttempt={onViewAttempt} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 2 — PYQ Vault
// ---------------------------------------------------------------------------

function PyqVault({ exam, tests, attempts, isOwner, onOpenOwnerStudio, onStartTest, onViewAttempt }) {
  const [folder, setFolder] = useState('full');
  const [year, setYear] = useState('All');
  const [subject, setSubject] = useState(null);

  const fullList = useMemo(() => tests.filter((t) => !isSubjectWisePyq(t)).sort(compareFullPyqs), [tests]);
  const subjectList = useMemo(() => tests.filter((t) => isSubjectWisePyq(t)).sort(compareSubjectWisePyqs), [tests]);
  const years = useMemo(() => {
    const set = new Set();
    fullList.forEach((t) => { const y = t.year || Math.floor((parseShiftMeta(t).dateStamp || 0) / 10000); if (y) set.add(y); });
    return ['All', ...[...set].sort((a, b) => b - a)];
  }, [fullList]);
  const subjects = useMemo(() => [...new Set(subjectList.map((t) => t.subject || 'General'))], [subjectList]);

  const tagsFor = (test) => {
    const meta = parseShiftMeta(test);
    const y = test.year || (meta.dateStamp ? Math.floor(meta.dateStamp / 10000) : null);
    const tags = [];
    if (y) tags.push(`${y}`);
    if (test.shift_label) tags.push(String(test.shift_label));
    else if (meta.shiftNum !== 99) tags.push(`Shift ${meta.shiftNum}`);
    return tags;
  };

  const visibleFull = fullList.filter((t) => year === 'All' || String(t.year || Math.floor((parseShiftMeta(t).dateStamp || 0) / 10000)) === String(year));
  const visibleSubject = subjectList.filter((t) => !subject || (t.subject || 'General') === subject);

  return (
    <section className="space-y-3" aria-label="PYQ Vault">
      <div className="px-1">
        <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>PYQ Vault</h2>
        <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>Official previous-year papers — year &amp; shift tagged</p>
      </div>
      <div className="rk-inset rounded-full p-1 grid grid-cols-2 gap-1" role="tablist" aria-label="PYQ folders">
        {[['full', `Full PYQ Papers (${fullList.length})`], ['subject', `Subject-wise PYQs (${subjectList.length})`]].map(([id, label]) => (
          <button
            key={id} type="button" role="tab" aria-selected={folder === id}
            onClick={() => { playTick(); setFolder(id); }}
            className="rk-press rk-focus-ring min-h-[44px] rounded-full text-xs font-extrabold px-2"
            style={folder === id ? { background: 'var(--rk-action)', color: 'var(--rk-action-text)' } : { color: 'var(--rk-muted)' }}
          >
            {label}
          </button>
        ))}
      </div>

      {folder === 'full' ? (
        <>
          {years.length > 1 ? (
            <div className="rk-exam-switcher" aria-label="Filter by year">
              {years.map((y) => (
                <button key={String(y)} type="button" onClick={() => { playTick(); setYear(y); }} data-active={year === y ? 'true' : undefined} className="rk-exam-chip rk-focus-ring" aria-pressed={year === y}>
                  {y}
                </button>
              ))}
            </div>
          ) : null}
          {visibleFull.length === 0 ? (
            <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
          ) : (
            <div className="space-y-2.5">
              {visibleFull.map((test) => (
                <TestCard key={test.id} test={test} examName={exam?.name} attempts={attempts} tags={tagsFor(test)}
                  modeOptions={['timed']} onStart={onStartTest} onViewAttempt={onViewAttempt} />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {subjects.length > 0 ? (
            <div className="rk-exam-switcher" aria-label="Filter by subject">
              <button type="button" onClick={() => { playTick(); setSubject(null); }} data-active={!subject ? 'true' : undefined} className="rk-exam-chip rk-focus-ring" aria-pressed={!subject}>All subjects</button>
              {subjects.map((s) => (
                <button key={s} type="button" onClick={() => { playTick(); setSubject(s); }} data-active={subject === s ? 'true' : undefined} className="rk-exam-chip rk-focus-ring" aria-pressed={subject === s}>
                  {s}
                </button>
              ))}
            </div>
          ) : null}
          {visibleSubject.length === 0 ? (
            <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
          ) : (
            <div className="space-y-2.5">
              {visibleSubject.map((test) => (
                <TestCard key={test.id} test={test} examName={exam?.name} attempts={attempts} tags={tagsFor(test)}
                  modeOptions={['timed']} onStart={onStartTest} onViewAttempt={onViewAttempt} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 3 — Full-Length Mocks
// ---------------------------------------------------------------------------

function MockList({ exam, tests, attempts, isOwner, onOpenOwnerStudio, onStartTest, onViewAttempt }) {
  const papers = PAPERS[exam?.id] || [];
  return (
    <section className="space-y-3" aria-label="Full-length mocks">
      <div className="px-1">
        <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>Full-Length Mocks</h2>
        <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>Exam-hall CBT · exact pattern, exact marking</p>
      </div>
      {papers.length > 0 ? (
        <div className="rk-raised p-4 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Official pattern</p>
          <div className="flex flex-wrap gap-1.5">
            {papers.map((paper) => (
              <span key={paper.id} className="rk-chip-soft" style={{ minHeight: 30, fontSize: 11.5 }}>
                {paper.name} · {paper.questions} Qs · {paper.minutes} min · +{paper.positive}/{paper.negative > 0 ? `−${paper.negative}` : '0'}
              </span>
            ))}
          </div>
          {exam?.tracks ? (
            <p className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>Tracks: {exam.tracks.join(' · ')}</p>
          ) : null}
        </div>
      ) : null}
      {tests.length === 0 ? (
        <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
      ) : (
        <div className="space-y-2.5">
          {[...tests].sort((a, b) => String(a.title).localeCompare(String(b.title))).map((test) => (
            <TestCard key={test.id} test={test} examName={exam?.name} attempts={attempts}
              isFree={test.is_free === true} modeOptions={['timed']}
              onStart={onStartTest} onViewAttempt={onViewAttempt} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pillar 4 — Short Notes (+ reader)
// ---------------------------------------------------------------------------

function NotesPillar({
  exam, registry, notes, bookmarkedNotes, revisedNotes,
  activeNoteId, setActiveNoteId, registerBackHandler, onBackDepthChange,
  isOwner, onOpenOwnerStudio, onToggleBookmark, onToggleRevised, onNoteReadComplete, onRequestContentAccess, onPracticeChapter,
}) {
  const [subject, setSubject] = useState(null);
  const [hideTricks, setHideTricks] = useState(false);
  const [fontScale, setFontScale] = useState(1);

  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null;

  useEffect(() => {
    onBackDepthChange?.(activeNote ? 2 : subject ? 1 : 0);
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (activeNote) { setActiveNoteId?.(null); return true; }
      if (subject) { setSubject(null); return true; }
      return false;
    });
  }, [activeNote, subject, registerBackHandler, onBackDepthChange, setActiveNoteId]);

  const noteForChapter = (subjectName, ch) => notes.find((n) => matchItemToChapter(n, ch, subjectName)) || null;

  if (activeNote) {
    const isBookmarked = (bookmarkedNotes || []).includes(activeNote.id);
    const isRevised = (revisedNotes || []).includes(activeNote.id);
    const sections = Array.isArray(activeNote.sections) ? activeNote.sections : [];
    return (
      <section className="space-y-4" aria-label={`Notes: ${activeNote.chapter}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { playTick(); setActiveNoteId?.(null); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5">
            <ChevronLeft size={15} aria-hidden="true" /> {subject ? `${subject} Notes` : 'Short Notes'}
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => { playTick(); setHideTricks((v) => !v); }}
            aria-pressed={hideTricks}
            className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            {hideTricks ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
            {hideTricks ? 'Show Tricks' : 'Self-Test'}
          </button>
          <button
            type="button"
            onClick={() => { playTick(); setFontScale((s) => (s === 0.94 ? 1 : s === 1 ? 1.12 : 0.94)); }}
            aria-label="Cycle reading font size"
            className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] w-11 rounded-full text-xs font-extrabold"
          >
            {fontScale > 1 ? 'A+' : fontScale < 1 ? 'A−' : 'A'}
          </button>
          <button
            type="button"
            onClick={() => { playChime(); onToggleBookmark?.(activeNote.id); }}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark note'}
            aria-pressed={isBookmarked}
            className={`rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center ${isBookmarked ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
          >
            {isBookmarked ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
          </button>
        </div>

        <div className="rk-raised p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rk-chip-soft" data-active="true" style={{ minHeight: 28, fontSize: 10.5 }}>{activeNote.subject}</span>
            {activeNote.estimated_read_mins ? (
              <span className="text-[11px] font-bold inline-flex items-center gap-1" style={{ color: 'var(--rk-muted)' }}>
                <Clock3 size={12} aria-hidden="true" /> {activeNote.estimated_read_mins} min read{sections.length ? ` · ${sections.length} concepts` : ''}
              </span>
            ) : null}
            {isRevised ? <span className="rk-chip-soft" style={{ minHeight: 28, fontSize: 10.5, color: 'var(--rk-success)' }}><Check size={12} aria-hidden="true" /> Revised</span> : null}
          </div>
          <h2 className="font-display text-xl font-extrabold mt-2 break-words" style={{ color: 'var(--rk-ink)' }}>{activeNote.chapter}</h2>
        </div>

        <div className="space-y-3" style={{ fontSize: `${15 * fontScale}px` }}>
          {sections.map((sec, idx) => (
            <m.article
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.2), duration: 0.25 }}
              className="rk-raised p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="rk-inset font-mono-num text-xs font-extrabold w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-accent)' }}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-base font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{sec.heading}</h3>
              </div>
              <div className="rk-inset rounded-[var(--rk-r-md)] p-4 space-y-2.5">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em]" style={{ color: 'var(--rk-muted)' }}>Core concept &amp; formulas</p>
                {sec.core_concept ? (
                  <p className="leading-relaxed font-medium break-words" style={{ color: 'var(--rk-ink)' }}><RichMathText text={sec.core_concept} /></p>
                ) : null}
                {Array.isArray(sec.formulas) && sec.formulas.length > 0 ? (
                  <ul className="space-y-2">
                    {sec.formulas.map((f, fi) => (
                      <li key={fi} className="rk-raised font-bold px-3.5 py-2.5 overflow-x-auto break-words" style={{ borderRadius: 'var(--rk-r-sm, 12px)' }}>
                        <RichMathText text={f} />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              {sec.short_trick ? (
                <div className="pill-mint rounded-[var(--rk-r-md)] p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5"><Lightbulb size={14} aria-hidden="true" /> 10-second trick</p>
                  {hideTricks ? (
                    <p className="text-xs font-semibold italic opacity-80">Self-test recall — tap “Show Tricks” to verify.</p>
                  ) : (
                    <p className="font-semibold leading-relaxed break-words"><RichMathText text={sec.short_trick} /></p>
                  )}
                </div>
              ) : null}
              {sec.exam_trap ? (
                <div className="pill-coral rounded-[var(--rk-r-md)] p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5"><AlertTriangle size={14} aria-hidden="true" /> PYQ trap — don&apos;t fall for it</p>
                  <p className="font-semibold leading-relaxed break-words"><RichMathText text={sec.exam_trap} /></p>
                </div>
              ) : null}
            </m.article>
          ))}
          {sections.length === 0 ? (
            <p className="rk-raised p-4 text-sm font-bold" style={{ color: 'var(--rk-muted)' }}>This note&apos;s content is arriving soon.</p>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              const was = isRevised;
              onToggleRevised?.(activeNote.id);
              if (!was) { playSuccess(); onNoteReadComplete?.(); }
              else playTick();
            }}
            aria-pressed={isRevised}
            className="rk-btn-primary rk-press rk-focus-ring flex-1 min-h-[50px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            {isRevised ? 'Revised — tap to undo' : 'Mark Revised'}
          </button>
          <button
            type="button"
            onClick={() => {
              playTick();
              const subjObj = registry?.subjects?.find((s) => s.name === activeNote.subject);
              const chObj = subjObj?.chapters?.find((c) => normalizeChapterKey(c.name) === normalizeChapterKey(activeNote.chapter));
              onPracticeChapter?.(activeNote.subject, chObj?.slug || null);
            }}
            className="rk-btn-secondary rk-press rk-focus-ring flex-1 min-h-[50px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2"
          >
            <Target size={15} aria-hidden="true" /> Practice this chapter
          </button>
        </div>
      </section>
    );
  }

  const activeSubject = registry?.subjects?.find((s) => s.name === subject) || null;

  if (activeSubject) {
    const liveCount = activeSubject.chapters.filter((c) => noteForChapter(activeSubject.name, c)).length;
    return (
      <section className="space-y-3" aria-label={`${activeSubject.name} notes`}>
        <button type="button" onClick={() => { playTick(); setSubject(null); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5">
          <ChevronLeft size={15} aria-hidden="true" /> All subjects
        </button>
        <div className="px-1">
          <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>{activeSubject.name} Short Notes</h2>
          <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>{liveCount}/{activeSubject.chapters.length} chapters live</p>
        </div>
        <div className="space-y-2">
          {activeSubject.chapters.map((ch) => {
            const note = noteForChapter(activeSubject.name, ch);
            const revised = note ? (revisedNotes || []).includes(note.id) : false;
            const bookmarked = note ? (bookmarkedNotes || []).includes(note.id) : false;
            return note ? (
              <button
                key={ch.slug} type="button"
                onClick={() => { playTick(); const chapterNumber = Number(note.chapter_number) || activeSubject.chapters.findIndex((entry) => entry.slug === ch.slug) + 1; if (onRequestContentAccess?.(note, { contentType: 'note', chapterNumber }) !== false) setActiveNoteId?.(note.id); }}
                className="rk-press rk-focus-ring rk-raised w-full p-4 flex items-center gap-3 text-left min-h-[64px]"
                aria-label={`Open notes: ${ch.name}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{ch.name}</span>
                  <span className="block text-[11px] mt-0.5" style={{ color: 'var(--rk-muted)' }}>
                    {formatCount(Array.isArray(note.sections) ? note.sections.length : 0, 'concept')} · {note.estimated_read_mins ? `${note.estimated_read_mins} min` : 'quick read'}{revised ? ' · Revised' : ''}
                  </span>
                </span>
                <FreeProBadge free={note.is_free === true} />
                {bookmarked ? <BookmarkCheck size={17} style={{ color: 'var(--rk-accent)' }} aria-hidden="true" /> : null}
                <ChevronRight size={17} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
              </button>
            ) : (
              <div key={ch.slug} className="rk-inset p-4 flex items-center gap-3 opacity-80">
                <span className="flex-1 min-w-0 text-sm font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{ch.name}</span>
                <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--rk-muted)' }}>Coming soon</span>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Short notes">
      <div className="px-1">
        <h2 className="font-display text-lg font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>
          Chapter-wise Short Notes{registry ? ` (${totalChaptersLabel(registry)} chapters)` : ''}
        </h2>
        <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>
          Formula sheets, 10-second tricks &amp; PYQ traps — cached on your phone for offline revision
        </p>
      </div>
      {registry ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {registry.subjects.map((s) => {
            const live = s.chapters.filter((c) => noteForChapter(s.name, c)).length;
            return (
              <button
                key={s.name} type="button"
                onClick={() => { playTick(); setSubject(s.name); }}
                className="rk-press rk-focus-ring rk-raised w-full p-4 text-left min-h-[96px] flex flex-col gap-1"
                aria-label={`${s.name} notes, ${live} of ${s.chapters.length} chapters live`}
              >
                <span className="font-display text-[15px] font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{s.name}</span>
                <span className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>
                  {live > 0 ? `${live}/${s.chapters.length} chapters live` : `${s.chapters.length} chapters · sheets coming soon`}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      {notes.length === 0 && !registry ? <EmptyCard isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /> : null}
      {!registry && notes.length > 0 ? (
        <div className="space-y-2">
          {notes.map((note, index) => (
            <button key={note.id} type="button" onClick={() => { playTick(); const chapterNumber = Number(note.chapter_number) || index + 1; if (onRequestContentAccess?.(note, { contentType: 'note', chapterNumber }) !== false) setActiveNoteId?.(note.id); }} className="rk-press rk-focus-ring rk-raised w-full p-4 text-left min-h-[64px]">
              <span className="block text-sm font-extrabold" style={{ color: 'var(--rk-ink)' }}>{note.chapter || note.title}</span>
              <span className="block text-[11px]" style={{ color: 'var(--rk-muted)' }}>{note.subject}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function totalChaptersLabel(registry) {
  if (typeof registry.totalChapters === 'number') return registry.totalChapters;
  return (registry.subjects || []).reduce((a, s) => a + (s.chapters?.length || 0), 0);
}

// ---------------------------------------------------------------------------
// Pillar 5 — Flashcards (3D flip SR loop)
// ---------------------------------------------------------------------------

const DECK_CATEGORY_LABELS = { formula: 'Formulas', vocab: 'Vocab & Idioms', gk: 'Defence GK' };

function cardText(value) {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') return value.en || value.hi || '';
  return '';
}

function FlashcardsPillar({ exam, showToast, onRequestContentAccess }) {
  const [decks, setDecks] = useState(null); // null = loading
  const [activeDeck, setActiveDeck] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [progress, setProgress] = useState(() => loadFlashProgress());

  useEffect(() => {
    let alive = true;
    fetchDecks(exam?.id).then((list) => { if (alive) setDecks(list); });
    return () => { alive = false; };
  }, [exam?.id]);

  const deckStats = (deck) => {
    const total = deck.cards.length;
    const known = deck.cards.filter((_, i) => progress[cardKey(deck, i)] === 'known').length;
    return { total, known };
  };

  const mark = (status) => {
    if (!activeDeck) return;
    const key = cardKey(activeDeck, index);
    const next = { ...progress, [key]: status };
    setProgress(next);
    saveFlashProgress(next);
    void syncDeckProgress(activeDeck, index, status); // best-effort server mirror (§8.3 live)
    if (status === 'known') playSuccess(); else playTick();
    setFlipped(false);
    if (index + 1 < activeDeck.cards.length) {
      setIndex(index + 1);
    } else {
      showToast?.('Deck complete — strong work. Revise the “again” cards soon.', 'success');
      setActiveDeck(null);
      setIndex(0);
    }
  };

  if (decks === null) {
    return (
      <section className="rk-raised p-8 text-center" aria-busy="true" aria-label="Loading flashcards">
        <p className="text-sm font-bold" style={{ color: 'var(--rk-muted)' }}>Loading decks…</p>
      </section>
    );
  }

  if (activeDeck) {
    const card = activeDeck.cards[index];
    const { total, known } = deckStats(activeDeck);
    return (
      <section className="space-y-4" aria-label={`Flashcards: ${activeDeck.title}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { playTick(); setActiveDeck(null); setFlipped(false); setIndex(0); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5">
            <ChevronLeft size={15} aria-hidden="true" /> Decks
          </button>
          <div className="flex-1" />
          <span className="rk-chip-soft" style={{ minHeight: 32 }}>{index + 1} / {total} · {known} got it</span>
        </div>
        <div className="rk-progress-track" role="progressbar" aria-valuenow={index + 1} aria-valuemax={total} aria-label="Deck progress">
          <div className="rk-progress-fill" style={{ width: `${((index + 1) / Math.max(1, total)) * 100}%` }} />
        </div>

        <button
          type="button"
          onClick={() => { playTick(); setFlipped((v) => !v); }}
          aria-label={flipped ? 'Flashcard front. Activate to flip back.' : 'Flashcard back hidden. Activate to reveal answer.'}
          aria-pressed={flipped}
          className="rk-focus-ring block w-full text-left"
        >
          <span className={`flip-scene block ${flipped ? '' : ''}`}>
            <span className={`flip-card block ${flipped ? 'is-flipped' : ''}`} style={{ minHeight: 280 }}>
              <span className="flip-face rk-raised p-6 flex flex-col">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]" style={{ color: 'var(--rk-accent)' }}>
                  {DECK_CATEGORY_LABELS[activeDeck.category] || 'Flashcard'} · tap to reveal
                </span>
                <span className="flex-1 flex items-center justify-center text-center font-display text-xl font-extrabold leading-snug break-words py-6" style={{ color: 'var(--rk-ink)' }}>
                  <RichMathText text={cardText(card.front)} />
                </span>
                <span className="text-[11px] font-bold text-center" style={{ color: 'var(--rk-muted)' }}>Think of the answer, then tap</span>
              </span>
              <span className="flip-face flip-back rk-raised p-6 flex flex-col overflow-y-auto">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]" style={{ color: 'var(--rk-success)' }}>Answer</span>
                <span className="flex-1 flex items-center justify-center text-center text-base font-bold leading-relaxed break-words py-6" style={{ color: 'var(--rk-ink)' }}>
                  <RichMathText text={cardText(card.back)} />
                </span>
                <span className="text-[11px] font-bold text-center" style={{ color: 'var(--rk-muted)' }}>Tap to flip back</span>
              </span>
            </span>
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => mark('again')} className="rk-press rk-focus-ring min-h-[52px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2" style={{ background: 'var(--rk-surface-2)', border: '1px solid var(--rk-danger)', color: 'var(--rk-danger)' }}>
            <RotateCcw size={16} aria-hidden="true" /> Revise Again
          </button>
          <button type="button" onClick={() => mark('known')} className="rk-btn-primary rk-press rk-focus-ring min-h-[52px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2">
            <Check size={16} aria-hidden="true" /> Got It
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Flashcard decks">
      <div className="px-1">
        <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>Spaced-Repetition Flashcards</h2>
        <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--rk-muted)' }}>
          Formulas · Vocab &amp; idioms · Defence &amp; aviation GK — tap a card to flip, mark what sticks
        </p>
      </div>
      {decks.length === 0 ? (
        <SculptedEmptyState
          icon={Sparkles}
          kicker="FLASHCARDS"
          title="Decks coming soon"
          description="Formula, vocab and defence GK decks are being prepared. Short Notes already work offline — revise from there meanwhile."
          compact
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {decks.map((deck, deckIndex) => {
            const { total, known } = deckStats(deck);
            return (
              <button
                key={deck.id} type="button"
                onClick={() => { playTick(); if (onRequestContentAccess?.(deck, { contentType: 'deck', itemNumber: deckIndex + 1 }) === false) return; setActiveDeck(deck); setIndex(0); setFlipped(false); }}
                className="rk-press rk-focus-ring rk-raised w-full p-4 text-left min-h-[110px] flex flex-col gap-1.5"
                aria-label={`Start deck ${deck.title}, ${total} cards`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-[15px] font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>{deck.title}</span>
                  <FreeProBadge free={deck.is_free === true} />
                </span>
                <span className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>
                  {DECK_CATEGORY_LABELS[deck.category] || deck.category}{deck.subject ? ` · ${deck.subject}` : ''}
                </span>
                <span className="text-[11px] font-bold mt-auto" style={{ color: 'var(--rk-muted)' }}>
                  {total} cards{known > 0 ? ` · ${known} mastered` : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
