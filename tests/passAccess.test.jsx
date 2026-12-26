import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PassScreen } from '../src/features/pass/PassScreen.jsx';
import { PaywallModal } from '../src/features/pass/PaywallModal.jsx';

afterEach(() => cleanup());

describe('RankVolt Pass presentation and content-specific paywall', () => {
  it('shows offer prices, comparison, all configured exams and checkout entry points', () => {
    const checkout = vi.fn();
    render(<PassScreen settings={{ price3m: 119, price1y: 279 }} onCheckout={checkout} onBack={() => {}} />);
    expect(screen.getByText(/₹119/)).toBeTruthy();
    expect(screen.getByText(/₹279/)).toBeTruthy();
    expect(screen.getByLabelText('Free and Pro comparison')).toBeTruthy();
    expect(screen.getByLabelText('Included exams').textContent).toMatch(/AFCAT/);
    fireEvent.click(screen.getByRole('button', { name: /Unlock RankVolt Pass/ }));
    expect(checkout).toHaveBeenCalledWith('pass_3m', { onStage: expect.any(Function) });
  });

  it('shows the configured UPI route and amount after choosing a manual plan', () => {
    render(<PassScreen settings={{ mode: 'manual_upi', upiId: 'rankvolt@upi', price3m: 109, price1y: 299 }} onCheckout={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /₹109/ }));
    expect(screen.getByLabelText('Manual UPI payment instructions').textContent).toMatch(/rankvolt@upi/);
    expect(screen.getByRole('link', { name: /Continue in UPI app/ }).getAttribute('href')).toContain('am=109');
  });

  it('keeps locked paper questions out of the upgrade dialog and shows free/paid benefits', () => {
    const { container } = render(<PaywallModal
      testTitle="AFCAT Full Mock 02"
      test={{ title: 'AFCAT Full Mock 02', mock_type: 'full', questions: [{ question: { en: 'A sample question?' }, options: { en: ['Choice A'] } }] }}
      settings={{ mode: 'razorpay', price3m: 99, price1y: 249 }}
      onViewPass={() => {}}
      onClose={() => {}}
    />);
    expect(screen.queryByText('A sample question?')).toBeNull();
    expect(screen.getByText('ALWAYS FREE')).toBeTruthy();
    expect(screen.getByText('WITH PASS')).toBeTruthy();
    expect(container.textContent).toMatch(/₹99/);
    expect(container.textContent).toMatch(/₹249/);
    expect(container.textContent).toMatch(/See RankVolt Pass to unlock/);
  });

  it('never renders locked note or flashcard payloads in the paywall', () => {
    const settings = { mode: 'manual_upi', price3m: 99, price1y: 249 };
    const { rerender } = render(<PaywallModal
      testTitle="Paid chapter notes"
      test={{ content_type: 'note', sections: [{ core_concept: { en: 'Paid note body' } }] }}
      settings={settings}
      onViewPass={() => {}}
      onClose={() => {}}
    />);
    expect(screen.queryByText('Paid note body')).toBeNull();
    expect(screen.queryByRole('button', { name: /Taste this content first/ })).toBeNull();

    rerender(<PaywallModal
      testTitle="Paid flashcard deck"
      test={{ content_type: 'deck', cards: [{ front: { en: 'Paid card front' }, back: { en: 'Paid card answer' } }] }}
      settings={settings}
      onViewPass={() => {}}
      onClose={() => {}}
    />);
    expect(screen.queryByText('Paid card front')).toBeNull();
    expect(screen.queryByText('Paid card answer')).toBeNull();
  });
});
