import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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
      expect(screen.getByText(/Complete 1 × 20-Q Chapter Block/)).toBeTruthy();
      expect(screen.getByText('0/3')).toBeTruthy();
      expect(screen.getByRole('button', { name: /Mark complete: Complete 1 × 20-Q Chapter Block/ })).toBeTruthy();
      expect(screen.getByLabelText('Target exam date')).toBeTruthy();
      expect(screen.getByLabelText('Performance KPIs')).toBeTruthy();
      expect(screen.getByLabelText('Subject-wise mastery breakdown')).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
      expect(screen.queryByText('Something went wrong')).toBeNull();
      unmount();
    }
  });
  it('routes null and legacy neet-ug profiles to the exam picker', () => {
    expect(needsExamSelection({ selected_exam: null })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'neet-ug' })).toBe(true);
    expect(needsExamSelection({ selected_exam: 'aai-je-atc' })).toBe(false);
  });
});
