import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ReviseSuperHub } from '../src/features/revise/ReviseSuperHub.jsx';

const bilingual = (value) => ({ en: value, hi: value });
const question = (id, stem) => ({
  id,
  question: bilingual(stem),
  options: bilingual(['A', 'B', 'C', 'D']),
  correct_index: 0,
  solution: {
    short_trick: bilingual(`Trick for ${id}`),
    detailed: bilingual(`Solution for ${id}`),
    exam_trap: bilingual(`Trap for ${id}`),
  },
});

const paidQuestion = question('q-paid', 'Paid source stem must stay locked');
const freeQuestion = question('q-free', 'Free source stem is available');
const mistakes = [
  { key: 'paid__q-paid', testId: 'paid', examId: 'afcat', subject: 'Physics', question: paidQuestion },
  { key: 'free__q-free', testId: 'free', examId: 'afcat', subject: 'Physics', question: freeQuestion },
];
const tests = [
  { id: 'paid', is_free: false },
  { id: 'free', is_free: true },
];

function show(overrides = {}) {
  return render(
    <ReviseSuperHub
      appState={{
        uiLang: 'en',
        exams: [],
        notes: [],
        bookmarkedNotes: [],
        mistakes,
        ...overrides.appState,
      }}
      setAppState={vi.fn()}
      segment={overrides.segment || 'mistakes'}
      setSegment={vi.fn()}
      showToast={vi.fn()}
      tests={overrides.tests || tests}
      attempts={overrides.attempts || []}
      hasPass={overrides.hasPass || false}
      onOpenPass={vi.fn()}
    />
  );
}

afterEach(cleanup);

describe('Revise entitlement filtering', () => {
  it('hides paid snapshots without Pass while retaining a free source', () => {
    show();
    expect(screen.queryByText('Paid source stem must stay locked')).toBeNull();
    expect(screen.getByText('Free source stem is available')).toBeTruthy();
    expect(screen.getByText(/needs Pass or a completed source attempt/)).toBeTruthy();
  });

  it('allows a snapshot with a proven completed source attempt', () => {
    show({ attempts: [{ testId: 'paid', status: 'completed', completionVerified: true }] });
    expect(screen.getByText('Paid source stem must stay locked')).toBeTruthy();
  });

  it('does not treat an attempt without completion proof as reviewable', () => {
    show({ attempts: [{ testId: 'paid' }] });
    expect(screen.queryByText('Paid source stem must stay locked')).toBeNull();
  });

  it('does not treat a local completed status or date as verified proof', () => {
    show({ attempts: [{ testId: 'paid', status: 'completed', date: '2026-12-26T00:00:00.000Z' }] });
    expect(screen.queryByText('Paid source stem must stay locked')).toBeNull();
  });

  it('allows paid snapshots only for an active Pass workspace', () => {
    show({ hasPass: true });
    expect(screen.getByText('Paid source stem must stay locked')).toBeTruthy();
    expect(screen.queryByText(/needs Pass or a completed source attempt/)).toBeNull();
  });

  it('filters paid note cards from saved revision content', () => {
    const notes = [
      { id: 'free-note', exam_id: 'afcat', subject: 'Physics', chapter: 'Free chapter', chapter_number: 1, is_free: true, sections: [{ heading: 'Free section' }] },
      { id: 'paid-note', exam_id: 'afcat', subject: 'Physics', chapter: 'Paid chapter', chapter_number: 6, is_free: false, sections: [{ heading: 'Paid section' }] },
    ];
    show({
      segment: 'saved',
      appState: { notes, bookmarkedNotes: ['free-note', 'paid-note'] },
    });
    expect(screen.getByText('Free chapter')).toBeTruthy();
    expect(screen.queryByText('Paid chapter')).toBeNull();
  });
});
