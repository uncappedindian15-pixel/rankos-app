import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  RefreshCw,
  CheckCircle2,
  PauseCircle,
  Loader2,
  Copy,
  Check,
  Search,
  ExternalLink,
  Wallet,
} from 'lucide-react';
import {
  fetchAdminPartners,
  adminUpsertPartner,
  adminTogglePartnerActive,
} from '../../data/growthService.js';
import { normalizeGrowthCode, resolvePartnerCommission, PARTNER_MIN_PAYOUT_INR } from '../../core/growth.js';
import { PartnerDetailDrawer } from './PartnerDetailDrawer.jsx';
import { playTick, playSuccess } from '../../shared/sound.js';

export function PartnersAdminPanel({ showToast }) {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [detailPartner, setDetailPartner] = useState(null);

  const [form, setForm] = useState({
    email: '',
    partnerCode: '',
    partnerName: '',
    channelUrl: '',
    discount99: 10,
    discount249: 20,
    commission99: '',
    commission249: '',
    upiId: '',
  });

  const loadPartners = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminPartners();
    if (res.ok) {
      setPartners(res.rows);
    } else {
      showToast?.(res.error || 'Could not load partners.', 'error');
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadPartners();
  }, [loadPartners]);

  const handlePromote = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const email = form.email.trim().toLowerCase();
    const code = normalizeGrowthCode(form.partnerCode);
    const name = form.partnerName.trim();
    if (!email || !code || !name) {
      showToast?.('Email, Partner Code, and Partner Name are required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminUpsertPartner({
        email,
        partnerCode: code,
        partnerName: name,
        channelUrl: form.channelUrl.trim(),
        discount99: Number(form.discount99) || 0,
        discount249: Number(form.discount249) || 0,
        commission99: form.commission99 === '' ? null : Number(form.commission99),
        commission249: form.commission249 === '' ? null : Number(form.commission249),
        upiId: form.upiId.trim(),
      });
      if (res.ok) {
        playSuccess();
        showToast?.(
          `Partner ${code} is live for ${email} — Partner Studio access grant ho gaya (app khulte hi dikhega).`,
          'success',
        );
        setForm({
          email: '',
          partnerCode: '',
          partnerName: '',
          channelUrl: '',
          discount99: 10,
          discount249: 20,
          commission99: '',
          commission249: '',
          upiId: '',
        });
        await loadPartners();
      } else {
        showToast?.(res.error || 'Could not promote partner.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (partner) => {
    setTogglingId(partner.id);
    playTick();
    try {
      const res = await adminTogglePartnerActive(partner, !partner.is_active);
      if (res.ok) {
        playSuccess();
        showToast?.(`${partner.partner_code} is now ${partner.is_active ? 'paused' : 'active'}.`, 'success');
        await loadPartners();
      } else {
        showToast?.(res.error || 'Could not update status.', 'error');
      }
    } finally {
      setTogglingId(null);
    }
  };

  const copyPartnerLink = async (partner) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rankvolt.vercel.app';
    const url = `${origin}/?ref=${encodeURIComponent(partner.partner_code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(partner.id);
      playSuccess();
      showToast?.(`Copied ${partner.partner_code} link!`, 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast?.('Could not copy link.', 'info');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter((p) =>
      String(p.partner_code || '').toLowerCase().includes(q)
      || String(p.partner_name || '').toLowerCase().includes(q)
      || String(p.user_email || '').toLowerCase().includes(q)
    );
  }, [partners, search]);

  const fieldCls = 'rk-input w-full rounded-xl px-3 py-2.5 text-sm font-bold outline-none';

  return (
    <div className="space-y-5">
      {/* Create / Promote Creator Partner Form */}
      <form onSubmit={handlePromote} className="rk-surface p-5 space-y-4" aria-label="Promote partner form">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold flex items-center gap-2">
            <UserPlus size={17} aria-hidden="true" /> Promote User to Creator / Telegram Partner
          </h2>
          <span className="rk-pill-gold px-2.5 py-0.5 rounded-full text-xs font-mono-num font-extrabold">
            Base ₹20/₹55 · Pro ₹25/₹65 · Elite ₹30/₹80
          </span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">EXISTING USER EMAIL *</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="creator@gmail.com"
              className={fieldCls}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">PARTNER COUPON CODE *</span>
            <input
              type="text"
              required
              value={form.partnerCode}
              onChange={(e) => setForm((f) => ({ ...f, partnerCode: e.target.value.toUpperCase() }))}
              placeholder="ATC2026"
              className={`${fieldCls} font-mono-num uppercase`}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">CHANNEL / PARTNER NAME *</span>
            <input
              type="text"
              required
              value={form.partnerName}
              onChange={(e) => setForm((f) => ({ ...f, partnerName: e.target.value }))}
              placeholder="Defence Radar Telegram"
              className={fieldCls}
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <label className="space-y-1 block sm:col-span-2">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">CHANNEL / TELEGRAM URL</span>
            <input
              type="url"
              value={form.channelUrl}
              onChange={(e) => setForm((f) => ({ ...f, channelUrl: e.target.value }))}
              placeholder="https://t.me/channelname"
              className={fieldCls}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">3M DISCOUNT (₹)</span>
            <input
              type="number"
              min="0"
              max="50"
              value={form.discount99}
              onChange={(e) => setForm((f) => ({ ...f, discount99: Number(e.target.value) }))}
              className={fieldCls}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">1Y DISCOUNT (₹)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={form.discount249}
              onChange={(e) => setForm((f) => ({ ...f, discount249: Number(e.target.value) }))}
              className={fieldCls}
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">3M COMMISSION (₹, BLANK = AUTO)</span>
            <input
              type="number"
              min="0"
              max="99"
              value={form.commission99}
              onChange={(e) => setForm((f) => ({ ...f, commission99: e.target.value }))}
              placeholder="Auto (20 / 25 / 30)"
              className={`${fieldCls} font-mono-num`}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">1Y COMMISSION (₹, BLANK = AUTO)</span>
            <input
              type="number"
              min="0"
              max="249"
              value={form.commission249}
              onChange={(e) => setForm((f) => ({ ...f, commission249: e.target.value }))}
              placeholder="Auto (55 / 65 / 80)"
              className={`${fieldCls} font-mono-num`}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-extrabold text-[var(--rk-muted)]">INITIAL UPI ID (OPTIONAL)</span>
            <input
              type="text"
              value={form.upiId}
              onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))}
              placeholder="creator@okaxis"
              className={`${fieldCls} font-mono-num`}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rk-btn-primary rk-press min-h-[46px] px-6 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
            <span>{submitting ? 'Saving Partner…' : 'Promote / Update Partner'}</span>
          </button>
        </div>
      </form>

      {/* Active Partners Live Roster */}
      <section className="rk-surface p-5 space-y-3" aria-label="Partners live table">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="font-display text-base font-extrabold">
              Active Partners ({partners.length})
            </h2>
            <p className="text-xs text-[var(--rk-muted)]">
              Save karte hi sirf <strong className="text-[var(--rk-ink)]">isi email</strong> se login karne par Partner Studio dikhta hai (baaki sabke liye option hidden rehta hai). Active toggle off = studio band, payment phir bhi kar sakte hain.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => { playTick(); void loadPartners(); }}
            className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="rk-inset rounded-full flex items-center gap-2 px-4 min-h-[44px]">
          <Search size={15} style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, name, or email…"
            aria-label="Filter partners"
            className="flex-1 min-w-0 bg-transparent outline-none text-sm font-bold"
          />
        </div>

        {loading && partners.length === 0 ? (
          <p className="text-xs font-bold text-[var(--rk-muted)]">Loading partners…</p>
        ) : filtered.length === 0 ? (
          <div className="rk-inset rounded-2xl p-5 text-center text-xs font-bold text-[var(--rk-muted)]">
            No partners found yet. Promote a signed-up creator email above to unlock their `/partner` dashboard.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-left text-xs min-w-[920px]">
              <thead>
                <tr className="text-xs font-mono-num uppercase tracking-wider text-[var(--rk-muted)] border-b border-[var(--rk-border)]">
                  <th className="py-2.5 pr-3">Partner</th>
                  <th className="py-2.5 px-2">Code &amp; Discounts</th>
                  <th className="py-2.5 px-2">Opens / Signups / Sales</th>
                  <th className="py-2.5 px-2">Pending / Paid</th>
                  <th className="py-2.5 px-2">Revenue</th>
                  <th className="py-2.5 px-2">Access</th>
                  <th className="py-2.5 px-2">UPI ID</th>
                  <th className="py-2.5 pl-2 text-right">Status &amp; Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const tier = resolvePartnerCommission(p.total_sales || 0, p);
                  return (
                    <tr key={p.id} className="border-b border-[var(--rk-border)] last:border-b-0">
                      <td className="py-3 pr-3">
                        <p className="font-extrabold text-[var(--rk-ink)]">{p.partner_name}</p>
                        <p className="text-xs font-mono-num text-[var(--rk-muted)]">{p.user_email}</p>
                        {p.channel_url ? (
                          <a
                            href={p.channel_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] min-w-[44px] text-xs font-bold text-[var(--rk-accent-ink)] inline-flex items-center justify-center gap-1 hover:underline"
                          >
                            Channel <ExternalLink size={9} />
                          </a>
                        ) : null}
                      </td>
                      <td className="py-3 px-2">
                        <span className="rk-pill-gold px-2 py-0.5 rounded-full font-mono-num font-black text-xs">
                          {p.partner_code}
                        </span>
                        <p className="text-xs text-[var(--rk-muted)] mt-1">
                          -₹{p.discount_99} / -₹{p.discount_249} · {tier.label.split(' ')[0]}
                        </p>
                        <p className="text-xs font-mono-num font-bold text-[var(--rk-ink)] mt-0.5">
                          Comm ₹{tier.comm99}/₹{tier.comm249}
                          {tier.isCustom ? (
                            <span className="ml-1 text-[var(--rk-gold-ink)] font-extrabold">Custom</span>
                          ) : null}
                        </p>
                      </td>
                      <td className="py-3 px-2 font-mono-num font-bold text-[var(--rk-ink)]">
                        {p.total_clicks} / {p.total_signups} / <span className="text-emerald-600 dark:text-emerald-400">{p.total_sales}</span>
                        <span className="block text-xs font-normal text-[var(--rk-muted)]">
                          {p.unique_visitors || 0} unique visitors
                        </span>
                      </td>
                      <td className="py-3 px-2 font-mono-num">
                        <span className="font-black text-[var(--rk-gold-ink)]">₹{p.pending_payout}</span>
                        <span className="text-[var(--rk-muted)]"> / ₹{p.total_paid_out}</span>
                      </td>
                      <td className="py-3 px-2 font-mono-num text-xs">
                        <span className="font-bold text-[var(--rk-ink)]">₹{p.gross_revenue || 0}</span>
                        <span className="block text-[var(--rk-muted)]">commission ₹{p.total_earned || 0}</span>
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1 ${
                            p.access_role === 'partner' || p.access_role === 'admin'
                              ? 'pill-mint'
                              : 'rk-pill-gold'
                          }`}
                        >
                          {p.access_role === 'partner' || p.access_role === 'admin' ? (
                            <CheckCircle2 size={10} />
                          ) : null}
                          {p.access_role === 'partner' ? 'Studio on' : p.access_role === 'admin' ? 'Owner' : 'No access'}
                        </span>
                        <span className="block text-xs text-[var(--rk-muted)] mt-1">/partner</span>
                      </td>
                      <td className="py-3 px-2 font-mono-num text-xs text-[var(--rk-muted)]">
                        {p.upi_id || 'Not set'}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => { playTick(); setDetailPartner({ id: p.id, name: p.partner_name }); }}
                            aria-label={`Open full detail and payout for ${p.partner_name}`}
                            className={`min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1 border ${
                              (p.pending_payout || 0) >= PARTNER_MIN_PAYOUT_INR
                                ? 'rk-pill-gold border-amber-500/40'
                                : 'rk-btn-secondary'
                            }`}
                          >
                            <Wallet size={11} /> Details
                          </button>
                          <button
                            type="button"
                            onClick={() => { void copyPartnerLink(p); }}
                            className="rk-btn-secondary min-h-[44px] px-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1"
                          >
                            {copiedId === p.id ? <Check size={11} /> : <Copy size={11} />} Link
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === p.id}
                            onClick={() => { void handleToggle(p); }}
                            className={`min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1 border ${
                              p.is_active
                                ? 'pill-mint border-emerald-500/35'
                                : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border)]'
                            }`}
                          >
                            {p.is_active ? <CheckCircle2 size={11} /> : <PauseCircle size={11} />}
                            <span>{p.is_active ? 'Active' : 'Paused'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detailPartner ? (
        <PartnerDetailDrawer
          partnerId={detailPartner.id}
          fallbackName={detailPartner.name}
          onClose={() => setDetailPartner(null)}
          onSettled={() => { void loadPartners(); }}
          showToast={showToast}
        />
      ) : null}
    </div>
  );
}
