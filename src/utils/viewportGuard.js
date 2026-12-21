const CALLBACK_PARAM_PATTERN = /[?&#](code|access_token|refresh_token|error|error_code)=/;
const RELOAD_MARKER = 'rv_oauth_vp_reloaded';

function hasPersistedSession(session, storage) {
  if (!session?.access_token || !storage) return false;
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      // rankvolt-auth is the app's existing custom Supabase storage key. Accept
      // Supabase's standard project key too, without invalidating existing users.
      if (key !== 'rankvolt-auth' && !/^sb-.+-auth-token$/.test(key || '')) continue;
      const value = JSON.parse(storage.getItem(key) || 'null');
      if (value?.access_token === session.access_token) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function isTouchOrStandalone(win, nav) {
  if ((nav?.maxTouchPoints || 0) > 0) return true;
  try {
    if (win.matchMedia?.('(pointer: coarse)').matches) return true;
    if (win.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch { /* matchMedia may be unavailable in embedded browsers */ }
  return false;
}

function isStuckZoomedOut(win, doc) {
  const screenWidth = Math.min(win.screen?.width || 0, win.screen?.height || 0);
  const layoutWidth = doc.documentElement?.clientWidth || 0;
  return (screenWidth > 0 && layoutWidth > screenWidth + 60)
    || Boolean(win.visualViewport && win.visualViewport.scale < 0.9);
}

/**
 * Once Supabase has settled an authenticated session, repair Android's stale
 * desktop-width viewport with one root navigation. Returns true when reload
 * was requested. Dependencies can be supplied for deterministic unit tests.
 */
export function repairPostLoginViewport(session, bootedFromOAuth = false, win = window, doc = document, nav = navigator) {
  if (!session?.user) return false;
  try {
    if (!hasPersistedSession(session, win.localStorage)) return false;
  } catch {
    return false;
  }
  // Supabase has not finished consuming a callback if these parameters remain.
  if (CALLBACK_PARAM_PATTERN.test(win.location.href)) return false;
  if (!isTouchOrStandalone(win, nav)) return false;
  if (!bootedFromOAuth && !isStuckZoomedOut(win, doc)) return false;

  let viewport = doc.querySelector('meta[name="viewport"]');
  if (!viewport) {
    viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    doc.head.appendChild(viewport);
  }
  viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, minimum-scale=1.0, viewport-fit=cover');

  const guardKey = session.access_token?.slice(-12) || String(session.expires_at);
  try {
    if (win.sessionStorage.getItem(RELOAD_MARKER) === guardKey) return false;
    win.sessionStorage.setItem(RELOAD_MARKER, guardKey);
    // The legacy boot-time rescue also reloads a wide viewport. Mark it as
    // handled so this post-OAuth root navigation remains the one clean reload.
    win.sessionStorage.setItem('rv_vp_fix', '1');
  } catch {
    // Without a durable loop guard, do not risk a repeated navigation.
    return false;
  }

  try {
    win.location.replace(`${win.location.origin}/`);
    return true;
  } catch {
    return false;
  }
}

/** Clear the post-login reload marker when the user explicitly signs out. */
export function resetPostLoginViewportGuard(win = window) {
  try {
    win.sessionStorage.removeItem(RELOAD_MARKER);
  } catch { /* storage may be blocked */ }
}
