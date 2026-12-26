/**
 * RankVolt Pass — settings + subscription service (Phase 4).
 *
 * Settings source of truth (once §8.8 is approved): `public.app_settings`
 * row key='pass' → { mode, price3m, price1y, upiId, razorpayKeyId }.
 * Until then (and offline), code defaults (PASS_CONFIG) + a device-local
 * override (`rankvolt_pass_settings_v1`, written by Admin Studio) apply.
 * The owner (pushpendrasinghnitharwal@gmail.com) bypasses gating in core/pass.js.
 *
 * Subscriptions (§8.6) similarly degrade: reads return null, grants report
 * { synced:false } with an honest reason until the table is applied.
 */
import { getSupabase } from '../lib/supabase.ts';
import { PASS_CONFIG } from '../core/config.js';
import { mergePassSettings, planEndDate, pickBestSubscription } from '../core/pass.js';
import { buyPassWithRazorpay } from './razorpayClient.js';

const LOCAL_SETTINGS_KEY = 'rankvolt_pass_settings_v1';

function client() {
  try {
    return getSupabase();
  } catch {
    return null;
  }
}

function loadLocalSettings() {
  try {
    const raw = window.localStorage.getItem(LOCAL_SETTINGS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalSettings(value) {
  try {
    window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(value));
  } catch {
    // storage blocked — settings stay in-memory for the session
  }
}

function baseSettings() {
  return mergePassSettings(
    { mode: PASS_CONFIG.mode, prices: PASS_CONFIG.prices, upiId: PASS_CONFIG.upiId, razorpayKeyId: PASS_CONFIG.razorpayKeyId },
    null
  );
}

/** Effective Pass settings: DB (if migrated) → device override → code defaults. */
export async function getPassSettings() {
  const local = loadLocalSettings();
  const c = client();
  if (c && typeof c.from === 'function') {
    try {
      const { data, error } = await c
        .from('app_settings')
        .select('value')
        .eq('key', 'pass')
        .maybeSingle();
      if (!error && data?.value) {
        const merged = mergePassSettings(baseSettings(), { ...local, ...data.value });
        saveLocalSettings(merged);
        return { settings: merged, source: 'db' };
      }
    } catch {
      // table not migrated yet — fall through
    }
  }
  return { settings: mergePassSettings(baseSettings(), local), source: local ? 'local' : 'default' };
}

/** Persist settings (device-local immediately; DB upsert best-effort). */
export async function savePassSettings(next) {
  const merged = mergePassSettings(baseSettings(), next);
  saveLocalSettings(merged);
  const c = client();
  if (c && typeof c.from === 'function') {
    try {
      const { data: sessionData } = await c.auth.getSession();
      const uid = sessionData?.session?.user?.id;
      const { error } = await c.from('app_settings').upsert({
        key: 'pass',
        value: merged,
        updated_by: uid || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
      if (!error) return { settings: merged, synced: true };
    } catch {
      // not migrated yet — local save stands
    }
  }
  return { settings: merged, synced: false };
}

/**
 * The subscription that actually grants this student's Pass, or null.
 * Reads the recent rows and picks the still-valid active one (longest first),
 * so a newer revoked row can never hide a paid Pass after a refresh.
 */
export async function fetchMySubscription(userId) {
  const c = client();
  if (!c || typeof c.from !== 'function' || !userId) return null;
  try {
    const { data, error } = await c
      .from('subscriptions')
      .select('plan,status,source,starts_at,ends_at,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return null;
    return pickBestSubscription(data);
  } catch {
    return null;
  }
}

/** My own payment history rows (read-only via existing SELECT RLS). Returns [] if empty/unavailable. */
export async function fetchMyPayments(userId) {
  const c = client();
  if (!c || typeof c.from !== 'function' || !userId) return [];
  try {
    const { data, error } = await c
      .from('payments')
      .select('id,plan_id,amount_paise,currency,status,razorpay_order_id,razorpay_payment_id,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

/**
 * Owner-only repair: reactivate the entitlement that belongs to the latest
 * PAID payment (see migration 20261226_020). Never called automatically.
 * → { synced:true, data } | { synced:false, reason }
 */
export async function restorePassFromPayments(userId) {
  const c = client();
  if (!c || typeof c.rpc !== 'function' || !userId) return { synced: false, reason: 'unavailable' };
  try {
    const { data, error } = await c.rpc('admin_restore_pass_from_payments', { p_target_user_id: userId });
    if (error) return { synced: false, reason: error.message };
    return { synced: true, data };
  } catch (err) {
    return { synced: false, reason: err?.message || 'error' };
  }
}

/** All subscriptions (Admin Pass Manager). Returns [] until §8.6 is applied. */
export async function fetchAllSubscriptions() {
  const c = client();
  if (!c || typeof c.from !== 'function') return { rows: [], synced: false };
  try {
    // Range-paged (Wave 2): was a silent .limit(500) truncation.
    const rows = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await c
        .from('subscriptions')
        .select('id,user_id,plan,status,source,starts_at,ends_at,created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, from + 499);
      if (error) return { rows: [], synced: false };
      rows.push(...(Array.isArray(data) ? data : []));
      if (!data || data.length < 500 || rows.length >= 5000) break;
    }
    return { rows, synced: true };
  } catch {
    return { rows: [], synced: false };
  }
}

/** Grant a Pass (owner 1-click). { synced } false = table pending, nothing faked. */
export async function grantPass({ userId, plan = 'pass_3m', grantedBy = null, source = 'admin_grant' } = {}) {
  const c = client();
  if (!c || typeof c.from !== 'function' || !userId) return { synced: false, reason: 'unavailable' };
  try {
    // one active pass per user: revoke any existing active row first
    await c.from('subscriptions').update({ status: 'revoked' })
      .eq('user_id', userId).eq('status', 'active');
    const now = new Date();
    const { error } = await c.from('subscriptions').insert({
      user_id: userId,
      plan: plan === 'pass_1y' ? 'pass_1y' : 'pass_3m',
      status: 'active',
      source,
      starts_at: now.toISOString(),
      ends_at: planEndDate(plan, now),
      granted_by: grantedBy || null,
    });
    if (error) return { synced: false, reason: error.message };
    return { synced: true };
  } catch (err) {
    return { synced: false, reason: err?.message || 'error' };
  }
}

/** Revoke a user's active Pass. */
export async function revokePass(userId) {
  const c = client();
  if (!c || typeof c.from !== 'function' || !userId) return { synced: false, reason: 'unavailable' };
  try {
    const { error } = await c.from('subscriptions')
      .update({ status: 'revoked' })
      .eq('user_id', userId).eq('status', 'active');
    if (error) return { synced: false, reason: error.message };
    return { synced: true };
  } catch (err) {
    return { synced: false, reason: err?.message || 'error' };
  }
}

/**
 * Razorpay one-time Pass checkout (NO AutoPay/subscription billing).
 * Server-backed flow in razorpayClient.js: /api/razorpay/create-order
 * recomputes the price server-side (₹1 floor), checkout.js opens with the
 * public key only, and /api/razorpay/verify + webhook fulfill idempotently.
 * Client-supplied amounts are never trusted. Returns the legacy UI shape:
 * { ok:true, paymentId, proExpiresAt } | { ok:false, reason } where reason ∈
 * not_configured | dismissed | payment_failed | invalid_code |
 * verify_failed | unauthenticated | error.
 */
export async function openRazorpayCheckout({ plan = 'pass_3m', user = {}, appliedCode = null, onVerifying, onStage } = {}) {
  try {
    const res = await buyPassWithRazorpay({
      planId: plan,
      code: appliedCode || '',
      buyer: user,
      onVerifying,
      onStage,
    });
    return {
      ok: true,
      paymentId: res?.paymentId || null,
      orderId: res?.orderId || null,
      proExpiresAt: res?.proExpiresAt || null,
      appliedCode: appliedCode || null,
    };
  } catch (err) {
    const code = err?.code || err?.message || '';
    if (code === 'not_configured') return { ok: false, reason: 'not_configured' };
    if (code === 'timeout') return { ok: false, reason: 'timeout' };
    if (code === 'user_cancelled') return { ok: false, reason: 'dismissed' };
    if (code === 'payment_failed') return { ok: false, reason: 'payment_failed' };
    if (code === 'invalid_code') return { ok: false, reason: 'invalid_code', codeReason: err?.payload?.reason || '' };
    if (code === 'verify_failed') return { ok: false, reason: 'verify_failed' };
    if (code === 'unauthenticated' || err?.status === 401) return { ok: false, reason: 'unauthenticated' };
    return { ok: false, reason: 'error' };
  }
}
