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
  Users,
  Eye,
  ArrowUpRight,
  Share2,
  MessageCircle,
  Send,
  Sparkles,
  BadgeCheck,
  PauseCircle,
  Info,
  ChevronRight,
  Award,
  CalendarDays,
} from 'lucide-react';
import {
  PARTNER_MIN_PAYOUT_INR,
  getPartnerTierInfo,
  validateUpiId,
  formatInr,
  computePartnerFunnel,
  getPartnerPlanLabel,
  buildPartnerShareLinks,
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

function fmtDayShort(isoDay) {
  const d = new Date(`${isoDay}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function KpiCard({ icon: Icon, label, value, hint, tone = 'default' }) {
  const toneCls = tone === 'gold'
    ? 'border-[var(--rk-gold-border)]'
    : tone === 'mint'
      ? 'border-[var(--rk-success-border)]'
      : '';
  const iconCls = tone === 'gold'
    ? 'text-[var(--rk-gold-ink)]'
    : tone === 'mint'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-[var(--rk-muted)]';
  return (
    <div className={`rk-surface p-4 rounded-[20px] space-y-1.5 min-w-0 ${toneCls}`}>
      <span className={`text-xs font-mono-num font-extrabold uppercase tracking-[0.12em] inline-flex items-center gap-1 ${iconCls}`}>
        <Icon size={12} aria-hidden="true" /> {label}
      </span>
      <p className="font-mono-num text-xl sm:text-2xl font-black text-[var(--rk-ink)] break-words">{value}</p>
      {hint ? <p className="text-xs text-[var(--rk-muted)] leading-snug">{hint}</p> : null}
    </div>
  );
}

function FunnelStep({ index, icon: Icon, label, count, percent, caption, highlight }) {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <span
        className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 border ${
          highlight ? 'rk-pill-gold' : 'bg-[var(--rk-surface-2)] border-[var(--rk-border)] text-[var(--rk-accent)]'
        }`}
        aria-hidden="true"
      >
        <Icon size={15} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-muted)]">
            {index}. {label}
          </span>
          <span className="font-mono-num text-lg font-black text-[var(--rk-ink)]">{count}</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
          <m.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(2, Math.min(100, Number(percent) || 0))}%` }}
            transition={ULTRA_SPRINGS.fluid}
            className="h-full rounded-full"
            style={{
              background: highlight
                ? 'linear-gradient(90deg, #E6BE73 0%, #F8E2A8 100%)'
                : 'linear-gradient(90deg, #2557F5 0%, #60A5FA 100%)',
            }}
          />
        </div>
        <p className="text-xs text-[var(--rk-muted)]">{caption}</p>
      </div>
    </div>
  );
}

export function PartnerStudioScreen({ onBack, showToast, partnerAccess = null, onRefreshAccess }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [upiInput, setUpiInput] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [checkedAccess, setCheckedAccess] = useState(partnerAccess);

  useEffect(() => {
    setCheckedAccess(partnerAccess);
  }, [partnerAccess]);

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await fetchPartnerDashboard();
    if (res.ok && res.data?.partner) {
      setData(res.data);
      setUpiInput(res.data.partner.upi_id || '');
    } else {
      setError(res.error || 'not_partner');
      // Server says "not a partner": re-probe access so the owner's latest save
      // (and the role self-heal) is reflected without a page reload.
      if (res.error === 'not_partner' && typeof onRefreshAccess === 'function') {
        void onRefreshAccess();
      }
    }
    setLoading(false);
  }, [onRefreshAccess]);

  useEffect(() => {
    void loadPartnerData();
  }, [loadPartnerData]);

  const partner = data?.partner || null;
  const stats = useMemo(() => data?.stats || {}, [data]);
  const conversions = useMemo(() => (Array.isArray(data?.conversions) ? data.conversions : []), [data]);
  const payouts = useMemo(() => (Array.isArray(data?.payouts) ? data.payouts : []), [data]);
  const daily = useMemo(() => (Array.isArray(data?.daily) ? data.daily : []), [data]);
  const recentSignups = useMemo(
    () => (Array.isArray(data?.recent_signups) ? data.recent_signups : []),
    [data],
  );

  const tierInfo = useMemo(() => getPartnerTierInfo(stats.total_sales || 0), [stats.total_sales]);
  const funnel = useMemo(() => computePartnerFunnel(stats), [stats]);

  const origin = typeof window !== 'undefined'
    ? window.location.origin
    : 'https://rankvolt.vercel.app';
  const share = useMemo(
    () => buildPartnerShareLinks(origin, partner?.partner_code, {
      partnerName: partner?.partner_name,
      discount99: partner?.discount_99,
      discount249: partner?.discount_249,
    }),
    [origin, partner?.partner_code, partner?.partner_name, partner?.discount_99, partner?.discount_249],
  );
  const trackingLink = share.url;

  const pendingPayout = Number(stats.pending_payout) || 0;
  const paidOut = Number(stats.total_paid_out) || 0;
  const totalEarned = Number.isFinite(Number(stats.total_earned)) && stats.total_earned !== undefined && stats.total_earned !== null
    ? Number(stats.total_earned)
    : pendingPayout + paidOut;
  const grossRevenue = Number(stats.gross_revenue) || 0;
  const sales99 = Number(stats.sales_99) || 0;
  const sales249 = Number(stats.sales_249) || 0;
  const readyForSunday = pendingPayout >= PARTNER_MIN_PAYOUT_INR;
  const uniqueVisitors = Number(stats.unique_visitors) || 0;
  const clicksToday = Number(stats.clicks_today) || 0;
  const planTotal = sales99 + sales249;
  const pct99 = planTotal > 0 ? Math.round((sales99 / planTotal) * 100) : 0;
  const isPaused = partner ? partner.is_active === false : false;

  const activityMax = useMemo(
    () => Math.max(1, ...daily.map((d) => Number(d.opens) || 0)),
    [daily],
  );
  const activityTotals = useMemo(
    () => daily.reduce((acc, day) => ({
      opens: acc.opens + (Number(day.opens) || 0),
      signups: acc.signups + (Number(day.signups) || 0),
      sales: acc.sales + (Number(day.sales) || 0),
    }), { opens: 0, signups: 0, sales: 0 }),
    [daily],
  );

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
      className="rk-growth-screen space-y-4 sm:space-y-5 pb-10 max-w-4xl mx-auto"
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
          <span className="rk-pill-gold px-3 py-1 rounded-full text-xs font-mono-num font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5">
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
        /* ---------------------------------------------------------------
           Access screen: never a dead end. Explains the exact next step.
           --------------------------------------------------------------- */
        <m.section variants={BENTO_ITEM} className="rk-surface p-5 sm:p-6 rounded-[24px] space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-[14px] rk-pill-gold flex items-center justify-center shrink-0">
              <ShieldCheck size={18} />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">
                Partner Studio access pending
              </h1>
              <p className="text-xs text-[var(--rk-muted)] leading-relaxed">
                Yeh dashboard sirf approved YouTube Creators aur Telegram Channel Admins ke liye hai.
                {checkedAccess?.reason === 'not_partner'
                  ? ' Aapke is account ke liye abhi koi creator code assign nahi hua.'
                  : ' Partner access confirm nahi ho paya — network check karke refresh karein.'}
                {error && error !== 'not_partner' ? ` (${error})` : ''}
              </p>
            </div>
          </div>

          <div className="rk-inset rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-muted)]">
              Access kaise milta hai
            </p>
            {[
              'Owner Admin Studio → Partners tab mein aapka email + code save karta hai.',
              'Save hote hi aapka account partner ban jaata hai (koi extra form nahi).',
              'Yeh screen kholte hi access apne aap check ho jaata hai — reload ki zarurat nahi.',
            ].map((step, i) => (
              <div key={step} className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full rk-pill-gold text-xs font-mono-num font-black inline-flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <p className="text-xs text-[var(--rk-ink)] leading-relaxed">{step}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTick();
                if (typeof onRefreshAccess === 'function') void onRefreshAccess();
                void loadPartnerData();
              }}
              className="rk-btn-primary min-h-[44px] px-5 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Check access again
            </button>
            <button
              type="button"
              onClick={() => onBack?.()}
              className="rk-btn-secondary min-h-[44px] px-5 rounded-full text-xs font-extrabold"
            >
              Return to Dashboard
            </button>
            <a
              href="mailto:supportrankvolt@gmail.com?subject=Creator%20Partner%20access"
              className="rk-btn-secondary min-h-[44px] px-5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              Contact owner <ArrowUpRight size={12} />
            </a>
          </div>
        </m.section>
      ) : (
        <>
          {/* 1. Partner Toolkit — identity, link, coupon, share kit */}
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
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                      <UltraRankEmblem size={13} isDark /> PARTNER TOOLKIT
                    </span>
                    <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                      {partner.partner_name}
                    </h1>
                    <p className="text-xs text-[#B9C6DF]">
                      Students save ₹{partner.discount_99} on 3M Pass &amp; ₹{partner.discount_249} on 1Y Pass with your code.
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className="px-3 py-1.5 rounded-full text-xs font-mono-num font-black uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                      style={{
                        background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                        color: '#07090F',
                      }}
                    >
                      <TrendingUp size={12} />
                      <span>{tierInfo.label}</span>
                    </span>
                    <span className={`text-xs font-extrabold inline-flex items-center gap-1 ${isPaused ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {isPaused ? <PauseCircle size={11} /> : <BadgeCheck size={11} />}
                      {isPaused ? 'Paused by owner' : 'Live & tracking'}
                    </span>
                  </div>
                </div>

                {isPaused ? (
                  <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-100 flex items-start gap-2">
                    <Info size={13} className="mt-0.5 shrink-0" />
                    <span>
                      Aapka code abhi pause hai — naye clicks aur sales count nahi ho rahe. Owner se resume karne ko kahein.
                    </span>
                  </div>
                ) : null}

                {/* Tracking Link + Coupon Code Copy Row */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-8 rounded-2xl bg-black/35 border border-white/15 p-2.5 flex items-center gap-2 min-w-0">
                    <Link2 size={14} className="text-[#FAEAAC] shrink-0 ml-1" aria-hidden="true" />
                    <span className="flex-1 min-w-0 font-mono-num text-xs text-[#E8EEF9] truncate">
                      {trackingLink}
                    </span>
                    <button
                      type="button"
                      onClick={() => { void copyValue(trackingLink, 'link', 'Partner tracking link copied!'); }}
                      className="px-3 min-h-[44px] rounded-full text-xs font-extrabold bg-[#E6BE73] text-[#07090F] inline-flex items-center gap-1 shrink-0"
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
                      <span className="block text-xs font-mono-num uppercase tracking-[0.16em] text-[#A8B6D2]">Coupon Code</span>
                      <span className="font-mono-num text-sm font-black tracking-wider text-[#FAEAAC]">{partner.partner_code}</span>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-white/10 inline-flex items-center justify-center text-[#FAEAAC] shrink-0">
                      {copiedKey === 'code' ? <Check size={13} /> : <Copy size={13} />}
                    </span>
                  </button>
                </div>

                {/* Share kit */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={share.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-full text-xs font-extrabold bg-[#25D366] text-[#06210F] inline-flex items-center gap-1.5"
                  >
                    <MessageCircle size={13} /> Share on WhatsApp
                  </a>
                  <a
                    href={share.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-full text-xs font-extrabold bg-[#2AABEE] text-[#04121C] inline-flex items-center gap-1.5"
                  >
                    <Send size={13} /> Share on Telegram
                  </a>
                  <button
                    type="button"
                    onClick={() => { void copyValue(share.message, 'msg', 'Ready-made promo message copied!'); }}
                    className="min-h-[44px] px-3.5 rounded-full text-xs font-extrabold bg-white/10 text-[#FAEAAC] border border-[#E6BE73]/35 inline-flex items-center gap-1.5"
                  >
                    {copiedKey === 'msg' ? <Check size={13} /> : <Share2 size={13} />} Copy promo message
                  </button>
                </div>

                <p className="text-xs text-[#9FB0CC] leading-relaxed">
                  Har open, signup aur Pass yahin se track hota hai. Link par click karne wala student 30 din tak aapke code se juda rehta hai.
                </p>
              </div>
            </TiltSpotlightCard>
          </m.section>

          {/* 2. Headline KPIs — the four questions every partner asks */}
          <m.section variants={BENTO_ITEM} className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Partner KPI summary">
            <KpiCard
              icon={MousePointerClick}
              label="Link Opens"
              value={Number(stats.total_clicks || 0).toLocaleString('en-IN')}
              hint={uniqueVisitors > 0
                ? `${uniqueVisitors} unique visitors · ${clicksToday} today`
                : 'Kitne logo ne aapki link kholi'}
            />
            <KpiCard
              icon={Users}
              label="Signups"
              value={Number(stats.total_signups || 0).toLocaleString('en-IN')}
              hint={`${funnel.openToSignupPct}% of opens · ${Number(stats.signups_7d || 0)} in last 7 days`}
            />
            <KpiCard
              icon={ShoppingBag}
              label="Passes Sold"
              value={Number(stats.total_sales || 0).toLocaleString('en-IN')}
              hint={`3M: ${sales99} · 1Y: ${sales249}`}
            />
            <KpiCard
              icon={Wallet}
              label="Total Earnings"
              value={formatInr(totalEarned)}
              hint={`${formatInr(pendingPayout)} pending · ${formatInr(paidOut)} paid`}
              tone="gold"
            />
          </m.section>

          {/* 3. Funnel — where students drop off */}
          <m.section
            variants={BENTO_ITEM}
            className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-4"
            aria-label="Conversion funnel"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                <TrendingUp size={15} className="text-[var(--rk-accent)]" /> Your Funnel
              </h2>
              <span className="rk-pill-gold px-2.5 py-1 rounded-full text-xs font-mono-num font-extrabold">
                Opens → Signups → Pass · {funnel.openToPassPct}%
              </span>
            </div>

            <div className="space-y-4">
              <FunnelStep
                index={1}
                icon={Eye}
                label="Link opened"
                count={funnel.opens}
                percent={100}
                caption={`${funnel.droppedBeforeSignup} visitors ne abhi signup nahi kiya`}
              />
              <FunnelStep
                index={2}
                icon={Users}
                label="Signed up with your code"
                count={funnel.signups}
                percent={funnel.openToSignupPct}
                caption={`${funnel.openToSignupPct}% of opens · ${funnel.signupsWithoutPass} abhi tak Pass ke bina`}
              />
              <FunnelStep
                index={3}
                icon={ShoppingBag}
                label="Bought a Pass"
                count={funnel.sales}
                percent={funnel.sales > 0 ? Math.max(funnel.signupToPassPct, 4) : 0}
                caption={`${funnel.signupToPassPct}% of signups converted into paid Pass`}
                highlight
              />
            </div>
          </m.section>

          {/* 4. Money — pending, paid, revenue, plan mix, tier ladder */}
          <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-3" aria-label="Earnings breakdown">
            <div className="lg:col-span-7 rk-surface p-4 sm:p-5 rounded-[22px] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                  <IndianRupee size={15} className="text-[var(--rk-gold-ink)]" /> Earnings
                </h2>
                <span className="text-xs font-semibold text-[var(--rk-muted)]">
                  {payouts.length} payout{payouts.length === 1 ? '' : 's'} settled
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rk-inset rounded-2xl p-3.5 space-y-1 border border-[var(--rk-gold-border)]">
                  <span className="text-xs font-mono-num font-extrabold uppercase tracking-[0.1em] text-[var(--rk-gold-ink)] inline-flex items-center gap-1">
                    <Clock size={11} /> Pending Payout
                  </span>
                  <p className="font-mono-num text-xl font-black text-[var(--rk-ink)]">₹{pendingPayout.toLocaleString('en-IN')}</p>
                  <p className={`text-xs font-semibold ${readyForSunday ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--rk-muted)]'}`}>
                    {readyForSunday
                      ? 'Ready for Sunday UPI settlement'
                      : `Min ₹${PARTNER_MIN_PAYOUT_INR} for Sunday settlement`}
                  </p>
                </div>

                <div className="rk-inset rounded-2xl p-3.5 space-y-1">
                  <span className="text-xs font-mono-num font-extrabold uppercase tracking-[0.1em] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 size={11} /> Paid Out
                  </span>
                  <p className="font-mono-num text-xl font-black text-[var(--rk-ink)]">₹{paidOut.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-[var(--rk-muted)]">UPI transfers complete</p>
                </div>
              </div>

              <div className="rk-inset rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-muted)]">Pass-wise breakdown</span>
                  <span className="text-xs font-mono-num font-bold text-[var(--rk-muted)]">
                    Revenue ₹{grossRevenue.toLocaleString('en-IN')}
                  </span>
                </div>
                {planTotal === 0 ? (
                  <p className="text-xs text-[var(--rk-muted)]">
                    Abhi koi Pass sale nahi hui. Pehla conversion hote hi plan-wise detail yahan aayegi.
                  </p>
                ) : (
                  <>
                    <div className="flex h-2.5 rounded-full overflow-hidden bg-[var(--rk-surface-3)]">
                      <div
                        className="h-full"
                        style={{ width: `${pct99}%`, background: 'linear-gradient(90deg, #2557F5 0%, #60A5FA 100%)' }}
                        aria-hidden="true"
                      />
                      <div
                        className="h-full flex-1"
                        style={{ background: 'linear-gradient(90deg, #E6BE73 0%, #F8E2A8 100%)' }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 font-extrabold text-[var(--rk-ink)]">
                          <span className="w-2 h-2 rounded-full bg-[#2557F5]" aria-hidden="true" /> 3-Month Pass (₹99)
                        </span>
                        <p className="text-[var(--rk-muted)]">
                          {sales99} sold · commission {formatInr(Number(stats.earned_99) || 0)}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 font-extrabold text-[var(--rk-ink)]">
                          <span className="w-2 h-2 rounded-full bg-[#E6BE73]" aria-hidden="true" /> 1-Year Pass (₹249)
                        </span>
                        <p className="text-[var(--rk-muted)]">
                          {sales249} sold · commission {formatInr(Number(stats.earned_249) || 0)}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rk-surface p-4 sm:p-5 rounded-[22px] space-y-3">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                <Award size={15} className="text-[var(--rk-gold-ink)]" /> Tier Ladder
              </h2>
              <div className="rk-inset rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[var(--rk-ink)]">Your commission</span>
                  <span className="font-mono-num text-xs font-black text-[var(--rk-gold-ink)]">
                    ₹{tierInfo.comm99} / ₹{tierInfo.comm249}
                  </span>
                </div>
                <p className="text-xs text-[var(--rk-muted)]">
                  Har 3M Pass par ₹{tierInfo.comm99} · har 1Y Pass par ₹{tierInfo.comm249}
                </p>
                <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                  <m.div
                    initial={{ width: 0 }}
                    animate={{ width: `${tierInfo.progressPct}%` }}
                    transition={ULTRA_SPRINGS.fluid}
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, #E6BE73 0%, #60A5FA 100%)' }}
                  />
                </div>
                <p className="text-xs text-[var(--rk-muted)]">
                  {tierInfo.nextTier
                    ? `${tierInfo.remainingForNext} sales to ${tierInfo.nextTier}`
                    : 'Max Elite Tier Unlocked!'}
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--rk-muted)]">
                <li className="flex items-start gap-2">
                  <Sparkles size={12} className="mt-0.5 text-[var(--rk-gold-ink)] shrink-0" aria-hidden="true" />
                  <span>Base ₹20/₹55 · Pro ₹25/₹65 · Elite ₹30/₹80 (3M / 1Y)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CalendarDays size={12} className="mt-0.5 text-[var(--rk-accent)] shrink-0" aria-hidden="true" />
                  <span>Sunday UPI settlement, minimum ₹{PARTNER_MIN_PAYOUT_INR}</span>
                </li>
              </ul>
            </div>
          </m.section>

          {/* 5. Last 14 days activity */}
          {daily.length > 0 ? (
            <m.section
              variants={BENTO_ITEM}
              className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3"
              aria-label="Last 14 days activity"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                  <CalendarDays size={15} className="text-[var(--rk-accent)]" /> Last 14 Days
                </h2>
                <span className="text-xs font-mono-num font-bold text-[var(--rk-muted)]">
                  {activityTotals.opens} opens · {activityTotals.signups} signups · {activityTotals.sales} passes
                </span>
              </div>

              <div className="flex items-end gap-1 sm:gap-1.5 h-28" role="img" aria-label={`Opens per day for the last 14 days, highest ${activityMax}`}>
                {daily.map((day) => {
                  const opens = Number(day.opens) || 0;
                  const signups = Number(day.signups) || 0;
                  const sales = Number(day.sales) || 0;
                  const heightPct = opens > 0 ? Math.max(8, Math.round((opens / activityMax) * 100)) : 3;
                  return (
                    <div
                      key={day.day}
                      className="flex-1 min-w-0 flex flex-col items-center justify-end gap-1 h-full"
                      title={`${fmtDayShort(day.day)} — ${opens} opens, ${signups} signups, ${sales} passes`}
                    >
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-[6px] relative"
                          style={{
                            height: `${heightPct}%`,
                            background: sales > 0
                              ? 'linear-gradient(180deg, #E6BE73 0%, #C6933A 100%)'
                              : signups > 0
                                ? 'linear-gradient(180deg, #60A5FA 0%, #2557F5 100%)'
                                : 'var(--rk-surface-3)',
                          }}
                        >
                          {sales > 0 ? (
                            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                          ) : null}
                        </div>
                      </div>
                      <span className="text-xs font-mono-num text-[var(--rk-muted)] truncate w-full text-center">
                        {fmtDayShort(day.day).split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--rk-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#2557F5]" aria-hidden="true" /> Opens
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#60A5FA]" aria-hidden="true" /> Signups
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#E6BE73]" aria-hidden="true" /> Pass sold
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" /> Sale day
                </span>
              </div>
            </m.section>
          ) : null}

          {/* 6. Pass sales ledger */}
          <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3" aria-label="Verified conversions">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">
                Pass Sales ({conversions.length})
              </h2>
              <span className="text-xs font-semibold text-[var(--rk-muted)]">
                Student emails masked for DPDP privacy
              </span>
            </div>

            {conversions.length === 0 ? (
              <div className="rk-inset rounded-2xl p-5 text-center text-xs font-semibold text-[var(--rk-muted)]">
                No verified Pass conversions yet. Share your link or code {partner.partner_code} with your audience!
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full text-left text-xs min-w-[560px]">
                  <thead>
                    <tr className="text-xs font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
                      <th className="py-2.5 pr-3">Student</th>
                      <th className="py-2.5 px-3">Pass</th>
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
                          {getPartnerPlanLabel(c.plan_type)}
                          <span className="ml-1.5 text-xs uppercase text-[var(--rk-muted)]">({c.tier_applied})</span>
                          <span className="block text-xs font-normal text-[var(--rk-muted)]">
                            Student paid ₹{Number(c.final_price_paid) || Number(c.original_price) || '—'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-black text-emerald-600 dark:text-emerald-400">
                          +₹{c.commission_amount}
                        </td>
                        <td className="py-2.5 px-3">
                          {c.payout_status === 'paid' ? (
                            <span className="pill-mint px-2.5 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
                              <CheckCircle2 size={10} /> Paid
                            </span>
                          ) : (
                            <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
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

          {/* 7. Recent signups (masked) */}
          {recentSignups.length > 0 ? (
            <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3" aria-label="Recent signups">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                  <Users size={15} className="text-[var(--rk-accent)]" /> Latest Signups
                </h2>
                <span className="text-xs font-semibold text-[var(--rk-muted)]">Aapke link se juda har naya student</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recentSignups.map((s, i) => (
                  <div
                    key={`${s.masked_email || s.masked_name || 'signup'}-${i}`}
                    className="rk-inset rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-full rk-pill-gold inline-flex items-center justify-center text-xs font-black shrink-0">
                        {String(s.masked_name || 'A').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{s.masked_name || 'Aspirant'}</p>
                        <p className="text-xs font-mono-num text-[var(--rk-muted)] truncate">{s.masked_email || '—'}</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono-num text-[var(--rk-muted)] shrink-0">{fmtDate(s.created_at)}</span>
                  </div>
                ))}
              </div>
            </m.section>
          ) : null}

          {/* 8. UPI payout settings + settlement history */}
          <m.section variants={BENTO_ITEM} className="grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="UPI payout settings and history">
            <form onSubmit={handleSaveUpi} className="lg:col-span-5 rk-surface p-4 sm:p-5 rounded-[22px] space-y-3">
              <div className="space-y-0.5">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">UPI Payout Settings</h2>
                <p className="text-xs text-[var(--rk-muted)]">
                  Weekly Sunday payouts (min ₹{PARTNER_MIN_PAYOUT_INR}) are sent straight to this UPI ID.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-mono-num font-extrabold uppercase tracking-wider text-[var(--rk-muted)]">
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
              <p className="text-xs text-[var(--rk-muted)] inline-flex items-start gap-1.5">
                <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                UPI ID sirf payout ke liye use hoti hai. Isse aap koi aur field change nahi kar sakte.
              </p>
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
                      <tr className="text-xs font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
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
                          <td className="py-2.5 px-2 font-mono-num text-xs text-[var(--rk-muted)]">{p.upi_id}</td>
                          <td className="py-2.5 pl-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <code className="text-xs font-mono-num font-bold text-[var(--rk-ink)]">{p.utr_number}</code>
                              <span className="pill-mint px-2 py-0.5 rounded-full text-xs font-extrabold">Paid</span>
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

          {/* 9. Next steps */}
          <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-2.5">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
              <Sparkles size={15} className="text-[var(--rk-gold-ink)]" /> Grow Faster
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { title: 'Post the promo message', body: 'Ready-made message copy karke Telegram/WhatsApp par daalein — code aur discounts already likhe hain.' },
                { title: 'Pin your link', body: 'Channel pinned post ya YouTube description mein link rakhein — har open track hota hai.' },
                { title: 'Sell 1-Year Pass', body: '1Y Pass par ₹55–₹80 commission milta hai, jo 3M se zyada hai.' },
                { title: 'Cross next tier', body: `${tierInfo.nextTier ? `${tierInfo.remainingForNext} more sales to ${tierInfo.nextTier}.` : 'You are on the top tier.'}` },
              ].map((tip) => (
                <div key={tip.title} className="rk-inset rounded-xl p-3 space-y-1">
                  <p className="text-xs font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
                    <ChevronRight size={12} className="text-[var(--rk-gold-ink)]" aria-hidden="true" /> {tip.title}
                  </p>
                  <p className="text-xs text-[var(--rk-muted)] leading-relaxed">{tip.body}</p>
                </div>
              ))}
            </div>
          </m.section>
        </>
      )}
    </m.main>
  );
}
