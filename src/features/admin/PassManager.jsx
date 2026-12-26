/**
 * RankVolt Admin Studio 2.0 — Pass & Students Manager (Phase 4).
 * Search students · active Pass status/expiry · 1-click Grant 3M / 1Y / Revoke ·
 * Monetization Mode + pricing + UPI settings (DB-backed via app_settings §8.8,
 * device-local until that migration is approved — never fakes a sync).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Crown, ShieldCheck, XCircle, CheckCircle2, Loader2, Tag, RotateCcw } from 'lucide-react';
import { dbService } from '../../services/backend';
import { getPassSettings, savePassSettings, fetchAllSubscriptions, grantPass, revokePass, restorePassFromPayments } from '../../data/passService.js';
import { adminActivatePassWithAttribution, adminRevokePass } from '../../data/growthService.js';
import { mergeEffectiveSubscription, normalizeGrowthCode } from '../../core/growth.js';
import { subscriptionState } from '../../core/pass.js';
import { playTick, playSuccess } from '../../shared/sound.js';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function PassManager({ showToast, onPreviewAsFreeStudent }) {
  const [users, setUsers] = useState([]);
  const [usersStatus, setUsersStatus] = useState('loading');
  const [search, setSearch] = useState('');
  const [subs, setSubs] = useState([]);
  const [subsSynced, setSubsSynced] = useState(false);
  const [settings, setSettings] = useState({ mode: 'manual_upi', price3m: 99, price1y: 249, upiId: '', razorpayKeyId: '' });
  const [settingsSource, setSettingsSource] = useState('default');
  const [saving, setSaving] = useState(false);
  const [busyUser, setBusyUser] = useState(null);
  const [codeByUser, setCodeByUser] = useState({});

  const loadSubs = useCallback(async () => {
    const res = await fetchAllSubscriptions();
    setSubs(res.rows);
    setSubsSynced(res.synced);
  }, []);

  const reloadDirectory = useCallback(async () => {
    const res = await dbService.fetchAllUsers();
    if (res.status === 'ok') {
      setUsers(res.users || []);
      setUsersStatus('ok');
    } else {
      setUsersStatus(res.status === 'permission_denied' ? 'permission_denied' : 'error');
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await dbService.fetchAllUsers();
      if (!alive) return;
      if (res.status === 'ok') {
        setUsers(res.users || []);
        setUsersStatus('ok');
      } else {
        setUsersStatus(res.status === 'permission_denied' ? 'permission_denied' : 'error');
      }
    })();
    getPassSettings().then(({ settings: s, source }) => {
      if (!alive) return;
      setSettings(s);
      setSettingsSource(source);
    });
    void loadSubs();
    return () => { alive = false; };
  }, [loadSubs]);

  const subByUser = useMemo(() => {
    const map = new Map();
    for (const row of subs) {
      if (!map.has(row.user_id)) map.set(row.user_id, row);
    }
    return map;
  }, [subs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.map((u) => ({
      id: u.id || u.uid || u.user_id,
      name: u.name || u.full_name || u.displayName || 'Aspirant',
      email: u.email || '',
      xp: Number(u.total_xp ?? u.xp) || 0,
      proExpiresAt: u.proExpiresAt || u.pro_expires_at || null,
      referredByCode: u.referredByCode || u.referred_by_code || null,
      role: u.role || 'student',
    })).filter((u) => u.id);
    if (!q) return list;
    return list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await savePassSettings(settings);
      setSettings(res.settings);
      setSettingsSource(res.synced ? 'db' : 'local');
      playSuccess();
      showToast?.(res.synced ? 'Monetization settings saved to database.' : 'Settings saved on this device — DB sync activates with §8.8.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleGrant = async (user, plan) => {
    setBusyUser(user.id);
    try {
      const planType = plan === 'pass_1y' ? '1y_249' : '3m_99';
      const typedCode = normalizeGrowthCode(codeByUser[user.id] ?? user.referredByCode ?? '');
      const rpcRes = await adminActivatePassWithAttribution({
        targetUserId: user.id,
        planType,
        appliedCode: typedCode || null,
      });

      if (rpcRes.ok && rpcRes.data?.ok) {
        playSuccess();
        const attrType = rpcRes.data.attribution_type;
        let suffix = '';
        if (attrType === 'partner') {
          suffix = ` · Partner ${rpcRes.data.applied_code || typedCode} credited ₹${rpcRes.data.commission_amount} (${rpcRes.data.tier_applied})`;
        } else if (attrType === 'student') {
          suffix = ' · Student referrer awarded +30d Free Pro';
        } else if (attrType === 'student_already_converted') {
          suffix = ' · Student referrer already rewarded earlier';
        }
        showToast?.(
          `${plan === 'pass_1y' ? '1-Year' : '3-Month'} Pass activated for ${user.name}${suffix}.`,
          'success'
        );
      } else {
        // Fallback for non-Supabase test harnesses
        const fallback = await grantPass({ userId: user.id, plan });
        if (fallback.synced) {
          playSuccess();
          showToast?.(`${plan === 'pass_1y' ? '1-Year' : '3-Month'} Pass granted to ${user.name}.`, 'success');
        } else {
          showToast?.(rpcRes.error || `Grant failed (${fallback.reason || 'not synced'}).`, 'error');
        }
      }
      await Promise.all([loadSubs(), reloadDirectory()]);
    } finally {
      setBusyUser(null);
    }
  };

  const handleRevoke = async (user) => {
    setBusyUser(user.id);
    try {
      const rpcRes = await adminRevokePass(user.id);
      if (rpcRes.ok && rpcRes.data?.ok) {
        showToast?.(`Pass revoked for ${user.name}.`, 'success');
      } else {
        const res = await revokePass(user.id);
        if (res.synced) showToast?.(`Pass revoked for ${user.name}.`, 'success');
        else showToast?.(rpcRes.error || `Revoke failed (${res.reason || 'not synced'}).`, 'error');
      }
      await Promise.all([loadSubs(), reloadDirectory()]);
    } finally {
      setBusyUser(null);
    }
  };

  // Repair path for "paid but no Pass" (see migration 20261226_020):
  // reactivates the entitlement that belongs to the latest PAID payment.
  const handleRestore = async (user) => {
    setBusyUser(user.id);
    try {
      const res = await restorePassFromPayments(user.id);
      if (res.synced && res.data?.ok) {
        playSuccess();
        showToast?.(`Pass restored for ${user.name} from their paid payment (till ${fmtDate(res.data.pro_expires_at)}).`, 'success');
      } else if (res.synced && res.data?.reason === 'no_paid_payment') {
        showToast?.(`No paid payment on record for ${user.name} — nothing to restore.`, 'info');
      } else {
        showToast?.(res.reason || res.data?.reason || 'Restore failed.', 'error');
      }
      await Promise.all([loadSubs(), reloadDirectory()]);
    } finally {
      setBusyUser(null);
    }
  };

  const fieldCls = 'rk-input w-full rounded-xl px-3 py-2.5 text-sm font-bold outline-none';

  return (
    <div className="space-y-5">
      {/* Monetization settings */}
      <section className="rk-surface p-5 space-y-4" aria-label="Monetization settings">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-extrabold flex items-center gap-2">
          <Crown size={17} aria-hidden="true" /> Monetization Mode & Pricing
          <span className="rk-chip-soft" style={{ minHeight: 24, fontSize: 12 }}>source: {settingsSource}</span>
        </h2>
        <button type="button" onClick={onPreviewAsFreeStudent} className="rk-btn-secondary rounded-full min-h-[44px] px-3 text-xs font-extrabold">Preview as Free Student</button>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">GLOBAL MODE</span>
            <select
              value={settings.mode}
              onChange={(e) => setSettings((s) => ({ ...s, mode: e.target.value }))}
              className={fieldCls}
              aria-label="Monetization mode"
            >
              <option value="free_beta">Free Beta (explicit Free rows open)</option>
              <option value="manual_upi">Manual UPI (PRO gated)</option>
              <option value="razorpay">Razorpay (online checkout)</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">3-MONTH PRICE (₹)</span>
            <input
              type="number" min="1" inputMode="numeric"
              value={settings.price3m}
              onChange={(e) => setSettings((s) => ({ ...s, price3m: Number(e.target.value) }))}
              className={fieldCls} aria-label="3 month price in rupees"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">1-YEAR PRICE (₹)</span>
            <input
              type="number" min="1" inputMode="numeric"
              value={settings.price1y}
              onChange={(e) => setSettings((s) => ({ ...s, price1y: Number(e.target.value) }))}
              className={fieldCls} aria-label="1 year price in rupees"
            />
          </label>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">UPI ID (manual_upi mode)</span>
            <input
              type="text"
              value={settings.upiId}
              onChange={(e) => setSettings((s) => ({ ...s, upiId: e.target.value }))}
              placeholder="rankvolt@okhdfc"
              className={fieldCls} aria-label="UPI ID"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">RAZORPAY KEY ID (razorpay mode)</span>
            <input
              type="text"
              value={settings.razorpayKeyId}
              onChange={(e) => setSettings((s) => ({ ...s, razorpayKeyId: e.target.value }))}
              placeholder="rzp_live_…"
              className={fieldCls} aria-label="Razorpay key ID"
            />
          </label>
        </div>
        <p className="text-xs font-bold text-[var(--rk-muted)] flex items-center gap-1.5">
          <ShieldCheck size={13} aria-hidden="true" /> One-Time Payment · Zero AutoPay — students are never auto-charged.
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={() => { void handleSaveSettings(); }}
          className="rk-btn-primary rk-press rk-focus-ring min-h-[46px] px-6 rounded-full text-sm font-extrabold inline-flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : null}
          {saving ? 'Saving…' : 'Save monetization settings'}
        </button>
      </section>

      {/* Students + passes */}
      <section className="rk-surface p-5 space-y-3" aria-label="Students and passes">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold">Students & Passes</h2>
          <span className="text-xs font-bold text-[var(--rk-muted)]">
            {subsSynced ? `${subs.length} subscription row(s)` : 'subscriptions table pending §8.6'}
          </span>
        </div>
        <div className="rk-inset rounded-full flex items-center gap-2 px-4 min-h-[48px]">
          <Search size={16} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            aria-label="Search students"
            className="flex-1 min-w-0 bg-transparent outline-none text-sm font-bold"
          />
        </div>

        {usersStatus === 'loading' ? (
          <p className="text-xs font-bold text-[var(--rk-muted)]" aria-busy="true">Loading students…</p>
        ) : usersStatus !== 'ok' ? (
          <p className="rk-inset rounded-2xl p-4 text-xs font-bold text-[var(--rk-muted)]">
            Student directory unavailable right now ({usersStatus}). On live Supabase this loads from profiles.
          </p>
        ) : filtered.length === 0 ? (
          <p className="rk-inset rounded-2xl p-4 text-xs font-bold text-[var(--rk-muted)]">No students match “{search}”.</p>
        ) : (
          <div className="space-y-2">
            {filtered.slice(0, 100).map((user) => {
              const effectiveSub = mergeEffectiveSubscription(subByUser.get(user.id) || null, user.proExpiresAt);
              const state = subscriptionState(effectiveSub);
              const busy = busyUser === user.id;
              const codeInputVal = codeByUser[user.id] ?? (user.referredByCode || '');
              return (
                <div key={user.id} className="rk-inset rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex-1 min-w-[140px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-extrabold break-words">{user.name}</p>
                        {user.role === 'partner' ? (
                          <span className="rk-pill-gold px-2 py-0.5 rounded-full text-xs font-mono-num font-black uppercase">Partner</span>
                        ) : null}
                        {user.referredByCode ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-mono-num font-bold bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border border-[var(--rk-border)]">
                            Ref: {user.referredByCode}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs font-bold text-[var(--rk-muted)] break-words">{user.email || '—'} · {user.xp.toLocaleString('en-IN')} XP</p>
                    </div>
                    {state.status === 'active' ? (
                      <span className="pill-mint rk-caption font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                        <CheckCircle2 size={12} aria-hidden="true" /> Pass till {fmtDate(state.endsAt)} ({state.daysLeft}d)
                      </span>
                    ) : (
                      <span className="rk-chip-soft" style={{ minHeight: 28, fontSize: 12 }}>
                        {state.status === 'expired' ? `Expired ${fmtDate(state.endsAt)}` : 'No Pass'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] rounded-full px-3 min-h-[38px]">
                      <Tag size={12} className="text-[var(--rk-muted)] shrink-0" aria-hidden="true" />
                      <input
                        type="text"
                        value={codeInputVal}
                        onChange={(e) => setCodeByUser((prev) => ({ ...prev, [user.id]: e.target.value.toUpperCase() }))}
                        placeholder="Attribution code (opt)"
                        aria-label={`Attribution code for ${user.name}`}
                        className="w-36 bg-transparent outline-none text-xs font-mono-num font-bold uppercase"
                      />
                    </div>
                    <button
                      type="button" disabled={busy}
                      onClick={() => { playTick(); void handleGrant(user, 'pass_3m'); }}
                      className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold disabled:opacity-50"
                    >
                      {busy ? 'Working…' : 'Grant 3M Pass'}
                    </button>
                    <button
                      type="button" disabled={busy}
                      onClick={() => { playTick(); void handleGrant(user, 'pass_1y'); }}
                      className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold disabled:opacity-50"
                    >
                      Grant 1Y Pass
                    </button>
                    {state.status === 'active' ? (
                      <button
                        type="button" disabled={busy}
                        onClick={() => { playTick(); void handleRevoke(user); }}
                        className="rk-btn-secondary rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                        style={{ color: 'var(--rk-danger)', borderColor: 'var(--rk-danger)' }}
                      >
                        <XCircle size={13} aria-hidden="true" /> Revoke
                      </button>
                    ) : (
                      <button
                        type="button" disabled={busy}
                        onClick={() => { playTick(); void handleRestore(user); }}
                        title="Reactivate the Pass that belongs to this student's latest paid payment"
                        className="rk-btn-secondary rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <RotateCcw size={13} aria-hidden="true" /> Restore from payment
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
