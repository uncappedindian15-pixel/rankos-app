/**
 * RankVolt — Razorpay branding, post-payment confirmation and Active Pass UX.
 * Locks the owner-visible behaviour: Dark Navy checkout options with the real
 * brand icon, prefill without dummy phones, `#r1`/`#r2` hash cleanup, the
 * activation card, and the "Extend" CTAs for paid students.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFile } from 'node:fs/promises';
import { PassScreen } from '../src/features/pass/PassScreen.jsx';
import { PaywallModal } from '../src/features/pass/PaywallModal.jsx';
import { PassActivatedModal } from '../src/features/pass/PassActivatedModal.jsx';
import { buyPassWithRazorpay, clearCheckoutHash } from '../src/data/razorpayClient.js';

const ENDS_AT = '2027-03-25T00:00:00.000Z';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete window.Razorpay;
});

describe('Razorpay checkout branding', () => {
  it('opens checkout with RankVolt branding, Dark Navy theme and the /public icon', async () => {
    vi.stubEnv('VITE_RAZORPAY_KEY_ID', 'rzp_test_brand');
    const fetchMock = vi.fn(async (url) => ({
      ok: true,
      json: async () => (String(url).includes('create-order')
        ? { order_id: 'order_brand', amount: 9900, currency: 'INR' }
        : { ok: true, pro_expires_at: ENDS_AT }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    let options = null;
    window.Razorpay = class FakeRazorpay {
      constructor(opts) { options = opts; }
      on() {}
      open() {}
    };

    const promise = buyPassWithRazorpay({
      planId: 'pass_3m',
      buyer: { displayName: 'Aarav Sharma', email: 'aarav@example.com' },
    });
    // Flush the async order request so the modal options exist.
    await vi.waitFor(() => expect(options).not.toBeNull());

    expect(options.name).toBe('RankVolt');
    expect(options.description).toBe('3-Month RankVolt Pass (90 Days)');
    expect(options.theme.color).toBe('#0B1221');
    expect(options.image).toMatch(/^https?:\/\/.+\/pwa-192x192\.png$/);
    expect(options.prefill).toEqual({ name: 'Aarav Sharma', email: 'aarav@example.com' });
    // No saved phone on this profile → Razorpay must not receive one.
    expect(options.prefill.contact).toBeUndefined();

    options.handler({
      razorpay_order_id: 'order_brand',
      razorpay_payment_id: 'pay_brand',
      razorpay_signature: 'sig_brand',
    });
    const result = await promise;
    expect(result.ok).toBe(true);
    expect(result.proExpiresAt).toBe(ENDS_AT);
  });

  it('uses the 1-Year description and ships the real icon from /public', async () => {
    vi.stubEnv('VITE_RAZORPAY_KEY_ID', 'rzp_test_year');
    vi.stubGlobal('fetch', vi.fn(async (url) => ({
      ok: true,
      json: async () => (String(url).includes('create-order')
        ? { order_id: 'order_year', amount: 24900, currency: 'INR' }
        : { ok: true, pro_expires_at: ENDS_AT }),
    })));
    let options = null;
    window.Razorpay = class FakeRazorpay {
      constructor(opts) { options = opts; }
      on() {}
      open() {}
    };

    const promise = buyPassWithRazorpay({ planId: 'pass_1y', buyer: { email: 'a@b.com', phone: '+919876543210' } });
    await vi.waitFor(() => expect(options).not.toBeNull());
    expect(options.description).toBe('1-Year RankVolt Pass (365 Days)');
    expect(options.theme.color).toBe('#0B1221');
    expect(options.prefill.contact).toBe('+919876543210');

    // The icon path must exist in /public so the logo pill never renders blank.
    const iconPath = `${process.cwd()}/public${new URL(options.image).pathname}`;
    const bytes = await readFile(iconPath);
    expect(bytes.byteLength).toBeGreaterThan(0);

    options.modal.ondismiss();
    await expect(promise).rejects.toMatchObject({ code: 'user_cancelled' });
  });

  it('clears a leftover #r1/#r2 hash without reloading the page', () => {
    window.history.replaceState(null, '', '/practice?tab=mock#r2');
    const pathBefore = window.location.href.length;
    clearCheckoutHash();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/practice');
    expect(window.location.search).toBe('?tab=mock');
    expect(window.location.href.length).toBeLessThan(pathBefore);

    // A non-shell hash (e.g. an OAuth fragment) is never touched.
    window.history.replaceState(null, '', '/#access_token=abc');
    clearCheckoutHash();
    expect(window.location.hash).toBe('#access_token=abc');
  });
});

describe('Post-payment confirmation card', () => {
  it('shows the status, plan, exact validity date, days left and CTA', () => {
    const onStart = vi.fn();
    render(<PassActivatedModal activation={{ planId: 'pass_3m', endsAt: ENDS_AT }} onStartStudying={onStart} />);
    expect(screen.getByText('RankVolt Pass Activated')).toBeTruthy();
    expect(screen.getByText('3-Month RankVolt Pass')).toBeTruthy();
    expect(screen.getByText(/Valid till 25 Mar 2027/)).toBeTruthy();
    expect(screen.getByText(/days left|Expires today/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Start Studying/ }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('renders nothing until a payment is verified', () => {
    render(<PassActivatedModal activation={null} onStartStudying={() => {}} />);
    expect(screen.queryByText('RankVolt Pass Activated')).toBeNull();
  });
});

describe('Active Pass visibility', () => {
  it('paywall shows the active banner with days left and expiry date', () => {
    render(
      <PaywallModal
        testTitle="AFCAT Full Mock 02"
        test={{ title: 'AFCAT Full Mock 02', mock_type: 'full', questions: [] }}
        settings={{ mode: 'razorpay', price3m: 99, price1y: 249 }}
        hasPass
        passEndsAt={ENDS_AT}
        onViewPass={() => {}}
        onClose={() => {}}
      />
    );
    const banner = screen.getByRole('status');
    expect(banner.textContent).toMatch(/Active Pass/);
    expect(banner.textContent).toMatch(/\d+ days left/);
    expect(banner.textContent).toMatch(/Valid till \d{2} [A-Z][a-z]{2} \d{4}/);
    expect(screen.getByRole('button', { name: /See RankVolt Pass to extend/ })).toBeTruthy();
  });

  it('pass poster relabels plan CTAs to Extend for paid students', () => {
    render(
      <PassScreen
        settings={{ mode: 'razorpay', price3m: 99, price1y: 249 }}
        hasPass
        passEndsAt={ENDS_AT}
        onCheckout={() => {}}
        onBack={() => {}}
      />
    );
    expect(screen.getByText('Extend +3 Months')).toBeTruthy();
    expect(screen.getByText('Extend +1 Year')).toBeTruthy();
    expect(screen.queryByText('Choose 3 Months')).toBeNull();
    const status = screen.getByRole('status');
    expect(status.textContent).toMatch(/Active Pass/);
    expect(status.textContent).toMatch(/Valid till \d{2} [A-Z][a-z]{2} \d{4}/);
  });

  it('free students still see the original Choose labels', () => {
    render(<PassScreen settings={{ mode: 'razorpay', price3m: 99, price1y: 249 }} onCheckout={() => {}} onBack={() => {}} />);
    expect(screen.getByText('Choose 3 Months')).toBeTruthy();
    expect(screen.getByText('Choose 1 Year')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
