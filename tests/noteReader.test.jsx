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
    expect(screen.getByText('परीक्षा का जाल')).toBeTruthy();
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
  const note = (id, subject, chapter, slug, is_free) => ({ ...sampleNote, id, exam_id: 'icg-cgcat', subject, chapter, title: chapter, chapter_slug: slug, is_free });
  const open = (props) => render(
    <LazyMotion features={domMax}>
      <ExamWorkspace
        exam={EXAMS.find((e) => e.id === 'icg-cgcat')} tests={[]} innerTab="notes" {...props}
        notes={[
          note('n4', 'General Knowledge', 'Defence, Wars & Coast Guard', 'defence-wars-and-coast-guard', false),
          note('n2', 'Reasoning & Numerical Ability', 'Percentage, Profit-Loss & Expenditure', 'percentage-profit-loss-and-expenditure', false),
          note('n1', 'English', 'Idioms & Phrases', 'idioms-and-phrases', true),
        ]}
      />
    </LazyMotion>,
  );

  it('follows the syllabus order and shows the chapter number', () => {
    open();
    const cards = screen.getAllByRole('button').map((b) => b.textContent).filter((x) => /concepts/.test(x));
    expect(cards.map((x) => x.replace(/^\d+/, '').slice(0, 7))).toEqual(['Idioms ', 'Percent', 'Defence']);
    expect(cards[0]).toMatch(/^05.*FREE/);
  });
});

describe('short notes pipeline', () => {
  it('renders an optional SVG diagram safely and ignores unsafe image schemes', () => {
    const svgUri = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>').toString('base64')}`;
    const noteWithDiagram = {
      ...sampleNote,
      sections: [
        { ...sampleNote.sections[0], image_url: svgUri, diagram_caption: { en: 'Cube net diagram', hi: 'घन नेट आरेख' } },
        { ...sampleNote.sections[0], heading: { en: 'Unsafe section', hi: 'असुरक्षित खंड' }, image_url: 'javascript:alert(1)', diagram_caption: { en: 'Unsafe', hi: 'असुरक्षित' } },
      ],
    };
    render(<NoteBody note={noteWithDiagram} lang="en" />);
    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(1);
    expect(imgs[0].getAttribute('src')).toBe(svgUri);
    expect(screen.getByText('Cube net diagram')).toBeTruthy();
    expect(screen.queryByText('Unsafe')).toBeNull();
  });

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
