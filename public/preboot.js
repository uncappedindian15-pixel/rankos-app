// RankVolt preboot: apply the saved theme (defaulting to dark) to <html>
// BEFORE first paint so there is no white flash (FOUC). Dark navy is the
// brand foundation, so only an explicitly saved 'light' theme opts out.
try {
  const raw =
    localStorage.getItem('rankvolt_prod_state_v1') ||
    localStorage.getItem('rankos_prod_state_v4') || // legacy brand devices
    localStorage.getItem('rankos_app_v1');
  const parsed = raw ? JSON.parse(raw) : null;
  const theme = parsed?.theme === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (theme === 'light') root.classList.add('rk-pre-light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#F4F6FA' : '#040508');
} catch {
  // Storage can be unavailable or corrupt; boot with the default (dark) theme.
  document.documentElement.setAttribute('data-theme', 'dark');
}
