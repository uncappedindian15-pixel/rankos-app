import { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ShieldCheck, Target, Layers, Sparkles, AlertCircle, Sun, Moon, Download } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, RankVoltLogo } from '../../ultra/motion.jsx';
import { playTick } from '../../shared/sound.js';
import {
  computeGisButtonWidth,
  generateGoogleNoncePair,
  getConfiguredGoogleClientId,
  loadGoogleGsiScript,
} from './googleGis.js';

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
  onGoogleIdToken,
  googleClientId,
  authLoading = false,
  signingIn = false,
  authError = '',
  onClearError,
  onOpenLegal,
  canInstall = false,
  isInstalledPwa = false,
  onInstallApp,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const resolvedTheme = isDark ? 'dark' : 'light';
  const busy = Boolean(authLoading || signingIn);
  const triggerGoogleRedirect = onGoogleSignIn || onGoogleLogin;

  const resolvedClientId = String(googleClientId ?? getConfiguredGoogleClientId()).trim();
  const gisEnabled = Boolean(resolvedClientId && typeof onGoogleIdToken === 'function');

  const [gisStatus, setGisStatus] = useState(gisEnabled ? 'loading' : 'disabled');
  const [localError, setLocalError] = useState('');
  const [nonceEpoch, setNonceEpoch] = useState(0);

  const gisButtonHostRef = useRef(null);
  const nonceRef = useRef(null);
  const promptedRef = useRef(false);
  const onGoogleIdTokenRef = useRef(onGoogleIdToken);
  onGoogleIdTokenRef.current = onGoogleIdToken;

  useEffect(() => {
    if (!gisEnabled) {
      setGisStatus('disabled');
      return undefined;
    }

    let cancelled = false;
    let resizeTimer = null;
    let activeGoogleIdApi = null;

    const renderOfficialButton = (googleIdApi) => {
      const host = gisButtonHostRef.current;
      if (!host || !googleIdApi?.renderButton) return;
      const measuredWidth = host.parentElement?.clientWidth || host.clientWidth || 280;
      const width = computeGisButtonWidth(measuredWidth);
      host.innerHTML = '';
      googleIdApi.renderButton(host, {
        type: 'standard',
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'left',
        width,
      });
    };

    const initializeGis = async () => {
      try {
        const googleIdApi = await loadGoogleGsiScript();
        if (cancelled) return;

        const noncePair = await generateGoogleNoncePair();
        if (cancelled) return;

        activeGoogleIdApi = googleIdApi;
        nonceRef.current = noncePair;

        googleIdApi.initialize({
          client_id: resolvedClientId,
          nonce: noncePair.hashedNonce,
          use_fedcm_for_prompt: true,
          ux_mode: 'popup',
          callback: async (response) => {
            const activeRawNonce = nonceRef.current?.rawNonce || '';
            // Consume nonce immediately so the same pair can never be replayed.
            nonceRef.current = null;

            const credential = String(response?.credential || '').trim();
            if (!credential || !activeRawNonce) {
              setLocalError('Google did not return a sign-in token. Please try again.');
              setNonceEpoch((prev) => prev + 1);
              return;
            }

            setLocalError('');
            try {
              const ok = await onGoogleIdTokenRef.current(credential, activeRawNonce);
              if (!ok && !cancelled) {
                setNonceEpoch((prev) => prev + 1);
              }
            } catch {
              if (!cancelled) {
                setNonceEpoch((prev) => prev + 1);
              }
            }
          },
        });

        renderOfficialButton(googleIdApi);
        if (!cancelled) setGisStatus('ready');

        // Offer One Tap / FedCM once on initial mount without throwing if blocked.
        if (!promptedRef.current && typeof googleIdApi.prompt === 'function') {
          promptedRef.current = true;
          try {
            googleIdApi.prompt();
          } catch {
            // FedCM/One Tap unavailable or blocked — official GIS button remains active.
          }
        }
      } catch {
        if (!cancelled) {
          nonceRef.current = null;
          setGisStatus('unavailable');
        }
      }
    };

    void initializeGis();

    const handleResize = () => {
      if (!activeGoogleIdApi) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!cancelled && activeGoogleIdApi) {
          try {
            renderOfficialButton(activeGoogleIdApi);
          } catch {
            // Ignore transient resize errors.
          }
        }
      }, 150);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, [gisEnabled, resolvedClientId, isDark, nonceEpoch]);

  useEffect(() => {
    return () => {
      try {
        window.google?.accounts?.id?.cancel?.();
      } catch {
        // Ignore cleanup errors if GIS never initialized.
      }
    };
  }, []);

  const displayedError = authError || localError;
  const showGisFlow = gisEnabled && (gisStatus === 'loading' || gisStatus === 'ready');

  return (
    <div
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col p-4 sm:p-6 overflow-x-hidden relative"
      data-theme={resolvedTheme}
    >
      {/* Flat brand canvas. The previous dot-grid + corner glows rendered as
          visual noise behind every element (owner screenshots) — removed.
          Brand identity now comes from the logo tile, headline and the
          sapphire-to-gold hairline on the sign-in card only. */}

      {/* Brand bar */}
      <header className="max-w-[460px] w-full mx-auto flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <span
            className="w-11 h-11 aspect-square rounded-[14px] flex items-center justify-center overflow-hidden shrink-0"
            style={{
              background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
              border: `1px solid ${isDark ? 'rgba(230,190,115,0.42)' : 'rgba(15,23,42,0.20)'}`,
            }}
          >
            <RankVoltLogo size={40} alt="RankVolt logo" />
          </span>
          <div>
            <p className="font-display text-[15px] font-extrabold tracking-[0.18em] text-[var(--rk-ink)] leading-none">
              RANKVOLT
            </p>
            <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[var(--rk-muted)] mt-1">
              Officer Exam Prep
            </p>
          </div>
        </div>

        {onToggleTheme && (
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleTheme(); }}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-10 h-10 aspect-square rounded-full rk-btn-secondary flex items-center justify-center shrink-0"
          >
            {isDark ? <Sun size={16} className="text-[#E6BE73]" /> : <Moon size={16} className="text-[#2557F5]" />}
          </m.button>
        )}
      </header>

      {/* First screen: one clean column — brand headline, then the sign-in
          card directly. The Google button sits in the first screenful on a
          phone instead of below a tall hero image and rows of boxes. */}
      <main className="max-w-[460px] w-full mx-auto flex-1 flex flex-col justify-center py-6 relative z-10">
        <m.div variants={BENTO_CONTAINER} initial="hidden" animate="show" className="space-y-5">
          <m.div variants={BENTO_ITEM} className="text-center space-y-3">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.16em]"
              style={{
                backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : 'rgba(184,136,48,0.12)',
                border: `1px solid ${isDark ? 'rgba(230,190,115,0.42)' : 'rgba(184,136,48,0.36)'}`,
                color: isDark ? '#FAEAAC' : 'var(--rk-gold-ink)',
              }}
            >
              <Sparkles size={12} aria-hidden="true" />
              <span>Chapter-Wise Mocks · PYQs · Notes</span>
            </span>
            <h1 className="font-display text-[32px] sm:text-[38px] font-extrabold text-[var(--rk-ink)] leading-[1.1] tracking-tight">
              <span className="block">Train on the</span>
              <span
                className="block"
                style={{ color: isDark ? '#EBCB8B' : '#9A6B14' }}
              >
                real exam screen.
              </span>
            </h1>
            <p className="text-[13px] text-[var(--rk-muted)] leading-relaxed max-w-[340px] mx-auto">
              Timed mocks with official marking, bilingual notes and a Mistake
              Vault — built for defence and aviation aspirants.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Supported exams">
              {EXAMS.map((exam) => (
                <span
                  key={exam.id}
                  className="px-2.5 py-1 rounded-full border border-[var(--rk-border)] bg-[var(--rk-surface-1)] text-[11px] font-extrabold text-[var(--rk-ink-2)] shadow-sm"
                >
                  {exam.short || exam.name}
                </span>
              ))}
            </div>
          </m.div>

          <m.div variants={BENTO_ITEM}>
            <div className="rk-surface rounded-[28px] p-5 sm:p-6 space-y-4 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[3px]"
                style={{ background: 'linear-gradient(90deg, transparent, #2557F5, #E6BE73, transparent)' }}
              />
              <div className="space-y-1">
                <h2 className="font-display text-xl font-extrabold text-[var(--rk-ink)] leading-tight">
                  Sign in to RankVolt
                </h2>
                <p className="text-xs text-[var(--rk-muted)] leading-relaxed">
                  Continue with Google — it takes 30 seconds and your progress
                  syncs across devices.
                </p>
              </div>

              {displayedError && (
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
                    <p className="font-bold leading-snug">{displayedError}</p>
                    {(onClearError || localError) && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError('');
                          onClearError?.();
                        }}
                        className="underline font-extrabold text-[11px]"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showGisFlow ? (
                <div className="w-full flex flex-col items-center space-y-3">
                  <div
                    className="relative w-full max-w-[360px] min-h-[44px] flex items-center justify-center overflow-hidden rounded-full"
                    aria-busy={busy || gisStatus === 'loading'}
                  >
                    <div
                      ref={gisButtonHostRef}
                      data-testid="google-gis-button-host"
                      className="w-full flex items-center justify-center"
                      style={{
                        opacity: busy ? 0.55 : 1,
                        pointerEvents: busy ? 'none' : 'auto',
                      }}
                    />
                    {gisStatus === 'loading' && (
                      <div
                        className="absolute inset-0 flex items-center justify-center gap-2.5 rounded-full text-[13px] font-bold border"
                        style={{
                          background: isDark ? '#151B2B' : '#FFFFFF',
                          borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)',
                          color: 'var(--rk-ink)',
                        }}
                      >
                        <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        <span>Loading Google Sign-In…</span>
                      </div>
                    )}
                  </div>

                  {busy && (
                    <p className="text-[11.5px] font-bold text-[var(--rk-muted)] text-center">
                      Signing you in securely…
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="text-[11.5px] font-semibold underline underline-offset-4 text-[var(--rk-muted)] hover:text-[var(--rk-ink)] bg-transparent border-0 cursor-pointer transition-colors disabled:opacity-50 text-center"
                  >
                    Trouble signing in? Continue via browser redirect
                  </button>
                </div>
              ) : (
                <div className="w-full space-y-2">
                  <m.button
                    type="button"
                    disabled={busy}
                    whileHover={busy ? undefined : { scale: 1.01 }}
                    whileTap={busy ? undefined : { scale: 0.97 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="w-full min-h-[52px] px-5 rounded-full font-extrabold text-[15px] flex items-center justify-center gap-3 border shadow-sm transition-all disabled:opacity-60"
                    style={{
                      backgroundColor: isDark ? '#F8FAFC' : '#0B1221',
                      borderColor: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(11,18,33,0.20)',
                      color: isDark ? '#0B1221' : '#FFFFFF',
                    }}
                  >
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                      <GoogleGlyph />
                    </span>
                    <span>{busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
                  </m.button>
                  {gisEnabled && gisStatus === 'unavailable' && (
                    <p className="text-[11px] text-center text-[var(--rk-muted)]">
                      Using secure browser redirect for this device.
                    </p>
                  )}
                </div>
              )}

              <div
                className="rounded-[18px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs border"
                style={{
                  backgroundColor: 'var(--rk-success-soft)',
                  borderColor: 'var(--rk-success-border)',
                  color: 'var(--rk-success-ink)',
                }}
              >
                <span className="font-bold min-w-0">
                  Start free — first 5 chapters, 1 mock &amp; 1 PYQ unlocked
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[9.5px] font-mono-num font-extrabold shrink-0 text-white"
                  style={{ backgroundColor: 'var(--rk-success)' }}
                >
                  ₹0 START
                </span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[var(--rk-border)]" aria-label="How RankVolt works">
                {[
                  { step: '1', title: 'Sign in', sub: '30 seconds' },
                  { step: '2', title: 'Choose exam', sub: '5 exams' },
                  { step: '3', title: 'FREE mock', sub: '20 questions' },
                ].map((s) => (
                  <div key={s.step} className="px-2 py-1 text-center space-y-1.5">
                    <span
                      className="mx-auto flex w-6 h-6 rounded-full items-center justify-center text-[11px] font-black"
                      style={{ backgroundColor: '#E6BE73', color: '#171106' }}
                    >
                      {s.step}
                    </span>
                    <p className="text-xs font-extrabold text-[var(--rk-ink)] leading-tight">{s.title}</p>
                    <p className="text-[10.5px] text-[var(--rk-muted)] leading-tight">{s.sub}</p>
                  </div>
                ))}
              </div>

              {!isInstalledPwa && onInstallApp && (
                <m.button
                  type="button"
                  whileTap={busy ? undefined : { scale: 0.98 }}
                  onClick={() => { playTick(); onInstallApp(); }}
                  aria-label="Install RankVolt App on your phone home screen"
                  className="w-full min-h-[48px] px-5 rounded-full rk-pill-gold font-extrabold text-sm flex items-center justify-center gap-2 border shadow-sm"
                >
                  <Download size={16} className="shrink-0" />
                  <span>Install RankVolt App on your phone</span>
                </m.button>
              )}
            </div>
          </m.div>

          <m.div variants={BENTO_ITEM} className="space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-bold text-[var(--rk-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Target size={14} className="text-[#2557F5]" aria-hidden="true" />
                Official marking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers size={14} className="text-[#B88830]" aria-hidden="true" />
                EN · हिंदी notes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#0C9468]" aria-hidden="true" />
                Mistake Vault
              </span>
            </div>
            <p className="text-[11px] text-center text-[var(--rk-muted)] leading-relaxed px-2">
              By continuing you agree to our{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('terms')}
                className="underline font-bold text-[var(--rk-ink)] hover:text-[var(--rk-accent)]"
              >
                Terms
              </button>
              {', '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="underline font-bold text-[var(--rk-ink)] hover:text-[var(--rk-accent)]"
              >
                Privacy Policy
              </button>
              {' '}&amp;{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('refund')}
                className="underline font-bold text-[var(--rk-ink)] hover:text-[var(--rk-accent)]"
              >
                Refund Policy
              </button>
              . RankVolt Pass comes with a 7-day money-back guarantee.
            </p>
          </m.div>
        </m.div>
      </main>

      <footer className="max-w-[460px] w-full mx-auto text-center relative z-10 pb-1 space-y-2.5">
        <nav aria-label="RankVolt public pages" className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[11px] font-bold text-[var(--rk-muted)]">
          <a href="/pricing" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">Pricing</a>
          <a href="/about" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">About</a>
          <a href="/contact" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">Contact</a>
          <a href="/terms" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">Terms</a>
          <a href="/privacy" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">Privacy Policy</a>
          <a href="/refund" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">Refund Policy</a>
        </nav>
        <div className="flex items-center justify-center gap-2 flex-wrap text-[10.5px] text-[var(--rk-muted)]">
          <RankVoltLogo size={14} className="rounded-[4px] shrink-0" alt="" />
          <span>RankVolt · Mocks, PYQs &amp; bilingual notes for AAI JE (ATC), AFCAT, ICG AC, CDS &amp; NDA</span>
        </div>
      </footer>
    </div>
  );
}
