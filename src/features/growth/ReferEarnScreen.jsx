import { useCallback, useEffect, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import {
  ArrowLeft,
  Gift,
  Copy,
  Check,
  Share2,
  Send,
  MessageCircle,
  Crown,
  ShieldCheck,
  Users,
  Sparkles,
  RefreshCw,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  FREE_REFERRAL_DAYS_CAP,
  REFERRAL_MILESTONE_TARGET,
  buildReferralShareLinks,
} from '../../core/growth.js';
import { fetchMyReferralDashboard } from '../../data/growthService.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';

function fmtShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function statusPill(item) {
  if (item.status === 'converted') {
    return {
      label: 'Pass Bought (+30d)',
      cls: 'rk-pill-gold border border-[var(--rk-gold-border)]',
    };
  }
  if (item.status === 'qualified') {
    const days = Number(item.reward_days_granted) || 5;
    return {
      label: `Qualified (+${days}d)`,
      cls: 'pill-mint',
    };
  }
  return {
    label: 'Pending (Needs 1 Test)',
    cls: 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border border-[var(--rk-border)]',
  };
}

export function ReferEarnScreen({
  user,
  referralCode: fallbackCode = '',
  proExpiresAt: fallbackProExpiry = null,
  freeDaysEarned: fallbackFreeDays = 0,
  onBack,
  onOpenPass,
  showToast,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await fetchMyReferralDashboard();
    if (res.ok && res.data) {
      setDashboard(res.data);
    } else {
      setError(res.error || '');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const code = dashboard?.referral_code || fallbackCode || '';
  const freeDaysEarned = Math.min(
    FREE_REFERRAL_DAYS_CAP,
    Number(dashboard?.free_referral_days_earned ?? fallbackFreeDays) || 0
  );
  const qualifiedCount = Number(dashboard?.qualified_count) || 0;
  const convertedCount = Number(dashboard?.converted_count) || 0;
  const referrals = useMemo(
    () => (Array.isArray(dashboard?.referrals) ? dashboard.referrals : []),
    [dashboard]
  );
  const proExpiryIso = dashboard?.pro_expires_at || fallbackProExpiry || null;
  const proDaysRemaining = useMemo(() => {
    if (!proExpiryIso) return 0;
    const ms = Date.parse(proExpiryIso);
    if (!Number.isFinite(ms) || ms <= Date.now()) return 0;
    return Math.ceil((ms - Date.now()) / 86400000);
  }, [proExpiryIso]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rankvolt.vercel.app';
  const shareLinks = useMemo(() => buildReferralShareLinks(origin, code), [origin, code]);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const milestoneProgress = Math.min(REFERRAL_MILESTONE_TARGET, qualifiedCount);
  const milestonePct = Math.round((milestoneProgress / REFERRAL_MILESTONE_TARGET) * 100);
  const capPct = Math.round((freeDaysEarned / FREE_REFERRAL_DAYS_CAP) * 100);

  const copyText = async (value, field, successLabel) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      playSuccess();
      showToast?.(successLabel, 'success');
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      showToast?.('Could not copy automatically — copy manually from the box.', 'info');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare || !code) return;
    playChime();
    try {
      await navigator.share({
        title: 'Join me on RankVolt — 3-Day Free Pro Trial',
        text: shareLinks.message,
        url: shareLinks.url,
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  if (loading && !dashboard) {
    return (
      <m.main
        variants={BENTO_CONTAINER}
        initial="hidden"
        animate="show"
        aria-label="Refer and Earn"
        className="rk-growth-screen space-y-4 sm:space-y-5 pb-10 max-w-3xl mx-auto"
      >
        <m.div variants={BENTO_ITEM} className="rk-skeleton h-10 w-44" role="status" aria-label="Loading referral dashboard" />
        <m.section variants={BENTO_ITEM} className="rk-skeleton h-44 w-full" />
        <m.section variants={BENTO_ITEM} className="rk-skeleton h-32 w-full" />
        <m.section variants={BENTO_ITEM} className="rk-skeleton h-32 w-full" />
      </m.main>
    );
  }

  return (
    <m.main
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      aria-label="Refer and Earn"
      className="rk-growth-screen space-y-4 sm:space-y-5 pb-10 max-w-3xl mx-auto"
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
            onClick={() => { playTick(); void loadDashboard(); }}
            disabled={loading}
            aria-label="Refresh referral tracker"
            className="rk-btn-secondary w-11 h-11 rounded-full inline-flex items-center justify-center disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <span className="rk-pill-gold px-3 py-1 rounded-full text-xs font-mono-num font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5">
            <Gift size={11} /> Free Pro Rewards
          </span>
        </div>
      </m.div>

      {/* Hero Double-Sided Offer Card */}
      <m.section variants={BENTO_ITEM}>
        <TiltSpotlightCard
          maxTilt={3}
          spotlightColor="rgba(230, 190, 115, 0.20)"
          className="rk-foil-slab p-5 sm:p-6 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 80% 65% at 88% 10%, rgba(230,190,115,0.20) 0%, transparent 58%), radial-gradient(ellipse 60% 55% at 10% 92%, rgba(59,123,255,0.16) 0%, transparent 58%), linear-gradient(150deg, #090E1C 0%, #101D3A 54%, #070A12 100%)',
            color: '#FAF8F4',
          }}
        >
          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                <UltraRankEmblem size={14} isDark /> RANKVOLT SQUAD REWARDS
              </span>
              {proDaysRemaining > 0 && (
                <span className="px-2.5 py-1 rounded-full text-xs font-mono-num font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 inline-flex items-center gap-1">
                  <Crown size={11} /> {proDaysRemaining}d Pro Active
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-white">
                Invite Friends.{' '}
                <span style={{ color: '#FAEAAC' }}>
                  Unlock Pro Free.
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-[#C8D4EA] leading-relaxed">
                Friend joins &amp; finishes 1 test → <strong className="text-[#FAEAAC]">You get 5 Days Pro</strong> + Friend gets <strong className="text-white">3 Days Free Trial</strong>.
              </p>
              <p className="text-xs text-[#9FB2D3] leading-relaxed">
                <strong className="text-[#FAEAAC]">5 Qualified Friends = 1 Full Month Pro!</strong> Friend buys Pass = <strong className="text-emerald-300">+1 Extra Month (+30 Days)</strong> for you (exempt from 60-day cap).
              </p>
            </div>

            {/* 3 Micro Benefit Tiles */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[
                { val: '+3d', label: 'Friend Trial' },
                { val: '+5d', label: 'Per Test Done' },
                { val: '+30d', label: 'If Pass Bought' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl p-2.5 sm:p-3 text-center border border-white/12 bg-white/[0.05]"
                >
                  <p className="font-mono-num text-base sm:text-lg font-black text-[#FAEAAC] leading-none">{stat.val}</p>
                  <p className="text-xs font-semibold text-[#C8D4EA] mt-1 leading-tight">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* Share Toolkit */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3.5" aria-label="Share toolkit">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)]">Your Referral Toolkit</h2>
            <p className="text-xs text-[var(--rk-muted)]">Share your link or code — rewards credit automatically.</p>
          </div>
          {code ? (
            <button
              type="button"
              onClick={() => { void copyText(code, 'code', `Code ${code} copied!`); }}
              className="rk-pill-gold px-3 py-1.5 rounded-full text-xs font-mono-num font-black inline-flex items-center gap-1.5 border border-[var(--rk-gold-border)]"
            >
              <span>{code}</span>
              {copiedField === 'code' ? <Check size={12} /> : <Copy size={12} />}
            </button>
          ) : null}
        </div>

        {/* Referral Link Box */}
        <div className="rk-inset rounded-2xl p-2.5 flex items-center gap-2">
          <input
            type="text"
            readOnly
            aria-label="Your unique referral link"
            value={code ? shareLinks.url : (loading ? 'Loading your referral link…' : 'Sign in online to load your referral link')}
            className="flex-1 min-w-0 bg-transparent px-2 text-xs font-mono-num font-bold text-[var(--rk-ink)] outline-none truncate"
          />
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={!code}
            onClick={() => { void copyText(shareLinks.url, 'link', 'Referral link copied!'); }}
            className="rk-btn-primary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45"
          >
            {copiedField === 'link' ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedField === 'link' ? 'Copied' : 'Copy Link'}</span>
          </m.button>
        </div>

        {/* Share Channels */}
        <div className={`grid gap-2 ${canNativeShare ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
          <a
            href={code ? shareLinks.whatsappUrl : undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playChime()}
            className="min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: '#16A34A',
              color: '#FFFFFF',
            }}
          >
            <MessageCircle size={15} />
            <span>Share on WhatsApp</span>
          </a>

          <a
            href={code ? shareLinks.telegramUrl : undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playChime()}
            className="min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: '#0284C7',
              color: '#FFFFFF',
            }}
          >
            <Send size={14} />
            <span>Share on Telegram</span>
          </a>

          {canNativeShare && (
            <button
              type="button"
              disabled={!code}
              onClick={() => { void handleNativeShare(); }}
              className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-45"
            >
              <Share2 size={14} />
              <span>More Share Options</span>
            </button>
          )}
        </div>
      </m.section>

      {/* Live Anti-Abuse Progress Trackers */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Referral progress">
        {/* 5 Qualified Friends -> 1 Month Bonus */}
        <div className="rk-surface p-4 rounded-[20px] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-[var(--rk-gold-ink)]" /> 1-Month Milestone
            </span>
            <span className="font-mono-num text-xs font-black text-[var(--rk-accent-ink)]">
              {milestoneProgress} / {REFERRAL_MILESTONE_TARGET}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--rk-surface-2)] overflow-hidden">
            <m.div
              initial={{ width: 0 }}
              animate={{ width: `${milestonePct}%` }}
              transition={ULTRA_SPRINGS.fluid}
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #E6BE73 0%, #3B7BFF 100%)' }}
            />
          </div>
          <p className="text-xs text-[var(--rk-muted)] leading-snug">
            {qualifiedCount >= REFERRAL_MILESTONE_TARGET
              ? '1-Month Milestone unlocked! (+5 bonus days credited automatically)'
              : `${REFERRAL_MILESTONE_TARGET - milestoneProgress} more qualified friend${REFERRAL_MILESTONE_TARGET - milestoneProgress === 1 ? '' : 's'} to trigger the +5d bonus (30d total)!`}
          </p>
        </div>

        {/* 60-Day Free Signup Cap */}
        <div className="rk-surface p-4 rounded-[20px] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[var(--rk-success)]" /> Free Days Earned
            </span>
            <span className="font-mono-num text-xs font-black text-[var(--rk-ink)]">
              {freeDaysEarned} / {FREE_REFERRAL_DAYS_CAP} days
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--rk-surface-2)] overflow-hidden">
            <m.div
              initial={{ width: 0 }}
              animate={{ width: `${capPct}%` }}
              transition={ULTRA_SPRINGS.fluid}
              className="h-full rounded-full bg-emerald-500"
            />
          </div>
          <p className="text-xs text-[var(--rk-muted)] leading-snug">
            {convertedCount > 0
              ? `Plus ${convertedCount * 30} bonus days from friend Pass upgrades (no cap!).`
              : 'Signup rewards cap at 60 days; +30d Pass upgrade bonuses have NO cap.'}
          </p>
        </div>
      </m.section>

      {/* Referred Friends Tracker */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 rounded-[22px] space-y-3" aria-label="Referred friends list">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2 min-w-0">
            <Users size={15} className="text-[var(--rk-accent)]" />
            <span>Your Referred Squad ({referrals.length})</span>
          </h2>
          {onOpenPass && (
            <button
              type="button"
              onClick={() => { playTick(); onOpenPass(); }}
              className="text-xs font-extrabold text-[var(--rk-accent-ink)] hover:underline inline-flex items-center shrink-0 whitespace-nowrap"
            >
              View Pass →
            </button>
          )}
        </div>

        {error && !dashboard ? (
          <p className="rk-inset rounded-2xl p-4 text-xs font-semibold text-[var(--rk-muted)]">
            {user ? 'Connect online to sync your live referral history.' : 'Sign in to view your referred friends.'}
          </p>
        ) : referrals.length === 0 ? (
          <div className="rk-inset rounded-2xl p-5 text-center space-y-1.5">
            <p className="text-xs font-extrabold text-[var(--rk-ink)]">No friends joined yet</p>
            <p className="text-xs text-[var(--rk-muted)] max-w-sm mx-auto">
              Share your link in your AAI ATC / AFCAT / CDS / NDA WhatsApp or Telegram study group. As soon as a friend completes 1 chapter test or PYQ, your +5 days Pro unlocks instantly!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {referrals.map((ref) => {
              const badge = statusPill(ref);
              return (
                <div
                  key={ref.id}
                  className="rk-inset rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--rk-ink)] truncate">
                      {ref.masked_name || 'Aspirant'}
                    </p>
                    <p className="text-xs font-mono-num text-[var(--rk-muted)] truncate">
                      {ref.masked_email || 'st***@rankvolt.in'} · Joined {fmtShortDate(ref.created_at)}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold inline-flex items-center gap-1 shrink-0 ${badge.cls}`}>
                    {ref.status === 'signed_up' ? <Clock size={11} /> : <CheckCircle2 size={11} />}
                    <span>{badge.label}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </m.section>
    </m.main>
  );
}
