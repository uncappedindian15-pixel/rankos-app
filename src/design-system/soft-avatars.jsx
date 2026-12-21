import React from 'react';

/*
 * RankVolt Soft avatars and empty-state illustrations (Part 3).
 * Original vector art (no real people, no brand marks). Premium flat
 * characters: layered gradients, soft shading, expressive faces and
 * per-avatar styling, drawn in a 96-unit square (avatars) or a
 * 120-unit square (illustrations). Presentation only.
 */

const INK = '#121826';
const SKIN = ['#F4CBA8', '#E7B489', '#C98D61', '#96603F'];
const SKIN_DEEP = ['#E0AA80', '#CF9668', '#A96D44', '#7A4A2F'];
const HAIR = { dark: '#1B1F2A', brown: '#3A2A20', chestnut: '#6B4A2F', light: '#D8B98A' };

/* ---------- tiny colour helpers ---------- */
function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]) {
  const c = (x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
const lighten = (hex, t) => mix(hex, '#FFFFFF', t);
const darken = (hex, t) => mix(hex, '#0B1221', t);

/* ------------------------------------------------------------------
 * Avatar art (96 x 96) — layered premium flat character
 * ------------------------------------------------------------------ */

function HairBack({ style, grad, hi }) {
  if (style === 'long') {
    return (
      <path
        d="M26 52 C26 22 35 10 48 10 C61 10 70 22 70 52 L71 84 L59 84 L58 52 L38 52 L37 84 L25 84 Z"
        fill={grad}
      />
    );
  }
  if (style === 'bun') {
    return (
      <g fill={grad}>
        <circle cx="48" cy="12" r="10" />
        <path d="M41 15 Q48 20 55 15 L55 9 Q48 4 41 9 Z" fill={hi} opacity="0.55" />
        <path d="M28 48 C28 24 36 13 48 13 C60 13 68 24 68 48 L68 56 L61 52 L35 52 L28 56 Z" />
      </g>
    );
  }
  if (style === 'curly') {
    return (
      <g fill={grad}>
        <circle cx="31" cy="40" r="9" />
        <circle cx="65" cy="40" r="9" />
        <circle cx="38" cy="22" r="10" />
        <circle cx="58" cy="22" r="10" />
        <circle cx="48" cy="17" r="11" />
        <circle cx="35" cy="27" r="4.5" fill={hi} opacity="0.5" />
        <circle cx="44" cy="15" r="3.5" fill={hi} opacity="0.45" />
      </g>
    );
  }
  // short / default
  return <path d="M29 46 C29 23 37 12 48 12 C59 12 67 23 67 46 L67 52 L61 48 L35 48 L29 52 Z" fill={grad} />;
}

function HairFront({ style, grad, hi, ink }) {
  switch (style) {
    case 'bun':
      return (
        <g>
          <path
            d="M30 43 C29 22 40 17 48 17 C58 17 67 23 66 43 C61 33 56 29 49 29 C41 29 35 34 30 43 Z"
            fill={grad}
          />
          <path d="M36 30 C41 25 47 24 52 25 C46 26 41 29 38 34 Z" fill={hi} opacity="0.6" />
          <path d="M31 44 Q33 38 36 36" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case 'long':
      return (
        <g>
          <path
            d="M31 42 C31 24 39 18 48 18 C58 18 65 24 65 42 C60 34 57 31 52 30 C57 34 58 38 58 42 C54 34 44 32 38 36 C35 38 33 40 31 42 Z"
            fill={grad}
          />
          <path d="M37 25 C41 21 46 20 50 21 C45 23 41 26 39 30 Z" fill={hi} opacity="0.55" />
        </g>
      );
    case 'curly':
      return (
        <g fill={grad}>
          <circle cx="36" cy="33" r="8.5" />
          <circle cx="45" cy="25" r="9.5" />
          <circle cx="56" cy="26" r="9" />
          <circle cx="63" cy="34" r="8" />
          <circle cx="48" cy="32" r="9" />
          <circle cx="41" cy="24" r="3.6" fill={hi} opacity="0.5" />
          <circle cx="55" cy="22" r="3" fill={hi} opacity="0.45" />
        </g>
      );
    case 'short':
    default:
      return (
        <g>
          <path
            d="M30 42 C28 21 40 16 48 16 C59 16 68 23 66 42 C62 34 57 30 51 29 C43 28 36 33 30 42 Z"
            fill={grad}
          />
          <path d="M36 29 C41 24 48 23 54 25 C47 26 41 30 37 36 Z" fill={hi} opacity="0.55" />
          <path d="M30 43 Q32 37 35 34" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.45" />
        </g>
      );
  }
}

function LongLocks({ grad }) {
  return (
    <g fill={grad}>
      <path d="M33 50 C30 60 30 72 32 85 L41 85 C38 74 37 62 38 52 Z" />
      <path d="M63 50 C66 60 66 72 64 85 L55 85 C58 74 59 62 58 52 Z" />
    </g>
  );
}

function Accessory({ kind, color, hi }) {
  switch (kind) {
    case 'glasses':
      return (
        <g>
          <rect x="33" y="39" width="15" height="11.5" rx="5.2" fill="rgba(255,255,255,0.30)" stroke={INK} strokeWidth="2.2" />
          <rect x="48" y="39" width="15" height="11.5" rx="5.2" fill="rgba(255,255,255,0.30)" stroke={INK} strokeWidth="2.2" />
          <path d="M48 43.5 H48.6" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35.5 42.5 L41 40.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <path d="M50.5 42.5 L56 40.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <path d="M33 44 L29.5 45.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M63 44 L66.5 45.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M27 46 C27 24 69 24 69 46" fill="none" stroke={darken(color, 0.25)} strokeWidth="5" strokeLinecap="round" />
          <path d="M28.5 45 C29 27 67 27 67.5 45" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <rect x="22.5" y="42" width="10" height="15" rx="5" fill={color} stroke={darken(color, 0.3)} strokeWidth="1.4" />
          <rect x="63.5" y="42" width="10" height="15" rx="5" fill={color} stroke={darken(color, 0.3)} strokeWidth="1.4" />
          <rect x="25.5" y="45.5" width="4" height="8" rx="2" fill={hi} opacity="0.85" />
          <rect x="66.5" y="45.5" width="4" height="8" rx="2" fill={hi} opacity="0.85" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path
            d="M29 33 C29 13 38 4 48 4 C58 4 67 13 67 33 C59 34.5 37 34.5 29 33 Z"
            fill={INK}
          />
          <path d="M34 21 C39 13 46 9 53 10 C46 14 41 21 38 29 Z" fill="#FFFFFF" opacity="0.22" />
          <path
            d="M64 33 C73 34 79 37.5 79.5 41.5 C74 43 66.5 41.5 62.5 39 Z"
            fill={darken(INK, 0.25)}
          />
          <path d="M65 35.5 C71 36.5 75.5 38.5 77 41" stroke="#FFFFFF" strokeWidth="1.2" fill="none" opacity="0.25" strokeLinecap="round" />
          <circle cx="48" cy="5" r="2.4" fill={darken(INK, 0.35)} />
          <path d="M44 26 L48 20 L52 26 L48 32 Z" fill={hi} opacity="0.9" />
        </g>
      );
    case 'star':
      return (
        <g>
          <path d="M74 16 L76.4 21.6 L82 24 L76.4 26.4 L74 32 L71.6 26.4 L66 24 L71.6 21.6 Z" fill={hi} />
          <path d="M22 30 L23.2 32.8 L26 34 L23.2 35.2 L22 38 L20.8 35.2 L18 34 L20.8 32.8 Z" fill="#FFFFFF" opacity="0.9" />
          <circle cx="78" cy="38" r="1.8" fill="#FFFFFF" opacity="0.75" />
        </g>
      );
    default:
      return null;
  }
}

function ShirtDetail({ variant, color, hi, ink }) {
  if (variant === 'zip') {
    return (
      <g>
        <path d="M48 67 V96" stroke={ink} strokeWidth="2.4" />
        <circle cx="48" cy="76" r="2.6" fill={hi} stroke={ink} strokeWidth="1.2" />
        <path d="M37 68 L44 77 M59 68 L52 77" stroke={ink} strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        <path d="M14 94 C16 80 24 71 34 68" stroke="#FFFFFF" strokeWidth="2" opacity="0.16" fill="none" />
      </g>
    );
  }
  if (variant === 'stripe') {
    return (
      <g fill="none" stroke={hi} strokeWidth="3.4" strokeLinecap="round" opacity="0.9">
        <path d="M22 92 C24 80 30 72 39 68.5" />
        <path d="M74 92 C72 80 66 72 57 68.5" />
        <path d="M42 67 Q48 74 54 67" stroke={ink} strokeWidth="3" opacity="0.75" />
      </g>
    );
  }
  if (variant === 'badge') {
    return (
      <g>
        <path d="M42 67 Q48 73 54 67" stroke={ink} strokeWidth="3" fill="none" opacity="0.8" />
        <path d="M66 82 L67.6 85.6 L71.5 86.2 L68.6 88.8 L69.4 92.6 L66 90.7 L62.6 92.6 L63.4 88.8 L60.5 86.2 L64.4 85.6 Z" fill={hi} stroke={ink} strokeWidth="1" strokeLinejoin="round" />
      </g>
    );
  }
  // classic crew
  return (
    <g>
      <path d="M41 66.5 Q48 74 55 66.5" stroke={ink} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M41 66.5 Q48 73 55 66.5 L55 70 Q48 76.5 41 70 Z" fill="#FFFFFF" opacity="0.35" />
      <path d="M15 94 C17 80 25 72 35 68.5" stroke="#FFFFFF" strokeWidth="2" opacity="0.15" fill="none" />
    </g>
  );
}

export function AvatarArt({ skin = 0, hair = 'short', hairColor = HAIR.dark, acc = 'none', outfit = '#2F6BFF', bg = '#DCE7FF' }) {
  const s = SKIN[skin] || SKIN[0];
  const sDeep = SKIN_DEEP[skin] || SKIN_DEEP[0];
  const hairHi = lighten(hairColor, 0.3);
  const clothHi = lighten(outfit, 0.2);
  const clothLo = darken(outfit, 0.26);
  const bgHi = lighten(bg, 0.42);
  const bgLo = darken(bg, 0.2);
  const uid = React.useId().replace(/:/g, '');
  const id = (n) => `rkav-${uid}-${n}`;
  const shirtVariant = acc === 'headphones' ? 'zip' : acc === 'cap' ? 'stripe' : acc === 'star' ? 'badge' : 'crew';

  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id('bg')} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={bgHi} />
          <stop offset="0.55" stopColor={bg} />
          <stop offset="1" stopColor={bgLo} />
        </linearGradient>
        <radialGradient id={id('glow')} cx="0.32" cy="0.26" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('face')} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor={lighten(s, 0.32)} />
          <stop offset="0.6" stopColor={s} />
          <stop offset="1" stopColor={sDeep} />
        </radialGradient>
        <linearGradient id={id('hair')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={lighten(hairColor, 0.18)} />
          <stop offset="0.55" stopColor={hairColor} />
          <stop offset="1" stopColor={darken(hairColor, 0.3)} />
        </linearGradient>
        <linearGradient id={id('cloth')} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={lighten(outfit, 0.14)} />
          <stop offset="0.55" stopColor={outfit} />
          <stop offset="1" stopColor={clothLo} />
        </linearGradient>
        <radialGradient id={id('vig')} cx="0.5" cy="0.42" r="0.75">
          <stop offset="0.6" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.16" />
        </radialGradient>
      </defs>

      {/* Backdrop */}
      <rect width="96" height="96" fill={`url(#${id('bg')})`} />
      <rect width="96" height="96" fill={`url(#${id('glow')})`} />
      <circle cx="76" cy="24" r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
      <circle cx="20" cy="66" r="2.6" fill="#FFFFFF" opacity="0.4" />
      <circle cx="82" cy="60" r="1.8" fill="#FFFFFF" opacity="0.3" />
      <path d="M0 80 Q48 70 96 80 L96 96 L0 96 Z" fill={bgLo} opacity="0.45" />

      {/* Hair silhouette (behind) */}
      <HairBack style={hair} grad={`url(#${id('hair')})`} hi={hairHi} />

      {/* Torso */}
      <path d="M12 96 C12 75 26 65 48 65 C70 65 84 75 84 96 Z" fill={`url(#${id('cloth')})`} />
      <ShirtDetail variant={shirtVariant} color={outfit} hi={clothHi} ink={darken(outfit, 0.42)} />

      {/* Neck */}
      <path d="M41.5 53 H54.5 V63 Q48 69.5 41.5 63 Z" fill={s} />
      <path d="M41.5 53 H54.5 V57 Q48 62 41.5 57 Z" fill={sDeep} opacity="0.55" />

      {/* Ears */}
      <circle cx="32" cy="45" r="4.2" fill={s} />
      <circle cx="64" cy="45" r="4.2" fill={s} />
      <path d="M31.4 43.4 Q33 45 31.6 46.8" stroke={sDeep} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M64.6 43.4 Q63 45 64.4 46.8" stroke={sDeep} strokeWidth="1.3" fill="none" strokeLinecap="round" />

      {/* Face */}
      <ellipse cx="48" cy="43" rx="16.6" ry="17.6" fill={`url(#${id('face')})`} />

      {/* Brows */}
      <path d="M37.5 37.5 Q41.8 35.2 45.8 37.1" stroke={mix(hairColor, INK, 0.35)} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M58.5 37.5 Q54.2 35.2 50.2 37.1" stroke={mix(hairColor, INK, 0.35)} strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {/* Eyes */}
      <ellipse cx="41.6" cy="45" rx="2.8" ry="3.4" fill={INK} />
      <ellipse cx="54.4" cy="45" rx="2.8" ry="3.4" fill={INK} />
      <circle cx="40.7" cy="43.8" r="1.05" fill="#FFFFFF" />
      <circle cx="53.5" cy="43.8" r="1.05" fill="#FFFFFF" />
      <circle cx="42.6" cy="46.4" r="0.55" fill="#FFFFFF" opacity="0.75" />
      <circle cx="55.4" cy="46.4" r="0.55" fill="#FFFFFF" opacity="0.75" />

      {/* Nose + smile */}
      <path d="M47.4 49.4 Q46.6 51.6 48.8 51.8" stroke={sDeep} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M44.4 54.6 Q48 58 51.6 54.6" stroke={mix(INK, '#8A4B48', 0.35)} strokeWidth="2.1" fill="none" strokeLinecap="round" />

      {/* Blush */}
      <ellipse cx="37.6" cy="51" rx="3.4" ry="1.9" fill="#E98B8B" opacity="0.32" />
      <ellipse cx="58.4" cy="51" rx="3.4" ry="1.9" fill="#E98B8B" opacity="0.32" />

      {/* Hair front */}
      <HairFront style={hair} grad={`url(#${id('hair')})`} hi={hairHi} ink={mix(hairColor, INK, 0.4)} />
      {hair === 'long' && <LongLocks grad={`url(#${id('hair')})`} />}

      {/* Chin shadow on neck */}
      <ellipse cx="48" cy="60.5" rx="7" ry="3.4" fill={darken(s, 0.2)} opacity="0.28" />

      {/* Accessory */}
      <Accessory kind={acc} color={outfit} hi={clothHi} />

      {/* Soft vignette for depth */}
      <rect width="96" height="96" fill={`url(#${id('vig')})`} />
    </svg>
  );
}

/*
 * 12 original avatars, each tied to an exam archetype. Ids are stable (saved in profile later).
 * `img` points at the premium anime-style portrait art; AvatarArt SVG stays as the
 * offline/missing-image fallback inside CharacterAvatar.
 */
export const AVATARS = [
  { id: 'focus', label: 'Focus', skin: 0, hair: 'short', hairColor: HAIR.dark, acc: 'glasses', outfit: '#2F6BFF', bg: '#DCE7FF', img: '/avatars/focus.webp' },
  { id: 'night-owl', label: 'Night owl', skin: 2, hair: 'curly', hairColor: HAIR.brown, acc: 'none', outfit: '#121826', bg: '#E3E8F0', img: '/avatars/night-owl.webp' },
  { id: 'topper', label: 'Topper', skin: 1, hair: 'bun', hairColor: HAIR.chestnut, acc: 'cap', outfit: '#1F9D62', bg: '#BFE8D5', img: '/avatars/topper.webp' },
  { id: 'explorer', label: 'Explorer', skin: 3, hair: 'curly', hairColor: HAIR.dark, acc: 'star', outfit: '#7FB8FF', bg: '#F3E7D3', img: '/avatars/explorer.webp' },
  { id: 'bookworm', label: 'Bookworm', skin: 0, hair: 'long', hairColor: HAIR.chestnut, acc: 'glasses', outfit: '#6B4A2F', bg: '#F6C7C2', img: '/avatars/bookworm.webp' },
  { id: 'sprinter', label: 'Sprinter', skin: 1, hair: 'short', hairColor: HAIR.brown, acc: 'headphones', outfit: '#2F6BFF', bg: '#DCE7FF', img: '/avatars/sprinter.webp' },
  { id: 'analyst', label: 'Analyst', skin: 2, hair: 'short', hairColor: HAIR.dark, acc: 'glasses', outfit: '#3B4456', bg: '#E3E8F0', img: '/avatars/analyst.webp' },
  { id: 'mentor', label: 'Mentor', skin: 3, hair: 'long', hairColor: HAIR.dark, acc: 'none', outfit: '#1F9D62', bg: '#BFE8D5', img: '/avatars/mentor.webp' },
  { id: 'calm', label: 'Calm', skin: 1, hair: 'long', hairColor: HAIR.light, acc: 'none', outfit: '#7FB8FF', bg: '#F3E7D3', img: '/avatars/calm.webp' },
  { id: 'strategist', label: 'Strategist', skin: 0, hair: 'bun', hairColor: HAIR.brown, acc: 'cap', outfit: '#121826', bg: '#F6C7C2', img: '/avatars/strategist.webp' },
  { id: 'coder', label: 'Coder', skin: 2, hair: 'curly', hairColor: HAIR.dark, acc: 'headphones', outfit: '#2F6BFF', bg: '#E3E8F0', img: '/avatars/coder.webp' },
  { id: 'doctor-in-making', label: 'Doctor in making', skin: 3, hair: 'bun', hairColor: HAIR.dark, acc: 'glasses', outfit: '#FFFFFF', bg: '#BFE8D5', img: '/avatars/doctor-in-making.webp' }
];

export function getAvatar(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

/* ---------- Empty-state illustrations (120 x 120) ---------- */
export function EmptyArt({ kind = 'no-test' }) {
  const frame = <rect x="6" y="6" width="108" height="108" rx="30" fill="#E3E8F0" />;
  const shell = { fill: '#F5F7FA', stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' };
  let body;
  switch (kind) {
    case 'no-notes':
      body = (
        <g>
          <rect x="34" y="26" width="52" height="66" rx="8" {...shell} />
          <path d="M44 42 H76 M44 54 H76 M44 66 H66" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M70 84 L84 46 L92 50 L78 88 Z" fill="#2F6BFF" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      );
      break;
    case 'no-mistakes':
      body = (
        <g>
          <path d="M60 24 L86 33 V58 C86 76 75 89 60 96 C45 89 34 76 34 58 V33 Z" {...shell} />
          <path d="M48 58 L56 66 L73 49" fill="none" stroke="#1F9D62" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
      break;
    case 'offline':
      body = (
        <g>
          <path d="M38 80 H84 C94 80 96 66 86 62 C88 48 72 42 64 50 C58 40 40 44 42 58 C30 58 28 80 38 80 Z" {...shell} />
          <path d="M36 36 L84 84" stroke="#D9434F" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
      break;
    case 'no-test':
    default:
      body = (
        <g>
          <path d="M28 40 C44 34 56 38 60 44 C64 38 76 34 92 40 V82 C76 76 64 80 60 86 C56 80 44 76 28 82 Z" {...shell} />
          <path d="M60 44 V86" stroke={INK} strokeWidth="2.5" />
          <path d="M92 22 L94 28 L100 30 L94 32 L92 38 L90 32 L84 30 L90 28 Z" fill="#7FB8FF" />
          <circle cx="24" cy="24" r="3" fill="#2F6BFF" />
        </g>
      );
  }
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      {frame}
      {body}
    </svg>
  );
}
