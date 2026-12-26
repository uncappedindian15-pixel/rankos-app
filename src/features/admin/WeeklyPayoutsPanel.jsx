import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Copy,
  Check,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { PARTNER_MIN_PAYOUT_INR } from '../../core/growth.js';
import { fetchAdminPartners, adminSettlePartnerPayout } from '../../data/growthService.js';
import { PartnerDetailDrawer } from './PartnerDetailDrawer.jsx';
import { playTick, playSuccess } from '../../shared/sound.js';

export function WeeklyPayoutsPanel({ showToast }) {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [utrByPartner, setUtrByPartner] = useState({});
  const [noteByPartner, setNoteByPartner] = useState({});
  const [settlingId, setSettlingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [detailPartner, setDetailPartner] = useState(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminPartners();
    if (res.ok) {
      setPartners(res.rows);
    } else {
      showToast?.(res.error || 'Could not load payout queue.', 'error');
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const duePartners = useMemo(() => (
    partners
      .filter((p) => Number(p.pending_payout) > 0)
      .sort((a, b) => Number(b.pending_payout) - Number(a.pending_payout))
  ), [partners]);

  const readyTotal = useMemo(
    () => duePartners.filter((p) => Number(p.pending_payout) >= PARTNER_MIN_PAYOUT_INR).reduce((sum, p) => sum + Number(p.pending_payout), 0),
    [duePartners]
  );

  const copyUpi = async (partner) => {
    if (!partner.upi_id) return;
    try {
      await navigator.clipboard.writeText(partner.upi_id);
      setCopiedId(partner.id);
      playSuccess();
      showToast?.(`UPI ID ${partner.upi_id} copied!`, 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast?.('Could not copy UPI ID.', 'info');
    }
  };

  const handleSettle = async (partner) => {
    const utr = String(utrByPartner[partner.id] || '').trim();
    const note = String(noteByPartner[partner.id] || '').trim();
    if (!utr) {
      showToast?.('Enter the bank / UPI UTR Reference Number first.', 'error');
      return;
    }
    if (!partner.upi_id) {
      showToast?.('Partner has not saved a UPI ID yet.', 'error');
      return;
    }

    setSettlingId(partner.id);
    playTick();
    try {
      const res = await adminSettlePartnerPayout({
        partnerId: partner.id,
        utrNumber: utr,
        adminNote: note,
      });
      if (res.ok) {
        playSuccess();
        showToast?.(
          `Settled ₹${res.data?.amount || partner.pending_payout} to ${partner.partner_name} (UTR: ${utr})!`,
          'success'
        );
        setUtrByPartner((prev) => ({ ...prev, [partner.id]: '' }));
        setNoteByPartner((prev) => ({ ...prev, [partner.id]: '' }));
        await loadQueue();
      } else {
        showToast?.(res.error || 'Settlement failed.', 'error');
      }
    } finally {
      setSettlingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rk-surface p-5 space-y-4" aria-label="Weekly Sunday payout queue">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold flex items-center gap-2">
              <Wallet size={17} aria-hidden="true" /> Weekly Sunday UPI Payout Queue
            </h2>
            <p className="text-xs font-semibold text-[var(--rk-muted)] mt-0.5">
              Partners with pending balance ≥ ₹{PARTNER_MIN_PAYOUT_INR} are highlighted ready for Sunday settlement.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rk-pill-gold px-3 py-1 rounded-full text-xs font-mono-num font-black">
              Ready Total: ₹{readyTotal.toLocaleString('en-IN')}
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => { playTick(); void loadQueue(); }}
              className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {loading && duePartners.length === 0 ? (
          <p className="text-xs font-bold text-[var(--rk-muted)]">Loading payout queue…</p>
        ) : duePartners.length === 0 ? (
          <div className="rk-inset rounded-2xl p-6 text-center space-y-1">
            <p className="text-sm font-extrabold text-[var(--rk-ink)]">All caught up!</p>
            <p className="text-xs font-semibold text-[var(--rk-muted)]">
              No partners currently have unpaid pending commissions.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {duePartners.map((partner) => {
              const ready = Number(partner.pending_payout) >= PARTNER_MIN_PAYOUT_INR;
              const busy = settlingId === partner.id;
              return (
                <div
                  key={partner.id}
                  className={`rk-inset rounded-2xl p-4 space-y-3 border ${
                    ready ? 'border-emerald-500/45' : 'border-[var(--rk-border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm font-extrabold text-[var(--rk-ink)]">{partner.partner_name}</p>
                        <span className="rk-pill-gold px-2 py-0.5 rounded-full text-xs font-mono-num font-black">
                          {partner.partner_code}
                        </span>
                        {ready ? (
                          <span className="pill-mint px-2.5 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
                            <Sparkles size={10} /> Ready for Sunday Payout
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--rk-surface-2)] text-[var(--rk-muted)]">
                            Below ₹{PARTNER_MIN_PAYOUT_INR} threshold
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono-num text-[var(--rk-muted)]">
                        {partner.user_email} · {partner.total_sales} verified sales
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono-num text-xl font-black text-[var(--rk-ink)]">
                        ₹{Number(partner.pending_payout).toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-[var(--rk-muted)]">Pending commission</p>
                    </div>
                  </div>

                  {/* UPI Copy Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    {partner.upi_id ? (
                      <>
                        <code className="rounded-xl px-3 py-1.5 text-xs font-mono-num font-extrabold bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-[var(--rk-ink)]">
                          {partner.upi_id}
                        </code>
                        <button
                          type="button"
                          onClick={() => { void copyUpi(partner); }}
                          className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                        >
                          {copiedId === partner.id ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedId === partner.id ? 'Copied UPI' : 'Copy UPI ID'}</span>
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-amber-500 inline-flex items-center gap-1">
                        <AlertTriangle size={13} /> Partner has not added a UPI ID yet
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => { playTick(); setDetailPartner({ id: partner.id, name: partner.partner_name }); }}
                      aria-label={`Open full detail and UPI pay link for ${partner.partner_name}`}
                      className="rk-btn-secondary min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Wallet size={12} /> Full detail &amp; pay
                    </button>
                  </div>

                  {/* UTR + Admin Note + Mark as Paid */}
                  <div className="grid sm:grid-cols-12 gap-2.5 items-center">
                    <input
                      type="text"
                      value={utrByPartner[partner.id] || ''}
                      onChange={(e) => setUtrByPartner((prev) => ({ ...prev, [partner.id]: e.target.value }))}
                      placeholder="Enter UPI UTR / Reference #"
                      aria-label={`UTR for ${partner.partner_code}`}
                      className="sm:col-span-5 rk-input rounded-xl px-3 py-2 text-xs font-mono-num font-bold"
                    />
                    <input
                      type="text"
                      value={noteByPartner[partner.id] || ''}
                      onChange={(e) => setNoteByPartner((prev) => ({ ...prev, [partner.id]: e.target.value }))}
                      placeholder="Optional note (e.g. Sunday batch)"
                      aria-label={`Admin note for ${partner.partner_code}`}
                      className="sm:col-span-4 rk-input rounded-xl px-3 py-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      disabled={busy || !partner.upi_id}
                      onClick={() => { void handleSettle(partner); }}
                      className="sm:col-span-3 rk-btn-primary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
                    >
                      {busy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                      <span>{busy ? 'Settling…' : 'Mark as Paid'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {detailPartner ? (
        <PartnerDetailDrawer
          partnerId={detailPartner.id}
          fallbackName={detailPartner.name}
          onClose={() => setDetailPartner(null)}
          onSettled={() => { void loadQueue(); }}
          showToast={showToast}
        />
      ) : null}
    </div>
  );
}
