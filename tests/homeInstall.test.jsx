import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { getExamById } from '../src/core/exams.js';

const afcat = getExamById('afcat');

afterEach(() => cleanup());

const baseState = {
  tests: [],
  attempts: [],
  mistakes: [],
  dailyGoals: [],
  streakDays: 0,
  targetExamId: 'afcat',
};

function renderHome(props = {}) {
  return render(
    <MissionCockpit
      appState={{ ...baseState, ...props.appState }}
      setAppState={() => {}}
      targetExam={afcat}
      hasPass={false}
      passEndsAt={null}
      passPending={false}
      onOpenPass={() => {}}
      onOpenTool={() => {}}
      {...props}
    />
  );
}

describe('Home app download entry', () => {
  it('shows a clear Install App CTA and uses the existing install flow', () => {
    const onInstallApp = vi.fn();
    renderHome({ showInstallBanner: true, onInstallApp });

    expect(screen.getByText('Download RankVolt App')).toBeTruthy();
    const installButton = screen.getByRole('button', { name: 'Install App' });
    expect(installButton.className).toContain('min-h-[44px]');
    fireEvent.click(installButton);
    expect(onInstallApp).toHaveBeenCalledTimes(1);
  });

  it('has a separate accessible dismiss action', () => {
    const onDismissInstallBanner = vi.fn();
    renderHome({
      showInstallBanner: true,
      onInstallApp: () => {},
      onDismissInstallBanner,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss app install option' }));
    expect(onDismissInstallBanner).toHaveBeenCalledTimes(1);
  });

  it('does not add an install card when the app cannot offer installation', () => {
    renderHome({ showInstallBanner: false, onInstallApp: vi.fn() });
    expect(screen.queryByText('Download RankVolt App')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Install App' })).toBeNull();
  });
});
