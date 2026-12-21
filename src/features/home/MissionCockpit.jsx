/**
 * RankVolt Home — clean, normal, premium. One main action, simple progress,
 * five study rows. All data/logic (attempts, streak, free Block 1, resume,
 * exam date, pillar routing) is unchanged from the previous cockpit; only the
 * presentation is new. Styles live in ./home.css under .hm-* so legacy global
 * button classes cannot override the primary CTA.
 */
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Layers, NotebookText, Play, Sparkles, Target } from 'lucide-react';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';
import { playTick } from '../../shared/sound.js';
import './home.css';

const STR = {
  en: {
    hello: 'Hello', switchExam: 'Switch exam', setDate: 'Set your exam date', daysLeft: (d) => `${d} days left`,
    next: 'Your next step', resume: 'Resume your test', startFree: 'Start Block 1 — free', browse: 'Browse Chapter Blocks',
    resumeSub: 'Pick up exactly where you left off.', freeSub: '20 questions · no timer pressure', browseSub: 'Chapter-by-chapter practice',
    noContent: (exam) => `No tests are available for ${exam} yet. You can still look around — we will never show made-up content.`,
    progress: 'Your progress', solved: 'Questions solved', accuracy: 'Accuracy', streak: 'Day streak', syllabus: 'Syllabus covered',
    notStarted: 'Not started', questionsDone: (n) => `${n} questions`, study: 'Study',
    pillars: [
      ['blocks', Layers, 'Chapter Blocks', '20 questions at a time'],
      ['pyq', BookOpen, 'PYQs', 'Real previous-year papers'],
      ['mocks', Target, 'Full Mocks', 'Full paper, exam timing'],
      ['notes', NotebookText, 'Short Notes', 'Quick revision'],
      ['cards', Sparkles, 'Flashcards', '2-minute recall'],
    ],
    available: (n) => `${n} available`, comingSoon: 'Coming soon',
  },
  hi: {
    hello: 'नमस्ते', switchExam: 'परीक्षा बदलें', setDate: 'अपनी परीक्षा की तारीख़ चुनें', daysLeft: (d) => `${d} दिन बाकी`,
    next: 'आपका अगला कदम', resume: 'अपना test जारी रखें', startFree: 'Block 1 शुरू करें — मुफ़्त', browse: 'Chapter Blocks देखें',
    resumeSub: 'ठीक वहीं से शुरू करें जहाँ छोड़ा था।', freeSub: '20 सवाल · कोई timer दबाव नहीं', browseSub: 'Chapter के हिसाब से अभ्यास',
    noContent: (exam) => `${exam} के लिए अभी कोई test उपलब्ध नहीं है। आप देख सकते हैं — हम कभी बना हुआ content नहीं दिखाएँगे।`,
    progress: 'आपकी progress', solved: 'हल किए सवाल', accuracy: 'सटीकता', streak: 'दिन की streak', syllabus: 'Syllabus पूरा',
    notStarted: 'शुरू नहीं हुआ', questionsDone: (n) => `${n} सवाल`, study: 'पढ़ाई',
    pillars: [
      ['blocks', Layers, 'Chapter Blocks', 'एक बार में 20 सवाल'],
      ['pyq', BookOpen, 'PYQs', 'असली पिछले साल के paper'],
      ['mocks', Target, 'Full Mocks', 'पूरा paper, परीक्षा का समय'],
      ['notes', NotebookText, 'Short Notes', 'झटपट revision'],
      ['cards', Sparkles, 'Flashcards', '2 मिनट में याद करें'],
    ],
    available: (n) => `${n} उपलब्ध`, comingSoon: 'जल्द आ रहा है',
  },
};

export function MissionCockpit({
  appState, targetExam, uiLang = 'en',
  onOpenExam, onStartTest, onResumeUnfinished, onOpenTargetPicker, unfinishedTest,
}) {
  const t = STR[uiLang === 'hi' ? 'hi' : 'en'];
  const attempts = useMemo(() => (Array.isArray(appState?.attempts) ? appState.attempts : []), [appState?.attempts]);
  const tests = Array.isArray(appState?.tests) ? appState.tests : [];
  const notes = Array.isArray(appState?.notes) ? appState.notes : [];
  const activeExamId = targetExam?.id || appState?.targetExamId || null;
  const syllabus = activeExamId ? SYLLABUS_SUMMARY[activeExamId] : null;
  const firstName = (appState?.user?.displayName || appState?.user?.full_name || 'Aspirant').split(/\s+/)[0];

  const examDateKey = `rankvolt-target-date:${activeExamId || 'none'}`;
  const [examDate, setExamDate] = useState(() => {
    try { return typeof window !== 'undefined' ? window.localStorage.getItem(examDateKey) || '' : ''; } catch { return ''; }
  });
  useEffect(() => {
    try { setExamDate(window.localStorage.getItem(examDateKey) || ''); } catch { setExamDate(''); }
  }, [examDateKey]);
  const daysLeft = examDate
    ? Math.max(0, Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000))
    : null;

  const examAttempts = useMemo(() => attempts.filter((a) => {
    const id = a.examId || a.exam_id;
    return !id || id === activeExamId;
  }), [attempts, activeExamId]);
  const solved = examAttempts.reduce((s, a) => s + Number(a.correct || 0) + Number(a.wrong || 0) + Number(a.skipped || 0), 0);
  const correct = examAttempts.reduce((s, a) => s + Number(a.correct || 0), 0);
  const accuracy = solved ? Math.round((correct / solved) * 100) : null;
  const streak = Number(appState?.streakDays || 0);

  const subjectStats = (syllabus?.subjects || []).map((subject) => {
    const rows = examAttempts.filter((a) => a.subject === subject.name);
    const questions = rows.reduce((s, a) => s + Number(a.correct || 0) + Number(a.wrong || 0) + Number(a.skipped || 0), 0);
    const right = rows.reduce((s, a) => s + Number(a.correct || 0), 0);
    const progress = Math.min(100, Math.round((questions / Math.max(1, subject.chapters * 20)) * 100));
    return { ...subject, questions, progress, accuracy: questions ? Math.round((right / questions) * 100) : null };
  });
  const avgSyllabusProgress = subjectStats.length
    ? Math.round(subjectStats.reduce((s, x) => s + x.progress, 0) / subjectStats.length)
    : 0;

  const examTests = tests.filter((x) => (x.exam_id || x.examId) === activeExamId);
  const counts = {
    blocks: examTests.filter((x) => x.content_type === 'block').length,
    pyq: examTests.filter((x) => x.category === 'PYQ').length,
    mocks: examTests.filter((x) => x.content_type === 'mock_full').length,
    notes: notes.filter((n) => (n.exam_id || n.examId) === activeExamId).length,
    cards: null, // deck count is loaded inside the workspace; never invent one
  };

  const launchPillar = (pillar) => {
    playTick();
    if (pillar === 'blocks') onOpenExam?.(activeExamId, 'mock', 'chapter');
    if (pillar === 'pyq') onOpenExam?.(activeExamId, 'pyq');
    if (pillar === 'mocks') onOpenExam?.(activeExamId, 'mock', 'full');
    if (pillar === 'notes') onOpenExam?.(activeExamId, 'notes');
    if (pillar === 'cards') onOpenExam?.(activeExamId, 'cards');
  };

  const freeBlock = tests.find((x) => x.exam_id === activeExamId && x.content_type === 'block' && Number(x.block_number) === 1 && x.is_free === true);
  const handlePrimaryAction = () => {
    playTick();
    if (unfinishedTest) onResumeUnfinished?.();
    else if (freeBlock) onStartTest?.(freeBlock, 'timed');
    else onOpenExam?.(activeExamId, 'mock', 'chapter');
  };
  const actionTitle = unfinishedTest ? t.resume : freeBlock ? t.startFree : t.browse;
  const actionSub = unfinishedTest ? t.resumeSub : freeBlock ? t.freeSub : examTests.length ? t.browseSub : t.noContent(targetExam?.short || 'this exam');

  return (
    <div className="hm">
      <header className="hm-head">
        <div>
          <p className="hm-hello">{t.hello}, {firstName}</p>
          <h1 className="hm-exam">{targetExam?.name || 'RankVolt'}</h1>
        </div>
        <button type="button" className="hm-switch" onClick={() => { playTick(); onOpenTargetPicker?.(); }}>{t.switchExam}</button>
      </header>

      {daysLeft === null ? (
        <label className="hm-date" htmlFor="hm-exam-date">{t.setDate}
          <input id="hm-exam-date" aria-label="Target exam date" type="date" value={examDate} onChange={(e) => {
            setExamDate(e.target.value);
            try { window.localStorage.setItem(examDateKey, e.target.value); } catch { /* optional */ }
          }} />
        </label>
      ) : (
        <p className="hm-days">{targetExam?.short} · <strong>{t.daysLeft(daysLeft)}</strong></p>
      )}

      <section className="hm-action" aria-label={t.next}>
        <p className="hm-action-label">{t.next}</p>
        <h2 className="hm-action-title">{actionTitle}</h2>
        <p className="hm-action-sub">{actionSub}</p>
        <button type="button" className="hm-cta" onClick={handlePrimaryAction}>
          <Play size={20} aria-hidden="true" /> {actionTitle}
        </button>
      </section>

      <section className="hm-sec" aria-label={t.progress}>
        <h2 className="hm-sec-title">{t.progress}</h2>
        <div className="hm-stats">
          <div className="hm-stat"><strong>{solved.toLocaleString('en-IN')}</strong><span>{t.solved}</span></div>
          <div className="hm-stat"><strong>{accuracy === null ? '—' : `${accuracy}%`}</strong><span>{t.accuracy}</span></div>
          <div className="hm-stat"><strong>{streak}</strong><span>{t.streak}</span></div>
        </div>
        <div className="hm-syllabus">
          <div className="hm-syllabus-head"><span>{t.syllabus}</span><span>{avgSyllabusProgress}%</span></div>
          <div className="hm-track" role="progressbar" aria-valuenow={avgSyllabusProgress} aria-valuemin={0} aria-valuemax={100} aria-label={t.syllabus}><span style={{ width: `${avgSyllabusProgress}%` }} /></div>
          {subjectStats.length > 0 && (
            <ul className="hm-subjects">
              {subjectStats.slice(0, 6).map((s) => (
                <li key={s.name}>
                  <strong>{s.name}</strong>
                  <small>{s.questions ? `${t.questionsDone(s.questions)} · ${s.accuracy}%` : t.notStarted}</small>
                  <span className="hm-track"><span style={{ width: `${s.progress}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="hm-sec" aria-label={t.study}>
        <h2 className="hm-sec-title">{t.study}</h2>
        <ul className="hm-study">
          {t.pillars.map(([action, Icon, title, sub]) => (
            <li key={action}>
              <button type="button" className="hm-row" onClick={() => launchPillar(action)} aria-label={title}>
                <span className="hm-row-icon"><Icon size={24} aria-hidden="true" /></span>
                <span><strong>{title}</strong><small>{sub}</small></span>
                {counts[action] !== null && counts[action] !== undefined
                  ? <span className="hm-row-count">{counts[action] > 0 ? t.available(counts[action]) : t.comingSoon}</span>
                  : null}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
