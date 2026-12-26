import { describe, expect, it } from 'vitest';
import { SAMPLE_TEMPLATES } from '../src/features/admin/adminTemplates.js';
import { validateNoteJson, validateTestJson } from '../src/core/contentSchemas.js';
import { applyNoteAccessOverrides } from '../src/core/noteBulk.js';

const exams = ['aai-je-atc', 'afcat', 'icg-cgcat', 'upsc-cds', 'upsc-nda'];

describe('content access inference', () => {
  it('does not make generated chapter-bundle sets free from array position', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const result = validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      category: 'Mock',
      mock_type: 'chapter',
      sets: [{ questions: [question] }, { questions: [question] }],
    }), exams);
    expect(result.valid).toBe(true);
    expect(result.data.map((item) => item.is_free)).toEqual([false, false]);
    expect(result.data.map((item) => item.is_free_override)).toEqual([false, false]);
  });

  it('does not make auto-split sets free from their generated order', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const result = validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      category: 'Mock',
      mock_type: 'chapter',
      auto_split_sets: true,
      questions_per_set: 1,
      questions: [question, question],
    }), exams);
    expect(result.valid).toBe(true);
    expect(result.data.map((item) => item.is_free)).toEqual([false, false]);
  });

  it('fails closed for invalid stable chapter numbers', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const bundle = validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      chapter_number: true,
      category: 'Mock',
      mock_type: 'chapter',
      sets: [{ set_number: 1, questions: [question] }],
    }), exams);
    expect(bundle.valid).toBe(true);
    expect(bundle.data[0].is_free).toBe(false);

    const notes = validateNoteJson(JSON.stringify({
      exam_id: 'afcat',
      subject: 'English',
      chapters: [{
        chapter_number: -1,
        chapterTitle: 'Invalid chapter number',
        summary: 'Core concept',
        formulas: [],
        tricks: 'Recall it',
        pyqTraps: 'Watch it',
      }],
    }), exams);
    expect(notes.valid).toBe(true);
    expect(notes.data[0].chapter_number).toBeNull();
    expect(notes.data[0].is_free).toBeUndefined();
  });

  it('uses stable chapterNumber aliases but never registry position', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const base = {
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      category: 'Mock',
      mock_type: 'chapter',
    };
    const aliased = validateTestJson(JSON.stringify({
      ...base,
      chapterNumber: 1,
      sets: [{ set_number: 1, questions: [question] }],
    }), exams);
    expect(aliased.valid).toBe(true);
    expect(aliased.data[0].is_free).toBe(true);

    const registryPosition = validateTestJson(JSON.stringify({
      ...base,
      sets: [{ set_number: 1, questions: [question] }],
    }), exams);
    expect(registryPosition.valid).toBe(true);
    expect(registryPosition.data[0].is_free).toBe(false);

    const malformedAlias = validateTestJson(JSON.stringify({
      ...base,
      chapterNumber: true,
      sets: [{ set_number: 1, questions: [question] }],
    }), exams);
    expect(malformedAlias.valid).toBe(true);
    expect(malformedAlias.data[0].is_free).toBe(false);
  });

  it('applies strict chapter aliases to single tests without registry-order inference', () => {
    const base = { ...SAMPLE_TEMPLATES.block.json, is_free: undefined };
    const validate = (metadata) => validateTestJson(JSON.stringify({ ...base, ...metadata }), exams);
    for (const metadata of [{ chapterNumber: 1 }, { chapter_no: 1 }, { chapterNo: 1 }]) {
      const result = validate(metadata);
      expect(result.valid).toBe(true);
      expect(result.data.is_free).toBe(true);
    }
    for (const metadata of [
      {},
      { chapter_number: 1, chapterNumber: 6 },
      { chapter_no: true, chapterNo: 1 },
    ]) {
      const result = validate(metadata);
      expect(result.valid).toBe(true);
      expect(result.data.is_free).toBe(false);
    }
  });

  it('accepts agreeing chapter aliases and rejects conflicting or malformed aliases', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const makeBundle = (metadata) => validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      category: 'Mock',
      mock_type: 'chapter',
      ...metadata,
      sets: [{ set_number: 1, questions: [question] }],
    }), exams);

    for (const metadata of [
      { chapter_no: 1 },
      { chapterNo: '1' },
      { chapter_number: 1, chapterNumber: 1 },
    ]) {
      const result = makeBundle(metadata);
      expect(result.valid).toBe(true);
      expect(result.data[0].is_free).toBe(true);
    }
    for (const metadata of [
      { chapter_number: 1, chapterNumber: 6 },
      { chapter_no: true, chapterNo: 1 },
      { chapter_number: 'not-a-number' },
    ]) {
      const result = makeBundle(metadata);
      expect(result.valid).toBe(true);
      expect(result.data[0].is_free).toBe(false);
    }
    // An explicit administrator boolean still wins over ambiguous fallback metadata.
    const explicit = makeBundle({ chapter_number: 1, chapterNumber: 6, is_free: true });
    expect(explicit.data[0].is_free).toBe(true);
    expect(explicit.data[0].is_free_override).toBe(true);
  });

  it('does not turn title or ID ordinals and generated set positions into provenance', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const base = {
      ...SAMPLE_TEMPLATES.block.json,
      is_free: undefined,
      block_number: undefined,
      set_number: undefined,
      chapterNumber: 1,
    };
    const fromIdentity = validateTestJson(JSON.stringify({
      ...base,
      id: 'aai-phy-emwaves-set-1',
      title: 'AAI JE · Physics · Block 1',
    }), exams);
    expect(fromIdentity.valid).toBe(true);
    expect(fromIdentity.data.block_number).toBeUndefined();
    expect(fromIdentity.data.is_free).toBe(false);

    const generated = validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      chapterNumber: 1,
      category: 'Mock',
      mock_type: 'chapter',
      auto_split_sets: true,
      questions: [question, question],
      questions_per_set: 1,
    }), exams);
    expect(generated.valid, generated.error).toBe(true);
    expect(generated.data.map((item) => item.block_number)).toEqual([undefined, undefined]);
    expect(generated.data.map((item) => item.set_number)).toEqual([undefined, undefined]);
    expect(generated.data.map((item) => item.is_free)).toEqual([false, false]);

    const conflicting = validateTestJson(JSON.stringify({
      ...base,
      block_number: 1,
      blockNumber: 2,
    }), exams);
    expect(conflicting.valid).toBe(true);
    expect(conflicting.data.is_free).toBe(false);
  });

  it('leaves unnumbered bulk notes without a free inference', () => {
    const result = validateNoteJson(JSON.stringify({
      exam_id: 'afcat',
      subject: 'English',
      chapters: [{
        chapterTitle: 'Unnumbered chapter',
        summary: 'Core concept',
        formulas: [],
        tricks: 'Recall it',
        pyqTraps: 'Watch it',
      }],
    }), exams);
    expect(result.valid).toBe(true);
    expect(result.data[0].chapter_number).toBeNull();
    expect(result.data[0].is_free).toBeUndefined();
    expect(applyNoteAccessOverrides(result.data)[0].is_free).toBe(false);

    const indexed = validateNoteJson(JSON.stringify({
      exam_id: 'afcat',
      subject: 'English',
      chapters: [{
        chapter_index: 0,
        chapterTitle: 'Index is not provenance',
        summary: 'Core concept',
        formulas: [],
        tricks: 'Recall it',
        pyqTraps: 'Watch it',
      }],
    }), exams);
    expect(indexed.valid).toBe(true);
    expect(indexed.data[0].chapter_number).toBeNull();
    expect(indexed.data[0].is_free).toBeUndefined();
  });

  it('canonicalizes conflicting explicit flags and never inherits a permissive parent flag', () => {
    const question = SAMPLE_TEMPLATES.block.json.questions[0];
    const single = validateTestJson(JSON.stringify({
      ...SAMPLE_TEMPLATES.block.json,
      is_free: true,
      isFree: false,
    }), exams);
    expect(single.valid).toBe(true);
    expect(single.data.is_free).toBe(false);
    expect(single.data.isFree).toBeUndefined();

    const bundled = validateTestJson(JSON.stringify({
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Electromagnetic Waves',
      category: 'Mock',
      mock_type: 'chapter',
      is_free: true,
      sets: [{ set_number: 1, is_free: true, isFree: false, questions: [question] }],
    }), exams);
    expect(bundled.valid).toBe(true);
    expect(bundled.data[0].is_free).toBe(false);
    expect(bundled.data[0].isFree).toBeUndefined();
  });
});
