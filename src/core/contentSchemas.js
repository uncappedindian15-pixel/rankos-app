import { safeLower } from '../shared/sessionSafety.js';
import { getMarkingScheme } from './marking.js';
import { EXAMS, PAPERS } from './exams.js';
import { getChapterRegistryForExam, CHAPTER_SET_LADDER, normalizeChapterKey, matchItemToChapter } from './syllabi.js';
import { isFilledNoteText, isValidBilingualSolutionField } from '../shared/content.jsx';
import { explicitFreeFlag, isContentFree } from './pass.js';

function positiveInteger(value) {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

const CHAPTER_NUMBER_FIELDS = ['chapter_number', 'chapterNumber', 'chapter_no', 'chapterNo'];
const BLOCK_NUMBER_FIELDS = ['block_number', 'blockNumber', 'set_number', 'setNumber'];

function readPositiveNumber(record, fields) {
  const supplied = fields.filter((field) => (
    record?.[field] !== undefined && record?.[field] !== null && record?.[field] !== ''
  ));
  if (supplied.length === 0) return { supplied: false, value: null };
  const values = supplied.map((field) => positiveInteger(record[field]));
  // Conflicting aliases or any malformed supplied number are ambiguous;
  // never repair them with a registry/display ordinal.
  if (values.some((value) => value === null) || new Set(values).size !== 1) {
    return { supplied: true, value: null };
  }
  return { supplied: true, value: values[0] };
}

function readChapterNumber(record) {
  return readPositiveNumber(record, CHAPTER_NUMBER_FIELDS);
}

/**
 * RankVolt — content JSON prompts + strict validators (Phase 1 extraction).
 * Used by the Owner Admin Studio deployer (Phase 4 modularises the UI).
 */

// AAI keeps its own NCERT wording; other exams get their own name and per-paper marking.
function getPromptProfile(examId, subjectName) {
  const isAai = examId === 'aai-je-atc';
  const exam = EXAMS.find((e) => e.id === examId);
  const papers = PAPERS[examId] || PAPERS['aai-je-atc'];
  const paper = papers.find((p) => p.subjects?.includes(subjectName)) || papers[0];
  const name = isAai ? 'AAI ATC' : (exam?.short || examId);
  return {
    name,
    pattern: isAai ? 'AAI JE ATC 10+2 NCERT Pattern' : `${exam?.name || examId} Pattern`,
    marking: paper.negative ? `+${paper.positive} / -${paper.negative}` : 'No Negative Marking',
    positive: paper.positive,
    negative: paper.negative,
  };
}

export function buildChapter5SetPrompt(examId, subjectName, chObj) {
  const isTech = ['Physics', 'Maths'].includes(subjectName);
  const duration = isTech ? 18 : 15;
  const profile = getPromptProfile(examId, subjectName);
  return `Generate a SINGLE valid JSON object for RankVolt (${profile.pattern}, ${profile.marking}) containing ALL 5 SETS (20 Qs each = 100 Qs total) for this exact chapter. Return ONLY raw valid JSON (no markdown fences):
{
  "bundle_type": "chapter_5sets",
  "exam_id": "${examId}",
  "subject": "${subjectName}",
  "chapter_slug": "${chObj.slug}",
  "chapter": "${chObj.name}",
  "category": "Mock",
  "mock_type": "chapter",
  "year": 2026,
  "duration_minutes": ${duration},
  "marks_positive": ${profile.positive},
  "marks_negative": ${profile.negative},
  "sets": [
    {
      "set_number": 1,
      "level": "Foundation",
      "questions": [ /* 20 bilingual EN+HI MCQs (NCERT core concepts & direct formulas) */ ]
    },
    {
      "set_number": 2,
      "level": "Exam Level",
      "questions": [ /* 20 bilingual EN+HI MCQs (2021-2025 ${profile.name} PYQ pattern variants) */ ]
    },
    {
      "set_number": 3,
      "level": "Speed & Application",
      "questions": [ /* 20 bilingual EN+HI MCQs (ratios, graphs & 2-step numericals) */ ]
    },
    {
      "set_number": 4,
      "level": "Trap & Concept Check",
      "questions": [ /* 20 bilingual EN+HI MCQs (statement-based, units/sign traps) */ ]
    },
    {
      "set_number": 5,
      "level": "Rank-Decider",
      "questions": [ /* 20 bilingual EN+HI MCQs (mixed chapter sprint for a top score) */ ]
    }
  ]
}
Each question object MUST have: id, pyq_tag, difficulty ("Easy"|"Medium"|"Hard"), question: {en, hi}, options: {en: [4], hi: [4]}, correct_index (0-3), solution: {short_trick: {en, hi}, detailed: {en, hi}, exam_trap: {en, hi}}. Use KaTeX $...$ for math formulas.
High-Yield Focus Areas to cover thoroughly: ${chObj.focus || chObj.name}.`;
}

export function buildChapterNotePrompt(examId, subjectName, chObj) {
  const profile = getPromptProfile(examId, subjectName);
  return `Generate a valid RankVolt Short Notes JSON for "${chObj.name}" (${subjectName}, ${profile.pattern}). Return ONLY raw valid JSON:
{
  "id": "note-${examId}-${safeLower(subjectName)}-${chObj.slug}",
  "exam_id": "${examId}",
  "subject": "${subjectName}",
  "chapter_slug": "${chObj.slug}",
  "chapter": "${chObj.name}",
  "estimated_read_mins": 5,
  "sections": [
    {
      "heading": { "en": "Core concept", "hi": "मूल अवधारणा" },
      "core_concept": { "en": "Crisp exam-oriented explanation", "hi": "वही बात सरल हिन्दी में" },
      "formulas": [{ "en": "Use KaTeX like $E = cB$", "hi": "$E = cB$" }],
      "short_trick": { "en": "10-second memory hook", "hi": "10 सेकंड की याद रखने की युक्ति" },
      "exam_trap": { "en": "Common mistake students make in ${profile.name}", "hi": "विद्यार्थी की आम गलती" }
    }
  ]
}
Every text field MUST have both "en" and "hi" (natural Devanagari Hindi, complete, not shortened; English-language words and examples stay in English).
Cover all high-yield areas thoroughly (4-6 crisp sections): ${chObj.focus || chObj.name}.`;
}



export const AI_TEST_PROMPT = `Generate a valid JSON object for RankVolt (Defence & Aviation — AAI JE ATC, AFCAT, ICG CGCAT, UPSC CDS, UPSC NDA) following this EXACT schema. Return ONLY raw valid JSON (no markdown fences):
{
  "id": "unique-slug-id",
  "exam_id": "aai-je-atc | afcat | icg-cgcat | upsc-cds | upsc-nda",
  "category": "PYQ",
  "title": "Topic — High-Yield PYQs",
  "subject": "Maths",
  "topic": "Topic Name",
  "year": 2024,
  "duration_minutes": 15,
  "marks_positive": 2,
  "marks_negative": 0.5,
  "questions": [
    {
      "id": "q1",
      "pyq_tag": "Exam 2024",
      "difficulty": "Easy | Medium | Hard",
      "question": { "en": "English question text", "hi": "Hindi question text" },
      "options": { "en": ["A", "B", "C", "D"], "hi": ["A", "B", "C", "D"] },
      "correct_index": 0,
      "solution": {
        "short_trick": "10-second Hinglish/English trick",
        "detailed": "Step-by-step explanation",
        "exam_trap": "Common mistake students make"
      }
    }
  ]
}
Create 5 authentic bilingual questions for [EXAM NAME] on [TOPIC].`;

export const AI_NOTE_PROMPT = `Generate a valid JSON object for RankVolt Short Notes following this EXACT schema. Return ONLY raw valid JSON:
{
  "id": "note-unique-slug",
  "exam_id": "ssc-cgl | neet-ug | jee-main",
  "subject": "Maths",
  "chapter": "Chapter Title — Rapid Revision",
  "estimated_read_mins": 5,
  "sections": [
    {
      "heading": "1. Section Title",
      "core_concept": "Crisp 1-2 line concept",
      "formulas": ["Formula 1", "Formula 2"],
      "short_trick": "10-second exam shortcut",
      "exam_trap": "Common exam trap to avoid"
    }
  ]
}
Create a high-yield revision chapter for [EXAM NAME] on [CHAPTER].`;

// ================================================================
// STRICT REAL-TIME JSON VALIDATORS
// ================================================================
export function validateSingleTestObject(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { valid: false, error: 'Each test item must be a JSON object.', data: null };
  }
  for (const field of ['id', 'exam_id', 'category', 'title', 'subject', 'topic']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) {
      return { valid: false, error: `Missing or invalid "${field}".`, data: null };
    }
  }
  if (!validExamIds.includes(obj.exam_id)) {
    return { valid: false, error: `Unknown exam_id "${obj.exam_id}". Use a valid slug (e.g., ssc-cgl, neet-ug, jee-main, aai-je-atc).`, data: null };
  }
  if (!['PYQ', 'Mock'].includes(obj.category)) {
    return { valid: false, error: `"category" must be "PYQ" or "Mock".`, data: null };
  }
  if (obj.pyq_type !== undefined && obj.pyq_type !== null && !['full', 'subject_wise'].includes(obj.pyq_type)) {
    return { valid: false, error: `"pyq_type" must be "full" or "subject_wise" when provided.`, data: null };
  }
  if (obj.mock_type !== undefined && obj.mock_type !== null && !['full', 'chapter', 'sectional'].includes(obj.mock_type)) {
    return { valid: false, error: `"mock_type" must be "full", "chapter", or "sectional" when provided.`, data: null };
  }
  if (typeof obj.year !== 'number' || obj.year < 2000 || obj.year > 2035) {
    return { valid: false, error: `"year" must be a valid number.`, data: null };
  }
  if (typeof obj.duration_minutes !== 'number' || obj.duration_minutes <= 0) {
    return { valid: false, error: `"duration_minutes" must be positive.`, data: null };
  }
  const normalized = { ...obj };
  const explicitAccess = explicitFreeFlag(normalized);
  const derivedType = normalized.content_type || (normalized.category === 'PYQ'
    ? (normalized.pyq_type === 'subject_wise' ? 'pyq_subject' : 'pyq_full')
    : (normalized.mock_type === 'full' ? 'mock_full' : 'block'));
  normalized.content_type = derivedType;
  normalized.is_free_override = explicitAccess !== null;
  delete normalized.isFree;
  if (explicitAccess !== null) {
    // Canonicalize valid flags and fail closed for malformed/conflicting ones.
    normalized.is_free = explicitAccess;
  } else {
    // Use the same strict row/alias entitlement predicate as the runtime.
    // IDs, titles, slugs, registry positions, and generated indices are not
    // consulted; malformed or conflicting supplied metadata stays paid.
    normalized.is_free = isContentFree(normalized, {
      contentType: derivedType,
      content_type: derivedType,
    });
  }
  const defaultScheme = getMarkingScheme(normalized.exam_id, normalized.paper, normalized.subject) || { positive: 1, negative: 0 };
  if (normalized.marks_positive === undefined || normalized.marks_positive === null) normalized.marks_positive = defaultScheme.positive;
  if (normalized.marks_negative === undefined || normalized.marks_negative === null) normalized.marks_negative = defaultScheme.negative;
  if (typeof normalized.marks_positive !== 'number' || normalized.marks_positive <= 0) {
    return { valid: false, error: `"marks_positive" must be positive.`, data: null };
  }
  if (typeof normalized.marks_negative !== 'number' || normalized.marks_negative < 0) {
    return { valid: false, error: `"marks_negative" must be >= 0.`, data: null };
  }
  if (!Array.isArray(normalized.questions) || normalized.questions.length === 0) {
    return { valid: false, error: `"questions" must be a non-empty array.`, data: null };
  }
  for (let i = 0; i < normalized.questions.length; i++) {
    const q = normalized.questions[i];
    const label = `Question ${i + 1}`;
    if (!q || typeof q !== 'object') return { valid: false, error: `${label}: must be an object.`, data: null };
    if (!q.id || typeof q.id !== 'string') return { valid: false, error: `${label}: missing string "id".`, data: null };
    if (!q.question || typeof q.question.en !== 'string' || !q.question.en.trim()) return { valid: false, error: `${label}: missing "question.en".`, data: null };
    if (typeof q.question.hi !== 'string' || !q.question.hi.trim()) return { valid: false, error: `${label}: missing "question.hi".`, data: null };
    if (!q.options || !Array.isArray(q.options.en) || q.options.en.length !== 4) return { valid: false, error: `${label}: options.en must have 4 items.`, data: null };
    if (!Array.isArray(q.options.hi) || q.options.hi.length !== 4) return { valid: false, error: `${label}: options.hi must have 4 items.`, data: null };
    if (typeof q.correct_index !== 'number' || q.correct_index < 0 || q.correct_index > 3) return { valid: false, error: `${label}: correct_index must be 0-3.`, data: null };
    if (
      !q.solution ||
      !isValidBilingualSolutionField(q.solution.short_trick) ||
      !isValidBilingualSolutionField(q.solution.detailed) ||
      !isValidBilingualSolutionField(q.solution.exam_trap)
    ) {
      return { valid: false, error: `${label}: solution must include short_trick, detailed, and exam_trap (string or {en, hi}).`, data: null };
    }
  }
  return { valid: true, error: null, data: normalized };
}

export function expandChapterBundleToTests(bundleObj, validExamIds) {
  const examId = String(bundleObj.exam_id || '').trim();
  const subject = String(bundleObj.subject || '').trim();
  const chapterName = String(bundleObj.chapter || bundleObj.topic || bundleObj.title || '').trim();
  if (!examId || !validExamIds.includes(examId)) {
    return { valid: false, error: `Unknown exam_id "${examId}" in chapter bundle.`, data: null };
  }
  if (!subject) return { valid: false, error: 'Missing "subject" in chapter bundle.', data: null };
  if (!chapterName) return { valid: false, error: 'Missing "chapter" (or "topic") in chapter bundle.', data: null };

  // Resolve canonical chapter_slug against registry if available
  const reg = getChapterRegistryForExam(examId);
  let resolvedSlug = String(bundleObj.chapter_slug || '').trim().toLowerCase();
  let resolvedChapterName = chapterName;
  const chapterMetadata = readChapterNumber(bundleObj);
  let chapterNumber = chapterMetadata.value;
  if (reg) {
    const subjObj = reg.subjects.find((s) => normalizeChapterKey(s.name) === normalizeChapterKey(subject));
    if (subjObj) {
      const matchedCh = subjObj.chapters.find((c) => matchItemToChapter({ chapter_slug: resolvedSlug, chapter: chapterName, topic: chapterName, subject }, c, subjObj.name));
      if (matchedCh) {
        resolvedSlug = matchedCh.slug;
        resolvedChapterName = matchedCh.name;
        // Registry position is display metadata only. It is never converted
        // into a chapter number or an entitlement; callers must supply a
        // stable chapter_number/chapterNumber (or an explicit is_free flag).
      }
    }
  }
  if (!resolvedSlug) {
    resolvedSlug = safeLower(chapterName).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const category = ['PYQ', 'Mock'].includes(bundleObj.category) ? bundleObj.category : 'Mock';
  const mockType = ['full', 'chapter', 'sectional'].includes(bundleObj.mock_type) ? bundleObj.mock_type : 'chapter';
  const year = typeof bundleObj.year === 'number' ? bundleObj.year : new Date().getFullYear();
  const defaultScheme = getMarkingScheme(examId, bundleObj.paper, subject) || { positive: 1, negative: 0 };
  const marksPositive = typeof bundleObj.marks_positive === 'number' ? bundleObj.marks_positive : defaultScheme.positive;
  const marksNegative = typeof bundleObj.marks_negative === 'number' ? bundleObj.marks_negative : defaultScheme.negative;
  const defaultDuration = typeof bundleObj.duration_minutes === 'number' && bundleObj.duration_minutes > 0
    ? bundleObj.duration_minutes
    : (['Physics', 'Maths'].includes(subject) ? 18 : 15);
  const subjSlug = safeLower(subject).replace(/[^a-z0-9]+/g, '-');

  let rawSets = [];
  if (Array.isArray(bundleObj.sets) && bundleObj.sets.length > 0) {
    rawSets = bundleObj.sets.map((s, idx) => {
      const setMetadata = readPositiveNumber(s, BLOCK_NUMBER_FIELDS);
      const stableSetNumber = setMetadata.value;
      const hasStableSetNumber = stableSetNumber !== null;
      // The display ordinal may come from the input array, but it is never
      // copied into block_number/set_number entitlement metadata.
      const setNum = hasStableSetNumber ? stableSetNumber : idx + 1;
      return {
        setNum,
        stableSetNumber,
        hasStableSetNumber,
        level: s?.level || CHAPTER_SET_LADDER[idx]?.level || `Set ${idx + 1}`,
        title: s?.title || `${resolvedChapterName} — Set ${setNum} (${s?.level || CHAPTER_SET_LADDER[idx]?.level || 'Practice'})`,
        id: s?.id || `${examId}-${subjSlug}-${resolvedSlug}-set-${setNum}`,
        duration_minutes: typeof s?.duration_minutes === 'number' && s.duration_minutes > 0 ? s.duration_minutes : defaultDuration,
        is_free: s?.is_free,
        isFree: s?.isFree,
        questions: s?.questions
      };
    });
  } else if (Array.isArray(bundleObj.questions) && bundleObj.questions.length > 0) {
    // Auto-split flat questions array (e.g. 100 Qs -> 5 sets x 20 Qs)
    const perSet = typeof bundleObj.questions_per_set === 'number' && bundleObj.questions_per_set > 0 ? bundleObj.questions_per_set : 20;
    const numSets = Math.ceil(bundleObj.questions.length / perSet);
    for (let i = 0; i < numSets; i++) {
      const slice = bundleObj.questions.slice(i * perSet, (i + 1) * perSet);
      const lvl = CHAPTER_SET_LADDER[i]?.level || `Set ${i + 1}`;
      rawSets.push({
        setNum: i + 1,
        hasStableSetNumber: false,
        level: lvl,
        title: `${resolvedChapterName} — Set ${i + 1} (${lvl})`,
        id: `${examId}-${subjSlug}-${resolvedSlug}-set-${i + 1}`,
        duration_minutes: defaultDuration,
        questions: slice
      });
    }
  } else {
    return { valid: false, error: 'Chapter bundle must contain a non-empty "sets" array (or "questions" array to auto-split).', data: null };
  }

  const expanded = [];
  const seenIds = new Set();
  for (let i = 0; i < rawSets.length; i++) {
    const s = rawSets[i];
    // A set's own supplied access metadata is authoritative. If it is absent,
    // inherit only the bundle's explicit flag; malformed/conflicting set flags
    // fail closed instead of falling through to a permissive parent flag.
    const setAccess = explicitFreeFlag(s);
    const inheritedAccess = explicitFreeFlag(bundleObj);
    const explicitAccess = setAccess !== null ? setAccess : inheritedAccess;
    const candidate = {
      id: s.id,
      exam_id: examId,
      category,
      mock_type: mockType,
      title: s.title,
      subject,
      topic: resolvedChapterName,
      chapter: resolvedChapterName,
      chapter_slug: resolvedSlug,
      ...(s.stableSetNumber !== null && s.stableSetNumber !== undefined
        ? { set_number: s.stableSetNumber, block_number: s.stableSetNumber }
        : {}),
      chapter_number: chapterNumber,
      content_type: category === 'PYQ' ? (bundleObj.pyq_type === 'subject_wise' ? 'pyq_subject' : 'pyq_full') : (mockType === 'full' ? 'mock_full' : 'block'),
      is_free: explicitAccess === null ? undefined : explicitAccess,
      is_free_override: explicitAccess !== null,
      year,
      duration_minutes: s.duration_minutes,
      marks_positive: marksPositive,
      marks_negative: marksNegative,
      questions: s.questions
    };
    // Let the single-test validator perform the one canonical access decision;
    // inferring here as well would mislabel a fallback as an explicit override.
    const check = validateSingleTestObject(candidate, validExamIds);
    if (!check.valid) {
      return { valid: false, error: `Set ${s.setNum} -> ${check.error}`, data: null };
    }
    if (seenIds.has(check.data.id)) {
      return { valid: false, error: `Duplicate set id "${check.data.id}" in Set ${s.setNum}.`, data: null };
    }
    seenIds.add(check.data.id);
    expanded.push(check.data);
  }
  return {
    valid: true,
    error: null,
    data: expanded,
    bundleMeta: {
      isChapterBundle: true,
      chapter: resolvedChapterName,
      chapterSlug: resolvedSlug,
      subject,
      examId,
      setCount: expanded.length
    }
  };
}

export function validateTestJson(rawStr, validExamIds) {
  if (!rawStr || !rawStr.trim()) return { valid: false, error: 'Paste or upload a JSON file to validate.', data: null };
  let obj;
  try {
    obj = JSON.parse(rawStr);
  } catch (e) {
    return { valid: false, error: `JSON Syntax Error: ${e.message}`, data: null };
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) return { valid: false, error: 'Bulk array cannot be empty.', data: null };
    const validated = [];
    const seenIds = new Set();
    for (let idx = 0; idx < obj.length; idx++) {
      const item = obj[idx];
      // Even allow an array of chapter_5sets bundles!
      if (item && typeof item === 'object' && !Array.isArray(item) && (item.bundle_type === 'chapter_5sets' || Array.isArray(item.sets))) {
        const expRes = expandChapterBundleToTests(item, validExamIds);
        if (!expRes.valid) return { valid: false, error: `Bundle #${idx + 1} -> ${expRes.error}`, data: null };
        for (const t of expRes.data) {
          if (seenIds.has(t.id)) return { valid: false, error: `Duplicate test id "${t.id}".`, data: null };
          seenIds.add(t.id);
          validated.push(t);
        }
        continue;
      }
      const res = validateSingleTestObject(item, validExamIds);
      if (!res.valid) return { valid: false, error: `Test #${idx + 1} (${item?.id || 'unnamed'}) -> ${res.error}`, data: null };
      if (seenIds.has(res.data.id)) {
        return { valid: false, error: `Duplicate test id "${res.data.id}" found at item #${idx + 1}.`, data: null };
      }
      seenIds.add(res.data.id);
      validated.push(res.data);
    }
    return { valid: true, error: null, data: validated };
  }
  // Single-JSON 5-Set Chapter Bundle Object!
  if (obj && typeof obj === 'object' && (obj.bundle_type === 'chapter_5sets' || Array.isArray(obj.sets) || obj.auto_split_sets)) {
    return expandChapterBundleToTests(obj, validExamIds);
  }
  return validateSingleTestObject(obj, validExamIds);
}

export function validateSingleNoteObject(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { valid: false, error: 'Each note must be a JSON object.', data: null };
  for (const field of ['id', 'exam_id', 'subject', 'chapter']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) return { valid: false, error: `Missing or invalid "${field}".`, data: null };
  }
  if (!validExamIds.includes(obj.exam_id)) return { valid: false, error: `Unknown exam_id "${obj.exam_id}".`, data: null };
  if (typeof obj.estimated_read_mins !== 'number' || obj.estimated_read_mins <= 0) return { valid: false, error: `"estimated_read_mins" must be positive.`, data: null };
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) return { valid: false, error: `"sections" must be a non-empty array.`, data: null };
  for (let i = 0; i < obj.sections.length; i++) {
    const s = obj.sections[i];
    const label = `Section ${i + 1}`;
    if (!isFilledNoteText(s.heading)) return { valid: false, error: `${label}: missing "heading".`, data: null };
    if (!isFilledNoteText(s.core_concept)) return { valid: false, error: `${label}: missing "core_concept".`, data: null };
    if (s.formulas !== undefined && s.formulas !== null && !Array.isArray(s.formulas)) return { valid: false, error: `${label}: "formulas" must be an array when provided.`, data: null };
    if (!isValidBilingualSolutionField(s.short_trick)) return { valid: false, error: `${label}: missing "short_trick".`, data: null };
    if (!isValidBilingualSolutionField(s.exam_trap)) return { valid: false, error: `${label}: missing "exam_trap".`, data: null };
  }
  const explicitAccess = explicitFreeFlag(obj);
  const normalized = { ...obj };
  delete normalized.isFree;
  if (explicitAccess !== null) {
    normalized.is_free = explicitAccess;
    // Bulk normalization may already have marked an inferred fallback. Keep
    // that marker instead of promoting it to an administrator override.
    normalized.is_free_override = obj.is_free_override === true || obj.is_free_override === undefined;
  }
  return { valid: true, error: null, data: normalized };
}

function slugifyNotePart(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chapter';
}

function normalizeBulkNoteRecord(record, parent) {
  const examId = record.exam_id || record.examId || parent.exam_id || parent.examId || '';
  const subject = record.subject || parent.subject || '';
  const chapterNumber = readChapterNumber(record).value;
  const explicitAccess = explicitFreeFlag(record);
  const normalizedRecord = { ...record };
  delete normalizedRecord.isFree;
  const chapterTitle = record.chapterTitle || record.chapter_title || record.title || record.chapter || `Chapter ${chapterNumber || 'unknown'}`;
  const chapterSlug = record.chapter_slug || record.chapterSlug || record.slug || slugifyNotePart(chapterTitle);
  const rawSections = Array.isArray(record.sections) ? record.sections : null;
  const formulas = Array.isArray(record.formulas) ? record.formulas : (record.formulas ? [record.formulas] : []);
  const asText = (value) => Array.isArray(value) ? value.filter(Boolean).join('\n') : (typeof value === 'string' || value?.en ? value : '');
  const sections = rawSections || [{
    heading: record.heading || chapterTitle,
    core_concept: asText(record.summary || record.core_concept),
    formulas,
    short_trick: asText(record.tricks || record.short_trick),
    exam_trap: asText(record.pyqTraps || record.pyq_traps || record.exam_trap),
  }];
  return {
    ...normalizedRecord,
    id: record.id || `${slugifyNotePart(examId)}-${slugifyNotePart(subject)}-ch${chapterNumber || 'unknown'}-${slugifyNotePart(chapterTitle)}`,
    slug: record.slug || record.id || `${slugifyNotePart(examId)}-${slugifyNotePart(subject)}-ch${chapterNumber || 'unknown'}-${slugifyNotePart(chapterTitle)}`,
    exam_id: examId,
    subject,
    chapter: chapterTitle,
    chapter_slug: chapterSlug,
    chapter_number: chapterNumber,
    content_type: 'note',
    estimated_read_mins: Number(record.estimated_read_mins || record.estimatedReadMins) || 5,
    is_free: explicitAccess !== null
      ? explicitAccess
      : chapterNumber === null ? undefined : chapterNumber <= 5,
    is_free_override: explicitAccess !== null,
    sections,
  };
}

export function validateNoteJson(rawStr, validExamIds) {
  if (!rawStr || !rawStr.trim()) return { valid: false, error: 'Paste or upload a Notes JSON file to validate.', data: null, errors: [] };
  let obj;
  try {
    obj = JSON.parse(rawStr);
  } catch (e) {
    return { valid: false, error: `JSON Syntax Error: ${e.message}`, data: null, errors: [] };
  }
  let records = obj;
  if (!Array.isArray(obj) && obj && typeof obj === 'object' && Array.isArray(obj.chapters)) {
    records = obj.chapters.map((chapter) => normalizeBulkNoteRecord(chapter, obj));
  } else if (Array.isArray(obj)) {
    records = obj.map((record) => (
      record?.summary || record?.chapterTitle || readChapterNumber(record).supplied
        ? normalizeBulkNoteRecord(record, obj)
        : record
    ));
  }
  if (Array.isArray(records)) {
    if (records.length === 0) return { valid: false, error: 'Bulk notes array cannot be empty.', data: null, errors: [] };
    const validated = [];
    const errors = [];
    const seenIds = new Set();
    for (let i = 0; i < records.length; i++) {
      const res = validateSingleNoteObject(records[i], validExamIds);
      if (!res.valid) { errors.push({ index: i, chapter: records[i]?.chapter || records[i]?.chapterTitle || `Chapter ${i + 1}`, error: res.error }); continue; }
      if (seenIds.has(res.data.id)) { errors.push({ index: i, chapter: res.data.chapter, error: `Duplicate note id "${res.data.id}".` }); continue; }
      seenIds.add(res.data.id);
      validated.push(res.data);
    }
    return { valid: errors.length === 0 && validated.length > 0, error: errors.length ? errors.map((entry) => `${entry.chapter}: ${entry.error}`).join(' · ') : null, data: validated, errors };
  }
  const result = validateSingleNoteObject(records, validExamIds);
  return { ...result, errors: result.valid ? [] : [{ index: 0, chapter: records?.chapter || 'Note', error: result.error }] };
}

// ================================================================
// DEFAULT APP STATE
// ================================================================
/**
 * Merge a remote (Supabase) list with the local one without ever dropping
 * local-only history during async hydration: remote entries win by key, then
 * any local entry the server doesn't know about is appended.
 */
