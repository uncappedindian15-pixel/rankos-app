import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Cloud, ShieldCheck, X } from 'lucide-react';
import { ULTRA_SPRINGS } from './motion';

const REASON_COPY = {
  signin: {
    eyebrow: 'Guest mode is ready',
    title: 'Save Your Progress Across Devices',
    body: 'Connect Google to keep your attempts, XP, streak, bookmarks, and Mistake Vault synced whenever you return.'
  },
  submit: {
    eyebrow: 'Your attempt is safe locally',
    title: 'Save Your Score & Unlock Full Analysis',
    body: 'Connect Google to save this score, unlock detailed solutions, and keep your Mistake Vault across devices.'
  },
  mistakes: {
    eyebrow: 'Mistake Vault sync',
    title: 'Keep Your Mistakes With You',
    body: 'Connect Google to sync your Mistake Vault, mastery streak, and revision progress across devices.'
  },
  leaderboard: {
    eyebrow: 'Weekly rank submission',
    title: 'Submit Your Rank to the League',
    body: 'Connect Google to submit scores to the weekly leaderboard without losing your local progress.'
  },
  backup: {
    eyebrow: 'Profile backup',
    title: 'Back Up Your RANKOS Journey',
    body: 'Connect Google to protect your attempts, XP, streak, bookmarks, and personal data export.'
  }
};

export function GuestAuthSheet({
  open,
  reason = 'submit',
  isDark,
  signingIn = false,
  isInAppBrowser = false,
  chromeIntentUrl = null,
  onGoogleSignIn,
  onClose,
  GoogleGIconComponent
}) {
  const copy = REASON_COPY[reason] || REASON_COPY.submit;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-md flex items-end justify-center p-0 sm:p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(event) => event.stopPropagation()}
            className="rk-glass-modal w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-[14px] rk-pill-gold flex items-center justify-center shrink-0">
                  <Cloud size={20} />
                </span>
                <div className="min-w-0">
                  <p className="rk-kicker text-[var(--rk-gold-ink)]">{copy.eyebrow}</p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1 leading-tight">{copy.title}</h2>
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label="Keep using guest mode" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center shrink-0">
                <X size={15} />
              </button>
            </div>

            <p className="rk-body text-[var(--rk-muted)]">{copy.body}</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { icon: ShieldCheck, label: 'One-tap secure sign-in' },
                { icon: CheckCircle2, label: 'No answer loss' },
                { icon: Cloud, label: 'Cloud sync when ready' }
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="rk-surface-sunken rounded-[14px] px-3 py-2.5 flex items-center gap-2 sm:block sm:text-center">
                  <Icon size={15} className="text-[var(--rk-success-ink)] shrink-0 sm:mx-auto sm:mb-1" />
                  <span className="text-[11px] font-bold text-[var(--rk-muted)]">{label}</span>
                </div>
              ))}
            </div>

            {isInAppBrowser ? (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[var(--rk-muted)]">Open RANKOS in Chrome first for Google&apos;s secure sign-in window.</p>
                {chromeIntentUrl ? (
                  <a href={chromeIntentUrl} className="rk-btn-primary min-h-[50px] rounded-full px-5 text-sm font-extrabold flex items-center justify-center gap-2">
                    <span>Open in Chrome</span>
                    <ArrowRight size={16} />
                  </a>
                ) : null}
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={ULTRA_SPRINGS.tap}
                disabled={signingIn}
                onClick={onGoogleSignIn}
                className={`w-full min-h-[52px] rounded-full px-5 text-sm font-extrabold flex items-center justify-center gap-2.5 disabled:opacity-60 ${isDark ? 'rk-btn-eclipse' : 'rk-btn-primary'}`}
              >
                {GoogleGIconComponent && <GoogleGIconComponent size={18} />}
                <span>{signingIn ? 'Connecting securely...' : 'Continue with Google'}</span>
                <ArrowRight size={16} />
              </motion.button>
            )}

            <button type="button" onClick={onClose} className="w-full min-h-[42px] text-xs font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] transition-colors">
              Keep practicing locally for now
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
