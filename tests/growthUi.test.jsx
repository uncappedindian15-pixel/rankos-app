import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { PassScreen } from '../src/features/pass/PassScreen.jsx';
import { ReferEarnScreen } from '../src/features/growth/ReferEarnScreen.jsx';
import { PartnerStudioScreen } from '../src/features/growth/PartnerStudioScreen.jsx';
import { WeeklyPayoutsPanel } from '../src/features/admin/WeeklyPayoutsPanel.jsx';
import {
  captureReferralAttributionFromUrl,
  readStoredReferral,
  clearStoredReferral,
  REF_STORAGE_KEY,
} from '../src/services/attribution.js';

vi.mock('../src/data/growthService.js', async () => {
  const actual = await vi.importActual('../src/data/growthService.js');
  return {
    ...actual,
    trackPartnerClick: vi.fn().mockResolvedValue(true),
    fetchMyReferralDashboard: vi.fn(),
    fetchPartnerDashboard: vi.fn(),
    updatePartnerUpi: vi.fn(),
    fetchAdminPartners: vi.fn(),
    adminSettlePartnerPayout: vi.fn(),
  };
});

import {
  fetchMyReferralDashboard,
  fetchPartnerDashboard,
  updatePartnerUpi,
  fetchAdminPartners,
  adminSettlePartnerPayout,
} from '../src/data/growthService.js';

afterEach(() => {
  cleanup();
});

describe('Global ?ref=CODE attribution engine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('captures ?ref=CODE into 30-day localStorage, cleans URL, and overwrites with newer code', () => {
    window.history.replaceState({}, '', '/?ref=atc2026&utm=tg');
    const code1 = captureReferralAttributionFromUrl();
    expect(code1).toBe('ATC2026');
    expect(readStoredReferral()?.code).toBe('ATC2026');
    expect(window.location.search).toBe('?utm=tg');

    // Newer referral code overwrites old one cleanly
    window.history.replaceState({}, '', '/?ref=rv9k2m1');
    const code2 = captureReferralAttributionFromUrl();
    expect(code2).toBe('RV9K2M1');
    expect(readStoredReferral()?.code).toBe('RV9K2M1');
  });

  it('does NOT strip OAuth callback parameters when ?ref= is present alongside ?code=', () => {
    window.history.replaceState({}, '', '/?ref=ATC2026&code=oauth_pkce_token');
    captureReferralAttributionFromUrl();
    expect(readStoredReferral()?.code).toBe('ATC2026');
    expect(window.location.search).toContain('code=oauth_pkce_token');
  });

  it('expires stored attribution strictly after 30 days', () => {
    const expiredTs = Date.now() - (31 * 24 * 60 * 60 * 1000);
    window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify({ code: 'OLD2026', savedAt: expiredTs }));
    expect(readStoredReferral()).toBeNull();
    clearStoredReferral();
  });
});

describe('PassScreen promo / referral code dynamic pricing', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('applies valid partner promo code, strikes through original prices, and updates checkout + manual UPI', async () => {
    const mockValidate = vi.fn().mockResolvedValue({
      valid: true,
      type: 'partner',
      code: 'ATC2026',
      discount_99: 10,
      discount_249: 20,
      label: 'Defence Radar Creator Code',
    });
    const checkout = vi.fn();

    render(
      <PassScreen
        settings={{ mode: 'razorpay', price3m: 99, price1y: 249 }}
        onCheckout={checkout}
        validatePromoCodeFn={mockValidate}
      />
    );

    const input = screen.getByLabelText('Referral or creator code');
    fireEvent.change(input, { target: { value: 'atc2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(screen.getByText(/Code ATC2026 applied/i)).toBeTruthy();
    });

    expect(screen.getByText('₹89')).toBeTruthy();
    expect(screen.getByText('Save ₹10')).toBeTruthy();
    expect(screen.getByText('₹229')).toBeTruthy();
    expect(screen.getByText('Save ₹20')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /₹229/ }));
    expect(checkout).toHaveBeenCalledWith('pass_1y', {
      appliedCode: 'ATC2026',
      finalAmountRupees: 229,
      onStage: expect.any(Function),
    });
  });

  it('shows discounted manual UPI amount and code in UPI payment note', async () => {
    const mockValidate = vi.fn().mockResolvedValue({
      valid: true,
      type: 'partner',
      code: 'ATC2026',
      discount_99: 10,
      discount_249: 20,
      label: 'Creator Code',
    });

    render(
      <PassScreen
        settings={{ mode: 'manual_upi', upiId: 'rankvolt@okhdfc', price3m: 99, price1y: 249 }}
        initialPromoCode="ATC2026"
        validatePromoCodeFn={mockValidate}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('₹89')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /₹89/ }));
    const upiLink = screen.getByRole('link', { name: /Continue in UPI app/ });
    expect(upiLink.getAttribute('href')).toContain('am=89');
    expect(upiLink.getAttribute('href')).toContain('ATC2026');
  });
});

describe('ReferEarnScreen — Student Referral UI', () => {
  it('renders referral toolkit, milestone bar, 60-day cap, and masked friends statuses', async () => {
    fetchMyReferralDashboard.mockResolvedValue({
      ok: true,
      data: {
        referral_code: 'RV7X9K2',
        free_referral_days_earned: 25,
        qualified_count: 3,
        converted_count: 1,
        pro_expires_at: new Date(Date.now() + 10 * 86400000).toISOString(),
        referrals: [
          { id: '1', masked_name: 'Aarav', masked_email: 'aa***@gmail.com', status: 'signed_up', reward_days_granted: 0, created_at: '2026-12-20T10:00:00Z' },
          { id: '2', masked_name: 'Riya', masked_email: 'ri***@gmail.com', status: 'qualified', reward_days_granted: 5, created_at: '2026-12-19T10:00:00Z' },
          { id: '3', masked_name: 'Kabir', masked_email: 'ka***@gmail.com', status: 'converted', reward_days_granted: 35, created_at: '2026-12-18T10:00:00Z' },
        ],
      },
    });

    render(<ReferEarnScreen user={{ uid: 'u1' }} onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue(/\?ref=RV7X9K2$/)).toBeTruthy();
    });

    expect(screen.getByText(/Invite Friends/i)).toBeTruthy();
    expect(screen.getByText('3 / 5')).toBeTruthy();
    expect(screen.getByText('25 / 60 days')).toBeTruthy();
    expect(screen.getByText('Pending (Needs 1 Test)')).toBeTruthy();
    expect(screen.getByText('Qualified (+5d)')).toBeTruthy();
    expect(screen.getByText('Pass Bought (+30d)')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Share on WhatsApp/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Share on Telegram/i })).toBeTruthy();
  });
});

describe('PartnerStudioScreen — Creator Affiliate Dashboard', () => {
  it('renders partner KPIs, masked conversions, UPI update form, and payout UTR history', async () => {
    fetchPartnerDashboard.mockResolvedValue({
      ok: true,
      data: {
        partner: {
          id: 'p1',
          partner_name: 'Defence Radar Telegram',
          partner_code: 'ATC2026',
          upi_id: 'radar@okaxis',
          discount_99: 10,
          discount_249: 20,
          is_active: true,
        },
        stats: {
          total_clicks: 420,
          total_signups: 68,
          total_sales: 30,
          sales_99: 18,
          sales_249: 12,
          pending_payout: 275,
          total_paid_out: 850,
          current_tier: 'pro',
        },
        conversions: [
          { id: 'c1', masked_buyer_email: 'ro***@gmail.com', plan_type: '1y_249', commission_amount: 65, tier_applied: 'pro', payout_status: 'pending', created_at: '2026-12-21T10:00:00Z' },
        ],
        payouts: [
          { id: 'pay1', amount: 850, upi_id: 'radar@okaxis', utr_number: 'UTR4356789012', paid_at: '2026-12-15T10:00:00Z' },
        ],
      },
    });
    updatePartnerUpi.mockResolvedValue({ ok: true });

    const toast = vi.fn();
    render(<PartnerStudioScreen onBack={vi.fn()} showToast={toast} />);

    await waitFor(() => {
      expect(screen.getByText('Defence Radar Telegram')).toBeTruthy();
    });

    expect(screen.getByText('Pro Partner')).toBeTruthy();
    expect(screen.getByText('₹275')).toBeTruthy();
    expect(screen.getAllByText('₹850').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('ro***@gmail.com')).toBeTruthy();
    expect(screen.getByText('UTR4356789012')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Partner UPI ID'), { target: { value: 'newcreator@ybl' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Payout UPI ID/i }));

    await waitFor(() => {
      expect(updatePartnerUpi).toHaveBeenCalledWith('p1', 'newcreator@ybl');
    });
  });
});

describe('WeeklyPayoutsPanel — Owner Admin Payout Queue', () => {
  it('highlights partners >= ₹200 ready for Sunday payout and settles via UTR RPC', async () => {
    fetchAdminPartners.mockResolvedValue({
      ok: true,
      rows: [
        { id: 'p1', partner_name: 'ATC Masters', partner_code: 'ATC2026', user_email: 'c1@test.com', upi_id: 'atc@okhdfc', pending_payout: 340, total_sales: 12 },
        { id: 'p2', partner_name: 'Small Group', partner_code: 'NDA99', user_email: 'c2@test.com', upi_id: 'nda@ybl', pending_payout: 110, total_sales: 2 },
      ],
    });
    adminSettlePartnerPayout.mockResolvedValue({ ok: true, data: { amount: 340 } });

    const toast = vi.fn();
    render(<WeeklyPayoutsPanel showToast={toast} />);

    await waitFor(() => {
      expect(screen.getByText('ATC Masters')).toBeTruthy();
    });

    expect(screen.getByText('Ready for Sunday Payout')).toBeTruthy();
    expect(screen.getByText('Below ₹200 threshold')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('UTR for ATC2026'), { target: { value: 'UTR99887766' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Mark as Paid/i })[0]);

    await waitFor(() => {
      expect(adminSettlePartnerPayout).toHaveBeenCalledWith({
        partnerId: 'p1',
        utrNumber: 'UTR99887766',
        adminNote: '',
      });
    });
  });
});
