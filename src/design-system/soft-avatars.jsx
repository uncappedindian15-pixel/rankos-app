import React from 'react';

/*
 * RANKOS Soft avatars and empty-state illustrations (Part 3).
 * Original vector art (no real people, no brand marks). Flat with soft
 * shadows, one ink outline colour, drawn in a 96-unit square (avatars)
 * or 120-unit square (illustrations). Presentation only.
 */

const INK = '#121826';
const SKIN = ['#F2C7A5', '#D9A07A', '#A96E4B', '#6E4330'];
const HAIR = { dark: '#1B1F2A', brown: '#3A2A20', chestnut: '#6B4A2F', light: '#D8B98A' };

function HairBack({ style, color }) {
  if (style !== 'long') return null;
  return (
    <path d="M28 50 C25 22 37 14 48 14 C60 14 71 22 68 50 L68 70 L60 70 L60 46 C56 38 40 38 36 46 L36 70 L28 70 Z" fill={color} />
  );
}

function HairFront({ style, color }) {
  switch (style) {
    case 'short':
      return <path d="M30 42 C28 22 41 17 48 17 C58 17 68 23 66 42 C61 33 54 30 48 30 C41 30 35 34 30 42 Z" fill={color} />;
    case 'bun':
      return (
        <g fill={color}>
          <circle cx="48" cy="13" r="9" />
          <path d="M30 42 C28 22 40 21 48 21 C57 21 68 23 66 42 C61 33 54 30 48 30 C41 30 35 34 30 42 Z" />
        </g>
      );
    case 'long':
      return <path d="M32 40 C32 26 40 22 48 22 C57 22 64 26 64 40 C58 34 40 34 32 40 Z" fill={color} />;
    case 'curly':
      return (
        <g fill={color}>
          <circle cx="34" cy="34" r="8" />
          <circle cx="43" cy="25" r="9" />
          <circle cx="55" cy="25" r="9" />
          <circle cx="64" cy="34" r="8" />
          <circle cx="48" cy="31" r="9" />
        </g>
      );
    default:
      return null;
  }
}

function Accessory({ kind }) {
  switch (kind) {
    case 'glasses':
      return (
        <g fill="none" stroke={INK} strokeWidth="2.4">
          <circle cx="41" cy="45" r="5.5" />
          <circle cx="55" cy="45" r="5.5" />
          <path d="M46.5 45 H49.5" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M29 45 C29 24 67 24 67 45" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <rect x="25" y="43" width="7" height="12" rx="3.5" fill="#2F6BFF" />
          <rect x="64" y="43" width="7" height="12" rx="3.5" fill="#2F6BFF" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M22 27 L48 17 L74 27 L48 37 Z" fill={INK} />
          <path d="M68 30 V42" stroke={INK} strokeWidth="2" />
          <circle cx="68" cy="43" r="2.5" fill={INK} />
        </g>
      );
    case 'star':
      return <path d="M76 18 L78 23 L83 23 L79 26 L81 31 L76 28 L71 31 L73 26 L69 23 L74 23 Z" fill="#7FB8FF" />;
    default:
      return null;
  }
}

/* ---------- Avatar art (96 x 96) ---------- */
export function AvatarArt({ skin = 0, hair = 'short', hairColor = HAIR.dark, acc = 'none', outfit = '#2F6BFF', bg = '#DCE7FF' }) {
  const s = SKIN[skin] || SKIN[0];
  return (
    <svg viewBox="0 0 96 96" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="96" height="96" fill={bg} />
      <HairBack style={hair} color={hairColor} />
      <path d="M20 96 C20 72 32 63 48 63 C64 63 76 72 76 96 Z" fill={outfit} />
      <path d="M40 60 H56 V66 C54 69 42 69 40 66 Z" fill={s} />
      <circle cx="31" cy="46" r="3.2" fill={s} />
      <circle cx="65" cy="46" r="3.2" fill={s} />
      <ellipse cx="48" cy="45" rx="17" ry="18" fill={s} />
      <circle cx="41" cy="45" r="2" fill={INK} />
      <circle cx="55" cy="45" r="2" fill={INK} />
      <path d="M42 54 Q48 59 54 54" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <HairFront style={hair} color={hairColor} />
      <Accessory kind={acc} />
    </svg>
  );
}

/* 12 original avatars, each tied to an exam archetype. Ids are stable (saved in profile later). */
export const AVATARS = [
  { id: 'focus', label: 'Focus', skin: 0, hair: 'short', hairColor: HAIR.dark, acc: 'glasses', outfit: '#2F6BFF', bg: '#DCE7FF' },
  { id: 'night-owl', label: 'Night owl', skin: 2, hair: 'curly', hairColor: HAIR.brown, acc: 'none', outfit: '#121826', bg: '#E3E8F0' },
  { id: 'topper', label: 'Topper', skin: 1, hair: 'bun', hairColor: HAIR.chestnut, acc: 'cap', outfit: '#1F9D62', bg: '#BFE8D5' },
  { id: 'explorer', label: 'Explorer', skin: 3, hair: 'curly', hairColor: HAIR.dark, acc: 'star', outfit: '#7FB8FF', bg: '#F3E7D3' },
  { id: 'bookworm', label: 'Bookworm', skin: 0, hair: 'long', hairColor: HAIR.chestnut, acc: 'glasses', outfit: '#6B4A2F', bg: '#F6C7C2' },
  { id: 'sprinter', label: 'Sprinter', skin: 1, hair: 'short', hairColor: HAIR.brown, acc: 'headphones', outfit: '#2F6BFF', bg: '#DCE7FF' },
  { id: 'analyst', label: 'Analyst', skin: 2, hair: 'short', hairColor: HAIR.dark, acc: 'glasses', outfit: '#3B4456', bg: '#E3E8F0' },
  { id: 'mentor', label: 'Mentor', skin: 3, hair: 'long', hairColor: HAIR.dark, acc: 'none', outfit: '#1F9D62', bg: '#BFE8D5' },
  { id: 'calm', label: 'Calm', skin: 1, hair: 'long', hairColor: HAIR.light, acc: 'none', outfit: '#7FB8FF', bg: '#F3E7D3' },
  { id: 'strategist', label: 'Strategist', skin: 0, hair: 'bun', hairColor: HAIR.brown, acc: 'cap', outfit: '#121826', bg: '#F6C7C2' },
  { id: 'coder', label: 'Coder', skin: 2, hair: 'curly', hairColor: HAIR.dark, acc: 'headphones', outfit: '#2F6BFF', bg: '#E3E8F0' },
  { id: 'doctor-in-making', label: 'Doctor in making', skin: 3, hair: 'bun', hairColor: HAIR.dark, acc: 'glasses', outfit: '#FFFFFF', bg: '#BFE8D5' }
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
