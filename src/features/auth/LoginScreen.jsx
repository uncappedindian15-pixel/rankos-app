import { m } from 'framer-motion';
import { ShieldCheck, Target, Layers, Sparkles, AlertCircle, Sun, Moon } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem, EclipseHalo } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { playTick } from '../../shared/sound.js';

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.27a7.21 7.21 0 0 1 0-4.54V6.62H1.27a12 12 0 0 0 0 10.76l4-3.11z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.62l4 3.11C6.22 6.88 8.87 4.77 12 4.77z" />
    </svg>
  );
}

export function LoginScreen({
  theme,
  isDark: isDarkProp,
  onToggleTheme,
  onGoogleLogin,
  onGoogleSignIn,
  authLoading = false,
  signingIn = false,
  authError = '',
  onClearError,
  onOpenLegal,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const resolvedTheme = isDark ? 'dark' : 'light';
  const busy = Boolean(authLoading || signingIn);
  const triggerGoogle = onGoogleSignIn || onGoogleLogin;

  return (
    <div
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col justify-between p-4 sm:p-6 lg:p-8"
      data-theme={resolvedTheme}
    >
      {/* Top Minimal Brand Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <span
            className="w-9 h-9 rounded-[12px] flex items-center justify-center border"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, #171D2B 0%, #090C14 100%)'
                : 'linear-gradient(145deg, #142240 0%, #0B1221 100%)',
              borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(37,87,245,0.34)',
            }}
          >
            <UltraRankEmblem size={20} isDark={true} />
          </span>
          <div>
            <p className="font-display text-sm font-extrabold tracking-[0.14em] text-[var(--rk-ink)] leading-none">
              RANKVOLT
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mt-0.5">
              Officer CBT Command
            </p>
          </div>
        </div>

        {onToggleTheme && (
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleTheme(); }}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center"
          >
            {isDark ? <Sun size={15} className="text-[#E6BE73]" /> : <Moon size={15} className="text-[#2557F5]" />}
          </m.button>
        )}
      </header>

      {/* Main Split Editorial Stage */}
      <main className="max-w-5xl w-full mx-auto my-auto py-5 sm:py-8 relative z-10">
        <m.div
          variants={BENTO_CONTAINER}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center"
        >
          {/* Left: Atmospheric 3D Warrior Eclipse Stage */}
          <m.div variants={BENTO_ITEM} className="lg:col-span-6">
            <TiltSpotlightCard
              maxTilt={5}
              className="rounded-[28px] overflow-hidden border relative min-h-[214px] sm:min-h-[340px] lg:min-h-[430px] flex flex-col justify-between p-5 sm:p-7"
              style={{
                backgroundColor: '#070910',
                borderColor: isDark ? 'rgba(230,190,115,0.36)' : 'rgba(37,87,245,0.30)',
                boxShadow: 'var(--rk-elev-2)',
                color: '#FAF8F4',
              }}
            >
              <img
                src="/art/nova-warrior-stage.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(6,8,15,0.62) 0%, rgba(6,8,15,0.40) 45%, rgba(6,8,15,0.95) 100%)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.2em] border"
                  style={{
                    backgroundColor: 'rgba(230,190,115,0.14)',
                    borderColor: 'rgba(230,190,115,0.42)',
                    color: '#FAEAAC',
                  }}
                >
                  <Sparkles size={11} />
                  <span>Defence &amp; Aviation</span>
                </span>
                <span className="text-[11px] font-mono-num font-bold text-white/75">
                  5 Officer Exams
                </span>
              </div>

              <div className="relative z-10 space-y-3 mt-6">
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-[1.08] tracking-tight">
                  Train like the actual CBT screen.
                </h1>
                <p className="text-xs sm:text-sm text-[#C3CBE0] max-w-md leading-relaxed">
                  Exact official negative marking, 20-question Chapter Blocks, authentic PYQ vaults, bilingual notes, and live 1st-attempt rank analytics.
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {EXAMS.map((exam) => (
                    <span
                      key={exam.id}
                      className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide bg-white/10 border border-white/15 text-white/90"
                    >
                      {exam.name}
                    </span>
                  ))}
                </div>
              </div>
            </TiltSpotlightCard>
          </m.div>

          {/* Right: Crisp Google Sign-In Card */}
          <m.div variants={BENTO_ITEM} className="lg:col-span-6">
            <div className="rk-surface p-6 sm:p-8 rounded-[28px] space-y-5">
              <div className="flex items-center gap-3.5">
                <EclipseHalo size={58} isDark={isDark}>
                  <span
                    className="w-11 h-11 rounded-[14px] flex items-center justify-center"
                    style={{
                      background: isDark
                        ? 'linear-gradient(145deg, #171D2B 0%, #090C14 100%)'
                        : 'linear-gradient(145deg, #142240 0%, #0B1221 100%)',
                    }}
                  >
                    <UltraRankEmblem size={22} isDark={true} />
                  </span>
                </EclipseHalo>
                <div>
                  <p className="rk-kicker">Sign in to RankVolt</p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-0.5">
                    Your officer cockpit awaits
                  </h2>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-[16px] p-3.5 border flex items-start gap-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--rk-danger-soft)',
                    borderColor: 'var(--rk-danger-border)',
                    color: 'var(--rk-danger-ink)',
                  }}
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="font-bold leading-snug">{authError}</p>
                    {onClearError && (
                      <button
                        type="button"
                        onClick={onClearError}
                        className="underline font-extrabold text-[11px]"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              )}

              <m.button
                type="button"
                disabled={busy}
                whileHover={busy ? undefined : { scale: 1.01 }}
                whileTap={busy ? undefined : { scale: 0.97 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); triggerGoogle?.(); }}
                className="w-full min-h-[54px] px-5 rounded-full font-extrabold text-sm flex items-center justify-center gap-3 shadow-lg transition-all disabled:opacity-60"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)'
                    : 'linear-gradient(135deg, #0B1221 0%, #17274D 100%)',
                  color: isDark ? '#07090F' : '#FFFFFF',
                }}
              >
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                  <GoogleGlyph />
                </span>
                <span>{busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
              </m.button>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                {[
                  { icon: Target, label: 'Official Marking', sub: 'ATC · AFCAT · CDS' },
                  { icon: Layers, label: 'Mistake Vault', sub: 'Cloud synced' },
                  { icon: ShieldCheck, label: '1st-Attempt Rank', sub: 'Zero inflation' },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.label} className="rk-surface-sunken p-3 text-center space-y-1">
                      <Icon size={15} className="mx-auto text-[var(--rk-accent)]" />
                      <p className="text-[11px] font-extrabold text-[var(--rk-ink)] leading-tight">{f.label}</p>
                      <p className="text-[10px] text-[var(--rk-muted)] leading-tight">{f.sub}</p>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-center text-[var(--rk-muted)] leading-relaxed pt-1">
                By continuing you agree to our{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('terms')}
                  className="underline font-bold text-[var(--rk-ink)] hover:text-[var(--rk-accent)]"
                >
                  Terms
                </button>{' '}
                &amp;{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('privacy')}
                  className="underline font-bold text-[var(--rk-ink)] hover:text-[var(--rk-accent)]"
                >
                  Privacy Policy
                </button>
                .
              </p>
            </div>
          </m.div>
        </m.div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-[11px] text-[var(--rk-muted)] relative z-10">
        RankVolt · Defence &amp; Aviation CBT Platform · Built for Officer Aspirants
      </footer>
    </div>
  );
}
