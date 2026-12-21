import { useState } from 'react';
import { EXAMS, PAPERS } from '../core/exams.js';
import './design-lab.css';

/*
 * Design Lab v3 — two directions that differ in layout, navigation and structure.
 * Screens per direction: Home (new user | with progress), Question
 * (unanswered | correct | wrong), Result, Pass. Light + dark.
 * Isolated prototype: no auth, no Supabase, no writes. All progress numbers are
 * SAMPLE data and are labelled as such inside the phone.
 * Business truth (owner-confirmed): Free Beta — everything is open right now.
 * The Pass page therefore sells nothing today; it shows the founding Pass
 * honestly as "coming at launch", never fake limits or urgency.
 */

const paper = PAPERS['aai-je-atc'][0]; // +1 / 0, used for honest sample marking

/* ---------- custom inline SVG icon set (no emoji, no stock) ---------- */
const I = {
  chevron: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 15.5 12 8l8 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M4 20.5 12 13l8 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".45" /></svg>),
  flame: (s = 18) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3c1 3.2-1.6 4.6-2.8 6C7.9 10.6 7 12.3 7 14.2A5 5 0 0 0 17 14c0-1.5-.6-2.6-1.4-3.9-.4 1-1 1.7-2 2.2.4-2.7-.2-6.6-1.6-9.3Z" fill="currentColor" /></svg>),
  bolt: (s = 18) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.8 22 19 10h-6.7L13 2Z" fill="currentColor" /></svg>),
  check: (s = 18) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  lock: (s = 16) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9" rx="2" fill="currentColor" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="2.4" /></svg>),
  clock: (s = 16) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.4" /><path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>),
  book: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7v-15.2Z" stroke="currentColor" strokeWidth="2.2" /><path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H19v4H6.5A1.5 1.5 0 0 1 5 19.5v-1Z" fill="currentColor" /></svg>),
  target: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.2" /><circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2.2" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></svg>),
  cards: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6" width="13" height="15" rx="2.5" transform="rotate(-6 3 6)" stroke="currentColor" strokeWidth="2.2" /><rect x="8" y="3" width="13" height="15" rx="2.5" fill="currentColor" opacity=".28" /><rect x="8" y="3" width="13" height="15" rx="2.5" stroke="currentColor" strokeWidth="2.2" /></svg>),
  chart: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4v16h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M8 16v-5m4.5 5V8M17 16v-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>),
  user: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4.5 20.5c1.4-3.6 4.2-5 7.5-5s6.1 1.4 7.5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>),
  flag: (s = 18) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 21V4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M6 5c3-2 6 2 12 0v8c-6 2-9-2-12 0" fill="currentColor" /></svg>),
  plane: (s = 20) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12.8 21 4l-4.5 16-3.8-6.2L3 12.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M12.7 13.8 21 4" stroke="currentColor" strokeWidth="2" /></svg>),
};

function SampleChip() { return <span className="sample-chip">Sample data</span>; }

/* ================= DIRECTION A — THE CLIMB ================= */
function ClimbHome({ mode, go }) {
  if (mode === 'new') return (
    <div className="scr">
      <div className="hero-art" aria-hidden="true">
        <svg viewBox="0 0 320 150" className="climb-svg">
          <path d="M14 132 C 90 128, 110 84, 168 76 S 282 44, 306 16" fill="none" stroke="var(--a2)" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
          <circle cx="20" cy="131" r="9" fill="var(--acc)" /><path d="m15.5 131 3.2 3.2 5.6-6.4" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="168" cy="76" r="11" fill="var(--bg)" stroke="var(--acc)" strokeWidth="3" />
          <circle cx="298" cy="22" r="13" fill="var(--a2)" /><path d="M292 22h12M298 16v12" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span className="hero-badge">{I.flag(15)} Exam day</span>
      </div>
      <h1 className="h-xl">Your climb to<br />officer rank<br /><span className="accent">starts today.</span></h1>
      <p className="lede">AAI JE (ATC) · 83 chapters, one clear path. No feeds, no noise — just your next step, every day.</p>
      <button type="button" className="cta" onClick={() => go('question')}>Begin Block 1 — it&rsquo;s free</button>
      <p className="cta-note">20 questions · about 18 min · no timer pressure the first time</p>
      <ul className="promise">
        <li><span className="p-ic">{I.target()}</span><span><strong>One next step</strong><small>We always tell you exactly what to do next.</small></span></li>
        <li><span className="p-ic">{I.book()}</span><span><strong>Real papers only</strong><small>PYQs are real previous papers — nothing made up.</small></span></li>
        <li><span className="p-ic">{I.chart()}</span><span><strong>Progress you can see</strong><small>Every block moves you one step up the path.</small></span></li>
      </ul>
    </div>
  );
  return (
    <div className="scr">
      <div className="climb-head">
        <div><p className="small-label">AAI JE (ATC)</p><h2 className="h-md">42 days to go</h2></div>
        <div className="ring" role="img" aria-label="Syllabus 18 percent complete">
          <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" className="ring-bg" /><circle cx="22" cy="22" r="18" className="ring-val" strokeDasharray="113" strokeDashoffset="93" /></svg>
          <span>18%</span>
        </div>
      </div>
      <div className="stats-strip">
        <span>{I.flame(16)} <strong>6</strong> day streak</span><span>{I.bolt(15)} <strong>340</strong> XP</span><span>{I.clock(15)} <strong>128</strong> Qs done</span>
      </div>
      <div className="path" aria-label="Your path">
        {[
          ['done', 'Units & Measurement', 'Block 1–3 · done'],
          ['done', 'Motion in a Plane', 'Block 1–2 · done'],
          ['now', 'Electromagnetic Waves', 'Block 1 of 3'],
          ['lock', 'Ray Optics', 'Opens after EM Waves'],
          ['lock', 'Semiconductors', 'Locked'],
        ].map(([st, name, sub]) => (
          <div key={name} className={`node node-${st}`}>
            <span className="node-dot">{st === 'done' ? I.check(16) : st === 'lock' ? I.lock(14) : I.chevron(16)}</span>
            <span className="node-copy"><strong>{name}</strong><small>{sub}</small></span>
            {st === 'now' && <span className="node-you">You are here</span>}
          </div>
        ))}
      </div>
      <div className="continue-card">
        <p className="small-label light">Continue climbing</p>
        <h3>Electromagnetic Waves — Block 1</h3>
        <p>20 questions · +{paper.positive} / −{paper.negative} · about 18 min</p>
        <button type="button" className="cta cta-amber" onClick={() => go('question')}>Start Block 1</button>
      </div>
    </div>
  );
}

/* ================= DIRECTION B — THE BRIEFING ================= */
function BriefHome({ mode, go }) {
  const tasks = mode === 'new'
    ? [['Start Physics Block 1', '20 questions · ~18 min', false]]
    : [['Physics — EM Waves, Block 1', '20 questions · ~18 min', true], ['Revise 12 flashcards', 'Physics formulas · ~4 min', false], ['PYQ: 2023 Shift 1, Qs 1–25', 'Real paper · ~22 min', false]];
  return (
    <div className="scr">
      <p className="small-label">Tuesday · AAI JE (ATC) · {mode === 'new' ? 'Day 1' : 'Day 12 · 42 days to exam'}</p>
      <h1 className="h-lg">{mode === 'new' ? <>Namaste, Aarav.<br />Here is your first brief.</> : <>Good morning, Aarav.<br />Here is today&rsquo;s brief.</>}</h1>
      <div className="brief-panel">
        <div className="brief-top"><strong>{mode === 'new' ? 'Your first session' : 'Today\'s session'}</strong><span>{mode === 'new' ? '~18 min' : '~44 min total'}</span></div>
        <ul className="task-list">
          {tasks.map(([name, sub, done]) => (
            <li key={name} className={done ? 'task done' : 'task'}>
              <span className="task-box">{done && I.check(14)}</span>
              <span><strong>{name}</strong><small>{sub}</small></span>
              {done && <span className="task-xp">+40 XP</span>}
            </li>
          ))}
        </ul>
        <button type="button" className="cta cta-amber" onClick={() => go('question')}>{mode === 'new' ? 'Start my first block' : 'Continue session'}</button>
      </div>
      <div className="sec-head"><h3>Your week</h3><span>{mode === 'new' ? 'No attempts yet' : '86 questions'}</span></div>
      <div className="week-chart" role="img" aria-label={mode === 'new' ? 'No questions attempted this week yet' : 'Questions per day this week'}>
        {(mode === 'new' ? [0, 0, 0, 0, 0, 0, 0] : [18, 24, 0, 31, 13, 0, 0]).map((v, i) => (
          <div key={i} className="bar-col"><span className={`bar ${v ? 'on' : ''}`} style={{ height: `${Math.max(v, 4)}%` }} /><small>{'MTWTFSS'[i]}</small></div>
        ))}
      </div>
      {mode === 'new'
        ? <p className="empty-note">Your chart is empty because you have not started yet — not because anything is broken. Finish Block 1 and the first bar appears here.</p>
        : (<>
          <div className="sec-head"><h3>Subjects</h3><span>By accuracy</span></div>
          {[['Physics', 68], ['Maths', 54], ['Reasoning', 71], ['English', 43]].map(([s, v]) => (
            <div key={s} className="subj-row"><span>{s}</span><span className="subj-track"><span style={{ width: `${v}%` }} /></span><strong>{v}%</strong></div>
          ))}
        </>)}
      <div className="sec-head"><h3>Library</h3></div>
      <ul className="lib-list">
        {[['Chapter Blocks', '83 chapters · start anywhere', I.book], ['Previous-year papers', 'Real papers, year-wise', I.flag], ['Full mocks', '120 Qs · 120 min, exam-style', I.target], ['Short notes', 'Night-before revision', I.book], ['Flashcards', '2-minute recall rounds', I.cards]].map(([n, s, Ic]) => (
          <li key={n}><span className="p-ic"><Ic /></span><span><strong>{n}</strong><small>{s}</small></span></li>
        ))}
      </ul>
    </div>
  );
}

/* ================= shared question / result / pass ================= */
const QOPTS = ['Perpendicular to each other and to the direction of travel', 'Parallel to each other', 'The electric field is always zero', 'The wave needs a material medium'];
const CORRECT = 0;

function QuestionScreen({ dir, qState, setQState }) {
  const picked = qState === 'correct' ? CORRECT : qState === 'wrong' ? 1 : null;
  const showFb = qState !== 'open';
  return (
    <div className="scr q-scr">
      {dir === 'climb' ? (
        <><div className="q-progress" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <span key={i} className={i < 7 ? 'seg on' : 'seg'} />)}</div>
          <div className="q-meta"><span>Question 7 of 20</span><span className="q-chip">{I.clock(14)} 01:24</span><span className="q-chip accent">+{paper.positive} / −{paper.negative}</span></div></>
      ) : (
        <><div className="q-meta"><span className="q-chip">AAI ATC · Physics</span><span className="q-chip danger">{I.clock(14)} 01:24 left</span><button type="button" className="q-chip btn" onClick={() => setQState(qState)}>Palette · 7/20</button></div>
          <div className="palette-row" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <span key={i} className={i < 6 ? 'pal done' : i === 6 ? 'pal now' : 'pal'}>{i + 1}</span>)}</div></>
      )}
      <p className="q-subject">Physics · Electromagnetic Waves</p>
      <h2 className="q-text">In an electromagnetic wave, the electric field and the magnetic field are always…</h2>
      <p className="q-hi">विद्युतचुंबकीय तरंग में विद्युत क्षेत्र और चुंबकीय क्षेत्र हमेशा…</p>
      <div className="answers" role="radiogroup" aria-label="Answer options">
        {QOPTS.map((o, i) => {
          let cls = 'answer';
          if (!showFb && picked === i) cls += ' picked';
          if (showFb && i === CORRECT) cls += ' is-correct';
          if (showFb && qState === 'wrong' && i === picked) cls += ' is-wrong';
          return (
            <button key={o} type="button" role="radio" aria-checked={picked === i} className={cls}
              onClick={() => setQState(i === CORRECT ? 'correct' : 'wrong')}>
              <span className="a-key">{showFb && i === CORRECT ? I.check(15) : 'ABCD'[i]}</span><span className="a-text">{o}</span>
            </button>
          );
        })}
      </div>
      {showFb ? (
        <div className={`feedback ${qState}`} role="status">
          <div className="fb-head">{qState === 'correct' ? <>{I.check(17)} Correct · +10 XP</> : <>Not quite — the right answer is A</>}</div>
          <p><strong>Why:</strong> In an EM wave, E, B and the direction of travel are mutually perpendicular. This is why EM waves are transverse.</p>
          {qState === 'wrong' && <p className="fb-saved">Saved to your Mistake Vault — it will come back in Revise.</p>}
          <button type="button" className="cta" onClick={() => setQState('open')}>Continue</button>
        </div>
      ) : (
        <div className="q-footer">
          <button type="button" className="ghost-btn">Mark for later</button>
          <button type="button" className="cta q-cta" disabled={picked === null} onClick={() => setQState('correct')}>Check answer</button>
        </div>
      )}
      <p className="saved-note">{I.check(13)} Saved automatically — your first-attempt record stays untouched by re-attempts</p>
    </div>
  );
}

function ResultScreen({ dir, go }) {
  return (
    <div className="scr">
      {dir === 'climb' ? (
        <>
          <div className="result-hero">
            <div className="ring big" role="img" aria-label="Score 16 of 20">
              <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" className="ring-bg" /><circle cx="22" cy="22" r="18" className="ring-val" strokeDasharray="113" strokeDashoffset="23" /></svg>
              <span>16/20</span>
            </div>
            <h1 className="h-lg">You climbed a step.</h1>
            <p className="lede">EM Waves Block 1 complete. That is one more chapter between you and the exam.</p>
            <span className="earned">{I.chevron(18)} New chevron earned — Physics · EM Waves</span>
          </div>
          <div className="stat-tiles">
            <div><strong>80%</strong><small>Accuracy</small></div>
            <div><strong>14:32</strong><small>Time taken</small></div>
            <div><strong>+160</strong><small>XP earned</small></div>
          </div>
        </>
      ) : (
        <>
          <p className="small-label">Session report · EM Waves Block 1</p>
          <div className="report-head"><div><h1 className="h-xl">16<span className="dim">/20</span></h1><p className="lede">Score +16 · no negative marking in this paper</p></div><span className="earned">{I.bolt(16)} +160 XP</span></div>
          {[['Correct', 16, 'var(--good)'], ['Wrong', 3, 'var(--bad)'], ['Skipped', 1, 'var(--muted)']].map(([n, v, c]) => (
            <div key={n} className="subj-row"><span>{n}</span><span className="subj-track"><span style={{ width: `${v * 5}%`, background: c }} /></span><strong>{v}</strong></div>
          ))}
          <div className="stat-tiles">
            <div><strong>80%</strong><small>Accuracy</small></div>
            <div><strong>44s</strong><small>Avg / question</small></div>
            <div><strong>14:32</strong><small>Total time</small></div>
          </div>
          <div className="mistake-box"><strong>3 mistakes saved</strong><p>Q4 · Q11 · Q17 — they are in your Mistake Vault, ready in Revise.</p></div>
        </>
      )}
      <button type="button" className="cta" onClick={() => go('question')}>Next: Block 2</button>
      <button type="button" className="ghost-btn wide" onClick={() => go('question')}>Review all 20 answers</button>
    </div>
  );
}

function PassScreen() {
  const [plan, setPlan] = useState('y');
  return (
    <div className="scr">
      <span className="earned beta">{I.bolt(15)} Free Beta — everything is open right now</span>
      <h1 className="h-lg">The Pass is coming.<br />Today, it costs you nothing.</h1>
      <p className="lede">While the beta runs, every block, PYQ, mock, note and deck is open to everyone. When the Pass launches, these founding prices are locked for early users — no fake countdown, no pressure.</p>
      <div className="plans" role="radiogroup" aria-label="Founding Pass plans">
        {[['3', 'months', 99, '₹33 a month', 'm'], ['1', 'year', 249, '₹21 a month · better value', 'y']].map(([n, unit, price, per, id]) => (
          <button key={id} type="button" role="radio" aria-checked={plan === id} className={`plan ${plan === id ? 'picked' : ''}`} onClick={() => setPlan(id)}>
            <span><strong>{n} {unit}</strong><small>{per}</small></span><span className="price">₹{price}</span>
          </button>
        ))}
      </div>
      <p className="one-time">One-time payment at launch. No auto-renewal. No card stored.</p>
      <button type="button" className="cta">Remind me when the Pass launches</button>
      <div className="free-forever">
        <strong>Free stays free — beta or not</strong>
        <p>Block 1 of every chapter, the first PYQ paper, the first mock and starter decks stay free forever. That is a promise, not a trial.</p>
      </div>
      <ul className="pass-list">
        <li>{I.check(15)} One Pass covers all 5 exams — AAI ATC, AFCAT, ICG AC, CDS, NDA</li>
        <li>{I.check(15)} Every new block, paper and deck included while active</li>
        <li>{I.check(15)} Mistake Vault and full rank analytics included</li>
      </ul>
    </div>
  );
}

/* ================= lab shell ================= */
const DIRECTIONS = [
  { id: 'climb', name: 'The Climb', hi: 'चढ़ाई', claim: 'Syllabus ek chadhai hai. Har block = ek step upar, exam day = choti (summit). Navigation: neeche Path-first tabs. Home pe ek hi kaam dikhta hai — agla step.', nav: ['Path', 'Practice', 'Mocks', 'Ranks', 'Me'], icons: [I.chevron, I.book, I.target, I.chart, I.user] },
  { id: 'brief', name: 'The Briefing', hi: 'आज का brief', claim: 'Har subah ek brief: aaj ke 3 kaam, kitna time lagega, bas. Navigation: Today-first tabs. Question screen asal CBT jaisa — palette, timer, sections.', nav: ['Today', 'Practice', 'Revise', 'Progress'], icons: [I.flag, I.book, I.cards, I.chart] },
];
const SCREEN_TABS = [['home', 'Home'], ['question', 'Question'], ['result', 'Result'], ['pass', 'Pass']];

export function DesignLab() {
  const [dir, setDir] = useState('climb');
  const [screen, setScreen] = useState('home');
  const [homeMode, setHomeMode] = useState('new');
  const [qState, setQState] = useState('open');
  const [dark, setDark] = useState(false);
  const d = DIRECTIONS.find((x) => x.id === dir);
  return (
    <main className={`design-lab dir-${dir} ${dark ? 'theme-dark' : 'theme-light'}`}>
      <header className="lab-header">
        <div className="lab-top">
          <span className="brand">Rank<strong>Volt</strong> · Design Lab v3</span>
          <button type="button" className="toggle" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setDark(!dark)}>{dark ? '☀ Light' : '☾ Dark'}</button>
        </div>
        <div className="dir-strip" role="tablist" aria-label="Design directions">
          {DIRECTIONS.map((x, i) => (
            <button key={x.id} type="button" role="tab" aria-selected={dir === x.id} className={dir === x.id ? 'on' : ''} onClick={() => setDir(x.id)}>
              0{i + 1} · {x.name} <span>{x.hi}</span>
            </button>
          ))}
        </div>
        <div className="scr-strip">
          <div className="scr-tabs" role="tablist" aria-label="Screens">
            {SCREEN_TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={screen === id} className={screen === id ? 'on' : ''} onClick={() => setScreen(id)}>{label}</button>
            ))}
          </div>
          {screen === 'home' && (
            <div className="state-chips" role="group" aria-label="Home state">
              {[['new', 'New user'], ['progress', 'With progress']].map(([id, l]) => <button key={id} type="button" aria-pressed={homeMode === id} className={homeMode === id ? 'on' : ''} onClick={() => setHomeMode(id)}>{l}</button>)}
            </div>
          )}
          {screen === 'question' && (
            <div className="state-chips" role="group" aria-label="Question state">
              {[['open', 'Unanswered'], ['correct', 'Correct'], ['wrong', 'Wrong']].map(([id, l]) => <button key={id} type="button" aria-pressed={qState === id} className={qState === id ? 'on' : ''} onClick={() => setQState(id)}>{l}</button>)}
            </div>
          )}
        </div>
      </header>

      <div className="lab-layout">
        <section className="intro" aria-live="polite">
          <p className="intro-no">Direction {dir === 'climb' ? '01' : '02'} of 02 — bilkul alag soch</p>
          <h1>{d.name} <em>{d.hi}</em></h1>
          <p>{d.claim}</p>
          <p className="intro-note">Har screen try karo: Home (new / progress dono), Question me option select karke dekho — sahi pe +10 XP feedback, galat pe Mistake Vault. Result aur Pass bhi live hai. Exam: <strong>{EXAMS[0].short}</strong> hi rakha hai taaki Home aur content ek hi exam ki baat karein.</p>
          <p className="intro-note warn">Beta sach: abhi sab open hai — Pass page isीलिए kuch bech nahi rahi, sirf founding price dikha rahi hai.</p>
        </section>

        <section className="stage">
          <div className="phone">
            <div className="phone-bar">
              <span className="phone-brand"><span className="brand-mark">{I.chevron(16)}</span> RankVolt</span>
              <span className="phone-right">{screen === 'home' && dir === 'climb' && homeMode === 'progress' ? <span className="streak-chip">{I.flame(14)} 6</span> : null}<SampleChip /></span>
            </div>
            {screen === 'home' && (dir === 'climb' ? <ClimbHome mode={homeMode} go={setScreen} /> : <BriefHome mode={homeMode} go={setScreen} />)}
            {screen === 'question' && <QuestionScreen dir={dir} qState={qState} setQState={setQState} />}
            {screen === 'result' && <ResultScreen dir={dir} go={setScreen} />}
            {screen === 'pass' && <PassScreen />}
            <nav className="phone-nav" aria-label="App">
              {d.nav.map((n, i) => {
                const Ic = d.icons[i];
                const active = (screen === 'home' && i === 0) || (screen === 'pass' && n === 'Me');
                return <button key={n} type="button" className={active ? 'on' : ''} onClick={() => { if (i === 0) setScreen('home'); if (n === 'Me') setScreen('pass'); }}><Ic />{n}</button>;
              })}
            </nav>
          </div>
          <p className="stage-cap">360px width ke hisaab se designed · scroll karke pura screen dekho</p>
        </section>
      </div>
    </main>
  );
}
