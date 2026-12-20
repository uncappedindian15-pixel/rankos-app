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

export function HomeGreeting({ name, streakDays = 0, goalsDone = 0, goalsTotal = 3, daysLeft = null, examName = 'your exam', weekActivity = [] }) {
  const reduce = useReducedMotion();
  const raw = String(name || '').trim().split(/\s+/)[0] || '';
  // name === undefined/null means the user has not hydrated yet: show a neutral skeleton, never the 'Aspirant' fallback.
  const notHydrated = name === undefined || name === null;
  const first = raw && raw.toLowerCase() !== 'guest' ? raw : 'Aspirant';
  const pct = goalsTotal > 0 ? Math.round((goalsDone / goalsTotal) * 100) : 0;
  const maxCount = Math.max(1, ...weekActivity.map((d) => d.count));

  return (
    <section
      aria-label="Your day"
      className="relative overflow-hidden rounded-[28px] border border-[var(--rk-border)] bg-[var(--rk-surface-1)] p-5 sm:p-6 shadow-[var(--rk-elev-2)]"
      style={{
        backgroundImage:
          'radial-gradient(120% 90% at 100% 0%, rgba(230,190,115,0.16), transparent 60%), radial-gradient(90% 80% at 0% 100%, rgba(37,87,245,0.14), transparent 62%)'
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--rk-muted)]">{greetingPrefix()}</p>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-[var(--rk-gold-border)] bg-[var(--rk-surface-2)]" aria-label={`${streakDays} day streak`}>
            <motion.span
              aria-hidden="true"
              className="inline-flex origin-bottom"
              animate={reduce || streakDays === 0 ? undefined : { scale: [1, 1.12, 1], rotate: [0, -4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Flame size={14} className="text-[var(--rk-gold)]" />
            </motion.span>
            <span className="font-mono-num text-[13px] font-extrabold text-[var(--rk-ink)]">{streakDays}</span>
          </div>
          <ProgressRing value={pct} size={40} stroke={4} label={`Daily goals ${goalsDone} of ${goalsTotal} done`}>
            <span className="font-mono-num text-[10px] font-extrabold text-[var(--rk-ink)]">{goalsDone}/{goalsTotal}</span>
          </ProgressRing>
        </div>
      </div>

      <h1
        className="mt-1 text-[44px] sm:text-[52px] leading-[0.95] text-[var(--rk-ink)] break-words"
        style={{ fontFamily: "'Instrument Serif', 'Noto Sans Devanagari', serif", fontStyle: 'italic', fontWeight: 400 }}
      >
        {notHydrated ? (
          <span aria-hidden="true" className="inline-block h-[40px] w-40 sm:w-52 rounded-xl bg-[var(--rk-surface-3)] align-middle" />
        ) : first}
      </h1>

      <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-4 items-end">
        <div className="min-w-0">
          {daysLeft === null ? (
            <p className="text-[13px] font-bold text-[var(--rk-muted)] max-w-[14ch]">Set your {examName} date to start the countdown</p>
          ) : (
            <>
              <p className="font-mono-num text-[56px] sm:text-[64px] font-extrabold leading-none text-[var(--rk-ink)] tabular-nums">{daysLeft}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.16em] leading-snug text-[var(--rk-muted)] break-words max-w-[18ch]">
                {daysLeft === 0 ? `${examName} is today` : `${daysLeft === 1 ? 'day' : 'days'} to ${examName}`}
              </p>
            </>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mb-2">Last 7 days</p>
          <ul className="flex items-end justify-between gap-1.5 h-[64px] m-0 p-0 list-none" aria-label="Activity over the last 7 days">
            {weekActivity.map((day) => {
              const ratio = day.count / maxCount;
              return (
                <li key={day.key} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
                  <span className="relative w-full h-[44px] rounded-[8px] bg-[var(--rk-surface-3)] overflow-hidden" title={`${day.count} ${day.count === 1 ? 'mock' : 'mocks'}`}>
                    <span
                      className={`absolute inset-x-0 bottom-0 h-full rounded-[8px] origin-bottom ${day.today ? 'bg-[var(--rk-gold)]' : 'bg-[var(--rk-action)]'}`}
                      style={{ transform: `scaleY(${day.count > 0 ? Math.max(0.18, ratio) : 0})`, transition: 'transform 500ms cubic-bezier(0.22,1,0.36,1)' }}
                    />
                  </span>
                  <span className={`text-[10px] font-bold ${day.today ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)]'}`}>{day.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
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
