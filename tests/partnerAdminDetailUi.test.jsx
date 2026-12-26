import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import {
  buildPartnerUpiPayLink,
  summarizePartnerPayout,
  buildPartnerStatementCsv,
  PARTNER_MIN_PAYOUT_INR,
} from '../src/core/growth.js';
import { PartnerDetailDrawer } from '../src/features/admin/PartnerDetailDrawer.jsx';
import { PartnersAdminPanel } from '../src/features/admin/PartnersAdminPanel.jsx';
import { WeeklyPayoutsPanel } from '../src/features/admin/WeeklyPayoutsPanel.jsx';

vi.mock('../src/data/growthService.js', async () => {
  const actual = await vi.importActual('../src/data/growthService.js');
  return {
    ...actual,
    fetchAdminPartners: vi.fn(),
    adminGetPartnerDetail: vi.fn(),
    adminSettlePartnerPayout: vi.fn(),
    adminUpsertPartner: vi.fn(),
    adminTogglePartnerActive: vi.fn(),
  };
});

import {
  fetchAdminPartners,
  adminGetPartnerDetail,
  adminSettlePartnerPayout,
} from '../src/data/growthService.js';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const PARTNER_ROW = {
  id: 'p1',
  user_id: 'u1',
  partner_name: 'Defence Radar Telegram',
  partner_code: 'ATC2026',
  user_email: 'radar.creator@gmail.com',
  channel_url: 'https://t.me/defenceradar',
  upi_id: 'radar@okaxis',
  discount_99: 10,
  discount_249: 20,
  is_active: true,
  access_role: 'partner',
  total_clicks: 420,
  unique_visitors: 310,
  total_signups: 68,
  total_sales: 30,
  pending_payout: 275,
  total_paid_out: 850,
  total_earned: 1125,
  gross_revenue: 3960,
};

const DETAIL_PAYLOAD = {
  partner: {
    id: 'p1',
    user_id: 'u1',
    partner_name: 'Defence Radar Telegram',
    partner_code: 'ATC2026',
    channel_link: 'https://t.me/defenceradar',
    upi_id: 'radar@okaxis',
    discount_99: 10,
    discount_249: 20,
    total_clicks: 420,
    unique_visitors: 310,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-24T10:00:00Z',
    user_email: 'radar.creator@gmail.com',
    user_name: 'Radar Creator',
    user_whatsapp: '9876543210',
    access_role: 'partner',
    joined_at: '2026-11-20T10:00:00Z',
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
    sales_this_month: 9,
    buyers: 29,
    pending_payout: 275,
    pending_count: 2,
    pending_this_month: 90,
    total_paid_out: 850,
    total_earned: 1125,
    earned_99: 380,
    earned_249: 745,
    earned_this_month: 165,
    gross_revenue: 3960,
    current_tier: 'pro',
  },
  pending: { count: 2, amount: 275, this_month: 90 },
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
    {
      id: 'pay1',
      amount: 850,
      upi_id: 'radar@okaxis',
      utr_number: 'UTR4356789012',
      admin_note: 'Sunday batch',
      paid_at: '2026-12-15T10:00:00Z',
    },
  ],
  recent_signups: [
    { masked_name: 'Aarav', masked_email: 'aa***@gmail.com', created_at: '2026-12-25T10:00:00Z' },
  ],
};

describe('partner payout plumbing — pure helpers', () => {
  it('builds a UPI intent link with the pending amount pre-filled', () => {
    const link = buildPartnerUpiPayLink({
      upiId: 'radar@okaxis',
      payeeName: 'Defence Radar',
      amount: 275.4,
      note: 'RankVolt ATC2026',
    });
    expect(link).toBe(
      'upi://pay?pa=radar%40okaxis&pn=Defence%20Radar&am=275&cu=INR&tn=RankVolt%20ATC2026',
    );
  });

  it('returns no link for an invalid UPI id and drops a zero amount', () => {
    expect(buildPartnerUpiPayLink({ upiId: 'not-a-upi', amount: 500 })).toBe('');
    expect(buildPartnerUpiPayLink({ upiId: '', amount: 500 })).toBe('');
    const zero = buildPartnerUpiPayLink({ upiId: 'radar@okaxis', amount: 0 });
    expect(zero).not.toContain('am=');
    expect(zero).toContain('pa=radar%40okaxis');
  });

  it('summarises payout readiness against the ₹200 floor', () => {
    expect(summarizePartnerPayout({ pending_payout: 275, pending_count: 2 })).toEqual({
      amount: 275,
      pendingCount: 2,
      threshold: PARTNER_MIN_PAYOUT_INR,
      ready: true,
      shortfall: 0,
    });
    expect(summarizePartnerPayout({ pending_payout: 120, pending_count: 1 })).toEqual({
      amount: 120,
      pendingCount: 1,
      threshold: PARTNER_MIN_PAYOUT_INR,
      ready: false,
      shortfall: 80,
    });
    expect(summarizePartnerPayout({})).toMatchObject({ amount: 0, pendingCount: 0, ready: false, shortfall: 200 });
  });

  it('writes a sales statement CSV with masked buyers and statuses', () => {
    const csv = buildPartnerStatementCsv('sales', { conversions: DETAIL_PAYLOAD.conversions });
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Sale date,Student (masked),Pass,Original INR,Paid INR,Tier,Commission INR,Payout status');
    expect(lines[1]).toBe('2026-12-21,ro***@gmail.com,1-Year Pass,249,229,pro,65,Pending');
    expect(lines[2]).toBe('2026-12-18,an***@gmail.com,3-Month Pass,99,89,pro,25,Paid');
  });

  it('writes a payout statement CSV and escapes commas/quotes', () => {
    const csv = buildPartnerStatementCsv('payouts', {
      payouts: [
        { amount: 850, upi_id: 'radar@okaxis', utr_number: 'UTR1', admin_note: 'Sunday, batch "A"', paid_at: '2026-12-15T10:00:00Z' },
      ],
    });
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Payout date,Amount INR,UPI ID,UTR / Reference,Admin note');
    expect(lines[1]).toBe('2026-12-15,850,radar@okaxis,UTR1,"Sunday, batch ""A"""');
  });

  it('still emits a header when there is nothing to export', () => {
    expect(buildPartnerStatementCsv('sales')).toBe(
      'Sale date,Student (masked),Pass,Original INR,Paid INR,Tier,Commission INR,Payout status',
    );
  });
});

describe('PartnerDetailDrawer — owner sees everything and can pay', () => {
  it('shows contact, UPI, money, pending ledger, payout history and pay link', async () => {
    adminGetPartnerDetail.mockResolvedValue({ ok: true, error: null, data: DETAIL_PAYLOAD });

    render(<PartnerDetailDrawer partnerId="p1" fallbackName="Defence Radar Telegram" onClose={vi.fn()} showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Defence Radar Telegram')).toBeTruthy();
    });

    // Identity + contact
    expect(screen.getByText('radar.creator@gmail.com')).toBeTruthy();
    expect(screen.getByText(/Profile name: Radar Creator/)).toBeTruthy();
    expect(screen.getByText(/WhatsApp: 9876543210/)).toBeTruthy();
    expect(screen.getByText('ATC2026')).toBeTruthy();
    expect(screen.getByText('radar@okaxis')).toBeTruthy();

    // Money summary
    expect(screen.getAllByText('₹275').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('₹1,125')).toBeTruthy();
    expect(screen.getByText('₹3,960')).toBeTruthy();
    expect(screen.getByText(/3M 18 · 1Y 12/)).toBeTruthy();

    // One-click UPI pay link carries the exact pending amount
    const payLink = screen.getByRole('link', { name: /Pay ₹275 in UPI app/i });
    expect(payLink.getAttribute('href')).toContain('upi://pay?');
    expect(payLink.getAttribute('href')).toContain('am=275');

    // Ledger + history
    expect(screen.getByText('Pass sales (2)')).toBeTruthy();
    expect(screen.getByText('ro***@gmail.com')).toBeTruthy();
    expect(screen.getByText('Payout history (1)')).toBeTruthy();
    expect(screen.getByText('UTR4356789012')).toBeTruthy();
    expect(screen.getByText(/Sunday batch/)).toBeTruthy();
  });

  it('settles the pending commission through the atomic RPC', async () => {
    adminGetPartnerDetail.mockResolvedValue({ ok: true, error: null, data: DETAIL_PAYLOAD });
    adminSettlePartnerPayout.mockResolvedValue({ ok: true, error: null, data: { amount: 275 } });
    const toast = vi.fn();
    const onSettled = vi.fn();

    render(
      <PartnerDetailDrawer partnerId="p1" onClose={vi.fn()} onSettled={onSettled} showToast={toast} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Settle ₹275/i })).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Payout UTR reference'), { target: { value: 'UTR998877' } });
    fireEvent.change(screen.getByLabelText('Payout admin note'), { target: { value: 'Sunday batch 4' } });
    fireEvent.click(screen.getByRole('button', { name: /Settle ₹275/i }));

    await waitFor(() => {
      expect(adminSettlePartnerPayout).toHaveBeenCalledWith({
        partnerId: 'p1',
        utrNumber: 'UTR998877',
        adminNote: 'Sunday batch 4',
      });
    });
    await waitFor(() => {
      expect(onSettled).toHaveBeenCalled();
    });
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('settled'), 'success');
    // Reloads the drawer so money/statuses reflect the payout immediately.
    await waitFor(() => {
      expect(adminGetPartnerDetail.mock.calls.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('refuses to settle without a UTR reference', async () => {
    adminGetPartnerDetail.mockResolvedValue({ ok: true, error: null, data: DETAIL_PAYLOAD });
    const toast = vi.fn();

    render(<PartnerDetailDrawer partnerId="p1" onClose={vi.fn()} showToast={toast} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Settle ₹275/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Settle ₹275/i }));

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith(expect.stringContaining('UTR'), 'error');
    });
    expect(adminSettlePartnerPayout).not.toHaveBeenCalled();
  });

  it('surfaces a missing UPI ID as an explicit blocker instead of a dead button', async () => {
    adminGetPartnerDetail.mockResolvedValue({
      ok: true,
      error: null,
      data: {
        ...DETAIL_PAYLOAD,
        partner: { ...DETAIL_PAYLOAD.partner, upi_id: null },
      },
    });

    render(<PartnerDetailDrawer partnerId="p1" onClose={vi.fn()} showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/UPI ID save nahi ki/)).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: /in UPI app/i })).toBeNull();
    const settleBtn = screen.getByRole('button', { name: /Settle ₹275/i });
    expect(settleBtn.disabled).toBe(true);
  });

  it('shows the real error with a retry path when the RPC fails', async () => {
    adminGetPartnerDetail.mockResolvedValue({ ok: false, error: 'Owner admin privilege required.', data: null });

    render(<PartnerDetailDrawer partnerId="p1" onClose={vi.fn()} showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Partner detail load nahi hua')).toBeTruthy();
    });
    expect(screen.getByText('Owner admin privilege required.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Try again/i })).toBeTruthy();
  });
});

describe('Admin Studio entry points', () => {
  it('opens the drawer from the partners roster', async () => {
    fetchAdminPartners.mockResolvedValue({ ok: true, error: null, rows: [PARTNER_ROW] });
    adminGetPartnerDetail.mockResolvedValue({ ok: true, error: null, data: DETAIL_PAYLOAD });

    render(<PartnersAdminPanel showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Defence Radar Telegram')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Open full detail and payout for Defence Radar Telegram/i }));

    await waitFor(() => {
      expect(screen.getByText('Pass sales (2)')).toBeTruthy();
    });
    expect(adminGetPartnerDetail).toHaveBeenCalledWith('p1');
  });

  it('opens the drawer from the Sunday payout queue', async () => {
    fetchAdminPartners.mockResolvedValue({ ok: true, error: null, rows: [PARTNER_ROW] });
    adminGetPartnerDetail.mockResolvedValue({ ok: true, error: null, data: DETAIL_PAYLOAD });

    render(<WeeklyPayoutsPanel showToast={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Open full detail and UPI pay link for Defence Radar Telegram/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Open full detail and UPI pay link for Defence Radar Telegram/i }));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Pay ₹275 in UPI app/i })).toBeTruthy();
    });
    expect(adminGetPartnerDetail).toHaveBeenCalledWith('p1');
  });
});
