import React from 'react';
import ReactDOM from 'react-dom/client';
import { hasOAuthCallbackParams } from './src/features/auth/oauthCallback.js';
import { logger } from './src/lib/logger.js';
import './index.css';
import './src/design-system/soft-ui.css';
// Self-hosted fonts (replaces render-blocking Google Fonts). Only the latin and devanagari
// subsets are imported: the stylesheet stays small, and each woff2 is downloaded only when
// the browser actually renders glyphs from that subset (font-display: swap).
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/noto-sans-devanagari/latin-400.css';
import '@fontsource/noto-sans-devanagari/latin-500.css';
import '@fontsource/noto-sans-devanagari/latin-600.css';
import '@fontsource/noto-sans-devanagari/latin-700.css';
import '@fontsource/noto-sans-devanagari/latin-800.css';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-500.css';
import '@fontsource/noto-sans-devanagari/devanagari-600.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import '@fontsource/noto-sans-devanagari/devanagari-800.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }
  componentDidCatch(error, info) {
    logger.error('ErrorBoundary render failed', `${error?.message || error}${info?.componentStack ? `\n${info.componentStack}` : ''}`);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: '#05070E', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#FAF8F4' }}>
          <div style={{ maxWidth: 400, width: '100%', background: '#0D1322', border: '1px solid rgba(230,190,115,0.34)', borderRadius: 24, padding: 28, boxShadow: '0 24px 60px rgba(0,0,0,0.65)', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 800, color: '#FAF8F4' }}>Something went wrong</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: '#9BA8C2', lineHeight: 1.5 }}>
              RankVolt caught a display error so your progress stays safe. ({this.state.errorMessage})
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => window.location.reload()}
                style={{ padding: '10px 18px', borderRadius: 999, border: 'none', background: 'linear-gradient(135deg, #FFF0C2, #E6BE73)', color: '#07090F', fontWeight: 800, cursor: 'pointer', fontSize: 13 }}
              >
                Reload App
              </button>
              <button
                onClick={() => {
                  try {
                    window.localStorage.removeItem('rankvolt_catalog_cache_v1');
                    window.localStorage.removeItem('rankvolt_active_test_v1');
                    window.localStorage.removeItem('rankos_firestore_catalog_cache_v1');
                    window.localStorage.removeItem('rankos_active_test_v1');
                  } catch {}
                  window.location.reload();
                }}
                style={{ padding: '10px 16px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(255,255,255,0.06)', color: '#E2E8F0', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
              >
                Clear Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// One-time mobile viewport rescue: when Android Chrome/PWA opens zoomed out in
// "desktop mode" (layout viewport far wider than the physical screen), reload
// once while preserving the URL. OAuth callbacks bypass this rescue entirely.
// The flag clears itself as soon as a normal width is confirmed.
try {
  const sw = (window.screen && window.screen.width) || 0;
  const cw = document.documentElement.clientWidth || 0;
  if (sw > 0 && sw <= 640 && cw > sw + 60) {
    if (sessionStorage.getItem('rv_vp_fix') !== '1' && !hasOAuthCallbackParams(window.location)) {
      sessionStorage.setItem('rv_vp_fix', '1');
      // Preserve query/hash state; this rescue must never discard an OAuth response.
      window.location.replace(window.location.href);
    }
  } else if (sw > 0 && cw <= sw + 60) {
    sessionStorage.removeItem('rv_vp_fix');
  }
} catch { /* storage may be blocked */ }

// Capture the PWA install prompt at the earliest possible moment.
// Chrome fires `beforeinstallprompt` once per page-load, often BEFORE React
// (and its lazy framer-motion import) has mounted — if nobody listens yet,
// the event is lost and "Install App" buttons can only show manual steps.
// Stashing it on window lets App/Login/ExamPicker prompt() natively inside
// the user's tap (the only gesture browsers accept for a 1-tap install).
try {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.__rankvoltInstallPrompt = event;
    try { window.dispatchEvent(new Event('rankvolt:installprompt')); } catch { /* noop */ }
  });
  window.addEventListener('appinstalled', () => {
    window.__rankvoltInstallPrompt = null;
    try { window.dispatchEvent(new Event('rankvolt:installed')); } catch { /* noop */ }
  });
} catch { /* storage/events unavailable — App-level listener still applies */ }

if ('serviceWorker' in navigator && window.location.protocol === 'https:' && !(import.meta.env.DEV && !import.meta.env.VITE_SUPABASE_URL)) {
  // A page that was loaded under an older worker keeps running that bundle even
  // after a new deployment. `controllerchange` is the moment the new worker
  // takes over, so we surface a one-tap "New version ready" pill from App.
  const hadController = Boolean(navigator.serviceWorker.controller);
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController) return; // first install: nothing to replace
        try { window.dispatchEvent(new Event('rankvolt:update-ready')); } catch { /* noop */ }
      });
      // Browsers only re-check sw.js on navigation; nudge it on launch so an
      // installed app notices a release the same day.
      if (registration && typeof registration.update === 'function') {
        registration.update().catch(() => {});
      }
    }).catch(() => {});
  });
}

// ---------------------------------------------------------------------------
// Boot surface handoff (single splash, no visual swap)
//
// The splash markup in index.html lives in #rk-boot (a sibling of #root), so it
// survives React's first commit. App dispatches `rankvolt:app-ready` once the
// first real screen has painted; only then do we cross-fade the splash out.
// A 6s fail-safe guarantees the user is never trapped behind it.
// ---------------------------------------------------------------------------
const bootNode = typeof document !== 'undefined' ? document.getElementById('rk-boot') : null;
let bootDismissed = false;

function dismissBootSurface(reason) {
  if (bootDismissed) return;
  bootDismissed = true;
  if (!bootNode) return;
  const remove = () => {
    bootNode.setAttribute('data-done', '1');
    bootNode.classList.add('rk-boot--out');
    window.setTimeout(() => {
      try { bootNode.remove(); } catch { /* already detached */ }
    }, 420);
  };
  // One frame of delay so the fade starts over an already-painted app frame.
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(remove);
  else remove();
  if (import.meta.env.DEV) logger.warn('bootSurface', `dismissed (${reason})`);
}

try {
  window.__rankvoltDismissBoot = dismissBootSurface;
  window.addEventListener('rankvolt:app-ready', () => dismissBootSurface('app-ready'), { once: true });
  window.setTimeout(() => dismissBootSurface('timeout'), 6000);
} catch { /* window unavailable */ }

const root = ReactDOM.createRoot(document.getElementById('root'));

Promise.all([import('framer-motion'), import('./src/app/App.jsx')]).then(([fm, appMod]) => {
  const page = React.createElement(
    fm.LazyMotion,
    { features: fm.domMax },
    React.createElement(appMod.default)
  );
  root.render(
    <React.StrictMode>
      <ErrorBoundary>{page}</ErrorBoundary>
    </React.StrictMode>
  );
  // Effects may already have fired before the listener above was attached.
  if (window.__rankvoltAppReadyFlag) dismissBootSurface('already-ready');
}).catch((error) => {
  logger.error('Unable to start app', error);
  dismissBootSurface('boot-failed');
  root.render(
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#05070E', color: '#FAF8F4', fontFamily: 'system-ui, -apple-system, sans-serif', textAlign: 'center' }}>
      <div>
        <p style={{ margin: '0 0 14px', fontSize: 14, color: '#C8D1E6' }}>Unable to load RankVolt. Check your connection and retry.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ padding: '10px 20px', borderRadius: 999, border: 'none', background: '#E6BE73', color: '#07090F', fontWeight: 800, cursor: 'pointer', fontSize: 13 }}
        >
          Retry
        </button>
      </div>
    </div>
  );
});
