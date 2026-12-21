import { useState } from 'react';
import { Bookmark, Check, ChevronDown, Flag, Languages, Moon, Sun, Timer } from 'lucide-react';
import { EXAMS, PAPERS } from '../core/exams.js';
import './design-lab.css';

/*
 * RankVolt Design Lab — Phase 3 of the redesign brief.
 * Three genuinely different directions, each shown on the SAME three screens
 * (Home, Question, Pass) in light + dark, English + Hindi.
 * Isolated prototype: no auth, no Supabase, no writes. Prices come from the
 * real Pass config values (₹99 / 3 months, ₹249 / 1 year, one-time payment).
 */

const CONCEPTS = [
  {
    id: 'chart', no: '01', name: 'The Course Chart', hindi: 'नक्शा',
    type: 'Exam tak ka naksha',
    persona: 'ek navigation chart — jaise ATC screen ya samundar ka chart. Har student kahin se shuru karke exam day tak ek route plot karta hai. Home ek card-grid nahi, ek plotted rasta hai: aaj ka leg, peeche ki doori, aage ka exam day.',
    tagline: '“Har din, ek leg aage.”',
    palette: 'Light: chart-paper cream, ink-neela, signal coral · Dark: gehri raat ka samundar, halki phosphor-hari rekha — invert nahi, alag se socha hua.',
    shape: 'Route-line, coordinate ticks, compass rose. Koi rounded-card grid nahi.',
    motion: 'Route aage badhti hai (draw-on), aur kuch nahi. Slow phones pe bhi halka.',
  },
  {
    id: 'copy', no: '02', name: 'The Practice Copy', hindi: 'अभ्यास कॉपी',
    type: 'Roz wali abhyaas copy',
    persona: 'Har aspirant ki asal zindagi: ek ruled copy, margin me laal line, pen se sahi ke nishaan. RankVolt wahi copy ban jaye — shant, garam, bina shor. Home ek khula page hai, Stats ek “copy check hui” wali feeling.',
    tagline: '“Aaj ka page bhar diya.”',
    palette: 'Light: copy ka safed-kaagaz, syahi-neela, margin-laal · Dark: raat ki slate — chalk-jaisi halki roshni, neend-friendly, pure black nahi.',
    shape: 'Ruled lines, margin line, square tick-boxes, haath ke nishaan (✓). Serif headings jaise copy ke pehle page pe naam.',
    motion: 'Page palatne jaisa halka lift; tick bante hi chhota sa ink-fill. Reduced-motion pe sab band.',
  },
  {
    id: 'parcha', no: '03', name: 'The Admit Card', hindi: 'पर्चा',
    type: 'Pariksha parcha, izzat wala',
    persona: 'Admit card — woh ek kaagaz jo aspirant sabse sambhal ke rakhta hai. Usika samman, usiki saaf-suthri sarkari chhap: stamp, perforation, roll-number wali garv-bhari feeling. Pass page isme sach-much ek admit card hai jisme ched (perforation) hai.',
    tagline: '“Apna parcha, apni pehchan.”',
    palette: 'Light: haathi-daant (ivory), gehara indigo syahi, haldi-peela sirf stamp ke liye · Dark: raat ki syahi-indigo notice-board, chaandi-jaisa safed akshar.',
    shape: 'Perforated kinare, gol stamp, seedhi katai (straight cuts). Koi gradient, koi chamak nahi.',
    motion: 'Stamp lagne jaisa ek chhota “thap” — sirf Pass lene pe. Baaki sab still.',
  },
];

const SCREENS = [
  { id: 'home', en: 'Home', hi: 'होम' },
  { id: 'question', en: 'Question', hi: 'सवाल' },
  { id: 'pass', en: 'Pass', hi: 'पास' },
];

const T = {
  en: {
    morning: 'Tuesday morning', hello: 'Namaste, Aarav.', dayLine: 'Day 1 of your preparation. Nothing attempted yet — and that is exactly where everyone starts.',
    setDate: 'Set your exam date', setDateSub: 'One date. It will shape your daily plan. Asked once, never again.',
    today: 'Today, just one thing', nextTitle: 'Physics — Electromagnetic Waves', nextSub: 'Block 1 · 20 questions · about 18 minutes · +1 for right, 0 for wrong',
    start: 'Start Block 1 (free)', ways: 'Five ways to study', honest: 'Straight talk',
    honestBody: 'Blocks, PYQs and mocks for ICG AC are still being prepared. Until they arrive, we will show you what is ready — never a made-up number.',
    week: 'This week', attempted: 'attempted', qOf: 'Question 7 of 20', mark: 'Mark for later', saveNext: 'Save & next',
    clear: 'Clear answer', saved: 'Saved automatically', passTitle: 'One pass. All five exams.',
    passSub: 'AAI ATC, AFCAT, ICG AC, CDS and NDA — every block, PYQ, mock, note and flashcard deck.',
    best: 'Better value', perMonth: 'a month', oneTime: 'One-time payment. No auto-renewal, no card saved.',
    get: 'Get the Pass', free: 'Stay free', freeSub: 'Block 1 of every chapter, first PYQ paper, first mock and starter decks stay free — forever, not a trial.',
    pillars: [['Chapter Blocks', '20 questions at a time, chapter by chapter'], ['Previous-year papers', 'Real papers, year by year'], ['Full mocks', 'Full paper, real exam time'], ['Short notes', 'What to revise the night before'], ['Flashcards', 'Two minutes, anywhere']],
  },
  hi: {
    morning: 'मंगलवार की सुबह', hello: 'नमस्ते, आरव।', dayLine: 'आपकी तैयारी का पहला दिन। अभी कुछ attempt नहीं हुआ — हर किसी की शुरुआत यहीं से होती है।',
    setDate: 'अपनी परीक्षा की तारीख़ चुनें', setDateSub: 'बस एक तारीख़। इसी से आपका रोज़ का plan बनेगा। एक बार पूछेंगे, बार-बार नहीं।',
    today: 'आज बस एक काम', nextTitle: 'Physics — विद्युतचुंबकीय तरंगें', nextSub: 'Block 1 · 20 सवाल · लगभग 18 मिनट · सही पर +1, ग़लत पर 0',
    start: 'Block 1 शुरू करें (मुफ़्त)', ways: 'पढ़ने के पाँच तरीक़े', honest: 'सीधी बात',
    honestBody: 'ICG AC के Blocks, PYQ और mocks अभी तैयार हो रहे हैं। जब तक वे नहीं आते, हम वही दिखाएँगे जो तैयार है — कोई बना हुआ number नहीं।',
    week: 'इस हफ़्ते', attempted: 'attempt हुए', qOf: 'सवाल 7 / 20', mark: 'बाद के लिए निशान', saveNext: 'Save करके आगे',
    clear: 'जवाब हटाएँ', saved: 'अपने आप save हो रहा है', passTitle: 'एक पास। पाँचों परीक्षाएँ।',
    passSub: 'AAI ATC, AFCAT, ICG AC, CDS और NDA — हर block, PYQ, mock, notes और flashcard deck।',
    best: 'ज़्यादा फ़ायदेमंद', perMonth: 'प्रति माह', oneTime: 'एक बार का भुगतान। कोई auto-renewal नहीं, कोई card save नहीं।',
    get: 'पास लें', free: 'मुफ़्त रहें', freeSub: 'हर chapter का Block 1, पहला PYQ paper, पहला mock और starter decks हमेशा मुफ़्त रहेंगे — trial नहीं।',
    pillars: [['Chapter Blocks', 'एक बार में 20 सवाल, chapter के हिसाब से'], ['पिछले साल के paper', 'असली paper, साल के हिसाब से'], ['Full mocks', 'पूरा paper, असली परीक्षा का समय'], ['Short notes', 'परीक्षा से एक रात पहले क्या दोहराना है'], ['Flashcards', 'दो मिनट, कहीं भी']],
  },
};

const OPTIONS = [
  { en: 'They are perpendicular to each other and to the direction of travel', hi: 'वे एक-दूसरे के और चलने की दिशा के लंबवत होते हैं' },
  { en: 'They travel parallel to each other', hi: 'वे एक-दूसरे के समांतर चलते हैं' },
  { en: 'The electric field is always zero', hi: 'विद्युत क्षेत्र हमेशा शून्य होता है' },
  { en: 'The wave needs a material medium', hi: 'तरंग को किसी माध्यम की ज़रूरत होती है' },
];

function Home({ c, t, lang, setScreen }) {
  return (
    <div className="scr home">
      <p className="date-line">{t.morning} · {c.id === 'chart' ? 'leg 1' : c.id === 'copy' ? 'page 1' : 'roll no. —'}</p>
      <h1>{t.hello}</h1>
      <p className="lede">{t.dayLine}</p>

      <button type="button" className="date-setter">
        <span className="date-box"><strong>?</strong></span>
        <span><strong>{t.setDate}</strong><small>{t.setDateSub}</small></span>
      </button>

      {c.id === 'chart' && (
        <div className="route" aria-hidden="true">
          <span className="route-done" /><span className="route-dot now" /><span className="route-dot" /><span className="route-dot" /><span className="route-flag"><Flag size={12} /></span>
        </div>
      )}

      <h2 className="sec-title">{t.today}</h2>
      <div className="next-step">
        <p className="next-kicker">{lang === 'hi' ? 'अगला कदम' : 'Next step'}</p>
        <h3>{t.nextTitle}</h3>
        <p>{t.nextSub}</p>
        <button type="button" className="cta" onClick={() => setScreen('question')}>{t.start}</button>
      </div>

      <h2 className="sec-title">{t.ways}</h2>
      <ul className="pillar-list">
        {t.pillars.map(([title, sub], i) => (
          <li key={title}>
            {c.id === 'copy' ? <span className="tick" aria-hidden="true">{i === 0 ? <Check size={13} /> : ''}</span> : <span className="p-num">{String(i + 1).padStart(2, '0')}</span>}
            <span><strong>{title}</strong><small>{sub}</small></span>
          </li>
        ))}
      </ul>

      <div className="honest">
        <strong>{t.honest} — ICG AC</strong>
        <p>{t.honestBody}</p>
      </div>
      <p className="week-line">{t.week}: <strong>0 {t.attempted}</strong> · —</p>
    </div>
  );
}

function Question({ t, lang }) {
  const [answer, setAnswer] = useState(0);
  const [marked, setMarked] = useState(false);
  const paper = PAPERS['aai-je-atc'][0];
  return (
    <div className="scr question">
      <div className="q-top">
        <span>{t.qOf}</span>
        <span className="q-timer"><Timer size={13} /> 01:24</span>
        <span className="q-marks">+{paper.positive} / −{paper.negative}</span>
      </div>
      <div className="palette" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <span key={i} className={i < 6 ? 'done' : i === 6 ? 'now' : ''}>{i + 1}</span>)}</div>
      <p className="q-subject">Physics · Electromagnetic Waves</p>
      <h2 className="q-text">{lang === 'hi' ? 'विद्युतचुंबकीय तरंग में, विद्युत क्षेत्र और चुंबकीय क्षेत्र हमेशा…' : 'In an electromagnetic wave, the electric field and the magnetic field are always…'}</h2>
      <div className="answers" role="radiogroup" aria-label="Answers">
        {OPTIONS.map((o, i) => (
          <button key={i} type="button" role="radio" aria-checked={answer === i} className={`answer ${answer === i ? 'picked' : ''}`} onClick={() => setAnswer(i)}>
            <span className="a-key">{'ABCD'[i]}</span><span>{lang === 'hi' ? o.hi : o.en}</span>{answer === i && <Check size={15} />}
          </button>
        ))}
      </div>
      <div className="q-actions">
        <button type="button" className={`mark-btn ${marked ? 'on' : ''}`} aria-pressed={marked} onClick={() => setMarked(!marked)}><Bookmark size={14} /> {t.mark}</button>
        <button type="button" className="clear-btn" onClick={() => setAnswer(null)}>{t.clear}</button>
      </div>
      <button type="button" className="cta">{t.saveNext}</button>
      <p className="saved-line"><Check size={12} /> {t.saved}</p>
    </div>
  );
}

function Pass({ t }) {
  const [plan, setPlan] = useState('pass_1y');
  return (
    <div className="scr pass">
      <h1>{t.passTitle}</h1>
      <p className="lede">{t.passSub}</p>
      <div className="ticket">
        <div className="plans" role="radiogroup" aria-label="Plans">
          <button type="button" role="radio" aria-checked={plan === 'pass_3m'} className={`plan ${plan === 'pass_3m' ? 'picked' : ''}`} onClick={() => setPlan('pass_3m')}>
            <span><strong>3 {t.perMonth === 'a month' ? 'months' : 'महीने'}</strong><small>₹33 {t.perMonth}</small></span>
            <span className="price">₹99</span>
          </button>
          <button type="button" role="radio" aria-checked={plan === 'pass_1y'} className={`plan ${plan === 'pass_1y' ? 'picked' : ''}`} onClick={() => setPlan('pass_1y')}>
            <span><strong>1 {t.perMonth === 'a month' ? 'year' : 'साल'}</strong><small>₹21 {t.perMonth} · {t.best}</small></span>
            <span className="price">₹249</span>
          </button>
        </div>
        <div className="perf" aria-hidden="true" />
        <p className="one-time">{t.oneTime}</p>
        <button type="button" className="cta">{t.get} — {plan === 'pass_1y' ? '₹249' : '₹99'}</button>
      </div>
      <div className="free-note">
        <strong>{t.free}</strong>
        <p>{t.freeSub}</p>
      </div>
    </div>
  );
}

export function DesignLab() {
  const [conceptId, setConceptId] = useState('chart');
  const [dark, setDark] = useState(false);
  const [lang, setLang] = useState('en');
  const [screenId, setScreenId] = useState('home');
  const [examId, setExamId] = useState(EXAMS[0].id);
  const concept = CONCEPTS.find((x) => x.id === conceptId);
  const exam = EXAMS.find((x) => x.id === examId) || EXAMS[0];
  const t = T[lang];

  return (
    <main className={`design-lab concept-${concept.id} ${dark ? 'theme-dark' : 'theme-light'}`} lang={lang === 'hi' ? 'hi' : 'en'}>
      <header className="lab-header">
        <div className="lab-top">
          <span className="brand">Rank<strong>Volt</strong> · Design Lab</span>
          <div className="lab-toggles">
            <button type="button" className="toggle" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} aria-label="Switch language"><Languages size={15} /> {lang === 'en' ? 'हिन्दी' : 'English'}</button>
            <button type="button" className="toggle" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={15} /> : <Moon size={15} />} {dark ? 'Light' : 'Dark'}</button>
          </div>
        </div>
        <div className="concept-strip" role="tablist" aria-label="Design directions">
          {CONCEPTS.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={c.id === conceptId} className={c.id === conceptId ? 'on' : ''} onClick={() => setConceptId(c.id)}>
              {c.no} · {c.name} <span className="c-hindi">{c.hindi}</span>
            </button>
          ))}
        </div>
        <div className="screen-strip" role="tablist" aria-label="Preview screens">
          {SCREENS.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={s.id === screenId} className={s.id === screenId ? 'on' : ''} onClick={() => setScreenId(s.id)}>{lang === 'hi' ? s.hi : s.en}</button>
          ))}
          <label className="exam-switch">
            <span className="sr-only">Exam</span>
            <select value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Preview exam">
              {EXAMS.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}
            </select>
            <ChevronDown size={13} />
          </label>
        </div>
      </header>

      <div className="lab-layout">
        <section className="intro" aria-live="polite">
          <p className="intro-no">Direction {concept.no} of 03</p>
          <h1>{concept.name} <em>{concept.hindi}</em></h1>
          <p className="intro-type">{concept.type}</p>
          <p>{concept.persona}</p>
          <dl>
            <div><dt>Tagline</dt><dd>{concept.tagline}</dd></div>
            <div><dt>Light / dark</dt><dd>{concept.palette}</dd></div>
            <div><dt>Shape</dt><dd>{concept.shape}</dd></div>
            <div><dt>Motion</dt><dd>{concept.motion}</dd></div>
          </dl>
          <p className="intro-note">Teeno screens try karo — Home, Question, Pass. Answer select hota hai, plan select hota hai, Light/Dark aur English/हिन्दी dono toggle upar hain. Ye sirf preview hai; production app, data aur Supabase untouched hain.</p>
        </section>

        <section className="stage" aria-label={`${concept.name} preview`}>
          <div className="phone">
            <div className="phone-bar">
              <span className="phone-brand">Rank<strong>Volt</strong></span>
              <span className="phone-exam">{exam.short}</span>
            </div>
            {screenId === 'home' && <Home c={concept} t={t} lang={lang} setScreen={setScreenId} />}
            {screenId === 'question' && <Question t={t} lang={lang} />}
            {screenId === 'pass' && <Pass t={t} />}
            <nav className="phone-nav" aria-label="Preview">
              {SCREENS.map((s) => (
                <button key={s.id} type="button" className={s.id === screenId ? 'on' : ''} onClick={() => setScreenId(s.id)}>{lang === 'hi' ? s.hi : s.en}</button>
              ))}
            </nav>
          </div>
          <p className="stage-cap">360px ke hisaab se bana hai · asal phone pe kholke dekho</p>
        </section>
      </div>
    </main>
  );
}
