const EXAM_SHIELDS = [
  { id: 'aai-je-atc', name: 'AAI JE ATC', mark: 'ATC' },
  { id: 'afcat', name: 'AFCAT', mark: 'AFC' },
  { id: 'icg-ac', name: 'ICG AC', mark: 'ICG' },
  { id: 'upsc-cds', name: 'UPSC CDS', mark: 'CDS' },
  { id: 'upsc-nda', name: 'UPSC NDA', mark: 'NDA' },
];

// Backward-compatible name: these are now exam-label metadata only, never portraits.
export const DEFENCE_BADGES = EXAM_SHIELDS.map((exam) => ({ ...exam, sub: exam.name }));

export function getBadgeForId(id) {
  return EXAM_SHIELDS.find((badge) => badge.id === id) || null;
}

export function getUserInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Typographic identity shield: user initials plus a quiet RankVolt monogram. */
export function MonogramAvatar({ name = '', initial, size = 44, className = '' }) {
  const label = String(initial || getUserInitials(name)).slice(0, 2).toUpperCase();
  const fontSize = Math.max(10, Math.round(size * 0.32));
  return (
    <span
      className={`rk-monogram relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize, color: 'var(--rk-accent, #D6FF42)' }}
      role="img"
      aria-label={`${label} rank shield`}
    >
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 3.5 42 10v12.5c0 10.2-7.1 17.7-18 22C13.1 40.2 6 32.7 6 22.5V10L24 3.5Z" fill="var(--rk-surface-2, #17201b)" stroke="currentColor" strokeWidth="2" />
        <path d="M12 14.2 24 10l12 4.2v8.1c0 7-4.5 12.4-12 15.9-7.5-3.5-12-8.9-12-15.9v-8.1Z" stroke="currentColor" strokeOpacity=".32" />
        <text x="24" y="27" textAnchor="middle" fill="var(--rk-ink, #f5f8ed)" fontFamily="var(--rk-font-display, sans-serif)" fontWeight="800" fontSize={label.length > 1 ? '13' : '16'}>{label}</text>
      </svg>
      <span className="absolute -bottom-0.5 -right-0.5 rounded-full px-1 text-[6px] font-black leading-[11px]" style={{ background: 'var(--rk-accent, #D6FF42)', color: 'var(--rk-bg-0, #090c0b)' }} aria-hidden="true">RV</span>
    </span>
  );
}

export function DefenceBadge({ badgeId, name = '', size = 44, className = '' }) {
  const exam = getBadgeForId(badgeId);
  return <MonogramAvatar name={name || exam?.mark || 'RV'} size={size} className={className} />;
}

export function DefenceAvatar({ name = '', fallbackInitial, size = 44, className = '' }) {
  return <MonogramAvatar name={name} initial={fallbackInitial} size={size} className={className} />;
}
