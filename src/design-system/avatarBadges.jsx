/**
 * RankVolt — avatar system v2 (Phase 1, owner decision D4).
 * All 12 legacy webp avatars + 6 art files are DELETED. User identity is now
 * a zero-asset inline SVG monogram, with 6 clean Defence & Aviation vector
 * badges students can pick. No image requests, no SW precache bloat.
 */
import React from 'react';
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

/** Defence & Aviation vector badge (inline SVG via lucide stroke icons). */
export function DefenceBadge({ badgeId, size = 44, className = '' }) {
  const badge = getBadgeForId(badgeId) || DEFENCE_BADGES[0];
  const { Icon } = badge;
  const iconSize = Math.round(size * 0.52);
  return (
    <div
      className={`rk-monogram ${className}`}
      style={{ width: size, height: size, color: badge.accent }}
      title={badge.name}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={1.9} />
    </div>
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
