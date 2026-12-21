function readUserAgent(userAgent) {
  if (typeof userAgent === 'string') return userAgent;
  if (typeof navigator !== 'undefined') return navigator.userAgent || '';
  return '';
}

export function getChromeIntentUrl(href) {
  const source = href || (typeof window !== 'undefined' ? window.location.href : 'https://rankos-app-gamma.vercel.app/');
  try {
    const url = new URL(source);
    const path = `${url.host}${url.pathname}${url.search}${url.hash}`;
    return `intent://${path}#Intent;scheme=${url.protocol.replace(':', '')};package=com.android.chrome;end`;
  } catch {
    return null;
  }
}

export function getBrowserEnv(userAgent = readUserAgent()) {
  const ua = String(userAgent || '');
  const lower = String(ua ?? '').toLowerCase();
  const isTelegram = /telegram/i.test(ua);
  const isInstagram = /instagram/i.test(ua);
  const isFacebook = /fban|fbav|fb_iab|fb4a/i.test(ua);
  const isWhatsApp = /whatsapp/i.test(ua);
  const isAndroidWebView = /;\s*wv\)|\bwv\b/i.test(ua) || (lower.includes('android') && lower.includes('version/4.0'));
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isAndroid = /android/i.test(ua);
  const isInAppBrowser = isTelegram || isInstagram || isFacebook || isWhatsApp || isAndroidWebView;
  const isStandalone = typeof window !== 'undefined'
    && (window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true);

  return {
    userAgent: ua,
    isTelegram,
    isInstagram,
    isFacebook,
    isWhatsApp,
    isAndroidWebView,
    isAndroid,
    isIos,
    isInAppBrowser,
    isStandalone,
    supportsInstallPrompt: !isInAppBrowser,
    chromeIntentUrl: getChromeIntentUrl()
  };
}

export default getBrowserEnv;
