/**
 * RankVolt — design-system primitives (Phase 1).
 * Lightweight replacements for the deleted src/ultra/motion + HomeComponents
 * helpers. Transform/opacity motion only (framer-motion m.* where already used).
 */
import React, { useEffect, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

// ---------------------------------------------------------------------------

export function AnimatedProgressRing({
  percentage = 0,
  size = 116,
  strokeWidth = 9,
  isDark = true,
  label = 'COMPLETE',
}) {
  const safe = Math.max(0, Math.min(100, Number(percentage) || 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const uid = `ring_${size}_${isDark ? 'd' : 'l'}`;
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={uid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#FFF4C7' : '#2557F5'} />
            <stop offset="100%" stopColor={isDark ? '#E6BE73' : '#0B1221'} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={isDark ? 'rgba(250,234,172,0.30)' : 'rgba(14,27,43,0.10)'} strokeWidth={strokeWidth} />
        <m.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${uid})`} strokeWidth={strokeWidth}
          strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - safe / 100) }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-mono-num text-base font-bold leading-none" style={{ color: 'var(--rk-ink)' }}>{Math.round(safe)}%</span>
        {label ? <span className="rk-caption font-semibold truncate mt-1" style={{ color: 'var(--rk-muted)' }}>{label}</span> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function SculptedEmptyState({
  icon: Icon,
  kicker = 'STATUS · READY',
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) {
  return (
    <div className={`rk-surface relative overflow-hidden text-center flex flex-col items-center justify-center ${compact ? 'p-6 sm:p-7 gap-2.5' : 'p-8 sm:p-11 gap-3'}`}>
      {Icon ? (
        <span className="rk-surface-sunken w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-muted)' }} aria-hidden="true">
          <Icon size={21} />
        </span>
      ) : null}
      <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--rk-muted)' }}>{kicker}</p>
      <h3 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>{title}</h3>
      {description ? <p className="text-sm max-w-sm" style={{ color: 'var(--rk-muted)' }}>{description}</p> : null}
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-5 rounded-full text-sm font-extrabold">
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function CatalogEmptyState({ isOwner = false, onOpenOwnerStudio, title = 'Tests coming soon' }) {
  return (
    <div className="p-6 text-center space-y-3">
      <p className="text-sm font-extrabold" style={{ color: 'var(--rk-ink)' }}>{title}</p>
      <p className="text-xs max-w-xs mx-auto" style={{ color: 'var(--rk-muted)' }}>
        Fresh papers and notes are on the way — check back soon.
      </p>
      {isOwner && onOpenOwnerStudio ? (
        <button
          type="button"
          onClick={onOpenOwnerStudio}
          className="rk-btn-primary rk-press rk-focus-ring h-10 px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
        >
          Open Owner Studio to Deploy JSON
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function ScrollToTopPill() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="rk-btn-secondary rk-press rk-focus-ring fixed right-4 z-40 w-11 h-11 rounded-full flex items-center justify-center"
      style={{ bottom: 'calc(6.5rem + env(safe-area-inset-bottom))' }}
    >
      <ArrowUp size={17} />
    </button>
  );
}

// ---------------------------------------------------------------------------

/** Minimal toast (replaces Dynamic Island capsule). toast = {id, msg, type} | null */
export function AppToast({ toast }) {
  if (!toast?.msg) return null;
  const tone = toast.type === 'error' ? 'var(--rk-danger)' : toast.type === 'success' ? 'var(--rk-success)' : 'var(--rk-ink)';
  return (
    <div
      role="status"
      aria-live="polite"
      className="rk-surface fixed left-1/2 -translate-x-1/2 z-[80] max-w-[92vw] px-4 py-3 rounded-full flex items-center gap-2 shadow-[var(--rk-elev-3)]"
      style={{ bottom: 'calc(6.25rem + env(safe-area-inset-bottom))' }}
    >
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tone }} aria-hidden="true" />
      <span className="text-xs font-bold truncate" style={{ color: 'var(--rk-ink)' }}>{toast.msg}</span>
    </div>
  );
}
