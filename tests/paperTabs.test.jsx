import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { EXAMS } from '../src/core/exams.js';
import { ExamWorkspace } from '../src/features/study/ExamWorkspace.jsx';

afterEach(cleanup);

it('Study pillar rail stays scrollable below desktop with intact tab labels', () => {
  render(
    <LazyMotion features={domMax}>
      <ExamWorkspace exam={EXAMS.find((e) => e.id === 'afcat')} tests={[]} notes={[]} decks={[]} />
    </LazyMotion>,
  );
  const rail = screen.getByRole('tablist', { name: 'Study pillars' });
  expect(rail.className).toContain('overflow-x-auto');
  expect(rail.className).toContain('lg:grid-cols-5');
  expect(rail.className).not.toMatch(/(?:^| )sm:grid(?: |$)/);
  expect(within(rail).getAllByRole('tab')).toHaveLength(5);
  for (const tab of within(rail).getAllByRole('tab')) {
    expect(tab.textContent).toMatch(/\(\d+\)$/);
    expect(tab.className).toContain('whitespace-nowrap');
  }
  fireEvent.click(screen.getByRole('tab', { name: 'Notes (0)' }));
  expect(screen.getByText(/Chapter-wise Short Notes|Coming soon/i)).toBeTruthy();
});

it('CDS paper tabs keep tests that carry a subject', () => {
  const mock = (id, subject) => ({ id, exam_id: 'upsc-cds', subject, category: 'Mock', mock_type: 'full', title: id, questions: [] });
  render(
    <LazyMotion features={domMax}>
      <ExamWorkspace exam={EXAMS.find((e) => e.id === 'upsc-cds')} tests={[mock('e1', 'English'), mock('g1', 'General Knowledge'), mock('g2', 'General Knowledge')]} notes={[]} />
    </LazyMotion>,
  );
  expect(screen.getByText('Full Mocks (1)')).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: 'General Knowledge' }));
  expect(screen.getByText('Full Mocks (2)')).toBeTruthy();
});

it('single-paper exams do not hide subject-tagged tests', () => {
  render(
    <LazyMotion features={domMax}>
      <ExamWorkspace exam={EXAMS.find((e) => e.id === 'aai-je-atc')} tests={[{ id: 'm1', exam_id: 'aai-je-atc', subject: 'Physics', category: 'Mock', mock_type: 'full', title: 'm1', questions: [] }]} notes={[]} />
    </LazyMotion>,
  );
  expect(screen.getByText('Full Mocks (1)')).toBeTruthy();
});

const renderIcg = (props) => render(
  <LazyMotion features={domMax}>
    <ExamWorkspace exam={EXAMS.find((e) => e.id === 'icg-cgcat')} notes={[]} {...props} />
  </LazyMotion>,
);

it('PYQ papers show up in the PYQ tab with year and shift', () => {
  renderIcg({
    innerTab: 'pyq',
    tests: [{ id: 'p1', exam_id: 'icg-cgcat', category: 'PYQ', content_type: 'pyq_full', title: 'ICG CGCAT 18 Sep 2025 Shift 2', year: 2025, is_free: true, total_questions: 100, questions: [] }],
  });
  expect(screen.getByText('Shift 2')).toBeTruthy();
  expect(screen.getByText('2025')).toBeTruthy();
});

it('full mocks are listed in number order and best is the score, not the accuracy', () => {
  const mock = (n) => ({ id: `m${n}`, exam_id: 'icg-cgcat', category: 'Mock', content_type: 'mock_full', title: `ICG CGCAT Full Mock ${n}`, is_free: n === 1, total_questions: 100, questions: [] });
  renderIcg({
    innerTab: 'mock',
    initialFolder: 'full',
    tests: [mock(10), mock(2), mock(1)],
    attempts: [{ testId: 'm1', accuracy: 100, scorePct: 1 }],
  });
  const text = document.body.textContent;
  expect(text.indexOf('Full Mock 1')).toBeLessThan(text.indexOf('Full Mock 2'));
  expect(text.indexOf('Full Mock 2')).toBeLessThan(text.indexOf('Full Mock 10'));
  expect(text).toMatch(/1%/);
  expect(text).not.toMatch(/100%/);
});

it('a jump from the scorecard opens the blocks of that subject', () => {
  const block = (id, subject, chapter) => ({ id, exam_id: 'icg-cgcat', category: 'Mock', content_type: 'block', block_number: 1, subject, chapter, title: `${chapter} — Set 1`, is_free: false, total_questions: 20, questions: [] });
  renderIcg({
    tests: [block('a', 'English', 'Cloze Test'), block('b', 'General Knowledge', 'Economy')],
    externalJump: { examId: 'icg-cgcat', subject: 'General Knowledge', nonce: 1 },
  });
  expect(screen.getByText('Economy')).toBeTruthy();
  expect(screen.queryByText('Cloze Test')).toBeNull();
});
