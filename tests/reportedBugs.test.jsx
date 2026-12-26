import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { ScorecardScreen } from '../src/features/scorecard/Scorecard.jsx';
import { pickBestSubscription } from '../src/core/pass.js';
import { EXAMS, getExamById } from '../src/core/exams.js';

/*
 * Regressions from the 26 Dec 2026 screenshots:
 *  1. Home printed the PRO badge twice and showed "Live 2026 Cycle" / a stale
 *     exam name instead of the real paper pattern.
 *  2. The scorecard had two identical share icons and no exam context, so a
 *     student could not tell which paper (and marking) a result belonged to.
 *  3. A newer revoked subscription row hid a still-valid paid Pass after a
 *     refresh.
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const afcat = getExamById('afcat');
const icg = getExamById('icg-cgcat');

const baseState = {
  tests: [],
  attempts: [],
  mistakes: [],
  dailyGoals: [],
  streakDays: 0,
  targetExamId: 'afcat',
};

const renderHome = (overrides = {}) => render(
  <MissionCockpit
    appState={{ ...baseState, ...overrides.appState }}
    setAppState={() => {}}
    targetExam={afcat}
    hasPass={false}
    passEndsAt={null}
    {...overrides}
  />
);

describe('Home exam header', () => {
  it('shows the real exam name and paper pattern instead of a made-up cycle label', () => {
    renderHome();
    expect(screen.getByText('AFCAT')).toBeTruthy();
    expect(screen.getByLabelText('Exam pattern').textContent).toBe(afcat.tagline);
    expect(document.body.textContent).not.toContain('Live 2026 Cycle');
    expect(document.body.textContent).not.toContain('AAI JE (ATC)');
  });

  it('prints the header PRO status exactly once for a paid student', () => {
    renderHome({ hasPass: true, passEndsAt: '2027-06-23T00:00:00.000Z' });
    // The metal Pass card has its own status pill; the header must not repeat
    // a second "PRO · Active till …" row under the exam line (screenshot bug).
    expect(screen.queryAllByText(/Active till/i).length).toBe(1);
    const header = screen.getByRole('banner');
    expect(within(header).getAllByText('PRO').length).toBe(1);
    expect(within(header).queryAllByText(/Active till/i).length).toBe(1);
  });

  it('never labels an ICG dashboard as another exam', () => {
    render(
      <MissionCockpit
        appState={{ ...baseState, targetExamId: 'icg-cgcat' }}
        setAppState={() => {}}
        targetExam={icg}
      />
    );
    expect(screen.getByText(icg.name)).toBeTruthy();
    expect(screen.getByLabelText('Exam pattern').textContent).toBe(icg.tagline);
    expect(screen.queryByText('AFCAT')).toBeNull();
  });
});

describe('Scorecard result context', () => {
  const attempt = {
    id: 'a1',
    testId: 't1',
    testTitle: 'Idioms & Phrases — Set 1',
    score: 3,
    maxScore: 80,
    correct: 1,
    wrong: 1,
    skipped: 18,
    answers: {},
    questionTimes: {},
  };
  const show = (testOverrides = {}) => render(
    <ScorecardScreen
      attempt={attempt}
      test={{
        id: 't1',
        exam_id: 'afcat',
        subject: 'Verbal Ability in English',
        total_questions: 20,
        positive_marks: 3,
        negative_marks: 1,
        questions: [],
        ...testOverrides,
      }}
      mistakes={[]}
      onToggleMistake={() => {}}
      onBack={() => {}}
      onRetake={() => {}}
      RankConduitComponent={() => null}
    />
  );

  it('names the exam and the marking scheme on the result card', () => {
    show();
    expect(screen.getByText(/AFCAT · Test Result/)).toBeTruthy();
    expect(screen.getByText(/20 questions · \+3 \/ −1/)).toBeTruthy();
  });

  it('gives the two share actions distinct, always-visible labels', () => {
    show();
    const png = screen.getByRole('button', { name: 'Download scorecard PNG' });
    const status = screen.getByRole('button', { name: 'Download 9:16 WhatsApp status card' });

    expect(within(png).getByText('PNG')).toBeTruthy();
    expect(within(status).getByText('9:16')).toBeTruthy();
    // Same glyph on both buttons made them look like duplicates on a phone.
    expect(png.querySelector('svg')?.outerHTML).not.toBe(status.querySelector('svg')?.outerHTML);
  });
});

describe('pickBestSubscription', () => {
  const now = Date.parse('2026-12-26T12:00:00Z');

  it('prefers a still-valid active row over a newer revoked one', () => {
    const rows = [
      { plan: 'pass_3m', status: 'revoked', ends_at: '2027-06-23T00:00:00Z', created_at: '2026-12-26T09:00:00Z' },
      { plan: 'pass_3m', status: 'active', ends_at: '2027-03-26T00:00:00Z', created_at: '2026-12-25T09:00:00Z' },
    ];
    expect(pickBestSubscription(rows, now).status).toBe('active');
  });

  it('picks the longest valid active row (stacked purchases)', () => {
    const rows = [
      { plan: 'pass_3m', status: 'active', ends_at: '2027-03-26T00:00:00Z', created_at: '2026-12-25T09:00:00Z' },
      { plan: 'pass_1y', status: 'active', ends_at: '2027-12-25T00:00:00Z', created_at: '2026-12-24T09:00:00Z' },
    ];
    expect(pickBestSubscription(rows, now).plan).toBe('pass_1y');
  });

  it('falls back to the newest row so the UI can honestly show "expired"', () => {
    const rows = [
      { plan: 'pass_3m', status: 'expired', ends_at: '2026-12-01T00:00:00Z', created_at: '2026-09-01T00:00:00Z' },
      { plan: 'pass_3m', status: 'revoked', ends_at: '2026-11-01T00:00:00Z', created_at: '2026-12-20T00:00:00Z' },
    ];
    expect(pickBestSubscription(rows, now).created_at).toBe('2026-12-20T00:00:00Z');
  });

  it('handles empty and malformed input without throwing', () => {
    expect(pickBestSubscription([], now)).toBeNull();
    expect(pickBestSubscription(null, now)).toBeNull();
    expect(pickBestSubscription([{ status: 'active' }], now)).toBeTruthy();
    expect(pickBestSubscription([{ status: 'active', ends_at: 'not-a-date' }], now).status).toBe('active');
  });
});

describe('exam registry integrity', () => {
  it('every exam has a real pattern tagline for the header', () => {
    EXAMS.forEach((exam) => {
      expect(typeof exam.tagline).toBe('string');
      expect(exam.tagline.length).toBeGreaterThan(3);
    });
  });
});
