import { safeLower } from '../shared/sessionSafety.js';
import { getTestQuestionCount } from './marking.js';
import { SYLLABUS_SUMMARY } from './exams.js';
/**
 * RankVolt — pure exam/test helpers (Phase 1 extraction from App.jsx).
 * PYQ sorting, chapter matching, titles, attempt summaries.
 */

export const CANONICAL_PYQ_SUBJECT_ORDER = [
  'Physics', 'Maths', 'English', 'Reasoning', 'Quant', 'GK', 'Chemistry', 'Biology',
  'General Awareness', 'Verbal Ability in English', 'Numerical Ability & Reasoning', 'Military Aptitude Test',
  'Mathematics', 'General Science', 'Numerical Ability', 'General Knowledge', 'Elementary Mathematics', 'General Ability Test',
  'Reasoning & Numerical Ability', 'General Science & Mathematical Aptitude'
];

export function isSubjectWisePyq(test) {
  if (!test || test.category !== 'PYQ') return false;
  if (test.pyq_type === 'subject_wise' || test.content_type === 'pyq_subject') return true;
  if (test.pyq_type === 'full' || test.content_type === 'pyq_full') return false;
  const qCount = getTestQuestionCount(test);
  if (qCount >= 100) return false;
  const subj = String(test.subject || '').trim().toLowerCase();
  if (!subj || subj.includes('full') || subj.includes('mixed') || subj.includes('&') || subj.includes('+')) return false;
  const idLow = String(test.id || '').toLowerCase();
  const titleLow = String(test.title || '').toLowerCase();
  if (idLow.includes('subject') || titleLow.includes('set ') || CANONICAL_PYQ_SUBJECT_ORDER.some((s) => s.toLowerCase() === safeLower(subj))) {
    return true;
  }
  return false;
}

export function extractSetNumber(test) {
  const titleMatch = String(test?.title || '').match(/set\s*[-#]?\s*(\d+)/i);
  if (titleMatch) return Number(titleMatch[1]);
  const idMatch = String(test?.id || '').match(/set[-_]?(\d+)/i);
  if (idMatch) return Number(idMatch[1]);
  return 9999;
}

export function compareSubjectWisePyqs(a, b) {
  const idxA = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((s) => s.toLowerCase() === String(a.subject || '').toLowerCase());
  const idxB = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((s) => s.toLowerCase() === String(b.subject || '').toLowerCase());
  const rankA = idxA === -1 ? 999 : idxA;
  const rankB = idxB === -1 ? 999 : idxB;
  if (rankA !== rankB) return rankA - rankB;
  const subjDiff = String(a.subject || '').localeCompare(String(b.subject || ''));
  if (subjDiff !== 0) return subjDiff;
  const setDiff = extractSetNumber(a) - extractSetNumber(b);
  if (setDiff !== 0) return setDiff;
  const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
  if (yearDiff !== 0) return yearDiff;
  return String(a.title || '').localeCompare(String(b.title || ''));
}

export function parseShiftMeta(test) {
  const txt = `${test?.title || ''} ${test?.topic || ''} ${test?.id || ''}`;
  const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const dateMatch = txt.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
  let dateStamp = (Number(test?.year) || 0) * 10000;
  if (dateMatch) {
    const day = Number(dateMatch[1]) || 0;
    const mon = months[dateMatch[2].slice(0, 3).toLowerCase()] || 0;
    const yr = Number(dateMatch[3]) || Number(test?.year) || 0;
    dateStamp = yr * 10000 + mon * 100 + day;
  }
  const shiftMatch = txt.match(/shift\s*[-_#]?\s*(\d+)/i);
  const shiftNum = shiftMatch ? Number(shiftMatch[1]) : 99;
  return { dateStamp, shiftNum };
}

export function compareFullPyqs(a, b) {
  const ma = parseShiftMeta(a);
  const mb = parseShiftMeta(b);
  if (mb.dateStamp !== ma.dateStamp) return mb.dateStamp - ma.dateStamp;
  if (ma.shiftNum !== mb.shiftNum) return ma.shiftNum - mb.shiftNum;
  return String(a.title || '').localeCompare(String(b.title || ''));
}


// ================================================================
// MASTER WEIGHTAGE-WISE CHAPTER REGISTRY (AAI JE ATC — 10+2 NCERT)
// 6 Subjects • 94 Chapters • 5 Sets x 20 Qs = 100 Qs / Chapter

export function getMockType(test) {
  if (!test || test.category !== 'Mock') return null;
  if (['full', 'chapter', 'sectional'].includes(test.mock_type)) return test.mock_type;
  if (test.content_type === 'mock_full') return 'full';
  const qCount = getTestQuestionCount(test);
  const subj = String(test.subject || '').toLowerCase();
  const titleLow = String(test.title || '').toLowerCase();
  const idLow = String(test.id || '').toLowerCase();
  if (qCount >= 80 || subj.includes('full')) return 'full';
  if (titleLow.includes('sectional') || idLow.includes('sectional') || titleLow.includes('booster')) return 'sectional';
  return 'chapter';
}

export function formatCleanTestTitle(title, examName) {
  let clean = String(title || '').trim();
  if (examName) {
    const escaped = examName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`^${escaped}\s*[-—:•]?\s*`, 'i'), '');
  }
  clean = clean
    .replace(/\s*\((?:Full\s+)?(?:\d+|[A-Za-z]+)\s*Qs\)\s*$/i, '')
    .replace(/\s*\((?:Full\s+)?(?:\d+|[A-Za-z]+)\s*Questions?\)\s*$/i, '')
    .trim();
  return clean || String(title || '').trim();
}

export function getTestAttemptSummary(testId, attempts = []) {
  const list = attempts.filter((a) => a.testId === testId);
  if (list.length === 0) return { attempted: false, count: 0, bestAttempt: null, latestAttempt: null, bestPct: null };
  const latestAttempt = list[0];
  const scoreValue = (attempt) => {
    const score = Number(attempt?.score);
    return Number.isFinite(score) ? score : Number.NEGATIVE_INFINITY;
  };
  const bestAttempt = list.reduce((best, cur) => (scoreValue(cur) > scoreValue(best) ? cur : best), list[0]);
  const score = Number(bestAttempt?.score);
  const maxScore = Number(bestAttempt?.maxScore);
  const bestPct = Number.isFinite(score) && Number.isFinite(maxScore) && maxScore > 0
    ? Math.max(0, Math.round((score / maxScore) * 100))
    : null;
  return { attempted: true, count: list.length, bestAttempt, latestAttempt, bestPct };
}


const OFFICIAL_SUBJECTS = new Map(
  Object.values(SYLLABUS_SUMMARY).flatMap((s) => s.subjects).map((s) => [s.name.toLowerCase(), s.name])
);

export function extractQuestionSubject(q, fallbackSubject = 'General') {
  const rawExplicit = q?.section || q?.subject;
  let raw = typeof rawExplicit === 'string' && rawExplicit.trim() ? rawExplicit.trim() : '';
  if (!raw && typeof q?.pyq_tag === 'string' && q.pyq_tag.includes('•')) {
    const parts = q.pyq_tag.split('•').map((s) => s.trim()).filter(Boolean);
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
  // Official section names stay as they are ("General Science & Mathematical Aptitude" is not "Quant").
  if (OFFICIAL_SUBJECTS.has(low)) return OFFICIAL_SUBJECTS.get(low);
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

