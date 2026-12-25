import { useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { AlertCircle, Sun, Moon, Download, Check, X } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { ULTRA_SPRINGS, RankVoltLogo } from '../../ultra/motion.jsx';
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

const SAMPLE_PREVIEW = {
  markLabel: {
    'aai-je-atc': '+1 / 0',
    afcat: '+3 / −1',
    'icg-ac': '+4 / −1',
    cds: '+1 / −0.33',
    nda: '+2.5 / −0.83',
  },
  question: {
    en: 'The SI unit of electric flux is:',
    hi: 'विद्युत फ्लक्स की SI इकाई है:',
  },
  options: [
    { id: 'A', en: 'N·m²/C', hi: 'N·m²/C' },
    { id: 'B', en: 'V/m', hi: 'V/m' },
    { id: 'C', en: 'N/C', hi: 'N/C' },
    { id: 'D', en: 'J/m', hi: 'J/m' },
  ],
  correctId: 'A',
};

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

  // Real interactive preview state — zero fake data
  const [activeExamId, setActiveExamId] = useState(EXAMS[0]?.id || 'aai-je-atc');
  const [previewLang, setPreviewLang] = useState('en');
  const [pickedOption, setPickedOption] = useState(null);

  const activeExam = EXAMS.find((e) => e.id === activeExamId) || EXAMS[0];
  const markingBadge = SAMPLE_PREVIEW.markLabel[activeExamId] || '+1 / 0';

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
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col px-5 py-4 sm:px-8 sm:py-6 overflow-x-hidden"
      data-theme={resolvedTheme}
    >
      {/* Minimal Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            className="w-9 h-9 aspect-square rounded-[10px] flex items-center justify-center overflow-hidden shrink-0"
            style={{
              backgroundColor: '#07090F',
              border: `1px solid ${isDark ? 'rgba(235,203,139,0.35)' : 'rgba(15,23,42,0.14)'}`,
            }}
          >
            <RankVoltLogo size={32} alt="RankVolt logo" />
          </span>
          <span className="font-display text-[15px] font-extrabold tracking-[0.18em] text-[var(--rk-ink)]">
            RANKVOLT
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleTheme && (
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => { playTick(); onToggleTheme(); }}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-9 h-9 aspect-square rounded-full rk-btn-secondary flex items-center justify-center shrink-0"
            >
              {isDark ? <Sun size={15} className="text-[#EBCB8B]" /> : <Moon size={15} className="text-[#0B1221]" />}
            </m.button>
          )}
        </div>
      </header>

      {/* Product-First Hero */}
      <main className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-center py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Stark Headline + Direct Sign-In */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4">
              <h1 className="font-display text-[38px] sm:text-[50px] font-extrabold text-[var(--rk-ink)] leading-[1.03] tracking-[-0.03em]">
                <span className="block">Built for officers.</span>
                <span className="block mt-1">
                  Trained on the{' '}
                  <span style={{ color: accentGold }}>real exam screen.</span>
                </span>
              </h1>
              <p className="text-[15px] text-[var(--rk-muted)] leading-relaxed max-w-[42ch]">
                Bilingual CBT mocks, previous-year papers, and an automatic Mistake Vault for India&apos;s defence and aviation exams.
              </p>
            </div>

            {/* Direct Sign-In Action — no nested box */}
            <div className="space-y-3 max-w-[380px]">
              <p className="text-[11px] font-mono-num font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
                Sign in to RankVolt
              </p>

              {displayedError && (
                <div
                  role="alert"
                  className="rounded-[12px] p-3 border flex items-start gap-2 text-xs"
                  style={{
                    backgroundColor: 'var(--rk-danger-soft)',
                    borderColor: 'var(--rk-danger-border)',
                    color: 'var(--rk-danger-ink)',
                  }}
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 space-y-1">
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
                <div className="space-y-2.5">
                  <div
                    className="relative w-full max-w-[360px] min-h-[44px] flex items-center justify-center overflow-hidden rounded-full"
                    aria-busy={busy || gisStatus === 'loading'}
                  >
                    <div
                      ref={gisButtonHostRef}
                      data-testid="google-gis-button-host"
                      className="w-full flex items-center justify-start"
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
                    <p className="text-[11.5px] font-bold text-[var(--rk-muted)]">
                      Signing you in securely…
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="text-[11.5px] font-semibold underline underline-offset-4 text-[var(--rk-muted)] hover:text-[var(--rk-ink)] bg-transparent border-0 cursor-pointer disabled:opacity-50"
                  >
                    Trouble signing in? Continue via browser redirect
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <m.button
                    type="button"
                    disabled={busy}
                    whileTap={busy ? undefined : { scale: 0.985 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                    className="w-full min-h-[52px] px-5 rounded-full font-extrabold text-[15px] flex items-center justify-center gap-3 border transition-opacity disabled:opacity-60"
                    style={{
                      backgroundColor: isDark ? '#F8FAFC' : '#0B1221',
                      borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(11,18,33,0.18)',
                      color: isDark ? '#0B1221' : '#FFFFFF',
                    }}
                  >
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                      <GoogleGlyph />
                    </span>
                    <span>{busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
                  </m.button>
                  {gisEnabled && gisStatus === 'unavailable' && (
                    <p className="text-[11px] text-[var(--rk-muted)]">
                      Using secure browser redirect for this device.
                    </p>
                  )}
                </div>
              )}

              {!isInstalledPwa && onInstallApp && (
                <button
                  type="button"
                  onClick={() => { playTick(); onInstallApp(); }}
                  aria-label="Install RankVolt App on your phone home screen"
                  className="w-full min-h-[44px] px-4 rounded-full rk-btn-secondary font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Install RankVolt App</span>
                </button>
              )}

              <p className="text-[12px] text-[var(--rk-muted)] leading-relaxed pt-1">
                Free first 5 chapters, 1 full mock &amp; 1 PYQ. Full Pass{' '}
                <strong className="font-mono-num text-[var(--rk-ink)]">₹99</strong>/3M or{' '}
                <strong className="font-mono-num text-[var(--rk-ink)]">₹249</strong>/1Y · One-time · 7-day refund.
              </p>

              <p className="text-[10.5px] text-[var(--rk-muted)] leading-relaxed">
                By continuing you agree to{' '}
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
          </div>

          {/* Right: Live Interactive CBT Terminal Preview */}
          <div className="lg:col-span-6 w-full">
            <div
              className="rounded-[20px] border overflow-hidden"
              style={{
                backgroundColor: isDark ? '#0B1221' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)',
              }}
            >
              {/* Exam Switcher Bar */}
              <div
                aria-label="Supported exams"
                className="flex items-center gap-1 px-3 py-2.5 border-b overflow-x-auto"
                style={{
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
                }}
              >
                {EXAMS.map((exam) => {
                  const active = exam.id === activeExamId;
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => {
                        playTick();
                        setActiveExamId(exam.id);
                        setPickedOption(null);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono-num font-bold whitespace-nowrap transition-colors shrink-0"
                      style={{
                        backgroundColor: active
                          ? (isDark ? '#EBCB8B' : '#0B1221')
                          : 'transparent',
                        color: active
                          ? (isDark ? '#0B1221' : '#FFFFFF')
                          : 'var(--rk-muted)',
                      }}
                    >
                      {exam.short || exam.name}
                    </button>
                  );
                })}
              </div>

              {/* Sample CBT Question Header */}
              <div
                className="px-5 py-3 flex items-center justify-between gap-2 border-b text-[11px] font-mono-num"
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)' }}
              >
                <span className="font-bold text-[var(--rk-ink)] truncate">
                  {activeExam?.short || activeExam?.name} · SAMPLE Q1
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="px-2 py-0.5 rounded font-bold"
                    style={{
                      backgroundColor: isDark ? 'rgba(235,203,139,0.14)' : 'rgba(154,107,20,0.1)',
                      color: accentGold,
                    }}
                  >
                    {markingBadge}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setPreviewLang((l) => (l === 'en' ? 'hi' : 'en'));
                    }}
                    className="px-2 py-0.5 rounded border font-bold text-[var(--rk-ink)] hover:opacity-80"
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)' }}
                  >
                    {previewLang === 'en' ? 'EN / हिंदी' : 'हिंदी / EN'}
                  </button>
                </div>
              </div>

              {/* Question Body */}
              <div className="p-5 space-y-4">
                <p className="text-[15.5px] font-bold text-[var(--rk-ink)] leading-snug">
                  {SAMPLE_PREVIEW.question[previewLang]}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SAMPLE_PREVIEW.options.map((opt) => {
                    const isPicked = pickedOption === opt.id;
                    const isCorrect = opt.id === SAMPLE_PREVIEW.correctId;
                    const showResult = pickedOption !== null;
                    let borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)';
                    let bgColor = 'transparent';
                    if (showResult && isCorrect) {
                      borderColor = '#10B981';
                      bgColor = isDark ? 'rgba(16,185,129,0.14)' : 'rgba(16,185,129,0.1)';
                    } else if (showResult && isPicked && !isCorrect) {
                      borderColor = '#EF4444';
                      bgColor = isDark ? 'rgba(239,68,68,0.14)' : 'rgba(239,68,68,0.08)';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          playTick();
                          setPickedOption(opt.id);
                        }}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[12px] border text-left text-[13.5px] font-semibold text-[var(--rk-ink)] transition-colors"
                        style={{ borderColor, backgroundColor: bgColor }}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <span className="font-mono-num text-[11px] font-bold opacity-60">{opt.id}</span>
                          <span>{opt[previewLang]}</span>
                        </span>
                        {showResult && isCorrect ? <Check size={14} className="text-emerald-500 shrink-0" /> : null}
                        {showResult && isPicked && !isCorrect ? <X size={14} className="text-rose-500 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] font-mono-num text-[var(--rk-muted)]">
                  {pickedOption === null
                    ? 'Tap an option to try the marking scheme.'
                    : pickedOption === SAMPLE_PREVIEW.correctId
                      ? 'Correct — saved to your progress.'
                      : 'Wrong — real exams log this straight to your Mistake Vault.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compliant Public Footer */}
      <footer className="max-w-5xl w-full mx-auto pt-4 pb-1 border-t border-[var(--rk-border)] flex flex-col sm:flex-row items-center justify-between gap-3">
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
