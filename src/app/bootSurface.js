/**
 * Boot surface handoff contract.
 *
 * `index.html` owns the only splash (#rk-boot). It lives outside #root so React's
 * first commit can never swap it for a *different* splash. Once the first real
 * screen has painted, App calls `signalAppReady()` and main.jsx cross-fades the
 * splash away. Keeping the event name + flag in one tiny module means the HTML,
 * main.jsx and the tests all agree on a single contract.
 */
export const BOOT_READY_EVENT = 'rankvolt:app-ready';

/**
 * Marks the app as ready and asks the HTML boot surface to fade out.
 * Idempotent and safe to call when there is no DOM (SSR/tests).
 * @returns {boolean} true when the signal was delivered
 */
export function signalAppReady(target = typeof window === 'undefined' ? null : window) {
  if (!target) return false;
  try {
    target.__rankvoltAppReadyFlag = true;
    target.dispatchEvent(new Event(BOOT_READY_EVENT));
    return true;
  } catch {
    return false;
  }
}
