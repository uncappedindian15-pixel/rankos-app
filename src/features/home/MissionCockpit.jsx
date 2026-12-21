/** RankVolt Voltage — student mission dashboard (presentation-only phase). */
import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Check, Clock3, Layers, Play, Sparkles, Target, TrendingUp, Zap } from 'lucide-react';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';
import { CatalogEmptyState } from '../../design-system/primitives.jsx';
import { playTick } from '../../shared/sound.js';

const PILLARS = [
  { icon: Layers, title: '20-Q Blocks', sub: 'Chapter mastery ladder', action: 'blocks' },
  { icon: BookOpen, title: 'PYQ Vault', sub: 'Real papers, year-wise', action: 'pyq' },
  { icon: Target, title: 'Full Mocks', sub: 'CBT exam simulation', action: 'mocks' },
  { icon: Sparkles, title: 'Short Notes', sub: 'Rapid revision sheets', action: 'notes' },
  { icon: Zap, title: 'Flashcards', sub: 'Quick active recall', action: 'cards' },
];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function scoreOf(attempt) {
  const rawPct = attempt?.scorePct;
  const pct = Number(rawPct);
  if (rawPct !== null && rawPct !== undefined && rawPct !== '' && Number.isFinite(pct)) return clamp(pct, 0, 100);
  const rawScore = attempt?.score;
  const rawMax = attempt?.maxScore;
  const score = Number(rawScore);
  const max = Number(rawMax);
  return rawScore !== null && rawScore !== undefined && rawMax !== null && rawMax !== undefined && Number.isFinite(score) && Number.isFinite(max) && max > 0 ? clamp((score / max) * 100, 0, 100) : null;
}

function ScoreTrend({ attempts }) {
  const points = attempts
    .map((attempt, index) => ({ attempt, index, value: scoreOf(attempt) }))
    .filter((point) => point.value !== null)
    .slice(-7);
  if (!points.length) {
    return <div className="rv-trend-empty"><span className="rv-empty-spark" aria-hidden="true"><TrendingUp size={19} /></span><p>Complete your first mock to see your score trend here.</p></div>;
  }
  const width = 380;
  const height = 118;
  const pad = { left: 13, right: 13, top: 12, bottom: 12 };
  const x = (index) => points.length === 1 ? width / 2 : pad.left + index * ((width - pad.left - pad.right) / (points.length - 1));
  const y = (value) => pad.top + (1 - value / 100) * (height - pad.top - pad.bottom);
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(' ');
  const area = `${line} L ${x(points.length - 1).toFixed(1)} ${height - pad.bottom} L ${x(0).toFixed(1)} ${height - pad.bottom} Z`;
  return (
    <figure className="rv-trend-figure">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Recent score trend: ${points.map((point) => `${Math.round(point.value)} percent`).join(', ')}`}>
        {[25, 50, 75].map((tick) => <line key={tick} className="rv-score-grid" x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />)}
        <path d={area} fill="var(--rk-accent)" opacity=".09" />
        <path d={line} className="rv-score-line" />
        {points.map((point, index) => <circle key={`${point.attempt?.testId || point.index}-${point.index}`} className="rv-score-dot" cx={x(index)} cy={y(point.value)} r="4"><title>{`${point.attempt?.testTitle || 'Mock'}: ${Math.round(point.value)}%`}</title></circle>)}
      </svg>
      <figcaption><span>OLDER</span><span>{points.length} recent attempt{points.length === 1 ? '' : 's'}</span><span>NEWEST</span></figcaption>
    </figure>
  );
}

function timeSpent(attempt) {
  if (Number(attempt?.timeTakenSec) > 0) return Number(attempt.timeTakenSec);
  const questionTimeTotal = Object.values(attempt?.questionTimes || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
  if (questionTimeTotal > 0) return questionTimeTotal;
  const count = Number(attempt?.correct || 0) + Number(attempt?.wrong || 0) + Number(attempt?.skipped || 0);
  return Number(attempt?.avgTimeSec) > 0 && count > 0 ? Number(attempt.avgTimeSec) * count : 0;
}

export function MissionCockpit({
  appState, setAppState, targetExam, catalogEmpty = false, isOwner = false,
  onOpenOwnerStudio, onOpenExam, onStartTest, onGoRevise, onResumeUnfinished,
  onOpenTargetPicker, onOpenPass, unfinishedTest,
}) {
  const user = appState?.user || {};
  const firstName = String(user.displayName || user.full_name || user.name || 'Aspirant').trim().split(/\s+/)[0] || 'Aspirant';
  const tests = Array.isArray(appState?.tests) ? appState.tests : [];
  const attempts = Array.isArray(appState?.attempts) ? appState.attempts : [];
  const mistakes = Array.isArray(appState?.mistakes) ? appState.mistakes : [];
  const rawGoals = Array.isArray(appState?.dailyGoals) ? appState.dailyGoals : [];
  const activeExamId = targetExam?.id || appState?.targetExamId || null;
  const syllabus = activeExamId ? SYLLABUS_SUMMARY[activeExamId] : null;
  const examDateKey = `rankvolt-target-date:${activeExamId}`;
  const goalSpecs = [
    { id: 'g1', label: 'Complete 1 × 20-Q Chapter Block', action: () => onOpenExam?.(activeExamId, 'mock', 'chapter') },
    { id: 'g2', label: 'Review 10 Flashcards (or 1 Short Note)', action: () => onOpenExam?.(activeExamId, 'cards') },
    { id: 'g3', label: 'Clear Pending Mistakes (or 10 min Practice)', action: () => mistakes.length ? onGoRevise?.() : onOpenExam?.(activeExamId, 'mock', 'chapter') },
  ];
  const goals = goalSpecs.map((item) => ({ ...item, done: rawGoals.find((goal) => goal.id === item.id)?.done || false }));
  const completedGoals = goals.filter((goal) => goal.done).length;
  const [examDate, setExamDate] = useState(() => { try { return typeof window !== 'undefined' ? window.localStorage.getItem(examDateKey) || '' : ''; } catch { return ''; } });
  useEffect(() => { try { setExamDate(window.localStorage.getItem(examDateKey) || ''); } catch { setExamDate(''); } }, [examDateKey]);
  const daysLeft = examDate ? Math.max(0, Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000)) : null;
  const examAttempts = attempts.filter((attempt) => {
    const exam = attempt.examId || attempt.exam_id;
    return !exam || exam === activeExamId;
  }).sort((a, b) => {
    const timeA = new Date(a?.date || a?.timestamp || a?.completedAt || a?.createdAt || 0).getTime();
    const timeB = new Date(b?.date || b?.timestamp || b?.completedAt || b?.createdAt || 0).getTime();
    return (Number.isFinite(timeA) ? timeA : 0) - (Number.isFinite(timeB) ? timeB : 0);
  });
  const solved = examAttempts.reduce((sum, attempt) => sum + Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0), 0);
  const correct = examAttempts.reduce((sum, attempt) => sum + Number(attempt.correct || 0), 0);
  const accuracy = solved ? Math.round((correct / solved) * 100) : 0;
  const timeSamples = examAttempts.map((attempt) => ({ seconds: timeSpent(attempt), questions: Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0) })).filter((item) => item.seconds > 0 && item.questions > 0);
  const avgSpeed = timeSamples.length ? Math.round(timeSamples.reduce((sum, item) => sum + item.seconds, 0) / timeSamples.reduce((sum, item) => sum + item.questions, 0)) : 0;
  const subjectStats = (syllabus?.subjects || []).map((subject) => {
    const rows = examAttempts.filter((attempt) => attempt.subject === subject.name);
    const questions = rows.reduce((sum, attempt) => sum + Number(attempt.correct || 0) + Number(attempt.wrong || 0) + Number(attempt.skipped || 0), 0);
    const right = rows.reduce((sum, attempt) => sum + Number(attempt.correct || 0), 0);
    return { ...subject, questions, accuracy: questions ? Math.round((right / questions) * 100) : 0, progress: Math.min(100, Math.round((questions / Math.max(1, subject.chapters * 20)) * 100)) };
  });
  const avgSyllabusProgress = subjectStats.length ? Math.round(subjectStats.reduce((sum, subject) => sum + subject.progress, 0) / subjectStats.length) : 0;
  const readiness = avgSyllabusProgress;
  const scoredAttempts = examAttempts.map((attempt) => scoreOf(attempt)).filter((score) => score !== null);
  const avgMock = scoredAttempts.length ? Math.round(scoredAttempts.reduce((sum, score) => sum + score, 0) / scoredAttempts.length) : null;
  const studySeconds = examAttempts.reduce((sum, attempt) => sum + timeSpent(attempt), 0);
  const studyHours = Math.floor(studySeconds / 3600);
  const studyMinutes = Math.floor((studySeconds % 3600) / 60);
  const showTime = studyHours ? `${studyHours}h ${studyMinutes}m` : `${studyMinutes}m`;
  const focusSubject = subjectStats.filter((subject) => subject.questions > 0).sort((a, b) => a.accuracy - b.accuracy)[0];
  const bestSubject = [...subjectStats].filter((subject) => subject.questions > 0).sort((a, b) => b.accuracy - a.accuracy)[0];
  const latestScore = examAttempts.length ? scoreOf(examAttempts[examAttempts.length - 1]) : null;

  const toggleGoal = (id, done) => {
    const now = new Date();
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const sourceGoals = rawGoals.length ? rawGoals : goals;
    const nextGoals = sourceGoals.map((goal) => ({ ...goal, done: goal.id === id ? !done : Boolean(goal.done) }));
    try { window.localStorage.setItem(`rankvolt-daily-goals:${dateKey}`, JSON.stringify(nextGoals)); } catch {}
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

  return (
    <div className="rv-dashboard">
      {onOpenPass ? <button type="button" onClick={onOpenPass} className="rv-panel w-full p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 text-left" aria-label="Explore RankVolt Pass"><span><span className="block rv-kicker">Founding Aspirant Offer</span><span className="text-sm font-extrabold">Unlock everything across all five exams · one-time payment, zero AutoPay</span></span><span className="rv-open-workspace">Explore Pass <ArrowRight size={14} /></span></button> : null}
      <section className="rv-panel p-4 sm:p-6 grid lg:grid-cols-[1.05fr_.95fr] gap-5 items-center rv-enter" aria-label="Mission briefing">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-3"><span className="rv-kicker">Student command · {targetExam?.short || 'RankVolt'}</span><span className="rv-live-dot">PERSONAL DASHBOARD</span></div>
          <h1 className="rv-dashboard-title"><span className="block">Hello, {firstName}</span><span className="rv-title-subline">Your next mark matters.</span></h1>
          <p className="text-sm mt-3 max-w-[52ch]" style={{ color: 'var(--rk-muted)' }}>{targetExam ? targetExam.tagline : 'Your focused plan across India’s defence and aviation exams.'}</p>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {targetExam ? <button type="button" className="rv-active-exam rk-press rk-focus-ring" onClick={() => onOpenTargetPicker?.()} aria-label="Switch target exam"><span className="rv-exam-signal" /><span>{targetExam.name}</span><span className="rv-switch-copy">SWITCH <ArrowUpRight size={12} /></span></button> : null}
            {syllabus ? <span className="rv-meta-chip">{syllabus.subjects.length} subjects <i /> {syllabus.totalChapters} chapters</span> : null}
          </div>
        </div>
        <div className="rv-hero-art" aria-label="Flightline readiness telemetry">
          <div className="rv-hero-data"><span className="rv-hero-kicker">SYLLABUS TRACKED</span><strong>{readiness}<small>%</small></strong><span className="rv-hero-readiness">{avgMock === null ? 'First mission awaits' : `${avgMock}% average score`}</span><span className="rv-hero-progress"><i style={{ width: `${readiness}%` }} /></span><span className="rv-hero-footer"><span>RANKVOLT · FLIGHTLINE</span><span><i /> LIVE TRACK</span></span></div>
          <span className="rv-hero-corner" aria-hidden="true">RV · 03</span>
        </div>
      </section>

      {unfinishedTest ? (
        <section className="rv-resume-panel rv-enter rv-delay-1" aria-label="Unfinished paper">
          <span className="rv-resume-icon"><Zap size={19} /></span><div className="flex-1 min-w-0"><span className="rv-kicker">Saved session · ready to continue</span><p className="text-sm font-extrabold mt-1" style={{ color: 'var(--rk-ink)' }}>Unfinished paper waiting</p><p className="text-xs mt-0.5" style={{ color: 'var(--rk-muted)' }}>Your answers are saved. Pick up exactly where you left off.</p></div>
          <button type="button" onClick={() => { playTick(); onResumeUnfinished?.(); }} className="rk-btn-primary rk-press rk-focus-ring min-h-[44px] px-4 rounded-lg text-xs font-extrabold shrink-0">Resume <ArrowRight size={14} /></button>
        </section>
      ) : (
        <section className="rv-next-action rv-enter rv-delay-1" aria-label="Next best action">
          <div className="rv-next-icon"><Target size={19} /></div><div className="min-w-0 flex-1"><span className="rv-kicker">{attempts.length ? 'Recommended next move' : 'Your first mission'}</span><p className="rv-next-title">{mistakes.length ? `Clear ${mistakes.length} pending Mistake Vault item${mistakes.length === 1 ? '' : 's'}.` : attempts.length && focusSubject ? `Strengthen ${focusSubject.name} with a focused 20-Q block.` : attempts.length ? 'Keep building your baseline with a focused 20-Q block.' : 'Start with Block 1 — build your baseline in 20 questions.'}</p><p className="rv-next-meta">{attempts.length ? `${latestScore ?? '—'}% last score · ${bestSubject ? `${bestSubject.name} is your strongest` : 'your progress is just beginning'}` : 'Practice mode · Instant solutions · First attempt protected'}</p></div>
          <button type="button" onClick={() => mistakes.length ? onGoRevise?.() : onOpenExam?.(activeExamId, 'mock', 'chapter')} className="rk-btn-primary rk-press rk-focus-ring min-h-[46px] px-4 rounded-lg text-xs font-extrabold shrink-0">{mistakes.length ? 'Open Vault' : 'Start 20-Q Block'} <ArrowRight size={14} /></button>
        </section>
      )}

      <section aria-label="Study pillars" className="rv-pillar-section rv-enter rv-delay-2">
        <div className="rv-section-head"><div><span className="rv-kicker">Five ways to move forward</span><h2>Choose your training lane</h2></div><span className="rv-section-index">01 — 05</span></div>
        <div className="rv-pillar-grid">{PILLARS.map(({ icon: Icon, title, sub, action }, index) => <button key={action} type="button" onClick={() => launchPillar(action)} className={`rv-pillar-card rk-press rk-focus-ring rv-pillar-${index + 1}`} aria-label={`Open ${title}`}><span className="rv-pillar-mark"><Icon size={18} /></span><span className="rv-pillar-number">0{index + 1}</span><strong>{title}</strong><small>{sub}</small><ArrowUpRight className="rv-pillar-arrow" size={14} /></button>)}</div>
      </section>

      <section className="rv-report-grid rv-enter rv-delay-3">
        <div className="rv-panel rv-performance-panel p-4 sm:p-5" aria-label="Performance KPIs">
          <div className="rv-section-head"><div><span className="rv-kicker">Performance report</span><h2>Your numbers, in focus</h2></div><span className="rv-report-range">ALL TIME</span></div>
          <div className="rv-kpi-grid">{[
            ['Attempts', examAttempts.length, 'papers completed'],
            ['Questions', solved.toLocaleString('en-IN'), 'answered / reviewed'],
            ['Accuracy', `${accuracy}%`, solved ? 'correct answers' : 'baseline pending'],
            ['Pace', `${avgSpeed}s`, 'average per question'],
            ['Study time', showTime, 'tracked practice'],
            ['Streak', `${appState?.streakDays || 0}d`, 'days in a row'],
            ['Mistake Vault', mistakes.length, 'items to revisit'],
            ['XP earned', Number(appState?.xp || 0).toLocaleString('en-IN'), 'level progress'],
          ].map(([label, value, hint], index) => <div key={label} className="rv-kpi" style={{ '--rv-index': index }}><span className="rv-kpi-label">{label}</span><strong>{value}</strong><small>{hint}</small></div>)}</div>
        </div>
        <div className="rv-panel rv-trend-panel p-4 sm:p-5" aria-label="Recent score trend">
          <div className="rv-section-head"><div><span className="rv-kicker">Consistency over time</span><h2>Score trajectory</h2></div><span className="rv-trend-icon"><TrendingUp size={17} /></span></div>
          <ScoreTrend attempts={examAttempts} />
          <p className="rv-trend-foot"><span><i /> SCORE %</span><span>Steady practice compounds.</span></p>
        </div>
      </section>

      <section className="rv-progress-grid">
        <div className="rv-panel p-4 sm:p-5" aria-label="Subject-wise progress preview">
          <div className="rv-section-head"><div><span className="rv-kicker">Your syllabus map</span><h2>Subject mastery</h2></div><span className="rv-section-index">{avgSyllabusProgress}% AVG</span></div>
          {subjectStats.length ? <div className="rv-subject-list">{subjectStats.map((subject, index) => <div className="rv-progress-row" key={subject.name}>
            <div className="rv-subject-avatar" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div><div className="rv-subject-main"><div className="rv-subject-meta"><strong>{subject.name}</strong><span>{subject.questions ? `${subject.accuracy}% accuracy` : 'Not started'} <b>·</b> {subject.progress}% syllabus</span></div><div className="rv-meter-track"><div className="rv-meter-fill" style={{ width: `${subject.progress}%` }} /></div><span className="rv-subject-caption">{subject.questions} questions covered · {subject.chapters} chapters</span></div><button type="button" className="rv-subject-go rk-focus-ring" onClick={() => onOpenExam?.(activeExamId, 'mock', 'chapter')} aria-label={`Practice ${subject.name} blocks`}><ArrowUpRight size={16} /></button>
          </div>)}</div> : <p className="rv-empty-note">Pick your exam to map your syllabus progress.</p>}
        </div>
        <div className="rv-side-stack">
          <div className="rv-panel p-4 sm:p-5" aria-label="Today's target">
            <div className="rv-section-head"><div><span className="rv-kicker">Daily flight plan</span><h2>Today’s target</h2></div><span className="rv-goal-count">{completedGoals}/3</span></div>
            <div className="rv-goal-list">{goals.map((goal, index) => <div className={`rv-goal-row ${goal.done ? 'is-done' : ''}`} key={goal.id}><button type="button" aria-label={`${goal.done ? 'Mark incomplete' : 'Mark complete'}: ${goal.label}`} onClick={() => toggleGoal(goal.id, goal.done)} className="rv-goal-check rk-focus-ring" aria-pressed={Boolean(goal.done)}><Check size={13} /></button><span className="rv-goal-index">0{index + 1}</span><span className="rv-goal-label">{goal.label}</span><button type="button" onClick={goal.action} aria-label={`Go to ${goal.label}`} className="rv-goal-go"><ArrowRight size={14} /></button></div>)}</div>
          </div>
          <div className="rv-panel rv-countdown-panel p-4 sm:p-5" aria-label="Exam countdown and readiness">
            <div className="rv-section-head"><div><span className="rv-kicker">Exam horizon</span><h2>Keep the date in sight</h2></div><Clock3 size={17} style={{ color: 'var(--rk-accent)' }} /></div>
            <div className="rv-countdown-row"><div className="rv-days-count"><strong>{daysLeft ?? '—'}</strong><span>DAYS LEFT</span></div><div className="rv-countdown-meta"><span>{syllabus?.totalChapters || 0} chapters · {avgSyllabusProgress}% mapped</span><label htmlFor="rv-target-date">Target exam date</label><input id="rv-target-date" aria-label="Target exam date" type="date" value={examDate} onChange={(event) => { setExamDate(event.target.value); try { window.localStorage.setItem(examDateKey, event.target.value); } catch {} }} className="rk-input" /></div></div>
            <div className="rv-meter-track"><div className="rv-meter-fill" style={{ width: `${avgSyllabusProgress}%` }} /></div>
            <p className="rv-countdown-note">{avgMock === null ? 'First attempt is your baseline. Start whenever you are ready.' : `Syllabus coverage ${readiness}% · ${avgMock}% average score across ${scoredAttempts.length} attempt${scoredAttempts.length === 1 ? '' : 's'}.`}</p>
          </div>
        </div>
      </section>

      <section className="rv-panel rv-catalog-panel p-4 sm:p-5" aria-label="Papers for your exam">
        <div className="rv-section-head"><div><span className="rv-kicker">Continue training</span><h2>{targetExam ? `${targetExam.name} papers` : 'Your papers'}</h2></div>{activeExamId ? <button type="button" onClick={() => { playTick(); onOpenExam?.(activeExamId, 'mock', 'chapter'); }} className="rv-open-workspace rk-focus-ring">Open workspace <ArrowRight size={14} /></button> : null}</div>
        {tests.length === 0 ? <CatalogEmptyState isOwner={isOwner} onOpenOwnerStudio={onOpenOwnerStudio} /> : <ul className="rv-paper-list">{tests.slice(0, 5).map((test) => <li key={test.id} className="rv-paper-row"><span className="rv-paper-type">{test.category === 'PYQ' ? 'PYQ' : test.content_type === 'mock_full' ? 'MOCK' : 'BLOCK'}</span><span className="flex-1 min-w-0"><strong>{test.title}</strong><small>{[test.subject, test.chapter, test.total_questions ? `${test.total_questions} Qs` : null].filter(Boolean).join(' · ')}</small></span><button type="button" onClick={() => { playTick(); onStartTest?.(test, 'timed'); }} className="rk-btn-primary rk-press rk-focus-ring min-h-[42px] px-3 rounded-lg text-xs font-extrabold"><Play size={13} /> Start</button></li>)}</ul>}
        {catalogEmpty && tests.length === 0 ? null : null}
      </section>
    </div>
  );
}
