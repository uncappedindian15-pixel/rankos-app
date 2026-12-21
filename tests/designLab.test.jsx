import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DesignLab } from '../src/design-lab/DesignLab.jsx';

afterEach(() => cleanup());
const phone = () => document.querySelector('.phone');

describe('design lab v3 — two structurally different directions', () => {
  it('offers Climb + Briefing with different bottom navigation', () => {
    render(<DesignLab />);
    expect(screen.getByRole('tab', { name: /The Climb/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /The Briefing/ })).toBeTruthy();
    const nav = within(phone()).getByRole('navigation', { name: 'App' });
    expect(within(nav).getByRole('button', { name: /Path/ })).toBeTruthy();
    expect(within(nav).getByRole('button', { name: /Ranks/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /The Briefing/ }));
    expect(within(nav).getByRole('button', { name: /Today/ })).toBeTruthy();
    expect(within(nav).queryByRole('button', { name: /Ranks/ })).toBeNull();
  });

  it('Home: new user sees ONE primary action; progress user sees path + continue', () => {
    render(<DesignLab />);
    const cta = within(phone()).getByRole('button', { name: /Begin Block 1/ });
    expect(cta.classList.contains('cta')).toBe(true);
    expect(cta.textContent).not.toMatch(/ICG/);
    fireEvent.click(screen.getByRole('button', { name: 'With progress' }));
    expect(within(phone()).getByText('You are here')).toBeTruthy();
    expect(within(phone()).getByRole('button', { name: 'Start Block 1' })).toBeTruthy();
    expect(within(phone()).getByText(/42 days to go/)).toBeTruthy();
  });

  it('Question: selecting the right answer gives XP feedback, wrong answer saves to Mistake Vault', () => {
    render(<DesignLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Question' }));
    fireEvent.click(within(phone()).getByRole('radio', { name: /Perpendicular/ }));
    expect(within(phone()).getByText(/Correct · \+10 XP/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Wrong' }));
    expect(within(phone()).getByText(/Mistake Vault/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Unanswered' }));
    expect(within(phone()).getByRole('button', { name: 'Check answer' })).toBeTruthy();
  });

  it('Result + Pass: score is shown, Pass is honest about Free Beta', () => {
    render(<DesignLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Result' }));
    expect(within(phone()).getByText('16/20')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Pass' }));
    expect(within(phone()).getByText(/Free Beta — everything is open/)).toBeTruthy();
    expect(within(phone()).getByText('₹99')).toBeTruthy();
    expect(within(phone()).getByText('₹249')).toBeTruthy();
    expect(within(phone()).getByText(/One-time payment/)).toBeTruthy();
    expect(within(phone()).queryByText(/hurry|limited time|offer ends/i)).toBeNull();
  });

  it('theme toggle flips to a separately-designed dark theme', () => {
    const { container } = render(<DesignLab />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(container.querySelector('.design-lab').classList.contains('theme-dark')).toBe(true);
  });
});
