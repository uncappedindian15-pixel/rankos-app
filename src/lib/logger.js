/**
 * RankVolt — lightweight structured logger.
 *
 * Replaces ad-hoc console.* calls across services and error boundaries.
 * Format: `[RankVolt] <scope>: <detail>` — scope is a short area label
 * (e.g. 'syncMistake'), detail is a message string or an Error.
 * Errors always surface; warnings are development-only so production
 * consoles stay clean while degraded-but-working fallbacks remain
 * visible when debugging locally.
 */
const isDev = import.meta.env ? import.meta.env.DEV === true : false;

function toDetail(detail) {
  if (detail instanceof Error) return detail.message || detail.name || 'Error';
  if (typeof detail === 'string') return detail;
  if (detail == null) return '';
  try {
    return String(detail);
  } catch {
    return '';
  }
}

export const logger = {
  error(scope, detail) {
    const msg = toDetail(detail);
    console.error(msg ? `[RankVolt] ${scope}: ${msg}` : `[RankVolt] ${scope}`);
  },
  warn(scope, detail) {
    if (!isDev) return;
    const msg = toDetail(detail);
    console.warn(msg ? `[RankVolt] ${scope}: ${msg}` : `[RankVolt] ${scope}`);
  },
};

export default logger;
