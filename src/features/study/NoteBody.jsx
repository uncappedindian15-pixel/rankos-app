/**
 * Body of one short note. Fields may be a string, { en, hi }, or the older *_hi siblings.
 * Optional extras: exam_lens, section.evidence / table / example, quick_check.
 * `**text**` marks a key term. Block labels follow the reading language.
 */
import { AlertTriangle, BookMarked, Brain, Lightbulb, PencilLine, Target } from 'lucide-react';
import { RichMathText, getBilingualText } from '../../shared/content.jsx';

const LABELS = {
  en: { lens: 'What the exam asks', summary: '30-Second Revision', key: 'Must Remember', example: 'Solved Example', trick: 'Short Trick', trap: 'Exam Trap', check: 'Test Yourself', checkHint: 'Answer in your mind first, then tap to check.' },
  hi: { lens: 'परीक्षा में क्या पूछा जाता है', summary: '30 सेकंड में दोहराएँ', key: 'ज़रूर याद रखें', example: 'हल किया हुआ उदाहरण', trick: 'आसान तरकीब', trap: 'परीक्षा का जाल', check: 'खुद को परखें', checkHint: 'पहले मन में उत्तर सोचें, फिर दबाकर देखें।' },
};
const EVIDENCE = {
  official: { en: 'Seen in official model paper', hi: 'आधिकारिक मॉडल पेपर में आया' },
  afcat: { en: 'Seen in AFCAT 2026', hi: 'AFCAT 2026 में आया' },
  syllabus: { en: 'In the syllabus', hi: 'पाठ्यक्रम में शामिल' },
};

function Rich({ text }) {
  return String(text || '').split(/(\*\*[^*\n]+\*\*)/).map((part, i) => (
    part.startsWith('**') && part.endsWith('**') && part.length > 4
      ? <strong key={i} className="font-extrabold text-[var(--rk-ink)]"><RichMathText text={part.slice(2, -2)} /></strong>
      : <RichMathText key={i} text={part} />
  ));
}

function BlockLabel({ icon: Icon, children, color, hi }) {
  return (
    <p className={`flex items-center gap-1.5 font-extrabold ${hi ? 'font-hi text-xs' : 'text-[10px] font-mono-num uppercase tracking-[0.16em]'}`} style={{ color }}>
      <Icon size={13} aria-hidden="true" /> {children}
    </p>
  );
}

function NoteTable({ table, pick }) {
  if (!Array.isArray(table?.rows) || table.rows.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-[14px] border border-[var(--rk-border-strong)]">
      <table className="w-full text-left text-xs sm:text-sm [&_*]:[overflow-wrap:normal] [&_*]:[word-break:normal]">
        {Array.isArray(table.head) ? (
          <thead className="bg-[var(--rk-surface-2)] text-[var(--rk-ink)]">
            <tr>{table.head.map((h, i) => <th key={i} scope="col" className="px-2.5 py-2 font-extrabold"><Rich text={pick(h)} /></th>)}</tr>
          </thead>
        ) : null}
        <tbody>
          {table.rows.map((row, ri) => (
            <tr key={ri} className="border-t border-[var(--rk-border)]">
              {row.map((cell, ci) => (
                <td key={ci} className={`px-2.5 py-2 align-top ${ci === 0 ? 'font-bold text-[var(--rk-ink)]' : 'font-medium text-[var(--rk-ink-2)]'}`}><Rich text={pick(cell)} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NoteBody({ note, lang = 'en', hideTricks = false }) {
  const hi = lang === 'hi';
  const L = LABELS[hi ? 'hi' : 'en'];
  const font = hi ? 'font-hi' : '';
  const pick = (value, hiValue) => getBilingualText((hi && hiValue) || value, lang);
  const lens = pick(note.exam_lens);
  const summary = pick(note.summary, note.summary_hi);
  const sections = Array.isArray(note.sections) ? note.sections : [];
  const checks = Array.isArray(note.quick_check) ? note.quick_check : [];

  return (
    <>
      {lens ? (
        <div className={`rk-surface p-4 sm:p-5 space-y-2 ${font}`}>
          <BlockLabel icon={Target} color="var(--rk-accent)" hi={hi}>{L.lens}</BlockLabel>
          <div className="text-sm font-medium leading-relaxed text-[var(--rk-ink-2)] whitespace-pre-line"><Rich text={lens} /></div>
        </div>
      ) : null}

      {summary ? (
        <div className={`rk-surface p-4 sm:p-5 space-y-2 border-l-4 border-l-[var(--rk-accent)] ${font}`}>
          <BlockLabel icon={BookMarked} color="var(--rk-accent)" hi={hi}>{L.summary}</BlockLabel>
          <div className="text-sm font-medium leading-relaxed text-[var(--rk-ink)] whitespace-pre-line"><Rich text={summary} /></div>
        </div>
      ) : null}

      {sections.map((sec, idx) => {
        const title = pick(sec.heading || sec.title, sec.heading_hi || sec.title_hi);
        const concept = pick(sec.core_concept || sec.content, sec.core_concept_hi || sec.content_hi);
        const list = (single, legacy, legacyHi) => [single, ...((hi && legacyHi) || legacy || [])].map((v) => pick(v)).filter(Boolean);
        const tricks = list(sec.short_trick, sec.tricks, sec.tricks_hi);
        const traps = list(sec.exam_trap, sec.pyq_traps, sec.pyq_traps_hi);
        const evidence = EVIDENCE[sec.evidence];
        const exampleQ = pick(sec.example?.q);
        const exampleA = pick(sec.example?.a);
        const rawImg = typeof sec.image_url === 'string' ? sec.image_url.trim() : '';
        const imageUrl = rawImg && /^(data:image\/(svg\+xml|png|jpeg|webp);base64,|https:\/\/)/i.test(rawImg) ? rawImg : '';
        const diagramCaption = pick(sec.diagram_caption);

        return (
          <section key={idx} className={`rk-surface p-4 sm:p-5 space-y-3.5 ${font}`}>
            <div className="flex items-start gap-2.5">
              <span className="w-7 h-7 rounded-[10px] rk-pill-accent flex items-center justify-center font-mono-num text-[11px] font-black shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <h3 className={`font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] ${font}`}>{title || `Concept ${idx + 1}`}</h3>
                {evidence ? <p className="text-[11px] font-bold text-[var(--rk-muted)]">{evidence[hi ? 'hi' : 'en']}</p> : null}
              </div>
            </div>

            {concept ? (
              <div className="text-sm font-medium leading-relaxed text-[var(--rk-ink-2)] whitespace-pre-line"><Rich text={concept} /></div>
            ) : null}

            <NoteTable table={sec.table} pick={pick} />

            {imageUrl ? (
              <figure className="rounded-[14px] border border-[var(--rk-border-strong)] bg-white p-3 space-y-2">
                <img
                  src={imageUrl}
                  alt={diagramCaption || title || `Diagram ${idx + 1}`}
                  className="mx-auto max-h-[260px] w-auto object-contain"
                  loading="lazy"
                />
                {diagramCaption ? (
                  <figcaption className="text-center text-xs font-semibold text-slate-600">
                    <Rich text={diagramCaption} />
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            {Array.isArray(sec.formulas) && sec.formulas.length > 0 ? (
              <div className="rk-surface-sunken p-4 space-y-2 border border-[var(--rk-accent-border)]">
                <BlockLabel icon={BookMarked} color="var(--rk-accent)" hi={hi}>{L.key}</BlockLabel>
                {sec.formulas.map((f, fi) => (
                  <div key={fi} className="text-sm font-medium text-[var(--rk-ink)]"><Rich text={pick(f) || f?.formula || f?.text || ''} /></div>
                ))}
              </div>
            ) : null}

            {exampleQ && exampleA ? (
              <div className="rounded-[18px] p-4 space-y-1.5 border border-[var(--rk-border-strong)]">
                <BlockLabel icon={PencilLine} color="var(--rk-accent)" hi={hi}>{L.example}</BlockLabel>
                <div className="text-sm font-bold text-[var(--rk-ink)] whitespace-pre-line"><Rich text={exampleQ} /></div>
                <div className="text-sm font-medium leading-relaxed text-[var(--rk-ink-2)] whitespace-pre-line"><Rich text={exampleA} /></div>
              </div>
            ) : null}

            {!hideTricks && tricks.length > 0 ? (
              <div className="rounded-[18px] p-4 space-y-1.5 border" style={{ backgroundColor: 'var(--rk-gold-soft)', borderColor: 'var(--rk-gold-border)' }}>
                <BlockLabel icon={Lightbulb} color="var(--rk-gold-ink)" hi={hi}>{L.trick}</BlockLabel>
                {tricks.map((text, i) => (
                  <div key={i} className="text-sm font-medium leading-relaxed text-[var(--rk-ink)] whitespace-pre-line"><Rich text={text} /></div>
                ))}
              </div>
            ) : null}

            {traps.length > 0 ? (
              <div className="rounded-[18px] p-4 space-y-1.5 border" style={{ backgroundColor: 'var(--rk-danger-soft)', borderColor: 'var(--rk-danger-border)' }}>
                <BlockLabel icon={AlertTriangle} color="var(--rk-danger-ink)" hi={hi}>{L.trap}</BlockLabel>
                {traps.map((text, i) => (
                  <div key={i} className="text-sm font-medium leading-relaxed text-[var(--rk-ink)] whitespace-pre-line"><Rich text={text} /></div>
                ))}
              </div>
            ) : null}
          </section>
        );
      })}

      {checks.length > 0 ? (
        <section className={`rk-surface p-4 sm:p-5 space-y-3 ${font}`}>
          <BlockLabel icon={Brain} color="var(--rk-accent)" hi={hi}>{L.check}</BlockLabel>
          <p className="text-xs font-semibold text-[var(--rk-muted)]">{L.checkHint}</p>
          {checks.map((c, i) => (
            <details key={`${note.id}-${i}`} className="rk-surface-sunken rounded-[14px] border border-[var(--rk-border)]">
              <summary className="cursor-pointer px-3.5 py-3 text-sm font-bold text-[var(--rk-ink)]"><Rich text={pick(c.q)} /></summary>
              <div className="px-3.5 pb-3 text-sm font-semibold text-[var(--rk-accent)] whitespace-pre-line"><Rich text={pick(c.a)} /></div>
            </details>
          ))}
        </section>
      ) : null}
    </>
  );
}
