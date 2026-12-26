import { useMemo } from 'react';
import { m } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Target, Layers, History,
  FileCheck, BookOpen, CheckCircle2, Sparkles
} from 'lucide-react';
import { EXAMS, SYLLABUS_SUMMARY } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM } from '../../ultra/motion.jsx';
import { playTick, playChime } from '../../shared/sound.js';
import { getExamMockAccess } from '../../core/pass.js';

export function ExamDirectory({
  exams,
  tests = [],
  notes = [],
  attempts = [],
  targetExamId,
  hasPass = false,
  theme,
  isDark: isDarkProp,
  onSelectExam,
  onOpenExam,
  onSetTarget,
  onBack,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const examList = useMemo(() => (Array.isArray(exams) && exams.length > 0 ? exams : EXAMS), [exams]);
  const openExam = onOpenExam || onSelectExam;

  const statsByExam = useMemo(() => {
    const map = {};
    for (const exam of examList) {
      const exTests = tests.filter((t) => t.exam_id === exam.id);
      const exNotes = notes.filter((n) => n.exam_id === exam.id);
      const exAttempts = attempts.filter((a) => (a.examId || a.exam_id) === exam.id);
      const attemptedTestIds = new Set(exAttempts.map((a) => a.testId || a.test_id).filter(Boolean));
      const pct = exTests.length > 0 ? Math.min(100, Math.round((attemptedTestIds.size / exTests.length) * 100)) : 0;
      map[exam.id] = {
        totalTests: exTests.length,
        totalNotes: exNotes.length,
        doneCount: attemptedTestIds.size,
        pct,
        access: getExamMockAccess(exTests),
      };
    }
    return map;
  }, [examList, tests, notes, attempts]);

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-5 pb-4"
    >
      <m.header variants={BENTO_ITEM} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onBack(); }}
              aria-label="Back to Home"
              className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ChevronLeft size={15} />
              <span>Home</span>
            </m.button>
          )}
          <div>
            <p className="rk-kicker">Defence &amp; Aviation exam categories</p>
            <h1 className="font-display text-2xl font-extrabold text-[var(--rk-ink)]">
              Defence &amp; Aviation Directory
            </h1>
          </div>
        </div>
        <span className="rk-pill-neutral px-3 py-1.5 rounded-full text-[11px] font-mono-num font-extrabold">
          {examList.length} exam categories
        </span>
      </m.header>

      {/* Sculpted Notched Boarding-Pass Exam Cards */}
      <m.div variants={BENTO_ITEM} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {examList.map((exam) => {
          const isTarget = exam.id === targetExamId;
          const st = statsByExam[exam.id] || { totalTests: 0, totalNotes: 0, doneCount: 0, pct: 0, access: { free: 0, locked: 0, mock: { free: 0, total: 0 }, pyq: { free: 0, total: 0 } } };
          const summary = SYLLABUS_SUMMARY[exam.id];
          const chapters = summary?.totalChapters || 0;
          const marking = exam.marking
            ? `+${exam.marking.correct} / ${exam.marking.wrong ? `-${exam.marking.wrong}` : '0'}`
            : 'Official pattern';

          return (
            <div
              key={exam.id}
              className="rk-pass-ticket p-5 flex flex-col justify-between gap-4 border transition-all"
              style={{
                backgroundColor: 'var(--rk-surface-1)',
                borderColor: isTarget
                  ? (isDark ? 'rgba(230,190,115,0.52)' : 'rgba(37,87,245,0.42)')
                  : 'var(--rk-border-strong)',
                boxShadow: isTarget ? 'var(--rk-elev-2)' : 'var(--rk-elev-1)',
              }}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isTarget ? (
                        <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1">
                          <Sparkles size={10} />
                          <span>Active Target</span>
                        </span>
                      ) : (
                        <span className="pill-mint px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-[0.12em]">
                          {exam.category || 'LIVE'}
                        </span>
                      )}
                      <span className="text-[11px] font-mono-num font-bold text-[var(--rk-muted)]">
                        {marking}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-[var(--rk-ink)] mt-1.5">
                      {exam.name}
                    </h2>
                    <p className="text-xs text-[var(--rk-muted)] mt-0.5 leading-snug">
                      {exam.fullName}
                    </p>
                  </div>

                  {!isTarget && onSetTarget && (
                    <button
                      type="button"
                      onClick={() => { playChime(); onSetTarget(exam.id); }}
                      className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-bold shrink-0 inline-flex items-center gap-1"
                    >
                      <Target size={12} />
                      <span>Set Target</span>
                    </button>
                  )}
                  {isTarget && (
                    <CheckCircle2 size={18} className="text-[var(--rk-accent)] shrink-0 mt-1" />
                  )}
                </div>

                {/* Mastery Progress Beam */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-num font-bold text-[var(--rk-muted)]">
                    <span>{chapters} Syllabus Chapters · {st.totalTests} papers · {st.totalNotes} notes</span>
                    <span className="text-[var(--rk-ink)]">{st.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--rk-surface-2)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(st.pct, st.doneCount > 0 ? 6 : 0)}%`,
                        background: isDark
                          ? 'linear-gradient(90deg, #E6BE73, #FAEAAC)'
                          : 'linear-gradient(90deg, #2557F5, #3B7BFF)',
                      }}
                    />
                  </div>
                </div>

                {!hasPass && (
                  <div
                    className="rk-surface-sunken rounded-rk-sm px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold"
                    aria-label={`${exam.name} free and remaining full papers`}
                    data-free-count={st.access.free}
                    data-remaining-count={st.access.locked}
                  >
                    <span className="text-[var(--rk-success-ink)]">Free: {st.access.free} full paper{st.access.free === 1 ? '' : 's'}</span>
                    <span className="text-[var(--rk-muted)]">Remaining: {st.access.locked} with Pass</span>
                    <span className="w-full text-[10px] font-semibold text-[var(--rk-muted)]">
                      {st.access.mock.free}/{st.access.mock.total} regular mocks free · {st.access.pyq.free}/{st.access.pyq.total} full PYQs free
                    </span>
                  </div>
                )}
              </div>

              {/* Direct 1-Tap Pillar Chips + Main Open Workspace Button */}
              <div className="pt-3 border-t border-dashed border-[var(--rk-border-strong)] space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Blocks', icon: Layers, args: [exam.id, 'mock', 'chapter'] },
                    { label: 'PYQs', icon: History, args: [exam.id, 'pyq'] },
                    { label: 'Mocks', icon: FileCheck, args: [exam.id, 'mock', 'full'] },
                    { label: 'Notes', icon: BookOpen, args: [exam.id, 'notes'] },
                  ].map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => { playTick(); openExam?.(...chip.args); }}
                        className="min-h-[44px] px-3 rounded-full bg-[var(--rk-surface-2)] hover:bg-[var(--rk-surface-3)] border border-[var(--rk-border)] text-xs font-bold text-[var(--rk-ink-2)] inline-flex items-center gap-1 transition-colors"
                      >
                        <Icon size={11} />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>

                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={ULTRA_SPRINGS.tap}
                  aria-label={`Open ${exam.name} workspace`}
                  onClick={() => { playTick(); openExam?.(exam.id, 'mock'); }}
                  className="w-full rk-btn-primary min-h-[44px] text-xs flex items-center justify-center gap-2"
                >
                  <span>Open {exam.name} Workspace</span>
                  <ChevronRight size={15} />
                </m.button>
              </div>
            </div>
          );
        })}
      </m.div>
    </m.div>
  );
}
