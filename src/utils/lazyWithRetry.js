import { lazy } from 'react';

const RETRY_PREFIX = 'rankvolt-lazy-retry:';

function isChunkLoadFailure(error) {
  return /chunkloaderror|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk .* failed|unable to preload css/i.test(String(error?.message || error));
}

/** React.lazy wrapper that gives stale deployment chunks one guarded hard reload. */
export function retryChunkImport(importer, chunkId = 'screen', browser = window) {
  return importer().then((module) => {
    try { browser.sessionStorage.removeItem(`${RETRY_PREFIX}${chunkId}`); } catch { /* optional */ }
    return module;
  }).catch((error) => {
    if (!isChunkLoadFailure(error)) throw error;
    let alreadyRetried = false;
    try {
      const key = `${RETRY_PREFIX}${chunkId}`;
      alreadyRetried = browser.sessionStorage.getItem(key) === '1';
      if (!alreadyRetried) browser.sessionStorage.setItem(key, '1');
    } catch { alreadyRetried = true; }
    if (!alreadyRetried) {
      try { browser.location.reload(); } catch { /* ErrorBoundary provides manual recovery */ }
    }
    throw error;
  });
}

export function lazyWithRetry(importer, chunkId = 'screen', browser = window) {
  return lazy(() => retryChunkImport(importer, chunkId, browser));
}
