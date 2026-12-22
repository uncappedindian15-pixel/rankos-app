import React from 'react';

// =========================================================================
// 10 SCULPTED 3D COLLECTOR CHARACTER AVATARS (Zero-Orange Luxury Editions)
// =========================================================================
export const CHARACTER_AVATARS = [
  { id: 'sky_fox', name: 'Sky Fox', title: 'Air Wing Ace', img: '/avatars/sky_fox.jpg', accent: '#3B7BFF', bg: '#0B162C', code: 'RV-01' },
  { id: 'alpha_wolf', name: 'Alpha Wolf', title: 'Night Ops Commander', img: '/avatars/alpha_wolf.jpg', accent: '#E6BE73', bg: '#0E121C', code: 'RV-02' },
  { id: 'cyber_ronin', name: 'Cyber Ronin', title: 'Precision Blade', img: '/avatars/cyber_ronin.jpg', accent: '#60A5FA', bg: '#080D18', code: 'RV-03' },
  { id: 'blaze_falcon', name: 'Solar Falcon', title: 'Obsidian Gold Interceptor', img: '/avatars/blaze_falcon.jpg', accent: '#E6BE73', bg: '#10131C', code: 'RV-04' },
  { id: 'volt_mech', name: 'Volt Mech', title: 'ATC Radar Core', img: '/avatars/volt_mech.jpg', accent: '#38BDF8', bg: '#0A1526', code: 'RV-05' },
  { id: 'royal_knight', name: 'Royal Knight', title: 'Academy Marshal', img: '/avatars/royal_knight.jpg', accent: '#D8B364', bg: '#111521', code: 'RV-06' },
  { id: 'scholar_owl', name: 'Scholar Owl', title: 'Syllabus Tactician', img: '/avatars/scholar_owl.jpg', accent: '#A78BFA', bg: '#120F24', code: 'RV-07' },
  { id: 'cosmo_cat', name: 'Cosmo Cat', title: 'Stratosphere Scout', img: '/avatars/cosmo_cat.jpg', accent: '#818CF8', bg: '#0C1226', code: 'RV-08' },
  { id: 'chai_panda', name: 'Chai Panda', title: 'Calm Focus Monk', img: '/avatars/chai_panda.jpg', accent: '#34D399', bg: '#081A15', code: 'RV-09' },
  { id: 'zen_shiba', name: 'Zen Shiba', title: 'Zero-Panic Strategist', img: '/avatars/zen_shiba.jpg', accent: '#E6BE73', bg: '#12141E', code: 'RV-10' },
];

// Legacy alias kept so any existing imports continue working seamlessly
export const DEFENCE_BADGES = CHARACTER_AVATARS;

export function findCharacterAvatar(id) {
  if (!id || id === 'avatar_1') return CHARACTER_AVATARS[0];
  return CHARACTER_AVATARS.find((a) => a.id === id) || CHARACTER_AVATARS[0];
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
      style={{ width: size, height: size, fontSize }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/**
 * CharacterAvatar — Renders one of the 10 bespoke 3D character avatars with
 * anodized metallic rim glow, falling back gracefully to MonogramAvatar if
 * `avatarId === 'monogram'` or if an image fails to load.
 */
export function CharacterAvatar({ avatarId = 'sky_fox', initial = 'R', fallbackInitial = '', name = '', size = 42, className = '' }) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [avatarId]);

  if (avatarId === 'monogram' || failed) {
    return <MonogramAvatar name={name || fallbackInitial || initial} size={size} className={className} />;
  }

  const avatar = findCharacterAvatar(avatarId);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: avatar.bg,
        border: `1.5px solid ${avatar.accent}70`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 6px 16px -6px ${avatar.accent}55`,
      }}
      title={`${avatar.name} — ${avatar.title}`}
    >
      <img
        src={avatar.img}
        alt={avatar.name}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </span>
  );
}

export function DefenceBadge({ id, size = 42, className = '' }) {
  return <CharacterAvatar avatarId={id} size={size} className={className} />;
}

export function DefenceAvatar({ avatarId, name, initial, size = 42, className = '' }) {
  if (avatarId === 'monogram') {
    return <MonogramAvatar name={name || initial} size={size} className={className} />;
  }
  return <CharacterAvatar avatarId={avatarId || 'sky_fox'} name={name} initial={initial} size={size} className={className} />;
}
