/**
 * RankVolt — avatar system v2 (Phase 1, owner decision D4).
 * All 12 legacy webp avatars + 6 art files are DELETED. User identity is now
 * a zero-asset inline SVG monogram, with 6 clean Defence & Aviation vector
 * badges students can pick. No image requests, no SW precache bloat.
 */
import { Plane, Shield, Compass, Anchor, Cpu, GraduationCap } from 'lucide-react';

export const DEFENCE_BADGES = [
  { id: 'pilot', name: 'Pilot', sub: 'AFCAT · NDA (Air)', Icon: Plane, accent: '#2563EB' },
  { id: 'officer', name: 'Officer', sub: 'IMA · OTA · ICG', Icon: Shield, accent: '#0F766E' },
  { id: 'navigator', name: 'Navigator', sub: 'CDS · AFCAT', Icon: Compass, accent: '#0891B2' },
  { id: 'sailor', name: 'Sailor', sub: 'INA · Naval Academy', Icon: Anchor, accent: '#1D4ED8' },
  { id: 'engineer', name: 'Engineer', sub: 'AAI JE (ATC)', Icon: Cpu, accent: '#0284C7' },
  { id: 'cadet', name: 'Cadet', sub: 'NDA · CDS Entry', Icon: GraduationCap, accent: '#B8862D' },
];

const LEGACY_BADGE_MAP = {
  chai_panda: 'cadet', sky_fox: 'pilot', cyber_ronin: 'officer', cosmo_cat: 'navigator',
  scholar_owl: 'cadet', volt_mech: 'engineer', blaze_falcon: 'pilot', zen_shiba: 'navigator',
  alpha_wolf: 'officer', royal_knight: 'officer',
  focus: 'pilot', sprinter: 'pilot', strategist: 'officer', explorer: 'navigator',
  'night-owl': 'cadet', coder: 'engineer', topper: 'officer', calm: 'navigator',
  analyst: 'engineer', mentor: 'officer', bookworm: 'cadet', doctor: 'cadet',
};

export function getBadgeForId(avatarId) {
  if (!avatarId) return null;
  const direct = DEFENCE_BADGES.find((b) => b.id === avatarId);
  if (direct) return direct;
  const mapped = LEGACY_BADGE_MAP[String(avatarId)];
  return DEFENCE_BADGES.find((b) => b.id === mapped) || null;
}

export function getUserInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/** Soft tactile monogram circle — initials, zero assets. */
export function MonogramAvatar({ name = '', initial, size = 44, className = '' }) {
  const label = initial || getUserInitials(name);
  const fontSize = Math.max(11, Math.round(size * 0.38));
  return (
    <div
      className={`rk-monogram ${className}`}
      style={{ width: size, height: size, fontSize }}
      aria-hidden="true"
    >
      {label}
    </div>
  );
}

const CHARACTER_PALETTES = {
  pilot: { bg: '#DDF28A', skin: '#A9664D', hair: '#20271B', suit: '#26321D', trim: '#D6FF42' },
  officer: { bg: '#D7E7D2', skin: '#A96C52', hair: '#29271F', suit: '#314A37', trim: '#86BD83' },
  navigator: { bg: '#D8E8EA', skin: '#B7785A', hair: '#262A32', suit: '#23464D', trim: '#67BEC1' },
  sailor: { bg: '#DFE8F1', skin: '#9D6048', hair: '#28282C', suit: '#263D58', trim: '#91B7DC' },
  engineer: { bg: '#F0E1C8', skin: '#B47757', hair: '#2B2822', suit: '#49402C', trim: '#E3A557' },
  cadet: { bg: '#E7DDF1', skin: '#A9674E', hair: '#272333', suit: '#37335A', trim: '#AD91D2' },
};

function CharacterPortrait({ badge, size }) {
  const c = CHARACTER_PALETTES[badge.id] || CHARACTER_PALETTES.pilot;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill={c.bg} />
      <path d="M9 64c1-12 9-20 23-20s22 8 23 20" fill={c.suit} />
      <path d="M25 38h14v12H25z" fill={c.skin} />
      <ellipse cx="32" cy="29" rx="14" ry="17" fill={c.skin} />
      <path d="M18 27c0-13 6-20 15-20 9 0 15 7 14 20l-5-5c-4 0-8-2-11-5-3 4-7 7-13 8z" fill={c.hair} />
      <path d="M25 30h.5M38.5 30h.5" stroke="#1C2119" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M28 37c2 2 6 2 8 0" fill="none" stroke="#703F32" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M24 47l8 6 8-6" fill="none" stroke={c.trim} strokeWidth="2" />
      {badge.id === 'pilot' ? <><path d="M18 22c1-10 7-15 14-15 8 0 14 5 15 15" fill="none" stroke={c.trim} strokeWidth="3" /><path d="M20 22h24" stroke={c.trim} strokeWidth="3" strokeLinecap="round" /></> : null}
      {badge.id === 'officer' ? <><path d="M20 18l12-7 12 7-12 4z" fill={c.trim} /><path d="M25 19v4h14v-4" fill={c.trim} /></> : null}
      {badge.id === 'navigator' ? <><path d="M17 26c-3-17 5-22 15-22s18 5 15 22" fill="none" stroke={c.trim} strokeWidth="3" /><path d="M17 25v8M47 25v8" stroke={c.trim} strokeWidth="4" strokeLinecap="round" /></> : null}
      {badge.id === 'sailor' ? <><path d="M17 20c4-6 10-9 15-9s11 3 15 9H17z" fill={c.trim} /><path d="M22 20h20l-3 4H25z" fill={c.hair} /></> : null}
      {badge.id === 'engineer' ? <><path d="M20 21c1-9 5-13 12-13s11 4 12 13" fill="none" stroke={c.trim} strokeWidth="4" /><path d="M23 29h7M34 29h7" stroke={c.trim} strokeWidth="2.5" strokeLinecap="round" /></> : null}
      {badge.id === 'cadet' ? <><path d="M18 20c8-11 20-13 29-5l-2 7c-10-4-18-3-27 2z" fill={c.trim} /><path d="M42 19l4 4" stroke={c.hair} strokeWidth="2" /></> : null}
    </svg>
  );
}

/** Voltage squad portrait: custom inline SVG, no bitmap downloads. */
export function DefenceBadge({ badgeId, size = 44, className = '' }) {
  const badge = getBadgeForId(badgeId) || DEFENCE_BADGES[0];
  return (
    <span className={`rk-character-avatar ${className}`} style={{ width: size, height: size }} title={badge.name}>
      <CharacterPortrait badge={badge} size={size} />
    </span>
  );
}

/**
 * Drop-in replacement for the old CharacterAvatar contract:
 * chosen badge if avatarId resolves to one, else a monogram.
 */
export function DefenceAvatar({ avatarId, name = '', fallbackInitial, size = 44, className = '' }) {
  const badge = getBadgeForId(avatarId);
  if (badge) return <DefenceBadge badgeId={badge.id} size={size} className={className} />;
  return <MonogramAvatar name={name} initial={fallbackInitial} size={size} className={className} />;
}
