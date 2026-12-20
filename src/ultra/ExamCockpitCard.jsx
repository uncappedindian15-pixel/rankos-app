import React from 'react';
import { ArrowRight, Calendar, CheckCircle2, Flame, Target } from 'lucide-react';
import { formatCount, formatDayCount } from '../shared/testUtils';

function getMotifKind(exam = {}) {
  const source = `${exam.category || ''} ${exam.name || ''}`.toLowerCase();
  if (/(aviation|defence|defense|afcat|cds|atc|air force|navy)/.test(source)) return 'aviation';
  if (/(neet|medical|biology)/.test(source)) return 'medical';
  return 'engineering';
}

function CockpitMotif({ kind, isDark }) {
  const line = isDark ? 'rgba(230,190,115,0.72)' : 'rgba(37,87,245,0.62)';
  const soft = isDark ? 'rgba(230,190,115,0.34)' : 'rgba(37,87,245,0.24)';
  if (kind === 'medical') {
    return (
      <svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
        <path d="M0 130h112l18-2 16-72 20 124 23-91 18 41h52l17-1 18-38 17 39h82l21-1 18-28 16 29h110" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M0 130h520" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="3 10" />
      </svg>
    );
  }
  if (kind === 'aviation') {
    return (
      <svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
        <circle cx="410" cy="102" r="82" fill="none" stroke={soft} strokeWidth="1.5" />
        <circle cx="410" cy="102" r="48" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="3 8" />
        <path d="M410 15v174M323 102h174M348 40l124 124M472 40L348 164" stroke={soft} strokeWidth="1" />
        <path d="M410 102L475 66" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M410 12v10M410 182v10M320 102h10M490 102h10" stroke={line} strokeWidth="2" strokeLinecap="round" />
        <circle cx="410" cy="102" r="4" fill={line} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="cockpit-grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={soft} />
        </pattern>
      </defs>
      <rect width="520" height="220" fill="url(#cockpit-grid)" />
      <path d="M-20 180C90 160 118 36 236 70s126 116 304 12" fill="none" stroke={line} strokeWidth="2" />
      <path d="M-20 194C92 174 122 50 238 84s128 112 302 18" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="4 8" />
      <path d="M332 0v220M420 0v220" stroke={soft} strokeWidth="1" strokeDasharray="2 10" />
    </svg>
  );
}

export function ExamCockpitCard({
  exam,
  isDark,
  daysLeft,
  dailyPace,
  accuracy = 0,
  dailyGoalDone = 0,
  dailyGoalTotal = 3,
  streakDays = 0,
  masteryPct = 0,
  primaryLabel,
  onPrimary,
  onSetDate,
  onSwitchExam
}) {
  const motifKind = getMotifKind(exam);
  const examLabel = exam?.name || 'Active Exam';
  const countdown = daysLeft === null || daysLeft === undefined
    ? 'Set exam date'
    : `${formatDayCount(daysLeft)}${dailyPace ? ` · ${formatCount(dailyPace, 'paper')}/day` : ''}`;

  return (
    <section
      aria-labelledby="exam-cockpit-title"
      className="relative isolate overflow-hidden rounded-[28px] border p-4 sm:p-5"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #0B0E15 0%, #101827 62%, #111B2C 100%)'
          : 'linear-gradient(135deg, #FFFFFF 0%, #F2F6FE 62%, #EAF0FF 100%)',
        borderColor: isDark ? 'rgba(230,190,115,0.38)' : 'rgba(37,87,245,0.20)',
        boxShadow: isDark ? '0 24px 50px -24px rgba(0,0,0,0.9)' : '0 24px 50px -28px rgba(37,87,245,0.28)'
      }}
    >
      <div className="absolute inset-0 opacity-[0.07] pointer-events-none" aria-hidden="true">
        <CockpitMotif kind={motifKind} isDark={isDark} />
      </div>
      <div className="relative z-10 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${isDark ? 'text-[#E6BE73]' : 'text-[var(--rk-terracotta)]'}`}>Exam command cockpit</p>
            <h1 id="exam-cockpit-title" className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1 leading-tight break-words">
              Ready for the next set?
            </h1>
          </div>
          <button
            type="button"
            onClick={onSwitchExam}
            className="shrink-0 max-w-[58%] inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] sm:text-[11px] font-extrabold whitespace-normal"
            style={{
              borderColor: isDark ? 'rgba(230,190,115,0.40)' : 'rgba(37,87,245,0.20)',
              color: isDark ? '#FAEAAC' : 'var(--rk-action-ink)',
              backgroundColor: isDark ? 'rgba(230,190,115,0.10)' : 'rgba(37,87,245,0.07)'
            }}
            title={examLabel}
          >
            <Target size={12} className="shrink-0" />
            <span className="break-words text-left leading-tight">{exam?.short || examLabel}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onSetDate} className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)]">
            <Calendar size={13} className="shrink-0" />
            <span>{countdown}</span>
          </button>
          <span className="text-[var(--rk-border-strong)]">·</span>
          <span className="text-[11px] font-bold text-[var(--rk-muted)]">{Math.round(Number(masteryPct) || 0)}% mastery</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-[16px] border border-[var(--rk-border)] bg-[var(--rk-surface-1)]/75 p-3 min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--rk-muted)] truncate">Accuracy</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1">{Math.round(Number(accuracy) || 0)}%</p>
          </div>
          <div className="rounded-[16px] border border-[var(--rk-border)] bg-[var(--rk-surface-1)]/75 p-3 min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--rk-muted)] truncate">Today</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1">{dailyGoalDone}/{dailyGoalTotal}</p>
            <p className="text-[9px] text-[var(--rk-muted)] mt-0.5 truncate">sets complete</p>
          </div>
          <div className="rounded-[16px] border border-[var(--rk-border)] bg-[var(--rk-surface-1)]/75 p-3 min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--rk-muted)] truncate">Streak</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1 flex items-center gap-1">{streakDays}<Flame size={15} className="text-[var(--rk-terracotta)]" /></p>
            <p className="text-[9px] text-[var(--rk-muted)] mt-0.5 truncate">{streakDays === 1 ? 'day' : 'days'}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-[var(--rk-muted)]">
            <span>Exam mastery</span>
            <span>{Math.round(Number(masteryPct) || 0)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, Number(masteryPct) || 0))}%`, background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)' }} />
          </div>
        </div>

        <button
          type="button"
          onClick={onPrimary}
          className="w-full min-h-[48px] px-4 rounded-[15px] rk-btn-primary font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <CheckCircle2 size={16} />
          <span className="min-w-0 truncate">{primaryLabel || 'Open Practice →'}</span>
          <ArrowRight size={16} className="shrink-0" />
        </button>
      </div>
    </section>
  );
}

export default ExamCockpitCard;
