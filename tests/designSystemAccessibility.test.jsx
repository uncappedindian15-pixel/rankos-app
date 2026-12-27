import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import {
  AnimatedProgressRing,
  ScrollToTopPill,
  SculptedEmptyState,
} from '../src/design-system/primitives.jsx';
import { ProgressRing, StatTile } from '../src/design-system/index.jsx';

function wrap(ui) {
  return <LazyMotion features={domMax}>{ui}</LazyMotion>;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('design-system accessibility regressions', () => {
  it('gives each progress ring a unique gradient and an accessible name', () => {
    const { container } = render(wrap(
      <>
        <AnimatedProgressRing percentage={25} label="Score" />
        <AnimatedProgressRing percentage={75} label="Progress" />
      </>,
    ));

    const gradientIds = [...container.querySelectorAll('linearGradient')].map((gradient) => gradient.id);
    expect(gradientIds).toHaveLength(2);
    expect(new Set(gradientIds).size).toBe(2);
    expect(screen.getByRole('img', { name: 'Score: 25%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Progress: 75%' })).toBeTruthy();
  });

  it('keeps dark-stage ring text on dark-surface tokens in either theme', () => {
    render(<AnimatedProgressRing percentage={25} isDark label="Score" />);

    expect(screen.getByText('25%').style.color).toBe('var(--rk-hero-dark-ink)');
    expect(screen.getByText('Score').style.color).toBe('var(--rk-hero-dark-muted)');
  });

  it('keeps empty-state kickers at the design-system minimum type size', () => {
    render(<SculptedEmptyState title="Empty" kicker="STATUS" />);
    expect(screen.getByText('STATUS').className).toContain('text-[var(--rk-type-xs)]');
  });

  it('keeps bilingual stat labels at the Hindi 12px floor', () => {
    render(<StatTile hi label="सटीकता" value="50%" />);
    const label = screen.getByText('सटीकता');
    expect(label.className).toContain('rk-lang-hi');
    expect(label.className).toContain('text-xs');
    expect(label.className).not.toContain('rk-micro');
  });

  it('removes the progress transition when reduced motion is requested', async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always"><ProgressRing value={50} /></MotionConfig>,
    );
    const progressCircle = container.querySelectorAll('circle')[1];

    await waitFor(() => expect(progressCircle.style.transition).toBe('none'));
  });

  it('uses instant scrolling for the back-to-top control with reduced motion', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(800);

    render(
      <MotionConfig reducedMotion="always"><ScrollToTopPill /></MotionConfig>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Back to top' }));

    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' }));
  });
});
