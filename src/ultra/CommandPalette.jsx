import { useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  Search, X, ArrowRight, SlidersHorizontal, Trophy, Layers,
  BookOpen, FileText, Target, CornerDownLeft, Sparkles
} from 'lucide-react';
import { ULTRA_SPRINGS } from './motion.jsx';
import { playTick } from './sound.js';
import { getChapterRegistryForExam } from '../core/syllabi.js';

// ================================================================
// RAYCAST / SPOTLIGHT ⌘K COMMAND PALETTE
// Full keyboard navigation (↑ ↓ Enter Esc) · Frosted crystal stage
// ================================================================
export function UltraCommandPalette({
  open,
  onClose,
  exams = [],
  tests = [],
  notes = [],
  targetExam,
  isDark,
  examChapterRegistry = {},
  getTestQuestionCount,
  onJumpExam,
  onJumpChapter,
  onStartTest,
  onJumpTool
}) {
  const [q, setQ] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const tools = [
      { id: 'tool-custom-test', kind: 'Tool', icon: SlidersHorizontal, title: 'Custom Test Studio', sub: 'Build subject-wise timed mock from chapter-wise mocks', action: () => onJumpTool('custom-test') },
      { id: 'tool-lb', kind: 'Tool', icon: Trophy, title: 'Weekly Rankers Leaderboard', sub: 'Compare weekly & all-time XP', action: () => onJumpTool('leaderboard') },
      { id: 'tool-vault', kind: 'Tool', icon: Layers, title: 'Mistake Vault & 3D Flashcards', sub: 'Review saved traps & stacked formula deck', action: () => onJumpTool('revise') }
    ];

    if (!term) {
      const liveExams = exams
        .filter((e) => e.status === 'LIVE')
        .slice(0, 5)
        .map((ex) => ({
          id: `ex-${ex.id}`,
          kind: 'Exam',
          icon: Target,
          title: ex.name,
          sub: ex.fullName,
          action: () => onJumpExam(ex.id)
        }));
      return [...tools, ...liveExams];
    }

    const matched = [];
    tools.forEach((t) => {
      if (t.title.toLowerCase().includes(term) || t.sub.toLowerCase().includes(term)) matched.push(t);
    });
    exams.forEach((ex) => {
      if (
        ex.name.toLowerCase().includes(term) ||
        String(ex.fullName || '').toLowerCase().includes(term) ||
        String(ex.category || '').toLowerCase().includes(term)
      ) {
        matched.push({
          id: `ex-${ex.id}`,
          kind: ex.status === 'LIVE' ? 'Exam' : 'Vote',
          icon: Target,
          title: ex.name,
          sub: ex.fullName,
          action: () => onJumpExam(ex.id)
        });
      }
    });

    const reg = targetExam?.id
      ? (examChapterRegistry[targetExam.id] || getChapterRegistryForExam(targetExam.id))
      : null;
    if (reg && Array.isArray(reg.subjects)) {
      reg.subjects.forEach((s) => {
        s.chapters.forEach((ch) => {
          if (
            ch.name.toLowerCase().includes(term) ||
            String(ch.focus || '').toLowerCase().includes(term) ||
            s.name.toLowerCase().includes(term)
          ) {
            matched.push({
              id: `ch-${s.name}-${ch.slug}`,
              kind: `${s.name}`,
              icon: BookOpen,
              title: ch.name,
              sub: ch.priority ? `${ch.priority} Priority` : 'Chapter',
              action: () => onJumpChapter(targetExam.id, s.name, ch.slug)
            });
          }
        });
      });
    }

    tests.forEach((t) => {
      if (String(t.title || '').toLowerCase().includes(term) || String(t.topic || '').toLowerCase().includes(term)) {
        const qCount = typeof getTestQuestionCount === 'function' ? getTestQuestionCount(t) : (t.questions?.length || 0);
        matched.push({
          id: `tst-${t.id}`,
          kind: t.category || 'Mock',
          icon: Sparkles,
          title: t.title,
          sub: `${qCount} Qs · ${t.duration_minutes}m`,
          action: () => onStartTest(t, 'practice')
        });
      }
    });

    notes.forEach((n) => {
      if (String(n.chapter || '').toLowerCase().includes(term) || String(n.subject || '').toLowerCase().includes(term)) {
        matched.push({
          id: `nt-${n.id}`,
          kind: 'Note',
          icon: FileText,
          title: n.chapter,
          sub: `${n.subject} · ${n.estimated_read_mins}m read`,
          action: () => onJumpTool('note', { examId: n.exam_id, noteId: n.id })
        });
      }
    });

    return matched.slice(0, 14);
  }, [q, exams, tests, notes, targetExam, examChapterRegistry, getTestQuestionCount, onJumpExam, onJumpChapter, onStartTest, onJumpTool]);

  useEffect(() => {
    setActiveIdx(0);
  }, [q, results.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (results.length > 0 ? (i + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (results.length > 0 ? (i - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter' && results[activeIdx]) {
        e.preventDefault();
        playTick();
        onClose();
        results[activeIdx].action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIdx, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-cmd-idx="${activeIdx}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIdx]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 pt-10 sm:pt-20"
          onClick={onClose}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.94, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[24px] overflow-hidden flex flex-col max-h-[90dvh] border"
            style={{
              backgroundColor: isDark ? 'rgba(11, 14, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)',
              borderColor: isDark ? 'rgba(230, 190, 115, 0.28)' : 'rgba(11, 18, 33, 0.14)',
              boxShadow: isDark
                ? '0 32px 80px -20px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(230,190,115,0.12)'
                : '0 32px 72px -20px rgba(11, 18, 33, 0.26), inset 0 1px 0 rgba(255,255,255,0.95)'
            }}
          >
            {/* Top Search Command Bar */}
            <div className="px-4 py-3.5 border-b border-[var(--rk-border)] flex items-center gap-3 shrink-0">
              <div
                className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : 'rgba(37,87,245,0.10)',
                  color: isDark ? '#E6BE73' : '#2557F5'
                }}
              >
                <Search size={16} />
              </div>
              <input
                ref={inputRef}
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Jump to exams, chapters, PYQs, notes, Custom Test..."
                className="flex-1 min-h-[44px] bg-transparent text-sm font-semibold text-[var(--rk-ink)] outline-none placeholder:text-[var(--rk-muted)]"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] px-2 py-1 rounded-md"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Command Palette"
                className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              >
                <X size={14} />
              </button>
            </div>

            {/* Section Caption */}
            <div className="px-4 pt-2.5 pb-1 flex items-center justify-between text-[var(--rk-type-xs)] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)] shrink-0">
              <span>{q.trim() ? `Results (${results.length})` : 'Quick Launch & Live Exams'}</span>
              <span className="font-mono-num">{targetExam?.short || 'RANKVOLT'}</span>
            </div>

            {/* Results List */}
            <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 pb-2.5 space-y-1">
              {results.length === 0 ? (
                <div className="py-12 text-center space-y-1.5">
                  <p className="text-sm font-bold text-[var(--rk-ink)]">No commands matched &ldquo;{q}&rdquo;</p>
                  <p className="text-xs text-[var(--rk-muted)]">Try searching an exam (ATC, AFCAT, CDS, NDA, CGCAT), chapter, PYQ, or Custom Test.</p>
                </div>
              ) : (
                results.map((item, idx) => {
                  const Icon = item.icon || Search;
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      data-cmd-idx={idx}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        playTick();
                        onClose();
                        item.action();
                      }}
                      className="relative w-full min-h-[44px] px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-3 text-left transition-colors"
                    >
                      {active && (
                        <m.span
                          layoutId="ultraCmdActiveRow"
                          transition={ULTRA_SPRINGS.fluid}
                          className="absolute inset-0 rounded-[14px] border"
                          style={{
                            backgroundColor: isDark ? 'rgba(230,190,115,0.11)' : 'rgba(37,87,245,0.08)',
                            borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(37,87,245,0.24)'
                          }}
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: active
                              ? (isDark ? 'rgba(230,190,115,0.20)' : 'rgba(37,87,245,0.14)')
                              : 'var(--rk-surface-2)',
                            color: active
                              ? (isDark ? '#FAEAAC' : '#2557F5')
                              : 'var(--rk-muted)'
                          }}
                        >
                          <Icon size={15} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-bold text-[var(--rk-ink)] truncate">{item.title}</p>
                          <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] truncate">{item.sub}</p>
                        </div>
                      </div>
                      <div className="relative z-10 flex items-center gap-2 shrink-0">
                        <span className="rk-pill-accent text-[var(--rk-type-xs)] font-extrabold px-2.5 py-0.5 rounded-full">
                          {item.kind}
                        </span>
                        {active && (
                          <ArrowRight size={14} className={isDark ? 'text-[#E6BE73]' : 'text-[#2557F5]'} />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Bottom Keyboard Shortcut Legend */}
            <div className="hidden sm:flex px-4 py-2.5 border-t border-[var(--rk-border)] items-center justify-between text-[var(--rk-type-xs)] text-[var(--rk-muted)] bg-[var(--rk-surface-2)]/60">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] font-mono-num text-[var(--rk-type-xs)]">↑↓</kbd>
                  <span>Navigate</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] font-mono-num text-[var(--rk-type-xs)] inline-flex items-center"><CornerDownLeft size={10} /></kbd>
                  <span>Open</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] font-mono-num text-[var(--rk-type-xs)]">Esc</kbd>
                  <span>Close</span>
                </span>
              </div>
              <span className="rk-kicker">RANKVOLT SPOTLIGHT</span>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
