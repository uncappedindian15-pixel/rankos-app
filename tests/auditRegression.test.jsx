import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { mapNoteRow, mapTestRow } from '../src/services/backend.js';
import { filterDecksForAccess, mapDeckRow } from '../src/data/decks.js';
import { isFreeTest } from '../src/core/testAccess.js';
import { SculptedEmptyState } from '../src/design-system/primitives.jsx';
import { SculptedEmptyState as UltraSculptedEmptyState } from '../src/ultra/motion.jsx';
import { PassActivatedModal } from '../src/features/pass/PassActivatedModal.jsx';

afterEach(() => cleanup());

describe('catalog row mapping keeps access metadata authoritative', () => {
  it('does not let stale note JSON override relational routing or access fields', () => {
    const note = mapNoteRow({
      id: 'note-1',
      slug: 'physics-1',
      exam_id: 'aai-je-atc',
      subject: 'Physics',
      chapter: 'Magnetic Effects',
      title: 'Magnetic Effects — Notes',
      version: 2,
      is_free: false,
      is_published: true,
      content_json: {
        exam_id: 'stale-exam',
        title: 'Stale title',
        is_free: true,
        sections: [{ title: 'Current section' }],
      },
    });

    expect(note.exam_id).toBe('aai-je-atc');
    expect(note.title).toBe('Magnetic Effects — Notes');
    expect(note.is_free).toBe(false);
    expect(note.sections).toEqual([{ title: 'Current section' }]);
  });

  it('fails closed when a relational note flag is absent instead of trusting JSON', () => {
    const note = mapNoteRow({
      id: 'note-legacy',
      content_json: { is_free: true, isFree: true, is_published: true, chapter_number: 6 },
    });
    expect(note.is_free).toBe(false);
    expect(note.isFree).toBeUndefined();
  });

  it('fails closed when a test flag is absent instead of using starter inference', () => {
    const test = mapTestRow({
      id: 'mock-1',
      category: 'Mock',
      content_type: 'mock_full',
      title: 'Mock 1',
    });
    expect(test.is_free).toBeUndefined();
    expect(isFreeTest(test)).toBe(false);
  });

  it('keeps an explicit false test flag authoritative over starter inference', () => {
    const test = mapTestRow({
      id: 'mock-1',
      category: 'Mock',
      content_type: 'mock_full',
      title: 'Mock 1',
      is_free: false,
    });
    expect(isFreeTest(test)).toBe(false);
  });

  it('does not turn an absent deck flag into free starter access', () => {
    const deck = mapDeckRow({ id: 'deck-1', cards_json: [] });
    expect(deck.is_free).toBe(false);
    expect(isFreeTest(deck)).toBe(false);
  });

  it('filters cached paid decks for free users but keeps them for Pass holders', () => {
    const decks = [
      { id: 'free-deck', is_free: true, is_published: true, cards: [{ id: 'c1' }] },
      { id: 'paid-deck', is_free: false, isFree: true, is_published: true, cards: [{ id: 'c2' }] },
    ];
    expect(filterDecksForAccess(decks, 'free').map((deck) => deck.id)).toEqual(['free-deck']);
    expect(filterDecksForAccess(decks, 'pass').map((deck) => deck.id)).toEqual(['free-deck', 'paid-deck']);
  });

  it('does not synthesize deck numbers or free access from row positions', () => {
    const decks = [
      mapDeckRow({ id: 'deck-a', is_published: true, cards_json: [] }),
      mapDeckRow({ id: 'deck-b', is_free: false, is_published: true, cards_json: [] }, 1),
      mapDeckRow({ id: 'deck-c', is_published: true, cards_json: [] }, 2),
    ];
    expect(decks.every((deck) => deck.deck_number === undefined)).toBe(true);
    expect(filterDecksForAccess(decks, 'free')).toEqual([]);
  });

  it('uses explicit deck flags instead of slugs or filtered positions', () => {
    const decks = [
      mapDeckRow({ id: 'third', slug: 'deck-3', is_free: false, is_published: true, cards_json: [] }),
      mapDeckRow({ id: 'first', slug: 'deck-1', is_free: true, is_published: true, cards_json: [] }),
      mapDeckRow({ id: 'unknown', slug: 'deck-2', is_published: true, cards_json: [] }),
    ];
    expect(filterDecksForAccess(decks, 'free').map((deck) => deck.id)).toEqual(['first']);
  });

  it('fails closed for unknown access keys and never restores unpublished decks', () => {
    const decks = [
      { id: 'paid', is_free: false, is_published: true },
      { id: 'draft', is_free: true, is_published: false },
    ];
    expect(filterDecksForAccess(decks, 'unexpected-tier')).toEqual([]);
    expect(filterDecksForAccess(decks, 'pass').map((deck) => deck.id)).toEqual(['paid']);
  });
});

describe('empty-state and activation modal regressions', () => {
  it('renders body copy while keeping explicit description precedence', () => {
    expect(UltraSculptedEmptyState).toBe(SculptedEmptyState);
    const { rerender } = render(<SculptedEmptyState title="Empty" body="Body explanation" />);
    expect(screen.getByText('Body explanation')).toBeTruthy();

    rerender(<SculptedEmptyState title="Empty" body="Body explanation" description="Description explanation" />);
    expect(screen.getByText('Description explanation')).toBeTruthy();
    expect(screen.queryByText('Body explanation')).toBeNull();
  });

  it('supports an optional close action on the Pass activation dialog', () => {
    const onClose = vi.fn();
    render(
      <PassActivatedModal
        activation={{ planId: 'pass_3m', endsAt: '2027-03-25T00:00:00.000Z' }}
        onStartStudying={() => {}}
        onClose={onClose}
      />,
    );
    const close = screen.getByRole('button', { name: 'Close Pass activation' });
    expect(close.className).toContain('w-11 h-11');
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
