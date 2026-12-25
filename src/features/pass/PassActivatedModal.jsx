/**
 * RankVolt Pass — Post-Payment Celebratory Confirmation Modal.
 * Shown immediately after /api/razorpay/verify succeeds so paid users get
 * unmistakable confirmation of their activated plan, exact expiry date, and
 * remaining days before jumping back into studying.
 */
import { useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Crown, Sparkles, ArrowRight } from 'lucide-react';
import { formatPassExpiry } from '../../core/pass.js';
import { playSuccess, playTick } from '../../shared/sound.js';

function daysRemainingFrom(iso) {
  if (!iso) return 0;
  const endMs = new Date(iso).getTime();
  if (!Number.isFinite(endMs)) return 0;
  return Math.max(0, Math.ceil((endMs - Date.now()) / 86_400_000));
}

export function PassActivatedModal({ pass, onClose }) {
  const isOpen = Boolean(pass);
  const planId = pass?.planId || pass?.plan || 'pass_3m';
  const planName = planId === 'pass_1y'
    ? '1-Year RankVolt Pass (365 Days)'
    : '3-Month RankVolt Pass (90 Days)';
  const validTill = formatPassExpiry(pass?.proExpiresAt);
  const daysLeft = daysRemainingFrom(pass?.proExpiresAt);
  const referenceId = pass?.paymentId || pass?.orderId || '';

  useEffect(() => {
    if (!isOpen) return undefined;
    playSuccess();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="RankVolt Pass Activated"
        >
          <button
            type="button"
            aria-label="Close confirmation"
            onClick={() => { playTick(); onClose?.(); }}
            className="absolute inset-0 w-full h-full cursor-default"
          />
          <m.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative rk-foil-slab w-full max-w-sm rounded-[28px] p-6 sm:p-7 text-center space-y-5 border"
            style={{
              background:
                'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(230,190,115,0.22) 0%, transparent 60%), linear-gradient(160deg, #0B1221 0%, #0F1A34 55%, #070A12 100%)',
              borderColor: 'rgba(230,190,115,0.48)',
              color: '#FAF8F4',
            }}
          >
            {/* Celebratory Crest */}
            <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
              <span
                className="w-16 h-16 rounded-full flex items-center justify-center border-2 shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(230,190,115,0.26), rgba(16,185,129,0.2))',
                  borderColor: '#E6BE73',
                  color: '#FAEAAC',
                }}
              >
                <Crown size={30} aria-hidden="true" />
              </span>
              <span
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center border-2 border-[#0B1221]"
                style={{ backgroundColor: '#10B981', color: '#FFFFFF' }}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
              </span>
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-num font-extrabold uppercase tracking-[0.2em] text-[#FAEAAC]">
                <Sparkles size={11} aria-hidden="true" /> PAYMENT VERIFIED
              </span>
              <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                RankVolt Pass Unlocked
              </h2>
              <p className="text-xs font-semibold text-[#C3CBE0]">
                {planName}
              </p>
            </div>

            {/* Validity Pill */}
            <div
              className="rounded-2xl px-4 py-3.5 border space-y-1"
              style={{
                backgroundColor: 'rgba(16,185,129,0.12)',
                borderColor: 'rgba(52,211,153,0.38)',
              }}
            >
              <p className="text-sm font-extrabold text-[#A7F3D0]">
                {validTill ? `Valid till ${validTill}` : 'Active immediately'}
              </p>
              {daysLeft > 0 ? (
                <p className="text-xs font-mono-num font-bold text-white/90">
                  {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left · All 5 exams unlocked
                </p>
              ) : (
                <p className="text-xs font-semibold text-white/85">
                  All 5 exams, mocks, PYQs &amp; notes unlocked
                </p>
              )}
              {referenceId ? (
                <p className="text-[10.5px] font-mono-num text-[#9FB2D3] pt-1 break-all">
                  Ref: {referenceId}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => { playTick(); onClose?.(); }}
              className="w-full min-h-[48px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-xl transition-transform active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)',
                color: '#07090F',
              }}
            >
              <span>Start Practicing</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
