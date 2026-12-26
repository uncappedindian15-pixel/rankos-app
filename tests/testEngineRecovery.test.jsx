import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const h = vi.hoisted(() => ({
  saveActiveTest: vi.fn(async () => true),
  clearActiveTest: vi.fn(async () => true),
}));

vi.mock('../src/services/offlineCache', () => ({
  ACTIVE_TEST_KEY: 'rankvolt_active_test_v1',
  offlineCache: {
    saveActiveTest: h.saveActiveTest,
    clearActiveTest: h.clearActiveTest,
  },
}));

vi.mock('../src/shared/sound.js', () => ({
  playChime: vi.fn(),
  playSoftTap: vi.fn(),
  playSuccess: vi.fn(),
  playTick: vi.fn(),
}));

import { TestEngineScreen } from '../src/features/cbt-engine/TestEngine.jsx';

const question = {
  id: 'q1',
  subject: 'English',
  question: { en: 'Choose the correct word?', hi: 'Choose the correct word?' },
  options: { en: ['one', 'two', 'three', 'four'], hi: ['one', 'two', 'three', 'four'] },
  correct_index: 0,
  solution: {
    short_trick: { en: 'trick', hi: 'trick' },
    detailed: { en: 'detail', hi: 'detail' },
    exam_trap: { en: 'trap', hi: 'trap' },
  },
};

function renderEngine(onSubmit, canPersist = () => true) {
  const test = {
    id: 'test-1',
    exam_id: 'afcat',
    title: 'Recovery paper',
    subject: 'English',
    duration_minutes: 10,
    positive_marks: 1,
    negative_marks: 0,
    questions: [question],
  };
  return render(
    <TestEngineScreen
      session={{
        test,
        mode: 'practice',
        serverBacked: false,
        resumeData: {
          attemptId: 'att-recovery-1',
          currentIndex: 0,
          answers: { q1: 0 },
          visited: { q1: true },
          marked: {},
          questionTimes: {},
          startedAt: Date.now() - 1000,
        },
      }}
      mistakes={[]}
      onToggleMistake={vi.fn()}
      onExit={vi.fn()}
      onSaveExit={vi.fn()}
      onSubmit={onSubmit}
      showToast={vi.fn()}
      canPersist={canPersist}
    />,
  );
}

afterEach(() => {
  cleanup();
  h.saveActiveTest.mockClear();
  h.clearActiveTest.mockClear();
  window.localStorage.clear();
});

describe('CBT submit recovery', () => {
  it('keeps the snapshot on failure and clears only after confirmed retry', async () => {
    const onSubmit = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    renderEngine(onSubmit);

    fireEvent.click(screen.getByRole('button', { name: 'Finish Practice' }));
    fireEvent.click(screen.getByRole('button', { name: /Submit & Score/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(h.clearActiveTest).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('rankvolt_active_test_v1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Submit & Score/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(h.clearActiveTest).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[1][0].id).toBe(onSubmit.mock.calls[0][0].id);
    expect(window.localStorage.getItem('rankvolt_active_test_v1')).toBeNull();
  });

  it('keeps both recovery copies when persistence becomes stale during submit', async () => {
    let allowed = true;
    let confirmSubmit;
    const onSubmit = vi.fn(() => new Promise((resolve) => { confirmSubmit = resolve; }));
    renderEngine(onSubmit, () => allowed);

    fireEvent.click(screen.getByRole('button', { name: 'Finish Practice' }));
    fireEvent.click(screen.getByRole('button', { name: /Submit & Score/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(window.localStorage.getItem('rankvolt_active_test_v1')).toBeTruthy();

    allowed = false;
    confirmSubmit(true);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    await Promise.resolve();

    expect(h.clearActiveTest).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('rankvolt_active_test_v1')).toBeTruthy();
  });
});
