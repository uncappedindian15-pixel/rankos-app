import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ScorecardScreen } from '../src/features/scorecard/Scorecard.jsx';
import { dbService } from '../src/services/backend';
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
      test={{ id: 't1', exam_id: 'afcat', subject: 'English', is_free: true, questions: QUESTIONS }}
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

beforeEach(() => { vi.restoreAllMocks(); });
afterEach(cleanup);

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
      test: { id: 'mistakes-practice', exam_id: 'afcat', subject: 'Revision', is_free: true, questions: [question('t9__q5', { sourceKey: 't9__q5' })] },
      mistakes: [{ key: 't9__q5', testId: 't9', question: { id: 'q5' } }]
    });
    const tab = await screen.findByRole('button', { name: /^Bookmarked/ });
    expect(tab.textContent).toContain('1');
  });

  it('keeps the answer and solution visible during a free reattempt', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: /^Wrong/ }));
    expect(screen.getByText('Detailed Solution')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reattempt this question' }));
    expect(screen.getByText('Detailed Solution')).toBeTruthy();
    expect(screen.getByText('Quick Trick & Answer')).toBeTruthy();
    expect(screen.getAllByText('one').length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole('button', { name: /^A\./ }));
    expect(screen.getByText(/Correct on reattempt/)).toBeTruthy();
    expect(screen.getByText('Detailed Solution')).toBeTruthy();
    expect(screen.getAllByText('Own-attempt review').length).toBeGreaterThan(0);
  });

  it('says when solutions fail to load and recovers on retry', async () => {
    vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(null);
    const fetchQuestions = vi.spyOn(dbService, 'fetchTestQuestions').mockResolvedValueOnce(null).mockResolvedValueOnce(QUESTIONS);
    show({ test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: true, questions: [] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('Stem of q1')).toBeTruthy());
    expect(screen.queryByText('Solutions could not be loaded')).toBeNull();
    expect(fetchQuestions).toHaveBeenCalledTimes(2);
  });

  it('does not render paid question snapshots without Pass or a verified RPC result', async () => {
    vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(null);
    const fetchQuestions = vi.spyOn(dbService, 'fetchTestQuestions').mockResolvedValue(null);
    show({
      attempt: { ...attempt, questions: [question('local-paid', { question: both('Local paid stem') })] },
      test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: false, questions: [question('catalog-paid', { question: both('Catalog paid stem') })] },
    });
    expect(await screen.findByText('Question review is locked')).toBeTruthy();
    expect(screen.queryByText(/Local paid stem|Catalog paid stem/)).toBeNull();
    expect(fetchQuestions).not.toHaveBeenCalled();
  });

  it('allows an authorized Pass payload without using a saved snapshot', async () => {
    const fetchAttempt = vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue(null);
    show({
      hasPass: true,
      test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: false, questions: [question('pass-q', { question: both('Pass authorized stem') })] },
    });
    expect(await screen.findByText('Pass authorized stem')).toBeTruthy();
    expect(fetchAttempt).not.toHaveBeenCalled();
  });

  it('accepts a snapshot only when the cloud attempt is confirmed completed', async () => {
    show({
      attempt: {
        ...attempt,
        status: 'completed',
        completionVerified: true,
        questions: [question('verified-q', { question: both('Verified cloud stem') })],
      },
      test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: false, questions: [question('catalog-q', { question: both('Unverified catalog stem') })] },
    });
    expect(await screen.findByText('Verified cloud stem')).toBeTruthy();
    expect(screen.queryByText('Unverified catalog stem')).toBeNull();
  });

  it('uses only the server-verified attempt payload for a locked source review', async () => {
    vi.spyOn(dbService, 'fetchAttemptSolutions').mockResolvedValue([
      question('server-q', { question: both('Server verified stem') }),
    ]);
    show({
      attempt: { ...attempt, questions: [question('local-q', { question: both('Unverified local stem') })] },
      test: { id: 't1', exam_id: 'afcat', subject: 'English', is_free: false, questions: [question('catalog-q', { question: both('Unverified catalog stem') })] },
    });
    expect(await screen.findByText('Server verified stem')).toBeTruthy();
    expect(screen.queryByText(/Unverified local stem|Unverified catalog stem/)).toBeNull();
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
