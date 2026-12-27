import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { afterEach, describe, expect, it } from 'vitest';
import { EXAMS } from '../src/core/exams.js';
import { ExamWorkspace } from '../src/features/study/ExamWorkspace.jsx';
import { NoteBody } from '../src/features/study/NoteBody.jsx';
import { sampleNote } from './fixtures/sampleNote.js';

afterEach(cleanup);

const rows = (path) => readFileSync(path, 'utf8').split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

describe('short note reader', () => {
  it('shows every block in English, with bold terms and no raw markers', () => {
    const { container } = render(<NoteBody note={sampleNote} lang="en" />);
    for (const label of ['What the exam asks', '30-Second Revision', 'Must Remember', 'Solved Example', 'Short Trick', 'Exam Trap', 'Test Yourself', 'Seen in official model paper']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4);
    expect(container.textContent).not.toContain('**');
    expect(container.textContent).not.toMatch(/[\u0900-\u097f]/);
  });

  it('shows Hindi labels and Hindi text only in Hindi mode', () => {
    const { container } = render(<NoteBody note={sampleNote} lang="hi" />);
    const hindiLabel = screen.getByText('परीक्षा का जाल');
    expect(hindiLabel.className).toContain('rk-lang-hi');
    expect(hindiLabel.className).toContain('text-xs');
    expect(hindiLabel.className).not.toContain('rk-micro');
    expect(screen.getByText('मायोपिया')).toBeTruthy();
    expect(container.textContent).not.toMatch(/Exam Trap|Short Trick|Must Remember|retina/);
  });

  it('keeps answers closed until tapped and can hide tricks', () => {
    const { container, rerender } = render(<NoteBody note={sampleNote} lang="en" />);
    const item = container.querySelector('details');
    expect(item.open).toBe(false);
    fireEvent.click(item.querySelector('summary'));
    expect(item.open).toBe(true);
    rerender(<NoteBody note={sampleNote} lang="en" hideTricks />);
    expect(screen.queryByText('Short Trick')).toBeNull();
  });

  it('still shows older notes that use *_hi fields and lists', () => {
    render(<NoteBody lang="hi" note={{ id: 'old', summary: 'S', summary_hi: 'सार', sections: [{ title: 'T', title_hi: 'शीर्षक', content: 'C', content_hi: 'विषय', tricks: ['x'], tricks_hi: ['तरकीब एक'], pyq_traps: ['y'] }] }} />);
    for (const text of ['सार', 'शीर्षक', 'विषय', 'तरकीब एक', 'y']) expect(screen.getByText(text)).toBeTruthy();
  });
});

describe('short notes list', () => {
  const note = (id, subject, chapter, slug, is_free) => ({ ...sampleNote, id, exam_id: 'icg-cgcat', subject, chapter, title: chapter, chapter_slug: slug, is_free, is_published: true });
  const open = ({ noteRows, ...props } = {}) => render(
    <LazyMotion features={domMax}>
      <ExamWorkspace
        exam={EXAMS.find((e) => e.id === 'icg-cgcat')} tests={[]} innerTab="notes" {...props}
        notes={noteRows || [
          note('n4', 'General Knowledge', 'Defence, Wars & Coast Guard', 'defence-wars-and-coast-guard', false),
          note('n2', 'Reasoning & Numerical Ability', 'Percentage, Profit-Loss & Expenditure', 'percentage-profit-loss-and-expenditure', false),
          note('n1', 'English', 'Idioms & Phrases', 'idioms-and-phrases', true),
        ]}
      />
    </LazyMotion>,
  );

  it('keeps subjects in registry order and shows the chapter number', () => {
    open();
    const cards = screen.getAllByRole('button').map((b) => b.textContent).filter((x) => /concepts/.test(x));
    expect(cards.map((x) => x.replace(/^\d+/, '').slice(0, 7))).toEqual(['Idioms ', 'Percent', 'Defence']);
    expect(cards[0]).toMatch(/^05.*FREE/);
  });

  it('uses created_at/id row order within a subject and gates a locked deep link', () => {
    const noteRows = [
      { ...note('n-b', 'English', 'Cloze Test', 'cloze-test', false), created_at: '2026-01-02T00:00:00Z' },
      { ...note('n-a', 'English', 'Reading Comprehension', 'reading-comprehension', true), created_at: '2026-01-01T00:00:00Z' },
      { ...note('n-c', 'English', 'Idioms & Phrases', 'idioms-phrases', false), created_at: '2026-01-03T00:00:00Z' },
    ];
    open({ noteRows, activeNoteId: 'n-b' });
    const cards = screen.getAllByRole('button').map((b) => b.textContent).filter((x) => /concepts/.test(x));
    expect(cards[0]).toMatch(/Reading Comprehension/);
    expect(cards[1]).toMatch(/Cloze Test/);
    expect(cards[2]).toMatch(/Idioms & Phrases/);
    expect(screen.queryByText('What the exam asks')).toBeNull();
  });
});

describe('short notes pipeline', () => {
  it('tracks the same 60 chapters as the progress file', () => {
    const notes = rows('docs/ICG-NOTES.md');
    expect(notes).toHaveLength(60);
    expect(notes.map((r) => r.slice(0, 3))).toEqual(rows('docs/PROGRESS.md').map((r) => r.slice(0, 3)));
    for (const r of notes) expect(['-', 'draft', 'live']).toContain(r[3]);
  });

  it('prints a full task for every chapter', () => {
    for (const [, name, slug] of rows('docs/ICG-NOTES.md')) {
      const out = execFileSync('node', ['content-engine/next.mjs', 'notes', slug], { encoding: 'utf8' });
      expect(out).toContain(`chapter and title: ${name}`);
      expect(out, slug).toMatch(/\ncodes: \d{3}/);
      expect(out, slug).not.toMatch(/undefined|NaN/);
    }
  }, 60000);
});
