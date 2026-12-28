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
 * Parse an optional custom commission override (integer >= 0).
 * Empty string, null, undefined, or non-finite values return null (use tier default).
 */
export function normalizeCustomCommission(raw, max = 249) {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(max, Math.round(num)));
}

/**
 * Effective commission rates for a partner on both passes.
 * Custom per-partner overrides (`partner.commission_99` / `partner.commission_249`)
 * take precedence over the automatic Base / Pro / Elite tier ladder.
 */
export function resolvePartnerCommission(totalSales = 0, partner = null) {
  const tierInfo = getPartnerTierInfo(totalSales);
  const custom99 = normalizeCustomCommission(partner?.commission_99, 99);
  const custom249 = normalizeCustomCommission(partner?.commission_249, 249);
  return {
    ...tierInfo,
    defaultComm99: tierInfo.comm99,
    defaultComm249: tierInfo.comm249,
    comm99: custom99 !== null ? custom99 : tierInfo.comm99,
    comm249: custom249 !== null ? custom249 : tierInfo.comm249,
    isCustom99: custom99 !== null,
    isCustom249: custom249 !== null,
    isCustom: custom99 !== null || custom249 !== null,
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

/** Indian-format rupee string. compact=true switches to ₹1.2k / ₹1.2L. */
export function formatInr(value, { compact = false } = {}) {
  const amount = Math.max(0, Math.round(Number(value) || 0));
  if (compact && amount >= 10000000) return `₹${(amount / 10000000).toFixed(amount % 10000000 === 0 ? 0 : 1)}Cr`;
  if (compact && amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (compact && amount >= 1000) return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  return `₹${amount.toLocaleString('en-IN')}`;
}

/** Percentage with one decimal, 0 when the denominator is empty. */
export function percentOf(numerator, denominator) {
  const n = Number(numerator) || 0;
  const d = Number(denominator) || 0;
  if (d <= 0) return 0;
  return Math.round((Math.max(0, n) / d) * 1000) / 10;
}

/**
 * Partner funnel: link opens → attributed signups → Pass buyers.
 * Pure so the numbers on screen can be tested without a browser.
 */
export function computePartnerFunnel(stats = {}) {
  const opens = Math.max(0, Math.round(Number(stats.total_clicks) || 0));
  const signups = Math.max(0, Math.round(Number(stats.total_signups) || 0));
  const sales = Math.max(0, Math.round(Number(stats.total_sales) || 0));
  return {
    opens,
    signups,
    sales,
    openToSignupPct: percentOf(signups, opens),
    signupToPassPct: percentOf(sales, signups),
    openToPassPct: percentOf(sales, opens),
    droppedBeforeSignup: Math.max(0, opens - signups),
    signupsWithoutPass: Math.max(0, signups - sales),
  };
}

/** Human plan name for a partner conversion row. */
export function getPartnerPlanLabel(planType) {
  const plan = String(planType || '').trim().toLowerCase();
  if (plan === '1y_249' || plan === 'pass_1y') return '1-Year Pass';
  if (plan === '3m_99' || plan === 'pass_3m') return '3-Month Pass';
  return 'RankVolt Pass';
}

/**
 * Creator-facing share kit. The link carries ?ref=CODE so every open is
 * attributed, and the message states the exact rupee discount on each plan.
 */
export function buildPartnerShareLinks(origin, code, options = {}) {
  const base = buildReferralShareLinks(origin, code);
  const name = String(options.partnerName || '').trim();
  const d99 = Math.max(0, Math.round(Number(options.discount99) || 0));
  const d249 = Math.max(0, Math.round(Number(options.discount249) || 0));
  const cleanCode = normalizeGrowthCode(code);
  const offer = [
    d99 > 0 ? `3M Pass ₹${d99} off` : '',
    d249 > 0 ? `1Y Pass ₹${d249} off` : '',
  ].filter(Boolean).join(' · ');
  const intro = name ? `${name} ki taraf se` : 'RankVolt par';
  const message = [
    `${intro}: AAI JE ATC, AFCAT, ICG, CDS & NDA ke PYQ + full mocks practice karo.`,
    cleanCode ? `Mera code ${cleanCode} lagao${offer ? ` → ${offer}` : ''}.` : '',
    base.url,
  ].filter(Boolean).join(' ');
  const telegramText = cleanCode
    ? `RankVolt pe defence exam PYQ practice — code ${cleanCode}${offer ? `: ${offer}` : ''}`
    : 'RankVolt pe defence exam PYQ practice';
  return {
    url: base.url,
    code: cleanCode,
    message,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    telegramUrl: `https://t.me/share/url?url=${encodeURIComponent(base.url)}&text=${encodeURIComponent(telegramText)}`,
  };
}

/**
 * UPI intent link so the owner can pay a partner straight from the phone.
 * Returns '' for an invalid/empty UPI ID instead of a broken link.
 */
export function buildPartnerUpiPayLink({
  upiId,
  payeeName = 'RankVolt Partner',
  amount = 0,
  note = '',
} = {}) {
  const check = validateUpiId(upiId);
  if (!check.valid) return '';
  const rupees = Math.max(0, Math.round(Number(amount) || 0));
  const parts = [
    `pa=${encodeURIComponent(check.value)}`,
    `pn=${encodeURIComponent(String(payeeName || 'RankVolt Partner').trim().slice(0, 50))}`,
    rupees > 0 ? `am=${rupees}` : '',
    'cu=INR',
    note ? `tn=${encodeURIComponent(String(note).trim().slice(0, 50))}` : '',
  ].filter(Boolean);
  return `upi://pay?${parts.join('&')}`;
}

/**
 * Partner Studio is invite-only. The server probe decides; a cached role only
 * counts while the probe has not answered yet (offline / first paint), so a
 * demoted or paused partner loses the door and nobody else ever sees it.
 */
export function resolvePartnerAccess(status, cachedRole = null) {
  if (status && typeof status === 'object') {
    if (status.is_partner === true) {
      return { isPartner: true, reason: status.reason || 'ok', paused: false };
    }
    return {
      isPartner: false,
      reason: status.reason || 'not_partner',
      paused: status.reason === 'paused' || status.is_active === false,
    };
  }
  if (cachedRole === 'partner') {
    return { isPartner: true, reason: 'cached_role', paused: false };
  }
  return { isPartner: false, reason: 'unknown', paused: false };
}

/**
 * Owner payout readiness. The ₹200 floor is a scheduling rule, not a hard
 * block — the drawer shows the gap and still allows a manual settlement.
 */
export function summarizePartnerPayout(stats = {}) {
  const amount = Math.max(0, Math.round(Number(stats.pending_payout) || 0));
  const pendingCount = Math.max(0, Math.round(Number(stats.pending_count) || 0));
  return {
    amount,
    pendingCount,
    threshold: PARTNER_MIN_PAYOUT_INR,
    ready: amount >= PARTNER_MIN_PAYOUT_INR,
    shortfall: Math.max(0, PARTNER_MIN_PAYOUT_INR - amount),
  };
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function isoDay(iso) {
  const value = String(iso || '');
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '';
}

/**
 * Partner statement CSV for the owner's records (sales ledger or payouts).
 * Pure string builder: the caller turns it into a Blob and downloads it.
 */
export function buildPartnerStatementCsv(kind, { conversions = [], payouts = [] } = {}) {
  const numbers = (value) => Math.max(0, Math.round(Number(value) || 0));
  if (kind === 'payouts') {
    const rows = [
      ['Payout date', 'Amount INR', 'UPI ID', 'UTR / Reference', 'Admin note'],
      ...payouts.map((p) => [
        isoDay(p.paid_at),
        numbers(p.amount),
        p.upi_id || '',
        p.utr_number || '',
        p.admin_note || '',
      ]),
    ];
    return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  }
  const rows = [
    ['Sale date', 'Student (masked)', 'Pass', 'Original INR', 'Paid INR', 'Tier', 'Commission INR', 'Payout status'],
    ...conversions.map((c) => [
      isoDay(c.created_at),
      c.masked_buyer_email || '',
      getPartnerPlanLabel(c.plan_type),
      numbers(c.original_price),
      numbers(c.final_price_paid),
      c.tier_applied || '',
      numbers(c.commission_amount),
      c.payout_status === 'paid' ? 'Paid' : 'Pending',
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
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
