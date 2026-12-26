/**
 * RankVolt — app-wide config (Phase 1; Pass config wired fully in Phase 4).
 * Prices/mode live here so the owner can edit founding-offer values in one
 * place (redeploy). A DB-backed override is a Phase-4 stretch goal.
 */

export const PASS_CONFIG = {
  brand: 'RankVolt Pass',
  coversAllExams: true, // one pass unlocks all 5 exams
  prices: {
    pass_3m: 99, // ₹99 / 3 months (founding offer)
    pass_1y: 249, // ₹249 / 1 year (founding offer)
  },
  // 'manual_upi' (explicit FREE content + active Pass gates the rest)
  // 'free_beta' is retained only as a settings compatibility value; it does
  // not bypass entitlement. 'razorpay' uses one-time checkout; NO AutoPay.
  mode: 'manual_upi',
  upiId: '', // set when manual_upi mode goes live
  razorpayKeyId: '', // VITE_RAZORPAY_KEY_ID mirrors this for checkout.js
};

export const APP_BRAND = {
  name: 'RankVolt',
  tagline: 'Defence & Aviation Officer Exams',
  examsLine: 'AAI JE ATC · AFCAT · ICG AC · UPSC CDS · UPSC NDA',
};
