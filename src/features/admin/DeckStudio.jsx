/**
 * RankVolt Admin Studio 2.0 — Flashcard Deck Deployer + Manager (Phase 4).
 * Drop/paste JSON (single or bulk), strict validation, live preview,
 * Free/Pro toggle, publish toggle, delete — backed by public.flashcard_decks.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Upload, FileJson, CheckCircle2, XCircle, Copy, Eye, EyeOff, Trash2, Layers, Lock } from 'lucide-react';
import { validateDeckJson, templateToString } from './adminTemplates.js';
import { saveDeck, fetchAllDecks, setDeckPublished, setDeckFree, deleteDeck } from '../../data/decks.js';
import { playTick, playSuccess } from '../../shared/sound.js';
import { EXAMS, SYLLABUS_SUMMARY } from '../../core/exams.js';

async function copySafe(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function DeckStudio({ showToast, validExamIds = [] }) {
  const [examId, setExamId] = useState('aai-je-atc');
  const [raw, setRaw] = useState('');
  const [busy, setBusy] = useState(false);
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const validation = useMemo(() => validateDeckJson(raw, validExamIds), [raw, validExamIds]);
  const previewDecks = validation.valid && Array.isArray(validation.data) ? validation.data : [];

  const reload = useCallback(async () => {
    setLoading(true);
    const list = await fetchAllDecks();
    setDecks(list);
    setLoading(false);
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { playTick(); setRaw(String(reader.result || '')); };
    reader.readAsText(file);
  };

  const handleDeploy = async () => {
    if (!validation.valid || busy) return;
    setBusy(true);
    try {
      let saved = 0;
      for (const deck of validation.data) {
        const res = await saveDeck({
          ...deck,
          // Deploy is an explicit publish action; malformed/false flags stay draft.
          is_published: deck.is_published === undefined ? true : deck.is_published === true,
        });
        if (!res.ok) throw new Error(res.error || 'Save failed');
        saved += 1;
      }
      playSuccess();
      showToast?.(`Deployed ${saved} deck${saved === 1 ? '' : 's'} — students see them after cache refresh.`, 'success');
      setRaw('');
      await reload();
    } catch (err) {
      showToast?.(`Deploy failed: ${err?.message || 'unknown error'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (deck, kind, value) => {
    const res = kind === 'published' ? await setDeckPublished(deck, value) : await setDeckFree(deck, value);
    if (res.ok) {
      playTick();
      showToast?.(kind === 'published' ? (value ? 'Deck published' : 'Deck unpublished') : (value ? 'Deck is now FREE' : 'Deck is now PRO'), 'success');
      await reload();
    } else {
      showToast?.(`Update failed: ${res.error || 'error'}`, 'error');
    }
  };

  const confirmDelete = async (deck) => {
    const res = await deleteDeck(deck);
    if (res.ok) {
      showToast?.('Deck deleted', 'success');
      setConfirmDeleteId(null);
      await reload();
    } else {
      showToast?.(`Delete failed: ${res.error || 'error'}`, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rk-surface p-5 space-y-4">
        <label className="block text-xs font-extrabold">Target Exam<select aria-label="Target Exam" value={examId} onChange={(e) => setExamId(e.target.value)} className="rk-input mt-1 w-full rounded-xl px-3 py-2">{EXAMS.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}</select></label>
        <p className="text-xs font-bold text-[var(--rk-muted)]">{(SYLLABUS_SUMMARY[examId]?.subjects || []).map((subject) => subject.name).join(' · ')}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold flex items-center gap-2">
            <Layers size={17} aria-hidden="true" /> Flashcard Deck Deployer
          </h2>
          <button
            type="button"
            onClick={async () => { playTick(); const sample = JSON.parse(templateToString('deck')); const subject = SYLLABUS_SUMMARY[examId]?.subjects?.[0]?.name || 'General'; sample.exam_id = examId; sample.subject = subject; sample.chapter = `${examId}-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-1`; const ok = await copySafe(JSON.stringify(sample, null, 2)); showToast?.(ok ? 'Exam-specific sample deck JSON copied' : 'Copy failed — select manually', ok ? 'success' : 'error'); }}
            className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Copy size={13} aria-hidden="true" /> Copy Sample JSON Template
          </button>
        </div>
        <p className="text-xs font-bold text-[var(--rk-muted)]">
          One deck or a bulk array. Each card: front/back (string or {'{en, hi}'}). Set <strong>is_free</strong> explicitly to make a deck free; missing flags stay paid.
        </p>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}
          className="block rk-input rounded-2xl p-4 text-center cursor-pointer border-2 border-dashed border-[var(--rk-border-strong)]"
        >
          <input
            type="file"
            aria-label="Upload flashcard deck JSON"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }}
          />
          <span className="flex flex-col items-center gap-1 text-xs font-bold">
            <span className="flex items-center gap-2"><Upload size={15} aria-hidden="true" /> Drop deck JSON here or click to browse</span>
            <span className="text-xs font-semibold text-[var(--rk-muted)]">flashcard_decks · formula / vocab / gk categories</span>
          </span>
        </label>

        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={10}
          spellCheck={false}
          aria-label="Paste flashcard deck JSON"
          placeholder='Paste deck JSON: { "slug": "afcat-formula-sprint", "exam_id": "afcat", "title": "...", "cards": [{ "front": "...", "back": "..." }] }'
          className="rk-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed resize-y"
        />

        {raw.trim() && (
          <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2 ${validation.valid ? 'pill-mint' : 'pill-coral'}`} role="status">
            {validation.valid ? <CheckCircle2 size={16} className="shrink-0" /> : <XCircle size={16} className="shrink-0" />}
            <span>{validation.valid ? `${previewDecks.length} deck${previewDecks.length === 1 ? '' : 's'} valid — ${previewDecks.reduce((a, d) => a + d.cards.length, 0)} cards ready` : validation.error}</span>
          </div>
        )}

        {validation.valid && previewDecks.length > 0 && (
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1" aria-label="Deck preview">
            {previewDecks.map((d) => (
              <div key={`${d.exam_id}-${d.slug}`} className="rk-inset rounded-2xl p-3.5 space-y-1.5">
                <p className="text-xs font-extrabold flex items-center gap-2 flex-wrap">
                  {d.title}
                  <span className="rk-chip-soft" style={{ minHeight: 24, fontSize: 12 }}>{d.exam_id}</span>
                  <span className="rk-chip-soft" data-active={d.is_free === true ? 'true' : undefined} style={{ minHeight: 24, fontSize: 12 }}>{d.is_free === true ? 'FREE' : 'PRO'}</span>
                </p>
                <p className="text-xs font-semibold text-[var(--rk-muted)]">{d.cards.length} cards · {d.category || 'formula'} · first: {typeof d.cards[0].front === 'string' ? d.cards[0].front : d.cards[0].front?.en}</p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={!validation.valid || busy}
          onClick={() => { void handleDeploy(); }}
          className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[50px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-45"
        >
          <FileJson size={16} aria-hidden="true" />
          {busy ? 'Deploying…' : previewDecks.length > 1 ? `Deploy All ${previewDecks.length} Decks to Supabase` : 'Deploy Deck to Supabase'}
        </button>
      </div>

      <div className="rk-surface p-5 space-y-3">
        <h2 className="font-display text-base font-extrabold">Deck Manager</h2>
        {loading ? (
          <p className="text-xs font-bold text-[var(--rk-muted)]" aria-busy="true">Loading decks…</p>
        ) : decks.length === 0 ? (
          <p className="rk-inset rounded-2xl p-4 text-xs font-bold text-[var(--rk-muted)]">
            No decks yet. Deploy your first one above — try the sample template.
          </p>
        ) : (
          <div className="space-y-2">
            {decks.map((deck) => (
              <div key={deck.id} className="rk-inset rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
                <div className="flex-1 min-w-[160px]">
                  <p className="text-sm font-extrabold break-words">{deck.title}</p>
                  <p className="text-xs font-bold text-[var(--rk-muted)]">
                    {deck.exam_id} · {deck.cards?.length || 0} cards · v{deck.version || 1}{deck.is_free === true ? ' · FREE' : ' · PRO'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { void toggle(deck, 'published', deck.is_published !== true); }}
                  aria-pressed={deck.is_published === true}
                  className={`rk-focus-ring min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 ${deck.is_published === true ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                >
                  {deck.is_published === true ? <Eye size={13} /> : <EyeOff size={13} />} {deck.is_published === true ? 'Published' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => { void toggle(deck, 'free', deck.is_free !== true); }}
                  aria-pressed={deck.is_free === true}
                  className="rk-btn-secondary rk-focus-ring min-h-[44px] px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Lock size={12} aria-hidden="true" /> {deck.is_free === true ? 'Free' : 'Pro'}
                </button>
                {confirmDeleteId === deck.id ? (
                  <button
                    type="button"
                    onClick={() => { void confirmDelete(deck); }}
                    className="rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold text-white"
                    style={{ background: 'var(--rk-danger)' }}
                  >
                    Confirm delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { playTick(); setConfirmDeleteId(deck.id); }}
                    aria-label={`Delete deck ${deck.title}`}
                    className="rk-btn-secondary rk-focus-ring min-h-[44px] w-11 rounded-full flex items-center justify-center text-[var(--rk-danger)]"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
