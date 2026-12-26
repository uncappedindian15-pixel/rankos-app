/**
 * RankVolt — Admin Studio 2.0 content templates + validators (Phase 4).
 *
 * Pure (no React) so node tests lock all 5 content types:
 *   block (20-Q chapter block) · pyq · mock (full) · note (short notes) · deck (flashcards)
 *
 * NOTE: the monolith deployer still validates with `core/contentSchemas.js`
 * (validateTestJson / validateNoteJson) — these samples are written to pass
 * BOTH validators. `validateByType` mirrors the same field rules so the
 * template/deck flows (and tests) can validate without importing JSX.
 */

import { explicitFreeFlag } from '../../core/pass.js';

function bilingualOk(v) {
  if (typeof v === 'string') return v.trim().length > 0;
  if (v && typeof v === 'object') {
    return typeof v.en === 'string' && v.en.trim().length > 0
      && typeof v.hi === 'string' && v.hi.trim().length > 0;
  }
  return false;
}

function parseRaw(rawStr) {
  if (!rawStr || !String(rawStr).trim()) return { ok: false, error: 'Paste or upload JSON first.' };
  try {
    return { ok: true, value: JSON.parse(rawStr) };
  } catch (e) {
    return { ok: false, error: `JSON syntax error: ${e.message}` };
  }
}

function validateTestLike(obj, validExamIds, type) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { valid: false, error: 'Each test must be a JSON object.' };
  }
  for (const field of ['id', 'exam_id', 'category', 'title', 'subject', 'topic']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) {
      return { valid: false, error: `Missing or invalid "${field}".` };
    }
  }
  if (Array.isArray(validExamIds) && validExamIds.length && !validExamIds.includes(obj.exam_id)) {
    return { valid: false, error: `Unknown exam_id "${obj.exam_id}".` };
  }
  if (type === 'pyq' && obj.category !== 'PYQ') return { valid: false, error: 'PYQ template needs category "PYQ".' };
  if ((type === 'block' || type === 'mock') && obj.category !== 'Mock') {
    return { valid: false, error: `${type === 'block' ? '20-Q Block' : 'Full Mock'} template needs category "Mock".` };
  }
  if (obj.year !== undefined && (typeof obj.year !== 'number' || obj.year < 2000 || obj.year > 2035)) {
    return { valid: false, error: '"year" must be a valid number (2000–2035).' };
  }
  if (obj.duration_minutes !== undefined && (typeof obj.duration_minutes !== 'number' || obj.duration_minutes <= 0)) {
    return { valid: false, error: '"duration_minutes" must be positive.' };
  }
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    return { valid: false, error: '"questions" must be a non-empty array.' };
  }
  for (let i = 0; i < obj.questions.length; i++) {
    const q = obj.questions[i];
    const label = `Question ${i + 1}`;
    if (!q || typeof q !== 'object') return { valid: false, error: `${label}: must be an object.` };
    if (!q.id || typeof q.id !== 'string') return { valid: false, error: `${label}: missing string "id".` };
    if (typeof q.question?.en !== 'string' || !q.question.en.trim()) return { valid: false, error: `${label}: missing "question.en".` };
    if (typeof q.question?.hi !== 'string' || !q.question.hi.trim()) return { valid: false, error: `${label}: missing "question.hi".` };
    if (!Array.isArray(q.options?.en) || q.options.en.length !== 4) return { valid: false, error: `${label}: options.en must have 4 items.` };
    if (!Array.isArray(q.options?.hi) || q.options.hi.length !== 4) return { valid: false, error: `${label}: options.hi must have 4 items.` };
    if (typeof q.correct_index !== 'number' || q.correct_index < 0 || q.correct_index > 3) {
      return { valid: false, error: `${label}: correct_index must be 0–3.` };
    }
    if (!q.solution || !bilingualOk(q.solution.short_trick) || !bilingualOk(q.solution.detailed) || !bilingualOk(q.solution.exam_trap)) {
      return { valid: false, error: `${label}: solution needs short_trick, detailed, exam_trap.` };
    }
  }
  return { valid: true, error: null, data: canonicalExplicitAccess(obj) };
}

function validateNoteLike(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { valid: false, error: 'Each note must be a JSON object.' };
  for (const field of ['id', 'exam_id', 'subject', 'chapter']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) return { valid: false, error: `Missing or invalid "${field}".` };
  }
  if (Array.isArray(validExamIds) && validExamIds.length && !validExamIds.includes(obj.exam_id)) {
    return { valid: false, error: `Unknown exam_id "${obj.exam_id}".` };
  }
  if (typeof obj.estimated_read_mins !== 'number' || obj.estimated_read_mins <= 0) {
    return { valid: false, error: '"estimated_read_mins" must be positive.' };
  }
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) return { valid: false, error: '"sections" must be a non-empty array.' };
  for (let i = 0; i < obj.sections.length; i++) {
    const s = obj.sections[i];
    const label = `Section ${i + 1}`;
    if (!bilingualOk(s?.heading)) return { valid: false, error: `${label}: missing "heading".` };
    if (!bilingualOk(s?.core_concept)) return { valid: false, error: `${label}: missing "core_concept".` };
    if (!Array.isArray(s.formulas)) return { valid: false, error: `${label}: "formulas" must be an array.` };
    if (typeof s.short_trick !== 'string' && !bilingualOk(s.short_trick)) return { valid: false, error: `${label}: missing "short_trick".` };
    if (typeof s.exam_trap !== 'string' && !bilingualOk(s.exam_trap)) return { valid: false, error: `${label}: missing "exam_trap".` };
  }
  return { valid: true, error: null, data: canonicalExplicitAccess(obj) };
}

function positiveInteger(value) {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

/** Canonicalize explicit access before an imported row can be persisted. */
function canonicalExplicitAccess(obj) {
  const explicit = explicitFreeFlag(obj);
  const next = { ...obj };
  delete next.isFree;
  if (explicit !== null) {
    next.is_free = explicit;
    next.is_free_override = true;
  }
  return next;
}

function readDeckNumber(obj) {
  const fields = ['deck_number', 'deckNumber'];
  const supplied = fields.filter((field) => (
    obj?.[field] !== undefined && obj?.[field] !== null && obj?.[field] !== ''
  ));
  if (supplied.length > 0) {
    const values = supplied.map((field) => positiveInteger(obj[field]));
    if (values.some((value) => value === null) || new Set(values).size !== 1) {
      return { supplied: true, value: null };
    }
    return { supplied: true, value: values[0] };
  }
  // A number embedded in a slug/title is not stable deck provenance.
  return { supplied: false, value: null };
}

export function validateSingleDeckObject(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { valid: false, error: 'Each deck must be a JSON object.' };
  for (const field of ['slug', 'exam_id', 'title']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) return { valid: false, error: `Missing or invalid "${field}".` };
  }
  if (Array.isArray(validExamIds) && validExamIds.length && !validExamIds.includes(obj.exam_id)) {
    return { valid: false, error: `Unknown exam_id "${obj.exam_id}".` };
  }
  if (obj.category !== undefined && !['formula', 'vocab', 'gk'].includes(obj.category)) {
    return { valid: false, error: '"category" must be formula | vocab | gk.' };
  }
  if (!Array.isArray(obj.cards) || obj.cards.length === 0) return { valid: false, error: '"cards" must be a non-empty array.' };
  for (let i = 0; i < obj.cards.length; i++) {
    const c = obj.cards[i];
    if (!c || typeof c !== 'object' || !bilingualOk(c.front) || !bilingualOk(c.back)) {
      return { valid: false, error: `Card ${i + 1}: needs "front" and "back" (string or {en, hi}).` };
    }
  }
  const deckNumberMetadata = readDeckNumber(obj);
  const deckNumber = deckNumberMetadata.value;
  return {
    valid: true,
    error: null,
    data: canonicalExplicitAccess({ ...obj, content_type: 'deck', ...(deckNumber !== null ? { deck_number: deckNumber } : {}) }),
  };
}

export function validateDeckJson(rawStr, validExamIds) {
  const parsed = parseRaw(rawStr);
  if (!parsed.ok) return { valid: false, error: parsed.error, data: null };
  const list = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  if (list.length === 0) return { valid: false, error: 'Deck array cannot be empty.', data: null };
  const seen = new Set();
  const validated = [];
  for (let i = 0; i < list.length; i++) {
    const res = validateSingleDeckObject(list[i], validExamIds);
    if (!res.valid) return { valid: false, error: `Deck #${i + 1} -> ${res.error}`, data: null };
    const key = `${res.data.exam_id}__${res.data.slug}`;
    if (seen.has(key)) return { valid: false, error: `Duplicate deck "${key}".`, data: null };
    seen.add(key);
    // deck_number is not a live flashcard_decks column. Only an explicit stable
    // numeric alias may drive the legacy starter rule. Array order, slugs, and
    // titles are never access signals; an unnumbered deck stays absent so the
    // database's paid-by-default flag remains authoritative.
    const deckNumberMetadata = readDeckNumber(res.data);
    const deckNumber = deckNumberMetadata.value;
    const hasExplicitFlag = typeof res.data.is_free === 'boolean';
    // A supplied malformed/conflicting number is not a missing number: do not
    // infer a number from its slug/title or manufacture a free flag for it.
    const canInfer = !deckNumberMetadata.supplied || deckNumber !== null;
    validated.push({
      ...res.data,
      ...(deckNumber !== null ? { deck_number: deckNumber } : {}),
      is_free: hasExplicitFlag ? res.data.is_free : (canInfer && deckNumber !== null ? deckNumber <= 2 : undefined),
      is_free_override: hasExplicitFlag,
    });
  }
  return { valid: true, error: null, data: validated };
}

const TYPE_ALIASES = {
  block: 'block', blocks: 'block', chapter_block: 'block', '20q': 'block',
  pyq: 'pyq', mock: 'mock', full: 'mock', full_mock: 'mock',
  note: 'note', notes: 'note', deck: 'deck', decks: 'deck', flashcard: 'deck', flashcards: 'deck',
};

export function normalizeContentType(type) {
  return TYPE_ALIASES[String(type || '').trim().toLowerCase()] || null;
}

/** Validate raw JSON for one of the 5 content types. Arrays supported for all. */
export function validateByType(type, rawStr, validExamIds) {
  const t = normalizeContentType(type);
  if (!t) return { valid: false, error: `Unknown content type "${type}".`, data: null };
  if (t === 'deck') return validateDeckJson(rawStr, validExamIds);
  const parsed = parseRaw(rawStr);
  if (!parsed.ok) return { valid: false, error: parsed.error, data: null };
  const list = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  if (list.length === 0) return { valid: false, error: 'Array cannot be empty.', data: null };
  const fn = t === 'note' ? validateNoteLike : (obj) => validateTestLike(obj, validExamIds, t);
  const seen = new Set();
  const validated = [];
  for (let i = 0; i < list.length; i++) {
    const res = fn(list[i], validExamIds);
    if (!res.valid) return { valid: false, error: `Item #${i + 1} -> ${res.error}`, data: null };
    const id = res.data.id || res.data.slug;
    if (id && seen.has(id)) return { valid: false, error: `Duplicate id "${id}".`, data: null };
    if (id) seen.add(id);
    validated.push(res.data);
  }
  return { valid: true, error: null, data: validated };
}

// ---------------------------------------------------------------------------
// Sample templates (one click copy/paste in Admin Studio 2.0)
// ---------------------------------------------------------------------------

function sampleQuestion(id, en, hi, enOpts, hiOpts, correctIndex) {
  return {
    id,
    question: { en, hi },
    options: { en: enOpts, hi: hiOpts },
    correct_index: correctIndex,
    solution: {
      short_trick: 'Trick EN (10-second method). / ट्रिक हिंदी विधि।',
      detailed: 'Step-by-step solution EN. / चरणबद्ध हल हिंदी।',
      exam_trap: 'Common trap EN. / आम परीक्षा जाल हिंदी।',
    },
  };
}

export const SAMPLE_TEMPLATES = {
  block: {
    label: '20-Q Block',
    json: {
      id: 'aai-phy-emwaves-b1',
      exam_id: 'aai-je-atc',
      category: 'Mock',
      mock_type: 'chapter',
      content_type: 'block',
      block_number: 1,
      title: 'AAI JE · Physics · Electromagnetic Waves · Block 1',
      subject: 'Physics',
      topic: 'Electromagnetic Waves',
      chapter: 'Electromagnetic Waves',
      year: 2026,
      duration_minutes: 24,
      is_free: true,
      cutoff_benchmark: null,
      questions: [
        sampleQuestion('q1', 'The EM wave spectrum in increasing frequency order is:', 'आवृत्ति के बढ़ते क्रम में विद्युतचुंबकीय तरंग स्पेक्ट्रम है:',
          ['Radio, Microwave, IR, Visible, UV, X-ray, Gamma', 'Gamma, X-ray, UV, Visible, IR, Microwave, Radio', 'IR, Visible, UV, X-ray, Microwave, Radio, Gamma', 'Visible, IR, UV, Microwave, Radio, X-ray, Gamma'], ['रेडियो, माइक्रोवेव, IR, दृश्य, UV, X-किरण, गामा', 'गामा, X-किरण, UV, दृश्य, IR, माइक्रोवेव, रेडियो', 'IR, दृश्य, UV, X-किरण, माइक्रोवेव, रेडियो, गामा', 'दृश्य, IR, UV, माइक्रोवेव, रेडियो, X-किरण, गामा'], 0),
      ],
    },
  },
  pyq: {
    label: 'PYQ Paper',
    json: {
      id: 'nda-gat-2024-s1',
      exam_id: 'upsc-nda',
      category: 'PYQ',
      pyq_type: 'full',
      content_type: 'pyq_full',
      title: 'NDA Gat 2024 · Shift 1 (Full Paper)',
      subject: 'General Ability Test',
      topic: 'Full Paper',
      year: 2024,
      shift_label: 'Shift 1',
      duration_minutes: 150,
      is_free: true,
      starter_paper: true,
      cutoff_benchmark: 380,
      questions: [
        sampleQuestion('q1', 'Which organelle is known as the powerhouse of the cell?', 'किस कोशिकांग को कोशिका का पावरहाउस कहा जाता है?',
          ['Mitochondria', 'Ribosome', 'Golgi apparatus', 'Nucleus'], ['माइटोकॉन्ड्रिया', 'राइबोसोम', 'गॉल्जी उपकरण', 'केंद्रक'], 0),
      ],
    },
  },
  mock: {
    label: 'Full Mock',
    json: {
      id: 'afcat-mock-01',
      exam_id: 'afcat',
      category: 'Mock',
      mock_type: 'full',
      content_type: 'mock_full',
      title: 'AFCAT Full Mock 01',
      subject: 'General Aptitude',
      topic: 'Full Mock',
      year: 2026,
      duration_minutes: 120,
      is_free: true,
      mock_number: 1,
      cutoff_benchmark: 165,
      questions: [
        sampleQuestion('q1', 'If x : 3 = 12 : 18, then x equals:', 'यदि x : 3 = 12 : 18 है, तो x बराबर है:',
          ['2', '3', '4', '6'], ['2', '3', '4', '6'], 0),
      ],
    },
  },
  note: {
    label: 'Short Note',
    json: {
      id: 'afcat-eng-error-spotting',
      exam_id: 'afcat',
      subject: 'English',
      chapter: 'Error Spotting',
      estimated_read_mins: 6,
      is_free: true,
      sections: [
        {
          heading: 'Subject–Verb Agreement Traps',
          core_concept: 'The verb agrees with the NEAREST subject noun, not the long phrase in between. $S \\times V$ — find the head noun first.',
          formulas: ['"The quality of the mangoes ___ good." → was (head noun: quality)'],
          short_trick: 'Cover everything between subject and verb with your hand. Read the remaining skeleton.',
          exam_trap: 'AFCAT loves "one of the boys who ___" — relative pronoun agrees with boys (plural).',
        },
      ],
    },
  },
  deck: {
    label: 'Flashcard Deck',
    json: {
      slug: 'afcat-formula-sprint',
      exam_id: 'afcat',
      title: 'AFCAT Formula Sprint',
      subject: 'Numerical Ability',
      category: 'formula',
      deck_number: 1,
      is_free: true,
      cards: [
        { front: 'Sum of first n natural numbers?', back: 'Sₙ = n(n+1)/2' },
        { front: '(a + b)² = ?', back: 'a² + 2ab + b²' },
        { front: { en: 'Area of a sector (θ in degrees)?', hi: 'त्रिज्यखंड का क्षेत्रफल (θ डिग्री में)?' }, back: { en: '(θ/360°) × πr²', hi: '(θ/360°) × πr²' } },
      ],
    },
  },
};

export function templateToString(type) {
  const tpl = SAMPLE_TEMPLATES[normalizeContentType(type)];
  return tpl ? JSON.stringify(tpl.json, null, 2) : '';
}
