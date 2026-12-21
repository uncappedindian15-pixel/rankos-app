/**
 * RankVolt — Home Mission Cockpit (Phase 1 showcase screen #2).
 * Replaces UltraHomeDashboard: 5-exam switcher, today's target, pillars,
 * continue/resume — zero arcade clutter.
 */
import React from 'react';
import { Target, BookOpen, FileText, Layers, Play, Zap, Flame, Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { EXAMS, SYLLABUS_SUMMARY } from '../../core/exams.js';
import { CatalogEmptyState } from '../../design-system/primitives.jsx';
import { playTick } from '../../shared/sound.js';

export function MissionCockpit({
  appState, targetExam, catalogEmpty = false, isOwner = false,
  onOpenOwnerStudio, onOpenExam, onStartTest, onGoRevise, onResumeUnfinished,
  unfinishedTest,
}) {
  const user = appState?.user || {};
  const firstName = String(user.displayName || user.full_name || user.name || 'Aspirant').trim().split(/\s+/)[0] || 'Aspirant';
  const tests = Array.isArray(appState?.tests) ? appState.tests : [];
  const attempts = Array.isArray(appState?.attempts) ? appState.attempts : [];
  const mistakes = Array.isArray(appState?.mistakes) ? appState.mistakes : [];
  const goals = Array.isArray(appState?.dailyGoals) ? appState.dailyGoals : [];
  const activeExamId = targetExam?.id || appState?.targetExamId || null;
  const syllabus = activeExamId ? SYLLABUS_SUMMARY[activeExamId] : null;

  const pillars = [
    { icon: Layers, title: 'Chapter Blocks', sub: '20-Q sets · mastery ladder', run: () => onOpenExam?.(activeExamId, 'mock', 'chapter') },
    { icon: BookOpen, title: 'PYQ Vault', sub: 'Year & shift-wise papers', run: () => onOpenExam?.(activeExamId, 'pyq') },
    { icon: FileText, title: 'Full Mock', sub: 'Real CBT exam hall', run: () => onOpenExam?.(activeExamId, 'mock', 'full') },
    { icon: Target, title: 'Short Notes', sub: 'Formula & trap sheets', run: () => onOpenExam?.(activeExamId, 'notes') },
  ];

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <section aria-label="Mission briefing">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: 'var(--rk-accent)' }}>
          {targetExam ? targetExam.fullName : 'Defence & Aviation Officer Exams'}
        </p>
        <h1 className="font-display text-[26px] sm:text-3xl font-extrabold leading-tight mt-1" style={{ color: 'var(--rk-ink)' }}>
          Hello, {firstName}
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--rk-muted)' }}>
          {targetExam ? `${targetExam.tagline} — let’s make today count.` : 'Pick an exam below and start your first block.'}
        </p>
      </section>

      {/* 5-exam switcher */}
      <section aria-label="Switch exam">
        <div className="rk-exam-switcher" role="tablist" aria-label="Your five exams">
          {EXAMS.map((exam) => (
            <button
              key={exam.id}
              type="button"
              role="tab"
              aria-selected={exam.id === activeExamId}
              data-active={exam.id === activeExamId ? 'true' : undefined}
              onClick={() => { playTick(); onOpenExam?.(exam.id, 'mock', 'chapter'); }}
              className="rk-exam-chip rk-focus-ring"
            >
              {exam.short}
            </button>
          ))}
        </div>
        {syllabus ? (
          <p className="text-[11px] font-bold px-1" style={{ color: 'var(--rk-muted)' }}>
            {syllabus.subjects.length} subjects · {syllabus.totalChapters} chapters · {syllabus.note}
          </p>
        ) : null}
      </section>

      {/* Unfinished paper resume */}
      {unfinishedTest ? (
        <section className="rk-raised p-4 flex items-center gap-3" aria-label="Unfinished paper">
          <span className="rk-inset w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-accent)' }} aria-hidden="true"><Zap size={19} /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-extrabold truncate" style={{ color: 'var(--rk-ink)' }}>Unfinished paper waiting</p>
            <p className="text-[11px] truncate" style={{ color: 'var(--rk-muted)' }}>Your answers are saved — pick up exactly where you left off.</p>
          </div>
          <button type="button" onClick={() => { playTick(); onResumeUnfinished?.(); }} className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold shrink-0">
            Resume
          </button>
        </section>
      ) : null}

      {/* Study pillars */}
      <section aria-label="Study pillars" className="grid grid-cols-2 gap-3">
        {pillars.map(({ icon: Icon, title, sub, run }) => (
          <button
            key={title}
            type="button"
            onClick={() => { playTick(); run(); }}
            className="rk-press rk-focus-ring rk-raised p-4 min-h-[104px] text-left flex flex-col gap-2"
          >
            <span className="rk-inset w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-accent)' }} aria-hidden="true">
              <Icon size={18} />
            </span>
            <span>
              <span className="block text-sm font-extrabold leading-tight" style={{ color: 'var(--rk-ink)' }}>{title}</span>
              <span className="block text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--rk-muted)' }}>{sub}</span>
            </span>
          </button>
        ))}
      </section>

      {/* Today's target + stats */}
      <section className="grid sm:grid-cols-2 gap-3">
        <div className="rk-raised p-4" aria-label="Today's target">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Today&apos;s target</h2>
          <ul className="mt-3 space-y-2">
            {goals.length > 0 ? goals.map((g) => (
              <li key={g.id} className="flex items-center gap-2.5 text-sm">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={g.done ? { background: 'var(--rk-success)', color: '#fff' } : { background: 'var(--rk-surface-2)', border: '1px solid var(--rk-border)', color: 'transparent' }}
                  aria-hidden="true"
                >
                  <Check size={12} strokeWidth={3} />
                </span>
                <span className="font-bold truncate" style={{ color: g.done ? 'var(--rk-muted)' : 'var(--rk-ink)', textDecoration: g.done ? 'line-through' : 'none' }}>
                  {g.label}
                </span>
              </li>
            )) : (
              <li className="text-sm" style={{ color: 'var(--rk-muted)' }}>Your daily goals will appear here.</li>
            )}
          </ul>
        </div>

        <div className="rk-raised p-4" aria-label="Your numbers">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Your numbers</h2>
          <div className="grid grid-cols-3 gap-2 mt-3 text-center">
            <div className="rk-inset rounded-[var(--rk-r-sm)] py-3 px-1">
              <p className="font-mono-num text-lg font-extrabold leading-none" style={{ color: 'var(--rk-ink)' }}>{attempts.length}</p>
              <p className="text-[10px] font-bold mt-1" style={{ color: 'var(--rk-muted)' }}>attempts</p>
            </div>
            <div className="rk-inset rounded-[var(--rk-r-sm)] py-3 px-1">
              <p className="font-mono-num text-lg font-extrabold leading-none inline-flex items-center gap-1" style={{ color: 'var(--rk-ink)' }}>
                <Flame size={15} style={{ color: 'var(--rk-gold, #B8862D)' }} aria-hidden="true" />{appState?.streakDays || 0}
              </p>
              <p className="text-[10px] font-bold mt-1" style={{ color: 'var(--rk-muted)' }}>day streak</p>
            </div>
            <button type="button" onClick={() => { playTick(); onGoRevise?.(); }} className="rk-inset rk-press rk-focus-ring rounded-[var(--rk-r-sm)] py-3 px-1 text-center" aria-label={`Mistake Vault, ${mistakes.length} questions`}>
              <p className="font-mono-num text-lg font-extrabold leading-none inline-flex items-center gap-1" style={{ color: mistakes.length > 0 ? 'var(--rk-danger)' : 'var(--rk-ink)' }}>
                <AlertTriangle size={14} aria-hidden="true" />{mistakes.length}
              </p>
              <p className="text-[10px] font-bold mt-1" style={{ color: 'var(--rk-muted)' }}>in vault</p>
            </button>
          </div>
          <p className="text-[11px] font-bold mt-3 text-right" style={{ color: 'var(--rk-muted)' }}>
            {Number(appState?.xp || 0).toLocaleString('en-IN')} XP earned
          </p>
        </div>
      </section>

      {/* Catalog / next papers */}
      <section className="rk-raised p-4 sm:p-5" aria-label="Papers for your exam">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>
            {targetExam ? `${targetExam.name} papers` : 'Your papers'}
          </h2>
          {activeExamId ? (
            <button type="button" onClick={() => { playTick(); onOpenExam?.(activeExamId, 'mock', 'chapter'); }} className="rk-focus-ring rounded-full text-xs font-extrabold inline-flex items-center gap-1 min-h-[44px] px-2" style={{ color: 'var(--rk-accent)' }}>
              Open workspace <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {tests.length === 0 ? (
          <CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} />
        ) : (
          <ul className="mt-3 space-y-2">
            {tests.slice(0, 5).map((test) => (
              <li key={test.id} className="rk-inset rounded-[var(--rk-r-md)] px-4 py-3 flex items-center gap-3">
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-extrabold truncate" style={{ color: 'var(--rk-ink)' }}>{test.title}</span>
                  <span className="block text-[11px]" style={{ color: 'var(--rk-muted)' }}>
                    {[test.subject, test.chapter, test.total_questions ? `${test.total_questions} Qs` : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => { playTick(); onStartTest?.(test, 'timed'); }}
                  className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Play size={14} aria-hidden="true" /> Start
                </button>
              </li>
            ))}
          </ul>
        )}
        {catalogEmpty && tests.length === 0 ? null : null}
      </section>
    </div>
  );
}
