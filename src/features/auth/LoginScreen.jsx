import { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ShieldCheck, Target, Layers, Sparkles, AlertCircle, Sun, Moon, Download } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, RankVoltLogo, EclipseHalo } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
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
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-x-hidden"
      data-theme={resolvedTheme}
    >
      {/* Top Minimal Brand Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center border overflow-hidden shrink-0"
            style={{
              background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
              borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(15,23,42,0.18)',
            }}
          >
            <RankVoltLogo size={36} alt="RankVolt logo" />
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
      <main className="max-w-5xl w-full mx-auto my-auto py-3 sm:py-8 relative z-10">
        <m.div
          variants={BENTO_CONTAINER}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-7 items-center"
        >
          {/* Left: Flagship Officer Command Stage */}
          <m.div variants={BENTO_ITEM} className="lg:col-span-6">
            <TiltSpotlightCard
              maxTilt={5}
              className="rounded-[26px] overflow-hidden border relative min-h-[192px] sm:min-h-[350px] lg:min-h-[440px] flex flex-col justify-between p-4 sm:p-7"
              style={{
                background: 'linear-gradient(145deg, #070C18 0%, #0E1C3D 55%, #070A14 100%)',
                borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(37,87,245,0.34)',
                boxShadow: 'var(--rk-elev-2)',
                color: '#FAF8F4',
              }}
            >
              <img
                src="/art/nova-warrior-stage.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(6,10,20,0.68) 0%, rgba(10,18,38,0.42) 42%, rgba(6,9,18,0.96) 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2px] pointer-events-none"
                style={{ background: 'linear-gradient(90deg, transparent, #3B7BFF, #E6BE73, transparent)' }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.18em] border"
                  style={{
                    backgroundColor: 'rgba(230,190,115,0.16)',
                    borderColor: 'rgba(230,190,115,0.48)',
                    color: '#FAEAAC',
                  }}
                >
                  <Sparkles size={11} />
                  <span>Officer Exam OS</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-num font-bold bg-white/10 border border-white/15 text-[#93C5FD]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  5 LIVE EXAMS
                </span>
              </div>

              <div className="relative z-10 space-y-3.5 mt-5 sm:mt-8">
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-[1.06] tracking-tight">
                  Train like the{' '}
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #FAEAAC 0%, #E6BE73 52%, #93C5FD 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    actual CBT screen.
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-[#C8D1E6] max-w-md leading-relaxed">
                  Exact official negative marking, 5-set Chapter Mastery Blocks, authentic PYQ vaults, bilingual notes &amp; live rank telemetry.
                </p>

                {/* Flagship Telemetry Pills */}
                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  {[
                    { k: '20 Q Mocks', v: 'Chapter-wise practice' },
                    { k: 'EN / हिंदी', v: 'Bilingual CBT' },
                    { k: 'Install Free', v: 'Full-screen app' },
                  ].map((mStat) => (
                    <div
                      key={mStat.k}
                      className="rounded-[14px] px-2.5 py-2 bg-white/[0.07] border border-white/12 backdrop-blur-sm"
                    >
                      <p className="font-mono-num text-xs sm:text-sm font-black text-[#FAEAAC] leading-none">
                        {mStat.k}
                      </p>
                      <p className="text-[9.5px] font-semibold text-[#C3CBE0] mt-1 leading-tight">
                        {mStat.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {EXAMS.map((exam) => (
                    <span
                      key={exam.id}
                      className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide bg-white/10 border border-white/16 text-white/95"
                    >
                      {exam.name}
                    </span>
                  ))}
                </div>
              </div>
            </TiltSpotlightCard>
          </m.div>

          {/* Right: Elevated Sign-In Vault Card */}
          <m.div variants={BENTO_ITEM} className="lg:col-span-6">
            <div className="rk-surface p-5 sm:p-8 rounded-[28px] space-y-5 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2px]"
                style={{ background: 'linear-gradient(90deg, transparent, var(--rk-accent), var(--rk-gold), transparent)' }}
              />
              <div className="flex items-center gap-3.5">
                <EclipseHalo size={58} isDark={isDark}>
                  <span
                    className="w-11 h-11 rounded-[12px] flex items-center justify-center overflow-hidden border"
                    style={{
                      background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
                      borderColor: 'rgba(230,190,115,0.42)',
                    }}
                  >
                    <RankVoltLogo size={44} alt="RankVolt logo" />
                  </span>
                </EclipseHalo>
                <div>
                  <p className="rk-kicker">Instant Officer Access</p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-0.5 leading-tight">
                    Sign in to RankVolt
                  </h2>
                </div>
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
                    whileHover={busy ? undefined : { scale: 1.015 }}
                    whileTap={busy ? undefined : { scale: 0.97 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="w-full min-h-[56px] px-5 rounded-full font-extrabold text-[15px] flex items-center justify-center gap-3 shadow-xl transition-all disabled:opacity-60"
                    style={{
                      background: isDark
                        ? 'linear-gradient(135deg, #F8E2A8 0%, #E6BE73 100%)'
                        : 'linear-gradient(135deg, #0D1424 0%, #16223C 68%, #0B1221 100%)',
                      color: isDark ? '#07090F' : '#FFFFFF',
                      boxShadow: isDark
                        ? '0 16px 34px -10px rgba(230,190,115,0.48)'
                        : '0 16px 34px -12px rgba(11,18,33,0.48)',
                    }}
                  >
                    <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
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

              {/* 3-step flow — students ko exactly pata chalta hai aage kya hoga */}
              <div className="grid grid-cols-3 gap-2" aria-label="How RankVolt works">
                {[
                  { step: '1', title: 'Google se login', sub: 'Sirf 30 seconds' },
                  { step: '2', title: 'Exam choose karo', sub: 'AAI · AFCAT · ICG…' },
                  { step: '3', title: 'FREE mock do', sub: 'Chapter-wise · 20 Qs' },
                ].map((s) => (
                  <div key={s.step} className="rounded-[14px] rk-surface-sunken px-2.5 py-2.5 text-center space-y-1">
                    <span className="mx-auto flex w-6 h-6 rounded-full rk-btn-primary items-center justify-center text-[11px] font-black">{s.step}</span>
                    <p className="text-xs font-extrabold text-[var(--rk-ink)] leading-tight">{s.title}</p>
                    <p className="text-[11px] text-[var(--rk-muted)] leading-tight">{s.sub}</p>
                  </div>
                ))}
              </div>

              {/* Install entry BEFORE login — link open karte hi app install ka option */}
              {!isInstalledPwa && onInstallApp && (
                <m.button
                  type="button"
                  whileTap={busy ? undefined : { scale: 0.98 }}
                  onClick={() => { playTick(); onInstallApp(); }}
                  aria-label="Install RankVolt App on your phone home screen"
                  className="w-full min-h-[52px] px-5 rounded-full rk-pill-gold font-extrabold text-sm flex items-center justify-center gap-2 border shadow-sm"
                >
                  <Download size={17} className="shrink-0" />
                  <span>Install RankVolt App — phone me add karo</span>
                </m.button>
              )}

              <div className="rounded-[16px] px-3.5 py-2.5 rk-surface-sunken flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--rk-ink-2)]">
                  Start Free · First 5 chapters, 1 Mock &amp; 1 PYQ unlocked
                </span>
                <span className="rk-pill-success px-2 py-0.5 rounded-full text-[9.5px] font-mono-num font-extrabold shrink-0">
                  ₹0 START
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {[
                  { icon: Target, label: 'Official Marking', sub: 'ATC · AFCAT · CDS' },
                  { icon: Layers, label: 'Mistake Vault', sub: 'Cloud synced' },
                  { icon: ShieldCheck, label: '1st-Attempt Rank', sub: 'Zero inflation' },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.label} className="rk-surface-sunken p-2.5 sm:p-3 text-center space-y-1">
                      <Icon size={15} className="mx-auto text-[var(--rk-accent)]" />
                      <p className="text-[11px] font-extrabold text-[var(--rk-ink)] leading-tight">{f.label}</p>
                      <p className="text-[10px] text-[var(--rk-muted)] leading-tight">{f.sub}</p>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-center text-[var(--rk-muted)] leading-relaxed pt-1">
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
                . Pass par 7-day money-back guarantee hai.
              </p>
            </div>
          </m.div>
        </m.div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-[11px] text-[var(--rk-muted)] relative z-10 flex items-center justify-center gap-2 flex-wrap">
        <RankVoltLogo size={16} className="rounded-[4px]" alt="" />
        <span>RankVolt · Bilingual CBT Mocks, PYQs &amp; Notes for AAI JE (ATC), AFCAT, ICG AC, UPSC CDS &amp; UPSC NDA</span>
      </footer>
    </div>
  );
}
