/** Compact, mobile-first mission dashboard for Defence and Aviation aspirants. */
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Check, Clock3, Layers, Play, ShieldCheck, Sparkles, Target, Zap } from 'lucide-react';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';
import { CatalogEmptyState } from '../../design-system/primitives.jsx';
import { playTick } from '../../shared/sound.js';

const PILLARS = [
  { icon: Layers, title: '20-Q Blocks', sub: 'Chapter-by-chapter mastery', action: 'blocks' },
  { icon: BookOpen, title: 'PYQ Vault', sub: 'Real papers, year-wise', action: 'pyq' },
  { icon: Target, title: 'Full Mocks', sub: 'Exam-day CBT practice', action: 'mocks' },
  { icon: Sparkles, title: 'Short Notes', sub: 'Fast chapter revision', action: 'notes' },
];

export function MissionCockpit({
  appState, setAppState, targetExam, catalogEmpty = false, isOwner = false,
  onOpenOwnerStudio, onOpenExam, onStartTest, onGoRevise, onResumeUnfinished,
  onOpenTargetPicker, onOpenPass, passSettings, showPassPromo = true, unfinishedTest,
}) {
  const attempts = useMemo(() => (Array.isArray(appState?.attempts) ? appState.attempts : []), [appState?.attempts]);
  const tests = Array.isArray(appState?.tests) ? appState.tests : [];
  const mistakes = Array.isArray(appState?.mistakes) ? appState.mistakes : [];
  const rawGoals = Array.isArray(appState?.dailyGoals) ? appState.dailyGoals : [];
  const activeExamId = targetExam?.id || appState?.targetExamId || null;
  const syllabus = activeExamId ? SYLLABUS_SUMMARY[activeExamId] : null;
  const examDateKey = `rankvolt-target-date:${activeExamId || 'none'}`;
  const [examDate, setExamDate] = useState(() => {
    try { return typeof window !== 'undefined' ? window.localStorage.getItem(examDateKey) || '' : ''; } catch { return ''; }
  });
  useEffect(() => {
    try { setExamDate(window.localStorage.getItem(examDateKey) || ''); } catch { setExamDate(''); }
  }, [examDateKey]);

  const examAttempts = useMemo(() => attempts.filter((attempt) => {
    const id = attempt.examId || attempt.exam_id;
    return !id || id === activeExamId;
  }), [attempts, activeExamId]);
  const solved = examAttempts.reduce((sum, attempt) => sum + Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0), 0);
  const correct = examAttempts.reduce((sum, attempt) => sum + Number(attempt.correct || 0), 0);
  const accuracy = solved ? Math.round((correct / solved) * 100) : null;
  const streak = Number(appState?.streakDays || 0);
  const subjectStats = (syllabus?.subjects || []).map((subject) => {
    const rows = examAttempts.filter((attempt) => attempt.subject === subject.name);
    const questions = rows.reduce((sum, attempt) => sum + Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0), 0);
    const right = rows.reduce((sum, attempt) => sum + Number(attempt.correct || 0), 0);
    const progress = Math.min(100, Math.round((questions / Math.max(1, subject.chapters * 20)) * 100));
    return { ...subject, questions, progress, accuracy: questions ? Math.round((right / questions) * 100) : null };
  });
  const avgSyllabusProgress = subjectStats.length
    ? Math.round(subjectStats.reduce((sum, subject) => sum + subject.progress, 0) / subjectStats.length)
    : 0;
  const daysLeft = examDate
    ? Math.max(0, Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000))
    : null;

  const goals = [
    { id: 'g1', label: 'Complete 1 × 20-Q Chapter Block', action: () => onOpenExam?.(activeExamId, 'mock', 'chapter') },
    { id: 'g2', label: 'Review a note or 10 cards', action: () => onOpenExam?.(activeExamId, 'cards') },
    { id: 'g3', label: mistakes.length ? `Clear ${Math.min(5, mistakes.length)} mistakes` : 'Revise one weak chapter', action: () => mistakes.length ? onGoRevise?.() : onOpenExam?.(activeExamId, 'mock', 'chapter') },
  ].map((goal) => ({ ...goal, done: Boolean(rawGoals.find((entry) => entry.id === goal.id)?.done) }));
  const completedGoals = goals.filter((goal) => goal.done).length;
  const toggleGoal = (id, done) => {
    const today = new Date();
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const saved = rawGoals.length ? rawGoals : goals;
    const nextGoals = saved.map((goal) => ({ ...goal, done: goal.id === id ? !done : Boolean(goal.done) }));
    try { window.localStorage.setItem(`rankvolt-daily-goals:${dateKey}`, JSON.stringify(nextGoals)); } catch { /* optional offline cache */ }
    setAppState?.((previous) => ({ ...previous, dailyGoalsDate: dateKey, dailyGoals: nextGoals }));
  };
  const launchPillar = (pillar) => {
    playTick();
    if (pillar === 'blocks') onOpenExam?.(activeExamId, 'mock', 'chapter');
    if (pillar === 'pyq') onOpenExam?.(activeExamId, 'pyq');
    if (pillar === 'mocks') onOpenExam?.(activeExamId, 'mock', 'full');
    if (pillar === 'notes') onOpenExam?.(activeExamId, 'notes');
    if (pillar === 'cards') onOpenExam?.(activeExamId, 'cards');
  };
  const freeBlock = tests.find((test) => test.exam_id === activeExamId && test.content_type === 'block' && Number(test.block_number) === 1 && test.is_free === true);
  const handlePrimaryAction = () => {
    playTick();
    if (unfinishedTest) onResumeUnfinished?.();
    else if (freeBlock) onStartTest?.(freeBlock, 'timed');
    else onOpenExam?.(activeExamId, 'mock', 'chapter');
  };
  const recentTests = tests.filter((test) => (test.exam_id || test.examId) === activeExamId).slice(0, 3);

  return (
    <div className="rv-dashboard">
      <section className="rv-command-card rv-panel" aria-label="Officer command">
        <div className="rv-command-topline">
          <span className="rv-kicker">RANKVOLT COMMAND · {targetExam?.short || 'RANKVOLT'}</span>
          <span className="rv-home-greeting">{`Hello, ${(appState?.user?.displayName || appState?.user?.full_name || 'Aspirant').split(/\s+/)[0]}`}</span>
          <button type="button" className="rv-switch-exam rk-focus-ring" onClick={() => { playTick(); onOpenTargetPicker?.(); }} aria-label="Switch exam">
            Switch Exam <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        </div>
        <div className="rv-command-heading">
          <div className="min-w-0">
            <h1 className="rv-dashboard-title">{targetExam?.name || 'Choose your exam'}</h1>
            <p className="rv-command-subtitle">{targetExam?.tagline || 'Focused preparation for India’s Defence and Aviation exams.'}</p>
          </div>
          <span className="rv-days-chip"><Clock3 size={14} aria-hidden="true" />{daysLeft === null ? 'Set exam date' : `${daysLeft} days left`}</span>
        </div>
        <div className="rv-command-progress" aria-label={`Syllabus readiness ${avgSyllabusProgress} percent`}>
          <div className="rv-command-progress-label"><span>Syllabus readiness</span><strong>{avgSyllabusProgress}%</strong></div>
          <div className="rv-meter-track"><span className="rv-meter-fill" style={{ width: `${avgSyllabusProgress}%` }} /></div>
        </div>
        <div className="rv-command-actions">
          <button type="button" onClick={handlePrimaryAction} className="rk-btn-primary rv-command-cta rk-focus-ring">
            {unfinishedTest ? <><Play size={16} /> Resume Test</> : <>Start Free Block 1 <ArrowRight size={16} /></>}
          </button>
          <label className="rv-date-control" htmlFor="rv-target-date">Exam date
            <input id="rv-target-date" aria-label="Target exam date" type="date" value={examDate} onChange={(event) => {
              setExamDate(event.target.value);
              try { window.localStorage.setItem(examDateKey, event.target.value); } catch { /* optional */ }
            }} />
          </label>
        </div>
      </section>

      <section className="rv-pillar-section" aria-label="Study pillars">
        <div className="rv-section-head"><div><span className="rv-kicker">TRAIN WITH PURPOSE</span><h2>Choose your training lane</h2></div><span className="rv-section-index">5 PILLARS</span></div>
        <div className="rv-pillar-grid">
          {PILLARS.map(({ icon: Icon, title, sub, action }) => (
            <button key={action} type="button" onClick={() => launchPillar(action)} className="rv-pillar-card rk-focus-ring">
              <span className="rv-pillar-mark"><Icon size={18} aria-hidden="true" /></span><strong>{title}</strong><small>{sub}</small><ArrowUpRight className="rv-pillar-arrow" size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => launchPillar('cards')} className="rv-flashcard-card rk-focus-ring" aria-label="Open spaced-repetition flashcards">
          <span className="rv-pillar-mark"><Zap size={18} aria-hidden="true" /></span>
          <span className="rv-flashcard-copy"><strong>Spaced-Repetition Flashcards</strong><small>Short active-recall sessions that stick</small></span>
          <span className="rv-starter-pill">FREE STARTER</span><ArrowRight className="rv-flashcard-arrow" size={17} aria-hidden="true" />
        </button>
      </section>

      <section className="rv-telemetry-goals" aria-label="Study telemetry and daily target">
        <div className="rv-panel rv-telemetry-panel" aria-label="Performance KPIs">
          <div className="rv-section-head"><div><span className="rv-kicker">YOUR TRAINING DATA</span><h2>Telemetry</h2></div></div>
          <div className="rv-telemetry-strip">
            <div><span>Solved</span><strong>{solved.toLocaleString('en-IN')}</strong></div>
            <div><span>Accuracy</span><strong>{accuracy === null ? '—' : `${accuracy}%`}</strong></div>
            <div><span>Streak</span><strong>{streak}<small>d</small></strong></div>
          </div>
        </div>
        <div className="rv-panel rv-daily-panel" aria-label="Today's target">
          <div className="rv-section-head"><div><span className="rv-kicker">A SMALL STEP, EVERY DAY</span><h2>Today’s target</h2></div><strong className="rv-goal-count">{completedGoals}/3</strong></div>
          <div className="rv-goal-list">
            {goals.map((goal) => <div className={`rv-goal-row ${goal.done ? 'is-done' : ''}`} key={goal.id}>
              <button type="button" aria-label={`${goal.done ? 'Mark incomplete' : 'Mark complete'}: ${goal.label}`} onClick={() => toggleGoal(goal.id, goal.done)} aria-pressed={goal.done} className="rv-goal-check rk-focus-ring"><Check size={13} /></button>
              <button type="button" onClick={goal.action} className="rv-goal-label">{goal.label}</button>
              <ArrowRight size={14} className="rv-goal-arrow" aria-hidden="true" />
            </div>)}
          </div>
        </div>
      </section>

      <section className="rv-panel rv-readiness-panel" aria-label="Subject readiness preview">
        <div className="rv-section-head"><div><span className="rv-kicker">SYLLABUS MAP</span><h2>Subject readiness</h2></div><span className="rv-section-index">{subjectStats.length} SUBJECTS</span></div>
        {subjectStats.length ? <div className="rv-subject-list">{subjectStats.slice(0, 6).map((subject, index) => <button type="button" className="rv-progress-row rk-focus-ring" key={subject.name} onClick={() => onOpenExam?.(activeExamId, 'mock', 'chapter')} aria-label={`Practice ${subject.name} blocks`}>
          <span className="rv-subject-index">{String(index + 1).padStart(2, '0')}</span>
          <span className="rv-subject-main"><span className="rv-subject-meta"><strong>{subject.name}</strong><small>{subject.questions ? `${subject.accuracy}% accuracy · ${subject.questions} questions` : 'Not started'}</small></span><span className="rv-meter-track"><span className="rv-meter-fill" style={{ width: `${subject.progress}%` }} /></span></span>
          <ArrowUpRight size={16} className="rv-subject-go" aria-hidden="true" />
        </button>)}</div> : <p className="rv-empty-note">Choose an exam to see your subject map.</p>}
      </section>

      {showPassPromo && onOpenPass ? <button type="button" onClick={() => { playTick(); onOpenPass(); }} className="rv-pass-poster rk-focus-ring" aria-label="Explore RankVolt Pass offers">
        <span className="rv-pass-poster-top"><span className="rv-pass-kicker"><ShieldCheck size={14} /> FOUNDING ASPIRANT OFFER</span><span className="rv-pass-trust">ONE-TIME · ZERO AUTOPAY</span></span>
        <strong className="rv-pass-poster-title">Your preparation, <em>without limits.</em></strong>
        <span className="rv-pass-poster-prices"><b>₹{passSettings?.price3m || 99} <small>/ 3M</small></b><i>·</i><b>₹{passSettings?.price1y || 249} <small>/ 1Y</small></b></span>
        <span className="rv-pass-poster-bottom"><span>Unlock all 5 exams</span><ArrowRight size={18} /></span>
      </button> : null}

      <section className="rv-panel rv-paper-panel" aria-label="Recent papers">
        <div className="rv-section-head"><div><span className="rv-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>{targetExam?.name || 'Your'} papers</h2></div>{activeExamId ? <button type="button" onClick={() => onOpenExam?.(activeExamId, 'mock', 'chapter')} className="rv-open-workspace rk-focus-ring">Workspace <ArrowRight size={14} /></button> : null}</div>
        {recentTests.length ? <ul className="rv-paper-list">{recentTests.map((test) => <li key={test.id} className="rv-paper-row"><span className="rv-paper-type">{test.category === 'PYQ' ? 'PYQ' : test.content_type === 'mock_full' ? 'MOCK' : 'BLOCK'}</span><span className="rv-paper-copy"><strong>{test.title}</strong><small>{[test.subject, test.chapter, test.total_questions ? `${test.total_questions} Qs` : null].filter(Boolean).join(' · ')}</small></span><button type="button" onClick={() => onStartTest?.(test, 'timed')} className="rk-btn-primary rv-paper-start rk-focus-ring"><Play size={13} /> Start</button></li>)}</ul> : <div className="rv-paper-empty"><p>No papers deployed for this exam yet.</p><CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /></div>}
        {catalogEmpty ? null : null}
      </section>
    </div>
  );
}
