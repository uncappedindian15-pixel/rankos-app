import React from 'react';
import { LazyMotion, domAnimation } from 'framer-motion';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './src/design-system/tokens.css';
import './src/design-system/soft-theme.css';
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
    console.error('[RankVolt ErrorBoundary]', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: '#EFF5FC', fontFamily: 'sans-serif' }}>
          <div style={{ maxWidth: 420, width: '100%', background: '#FFFFFF', borderRadius: 24, padding: 28, boxShadow: '0 20px 50px rgba(37,99,235,0.15)', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 20, color: '#0F172A' }}>Something went wrong</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              RankVolt caught a display error so your progress stays safe. ({this.state.errorMessage})
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                onClick={() => window.location.reload()}
                style={{ padding: '10px 18px', borderRadius: 999, border: 'none', background: '#2563EB', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
              >
                Reload App
              </button>
              <button
                onClick={() => {
                  try {
                    // Purge both generations of catalog/active-test keys.
                    window.localStorage.removeItem('rankvolt_catalog_cache_v1');
                    window.localStorage.removeItem('rankvolt_active_test_v1');
                    window.localStorage.removeItem('rankos_firestore_catalog_cache_v1');
                    window.localStorage.removeItem('rankos_active_test_v1');
                  } catch {}
                  window.location.reload();
                }}
                style={{ padding: '10px 16px', borderRadius: 999, border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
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

if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LazyMotion features={domAnimation}>
        <App />
      </LazyMotion>
    </ErrorBoundary>
  </React.StrictMode>
);
