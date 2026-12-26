import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EXAMS, SYLLABUS_SUMMARY, needsExamSelection } from '../src/core/exams.js';
import { getAdminExamOptions } from '../src/features/admin/adminExamOptions.js';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { ProgressHub } from '../src/features/progress/ProgressHub.jsx';

afterEach(() => cleanup());

describe('exam-driven admin selectors and session routing', () => {
  it('cascades exam to a valid subject and chapter for all five exams', () => {
    for (const exam of EXAMS) {
      const options = getAdminExamOptions(exam.id);
      expect(options.subjects.length).toBeGreaterThan(0);
      expect(options.subjects.map((subject) => subject.name)).toEqual(SYLLABUS_SUMMARY[exam.id].subjects.map((subject) => subject.name));
      for (const subject of options.subjects) {
        expect(subject.chapters.length).toBeGreaterThan(0);
        expect(subject.chapters.every((chapter) => chapter.slug && chapter.name)).toBe(true);
      }
    }
  });
  it('renders an empty-data Home cockpit and Stats hub crash-free for each exam', () => {
    for (const exam of EXAMS) {
      const { unmount } = render(<><MissionCockpit appState={{ tests: [], attempts: [], mistakes: [], dailyGoals: [], streakDays: 0, targetExamId: exam.id }} targetExam={exam} setAppState={() => {}} onOpenExam={() => {}} /><ProgressHub attempts={[]} streakDays={0} xp={0} targetExam={exam} /></>);
      // New clean Home: one main action, simple progress, honest empty states.
      expect(screen.getByRole('button', { name: /Browse Chapter-Wise Mocks/ })).toBeTruthy();
      // No registry date yet → Home must show the real paper pattern instead of
      // a made-up cycle label (was "Live 2026 Cycle" for a Jan-2027 paper).
      expect(screen.getByLabelText('Exam pattern')).toBeTruthy();
      expect(screen.getByLabelText('Your progress')).toBeTruthy();
      expect(screen.getAllByText(/Not started/).length).toBeGreaterThan(0);
      // ("Strong" with zero attempts lives in ProgressHub — a known separate bug, not asserted here.)
      expect(screen.getByLabelText('Subject-wise mastery breakdown')).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
      expect(screen.queryByText('Something went wrong')).toBeNull();
      unmount();
    }
  });
  it('renders empty-data Home in light and dark mode for all five exams', () => {
    for (const theme of ['light', 'dark']) {
      for (const exam of EXAMS) {
        const opened = [];
        const { container, unmount } = render(
          <div className="rankvolt-root" data-design="voltage" data-theme={theme}>
            <MissionCockpit
              appState={{ tests: [], attempts: [], mistakes: [], dailyGoals: [], streakDays: 0, targetExamId: exam.id }}
              targetExam={exam} setAppState={() => {}} onOpenExam={(...args) => opened.push(args)} onOpenPass={() => {}}
            />
          </div>
        );
        expect(container.querySelector('.rankvolt-root')?.dataset.theme).toBe(theme);
        expect(screen.getByLabelText('Your next step')).toBeTruthy();
        expect(screen.getByLabelText('Study')).toBeTruthy();
        expect(screen.getByLabelText('Your progress')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Chapter-Wise Mocks' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Flashcards' })).toBeTruthy();
        // Beta is live, so Home must not push a Pass *sale* row. (The metal
        // Pass card is an identity card; the sale nudge is the promo block.)
        expect(screen.queryByRole('button', { name: /Unlock all 5 exams with RankVolt Pass/i })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Flashcards' }));
        expect(opened.at(-1)).toEqual([exam.id, 'cards']);
        expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
        unmount();
      }
    }
  });

  it('filters Stats data by either camelCase or snake_case exam ids and uses recorded duration', () => {
    render(<ProgressHub attempts={[
      { id: 'current', examId: EXAMS[0].id, testTitle: 'Selected exam run', scorePct: 74, accuracy: 80, correct: 8, wrong: 2, skipped: 0, timeTakenSec: 3600, date: '2026-02-01T10:00:00Z' },
      { id: 'other', exam_id: EXAMS[1].id, testTitle: 'Other exam run', scorePct: 99, accuracy: 100, correct: 10, wrong: 0, skipped: 0, timeTakenSec: 120, date: '2026-02-02T10:00:00Z' },
    ]} streakDays={0} xp={0} targetExam={EXAMS[0]} />);
    const history = screen.getByLabelText('Recent attempts history');
    expect(history.textContent).toContain('Selected exam run');
    expect(history.textContent).not.toContain('Other exam run');
    expect(screen.getByText('1h 0m')).toBeTruthy();
  });
  it('routes null and legacy neet-ug profiles to the exam picker', () => {
    expect(needsExamSelection({ selected_exam: null })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'neet-ug' })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'aai-je-atc' })).toBe(false);
  });
});

describe('admin chapter list for non-AAI exams', () => {
  it('shows real chapter names, not "Topic N" placeholders', () => {
    for (const exam of EXAMS) {
      const names = getAdminExamOptions(exam.id).subjects.flatMap((subject) => subject.chapters.map((chapter) => chapter.name));
      expect(names.some((name) => / Topic \d+$/.test(name))).toBe(false);
    }
  });
});
