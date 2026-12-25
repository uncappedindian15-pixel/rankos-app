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
import { mergePassSettings, planEndDate } from '../core/pass.js';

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

/** My latest subscription row (any status), or null. */
export async function fetchMySubscription(userId) {
  const c = client();
  if (!c || typeof c.from !== 'function' || !userId) return null;
  try {
    const { data, error } = await c
      .from('subscriptions')
      .select('plan,status,source,starts_at,ends_at,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch {
    return null;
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
 * Razorpay checkout hook (plug-in ready, NO AutoPay/subscription billing —
 * one-time orders only). Opens Razorpay Checkout when a key id is configured;
 * otherwise returns { ok:false, reason:'not_configured' } so UI can say
 * "online checkout opens soon" with zero rewrites later.
 */
export async function openRazorpayCheckout({ plan = 'pass_3m', settings, user = {}, appliedCode = null, finalAmountRupees = null } = {}) {
  const keyId = settings?.razorpayKeyId || PASS_CONFIG.razorpayKeyId || '';
  if (!keyId) return { ok: false, reason: 'not_configured' };
  if (typeof window === 'undefined' || typeof window.Razorpay !== 'function') {
    return { ok: false, reason: 'sdk_missing' };
  }
  const baseRupees = plan === 'pass_1y' ? settings?.price1y || 249 : settings?.price3m || 99;
  const chargeRupees = Number.isFinite(Number(finalAmountRupees)) && Number(finalAmountRupees) > 0
    ? Number(finalAmountRupees)
    : baseRupees;
  const amount = Math.round(chargeRupees * 100); // paise
  return new Promise((resolve) => {
    try {
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency: 'INR',
        name: 'RankVolt Pass',
        description: plan === 'pass_1y' ? 'RankVolt Pass · 1 Year (one-time)' : 'RankVolt Pass · 3 Months (one-time)',
        prefill: { name: user.name || '', email: user.email || '' },
        notes: {
          plan_type: plan === 'pass_1y' ? '1y_249' : '3m_99',
          ...(appliedCode ? { applied_code: String(appliedCode).trim().toUpperCase() } : {}),
        },
        theme: { color: '#4936D1' },
        handler: (response) => resolve({ ok: true, paymentId: response?.razorpay_payment_id || null, appliedCode: appliedCode || null }),
        modal: { ondismiss: () => resolve({ ok: false, reason: 'dismissed' }) },
      });
      rzp.open();
    } catch {
      resolve({ ok: false, reason: 'error' });
    }
  });
}
