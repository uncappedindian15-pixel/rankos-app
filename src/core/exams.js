/**
 * RankVolt — THE 5-EXAM REGISTRY (single source of truth, Phase 1 lock).
 *
 * RankVolt v2 supports ONLY these defence & aviation officer exams.
 * Every screen, picker, validator and admin surface reads exam identity,
 * papers and marking from here — never hard-code exam lists elsewhere.
 *
 * Marking is defined per PAPER. Stored per-test marks
 * (tests.positive_marks / negative_marks + sections_meta) remain
 * authoritative when present; this registry is the fallback.
 */

// ---------------------------------------------------------------------------
// Papers (per exam). `id` is stored on tests.paper / sections_meta when set.
// ---------------------------------------------------------------------------

export const PAPERS = {
  'aai-je-atc': [
    { id: 'aai-je-atc', name: 'AAI JE (ATC) Paper', questions: 120, minutes: 120, positive: 1, negative: 0 },
  ],
  afcat: [
    { id: 'afcat', name: 'AFCAT Paper', questions: 100, minutes: 120, positive: 3, negative: 1 },
  ],
  'icg-cgcat': [
    { id: 'icg-cgcat', name: 'ICG AC (CGCAT) Paper', questions: 100, minutes: 120, positive: 4, negative: 1 },
  ],
  // Real UPSC CDS: Eng & GK are 120 Qs for 100 marks (+0.833/-0.278); Maths is 100 Qs for 100 (+1/-0.333).
  'upsc-cds': [
    { id: 'cds-eng', subjects: ['English'], name: 'English', questions: 120, minutes: 120, positive: 0.833, negative: 0.278 },
    { id: 'cds-gk', subjects: ['General Knowledge'], name: 'General Knowledge', questions: 120, minutes: 120, positive: 0.833, negative: 0.278 },
    { id: 'cds-maths', subjects: ['Elementary Mathematics'], name: 'Elementary Mathematics', questions: 100, minutes: 120, positive: 1, negative: 0.333 },
  ],
  'upsc-nda': [
    { id: 'nda-maths', subjects: ['Mathematics'], name: 'Mathematics', questions: 120, minutes: 150, positive: 2.5, negative: 0.83 },
    { id: 'nda-gat', subjects: ['General Ability Test'], name: 'General Ability Test', questions: 150, minutes: 150, positive: 4, negative: 1.33 },
  ],
};

/**
 * Syllabus summary per exam (subjects + chapter counts). Must mirror the
 * registries in core/syllabi.js (enforced by tests/syllabusRegistry.test.js).
 * AFCAT / ICG / CDS / NDA lists were audited against published syllabi and PYQ
 * topics (Dec 2026); they stay 'draft' until the owner confirms them.
 */
export const SYLLABUS_SUMMARY = {
  'aai-je-atc': {
    status: 'live',
    subjects: [
      { name: 'Physics', chapters: 28 },
      { name: 'Maths', chapters: 25 },
      { name: 'English', chapters: 8 },
      { name: 'Reasoning', chapters: 12 },
      { name: 'Quant', chapters: 12 },
      { name: 'GK', chapters: 9 },
    ],
    totalChapters: 94,
    note: '10+2 NCERT pattern · 5 sets × 20 Qs per chapter',
  },
  afcat: {
    status: 'draft',
    subjects: [
      { name: 'General Awareness', chapters: 14 },
      { name: 'Verbal Ability in English', chapters: 13 },
      { name: 'Numerical Ability & Reasoning', chapters: 19 },
      { name: 'Military Aptitude Test', chapters: 12 },
    ],
    totalChapters: 58,
    setsPerChapter: 4,
    note: 'Single 100-Q paper · English medium · 4 sets × 20 Qs per chapter',
  },
  'icg-cgcat': {
    status: 'live',
    subjects: [
      { name: 'English', chapters: 11 },
      { name: 'Reasoning & Numerical Ability', chapters: 13 },
      { name: 'General Science & Mathematical Aptitude', chapters: 22 },
      { name: 'General Knowledge', chapters: 14 },
    ],
    totalChapters: 60,
    setsPerChapter: 2,
    note: 'Official 4 sections · 2 sets × 20 Qs per chapter',
  },
  'upsc-cds': {
    status: 'draft',
    subjects: [
      { name: 'English', chapters: 17 },
      { name: 'General Knowledge', chapters: 18 },
      { name: 'Elementary Mathematics', chapters: 16 },
    ],
    totalChapters: 51,
    note: 'IMA/INA/AFA = 3 papers · OTA = English + GK only',
  },
  'upsc-nda': {
    status: 'draft',
    subjects: [
      { name: 'Mathematics', chapters: 18 },
      { name: 'General Ability Test', chapters: 24 },
    ],
    totalChapters: 42,
    note: 'Maths 120 Qs + GAT 150 Qs · 2.5 hrs each',
  },
};

// ---------------------------------------------------------------------------
// The 5 exams (order = launch/display priority)
// ---------------------------------------------------------------------------

export const EXAMS = [
  {
    id: 'aai-je-atc',
    name: 'AAI JE (ATC)',
    short: 'AAI ATC',
    fullName: 'Airports Authority of India — Junior Executive (Air Traffic Control)',
    category: 'Defence & Aviation',
    status: 'LIVE',
    accent: '#0284C7',
    tagline: '120 Qs · 120 min · +1 / 0 · 10+2 NCERT',
    papers: PAPERS['aai-je-atc'],
    tracks: null,
  },
  {
    id: 'afcat',
    name: 'AFCAT',
    short: 'AFCAT',
    fullName: 'Air Force Common Admission Test',
    category: 'Defence & Aviation',
    status: 'LIVE',
    accent: '#2563EB',
    tagline: '100 Qs · 120 min · +3 / −1',
    papers: PAPERS.afcat,
    tracks: null,
  },
  {
    id: 'icg-cgcat',
    name: 'ICG AC (CGCAT)',
    short: 'ICG AC',
    fullName: 'Indian Coast Guard — Assistant Commandant (CGCAT)',
    category: 'Defence & Aviation',
    status: 'LIVE',
    accent: '#0891B2',
    tagline: '100 Qs · 120 min · +4 / −1',
    papers: PAPERS['icg-cgcat'],
    tracks: null,
  },
  {
    id: 'upsc-cds',
    name: 'UPSC CDS',
    short: 'CDS',
    fullName: 'Combined Defence Services Examination',
    category: 'Defence & Aviation',
    status: 'LIVE',
    accent: '#1D4ED8',
    tagline: 'Eng 120 (+0.833/−0.278) · GK 120 · Maths 100 (+1/−0.333)',
    papers: PAPERS['upsc-cds'],
    tracks: ['IMA', 'INA', 'AFA', 'OTA'],
  },
  {
    id: 'upsc-nda',
    name: 'UPSC NDA',
    short: 'NDA',
    fullName: 'National Defence Academy & Naval Academy Examination',
    category: 'Defence & Aviation',
    status: 'LIVE',
    accent: '#0F766E',
    tagline: 'Maths 120 (+2.5/−0.83) · GAT 150 (+4/−1.33) · 2.5 hrs each',
    papers: PAPERS['upsc-nda'],
    tracks: ['NDA', 'NA'],
  },
];

export const EXAM_IDS = EXAMS.map((e) => e.id);

export const EXAM_CATEGORIES = ['All', 'Defence & Aviation'];

export function isV2ExamId(id) {
  return EXAM_IDS.includes(String(id || ''));
}

export function needsExamSelection(profile) {
  const id = profile?.selectedExam ?? profile?.selected_exam ?? null;
  return !isV2ExamId(id);
}

export function getExamById(id) {
  return EXAMS.find((e) => e.id === id) || null;
}

/** Exam-level default marking = first paper (single-paper exams) — prefer resolveMarking(). */
export function getExamMarking(examId) {
  const papers = PAPERS[examId];
  if (!papers || papers.length === 0) return { positive: 1, negative: 0 };
  const p = papers[0];
  return { positive: p.positive, negative: p.negative };
}

/** Per-paper marking by paper id (falls back to the exam's first paper). */
export function getPaperMarking(examId, paperId) {
  const papers = PAPERS[examId] || [];
  const paper = papers.find((p) => p.id === paperId) || papers[0];
  if (!paper) return { positive: 1, negative: 0 };
  return { positive: paper.positive, negative: paper.negative };
}

/** Exams whose real paper is English only; the app still offers Hindi for practice. */
export const ENGLISH_ONLY_PAPER_NOTE = {
  // Official: AFCAT 01/2027 notification, para 8.1.3 ("will be in English only").
  afcat: 'आपका असली AFCAT पेपर केवल English में आता है (official). यहाँ Hindi सिर्फ़ समझने के लिए है. The official AFCAT paper is in English only.',
  'icg-cgcat': 'आपका असली पेपर केवल English में आएगा (official). यहाँ Hindi सिर्फ़ समझने के लिए है. The official CGCAT paper is in English only.',
};
