import { useRef, useState } from 'react';
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  ArrowRight, Play, Zap, Timer, RotateCcw, Wifi, Sparkles,
  FileText, Target, Layers, BookOpen, Compass, Check
} from 'lucide-react';
import { ULTRA_SPRINGS, AnimatedNumber, computeRoadmapState, RANK_ROADMAP_TIERS } from './motion.jsx';
import { playTick } from './sound.js';

// ================================================================
// 1. REAL 3D TILT + CURSOR SPOTLIGHT CARD (Zero-Generic Tactile Physics)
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
        {/* Dynamic Specular Cursor Spotlight */}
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
// 2. PHYSICAL BRUSHED-TITANIUM "RANKVOLT PRIME" CARD (Image 1 Right Column!)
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
  onOpenFocus,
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
        className="rk-titanium-card p-5 sm:p-6 min-h-[224px] flex flex-col justify-between relative overflow-hidden"
      >
        {/* Subtle Horizon Glow Backdrop */}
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
            { id: 'sprint', label: 'Sprint', icon: Play, onClick: onStartSprint || (() => onAction?.('sprint')) },
            { id: 'blitz', label: 'Blitz', icon: Zap, onClick: onLaunchBlitz || (() => onAction?.('blitz')) },
            { id: 'focus', label: 'Focus', icon: Timer, onClick: onOpenFocus || (() => onAction?.('focus')) },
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

// ================================================================
// 3. CRYSTAL-ACRYLIC 4-MODULE CIRCUIT ENGINE (Image 2 Booking Engine!)
// ================================================================
export function CrystalCircuitEngine({ targetExam, fullCount, subjCount, mockCount, noteCount, isDark, onOpenModule }) {
  const modules = [
    {
      id: 'full',
      pos: 'tl',
      title: 'FULL PYQS',
      subtitle: 'Own authentic exam speed & shift difficulty.',
      bullets: [`${fullCount} official shift papers`, 'Exact marking & negative rules', 'Bilingual EN + हिंदी instant flip'],
      icon: FileText,
      onClick: () => onOpenModule('pyq', 'full')
    },
    {
      id: 'subj',
      pos: 'tr',
      title: 'SUBJECT PYQS',
      subtitle: 'Master high-weightage chapters before low-yield ones.',
      bullets: [`${subjCount} topic-wise drills`, 'High / Medium / Low yield tags', 'Instant KaTeX worked solutions'],
      icon: Target,
      onClick: () => onOpenModule('pyq', 'subject')
    },
    {
      id: 'mock',
      pos: 'bl',
      title: '5-SET LADDERS',
      subtitle: 'Climb from Foundation to Exam-Day pressure.',
      bullets: [`${mockCount} structured mock sets`, 'Set 1 → Set 5 progressive curve', 'Zero chapter overwhelm'],
      icon: Layers,
      onClick: () => onOpenModule('mock', null)
    },
    {
      id: 'notes',
      pos: 'br',
      title: 'SHORT NOTES',
      subtitle: 'Lock in formulas, traps & last-week revision.',
      bullets: [`${noteCount} curated formula guides`, 'One-tap bookmarking', '+20 XP per chapter revised'],
      icon: BookOpen,
      onClick: () => onOpenModule('notes', null)
    }
  ];

  const pipeStroke = isDark ? 'rgba(230,190,115,0.28)' : 'rgba(11,18,33,0.18)';
  const pulseStroke = isDark ? '#FAEAAC' : '#2557F5';

  return (
    <section className="space-y-5">
      {/* Swiss Architectural Header (Directly evoking Image 2 top header!) */}
      <div className="text-center space-y-2 py-2">
        <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.04em] uppercase text-[var(--rk-ink)]">
          RANKVOLT ENGINE
        </p>
        <div className="flex items-center justify-center gap-3">
          <span className="h-[1px] w-12 sm:w-20 bg-[var(--rk-border-strong)]" />
          <span className="text-[11px] font-mono-num font-bold uppercase tracking-[0.28em] text-[var(--rk-muted)]">
            {targetExam?.short || targetExam?.name || 'FRAMEWORK'}
          </span>
          <span className="h-[1px] w-12 sm:w-20 bg-[var(--rk-border-strong)]" />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
          A strategic system for consistent, top-percentile scores
        </p>
      </div>

      {/* Physical 4-Corner Acrylic Blocks + Animated SVG Circuit Pipes + Central 3D Core Cube */}
      <div className="relative">
        {/* Desktop Precision 90-Degree SVG Glass Conduit Pipes with Flowing Energy Pulses! */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 500"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
        >
          {/* Base architectural glass conduits */}
          <g fill="none" stroke={pipeStroke} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 380 120 H 458 V 210 H 480" />
            <path d="M 620 120 H 542 V 210 H 520" />
            <path d="M 380 380 H 458 V 290 H 480" />
            <path d="M 620 380 H 542 V 290 H 520" />
            <path d="M 220 225 V 250 H 440" />
            <path d="M 780 225 V 250 H 560" />
            <path d="M 500 305 V 486" />
          </g>
          {/* Inner refractive highlight */}
          <g fill="none" stroke={pulseStroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="rk-circuit-pulse">
            <path d="M 380 120 H 458 V 210 H 480" />
            <path d="M 620 120 H 542 V 210 H 520" />
            <path d="M 380 380 H 458 V 290 H 480" />
            <path d="M 620 380 H 542 V 290 H 520" />
            <path d="M 500 305 V 486" />
          </g>
        </svg>

        {/* 4 Chamfered Crystal Acrylic Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-x-36 lg:gap-y-12 relative z-10">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <TiltSpotlightCard
                key={mod.id}
                maxTilt={4.5}
                spotlightColor={isDark ? 'rgba(230,190,115,0.16)' : 'rgba(37,87,245,0.13)'}
                className="rk-crystal-block"
              >
                <m.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={mod.onClick}
                  className="w-full p-5 sm:p-6 text-left flex items-start gap-4 group relative z-10"
                >
                  {/* Signature Midnight Navy / Obsidian Hardware Squircle (Image 2!) */}
                  <span className="rk-hardware-squircle w-14 h-14 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon size={24} strokeWidth={1.9} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base sm:text-lg font-extrabold tracking-[0.04em] text-[var(--rk-ink)]">
                        {mod.title}
                      </h3>
                      <ArrowRight size={15} className="text-[var(--rk-accent)] group-hover:translate-x-1 transition-transform shrink-0" />
                    </div>
                    <p className="text-xs text-[var(--rk-muted)] mt-1 leading-relaxed">
                      {mod.subtitle}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-[var(--rk-border)] space-y-1">
                      {mod.bullets.map((b) => (
                        <p key={b} className="text-[11px] font-semibold text-[var(--rk-ink-2)] flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-[var(--rk-accent)] shrink-0" />
                          <span className="truncate">{b}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                </m.button>
              </TiltSpotlightCard>
            );
          })}
        </div>

        {/* Center 3D Stacked Crystal Core Engine Cube (Desktop — Directly Image 2 Centerpiece!) */}
        <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <m.div
            animate={{ scale: [1, 1.035, 1] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="p-3 rounded-[26px]"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, rgba(229,186,105,0.18), rgba(10,12,18,0.92))'
                : 'linear-gradient(145deg, rgba(255,255,255,0.94), rgba(236,230,219,0.92))',
              border: isDark ? '1.5px solid rgba(229,186,105,0.45)' : '1.5px solid rgba(255,255,255,1)',
              boxShadow: isDark
                ? '0 0 42px -8px rgba(229,186,105,0.45), 0 20px 40px rgba(0,0,0,0.9)'
                : '0 0 0 1px rgba(15,30,48,0.14), 0 22px 44px -12px rgba(15,30,48,0.28)'
            }}
          >
            <div
              className="w-[128px] h-[128px] rounded-[18px] flex flex-col items-center justify-center text-center px-3 border"
              style={{
                backgroundColor: isDark ? '#080A10' : '#0F1E30',
                borderColor: isDark ? 'rgba(229,186,105,0.55)' : 'rgba(255,255,255,0.18)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)'
              }}
            >
              <Sparkles size={18} className="text-[#E5BA69] mb-1.5" />
              <span className="font-display text-sm font-extrabold tracking-[0.1em] text-white leading-tight">
                RANKVOLT
              </span>
              <span className="font-display text-xs font-bold tracking-[0.14em] text-[#E5BA69] leading-tight mt-0.5">
                ENGINE
              </span>
            </div>
          </m.div>
        </div>
      </div>

      {/* Authoritative Output Bar (Directly honoring Image 2 Bottom Bar!) */}
      <div className="flex flex-col items-center pt-1">
        <div
          className="px-6 sm:px-10 py-3 rounded-[14px] text-center border"
          style={{
            backgroundColor: isDark ? '#0D1017' : '#0F1E30',
            borderColor: isDark ? 'rgba(229,186,105,0.35)' : '#0F1E30',
            color: '#FAF6EE',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <p className="font-mono-num text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em]">
            CONSISTENT, SELECTION-ZONE PERFORMANCE
          </p>
        </div>
        <p className="text-[10px] font-mono-num font-bold uppercase tracking-[0.26em] text-[var(--rk-muted)] mt-2.5">
          PREDICTABLE · DISCIPLINED · MEASURABLE
        </p>
      </div>
    </section>
  );
}

// ================================================================
// 4. 3D ISOMETRIC SUMMIT DIORAMA STAGE (Image 3 Namibia Island!)
// ================================================================
export function SummitDioramaStage({ xp = 0, targetExam, isDark, onExplorePath }) {
  const { idx, current, next, pct } = computeRoadmapState(xp);
  const [selectedStep, setSelectedStep] = useState(idx);

  // Pin coordinates calibrated onto the 5 crystal/navy arches & glass prism of platinum-summit-diorama.jpg
  const pins = [
    { step: 0, left: '41%', top: '63%' },
    { step: 1, left: '46%', top: '53%' },
    { step: 2, left: '50%', top: '46%' },
    { step: 3, left: '56%', top: '39%' },
    { step: 4, left: '51%', top: '19%' }
  ];

  const activeTier = RANK_ROADMAP_TIERS[selectedStep] || current;

  return (
    <TiltSpotlightCard
      maxTilt={3.5}
      spotlightColor={isDark ? 'rgba(230,190,115,0.16)' : 'rgba(37,87,245,0.15)'}
      className="rounded-[28px] border border-[var(--rk-border-strong)] overflow-hidden h-full"
      style={{
        backgroundColor: isDark ? '#0B0E15' : '#EEF2F8',
        boxShadow: 'var(--rk-elev-2)'
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch h-full">
        {/* Interactive 3D Crystal-Sapphire Mountain Diorama with Clickable Trail Pins */}
        <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[340px] overflow-hidden flex items-center justify-center">
          <img
            src="/art/platinum-summit-diorama.jpg"
            alt="3D Crystal Rank Summit Diorama"
            className="absolute inset-0 w-full h-full object-cover object-center"
            style={{
              filter: isDark ? 'brightness(0.72) contrast(1.14) saturate(1.08)' : 'none'
            }}
          />
          {isDark && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'radial-gradient(circle at 50% 45%, transparent 34%, rgba(4,5,8,0.85) 100%)'
              }}
            />
          )}

          {/* Top-Left Floating Expedition Sign */}
          <div
            className="absolute top-4 left-4 z-10 px-3.5 py-2 rounded-[14px] backdrop-blur-md border"
            style={{
              backgroundColor: isDark ? 'rgba(8,10,16,0.84)' : 'rgba(255,255,255,0.92)',
              borderColor: isDark ? 'rgba(230,190,115,0.38)' : 'rgba(11,18,33,0.12)'
            }}
          >
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--rk-accent)] flex items-center gap-1">
              <Compass size={11} />
              <span>3D Rank Summit</span>
            </p>
            <p className="font-display text-sm font-bold text-[var(--rk-ink)] mt-0.5">
              {targetExam?.name || 'Summit Trail'}
            </p>
          </div>

          {/* 5 Interactive Milestone Coins pinned onto the 3D Island Arches */}
          {pins.map((pin) => {
            const tier = RANK_ROADMAP_TIERS[pin.step];
            const unlocked = pin.step <= idx;
            const focused = pin.step === selectedStep;
            return (
              <m.button
                key={tier.step}
                type="button"
                whileHover={{ scale: 1.18 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedStep(pin.step)}
                style={{ left: pin.left, top: pin.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full flex items-center justify-center font-mono-num text-[11px] font-extrabold border-2 shadow-lg transition-colors"
                title={`Stage ${tier.step}: ${tier.name}`}
              >
                <span
                  className="w-full h-full rounded-full flex items-center justify-center"
                  style={
                    focused
                      ? { backgroundColor: '#2557F5', color: '#FFFFFF', borderColor: '#FFF', boxShadow: '0 0 18px rgba(37,87,245,0.7)' }
                      : unlocked
                      ? { backgroundColor: '#0B1221', color: '#FAEAAC', borderColor: '#E6BE73' }
                      : { backgroundColor: 'rgba(255,255,255,0.94)', color: '#5A657A', borderColor: '#0B1221' }
                  }
                >
                  {unlocked && pin.step < idx ? <Check size={12} strokeWidth={3} /> : tier.step}
                </span>
              </m.button>
            );
          })}
        </div>

        {/* Right Sculpted Expedition Telemetry Card */}
        <div
          className="lg:col-span-5 p-6 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-[var(--rk-border)]"
          style={{ backgroundColor: 'var(--rk-surface-1)' }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="rk-pill-terracotta px-2.5 py-1 rounded-full text-[10px] font-mono-num font-extrabold uppercase">
                Stage 0{activeTier.step} / 05
              </span>
              <span className="font-mono-num text-xs font-bold text-[var(--rk-muted)]">
                {activeTier.minXp.toLocaleString()} XP
              </span>
            </div>

            <div>
              <h3 className="font-display text-2xl font-extrabold text-[var(--rk-ink)]">
                {activeTier.name}
              </h3>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--rk-accent)] mt-0.5">
                {activeTier.short} Milestone
              </p>
              <p className="text-xs sm:text-[13px] text-[var(--rk-muted)] mt-2 leading-relaxed">
                {selectedStep <= idx
                  ? 'Milestone unlocked on your climb. Keep building daily PYQ velocity to conquer the summit.'
                  : `Earn ${Math.max(0, activeTier.minXp - xp).toLocaleString()} more XP across PYQs, 5-Set Mocks & Focus sprints to unlock this arch.`}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[var(--rk-border)]">
            <div className="flex items-center justify-between text-xs font-mono-num">
              <span className="text-[var(--rk-muted)]">Overall Ascent</span>
              <span className="font-extrabold text-[var(--rk-ink)]">{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
              <m.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(6, pct)}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full"
                style={{
                  background: isDark
                    ? 'linear-gradient(90deg, #B88830, #E6BE73)'
                    : 'linear-gradient(90deg, #0B1221, #2557F5)'
                }}
              />
            </div>

            {onExplorePath && (
              <m.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onExplorePath}
                className="w-full rk-btn-primary min-h-[44px] text-xs flex items-center justify-center gap-2"
              >
                <span>{next ? `Climb Toward ${next.name}` : 'Open 5-Set Ladder'}</span>
                <ArrowRight size={14} />
              </m.button>
            )}
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
  );
}

// ================================================================
// 5. KAIZEN / SANKALP CHARACTER MONOLITH (Image 1 Bottom-Left!)
// ================================================================
export function KaizenDisciplineMonolith({ accuracy = 0, focusSessions = 0, streakDays = 0, onStartFocus }) {
  const focusScore = Math.min(99, Math.max(45, 55 + focusSessions * 8));
  const consistencyScore = Math.min(99, Math.max(40, 50 + streakDays * 7));
  const accScore = accuracy > 0 ? accuracy : 72;

  return (
    <TiltSpotlightCard
      maxTilt={5}
      spotlightColor="rgba(229, 186, 105, 0.18)"
      className="rounded-[28px] border border-[#E5BA69]/30 min-h-[370px] flex flex-col justify-between p-6 relative"
      style={{ backgroundColor: '#06070B', color: '#FAF6EE', boxShadow: 'var(--rk-elev-2)' }}
    >
      <img
        src="/art/nova-warrior-stage.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-88 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(5,6,10,0.45) 0%, rgba(5,6,10,0.32) 42%, rgba(5,6,10,0.95) 100%)'
        }}
      />

      {/* Top Left Editorial Vertical Mark + Stacked Telemetry Pills (Directly Image 1 Bottom-Left!) */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-3">
          <div>
            <p className="font-display text-lg font-extrabold text-[#E5BA69] leading-none tracking-widest">
              संकल्प
            </p>
            <p className="text-[9px] font-mono-num uppercase tracking-[0.26em] text-[#C9C2B4] mt-1">
              SANKALP
            </p>
          </div>

          <div className="space-y-2 pt-2">
            {[
              { label: 'PRECISION', val: accScore },
              { label: 'FOCUS', val: focusScore },
              { label: 'CONSISTENCY', val: consistencyScore }
            ].map((st) => (
              <div
                key={st.label}
                className="px-3 py-1.5 rounded-[12px] bg-black/55 backdrop-blur-md border border-[#E5BA69]/25 w-[108px]"
              >
                <p className="text-[8px] font-mono-num uppercase tracking-[0.18em] text-[#A8A194]">
                  {st.label}
                </p>
                <AnimatedNumber value={st.val} className="text-lg font-extrabold text-[#FAF6EE] leading-tight block" />
              </div>
            ))}
          </div>
        </div>

        <m.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onStartFocus}
          className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-[#E5BA69]/45 text-[10px] font-bold uppercase tracking-widest text-[#F8E1A6] hover:bg-[#E5BA69]/20"
        >
          Lock In →
        </m.button>
      </div>

      {/* Bottom Dramatic Manifesto (Image 1 Bottom-Left Quote!) */}
      <div className="relative z-10 pt-6">
        <p className="font-display text-base sm:text-lg font-bold uppercase leading-snug tracking-[0.03em] text-[#FAF6EE]">
          DISCIPLINE IS CHOOSING BETWEEN WHAT YOU WANT NOW AND WHAT YOU WANT{' '}
          <span className="text-[#E5BA69]">MOST.</span>
        </p>
      </div>
    </TiltSpotlightCard>
  );
}

// ================================================================
// 6. ATMOSPHERIC DISCIPLINE & DAILY GK QUOTE CARDS (Image 1 Quotes Screen!)
// ================================================================
export function AtmosphericQuoteCard({ tag, title, body, indexLabel, onPrev, onNext }) {
  return (
    <div
      className="relative rounded-[24px] overflow-hidden border p-5 sm:p-6 min-h-[210px] flex flex-col justify-between"
      style={{
        backgroundColor: '#07080D',
        borderColor: 'rgba(229,186,105,0.26)',
        color: '#FAF6EE',
        boxShadow: 'var(--rk-elev-2)'
      }}
    >
      <img
        src="/art/nova-quote-horizon.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-right opacity-85 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(96deg, rgba(6,7,11,0.96) 0%, rgba(6,7,11,0.78) 58%, rgba(6,7,11,0.20) 100%)'
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-2xl font-serif leading-none text-[#E5BA69]">&ldquo;</span>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-num font-bold uppercase tracking-widest bg-[#E5BA69]/15 border border-[#E5BA69]/35 text-[#F8E1A6]">
          {tag || 'DAILY CAPSULE'} · {indexLabel}
        </span>
      </div>

      <div className="relative z-10 my-3 max-w-md space-y-1.5">
        <h3 className="font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.02em] text-white leading-snug">
          {title}
        </h3>
        <p className="text-xs text-[#C6C0B4] leading-relaxed">
          {body}
        </p>
      </div>

      <div className="relative z-10 flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={onPrev}
          className="h-8 px-3 rounded-full border border-white/15 bg-black/45 text-[11px] font-bold text-[#DDD5C6] hover:border-[#E5BA69]/50"
        >
          Prev
        </button>
        <button
          type="button"
          onClick={onNext}
          className="h-8 px-3.5 rounded-full bg-[#E5BA69] text-[#090A0D] text-[11px] font-extrabold"
        >
          Next Capsule →
        </button>
      </div>
    </div>
  );
}
