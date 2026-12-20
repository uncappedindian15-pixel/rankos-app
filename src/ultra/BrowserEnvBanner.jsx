import React from 'react';
import { ExternalLink, MoreVertical, ShieldAlert, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ULTRA_SPRINGS } from './motion';

export function BrowserEnvBanner({ env, isDark, onDismiss }) {
  if (!env?.isInAppBrowser) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -14 }}
        className="fixed inset-x-2 top-2 z-[70] mx-auto max-w-2xl"
      >
        <div
          className="rounded-[16px] border px-3 py-2.5 shadow-2xl backdrop-blur-xl flex items-center gap-2.5"
          style={{
            backgroundColor: isDark ? 'rgba(10, 13, 22, 0.94)' : 'rgba(255, 252, 246, 0.96)',
            borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(37,87,245,0.22)',
            color: isDark ? '#F8F5EE' : '#0B1221'
          }}
        >
          <span className="w-8 h-8 rounded-[10px] shrink-0 flex items-center justify-center bg-[var(--rk-gold-soft)] text-[var(--rk-gold-ink)]">
            <ShieldAlert size={15} />
          </span>
          <p className="text-[11px] sm:text-xs font-semibold leading-snug flex-1 min-w-0">
            For 1-Tap Google Login &amp; App Install, tap <MoreVertical size={13} className="inline-block align-[-2px] mx-0.5" /> and select <strong>Open in Chrome</strong>.
          </p>
          {env.chromeIntentUrl && env.isAndroid && (
            <motion.a
              whileTap={{ scale: 0.94 }}
              transition={ULTRA_SPRINGS.tap}
              href={env.chromeIntentUrl}
              className="rk-btn-primary h-8 px-2.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <ExternalLink size={12} />
              <span className="hidden sm:inline">Open Chrome</span>
            </motion.a>
          )}
          {onDismiss && (
            <button type="button" onClick={onDismiss} aria-label="Dismiss browser guidance" className="w-7 h-7 rounded-full rk-btn-secondary flex items-center justify-center shrink-0">
              <X size={13} />
            </button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
