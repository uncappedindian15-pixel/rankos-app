import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, RotateCcw, Layers, ArrowRight } from 'lucide-react';
import { ProgressRing, Card } from '../design-system';

/*
 * Presentation-only pieces for the Home dashboard. They receive values that the
 * dashboard already computed and call handlers it already owns. No data access here.
 */

function greetingPrefix(date = new Date()) {
  const hr = date.getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomeGreeting({ name, streakDays = 0, goalsDone = 0, goalsTotal = 3, daysLeft = null, examName = 'your exam' }) {
  const reduce = useReducedMotion();
  const raw = String(name || '').trim().split(/\s+/)[0] || '';
  const first = raw && raw.toLowerCase() !== 'guest' ? raw : 'Aspirant';
  const subline = daysLeft === null
    ? `Set your ${examName} date to plan every day`
    : daysLeft === 0
      ? `${examName} is today. Stay calm, you have prepared for this.`
      : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} to ${examName}`;
  const pct = goalsTotal > 0 ? Math.round((goalsDone / goalsTotal) * 100) : 0;

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)] truncate">{greetingPrefix()}</p>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold leading-tight text-[var(--rk-ink)] truncate">{first}</h1>
        <p className="text-[13px] text-[var(--rk-muted)] mt-0.5 break-words">{subline}</p>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <div
          className="flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--rk-gold-border)] bg-[var(--rk-surface-1)]"
          aria-label={`${streakDays} day streak`}
        >
          <motion.span
            aria-hidden="true"
            className="inline-flex origin-bottom"
            animate={reduce || streakDays === 0 ? undefined : { scale: [1, 1.12, 1], rotate: [0, -4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Flame size={16} className="text-[var(--rk-gold)]" />
          </motion.span>
          <span className="font-mono-num text-[14px] font-extrabold text-[var(--rk-ink)]">{streakDays}</span>
        </div>
        <ProgressRing value={pct} size={44} stroke={5} label={`Daily goals ${goalsDone} of ${goalsTotal} done`}>
          <span className="font-mono-num text-[11px] font-extrabold text-[var(--rk-ink)]">{goalsDone}/{goalsTotal}</span>
        </ProgressRing>
      </div>
    </header>
  );
}

export function ContinueCard({ title, questionNumber = null, onResume }) {
  return (
    <Card as="section" aria-label="Continue where you left off" className="flex items-center gap-3 border-[var(--rk-action-border)]">
      <span className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 bg-[var(--rk-action-soft)] text-[var(--rk-action-ink)]" aria-hidden="true">
        <RotateCcw size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--rk-muted)]">Continue where you left off</p>
        <p className="text-[14px] font-extrabold text-[var(--rk-ink)] truncate">{title}</p>
        {questionNumber ? <p className="font-mono-num text-[11px] text-[var(--rk-muted)]">Question {questionNumber}</p> : null}
      </div>
      <button
        type="button"
        onClick={onResume}
        className="rk-press rk-focus-ring rk-btn-primary min-h-[44px] px-4 text-[13px] font-extrabold shrink-0"
      >
        Resume
      </button>
    </Card>
  );
}

export function RevisionDueCard({ count, onOpen }) {
  if (count <= 0) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="rk-press rk-focus-ring w-full text-left rounded-[var(--rk-r-md)] border border-[var(--rk-gold-border)] bg-[var(--rk-surface-1)] p-4 flex items-center gap-3 min-h-[44px]"
    >
      <span className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 bg-[rgba(245,158,11,0.14)] text-[var(--rk-gold)]" aria-hidden="true">
        <Layers size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--rk-muted)]">Revision due today</span>
        <span className="block text-[14px] font-extrabold text-[var(--rk-ink)] break-words">
          {count} {count === 1 ? 'question' : 'questions'} from your Mistake Vault
        </span>
      </span>
      <ArrowRight size={16} className="text-[var(--rk-muted)] shrink-0" aria-hidden="true" />
    </button>
  );
}
