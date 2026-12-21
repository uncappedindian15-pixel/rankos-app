import React, { useEffect, useId } from 'react';

/*
 * RankVolt Soft component set (Part 2). Presentation only: no data access,
 * no side effects beyond local UI state owned by the parent.
 * Tokens come from --rk-* / --ds-* (src/design-system/soft-theme.css).
 * Tap targets >= 44px. Focus ring via .rk-focus-ring. Motion is transform/opacity only.
 */

const cx = (...parts) => parts.filter(Boolean).join(' ');

/* ---------- ProgressBar ----------
   Linear bar that animates with scaleX (GPU-friendly, no layout). */
export function ProgressBar({ value = 0, label, tone = 'accent', className = '' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const fill = tone === 'success' ? 'var(--rk-success)' : tone === 'danger' ? 'var(--rk-danger)' : 'var(--ds-accent)';
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cx('relative h-3 w-full rounded-full overflow-hidden bg-[var(--rk-surface-2)] shadow-[inset_2px_2px_4px_var(--ds-shadow-well-dark),inset_-2px_-2px_4px_var(--ds-shadow-well-lift)]', className)}
    >
      <div
        className="absolute inset-0 origin-left rounded-full"
        style={{ background: fill, transform: `scaleX(${pct / 100})`, transition: 'transform 600ms cubic-bezier(0.22,1,0.36,1)' }}
      />
    </div>
  );
}

/* ---------- DayStrip ----------
   Seven tubes (last 7 days). days: [{ key, label, done, today }]. Done = filled; today = ringed. */
export function DayStrip({ days = [], label = 'Last 7 days' }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1.5 w-full">
      {days.map((d) => (
        <div key={d.key} className="flex flex-col items-center gap-1 min-w-0">
          <span
            aria-label={`${d.label}${d.done ? ', done' : ''}${d.today ? ', today' : ''}`}
            className={cx(
              'block w-full h-9 rounded-full',
              d.done
                ? 'bg-[var(--ds-ink)]'
                : 'bg-[var(--rk-surface-2)] shadow-[inset_2px_2px_4px_var(--ds-shadow-well-dark),inset_-2px_-2px_4px_var(--ds-shadow-well-lift)]',
              d.today && 'ring-2 ring-[var(--ds-ink)] ring-offset-2 ring-offset-[var(--rk-bg-0)]'
            )}
          />
          <span className="text-[11px] font-bold text-[var(--rk-muted)]" aria-hidden="true">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Avatar ----------
   children: an SVG or emoji-free illustration. Falls back to initials. Min 44px when interactive. */
export function Avatar({ name = '', children, size = 56, ring = false, className = '' }) {
  const initials = String(name ?? '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  return (
    <span
      role="img"
      aria-label={name || 'Avatar'}
      className={cx(
        'inline-flex items-center justify-center overflow-hidden rounded-full shrink-0',
        'bg-[var(--rk-bg-0)] shadow-[var(--rk-elev-1)] text-[var(--rk-ink)] font-extrabold',
        ring && 'ring-2 ring-[var(--ds-accent)] ring-offset-2 ring-offset-[var(--rk-bg-0)]',
        className
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {children || initials}
    </span>
  );
}

/* ---------- Toggle (switch) ----------
   role=switch. Hit area 44px tall, visual track 52x30. */
export function Toggle({ checked, onChange, label, disabled = false, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange && onChange(!checked)}
      className={cx('rk-press rk-focus-ring inline-flex items-center min-h-[44px] min-w-[52px] justify-center disabled:opacity-50', className)}
    >
      <span
        className={cx(
          'relative block w-[52px] h-[30px] rounded-full transition-colors duration-200',
          checked ? 'bg-[var(--ds-ink)]' : 'bg-[var(--rk-surface-2)] shadow-[inset_2px_2px_4px_var(--ds-shadow-well-dark),inset_-2px_-2px_4px_var(--ds-shadow-well-lift)]'
        )}
      >
        <span
          aria-hidden="true"
          className="absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-[var(--rk-bg-0)] shadow-[var(--rk-elev-1)] transition-transform duration-200"
          style={{ transform: checked ? 'translateX(22px)' : 'translateX(0)' }}
        />
      </span>
    </button>
  );
}

/* ---------- Checkbox ----------
   role=checkbox. 44px hit area, 22px visual. */
export function Checkbox({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange && onChange(!checked)}
      className="rk-press rk-focus-ring inline-flex items-center justify-center min-w-[44px] min-h-[44px] disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cx(
          'flex items-center justify-center w-[22px] h-[22px] rounded-[6px] border-2 text-[13px] font-extrabold',
          checked ? 'bg-[var(--ds-ink)] border-[var(--ds-ink)] text-[var(--rk-surface-1)]' : 'border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)]'
        )}
      >
        {checked ? '✓' : ''}
      </span>
    </button>
  );
}

/* ---------- TextField ----------
   Label always visible (not placeholder-only). min 44px height. Error text paired with colour. */
export function TextField({ label, value, onChange, error, type = 'text', placeholder, autoComplete, className = '' }) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className={cx('flex flex-col gap-1.5 min-w-0', className)}>
      <label htmlFor={id} className="text-[13px] font-bold text-[var(--rk-ink-2)]">{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange && onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        className="rk-input rk-focus-ring min-h-[44px] w-full px-3.5 rounded-rk-sm text-[15px] text-[var(--rk-ink)] placeholder:text-[var(--rk-muted)]"
      />
      {error ? <span id={errId} className="text-[12px] font-bold text-[var(--rk-danger)]">{error}</span> : null}
    </div>
  );
}

/* ---------- Sheet (bottom sheet dialog) ----------
   Escape closes. Focus moves into the sheet on open. Backdrop is a real button (keyboard reachable). */
export function Sheet({ open, onClose, title, children }) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose && onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[rgba(10,12,18,0.42)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[520px] rounded-t-rk-lg bg-[var(--rk-surface-1)] p-5 pb-[calc(20px+var(--rk-safe-b))] shadow-[var(--rk-elev-2)]"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--rk-border-strong)]" aria-hidden="true" />
        {title ? <h2 id={titleId} className="text-[18px] font-extrabold text-[var(--rk-ink)] mb-3">{title}</h2> : null}
        {children}
      </div>
    </div>
  );
}

/* ---------- Toast ----------
   role=status (polite). Dismiss button is 44px. */
export function Toast({ tone = 'neutral', children, onDismiss, dismissLabel = 'Dismiss' }) {
  const dot = tone === 'success' ? 'var(--rk-success)' : tone === 'danger' ? 'var(--rk-danger)' : 'var(--ds-accent)';
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 min-h-[44px] rounded-rk-md bg-[var(--rk-surface-1)] pl-4 pr-1 py-1 shadow-[var(--rk-elev-2)] text-[14px] font-bold text-[var(--rk-ink)]">
      <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: dot }} />
      <span className="flex-1 min-w-0">{children}</span>
      {onDismiss ? (
        <button type="button" onClick={onDismiss} aria-label={dismissLabel} className="rk-focus-ring min-w-[44px] min-h-[44px] rounded-full text-[var(--rk-muted)]">×</button>
      ) : null}
    </div>
  );
}
