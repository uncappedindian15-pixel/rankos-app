import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import { InstallSheet } from '../src/app/Shell.jsx';
import {
  AnimatedNumber,
  AnimatedProgressRing as UltraAnimatedProgressRing,
  ScrollToTopPill as UltraScrollToTopPill,
} from '../src/ultra/motion.jsx';
import { AnimatedProgressRing } from '../src/design-system/primitives.jsx';

function wrap(ui) {
  return <LazyMotion features={domMax}>{ui}</LazyMotion>;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('motion and install-sheet accessibility regressions', () => {
  it('keeps InstallSheet non-modal and closes it with Escape', () => {
    const onDismiss = vi.fn();
    render(wrap(<InstallSheet open hasPrompt onDismiss={onDismiss} />));

    const dialog = screen.getByRole('dialog', { name: 'Install RankVolt App' });
    expect(dialog.getAttribute('aria-modal')).toBe('false');
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close install dialog' }), { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders the InstallSheet entrance without motion when reduced motion is configured', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <InstallSheet open hasPrompt />
      </MotionConfig>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Install RankVolt App' });
    await waitFor(() => expect(dialog.style.opacity).toBe('1'));
  });

  it('updates animated numbers immediately when reduced motion is configured', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <AnimatedNumber value={42} />
      </MotionConfig>,
    );

    await waitFor(() => expect(screen.getByText('42')).toBeTruthy());
  });

  it('uses the canonical accessible progress ring through the Ultra export', () => {
    expect(UltraAnimatedProgressRing).toBe(AnimatedProgressRing);
  });

  it('uses instant scrolling for the Ultra back-to-top control with reduced motion', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(600);

    render(
      <MotionConfig reducedMotion="always">
        <UltraScrollToTopPill />
      </MotionConfig>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Scroll back to top' }));

    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' }));
  });
});
