/**
 * RankVolt — All Exams directory (Phase 1). Lists ONLY the 5 v2 exams.
 * Replaces the deleted UltraExamsDirectory (28-exam picker).
 */
import { ArrowRight } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { playTick } from '../../shared/sound.js';

export function ExamDirectory({ tests = [], attempts = [], targetExamId, onOpenExam }) {
  return (
    <section aria-label="All exams" className="rv-exam-directory space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold" style={{ color: 'var(--rk-ink)' }}>All Exams</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--rk-muted)' }}>
          Five officer-entry exams. One clean cockpit — blocks, PYQs, mocks, notes &amp; flashcards inside each.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {EXAMS.map((exam) => {
          const examTests = tests.filter((t) => t.exam_id === exam.id);
          const done = attempts.filter((a) => examTests.some((t) => t.id === a.testId)).length;
          const isTarget = exam.id === targetExamId;
          return (
            <button
              key={exam.id}
              type="button"
              onClick={() => { playTick(); onOpenExam?.(exam.id, 'mock', 'chapter'); }}
              className="rv-exam-card rk-press rk-focus-ring rk-raised w-full text-left p-4 min-h-[120px] flex flex-col gap-1.5"
              data-target={isTarget ? 'true' : undefined}
              aria-label={`Open ${exam.name} workspace`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>{exam.name}</span>
                {isTarget ? (
                  <span className="rk-chip-soft shrink-0" data-active="true">Target</span>
                ) : (
                  <ArrowRight size={16} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
                )}
              </span>
              <span className="text-[11px] leading-snug" style={{ color: 'var(--rk-muted)' }}>{exam.fullName}</span>
              <span className="text-xs font-extrabold" style={{ color: 'var(--rk-accent)' }}>{exam.tagline}</span>
              <span className="text-[11px] font-bold mt-auto" style={{ color: 'var(--rk-muted)' }}>
                {examTests.length} papers live{examTests.length > 0 ? ` · ${done} attempted` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
