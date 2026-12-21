import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DesignLab } from '../src/design-lab/DesignLab.jsx';

afterEach(() => cleanup());

describe('isolated design lab prototype', () => {
  it('offers five original concepts, a theme toggle, and four preview screens', () => {
    const { container } = render(<DesignLab />);
    expect(container.querySelector('.design-lab').classList.contains('concept-voltage')).toBe(true);
    expect(container.querySelector('.design-lab').classList.contains('theme-dark')).toBe(true);
    expect(container.querySelector('.voltage-target-grid')).toBeTruthy();
    expect(screen.queryByRole('img', { name: /Aviation aspirant tracking/ })).toBeNull();
    for (const name of ['Flightline', 'Field Notes', 'Voltage', 'Orbit', 'Formation']) {
      expect(screen.getByRole('tab', { name: new RegExp(name) })).toBeTruthy();
    }
    for (const name of ['Welcome', 'Exams', 'Home', 'Practice']) {
      expect(screen.getByRole('tab', { name })).toBeTruthy();
    }
    fireEvent.click(screen.getByRole('tab', { name: /Orbit/ }));
    expect(container.querySelector('.design-lab').classList.contains('concept-orbit')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(container.querySelector('.design-lab').classList.contains('theme-light')).toBe(true);
  });

  it('supports exam switching, pillar navigation, and a selectable CBT answer', () => {
    render(<DesignLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Exams' }));
    const ndaChoice = screen.getByRole('button', { name: /UPSC NDA/ });
    fireEvent.click(ndaChoice);
    expect(ndaChoice.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('UPSC NDA')).toBeTruthy();
    expect(screen.getByText('THE FIVE PILLARS')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Practice' }));
    const answer = screen.getByRole('button', { name: /angle between magnetic field/ });
    fireEvent.click(answer);
    expect(answer.classList.contains('selected-answer')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Start this 20-Q block/ }));
    expect(screen.getByText('Your practice run')).toBeTruthy();
  });
});
