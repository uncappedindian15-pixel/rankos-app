/**
 * RankVolt — Phase 4 Admin Studio templates + 5-type validators (node:test).
 * Each sample must validate under its own type; broken variants must fail.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_TEMPLATES, templateToString, validateByType, validateDeckJson, normalizeContentType,
} from '../src/features/admin/adminTemplates.js';

const EXAM_IDS = ['aai-je-atc', 'afcat', 'icg-cgcat', 'upsc-cds', 'upsc-nda'];

test('all 5 sample templates exist, parse, and validate under their own type', () => {
  for (const type of ['block', 'pyq', 'mock', 'note', 'deck']) {
    const raw = templateToString(type);
    assert.ok(raw.length > 50, `${type} template too small`);
    const res = validateByType(type, raw, EXAM_IDS);
    assert.equal(res.valid, true, `${type}: ${res.error}`);
    assert.equal(res.data.length, 1);
  }
});

test('type aliases normalize (upload / 20q / flashcards)', () => {
  assert.equal(normalizeContentType('20q'), 'block');
  assert.equal(normalizeContentType('flashcards'), 'deck');
  assert.equal(normalizeContentType('notes'), 'note');
  assert.equal(normalizeContentType('bogus'), null);
});

test('validators reject wrong-category and broken payloads', () => {
  // PYQ sample must NOT pass as a block (category mismatch)
  assert.equal(validateByType('block', templateToString('pyq'), EXAM_IDS).valid, false);
  // unknown exam
  const badExam = { ...SAMPLE_TEMPLATES.deck.json, exam_id: 'ssc-cgl' };
  assert.equal(validateDeckJson(JSON.stringify(badExam), EXAM_IDS).valid, false);
  // deck without cards
  const noCards = { ...SAMPLE_TEMPLATES.deck.json, cards: [] };
  assert.equal(validateDeckJson(JSON.stringify(noCards), EXAM_IDS).valid, false);
  // card missing back
  const badCard = { ...SAMPLE_TEMPLATES.deck.json, cards: [{ front: 'Q?' }] };
  assert.equal(validateDeckJson(JSON.stringify(badCard), EXAM_IDS).valid, false);
  // note without sections
  const badNote = { ...SAMPLE_TEMPLATES.note.json, sections: [] };
  assert.equal(validateByType('note', JSON.stringify(badNote), EXAM_IDS).valid, false);
  // test question with 3 options
  const badQ = JSON.parse(templateToString('mock'));
  badQ.questions[0].options.en = ['a', 'b', 'c'];
  assert.equal(validateByType('mock', JSON.stringify(badQ), EXAM_IDS).valid, false);
  // garbage + empty
  assert.equal(validateByType('deck', '{oops', EXAM_IDS).valid, false);
  assert.equal(validateByType('note', '', EXAM_IDS).valid, false);
  assert.equal(validateByType('nonsense', '{}', EXAM_IDS).valid, false);
});

test('deck imports never infer access from array position and keep explicit overrides', () => {
  const base = SAMPLE_TEMPLATES.deck.json;
  const unnumbered = (slug) => {
    const deck = { ...base, slug, deck_number: undefined, is_free: undefined };
    return deck;
  };
  const starters = validateDeckJson(JSON.stringify([
    unnumbered('starter-one'),
    unnumbered('starter-two'),
    unnumbered('starter-three'),
  ]), EXAM_IDS);
  assert.equal(starters.valid, true);
  assert.deepEqual(starters.data.map((deck) => deck.deck_number), [undefined, undefined, undefined]);
  assert.deepEqual(starters.data.map((deck) => deck.is_free), [undefined, undefined, undefined]);

  const numbered = validateDeckJson(JSON.stringify([
    { ...base, slug: 'deck-1', deck_number: 1, is_free: undefined },
    { ...base, slug: 'deck-3', deck_number: 3, is_free: undefined },
  ]), EXAM_IDS);
  assert.equal(numbered.valid, true);
  assert.deepEqual(numbered.data.map((deck) => deck.deck_number), [1, 3]);
  assert.deepEqual(numbered.data.map((deck) => deck.is_free), [true, false]);

  const overrides = validateDeckJson(JSON.stringify([
    { ...base, slug: 'explicit-paid', deck_number: 1, is_free: false },
    { ...base, slug: 'explicit-free', deck_number: 3, is_free: true },
  ]), EXAM_IDS);
  assert.equal(overrides.valid, true);
  assert.deepEqual(overrides.data.map((deck) => deck.is_free), [false, true]);

  const invalidNumbers = validateDeckJson(JSON.stringify([-1, 0, 1.5, true].map((deck_number, index) => ({
    ...base,
    slug: `deck-${index + 1}`,
    deck_number,
    is_free: undefined,
  }))), EXAM_IDS);
  assert.equal(invalidNumbers.valid, true);
  assert.deepEqual(invalidNumbers.data.map((deck) => deck.is_free), [undefined, undefined, undefined, undefined]);

  const conflicting = validateDeckJson(JSON.stringify([
    { ...base, slug: 'deck-1', deck_number: 1, deckNumber: 3, is_free: undefined },
    { ...base, slug: 'deck-2', deck_number: 'bad', deckNumber: 2, is_free: undefined },
  ]), EXAM_IDS);
  assert.equal(conflicting.valid, true);
  assert.deepEqual(conflicting.data.map((deck) => deck.is_free), [undefined, undefined]);
});

test('deck imports canonicalize conflicting flags and ignore generic item ordinals', () => {
  const base = SAMPLE_TEMPLATES.deck.json;
  const conflicting = validateDeckJson(JSON.stringify([
    { ...base, is_free: true, isFree: false },
  ]), EXAM_IDS);
  assert.equal(conflicting.valid, true);
  assert.equal(conflicting.data[0].is_free, false);
  assert.equal(conflicting.data[0].isFree, undefined);

  const indexed = validateDeckJson(JSON.stringify([
    { ...base, deck_number: undefined, is_free: undefined, itemNumber: 1 },
  ]), EXAM_IDS);
  assert.equal(indexed.valid, true);
  assert.equal(indexed.data[0].deck_number, undefined);
  assert.equal(indexed.data[0].is_free, undefined);
});

test('bulk arrays validate and duplicates are rejected', () => {
  const deck = SAMPLE_TEMPLATES.deck.json;
  const bulk = validateDeckJson(JSON.stringify([deck, { ...deck, slug: 'second-deck' }]), EXAM_IDS);
  assert.equal(bulk.valid, true);
  assert.equal(bulk.data.length, 2);
  const dup = validateDeckJson(JSON.stringify([deck, deck]), EXAM_IDS);
  assert.equal(dup.valid, false);
});
