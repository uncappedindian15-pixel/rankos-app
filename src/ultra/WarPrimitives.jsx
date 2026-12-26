import { useRef, useState } from 'react';
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, Crown, ShieldCheck } from 'lucide-react';
import { ULTRA_SPRINGS, AnimatedNumber, UltraRankEmblem } from './motion.jsx';
import { playChime } from './sound.js';

// ================================================================
// 1. REAL 3D TILT + CURSOR SPOTLIGHT CARD
// ================================================================
export function TiltSpotlightCard({
  children,
  className = '',
  maxTilt = 6,
  spotlightColor = 'rgba(229, 186, 105, 0.16)',
  style
}) {
  const ref = useRef(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);

  const smoothX = useSpring(mx, { stiffness: 260, damping: 24 });
  const smoothY = useSpring(my, { stiffness: 260, damping: 24 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    mx.set(px);
    my.set(py);
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    mx.set(0.5);
    my.set(0.5);
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div style={{ perspective: 1100 }} className="w-full h-full">
      <m.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          ...style
        }}
        className={`relative overflow-hidden ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${spotlightColor}, transparent 68%)`
          }}
        />
        {children}
      </m.div>
    </div>
  );
}

// ================================================================
// 2. SOVEREIGN BRUSHED-OBSIDIAN & CHAMPAGNE-GOLD OFFICER PASS CARD
// ================================================================
export function RankosPrimeMetalCard({
  user,
  userName,
  targetExam,
  examName,
  rankTier,
  rankTitle,
  xp = 0,
  weeklyXp = 0,
  daysLeft,
  hasPass = false,
  // Subscription read still in flight → show a neutral "checking" shell instead
  // of the ₹ price invitation that later collapses into an active Pass (the
  // biggest layout/claim flip a paying student could see on refresh).
  passPending = false,
  isOwnerBypass = false,
  passDaysLeft = 0,
  price3m = 99,
  price1y = 249,
  onOpenPass,
  onAction,
}) {
  const resolvedHolder = String(
    user?.displayName || user?.firstName || user?.name || userName || 'ASPIRANT'
  ).trim().toUpperCase();
  const resolvedExam = String(targetExam?.name || examName || 'OFFICER PATHWAY').trim().toUpperCase();
  const resolvedRank = String(rankTier?.name || rankTier?.title || rankTitle || 'OFFICER CADET').trim().toUpperCase();

  const uidSeed = String(user?.uid || user?.email || resolvedHolder || '2026');
  const uidHash = uidSeed.split('').reduce((a, c) => ((a * 31 + c.charCodeAt(0)) % 9000) + 1000, 4582);
  const serial = `4582 · 2026 · ${String(uidHash).padStart(4, '0')} · ${String(Math.min(9999, Math.max(1001, (xp % 8998) + 1001)))}`;
  const passSettled = !passPending;

  return (
    <div className="space-y-3.5">
      <TiltSpotlightCard
        maxTilt={6}
        spotlightColor="rgba(250, 234, 172, 0.22)"
        className="rk-titanium-card p-4 sm:p-5 min-h-[172px] flex flex-col justify-between relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 80% 70% at 88% 12%, rgba(230, 190, 115, 0.20) 0%, transparent 56%), radial-gradient(ellipse 65% 60% at 8% 92%, rgba(59, 123, 255, 0.14) 0%, transparent 54%), linear-gradient(142deg, #0D1220 0%, #070A12 52%, #111829 100%)',
          borderColor: 'rgba(230, 190, 115, 0.44)',
        }}
      >
        {/* Subtle Architectural Guilloché Radar Etching (Zero Photo Clutter) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 220"
          fill="none"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-[0.14]"
          preserveAspectRatio="xMaxYMid slice"
        >
          <circle cx="305" cy="112" r="56" stroke="#E6BE73" strokeWidth="0.7" />
          <circle cx="305" cy="112" r="96" stroke="#E6BE73" strokeWidth="0.6" strokeDasharray="3 5" />
          <circle cx="305" cy="112" r="138" stroke="#93C5FD" strokeWidth="0.5" />
          <circle cx="305" cy="112" r="184" stroke="#E6BE73" strokeWidth="0.4" strokeDasharray="2 7" />
          <line x1="0" y1="166" x2="360" y2="166" stroke="url(#rvCardRule)" strokeWidth="0.6" />
          <defs>
            <linearGradient id="rvCardRule" x1="0" y1="0" x2="360" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="transparent" />
              <stop offset="50%" stopColor="#E6BE73" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>
        </svg>

        {/* Fine Top Champagne Specular Hairline */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-8 right-8 h-[1px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(250,234,172,0.55), transparent)' }}
        />

        {/* Top Row: Engraved Gold Chip + Monogram Brand + Minimal Status Pill */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {/* Tactile Engraved Gold EMV Chip */}
            <svg width="30" height="22" viewBox="0 0 42 32" fill="none" aria-hidden="true" className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
              <defs>
                <linearGradient id="rkGoldChip" x1="0" y1="0" x2="42" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFF6D6" />
                  <stop offset="46%" stopColor="#E6BE73" />
                  <stop offset="100%" stopColor="#9A6D1E" />
                </linearGradient>
              </defs>
              <rect x="0.6" y="0.6" width="40.8" height="30.8" rx="6.5" fill="url(#rkGoldChip)" stroke="#FFF0BE" strokeOpacity="0.65" />
              <path d="M14 1V31M28 1V31M1 11H14M28 11H41M1 21H14M28 21H41M14 16H28" stroke="#4D360C" strokeOpacity="0.48" strokeWidth="1.15" />
            </svg>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <UltraRankEmblem size={13} isDark />
                <span className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#FAEAAC] truncate">
                  RANKVOLT PASS
                </span>
              </div>
              <span className="block text-[var(--rk-type-xs)] font-semibold tracking-[0.10em] uppercase text-[#9AA9C5] truncate mt-0.5">
                {!passSettled
                  ? 'VERIFYING PASS · ALL 5 EXAMS'
                  : hasPass
                    ? (isOwnerBypass ? 'COMMAND EDITION · ALL 5 EXAMS' : `ACTIVE${passDaysLeft ? ` · ${passDaysLeft}D LEFT` : ''} · ALL 5 EXAMS`)
                    : '5 OFFICER EXAMS · 1 KEY'}
              </span>
            </div>
          </div>

          {(!passSettled || hasPass) && (
          <button
            type="button"
            onClick={() => { playChime(); onOpenPass ? onOpenPass() : onAction?.('pass'); }}
            className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.10em] border shrink-0 transition-transform active:scale-95 inline-flex items-center gap-1"
            aria-label={
              !passSettled ? 'Checking your RankVolt Pass'
                : hasPass ? (isOwnerBypass ? 'Owner access, open Pass details' : 'RankVolt Pass active, open details')
                  : 'RankVolt Pass, open details'
            }
            style={
              !passSettled
                ? { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', color: '#9AA9C5' }
                : hasPass
                  ? { backgroundColor: 'rgba(16,185,129,0.14)', borderColor: 'rgba(52,211,153,0.42)', color: '#A7F3D0' }
                  : { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(230,190,115,0.34)', color: '#FAEAAC' }
            }
          >
            {!passSettled
              ? <span className="motion-safe:animate-pulse tracking-[0.3em]">•••</span>
              : <><ShieldCheck size={11} aria-hidden="true" />{isOwnerBypass ? 'Owner' : 'Pro'}</>}
          </button>
          )}
        </div>

        {/* Center Stage: Checking shell → Embossed Serial (Pass) OR Invitation (Starter).
            The wrapper keeps the height constant so resolving the subscription
            never shoves the card's lower half around. */}
        <div className="relative z-10 my-3 min-h-[70px] flex flex-col justify-center">
        {!passSettled ? (
          <div aria-hidden="true" className="space-y-2">
            <div className="h-[17px] w-2/3 rounded-md motion-safe:animate-pulse" style={{ background: 'rgba(250,234,172,0.16)' }} />
            <div className="h-[9px] w-2/5 rounded motion-safe:animate-pulse" style={{ background: 'rgba(255,255,255,0.12)' }} />
          </div>
        ) : hasPass ? (
          <div>
            <p
              className="font-mono-num text-[14px] sm:text-[15px] font-bold tracking-[0.14em]"
              style={{ color: '#F1E3BC' }}
            >
              {serial}
            </p>
            <p className="text-[var(--rk-type-xs)] font-mono-num font-semibold uppercase tracking-[0.16em] text-[#8E9DB9] mt-1 truncate">
              {resolvedExam} · {resolvedRank}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="font-display text-[15px] font-extrabold text-white tracking-tight leading-tight">
                All 5 exams, <span className="text-[#FAEAAC]">one key</span>
              </p>
              <p className="text-[var(--rk-type-xs)] font-semibold text-[#A9B6CE]">
                <span className="font-mono-num">₹{price3m}</span> / 3 months · <span className="font-mono-num">₹{price1y}</span> / year · no auto-pay
              </p>
            </div>
            <m.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={() => { playChime(); onOpenPass ? onOpenPass() : onAction?.('pass'); }}
              className="min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                color: '#07090F',
              }}
            >
              <Crown size={12} />
              <span>Unlock</span>
              <ArrowUpRight size={13} />
            </m.button>
          </div>
        )}
        </div>

        {/* Bottom Identity Strip */}
        <div className="relative z-10 flex items-end justify-between gap-3 pt-2.5 border-t border-white/[0.09]">
          <div className="min-w-0">
            <p className="text-[var(--rk-type-xs)] font-mono-num uppercase tracking-[0.14em] text-[#7E8DA8]">Cardholder</p>
            <p className="font-display text-xs font-extrabold tracking-[0.14em] text-[#F8E4B0] truncate mt-0.5">
              {resolvedHolder}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[var(--rk-type-xs)] font-mono-num uppercase tracking-[0.14em] text-[#7E8DA8]">Exam window</p>
            <p className="font-mono-num text-xs font-bold text-[#EEF2F9] mt-0.5">
              {daysLeft !== null && daysLeft !== undefined ? `${daysLeft}D LEFT` : '—'}
            </p>
          </div>
        </div>
      </TiltSpotlightCard>

      {/* Rank strip — XP appears once here; the study tiles and tool row above
          already own the shortcuts this panel used to repeat. */}
      <div className="rk-surface px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[var(--rk-type-xs)] font-mono-num font-bold uppercase tracking-[0.14em] text-[var(--rk-muted)]">
            Rank capital
          </p>
          <p className="flex items-baseline gap-1.5 mt-0.5">
            <AnimatedNumber value={xp} className="font-display text-lg font-black text-[var(--rk-ink)] leading-none" />
            <span className="text-[var(--rk-type-xs)] font-mono-num font-extrabold text-[var(--rk-gold-ink)]">XP</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[var(--rk-type-xs)] font-mono-num font-bold uppercase tracking-[0.14em] text-[var(--rk-muted)]">
            This week
          </p>
          <p className="font-mono-num text-sm font-extrabold text-[var(--rk-success)] mt-0.5">
            +{weeklyXp.toLocaleString('en-IN')} XP
          </p>
        </div>
      </div>
    </div>
  );
}
