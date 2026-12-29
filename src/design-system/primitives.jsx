/**
 * RankVolt — design-system primitives (Phase 1).
 * Lightweight replacements for the deleted src/ultra/motion + HomeComponents
 * helpers. Transform/opacity motion only (framer-motion m.* where already used).
 */
import { useEffect, useId, useState } from 'react';
import { m, useReducedMotionConfig } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

// ---------------------------------------------------------------------------

export function AnimatedProgressRing({
  percentage = 0,
  size = 116,
  strokeWidth = 9,
  isDark = false,
  label = 'COMPLETE',
}) {
  const safe = Math.max(0, Math.min(100, Number(percentage) || 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const reducedMotion = useReducedMotionConfig();
  const uid = useId().replace(/:/g, '');
  const gradientId = `rk-progress-ring-${uid}`;
  const targetOffset = circ * (1 - safe / 100);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`${label || 'Progress'}: ${Math.round(safe)}%`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? 'var(--rk-gold-light)' : 'var(--rk-cobalt-fixed)'} />
            <stop offset="100%" stopColor={isDark ? 'var(--rk-gold-fixed)' : 'var(--rk-navy-fixed)'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isDark ? 'var(--rk-hero-dark-border)' : 'var(--rk-border-strong)'}
          strokeWidth={strokeWidth}
        />
        <m.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={reducedMotion ? false : { strokeDashoffset: circ }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none" aria-hidden="true">
        <span
          className="font-mono-num text-base font-bold leading-none"
          style={{ color: isDark ? 'var(--rk-hero-dark-ink)' : 'var(--rk-ink)' }}
        >
          {Math.round(safe)}%
        </span>
        {label ? (
          <span
            className="rk-caption font-semibold truncate mt-1"
            style={{ color: isDark ? 'var(--rk-hero-dark-muted)' : 'var(--rk-muted)' }}
          >
            {label}
          </span>
        ) : null}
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
  body,
}) {
  const emptyDescription = description ?? body;
  return (
    <div className={`rk-surface relative overflow-hidden text-center flex flex-col items-center justify-center ${compact ? 'p-6 sm:p-7 gap-2.5' : 'p-8 sm:p-11 gap-3'}`}>
      {Icon ? (
        <span className="rk-surface-sunken w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-muted)' }} aria-hidden="true">
          <Icon size={21} />
        </span>
      ) : null}
      <p className="text-[var(--rk-type-xs)] font-bold uppercase tracking-[0.16em] leading-none" style={{ color: 'var(--rk-muted)' }}>{kicker}</p>
      <h3 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>{title}</h3>
      {emptyDescription ? <p className="text-sm max-w-sm" style={{ color: 'var(--rk-muted)' }}>{emptyDescription}</p> : null}
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] min-w-[44px] px-5 rounded-full text-sm font-extrabold">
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
          className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] min-w-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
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
  const reducedMotion = useReducedMotionConfig();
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
      onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
      className="rk-btn-secondary rk-press rk-focus-ring fixed right-4 z-40 w-11 h-11 rounded-full flex items-center justify-center"
      style={{ bottom: 'calc(6.5rem + env(safe-area-inset-bottom))' }}
    >
      <ArrowUp size={17} />
    </button>
  );
}
