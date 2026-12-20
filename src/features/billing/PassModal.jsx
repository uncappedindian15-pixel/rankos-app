import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Crown, Lock, ShieldCheck, X, Zap } from 'lucide-react';
import { createRazorpayOrder, loadRazorpayCheckout } from '../../services/apiClient';

const PLANS = [
  {
    id: 'free',
    price: '₹0',
    period: 'always',
    title: 'Free',
    description: 'Start building your daily study rhythm.',
    features: ['Seeded practice access', 'Local progress and streaks', 'Basic revision tools'],
    free: true
  },
  {
    id: 'sprint_3m',
    price: '₹199',
    period: '3 months',
    title: 'Exam Sprint',
    description: 'One focused runway for a target exam.',
    features: ['Timed mocks and live papers', 'Verified scorecards', 'Mistake Vault sync']
  },
  {
    id: 'annual_12m',
    price: '₹449',
    period: '12 months',
    title: 'Annual Pass',
    description: 'The best value for a full preparation cycle.',
    features: ['Everything in Exam Sprint', 'All supported exam catalogs', 'Priority R2 delivery and offline packs'],
    featured: true
  }
];

export function PassModal({ open, onClose, appState, isDark, showToast, onRequireSignIn }) {
  const [busyPlan, setBusyPlan] = useState(null);
  const [creatorCode, setCreatorCode] = useState('');
  const razorpayKeyId = String(import.meta.env.VITE_RAZORPAY_KEY_ID || '').trim();
  const configured = Boolean(razorpayKeyId);

  const beginCheckout = async (plan) => {
    if (plan.free) {
      showToast?.('The Free plan is already active on this account.', 'info');
      return;
    }
    if (!configured) {
      showToast?.('Razorpay checkout is coming soon.', 'info');
      return;
    }
    if (appState?.user?.isGuest || appState?.user?.provider === 'guest_local') {
      onRequireSignIn?.({ action: 'signin' });
      showToast?.('Sign in to activate a RANKOS Pass.', 'info');
      return;
    }
    setBusyPlan(plan.id);
    try {
      const order = await createRazorpayOrder(plan.id, creatorCode);
      const Razorpay = await loadRazorpayCheckout();
      if (!Razorpay) throw new Error('Razorpay Checkout is unavailable in this browser.');
      const checkout = new Razorpay({
        key: order.keyId || razorpayKeyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'RANKOS',
        description: order.planName || plan.title,
        order_id: order.orderId,
        prefill: {
          name: appState?.user?.displayName || appState?.user?.firstName || '',
          email: appState?.user?.email || ''
        },
        notes: { plan: plan.id },
        theme: { color: isDark ? '#E6BE73' : '#2557F5' },
        modal: { ondismiss: () => setBusyPlan(null) },
        handler: () => {
          setBusyPlan(null);
          showToast?.('Payment received. Your pass will unlock after secure verification.', 'success');
        }
      });
      checkout.open();
    } catch (error) {
      setBusyPlan(null);
      showToast?.(error?.message || 'Could not open secure checkout.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] p-5 sm:p-7"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rankos-pass-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[var(--rk-gold)]">
                  <Crown size={17} />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em]">RANKOS Pass</span>
                </div>
                <h2 id="rankos-pass-title" className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--rk-ink)] mt-1">Unlock your exam runway</h2>
                <p className="text-sm text-[var(--rk-muted)] mt-1 max-w-xl">Secure one-time UPI checkout. Entitlements are granted only after the server verifies the Razorpay webhook.</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close pass pricing" className="rk-btn-secondary w-9 h-9 rounded-full flex items-center justify-center shrink-0"><X size={16} /></button>
            </div>

            {!configured && (
              <div className="mt-5 rounded-2xl border border-[var(--rk-gold-border)] bg-[var(--rk-gold-soft)] px-4 py-3 flex items-center gap-2 text-sm font-bold text-[var(--rk-ink)]">
                <Lock size={15} className="text-[var(--rk-gold)] shrink-0" />
                <span>Payments are being wired for Phase 3.</span>
                <span className="ml-auto rounded-full px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide rk-pill-gold">Coming Soon</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              {PLANS.map((plan) => (
                <div key={plan.id} className={`relative rounded-[22px] border p-5 ${plan.featured ? 'border-[var(--rk-gold)] shadow-[var(--rk-elev-1)]' : 'border-[var(--rk-border)]'}`}>
                  {plan.featured && <span className="absolute -top-3 left-5 rk-pill-gold rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide">Best value</span>}
                  <div className="flex items-center gap-2 text-[var(--rk-terracotta)]"><Zap size={16} /><span className="text-xs font-extrabold uppercase tracking-wider">{plan.title}</span></div>
                  <div className="flex items-baseline gap-2 mt-3"><span className="font-display text-4xl font-extrabold text-[var(--rk-ink)]">{plan.price}</span><span className="text-xs font-bold text-[var(--rk-muted)]">/ {plan.period}</span></div>
                  <p className="text-xs text-[var(--rk-muted)] mt-2 min-h-[32px]">{plan.description}</p>
                  <ul className="space-y-2 mt-4 text-xs font-semibold text-[var(--rk-ink)]">
                    {plan.features.map((feature) => <li key={feature} className="flex items-start gap-2"><Check size={14} className="text-[var(--rk-success)] shrink-0 mt-0.5" />{feature}</li>)}
                  </ul>
                  <button type="button" disabled={plan.free || !configured || busyPlan !== null} onClick={() => beginCheckout(plan)} className="rk-btn-primary w-full min-h-[44px] rounded-full mt-5 text-sm font-extrabold disabled:opacity-45 disabled:cursor-not-allowed">
                    {plan.free ? 'Current plan' : busyPlan === plan.id ? 'Opening secure checkout…' : configured ? `Unlock for ${plan.price}` : 'Coming Soon'}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold text-[var(--rk-muted)]">Creator code <span className="font-normal">(optional)</span>
                <input value={creatorCode} onChange={(event) => setCreatorCode(event.target.value.toUpperCase().slice(0, 32))} placeholder="CREATOR-CODE" className="rk-input w-full mt-1.5 rounded-xl px-3 py-2.5 text-sm font-mono" disabled={!configured} />
              </label>
              <div className="rounded-xl bg-[var(--rk-surface-2)] p-3 text-xs text-[var(--rk-muted)] flex items-start gap-2"><ShieldCheck size={15} className="text-[var(--rk-success)] shrink-0 mt-0.5" /><span>Payment confirmation and expiry are server-controlled. Never share a UPI PIN or secret key.</span></div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PassModal;
