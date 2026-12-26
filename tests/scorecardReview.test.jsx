import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ScorecardScreen } from '../src/features/scorecard/Scorecard.jsx';
import { APP_CONFIG, dbService } from '../src/services/backend';
import * as rankService from '../src/data/rankService.js';

const FIGURE = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E';
const both = (value) => ({ en: value, hi: value });
const question = (id, extra = {}) => ({
  id,
  question: both(`Stem of ${id}`),
  options: both(['one', 'two', 'three', 'four']),
  correct_index: 0,
  solution: { short_trick: both('trick'), detailed: both('detail'), exam_trap: both('trap') },
  ...extra
});
const QUESTIONS = [
  question('q1'),
  question('q2', { question: both('First line\nP. second line'), image_url: FIGURE }),
  question('q3')
];
const attempt = { id: 'a1', testId: 't1', testTitle: 'Demo', score: 0, maxScore: 9, correct: 1, wrong: 1, skipped: 1, answers: { q1: 0, q2: 1 }, questionTimes: {} };
const show = (props = {}) => {
  render(
    <ScorecardScreen
      attempt={attempt}
      test={{ id: 't1', exam_id: 'afcat', subject: 'English', is_free: true, is_published: true, questions: QUESTIONS }}
      mistakes={[]}
      onToggleMistake={() => {}}
      onBack={() => {}}
      onRetake={() => {}}
      RankConduitComponent={() => null}
      {...props}
    />
  );
  const skip = screen.queryByText('Skip reveal');
  if (skip) fireEvent.click(skip);
};

const originalSupabaseEnabled = APP_CONFIG.SUPABASE_ENABLED;

beforeEach(() => {
  vi.restoreAllMocks();
  APP_CONFIG.SUPABASE_ENABLED = false;
});
afterEach(() => {
  APP_CONFIG.SUPABASE_ENABLED = originalSupabaseEnabled;
  cleanup();
});

describe('Scorecard question review', () => {
  it('keeps line breaks in the stem and shows the question figure', async () => {
    show();
    const stem = (await screen.findByText(/P\. second line/)).closest('p');
    expect(stem.className).toContain('whitespace-pre-line');
    const figures = screen.getAllByAltText('Question diagram');
    expect(figures).toHaveLength(1);
    expect(figures[0].getAttribute('src')).toBe(FIGURE);
  });

  it('keeps the original question number when a filter is on', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: /^Wrong/ }));
    const stem = screen.getByText(/P\. second line/).closest('p');
    expect(stem.textContent.startsWith('2.')).toBe(true);
    expect(screen.queryByText('Stem of q1')).toBeNull();
  });

  it('counts a saved drill question as bookmarked', async () => {
    show({
      attempt: { ...attempt, testId: 'mistakes-practice' },
      test: { id: 'mistakes-practice', exam_id: 'afcat', subject: 'Revision', is_free: true, is_published: true, questions: [question('t9__q5', { sourceKey: 't9__q5' })] },
      mistakes: [{ key: 't9__q5', testId: 't9', question: { id: 'q5' } }]
    });
    const tab = await screen.findByRole('button', { name: /^Bookmarked/ });
    expect(tab.textContent).toContain('1');
  });

  it('hides the answer and solution during a reattempt until a new pick', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: /^Wrong/ }));
    expect(screen.getByText('Detailed Solution')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reattempt this question' }));
    expect(screen.queryByText('Detailed Solution')).toBeNull();
    expect(screen.queryByText('Quick Trick & Answer')).toBeNull();
    expect(screen.getAllByText('one')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^A\./ }));
    expect(screen.getByText(/Correct on reattempt/)).toBeTruthy();
    expect(screen.getByText('Detailed Solution')).toBeTruthy();
  });

  it('uses the ownership RPC first for cloud attempts and does not request a catalog payload', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const cloudTestId = 'f12416d9-ad76-4ab2-875a-5d5b38393c12';
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(QUESTIONS);
    const fetchQuestions = vi.spyOn(dbService, 'fetchTestQuestions');
    show({
      attempt: { ...attempt, testId: cloudTestId },
      test: { id: cloudTestId, exam_id: 'icg-cgcat', subject: 'English', is_free: false, is_published: true, questions: [] },
    });

    expect(await screen.findByText('Stem of q1')).toBeTruthy();
    expect(fetchSolutions).toHaveBeenCalledWith(cloudTestId, null);
    expect(fetchQuestions).not.toHaveBeenCalled();
  });

  it('uses the exact owned attempt id for historical review', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const cloudTestId = 'f12416d9-ad76-4ab2-875a-5d5b38393c12';
    const attemptDbId = '329ef141-9f8d-42e9-a3a6-aab4b77138e4';
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(QUESTIONS);
    show({
      attempt: { ...attempt, id: attemptDbId, testId: cloudTestId },
      test: { id: cloudTestId, exam_id: 'icg-cgcat', subject: 'English', is_free: false, is_published: true, questions: [] },
    });
    expect(await screen.findByText('Stem of q1')).toBeTruthy();
    expect(fetchSolutions).toHaveBeenCalledWith(cloudTestId, attemptDbId);
  });

  it('uses the stable client attempt id when no database uuid exists', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const cloudTestId = 'f12416d9-ad76-4ab2-875a-5d5b38393c12';
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(QUESTIONS);
    show({
      attempt: { ...attempt, id: 'att_local_1', clientId: 'att_local_1', testId: cloudTestId },
      test: { id: cloudTestId, exam_id: 'icg-cgcat', subject: 'English', is_free: false, is_published: true, questions: [] },
    });
    expect(await screen.findByText('Stem of q1')).toBeTruthy();
    expect(fetchSolutions).toHaveBeenCalledWith(cloudTestId, null, 'att_local_1');
  });

  it('uses embedded questions only after synthetic verification completes', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions');
    show({
      attempt: { ...attempt, testId: 'mistakes-practice', syntheticVerified: true },
      test: { id: 'mistakes-practice', isSynthetic: true, is_free: false, is_published: true, questions: [question('source__q1')] },
    });
    expect(await screen.findByText('Stem of source__q1')).toBeTruthy();
    expect(fetchSolutions).not.toHaveBeenCalled();
  });

  it('shows starter-bank practice without XP and keeps review local', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions');
    show({
      attempt: { ...attempt, id: 'att_starter', testId: 'custom-starter', practiceOnly: true, earnedXp: 0 },
      test: {
        id: 'custom-starter', isSynthetic: true, isCustomTest: true,
        starterBank: true, localOnly: true, is_free: true, is_published: true,
        questions: [question('ct-starter-1')],
      },
    });
    expect(await screen.findByText('Practice only · no XP')).toBeTruthy();
    expect(await screen.findByText('Stem of ct-starter-1')).toBeTruthy();
    expect(fetchSolutions).not.toHaveBeenCalled();
  });

  it('keeps local embedded review offline and does not call the cloud loader', async () => {
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions');
    show();
    expect(await screen.findByText('Stem of q1')).toBeTruthy();
    expect(fetchSolutions).not.toHaveBeenCalled();
  });

  it('does not request solutions when a local attempt has no test id', () => {
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions');
    show({ attempt: { ...attempt, testId: '' }, test: null });
    expect(fetchSolutions).not.toHaveBeenCalled();
    expect(screen.queryByText('Question Review')).toBeNull();
  });

  it('says when solutions fail to load and recovers on ownership-RPC retry', async () => {
    APP_CONFIG.SUPABASE_ENABLED = true;
    const fetchSolutions = vi.spyOn(dbService, 'fetchAttemptSolutions')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(QUESTIONS);
    const fetchQuestions = vi.spyOn(dbService, 'fetchTestQuestions');
    show({ test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: true, is_published: true, questions: [] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('Stem of q1')).toBeTruthy());
    expect(screen.queryByText('Solutions could not be loaded')).toBeNull();
    expect(fetchSolutions).toHaveBeenCalledTimes(2);
    expect(fetchQuestions).not.toHaveBeenCalled();
  });

  it('never shows a guessed standing from the score alone', async () => {
    vi.spyOn(rankService, 'fetchTestRankStats').mockResolvedValue(null);
    show();
    await screen.findByText('Stem of q1');
    expect(screen.queryByText(/Estimated Standing|Official Standing|Top \d+%|Base phase/)).toBeNull();
  });

  it('shows the real rank when other students have attempted the test', async () => {
    vi.spyOn(rankService, 'fetchTestRankStats').mockResolvedValue({ myRank: 3, totalFirstAttempts: 40, percentile: 95 });
    show();
    expect(await screen.findByText('Official Standing')).toBeTruthy();
    expect(screen.getByText('Rank 3 of 40')).toBeTruthy();
  });
});
