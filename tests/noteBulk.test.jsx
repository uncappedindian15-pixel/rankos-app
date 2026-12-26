import { describe, expect, it } from 'vitest';
import { validateNoteJson } from '../src/core/contentSchemas.js';
import { applyNoteAccessOverrides } from '../src/core/noteBulk.js';

const exams = ['aai-je-atc', 'afcat', 'icg-cgcat', 'upsc-cds', 'upsc-nda'];
const chapters = Array.from({ length: 6 }, (_, index) => ({
  chapterNumber: index + 1,
  chapterTitle: `Chapter ${index + 1}`,
  summary: 'Core concept',
  formulas: ['x = y'],
  tricks: 'Recall it',
  pyqTraps: 'Watch the sign',
}));

describe('bulk chapter Notes uploader validation and access tagging', () => {
  it('normalizes parent exam, chapters and sections without inferring Free access', () => {
    const result = validateNoteJson(JSON.stringify({ examId: 'afcat', subject: 'English', chapters }), exams);
    expect(result.valid).toBe(true);
    expect(result.data).toHaveLength(6);
    expect(result.data[0].chapter_number).toBe(1);
    expect(result.data[0].is_free).toBe(false);
    expect(result.data[4].is_free).toBe(false);
    expect(result.data[5].is_free).toBe(false);
    expect(result.data[0].sections[0].core_concept).toBe('Core concept');
    expect(result.data[0].slug).toBeTruthy();
  });

  it('returns clear per-chapter errors and rejects duplicate IDs', () => {
    const bad = validateNoteJson(JSON.stringify({ examId: 'afcat', subject: 'English', chapters: [{ chapterTitle: 'Missing summary' }] }), exams);
    expect(bad.valid).toBe(false);
    expect(bad.errors).toHaveLength(1);
    expect(bad.errors[0].error).toMatch(/core_concept/);
    const duplicate = validateNoteJson(JSON.stringify([chapters[0], chapters[0]].map((note) => ({
      ...note, id: 'same-note', exam_id: 'afcat', subject: 'English', chapter: note.chapterTitle,
      estimated_read_mins: 5, sections: [{ heading: 'H', core_concept: 'C', formulas: [], short_trick: 'S', exam_trap: 'T' }],
    }))), exams);
    expect(duplicate.valid).toBe(false);
    expect(duplicate.error).toMatch(/Duplicate note id/);
  });

  it('allows chapter-level overrides to promote or demote default access', () => {
    const notes = [
      { id: 'ch1', chapter_number: 1, sections: [] },
      { id: 'ch6', chapter_number: 6, sections: [] },
    ];
    const tagged = applyNoteAccessOverrides(notes, { 'ch1:0': false, 'ch6:1': true });
    expect(tagged[0].is_free).toBe(false);
    expect(tagged[1].is_free).toBe(true);
    expect(tagged[0].is_free_override).toBe(true);
    expect(tagged[1].is_free_override).toBe(true);
  });
});
