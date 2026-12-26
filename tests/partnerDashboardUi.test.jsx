import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { PartnerStudioScreen } from '../src/features/growth/PartnerStudioScreen.jsx';

vi.mock('../src/data/growthService.js', async () => {
  const actual = await vi.importActual('../src/data/growthService.js');
  return {
    ...actual,
    fetchPartnerDashboard: vi.fn(),
    updatePartnerUpi: vi.fn(),
  };
});

import { fetchPartnerDashboard, updatePartnerUpi } from '../src/data/growthService.js';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const FULL_PAYLOAD = {
  partner: {
    id: 'p1',
    partner_name: 'Defence Radar Telegram',
    partner_code: 'ATC2026',
    upi_id: 'radar@okaxis',
    discount_99: 10,
    discount_249: 20,
    total_clicks: 420,
    unique_visitors: 310,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
  },
  stats: {
    total_clicks: 420,
    unique_visitors: 310,
    clicks_today: 12,
    clicks_7d: 96,
    clicks_30d: 380,
    total_signups: 68,
    signups_7d: 14,
    signups_30d: 55,
    total_sales: 30,
    sales_99: 18,
    sales_249: 12,
    sales_7d: 6,
    sales_30d: 24,
    buyers: 29,
    pending_payout: 275,
    total_paid_out: 850,
    total_earned: 1125,
    gross_revenue: 3960,
    earned_99: 380,
    earned_249: 745,
    current_tier: 'pro',
  },
  conversions: [
    {
      id: 'c1',
      masked_buyer_email: 'ro***@gmail.com',
      plan_type: '1y_249',
      original_price: 249,
      final_price_paid: 229,
      commission_amount: 65,
      tier_applied: 'pro',
      payout_status: 'pending',
      created_at: '2026-12-21T10:00:00Z',
    },
    {
      id: 'c2',
      masked_buyer_email: 'an***@gmail.com',
      plan_type: '3m_99',
      original_price: 99,
      final_price_paid: 89,
      commission_amount: 25,
      tier_applied: 'pro',
      payout_status: 'paid',
      created_at: '2026-12-18T10:00:00Z',
    },
  ],
  payouts: [
    { id: 'pay1', amount: 850, upi_id: 'radar@okaxis', utr_number: 'UTR4356789012', paid_at: '2026-12-15T10:00:00Z' },
  ],
  daily: [
    { day: '2026-12-24', opens: 18, signups: 3, sales: 0 },
    { day: '2026-12-25', opens: 26, signups: 5, sales: 1 },
    { day: '2026-12-26', opens: 12, signups: 2, sales: 1 },
  ],
  recent_signups: [
    { masked_name: 'Aarav', masked_email: 'aa***@gmail.com', created_at: '2026-12-25T10:00:00Z' },
  ],
};

describe('PartnerStudioScreen — full creator telemetry', () => {
  it('shows link opens, signups, pass sales, earnings, funnel, plan mix and activity', async () => {
    fetchPartnerDashboard.mockResolvedValue({ ok: true, error: null, data: FULL_PAYLOAD });
    updatePartnerUpi.mockResolvedValue({ ok: true });

    render(<PartnerStudioScreen onBack={vi.fn()} showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Defence Radar Telegram')).toBeTruthy();
    });

    // Headline KPIs: how many opened the link, how many signed up, what sold.
    expect(screen.getByText('Link Opens')).toBeTruthy();
    expect(screen.getAllByText('420').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/310 unique visitors/)).toBeTruthy();
    expect(screen.getAllByText('Signups').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Passes Sold')).toBeTruthy();
    expect(screen.getByText(/3M: 18 · 1Y: 12/)).toBeTruthy();

    // Money: lifetime, pending, paid, gross revenue and per-plan commission.
    expect(screen.getByText('₹1,125')).toBeTruthy();
    expect(screen.getByText('₹275')).toBeTruthy();
    expect(screen.getAllByText('₹850').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Revenue ₹3,960/)).toBeTruthy();
    expect(screen.getByText(/18 sold · commission ₹380/)).toBeTruthy();
    expect(screen.getByText(/12 sold · commission ₹745/)).toBeTruthy();

    // Funnel + tier ladder.
    expect(screen.getByText('Your Funnel')).toBeTruthy();
    expect(screen.getAllByText(/16.2% of opens/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/44.1% of signups converted into paid Pass/)).toBeTruthy();
    expect(screen.getByText('Pro Partner')).toBeTruthy();

    // Activity + ledger + masked signups.
    expect(screen.getByText('Last 14 Days')).toBeTruthy();
    expect(screen.getByText('Pass Sales (2)')).toBeTruthy();
    expect(screen.getAllByText(/1-Year Pass/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/3-Month Pass/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('ro***@gmail.com')).toBeTruthy();
    expect(screen.getByText('+₹65')).toBeTruthy();
    expect(screen.getByText('Latest Signups')).toBeTruthy();
    expect(screen.getByText('aa***@gmail.com')).toBeTruthy();
    expect(screen.getByText('UTR4356789012')).toBeTruthy();
  });

  it('saves the UPI ID from the studio form', async () => {
    fetchPartnerDashboard.mockResolvedValue({ ok: true, error: null, data: FULL_PAYLOAD });
    updatePartnerUpi.mockResolvedValue({ ok: true });
    const toast = vi.fn();

    render(<PartnerStudioScreen onBack={vi.fn()} showToast={toast} />);

    await waitFor(() => {
      expect(screen.getByText('Defence Radar Telegram')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Partner UPI ID'), { target: { value: 'newcreator@ybl' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Payout UPI ID/i }));

    await waitFor(() => {
      expect(updatePartnerUpi).toHaveBeenCalledWith('p1', 'newcreator@ybl');
    });
  });

  it('stays locked (no self-serve access) when the account is not an approved partner', async () => {
    fetchPartnerDashboard.mockResolvedValue({ ok: false, error: 'not_partner', data: null });
    const refresh = vi.fn().mockResolvedValue({ ok: true, status: { is_partner: false, reason: 'not_partner' } });

    render(
      <PartnerStudioScreen
        onBack={vi.fn()}
        showToast={vi.fn()}
        partnerAccess={{ is_partner: false, reason: 'not_partner' }}
        onRefreshAccess={refresh}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Partner Studio locked')).toBeTruthy();
    });
    expect(screen.getByText(/owner-approved creators/)).toBeTruthy();
    // Invite-only: no "check access" loop for a student who was never approved.
    expect(screen.queryByRole('button', { name: /Check access again/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Return to Dashboard/i })).toBeTruthy();
  });
});
