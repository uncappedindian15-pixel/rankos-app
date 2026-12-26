/**
 * RankVolt — boot surface (React side).
 *
 * There is exactly ONE splash design in the product. The pre-paint splash lives
 * in `index.html` (#rk-boot) and stays on top of the app until the first real
 * screen has painted. This component renders the *same* composition using the
 * *same* CSS classes, so the two are pixel-identical:
 *
 *  - if the HTML surface is still visible, the React one sits underneath it and
 *    is never seen (no "second splash" flash);
 *  - if it was already dismissed (e.g. a slow profile hydration after the
 *    fail-safe), the user sees the identical mark instead of a different screen.
 *
 * Everything is CSS-driven (rkSpin / rkBreathe / rkSweep from index.html), so it
 * also honours `prefers-reduced-motion` automatically. No framer-motion here:
 * the boot path must never wait on an animation library, and there is no
 * rotating telemetry copy that could read as fabricated status.
 */
export function UltraBootSplash({ isDark = false }) {
  return (
    <div
      className="rk-preboot"
      role="status"
      aria-live="polite"
      aria-label="Loading RankVolt"
      data-boot-surface="react"
      data-theme={isDark ? 'dark' : 'light'}
    >
      <div className="rk-preboot-stage">
        <div className="rk-preboot-orbit" aria-hidden="true" />
        <div className="rk-preboot-ring" aria-hidden="true" />
        <div className="rk-preboot-emblem">
          <svg width="56" height="56" viewBox="0 0 512 512" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="rk-boot-bolt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFF2C6" />
                <stop offset="1" stopColor="#E6BE73" />
              </linearGradient>
            </defs>
            <path
              d="M293.3 42.7 L106.7 288 h117.3 L197.3 469.3 L405.3 213.3 H282.7 Z"
              fill="url(#rk-boot-bolt)"
              stroke="url(#rk-boot-bolt)"
              strokeWidth="12"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
      <div>
        <div className="rk-preboot-wordmark">RANKVOLT</div>
        <div className="rk-preboot-sub">Officer CBT Command</div>
      </div>
      <div className="rk-preboot-bar" aria-hidden="true" />
    </div>
  );
}

export default UltraBootSplash;
