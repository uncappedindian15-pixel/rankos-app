/**
 * RankVolt — Google Identity Services (GIS) helper for Supabase signInWithIdToken.
 *
 * Keeps the Google account chooser branded to RankVolt (https://rankvolt.vercel.app)
 * instead of redirecting through the Supabase project domain.
 *
 * Nonce protocol required by Supabase signInWithIdToken + Google GIS:
 * 1. Generate a cryptographic random `rawNonce` (32 bytes, lowercase hex).
 * 2. Compute `hashedNonce = sha256HexLower(rawNonce)` via WebCrypto SubtleCrypto.
 * 3. Pass `hashedNonce` to `google.accounts.id.initialize({ nonce: hashedNonce })`.
 * 4. Pass `rawNonce` to `supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: rawNonce })`.
 */

export const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let gsiLoadPromise = null;

/** Convert a Uint8Array into a lowercase hexadecimal string. */
export function bytesToLowerHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a cryptographic random rawNonce and its SHA-256 lowercase hex digest.
 * Throws if WebCrypto random or SHA-256 digest is unavailable in the runtime.
 */
export async function generateGoogleNoncePair(cryptoObj = globalThis.crypto) {
  if (!cryptoObj?.getRandomValues || !cryptoObj?.subtle?.digest) {
    throw new Error('WebCrypto SHA-256 is unavailable in this browser context.');
  }
  const randomBytes = new Uint8Array(32);
  cryptoObj.getRandomValues(randomBytes);
  const rawNonce = bytesToLowerHex(randomBytes);

  const encoded = new TextEncoder().encode(rawNonce);
  const digestBuffer = await cryptoObj.subtle.digest('SHA-256', encoded);
  const hashedNonce = bytesToLowerHex(new Uint8Array(digestBuffer));

  return { rawNonce, hashedNonce };
}

/** Read the configured Google OAuth Web Client ID from Vite build env. */
export function getConfiguredGoogleClientId() {
  try {
    return String(import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  } catch {
    return '';
  }
}

/**
 * Clamp the rendered GIS button pixel width so it fits cleanly on 360px–390px
 * mobile cards as well as desktop without horizontal overflow.
 */
export function computeGisButtonWidth(containerWidth) {
  const numeric = Number(containerWidth);
  if (!Number.isFinite(numeric) || numeric <= 0) return 280;
  return Math.min(360, Math.max(220, Math.floor(numeric)));
}

/** Reset cached loader state (used by unit tests). */
export function __resetGsiLoaderForTests() {
  gsiLoadPromise = null;
}

/**
 * Dynamically load https://accounts.google.com/gsi/client once with timeout
 * and error handling so WebViews / offline environments fall back cleanly.
 */
export function loadGoogleGsiScript({ timeoutMs = 8000 } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Identity Services requires a browser window.'));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, api) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (err) {
        gsiLoadPromise = null;
        reject(err);
      } else {
        resolve(api);
      }
    };

    const timer = window.setTimeout(() => {
      finish(new Error('Timed out loading Google Identity Services.'));
    }, timeoutMs);

    const onReady = () => {
      if (window.google?.accounts?.id) {
        finish(null, window.google.accounts.id);
      } else {
        finish(new Error('Google Identity Services loaded without accounts.id API.'));
      }
    };

    const onError = () => {
      finish(new Error('Failed to load Google Identity Services script.'));
    };

    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        onReady();
        return;
      }
      existing.addEventListener('load', onReady, { once: true });
      existing.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.addEventListener('load', onReady, { once: true });
    script.addEventListener('error', onError, { once: true });
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}
