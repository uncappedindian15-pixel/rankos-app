import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowUp, Calendar, FileText, Flame, Sparkles, Check, Compass } from 'lucide-react';
import { playTick } from './sound';
import { computeUserLevelStats, RANKOS_LEVEL_TIERS, formatCount } from '../shared/testUtils';

// ================================================================
// RANKOS ULTRA PRO MAX — MOTION SPRINGS & CHOREOGRAPHY
// GPU-only transforms & opacity — silky 60fps on mid-range Android
// ================================================================
export const ULTRA_SPRINGS = {
  tap: { type: 'spring', stiffness: 560, damping: 32, mass: 0.55 },
  fluid: { type: 'spring', stiffness: 320, damping: 28, mass: 0.85 },
  hero: { type: 'spring', stiffness: 240, damping: 26, mass: 0.95 },
  bounce: { type: 'spring', stiffness: 420, damping: 20, mass: 0.75 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

export const BENTO_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04
    }
  }
};

export const BENTO_ITEM = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
  }
};

export const RANK_ROADMAP_TIERS = RANKOS_LEVEL_TIERS.map((tier) => ({
  step: tier.level,
  name: tier.name,
  short: tier.short,
  minXp: tier.minXp
}));

export function computeRoadmapState(xp = 0) {
  const levelStats = computeUserLevelStats(xp, [], 0);
  const idx = Math.max(0, levelStats.level - 1);
  const current = RANK_ROADMAP_TIERS[idx];
  const next = RANK_ROADMAP_TIERS[idx + 1] || null;
  return {
    idx,
    current,
    next,
    pct: next ? levelStats.overallProgressPct : 100,
    toNext: levelStats.xpToNextLevel
  };
}

// ================================================================
// SMOOTH NUMBER ROLL-UP (RAF easeOutQuart, tabular-nums)
// ================================================================
export function AnimatedNumber({ value = 0, duration = 240, decimals = 0, prefix = '', suffix = '', className = '' }) {
  const initialValue = Number(value) || 0;
  const [display, setDisplay] = useState(initialValue);
  const displayRef = useRef(initialValue);

  useEffect(() => {
    const startVal = displayRef.current;
    const endVal = Number(value) || 0;
    const safeDuration = Math.min(300, Math.max(0, Number(duration) || 0));
    if (Math.abs(endVal - startVal) < 0.001 || safeDuration === 0) {
      displayRef.current = endVal;
      setDisplay(endVal);
      return undefined;
    }

    let rafId = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const elapsed = now - t0;
      const p = Math.min(1, elapsed / safeDuration);
      const eased = 1 - Math.pow(1 - p, 4);
      const nextDisplay = startVal + (endVal - startVal) * eased;
      displayRef.current = nextDisplay;
      setDisplay(nextDisplay);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        displayRef.current = endVal;
        setDisplay(endVal);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  const formatted = decimals > 0
    ? display.toFixed(decimals)
    : Math.round(display).toLocaleString();

  return <span className={`font-mono-num ${className}`}>{prefix}{formatted}{suffix}</span>;
}

// ================================================================
// MOTION STAGE & BENTO PRIMITIVES
// ================================================================
export function MotionStage({ children, className = '', mood }) {
  return (
    <motion.div
      data-mood={mood}
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function BentoCard({ children, className = '', onClick, interactive = false, as = 'div', style }) {
  const Component = as === 'button' ? motion.button : motion.div;
  return (
    <Component
      type={as === 'button' ? 'button' : undefined}
      variants={BENTO_ITEM}
      whileHover={interactive ? { y: -2, transition: ULTRA_SPRINGS.tap } : undefined}
      whileTap={interactive ? { scale: 0.985, transition: ULTRA_SPRINGS.tap } : undefined}
      onClick={onClick}
      style={style}
      className={className}
    >
      {children}
    </Component>
  );
}

// ================================================================
// SIGNATURE RANKOS TRIANGLE-PRISM EMBLEM (Matches Image 1 Center Orb)
// ================================================================
export function UltraRankEmblem({ size = 32, isDark = true, className = '' }) {
  const strokeMain = isDark ? '#E6BE73' : '#0B1221';
  const accentFill = isDark ? '#F8E2A8' : '#2557F5';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 41L7.5 12.5H40.5L24 41Z"
        stroke={strokeMain}
        strokeWidth="2.4"
        strokeLinejoin="round"
        fill={isDark ? 'rgba(230,190,115,0.10)' : 'rgba(37,87,245,0.08)'}
      />
      <path
        d="M24 31.5L15.5 16.5H32.5L24 31.5Z"
        fill={accentFill}
      />
      <circle cx="24" cy="21.5" r="2.2" fill={isDark ? '#06070B' : '#FFFFFF'} />
    </svg>
  );
}

// ================================================================
// ANIMATED SOLAR ECLIPSE HALO (Image 1 Signature Profile & Hero Ring)
// ================================================================
export function EclipseHalo({ size = 112, isDark = true, children, className = '' }) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Ambient outer corona breathing pulse */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.07, 1], opacity: [0.55, 0.92, 0.55] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="rk-ambient-motion absolute inset-[-6px] rounded-full pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(230,190,115,0.42) 0%, rgba(230,190,115,0.08) 58%, transparent 74%)'
            : 'radial-gradient(circle, rgba(37,87,245,0.28) 0%, rgba(184,136,48,0.08) 58%, transparent 74%)'
        }}
      />
      {/* Rotating orbital shimmer ring */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        className="rk-ambient-motion absolute inset-0 rounded-full pointer-events-none"
        style={{
          padding: 2,
          background: isDark
            ? 'conic-gradient(from 0deg, rgba(250,234,172,0.95) 0deg, rgba(230,190,115,0.22) 115deg, rgba(250,234,172,0.85) 210deg, rgba(230,190,115,0.12) 310deg, rgba(250,234,172,0.95) 360deg)'
            : 'conic-gradient(from 0deg, #2557F5 0deg, rgba(11,18,33,0.14) 120deg, #B88830 230deg, rgba(11,18,33,0.10) 320deg, #2557F5 360deg)',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude'
        }}
      />
      <div
        className="relative z-10 rounded-full overflow-hidden flex items-center justify-center"
        style={{
          width: size - 10,
          height: size - 10,
          backgroundColor: isDark ? '#0B0D14' : '#FCFBF8'
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ================================================================
// ANIMATED OVERALL PROGRESS RING (Image 1 Top-Right "78% COMPLETE")
// ================================================================
export function AnimatedProgressRing({
  percentage = 0,
  size = 116,
  strokeWidth = 9,
  isDark = true,
  label = 'COMPLETE'
}) {
  const safe = Math.max(0, Math.min(100, Number(percentage) || 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const uid = `ring_${size}_${isDark ? 'd' : 'l'}`;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        style={isDark ? { filter: 'drop-shadow(0 0 3px rgba(250,234,172,0.22))' } : undefined}
      >
        <defs>
          <linearGradient id={uid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#FFF4C7' : '#2557F5'} />
            <stop offset="100%" stopColor={isDark ? '#E6BE73' : '#0B1221'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isDark ? 'rgba(250,234,172,0.30)' : 'rgba(14,27,43,0.10)'}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${uid})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - safe / 100) }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <AnimatedNumber
          value={safe}
          suffix="%"
          className={`${
            size <= 64
              ? 'text-[13px]'
              : size <= 92
              ? 'text-[18px]'
              : 'text-[22px]'
          } font-extrabold leading-none ${isDark ? 'text-[#FFF4C7]' : 'text-[var(--rk-ink)]'}`}
        />
        {label && size > 68 && (
          <span className={`text-[9px] font-bold tracking-[0.14em] uppercase mt-1 ${isDark ? 'text-white/75' : 'text-[var(--rk-muted)]'}`}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

// ================================================================
// WEEKLY PROGRESS GOLD DOTTED CLIMBING SPARKLINE (Image 1 Center Bottom)
// ================================================================
export function WeeklyCurveSpark({ points = [], isDark = true }) {
  const safePts = points.length >= 2 ? points : [12, 26, 22, 42, 38, 64, 58, 76];
  const maxVal = Math.max(10, ...safePts);
  const w = 260;
  const h = 44;
  const padX = 8;
  const padY = 8;
  const stepX = (w - padX * 2) / Math.max(1, safePts.length - 1);

  const coords = safePts.map((v, i) => ({
    x: padX + i * stepX,
    y: h - padY - (Math.max(0, v) / maxVal) * (h - padY * 2)
  }));
  const d = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const stroke = isDark ? '#E5BA69' : '#F3D592';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-11 overflow-visible" aria-hidden="true">
      <motion.path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
      />
      {coords.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === coords.length - 1 ? 3.5 : 2.3}
          fill={i === coords.length - 1 ? '#FFF4D2' : stroke}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15 + i * 0.06, ...ULTRA_SPRINGS.bounce }}
        />
      ))}
    </svg>
  );
}

// ================================================================
// ZERO-DEPENDENCY INTERACTIVE TOUCH-SCRUB SVG TREND CHART (-512 KB!)
// Replaces Recharts with silky cubic Bezier + pointer/touch scrubbing
// ================================================================
export function InteractiveTrendChart({ data = [], isDark = true, height = 74 }) {
  const gradId = useId();
  const svgRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(null);
  const lastIdxRef = useRef(null);

  const safeData = useMemo(() => {
    if (!Array.isArray(data) || data.length < 2) return [];
    return data.map((d, i) => ({
      name: d.name || `M${i + 1}`,
      score: Math.max(0, Math.min(100, Number(d.score) || 0))
    }));
  }, [data]);

  const w = 280;
  const h = height;
  const padX = 10;
  const padTop = 12;
  const padBot = 10;

  const { coords, linePath, areaPath } = useMemo(() => {
    if (safeData.length < 2) return { coords: [], linePath: '', areaPath: '' };
    const scores = safeData.map((d) => d.score);
    const minVal = Math.max(0, Math.min(...scores) - 8);
    const maxVal = Math.min(100, Math.max(minVal + 20, Math.max(...scores) + 6));
    const span = Math.max(1, maxVal - minVal);
    const stepX = (w - padX * 2) / (safeData.length - 1);

    const pts = safeData.map((d, i) => ({
      x: padX + i * stepX,
      y: h - padBot - ((d.score - minVal) / span) * (h - padTop - padBot),
      ...d
    }));

    // Smooth cubic Bezier spline through all points
    let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = ((p0.x + p1.x) / 2).toFixed(1);
      path += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    const area = `${path} L ${pts[pts.length - 1].x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
    return { coords: pts, linePath: path, areaPath: area };
  }, [safeData, h]);

  if (coords.length < 2) return null;

  const accent = isDark ? '#E6BE73' : '#2557F5';
  const hiIdx = activeIdx !== null ? activeIdx : coords.length - 1;
  const activePt = coords[hiIdx];

  const handleScrub = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
    let best = 0;
    let bestDist = Infinity;
    coords.forEach((pt, idx) => {
      const dist = Math.abs(pt.x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        best = idx;
      }
    });
    if (lastIdxRef.current !== best) {
      lastIdxRef.current = best;
      playTick();
    }
    setActiveIdx(best);
  };

  return (
    <div className="relative select-none touch-pan-y">
      {/* Crisp Active Point Floating Telemetry Chip */}
      <div className="flex items-center justify-between text-[10px] font-mono-num font-bold mb-1">
        <span className="text-[var(--rk-muted)]">
          {activeIdx !== null ? `Scrubbing · ${activePt.name}` : `Latest · ${activePt.name}`}
        </span>
        <span style={{ color: accent }} className="font-extrabold">
          {activePt.score}%
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible cursor-crosshair"
        style={{ height: `${height}px` }}
        onPointerDown={handleScrub}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons > 0) handleScrub(e);
        }}
        onPointerLeave={() => {
          lastIdxRef.current = null;
          setActiveIdx(null);
        }}
        role="img"
        aria-label={`Score trend across last ${coords.length} mocks, latest ${coords[coords.length - 1].score}%`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={isDark ? 0.36 : 0.28} />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft vertical area glow */}
        <path d={areaPath} fill={`url(#${gradId})`} />

        {/* Animated Bezier trend line */}
        <motion.path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Scrub vertical guide hairline */}
        <line
          x1={activePt.x}
          y1={padTop - 4}
          x2={activePt.x}
          y2={h - 2}
          stroke={accent}
          strokeOpacity="0.35"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {/* Data nodes */}
        {coords.map((pt, idx) => {
          const isCur = idx === hiIdx;
          return (
            <g key={pt.name}>
              {isCur && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="7.5"
                  fill={accent}
                  fillOpacity="0.22"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isCur ? 3.8 : 2.2}
                fill={isCur ? (isDark ? '#FFF4D2' : '#FFFFFF') : accent}
                stroke={accent}
                strokeWidth={isCur ? 2 : 0}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ================================================================
// FLOATING "BACK TO TOP" GLASS PILL (Appears smoothly after 520px scroll)
// ================================================================
export function ScrollToTopPill() {
  const [visible, setVisible] = useState(false);

  const getActiveScrollContainer = () => {
    if (typeof document === 'undefined') return null;
    const marked = document.querySelector('[data-scroll-container="active"]');
    if (marked) {
      const styles = window.getComputedStyle(marked);
      const canScroll = marked.scrollHeight > marked.clientHeight + 8
        && ['auto', 'scroll'].includes(styles.overflowY);
      if (canScroll) return marked;
    }
    return document.scrollingElement || document.documentElement;
  };

  useEffect(() => {
    const onScroll = () => {
      const target = getActiveScrollContainer();
      const top = target === document.documentElement || target === document.body
        ? window.scrollY
        : target?.scrollTop || 0;
      setVisible(top > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 18, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.9 }}
          whileTap={{ scale: 0.92 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={() => {
            playTick();
            const target = getActiveScrollContainer();
            if (target && typeof target.scrollTo === 'function') {
              target.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          aria-label="Scroll back to top"
          className="rk-gpu-tap fixed bottom-24 mb-3 right-4 lg:bottom-7 lg:right-7 lg:mb-0 z-30 rk-glass-dock h-10 px-3.5 rounded-full border border-[var(--rk-border-strong)] flex items-center gap-1.5 text-xs font-extrabold text-[var(--rk-ink)] shadow-lg"
        >
          <ArrowUp size={14} className="text-[var(--rk-terracotta)]" />
          <span className="hidden sm:inline">Top</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

// ================================================================
// MISSION ROADMAP (Image 1 Bottom "CURRENT MISSION / 1-2-3-4-5")
// ================================================================
export function MissionRoadmap({ xp = 0, attempts = [], streak = 0, isDark = true, compact = false, title, onAction }) {
  const levelStats = computeUserLevelStats(xp, attempts, streak);
  const idx = Math.max(0, levelStats.level - 1);
  const current = RANK_ROADMAP_TIERS[idx];
  const next = RANK_ROADMAP_TIERS[idx + 1] || null;
  const pct = next ? levelStats.levelProgressPct : 100;
  const toNext = levelStats.xpToNextLevel;

  return (
    <div className={`rk-surface ${compact ? 'p-4' : 'p-5 sm:p-6'} relative overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
            Current Mission
          </p>
          <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--rk-ink)] mt-0.5">
            {title || (next ? `Climb to ${next.name}` : 'Air Marshal Achieved')}
          </h3>
        </div>
        <div className="text-right">
          <AnimatedNumber value={pct} suffix="%" className="text-base font-extrabold text-[var(--rk-gold-ink)]" />
          <p className="text-[11px] font-mono-num text-[var(--rk-muted)]">
            {next ? `${toNext.toLocaleString()} XP left` : 'Max Rank'}
          </p>
        </div>
      </div>

      {/* Animated Gold Progress Beam */}
      <div className="h-2 rounded-full overflow-hidden mb-5" style={{ backgroundColor: isDark ? 'rgba(229,186,105,0.12)' : 'rgba(14,27,43,0.09)' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(4, pct)}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, #B88830 0%, #E6BE73 65%, #FFF2C6 100%)'
              : 'linear-gradient(90deg, #0B1221 0%, #2557F5 68%, #6AA1FF 100%)'
          }}
        />
      </div>

      {/* 5-Stage Connected Milestone Nodes */}
      <div className="relative grid grid-cols-5 gap-1">
        {/* Background connecting hairline */}
        <div
          aria-hidden="true"
          className="absolute top-[14px] left-[10%] right-[10%] h-[2px]"
          style={{ backgroundColor: isDark ? 'rgba(230,190,115,0.16)' : 'rgba(11,18,33,0.11)' }}
        />
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.min(1, idx / (RANK_ROADMAP_TIERS.length - 1)) }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transformOrigin: 'left center',
            backgroundColor: isDark ? '#E6BE73' : '#2557F5'
          }}
          className="absolute top-[14px] left-[10%] right-[10%] h-[2px]"
        />

        {RANK_ROADMAP_TIERS.map((tier, i) => {
          const done = i < idx;
          const active = i === idx;
          return (
            <div key={tier.step} className="relative z-10 flex flex-col items-center text-center">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.08 * i, ...ULTRA_SPRINGS.bounce }}
                className="relative w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-mono-num font-extrabold border transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: isDark ? '#E6BE73' : '#2557F5',
                        borderColor: isDark ? '#FFF2C6' : '#2557F5',
                        color: isDark ? '#06070B' : '#FFFFFF',
                        boxShadow: isDark ? '0 0 18px rgba(230,190,115,0.65)' : '0 4px 14px rgba(37,87,245,0.45)'
                      }
                    : done
                    ? {
                        backgroundColor: isDark ? 'rgba(230,190,115,0.22)' : '#0B1221',
                        borderColor: isDark ? '#E6BE73' : '#0B1221',
                        color: isDark ? '#F8E2A8' : '#FFFFFF'
                      }
                    : {
                        backgroundColor: 'var(--rk-surface-2)',
                        borderColor: 'var(--rk-border-strong)',
                        color: 'var(--rk-muted)'
                      }
                }
              >
                {active && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 1.55, 1], opacity: [0.55, 0, 0.55] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="rk-ambient-motion absolute inset-0 rounded-full border"
                    style={{ borderColor: isDark ? '#E6BE73' : '#2557F5' }}
                  />
                )}
                {done ? <Check size={12} strokeWidth={3} /> : tier.step}
              </motion.div>
              <span className={`text-[10px] font-bold mt-2 leading-tight truncate max-w-full ${active ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)]'}`}>
                {tier.name}
              </span>
              {!compact && (
                <span className="text-[9px] text-[var(--rk-muted)] hidden sm:block mt-0.5">
                  {tier.short}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {onAction && (
        <div className="mt-4 pt-3 border-t border-[var(--rk-border)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--rk-muted)]">
            Active Tier: <strong className="text-[var(--rk-ink)]">{current.name}</strong> ({Math.round(xp).toLocaleString()} XP)
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onAction}
            className="text-[11px] font-bold uppercase tracking-wider text-[var(--rk-gold-ink)] flex items-center gap-1 hover:underline"
          >
            <span>Leaderboard</span>
            <ArrowRight size={12} />
          </motion.button>
        </div>
      )}
    </div>
  );
}

// ================================================================
// PHYSICAL NOTCHED EXAM ADMIT PASS TICKET (Image 3 Namibia Pass!)
// ================================================================
export function ExamAdmitPass({
  exam,
  daysLeft,
  dailyPace = null,
  testCount = 0,
  paperCount = null,
  noteCount = 0,
  ctaLabel = 'Start Next Paper',
  onCta,
  onSwitchExam,
  onOpenDatePicker,
  isDark = false
}) {
  const displayedPaperCount = paperCount === null ? testCount : paperCount;
  const code = (exam?.short || exam?.name || 'EXAM').toUpperCase().slice(0, 10);
  const bars = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 3, 1, 2];

  return (
    <motion.div
      variants={BENTO_ITEM}
      whileHover={{ y: -2, transition: ULTRA_SPRINGS.tap }}
      className="rk-pass-ticket grid grid-cols-1 sm:grid-cols-12"
    >
      {/* Physical circular ticket cutouts */}
      <span className="rk-pass-notch-left hidden sm:block" aria-hidden="true" />
      <span className="rk-pass-notch-right hidden sm:block" aria-hidden="true" />

      {/* Left Main Boarding Ticket Info */}
      <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4 relative">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-terracotta)] flex items-center gap-1.5">
            <Compass size={12} />
            <span>RANKOS EXAM PASS</span>
          </span>
          {onSwitchExam && (
            <button
              type="button"
              onClick={onSwitchExam}
              className="min-w-[108px] whitespace-nowrap px-3 py-1.5 rounded-full border border-[var(--rk-border-strong)] text-[11px] font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:border-[var(--rk-gold)] transition-colors"
            >
              Switch Target
            </button>
          )}
        </div>

        <div>
          <h2 className="rk-display-md text-[var(--rk-ink)] tracking-tight">
            {exam?.name || 'Target Exam'}
          </h2>
          <p className="rk-body text-[var(--rk-muted)] mt-1">
            {exam?.fullName || exam?.tagline || 'Structured PYQs, 5-Set Chapter Ladders & Bilingual CBT'}
          </p>
        </div>

        {/* Ticket Metadata Trio */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-dashed border-[var(--rk-border-strong)]">
          <button
            type="button"
            onClick={onOpenDatePicker}
            className="min-w-0 text-left rounded-[10px] px-1.5 py-1 -mx-1.5 hover:bg-[var(--rk-surface-2)] transition-colors"
            aria-label="Set target exam date"
          >
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)] whitespace-nowrap">
              <Calendar size={11} className="text-[var(--rk-terracotta)] shrink-0" />
              <span>Countdown</span>
            </span>
            <span className="font-mono-num text-sm font-extrabold text-[var(--rk-ink)] mt-0.5 block truncate">
              {daysLeft !== null && daysLeft !== undefined
                ? `${formatCount(daysLeft, 'day')}${dailyPace ? ` · ${formatCount(dailyPace, 'paper')}/day` : ' · —/day'}`
                : dailyPace ? `${formatCount(dailyPace, 'paper')}/day` : 'Set date · —/day'}
            </span>
          </button>
          <div>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)]">
              <FileText size={11} className="text-[var(--rk-terracotta)]" />
              <span>Papers</span>
            </div>
            <p className="font-mono-num text-sm font-extrabold text-[var(--rk-ink)] mt-0.5">
              {formatCount(displayedPaperCount, 'Paper', 'Papers')}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)]">
              <Sparkles size={11} className="text-[var(--rk-terracotta)]" />
              <span>Notes</span>
            </div>
            <p className="font-mono-num text-sm font-extrabold text-[var(--rk-ink)] mt-0.5">
              {formatCount(noteCount, 'Guide', 'Guides')}
            </p>
          </div>
        </div>

        {onCta && (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={onCta}
              className="rk-btn-primary min-h-[46px] px-5 text-sm flex items-center gap-2"
            >
              <span>{ctaLabel}</span>
              <ArrowRight size={15} />
            </motion.button>
          </div>
        )}
      </div>

      {/* Right Artwork Stub with Barcode (Platinum Sapphire Alpine Horizon!) */}
      <div
        className="sm:col-span-4 relative min-h-[155px] sm:min-h-full flex flex-col justify-between p-4 border-t sm:border-t-0 sm:border-l border-dashed border-[var(--rk-border-strong)] overflow-hidden"
        style={{ backgroundColor: '#0B1221' }}
      >
        <img
          src={isDark ? '/art/nova-hero-eclipse.jpg' : '/art/platinum-pass-horizon.jpg'}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-95 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(6,7,11,0.35) 0%, rgba(6,7,11,0.88) 100%)'
              : 'linear-gradient(180deg, rgba(11,18,33,0.14) 0%, rgba(11,18,33,0.82) 100%)'
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono-num font-bold tracking-widest text-white bg-black/35 backdrop-blur-sm">
            {code}
          </span>
          <Flame size={14} className="text-[#F8E1A6]" />
        </div>

        {/* Physical Boarding Barcode */}
        <div className="relative z-10 mt-auto pt-4">
          <div className="flex items-end gap-[2px] h-7 opacity-90" aria-hidden="true">
            {bars.map((w, i) => (
              <span
                key={i}
                className="bg-white/95 rounded-[1px]"
                style={{ width: `${w * 2}px`, height: i % 3 === 0 ? '100%' : '82%' }}
              />
            ))}
          </div>
          <p className="text-[9px] font-mono-num tracking-[0.22em] text-white/90 mt-1.5 uppercase">
            RK-2026-{code.slice(0, 4)}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// ================================================================
// SCULPTED ARCHITECTURAL EMPTY STATE (Dual-Ring Vector Emblem + Hairline Frame)
// ================================================================
export function SculptedEmptyState({
  icon: Icon,
  kicker = 'STATUS · READY',
  title,
  description,
  actionLabel,
  onAction,
  compact = false
}) {
  return (
    <div
      className={`rk-surface relative overflow-hidden text-center flex flex-col items-center justify-center ${
        compact ? 'p-6 sm:p-7 gap-2.5' : 'p-8 sm:p-11 gap-3'
      }`}
    >
      {/* Subtle Concentric Architectural Blueprint Rings */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 opacity-[0.07]"
      >
        <circle cx="110" cy="110" r="96" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 6" />
        <circle cx="110" cy="110" r="66" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="110" cy="110" r="38" fill="none" stroke="currentColor" strokeWidth="1" />
        <line x1="110" y1="6" x2="110" y2="214" stroke="currentColor" strokeWidth="0.7" />
        <line x1="6" y1="110" x2="214" y2="110" stroke="currentColor" strokeWidth="0.7" />
      </svg>

      {/* Sculpted Dual-Bevel Emblem */}
      <div className="relative z-10 w-14 h-14 rounded-[18px] p-[1px] bg-gradient-to-b from-[var(--rk-gold)]/55 via-[var(--rk-border-strong)] to-transparent shadow-sm">
        <div className="w-full h-full rounded-[17px] bg-[var(--rk-surface-2)] flex items-center justify-center text-[var(--rk-terracotta)]">
          {Icon ? <Icon size={22} strokeWidth={2.1} /> : <UltraRankEmblem size={24} isDark={false} />}
        </div>
      </div>

      <p className="relative z-10 rk-kicker text-[var(--rk-gold-ink)] mt-0.5">{kicker}</p>
      <h3 className="relative z-10 font-display text-lg sm:text-xl font-bold tracking-tight text-[var(--rk-ink)] max-w-sm">
        {title}
      </h3>
      {description && (
        <p className="relative z-10 text-xs sm:text-sm text-[var(--rk-muted)] max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => { playTick(); onAction(); }}
          className="relative z-10 mt-1.5 rk-btn-primary h-10 px-5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
        >
          <span>{actionLabel}</span>
        </motion.button>
      )}
    </div>
  );
}

