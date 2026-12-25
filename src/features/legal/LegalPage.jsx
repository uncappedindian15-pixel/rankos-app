import { useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { LEGAL_CONFIG, LEGAL_DOC_IDS, LEGAL_DOCS, LEGAL_PATHS, getLegalDoc } from '../../core/legal.js';
import { RankVoltLogo } from '../../ultra/motion.jsx';
import { playTick } from '../../shared/sound.js';

/**
 * Readable legal document body — shared by the public /privacy-policy,
 * /terms-of-service, /refund-policy pages and the in-app legal modal.
 * Big text, clear headings and a plain-words summary so students are
 * never confused about data, payments or refunds.
 */
export function LegalDocContent({ docId = 'privacy', compact = false }) {
  const doc = getLegalDoc(docId);
  return (
    <div className="legal-doc space-y-6">
      <div
        className="rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--rk-accent-soft)',
          borderColor: 'var(--rk-accent-border)',
        }}
      >
        <p className="text-sm font-extrabold text-[var(--rk-ink)] flex items-center gap-2">
          <CheckCircle2 size={16} className="text-[var(--rk-accent)] shrink-0" />
          In simple words
        </p>
        <ul className="mt-2.5 space-y-2">
          {doc.summary.map((line) => (
            <li key={line} className="text-sm leading-relaxed text-[var(--rk-ink-2)] flex gap-2">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--rk-accent)] shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      {!compact && (
        <p className="text-xs font-semibold text-[var(--rk-muted)]">
          Effective {LEGAL_CONFIG.effectiveDate} · Last updated {LEGAL_CONFIG.lastUpdated} · RankVolt, India
        </p>
      )}

      {doc.sections.map((section) => (
        <section key={section.heading} className="space-y-2">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--rk-ink)] leading-snug">
            {section.heading}
          </h3>
          {section.paragraphs.map((para, idx) => (
            <p key={`${section.heading}-${idx}`} className="text-sm sm:text-[15px] leading-relaxed text-[var(--rk-ink-2)]">
              {para}
            </p>
          ))}
          {Array.isArray(section.bullets) && section.bullets.length > 0 ? (
            <ul className="space-y-1.5 pl-1">
              {section.bullets.map((item) => (
                <li key={item} className="text-sm sm:text-[15px] leading-relaxed text-[var(--rk-ink-2)] flex gap-2">
                  <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}

/**
 * Public, login-free legal page (URLs: /privacy-policy, /terms-of-service,
 * /refund-policy). Payment gateways, app stores and students can open these
 * without signing in. Tab taps also update the URL so links are shareable.
 */
export function LegalPage({ initialDoc = 'privacy', isDark = false, onBackHome }) {
  const [docId, setDocId] = useState(LEGAL_DOC_IDS.includes(initialDoc) ? initialDoc : 'privacy');
  const doc = useMemo(() => getLegalDoc(docId), [docId]);

  const selectDoc = (next) => {
    playTick();
    setDocId(next);
    try {
      window.history.replaceState(window.history.state, '', LEGAL_PATHS[next] || '/');
    } catch {
      // history unavailable (embedded webview) — in-page state still changes
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="rankvolt-root min-h-[100dvh] w-full" data-theme={isDark ? 'dark' : 'light'}>
      <header className="sticky top-0 z-30 backdrop-blur-2xl border-b border-[var(--rk-border)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { playTick(); onBackHome?.(); }}
            className="rk-btn-secondary min-h-[40px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft size={14} /> <span>RankVolt Home</span>
          </button>
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-[9px] flex items-center justify-center border overflow-hidden shrink-0"
              style={{ background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)', borderColor: 'rgba(230,190,115,0.42)' }}>
              <RankVoltLogo size={30} alt="RankVolt" />
            </span>
            <span className="font-display text-sm font-extrabold tracking-[0.14em] text-[var(--rk-ink)] truncate">RANKVOLT</span>
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-16">
        <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-3">
          <span className="rk-pill-gold inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.16em]">
            <ShieldCheck size={12} /> Legal · RankVolt
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--rk-ink)] leading-[1.08]">
            {doc.title}
          </h1>
          <p className="text-base text-[var(--rk-muted)] leading-relaxed">{doc.subtitle}</p>
        </m.div>

        <div aria-label="Legal documents" className="flex flex-wrap gap-2" role="tablist">
          {LEGAL_DOC_IDS.map((id) => {
            const active = docId === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectDoc(id)}
                className={`min-h-[44px] px-4 rounded-full text-sm font-extrabold border transition-all ${
                  active ? 'rk-btn-primary border-transparent' : 'rk-btn-secondary'
                }`}
              >
                {LEGAL_DOCS[id].title}
              </button>
            );
          })}
        </div>

        <article className="rk-surface p-5 sm:p-8" aria-label={doc.title}>
          <LegalDocContent docId={docId} />
        </article>

        <div className="rk-surface p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-[var(--rk-ink)]">Questions? We are here to help.</p>
            <p className="text-sm text-[var(--rk-muted)] mt-0.5">Write from your registered email — we reply within 15 working days.</p>
          </div>
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}?subject=${encodeURIComponent(`RankVolt ${doc.title} — question`)}`}
            className="rk-btn-primary min-h-[48px] px-5 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Mail size={15} /> Email RankVolt
          </a>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-semibold text-[var(--rk-muted)] pt-2">
          {LEGAL_DOC_IDS.map((id) => (
            <button key={id} type="button" onClick={() => selectDoc(id)} className="underline underline-offset-4 hover:text-[var(--rk-ink)]">
              {LEGAL_DOCS[id].title}
            </button>
          ))}
        </footer>
      </main>
    </div>
  );
}
