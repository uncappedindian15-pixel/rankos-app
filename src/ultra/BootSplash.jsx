import { useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { RankVoltLogo } from './motion.jsx';

const BOOT_STEPS = [
  'Calibrating CBT exam engine',
  'Syncing your officer telemetry',
  'Entering command cockpit'
];

// ================================================================
// FLAGSHIP CINEMATIC BOOT SPLASH (Seamless handoff from index.html)
// ================================================================
export function UltraBootSplash({ isDark = false }) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((i) => (i + 1) % BOOT_STEPS.length);
    }, 1350);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-between p-6 relative overflow-hidden select-none"
      style={{
        backgroundColor: isDark ? '#05070E' : '#F4F6FA',
        color: isDark ? '#FAF8F4' : '#0B1221',
      }}
    >
      {/* Subtle Architectural Micro-Grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(230, 190, 115, 0.085) 1px, transparent 1px)'
            : 'radial-gradient(rgba(11, 18, 33, 0.06) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Atmospheric Spotlight Halo */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(540px 400px at 50% 44%, rgba(230, 190, 115, 0.16), rgba(37, 87, 245, 0.08) 54%, transparent 78%)'
            : 'radial-gradient(540px 400px at 50% 44%, rgba(37, 87, 245, 0.11), rgba(230, 190, 115, 0.09) 54%, transparent 78%)',
        }}
      />

      {/* Top Subtle Status Pill */}
      <div className="relative z-10 pt-3">
        <span
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[9.5px] font-mono-num font-extrabold uppercase tracking-[0.2em] border"
          style={
            isDark
              ? {
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  borderColor: 'rgba(230,190,115,0.24)',
                  color: '#D5DDF0',
                }
              : {
                  backgroundColor: 'rgba(11,18,33,0.04)',
                  borderColor: 'rgba(11,18,33,0.12)',
                  color: '#3D4B63',
                }
          }
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Officer Exam OS</span>
        </span>
      </div>

      {/* Center Sculptural Emblem & Concentric Radar Orbits */}
      <m.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-xs w-full"
      >
        <div className="relative w-[164px] h-[164px] flex items-center justify-center">
          {/* Outer Slow Dashed Radar Orbit */}
          <m.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border border-dashed"
            style={{
              borderColor: isDark ? 'rgba(230,190,115,0.26)' : 'rgba(11,18,33,0.16)',
            }}
          />

          {/* Middle Crisp Rotating Accent Arc */}
          <m.span
            aria-hidden="true"
            animate={{ rotate: -360 }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-[18px] rounded-full border-[1.5px] border-transparent"
            style={{
              borderTopColor: isDark ? '#E6BE73' : '#0B1221',
              borderRightColor: isDark ? 'rgba(96,165,250,0.65)' : '#E6BE73',
            }}
          />

          {/* Core Sculpted 3D Bevelled Crest */}
          <m.div
            animate={{ scale: [1, 1.045, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-[84px] h-[84px] rounded-[22px] flex items-center justify-center border relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
              borderColor: 'rgba(230,190,115,0.52)',
              boxShadow: isDark
                ? '0 22px 48px -12px rgba(0,0,0,0.9), inset 0 1px 0 rgba(250,234,172,0.35)'
                : '0 20px 44px -14px rgba(11,18,33,0.45), inset 0 1px 0 rgba(255,255,255,0.22)',
            }}
          >
            <RankVoltLogo size={82} className="rounded-[20px]" alt="RankVolt logo" />
          </m.div>
        </div>

        {/* Crisp Typographic Brand Lockup */}
        <div className="mt-6 space-y-2">
          <h1
            className="font-display text-[26px] font-extrabold tracking-[0.22em] leading-none"
            style={{ color: isDark ? '#FAF8F4' : '#0B1221' }}
          >
            RANKVOLT
          </h1>
          <p
            className="text-[10px] font-mono-num font-bold uppercase tracking-[0.24em]"
            style={{ color: isDark ? '#E6BE73' : '#53627C' }}
          >
            Defence &amp; Aviation Command
          </p>

          {/* Animated Telemetry Status Line */}
          <div className="h-5 overflow-hidden relative pt-1">
            <AnimatePresence mode="wait">
              <m.p
                key={stepIdx}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -7 }}
                transition={{ duration: 0.24 }}
                className="text-xs font-semibold tracking-wide"
                style={{ color: isDark ? '#9BA5BA' : '#5A677D' }}
              >
                {BOOT_STEPS[stepIdx]}
              </m.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Optical Conduit Shimmer Progress Bar */}
        <div
          className="mt-5 w-48 h-[2.5px] rounded-full overflow-hidden relative"
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(11,18,33,0.10)',
          }}
        >
          <m.div
            aria-hidden="true"
            animate={{ x: ['-110%', '240%'] }}
            transition={{ duration: 1.35, repeat: Infinity, ease: [0.4, 0, 0.2, 1] }}
            className="absolute top-0 bottom-0 w-1/2 rounded-full"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, transparent, #E6BE73, #FFF2C6, transparent)'
                : 'linear-gradient(90deg, transparent, #0B1221, #E6BE73, transparent)',
            }}
          />
        </div>
      </m.div>

      {/* Bottom Exam Pathway Footer */}
      <p
        className="relative z-10 pb-2 text-[9.5px] font-mono-num font-bold uppercase tracking-[0.18em] text-center"
        style={{ color: isDark ? 'rgba(184,194,216,0.52)' : 'rgba(11,18,33,0.45)' }}
      >
        AAI JE ATC · AFCAT · ICG AC · UPSC CDS · UPSC NDA
      </p>
    </div>
  );
}
