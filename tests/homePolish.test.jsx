/**
 * Home polish contract (26 Dec 2026).
 *
 * Owner report: "dashboard section ka text zyada bada lag raha hai" and the Pass
 * banner made the whole Home look messy. Home now has:
 *  1. a compact greeting + ONE quiet plan chip (never a price-led second CTA row),
 *  2. one calm type ramp (no 3xl display numbers inside the dashboard card),
 *  3. exactly one Pass call-to-action (the metal card) — no gold banner
 *     competing inside Today's Targets, and no duplicated shortcut row,
 *  4. every piece of readable text at the 12px design floor.
 *
 * The soft brand tints on the study tiles are an earlier owner request
 * (tests/home.test.jsx) and must stay colourful.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MissionCockpit } from '../src/features/home/MissionCockpit.jsx';
import { UpdateReadyPill } from '../src/app/Shell.jsx';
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

const renderHome = (props = {}) => render(
  <MissionCockpit
    appState={{ ...baseState, ...props.appState }}
    setAppState={() => {}}
    targetExam={afcat}
    hasPass={false}
    passEndsAt={null}
    passPending={false}
    onOpenPass={() => {}}
    onOpenTool={() => {}}
    showPassPromo
    {...props}
  />
);

describe('Home header stays quiet', () => {
  it('shows a single plan chip and never a price inside the header', () => {
    renderHome();
    const header = screen.getByRole('banner');
    expect(within(header).getByText('Free plan')).toBeTruthy();
    expect(header.textContent).not.toMatch(/₹/);
    expect(header.textContent).not.toMatch(/Get Pass/i);
  });

  it('keeps the PRO chip inline for a paid student', () => {
    renderHome({ hasPass: true, passEndsAt: '2027-06-23T00:00:00.000Z' });
    const header = screen.getByRole('banner');
    expect(within(header).getAllByText('PRO').length).toBe(1);
    expect(within(header).queryByText('Free plan')).toBeNull();
  });
});

describe('one Pass call-to-action', () => {
  it('offers the Pass exactly once on Home (no promo banner inside the targets card)', () => {
    renderHome();
    expect(screen.getAllByRole('button', { name: /^Unlock$/ }).length).toBe(1);
    expect(screen.queryByText(/Unlock all 5 exams with RankVolt Pass/i)).toBeNull();
    // The quiet footer links stay available without shouting.
    expect(screen.getByRole('button', { name: /Unlock all 5 exams/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Refer & Earn/i })).toBeTruthy();
  });
});

describe('dashboard type ramp', () => {
  it('keeps the progress card free of display-size numbers', () => {
    const { container } = renderHome({
      appState: { attempts: [{ examId: 'afcat', testId: 't1', correct: 8, wrong: 2, skipped: 0 }] },
    });
    const card = container.querySelector('[aria-label="Your progress"]');
    expect(card).toBeTruthy();
    const markup = card.innerHTML;
    expect(markup).not.toMatch(/text-3xl|text-4xl|text-5xl/);
    // Dense density pass: labels use .rk-micro, values stay compact.
    expect(markup).toContain('rk-micro');
    expect(markup).toMatch(/text-\[13px\]/);
  });

  it('does not repeat the shortcut row that duplicated More tools', () => {
    renderHome();
    for (const name of ['Rankers', /^Vault/]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });

  it('respects the 12px type floor on the Pass card', () => {
    const { container } = renderHome();
    const card = container.querySelector('.rk-titanium-card');
    expect(card).toBeTruthy();
    const markup = card.innerHTML;
    // Nothing below the design-system floor (9.5px / 10px / 8.5px were used here).
    expect(markup).not.toMatch(/text-\[(8|9|10|11)(\.\d+)?px\]/);
  });
});

describe('home action bar stays slim', () => {
  it('answers "how many / how long" in one short line', () => {
    renderHome({
      hasPass: true,
      appState: { tests: [{ id: 't1', exam_id: 'afcat', content_type: 'block', block_number: 1, is_free: true, title: 'AFCAT Full Mock 1', question_count: 100 }] },
    });
    const meta = screen.getByText(/questions · timed/);
    expect(meta.textContent.length).toBeLessThan(40);
    expect(meta.textContent).not.toMatch(/timed test$/);
  });
});

describe('installed-PWA update notice', () => {
  it('stays hidden until a new worker takes over', () => {
    const { container } = render(<UpdateReadyPill visible={false} buildStamp="2026-12-26 12:40 UTC" />);
    expect(container.firstChild).toBeNull();
  });

  it('shows the build stamp with a one-tap refresh', () => {
    render(<UpdateReadyPill visible buildStamp="2026-12-26 12:40 UTC" />);
    expect(screen.getByText('New version ready')).toBeTruthy();
    expect(screen.getByText('2026-12-26 12:40 UTC')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
  });
});
