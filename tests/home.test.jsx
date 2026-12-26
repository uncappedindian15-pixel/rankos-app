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

  it('labels a free full paper by its real type instead of calling it a chapter mock', () => {
    const onStartTest = vi.fn();
    const full = { id: 'full-free', exam_id: exam.id, content_type: 'mock_full', is_free: true, title: 'Full Mock', total_questions: 100 };
    render(<MissionCockpit appState={{ ...base, tests: [full] }} targetExam={exam} onStartTest={onStartTest} onOpenExam={() => {}} />);
    const cta = document.querySelector('.hm-cta');
    expect(cta.textContent).toMatch(/Start Full Mock/);
    expect(cta.textContent).not.toMatch(/Chapter-Wise Mock/);
    fireEvent.click(cta);
    expect(onStartTest).toHaveBeenCalledWith(full, 'timed');
  });

  it('uses stable set aliases for the CTA label and still skips a locked first row', () => {
    const onStartTest = vi.fn();
    const locked = { id: 'locked', exam_id: exam.id, content_type: 'block', block_number: 1, is_free: false };
    const free = { id: 'free-alias', exam_id: exam.id, content_type: 'block', blockNumber: 2, chapter_number: 1, is_free: true };
    render(<MissionCockpit appState={{ ...base, tests: [locked, free] }} targetExam={exam} onStartTest={onStartTest} onOpenExam={() => {}} />);
    const cta = document.querySelector('.hm-cta');
    expect(cta.textContent).toMatch(/Start Chapter-Wise Mock · Set 2/);
    fireEvent.click(cta);
    expect(onStartTest).toHaveBeenCalledWith(free, 'timed');
  });

  it('does not launch a paid paper when no free starter exists without a Pass', () => {
    const onStartTest = vi.fn();
    const onOpenExam = vi.fn();
    const paid = { id: 'paid-set', exam_id: exam.id, content_type: 'block', block_number: 1, is_free: false };
    render(<MissionCockpit appState={{ ...base, tests: [paid] }} targetExam={exam} onStartTest={onStartTest} onOpenExam={onOpenExam} />);
    const cta = document.querySelector('.hm-cta');
    expect(cta.textContent).toMatch(/Browse Chapter-Wise Mocks/);
    expect(cta.textContent).toMatch(/Locked tests are available/);
    expect(cta.textContent).not.toMatch(/No tests are available/);
    fireEvent.click(cta);
    expect(onStartTest).not.toHaveBeenCalled();
    expect(onOpenExam).toHaveBeenCalledWith(exam.id, 'mock', 'chapter');
  });

  it('lets a Pass holder start the first available paper when no free starter exists', () => {
    const onStartTest = vi.fn();
    const paid = { id: 'paid-set', exam_id: exam.id, content_type: 'block', block_number: 1, is_free: false };
    render(<MissionCockpit appState={{ ...base, tests: [paid] }} targetExam={exam} hasPass onStartTest={onStartTest} onOpenExam={() => {}} />);
    fireEvent.click(document.querySelector('.hm-cta'));
    expect(onStartTest).toHaveBeenCalledWith(paid, 'timed');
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

describe('home colour system (owner request: more colour, zero mess)', () => {
  const free = { id: 't1', exam_id: exam.id, content_type: 'block', block_number: 1, is_free: true };
  const tintOf = (el) => el?.style?.backgroundColor || '';

  it('gives every study tile its own soft brand tint, all five distinct', () => {
    render(<MissionCockpit appState={{ ...base, tests: [free] }} targetExam={exam} onStartTest={() => {}} onOpenExam={() => {}} />);
    const tones = ['Chapter-Wise Mocks', 'PYQs', 'Full Mocks', 'Short Notes', 'Flashcards'].map((name) =>
      tintOf(screen.getByRole('button', { name }))
    );
    // sapphire, violet, emerald, deep-gold, pink — one calm tint per job
    expect(tones[0]).toContain('37, 87, 245');
    expect(tones[1]).toContain('124, 58, 237');
    expect(tones[2]).toContain('12, 148, 104');
    expect(tones[3]).toContain('154, 107, 20');
    expect(tones[4]).toContain('219, 39, 119');
    expect(new Set(tones).size).toBe(5);
    // Tints stay soft (low alpha) — colourful, never loud/messy.
    tones.forEach((c) => expect(c).toMatch(/0\.0\d+\)$/));
  });

  it('makes the primary action a rich sapphire gradient and tints the report rows', () => {
    const { container } = render(
      <MissionCockpit
        appState={{ ...base, tests: [free], attempts: [{ examId: exam.id, correct: 8, wrong: 2, accuracy: 80 }] }}
        targetExam={exam}
        onStartTest={() => {}}
        onOpenExam={() => {}}
      />
    );
    const cta = container.querySelector('.hm-cta');
    expect(cta.style.backgroundImage || cta.style.background).toContain('linear-gradient');
    expect(cta.style.background).not.toContain('#0D1424'); // old near-black is gone
    const styles = Array.from(container.querySelectorAll('*')).map((el) => el.style?.backgroundColor || '');
    expect(styles.some((c) => c.includes('rgba(12, 148, 104'))).toBe(true); // accuracy emerald tint
    expect(styles.some((c) => c.includes('rgba(37, 87, 245'))).toBe(true); // syllabus sapphire tint
    expect(styles.some((c) => c.includes('rgba(184, 134, 40'))).toBe(true); // questions gold tint
  });

  it('colours recent-attempt pills by score: green strong, sapphire mid, gold low', () => {
    render(
      <MissionCockpit
        appState={{
          ...base,
          tests: [free],
          attempts: [
            { id: 'a1', examId: exam.id, correct: 18, wrong: 2, accuracy: 90, testTitle: 'Strong Mock' },
            { id: 'a2', examId: exam.id, correct: 10, wrong: 10, accuracy: 50, testTitle: 'Mid Mock' },
            { id: 'a3', examId: exam.id, correct: 4, wrong: 16, accuracy: 20, testTitle: 'Low Mock' },
          ],
        }}
        targetExam={exam}
        onStartTest={() => {}}
        onOpenExam={() => {}}
      />
    );
    const pillFor = (pct) => screen.getByText(`${pct}% acc`);
    expect(pillFor(90).style.backgroundColor).toContain('rgba(12, 148, 104');
    expect(pillFor(50).style.backgroundColor).toContain('rgba(37, 87, 245');
    expect(pillFor(20).style.backgroundColor).toContain('rgba(154, 107, 20');
  });
});
