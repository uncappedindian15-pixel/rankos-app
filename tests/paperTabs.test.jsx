import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { EXAMS } from '../src/core/exams.js';
import { ExamWorkspace } from '../src/features/study/ExamWorkspace.jsx';

afterEach(cleanup);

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
