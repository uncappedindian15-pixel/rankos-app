import { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { AlertCircle, Sun, Moon, Download, ArrowUpRight, ShieldCheck } from 'lucide-react';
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

const CAPABILITIES = [
  {
    index: '01',
    title: 'Real CBT exam interface',
    detail: 'Official marking schemes, section timers & full mock papers.',
  },
  {
    index: '02',
    title: 'Bilingual EN · हिंदी',
    detail: 'Chapter-wise mocks, PYQ archives, concise notes & flashcards.',
  },
  {
    index: '03',
    title: 'Mistake Vault',
    detail: 'Every wrong answer logged automatically for focused revision.',
  },
];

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

        if (!promptedRef.current && typeof googleIdApi.prompt === 'function') {
          promptedRef.current = true;
          try {
            googleIdApi.prompt();
          } catch {
            // FedCM/One Tap unavailable — button remains active.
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
  const accentGold = isDark ? '#EBCB8B' : '#9A6B14';

  return (
    <div
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col px-5 py-4 sm:px-8 sm:py-6 overflow-x-hidden relative"
      data-theme={resolvedTheme}
    >
      {/* Top Bar — Quiet Authority */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3">
          <span
            className="w-10 h-10 aspect-square rounded-[12px] flex items-center justify-center overflow-hidden shrink-0"
            style={{
              background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
              border: `1px solid ${isDark ? 'rgba(230,190,115,0.38)' : 'rgba(15,23,42,0.16)'}`,
            }}
          >
            <RankVoltLogo size={36} alt="RankVolt logo" />
          </span>
          <div className="leading-none">
            <p className="font-display text-[15px] font-extrabold tracking-[0.2em] text-[var(--rk-ink)]">
              RANKVOLT
            </p>
            <p className="text-[9px] font-mono-num font-bold uppercase tracking-[0.24em] text-[var(--rk-muted)] mt-1">
              Aviation &amp; Officer Prep
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onToggleTheme && (
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => { playTick(); onToggleTheme(); }}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-9 h-9 aspect-square rounded-full rk-btn-secondary flex items-center justify-center shrink-0"
            >
              {isDark ? <Sun size={15} className="text-[#E6BE73]" /> : <Moon size={15} className="text-[#2557F5]" />}
            </m.button>
          )}
        </div>
      </header>

      {/* Main Asymmetric Editorial Canvas */}
      <main className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-center py-8 lg:py-12 relative z-10">
        <m.div
          variants={BENTO_CONTAINER}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        >
          {/* Left Editorial Statement */}
          <div className="lg:col-span-7 space-y-6 lg:space-y-8">
            <m.div variants={BENTO_ITEM} className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-mono-num font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]" aria-label="Supported exams">
                <span
                  aria-hidden="true"
                  className="inline-block w-6 h-[1.5px] shrink-0"
                  style={{ backgroundColor: accentGold }}
                />
                {EXAMS.map((exam, idx) => (
                  <span key={exam.id} className="inline-flex items-center gap-2">
                    <span>{exam.short || exam.name}</span>
                    {idx < EXAMS.length - 1 ? <span aria-hidden="true" className="opacity-40">·</span> : null}
                  </span>
                ))}
              </div>

              <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[54px] font-extrabold text-[var(--rk-ink)] leading-[1.04] tracking-[-0.025em]">
                <span className="block">Built for officers.</span>
                <span className="block mt-1">
                  Trained on the{' '}
                  <span style={{ color: accentGold }}>real exam screen.</span>
                </span>
              </h1>

              <p className="text-[14.5px] sm:text-[16px] text-[var(--rk-muted)] leading-relaxed max-w-[46ch]">
                Calm, distraction-free CBT preparation for India&apos;s aviation and defence exams — timed mocks, bilingual notes, and a Mistake Vault in one place.
              </p>
            </m.div>

            {/* Desktop Specification Ledger (shown below Sign-In on mobile) */}
            <m.div
              variants={BENTO_ITEM}
              aria-label="Platform capabilities"
              className="hidden lg:block border-t border-[var(--rk-border)] max-w-lg"
            >
              {CAPABILITIES.map((item) => (
                <div
                  key={item.index}
                  className="flex items-baseline gap-4 py-3.5 border-b border-[var(--rk-border)]"
                >
                  <span
                    className="font-mono-num text-[11px] font-bold shrink-0"
                    style={{ color: accentGold }}
                  >
                    {item.index}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[var(--rk-ink)] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-[var(--rk-muted)] leading-snug mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </m.div>
          </div>

          {/* Right Focused Sign-In Card */}
          <m.div variants={BENTO_ITEM} className="lg:col-span-5 w-full max-w-[440px] lg:max-w-none mx-auto">
            <div className="rk-surface rounded-[24px] p-6 sm:p-7 space-y-5 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2px]"
                style={{ background: 'linear-gradient(90deg, transparent, #2557F5 35%, #E6BE73 70%, transparent)' }}
              />

              <div className="space-y-1.5">
                <h2 className="font-display text-[22px] font-extrabold text-[var(--rk-ink)] tracking-tight leading-tight">
                  Sign in to RankVolt
                </h2>
                <p className="text-[13px] text-[var(--rk-muted)] leading-relaxed">
                  Sign in with Google. Your attempts, streaks, and Mistake Vault sync automatically across devices.
                </p>
              </div>

              {displayedError && (
                <div
                  role="alert"
                  className="rounded-[14px] p-3.5 border flex items-start gap-2.5 text-xs"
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
                <div className="w-full space-y-2.5">
                  <m.button
                    type="button"
                    disabled={busy}
                    whileHover={busy ? undefined : { scale: 1.01 }}
                    whileTap={busy ? undefined : { scale: 0.98 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="w-full min-h-[52px] px-5 rounded-full font-extrabold text-[15px] flex items-center justify-center gap-3 border transition-all disabled:opacity-60"
                    style={{
                      backgroundColor: isDark ? '#F8FAFC' : '#0B1221',
                      borderColor: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(11,18,33,0.20)',
                      color: isDark ? '#0B1221' : '#FFFFFF',
                    }}
                  >
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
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

              {/* Honest Free-First & Pricing Summary */}
              <div className="pt-3 border-t border-[var(--rk-border)] space-y-2.5 text-xs">
                <div className="flex items-start gap-2 text-[var(--rk-ink-2)]">
                  <ShieldCheck size={15} className="shrink-0 mt-0.5 text-[var(--rk-success)]" aria-hidden="true" />
                  <p className="leading-snug">
                    <strong className="font-extrabold text-[var(--rk-ink)]">Start free:</strong> First 5 chapters, 1 full mock, 1 PYQ paper &amp; starter notes unlocked.
                  </p>
                </div>
                <p className="text-[11.5px] text-[var(--rk-muted)] leading-snug pl-[23px]">
                  Full Pass: <span className="font-mono-num font-bold text-[var(--rk-ink)]">₹99</span> (3 months) ·{' '}
                  <span className="font-mono-num font-bold text-[var(--rk-ink)]">₹249</span> (1 year) · One-time, 7-day refund.
                </p>
              </div>

              {!isInstalledPwa && onInstallApp && (
                <button
                  type="button"
                  onClick={() => { playTick(); onInstallApp(); }}
                  aria-label="Install RankVolt App on your phone home screen"
                  className="w-full min-h-[44px] px-4 rounded-full rk-btn-secondary font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Download size={14} className="shrink-0" aria-hidden="true" />
                  <span>Install RankVolt App</span>
                </button>
              )}

              <p className="text-[10.5px] text-center text-[var(--rk-muted)] leading-relaxed">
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
                .
              </p>
            </div>
          </m.div>

          {/* Mobile Specification Ledger (below Sign-In card for crisp above-the-fold) */}
          <m.div
            variants={BENTO_ITEM}
            aria-label="Platform capabilities"
            className="lg:hidden border-t border-[var(--rk-border)] max-w-[440px] mx-auto w-full"
          >
            {CAPABILITIES.map((item) => (
              <div
                key={item.index}
                className="flex items-baseline gap-3.5 py-3 border-b border-[var(--rk-border)]"
              >
                <span
                  className="font-mono-num text-[11px] font-bold shrink-0"
                  style={{ color: accentGold }}
                >
                  {item.index}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-extrabold text-[var(--rk-ink)] leading-snug">
                    {item.title}
                  </p>
                  <p className="text-[12px] text-[var(--rk-muted)] leading-snug mt-0.5">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </m.div>
        </m.div>
      </main>

      {/* Compliant Public Footer */}
      <footer className="max-w-5xl w-full mx-auto relative z-10 pt-4 pb-1 border-t border-[var(--rk-border)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] text-[var(--rk-muted)]">
          <RankVoltLogo size={14} className="rounded-[4px] shrink-0" alt="" />
          <span>RankVolt · AAI JE (ATC), AFCAT, ICG AC, CDS &amp; NDA</span>
        </div>
        <nav aria-label="RankVolt public pages" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-bold text-[var(--rk-muted)]">
          <a href="/pricing" className="hover:text-[var(--rk-ink)] transition-colors">Pricing</a>
          <a href="/about" className="hover:text-[var(--rk-ink)] transition-colors">About</a>
          <a href="/contact" className="hover:text-[var(--rk-ink)] transition-colors">Contact</a>
          <a href="/terms" className="hover:text-[var(--rk-ink)] transition-colors">Terms</a>
          <a href="/privacy" className="hover:text-[var(--rk-ink)] transition-colors">Privacy Policy</a>
          <a href="/refund" className="hover:text-[var(--rk-ink)] transition-colors">Refund Policy</a>
        </nav>
      </footer>
    </div>
  );
}
