
/*
 * RankVolt primitives. Presentation only: no data access, no side effects.
 * Colours come from --rk-* tokens so light/dark themes stay consistent.
 */
import { useReducedMotionConfig } from 'framer-motion';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/* ---------- Card ---------- */
export function Card({ as: Tag = 'div', interactive = false, className = '', children, ...rest }) {
  return (
    <Tag
      className={cx(
        'rounded-[var(--rk-r-md)] border border-[var(--rk-border)] bg-[var(--rk-surface-1)] p-4 sm:p-5 transition-colors duration-150',
        'shadow-[var(--rk-elev-1)]',
        interactive && 'rk-press rk-focus-ring cursor-pointer hover:border-[var(--rk-border-strong)]',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* ---------- Button ----------
   variant: primary | gold | secondary | ghost. Min 44px tap target. */
const BUTTON_VARIANTS = {
  primary: 'bg-[var(--rk-action)] text-[var(--rk-action-text)] hover:bg-[var(--rk-action-hover)]',
  // Gold CTA: dark ink is intentional in both themes (AA on either gold fill).
  gold: 'bg-[var(--rk-gold)] text-[var(--rk-gold-cta-ink)] border border-[var(--rk-gold-border)] hover:bg-[var(--rk-gold-bright)]',
  secondary: 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border border-[var(--rk-border-strong)] hover:bg-[var(--rk-surface-3)]',
  ghost: 'bg-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
};
const BUTTON_SIZES = {
  sm: 'min-h-[44px] px-3 text-[13px]',
  md: 'min-h-[44px] px-4 text-[14px]',
  lg: 'min-h-[52px] px-6 text-[15px]'
};
export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      className={cx(
        'rk-press rk-focus-ring inline-flex items-center justify-center gap-2 rounded-[var(--rk-r-sm)] font-bold',
        'disabled:opacity-50 disabled:pointer-events-none',
        BUTTON_SIZES[size] || BUTTON_SIZES.md,
        BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary,
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- SectionHeader ----------
   Scannable block heading: mono kicker + display title + muted description.
   Used to give landing/section content crisp hierarchy without text walls. */
export function SectionHeader({ kicker, title, description, className = '' }) {
  return (
    <div className={cx('space-y-2', className)}>
      {kicker ? (
        <p className="text-[12px] font-mono-num font-bold uppercase tracking-[0.16em] leading-none text-[var(--rk-muted)]">{kicker}</p>
      ) : null}
      {title ? (
        <h2 className="font-display text-[24px] sm:text-[28px] font-extrabold text-[var(--rk-ink)] leading-[1.1] tracking-[-0.02em]">{title}</h2>
      ) : null}
      {description ? (
        <p className="text-[15px] text-[var(--rk-muted)] leading-relaxed max-w-[48ch]">{description}</p>
      ) : null}
    </div>
  );
}

/* ---------- Chip / Badge ----------
   tone: neutral | success | warning | danger | info. Always pairs colour with text. */
const TONES = {
  neutral: 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border)]',
  success: 'bg-[var(--rk-success-soft)] text-[var(--rk-success-ink)] border-[var(--rk-success-border)]',
  warning: 'bg-[var(--rk-gold-soft)] text-[var(--rk-gold-ink)] border-[var(--rk-gold-border)]',
  danger: 'bg-[var(--rk-danger-soft)] text-[var(--rk-danger-ink)] border-[var(--rk-danger-border)]',
  info: 'bg-[var(--rk-action-soft)] text-[var(--rk-action-ink)] border-[var(--rk-action-border)]'
};
export function Chip({ tone = 'neutral', icon: Icon, className = '', children }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 h-7 px-2.5 rounded-full border text-[12px] font-bold whitespace-nowrap max-w-full',
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {Icon ? <Icon size={12} aria-hidden="true" /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}
export const Badge = Chip;

/* ---------- Skeleton ---------- */
export function Skeleton({ className = '', 'aria-label': label = 'Loading' }) {
  return <div role="status" aria-label={label} className={cx('rk-skeleton', className)} />;
}

/* ---------- ProgressRing ----------
   Accessible: role=img with a text value; stroke animates via CSS transition (no layout). */
export function ProgressRing({ value = 0, size = 64, stroke = 6, label, color = 'var(--rk-action)', trackColor = 'var(--rk-surface-3)', children }) {
  const reducedMotion = useReducedMotionConfig();
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label || `${Math.round(pct)} percent`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: reducedMotion ? 'none' : 'stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      {children ? <div className="absolute inset-0 flex items-center justify-center">{children}</div> : null}
    </div>
  );
}

/* ---------- EmptyState ---------- */
export function EmptyState({ illustration, title, body, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-8 px-4">
      {illustration ? <div className="w-28 h-28 text-[var(--rk-action)]" aria-hidden="true">{illustration}</div> : null}
      <h3 className="text-[var(--rk-type-lg)] font-extrabold text-[var(--rk-ink)]">{title}</h3>
      {body ? <p className="rk-body text-[var(--rk-muted)] max-w-[32ch]">{body}</p> : null}
      {action || null}
    </div>
  );
}

/* ---------- StatTile ---------- */
export function StatTile({ label, value, hint, icon: Icon, tone = 'neutral', hi = false }) {
  const iconTone = tone === 'warning' ? 'text-[var(--rk-gold-ink)]' : 'text-[var(--rk-action-ink)]';
  return (
    <Card className="flex flex-col gap-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className={hi ? 'rk-lang-hi text-xs font-bold text-[var(--rk-muted)] truncate' : 'rk-micro text-[var(--rk-muted)] truncate'}>{label}</span>
        {Icon ? <Icon size={14} className={iconTone} aria-hidden="true" /> : null}
      </div>
      <span className="font-mono-num text-[var(--rk-type-xl)] font-extrabold text-[var(--rk-ink)] leading-none">{value}</span>
      {hint ? <span className="rk-caption text-[var(--rk-muted)] truncate">{hint}</span> : null}
    </Card>
  );
}

/* ---------- Segmented control (tabs) ----------
   Keyboard: arrow keys move selection. role=tablist for screen readers. */
export function SegmentedControl({ options, value, onChange, label = 'View' }) {
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const idx = options.findIndex((o) => o.value === value);
    const next = options[(idx + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length];
    onChange(next.value);
  };
  return (
    <div role="tablist" tabIndex={0} aria-label={label} onKeyDown={onKeyDown} className="inline-flex max-w-full overflow-x-auto rounded-full bg-[var(--rk-surface-2)] border border-[var(--rk-border)] p-1 gap-1">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx(
              'rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-[13px] font-bold whitespace-nowrap',
              selected ? 'bg-[var(--rk-action)] text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)]'
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- IconButton ----------
   44px circular icon control (TopBar/shell chrome). `label` is required and
   becomes the aria-label; visible glyph is supplied as children. */
const ICON_BUTTON_VARIANTS = {
  secondary: 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border border-[var(--rk-border-strong)] hover:bg-[var(--rk-surface-3)]',
  ghost: 'bg-transparent text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]',
  gold: 'bg-[var(--rk-action)] text-[var(--rk-action-text)] hover:bg-[var(--rk-action-hover)]'
};
export function IconButton({ label, variant = 'secondary', className = '', type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        'rk-press rk-focus-ring relative inline-flex items-center justify-center w-11 h-11 rounded-full shrink-0',
        'disabled:opacity-50 disabled:pointer-events-none',
        ICON_BUTTON_VARIANTS[variant] || ICON_BUTTON_VARIANTS.secondary,
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- SidebarNavItem ----------
   Full-width desktop sidebar row: icon + label, amber indicator bar when
   active. `badge` renders a count pill (e.g. pending mistakes). */
export function SidebarNavItem({ active = false, icon: Icon, label, badge, className = '', type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'rk-press rk-focus-ring relative w-full h-11 px-3 rounded-[var(--rk-r-sm)] flex items-center gap-3 text-left text-[13px] font-bold transition-colors',
        active
          ? 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)]'
          : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]',
        className
      )}
      {...rest}
    >
      {active ? (
        <span aria-hidden="true" className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-full bg-[var(--rk-action)]" />
      ) : null}
      {Icon ? <Icon size={18} strokeWidth={active ? 2.4 : 2} className="shrink-0" aria-hidden="true" /> : null}
      <span className="flex-1 truncate">{label}</span>
      {badge != null && badge !== '' && badge !== 0 ? (
        <span className="min-w-5 h-5 px-1 rounded-full bg-[var(--rk-action)] text-[var(--rk-action-text)] text-[12px] font-extrabold inline-flex items-center justify-center shrink-0">
          {badge}
        </span>
      ) : null}
      {children}
    </button>
  );
}
