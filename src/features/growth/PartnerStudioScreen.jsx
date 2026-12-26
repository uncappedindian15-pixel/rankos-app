import { useCallback, useEffect, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import {
  ArrowLeft,
  Copy,
  Check,
  TrendingUp,
  IndianRupee,
  MousePointerClick,
  ShoppingBag,
  Wallet,
  CheckCircle2,
  Clock,
  ShieldCheck,
  RefreshCw,
  Crown,
  Loader2,
  Link2,
} from 'lucide-react';
import {
  PARTNER_MIN_PAYOUT_INR,
  getPartnerTierInfo,
  validateUpiId,
} from '../../core/growth.js';
import { fetchPartnerDashboard, updatePartnerUpi } from '../../data/growthService.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { playTick, playSuccess } from '../../shared/sound.js';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function PartnerStudioScreen({ onBack, showToast }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [upiInput, setUpiInput] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await fetchPartnerDashboard();
    if (res.ok && res.data?.partner) {
      setData(res.data);
      setUpiInput(res.data.partner.upi_id || '');
    } else {
      setError(res.error || 'Partner access not enabled for this account.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPartnerData();
  }, [loadPartnerData]);

  const partner = data?.partner || null;
  const stats = data?.stats || {};
  const conversions = useMemo(() => (Array.isArray(data?.conversions) ? data.conversions : []), [data]);
  const payouts = useMemo(() => (Array.isArray(data?.payouts) ? data.payouts : []), [data]);

  const tierInfo = useMemo(() => getPartnerTierInfo(stats.total_sales || 0), [stats.total_sales]);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rankvolt.vercel.app';
  const trackingLink = partner?.partner_code ? `${origin}/?ref=${encodeURIComponent(partner.partner_code)}` : '';
  const pendingPayout = Number(stats.pending_payout) || 0;
  const readyForSunday = pendingPayout >= PARTNER_MIN_PAYOUT_INR;

  const copyValue = async (val, key, toastMsg) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      playSuccess();
      showToast?.(toastMsg, 'success');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast?.('Copy failed — select and copy manually.', 'info');
    }
  };

  const handleSaveUpi = async (e) => {
    e.preventDefault();
    if (!partner?.id || savingUpi) return;
    const check = validateUpiId(upiInput);
    if (!check.valid) {
      showToast?.(check.error, 'error');
      return;
    }
    setSavingUpi(true);
    try {
      const res = await updatePartnerUpi(partner.id, check.value);
      if (res.ok) {
        playSuccess();
        showToast?.('Payout UPI ID saved securely!', 'success');
        setData((prev) => (prev ? { ...prev, partner: { ...prev.partner, upi_id: check.value } } : prev));
      } else {
        showToast?.(res.error || 'Could not update UPI ID.', 'error');
      }
    } finally {
      setSavingUpi(false);
    }
  };

  return (
    <m.main
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      aria-label="Partner Studio"
      className="space-y-4 sm:space-y-5 pb-10 max-w-4xl mx-auto"
    >
      {/* Top Bar */}
      <m.div variants={BENTO_ITEM} className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => { playTick(); onBack?.(); }}
          className="rk-btn-secondary min-h-[44px] rounded-full px-4 text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <ArrowLeft size={14} /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => { playTick(); void loadPartnerData(); }}
            aria-label="Refresh partner stats"
            className="rk-btn-secondary w-11 h-11 rounded-full inline-flex items-center justify-center disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <span className="rk-pill-gold px-3 py-1 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5">
            <Crown size={11} /> Creator Partner Studio
          </span>
        </div>
      </m.div>

      {loading && !partner ? (
        <div className="rk-surface rounded-[24px] p-4 space-y-3" role="status" aria-label="Loading Partner Studio telemetry">
          <div className="rk-skeleton h-36 w-full" />
          <div className="rk-skeleton h-24 w-full" />
          <div className="rk-skeleton h-24 w-full" />
        </div>
      ) : !partner ? (
        <div className="rk-surface p-6 text-center space-y-3 rounded-[24px]">
          <p className="font-display text-base font-extrabold text-[var(--rk-ink)]">Partner Access Required</p>
          <p className="text-xs text-[var(--rk-muted)] max-w-md mx-auto">
            {error === 'not_partner'
              ? 'This dashboard is reserved for approved YouTube Creators & Telegram Channel Admins.'
              : error}
          </p>
          <button type="button" onClick={() => onBack?.()} className="rk-btn-primary px-5 min-h-[44px] text-xs font-extrabold">
            Return to Dashboard
          </button>
        </div>
      ) : (
        <>
          {/* 1. Partner Toolkit & Commission Tier Card */}
          <m.section variants={BENTO_ITEM}>
            <TiltSpotlightCard
              maxTilt={2.5}
              spotlightColor="rgba(230, 190, 115, 0.18)"
              className="rk-foil-slab p-5 sm:p-6 relative overflow-hidden"
              style={{
                background:
                  'radial-gradient(ellipse 80% 60% at 88% 8%, rgba(230,190,115,0.20) 0%, transparent 56%), radial-gradient(ellipse 65% 55% at 8% 92%, rgba(59,123,255,0.16) 0%, transparent 56%), linear-gradient(150deg, #090E1C 0%, #101D3A 55%, #070A12 100%)',
                color: '#FAF8F4',
              }}
            >
              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                      <UltraRankEmblem size={13} isDark /> PARTNER TOOLKIT
                    </span>
                    <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                      {partner.partner_name}
                    </h1>
                    <p className="text-[11px] text-[#B9C6DF]">
                      Students save ₹{partner.discount_99} on 3M Pass &amp; ₹{partner.discount_249} on 1Y Pass with your code.
                    </p>
                  </div>

                  <span
                    className="px-3 py-1.5 rounded-full text-[11px] font-mono-num font-black uppercase tracking-[0.12em] inline-flex items-center gap-1.5 shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                      color: '#07090F',
                    }}
                  >
                    <TrendingUp size={12} />
                    <span>{tierInfo.label}</span>
                  </span>
                </div>

                {/* Tracking Link + Coupon Code Copy Row */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-8 rounded-2xl bg-black/35 border border-white/15 p-2.5 flex items-center gap-2 min-w-0">
                    <Link2 size={14} className="text-[#FAEAAC] shrink-0 ml-1" />
                    <span className="flex-1 min-w-0 font-mono-num text-[11px] sm:text-xs text-[#E8EEF9] truncate">
                      {trackingLink}
                    </span>
                    <button
                      type="button"
                      onClick={() => { void copyValue(trackingLink, 'link', 'Partner tracking link copied!'); }}
                      className="px-3 min-h-[44px] rounded-full text-[11px] font-extrabold bg-[#E6BE73] text-[#07090F] inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedKey === 'link' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedKey === 'link' ? 'Copied' : 'Copy Link'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => { void copyValue(partner.partner_code, 'code', `Coupon ${partner.partner_code} copied!`); }}
                    className="sm:col-span-4 rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] border border-[#E6BE73]/40 p-2.5 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="text-left min-w-0">
                      <span className="block text-[9px] font-mono-num uppercase tracking-[0.16em] text-[#A8B6D2]">Coupon Code</span>
                      <span className="font-mono-num text-sm font-black tracking-wider text-[#FAEAAC]">{partner.partner_code}</span>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-white/10 inline-flex items-center justify-center text-[#FAEAAC] shrink-0">
                      {copiedKey === 'code' ? <Check size={13} /> : <Copy size={13} />}
                    </span>
                  </button>
                </div>

                {/* Tier Progress Bar */}
                <div className="rounded-2xl bg-white/[0.05] border border-white/12 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#E8EEF9]">
                      Current Payouts: <strong className="text-[#FAEAAC]">₹{tierInfo.comm99}</strong> / 3M · <strong className="text-[#FAEAAC]">₹{tierInfo.comm249}</strong> / 1Y
                    </span>
                    <span className="font-mono-num font-bold text-[#93C5FD]">
                      {tierInfo.nextTier
                        ? `${tierInfo.remainingForNext} sales to ${tierInfo.nextTier}`
                        : 'Max Elite Tier Unlocked!'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <m.div
                      initial={{ width: 0 }}
                      animate={{ width: `${tierInfo.progressPct}%` }}
                      transition={ULTRA_SPRINGS.fluid}
                      className="h-full rounded-full"
                      style={{ background: 'linear-gradient(90deg, #E6BE73 0%, #60A5FA 100%)' }}
                    />
                  </div>
                </div>
              </div>
            </TiltSpotlightCard>
          </m.section>

          {/* 2. 4 KPI Summary Cards */}
          <m.section variants={BENTO_ITEM} className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Partner KPI summary">
            <div className="rk-surface p-4 rounded-[20px] space-y-1">
              <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[var(--rk-muted)] inline-flex items-center gap-1">
                <MousePointerClick size={11} /> Clicks &amp; Signups
              </span>
              <p className="font-mono-num text-xl sm:text-2xl font-black text-[var(--rk-ink)]">
                {Number(stats.total_clicks || 0).toLocaleString('en-IN')}
                <span className="text-xs font-bold text-[var(--rk-muted)] ml-1.5">
                  / {Number(stats.total_signups || 0)}
                </span>
              </p>
              <p className="text-[10.5px] text-[var(--rk-muted)]">Link clicks / attributed users</p>
            </div>

            <div className="rk-surface p-4 rounded-[20px] space-y-1">
              <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[var(--rk-muted)] inline-flex items-center gap-1">
                <ShoppingBag size={11} /> Verified Sales
              </span>
              <p className="font-mono-num text-xl sm:text-2xl font-black text-[var(--rk-ink)]">
                {Number(stats.total_sales || 0)}
              </p>
              <p className="text-[10.5px] text-[var(--rk-muted)]">
                ₹99: <strong>{Number(stats.sales_99 || 0)}</strong> · ₹249: <strong>{Number(stats.sales_249 || 0)}</strong>
              </p>
            </div>

            <div className="rk-surface p-4 rounded-[20px] space-y-1 border border-[var(--rk-gold-border)]">
              <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[var(--rk-gold-ink)] inline-flex items-center gap-1">
                <Wallet size={11} /> Pending Payout
              </span>
              <p className="font-mono-num text-xl sm:text-2xl font-black text-[var(--rk-ink)]">
                ₹{pendingPayout.toLocaleString('en-IN')}
              </p>
              <p className={`text-[10.5px] font-semibold ${readyForSunday ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--rk-muted)]'}`}>
                {readyForSunday
                  ? 'Ready for Sunday UPI settlement'
                  : `Min ₹${PARTNER_MIN_PAYOUT_INR} for Sunday UPI settlement`}
              </p>
            </div>

            <div className="rk-surface p-4 rounded-[20px] space-y-1">
              <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <IndianRupee size={11} /> Total Paid Out
              </span>
              <p className="font-mono-num text-xl sm:text-2xl font-black text-[var(--rk-ink)]">
                ₹{Number(stats.total_paid_out || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[10.5px] text-[var(--rk-muted)]">{payouts.length} settled payout{payouts.length === 1 ? '' : 's'}</p>
            </div>
          </m.section>

          {/* 3. Verified Conversions Table */}
          <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3" aria-label="Verified conversions">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
                Verified Conversions ({conversions.length})
              </h2>
              <span className="text-[11px] font-semibold text-[var(--rk-muted)]">
                Student emails masked for DPDP privacy
              </span>
            </div>

            {conversions.length === 0 ? (
              <div className="rk-inset rounded-2xl p-5 text-center text-xs font-semibold text-[var(--rk-muted)]">
                No verified Pass conversions yet. Share your link or code {partner.partner_code} with your audience!
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead>
                    <tr className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
                      <th className="py-2.5 pr-3">Student</th>
                      <th className="py-2.5 px-3">Plan</th>
                      <th className="py-2.5 px-3">Commission</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conversions.map((c) => (
                      <tr key={c.id} className="border-b border-[var(--rk-border)] last:border-b-0">
                        <td className="py-2.5 pr-3 font-mono-num font-bold text-[var(--rk-ink)]">{c.masked_buyer_email}</td>
                        <td className="py-2.5 px-3 font-bold text-[var(--rk-ink)]">
                          {c.plan_type === '1y_249' ? '1Y ₹249' : '3M ₹99'}
                          <span className="ml-1.5 text-[10px] uppercase text-[var(--rk-muted)]">({c.tier_applied})</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-black text-emerald-600 dark:text-emerald-400">
                          +₹{c.commission_amount}
                        </td>
                        <td className="py-2.5 px-3">
                          {c.payout_status === 'paid' ? (
                            <span className="pill-mint px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
                              <CheckCircle2 size={10} /> Paid
                            </span>
                          ) : (
                            <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
                              <Clock size={10} /> Pending
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono-num text-[var(--rk-muted)]">{fmtDate(c.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </m.section>

          {/* 4. UPI Payout Settings & Settlement History */}
          <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="UPI payout settings and history">
            <form onSubmit={handleSaveUpi} className="lg:col-span-5 rk-surface p-4 sm:p-5 rounded-[22px] space-y-3">
              <div className="space-y-0.5">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">UPI Payout Settings</h2>
                <p className="text-[11px] text-[var(--rk-muted)]">
                  Weekly Sunday payouts (min ₹{PARTNER_MIN_PAYOUT_INR}) are sent straight to this UPI ID.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-wider text-[var(--rk-muted)]">
                  Your UPI ID
                </span>
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="yourname@okaxis"
                  aria-label="Partner UPI ID"
                  className="rk-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num font-bold"
                />
              </label>
              <button
                type="submit"
                disabled={savingUpi}
                className="rk-btn-primary w-full min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingUpi ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                <span>{savingUpi ? 'Saving UPI ID…' : 'Save Payout UPI ID'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 rk-surface p-4 sm:p-5 rounded-[22px] space-y-3">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
                Payout History ({payouts.length})
              </h2>
              {payouts.length === 0 ? (
                <div className="rk-inset rounded-2xl p-5 text-center text-xs font-semibold text-[var(--rk-muted)]">
                  No UPI payouts settled yet. Once your pending balance crosses ₹{PARTNER_MIN_PAYOUT_INR}, your Sunday settlement UTR appears here.
                </div>
              ) : (
                <div className="overflow-x-auto -mx-1 px-1">
                  <table className="w-full text-left text-xs min-w-[460px]">
                    <thead>
                      <tr className="text-[10px] font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
                        <th className="py-2 pr-2">Date</th>
                        <th className="py-2 px-2">Amount</th>
                        <th className="py-2 px-2">UPI ID</th>
                        <th className="py-2 pl-2">UTR / Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payouts.map((p) => (
                        <tr key={p.id} className="border-b border-[var(--rk-border)] last:border-b-0">
                          <td className="py-2.5 pr-2 font-mono-num text-[var(--rk-muted)] whitespace-nowrap">{fmtDate(p.paid_at)}</td>
                          <td className="py-2.5 px-2 font-mono-num font-black text-[var(--rk-ink)]">₹{p.amount}</td>
                          <td className="py-2.5 px-2 font-mono-num text-[11px] text-[var(--rk-muted)]">{p.upi_id}</td>
                          <td className="py-2.5 pl-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <code className="text-[10.5px] font-mono-num font-bold text-[var(--rk-ink)]">{p.utr_number}</code>
                              <span className="pill-mint px-2 py-0.5 rounded-full text-[9.5px] font-extrabold">Paid</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </m.section>
        </>
      )}
    </m.main>
  );
}
