export function formatCount(value, singular, plural = `${singular}s`) {
  const numeric = Number(value);
  const count = Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
  const normalized = Number.isInteger(count) ? count : Number(count.toFixed(2));
  return `${normalized} ${normalized === 1 ? singular : plural}`;
}

export function formatDayCount(value) {
  return formatCount(value, 'day');
}

export const RANKOS_LEVEL_TIERS = [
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
  RANKOS_LEVEL_TIERS.forEach((tier, index) => {
    if (safeXp >= tier.minXp) tierIndex = index;
  });
  const current = RANKOS_LEVEL_TIERS[tierIndex];
  const next = RANKOS_LEVEL_TIERS[tierIndex + 1] || null;
  const span = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const levelProgressPct = next
    ? Math.min(100, Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100)))
    : 100;
  const overallProgressPct = next
    ? Math.min(100, Math.max(0, Math.round(((tierIndex + levelProgressPct / 100) / (RANKOS_LEVEL_TIERS.length - 1)) * 100)))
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

export const EXAM_MARKING_SCHEMES = {
  'neet-ug': { positive: 4, negative: 1 },
  'jee-main': { positive: 4, negative: 1 },
  'jee-advanced': { positive: 4, negative: 1 },
  'ssc-cgl': { positive: 2, negative: 0.5 },
  'ssc-chsl': { positive: 2, negative: 0.5 },
  'ssc-cpo': { positive: 1, negative: 0.25 },
  'ssc-mts': { positive: 3, negative: 1 },
  'ssc-gd': { positive: 2, negative: 0.25 },
  'ssc-je': { positive: 1, negative: 0.25 },
  'ssc-steno': { positive: 1, negative: 0.25 },
  'sbi-po': { positive: 1, negative: 0.25 },
  'sbi-clerk': { positive: 1, negative: 0.25 },
  'ibps-po': { positive: 1, negative: 0.25 },
  'ibps-clerk': { positive: 1, negative: 0.25 },
  'ibps-rrb-po': { positive: 1, negative: 0.25 },
  'rbi-grade-b': { positive: 1, negative: 0.25 },
  'lic-aao': { positive: 1, negative: 0 },
  'rrb-ntpc': { positive: 1, negative: 0.33 },
  'rrb-alp': { positive: 1, negative: 0.33 },
  'rrb-je': { positive: 1, negative: 0.33 },
  'rrb-group-d': { positive: 1, negative: 0.33 },
  'upsc-cds': { positive: 1, negative: 0.33 },
  afcat: { positive: 3, negative: 1 },
  'upsc-nda': { positive: 2.5, negative: 0.83 },
  'capf-ac': { positive: 2, negative: 0.66 },
  'aai-je-atc': { positive: 1, negative: 0 },
  'upsc-cse': { positive: 2, negative: 0.66 },
  ctet: { positive: 1, negative: 0 }
};

export function getEffectiveMarking(test) {
  const fallback = EXAM_MARKING_SCHEMES[test?.exam_id] || { positive: 1, negative: 0 };
  return {
    positive: typeof test?.marks_positive === 'number' && test.marks_positive > 0 ? test.marks_positive : fallback.positive,
    negative: typeof test?.marks_negative === 'number' && test.marks_negative >= 0 ? test.marks_negative : fallback.negative
  };
}

export function getTestQuestionCount(test) {
  if (!test) return 0;
  if (Array.isArray(test.questions) && test.questions.length > 0) return test.questions.length;
  return typeof test.questionCount === 'number' && test.questionCount > 0 ? test.questionCount : 0;
}

export function extractQuestionSubject(q, fallbackSubject = 'General') {
  const rawExplicit = q?.section || q?.subject;
  let raw = typeof rawExplicit === 'string' && rawExplicit.trim() ? rawExplicit.trim() : '';
  if (!raw && typeof q?.pyq_tag === 'string' && q.pyq_tag.includes('•')) {
    const parts = q.pyq_tag.split('•').map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1) raw = parts[parts.length - 1];
  }
  if (!raw && typeof q?.id === 'string') {
    const lowerId = q.id.toLowerCase();
    if (/-gk\d+$/.test(lowerId)) raw = 'GK';
    else if (/-gi\d+$/.test(lowerId)) raw = 'Reasoning';
    else if (/-qa\d+$/.test(lowerId)) raw = 'Quant';
    else if (/-en\d+$/.test(lowerId)) raw = 'English';
  }
  if (!raw) return fallbackSubject || 'General';
  const low = raw.toLowerCase();
  if (low.startsWith('english')) return 'English';
  if (low === 'gk' || low.includes('general knowledge') || low.includes('general awareness')) return 'GK';
  if (low.includes('reason') || low.includes('intelligence')) return 'Reasoning';
  if (low.includes('quant') || low.includes('aptitude') || low.includes('numerical')) return 'Quant';
  if (low.includes('phys')) return 'Physics';
  if (low.includes('math')) return 'Maths';
  if (low.includes('chem')) return 'Chemistry';
  if (low.includes('bio')) return 'Biology';
  return raw;
}

export function getBilingualText(value, lang = 'en') {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') return value[lang] || value.en || value.hi || '';
  return '';
}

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
