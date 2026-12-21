import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, CircleHelp, Compass, Flame, Home, Layers3, Moon, Plane, RotateCcw, Shield, Sparkles, Sun, Target, Timer, Zap } from 'lucide-react';
import { EXAMS } from '../core/exams.js';
import './design-lab.css';

const CONCEPTS = [
  { id: 'flightline', no: '01', name: 'Flightline', type: 'The mission-control cockpit', tagline: 'Your next rank is in reach.', palette: 'Ink · runway teal · signal orange', motion: 'Tactical slide + runway progress', persona: 'A precise, aviation-first command center. Every tap should feel like clearing the next checkpoint.' },
  { id: 'fieldnotes', no: '02', name: 'Field Notes', type: 'The scholar’s pocket journal', tagline: 'Small steps. Strong service.', palette: 'Paper · forest · vermilion', motion: 'Page lift + ink underline', persona: 'A warm, human study journal: quiet editorial type, printed-paper texture, and tactile checklists.' },
  { id: 'voltage', no: '03', name: 'Voltage', type: 'The tactical training OS', tagline: 'Make every mark count.', palette: 'Carbon · volt lime · warm signal amber', motion: 'Radar sweep · scanline · hard snap', persona: 'A near-future mission console: deliberate telemetry, lit target paths, sharp typography and one vivid signal color.' },
  { id: 'orbit', no: '04', name: 'Orbit', type: 'The personal learning constellation', tagline: 'Find your next orbit.', palette: 'Cloud · ultramarine · lilac', motion: 'Orbiting dots + soft rise', persona: 'A calm, spatial learning map where goals, subjects and exam paths form one navigable constellation.' },
  { id: 'formation', no: '05', name: 'Formation', type: 'A modern Indian study collective', tagline: 'Ready, together.', palette: 'Saffron · indigo · leaf', motion: 'Formation stagger + flag wave', persona: 'A confident, community-led system with geometric Indian cues, celebratory color and shared momentum.' },
];
const SCREEN_TABS = [
  { id: 'welcome', label: 'Welcome' }, { id: 'exams', label: 'Exams' }, { id: 'home', label: 'Home' }, { id: 'practice', label: 'Practice' },
];
const PILLARS = [
  { title: '20-Q Blocks', sub: 'Build one chapter at a time', icon: Layers3, tone: 'cyan' },
  { title: 'PYQ Vault', sub: 'Learn from real papers', icon: BookOpen, tone: 'amber' },
  { title: 'Full Mocks', sub: 'Train under exam time', icon: Timer, tone: 'violet' },
  { title: 'Short Notes', sub: 'Revise the essentials', icon: Sparkles, tone: 'green' },
  { title: 'Flashcards', sub: 'Recall faster, daily', icon: Zap, tone: 'pink' },
];
const OPTIONS = ['The angle between magnetic field and propagation direction is 90°', 'The wave travels parallel to the magnetic field', 'The electric field is always zero', 'The wave needs a material medium'];

function Portrait({ styleId = 'pilot', kind = 'pilot', size = 46 }) {
  const colors = styleId === 'fieldnotes'
    ? { bg: '#E7D9BB', skin: '#BD7957', hair: '#383128', coat: '#315743', mark: '#C75E42' }
    : styleId === 'voltage'
      ? { bg: '#D8FF39', skin: '#9C624A', hair: '#141612', coat: '#20241B', mark: '#F5F2E8' }
      : styleId === 'orbit'
        ? { bg: '#DFE8FF', skin: '#B87557', hair: '#292C59', coat: '#606EE3', mark: '#A7B3FF' }
        : styleId === 'formation'
          ? { bg: '#FFE0B1', skin: '#A96343', hair: '#26203D', coat: '#3C3D73', mark: '#E4773C' }
          : { bg: '#C9E9E3', skin: '#A96649', hair: '#172C34', coat: '#123F49', mark: '#F1A66C' };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`${kind} avatar`} className="lab-avatar">
      <circle cx="32" cy="32" r="31" fill={colors.bg} />
      <path d="M12 58c2-12 9-18 20-18s18 6 20 18" fill={colors.coat} />
      <path d="M25 37h14v10c-4 4-10 4-14 0z" fill={colors.skin} />
      <ellipse cx="32" cy="27" rx="14" ry="17" fill={colors.skin} />
      <path d="M18 25c0-13 7-19 15-19 10 0 16 7 14 20-2-4-5-7-9-9-3 4-10 7-20 8z" fill={colors.hair} />
      <path d="M20 23c3-8 8-11 12-11 6 0 12 4 13 12" fill="none" stroke={colors.mark} strokeWidth="3" strokeLinecap="round" />
      <circle cx="27" cy="29" r="1.1" fill="#231F20"/><circle cx="37" cy="29" r="1.1" fill="#231F20" />
      <path d="M28 35c2 2 6 2 8 0" fill="none" stroke="#713E34" strokeWidth="1.5" strokeLinecap="round" />
      {kind === 'pilot' ? <path d="M19 24h26l-3-5H22z" fill={colors.mark} /> : null}
      {kind === 'navigator' ? <path d="M32 45l5 5-5 5-5-5z" fill={colors.mark} /> : null}
      {kind === 'cadet' ? <path d="M23 18l9-7 9 7-9 3z" fill={colors.mark} /> : null}
    </svg>
  );
}

function ConceptIcon({ concept, size = 16 }) {
  if (concept === 'flightline') return <Plane size={size} />;
  if (concept === 'fieldnotes') return <BookOpen size={size} />;
  if (concept === 'voltage') return <Zap size={size} />;
  if (concept === 'orbit') return <Compass size={size} />;
  return <Shield size={size} />;
}

function Pill({ children, className = '' }) { return <span className={`lab-pill ${className}`}>{children}</span>; }

function Wordmark({ concept }) {
  return <div className="lab-wordmark"><span className="lab-mark"><ConceptIcon concept={concept.id} size={17} /></span><span>RANK<span className="lab-word-accent">VOLT</span><small>OFFICER PREP · INDIA</small></span></div>;
}

function PhoneHeader({ concept, exam, setScreen }) {
  return <div className="phone-top"><button className="phone-word" type="button" onClick={() => setScreen('home')} aria-label="Go to home"><Wordmark concept={concept} /></button><button className="phone-exam-switch" type="button" onClick={() => setScreen('exams')} aria-label="Switch exam"><span>{exam.short}</span><ChevronDown size={13} /></button></div>;
}

function Welcome({ concept, exam, setScreen, clickCount }) {
  return <div className={`screen-content welcome-layout welcome-${concept.id}`}>
    <div className="welcome-topline"><Pill>YOUR NEXT CHAPTER STARTS HERE</Pill><span className="live-dot">5 EXAMS · ONE FOCUS</span></div>
    <div className="welcome-copy"><h1>Train for the<br /><em>{concept.id === 'fieldnotes' ? 'call.' : concept.id === 'formation' ? 'calling.' : 'moment.'}</em></h1><p>Focused preparation for India’s defence &amp; aviation exams. Made for the work behind the uniform.</p></div>
    <div className={`welcome-art ${concept.id === 'voltage' ? 'voltage-art' : ''}`} aria-label={concept.id === 'voltage' ? 'Voltage flightline illustration' : 'RankVolt aspirant avatars'}>
      {concept.id === 'voltage' ? (
        <div className="voltage-visual">
          <img src="/voltage-flightdeck.png" alt="Aviation aspirant tracking a target across a night-sky radar" width="768" height="576" loading="lazy" decoding="async" />
          <span className="voltage-hud voltage-hud-top">SIM // 01 <i /> LIVE</span>
          <span className="voltage-hud voltage-hud-bottom">FLIGHTLINE <b>03 — 05</b></span>
          <span className="voltage-crosshair" aria-hidden="true" />
          <span className="voltage-scanline" aria-hidden="true" />
        </div>
      ) : (
        <><div className="art-disc" /><Portrait styleId={concept.id} kind="pilot" size={76} /><div className="portrait-small portrait-one"><Portrait styleId={concept.id} kind="navigator" size={51} /></div><div className="portrait-small portrait-two"><Portrait styleId={concept.id} kind="cadet" size={46} /></div><span className="art-stamp">EST. FOR<br />ASPIRANTS</span></>
      )}
    </div>
    <div className="welcome-cta"><button className="lab-button lab-primary" type="button" onClick={() => setScreen('exams')}>Choose your exam <ArrowRight size={17} /></button><div className="trust-row"><span className="trust-avatars"><Portrait styleId={concept.id} kind="pilot" size={24} /><Portrait styleId={concept.id} kind="navigator" size={24} /><Portrait styleId={concept.id} kind="cadet" size={24} /></span><span>One focused plan. Five real pathways.</span></div></div>
    {clickCount > 0 ? <span className="click-note" role="status">Nice. Your preview is responding.</span> : null}
  </div>;
}

function ExamPicker({ concept, examId, onChoose, setScreen }) {
  return <div className="screen-content exam-picker-screen"><div className="eyebrow-row"><Pill>CHOOSE YOUR MISSION</Pill><span>01 / 05</span></div><h1 className="screen-title">Which uniform<br />are you working for?</h1><p className="screen-lede">Your exam shapes your papers, marking and daily practice. Switch any time.</p>
    <div className="exam-options" role="list" aria-label="Five defence and aviation exams">{EXAMS.map((item, i) => <button key={item.id} className={`exam-option ${examId === item.id ? 'is-selected' : ''}`} type="button" onClick={() => onChoose(item.id)} aria-pressed={examId === item.id}><span className="exam-index">0{i + 1}</span><span className="exam-copy"><strong>{item.name}</strong><small>{item.id === 'aai-je-atc' ? 'Air Traffic Control' : item.id === 'afcat' ? 'Air Force' : item.id === 'icg-cgcat' ? 'Coast Guard' : item.id === 'upsc-cds' ? 'Combined Defence Services' : 'National Defence Academy'}</small></span><span className="exam-check">{examId === item.id ? <Check size={15} /> : <ArrowUpRight size={15} />}</span></button>)}</div>
    <div className="picker-foot"><span><Shield size={14} /> Official-style paper paths</span><button className="lab-button lab-primary" type="button" onClick={() => setScreen('home')}>Continue <ArrowRight size={16} /></button></div>
  </div>;
}

function HomeDashboard({ concept, exam, setScreen, onSwitchExam }) {
  return <div className={`screen-content home-screen home-${concept.id}`}>
    <div className="home-greeting"><div><span className="eyebrow">MONDAY · YOUR STUDY DESK</span><h1>Good morning,<br /><em>future officer.</em></h1></div><Portrait styleId={concept.id} kind="pilot" size={49} /></div>
    <button type="button" className="home-exam-card" onClick={onSwitchExam}><span className="exam-card-mark"><ConceptIcon concept={concept.id} size={19} /></span><span><small>YOUR ACTIVE EXAM</small><strong>{exam.name}</strong></span><span className="switch-label">SWITCH <ArrowRight size={12} /></span></button>
    <div className="streak-row"><div className="streak-big"><Flame size={17} fill="currentColor" /><strong>04</strong><span>day streak</span></div><div className="streak-copy"><span className="eyebrow">DAILY FLIGHT PLAN</span><strong>1 of 3 missions cleared</strong><div className="progress-track"><span style={{ width: '34%' }} /></div></div></div>
    <div className="section-heading"><div><span className="eyebrow">THE FIVE PILLARS</span><h2>Make today count</h2></div><button type="button" className="text-link" onClick={() => setScreen('practice')}>Open practice <ArrowRight size={13} /></button></div>
    <div className="pillar-grid">{PILLARS.map((item, index) => <button key={item.title} type="button" className={`pillar-card pillar-${item.tone}`} onClick={() => setScreen('practice')}><span className="pillar-icon"><item.icon size={17} /></span><span className="pillar-number">0{index + 1}</span><strong>{item.title}</strong><small>{item.sub}</small><ArrowUpRight className="pillar-arrow" size={14} /></button>)}</div>
    <button className="rank-card" type="button" onClick={() => setScreen('practice')}><span className="rank-symbol"><Target size={19} /></span><span><small>NEXT BEST STEP</small><strong>Physics · Electromagnetic waves</strong><em>20 questions · ~18 min</em></span><span className="round-arrow"><ArrowRight size={16} /></span></button>
    <nav className="mini-nav" aria-label="Preview navigation"><button className="active" onClick={() => setScreen('home')}><Home size={16} />Home</button><button onClick={() => setScreen('practice')}><BookOpen size={16} />Study</button><button onClick={() => setScreen('practice')}><Layers3 size={16} />Revise</button><button onClick={() => setScreen('practice')}><Target size={16} />Stats</button></nav>
  </div>;
}

function Practice({ concept, exam, answer, setAnswer, started, setStarted, reviewFlag, setReviewFlag }) {
  return <div className="screen-content practice-screen"><div className="practice-top"><button className="back-link" type="button" onClick={() => setStarted(false)}><ArrowLeft size={15} /> Study path</button><Pill>CHAPTER BLOCK · {exam.short}</Pill></div>
    <div className="practice-heading"><span className="eyebrow">PHYSICS / ELECTROMAGNETIC WAVES</span><h1>{started ? 'Your practice run' : 'One block. Full focus.'}</h1><p>Foundation set · 20 questions · No timer pressure</p></div>
    <div className="block-progress"><div><span>QUESTION <b>01</b> <i>/ 20</i></span><span>01:24 <Timer size={13} /></span></div><div className="progress-track"><span style={{ width: '5%' }} /></div></div>
    <div className="question-card"><div className="question-meta"><Pill>CONCEPT CHECK</Pill><button type="button" aria-label="Question help"><CircleHelp size={16} /></button></div><h2>For an electromagnetic wave, the electric field and magnetic field are always…</h2><p className="question-hindi">विद्युतचुंबकीय तरंग में विद्युत क्षेत्र और चुंबकीय क्षेत्र हमेशा…</p><div className="answer-list">{OPTIONS.map((option, index) => <button className={`answer-option ${answer === index ? 'selected-answer' : ''}`} type="button" key={option} onClick={() => setAnswer(index)}><span>{String.fromCharCode(65 + index)}</span>{option}{answer === index ? <Check size={15} /> : null}</button>)}</div><div className="question-footer"><button type="button" className={`review-toggle ${reviewFlag ? 'review-active' : ''}`} onClick={() => setReviewFlag(!reviewFlag)} aria-pressed={reviewFlag}><ArrowDown size={13} /> {reviewFlag ? 'Marked for review' : 'Mark for review'}</button><span>+1 / 0</span></div></div>
    <button className="lab-button lab-primary practice-next" type="button" onClick={() => { setStarted(true); if (answer == null) setAnswer(0); }}>{started ? 'Save & next question' : 'Start this 20-Q block'} <ArrowRight size={16} /></button>
    <div className="practice-footnote"><span className="safe-check"><Check size={12} /></span>Progress saves as you go <span>·</span>First-attempt rank stays protected</div>
  </div>;
}

export function DesignLab() {
  const [conceptId, setConceptId] = useState('voltage');
  const [dark, setDark] = useState(true);
  const [screenId, setScreenId] = useState('welcome');
  const [examId, setExamId] = useState(EXAMS[0].id);
  const [answer, setAnswer] = useState(null);
  const [reviewFlag, setReviewFlag] = useState(false);
  const [started, setStarted] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const concept = CONCEPTS.find((item) => item.id === conceptId) || CONCEPTS[0];
  const exam = EXAMS.find((item) => item.id === examId) || EXAMS[0];
  const setScreen = (next) => { setScreenId(next); setClickCount((count) => count + 1); };
  return <main className={`design-lab concept-${concept.id} ${dark ? 'theme-dark' : 'theme-light'}`}>
    <header className="lab-header"><div className="lab-header-top"><a className="lab-brand" href="/design-lab" aria-label="RankVolt Design Lab"><span className="lab-brand-icon"><Zap size={16} fill="currentColor" /></span><span>RankVolt <b>Design Lab</b></span></a><div className="lab-controls"><span className="preview-badge">PRIVATE CONCEPT REVIEW</span><button className="theme-toggle" type="button" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={15} /> : <Moon size={15} />}<span>{dark ? 'Light' : 'Dark'}</span></button></div></div>
      <div className="concept-strip" role="tablist" aria-label="Choose a design concept">{CONCEPTS.map((item) => <button key={item.id} type="button" role="tab" aria-selected={concept.id === item.id} className={`concept-tab ${concept.id === item.id ? 'selected' : ''}`} onClick={() => setConceptId(item.id)}><span>{item.no}</span>{item.name}</button>)}</div>
      <div className="screen-strip" role="tablist" aria-label="Choose a preview screen">{SCREEN_TABS.map((tab) => <button key={tab.id} role="tab" aria-selected={screenId === tab.id} className={screenId === tab.id ? 'screen-tab selected' : 'screen-tab'} type="button" onClick={() => setScreen(tab.id)}>{tab.label}</button>)}</div>
    </header>
    <div className="lab-layout"><section className="concept-intro" aria-live="polite"><div className="intro-kicker"><span>CONCEPT {concept.no}</span><span className="intro-line" /></div><h1>{concept.name}<br /><em>{concept.type}</em></h1><p>{concept.persona}</p><div className="concept-specs"><div><span>TAGLINE</span><strong>“{concept.tagline}”</strong></div><div><span>COLOR LANGUAGE</span><strong>{concept.palette}</strong></div><div><span>MOTION LANGUAGE</span><strong>{concept.motion}</strong></div></div><div className="avatar-set"><div className="avatar-heading"><span>INLINE SVG AVATAR FAMILY</span><span>ZERO IMAGE WEIGHT</span></div><div className="avatar-line"><Portrait styleId={concept.id} kind="pilot" size={42} /><Portrait styleId={concept.id} kind="navigator" size={42} /><Portrait styleId={concept.id} kind="cadet" size={42} /><span className="avatar-caption">Pilot · Navigator · Cadet</span></div></div><div className="interaction-hint"><span><Sparkles size={15} /></span><p>Tap around: choose exams, change tabs, pick an answer and run the sample block.</p></div><div className="concept-count"><b>{String(CONCEPTS.indexOf(concept) + 1).padStart(2, '0')}</b><span>of 05 original directions</span><button type="button" onClick={() => { const i = CONCEPTS.indexOf(concept); setConceptId(CONCEPTS[(i + 1) % CONCEPTS.length].id); }} aria-label="Next concept"><ArrowRight size={16} /></button></div></section>
      <section className="phone-stage" aria-label={`${concept.name} ${SCREEN_TABS.find((tab) => tab.id === screenId)?.label} screen preview`}><div className="phone-caption"><span>LIVE MOBILE PREVIEW</span><span>390 × 844</span></div><div className="phone-shell"><div className="phone-screen"><PhoneHeader concept={concept} exam={exam} setScreen={setScreen} />{screenId === 'welcome' ? <Welcome concept={concept} exam={exam} setScreen={setScreen} clickCount={clickCount} /> : null}{screenId === 'exams' ? <ExamPicker concept={concept} examId={examId} onChoose={setExamId} setScreen={setScreen} /> : null}{screenId === 'home' ? <HomeDashboard concept={concept} exam={exam} setScreen={setScreen} onSwitchExam={() => setScreen('exams')} /> : null}{screenId === 'practice' ? <Practice concept={concept} exam={exam} answer={answer} setAnswer={setAnswer} started={started} setStarted={setStarted} reviewFlag={reviewFlag} setReviewFlag={setReviewFlag} /> : null}</div></div><div className="phone-caption phone-caption-bottom"><span>INTERACTIVE PROTOTYPE</span><span>NO BACKEND · NO AUTH</span></div></section><aside className="side-note"><div className="side-note-mark"><RotateCcw size={16} /></div><strong>Exploration, not production.</strong><p>All five directions are isolated from the real app. Nothing here writes to your account or changes your study data.</p><div className="side-note-legend"><span><i className="legend-dot" /> 5 pathways</span><span><i className="legend-dot legend-dot-accent" /> {dark ? 'Dark canvas' : 'Light canvas'}</span><span><i className="legend-dot legend-dot-live" /> Touch-ready</span></div></aside></div>
    <footer className="lab-footer"><span>RANKVOLT · DESIGN EXPLORATION</span><span>Choose a concept, then tell us what to refine.</span></footer>
  </main>;
}
