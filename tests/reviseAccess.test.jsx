import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { ReviseSuperHub } from '../src/features/revise/ReviseSuperHub.jsx';

afterEach(cleanup);

const section = (label) => ({
  heading: `${label} heading`,
  core_concept: `${label} concept`,
  formulas: [`${label} formula`],
  short_trick: `${label} trick`,
  exam_trap: `${label} trap`,
});

const note = (id, isFree, label, withSections = true) => ({
  id,
  exam_id: 'afcat',
  subject: 'English',
  chapter: `${label} chapter`,
  title: `${label} chapter`,
  estimated_read_mins: 2,
  is_free: isFree,
  is_published: true,
  ...(withSections ? { sections: [section(label)] } : {}),
});

const paidNote = note('paid-note', false, 'PAID SECRET');
const freeNote = note('free-note', true, 'FREE CONCEPT');

function renderHub({ segment = 'flashcards', hasPass = false, notes = [paidNote, freeNote] } = {}) {
  const appState = {
    mistakes: [],
    exams: [{ id: 'afcat', name: 'AFCAT' }],
    notes,
    bookmarkedNotes: notes.map((item) => item.id),
    uiLang: 'en',
  };
  return render(
    <LazyMotion features={domMax}>
      <ReviseSuperHub
        appState={appState}
        setAppState={vi.fn()}
        segment={segment}
        setSegment={vi.fn()}
        isDark={false}
        showToast={vi.fn()}
        onMasterMistake={vi.fn()}
        onOpenNote={vi.fn()}
        onExploreShortNotes={vi.fn()}
        onPracticeMistakes={vi.fn()}
        catalogEmpty={false}
        hasPass={hasPass}
      />
    </LazyMotion>,
  );
}

describe('revision note access boundaries', () => {
  it('does not build revision flashcards from paid note sections', () => {
    const { container } = renderHub();
    expect(container.textContent).toContain('FREE CONCEPT');
    expect(container.textContent).not.toContain('PAID SECRET');
  });

  it('allows paid sections only with an active Pass or owner content grant', async () => {
    const { container } = renderHub({ hasPass: true });
    await waitFor(() => expect(container.textContent).toContain('PAID SECRET'));
  });

  it('keeps locked saved-note metadata from rendering a reader or crashing', () => {
    const metadataOnlyPaid = note('paid-metadata', false, 'PAID METADATA', false);
    const { container } = renderHub({ segment: 'saved', notes: [metadataOnlyPaid] });
    expect(container.textContent).not.toContain('PAID METADATA');
    expect(container.textContent).toContain('No bookmarked chapters yet');
  });
});
