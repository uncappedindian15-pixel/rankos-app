import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, CheckCircle2, Flame, Target } from 'lucide-react';
import { formatCount, formatDayCount } from '../shared/testUtils';
import { AnimatedProgressRing } from './motion';

function getMotifKind(exam = {}) {
  const source = `${exam.category || ''} ${exam.name || ''}`.toLowerCase();
  if (/(aviation|defence|defense|afcat|cds|atc|air force|navy)/.test(source)) return 'aviation';
  if (/(neet|medical|biology)/.test(source)) return 'medical';
  return 'engineering';
}

function CockpitMotif({ kind, isDark }) {
  const line = isDark ? 'rgba(250,234,172,0.86)' : 'rgba(126,190,255,0.92)';
  const soft = isDark ? 'rgba(230,190,115,0.40)' : 'rgba(126,190,255,0.32)';
  const svgMotion = {
    animate: { opacity: [0.50, 0.90, 0.50], rotate: [0, 0.35, 0] },
    transition: { duration: 8, repeat: Infinity, ease: 'easeInOut' },
    style: { transformOrigin: '78% 50%' }
  };

  if (kind === 'medical') {
    return (
      <motion.svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false" {...svgMotion}>
        <motion.g animate={{ y: [0, -2, 0] }} transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}>
          <path d="M0 130h112l18-2 16-72 20 124 23-91 18 41h52l17-1 18-38 17 39h82l21-1 18-28 16 29h110" fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M0 130h520" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="3 10" />
        </motion.g>
      </motion.svg>
    );
  }

  if (kind === 'aviation') {
    return (
      <motion.svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false" {...svgMotion}>
        <motion.g animate={{ rotate: [0, 2, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '410px 102px' }}>
          <circle cx="410" cy="102" r="82" fill="none" stroke={soft} strokeWidth="1.5" />
          <circle cx="410" cy="102" r="48" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="3 8" />
          <path d="M410 15v174M323 102h174M348 40l124 124M472 40L348 164" stroke={soft} strokeWidth="1" />
          <path d="M410 102L475 66" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M410 12v10M410 182v10M320 102h10M490 102h10" stroke={line} strokeWidth="2" strokeLinecap="round" />
          <circle cx="410" cy="102" r="4" fill={line} />
        </motion.g>
      </motion.svg>
    );
  }

  return (
    <motion.svg viewBox="0 0 520 220" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false" {...svgMotion}>
      <defs>
        <pattern id="cockpit-grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={soft} />
        </pattern>
      </defs>
      <motion.g animate={{ x: [0, 4, 0] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}>
        <rect width="520" height="220" fill="url(#cockpit-grid)" />
        <path d="M-20 180C90 160 118 36 236 70s126 116 304 12" fill="none" stroke={line} strokeWidth="2" />
        <path d="M-20 194C92 174 122 50 238 84s128 112 302 18" fill="none" stroke={soft} strokeWidth="1" strokeDasharray="4 8" />
        <path d="M332 0v220M420 0v220" stroke={soft} strokeWidth="1" strokeDasharray="2 10" />
      </motion.g>
    </motion.svg>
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
      className="rk-cockpit-hero relative isolate overflow-hidden rounded-[30px] border p-4 sm:p-6"
      data-motif={motifKind}
    >
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#3B82F6]/20" />
        <div className="absolute -bottom-32 -left-12 h-64 w-64 rounded-full bg-[#14B8A6]/10" />
        <CockpitMotif kind={motifKind} isDark={isDark} />
      </div>

      <div className="relative z-10 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:gap-5">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.20em] text-[#8FD6FF]">Exam command cockpit</p>
            <h1 id="exam-cockpit-title" className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1 leading-tight break-words">
              Ready for the next set?
            </h1>
            <button
              type="button"
              onClick={onSwitchExam}
              className="mt-3 max-w-full inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10px] sm:text-[11px] font-extrabold text-white/90 hover:bg-white/15"
              title={examLabel}
            >
              <Target size={12} className="shrink-0 text-[#FAEAAC]" />
              <span className="break-words text-left leading-tight">{exam?.short || examLabel}</span>
            </button>
          </div>
          <div className="pt-0.5" aria-label={`${Math.round(Number(masteryPct) || 0)} percent exam mastery`}>
            <AnimatedProgressRing percentage={masteryPct} size={94} strokeWidth={7} isDark label="MASTERY" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num font-bold text-white/70">
          <button type="button" onClick={onSetDate} className="inline-flex items-center gap-1.5 hover:text-white">
            <Calendar size={13} className="shrink-0 text-[#8FD6FF]" />
            <span>{countdown}</span>
          </button>
          <span className="text-white/30">·</span>
          <span>{Math.round(Number(masteryPct) || 0)}% mastery tracked</span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rk-cockpit-kpi">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-white/60">Accuracy</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-white mt-1">{Math.round(Number(accuracy) || 0)}%</p>
          </div>
          <div className="rk-cockpit-kpi">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-white/60">Today</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-white mt-1">{dailyGoalDone}/{dailyGoalTotal}</p>
            <p className="text-[9px] text-white/55 mt-0.5">sets complete</p>
          </div>
          <div className="rk-cockpit-kpi">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-white/60">Streak</p>
            <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-white mt-1 flex items-center gap-1">{streakDays}<Flame size={15} className="text-[#F6C866]" /></p>
            <p className="text-[9px] text-white/55 mt-0.5">{streakDays === 1 ? 'day' : 'days'}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-white/65">
            <span>Mastery runway</span>
            <span>{Math.round(Number(masteryPct) || 0)}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: Math.min(1, Math.max(0, (Number(masteryPct) || 0) / 100)) }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#14B8A6] to-[#F6C866]"
            />
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onPrimary}
          className="rk-cockpit-cta w-full min-h-[50px] px-4 rounded-[16px] font-extrabold text-sm flex items-center justify-center gap-2"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span className="min-w-0 break-words">{primaryLabel || 'Open Practice'}</span>
          <ArrowRight size={16} className="shrink-0" />
        </motion.button>
      </div>
    </section>
  );
}

export default ExamCockpitCard;
