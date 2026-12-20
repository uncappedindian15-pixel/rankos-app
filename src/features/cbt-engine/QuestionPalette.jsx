import React from 'react';
import { formatCount } from '../../shared/testUtils';

export function QuestionPalette({
  questions,
  visibleIndices,
  currentIndex,
  answers,
  marked,
  getPaletteStyle,
  onSelect,
  activeSection,
  paletteCounts,
  marksPositive,
  marksNegative,
  mobile = false,
  onClose
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--rk-border)] shrink-0">
        <div>
          <h3 className="rk-body font-bold">Question Palette</h3>
          <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
            {activeSection === 'All' ? formatCount(questions.length, 'question', 'questions') : `${activeSection} · ${formatCount(visibleIndices.length, 'question', 'questions')}`}
          </span>
        </div>
        {mobile && onClose && (
          <button type="button" onClick={onClose} aria-label="Close Question Palette" className="w-10 h-10 rounded-[12px] rk-btn-secondary flex items-center justify-center">×</button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 py-3 pr-1">
        <div className="grid grid-cols-5 gap-2">
          {visibleIndices.map((questionIndex) => {
            const question = questions[questionIndex];
            const isAnsweredAndMarked = Boolean(marked[question.id]) && answers[question.id] !== undefined;
            return (
              <button
                key={question.id}
                type="button"
                onClick={() => onSelect(questionIndex)}
                aria-label={`Jump to question ${questionIndex + 1}`}
                className={`rk-palette-cell relative min-h-[44px] rounded-[12px] border font-mono-num rk-caption font-bold flex items-center justify-center ${getPaletteStyle(question)}`}
              >
                <span>{questionIndex + 1}</span>
                {isAnsweredAndMarked && <span className="w-2 h-2 rounded-full bg-[var(--rk-success)] ring-1 ring-white absolute top-1 right-1" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="pt-3 border-t border-[var(--rk-border)] space-y-2.5 shrink-0">
        <div className="grid grid-cols-2 gap-2 rk-caption font-semibold">
          <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-success)]" /> Answered ({paletteCounts.ans})</div>
          <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-danger)]" /> Not Answered ({paletteCounts.notAns})</div>
          <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-action)]" /> Marked ({paletteCounts.mrk})</div>
          <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)]" /> Not Visited ({paletteCounts.notVis})</div>
        </div>
        {!mobile && <p className="rk-caption text-[var(--rk-muted)]">Keys: 1-4 select · ←/→ move · M mark · +{marksPositive} / -{marksNegative}</p>}
      </div>
    </>
  );

  return mobile ? (
    <div className="bg-[var(--rk-surface-1)] border-l border-[var(--rk-border-strong)] w-[320px] max-w-[90vw] h-full p-4 flex flex-col">{content}</div>
  ) : (
    <div className="rk-surface p-4 sticky top-28 flex flex-col max-h-[calc(100vh-140px)]">{content}</div>
  );
}

export default QuestionPalette;
