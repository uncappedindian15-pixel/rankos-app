import { useEffect, useMemo, useState } from 'react';

let katexLoadState = 'idle';
const katexListeners = new Set();

function ensureKatexLoaded() {
  if (typeof window === 'undefined') return false;
  if (window.katex && typeof window.katex.renderToString === 'function') {
    katexLoadState = 'ready';
    return true;
  }
  if (katexLoadState === 'loading') return false;
  katexLoadState = 'loading';

  const notifyListeners = () => {
    katexListeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore a stale listener.
      }
    });
  };
  const notifyReady = () => {
    katexLoadState = 'ready';
    notifyListeners();
  };
  const notifyFailure = () => {
    katexLoadState = 'idle';
    notifyListeners();
  };

  if (!document.getElementById('rankvolt-katex-css')) {
    const link = document.createElement('link');
    link.id = 'rankvolt-katex-css';
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
    document.head.appendChild(link);
  }

  const existingScript = document.getElementById('rankvolt-katex-js') || document.querySelector('script[src*="katex"]');
  if (existingScript) {
    existingScript.addEventListener('load', notifyReady, { once: true });
    const poll = setInterval(() => {
      if (window.katex && typeof window.katex.renderToString === 'function') {
        clearInterval(poll);
        notifyReady();
      }
    }, 150);
    existingScript.addEventListener('error', () => {
      clearInterval(poll);
      existingScript.remove();
      notifyFailure();
    }, { once: true });
    setTimeout(() => clearInterval(poll), 6000);
    return false;
  }

  const script = document.createElement('script');
  script.id = 'rankvolt-katex-js';
  script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
  script.async = true;
  script.onload = notifyReady;
  script.onerror = () => {
    script.remove();
    notifyFailure();
  };
  document.head.appendChild(script);
  return false;
}

export function RichMathText({ text, className = '' }) {
  const [katexReady, setKatexReady] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.katex?.renderToString)
  );
  const hasMath = typeof text === 'string' && (text.includes('$') || /\\\(|\\\[/.test(text));

  useEffect(() => {
    if (!hasMath || katexReady) return undefined;
    if (ensureKatexLoaded()) {
      setKatexReady(true);
      return undefined;
    }
    const onReady = () => setKatexReady(true);
    katexListeners.add(onReady);
    return () => katexListeners.delete(onReady);
  }, [hasMath, katexReady]);

  const html = useMemo(() => {
    if (!text || typeof text !== 'string') return '';
    const katexApi = typeof window !== 'undefined' ? window.katex : null;
    if (!hasMath || !katexReady || !katexApi || typeof katexApi.renderToString !== 'function') return null;
    const esc = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tokens = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g);
    return tokens.map((token) => {
      if ((token.startsWith('$$') && token.endsWith('$$') && token.length > 4) || (token.startsWith('\\[') && token.endsWith('\\]') && token.length > 4)) {
        try {
          return katexApi.renderToString(token.slice(2, -2), { displayMode: true, throwOnError: false, trust: false, maxExpand: 1000 });
        } catch {
          return esc(token);
        }
      }
      if (token.startsWith('\\(') && token.endsWith('\\)') && token.length > 4) {
        try {
          return katexApi.renderToString(token.slice(2, -2), { displayMode: false, throwOnError: false, trust: false, maxExpand: 1000 });
        } catch {
          return esc(token);
        }
      }
      if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
        try {
          return katexApi.renderToString(token.slice(1, -1), { displayMode: false, throwOnError: false, trust: false, maxExpand: 1000 });
        } catch {
          return esc(token);
        }
      }
      return esc(token);
    }).join('');
  }, [text, hasMath, katexReady]);

  if (html === null) return <span className={`rk-math-safe ${className}`}>{text}</span>;
  return <span className={`rk-math-safe ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Figure attached to a question; renders nothing when the question has none. */
export function QuestionFigure({ src }) {
  if (!src) return null;
  // Reserve the figure box up front (16:9, capped at the old max-h-60) so the
  // diagram settling in never shifts the question text below it (CLS).
  return (
    <span className="block w-full max-w-full" style={{ aspectRatio: '16 / 9', maxHeight: '15rem' }}>
      <img
        src={src}
        alt="Question diagram"
        loading="lazy"
        decoding="async"
        className="h-full w-full rounded-rk-sm border border-[var(--rk-border-strong)] object-contain bg-white p-2"
      />
    </span>
  );
}

export function getBilingualText(value, lang = 'en') {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') return value[lang] || value.en || value.hi || '';
  return '';
}

// Note text is either one string (older notes) or { en, hi } with both filled.
export function isFilledNoteText(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  return Boolean(value?.en && value?.hi && String(value.en).trim() && String(value.hi).trim());
}

export function isValidBilingualSolutionField(value) {
  if (typeof value === 'string') return true;
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && typeof value.en === 'string' && typeof value.hi === 'string');
}
