/**
 * RankVolt Admin Studio 2.0 — Question Reports Queue (Phase 4).
 * Student typo/error flags from public.question_reports (§8.7, applied):
 * resolve / dismiss / delete in one tap. Owner-only via is_admin() RLS.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Flag, CheckCircle2, XCircle, Trash2, Inbox } from 'lucide-react';
import { getSupabase } from '../../lib/supabase.ts';
import { playTick, playSuccess } from '../../shared/sound.js';

const STATUS_FILTERS = ['open', 'resolved', 'dismissed', 'all'];

function fmtWhen(iso) {
  const d = new Date(iso || '');
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function ReportsQueue({ showToast, tests = [] }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('open');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const testTitleById = useMemo(() => {
    const map = new Map();
    for (const t of tests || []) map.set(t.id, t.title);
    return map;
  }, [tests]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const client = getSupabase();
      if (!client || typeof client.from !== 'function') {
        setReports([]);
        return;
      }
      // Range-paged (Wave 2): was a silent .limit(200) truncation keeping
      // only the newest 200 reports; now every report loads (5000 cap).
      const all = [];
      for (let from = 0; ; from += 200) {
        const { data, error } = await client
          .from('question_reports')
          .select('id,test_id,question_key,question_id,note,status,created_at,resolved_at')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + 199);
        if (error) {
          setReports([]);
          return;
        }
        all.push(...(Array.isArray(data) ? data : []));
        if (!data || data.length < 200 || all.length >= 5000) break;
      }
      setReports(all);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = reports.filter((r) => statusFilter === 'all' || r.status === statusFilter);
  const openCount = reports.filter((r) => r.status === 'open').length;

  const updateStatus = async (report, status) => {
    setBusyId(report.id);
    try {
      const client = getSupabase();
      const { error } = await client
        .from('question_reports')
        .update({ status, resolved_at: status === 'open' ? null : new Date().toISOString() })
        .eq('id', report.id);
      if (error) throw new Error(error.message);
      playSuccess();
      showToast?.(status === 'resolved' ? 'Report resolved — thank you queue cleared.' : 'Report dismissed.', 'success');
      await load();
    } catch (err) {
      showToast?.(`Update failed: ${err?.message || 'error'}`, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (report) => {
    setBusyId(report.id);
    try {
      const client = getSupabase();
      const { error } = await client.from('question_reports').delete().eq('id', report.id);
      if (error) throw new Error(error.message);
      showToast?.('Report deleted', 'success');
      setConfirmDeleteId(null);
      await load();
    } catch (err) {
      showToast?.(`Delete failed: ${err?.message || 'error'}`, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rk-surface p-5 space-y-3" aria-label="Question reports queue">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-extrabold flex items-center gap-2">
          <Flag size={17} aria-hidden="true" /> Question Reports
          {openCount > 0 ? <span className="pill-coral rk-caption font-bold px-2.5 py-1 rounded-full">{openCount} open</span> : null}
        </h2>
        <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { playTick(); setStatusFilter(s); }}
              aria-pressed={statusFilter === s}
              data-active={statusFilter === s ? 'true' : undefined}
              className="rk-exam-chip rk-focus-ring capitalize"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-xs font-bold text-[var(--rk-muted)]" aria-busy="true">Loading reports…</p>
      ) : visible.length === 0 ? (
        <div className="rk-inset rounded-2xl p-6 text-center space-y-1.5">
          <Inbox size={22} className="mx-auto" style={{ color: 'var(--rk-muted)' }} aria-hidden="true" />
          <p className="text-sm font-extrabold">No {statusFilter} reports</p>
          <p className="text-[11px] font-bold text-[var(--rk-muted)]">Student typo flags from the CBT engine land here instantly.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((r) => (
            <div key={r.id} className="rk-inset rounded-2xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rk-caption font-bold px-2.5 py-1 rounded-full ${r.status === 'open' ? 'pill-coral' : r.status === 'resolved' ? 'pill-mint' : 'rk-chip-soft'}`}>
                  {r.status}
                </span>
                <span className="text-[11px] font-bold text-[var(--rk-muted)]">{fmtWhen(r.created_at)}</span>
                <span className="flex-1" />
                <span className="font-mono-num text-[11px] font-bold text-[var(--rk-muted)] break-all">Q: {r.question_id || String(r.question_key || '').split('__').pop() || '—'}</span>
              </div>
              <p className="text-sm font-extrabold break-words">{testTitleById.get(r.test_id) || 'Unknown test'}</p>
              {r.note ? <p className="text-xs font-semibold break-words">“{r.note}”</p> : null}
              <div className="flex flex-wrap gap-2">
                {r.status !== 'resolved' ? (
                  <button
                    type="button" disabled={busyId === r.id}
                    onClick={() => { playTick(); void updateStatus(r, 'resolved'); }}
                    className="rk-btn-primary rk-press rk-focus-ring min-h-[40px] px-3.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle2 size={13} aria-hidden="true" /> Resolve
                  </button>
                ) : null}
                {r.status !== 'dismissed' ? (
                  <button
                    type="button" disabled={busyId === r.id}
                    onClick={() => { playTick(); void updateStatus(r, 'dismissed'); }}
                    className="rk-btn-secondary rk-press rk-focus-ring min-h-[40px] px-3.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <XCircle size={13} aria-hidden="true" /> Dismiss
                  </button>
                ) : null}
                {confirmDeleteId === r.id ? (
                  <button
                    type="button" disabled={busyId === r.id}
                    onClick={() => { void remove(r); }}
                    className="rk-focus-ring min-h-[40px] px-3.5 rounded-full text-[11px] font-extrabold text-white disabled:opacity-50"
                    style={{ background: 'var(--rk-danger)' }}
                  >
                    Confirm delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { playTick(); setConfirmDeleteId(r.id); }}
                    aria-label="Delete this report"
                    className="rk-btn-secondary rk-focus-ring min-h-[40px] w-10 rounded-full flex items-center justify-center text-[var(--rk-danger)]"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
