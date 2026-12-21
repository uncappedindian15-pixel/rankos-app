/**
 * RankVolt — Home Mission Cockpit (Phase 1 showcase screen #2).
 * Replaces UltraHomeDashboard: 5-exam switcher, today's target, pillars,
 * continue/resume — zero arcade clutter.
 */

import { Target, BookOpen, FileText, Layers, Play, Zap, Flame, Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';
import { CatalogEmptyState } from '../../design-system/primitives.jsx';
import { playTick } from '../../shared/sound.js';

export function MissionCockpit({
  appState, setAppState, targetExam, catalogEmpty = false, isOwner = false,
  onOpenOwnerStudio, onOpenExam, onStartTest, onGoRevise, onResumeUnfinished,
  unfinishedTest,
}) {
  const user = appState?.user || {};
  const firstName = String(user.displayName || user.full_name || user.name || 'Aspirant').trim().split(/\s+/)[0] || 'Aspirant';
  const tests = Array.isArray(appState?.tests) ? appState.tests : [];
  const attempts = Array.isArray(appState?.attempts) ? appState.attempts : [];
  const mistakes = Array.isArray(appState?.mistakes) ? appState.mistakes : [];
  const rawGoals = Array.isArray(appState?.dailyGoals) ? appState.dailyGoals : [];
  const goalSpecs = [
    { id: 'g1', label: 'Complete 1 × 20-Q Chapter Block', action: () => onOpenExam?.(activeExamId, 'mock', 'chapter') },
    { id: 'g2', label: 'Review 10 Flashcards (or 1 Short Note)', action: () => onOpenExam?.(activeExamId, 'cards') },
    { id: 'g3', label: 'Clear Pending Mistakes (or 10 min Practice)', action: () => mistakes.length ? onGoRevise?.() : onOpenExam?.(activeExamId, 'mock', 'chapter') },
  ];
  const goals = goalSpecs.map((item) => ({ ...item, done: rawGoals.find((goal) => goal.id === item.id)?.done || false }));
  const completedGoals = goals.filter((goal) => goal.done).length;
  const toggleGoal = (id, done) => {
    const now = new Date();
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const nextGoals = goals.map((goal) => ({ id: goal.id, label: goal.label, done: goal.id === id ? !done : goal.done }));
    try { window.localStorage.setItem(`rankvolt-daily-goals:${dateKey}`, JSON.stringify(nextGoals)); } catch {}
    setAppState?.((prev) => ({ ...prev, dailyGoalsDate: dateKey, dailyGoals: nextGoals }));
  };
  const activeExamId = targetExam?.id || appState?.targetExamId || null;
  const syllabus = activeExamId ? SYLLABUS_SUMMARY[activeExamId] : null;
  const examDateKey = `rankvolt-target-date:${activeExamId}`;
  const [examDate, setExamDate] = useState(() => { try { return typeof window !== 'undefined' ? window.localStorage.getItem(examDateKey) || '' : ''; } catch { return ''; } });
  useEffect(() => { try { setExamDate(window.localStorage.getItem(examDateKey) || ''); } catch { setExamDate(''); } }, [examDateKey]);
  const daysLeft = examDate ? Math.max(0, Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000)) : null;
  const solved = attempts.reduce((sum, a) => sum + Number(a.correct || 0) + Number(a.wrong || 0) + Number(a.skipped || 0), 0);
  const correct = attempts.reduce((sum, a) => sum + Number(a.correct || 0), 0);
  const accuracy = solved ? Math.round(correct / solved * 100) : 0;
  const timed = attempts.filter((a) => Number(a.avgTimeSec) > 0);
  const avgSpeed = timed.length ? Math.round(timed.reduce((sum, a) => sum + Number(a.avgTimeSec), 0) / timed.length) : 0;
  const subjectStats = (syllabus?.subjects || []).map((subject) => {
    const rows = attempts.filter((a) => a.subject === subject.name || a.exam_id === activeExamId && a.subject === subject.name);
    const q = rows.reduce((n, a) => n + Number(a.correct || 0) + Number(a.wrong || 0) + Number(a.skipped || 0), 0);
    const c = rows.reduce((n, a) => n + Number(a.correct || 0), 0);
    return { ...subject, rows, q, accuracy: q ? Math.round(c / q * 100) : 0, progress: Math.min(100, Math.round(q / Math.max(1, subject.chapters * 20) * 100)) };
  });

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

      {syllabus ? (
        <p className="text-[11px] font-bold px-1" style={{ color: 'var(--rk-muted)' }}>
          {syllabus.subjects.length} subjects · {syllabus.totalChapters} chapters · {syllabus.note}
        </p>
      ) : null}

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

      {!unfinishedTest ? <section className="rk-raised p-4" aria-label="Next best action"><h2 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--rk-muted)' }}>{attempts.length ? 'Next best action' : 'Start your first block'}</h2><p className="text-sm font-bold mt-2" style={{ color: 'var(--rk-ink)' }}>{mistakes.length ? `Clear ${mistakes.length} pending Mistake Vault item${mistakes.length === 1 ? '' : 's'}.` : attempts.length ? `Strengthen ${[...subjectStats].sort((a, b) => a.accuracy - b.accuracy)[0]?.name || 'your next subject'} with a 20-Q block.` : 'Start with Block 1 — your first 20 questions build your baseline.'}</p><button type="button" onClick={() => mistakes.length ? onGoRevise?.() : onOpenExam?.(activeExamId, 'mock', 'chapter')} className="rk-btn-primary mt-3 min-h-[40px] px-4 rounded-full text-xs font-extrabold">{mistakes.length ? 'Open Mistake Vault' : 'Continue to Practice'} <ArrowRight size={13} className="inline" /></button></section> : null}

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
          <div className="flex items-center justify-between gap-2"><h2 className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Today&apos;s target</h2><span className="text-xs font-extrabold" style={{ color: 'var(--rk-accent)' }}>{completedGoals}/3</span></div>
          <ul className="mt-3 space-y-2">
            {goals.map((g) => <li key={g.id} className="flex items-center gap-2 text-sm"><button type="button" aria-label={`${g.done ? 'Mark incomplete' : 'Mark complete'}: ${g.label}`} onClick={() => toggleGoal(g.id, g.done)} className="rk-focus-ring flex items-center gap-2 min-w-0 flex-1 text-left"><span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={g.done ? { background: 'var(--rk-success)', color: '#fff' } : { background: 'var(--rk-surface-2)', border: '1px solid var(--rk-border)', color: 'transparent' }} aria-hidden="true"><Check size={12} strokeWidth={3} /></span><span className="font-bold truncate" style={{ color: g.done ? 'var(--rk-muted)' : 'var(--rk-ink)', textDecoration: g.done ? 'line-through' : 'none' }}>{g.label}</span></button><button type="button" onClick={g.action} className="text-[10px] font-extrabold shrink-0" style={{ color: 'var(--rk-accent)' }}>Go →</button></li>)}
          </ul>
        </div>

        <div className="rk-raised p-4 space-y-3" aria-label="Exam countdown and readiness">
          <div className="flex items-center justify-between gap-2"><h2 className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Exam countdown &amp; readiness</h2><label className="text-[10px] font-bold">Target date <input aria-label="Target exam date" type="date" value={examDate} onChange={(event) => { setExamDate(event.target.value); try { window.localStorage.setItem(examDateKey, event.target.value); } catch {} }} className="rk-input ml-1 rounded px-2 py-1" /></label></div>
          <div className="grid grid-cols-3 gap-2 text-center"><div><strong className="block text-lg">{daysLeft ?? '—'}</strong><span className="text-[10px]">Days left</span></div><div><strong className="block text-lg">{Math.min(100, Math.round(subjectStats.reduce((sum, s) => sum + s.progress, 0) / Math.max(1, subjectStats.length)))}%</strong><span className="text-[10px]">Syllabus progress</span></div><div><strong className="block text-sm">{attempts.length ? `${Math.round(attempts.reduce((n, a) => n + Number(a.scorePct || 0), 0) / attempts.length)}% avg` : 'No mocks yet'}</strong><span className="text-[10px]">Mock readiness · 60% baseline</span></div></div>
        </div>

        <div className="rk-raised p-4" aria-label="Performance KPIs">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--rk-muted)' }}>Performance</h2><div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-center">{[['Questions solved', solved], ['Accuracy', `${accuracy}%`], ['Avg sec / question', avgSpeed], ['Study streak', `${appState?.streakDays || 0}d`]].map(([label, value]) => <div key={label} className="rk-inset rounded-xl p-3"><strong className="block text-lg">{value}</strong><span className="text-[10px]">{label}</span></div>)}</div>
        </div>

        <div className="rk-raised p-4" aria-label="Subject-wise progress preview"><h2 className="text-xs font-extrabold uppercase tracking-[0.14em] mb-3" style={{ color: 'var(--rk-muted)' }}>Subject progress</h2><div className="space-y-3">{subjectStats.map((subject) => <div key={subject.name}><div className="flex justify-between text-xs"><strong>{subject.name}</strong><span>{subject.progress}% · {subject.accuracy}% accuracy</span></div><div className="h-2 rounded-full mt-1" style={{ background: 'var(--rk-surface-2)' }}><div className="h-full rounded-full" style={{ width: `${subject.progress}%`, background: 'var(--rk-accent)' }} /></div><button type="button" onClick={() => onOpenExam?.(activeExamId, 'mock', 'chapter')} className="text-[10px] font-extrabold mt-1" style={{ color: 'var(--rk-accent)' }}>Practice {subject.name} blocks →</button></div>)}</div></div>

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
