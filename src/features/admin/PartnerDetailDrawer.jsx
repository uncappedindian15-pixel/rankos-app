import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import {
  X,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  Wallet,
  IndianRupee,
  Users,
  ShoppingBag,
  MousePointerClick,
  ExternalLink,
  Smartphone,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  BadgeCheck,
  PauseCircle,
  TrendingUp,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  PARTNER_MIN_PAYOUT_INR,
  formatInr,
  resolvePartnerCommission,
  getPartnerPlanLabel,
  buildPartnerUpiPayLink,
  buildPartnerStatementCsv,
  summarizePartnerPayout,
} from '../../core/growth.js';
import {
  adminGetPartnerDetail,
  adminSettlePartnerPayout,
  adminUpdatePartnerCommission,
} from '../../data/growthService.js';
import { playTick, playSuccess } from '../../shared/sound.js';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function downloadCsv(filename, csv) {
  try {
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

function StatCard({ icon: Icon, label, value, hint, tone = 'default' }) {
  const toneCls = tone === 'gold'
    ? 'border-[var(--rk-gold-border)]'
    : tone === 'mint'
      ? 'border-[var(--rk-success-border)]'
      : '';
  const iconCls = tone === 'gold'
    ? 'text-[var(--rk-gold-ink)]'
    : tone === 'mint'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-[var(--rk-muted)]';
  return (
    <div className={`rk-inset rounded-xl p-3 space-y-1 min-w-0 border ${toneCls}`}>
      <span className={`text-xs font-extrabold uppercase tracking-[0.08em] inline-flex items-center gap-1 ${iconCls}`}>
        <Icon size={11} aria-hidden="true" /> {label}
      </span>
      <p className="font-mono-num text-lg font-black text-[var(--rk-ink)] break-words">{value}</p>
      {hint ? <p className="text-xs text-[var(--rk-muted)] leading-snug">{hint}</p> : null}
    </div>
  );
}

/**
 * Owner-only partner workspace. Everything needed to audit a creator and pay
 * them: identity, rate card, money, pending commission lines, the full ledger
 * and payout history with UTRs. Settlement reuses the atomic
 * admin_settle_partner_payout RPC (settles every pending conversion at once).
 */
export function PartnerDetailDrawer({
  partnerId,
  fallbackName = '',
  onClose,
  onSettled,
  showToast,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  const [settling, setSettling] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [ledgerFilter, setLedgerFilter] = useState('all');
  const [comm99Input, setComm99Input] = useState('');
  const [comm249Input, setComm249Input] = useState('');
  const [savingComm, setSavingComm] = useState(false);
  const closeRef = useRef(null);

  const load = useCallback(async () => {
    if (!partnerId) return;
    setLoading(true);
    setError('');
    const res = await adminGetPartnerDetail(partnerId);
    if (res.ok && res.data?.partner) {
      setData(res.data);
      setComm99Input(
        res.data.partner.commission_99 === null || res.data.partner.commission_99 === undefined
          ? ''
          : String(res.data.partner.commission_99),
      );
      setComm249Input(
        res.data.partner.commission_249 === null || res.data.partner.commission_249 === undefined
          ? ''
          : String(res.data.partner.commission_249),
      );
    } else {
      setError(res.error || 'Could not load this partner.');
    }
    setLoading(false);
  }, [partnerId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus?.(), 30);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
    };
  }, [onClose]);

  const partner = data?.partner || null;
  const stats = useMemo(() => data?.stats || {}, [data]);
  const conversions = useMemo(() => (Array.isArray(data?.conversions) ? data.conversions : []), [data]);
  const payouts = useMemo(() => (Array.isArray(data?.payouts) ? data.payouts : []), [data]);
  const recentSignups = useMemo(
    () => (Array.isArray(data?.recent_signups) ? data.recent_signups : []),
    [data],
  );
  const payout = useMemo(() => summarizePartnerPayout(stats), [stats]);
  const tierInfo = useMemo(
    () => resolvePartnerCommission(stats.total_sales || 0, partner),
    [stats.total_sales, partner],
  );

  const handleSaveCommission = async ({ reset = false } = {}) => {
    if (!partner || savingComm) return;
    setSavingComm(true);
    playTick();
    try {
      const res = await adminUpdatePartnerCommission({
        partnerId: partner.id,
        commission99: reset ? null : (comm99Input === '' ? null : Number(comm99Input)),
        commission249: reset ? null : (comm249Input === '' ? null : Number(comm249Input)),
      });
      if (res.ok) {
        playSuccess();
        showToast?.(
          reset
            ? 'Commission reset to automatic tier ladder.'
            : 'Per-pass commission rates saved!',
          'success',
        );
        await load();
        onSettled?.();
      } else {
        showToast?.(res.error || 'Could not save commission rates.', 'error');
      }
    } finally {
      setSavingComm(false);
    }
  };

  const filteredConversions = useMemo(() => {
    if (ledgerFilter === 'pending') return conversions.filter((c) => c.payout_status !== 'paid');
    if (ledgerFilter === 'paid') return conversions.filter((c) => c.payout_status === 'paid');
    return conversions;
  }, [conversions, ledgerFilter]);

  const upiLink = useMemo(
    () => buildPartnerUpiPayLink({
      upiId: partner?.upi_id,
      payeeName: partner?.partner_name || fallbackName || 'RankVolt Partner',
      amount: payout.amount,
      note: partner?.partner_code ? `RankVolt ${partner.partner_code}` : 'RankVolt payout',
    }),
    [partner?.upi_id, partner?.partner_name, partner?.partner_code, fallbackName, payout.amount],
  );

  const copyValue = async (value, key, message) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      playSuccess();
      showToast?.(message, 'success');
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showToast?.('Copy failed — select the text and copy manually.', 'info');
    }
  };

  const handleSettle = async () => {
    if (!partner || settling) return;
    const cleanUtr = utr.trim();
    if (!cleanUtr) {
      showToast?.('UPI / bank UTR reference daalein — payout record ke liye zaruri hai.', 'error');
      return;
    }
    if (!partner.upi_id) {
      showToast?.('Partner ne abhi UPI ID save nahi ki. Pehle unse UPI ID lein.', 'error');
      return;
    }
    if (payout.amount <= 0) {
      showToast?.('Koi pending commission nahi hai.', 'info');
      return;
    }
    setSettling(true);
    playTick();
    try {
      const res = await adminSettlePartnerPayout({
        partnerId: partner.id,
        utrNumber: cleanUtr,
        adminNote: note.trim(),
      });
      if (res.ok) {
        playSuccess();
        const settledAmount = Number(res.data?.amount) || payout.amount;
        showToast?.(`${formatInr(settledAmount)} settled to ${partner.partner_name} (UTR ${cleanUtr}).`, 'success');
        setUtr('');
        setNote('');
        await load();
        onSettled?.();
      } else {
        showToast?.(res.error || 'Settlement failed.', 'error');
      }
    } finally {
      setSettling(false);
    }
  };

  const downloadSales = () => {
    if (!partner) return;
    const csv = buildPartnerStatementCsv('sales', { conversions });
    const ok = downloadCsv(`rankvolt-${partner.partner_code}-pass-sales.csv`, csv);
    if (ok) {
      playSuccess();
      showToast?.('Pass sales statement downloaded.', 'success');
    } else {
      showToast?.('Download blocked by the browser.', 'info');
    }
  };

  const downloadPayouts = () => {
    if (!partner) return;
    const csv = buildPartnerStatementCsv('payouts', { payouts });
    const ok = downloadCsv(`rankvolt-${partner.partner_code}-payouts.csv`, csv);
    if (ok) {
      playSuccess();
      showToast?.('Payout history downloaded.', 'success');
    } else {
      showToast?.('Download blocked by the browser.', 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex justify-end" role="dialog" aria-modal="true" aria-labelledby="partner-detail-title">
      <button
        type="button"
        aria-label="Dismiss partner detail backdrop"
        onClick={() => onClose?.()}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] w-full h-full border-0"
        style={{ minHeight: 0 }}
        tabIndex={-1}
      />
      <m.div
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="relative z-10 w-full sm:max-w-2xl h-full overflow-y-auto overscroll-contain bg-[var(--rk-bg-0)] border-l border-[var(--rk-border-strong)] shadow-2xl"
      >
        <div className="rv-admin-studio p-4 sm:p-5 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 sticky top-0 z-10 -mx-4 sm:-mx-5 px-4 sm:px-5 pt-1 pb-3 bg-[var(--rk-bg-0)]/95 backdrop-blur border-b border-[var(--rk-border)]">
            <div className="min-w-0 space-y-1">
              <p className="rk-kicker text-[var(--rk-muted)]">Partner payout workspace</p>
              <h2 id="partner-detail-title" className="font-display text-lg font-extrabold text-[var(--rk-ink)] truncate">
                {partner?.partner_name || fallbackName || 'Partner'}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {partner?.partner_code ? (
                  <span className="rk-pill-gold px-2 py-0.5 rounded-full text-xs font-mono-num font-black">
                    {partner.partner_code}
                  </span>
                ) : null}
                {partner ? (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1 ${partner.is_active ? 'pill-mint' : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)]'}`}>
                    {partner.is_active ? <BadgeCheck size={10} /> : <PauseCircle size={10} />}
                    {partner.is_active ? 'Active' : 'Paused'}
                  </span>
                ) : null}
                {partner ? (
                  <span className="text-xs font-mono-num font-bold text-[var(--rk-muted)]">{tierInfo.label}</span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => { playTick(); void load(); }}
                disabled={loading}
                aria-label="Refresh partner detail"
                className="rk-btn-secondary w-11 h-11 rounded-full inline-flex items-center justify-center disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={() => { playTick(); onClose?.(); }}
                aria-label="Close partner detail"
                className="rk-btn-secondary w-11 h-11 rounded-full inline-flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {loading && !partner ? (
            <div className="space-y-3" role="status" aria-label="Loading partner detail">
              <div className="rk-skeleton h-24 w-full rounded-2xl" />
              <div className="rk-skeleton h-16 w-full rounded-2xl" />
              <div className="rk-skeleton h-28 w-full rounded-2xl" />
            </div>
          ) : !partner ? (
            <div className="rk-surface rounded-2xl p-5 space-y-3">
              <p className="text-sm font-extrabold text-[var(--rk-ink)]">Partner detail load nahi hua</p>
              <p className="text-xs text-[var(--rk-muted)]">{error || 'Unknown error'}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); void load(); }}
                  className="rk-btn-primary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
                >
                  <RefreshCw size={13} /> Try again
                </button>
                <button
                  type="button"
                  onClick={() => onClose?.()}
                  className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Identity + payout method */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" aria-label="Partner identity and payout method">
                <div className="rk-surface rounded-2xl p-3.5 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-muted)]">Partner account</p>
                  <p className="text-xs font-mono-num font-bold text-[var(--rk-ink)] break-all">{partner.user_email || '—'}</p>
                  {partner.user_name ? (
                    <p className="text-xs text-[var(--rk-muted)]">Profile name: {partner.user_name}</p>
                  ) : null}
                  {partner.user_whatsapp ? (
                    <p className="text-xs font-mono-num text-[var(--rk-muted)]">WhatsApp: {partner.user_whatsapp}</p>
                  ) : null}
                  <p className="text-xs text-[var(--rk-muted)]">
                    Joined {fmtDate(partner.joined_at || partner.created_at)} · access: {partner.access_role === 'admin' ? 'Owner' : partner.access_role === 'partner' ? 'Studio on' : 'No access'}
                  </p>
                  <p className="text-xs text-[var(--rk-muted)]">
                    Partner Studio sirf isi email se login par dikhta hai{partner.is_active ? '' : ' — row paused hai, isliye studio abhi band hai'}.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {partner.channel_link ? (
                      <a
                        href={partner.channel_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                      >
                        Channel <ExternalLink size={11} />
                      </a>
                    ) : (
                      <span className="text-xs text-[var(--rk-muted)]">No channel link saved</span>
                    )}
                  </div>
                </div>

                <div className="rk-surface rounded-2xl p-3.5 space-y-1.5 border border-[var(--rk-gold-border)]">
                  <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-gold-ink)]">Payout method</p>
                  {partner.upi_id ? (
                    <>
                      <p className="text-sm font-mono-num font-black text-[var(--rk-ink)] break-all">{partner.upi_id}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => { void copyValue(partner.upi_id, 'upi', 'UPI ID copied!'); }}
                          className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                        >
                          {copiedKey === 'upi' ? <Check size={11} /> : <Copy size={11} />} Copy UPI
                        </button>
                        {upiLink ? (
                          <a
                            href={upiLink}
                            className="rk-btn-primary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                          >
                            <Smartphone size={12} /> Pay {formatInr(payout.amount)} in UPI app
                          </a>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--rk-muted)]">
                        Phone par ye button UPI app kholta hai (amount + note pre-filled).
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-400 inline-flex items-start gap-1.5">
                      <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                      Partner ne UPI ID save nahi ki. Settlement ke liye pehle unse UPI ID lein (Partner Studio → UPI settings).
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-[var(--rk-muted)]">
                    <span>
                      Rate card: ₹{tierInfo.comm99} per 3M · ₹{tierInfo.comm249} per 1Y
                      {tierInfo.isCustom ? (
                        <span className="ml-1.5 text-[var(--rk-gold-ink)] font-extrabold">Custom</span>
                      ) : (
                        <span className="ml-1.5">({tierInfo.label})</span>
                      )}
                    </span>
                    <span>Discounts: -₹{partner.discount_99} / -₹{partner.discount_249}</span>
                  </div>
                </div>
              </section>

              {/* Per-pass custom commission editor */}
              <section className="rk-surface rounded-2xl p-4 space-y-3" aria-label="Edit commission rates">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
                      <IndianRupee size={14} className="text-[var(--rk-gold-ink)]" /> Commission per pass
                    </h3>
                    <p className="text-xs text-[var(--rk-muted)]">
                      Blank chhodne par automatic {tierInfo.label} rate lagta hai (₹{tierInfo.defaultComm99} / ₹{tierInfo.defaultComm249}).
                    </p>
                  </div>
                  {tierInfo.isCustom ? (
                    <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-xs font-extrabold">
                      Custom active
                    </span>
                  ) : null}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-xs font-extrabold text-[var(--rk-muted)]">3-MONTH PASS (₹99)</span>
                    <input
                      type="number"
                      min="0"
                      max="99"
                      value={comm99Input}
                      onChange={(e) => setComm99Input(e.target.value)}
                      placeholder={`Auto ₹${tierInfo.defaultComm99}`}
                      className="rk-input w-full rounded-xl px-3 py-2 text-sm font-mono-num font-bold outline-none"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-extrabold text-[var(--rk-muted)]">1-YEAR PASS (₹249)</span>
                    <input
                      type="number"
                      min="0"
                      max="249"
                      value={comm249Input}
                      onChange={(e) => setComm249Input(e.target.value)}
                      placeholder={`Auto ₹${tierInfo.defaultComm249}`}
                      className="rk-input w-full rounded-xl px-3 py-2 text-sm font-mono-num font-bold outline-none"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingComm}
                    onClick={() => { void handleSaveCommission({ reset: false }); }}
                    className="rk-btn-primary rk-press min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {savingComm ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                    <span>Save commission</span>
                  </button>
                  {tierInfo.isCustom || comm99Input !== '' || comm249Input !== '' ? (
                    <button
                      type="button"
                      disabled={savingComm}
                      onClick={() => { void handleSaveCommission({ reset: true }); }}
                      className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      Reset to auto
                    </button>
                  ) : null}
                </div>
              </section>

              {/* Money + funnel */}
              <section className="space-y-2.5" aria-label="Partner money summary">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <StatCard icon={Wallet} label="Pending" value={formatInr(payout.amount)} hint={`${payout.pendingCount} sale${payout.pendingCount === 1 ? '' : 's'} unpaid`} tone="gold" />
                  <StatCard icon={IndianRupee} label="Lifetime earned" value={formatInr(stats.total_earned)} hint={`This month ${formatInr(stats.earned_this_month)}`} />
                  <StatCard icon={CheckCircle2} label="Paid out" value={formatInr(stats.total_paid_out)} hint={`${payouts.length} payout${payouts.length === 1 ? '' : 's'} settled`} tone="mint" />
                  <StatCard icon={TrendingUp} label="Gross revenue" value={formatInr(stats.gross_revenue)} hint="Students ne total kitna diya" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <StatCard icon={ShoppingBag} label="Passes sold" value={Number(stats.total_sales || 0)} hint={`3M ${Number(stats.sales_99 || 0)} · 1Y ${Number(stats.sales_249 || 0)}`} />
                  <StatCard icon={Users} label="Signups" value={Number(stats.total_signups || 0)} hint={`${Number(stats.signups_7d || 0)} last 7 days`} />
                  <StatCard icon={MousePointerClick} label="Link opens" value={Number(stats.total_clicks || 0)} hint={`${Number(stats.unique_visitors || 0)} unique visitors`} />
                  <StatCard icon={Users} label="Buyers" value={Number(stats.buyers || 0)} hint="Unique paying students" />
                </div>
              </section>

              {/* Payout workspace */}
              <section className="rk-surface rounded-2xl p-4 space-y-3" aria-label="Settle partner payout">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-2">
                      <ShieldCheck size={15} className="text-[var(--rk-gold-ink)]" /> Mark payout as paid
                    </h3>
                    <p className="text-xs text-[var(--rk-muted)]">
                      Ek click mein saari pending commission settle hoti hai (atomic RPC + payout record).
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold inline-flex items-center gap-1 ${payout.ready ? 'pill-mint' : 'rk-pill-gold'}`}>
                    {payout.ready
                      ? <><CheckCircle2 size={10} /> Ready (≥ ₹{PARTNER_MIN_PAYOUT_INR})</>
                      : <><Clock size={10} /> ₹{payout.shortfall} short of ₹{PARTNER_MIN_PAYOUT_INR}</>}
                  </span>
                </div>

                <div className="rk-inset rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--rk-muted)]">Settlement amount</p>
                    <p className="font-mono-num text-2xl font-black text-[var(--rk-ink)]">{formatInr(payout.amount)}</p>
                  </div>
                  <div className="text-xs text-[var(--rk-muted)] text-right">
                    <p>This month: {formatInr(stats.pending_this_month)} pending</p>
                    <p>{payout.pendingCount} pending sale{payout.pendingCount === 1 ? '' : 's'} · min ₹{PARTNER_MIN_PAYOUT_INR}</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-12 gap-2.5">
                  <label className="sm:col-span-5 space-y-1 block">
                    <span className="text-xs font-extrabold text-[var(--rk-muted)]">UPI / BANK UTR *</span>
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder="e.g. 435678901234"
                      aria-label="Payout UTR reference"
                      className="rk-input w-full rounded-xl px-3 py-2.5 text-xs font-mono-num font-bold"
                    />
                  </label>
                  <label className="sm:col-span-4 space-y-1 block">
                    <span className="text-xs font-extrabold text-[var(--rk-muted)]">NOTE (OPTIONAL)</span>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Sunday batch"
                      aria-label="Payout admin note"
                      className="rk-input w-full rounded-xl px-3 py-2.5 text-xs font-bold"
                    />
                  </label>
                  <div className="sm:col-span-3 flex items-end">
                    <button
                      type="button"
                      disabled={settling || !partner.upi_id || payout.amount <= 0}
                      onClick={() => { void handleSettle(); }}
                      className="rk-btn-primary w-full min-h-[44px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
                    >
                      {settling ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                      <span>{settling ? 'Settling…' : `Settle ${formatInr(payout.amount)}`}</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--rk-muted)] inline-flex items-start gap-1.5">
                  <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Amount pending commission se calculate hota hai — manually edit nahi hota, isliye records always match.
                </p>
              </section>

              {/* Pass sales ledger */}
              <section className="rk-surface rounded-2xl p-4 space-y-3" aria-label="Partner pass sales ledger">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)]">
                    Pass sales ({conversions.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center gap-1" role="tablist" aria-label="Filter sales ledger">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'pending', label: 'Pending' },
                        { id: 'paid', label: 'Paid' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={ledgerFilter === tab.id}
                          onClick={() => { playTick(); setLedgerFilter(tab.id); }}
                          className={`min-h-[44px] px-3 rounded-full text-xs font-extrabold border ${
                            ledgerFilter === tab.id
                              ? 'rk-pill-gold'
                              : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={downloadSales}
                      disabled={conversions.length === 0}
                      className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-45"
                    >
                      <Download size={12} /> CSV
                    </button>
                  </div>
                </div>

                {filteredConversions.length === 0 ? (
                  <div className="rk-inset rounded-xl p-4 text-center text-xs font-semibold text-[var(--rk-muted)]">
                    {conversions.length === 0
                      ? 'Abhi koi Pass sale nahi hui. Partner ka link/code share hote hi sales yahan dikhengi.'
                      : 'Is filter mein koi sale nahi hai.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-1 px-1">
                    <table className="w-full text-left text-xs min-w-[520px]">
                      <thead>
                        <tr className="text-xs font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
                          <th className="py-2 pr-2">Student</th>
                          <th className="py-2 px-2">Pass</th>
                          <th className="py-2 px-2">Paid</th>
                          <th className="py-2 px-2">Commission</th>
                          <th className="py-2 px-2">Status</th>
                          <th className="py-2 pl-2 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredConversions.map((c) => (
                          <tr key={c.id} className="border-b border-[var(--rk-border)] last:border-b-0">
                            <td className="py-2 pr-2 font-mono-num font-bold text-[var(--rk-ink)]">{c.masked_buyer_email}</td>
                            <td className="py-2 px-2 font-bold text-[var(--rk-ink)]">
                              {getPartnerPlanLabel(c.plan_type)}
                              <span className="ml-1 text-xs uppercase text-[var(--rk-muted)]">({c.tier_applied})</span>
                            </td>
                            <td className="py-2 px-2 font-mono-num text-[var(--rk-ink)]">
                              ₹{Number(c.final_price_paid) || Number(c.original_price) || 0}
                            </td>
                            <td className="py-2 px-2 font-mono-num font-black text-[var(--rk-gold-ink)]">
                              ₹{c.commission_amount}
                            </td>
                            <td className="py-2 px-2">
                              {c.payout_status === 'paid' ? (
                                <span className="pill-mint px-2 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
                                  <CheckCircle2 size={10} /> Paid
                                </span>
                              ) : (
                                <span className="rk-pill-gold px-2 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
                                  <Clock size={10} /> Pending
                                </span>
                              )}
                            </td>
                            <td className="py-2 pl-2 text-right font-mono-num text-[var(--rk-muted)]">{fmtDate(c.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Payout history */}
              <section className="rk-surface rounded-2xl p-4 space-y-3" aria-label="Partner payout history">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)]">
                    Payout history ({payouts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={downloadPayouts}
                    disabled={payouts.length === 0}
                    className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-45"
                  >
                    <Download size={12} /> CSV
                  </button>
                </div>
                {payouts.length === 0 ? (
                  <div className="rk-inset rounded-xl p-4 text-center text-xs font-semibold text-[var(--rk-muted)]">
                    Abhi tak koi payout settle nahi hua. Upar UTR daal kar pehla payout mark karein.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {payouts.map((p) => (
                      <div key={p.id} className="rk-inset rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono-num text-sm font-black text-[var(--rk-ink)]">₹{p.amount}</p>
                          <p className="text-xs text-[var(--rk-muted)]">
                            {fmtDate(p.paid_at)} · {p.upi_id}
                            {p.admin_note ? ` · ${p.admin_note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <code className="text-xs font-mono-num font-bold text-[var(--rk-ink)]">{p.utr_number}</code>
                          <button
                            type="button"
                            onClick={() => { void copyValue(p.utr_number, `utr-${p.id}`, 'UTR copied!'); }}
                            aria-label={`Copy UTR ${p.utr_number}`}
                            className="rk-btn-secondary w-11 h-11 rounded-full inline-flex items-center justify-center"
                          >
                            {copiedKey === `utr-${p.id}` ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                          <span className="pill-mint px-2 py-0.5 rounded-full text-xs font-extrabold">Paid</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Latest signups */}
              {recentSignups.length > 0 ? (
                <section className="rk-surface rounded-2xl p-4 space-y-2.5" aria-label="Recent partner signups">
                  <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)]">Latest signups</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {recentSignups.map((s, i) => (
                      <div key={`${s.masked_email || s.masked_name || 'signup'}-${i}`} className="rk-inset rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{s.masked_name || 'Aspirant'}</p>
                          <p className="text-xs font-mono-num text-[var(--rk-muted)] truncate">{s.masked_email || '—'}</p>
                        </div>
                        <span className="text-xs font-mono-num text-[var(--rk-muted)] shrink-0">{fmtDate(s.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pb-6">
                <button
                  type="button"
                  onClick={downloadSales}
                  disabled={conversions.length === 0}
                  className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-45"
                >
                  <Download size={13} /> Sales statement
                </button>
                <button
                  type="button"
                  onClick={downloadPayouts}
                  disabled={payouts.length === 0}
                  className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-45"
                >
                  <Download size={13} /> Payout statement
                </button>
                <button
                  type="button"
                  onClick={() => { playTick(); onClose?.(); }}
                  className="rk-btn-primary min-h-[44px] px-4 rounded-full text-xs font-extrabold ml-auto"
                >
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </m.div>
    </div>
  );
}
