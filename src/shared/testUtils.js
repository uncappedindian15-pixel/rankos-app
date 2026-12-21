export function formatCount(value, singular, plural = `${singular}s`) {
  const numeric = Number(value);
  const count = Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
  const normalized = Number.isInteger(count) ? count : Number(count.toFixed(2));
  return `${normalized} ${normalized === 1 ? singular : plural}`;
}

export function formatDayCount(value) {
  return formatCount(value, 'day');
}

export const RANKVOLT_LEVEL_TIERS = [
  { level: 1, name: 'Starter', short: 'Foundation', minXp: 0 },
  { level: 2, name: 'Contender', short: 'Consistency', minXp: 300 },
  { level: 3, name: 'Strategist', short: 'Precision', minXp: 800 },
  { level: 4, name: 'Topper', short: 'Mastery', minXp: 1500 },
  { level: 5, name: 'AIR League', short: 'Legendary', minXp: 3000 }
];

export function computeUserLevelStats(xp = 0, attempts = [], streak = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const attemptsCount = Array.isArray(attempts) ? safeAttempts.length : Math.max(0, Number(attempts) || 0);
  let tierIndex = 0;
  RANKVOLT_LEVEL_TIERS.forEach((tier, index) => {
    if (safeXp >= tier.minXp) tierIndex = index;
  });
  const current = RANKVOLT_LEVEL_TIERS[tierIndex];
  const next = RANKVOLT_LEVEL_TIERS[tierIndex + 1] || null;
  const span = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const levelProgressPct = next
    ? Math.min(100, Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100)))
    : 100;
  const overallProgressPct = next
    ? Math.min(100, Math.max(0, Math.round(((tierIndex + levelProgressPct / 100) / (RANKVOLT_LEVEL_TIERS.length - 1)) * 100)))
    : 100;
  const totalSolved = safeAttempts.reduce((sum, attempt) => (
    sum + (Number(attempt?.correct) || 0) + (Number(attempt?.wrong) || 0)
  ), 0);

  return {
    level: current.level,
    levelNum: current.level,
    levelName: current.name,
    shortName: current.short,
    current,
    next,
    xp: safeXp,
    levelFloorXp: current.minXp,
    levelNextXp: next?.minXp ?? current.minXp,
    xpToNextLevel: next ? Math.max(0, next.minXp - safeXp) : 0,
    levelProgressPct,
    overallProgressPct,
    progress: levelProgressPct,
    attemptsCount,
    totalSolved,
    streakDays: Math.max(0, Number(streak) || 0)
  };
}

// Marking/count/subject helpers now live in src/core (single source of truth).
export { getEffectiveMarking, getTestQuestionCount } from '../core/marking.js';

export { extractQuestionSubject } from '../core/examHelpers.js';

export function getLocalDateKey(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
