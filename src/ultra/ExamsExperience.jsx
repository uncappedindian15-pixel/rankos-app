import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight, BookOpen, FileText, Lock, Search, Share2, Sparkles, ThumbsUp, Compass, Target, Play
} from 'lucide-react';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM } from './motion';
import { playTick } from './sound';
import { formatCount } from '../shared/testUtils';

// ================================================================
// ULTRA PRO MAX EXAMS DIRECTORY (Mini Admit Passes + Community Queue)
// ================================================================
export function UltraExamsDirectory({
  exams,
  tests,
  notes,
  attempts = [],
  targetExamId = null,
  userVotes,
  isDark,
  onVote,
  onOpenExam,
  onShareReferral
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const s = new Set(exams.map((e) => e.category).filter(Boolean));
    return ['All', ...Array.from(s)];
  }, [exams]);

  const isExamLive = (e) => String(e?.status || '').toUpperCase() === 'LIVE';
  const hasVoted = (id) => (Array.isArray(userVotes) ? userVotes.includes(id) : !!userVotes?.[id]);

  const liveExams = useMemo(() => {
    return exams
      .filter(isExamLive)
      .filter((e) => category === 'All' || e.category === category)
      .filter((e) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          (e.name || '').toLowerCase().includes(q) ||
          (e.fullName || e.tagline || '').toLowerCase().includes(q) ||
          (e.category || '').toLowerCase().includes(q)
        );
      });
  }, [exams, category, query]);

  const upcomingExams = useMemo(() => {
    return [...exams]
      .filter((e) => !isExamLive(e))
      .filter((e) => category === 'All' || e.category === category)
      .filter((e) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (e.name || '').toLowerCase().includes(q) || (e.fullName || e.tagline || '').toLowerCase().includes(q);
      })
      .sort((a, b) => (b.votes || 0) - (a.votes || 0));
  }, [exams, category, query]);

  return (
    <motion.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-8"
    >
      {/* Editorial Header + Search */}
      <motion.div variants={BENTO_ITEM} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-[var(--rk-terracotta)] flex items-center gap-1.5">
            <Compass size={12} />
            <span>Exam Catalog</span>
          </p>
          <h1 className="rk-display-lg text-[var(--rk-ink)] mt-1">
            Live Exam Passes
          </h1>
          <p className="rk-body text-[var(--rk-muted)] mt-1">
            Official pattern PYQs, 5-Set chapter ladders, and KaTeX revision sheets.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter exams..."
            className="rk-input w-full h-11 pl-10 pr-4 text-sm"
          />
        </div>
      </motion.div>

      {/* Animated Category Tabs */}
      <motion.div variants={BENTO_ITEM} className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setCategory(cat)}
              className={`rk-tab-transition relative px-4 h-9 rounded-full text-xs font-bold whitespace-nowrap ${
                active ? 'text-[var(--rk-action-text)]' : 'rk-btn-secondary'
              }`}
            >
              {active && (
                <motion.span
                  transition={ULTRA_SPRINGS.fluid}
                  className="absolute inset-0 rounded-full bg-[var(--rk-action)]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Live Exam Passes Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[var(--rk-ink)]">
            Active Now ({liveExams.length})
          </h2>
          <span className="text-xs text-[var(--rk-muted)]">Tap any pass to enter its Study Engine</span>
        </div>

        <div className="rk-scroll-list grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {liveExams.map((exam) => {
            const examTests = tests.filter((t) => t.exam_id === exam.id);
            const tCount = examTests.length;
            const nCount = notes.filter((n) => n.exam_id === exam.id).length;
            const examTestIds = new Set(examTests.map((t) => t.id));
            const doneSet = new Set(
              (attempts || [])
                .filter((a) => a.examId === exam.id || examTestIds.has(a.testId))
                .map((a) => a.testId)
            );
            const doneCount = doneSet.size;
            const masteryPct = tCount > 0 ? Math.min(100, Math.round((doneCount / tCount) * 100)) : 0;
            const isTarget = targetExamId === exam.id;
            const code = (exam.short || (exam.name === 'NEET UG' ? 'NEET' : exam.name) || 'EX').toUpperCase();

            return (
              <motion.div
                key={exam.id}
                role="button"
                tabIndex={0}
                variants={BENTO_ITEM}
                whileHover={{ y: -4, transition: ULTRA_SPRINGS.tap }}
                whileTap={{ scale: 0.985 }}
                onClick={() => { playTick(); onOpenExam(exam.id, 'pyq'); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playTick();
                    onOpenExam(exam.id, 'pyq');
                  }
                }}
                className="rk-pass-ticket text-left flex flex-col justify-between p-5 group cursor-pointer focus:outline-none"
                style={isTarget ? {
                  borderColor: isDark ? 'rgba(230,190,115,0.55)' : 'var(--rk-exam-target-border, rgba(37,87,245,0.45))',
                  boxShadow: isDark
                    ? 'inset 0 1px 0 rgba(250,234,172,0.28), 0 16px 36px -14px rgba(230,190,115,0.2)'
                    : 'var(--rk-exam-target-shadow, inset 0 1px 0 rgba(255,255,255,1), 0 16px 36px -14px rgba(37,87,245,0.18))'
                } : undefined}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rk-hardware-squircle min-w-[44px] max-w-[64px] min-h-[44px] px-1.5 py-1 flex items-center justify-center text-center font-display text-[10px] font-extrabold leading-[1.1] tracking-tight whitespace-normal break-words shrink-0">
                      {code}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {isTarget && (
                        <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                          <Target size={10} /> Active Target
                        </span>
                      )}
                      <span className="pill-mint px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0">
                        Live
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-terracotta)] mt-4">
                    {exam.category || 'National Exam'}
                  </p>
                  <h3 className="font-display text-xl font-bold text-[var(--rk-ink)] mt-0.5">
                    {exam.name}
                  </h3>
                  <p className="text-xs text-[var(--rk-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                    {exam.fullName || exam.tagline || 'Structured PYQs, Subject Ladders & Formula Guides'}
                  </p>

                  {/* Personal Mastery Progress Beam */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="font-bold text-[var(--rk-muted)]">
                        {doneCount > 0
                          ? `${doneCount}/${tCount} ${tCount === 1 ? 'paper' : 'papers'} mastered`
                          : `${formatCount(tCount, 'paper')} · ${formatCount(nCount, 'guide')}`}
                      </span>
                      <span className={`font-extrabold ${doneCount > 0 ? 'text-[var(--rk-gold-ink)]' : 'text-[var(--rk-muted)]'}`}>
                        {masteryPct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: doneCount > 0 ? Math.min(1, Math.max(0, masteryPct / 100)) : 0 }}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full w-full origin-left rounded-full"
                        style={{
                          background: isDark
                            ? 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2CC)'
                            : 'var(--rk-exam-progress, linear-gradient(90deg, #0B1221, #2557F5))'
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-dashed border-[var(--rk-border-strong)] flex items-center justify-between gap-2">
                  {/* Direct 1-Tap Quick-Entry Pills */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); playTick(); onOpenExam(exam.id, 'mock'); }}
                      className="rk-btn-secondary h-7 px-2.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 hover:border-[var(--rk-gold)]"
                    >
                      <Play size={10} className="text-[var(--rk-terracotta)]" fill="currentColor" />
                      <span>Mocks</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); playTick(); onOpenExam(exam.id, 'pyq'); }}
                      className="rk-btn-secondary h-7 px-2.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 hover:border-[var(--rk-gold)]"
                    >
                      <FileText size={10} className="text-[var(--rk-gold-ink)]" />
                      <span>PYQs</span>
                    </button>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono-num text-[var(--rk-muted)] ml-1">
                      <BookOpen size={11} className="text-[var(--rk-gold)]" /> {nCount}
                    </span>
                  </div>

                  <span className="text-xs font-bold text-[var(--rk-ink)] flex items-center gap-1 group-hover:text-[var(--rk-terracotta)] transition-colors shrink-0">
                    <span>Open</span>
                    <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Community Vote-to-Unlock Queue */}
      {upcomingExams.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-gold-ink)] flex items-center gap-1">
                <Sparkles size={12} />
                <span>Community Unlock Queue</span>
              </p>
              <h2 className="rk-display-sm text-[var(--rk-ink)] mt-0.5">
                Vote to Unlock Next
              </h2>
            </div>
            <span className="rk-pill-gold px-3 py-1 rounded-full text-xs font-bold">
              Top voted launches first
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingExams.map((exam, idx) => {
              const voted = hasVoted(exam.id);
              const votes = exam.votes || 0;
              const milestone = Math.max(250, Math.ceil((votes + 60) / 100) * 100);
              const pct = Math.min(100, Math.round((votes / milestone) * 100));

              return (
                <motion.div
                  key={exam.id}
                  variants={BENTO_ITEM}
                  whileHover={{ y: -2, transition: ULTRA_SPRINGS.tap }}
                  className="rk-surface p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {idx === 0 && (
                          <span className="rk-pill-gold px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">
                            #1 Most Requested
                          </span>
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)] flex items-center gap-1">
                          <Lock size={10} /> Coming Soon
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-1.5">
                        {exam.name}
                      </h3>
                      <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                        {exam.fullName || exam.tagline || 'Bilingual PYQs & 5-Set Chapter Ladders'}
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.90 }}
                      transition={ULTRA_SPRINGS.bounce}
                      onClick={() => onVote(exam.id)}
                      className={`min-h-[40px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                        voted ? 'rk-pill-gold' : 'rk-btn-secondary'
                      }`}
                    >
                      <ThumbsUp size={13} />
                      <span>{voted ? 'Backed ✓' : 'Vote'}</span>
                    </motion.button>
                    {onShareReferral && (
                      <button
                        type="button"
                        onClick={() => onShareReferral(exam.id)}
                        className="min-h-[40px] w-10 rounded-[12px] rk-btn-secondary flex items-center justify-center shrink-0"
                        aria-label={`Share ${exam.name} referral link`}
                        title="Share referral link"
                      >
                        <Share2 size={14} />
                      </button>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rk-muted)] mb-1.5">
                      <span>{votes.toLocaleString()} aspirants backing</span>
                      <span>{pct}% of {milestone.toLocaleString()}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.min(1, Math.max(0, (Math.max(8, pct)) / 100)) }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full w-full origin-left rounded-full"
                        style={{
                          background: isDark
                            ? 'linear-gradient(90deg, #B88830, #E6BE73)'
                            : 'var(--rk-exam-progress, linear-gradient(90deg, #0B1221, #2557F5))'
                        }}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}
    </motion.div>
  );
}
