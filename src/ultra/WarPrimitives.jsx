import { useRef, useState } from 'react';
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Play, Zap, Trophy, RotateCcw, Wifi } from 'lucide-react';
import { ULTRA_SPRINGS, AnimatedNumber } from './motion.jsx';
import { playTick } from './sound.js';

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
// 2. PHYSICAL BRUSHED-TITANIUM "RANKVOLT OFFICER PASS" CARD
// ================================================================
export function RankosPrimeMetalCard({
  user,
  targetExam,
  rankTier,
  xp = 0,
  weeklyXp = 0,
  mistakesCount = 0,
  daysLeft,
  hasPass = false,
  passDaysLeft = 0,
  price3m = 99,
  price1y = 249,
  onOpenPass,
  onStartSprint,
  onLaunchBlitz,
  onOpenLeaderboard,
  onGoRevise,
  onAction,
}) {
  const uidHash = String(user?.uid || user?.email || '2026').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000 + 1000, 4582);
  const serial = `4582  2026  ${String(uidHash).padStart(4, '0')}  ${String(Math.min(9999, Math.max(1001, (xp % 8998) + 1001)))}`;
  const holder = (user?.displayName || user?.firstName || user?.name || 'ASPIRANT').toUpperCase();

  return (
    <div className="space-y-4">
      <TiltSpotlightCard
        maxTilt={7}
        spotlightColor="rgba(248, 225, 166, 0.24)"
        className="rk-titanium-card p-5 sm:p-6 min-h-[220px] flex flex-col justify-between relative overflow-hidden"
      >
        <img
          src="/art/platinum-pass-horizon.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, rgba(6,10,20,0.92) 0%, rgba(14,24,48,0.82) 55%, rgba(6,9,16,0.94) 100%)',
          }}
        />

        {/* Top Row: Gold EMV Chip + Pass Status Pill */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <svg width="38" height="28" viewBox="0 0 42 32" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="rkGoldChip" x1="0" y1="0" x2="42" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFF0C2" />
                  <stop offset="50%" stopColor="#E5BA69" />
                  <stop offset="100%" stopColor="#9B6D1F" />
                </linearGradient>
              </defs>
              <rect x="0.5" y="0.5" width="41" height="31" rx="6" fill="url(#rkGoldChip)" stroke="#F8E1A6" strokeOpacity="0.6" />
              <path d="M14 1V31M28 1V31M1 11H14M28 11H41M1 21H14M28 21H41" stroke="#4D360C" strokeOpacity="0.55" strokeWidth="1.2" />
            </svg>
            <div>
              <span className="block text-[10px] font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                RANKVOLT OFFICER PASS
              </span>
              <span className="block text-[10px] font-bold text-[#93C5FD]">
                {hasPass ? `ACTIVE${passDaysLeft ? ` · ${passDaysLeft}D LEFT` : ''} · ALL 5 EXAMS` : 'ALL 5 DEFENCE & AVIATION EXAMS'}
              </span>
            </div>
          </div>

          <span
            className="px-2.5 py-1 rounded-full text-[10px] font-mono-num font-extrabold border shrink-0"
            style={
              hasPass
                ? { backgroundColor: 'rgba(16,185,129,0.18)', borderColor: 'rgba(52,211,153,0.45)', color: '#A7F3D0' }
                : { backgroundColor: 'rgba(230,190,115,0.18)', borderColor: 'rgba(230,190,115,0.48)', color: '#FAEAAC' }
            }
          >
            {hasPass ? 'UNLOCKED' : `₹${price3m} / ₹${price1y}`}
          </span>
        </div>

        {/* Center Subscription Headline / Embossed Serial */}
        {hasPass ? (
          <div className="relative z-10 my-4">
            <p className="font-mono-num text-[15px] sm:text-[17px] font-bold tracking-[0.16em] text-[#FAF6EE]/92">
              {serial}
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B8C2D8] mt-1">
              {targetExam?.name || 'TARGET EXAM'} · {rankTier?.name || 'OFFICER'} · ZERO LIMITS
            </p>
          </div>
        ) : (
          <div className="relative z-10 my-4 space-y-2">
            <p className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
              One Pass. <span className="text-[#FAEAAC]">Every Exam &amp; Feature.</span>
            </p>
            <p className="text-[11px] text-[#C8D1E6] leading-relaxed">
              Unlimited 20-Q Blocks, Full CBT Mocks, PYQ Vault, Short Notes &amp; Flashcards — <strong className="text-[#FAEAAC]">₹{price3m} / 3M</strong> or <strong className="text-[#FAEAAC]">₹{price1y} / Year</strong> (~68p/day · Zero AutoPay).
            </p>
          </div>
        )}

        {/* Bottom Holder / Conversion CTA */}
        <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
          {hasPass ? (
            <>
              <div className="min-w-0">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#8E9BB5]">Pass Holder</p>
                <p className="font-display text-xs font-bold tracking-[0.12em] text-[#F8E1A6] truncate">
                  {holder}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#8E9BB5]">Exam Window</p>
                <p className="font-mono-num text-xs font-bold text-[#FAF6EE]">
                  {daysLeft !== null && daysLeft !== undefined ? `${daysLeft}D LEFT` : '2026/27'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <p className="text-[9px] uppercase tracking-[0.18em] text-[#8E9BB5]">Free Starter Active</p>
                <p className="text-[11px] font-bold text-[#C8D1E6] truncate">
                  5 Ch Set-1 · 1 Mock · 1 PYQ
                </p>
              </div>
              <m.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); onOpenPass ? onOpenPass() : onAction?.('pass'); }}
                className="min-h-[38px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                  color: '#07090F',
                }}
              >
                <span>Unlock Pass</span>
                <Wifi size={12} className="rotate-90" />
              </m.button>
            </>
          )}
        </div>
      </TiltSpotlightCard>

      {/* XP Balance + 4 Tactile Circular Quick Actions */}
      <div className="rk-surface p-4 sm:p-5 space-y-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
              Rank Capital
            </p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <AnimatedNumber value={xp} className="text-2xl sm:text-3xl font-extrabold text-[var(--rk-ink)]" />
              <span className="text-xs font-mono-num font-bold text-[var(--rk-gold-ink)]">XP</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)]">This Week</p>
            <p className="font-mono-num text-sm font-extrabold text-[var(--rk-success)]">
              +{weeklyXp.toLocaleString()} XP
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[var(--rk-border)]">
          {[
            { id: 'sprint', label: 'Blocks', icon: Play, onClick: onStartSprint || (() => onAction?.('sprint')) },
            { id: 'blitz', label: 'Blitz', icon: Zap, onClick: onLaunchBlitz || (() => onAction?.('blitz')) },
            { id: 'rankers', label: 'Rankers', icon: Trophy, onClick: onOpenLeaderboard || (() => onAction?.('leaderboard')) },
            { id: 'vault', label: `Vault (${mistakesCount})`, icon: RotateCcw, onClick: onGoRevise || (() => onAction?.('vault')) }
          ].map((act) => {
            const Icon = act.icon;
            return (
              <m.button
                key={act.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.92 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); act.onClick?.(); }}
                className="flex flex-col items-center gap-1.5 group"
              >
                <span className="w-11 h-11 rounded-full border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] group-hover:border-[var(--rk-gold)] flex items-center justify-center text-[var(--rk-ink)] group-hover:text-[var(--rk-accent)] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                  <Icon size={16} />
                </span>
                <span className="text-[10px] font-bold text-[var(--rk-muted)] group-hover:text-[var(--rk-ink)] truncate max-w-full">
                  {act.label}
                </span>
              </m.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
