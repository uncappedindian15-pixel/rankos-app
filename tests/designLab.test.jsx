import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DesignLab } from '../src/design-lab/DesignLab.jsx';

afterEach(() => cleanup());

describe('isolated design lab — 3 directions', () => {
  it('offers three concepts, Home/Question/Pass screens, theme + language toggles', () => {
    const { container } = render(<DesignLab />);
    expect(container.querySelector('.design-lab').classList.contains('concept-chart')).toBe(true);
    for (const name of ['The Course Chart', 'The Practice Copy', 'The Admit Card']) {
      expect(screen.getByRole('tab', { name: new RegExp(name) })).toBeTruthy();
    }
    for (const name of ['Home', 'Question', 'Pass']) {
      expect(screen.getAllByRole('tab', { name }).length).toBeGreaterThan(0);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(container.querySelector('.design-lab').classList.contains('theme-dark')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));
    expect(screen.getByText(/नमस्ते, आरव/)).toBeTruthy();
  });

  it('question screen selects an answer and Pass shows real high-contrast prices', () => {
    render(<DesignLab />);
    fireEvent.click(screen.getAllByRole('tab', { name: 'Question' })[0]);
    const answer = screen.getByRole('radio', { name: /parallel to each other/ });
    fireEvent.click(answer);
    expect(answer.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getAllByRole('tab', { name: 'Pass' })[0]);
    expect(screen.getByText('₹99')).toBeTruthy();
    expect(screen.getByText('₹249')).toBeTruthy();
    expect(screen.getByText(/One-time payment/)).toBeTruthy();
    const plan = screen.getByRole('radio', { name: /3 months/ });
    fireEvent.click(plan);
    expect(plan.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('button', { name: /Get the Pass — ₹99/ })).toBeTruthy();
  });
});
