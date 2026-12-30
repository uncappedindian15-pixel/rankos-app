// RankVolt preboot: apply the saved theme (defaulting to light) to <html>
// BEFORE first paint. Light is the exam-day default; Deep Dark Navy is the
// opt-in night-study theme. Keep theme-color in sync with the canvas.
const rankVoltLightCanvas = () => {
  const token = window.getComputedStyle(document.documentElement)
    .getPropertyValue('--rv-boot-canvas').trim();
  return token || '#F4F6FA';
};
const rankVoltSyncThemeColor = (theme) => {
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    theme === 'light' ? rankVoltLightCanvas() : '#090E1A'
  );
};
const rankVoltApplyTheme = (theme) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('rk-pre-light', theme === 'light');
  root.style.colorScheme = theme;
  rankVoltSyncThemeColor(theme);
};

try {
  let parsed = null;
  const keys = [
    'rankvolt_prod_state_v1',
    'rankos_prod_state_v4', // legacy brand devices
    'rankos_app_v1',
  ];
  for (const key of keys) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      parsed = JSON.parse(raw);
      break;
    } catch {
      // Try the next legacy key if this value is corrupt.
    }
  }
  rankVoltApplyTheme(parsed?.theme === 'dark' ? 'dark' : 'light');
} catch {
  // Storage can be unavailable; boot with the light default.
  rankVoltApplyTheme('light');
}

// The canvas token is responsive. Keep native browser chrome aligned when a
// device rotates or a desktop window is resized before React takes over.
window.addEventListener('resize', () => {
  const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  rankVoltSyncThemeColor(theme);
});

// Boot surface fail-safe (CSP-safe: 'self' script, no inline JS).
// main.jsx cross-fades #rk-boot out as soon as the first real screen paints.
// If a stale cached bundle (or a fatal script error) never signals readiness,
// this clears the splash anyway so nobody is stuck on it.
try {
  window.setTimeout(() => {
    const boot = document.getElementById('rk-boot');
    if (!boot || boot.getAttribute('data-done') === '1') return;
    boot.setAttribute('data-done', '1');
    boot.classList.add('rk-boot--out');
    window.setTimeout(() => { try { boot.remove(); } catch { /* detached */ } }, 420);
  }, 5000);
} catch { /* storage/timers unavailable */ }
