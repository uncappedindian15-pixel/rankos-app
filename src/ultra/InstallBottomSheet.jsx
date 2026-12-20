import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, MoreVertical, Share, Smartphone, Wifi, X } from 'lucide-react';
import { ULTRA_SPRINGS } from './motion';

export function InstallBottomSheet({ open, isDark, isIos = false, hasPrompt = false, onInstall, onDismiss }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-end justify-center p-0 sm:p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onDismiss}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(event) => event.stopPropagation()}
            className="rk-glass-modal w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-[14px] rk-pill-gold flex items-center justify-center shrink-0">
                  <Download size={20} />
                </span>
                <div>
                  <p className="rk-kicker text-[var(--rk-gold-ink)]">RANKOS · READY WHEN YOU ARE</p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)] mt-1">Install your CBT command center</h2>
                </div>
              </div>
              <button type="button" onClick={onDismiss} aria-label="Maybe later" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center shrink-0">
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { icon: Smartphone, label: 'Only 2 MB size' },
                { icon: Wifi, label: 'Offline CBT & Mistake Vault' },
                { icon: Download, label: 'No Play Store needed' }
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="rk-surface-sunken rounded-[14px] px-3 py-3 text-center">
                  <Icon size={17} className="mx-auto mb-1.5 text-[var(--rk-action-ink)]" />
                  <p className="text-[11px] font-extrabold text-[var(--rk-ink)] leading-snug">{label}</p>
                </div>
              ))}
            </div>

            {isIos ? (
              <div className="rk-surface p-4 space-y-3">
                <p className="text-sm font-extrabold text-[var(--rk-ink)]">Add RANKOS to your Home Screen</p>
                <ol className="text-xs text-[var(--rk-muted)] space-y-2.5 leading-relaxed">
                  <li className="flex gap-2.5"><span className="w-5 h-5 rounded-full rk-pill-gold flex items-center justify-center font-mono-num font-extrabold shrink-0">1</span><span>Tap <Share size={13} className="inline-block align-[-2px] mx-0.5" /> <strong>Share</strong> in Safari.</span></li>
                  <li className="flex gap-2.5"><span className="w-5 h-5 rounded-full rk-pill-gold flex items-center justify-center font-mono-num font-extrabold shrink-0">2</span><span>Choose <strong>Add to Home Screen</strong>, then tap Add.</span></li>
                </ol>
                <button type="button" onClick={onDismiss} className="rk-btn-primary w-full min-h-[46px] rounded-full text-sm font-extrabold">Got it</button>
              </div>
            ) : hasPrompt ? (
              <div className="space-y-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={ULTRA_SPRINGS.tap}
                  onClick={onInstall}
                  className="rk-btn-primary w-full min-h-[50px] rounded-full text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <Check size={17} strokeWidth={3} />
                  <span>Install · 2MB</span>
                </motion.button>
                <p className="text-center text-[10px] text-[var(--rk-muted)] flex items-center justify-center gap-1">
                  <MoreVertical size={12} /> You can remove it anytime from your browser or device.
                </p>
              </div>
            ) : (
              <div className="rk-surface p-4 space-y-2.5">
                <p className="text-sm font-extrabold text-[var(--rk-ink)]">Finish from your browser menu</p>
                <p className="text-xs text-[var(--rk-muted)] leading-relaxed">
                  Tap <MoreVertical size={13} className="inline-block align-[-2px] mx-0.5" />, then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
            )}

            {!isIos && <button type="button" onClick={onDismiss} className="w-full min-h-[40px] text-xs font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)]">Maybe later</button>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
