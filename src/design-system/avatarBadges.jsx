import React from 'react';

// =========================================================================
// 10 SCULPTED 3D COLLECTOR CHARACTER AVATARS (Zero-Orange Luxury Editions)
// =========================================================================
export const CHARACTER_AVATARS = [
  { id: 'sky_fox', name: 'Sky Fox', title: 'Air Wing Ace', img: '/avatars/sky_fox.webp', accent: '#3B7BFF', bg: '#102140', code: 'RV-01' },
  { id: 'alpha_wolf', name: 'Alpha Wolf', title: 'Night Ops Commander', img: '/avatars/alpha_wolf.webp', accent: '#E6BE73', bg: '#141B2B', code: 'RV-02' },
  { id: 'cyber_ronin', name: 'Cyber Ronin', title: 'Precision Blade', img: '/avatars/cyber_ronin.webp', accent: '#60A5FA', bg: '#0E1930', code: 'RV-03' },
  { id: 'blaze_falcon', name: 'Solar Falcon', title: 'Obsidian Gold Interceptor', img: '/avatars/blaze_falcon.webp', accent: '#E6BE73', bg: '#181E2E', code: 'RV-04' },
  { id: 'volt_mech', name: 'Volt Mech', title: 'ATC Radar Core', img: '/avatars/volt_mech.webp', accent: '#38BDF8', bg: '#0F223D', code: 'RV-05' },
  { id: 'royal_knight', name: 'Royal Knight', title: 'Academy Marshal', img: '/avatars/royal_knight.webp', accent: '#D8B364', bg: '#171E30', code: 'RV-06' },
  { id: 'scholar_owl', name: 'Scholar Owl', title: 'Syllabus Tactician', img: '/avatars/scholar_owl.webp', accent: '#A78BFA', bg: '#1B1636', code: 'RV-07' },
  { id: 'cosmo_cat', name: 'Cosmo Cat', title: 'Stratosphere Scout', img: '/avatars/cosmo_cat.webp', accent: '#818CF8', bg: '#131C3A', code: 'RV-08' },
  { id: 'chai_panda', name: 'Chai Panda', title: 'Calm Focus Monk', img: '/avatars/chai_panda.webp', accent: '#34D399', bg: '#0D2922', code: 'RV-09' },
  { id: 'zen_shiba', name: 'Zen Shiba', title: 'Zero-Panic Strategist', img: '/avatars/zen_shiba.webp', accent: '#E6BE73', bg: '#1B1F2E', code: 'RV-10' },
];

// Legacy alias kept so any existing imports continue working seamlessly
export const DEFENCE_BADGES = CHARACTER_AVATARS;

/** Normalize legacy/invalid avatar IDs ('monogram', 'pilot', 'avatar_1', '') to a real 3D character. */
export function resolveCharacterAvatarId(id) {
  if (!id || id === 'monogram' || id === 'pilot' || id === 'avatar_1') return CHARACTER_AVATARS[0].id;
  return CHARACTER_AVATARS.some((a) => a.id === id) ? id : CHARACTER_AVATARS[0].id;
}

export function findCharacterAvatar(id) {
  const safeId = resolveCharacterAvatarId(id);
  return CHARACTER_AVATARS.find((a) => a.id === safeId) || CHARACTER_AVATARS[0];
}

export function getInitials(name) {
  const cleaned = String(name || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'RV';
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const getUserInitials = getInitials;

export function MonogramAvatar({ name, size = 40, className = '' }) {
  const initials = getInitials(name);
  const fontSize = Math.max(11, Math.round(size * 0.38));
  return (
    <span
      className={`rk-monogram ${className}`}
      style={{ width: size, height: size, aspectRatio: '1 / 1', fontSize }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/**
 * CharacterAvatar — Renders one of the 10 bespoke 3D collector character portraits
 * framed cleanly around the character's face/visor (`object-[50%_18%] scale-[1.16]`)
 * with a luminous sapphire/gold studio backlight so the bust stays bright & crisp
 * at every size (36px TopBar, 54px Drawer, 94px Profile, 108px Showcase).
 */
export function CharacterAvatar({
  avatarId = 'sky_fox',
  initial = 'R',
  fallbackInitial = '',
  name = '',
  size = 42,
  shape = 'circle',
  className = '',
}) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [avatarId]);

  if (failed) {
    return <MonogramAvatar name={name || fallbackInitial || initial} size={size} className={className} />;
  }

  const avatar = findCharacterAvatar(avatarId);
  const radiusClass = shape === 'rounded' ? 'rounded-[20px]' : 'rounded-full';

  // Deep-fix (25 Dec owner report): the old frame had a 2px accent-coloured
  // border plus a downward-offset coloured glow shadow — at 36px that read as
  // a thick OVAL halo around the character, on top of the TopBar button ring.
  // Now: one clean frame only — perfect aspect-square circle, a hairline
  // neutral edge, and no glow/shadow at all, so nothing can look oval.
  return (
    <span
      className={`inline-flex items-center justify-center aspect-square ${radiusClass} overflow-hidden shrink-0 select-none relative ${className}`}
      style={{
        width: size,
        height: size,
        aspectRatio: '1 / 1',
        background: `radial-gradient(circle at 50% 30%, ${avatar.accent}45 0%, ${avatar.bg} 74%)`,
        border: '1px solid rgba(255,255,255,0.22)',
        boxShadow: 'none',
      }}
      title={`${avatar.name} — ${avatar.title}`}
      data-rankvolt-avatar={avatar.id}
    >
      <img
        src={avatar.img}
        alt={avatar.name}
        width={size}
        height={size}
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className="block w-full h-full object-cover object-[50%_18%] scale-[1.15] brightness-[1.06] contrast-[1.04]"
      />
    </span>
  );
}

export function DefenceBadge({ id, size = 42, className = '' }) {
  return <CharacterAvatar avatarId={id} size={size} className={className} />;
}

export function DefenceAvatar({ avatarId, name, initial, size = 42, className = '' }) {
  return <CharacterAvatar avatarId={resolveCharacterAvatarId(avatarId)} name={name} initial={initial} size={size} className={className} />;
}
