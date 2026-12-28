/**
 * RankVolt Dual Growth Service — Supabase RPC bridge.
 * All reward grants, referral qualifications, pass attributions, and payouts
 * execute exclusively inside PostgreSQL SECURITY DEFINER RPCs.
 */
import { getSupabase } from '../lib/supabase.ts';
import { normalizeGrowthCode, normalizeCustomCommission } from '../core/growth.js';

function client() {
  try {
    return getSupabase();
  } catch {
    return null;
  }
}

export async function trackPartnerClick(rawCode) {
  const code = normalizeGrowthCode(rawCode);
  const c = client();
  if (!c || !code) return false;
  try {
    const { data, error } = await c.rpc('track_partner_click', { p_code: code });
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

export async function bindReferralOnSignup(rawCode) {
  const code = normalizeGrowthCode(rawCode);
  const c = client();
  if (!c || !code) return { bound: false, reason: 'unavailable' };
  try {
    const { data, error } = await c.rpc('bind_referral_on_signup', { p_code: code });
    if (error) return { bound: false, reason: error.message };
    return data && typeof data === 'object' ? data : { bound: false, reason: 'empty' };
  } catch (err) {
    return { bound: false, reason: err?.message || 'error' };
  }
}

export async function qualifyStudentReferralOnTestSubmit() {
  const c = client();
  if (!c) return { qualified: false, reason: 'unavailable' };
  try {
    const { data, error } = await c.rpc('qualify_student_referral_on_test_submit');
    if (error) return { qualified: false, reason: error.message };
    return data && typeof data === 'object' ? data : { qualified: false, reason: 'empty' };
  } catch (err) {
    return { qualified: false, reason: err?.message || 'error' };
  }
}

export async function validatePromoCode(rawCode) {
  const code = normalizeGrowthCode(rawCode);
  if (!code) return { valid: false, reason: 'invalid_format' };
  const c = client();
  if (!c) return { valid: false, reason: 'offline' };
  try {
    const { data, error } = await c.rpc('validate_promo_code', { p_code: code });
    if (error) return { valid: false, reason: error.message };
    return data && typeof data === 'object' ? data : { valid: false, reason: 'not_found' };
  } catch (err) {
    return { valid: false, reason: err?.message || 'error' };
  }
}

export async function fetchMyReferralDashboard() {
  const c = client();
  if (!c) return { ok: false, error: 'Supabase not connected', data: null };
  try {
    const { data, error } = await c.rpc('get_my_referral_dashboard');
    if (error) return { ok: false, error: error.message, data: null };
    if (data?.error) return { ok: false, error: data.error, data: null };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'error', data: null };
  }
}

export async function fetchPartnerDashboard() {
  const c = client();
  if (!c) return { ok: false, error: 'Supabase not connected', data: null };
  try {
    const { data, error } = await c.rpc('get_partner_dashboard');
    if (error) return { ok: false, error: error.message, data: null };
    if (data?.error) return { ok: false, error: data.error, data: null };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'error', data: null };
  }
}

/**
 * Server-truth partner access probe.
 * Works even when the cached profile role is stale: the partners table decides.
 * The RPC also self-heals profiles.role -> 'partner' when the admin saved the
 * partner row but the role update never reached this device.
 */
export async function fetchMyPartnerStatus() {
  const c = client();
  if (!c) return { ok: false, error: 'Supabase not connected', status: null };
  try {
    const { data, error } = await c.rpc('get_my_partner_status');
    if (error) return { ok: false, error: error.message, status: null };
    const status = data && typeof data === 'object' ? data : { is_partner: false, reason: 'empty' };
    return { ok: true, error: null, status };
  } catch (err) {
    return { ok: false, error: err?.message || 'error', status: null };
  }
}

/** Direct RLS-protected partner self-update (trigger enforces upi_id only). */
export async function updatePartnerUpi(partnerId, upiId) {
  const c = client();
  if (!c || !partnerId) return { ok: false, error: 'Unavailable' };
  try {
    const { error } = await c
      .from('partners')
      .update({ upi_id: String(upiId || '').trim() })
      .eq('id', partnerId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to save UPI ID' };
  }
}

export async function adminActivatePassWithAttribution({
  userId,
  targetUserId,
  planType = '3m_99',
  appliedCode = null,
} = {}) {
  const c = client();
  const resolvedUid = targetUserId || userId;
  if (!c || !resolvedUid) return { ok: false, error: 'Unavailable', data: null };
  try {
    const cleanCode = normalizeGrowthCode(appliedCode);
    const { data, error } = await c.rpc('admin_activate_pass_with_attribution', {
      p_target_user_id: resolvedUid,
      p_plan_type: planType === 'pass_1y' || planType === '1y_249' ? '1y_249' : '3m_99',
      p_applied_code: cleanCode || null,
    });
    if (error) return { ok: false, error: error.message, data: null };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Activation failed', data: null };
  }
}

export async function adminRevokePassAtomic(userId) {
  const c = client();
  if (!c || !userId) return { ok: false, error: 'Unavailable' };
  try {
    const { data, error } = await c.rpc('admin_revoke_pass', { p_target_user_id: userId });
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Revoke failed' };
  }
}

export const adminRevokePass = adminRevokePassAtomic;

export async function adminListPartnersSummary() {
  const c = client();
  if (!c) return { ok: false, error: 'Unavailable', partners: [], recentPayouts: [] };
  try {
    const { data, error } = await c.rpc('admin_list_partners_summary');
    if (error) return { ok: false, error: error.message, partners: [], recentPayouts: [] };
    return {
      ok: true,
      error: null,
      partners: Array.isArray(data?.partners) ? data.partners : [],
      recentPayouts: Array.isArray(data?.recent_payouts) ? data.recent_payouts : [],
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Could not load partners', partners: [], recentPayouts: [] };
  }
}

export async function fetchAdminPartners() {
  const res = await adminListPartnersSummary();
  const rows = (res.partners || []).map((p) => ({
    ...p,
    channel_url: p.channel_link || '',
    total_sales: Number(p.total_conversions) || 0,
    total_paid_out: Number(p.paid_out_total) || 0,
    pending_payout: Number(p.pending_payout) || 0,
    total_clicks: Number(p.total_clicks) || 0,
    total_signups: Number(p.total_signups) || 0,
    unique_visitors: Number(p.unique_visitors) || 0,
    gross_revenue: Number(p.gross_revenue) || 0,
    total_earned: Number(p.total_earned) || 0,
    access_role: p.access_role || 'student',
  }));
  return { ok: res.ok, error: res.error, rows, recentPayouts: res.recentPayouts || [] };
}

export async function adminUpsertPartner({
  userId,
  email = '',
  partnerName,
  partnerCode,
  channelLink = '',
  channelUrl = '',
  discount99 = 10,
  discount249 = 20,
  commission99 = undefined,
  commission249 = undefined,
  upiId = '',
  isActive = true,
} = {}) {
  const c = client();
  if (!c) return { ok: false, error: 'Unavailable' };
  let resolvedUid = userId;
  if (!resolvedUid && email) {
    try {
      const { data: prof } = await c
        .from('profiles')
        .select('id')
        .ilike('email', String(email).trim())
        .limit(1)
        .maybeSingle();
      resolvedUid = prof?.id || null;
    } catch {
      resolvedUid = null;
    }
  }
  if (!resolvedUid) return { ok: false, error: 'No signed-up user found for that email address.' };
  try {
    const { data, error } = await c.rpc('admin_upsert_partner', {
      p_user_id: resolvedUid,
      p_partner_name: String(partnerName || '').trim(),
      p_partner_code: normalizeGrowthCode(partnerCode),
      p_channel_link: String(channelLink || channelUrl || '').trim(),
      p_discount_99: Number(discount99) || 0,
      p_discount_249: Number(discount249) || 0,
      p_is_active: isActive !== false,
    });
    if (error) return { ok: false, error: error.message };
    const cleanUpi = String(upiId || '').trim();
    if (cleanUpi && data?.partner_id) {
      await c.from('partners').update({ upi_id: cleanUpi }).eq('id', data.partner_id);
    }
    if (data?.partner_id && (commission99 !== undefined || commission249 !== undefined)) {
      await adminUpdatePartnerCommission({
        partnerId: data.partner_id,
        commission99,
        commission249,
      });
    }
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to save partner' };
  }
}

/**
 * Owner-only: set custom per-pass commission amounts for a partner.
 * Passing null/empty resets that pass back to the automatic tier ladder.
 */
export async function adminUpdatePartnerCommission({
  partnerId,
  commission99 = null,
  commission249 = null,
} = {}) {
  const c = client();
  if (!c || !partnerId) return { ok: false, error: 'Unavailable', data: null };
  const c99 = normalizeCustomCommission(commission99, 99);
  const c249 = normalizeCustomCommission(commission249, 249);
  try {
    const { data, error } = await c.rpc('admin_update_partner_commission', {
      p_partner_id: partnerId,
      p_commission_99: c99,
      p_commission_249: c249,
    });
    if (error) return { ok: false, error: error.message, data: null };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Could not update commission rates', data: null };
  }
}

/**
 * Owner-only full partner workspace: profile, money, pending commission lines,
 * whole Pass-sales ledger and payout history (masks buyer emails server-side).
 */
export async function adminGetPartnerDetail(partnerId) {
  const c = client();
  if (!c || !partnerId) return { ok: false, error: 'Unavailable', data: null };
  try {
    const { data, error } = await c.rpc('admin_get_partner_detail', { p_partner_id: partnerId });
    if (error) return { ok: false, error: error.message, data: null };
    if (!data || typeof data !== 'object' || data.error) {
      return { ok: false, error: data?.error || 'Partner detail not found', data: null };
    }
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Could not load partner detail', data: null };
  }
}

export async function adminTogglePartnerActive(partner, nextActive) {
  if (!partner?.user_id) return { ok: false, error: 'Missing partner user id' };
  return adminUpsertPartner({
    userId: partner.user_id,
    partnerName: partner.partner_name,
    partnerCode: partner.partner_code,
    channelLink: partner.channel_link || partner.channel_url || '',
    discount99: partner.discount_99,
    discount249: partner.discount_249,
    isActive: Boolean(nextActive),
  });
}

export async function adminSettlePartnerPayout({ partnerId, utrNumber, adminNote = '' } = {}) {
  const c = client();
  if (!c || !partnerId) return { ok: false, error: 'Unavailable' };
  try {
    const { data, error } = await c.rpc('admin_settle_partner_payout', {
      p_partner_id: partnerId,
      p_utr_number: String(utrNumber || '').trim(),
      p_admin_note: String(adminNote || '').trim() || null,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Settlement failed' };
  }
}
