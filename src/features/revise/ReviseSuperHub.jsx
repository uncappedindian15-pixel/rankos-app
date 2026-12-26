import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Cloud,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Bookmark
} from 'lucide-react';
import { playChime, playSoftTap, playSuccess, playTick } from '../../shared/sound.js';
import { SculptedEmptyState } from '../../design-system/primitives.jsx';
import { QuestionFigure, RichMathText, getBilingualText } from '../../shared/content.jsx';
import { formatCount, formatDayCount } from '../../shared/testUtils';
import { CatalogEmptyState } from '../../design-system/primitives.jsx';
import { localizeSubject, localizeChapter } from '../../core/chapterHindi.js';
import { isContentFree } from '../../core/pass.js';
import { getMistakeDrillFreeStatus } from '../../core/weakDrill.js';

const RK_SPRINGS = {
  tap: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

export function ReviseSuperHub({
  appState,
  setAppState,
  segment,
  setSegment,
  isDark,
  showToast,
  onMasterMistake,
  onOpenNote,
  onExploreShortNotes,
  onPracticeMistakes,
  catalogEmpty = false,
  tests = [],
  attempts = [],
  hasPass = false,
  onOpenPass
}) {
  const { mistakes = [], exams = [], notes = [], bookmarkedNotes = [] } = appState;
  const [examFilter, setExamFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [revealedTricks, setRevealedTricks] = useState({});
  const [masteredCountSession, setMasteredCountSession] = useState(0);
  const reducedMotion = useReducedMotion();

  // A saved snapshot is not a new entitlement. Without Pass, only an
  // explicitly free source or a proven completed attempt may render its body.
  const accessibleMistakes = useMemo(() => {
    if (hasPass) return mistakes;
    return mistakes.filter((mistake) => getMistakeDrillFreeStatus({
      mistakes: [mistake],
      tests,
      attempts,
      contextForTest: (test) => test?.accessContext || {},
      isFree: (test, context) => isContentFree(test, context),
    }));
  }, [mistakes, tests, attempts, hasPass]);

  const accessibleNotes = useMemo(() => {
    if (hasPass) return notes;
    return notes.filter((note) => isContentFree(note, {
      contentType: 'note',
      content_type: 'note',
      chapterNumber: note?.chapter_number ?? note?.chapterNumber ?? note?.chapterNo ?? note?.chapter_no ?? null,
    }));
  }, [notes, hasPass]);

  const lockedMistakeCount = Math.max(0, mistakes.length - accessibleMistakes.length);

  const allCards = useMemo(() => {
    const cards = [];
    accessibleNotes.forEach((n) => {
      const ex = (Array.isArray(exams) ? exams : []).find((e) => e.id === n.exam_id);
      (Array.isArray(n.sections) ? n.sections : []).forEach((sec, idx) => {
        cards.push({
          id: `${n.id}__${idx}`,
          examName: ex ? ex.name : n.exam_id,
          subject: n.subject,
          chapter: n.chapter,
          heading: sec.heading,
          core_concept: sec.core_concept,
          formulas: sec.formulas || [],
          short_trick: sec.short_trick,
          exam_trap: sec.exam_trap
        });
      });
    });
    return cards;
  }, [accessibleNotes, exams]);

  const [vaultLang, setVaultLang] = useState(appState.uiLang === 'hi' ? 'hi' : 'en');
  const [deckIds, setDeckIds] = useState(() => allCards.map((c) => c.id));
  const [gotItIds, setGotItIds] = useState([]);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setVaultLang(appState.uiLang === 'hi' ? 'hi' : 'en');
  }, [appState.uiLang]);

  // One-gesture swipe motion values for Flashcards (transform & opacity only)
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-8, 0, 8]);
  const knowOpacity = useTransform(dragX, [24, 96], [0, 1]);
  const reviewOpacity = useTransform(dragX, [-96, -24], [1, 0]);
  const didDragRef = useRef(false);

  useEffect(() => {
    setDeckIds((prev) => {
      const valid = prev.filter((id) => allCards.some((c) => c.id === id));
      const added = allCards.map((c) => c.id).filter((id) => !valid.includes(id) && !gotItIds.includes(id));
      return [...valid, ...added];
    });
  }, [allCards, gotItIds]);

  const currentCard = deckIds.length > 0 ? allCards.find((c) => c.id === deckIds[0]) : null;
  const subjects = ['All', ...Array.from(new Set(accessibleMistakes.map((m) => m.subject)))];
  const filteredMistakes = accessibleMistakes.filter((m) => {
    if (examFilter !== 'All' && m.examId !== examFilter) return false;
    if (subjectFilter !== 'All' && m.subject !== subjectFilter) return false;
    return true;
  });

  const savedNotesList = accessibleNotes.filter((n) => bookmarkedNotes.includes(n.id));
  const totalVault = accessibleMistakes.length + masteredCountSession;
  // Empty vault (nothing ever cleared) reads 0%, not a misleading 100%.
  const masteryPct = totalVault > 0 ? Math.round((masteredCountSession / totalVault) * 100) : 0;

  const handleFlashcardKnow = useCallback(() => {
    if (!currentCard) return;
    playChime();
    setIsFlipped(false);
    dragX.set(0);
    setGotItIds((prev) => [...prev, currentCard.id]);
    setDeckIds((prev) => prev.slice(1));
    showToast('Card mastered', 'success');
  }, [currentCard, dragX, showToast]);

  const handleFlashcardReviewAgain = useCallback(() => {
    if (!currentCard) return;
    playSoftTap();
    setIsFlipped(false);
    dragX.set(0);
    setDeckIds((prev) => (prev.length > 1 ? [...prev.slice(1), prev[0]] : prev));
    showToast('Queued for review again', 'info');
  }, [currentCard, dragX, showToast]);

  return (
    <div data-mood="calm" className="rv-revise-hub space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="rk-display-md">Revise</h1>
          <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-1 rounded-rk-sm">
            {hasPass ? 'Pass workspace' : 'Free content & verified reviews'}
          </span>
        </div>
        <p className="rk-body text-[var(--rk-muted)]">
          Clear your mistake queue, flip &amp; swipe flashcards, and revisit bookmarked notes.
        </p>
        {lockedMistakeCount > 0 && !hasPass && (
          <div className="rk-inset rounded-rk-sm px-3 py-2 flex flex-wrap items-center justify-between gap-2" role="status">
            <span className="rk-caption font-semibold text-[var(--rk-muted)]">
              {formatCount(lockedMistakeCount, 'saved item')} needs Pass or a completed source attempt.
            </span>
            {onOpenPass && (
              <button type="button" onClick={onOpenPass} className="rk-caption font-bold text-[var(--rk-action)] min-h-[36px]">
                Unlock Pass
              </button>
            )}
          </div>
        )}
      </div>

      {/* Animated Segmented Control */}
      <div className="rv-revise-tabs rk-surface-sunken p-1.5 rounded-rk-md grid grid-cols-3 gap-1 max-w-lg">
        {[
          { id: 'mistakes', label: `Mistakes (${accessibleMistakes.length})` },
          { id: 'flashcards', label: 'Flashcards' },
          { id: 'saved', label: `Saved (${savedNotesList.length})` }
        ].map((seg) => {
          const active = segment === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => setSegment(seg.id)}
              className={`rk-tab-transition relative min-h-[44px] px-2 py-1.5 rounded-rk-sm rk-caption font-bold leading-tight text-center whitespace-normal break-words ${
                active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {active && (
                <m.span
                  transition={RK_SPRINGS.layout}
                  className="absolute inset-0 rounded-rk-sm bg-[var(--rk-action)]"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{seg.label}</span>
            </button>
          );
        })}
      </div>

      {/* SEGMENT 1: MISTAKE VAULT — CLEAR-THE-QUEUE LOOP */}
      {segment === 'mistakes' && (
        <div className="space-y-4">
          {/* Queue Progress Bar Card */}
          <div className="rv-revise-meter rk-surface p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-display text-[17px] font-bold">
                  {accessibleMistakes.length === 0
                    ? 'Queue cleared'
                    : `${formatCount(accessibleMistakes.length, 'mistake')} left in queue`}
                </p>
                <p className="rk-caption text-[var(--rk-muted)]">
                  Clear each mistake to lock in <span className="font-mono-num font-bold text-[var(--rk-gold-ink)]">+15 XP</span> and close gaps before exam day.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                {filteredMistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onPracticeMistakes(filteredMistakes)}
                    className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
                  >
                    <Play size={13} fill="currentColor" />
                    <span>Drill Queue · {formatCount(filteredMistakes.length, 'mistake')}</span>
                  </button>
                )}
                <span className="rk-pill-mint min-h-[36px] px-3 rounded-full rk-caption font-bold inline-flex items-center gap-1.5">
                  <Cloud size={13} />
                  <span>Cloud synced</span>
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono-num rk-caption text-[var(--rk-muted)]">
                <span>Session cleared: {masteredCountSession}</span>
                <span>{masteryPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-rk-sm bg-[var(--rk-surface-2)] overflow-hidden">
                <m.div
                  className="h-full origin-left rounded-rk-sm"
                  style={{ backgroundColor: 'var(--rk-gold)' }}
                  initial={false}
                  animate={{ scaleX: masteryPct / 100 }}
                  transition={RK_SPRINGS.layout}
                />
              </div>
            </div>
          </div>

          {/* Queue Filters */}
          {accessibleMistakes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                aria-label="Filter mistakes by exam"
                className="rk-input min-h-[44px] px-3.5 rk-caption font-bold"
              >
                <option value="All">All Exams</option>
                {Array.from(new Set(accessibleMistakes.map((m) => m.examId))).map((id) => {
                  const ex = exams.find((e) => e.id === id);
                  return <option key={id} value={id}>{ex ? ex.name : id}</option>;
                })}
              </select>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter mistakes by subject"
                className="rk-input min-h-[44px] px-3.5 rk-caption font-bold"
              >
                {subjects.map((s) => <option key={s} value={s}>Subject: {s}</option>)}
              </select>
              <button
                type="button"
                onClick={() => { playTick(); setVaultLang((l) => (l === 'en' ? 'hi' : 'en')); }}
                aria-label="Toggle mistake language English or Hindi"
                className="rk-btn-secondary min-h-[44px] w-[72px] rounded-full rk-caption font-bold"
              >
                {vaultLang === 'en' ? 'EN · हिं' : 'हिं · EN'}
              </button>
            </div>
          )}

          {/* Queue Cards or Sculpted Architectural Empty State */}
          {filteredMistakes.length === 0 ? (
            <SculptedEmptyState
              icon={CheckCircle2}
              kicker={vaultLang === 'hi' ? 'वॉल्ट · क्लीन' : 'VAULT · ALL CLEAR'}
              title={vaultLang === 'hi' ? 'क्यू साफ़ है — बढ़िया काम' : 'Queue saaf hai!'}
              description={
                vaultLang === 'hi'
                  ? 'अगले मॉक के गलत या कठिन प्रश्न अपने आप यहाँ रिवीजन के लिए आ जाएंगे।'
                  : 'Wrong answers from your next mock land here automatically so you never repeat the same mistake twice.'
              }
            />
          ) : (
            <div className={`space-y-3 ${vaultLang === 'hi' ? 'rk-lang-hi' : ''}`}>
              <AnimatePresence initial={false}>
                {filteredMistakes.map((item, idx) => {
                  const ex = exams.find((e) => e.id === item.examId);
                  const isTrickOpen = Boolean(revealedTricks[item.key]);
                  return (
                    <m.div
                      key={item.key}
                      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
                      transition={RK_SPRINGS.layout}
                      className="rv-mistake-card rk-surface p-4 sm:p-5 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
                            #{idx + 1}
                          </span>
                          <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm">
                            {ex ? ex.name : item.examId}
                          </span>
                          <span className={`rk-pill-accent rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                            {localizeSubject(item.subject, vaultLang)}
                          </span>
                        </div>
                        <span className="font-mono-num rk-caption text-[var(--rk-muted)]">
                          Next: {formatDayCount(item.intervalDays || 1)}
                        </span>
                      </div>

                      <div className="rk-body-lg font-bold min-w-0 overflow-x-auto space-y-3">
                        <p className="whitespace-pre-line">
                          <RichMathText text={item.question.question[vaultLang] || item.question.question.en} />
                        </p>
                        <QuestionFigure src={item.question.image_url} />
                      </div>

                      <div className="pill-coral rounded-rk-sm p-3 rk-caption font-semibold flex items-start gap-2">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                        <span className="min-w-0 overflow-x-auto">
                          <strong>{vaultLang === 'hi' ? 'परीक्षा जाल:' : 'Exam Trap:'}</strong>{' '}
                          <RichMathText text={getBilingualText(item.question.solution.exam_trap, vaultLang)} />
                        </span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => { playTick(); setRevealedTricks((prev) => ({ ...prev, [item.key]: !prev[item.key] })); }}
                          className="rk-btn-secondary w-full min-h-[44px] px-3.5 rounded-rk-sm rk-caption font-bold flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2 text-[var(--rk-success-ink)]">
                            <Lightbulb size={15} />
                            <span>
                              {isTrickOpen
                                ? (vaultLang === 'hi' ? '10s शॉर्ट ट्रिक छुपाएं' : 'Hide 10s Short Trick')
                                : (vaultLang === 'hi' ? '10s शॉर्ट ट्रिक देखें' : 'Reveal 10s Short Trick')}
                            </span>
                          </span>
                          <ChevronDown size={15} className={`transition-transform ${isTrickOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isTrickOpen && (
                          <div className="pill-mint rounded-rk-sm p-3.5 mt-2 rk-body font-medium min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(item.question.solution.short_trick, vaultLang)} />
                          </div>
                        )}
                      </div>

                      {/* Clear-the-Queue Action Footer */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--rk-border)]">
                        <button
                          type="button"
                          onClick={() => {
                            const nextInterval = (item.intervalDays || 1) === 1 ? 3 : item.intervalDays === 3 ? 7 : 14;
                            setAppState((prev) => ({
                              ...prev,
                              mistakes: prev.mistakes.map((m) =>
                                m.key === item.key
                                  ? { ...m, intervalDays: nextInterval, nextReviewAt: Date.now() + nextInterval * 86400000 }
                                  : m
                              )
                            }));
                            showToast(`Scheduled next review in ${formatDayCount(nextInterval)}`, 'info');
                          }}
                          className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold"
                        >
                          {(() => {
                            const snoozeDays = (item.intervalDays || 1) === 1 ? 3 : item.intervalDays === 3 ? 7 : 14;
                            return `Snooze · ${formatDayCount(snoozeDays)}`;
                          })()}
                        </button>
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={RK_SPRINGS.tap}
                          onClick={() => {
                            playSuccess();
                            setMasteredCountSession((c) => c + 1);
                            onMasterMistake(item.key);
                          }}
                          className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
                        >
                          <Check size={15} strokeWidth={3} />
                          <span>Mark Mastered (+15 XP)</span>
                        </m.button>
                      </div>
                    </m.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* SEGMENT 2: 3D FLIP FLASHCARDS + ONE-GESTURE KNOW / DON'T-KNOW SWIPE */}
      {segment === 'flashcards' && (
        <div className="rv-vault-flashcards max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num rk-caption font-bold rk-pill-gold px-3 py-1 rounded-rk-sm">
              {formatCount(gotItIds.length, 'card')} / {formatCount(allCards.length, 'card')} mastered
            </span>
            {gotItIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setGotItIds([]);
                  setDeckIds(allCards.map((c) => c.id));
                  setIsFlipped(false);
                  dragX.set(0);
                }}
                className="rk-caption font-bold text-[var(--rk-action-ink)] flex items-center gap-1.5 min-h-[44px]"
              >
                <RefreshCw size={13} />
                <span>Reset Deck</span>
              </button>
            )}
          </div>

          {currentCard ? (
            <>
              <p className="rk-caption text-center text-[var(--rk-muted)]">
                Tap card to flip · Swipe right if you know it, left to review again
              </p>

              <div className="relative select-none pt-1 pb-5">
                {/* 3D Depth-Stacked Physical Cards Behind Active Card */}
                {deckIds.length > 2 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-5 bottom-0 rounded-rk-lg border border-[var(--rk-border)] bg-[var(--rk-surface-2)]/70 opacity-55 scale-[0.92] transition-transform duration-300"
                  />
                )}
                {deckIds.length > 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-3 bottom-2 rounded-rk-lg border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)]/85 opacity-80 scale-[0.96] shadow-md transition-transform duration-300"
                  />
                )}

                {/* Directional Swipe Feedback Overlays */}
                <m.div
                  style={{ opacity: knowOpacity }}
                  className="pointer-events-none absolute top-4 right-4 z-20 pill-mint px-3 py-1.5 rounded-rk-sm rk-caption font-bold"
                >
                  Know it ✓
                </m.div>
                <m.div
                  style={{ opacity: reviewOpacity }}
                  className="pointer-events-none absolute top-4 left-4 z-20 pill-coral px-3 py-1.5 rounded-rk-sm rk-caption font-bold"
                >
                  Review again
                </m.div>

                <m.div
                  key={currentCard.id}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={RK_SPRINGS.layout}
                  drag={reducedMotion ? false : 'x'}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.65}
                  style={reducedMotion ? undefined : { x: dragX, rotate: cardRotate }}
                  onDragStart={() => { didDragRef.current = true; }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 85) {
                      handleFlashcardKnow();
                    } else if (info.offset.x < -85) {
                      handleFlashcardReviewAgain();
                    }
                    setTimeout(() => { didDragRef.current = false; }, 60);
                  }}
                  onClick={() => {
                    if (didDragRef.current) return;
                    playTick();
                    setIsFlipped((f) => !f);
                  }}
                  className="relative z-10 flip-scene cursor-grab active:cursor-grabbing touch-pan-y"
                >
                  <div className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* FRONT FACE (Platinum Crystal) */}
                    <div className="rv-flashcard-front flip-face rk-surface p-5 sm:p-6 flex flex-col justify-between border-2 border-[var(--rk-accent-border)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rk-pill-accent rk-caption font-bold px-2.5 py-0.5 rounded-full ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                          {currentCard.examName} · {localizeSubject(currentCard.subject, vaultLang)}
                        </span>
                        <span className="rk-caption font-mono-num text-[var(--rk-muted)]">Front</span>
                      </div>

                      <div className="my-auto py-4 text-center space-y-2.5">
                        <p className={`rk-caption font-bold text-[var(--rk-accent)] ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                          {localizeChapter(currentCard.chapter, vaultLang)}
                        </p>
                        <h3 className={`rk-display-sm leading-snug ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                          {getBilingualText(currentCard.heading, vaultLang)}
                        </h3>
                        <p className={`rk-body text-[var(--rk-muted)] min-w-0 overflow-x-auto ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                          <RichMathText text={getBilingualText(currentCard.core_concept, vaultLang)} />
                        </p>
                      </div>

                      <div className="text-center">
                        <span className="rk-pill-gold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full rk-caption font-bold">
                          <RotateCcw size={12} />
                          <span>Tap to flip for formula &amp; trick</span>
                        </span>
                      </div>
                    </div>

                    {/* BACK FACE (NOVA Obsidian + Champagne Gold) */}
                    <div
                      className="rv-flashcard-back flip-face flip-back rk-foil-slab p-5 sm:p-6 flex flex-col justify-between overflow-y-auto"
                      style={{ backgroundColor: '#070B14', color: '#FAF8F4' }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="rk-caption font-bold text-[#FAEAAC]">Formulas &amp; 10s Trick</span>
                        <span className="rk-caption text-white/60">Tap to flip back</span>
                      </div>
                      <div className="space-y-2.5 my-auto">
                        {currentCard.formulas.slice(0, 3).map((f, idx) => (
                          <div key={idx} className="bg-white/10 border border-[#E6BE73]/30 rounded-rk-sm px-3 py-2 rk-caption font-bold text-white min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(f, vaultLang)} />
                          </div>
                        ))}
                        <div className="rv-trick-contrast bg-emerald-500/20 border border-emerald-400/35 rounded-rk-sm p-3 rk-caption text-emerald-100 min-w-0 overflow-x-auto">
                          <strong className="rv-trick-label text-emerald-300">10s Trick:</strong> <RichMathText text={getBilingualText(currentCard.short_trick, vaultLang)} />
                        </div>
                        <div className="rv-trap-contrast bg-rose-500/20 border border-rose-400/35 rounded-rk-sm p-3 rk-caption text-rose-100 min-w-0 overflow-x-auto">
                          <strong className="rv-trap-label text-rose-300">Trap:</strong> <RichMathText text={getBilingualText(currentCard.exam_trap, vaultLang)} />
                        </div>
                      </div>
                    </div>
                  </div>
                </m.div>
              </div>

              {/* Accessible Full-Height Know / Don't Know Buttons (min 48px) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleFlashcardReviewAgain}
                  className="rk-btn-secondary min-h-[48px] rounded-full rk-body font-bold flex items-center justify-center gap-2"
                >
                  <RotateCcw size={16} />
                  <span>Don&apos;t Know</span>
                </button>
                <button
                  type="button"
                  onClick={handleFlashcardKnow}
                  className="rk-btn-primary min-h-[48px] rk-body font-bold flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={16} />
                  <span>Know It</span>
                </button>
              </div>
            </>
          ) : allCards.length === 0 ? (
            catalogEmpty ? (
              <div className="rk-surface"><CatalogEmptyState /></div>
            ) : (
              <SculptedEmptyState
                icon={Award}
                kicker="FLASHCARDS · DECK EMPTY"
                title="No flashcards yet"
                description="Formula cards are built from short notes. Bookmark a chapter in Exams → Notes and it lands here as a swipeable card."
                actionLabel="Explore Short Notes"
                onAction={onExploreShortNotes}
              />
            )
          ) : (
            <div className="rk-surface p-8 sm:p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-rk-sm rk-pill-gold mx-auto flex items-center justify-center">
                <Award size={22} />
              </div>
              <h3 className="font-display text-[18px] font-bold">Flashcard deck complete</h3>
              <p className="rk-body text-[var(--rk-muted)]">
                You mastered all <span className="font-mono-num font-bold text-[var(--rk-ink)]">{formatCount(allCards.length, 'formula card')}</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setGotItIds([]);
                  setDeckIds(allCards.map((c) => c.id));
                  setIsFlipped(false);
                }}
                className="rk-btn-primary min-h-[44px] px-5 rk-caption font-bold"
              >
                Practice Deck Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* SEGMENT 3: SAVED NOTES */}
      {segment === 'saved' && (
        <div className="rv-saved-notes grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {savedNotesList.map((note) => {
            const ex = exams.find((e) => e.id === note.exam_id);
            return (
              <div key={note.id} className="rk-surface p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rk-pill-accent rk-caption font-bold px-2.5 py-0.5 rounded-full ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                      {ex ? ex.name : note.exam_id} · {localizeSubject(note.subject, vaultLang)}
                    </span>
                    <span className="font-mono-num rk-caption text-[var(--rk-muted)]">{formatCount(note.estimated_read_mins, 'min')} read</span>
                  </div>
                  <h3 className={`rk-body-lg font-bold ${vaultLang === 'hi' ? 'font-hi' : ''}`}>
                    {localizeChapter(note.chapter, vaultLang)}
                  </h3>
                  <p className="rk-caption text-[var(--rk-muted)]">
                    {formatCount(note.sections.length, 'revision card')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNote(note.exam_id, note.id)}
                  className="rk-btn-primary w-full min-h-[44px] rk-caption font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Open Reader</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
          {savedNotesList.length === 0 && (
            <div className="sm:col-span-2">
              {catalogEmpty ? (
                <div className="rk-surface"><CatalogEmptyState /></div>
              ) : (
                <SculptedEmptyState
                  icon={Bookmark}
                  kicker="LIBRARY · BOOKMARKS"
                  title="No bookmarked chapters yet"
                  description="Open any chapter inside Exams → Notes and tap the bookmark icon to keep formula sheets one tap away."
                  actionLabel="Explore Short Notes"
                  onAction={onExploreShortNotes}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ================================================================
