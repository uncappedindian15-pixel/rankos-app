import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { EXAMS } from '../src/core/exams.js';

afterEach(() => cleanup());
const exam = EXAMS[0]; // AAI JE (ATC)
const base = { tests: [], attempts: [], mistakes: [], streakDays: 0, targetExamId: exam.id, user: { displayName: 'Aarav Kumar' } };

describe('real Home screen', () => {
  it('has ONE solid main action and it starts the free Chapter-Wise Mock Set 1 when one exists', () => {
    const onStartTest = vi.fn();
    const free = { id: 't1', exam_id: exam.id, content_type: 'block', block_number: 1, is_free: true };
    render(<MissionCockpit appState={{ ...base, tests: [free] }} targetExam={exam} onStartTest={onStartTest} onOpenExam={() => {}} />);
    const ctas = document.querySelectorAll('.hm-cta');
    expect(ctas.length).toBe(1);
    expect(ctas[0].textContent).toMatch(/Start Chapter-Wise Mock · Set 1/);
    fireEvent.click(ctas[0]);
    expect(onStartTest).toHaveBeenCalledWith(free, 'timed');
  });

  it('starts a set that is really free, not the first locked Set 1', () => {
    const onStartTest = vi.fn();
    const set = (id, is_free) => ({ id, exam_id: exam.id, content_type: 'block', block_number: 1, is_free });
    render(<MissionCockpit appState={{ ...base, tests: [set('locked', false), set('free', true)] }} targetExam={exam} onStartTest={onStartTest} onOpenExam={() => {}} />);
    fireEvent.click(document.querySelector('.hm-cta'));
    expect(onStartTest.mock.calls[0][0].id).toBe('free');
  });

  it('with zero content it is honest: no fake numbers, no Strong, CTA browses instead', () => {
    const onOpenExam = vi.fn();
    render(<MissionCockpit appState={base} targetExam={EXAMS[2]} onOpenExam={onOpenExam} onStartTest={() => {}} />);
    expect(screen.getByText(/No tests are available for ICG AC yet/)).toBeTruthy();
    expect(screen.getAllByText('Coming soon').length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/Strong/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Browse Chapter-Wise Mocks/ }));
    expect(onOpenExam).toHaveBeenCalledWith(EXAMS[2].id, 'mock', 'chapter');
  });

  it('all five study rows are tappable and route correctly; progress is simple', () => {
    const onOpenExam = vi.fn();
    render(<MissionCockpit appState={{ ...base, attempts: [{ examId: exam.id, subject: 'Physics', correct: 8, wrong: 2, skipped: 0 }] }} targetExam={exam} onOpenExam={onOpenExam} onStartTest={() => {}} />);
    for (const name of ['Chapter-Wise Mocks', 'PYQs', 'Full Mocks', 'Short Notes', 'Flashcards']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    fireEvent.click(screen.getByRole('button', { name: 'PYQs' }));
    expect(onOpenExam).toHaveBeenCalledWith(exam.id, 'pyq');
    expect(screen.getByText('80%')).toBeTruthy(); // accuracy from real attempts only
  });

  it('renders in Hindi when uiLang is hi', () => {
    render(<MissionCockpit appState={base} targetExam={exam} uiLang="hi" onOpenExam={() => {}} onStartTest={() => {}} />);
    expect(screen.getByText(/नमस्ते, Aarav/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Flashcards' })).toBeTruthy();
  });
});
