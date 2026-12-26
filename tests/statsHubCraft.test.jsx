import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ProgressHub } from '../src/features/progress/ProgressHub.jsx';
import { EXAMS } from '../src/core/exams.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const exam = EXAMS[0];

const attempts = [
  { id: 'a1', examId: exam.id, testTitle: 'Cloze Test · Set 1', subject: 'English', scorePct: 42, accuracy: 50, correct: 8, wrong: 8, skipped: 4, avgTimeSec: 30, timeTakenSec: 600, date: '2026-02-01T10:00:00Z' },
  { id: 'a2', examId: exam.id, testTitle: 'Ratio · Set 2', subject: 'Maths', scorePct: 68, accuracy: 71, correct: 14, wrong: 5, skipped: 1, avgTimeSec: 40, timeTakenSec: 800, date: '2026-02-02T10:00:00Z' },
  { id: 'a3', examId: exam.id, testTitle: 'Full Mock 1', subject: 'English', scorePct: 82, accuracy: 86, correct: 82, wrong: 12, skipped: 6, avgTimeSec: 28, timeTakenSec: 4000, date: '2026-02-03T10:00:00Z' },
];

describe('Stats hub craft contract', () => {
  it('leads with the hero number, then consistency, trend and mastery in that order', () => {
    render(<ProgressHub attempts={attempts} streakDays={4} xp={900} targetExam={exam} />);
    const hub = document.querySelector('.rv-progress-hub');
    const text = hub.textContent;
    const hero = text.indexOf('My Progress');
    const consistency = text.indexOf('7-day consistency');
    const trend = text.indexOf('Trend · last 12 mocks');
    const mastery = text.indexOf('Subject-wise mastery');

    expect(hero).toBeGreaterThanOrEqual(0);
    expect(hero).toBeLessThan(consistency);
    expect(consistency).toBeLessThan(trend);
    expect(trend).toBeLessThan(mastery);
  });

  it('shows one mastery card, not the old duplicated breakdown', () => {
    render(<ProgressHub attempts={attempts} targetExam={exam} />);
    expect(screen.getAllByLabelText(/mastery/i)).toHaveLength(1);
    expect(screen.queryByText(/Subject-wise mastery breakdown/)).toBeNull();
  });

  it('keeps every label at or above the 12px design floor', () => {
    const { container } = render(<ProgressHub attempts={attempts} streakDays={3} xp={500} targetExam={exam} />);
    const tiny = [...container.querySelectorAll('[class*="text-["]')]
      .map((el) => el.className)
      .filter((cls) => /text-\[(?:[0-9]|1[01])px\]/.test(cls));
    expect(tiny).toEqual([]);
  });

  it('gives each chart an accessible text summary and each meter a value', () => {
    render(<ProgressHub attempts={attempts} targetExam={exam} />);
    expect(screen.getByRole('img', { name: /Score percent:/ })).toBeTruthy();
    const meters = screen.getAllByRole('meter');
    expect(meters.length).toBeGreaterThan(0);
    meters.forEach((meter) => {
      expect(Number(meter.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(0);
      expect(Number(meter.getAttribute('aria-valuemax'))).toBe(100);
    });
  });

  it('renders every interactive control at the 44px touch minimum', () => {
    const { container } = render(<ProgressHub attempts={attempts} targetExam={exam} onPracticeSubject={() => {}} onViewAttempt={() => {}} />);
    const controls = [...container.querySelectorAll('button')];
    expect(controls.length).toBeGreaterThan(3);
    controls.forEach((button) => {
      expect(button.className).toMatch(/min-h-\[44px\]/);
    });
  });

  it('offers an honest empty state with a real next step instead of fake numbers', () => {
    const onPracticeSubject = vi.fn();
    render(<ProgressHub attempts={[]} targetExam={exam} onPracticeSubject={onPracticeSubject} />);
    expect(screen.getByText('Your analytics start here')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start a chapter mock' }));
    expect(onPracticeSubject).toHaveBeenCalledWith(null);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined%/);
  });

  it('translates the analytics chrome to Hindi, not only the title', () => {
    render(<ProgressHub attempts={attempts} targetExam={exam} uiLang="hi" />);
    expect(screen.getByText('मेरी प्रगति')).toBeTruthy();
    expect(screen.getByText(/7-दिन की निरंतरता/)).toBeTruthy();
    expect(screen.getByText(/विषय-वार महारत/)).toBeTruthy();
    expect(screen.getByText(/औसत स्कोर/)).toBeTruthy();
  });

  it('expands the attempt history only when there is more to show', () => {
    const many = Array.from({ length: 7 }, (_, i) => ({
      id: `m${i}`,
      examId: exam.id,
      testTitle: `Mock ${i + 1}`,
      scorePct: 40 + i,
      accuracy: 50,
      date: `2026-03-0${i + 1}T10:00:00Z`,
    }));
    render(<ProgressHub attempts={many} targetExam={exam} onViewAttempt={() => {}} />);
    const history = screen.getByLabelText('Recent attempts history');
    expect(within(history).queryByText('Mock 1')).toBeNull();
    fireEvent.click(within(history).getByRole('button', { name: /Show all/ }));
    expect(within(history).getByText('Mock 1')).toBeTruthy();
  });

  it('reports the delta of the latest mock against the running average', () => {
    render(<ProgressHub attempts={attempts} targetExam={exam} />);
    // attempt scores 42, 68, 82 → average 64, latest 82 → +18 pts
    expect(screen.getByText('+18 pts')).toBeTruthy();
  });
});
