try {
  const raw =
    localStorage.getItem('rankvolt_prod_state_v1') ||
    localStorage.getItem('rankos_prod_state_v4') || // legacy brand devices
    localStorage.getItem('rankos_app_v1');
  const parsed = raw ? JSON.parse(raw) : null;
  if (parsed?.theme === 'light') document.documentElement.classList.add('rk-pre-light');
} catch {
  // Storage can be unavailable or corrupt; boot with the default theme.
}
