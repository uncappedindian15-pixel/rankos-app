/**
 * RankVolt Dual Growth System — pure business rules & helpers (node-tested).
 * Zero browser/DOM globals required.
 */

export const FREE_REFERRAL_DAYS_CAP = 60;
export const REFERRAL_MILESTONE_TARGET = 5;
export const PARTNER_MIN_PAYOUT_INR = 200;
export const DEFAULT_APP_ORIGIN = 'https://rankvolt.vercel.app';

export function normalizeGrowthCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (clean.length < 3 || clean.length > 24) return '';
  return clean;
}

export function computeDiscountedPrice(basePrice, discount = 0) {
  const base = Math.max(0, Math.round(Number(basePrice) || 0));
  const off = Math.max(0, Math.round(Number(discount) || 0));
  return Math.max(0, base - off);
}

/**
 * Partner tier ladder:
 *  - Base  (0–25 sales):   ₹20 on 3M (₹99), ₹55 on 1Y (₹249)
 *  - Pro   (26–100 sales): ₹25 on 3M (₹99), ₹65 on 1Y (₹249)
 *  - Elite (100+ sales):   ₹30 on 3M (₹99), ₹80 on 1Y (₹249)
 */
export function getPartnerTierInfo(totalSales = 0) {
  const sales = Math.max(0, Math.floor(Number(totalSales) || 0));
  if (sales > 100) {
    return {
      tier: 'elite',
      label: 'Elite Partner',
      comm99: 30,
      comm249: 80,
      nextTier: null,
      nextThreshold: null,
      remainingForNext: 0,
      progressPct: 100,
    };
  }
  if (sales >= 26) {
    const span = 101 - 26;
    return {
      tier: 'pro',
      label: 'Pro Partner',
      comm99: 25,
      comm249: 65,
      nextTier: 'Elite Partner',
      nextThreshold: 101,
      remainingForNext: 101 - sales,
      progressPct: Math.min(100, Math.round(((sales - 26) / span) * 100)),
    };
  }
  return {
    tier: 'base',
    label: 'Base Partner',
    comm99: 20,
    comm249: 55,
    nextTier: 'Pro Partner',
    nextThreshold: 26,
    remainingForNext: 26 - sales,
    progressPct: Math.min(100, Math.round((sales / 26) * 100)),
  };
}

/**
 * Anti-abuse referral qualification check on test submission:
 * Triggers ONLY after completing a genuine published Chapter Block (20 Qs)
 * or PYQ paper (or full-length 20+ Q real mock), never on tiny custom drills.
 */
export function isEligibleReferralQualificationTest(test, attempt = null) {
  if (!test || typeof test !== 'object') return false;
  if (test.isCustomTest === true) return false;

  const contentType = String(test.content_type || test.contentType || '').toLowerCase();
  const category = String(test.category || '').toLowerCase();
  const totalQs = Number(
    test.total_questions
    ?? test.questionCount
    ?? (Array.isArray(test.questions) ? test.questions.length : 0)
    ?? attempt?.totalQuestions
    ?? ((Number(attempt?.correct) || 0) + (Number(attempt?.wrong) || 0) + (Number(attempt?.skipped) || 0))
  ) || 0;

  if (contentType === 'pyq' || contentType.startsWith('pyq') || category === 'pyq') {
    return totalQs > 0;
  }
  if (contentType === 'block' || Number(test.block_number || test.blockNumber || 0) > 0) {
    return totalQs >= 10;
  }
  return totalQs >= 20;
}

/**
 * Combine `public.subscriptions` latest row with `profiles.pro_expires_at`
 * (trials + referral rewards + pass extensions) so the UI always reflects the
 * true active expiry matching PostgreSQL `public.has_active_pass()`.
 */
export function mergeEffectiveSubscription(subscription, proExpiresAt, nowMs = Date.now()) {
  const subEndMs = subscription?.status === 'active'
    ? Date.parse(subscription.ends_at || subscription.endsAt || '')
    : NaN;
  const profEndMs = proExpiresAt ? Date.parse(proExpiresAt) : NaN;

  const subValid = Number.isFinite(subEndMs) && subEndMs > nowMs;
  const profValid = Number.isFinite(profEndMs) && profEndMs > nowMs;

  if (!subValid && !profValid) return subscription || null;
  if (subValid && (!profValid || subEndMs >= profEndMs)) return subscription;

  return {
    ...(subscription || {}),
    plan: subscription?.plan || 'pass_3m',
    status: 'active',
    source: subscription?.source || 'referral_reward',
    ends_at: new Date(profEndMs).toISOString(),
  };
}

export function buildReferralShareLinks(origin, code) {
  const safeOrigin = String(origin || DEFAULT_APP_ORIGIN).replace(/\/+$/, '');
  const cleanCode = normalizeGrowthCode(code);
  const url = cleanCode ? `${safeOrigin}/?ref=${encodeURIComponent(cleanCode)}` : safeOrigin;
  const message = `Hey! I'm practicing AAI JE ATC, AFCAT, CDS, NDA & ICG PYQs on RankVolt. Join using my link to unlock an instant 3-Day Free Pro Trial: ${url}`;
  const telegramText = 'Practice AAI JE ATC & Defence Officer PYQs on RankVolt — join via my link for a 3-Day Free Pro Trial!';
  return {
    url,
    message,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    telegramUrl: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(telegramText)}`,
  };
}

export function validateUpiId(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return { valid: false, value: '', error: 'Enter your UPI ID (e.g. name@okaxis)' };
  if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test(clean)) {
    return { valid: false, value: clean, error: 'Use a valid UPI format like yourname@okhdfc or 9876543210@ybl' };
  }
  return { valid: true, value: clean, error: null };
}
