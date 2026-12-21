/**
 * RankVolt Pass — paywall lock modal (Phase 4).
 * Shown when PRO content is tapped without an active Pass (manual_upi /
 * razorpay modes). Founding pricing, Zero-AutoPay trust badge, mode-aware CTA.
 * In free_beta mode the gate never fires, so students never see this.
 */
import { useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Lock, ShieldCheck, X, Copy, Check, Eye, ArrowRight } from 'lucide-react';
import { playTick, playSuccess } from '../../shared/sound.js';

export function PaywallModal({ testTitle, test, settings, onClose, onPayOnline, onViewPass, showToast }) {
  const [copied, setCopied] = useState(false);
  const [showTaste, setShowTaste] = useState(false);
  const mode = settings?.mode || 'manual_upi';
  const price3m = settings?.price3m || 99;
  const price1y = settings?.price1y || 249;
  const upiId = settings?.upiId || '';
  const contentType = String(test?.content_type || '').toLowerCase();
  const tasteLabel = contentType === 'note' ? 'CHAPTER NOTES PREVIEW'
    : contentType === 'deck' ? 'FLASHCARD TASTE'
      : test?.category === 'PYQ' ? 'PYQ PAPER PREVIEW'
        : test?.mock_type === 'full' ? 'FULL MOCK PREVIEW' : '20-QUESTION BLOCK PREVIEW';
  const tasteText = contentType === 'note'
    ? (test?.sections?.[0]?.core_concept || 'Preview the first concise concept, then unlock the full chapter note.')
    : contentType === 'deck'
      ? (test?.cards?.[0]?.front?.en || test?.cards?.[0]?.front || 'Preview a starter flashcard, then unlock every deck in the Pass.')
      : (test?.questions?.[0]?.question?.en || test?.questions?.[0]?.question || 'Start with the free starter: Set 1 (20 questions), one full mock, a starter PYQ paper, and the first five chapters of notes.');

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
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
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
            className="rv-paywall-sheet relative rk-raised w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="rk-inset w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-accent)' }}>
                <Lock size={20} aria-hidden="true" />
              </span>
              <button type="button" onClick={() => { playTick(); onClose?.(); }} aria-label="Close" className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center shrink-0">
                <X size={17} />
              </button>
            </div>

            <div>
              <h2 className="font-display text-xl font-extrabold break-words" style={{ color: 'var(--rk-ink)' }}>This is PRO content</h2>
              <p className="text-xs font-bold mt-1 break-words" style={{ color: 'var(--rk-muted)' }}>
                “{testTitle}” needs RankVolt Pass. One pass unlocks all 5 exams — AAI JE · AFCAT · ICG · CDS · NDA.
              </p>
            </div>

            <button type="button" onClick={() => setShowTaste((shown) => !shown)} className="rk-btn-secondary w-full min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-2"><Eye size={15} /> {showTaste ? 'Hide free preview' : 'Taste this content first'}</button>
            {showTaste ? (
              <div className="rk-inset rounded-2xl p-4 space-y-2" aria-label="Free content preview">
                <p className="text-[10px] font-extrabold uppercase tracking-[.14em]" style={{ color: 'var(--rk-accent)' }}>{tasteLabel}</p>
                <p className="text-xs font-bold" style={{ color: 'var(--rk-ink)' }}>{tasteText}</p>
                {test?.questions?.[0]?.options?.en?.[0] || test?.questions?.[0]?.options?.[0] ? <p className="text-[11px]" style={{ color: 'var(--rk-muted)' }}>Sample option: {test.questions[0].options.en?.[0] || test.questions[0].options[0]}</p> : null}
                {contentType === 'deck' && test?.cards?.[0]?.back ? <p className="text-[11px]" style={{ color: 'var(--rk-muted)' }}>Answer: {test.cards[0].back.en || test.cards[0].back}</p> : null}
                <p className="text-[10px]" style={{ color: 'var(--rk-muted)' }}>Starter access is defined per content type. The full item stays locked until you have Pass access.</p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rk-inset rounded-[var(--rk-r-md)] p-3.5 text-center space-y-0.5">
                <p className="font-mono-num text-xl font-extrabold" style={{ color: 'var(--rk-ink)' }}>₹{price3m}</p>
                <p className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>3 Months</p>
              </div>
              <div className="rk-raised rounded-[var(--rk-r-md)] p-3.5 text-center space-y-0.5" style={{ outline: '2px solid var(--rk-accent)' }}>
                <p className="font-mono-num text-xl font-extrabold" style={{ color: 'var(--rk-ink)' }}>₹{price1y}</p>
                <p className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>1 Year · best value</p>
              </div>
            </div>

            <p className="pill-mint rounded-full px-4 py-2.5 text-center text-xs font-extrabold flex items-center justify-center gap-1.5">
              <ShieldCheck size={15} aria-hidden="true" /> One-Time Payment · Zero AutoPay
            </p>
            <button type="button" onClick={onViewPass} className="w-full min-h-[42px] text-xs font-extrabold inline-flex items-center justify-center gap-1">See RankVolt Pass to unlock <ArrowRight size={14} /></button>

            {mode === 'razorpay' ? (
              <button
                type="button"
                onClick={() => { playTick(); onPayOnline?.('pass_3m'); }}
                className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[52px] rounded-full text-sm font-extrabold"
              >
                Pay online securely
              </button>
            ) : upiId ? (
              <div className="space-y-2">
                <div className="rk-inset rounded-full flex items-center gap-2 pl-4 pr-1.5 py-1.5 min-h-[52px]">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[9px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Pay via UPI</span>
                    <span className="block text-sm font-extrabold truncate" style={{ color: 'var(--rk-ink)' }}>{upiId}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => { void copyUpi(); }}
                    aria-label="Copy UPI ID"
                    className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                  >
                    {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] font-bold text-center" style={{ color: 'var(--rk-muted)' }}>
                  After payment, share your UTR number — your Pass activates within minutes.
                </p>
              </div>
            ) : (
              <p className="rk-inset rounded-[var(--rk-r-md)] p-3.5 text-center text-xs font-bold" style={{ color: 'var(--rk-muted)' }}>
                Payments open shortly at founding prices — ₹{price3m} / 3 months · ₹{price1y} / 1 year.
              </p>
            )}

            <p className="text-[10px] font-bold text-center" style={{ color: 'var(--rk-muted)' }}>
              Free forever: Block 1 of every chapter · new aspirants included.
            </p>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
