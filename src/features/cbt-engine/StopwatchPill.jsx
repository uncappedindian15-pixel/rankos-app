import React from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';

export function StopwatchPill({ mode, secondsLeft = 0, showStartBrief = false }) {
  if (mode !== 'timed') {
    return <span className="pill-mint h-9 px-3.5 rounded-full rk-caption font-bold inline-flex items-center shrink-0">Practice</span>;
  }
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const isUrgent = !showStartBrief && secondsLeft < 300;
  const isCritical = !showStartBrief && secondsLeft < 60;
  return (
    <motion.div
      role="timer"
      aria-live={isUrgent ? 'polite' : 'off'}
      animate={isCritical ? { scale: [1, 1.05, 1] } : { scale: 1 }}
      transition={isCritical ? { duration: 0.9, repeat: Infinity } : undefined}
      className={`h-10 px-3.5 rounded-full border flex items-center gap-1.5 shrink-0 font-mono-num text-[14px] font-extrabold ${
        isCritical
          ? 'pill-coral border-[var(--rk-danger)] shadow-[0_0_16px_-4px_rgba(225,29,72,0.55)]'
          : isUrgent
            ? 'rk-pill-gold border-[var(--rk-gold)]'
            : 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border-[var(--rk-border-strong)]'
      }`}
    >
      <Clock size={14} />
      <span>{mins}:{secs}</span>
    </motion.div>
  );
}

export default StopwatchPill;
