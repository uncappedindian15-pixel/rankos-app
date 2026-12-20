import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UltraRankEmblem, EclipseHalo } from './motion';

const BOOT_STEPS = [
  'Syncing mocks, PYQs & streak',
  'Calibrating Rank Summit telemetry',
  'Preparing your command cockpit'
];

// ================================================================
// ULTRA PRO MAX CINEMATIC BOOT SPLASH
// Replaces the plain white splash with NOVA Obsidian / Platinum Sapphire craft
// ================================================================
export function UltraBootSplash({ isDark = true }) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((i) => (i + 1) % BOOT_STEPS.length);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{
        backgroundColor: isDark ? '#040508' : '#F4F6FA',
        color: isDark ? '#F5F7FA' : '#0B1221'
      }}
    >
      {/* Subtle Architectural Dot Grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(230, 190, 115, 0.08) 1px, transparent 1px)'
            : 'radial-gradient(rgba(11, 18, 33, 0.065) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Ambient Studio Spotlight */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(520px 380px at 50% 44%, rgba(230, 190, 115, 0.14), rgba(59, 123, 255, 0.06) 50%, transparent 74%)'
            : 'radial-gradient(520px 380px at 50% 44%, rgba(37, 87, 245, 0.12), rgba(184, 136, 48, 0.06) 52%, transparent 74%)'
        }}
      />

      {/* Center Sculptural Emblem Stage */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-xs w-full"
      >
        {/* Rotating Eclipse Halo + Precision Crystal Emblem */}
        <EclipseHalo size={108} isDark={isDark}>
          <motion.div
            initial={{ scale: 0.98 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-[82px] h-[82px] rounded-[26px] flex items-center justify-center border"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, #161A25 0%, #07090F 100%)'
                : 'linear-gradient(145deg, #13203B 0%, #0B1221 100%)',
              borderColor: isDark ? 'rgba(230,190,115,0.48)' : 'rgba(37,87,245,0.42)',
              boxShadow: isDark
                ? '0 20px 44px -12px rgba(0,0,0,0.9), inset 0 1px 0 rgba(250,234,172,0.3)'
                : '0 20px 44px -14px rgba(11,18,33,0.45), inset 0 1px 0 rgba(255,255,255,0.22)'
            }}
          >
            <UltraRankEmblem size={44} isDark={true} />
          </motion.div>
        </EclipseHalo>

        {/* Brand Wordmark + System Edition Tag */}
        <div className="mt-7 space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <span
              className="font-display text-2xl font-extrabold tracking-[0.14em]"
              style={{ color: isDark ? '#FAF8F4' : '#0B1221' }}
            >
              RANKOS
            </span>
            <span
              className="px-2 py-0.5 rounded-md font-mono-num text-[9px] font-extrabold uppercase tracking-[0.18em] border"
              style={
                isDark
                  ? {
                      backgroundColor: 'rgba(230,190,115,0.14)',
                      borderColor: 'rgba(230,190,115,0.38)',
                      color: '#FAEAAC'
                    }
                  : {
                      backgroundColor: 'rgba(37,87,245,0.10)',
                      borderColor: 'rgba(37,87,245,0.28)',
                      color: '#1B42C4'
                    }
              }
            >
              {isDark ? 'NOVA' : 'PLATINUM'}
            </span>
          </div>

          {/* Animated Step Caption */}
          <div className="h-5 overflow-hidden relative">
            <AnimatePresence mode="wait">
              <motion.p
                key={stepIdx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="text-xs font-semibold tracking-wide"
                style={{ color: isDark ? '#9BA3B5' : '#5A657A' }}
              >
                {BOOT_STEPS[stepIdx]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Optical Conduit Shimmer Progress Bar */}
        <div
          className="mt-6 w-48 h-[3px] rounded-full overflow-hidden relative"
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,18,33,0.10)'
          }}
        >
          <motion.div
            aria-hidden="true"
            initial={{ x: '-100%' }}
            animate={{ x: '140%' }}
            transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
            className="absolute top-0 bottom-0 w-1/2 rounded-full"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, transparent, #E6BE73, #FFF2C6, transparent)'
                : 'linear-gradient(90deg, transparent, #0B1221, #2557F5, transparent)'
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}
