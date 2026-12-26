import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Sun, Moon, Download, Zap, Languages, FileText, ListChecks, ShieldCheck } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { RankVoltLogo } from '../../ultra/motion.jsx';
import { playTick } from '../../shared/sound.js';
import {
  computeGisButtonWidth,
  generateGoogleNoncePair,
  getConfiguredGoogleClientId,
  loadGoogleGsiScript,
} from './googleGis.js';
import { Card } from '../../design-system/index.jsx';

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

// Keep the launch coverage in sync with the exam registry without creating an
// interactive exam switcher on the First Page.
const EXAM_COVERAGE = EXAMS.map((exam) => ({
  id: exam.id,
  label: exam.id === 'aai-je-atc' ? exam.name : exam.short || exam.name,
}));

const PUBLIC_LINKS = [
  ['/pricing', 'Pricing'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
  ['/terms', 'Terms'],
  ['/privacy', 'Privacy Policy'],
  ['/refund', 'Refund Policy'],
];

const VALUE_ITEMS = [
  {
    icon: Languages,
    label: 'Bilingual CBT Interface',
    detail: '(English & हिंदी)',
    description: 'Understand every question in the language that feels natural.',
  },
  {
    icon: FileText,
    label: 'Real PYQs & Full-Length Mocks',
    description: 'Practise exam-style papers with realistic timing and marking.',
  },
  {
    icon: ListChecks,
    label: 'Automatic Mistake Vault',
    description: 'Turn repeated mistakes into focused, useful revision.',
  },
];

const LEGAL_LINK_CLASS = 'rk-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--rk-r-xs)] px-1 text-[12px] font-semibold text-[var(--rk-muted)] underline decoration-[var(--rk-border-strong)] underline-offset-4 transition-colors hover:text-[var(--rk-ink)]';
const FOOTER_LINK_CLASS = 'rk-press rk-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--rk-r-xs)] px-2.5 text-[12px] font-semibold text-[var(--rk-muted)] transition-colors hover:bg-[var(--rk-surface-2)] hover:text-[var(--rk-ink)]';

function LegalLink({ doc, href, onOpenLegal, children }) {
  if (typeof onOpenLegal === 'function') {
    return (
      <button
        type="button"
        className={LEGAL_LINK_CLASS}
        onClick={() => { playTick(); onOpenLegal(doc); }}
      >
        {children}
      </button>
    );
  }

  // Without an in-app modal handler, retain real public destinations so the
  // legal links also work from an installed standalone PWA.
  return <a href={href} className={LEGAL_LINK_CLASS}>{children}</a>;
}

export function LoginScreen({
  theme = 'light',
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
  GoogleGIconComponent,
  canInstall,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const resolvedTheme = isDark ? 'dark' : 'light';
  const busy = Boolean(authLoading || signingIn);
  const triggerGoogleRedirect = onGoogleSignIn || onGoogleLogin;
  const GoogleIcon = GoogleGIconComponent || GoogleGlyph;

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
        // A native rectangular button needs no competing outer pill frame.
        shape: 'rectangular',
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

  return (
    <div
      className="rankvolt-root login-canvas min-h-[100dvh] w-full flex flex-col px-5 py-4 sm:px-8 sm:py-6 overflow-x-hidden"
      data-theme={resolvedTheme}
    >
      <header className="mx-auto flex min-h-[52px] w-full max-w-6xl items-center justify-between gap-3 border-b border-[var(--rk-border)] pb-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <RankVoltLogo size={40} className="rounded-[12px]" alt="RankVolt logo" />
          <span className="truncate font-display text-[15px] font-extrabold tracking-[0.14em] text-[var(--rk-ink)]">
            RANKVOLT
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canInstall && onInstallApp && !isInstalledPwa && (
            <button
              type="button"
              onClick={() => { playTick(); onInstallApp(); }}
              aria-label="Install RankVolt App on your phone home screen"
              className="rk-btn-secondary rk-press rk-focus-ring inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-[12px] font-semibold"
            >
              <Download size={15} aria-hidden="true" />
              <span>Install</span>
            </button>
          )}
          {onToggleTheme && (
            <button
              type="button"
              onClick={() => { playTick(); onToggleTheme(); }}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="rk-btn-secondary rk-press rk-focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            >
              {isDark ? <Sun size={16} className="text-[var(--rk-gold-bright)]" /> : <Moon size={16} className="text-[var(--rk-ink)]" />}
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col py-8 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] lg:gap-x-14 lg:gap-y-6">
          <section
            aria-labelledby="login-hero-title"
            className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--rk-gold)]" aria-hidden="true" />
              <p className="rk-micro text-[var(--rk-gold-ink)]">Defence &amp; Aviation Officer Prep</p>
            </div>

            <div className="space-y-4">
              <h1
                id="login-hero-title"
                className="font-display text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--rk-ink)] sm:text-[44px] lg:text-[50px]"
              >
                <span className="block">Prepare with focus.</span>
                <span className="block">Practice with purpose.</span>
              </h1>
              <p className="max-w-[44ch] text-[15px] leading-relaxed text-[var(--rk-muted)] sm:text-base">
                Chapter-wise practice, real PYQs and full-length mocks—built for your next defence or aviation exam.
              </p>
            </div>

            <div className="space-y-2 border-t border-[var(--rk-border)] pt-4">
              <p className="rk-micro text-[var(--rk-muted)]">Built for your exam</p>
              <ul aria-label="Supported exams" className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
                {EXAM_COVERAGE.map((exam, index) => (
                  <li key={exam.id} className="flex items-center whitespace-nowrap text-[12px] font-semibold text-[var(--rk-ink-2)]">
                    <span>{exam.label}</span>
                    {index < EXAM_COVERAGE.length - 1 && (
                      <span className="ml-2 text-[var(--rk-muted)]" aria-hidden="true">·</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Card
            as="section"
            aria-labelledby="auth-card-title"
            className="!p-0 mx-auto w-full max-w-[460px] overflow-hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
          >
            <div className="border-b border-[var(--rk-border)] bg-[var(--rk-surface-2)] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--rk-r-sm)] border border-[var(--rk-border)] bg-[var(--rk-surface-1)]">
                  <Zap size={18} className="text-[var(--rk-gold-ink)]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="rk-micro text-[var(--rk-muted)]">Welcome to RankVolt</p>
                  <h2 id="auth-card-title" className="mt-1 font-display text-[20px] font-extrabold tracking-[-0.02em] text-[var(--rk-ink)]">
                    Sign in to RankVolt
                  </h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--rk-muted)]">
                    Your prep, saved and ready when you return.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {displayedError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[var(--rk-r-sm)] border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--rk-danger-soft)',
                    borderColor: 'var(--rk-danger-border)',
                    color: 'var(--rk-danger-ink)',
                  }}
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-bold leading-snug">{displayedError}</p>
                    {(onClearError || localError) && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError('');
                          onClearError?.();
                        }}
                        className="rk-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 text-[12px] font-extrabold underline"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-5">
                {showGisFlow ? (
                  <div className="space-y-2.5">
                    <div
                      className="relative flex min-h-[52px] w-full items-center justify-center"
                      aria-busy={busy || gisStatus === 'loading'}
                    >
                      <div
                        ref={gisButtonHostRef}
                        data-testid="google-gis-button-host"
                        className="flex min-h-[44px] w-full items-center justify-center"
                        style={{
                          opacity: busy ? 0.55 : 1,
                          pointerEvents: busy ? 'none' : 'auto',
                        }}
                      />
                      {gisStatus === 'loading' && (
                        <div className="absolute inset-0 flex items-center justify-center gap-2.5 bg-[var(--rk-surface-1)] text-[13px] font-bold text-[var(--rk-ink)]">
                          <span className="inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          <span>Loading Google Sign-In…</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                      className="rk-focus-ring inline-flex min-h-[44px] w-full items-center justify-center border-0 bg-transparent px-2 text-center text-[12px] font-semibold leading-snug text-[var(--rk-muted)] underline underline-offset-4 transition-colors hover:text-[var(--rk-ink)] disabled:opacity-50"
                    >
                      Trouble signing in? Continue via browser redirect
                    </button>

                    {busy && (
                      <p className="text-center text-[12px] font-bold text-[var(--rk-muted)]">
                        Signing you in securely…
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); triggerGoogleRedirect?.(); }}
                      disabled={busy}
                      className="rk-press rk-focus-ring inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--rk-r-sm)] border border-[var(--rk-ink)] bg-[var(--rk-ink)] px-5 text-[15px] font-extrabold text-[var(--rk-bg-0)] transition-colors hover:bg-[var(--rk-ink-2)] disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <span className="inline-flex shrink-0" aria-hidden="true"><GoogleIcon /></span>
                      <span>{busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
                    </button>
                    {gisEnabled && gisStatus === 'unavailable' && (
                      <p className="text-center text-[12px] text-[var(--rk-muted)]">
                        Using secure browser redirect for this device.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-[12px] font-semibold text-[var(--rk-muted)]">
                <ShieldCheck size={14} className="shrink-0 text-[var(--rk-success-ink)]" aria-hidden="true" />
                <span>Secure Google sign-in</span>
              </div>

              <div className="mt-5 rounded-[var(--rk-r-sm)] border border-[var(--rk-border)] bg-[var(--rk-surface-2)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] font-extrabold leading-snug text-[var(--rk-ink)]">
                    Free papers, drills &amp; Mistake Vault
                  </p>
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[var(--rk-success-ink)]" aria-hidden="true" />
                </div>
                <div className="mt-3 border-t border-[var(--rk-border)] pt-3">
                  <p className="text-[12px] font-bold text-[var(--rk-ink-2)]">Full Pass</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--rk-muted)]">
                    <span className="font-mono-num font-bold text-[var(--rk-ink)]">₹99/3M</span> or{' '}
                    <span className="font-mono-num font-bold text-[var(--rk-ink)]">₹249/1Y</span>
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--rk-muted)]">7-day money-back guarantee</p>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--rk-border)] pt-4">
                <div className="flex flex-wrap items-center gap-x-1 text-[12px] leading-relaxed text-[var(--rk-muted)]">
                  <span className="w-full sm:w-auto">By continuing you agree to our</span>
                  <LegalLink doc="terms" href="/terms" onOpenLegal={onOpenLegal}>Terms</LegalLink>
                  <span aria-hidden="true">·</span>
                  <LegalLink doc="privacy" href="/privacy" onOpenLegal={onOpenLegal}>Privacy</LegalLink>
                  <span aria-hidden="true">·</span>
                  <LegalLink doc="refund" href="/refund" onOpenLegal={onOpenLegal}>Refund Policy</LegalLink>
                </div>
              </div>
            </div>
          </Card>

          <figure className="min-w-0 overflow-hidden rounded-[var(--rk-r-md)] border border-[var(--rk-border)] bg-[var(--rk-surface-1)] lg:col-start-1 lg:row-start-2">
            <img
              src={isDark ? '/art/nova-hero-eclipse.webp' : '/art/platinum-summit-diorama.webp'}
              alt="A focused path to your next RankVolt goal"
              className="aspect-[16/9] w-full object-cover"
              loading="eager"
              decoding="async"
            />
            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rk-border)] px-4 py-3">
              <span className="rk-micro text-[var(--rk-muted)]">One focused workspace</span>
              <span className="text-[12px] font-semibold text-[var(--rk-ink-2)]">Practice · Test · Revise</span>
            </figcaption>
          </figure>

        </div>

        <section aria-label="RankVolt features" className="mt-6 min-w-0 lg:mt-8">
          <p className="rk-micro mb-3 text-[var(--rk-muted)]">Why RankVolt</p>
          <ul className="grid gap-3 sm:grid-cols-3">
            {VALUE_ITEMS.map((item) => {
              const FeatureIcon = item.icon;
              return (
                <li key={item.label} className="flex h-full items-start gap-3 rounded-[var(--rk-r-md)] border border-[var(--rk-border)] bg-[var(--rk-surface-1)] p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--rk-r-sm)] bg-[var(--rk-surface-2)]">
                    <FeatureIcon size={16} strokeWidth={1.8} className="text-[var(--rk-ink)]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-snug text-[var(--rk-ink)]">
                      {item.label}{item.detail ? <span className="font-hi"> {item.detail}</span> : null}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[var(--rk-muted)]">{item.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <footer className="mx-auto mt-8 w-full max-w-6xl border-t border-[var(--rk-border)] pt-5 pb-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12px] font-bold text-[var(--rk-ink-2)]">RankVolt</p>
            <p className="mt-0.5 text-[12px] text-[var(--rk-muted)]">Defence &amp; Aviation prep · rankvolt.in</p>
          </div>
          <nav aria-label="RankVolt public pages" className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 sm:justify-end">
            {PUBLIC_LINKS.map(([href, label]) => (
              <a key={href} href={href} className={FOOTER_LINK_CLASS}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
