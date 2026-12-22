import { useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, Play, Pause, RotateCcw, Flame, Zap, Trophy, Crown,
  Clock, Award, CheckCircle2, XCircle
} from 'lucide-react';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber, EclipseHalo } from './motion.jsx';
import { playTick, playCombo, playSoftTap, playSuccess } from './sound.js';

// ================================================================
// 1. ULTRA PRO MAX FOCUS MODE TIMER (Image 1 Eclipse Focus Ring!)
// ================================================================
export function UltraFocusTimerScreen({ sessionsCompleted, isDark, onBack, onSessionComplete }) {
  const presets = [
    { id: '25', label: '25m Deep Focus', short: '25m', seconds: 25 * 60 },
    { id: '50', label: '50m Exam Sprint', short: '50m', seconds: 50 * 60 },
    { id: '5', label: '5m Reset Break', short: '5m', seconds: 5 * 60 }
  ];
  const [presetId, setPresetId] = useState('25');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const activePreset = presets.find((p) => p.id === presetId) || presets[0];

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          onSessionComplete();
          return activePreset.seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, activePreset.seconds, onSessionComplete]);

  const selectPreset = (p) => {
    setRunning(false);
    setPresetId(p.id);
    setSecondsLeft(p.seconds);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = 1 - secondsLeft / activePreset.seconds;
  const size = 248;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - progress);

  return (
    <m.div
      data-mood="calm"
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="max-w-xl mx-auto space-y-6 pb-8"
    >
      {/* Top Bar */}
      <m.div variants={BENTO_ITEM} className="flex items-center justify-between gap-2">
        <m.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onBack}
          className="rk-btn-secondary min-h-[42px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5"
        >
          <ChevronLeft size={15} />
          <span>Back</span>
        </m.button>
        <span className="rk-pill-gold px-3.5 py-1.5 rounded-full text-xs font-mono-num font-bold flex items-center gap-1.5">
          <Flame size={13} />
          <span>{sessionsCompleted} Sessions Done</span>
        </span>
      </m.div>

      {/* Atmospheric Eclipse Timer Stage */}
      <m.div
        variants={BENTO_ITEM}
        className="relative rounded-[32px] overflow-hidden border p-6 sm:p-10 text-center space-y-6"
        style={{
          backgroundColor: isDark ? '#07080D' : '#0F1E30',
          borderColor: 'rgba(229,186,105,0.30)',
          color: '#FAF6EE',
          boxShadow: 'var(--rk-elev-2)'
        }}
      >
        <img
          src="/art/nova-hero-eclipse.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 45%, rgba(229,186,105,0.12) 0%, rgba(6,7,11,0.92) 72%)'
          }}
        />

        <div className="relative z-10 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BA69]">
            NOVA Focus Chamber
          </p>
          <h1 className="font-display text-2xl font-bold text-[#FAF6EE]">
            {activePreset.label}
          </h1>
        </div>

        {/* Preset Switcher */}
        <div className="relative z-10 inline-flex p-1 rounded-full bg-white/5 border border-white/10 gap-1">
          {presets.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p)}
                className={`relative px-4 h-9 rounded-full text-xs font-bold transition-colors ${
                  active ? 'text-[#090A0D]' : 'text-[#C6C0B4] hover:text-white'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="ultraFocusPreset"
                    transition={ULTRA_SPRINGS.fluid}
                    className="absolute inset-0 rounded-full bg-[#E5BA69]"
                  />
                )}
                <span className="relative z-10">{p.short}</span>
              </button>
            );
          })}
        </div>

        {/* Breathing Eclipse SVG Ring */}
        <div className="relative z-10 flex items-center justify-center py-2">
          <div className="relative" style={{ width: size, height: size }}>
            {running && (
              <m.div
                aria-hidden="true"
                animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.72, 0.35] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-[-10px] rounded-full pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(229,186,105,0.34) 0%, transparent 70%)'
                }}
              />
            )}
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
              <defs>
                <linearGradient id="focusGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF0C2" />
                  <stop offset="100%" stopColor="#D69F3D" />
                </linearGradient>
              </defs>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="rgba(229,186,105,0.16)"
                strokeWidth={stroke}
              />
              <m.circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="url(#focusGoldGrad)"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circ}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-5xl font-extrabold tracking-tight text-[#FAF6EE]">
                {mins}:{secs}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BA69] mt-2">
                {running ? 'In The Zone' : 'Ready to Lock In'}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="relative z-10 flex items-center justify-center gap-3">
          <m.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={ULTRA_SPRINGS.tap}
            onClick={() => setRunning((r0) => !r0)}
            className="min-h-[52px] px-8 rounded-full bg-[#E5BA69] text-[#090A0D] text-sm font-extrabold flex items-center gap-2 shadow-lg"
          >
            {running ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            <span>{running ? 'Pause Sprint' : 'Start Focus'}</span>
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92, rotate: -90 }}
            transition={ULTRA_SPRINGS.bounce}
            onClick={() => { setRunning(false); setSecondsLeft(activePreset.seconds); }}
            aria-label="Reset timer"
            className="w-12 h-12 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-[#FAF6EE] flex items-center justify-center"
          >
            <RotateCcw size={17} />
          </m.button>
        </div>

        <p className="relative z-10 text-xs italic text-[#B6AFA3]">
          &ldquo;Discipline is choosing between what you want now and what you want most.&rdquo;
        </p>
      </m.div>
    </m.div>
  );
}

// Curated bilingual Defence & Aviation starter bank used when test payloads aren't hydrated in memory yet
const DEFENCE_BLITZ_STARTER = [
  {
    question: { en: 'What is the SI unit of magnetic flux?', hi: 'चुंबकीय फ्लक्स (Magnetic Flux) का SI मात्रक क्या है?' },
    options: { en: ['Tesla', 'Weber', 'Henry', 'Gauss'], hi: ['टेस्ला', 'वेबर', 'हेनरी', 'गॉस'] },
    correct_index: 1,
  },
  {
    question: { en: 'In air traffic control, what does "QNH" altimeter setting indicate?', hi: 'एयर ट्रैफिक कंट्रोल में "QNH" अल्टीमीटर सेटिंग क्या दर्शाती है?' },
    options: { en: ['Height above runway threshold', 'Altitude above mean sea level', 'Standard pressure 1013.25 hPa', 'True airspeed'], hi: ['रनवे से ऊंचाई', 'समुद्र तल (MSL) से ऊंचाई', 'मानक दाब 1013.25 hPa', 'वास्तविक वायु गति'] },
    correct_index: 1,
  },
  {
    question: { en: 'Which Article of the Indian Constitution provides for the Supreme Command of Defence Forces vested in the President?', hi: 'भारतीय संविधान का कौन सा अनुच्छेद राष्ट्रपति को रक्षा बलों का सर्वोच्च कमांडर बनाता है?' },
    options: { en: ['Article 52', 'Article 53(2)', 'Article 74', 'Article 352'], hi: ['अनुच्छेद 52', 'अनुच्छेद 53(2)', 'अनुच्छेद 74', 'अनुच्छेद 352'] },
    correct_index: 1,
  },
  {
    question: { en: 'If a matrix A is both symmetric and skew-symmetric, then A must be a:', hi: 'यदि कोई आव्यूह A सममित और विषम-सममित दोनों है, तो A होना चाहिए:' },
    options: { en: ['Diagonal matrix', 'Zero matrix', 'Identity matrix', 'Scalar matrix'], hi: ['विकर्ण आव्यूह', 'शून्य आव्यूह', 'इकाई आव्यूह', 'अदिश आव्यूह'] },
    correct_index: 1,
  },
  {
    question: { en: 'Where is the Indian Air Force Academy (AFA) located?', hi: 'भारतीय वायु सेना अकादमी (AFA) कहाँ स्थित है?' },
    options: { en: ['Dehradun', 'Dundigal (Hyderabad)', 'Khadakwasla (Pune)', 'Ezhimala (Kerala)'], hi: ['देहरादून', 'डुंडीगल (हैदराबाद)', 'खड़कवासला (पुणे)', 'एझिमाला (केरल)'] },
    correct_index: 1,
  },
  {
    question: { en: 'Which phenomenon explains why optical fibers guide light signals over long distances?', hi: 'कौन सी घटना बताती है कि ऑप्टिकल फाइबर लंबी दूरी तक प्रकाश संकेत कैसे भेजते हैं?' },
    options: { en: ['Diffraction', 'Total Internal Reflection', 'Polarization', 'Dispersion'], hi: ['विवर्तन', 'पूर्ण आंतरिक परावर्तन', 'ध्रुवण', 'वर्ण विक्षेपण'] },
    correct_index: 1,
  },
  {
    question: { en: 'The headquarters of the Indian Coast Guard (ICG) is located in:', hi: 'भारतीय तटरक्षक बल (ICG) का मुख्यालय कहाँ स्थित है?' },
    options: { en: ['Mumbai', 'New Delhi', 'Visakhapatnam', 'Kochi'], hi: ['मुंबई', 'नई दिल्ली', 'विशाखापत्तनम', 'कोच्चि'] },
    correct_index: 1,
  },
  {
    question: { en: 'What is the derivative of sin(x²) with respect to x?', hi: 'x के सापेक्ष sin(x²) का अवकलज क्या है?' },
    options: { en: ['cos(x²)', '2x cos(x²)', '2 cos(x²)', 'x² cos(x)'], hi: ['cos(x²)', '2x cos(x²)', '2 cos(x²)', 'x² cos(x)'] },
    correct_index: 1,
  },
  {
    question: { en: 'Which layer of the atmosphere contains almost all weather phenomena and commercial jet turbulence?', hi: 'वायुमंडल की किस परत में लगभग सभी मौसमी घटनाएं होती हैं?' },
    options: { en: ['Stratosphere', 'Troposphere', 'Mesosphere', 'Thermosphere'], hi: ['समताप मंडल', 'क्षोभ मंडल', 'मध्य मंडल', 'ताप मंडल'] },
    correct_index: 1,
  },
  {
    question: { en: 'The escape velocity from Earth surface is approximately:', hi: 'पृथ्वी की सतह से पलायन वेग (Escape Velocity) लगभग कितना होता है?' },
    options: { en: ['7.9 km/s', '11.2 km/s', '9.8 km/s', '15.4 km/s'], hi: ['7.9 किमी/से', '11.2 किमी/से', '9.8 किमी/से', '15.4 किमी/से'] },
    correct_index: 1,
  },
  {
    question: { en: 'National Defence Academy (NDA) is situated at:', hi: 'राष्ट्रीय रक्षा अकादमी (NDA) कहाँ स्थित है?' },
    options: { en: ['Wellington', 'Khadakwasla, Pune', 'Mhow', 'Gaya'], hi: ['वेलिंगटन', 'खड़कवासला, पुणे', 'महू', 'गया'] },
    correct_index: 1,
  },
  {
    question: { en: 'If |a| = 3, |b| = 4 and a · b = 6, what is the angle between vectors a and b?', hi: 'यदि |a| = 3, |b| = 4 और a · b = 6, तो सदिश a और b के बीच का कोण क्या है?' },
    options: { en: ['30°', '60°', '45°', '90°'], hi: ['30°', '60°', '45°', '90°'] },
    correct_index: 1,
  },
];

// ================================================================
// 2. ULTRA PRO MAX 60-SECOND SPEED BLITZ ARCADE
// ================================================================
export function UltraSpeedBlitzScreen({
  tests = [],
  targetExam,
  isDark,
  onBack,
  contentLang = 'en',
  onAwardXp,
  RichMathTextComponent,
  getBilingualText
}) {
  const questionPool = useMemo(() => {
    const targetQs = tests
      .filter((t) => t.exam_id === targetExam?.id)
      .flatMap((t) => (Array.isArray(t.questions) ? t.questions : []));
    const otherQs = tests
      .filter((t) => t.exam_id !== targetExam?.id)
      .flatMap((t) => (Array.isArray(t.questions) ? t.questions : []));
    const combined = [...targetQs, ...otherQs];
    return combined.length > 0 ? combined : DEFENCE_BLITZ_STARTER;
  }, [tests, targetExam?.id]);

  const [phase, setPhase] = useState('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [qIdx, setQIdx] = useState(0);
  const [lang, setLang] = useState(contentLang === 'hi' ? 'hi' : 'en');

  useEffect(() => {
    setLang(contentLang === 'hi' ? 'hi' : 'en');
  }, [contentLang]);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [xpWon, setXpWon] = useState(0);
  const [flashState, setFlashState] = useState(null);
  const [pickedIdx, setPickedIdx] = useState(null);
  const awardedRef = useRef(false);

  const multiplier = combo >= 4 ? 3 : combo >= 2 ? 2 : 1;
  const currentQ = questionPool[qIdx % Math.max(1, questionPool.length)];
  const qPromptText = useMemo(() => {
    if (!currentQ) return '';
    if (currentQ.question) {
      return typeof currentQ.question === 'string'
        ? currentQ.question
        : (currentQ.question[lang] || currentQ.question.en || '');
    }
    return getBilingualText ? getBilingualText(currentQ.text, lang) : String(currentQ.text || '');
  }, [currentQ, lang, getBilingualText]);

  const qOptionList = useMemo(() => {
    if (!currentQ || !currentQ.options) return [];
    if (Array.isArray(currentQ.options)) {
      return currentQ.options.map((opt) => (getBilingualText ? getBilingualText(opt, lang) : String(opt || '')));
    }
    const list = currentQ.options[lang] || currentQ.options.en || [];
    return Array.isArray(list) ? list : [];
  }, [currentQ, lang, getBilingualText]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          playSuccess();
          setPhase('summary');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'summary' && !awardedRef.current) {
      awardedRef.current = true;
      if (xpWon > 0) onAwardXp(xpWon);
    }
  }, [phase, xpWon, onAwardXp]);

  const startBlitz = () => {
    playTick();
    awardedRef.current = false;
    setTimeLeft(60);
    setQIdx(Math.floor(Math.random() * Math.max(1, questionPool.length)));
    setCombo(0);
    setBestCombo(0);
    setHits(0);
    setAttemptsCount(0);
    setXpWon(0);
    setFlashState(null);
    setPickedIdx(null);
    setPhase('playing');
  };

  const handlePick = (idx) => {
    if (phase !== 'playing' || !currentQ || flashState) return;
    setPickedIdx(idx);
    const correct = idx === currentQ.correct_index;
    setAttemptsCount((a) => a + 1);
    if (correct) {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 4 ? 3 : nextCombo >= 2 ? 2 : 1;
      playCombo(nextCombo);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHits((h) => h + 1);
      setXpWon((x) => x + 10 * mult);
      setFlashState('right');
    } else {
      playSoftTap();
      setCombo(0);
      setFlashState('wrong');
    }
    setTimeout(() => {
      setFlashState(null);
      setPickedIdx(null);
      setQIdx((i) => i + 1);
    }, 280);
  };

  const accuracy = attemptsCount > 0 ? Math.round((hits / attemptsCount) * 100) : 0;

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="max-w-2xl mx-auto space-y-5 pb-8"
    >
      <div className="flex items-center justify-between gap-2">
        <m.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onBack}
          className="rk-btn-secondary min-h-[42px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5"
        >
          <ChevronLeft size={15} />
          <span>Back</span>
        </m.button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
            className="rk-btn-secondary h-9 px-3 rounded-full text-xs font-extrabold"
          >
            {lang === 'en' ? 'EN · हिंदी' : 'हिंदी · EN'}
          </button>
          <span className="rk-pill-gold px-3 py-1.5 rounded-full text-xs font-mono-num font-extrabold">
            +{xpWon} XP
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'ready' && (
          <m.div
            key="ready"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={ULTRA_SPRINGS.fluid}
            className="rounded-[32px] p-7 sm:p-10 text-center space-y-6 border relative overflow-hidden"
            style={{
              backgroundColor: isDark ? '#080A10' : '#0F1E30',
              borderColor: 'rgba(229,186,105,0.34)',
              color: '#FAF6EE',
              boxShadow: 'var(--rk-elev-2)'
            }}
          >
            <img src="/art/nova-streak-ember.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center space-y-4">
              <EclipseHalo size={88} isDark={true}>
                <Zap size={34} className="text-[#E5BA69]" fill="currentColor" />
              </EclipseHalo>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BA69]">
                  60-Second Rapid Fire
                </p>
                <h1 className="font-display text-3xl font-extrabold text-white mt-1">
                  Speed Blitz Arena
                </h1>
                <p className="text-sm text-[#C6C0B4] max-w-md mx-auto mt-2">
                  Chain consecutive correct answers for <strong className="text-[#E5BA69]">2×</strong> and <strong className="text-[#E5BA69]">3×</strong> XP multipliers. Pool loaded from {targetExam.name}.
                </p>
              </div>
              <m.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                onClick={startBlitz}
                className="min-h-[54px] px-9 rounded-full bg-[#E5BA69] text-[#090A0D] text-sm font-extrabold flex items-center gap-2 shadow-xl"
              >
                <Zap size={17} fill="currentColor" />
                <span>Ignite 60s Blitz</span>
              </m.button>
            </div>
          </m.div>
        )}

        {phase === 'playing' && currentQ && (
          <m.div
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {/* Live HUD Bar */}
            <div className="rk-surface p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock size={16} className={timeLeft <= 10 ? 'text-[var(--rk-danger)]' : 'text-[var(--rk-gold)]'} />
                <span className={`font-mono-num text-2xl font-extrabold ${timeLeft <= 10 ? 'text-[var(--rk-danger)]' : 'text-[var(--rk-ink)]'}`}>
                  {timeLeft}s
                </span>
              </div>

              <m.div
                key={combo}
                initial={{ scale: 1.35 }}
                animate={{ scale: 1 }}
                transition={ULTRA_SPRINGS.bounce}
                className="rk-pill-gold px-3.5 py-1 rounded-full text-xs font-mono-num font-extrabold flex items-center gap-1.5"
              >
                <Flame size={13} />
                <span>Combo {combo} · {multiplier}× XP</span>
              </m.div>

              <span className="font-mono-num text-xs font-bold text-[var(--rk-muted)]">
                {hits}/{attemptsCount} Hits
              </span>
            </div>

            {/* Smooth Progress Countdown Rail */}
            <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
              <m.div
                animate={{ width: `${(timeLeft / 60) * 100}%` }}
                transition={{ duration: 0.5, ease: 'linear' }}
                className="h-full rounded-full"
                style={{
                  backgroundColor: timeLeft <= 10 ? 'var(--rk-danger)' : 'var(--rk-gold)'
                }}
              />
            </div>

            {/* Animated Question Card with Combo Aura */}
            <AnimatePresence mode="wait">
              <m.div
                key={qIdx}
                initial={{ opacity: 0, x: 24 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  borderColor:
                    flashState === 'right'
                      ? 'var(--rk-success)'
                      : flashState === 'wrong'
                      ? 'var(--rk-danger)'
                      : multiplier === 3
                      ? 'var(--rk-gold)'
                      : multiplier === 2
                      ? 'var(--rk-accent)'
                      : 'var(--rk-border-strong)'
                }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.16 }}
                className="rk-surface p-5 sm:p-6 space-y-5 border-2"
                style={
                  multiplier >= 2 && !flashState
                    ? {
                        boxShadow:
                          multiplier === 3
                            ? '0 0 28px -8px rgba(230,190,115,0.45)'
                            : '0 0 24px -8px rgba(37,87,245,0.35)'
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between text-xs text-[var(--rk-muted)]">
                  <span className="font-bold uppercase tracking-wider">{currentQ.subject || currentQ.pyq_tag || targetExam.short || targetExam.name}</span>
                  {flashState === 'right' && (
                    <span className="text-[var(--rk-success)] font-bold flex items-center gap-1">
                      <CheckCircle2 size={14} /> +{10 * multiplier} XP!
                    </span>
                  )}
                  {flashState === 'wrong' && (
                    <span className="text-[var(--rk-danger)] font-bold flex items-center gap-1">
                      <XCircle size={14} /> Combo Reset
                    </span>
                  )}
                </div>

                <div className={`rk-body-lg font-bold text-[var(--rk-ink)] ${lang === 'hi' ? 'rk-lang-hi' : ''}`}>
                  {RichMathTextComponent ? (
                    <RichMathTextComponent text={qPromptText} />
                  ) : (
                    qPromptText
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {qOptionList.map((optText, idx) => {
                    const isPicked = pickedIdx === idx;
                    const isRightOpt = idx === currentQ.correct_index;
                    let optTone = 'rk-btn-secondary';
                    if (flashState) {
                      if (isRightOpt) optTone = 'pill-mint border border-[var(--rk-success)]';
                      else if (isPicked && !isRightOpt) optTone = 'pill-coral border border-[var(--rk-danger)]';
                    }
                    return (
                      <m.button
                        key={idx}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={ULTRA_SPRINGS.tap}
                        onClick={() => handlePick(idx)}
                        className={`${optTone} min-h-[52px] px-4 py-3 rounded-[14px] text-left flex items-center gap-3 text-sm font-semibold transition-colors`}
                      >
                        <span className="w-7 h-7 rounded-[9px] bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)] font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0 text-[var(--rk-ink)]">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1 min-w-0">
                          {RichMathTextComponent ? (
                            <RichMathTextComponent text={optText} />
                          ) : (
                            optText
                          )}
                        </span>
                        {flashState && isRightOpt && <CheckCircle2 size={16} className="text-[var(--rk-success)] shrink-0" />}
                        {flashState && isPicked && !isRightOpt && <XCircle size={16} className="text-[var(--rk-danger)] shrink-0" />}
                      </m.button>
                    );
                  })}
                </div>
              </m.div>
            </AnimatePresence>
          </m.div>
        )}

        {phase === 'summary' && (
          <m.div
            key="summary"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={ULTRA_SPRINGS.reward}
            className="rk-surface p-7 sm:p-9 text-center space-y-6 border-[var(--rk-gold-border)]"
          >
            <div className="inline-flex w-16 h-16 rounded-full items-center justify-center rk-pill-gold">
              <Award size={30} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-[var(--rk-gold-ink)]">
                Blitz Complete
              </p>
              <h2 className="rk-display-md text-[var(--rk-ink)] mt-1">
                +<AnimatedNumber value={xpWon} suffix=" XP Earned" />
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rk-surface-sunken p-3.5">
                <p className="text-[10px] font-bold uppercase text-[var(--rk-muted)]">Hits</p>
                <p className="font-mono-num text-xl font-extrabold text-[var(--rk-ink)] mt-0.5">{hits}/{attemptsCount}</p>
              </div>
              <div className="rk-surface-sunken p-3.5">
                <p className="text-[10px] font-bold uppercase text-[var(--rk-muted)]">Accuracy</p>
                <p className="font-mono-num text-xl font-extrabold text-[var(--rk-success)] mt-0.5">{accuracy}%</p>
              </div>
              <div className="rk-surface-sunken p-3.5">
                <p className="text-[10px] font-bold uppercase text-[var(--rk-muted)]">Best Combo</p>
                <p className="font-mono-num text-xl font-extrabold text-[var(--rk-gold-ink)] mt-0.5">{bestCombo}×</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <m.button type="button" whileTap={{ scale: 0.96 }} onClick={startBlitz} className="rk-btn-primary min-h-[48px] px-6 text-sm flex items-center gap-2">
                <Zap size={15} />
                <span>Play Again</span>
              </m.button>
              <button type="button" onClick={onBack} className="rk-btn-secondary min-h-[48px] px-5 text-sm font-bold">
                Dashboard
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </m.div>
  );
}

// ================================================================
// 3. ULTRA PRO MAX WEEKLY LEADERBOARD (Animated Eclipse Gold Podium!)
// ================================================================
export function UltraLeaderboardScreen({
  appState,
  cloudLeaderboard = [],
  rankTier,
  targetExam,
  isDark,
  onBack,
  onLaunchBlitz,
  helpers,
  CharacterAvatarComponent
}) {
  const { getISOWeekKey, getWeeklyResetCountdown } = helpers;
  const [boardScope, setBoardScope] = useState('weekly');
  const [examFilter, setExamFilter] = useState('all');

  const curWeek = getISOWeekKey();
  const latestAcc = appState?.attempts?.[0]?.accuracy || 0;
  const myWeeklyXp = appState?.weekKey === curWeek ? (appState?.weeklyXp || 0) : 0;
  const resetCountdown = useMemo(() => getWeeklyResetCountdown(), [getWeeklyResetCountdown]);

  const rows = useMemo(() => {
    const meFirst = appState?.user?.firstName || appState?.user?.displayName || appState?.user?.name || 'Aspirant';
    const meUid = appState?.user?.uid || 'me';
    const targetName = targetExam?.name || 'Defence & Aviation';
    const me = {
      id: meUid,
      name: `${meFirst} (You)`,
      exam: targetName,
      xp: boardScope === 'weekly' ? myWeeklyXp : (appState?.xp || 0),
      accuracy: latestAcc,
      initial: appState?.user?.photoInitial || String(meFirst).charAt(0).toUpperCase(),
      avatarId: appState?.avatarId || 'sky_fox',
      isMe: true
    };
    const peers = (cloudLeaderboard || [])
      .filter((r) => (r.uid || r.id) !== meUid)
      .map((r) => ({
        id: r.uid || r.id,
        name: r.name || 'Aspirant',
        exam: r.targetExam || targetName,
        xp: boardScope === 'weekly' ? (r.weekKey === curWeek ? (r.weeklyXp || 0) : 0) : (r.xp || 0),
        accuracy: r.accuracy || 0,
        initial: (r.name || 'A').charAt(0).toUpperCase(),
        avatarId: r.avatarId || null,
        isMe: false
      }));
    const all = [...peers, me];
    const filtered = examFilter === 'my_exam' ? all.filter((r) => r.exam === targetName || r.isMe) : all;
    return filtered.sort((a, b) => b.xp - a.xp);
  }, [appState?.user, appState?.xp, appState?.avatarId, myWeeklyXp, latestAcc, targetExam?.name, cloudLeaderboard, boardScope, examFilter, curWeek]);

  const myIdx = rows.findIndex((r) => r.isMe);
  const myRank = myIdx + 1;
  const aheadPlayer = myIdx > 0 ? rows[myIdx - 1] : null;
  const xpGapToAhead = aheadPlayer ? Math.max(1, aheadPlayer.xp - rows[myIdx].xp + 1) : 0;
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);

  const podiumSlots =
    top3.length === 1
      ? [{ player: top3[0], rankNum: 1 }]
      : top3.length === 2
      ? [
          { player: top3[1], rankNum: 2 },
          { player: top3[0], rankNum: 1 }
        ]
      : [
          { player: top3[1], rankNum: 2 },
          { player: top3[0], rankNum: 1 },
          { player: top3[2], rankNum: 3 }
        ];

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="max-w-3xl mx-auto space-y-5 pb-8"
    >
      <div className="flex items-center justify-between gap-2">
        <m.button type="button" whileTap={{ scale: 0.94 }} onClick={() => { playTick(); onBack(); }} className="rk-btn-secondary min-h-[42px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5">
          <ChevronLeft size={15} />
          <span>Back</span>
        </m.button>
        <m.button type="button" whileTap={{ scale: 0.95 }} onClick={() => { playTick(); onLaunchBlitz(); }} className="rk-btn-primary min-h-[42px] px-4 rounded-full text-xs flex items-center gap-1.5">
          <Zap size={13} />
          <span>Earn XP Now</span>
        </m.button>
      </div>

      {/* Olympic Obsidian Podium Stage */}
      <m.div
        variants={BENTO_ITEM}
        className="rounded-[28px] p-5 sm:p-6 border relative overflow-hidden space-y-5"
        style={{
          backgroundColor: isDark ? '#06080F' : '#0B1221',
          borderColor: 'rgba(230,190,115,0.34)',
          color: '#FAF6EE',
          boxShadow: 'var(--rk-elev-2)'
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(460px 240px at 50% 8%, rgba(230,190,115,0.18), rgba(37,87,245,0.12) 55%, transparent 82%)'
          }}
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.20em] text-[#E6BE73] flex items-center gap-1.5">
              <Crown size={13} />
              <span>RANKVOLT League · Resets {resetCountdown}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Your Standing: <span className="text-[#E6BE73] font-mono-num">#{myRank}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-full bg-white/10 gap-1 border border-white/10">
              {['weekly', 'alltime'].map((sc) => {
                const active = boardScope === sc;
                return (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => { playTick(); setBoardScope(sc); }}
                    className={`relative px-3.5 h-8 rounded-full text-xs font-bold transition-colors ${
                      active ? 'text-[#06070B]' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="ultraLeaderboardScopePill"
                        transition={ULTRA_SPRINGS.layout}
                        className="absolute inset-0 rounded-full bg-[#E6BE73]"
                      />
                    )}
                    <span className="relative z-10">{sc === 'weekly' ? 'Weekly' : 'All-Time'}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => { playTick(); setExamFilter((f) => (f === 'all' ? 'my_exam' : 'all')); }}
              className="px-3 h-9 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-bold text-white"
            >
              {examFilter === 'all' ? 'All Exams' : targetExam.short || targetExam.name}
            </button>
          </div>
        </div>

        {/* Stepped 3D Olympic Gold / Silver / Sapphire-Bronze Podium */}
        {podiumSlots.length > 0 && (
          <div
            className={`relative z-10 grid gap-2.5 sm:gap-3.5 items-end pt-2 ${
              podiumSlots.length === 1
                ? 'grid-cols-1 max-w-[220px] mx-auto'
                : podiumSlots.length === 2
                ? 'grid-cols-2 max-w-md mx-auto'
                : 'grid-cols-3'
            }`}
          >
            {podiumSlots.map(({ player: p, rankNum }, slot) => {
              const isFirst = rankNum === 1;
              const isSecond = rankNum === 2;
              const pedestalStyle = isFirst
                ? {
                    background: 'linear-gradient(180deg, rgba(230,190,115,0.22) 0%, rgba(184,136,48,0.08) 100%)',
                    borderColor: 'rgba(230,190,115,0.62)',
                    boxShadow: '0 14px 36px -12px rgba(230,190,115,0.34)'
                  }
                : isSecond
                ? {
                    background: 'linear-gradient(180deg, rgba(203,213,225,0.14) 0%, rgba(148,163,184,0.05) 100%)',
                    borderColor: 'rgba(203,213,225,0.34)'
                  }
                : {
                    background: 'linear-gradient(180deg, rgba(59,130,246,0.16) 0%, rgba(30,58,138,0.06) 100%)',
                    borderColor: 'rgba(96,165,250,0.34)'
                  };

              return (
                <m.div
                  key={p.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 * slot, ...ULTRA_SPRINGS.bounce }}
                  className={`rounded-[22px] p-3 sm:p-4 text-center border flex flex-col items-center justify-end gap-2 ${
                    isFirst ? 'min-h-[196px] pb-5' : isSecond ? 'min-h-[164px]' : 'min-h-[148px]'
                  } ${p.isMe ? 'ring-2 ring-[#E6BE73]' : ''}`}
                  style={pedestalStyle}
                >
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono-num text-[10px] font-extrabold ${
                      isFirst
                        ? 'bg-[#E6BE73] text-[#06070B]'
                        : isSecond
                        ? 'bg-slate-200/90 text-slate-900'
                        : 'bg-sky-400/25 text-sky-200 border border-sky-300/30'
                    }`}
                  >
                    {isFirst && <Crown size={10} />}
                    <span>#{rankNum}</span>
                  </span>
                  {CharacterAvatarComponent ? (
                    isFirst ? (
                      <EclipseHalo size={60} isDark={true}>
                        <CharacterAvatarComponent avatarId={p.avatarId} size={50} fallbackInitial={p.initial} />
                      </EclipseHalo>
                    ) : (
                      <CharacterAvatarComponent avatarId={p.avatarId} size={44} fallbackInitial={p.initial} />
                    )
                  ) : null}
                  <div className="w-full min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">{p.name}</p>
                    <p className="text-[10px] text-white/60 truncate">{p.exam}</p>
                  </div>
                  <span
                    className={`font-mono-num text-xs sm:text-sm font-extrabold ${
                      isFirst ? 'text-[#FAEAAC]' : 'text-white/90'
                    }`}
                  >
                    {p.xp.toLocaleString()} XP
                  </span>
                </m.div>
              );
            })}
          </div>
        )}

        {/* Competitive Rank-Up Chase Strip */}
        <div className="relative z-10 rounded-[16px] bg-white/[0.06] border border-white/12 px-4 py-3 flex items-center justify-between gap-3 text-xs">
          {aheadPlayer ? (
            <>
              <span className="text-white/85 font-medium min-w-0">
                Need <strong className="font-mono-num text-[#FAEAAC]">{xpGapToAhead.toLocaleString()} XP</strong> to pass{' '}
                <strong className="text-white">{aheadPlayer.name}</strong> (Rank #{myRank - 1})
              </span>
              <m.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => { playTick(); onLaunchBlitz(); }}
                className="px-3 py-1.5 rounded-full bg-[#E6BE73] text-[#06070B] text-[11px] font-extrabold shrink-0"
              >
                Chase →
              </m.button>
            </>
          ) : (
            <span className="text-emerald-300 font-bold flex items-center gap-2">
              <Trophy size={14} className="text-[#E6BE73] shrink-0" />
              <span>You lead #1! Keep your streak alive to defend the crown.</span>
            </span>
          )}
        </div>
      </m.div>

      {/* Remaining Aspirant Rows */}
      <m.div variants={BENTO_ITEM} className="rk-surface divide-y divide-[var(--rk-border)] overflow-hidden">
        {rest.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--rk-muted)]">
            Complete a timed paper or 60s Blitz to climb higher in the weekly league!
          </div>
        ) : (
          rest.map((r, i) => (
            <m.div
              key={r.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(0.4, i * 0.03) }}
              className={`px-4 py-3 flex items-center justify-between gap-3 ${
                r.isMe ? 'bg-[var(--rk-gold-soft)]' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-num text-xs font-extrabold text-[var(--rk-muted)] w-7">
                  #{i + 4}
                </span>
                {CharacterAvatarComponent && (
                  <CharacterAvatarComponent avatarId={r.avatarId} size={34} fallbackInitial={r.initial} />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--rk-ink)] truncate">{r.name}</p>
                  <p className="text-[11px] text-[var(--rk-muted)]">{r.exam} · {r.accuracy}% acc</p>
                </div>
              </div>
              <span className="font-mono-num text-sm font-extrabold text-[var(--rk-gold-ink)]">
                {r.xp.toLocaleString()} XP
              </span>
            </m.div>
          ))
        )}
      </m.div>
    </m.div>
  );
}
