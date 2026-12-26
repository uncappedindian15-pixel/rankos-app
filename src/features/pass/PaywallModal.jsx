/**
 * RankVolt Pass — High-Converting Paywall Lock Modal (Sapphire & Gold / NOVA Obsidian).
 * Shown when PRO content is tapped without an active Pass. Preserves 1-click
 * "Taste this content first" preview, Zero-AutoPay badge, UPI / Razorpay CTA,
 * and deep link to the full RankVolt Pass subscription poster.
 */
import { useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Lock, ShieldCheck, X, Copy, Check, Eye, ArrowRight, Crown, Sparkles, Loader2 } from 'lucide-react';
import { playTick, playSuccess, playChime } from '../../shared/sound.js';
import { getBilingualText } from '../../shared/content.jsx';
import { loadRazorpayCheckout } from '../../data/razorpayClient.js';
import { passExpirySummary } from '../../core/passDisplay.js';

export function PaywallModal({
  testTitle,
  test,
  settings,
  onClose,
  onPayOnline,
  onViewPass,
  showToast,
  hasPass = false,
  passEndsAt = null,
}) {
  const [copied, setCopied] = useState(false);
  const [showTaste, setShowTaste] = useState(false);
  const [paying, setPaying] = useState(false);
  const mode = settings?.mode || 'manual_upi';
  const price3m = settings?.price3m || 99;
  const price1y = settings?.price1y || 249;
  const upiId = settings?.upiId || '';

  // Preload Razorpay checkout.js silently the moment the paywall opens
  useEffect(() => {
    if (!testTitle || mode !== 'razorpay') return;
    loadRazorpayCheckout().catch(() => {
      // silent preload — actual click will surface an error if still unreachable
    });
  }, [testTitle, mode]);

  useEffect(() => {
    if (!testTitle) setPaying(false);
  }, [testTitle]);

  // Paid students who somehow land on the paywall still see exactly how long
  // their access has left, instead of a misleading "unlock" promise.
  const passSummary = hasPass ? passExpirySummary(passEndsAt) : null;
  const contentType = String(test?.content_type || '').toLowerCase();
  const tasteLabel = contentType === 'note' ? 'CHAPTER NOTES PREVIEW'
    : contentType === 'deck' ? 'FLASHCARD TASTE'
      : test?.category === 'PYQ' ? 'PYQ PAPER PREVIEW'
        : test?.mock_type === 'full' ? 'FULL MOCK PREVIEW' : 'CHAPTER-WISE MOCK PREVIEW';
  const tasteText = contentType === 'note'
    ? (getBilingualText(test?.sections?.[0]?.core_concept) || 'Preview the first concise concept, then unlock all 94+ chapter formula notes with RankVolt Pass.')
    : contentType === 'deck'
      ? (test?.cards?.[0]?.front?.en || test?.cards?.[0]?.front || 'Preview a starter flashcard, then unlock every spaced-repetition deck with RankVolt Pass.')
      : (test?.questions?.[0]?.question?.en || test?.questions?.[0]?.question || 'Free starter includes Set 1 of Chapters 1–5, 1 Full Mock, 1 PYQ Paper, first 5 chapter notes, and starter flashcards.');

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      playSuccess();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast?.('Copy failed — long-press the UPI ID to copy.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {testTitle ? (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="RankVolt Pass required"
        >
          <button type="button" aria-label="Close paywall" onClick={() => { playTick(); onClose?.(); }} className="absolute inset-0 w-full h-full cursor-default" />
          <m.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="rv-paywall-sheet relative rk-foil-slab w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
            style={{ backgroundColor: '#080C17', color: '#FAF8F4' }}
          >
            {/* Header Row */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border"
                  style={{
                    background: 'linear-gradient(145deg, rgba(230,190,115,0.22), rgba(37,87,245,0.18))',
                    borderColor: 'rgba(230,190,115,0.48)',
                    color: '#FAEAAC',
                  }}
                >
                  <Crown size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-1 text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.18em] text-[#FAEAAC]">
                    <Lock size={10} /> RANKVOLT OFFICER PASS
                  </span>
                  <h2 className="font-display text-lg font-extrabold text-white leading-tight">
                    Unlock Full Officer Access
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { playTick(); onClose?.(); }}
                aria-label="Close"
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-white/10 text-white hover:bg-white/15 border border-white/15"
              >
                <X size={17} />
              </button>
            </div>

            <p className="text-xs text-[#C3CBE0] leading-relaxed break-words">
              “<strong className="text-white">{testTitle}</strong>” is part of <strong className="text-[#FAEAAC]">RankVolt Pass</strong>. One pass unlocks all 5 exams — AAI JE ATC · AFCAT · ICG AC · CDS · NDA.
            </p>

            {/* Active Pass banner — days left AND exact expiry date */}
            {passSummary ? (
              <div
                role="status"
                className="rounded-2xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'rgba(16,185,129,0.14)',
                  borderColor: 'rgba(52,211,153,0.38)',
                  color: '#A7F3D0',
                }}
              >
                <span className="text-[11.5px] font-extrabold inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} aria-hidden="true" />
                  {passSummary.bannerLabel}
                </span>
                <span className="text-[9.5px] font-mono-num font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
                  Buying again extends it
                </span>
              </div>
            ) : null}

            {/* 1-Tap Content Taste Preview */}
            <button
              type="button"
              onClick={() => { playTick(); setShowTaste((shown) => !shown); }}
              className="w-full min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2 bg-white/10 text-white border border-white/15 hover:bg-white/15 transition-colors"
            >
              <Eye size={15} /> {showTaste ? 'Hide free preview' : 'Taste this content first'}
            </button>
            {showTaste ? (
              <div
                className="rounded-2xl p-4 space-y-2 border"
                aria-label="Free content preview"
                style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(230,190,115,0.32)' }}
              >
                <p className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#FAEAAC]">{tasteLabel}</p>
                <p className="text-xs font-bold text-white leading-relaxed">{tasteText}</p>
                {test?.questions?.[0]?.options?.en?.[0] || test?.questions?.[0]?.options?.[0] ? (
                  <p className="text-[var(--rk-type-xs)] text-[#B8C2D8]">
                    Sample option: {test.questions[0].options.en?.[0] || test.questions[0].options[0]}
                  </p>
                ) : null}
                {contentType === 'deck' && test?.cards?.[0]?.back ? (
                  <p className="text-[var(--rk-type-xs)] text-[#B8C2D8]">
                    Answer: {test.cards[0].back.en || test.cards[0].back}
                  </p>
                ) : null}
                <p className="text-[var(--rk-type-xs)] text-[#8E9BB5]">
                  Free starter covers Chapters 1–5 Set 1, 1 Full Mock, 1 PYQ Paper, first 5 chapter notes &amp; starter decks.
                </p>
              </div>
            ) : null}

            {/* Founding Plan Strip */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl p-3.5 text-center space-y-0.5 bg-white/[0.05] border border-white/15">
                <p className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[#93C5FD]">90 DAYS</p>
                <p className="font-mono-num text-2xl font-black text-white">₹{price3m}</p>
                <p className="text-[var(--rk-type-xs)] font-bold text-[#C3CBE0]">3 Months · All Exams</p>
              </div>
              <div
                className="rounded-2xl p-3.5 text-center space-y-0.5 border-2"
                style={{
                  background: 'linear-gradient(145deg, rgba(230,190,115,0.18), rgba(37,87,245,0.14))',
                  borderColor: '#E6BE73',
                }}
              >
                <p className="text-[var(--rk-type-xs)] font-mono-num font-extrabold text-[#FAEAAC] inline-flex items-center gap-1">
                  <Sparkles size={10} /> BEST VALUE
                </p>
                <p className="font-mono-num text-2xl font-black text-[#FAEAAC]">₹{price1y}</p>
                <p className="text-[var(--rk-type-xs)] font-bold text-white">1 Year · ~₹{Math.round(price1y / 12)}/mo</p>
              </div>
            </div>

            <p
              className="rounded-full px-4 py-2 text-center text-[var(--rk-type-xs)] font-extrabold flex items-center justify-center gap-1.5 border"
              style={{
                backgroundColor: 'rgba(16,185,129,0.14)',
                borderColor: 'rgba(52,211,153,0.36)',
                color: '#A7F3D0',
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" /> One-Time Payment · Zero AutoPay
            </p>

            {/* Primary CTA to Pass Subscription Poster */}
            <button
              type="button"
              onClick={() => { playChime(); onViewPass?.(); }}
              className="w-full min-h-[48px] rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xl"
              style={{
                background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                color: '#07090F',
              }}
            >
              See RankVolt Pass to {hasPass ? 'extend' : 'unlock'} <ArrowRight size={15} />
            </button>

            {mode === 'razorpay' ? (
              <button
                type="button"
                disabled={paying}
                onClick={async () => {
                  if (paying) return;
                  playTick();
                  setPaying(true);
                  try {
                    await onPayOnline?.('pass_3m');
                  } finally {
                    setPaying(false);
                  }
                }}
                className="w-full min-h-[46px] rounded-full text-xs font-extrabold bg-[#2557F5] text-white hover:bg-[#1B42C4] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-65"
              >
                {paying ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : null}
                <span>{paying ? 'Opening secure checkout...' : `Unlock with ₹${price3m} Pass`}</span>
              </button>
            ) : upiId ? (
              <div className="space-y-2">
                <div className="rounded-full flex items-center gap-2 pl-4 pr-1.5 py-1.5 min-h-[50px] bg-white/[0.06] border border-white/15">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[var(--rk-type-xs)] font-extrabold uppercase tracking-[0.14em] text-[#9BA5BA]">Pay via UPI</span>
                    <span className="block text-sm font-mono-num font-extrabold truncate text-[#FAEAAC]">{upiId}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => { void copyUpi(); }}
                    aria-label="Copy UPI ID"
                    className="min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 bg-[#2557F5] text-white"
                  >
                    {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[var(--rk-type-xs)] font-semibold text-center text-[#9BA5BA]">
                  After payment, share your UTR number — your Pass activates quickly.
                </p>
              </div>
            ) : null}

            <p className="text-[var(--rk-type-xs)] font-semibold text-center text-[#8E9BB5]">
              Free forever: First 5 chapters ke Set 1 chapter-wise mocks (20 Qs), 1 Full Mock, 1 PYQ Paper, 5 Chapter Notes &amp; Starter Flashcards.
            </p>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
