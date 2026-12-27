/**
 * RankVolt — Post-payment Pass activation confirmation (Sapphire & Gold).
 *
 * Shown the moment `/api/razorpay/verify` succeeds: a crisp celebratory card
 * (not a fleeting toast) with the activation status, plan name, exact validity
 * date, days left, and a single "Start Studying" CTA that closes the paywall
 * and drops the student back into the unlocked experience.
 */
import { m, AnimatePresence } from 'framer-motion';
import { Crown, ShieldCheck, CalendarDays, ArrowRight, Sparkles, Check, X } from 'lucide-react';
import { passExpirySummary, passPlanDetails } from '../../core/passDisplay.js';
import { playTick } from '../../shared/sound.js';

export function PassActivatedModal({ activation, onStartStudying, onClose }) {
  const open = Boolean(activation);
  const plan = passPlanDetails(activation?.planId);
  const summary = passExpirySummary(activation?.endsAt);

  return (
    <AnimatePresence>
      {open ? (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/72 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rv-pass-activated-title"
          aria-describedby="rv-pass-activated-validity"
        >
          <m.div
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="rk-foil-slab relative w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 space-y-4 max-h-[92dvh] overflow-y-auto overscroll-contain"
            tabIndex={0}
            style={{
              backgroundColor: '#080C17',
              color: '#FAF8F4',
              borderColor: 'rgba(230,190,115,0.42)',
            }}
          >
            {/* Top champagne hairline + soft gold glow */}
            <span
              aria-hidden="true"
              className="absolute top-0 left-8 right-8 h-[1px] pointer-events-none"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(250,234,172,0.7), transparent)' }}
            />
            <span
              aria-hidden="true"
              className="absolute -top-24 -right-16 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(230,190,115,0.22) 0%, transparent 70%)' }}
            />

            {onClose ? (
              <button
                type="button"
                onClick={() => { playTick(); onClose(); }}
                aria-label="Close Pass activation"
                className="absolute right-4 top-4 z-20 w-11 h-11 rounded-full flex items-center justify-center bg-white/10 text-white border border-white/15 hover:bg-white/15"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}

            {/* Status */}
            <div className="relative flex items-center gap-3 pr-10">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
                style={{
                  background: 'linear-gradient(145deg, rgba(230,190,115,0.28), rgba(37,87,245,0.16))',
                  borderColor: 'rgba(230,190,115,0.52)',
                  color: '#FAEAAC',
                }}
              >
                <Crown size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="rk-micro font-mono-num uppercase text-[#A7F3D0] inline-flex items-center gap-1">
                  <Check size={11} aria-hidden="true" /> Payment verified
                </p>
                <h2
                  id="rv-pass-activated-title"
                  className="font-display text-xl font-extrabold text-white leading-tight"
                >
                  RankVolt Pass Activated
                </h2>
              </div>
            </div>

            {/* Plan + exact validity */}
            <div
              className="relative rounded-2xl p-4 space-y-3 border"
              style={{
                backgroundColor: 'rgba(16,185,129,0.10)',
                borderColor: 'rgba(52,211,153,0.34)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-white inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-[#6EE7B7]" aria-hidden="true" />
                  {plan.label}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase"
                  style={{ background: 'linear-gradient(135deg, #FFF0C2 0%, #E6BE73 100%)', color: '#07090F' }}
                >
                  PRO
                </span>
              </div>
              <div id="rv-pass-activated-validity" className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm font-extrabold text-[#A7F3D0] inline-flex items-center gap-1.5">
                  <CalendarDays size={14} aria-hidden="true" />
                  {summary.statusLabel}
                </span>
                <span className="text-xs font-bold text-[#C3CBE0]">
                  {summary.daysLeftLabel || 'Active now'}
                </span>
              </div>
              <p className="text-[var(--rk-type-xs)] font-semibold text-[#9BA5BA] leading-relaxed">
                All 5 exams unlocked — chapter-wise mocks, full mocks, PYQ vault, notes &amp; flashcards.
              </p>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => { playTick(); onStartStudying?.(); }}
              className="w-full min-h-[50px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-xl"
              style={{ background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)', color: '#07090F' }}
            >
              Start Studying <ArrowRight size={16} aria-hidden="true" />
            </button>

            <p className="text-[var(--rk-type-xs)] font-semibold text-center text-[#8E9BB5] inline-flex items-center justify-center gap-1.5 w-full">
              <Sparkles size={11} aria-hidden="true" /> One-time payment · Zero AutoPay · Extend anytime
            </p>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
