import { useCallback, useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';
import {
  ArrowLeft, Check, Copy, ShieldCheck, Crown, Tag, X, Loader2,
  Layers, BookOpen, FileCheck, Brain, SlidersHorizontal, Trophy, Lock, ArrowRight
} from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { formatPassExpiry } from '../../core/pass.js';
import { computeDiscountedPrice, normalizeGrowthCode } from '../../core/growth.js';
import { readStoredReferral } from '../../services/attribution.js';
import { validatePromoCode as defaultValidatePromoCode } from '../../data/growthService.js';
import { loadRazorpayCheckout } from '../../data/razorpayClient.js';
import { passExpirySummary } from '../../core/passDisplay.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';

const HIGHLIGHTS = [
  { icon: Layers, title: 'Every Chapter · All Sets', sub: 'All 5 exams' },
  { icon: FileCheck, title: 'Full Mocks & PYQs', sub: 'All years & shifts' },
  { icon: SlidersHorizontal, title: 'Custom Tests', sub: 'Self-made mocks' },
  { icon: BookOpen, title: 'Formula Notes', sub: 'EN + हिन्दी' },
  { icon: Brain, title: 'Flashcards', sub: 'Smart recall' },
  { icon: Trophy, title: 'Rankers Radar', sub: 'Weak-topic telemetry' },
];

const FREE_ROWS = [
  'Papers & chapter drills marked Free',
  'Solutions & analytics for every completed attempt',
  'Complete Mistake Vault',
  'Notes & flashcards marked Free',
];

const PRO_ROWS = [
  'Every Chapter-Wise Mock (Sets 1–5)',
  'Unlimited Mocks & PYQ Vault',
  'All Notes, Flashcards & Custom Tests',
];

export function PassScreen({
  settings,
  onBack,
  onCheckout,
  onOpenLegal,
  hasPass = false,
  isOwnerBypass = false,
  daysLeft = 0,
  endsAt = null,
  passEndsAt = null,
  referredByCode = null,
  initialPromoCode = null,
  validatePromoCodeFn = defaultValidatePromoCode,
}) {
  const basePrice3m = settings?.price3m || 99;
  const basePrice1y = settings?.price1y || 249;
  // Paid students keep seeing access truth: days left + the exact expiry date.
  const passSummary = hasPass ? passExpirySummary(passEndsAt) : null;
  const activeDaysLeft = passSummary?.daysLeft || daysLeft || 0;
  const extendLabel3m = hasPass ? 'Extend +3 Months' : 'Choose 3 Months';
  const extendLabel1y = hasPass ? 'Extend +1 Year' : 'Choose 1 Year';

  const [selectedPlan, setSelectedPlan] = useState('pass_1y');
  const [checkingOutPlan, setCheckingOutPlan] = useState(null);
  const [checkoutStage, setCheckoutStage] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [showCancelEscape, setShowCancelEscape] = useState(false);
  const [manualPlan, setManualPlan] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const warmCheckoutScript = useCallback(() => {
    if (settings?.mode !== 'razorpay') return;
    loadRazorpayCheckout().catch(() => {
      // silent preload — click handler reports errors honestly
    });
  }, [settings?.mode]);

  // Preload Razorpay checkout.js silently the moment PassScreen mounts
  useEffect(() => {
    warmCheckoutScript();
  }, [warmCheckoutScript]);

  // Reveal a clean "Cancel" escape button after 6s so slow networks never trap the user
  useEffect(() => {
    if (!checkingOutPlan) {
      setShowCancelEscape(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setShowCancelEscape(true), 6000);
    return () => window.clearTimeout(timer);
  }, [checkingOutPlan]);

  // Promo / Referral / Creator Code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');

  const applyCode = useCallback(async (rawCode, { silent = false } = {}) => {
    const normalized = normalizeGrowthCode(rawCode);
    if (!normalized) {
      if (!silent) setPromoError('Enter a referral or creator code first.');
      return;
    }
    setPromoLoading(true);
    setPromoError('');
    try {
      const rawRes = await validatePromoCodeFn(normalized);
      const payload = rawRes?.data && typeof rawRes.data === 'object' ? rawRes.data : rawRes;
      if (payload?.valid) {
        setAppliedPromo({
          ...payload,
          type: payload.type || payload.code_type || 'partner',
          code: payload.code || normalized,
        });
        setPromoInput(payload.code || normalized);
        if (!silent) playSuccess();
      } else {
        setAppliedPromo(null);
        if (!silent) {
          const reason = payload?.reason;
          setPromoError(
            reason === 'self_code'
              ? 'You cannot apply your own referral code.'
              : reason === 'not_found' || reason === 'invalid_code' || reason === 'invalid_format'
                ? 'Code not found or inactive.'
                : (rawRes?.error || 'Could not validate code right now.')
          );
        }
      }
    } finally {
      setPromoLoading(false);
    }
  }, [validatePromoCodeFn]);

  // Auto-fill & validate from initialPromoCode, localStorage (?ref=), or profile referredByCode
  useEffect(() => {
    const candidate = normalizeGrowthCode(
      initialPromoCode || readStoredReferral()?.code || referredByCode || ''
    );
    if (!candidate) return;
    setPromoInput(candidate);
    void applyCode(candidate, { silent: true });
  }, [initialPromoCode, referredByCode, applyCode]);

  const discount3m = appliedPromo?.valid && appliedPromo?.min_plan !== 'pass_1y'
    ? Math.max(0, Number(appliedPromo.discount_99) || 0)
    : 0;
  const discount1y = appliedPromo?.valid ? Math.max(0, Number(appliedPromo.discount_249) || 0) : 0;
  const price3m = computeDiscountedPrice(basePrice3m, discount3m);
  const price1y = computeDiscountedPrice(basePrice1y, discount1y);
  const pricing3m = { final: price3m, discount: Math.max(0, basePrice3m - price3m) };
  const pricing1y = { final: price1y, discount: Math.max(0, basePrice1y - price1y) };
  const perMonth3m = Math.max(1, Math.round(price3m / 3));
  const perMonth1y = Math.max(1, Math.round(price1y / 12));
  const validTillLabel = formatPassExpiry(endsAt);

  // State updates are async, so a fast double-tap used to open several Razorpay
  // orders (the ledger showed 8 `created` rows in 400ms for one purchase).
  // The ref is a synchronous in-flight lock, released in the finally block.
  const checkoutInFlightRef = useRef(false);
  const offerAction = async (plan) => {
    if (checkoutInFlightRef.current || checkingOutPlan) return;
    // Set synchronous 0ms feedback BEFORE any async work
    setSelectedPlan(plan);
    setCheckoutError('');
    if (settings?.mode === 'manual_upi' && settings.upiId) {
      playChime();
      setManualPlan(plan);
      return;
    }
    checkoutInFlightRef.current = true;
    setCheckingOutPlan(plan);
    setCheckoutStage('creating_order');
    playChime();
    const finalAmount = plan === 'pass_1y' ? price1y : price3m;
    try {
      const opts = {
        onStage: (stage) => setCheckoutStage(stage),
        ...(appliedPromo?.code ? { appliedCode: appliedPromo.code, finalAmountRupees: finalAmount } : {}),
      };
      const res = await onCheckout?.(plan, opts);
      if (res && res.ok === false && res.reason && res.reason !== 'dismissed') {
        setCheckoutError(
          res.reason === 'timeout'
            ? 'Network timed out. Check your connection and tap to retry.'
            : res.reason === 'invalid_code'
              ? 'That promo code is no longer valid. Remove it and retry.'
              : 'Could not open secure checkout. Tap retry to try again.'
        );
      }
    } catch {
      setCheckoutError('Could not open secure checkout. Tap retry to try again.');
    } finally {
      checkoutInFlightRef.current = false;
      setCheckingOutPlan(null);
      setCheckoutStage(null);
    }
  };

  const clearPromo = () => {
    playTick();
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  };

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      playSuccess();
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const manualPrice = manualPlan === 'pass_1y' ? price1y : price3m;
  const manualUpiNote = appliedPromo?.code ? `RankVolt Pass ${appliedPromo.code}` : 'RankVolt Pass';

  return (
    <m.main
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-5 pb-10 max-w-3xl mx-auto"
      aria-label="RankVolt Pass"
    >
      {/* Top Return Bar */}
      <m.div variants={BENTO_ITEM} className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => { playTick(); onBack?.(); }}
          className="rk-btn-secondary min-h-[44px] rounded-full px-4 text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <ArrowLeft size={14} /> Back
        </button>
        <span className="rk-pill-gold px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.16em] inline-flex items-center gap-1.5">
          <Crown size={11} /> 5 Exams · 1 Pass
        </span>
      </m.div>

      {/* ============================================================
          MINIMAL LUXURY OFFICER PASS POSTER (Clean, Calm, Low-Text)
         ============================================================ */}
      <m.section variants={BENTO_ITEM}>
        <TiltSpotlightCard
          maxTilt={3}
          spotlightColor="rgba(230, 190, 115, 0.18)"
          className="rv-pass-hero rk-foil-slab p-5 sm:p-7 relative overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 85% 8%, rgba(230,190,115,0.18) 0%, transparent 56%), radial-gradient(ellipse 65% 55% at 10% 95%, rgba(59,123,255,0.14) 0%, transparent 56%), linear-gradient(155deg, #090E1C 0%, #0F1A34 52%, #070A12 100%)',
            color: '#FAF8F4',
          }}
        >
          {/* Minimal Etched Radar Watermark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 260"
            fill="none"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.10]"
            preserveAspectRatio="xMaxYMin slice"
          >
            <circle cx="360" cy="70" r="68" stroke="#E6BE73" strokeWidth="0.8" />
            <circle cx="360" cy="70" r="118" stroke="#E6BE73" strokeWidth="0.6" strokeDasharray="3 6" />
            <circle cx="360" cy="70" r="172" stroke="#93C5FD" strokeWidth="0.5" />
          </svg>

          <div className="relative z-10 space-y-5">
            {/* Editorial Headline */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                  <UltraRankEmblem size={14} isDark /> RANKVOLT OFFICER PASS
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.06] tracking-tight text-white">
                  One Pass.{' '}
                  <span style={{ color: '#FAEAAC' }}>
                    All 5 Officer Exams.
                  </span>
                </h1>
                <p className="text-sm text-[#B8C5DC] max-w-md leading-relaxed">
                  Unlimited chapter-wise mocks, full mocks, PYQs, short notes &amp; custom tests for all 5 exams. One-time payment, zero AutoPay.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['All 5 Exams Included', 'No AutoPay · One-Time', '7-Day Money-Back'].map((perk) => (
                    <span key={perk} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[var(--rk-type-xs)] font-extrabold bg-white/10 border border-white/15 text-white">
                      <Check size={11} className="text-[#FAEAAC]" /> {perk}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Active / Owner Status Capsule */}
            {hasPass ? (
              <div
                role="status"
                className="rounded-2xl px-4 py-2.5 border flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'rgba(16,185,129,0.14)',
                  borderColor: 'rgba(52,211,153,0.38)',
                  color: '#A7F3D0',
                }}
              >
                <span className="text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 break-words">
                  <ShieldCheck size={15} className="shrink-0" />
                  {['Active Pass', activeDaysLeft ? `${activeDaysLeft} day${activeDaysLeft === 1 ? '' : 's'} left` : '', (passSummary?.validTill || validTillLabel) ? `Valid till ${passSummary?.validTill || validTillLabel}` : '']
                    .filter(Boolean)
                    .join(' • ')}
                </span>
                <span className="text-[var(--rk-type-xs)] font-mono-num font-bold tracking-wider">ALL 5 EXAMS UNLOCKED</span>
              </div>
            ) : isOwnerBypass ? (
              <div
                role="status"
                className="rounded-2xl px-4 py-2.5 border flex items-center gap-2 text-xs font-bold"
                style={{
                  backgroundColor: 'rgba(230,190,115,0.12)',
                  borderColor: 'rgba(230,190,115,0.36)',
                  color: '#FAEAAC',
                }}
              >
                <ShieldCheck size={15} className="shrink-0" />
                <span>Admin Owner Access · Students see strict gating ({settings?.mode || 'manual_upi'})</span>
              </div>
            ) : null}

            {/* Promo / Creator / Referral Code Input */}
            <div className="rounded-2xl p-3 sm:p-3.5 border border-white/14 bg-white/[0.04] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="rk-pass-promo-input" className="text-[var(--rk-type-xs)] font-extrabold text-[#E8EEF9] inline-flex items-center gap-1.5">
                  <Tag size={12} className="text-[#FAEAAC]" />
                  <span>Have a Referral or Creator Code?</span>
                </label>
                {appliedPromo ? (
                  <button
                    type="button"
                    onClick={clearPromo}
                    className="text-[10.5px] font-bold text-[#9FB2D3] hover:text-white inline-flex items-center gap-1"
                  >
                    <X size={11} /> Remove
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="rk-pass-promo-input"
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void applyCode(promoInput);
                    }
                  }}
                  placeholder="Enter code (e.g. ATC2026 or RV...)"
                  aria-label="Referral or creator code"
                  className="flex-1 min-w-0 h-11 rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs font-mono-num font-bold uppercase tracking-wider text-white placeholder:text-white/40 outline-none focus:border-[#E6BE73]"
                />
                <button
                  type="button"
                  disabled={promoLoading || !promoInput.trim()}
                  onClick={() => { void applyCode(promoInput); }}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-extrabold bg-[#E6BE73] text-[#07090F] inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-45"
                >
                  {promoLoading ? <Loader2 size={13} className="animate-spin" /> : null}
                  <span>Apply</span>
                </button>
              </div>

              {promoError ? (
                <p role="alert" className="text-[var(--rk-type-xs)] font-bold text-rose-300">{promoError}</p>
              ) : appliedPromo ? (
                <p role="status" className="text-[var(--rk-type-xs)] font-bold text-emerald-300 flex items-center gap-1.5">
                  <Check size={12} className="shrink-0" />
                  <span>
                    {appliedPromo.type === 'student'
                      ? `Friend code ${appliedPromo.code} applied — Save ₹${pricing3m.discount} on 3M or ₹${pricing1y.discount} on 1Y + your friend earns +30 Days Free Pro!`
                      : `Code ${appliedPromo.code} applied (${appliedPromo.label || 'Creator Code'}) — Save ₹${pricing3m.discount} on 3M or ₹${pricing1y.discount} on 1Y!`}
                  </span>
                </p>
              ) : null}
            </div>

            {/* Clean 2-Card Plan Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 3 Months */}
              <m.button
                type="button"
                disabled={Boolean(checkingOutPlan)}
                whileHover={checkingOutPlan ? undefined : { y: -2 }}
                whileTap={checkingOutPlan ? undefined : { scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onPointerEnter={warmCheckoutScript}
                onTouchStart={warmCheckoutScript}
                onClick={() => { void offerAction('pass_3m'); }}
                className="rv-pass-offer rounded-[20px] p-4 sm:p-5 text-left border transition-all flex flex-col justify-between gap-4 active:scale-[0.98] disabled:opacity-75 disabled:cursor-wait"
                style={{
                  background:
                    selectedPlan === 'pass_3m'
                      ? 'linear-gradient(145deg, rgba(59,123,255,0.18) 0%, rgba(12,18,34,0.92) 100%)'
                      : 'rgba(255,255,255,0.04)',
                  borderColor:
                    selectedPlan === 'pass_3m' ? 'rgba(96,165,250,0.62)' : 'rgba(255,255,255,0.13)',
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#93C5FD]">
                      3 Months{pricing3m.discount > 0 ? <> · <s>₹{basePrice3m}</s></> : null}
                    </span>
                    {pricing3m.discount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono-num font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        Save ₹{pricing3m.discount}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono-num font-bold bg-white/10 text-white/90">
                        90 Days
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-3xl sm:text-4xl font-black text-white">₹{price3m}</span>
                    <span className="text-[var(--rk-type-xs)] font-semibold text-[#9BA8C2]">~₹{perMonth3m}/mo</span>
                  </div>
                </div>
                <span className="inline-flex items-center justify-between w-full pt-2.5 border-t border-white/10 text-xs font-extrabold text-[#93C5FD]">
                  {checkingOutPlan === 'pass_3m' ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                      <span>Opening secure checkout...</span>
                    </span>
                  ) : (
                    <span>{extendLabel3m}</span>
                  )}
                  {checkingOutPlan === 'pass_3m' ? null : <ArrowRight size={14} />}
                </span>
              </m.button>

              {/* 1 Year Best Value */}
              <m.button
                type="button"
                disabled={Boolean(checkingOutPlan)}
                whileHover={checkingOutPlan ? undefined : { y: -2 }}
                whileTap={checkingOutPlan ? undefined : { scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onPointerEnter={warmCheckoutScript}
                onTouchStart={warmCheckoutScript}
                onClick={() => { void offerAction('pass_1y'); }}
                className="rv-pass-offer rounded-[20px] p-4 sm:p-5 text-left border-2 transition-all flex flex-col justify-between gap-4 active:scale-[0.98] disabled:opacity-75 disabled:cursor-wait"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(230,190,115,0.16) 0%, rgba(13,19,36,0.95) 65%, rgba(37,87,245,0.14) 100%)',
                  borderColor: '#E6BE73',
                  boxShadow: '0 18px 36px -16px rgba(230,190,115,0.34)',
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#FAEAAC]">
                      1 Year{pricing1y.discount > 0 ? <> · <s>₹{basePrice1y}</s></> : null}
                    </span>
                    {pricing1y.discount > 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-mono-num font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        Save ₹{pricing1y.discount}
                      </span>
                    ) : (
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[9.5px] font-mono-num font-black inline-flex items-center gap-1"
                        style={{
                          background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                          color: '#07090F',
                        }}
                      >
                        Best Value
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-3xl sm:text-4xl font-black text-[#FAEAAC]">₹{price1y}</span>
                    <span className="text-[var(--rk-type-xs)] font-semibold text-[#D7DFEE]">~₹{perMonth1y}/mo</span>
                  </div>
                </div>
                <span className="inline-flex items-center justify-between w-full pt-2.5 border-t border-[#E6BE73]/28 text-xs font-extrabold text-[#FAEAAC]">
                  {checkingOutPlan === 'pass_1y' ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                      <span>Opening secure checkout...</span>
                    </span>
                  ) : (
                    <span>{extendLabel1y}</span>
                  )}
                  {checkingOutPlan === 'pass_1y' ? null : <ArrowRight size={14} />}
                </span>
              </m.button>
            </div>

            {/* Inline Checkout Progress / Error Banner */}
            {checkingOutPlan ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl px-4 py-3 border border-[#E6BE73]/35 bg-white/[0.06] flex items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#FAEAAC]">
                  <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
                  <span>
                    {checkoutStage === 'opening_checkout'
                      ? 'Step 2: Opening Razorpay UPI...'
                      : 'Step 1: Creating secure order...'}
                  </span>
                </span>
                {showCancelEscape ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckingOutPlan(null);
                      setCheckoutStage(null);
                      setShowCancelEscape(false);
                    }}
                    className="text-[var(--rk-type-xs)] font-extrabold text-white/80 underline underline-offset-2 hover:text-white shrink-0"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            ) : checkoutError ? (
              <div
                role="alert"
                className="rounded-2xl px-4 py-3 border border-rose-400/40 bg-rose-500/15 flex items-center justify-between gap-3"
              >
                <span className="text-xs font-bold text-rose-100">{checkoutError}</span>
                <button
                  type="button"
                  onClick={() => { void offerAction(selectedPlan); }}
                  className="text-[var(--rk-type-xs)] font-extrabold text-white bg-rose-500/40 hover:bg-rose-500/60 px-3 py-1 rounded-full shrink-0"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {/* Inline Manual UPI Instructions */}
            {manualPlan ? (
              <div
                className="rounded-2xl p-4 space-y-3 border"
                aria-label="Manual UPI payment instructions"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderColor: 'rgba(230,190,115,0.42)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs sm:text-sm font-extrabold text-white">
                    Pay ₹{manualPrice} once via UPI
                  </h2>
                  <span className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[#FAEAAC]">
                    {appliedPromo?.code ? `CODE: ${appliedPromo.code}` : 'ZERO AUTOPAY'}
                  </span>
                </div>
                {appliedPromo?.code ? (
                  <p className="text-[var(--rk-type-xs)] text-emerald-300 font-semibold">
                    Mention code <strong className="font-mono-num text-white">{appliedPromo.code}</strong> in your UPI remark / activation message so your discount &amp; attribution are credited.
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-0 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono-num font-extrabold bg-black/50 text-[#FAEAAC] border border-white/15">
                    {settings.upiId}
                  </code>
                  <button
                    type="button"
                    onClick={() => { void copyUpi(); }}
                    className="min-h-[44px] rounded-full px-3.5 text-xs font-extrabold inline-flex items-center gap-1.5 bg-white/10 text-white border border-white/20 hover:bg-white/15"
                  >
                    <Copy size={12} /> {copiedUpi ? 'Copied' : 'Copy UPI'}
                  </button>
                </div>
                <a
                  className="min-h-[44px] rounded-full px-5 text-xs font-extrabold inline-flex items-center justify-center gap-2 w-full sm:w-auto"
                  style={{
                    background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                    color: '#07090F',
                  }}
                  href={`upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=RankVolt&am=${manualPrice}&cu=INR&tn=${encodeURIComponent(manualUpiNote)}`}
                >
                  Continue in UPI app <ArrowRight size={13} />
                </a>
              </div>
            ) : null}

            {/* Clean Single Trust Line + refund promise */}
            <div className="flex flex-col items-center gap-1.5 text-center">
              <p className="text-xs font-bold text-[#9FDCC4] flex items-center justify-center gap-1.5">
                <ShieldCheck size={14} className="shrink-0" />
                <span>One-Time Payment · Zero AutoPay · 7-Day Money-Back Guarantee</span>
              </p>
              {onOpenLegal && (
                <button
                  type="button"
                  onClick={() => { playTick(); onOpenLegal('refund'); }}
                  className="text-[var(--rk-type-xs)] font-bold text-[#93C5FD] underline underline-offset-4 hover:text-white"
                >
                  See the Refund Policy — full refund within 7 days, no questions asked
                </button>
              )}
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ============================================================
          CRISP 6-ICON FEATURE STRIP (Visual, Scannable, Zero Clutter)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" aria-label="Subscription benefits">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rk-surface p-3.5 rounded-[18px] flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-[12px] rk-pill-gold inline-flex items-center justify-center shrink-0">
                <Icon size={15} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xs font-extrabold text-[var(--rk-ink)] leading-snug">{item.title}</p>
                <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] leading-snug">{item.sub}</p>
              </div>
            </div>
          );
        })}
      </m.section>

      {/* ============================================================
          TIGHT FREE vs PRO COMPARISON
         ============================================================ */}
      <m.section
        variants={BENTO_ITEM}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        aria-label="Free and Pro comparison"
      >
        <article className="rk-surface p-4 rounded-[20px] space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold text-[var(--rk-ink)]">Free Starter</h2>
            <span className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[var(--rk-muted)]">₹0</span>
          </div>
          {FREE_ROWS.map((row) => (
            <p key={row} className="text-xs text-[var(--rk-muted)] flex items-center gap-2">
              <Check size={13} className="text-[var(--rk-success)] shrink-0" />
              <span>{row}</span>
            </p>
          ))}
          <p className="text-xs text-[var(--rk-muted)] flex items-center gap-2 opacity-70">
            <Lock size={12} className="shrink-0" />
            <span>Remaining paid content requires Pass</span>
          </p>
        </article>

        <article
          className="p-4 rounded-[20px] space-y-2 border-2"
          style={{
            background: 'linear-gradient(145deg, rgba(230,190,115,0.09) 0%, rgba(37,87,245,0.06) 100%)',
            borderColor: 'rgba(230,190,115,0.65)',
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
              <Crown size={14} className="text-[var(--rk-gold-ink)]" /> Officer Pass
            </h2>
            <span className="rk-pill-gold text-[var(--rk-type-xs)] font-mono-num font-extrabold px-2 py-0.5 rounded-full">
              ALL 5 EXAMS
            </span>
          </div>
          {PRO_ROWS.map((row) => (
            <p key={row} className="text-xs font-semibold text-[var(--rk-ink)] flex items-center gap-2">
              <Check size={13} className="text-[var(--rk-accent)] shrink-0" />
              <span>{row}</span>
            </p>
          ))}
        </article>
      </m.section>

      {/* Quick answers — common student questions, below the poster */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 sm:p-5 space-y-3" aria-label="Pass questions">
        <h2 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Quick answers about the Pass</h2>
        {[
          { q: 'When does my Pass activate?', a: 'As soon as your payment is confirmed — instantly for online payment, and after UTR verification for manual UPI, usually within a short time. All 5 exams unlock right away.' },
          { q: 'Will money be deducted every month (AutoPay)?', a: 'No, never. RankVolt Pass is a one-time payment — 3 Months or 1 Year, paid once. No auto-renew, no recurring charge.' },
          { q: 'What if I do not like it — will I get a refund?', a: 'Yes. Email us within 7 days of payment and get a full refund to your original UPI/bank account within 5–7 business days. Duplicate payments and non-activated Passes are also fully refunded.' },
        ].map((item) => (
          <div key={item.q} className="rk-surface-sunken rounded-[16px] p-3.5 space-y-1">
            <p className="text-sm font-extrabold text-[var(--rk-ink)]">{item.q}</p>
            <p className="text-sm leading-relaxed text-[var(--rk-muted)]">{item.a}</p>
          </div>
        ))}
        {onOpenLegal && (
          <button
            type="button"
            onClick={() => { playTick(); onOpenLegal('refund'); }}
            className="text-xs font-extrabold text-[var(--rk-accent)] underline underline-offset-4 hover:text-[var(--rk-ink)]"
          >
            Read the full Refund Policy →
          </button>
        )}
      </m.section>

      {/* ============================================================
          INCLUDED 5 EXAMS + SINGLE PRIMARY CTA
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-4 rounded-[20px] flex flex-wrap items-center gap-2" aria-label="Included exams">
        <span className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.14em] text-[var(--rk-muted)] mr-1">
          Included:
        </span>
        {EXAMS.map((exam) => (
          <span
            key={exam.id}
            className="px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-extrabold bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-[var(--rk-ink)]"
          >
            {exam.name}
          </span>
        ))}
      </m.section>

      <m.div variants={BENTO_ITEM}>
        <m.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={() => offerAction('pass_3m')}
          className="w-full min-h-[52px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 border shadow-lg"
          style={{
            background: 'linear-gradient(135deg, #0D1424 0%, #172546 60%, #0B1221 100%)',
            borderColor: 'rgba(230,190,115,0.52)',
            color: '#FAEAAC',
          }}
        >
          <Crown size={15} />
          <span>{hasPass ? 'Pass Active · Manage' : 'Unlock RankVolt Pass'}</span>
        </m.button>
      </m.div>
    </m.main>
  );
}
