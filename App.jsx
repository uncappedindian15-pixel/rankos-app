import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion, useMotionValue, useTransform } from 'framer-motion';
import { UltraLeftOsRail, UltraTopBar, UltraMobileDock, UltraQuickLaunchSheet } from './src/ultra/NavigationShell';
import { UltraLoginScreen, UltraOnboardingScreen } from './src/ultra/AuthAndOnboarding';
import { UltraHomeDashboard } from './src/ultra/HomeDashboard';
import { UltraExamsDirectory } from './src/ultra/ExamsExperience';
import { UltraFocusTimerScreen, UltraSpeedBlitzScreen, UltraLeaderboardScreen } from './src/ultra/ArcadeAndFocus';
import { UltraProfileScreen } from './src/ultra/ProfileAndRevise';
import { UltraBootSplash } from './src/ultra/BootSplash';
import { UltraCommandPalette } from './src/ultra/CommandPalette';
import { AnimatedProgressRing } from './src/ultra/motion';
import { playTick, playChime, playSuccess, playSoftTap } from './src/ultra/sound';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import {
  Home,
  Cloud,
  CloudOff,
  Database,
  Loader2,
  BookOpen,
  Layers,
  BarChart3,
  Shield,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  BookmarkCheck,
  Flame,
  Target,
  Sparkles,
  Flag,
  Eye,
  EyeOff,
  Upload,
  Copy,
  Check,
  Edit3,
  Trash2,
  Download,
  RotateCcw,
  LogOut,
  ThumbsUp,
  Play,
  Pause,
  FileJson,
  X,
  Grid,
  Lightbulb,
  AlertTriangle,
  FileText,
  Zap,
  RefreshCw,
  Award,
  TrendingUp,
  Timer,
  Menu,
  Trophy,
  Compass,
  Brain,
  Share2,
  Calendar,
  Newspaper,
  WifiOff,
  Cpu,
  Globe,
  Scale,
  Smartphone,
  Folder,
  FolderOpen,
  Lock,
  Crown,
  Users,
  Megaphone,
  Plus,
  Activity,
  Bell,
  BellOff
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';

// ================================================================
// EXACT PRODUCTION CONFIGURATION (PHASE 2 — LIVE FIREBASE)
// ================================================================
const APP_CONFIG = {
  APP_NAME: "RANKOS",
  OWNER_EMAIL: "pushpendrasinghnitharwal@gmail.com",
  ONESIGNAL_APP_ID: "d22489fd-5052-40ca-ae1b-dc6ad052da32",
  FIREBASE_ENABLED: true,
  FIREBASE_CONFIG: {
    apiKey: "AIzaSyD-TmU-FFl4rS8zC_Aw2DaPbvh45xtL5JI",
    authDomain: "rankos-app.firebaseapp.com",
    projectId: "rankos-app",
    storageBucket: "rankos-app.firebasestorage.app",
    messagingSenderId: "679050512482",
    appId: "1:679050512482:web:df82da73457f803491a93b"
  }
};

const APP_NAME = APP_CONFIG.APP_NAME;
const OWNER_EMAIL = APP_CONFIG.OWNER_EMAIL;
const STORAGE_KEY = "rankos_prod_state_v4";
const ACTIVE_TEST_KEY = "rankos_active_test_v1";
const IS_LOCAL_DEV = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
const IS_PREVIEW_HOST = IS_LOCAL_DEV || (typeof window !== 'undefined' && window.location.hostname.endsWith('.e2b.app'));

const UI_I18N = {
  en: {
    home: 'Home', exams: 'Exams', revise: 'Revise', insights: 'Insights',
    accuracy: 'Accuracy', solved: 'Questions Solved', bestScore: 'Score %',
    scoreTrend: 'Score Trend (%)', quickLaunch: 'Quick Launch', dailySprint: 'Daily Sprint',
    dailyGk: 'Daily GK & Current Affairs', blitz: '60s Blitz', rankers: 'Rankers', focus: 'Focus',
    seeAll: 'See all', practice: 'Practice', start: 'Start', admin: 'Admin', student: 'Student'
  },
  hi: {
    home: 'होम', exams: 'परीक्षाएँ', revise: 'रिवीजन', insights: 'विश्लेषण',
    accuracy: 'सटीकता', solved: 'हल किए प्रश्न', bestScore: 'स्कोर %',
    scoreTrend: 'स्कोर ट्रेंड (%)', quickLaunch: 'त्वरित अभ्यास', dailySprint: 'दैनिक लक्ष्य',
    dailyGk: 'दैनिक जीके व करंट अफेयर्स', blitz: '60s ब्लिट्ज़', rankers: 'रैंकर्स', focus: 'फोकस',
    seeAll: 'सभी देखें', practice: 'अभ्यास', start: 'शुरू करें', admin: 'एडमिन', student: 'छात्र'
  }
};

const INITIAL_GK_CAPSULES = [
  { id: 'gk1', tag: 'Polity', title: 'Article 324 — Election Commission of India', summary: 'Establishes an independent Election Commission to conduct Parliament, State Legislature, President & VP elections.' },
  { id: 'gk2', tag: 'Economy', title: 'Repo Rate vs Reverse Repo Rate (RBI)', summary: 'Repo = rate at which RBI lends to commercial banks; Reverse Repo = rate at which RBI borrows from banks to absorb liquidity.' },
  { id: 'gk3', tag: 'Science', title: 'ISRO Aditya-L1 Solar Mission', summary: 'India’s first space-based solar observatory placed in a halo orbit around Sun-Earth Lagrange Point L1 (~1.5 million km).' },
  { id: 'gk4', tag: 'Geography', title: 'Tropic of Cancer Passes Through 8 Indian States', summary: 'Shortcut "MiTra Par GamCha JhaR": Mizoram, Tripura, WB, Rajasthan, Gujarat, MP, Chhattisgarh, Jharkhand.' },
  { id: 'gk5', tag: 'Defence', title: 'Exercise Yudh Abhyas & Shakti', summary: 'Yudh Abhyas = India–USA Army exercise; Shakti = India–France Army exercise; Varuna = India–France Navy.' }
];

function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

let katexLoadState = 'idle'; // 'idle' | 'loading' | 'ready'
const katexListeners = new Set();

function ensureKatexLoaded() {
  if (typeof window === 'undefined') return false;
  if (window.katex && typeof window.katex.renderToString === 'function') {
    katexLoadState = 'ready';
    return true;
  }
  if (katexLoadState === 'loading') return false;
  katexLoadState = 'loading';

  const notifyReady = () => {
    katexLoadState = 'ready';
    katexListeners.forEach((cb) => {
      try { cb(); } catch {}
    });
  };

  if (!document.getElementById('rankos-katex-css')) {
    const link = document.createElement('link');
    link.id = 'rankos-katex-css';
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
    document.head.appendChild(link);
  }
  const existingScript = document.getElementById('rankos-katex-js') || document.querySelector('script[src*="katex"]');
  if (existingScript) {
    existingScript.addEventListener('load', notifyReady, { once: true });
    const poll = setInterval(() => {
      if (window.katex && typeof window.katex.renderToString === 'function') {
        clearInterval(poll);
        notifyReady();
      }
    }, 150);
    setTimeout(() => clearInterval(poll), 6000);
    return false;
  }
  const script = document.createElement('script');
  script.id = 'rankos-katex-js';
  script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
  script.async = true;
  script.onload = notifyReady;
  document.head.appendChild(script);
  return false;
}

function RichMathText({ text, className = '' }) {
  const [katexReady, setKatexReady] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.katex?.renderToString)
  );

  const hasMath = typeof text === 'string' && (text.includes('$') || /\\\(|\\\[/.test(text));

  useEffect(() => {
    if (!hasMath || katexReady) return undefined;
    if (ensureKatexLoaded()) {
      setKatexReady(true);
      return undefined;
    }
    const onReady = () => setKatexReady(true);
    katexListeners.add(onReady);
    return () => {
      katexListeners.delete(onReady);
    };
  }, [hasMath, katexReady]);

  const html = useMemo(() => {
    if (!text || typeof text !== 'string') return '';
    const katexApi = typeof window !== 'undefined' ? window.katex : null;
    if (!hasMath || !katexApi || typeof katexApi.renderToString !== 'function') return null;
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tokens = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g);
    return tokens.map((tok) => {
      if ((tok.startsWith('$$') && tok.endsWith('$$') && tok.length > 4) || (tok.startsWith('\\[') && tok.endsWith('\\]') && tok.length > 4)) {
        try { return katexApi.renderToString(tok.slice(2, -2), { displayMode: true, throwOnError: false }); }
        catch { return esc(tok); }
      }
      if (tok.startsWith('\\(') && tok.endsWith('\\)') && tok.length > 4) {
        try { return katexApi.renderToString(tok.slice(2, -2), { displayMode: false, throwOnError: false }); }
        catch { return esc(tok); }
      }
      if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
        try { return katexApi.renderToString(tok.slice(1, -1), { displayMode: false, throwOnError: false }); }
        catch { return esc(tok); }
      }
      return esc(tok);
    }).join('');
  }, [text, hasMath, katexReady]);

  if (html === null) return <span className={`rk-math-safe ${className}`}>{text}</span>;
  return <span className={`rk-math-safe ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
function getBilingualText(val, lang = 'en') {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    return val[lang] || val.en || val.hi || '';
  }
  return '';
}

function isValidBilingualSolutionField(val) {
  if (typeof val === 'string') return true;
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    return typeof val.en === 'string' && typeof val.hi === 'string';
  }
  return false;
}

const CATALOG_CACHE_KEY = "rankos_firestore_catalog_cache_v2";
const CATALOG_CACHE_TTL_MS = 15 * 60 * 1000; // 15-minute localStorage cache to protect Free Tier

// Official Exam-Authentic Marking Schemes (fallback if omitted in any JSON)
const EXAM_MARKING_SCHEMES = {
  'neet-ug': { positive: 4, negative: 1 },
  'jee-main': { positive: 4, negative: 1 },
  'jee-advanced': { positive: 4, negative: 1 },
  'ssc-cgl': { positive: 2, negative: 0.5 },
  'ssc-chsl': { positive: 2, negative: 0.5 },
  'ssc-cpo': { positive: 1, negative: 0.25 },
  'ssc-mts': { positive: 3, negative: 1 },
  'ssc-gd': { positive: 2, negative: 0.25 },
  'ssc-je': { positive: 1, negative: 0.25 },
  'ssc-steno': { positive: 1, negative: 0.25 },
  'sbi-po': { positive: 1, negative: 0.25 },
  'sbi-clerk': { positive: 1, negative: 0.25 },
  'ibps-po': { positive: 1, negative: 0.25 },
  'ibps-clerk': { positive: 1, negative: 0.25 },
  'ibps-rrb-po': { positive: 1, negative: 0.25 },
  'rbi-grade-b': { positive: 1, negative: 0.25 },
  'lic-aao': { positive: 1, negative: 0 },
  'rrb-ntpc': { positive: 1, negative: 0.33 },
  'rrb-alp': { positive: 1, negative: 0.33 },
  'rrb-je': { positive: 1, negative: 0.33 },
  'rrb-group-d': { positive: 1, negative: 0.33 },
  'upsc-cds': { positive: 1, negative: 0.33 },
  'afcat': { positive: 3, negative: 1 },
  'upsc-nda': { positive: 2.5, negative: 0.83 },
  'capf-ac': { positive: 2, negative: 0.66 },
  'aai-je-atc': { positive: 1, negative: 0 },
  'upsc-cse': { positive: 2, negative: 0.66 },
  'ctet': { positive: 1, negative: 0 }
};

function getEffectiveMarking(test) {
  const fallback = EXAM_MARKING_SCHEMES[test?.exam_id] || { positive: 1, negative: 0 };
  const positive = typeof test?.marks_positive === 'number' && test.marks_positive > 0 ? test.marks_positive : fallback.positive;
  const negative = typeof test?.marks_negative === 'number' && test.marks_negative >= 0 ? test.marks_negative : fallback.negative;
  return { positive, negative };
}

function getTestQuestionCount(test) {
  if (!test) return 0;
  if (Array.isArray(test.questions) && test.questions.length > 0) return test.questions.length;
  if (typeof test.questionCount === 'number' && test.questionCount > 0) return test.questionCount;
  return 0;
}

const CANONICAL_PYQ_SUBJECT_ORDER = ['Physics', 'Maths', 'English', 'Reasoning', 'Quant', 'GK', 'Chemistry', 'Biology'];

function isSubjectWisePyq(test) {
  if (!test || test.category !== 'PYQ') return false;
  if (test.pyq_type === 'subject_wise') return true;
  if (test.pyq_type === 'full') return false;
  const qCount = getTestQuestionCount(test);
  if (qCount >= 100) return false;
  const subj = String(test.subject || '').trim().toLowerCase();
  if (!subj || subj.includes('full') || subj.includes('mixed') || subj.includes('&') || subj.includes('+')) return false;
  const idLow = String(test.id || '').toLowerCase();
  const titleLow = String(test.title || '').toLowerCase();
  if (idLow.includes('subject') || titleLow.includes('set ') || CANONICAL_PYQ_SUBJECT_ORDER.some((s) => s.toLowerCase() === subj)) {
    return true;
  }
  return false;
}

function extractSetNumber(test) {
  const titleMatch = String(test?.title || '').match(/set\s*[-#]?\s*(\d+)/i);
  if (titleMatch) return Number(titleMatch[1]);
  const idMatch = String(test?.id || '').match(/set[-_]?(\d+)/i);
  if (idMatch) return Number(idMatch[1]);
  return 9999;
}

function compareSubjectWisePyqs(a, b) {
  const idxA = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((s) => s.toLowerCase() === String(a.subject || '').toLowerCase());
  const idxB = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((s) => s.toLowerCase() === String(b.subject || '').toLowerCase());
  const rankA = idxA === -1 ? 999 : idxA;
  const rankB = idxB === -1 ? 999 : idxB;
  if (rankA !== rankB) return rankA - rankB;
  const subjDiff = String(a.subject || '').localeCompare(String(b.subject || ''));
  if (subjDiff !== 0) return subjDiff;
  const setDiff = extractSetNumber(a) - extractSetNumber(b);
  if (setDiff !== 0) return setDiff;
  const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
  if (yearDiff !== 0) return yearDiff;
  return String(a.title || '').localeCompare(String(b.title || ''));
}

function parseShiftMeta(test) {
  const txt = `${test?.title || ''} ${test?.topic || ''} ${test?.id || ''}`;
  const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const dateMatch = txt.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
  let dateStamp = (Number(test?.year) || 0) * 10000;
  if (dateMatch) {
    const day = Number(dateMatch[1]) || 0;
    const mon = months[dateMatch[2].slice(0, 3).toLowerCase()] || 0;
    const yr = Number(dateMatch[3]) || Number(test?.year) || 0;
    dateStamp = yr * 10000 + mon * 100 + day;
  }
  const shiftMatch = txt.match(/shift\s*[-_#]?\s*(\d+)/i);
  const shiftNum = shiftMatch ? Number(shiftMatch[1]) : 99;
  return { dateStamp, shiftNum };
}

function compareFullPyqs(a, b) {
  const ma = parseShiftMeta(a);
  const mb = parseShiftMeta(b);
  if (mb.dateStamp !== ma.dateStamp) return mb.dateStamp - ma.dateStamp;
  if (ma.shiftNum !== mb.shiftNum) return ma.shiftNum - mb.shiftNum;
  return String(a.title || '').localeCompare(String(b.title || ''));
}


// ================================================================
// MASTER WEIGHTAGE-WISE CHAPTER REGISTRY (AAI JE ATC — 10+2 NCERT)
// 6 Subjects • 83 Chapters • 5 Sets x 20 Qs = 100 Qs / Chapter
// ================================================================
const CHAPTER_SET_LADDER = [
  { num: 1, level: 'Foundation', desc: 'Core NCERT concepts & direct formula numericals', pill: 'pill-mint' },
  { num: 2, level: 'Exam Level', desc: '2021–2025 PYQ pattern numeric & conceptual variants', pill: 'pill-ice' },
  { num: 3, level: 'Speed & Application', desc: 'Ratio/proportionality, graphs & 2-step numericals', pill: 'pill-violet' },
  { num: 4, level: 'Trap & Concept Check', desc: 'Statement-based, units/sign traps & tricky options', pill: 'pill-butter' },
  { num: 5, level: 'Rank-Decider', desc: 'High-accuracy mixed chapter sprint for 110+ score', pill: 'pill-coral' }
];

const EXAM_CHAPTER_REGISTRY = {
  'aai-je-atc': {
    patternTag: '120 Qs • 120 Min • No Negative • 10+2 NCERT',
    subjects: [
      {
        name: 'Physics',
        part: 'Part B • Technical',
        marks: '~30 Marks',
        level: '10+2 NCERT (No B.Sc.)',
        chapters: [
          { slug: 'electromagnetic-waves', name: 'Electromagnetic Waves', cls: 'XII', priority: 'High', pyqs: '38 PYQs', focus: 'EM spectrum, wavelength/frequency order, properties, E/B ratio' },
          { slug: 'ray-optics-optical-instruments', name: 'Ray Optics & Optical Instruments', cls: 'XII', priority: 'High', pyqs: '32 PYQs', focus: 'Mirror/lens formula, TIR, prism, microscope & telescope' },
          { slug: 'current-electricity', name: 'Current Electricity', cls: 'XII', priority: 'High', pyqs: '30 PYQs', focus: "Ohm's law, resistance combinations, Kirchhoff's laws, cells, bridges" },
          { slug: 'laws-of-motion', name: 'Laws of Motion', cls: 'XI', priority: 'High', pyqs: '28 PYQs', focus: "Newton's laws, friction, circular motion, impulse & momentum" },
          { slug: 'electric-charges-and-fields', name: 'Electric Charges & Fields', cls: 'XII', priority: 'High', pyqs: '26 PYQs', focus: "Coulomb's law, electric field, dipole, Gauss's law applications" },
          { slug: 'atoms', name: 'Atoms', cls: 'XII', priority: 'High', pyqs: '24 PYQs', focus: 'Bohr model, hydrogen spectral series, radius & energy formulas' },
          { slug: 'semiconductor-electronics', name: 'Semiconductor Electronics', cls: 'XII', priority: 'High', pyqs: '24 PYQs', focus: 'p-n junction, diodes, rectifiers, logic gates, intrinsic/extrinsic' },
          { slug: 'moving-charges-and-magnetism', name: 'Moving Charges & Magnetism', cls: 'XII', priority: 'High', pyqs: '22 PYQs', focus: "Biot-Savart, Ampere's law, Lorentz force, solenoid, galvanometer" },
          { slug: 'alternating-current', name: 'Alternating Current', cls: 'XII', priority: 'Medium', pyqs: '18 PYQs', focus: 'RMS values, LCR circuit, impedance, resonance, power factor, transformer' },
          { slug: 'motion-in-a-plane', name: 'Motion in a Plane', cls: 'XI', priority: 'Medium', pyqs: '16 PYQs', focus: 'Vectors, projectile motion, uniform circular motion, relative velocity' },
          { slug: 'nuclei', name: 'Nuclei', cls: 'XII', priority: 'Medium', pyqs: '16 PYQs', focus: 'Mass defect, binding energy, radioactive decay, fission & fusion' },
          { slug: 'motion-in-a-straight-line', name: 'Motion in a Straight Line', cls: 'XI', priority: 'Medium', pyqs: '15 PYQs', focus: 'Equations of motion, v-t & x-t graphs, free fall' },
          { slug: 'mechanical-properties-of-fluids', name: 'Mechanical Properties of Fluids', cls: 'XI', priority: 'Medium', pyqs: '14 PYQs', focus: "Pascal's law, Bernoulli's theorem, viscosity, surface tension" },
          { slug: 'electric-potential-and-capacitance', name: 'Electric Potential & Capacitance', cls: 'XII', priority: 'Medium', pyqs: '14 PYQs', focus: 'Equipotential surfaces, parallel plate capacitor, dielectrics, energy' },
          { slug: 'units-and-measurements', name: 'Units & Measurements', cls: 'XI', priority: 'Medium', pyqs: '14 PYQs', focus: 'Dimensional analysis, SI units, significant figures, error analysis' },
          { slug: 'electromagnetic-induction', name: 'Electromagnetic Induction', cls: 'XII', priority: 'Medium', pyqs: '11 PYQs', focus: "Faraday's & Lenz's laws, motional EMF, self & mutual inductance" },
          { slug: 'work-energy-and-power', name: 'Work, Energy & Power', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: 'Work-energy theorem, conservation of energy, collisions, power' },
          { slug: 'thermal-properties-of-matter', name: 'Thermal Properties of Matter', cls: 'XI', priority: 'Low', pyqs: '9 PYQs', focus: 'Thermal expansion, calorimetry, heat transfer (conduction/radiation)' },
          { slug: 'wave-optics', name: 'Wave Optics', cls: 'XII', priority: 'Low', pyqs: '9 PYQs', focus: "YDSE interference, diffraction, polarization, Brewster's law" },
          { slug: 'oscillations', name: 'Oscillations', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'SHM equations, time period of spring & simple pendulum' },
          { slug: 'kinetic-theory-of-gases', name: 'Kinetic Theory of Gases', cls: 'XI', priority: 'Low', pyqs: '6 PYQs', focus: 'Ideal gas law, RMS/average speed, degrees of freedom' },
          { slug: 'thermodynamics', name: 'Thermodynamics', cls: 'XI', priority: 'Low', pyqs: '5 PYQs', focus: 'Laws of thermodynamics, isothermal/adiabatic processes, Carnot engine' },
          { slug: 'dual-nature-of-radiation-and-matter', name: 'Dual Nature of Radiation & Matter', cls: 'XII', priority: 'Low', pyqs: '3 PYQs', focus: "Photoelectric effect, Einstein's equation, de Broglie wavelength" },
          { slug: 'mechanical-properties-of-solids', name: 'Mechanical Properties of Solids', cls: 'XI', priority: 'Low', pyqs: '3 PYQs', focus: "Stress-strain, Young's/Bulk/Shear modulus, Poisson's ratio" },
          { slug: 'gravitation', name: 'Gravitation', cls: 'XI', priority: 'Low', pyqs: '2 PYQs', focus: "Variation of g, escape & orbital velocity, Kepler's laws" },
          { slug: 'waves-rotational-motion-and-magnetism', name: 'Waves, Rotational Motion & Magnetism', cls: 'XI/XII', priority: 'Low', pyqs: '1-3 PYQs', focus: 'Standing waves, Doppler effect, moment of inertia, magnetic materials' }
        ]
      },
      {
        name: 'Maths',
        part: 'Part B • Technical',
        marks: '~30 Marks',
        level: '10+2 NCERT (No B.Sc.)',
        chapters: [
          { slug: 'trigonometric-functions', name: 'Trigonometric Functions', cls: 'XI', priority: 'High', pyqs: '40 PYQs', focus: 'Identities, compound/multiple angles, general solutions, values' },
          { slug: 'three-dimensional-geometry', name: 'Three-Dimensional Geometry', cls: 'XII', priority: 'High', pyqs: '39 PYQs', focus: 'Direction cosines/ratios, line & plane equations, shortest distance' },
          { slug: 'probability', name: 'Probability', cls: 'XI/XII', priority: 'High', pyqs: '36 PYQs', focus: "Conditional probability, Bayes' theorem, independent events, distributions" },
          { slug: 'relations-and-functions', name: 'Relations & Functions', cls: 'XI/XII', priority: 'High', pyqs: '32 PYQs', focus: 'Domain/range, types of relations & functions (one-one, onto), inverse' },
          { slug: 'vector-algebra', name: 'Vector Algebra', cls: 'XII', priority: 'High', pyqs: '31 PYQs', focus: 'Dot & cross product, projection, angle between vectors, scalar triple' },
          { slug: 'permutations-and-combinations', name: 'Permutations & Combinations', cls: 'XI', priority: 'High', pyqs: '23 PYQs', focus: 'Fundamental principle of counting, arrangements, selections, word problems' },
          { slug: 'limits-and-derivatives', name: 'Limits & Derivatives', cls: 'XI', priority: 'High', pyqs: '23 PYQs', focus: "Standard limits, L'Hôpital's rule, basic differentiation rules" },
          { slug: 'determinants', name: 'Determinants', cls: 'XII', priority: 'High', pyqs: '20 PYQs', focus: 'Properties, area of triangle, adjoint, inverse, system of equations' },
          { slug: 'integrals-indefinite-and-definite', name: 'Integrals (Indefinite & Definite)', cls: 'XII', priority: 'Medium', pyqs: '19 PYQs', focus: 'Substitution, by parts, partial fractions, definite integral properties' },
          { slug: 'sequence-and-series', name: 'Sequence & Series', cls: 'XI', priority: 'Medium', pyqs: '16 PYQs', focus: 'AP, GP, AM-GM relation, sum of special series' },
          { slug: 'matrices', name: 'Matrices', cls: 'XII', priority: 'Medium', pyqs: '11 PYQs', focus: 'Matrix operations, transpose, symmetric/skew-symmetric, inverse' },
          { slug: 'complex-numbers-and-quadratics', name: 'Complex Numbers & Quadratics', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: 'Modulus, argument, conjugate, roots of quadratic equations' },
          { slug: 'sets', name: 'Sets', cls: 'XI', priority: 'Medium', pyqs: '11 PYQs', focus: "Venn diagrams, union/intersection, De Morgan's laws, cardinality" },
          { slug: 'straight-lines', name: 'Straight Lines', cls: 'XI', priority: 'Medium', pyqs: '10 PYQs', focus: 'Slope, forms of line equation, angle between lines, distance formula' },
          { slug: 'application-of-integrals', name: 'Application of Integrals', cls: 'XII', priority: 'Low', pyqs: '8 PYQs', focus: 'Area under simple curves (lines, parabolas, circles)' },
          { slug: 'intro-to-3d-geometry', name: 'Intro to 3D Geometry', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'Distance & section formula in 3D space, octants' },
          { slug: 'application-of-derivatives', name: 'Application of Derivatives', cls: 'XII', priority: 'Low', pyqs: '7 PYQs', focus: 'Rate of change, increasing/decreasing, maxima & minima' },
          { slug: 'continuity-and-differentiability', name: 'Continuity & Differentiability', cls: 'XII', priority: 'Low', pyqs: '7 PYQs', focus: 'Continuity at a point, chain rule, implicit & logarithmic differentiation' },
          { slug: 'linear-inequalities', name: 'Linear Inequalities', cls: 'XI', priority: 'Low', pyqs: '7 PYQs', focus: 'Algebraic solutions in one/two variables' },
          { slug: 'linear-programming', name: 'Linear Programming', cls: 'XII', priority: 'Low', pyqs: '6 PYQs', focus: 'Feasible region, corner point method for max/min' },
          { slug: 'differential-equations', name: 'Differential Equations', cls: 'XII', priority: 'Low', pyqs: '5 PYQs', focus: 'Order & degree, variable separable, linear DE (integrating factor)' },
          { slug: 'inverse-trigonometric-functions', name: 'Inverse Trigonometric Functions', cls: 'XII', priority: 'Low', pyqs: '4 PYQs', focus: 'Principal value branches, elementary properties' },
          { slug: 'conic-sections', name: 'Conic Sections', cls: 'XI', priority: 'Low', pyqs: '3 PYQs', focus: 'Standard equations & focus/eccentricity of circle, parabola, ellipse, hyperbola' },
          { slug: 'statistics-math-reasoning-binomial', name: 'Statistics, Math Reasoning & Binomial', cls: 'XI', priority: 'Low', pyqs: '3-6 PYQs', focus: 'Mean/variance/SD, truth tables/negation, general & middle term' }
        ]
      },
      {
        name: 'English',
        part: 'Part A • Non-Tech',
        marks: '20 Marks',
        level: 'Grammar, Vocab & RC',
        chapters: [
          { slug: 'reading-comprehension-cloze-test', name: 'Reading Comprehension / Cloze Test', cls: null, priority: 'High', pyqs: '4-5 Qs/shift', focus: 'Short factual passage or 5-blank contextual cloze passage' },
          { slug: 'error-detection-sentence-improvement', name: 'Error Detection & Sentence Improvement', cls: null, priority: 'High', pyqs: '3-4 Qs/shift', focus: 'Subject-verb agreement, tenses, prepositions, articles, modifiers' },
          { slug: 'vocabulary-synonyms-antonyms-idioms', name: 'Vocabulary (Synonyms, Antonyms, Idioms)', cls: null, priority: 'High', pyqs: '3-4 Qs/shift', focus: 'High-frequency words, one-word substitutions, spelling errors' },
          { slug: 'active-passive-direct-indirect', name: 'Active-Passive Voice & Direct-Indirect', cls: null, priority: 'Medium', pyqs: '2-3 Qs/shift', focus: 'Direct conversion rules across tenses and imperative sentences' },
          { slug: 'fill-in-the-blanks', name: 'Fill in the Blanks', cls: null, priority: 'Medium', pyqs: '2-3 Qs/shift', focus: 'Phrasal verbs, appropriate prepositions, contextual vocabulary' },
          { slug: 'para-jumbles-sentence-rearrangement', name: 'Para Jumbles / Sentence Rearrangement', cls: null, priority: 'Low', pyqs: '1-2 Qs/shift', focus: 'PQRS / 4-sentence logical ordering' }
        ]
      },
      {
        name: 'Reasoning',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: 'Easy–Mod Speed Booster',
        chapters: [
          { slug: 'alphanumeric-and-number-series', name: 'Alphanumeric & Number Series', cls: null, priority: 'High', pyqs: '40 PYQs', focus: 'Missing/wrong number, letter series, mixed alphanumeric patterns' },
          { slug: 'seating-arrangement-and-puzzles', name: 'Seating Arrangement & Puzzles', cls: null, priority: 'High', pyqs: '29 PYQs', focus: 'Linear, circular, floor/box-based short puzzles' },
          { slug: 'analogy-and-classification', name: 'Analogy & Classification (Odd One Out)', cls: null, priority: 'High', pyqs: '22 PYQs', focus: 'Word, number, and letter-cluster relationships' },
          { slug: 'coding-decoding', name: 'Coding-Decoding', cls: null, priority: 'High', pyqs: '20 PYQs', focus: 'Letter shifting, number coding, Chinese/substitution coding' },
          { slug: 'mathematical-operations', name: 'Mathematical Operations', cls: null, priority: 'Medium', pyqs: '15 PYQs', focus: 'Sign interchange, BODMAS equation balancing' },
          { slug: 'blood-relations', name: 'Blood Relations', cls: null, priority: 'Medium', pyqs: '13 PYQs', focus: 'Coded relations, pointing-to-a-person, family tree' },
          { slug: 'syllogism', name: 'Syllogism', cls: null, priority: 'Medium', pyqs: '11 PYQs', focus: '2-3 statements with Venn diagram conclusions, either-or cases' },
          { slug: 'distance-and-directions', name: 'Distance & Directions', cls: null, priority: 'Low', pyqs: '7 PYQs', focus: 'Shortest distance (Pythagoras), shadow, final direction' },
          { slug: 'order-and-ranking', name: 'Order & Ranking', cls: null, priority: 'Low', pyqs: '6 PYQs', focus: 'Position from left/right, total persons, interchanging positions' },
          { slug: 'statement-conclusions-non-verbal', name: 'Statement & Conclusions / Non-Verbal', cls: null, priority: 'Low', pyqs: '6-10 PYQs', focus: 'Logical deductions, mirror/water image, paper folding, Venn diagrams' }
        ]
      },
      {
        name: 'Quant',
        part: 'Part A • Non-Tech',
        marks: '15 Marks',
        level: '10th Level Arithmetic',
        chapters: [
          { slug: 'number-system-and-simplification', name: 'Number System & Simplification', cls: null, priority: 'High', pyqs: '36 PYQs', focus: 'Divisibility, LCM/HCF, unit digit, surds/indices, BODMAS' },
          { slug: 'profit-loss-and-discount', name: 'Profit, Loss & Discount', cls: null, priority: 'High', pyqs: '26 PYQs', focus: 'CP/SP/MP relations, successive discount, dishonest shopkeeper' },
          { slug: 'ratio-proportion-and-partnership', name: 'Ratio, Proportion & Partnership', cls: null, priority: 'High', pyqs: '21 PYQs', focus: 'Combined ratios, coins, ages, mixture & alligation' },
          { slug: 'area-and-volume-mensuration', name: 'Area & Volume (Mensuration 2D/3D)', cls: null, priority: 'High', pyqs: '19 PYQs', focus: 'Rectangle, circle, cylinder, cone, sphere, cube/cuboid formulas' },
          { slug: 'simple-and-compound-interest', name: 'Simple & Compound Interest', cls: null, priority: 'High', pyqs: '19 PYQs', focus: 'SI-CI difference (2 & 3 years), half-yearly compounding, installments' },
          { slug: 'time-speed-and-distance', name: 'Time, Speed & Distance', cls: null, priority: 'Medium', pyqs: '17 PYQs', focus: 'Average speed, trains, boats & streams, relative speed' },
          { slug: 'time-and-work-pipes-cisterns', name: 'Time & Work / Pipes & Cisterns', cls: null, priority: 'Medium', pyqs: '16 PYQs', focus: 'Efficiency, alternate days, MDH formula, inlet/outlet pipes' },
          { slug: 'average', name: 'Average', cls: null, priority: 'Medium', pyqs: '14 PYQs', focus: 'Replacement, inclusion/exclusion, consecutive numbers' },
          { slug: 'percentage', name: 'Percentage', cls: null, priority: 'Medium', pyqs: '13 PYQs', focus: 'Successive change, population, election, pass/fail problems' },
          { slug: 'data-interpretation', name: 'Data Interpretation (DI)', cls: null, priority: 'Low', pyqs: '8 PYQs', focus: 'Table, bar graph, or pie chart (ratio/percentage based)' }
        ]
      },
      {
        name: 'GK',
        part: 'Part A • Non-Tech',
        marks: '10 Marks',
        level: 'Static GK + Last 6–8m CA',
        chapters: [
          { slug: 'static-gk', name: 'Static GK', cls: null, priority: 'High', pyqs: '27 PYQs', focus: 'National parks, classical dances, airports/aviation basics, HQ, awards, books' },
          { slug: 'indian-history', name: 'Indian History', cls: null, priority: 'High', pyqs: '26 PYQs', focus: 'Modern History (1857-1947), Freedom Struggle, Indus/Vedic/Mughal basics' },
          { slug: 'geography', name: 'Geography', cls: null, priority: 'Medium', pyqs: '19 PYQs', focus: 'Indian rivers, mountains, passes, soils, climate, solar system' },
          { slug: 'indian-polity', name: 'Indian Polity', cls: null, priority: 'Medium', pyqs: '17 PYQs', focus: 'Fundamental Rights/Duties, DPSP, President, Parliament, Amendments' },
          { slug: 'economy', name: 'Economy', cls: null, priority: 'Medium', pyqs: '15 PYQs', focus: 'Five-Year Plans, RBI, inflation, GDP/GNP, Union Budget highlights' },
          { slug: 'general-science', name: 'General Science (Biology/Chem)', cls: null, priority: 'Low', pyqs: '14 PYQs', focus: 'Vitamins, diseases, human body systems, common chemical names' },
          { slug: 'current-affairs', name: 'Current Affairs', cls: null, priority: 'Low', pyqs: '12 PYQs', focus: 'Last 6-8 months: Sports, Govt. Schemes, Summits, Appointments, Aviation news' }
        ]
      }
    ]
  }
};

function normalizeChapterKey(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchItemToChapter(item, chapterObj, subjectName) {
  if (!item || !chapterObj) return false;
  if (subjectName && item.subject && normalizeChapterKey(item.subject) !== normalizeChapterKey(subjectName)) {
    return false;
  }
  if (item.chapter_slug && String(item.chapter_slug).trim().toLowerCase() === chapterObj.slug) {
    return true;
  }
  const chKey = normalizeChapterKey(chapterObj.name);
  const slugKey = normalizeChapterKey(chapterObj.slug);
  const candidates = [item.chapter, item.topic, item.title].filter(Boolean).map(normalizeChapterKey);
  return candidates.some((c) => c === chKey || c === slugKey || c.startsWith(chKey) || chKey.startsWith(c) && c.length >= 4);
}

function extractChapterSetNumber(test) {
  if (typeof test?.set_number === 'number' && test.set_number >= 1 && test.set_number <= 20) return test.set_number;
  return extractSetNumber(test);
}

function buildChapter5SetPrompt(examId, subjectName, chObj) {
  const isTech = ['Physics', 'Maths'].includes(subjectName);
  const duration = isTech ? 18 : 15;
  return `Generate a SINGLE valid JSON object for RANKOS (AAI JE ATC 10+2 NCERT Pattern, No Negative Marking) containing ALL 5 SETS (20 Qs each = 100 Qs total) for this exact chapter. Return ONLY raw valid JSON (no markdown fences):
{
  "bundle_type": "chapter_5sets",
  "exam_id": "${examId}",
  "subject": "${subjectName}",
  "chapter_slug": "${chObj.slug}",
  "chapter": "${chObj.name}",
  "category": "Mock",
  "mock_type": "chapter",
  "year": 2026,
  "duration_minutes": ${duration},
  "marks_positive": 1,
  "marks_negative": 0,
  "sets": [
    {
      "set_number": 1,
      "level": "Foundation",
      "questions": [ /* 20 bilingual EN+HI MCQs (NCERT core concepts & direct formulas) */ ]
    },
    {
      "set_number": 2,
      "level": "Exam Level",
      "questions": [ /* 20 bilingual EN+HI MCQs (2021-2025 AAI ATC PYQ pattern variants) */ ]
    },
    {
      "set_number": 3,
      "level": "Speed & Application",
      "questions": [ /* 20 bilingual EN+HI MCQs (ratios, graphs & 2-step numericals) */ ]
    },
    {
      "set_number": 4,
      "level": "Trap & Concept Check",
      "questions": [ /* 20 bilingual EN+HI MCQs (statement-based, units/sign traps) */ ]
    },
    {
      "set_number": 5,
      "level": "Rank-Decider",
      "questions": [ /* 20 bilingual EN+HI MCQs (mixed chapter sprint for 110+ score) */ ]
    }
  ]
}
Each question object MUST have: id, pyq_tag, difficulty ("Easy"|"Medium"|"Hard"), question: {en, hi}, options: {en: [4], hi: [4]}, correct_index (0-3), solution: {short_trick: {en, hi}, detailed: {en, hi}, exam_trap: {en, hi}}. Use KaTeX $...$ for math formulas.
High-Yield Focus Areas to cover thoroughly: ${chObj.focus}.`;
}

function buildChapterNotePrompt(examId, subjectName, chObj) {
  return `Generate a valid RANKOS Short Notes JSON for "${chObj.name}" (${subjectName}, AAI JE ATC 10+2 NCERT Pattern). Return ONLY raw valid JSON:
{
  "id": "note-${examId}-${subjectName.toLowerCase()}-${chObj.slug}",
  "exam_id": "${examId}",
  "subject": "${subjectName}",
  "chapter_slug": "${chObj.slug}",
  "chapter": "${chObj.name}",
  "estimated_read_mins": 5,
  "sections": [
    {
      "heading": "1. Core Concept & High-Yield Formulas",
      "core_concept": "Crisp exam-oriented explanation (English terms + clear logic)",
      "formulas": ["Use KaTeX like $E = cB$"],
      "short_trick": "10-second Hinglish/English memory hack",
      "exam_trap": "Common mistake students make in AAI ATC"
    }
  ]
}
Cover all high-yield areas thoroughly (4-6 crisp sections): ${chObj.focus}.`;
}

const SAMPLE_CHAPTER_5SET_BUNDLE = {
  bundle_type: 'chapter_5sets',
  exam_id: 'aai-je-atc',
  subject: 'Physics',
  chapter_slug: 'electromagnetic-waves',
  chapter: 'Electromagnetic Waves',
  category: 'Mock',
  mock_type: 'chapter',
  year: 2026,
  duration_minutes: 18,
  marks_positive: 1,
  marks_negative: 0,
  sets: [1, 2, 3, 4, 5].map((num) => ({
    set_number: num,
    level: CHAPTER_SET_LADDER[num - 1].level,
    questions: [
      {
        id: `emw-s${num}-q1`,
        pyq_tag: `AAI ATC Mock • Set ${num}`,
        difficulty: num <= 2 ? 'Easy' : num <= 4 ? 'Medium' : 'Hard',
        question: {
          en: `[Sample Set ${num}] In free space, if the electric field amplitude of an EM wave is $E_0 = 60\\text{ V/m}$, what is the magnetic field amplitude $B_0$?`,
          hi: `[नमूना सेट ${num}] निर्वात में यदि किसी विद्युतचुंबकीय तरंग का विद्युत क्षेत्र आयाम $E_0 = 60\\text{ V/m}$ है, तो चुंबकीय क्षेत्र आयाम $B_0$ क्या होगा?`
        },
        options: {
          en: ['$2 \\times 10^{-7}\\text{ T}$', '$1.8 \\times 10^{10}\\text{ T}$', '$5 \\times 10^{-7}\\text{ T}$', '$3 \\times 10^{-8}\\text{ T}$'],
          hi: ['$2 \\times 10^{-7}\\text{ T}$', '$1.8 \\times 10^{10}\\text{ T}$', '$5 \\times 10^{-7}\\text{ T}$', '$3 \\times 10^{-8}\\text{ T}$']
        },
        correct_index: 0,
        solution: {
          short_trick: 'Direct Ratio: $B_0 = E_0 / c = 60 / (3 \\times 10^8) = 2 \\times 10^{-7}\\text{ T}$.',
          detailed: 'For an electromagnetic wave in vacuum, $E_0 / B_0 = c = 3 \\times 10^8\\text{ m/s}$. Hence $B_0 = 60 / (3 \\times 10^8) = 20 \\times 10^{-8} = 2 \\times 10^{-7}\\text{ T}$.',
          exam_trap: 'Never multiply $E_0$ by $c$! Remember $E_0 = c B_0$, so $B_0$ is always tiny ($\\sim 10^{-7}$).'
        }
      }
    ]
  }))
};

function getMockType(test) {
  if (!test || test.category !== 'Mock') return null;
  if (['full', 'chapter', 'sectional'].includes(test.mock_type)) return test.mock_type;
  const qCount = getTestQuestionCount(test);
  const subj = String(test.subject || '').toLowerCase();
  const titleLow = String(test.title || '').toLowerCase();
  const idLow = String(test.id || '').toLowerCase();
  if (qCount >= 80 || subj.includes('full')) return 'full';
  if (titleLow.includes('sectional') || idLow.includes('sectional') || titleLow.includes('booster')) return 'sectional';
  return 'chapter';
}

function formatCleanTestTitle(title, examName) {
  let clean = String(title || '').trim();
  if (examName) {
    const escaped = examName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`^${escaped}\s*[-—:•]?\s*`, 'i'), '');
  }
  clean = clean.replace(/\s*\(Full\s+\d+\s*Qs\)\s*$/i, '').replace(/\s*\(\d+\s*Qs\)\s*$/i, '').trim();
  return clean || String(title || '').trim();
}

function getTestAttemptSummary(testId, attempts = []) {
  const list = attempts.filter((a) => a.testId === testId);
  if (list.length === 0) return { attempted: false, count: 0, bestAttempt: null, latestAttempt: null, bestPct: 0 };
  const latestAttempt = list[0];
  const bestAttempt = list.reduce((best, cur) => (cur.score > best.score ? cur : best), list[0]);
  const bestPct = Math.max(0, Math.round((bestAttempt.score / Math.max(1, bestAttempt.maxScore)) * 100));
  return { attempted: true, count: list.length, bestAttempt, latestAttempt, bestPct };
}

function detectDeviceType() {
  if (typeof window === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|mobile/i.test(ua) || window.innerWidth < 768) return 'Mobile';
  return 'Desktop';
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const t = Date.parse(val);
    return Number.isNaN(t) ? 0 : t;
  }
  if (typeof val === 'object' && typeof val.seconds === 'number') return val.seconds * 1000;
  if (typeof val === 'object' && typeof val.toMillis === 'function') return val.toMillis();
  return 0;
}

function formatRelativeTime(val) {
  const ms = toTimestampMs(val);
  if (!ms) return 'Unknown';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function downloadCsvFile(filename, headers, rows) {
  try {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {}
}

const OWNER_FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner() {
      return request.auth != null && request.auth.token.email == '${OWNER_EMAIL}';
    }
    match /users/{userId} {
      allow read: if (request.auth != null && request.auth.uid == userId) || isOwner();
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    match /app_settings/{docId} {
      allow read: if true;
      allow write: if isOwner();
    }
    match /leaderboard/{uid} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
    match /{col}/{docId} {
      allow read: if col in ['tests', 'test_meta', 'test_questions', 'notes', 'exam_config', 'exam_votes'];
      allow write: if isOwner() || (col == 'exam_votes' && request.auth != null);
    }
  }
}`;

function getWeeklyResetCountdown() {
  const now = new Date();
  const day = now.getDay(); // 0 Sun, 1 Mon...
  const daysToMon = day === 0 ? 1 : 8 - day;
  const nextMon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToMon, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextMon.getTime() - now.getTime());
  const d = Math.floor(diffMs / 86400000);
  const h = Math.floor((diffMs % 86400000) / 3600000);
  return `${d}d ${h}h`;
}

// ================================================================
// 10 UNIQUE ILLUSTRATED CHARACTER AVATARS & 8 ACHIEVEMENT BADGES
// ================================================================
const CHARACTER_AVATARS = [
  { id: 'chai_panda', name: 'Chai Ninja', title: 'Midnight Grinder', accent: '#F59E0B', bg: ['#1E293B', '#334155'] },
  { id: 'sky_fox', name: 'Captain Sky', title: 'ATC Radar Ace', accent: '#0EA5E9', bg: ['#0C4A6E', '#0284C7'] },
  { id: 'cyber_ronin', name: 'Ronin-X', title: 'Neon Tactician', accent: '#06B6D4', bg: ['#0F172A', '#1E1B4B'] },
  { id: 'cosmo_cat', name: 'Cosmo Neko', title: 'Orbit Explorer', accent: '#8B5CF6', bg: ['#312E81', '#581C87'] },
  { id: 'scholar_owl', name: 'Night Owl', title: '2 AM Topper', accent: '#EAB308', bg: ['#1E1B4B', '#312E81'] },
  { id: 'volt_mech', name: 'Volt-09', title: 'Speed Engine', accent: '#38BDF8', bg: ['#0F172A', '#1D4ED8'] },
  { id: 'blaze_falcon', name: 'Blaze Ace', title: 'Fearless Striker', accent: '#F97316', bg: ['#431407', '#9A3412'] },
  { id: 'zen_shiba', name: 'Zen Master', title: 'Calm Accuracy', accent: '#10B981', bg: ['#064E3B', '#047857'] },
  { id: 'alpha_wolf', name: 'Thunder Wolf', title: 'Pack Leader', accent: '#3B82F6', bg: ['#0F172A', '#1E3A8A'] },
  { id: 'royal_knight', name: 'Grandmaster', title: 'AIR Strategist', accent: '#FBBF24', bg: ['#172554', '#1E40AF'] }
];

const ACHIEVEMENT_BADGES = [
  { id: 'first_flight', name: 'First Flight', desc: 'Complete your 1st mock or PYQ', icon: 'rocket', tone: 'pill-mint' },
  { id: 'sniper_90', name: '90% Sniper', desc: 'Hit 90%+ accuracy in any test', icon: 'target', tone: 'pill-ice' },
  { id: 'streak_7', name: '7-Day Fire', desc: 'Maintain a 7-day study streak', icon: 'flame', tone: 'pill-butter' },
  { id: 'century_club', name: 'Century Club', desc: 'Solve 100+ questions total', icon: 'award', tone: 'pill-violet' },
  { id: 'vault_hunter', name: 'Vault Hunter', desc: 'Master 10+ saved mistakes', icon: 'shield', tone: 'pill-coral' },
  { id: 'blitz_king', name: 'Blitz King', desc: 'Earn 60+ XP in one 60s Blitz', icon: 'zap', tone: 'pill-butter' },
  { id: 'shift_warrior', name: 'Shift Warrior', desc: 'Finish a full 100+ Qs paper', icon: 'crown', tone: 'pill-violet' },
  { id: 'deep_focus', name: 'Zen Focus', desc: 'Complete 3+ Focus sessions', icon: 'brain', tone: 'pill-mint' }
];

function computeUserBadges(state) {
  const attempts = state.attempts || [];
  const totalSolved = attempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
  const maxAccuracy = attempts.reduce((m, a) => Math.max(m, a.accuracy || 0), 0);
  const maxPaperQs = attempts.reduce((m, a) => Math.max(m, (a.correct || 0) + (a.wrong || 0) + (a.skipped || 0)), 0);
  const masteredCount = (state.masteredMistakeKeys || []).length;
  const streak = state.streakDays || 0;
  const blitzBest = state.bestBlitzXp || 0;
  const focusDone = state.focusSessionsCompleted || 0;

  return ACHIEVEMENT_BADGES.map((b) => {
    let unlocked = false;
    let progress = '';
    if (b.id === 'first_flight') {
      unlocked = attempts.length >= 1;
      progress = `${Math.min(1, attempts.length)}/1 test`;
    } else if (b.id === 'sniper_90') {
      unlocked = maxAccuracy >= 90;
      progress = `${maxAccuracy}% / 90%`;
    } else if (b.id === 'streak_7') {
      unlocked = streak >= 7;
      progress = `${Math.min(7, streak)}/7 days`;
    } else if (b.id === 'century_club') {
      unlocked = totalSolved >= 100;
      progress = `${Math.min(100, totalSolved)}/100 Qs`;
    } else if (b.id === 'vault_hunter') {
      unlocked = masteredCount >= 10;
      progress = `${Math.min(10, masteredCount)}/10 cleared`;
    } else if (b.id === 'blitz_king') {
      unlocked = blitzBest >= 60;
      progress = `${Math.min(60, blitzBest)}/60 XP`;
    } else if (b.id === 'shift_warrior') {
      unlocked = maxPaperQs >= 100;
      progress = unlocked ? 'Completed' : '0/1 full paper';
    } else if (b.id === 'deep_focus') {
      unlocked = focusDone >= 3;
      progress = `${Math.min(3, focusDone)}/3 sessions`;
    }
    return { ...b, unlocked, progress };
  });
}

function BadgeGlyph({ icon, size = 13 }) {
  if (icon === 'target') return <Target size={size} />;
  if (icon === 'flame') return <Flame size={size} />;
  if (icon === 'award') return <Award size={size} />;
  if (icon === 'shield') return <Shield size={size} />;
  if (icon === 'zap') return <Zap size={size} />;
  if (icon === 'crown') return <Crown size={size} />;
  if (icon === 'brain') return <Brain size={size} />;
  return <Sparkles size={size} />;
}

function CharacterAvatar({ avatarId, size = 44, fallbackInitial = 'A', className = '' }) {
  const uid = useRef(`av_${Math.random().toString(36).slice(2, 8)}`).current;
  const meta = CHARACTER_AVATARS.find((a) => a.id === avatarId);
  if (!meta) {
    return (
      <div
        className={`rounded-full btn-liquid-blue flex items-center justify-center font-extrabold text-white shrink-0 ${className}`}
        style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.4)) }}
      >
        {fallbackInitial}
      </div>
    );
  }
  const bgId = `bg_${uid}`;
  const glowId = `gl_${uid}`;
  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 ring-2 ring-white/40 dark:ring-sky-300/30 shadow-md ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={meta.bg[0]} />
            <stop offset="100%" stopColor={meta.bg[1]} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor={meta.accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor={meta.accent} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="64" height="64" rx="32" fill={`url(#${bgId})`} />
        <circle cx="32" cy="26" r="24" fill={`url(#${glowId})`} />

        {avatarId === 'chai_panda' && (
          <g>
            {/* Panda Ears */}
            <circle cx="17" cy="20" r="7" fill="#0F172A" />
            <circle cx="47" cy="20" r="7" fill="#0F172A" />
            {/* Steaming Chai Aura */}
            <path d="M51 44C53 41 50 38 52 35" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
            <path d="M55 46C57 43 54 40 56 37" stroke="#FCD34D" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
            {/* Head */}
            <ellipse cx="32" cy="36" rx="19" ry="17" fill="#F8FAFC" />
            {/* Red Ninja Headband */}
            <path d="M13 27Q32 22 51 27L50 32Q32 27 14 32Z" fill="#EF4444" />
            <path d="M49 28L58 24L56 30L49 31Z" fill="#DC2626" />
            <rect x="27" y="24.5" width="10" height="4.5" rx="2" fill="#E2E8F0" />
            {/* Eye Patches & Round Glasses */}
            <ellipse cx="24" cy="37" rx="5.5" ry="4.5" fill="#1E293B" />
            <ellipse cx="40" cy="37" rx="5.5" ry="4.5" fill="#1E293B" />
            <circle cx="24" cy="37" r="2" fill="#F59E0B" />
            <circle cx="40" cy="37" r="2" fill="#F59E0B" />
            <circle cx="24.8" cy="36.2" r="0.7" fill="#FFFFFF" />
            <circle cx="40.8" cy="36.2" r="0.7" fill="#FFFFFF" />
            <circle cx="24" cy="37" r="6.2" stroke="#FBBF24" strokeWidth="1.7" />
            <circle cx="40" cy="37" r="6.2" stroke="#FBBF24" strokeWidth="1.7" />
            <line x1="30.2" y1="37" x2="33.8" y2="37" stroke="#FBBF24" strokeWidth="1.7" />
            {/* Nose & Smile */}
            <ellipse cx="32" cy="43" rx="2.8" ry="2" fill="#0F172A" />
            <path d="M28.5 46.5Q32 49.5 35.5 46.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
            {/* Little Chai Cup */}
            <rect x="46" y="47" width="9" height="10" rx="2.5" fill="#D97706" />
            <rect x="47" y="48.5" width="7" height="2" rx="1" fill="#FEF3C7" />
          </g>
        )}

        {avatarId === 'sky_fox' && (
          <g>
            {/* Fox Ears */}
            <path d="M14 29L17 11L28 21Z" fill="#EA580C" />
            <path d="M17.5 24L19 15L25 21Z" fill="#FED7AA" />
            <path d="M50 29L47 11L36 21Z" fill="#EA580C" />
            <path d="M46.5 24L45 15L39 21Z" fill="#FED7AA" />
            {/* Pilot Helmet & Face */}
            <path d="M14 34C14 23 22 17 32 17C42 17 50 23 50 34C50 45 42 52 32 52C22 52 14 45 14 34Z" fill="#F97316" />
            <path d="M16 37C21 40 27 42 32 52C37 42 43 40 48 37C47 46 40 52 32 52C24 52 17 46 16 37Z" fill="#FFF7ED" />
            {/* Aviator Goggles */}
            <rect x="15" y="22" width="34" height="9" rx="4.5" fill="#0F172A" />
            <rect x="17" y="23.5" width="13" height="6" rx="3" fill="#38BDF8" />
            <rect x="34" y="23.5" width="13" height="6" rx="3" fill="#38BDF8" />
            <path d="M19 25.5L23 25.5" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M36 25.5L40 25.5" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" />
            {/* Eyes & ATC Mic */}
            <circle cx="24" cy="36" r="2.5" fill="#0F172A" />
            <circle cx="40" cy="36" r="2.5" fill="#0F172A" />
            <circle cx="24.8" cy="35.2" r="0.9" fill="#FFFFFF" />
            <circle cx="40.8" cy="35.2" r="0.9" fill="#FFFFFF" />
            <polygon points="32,43 29,40 35,40" fill="#0F172A" />
            {/* Headset & Cream Scarf */}
            <rect x="11" y="31" width="4" height="11" rx="2" fill="#334155" />
            <path d="M13 40Q20 46 29 45" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="30" cy="45" r="2" fill="#38BDF8" />
            <path d="M19 52Q32 57 45 52L47 61H17Z" fill="#FEF3C7" />
          </g>
        )}

        {avatarId === 'cyber_ronin' && (
          <g>
            {/* Samurai Helmet Horns */}
            <path d="M32 18L16 10L23 23Z" fill="#38BDF8" />
            <path d="M32 18L48 10L41 23Z" fill="#38BDF8" />
            <polygon points="32,12 35,20 32,23 29,20" fill="#FDE047" />
            {/* Armored Kabuto Dome */}
            <path d="M13 33C13 21 21 15 32 15C43 15 51 21 51 33L54 44H10L13 33Z" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
            {/* Neon Cyber Visor */}
            <path d="M16 30L32 34L48 30L46 38L32 41L18 38Z" fill="#06B6D4" />
            <path d="M19 32.5L32 35.8L45 32.5" stroke="#ECFEFF" strokeWidth="2" strokeLinecap="round" />
            {/* Face Mask */}
            <path d="M19 42H45L41 53L32 56L23 53Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.3" />
            <line x1="26" y1="47" x2="38" y2="47" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="28" y1="51" x2="36" y2="51" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {avatarId === 'cosmo_cat' && (
          <g>
            {/* Space Suit Collar */}
            <path d="M15 53Q32 58 49 53L52 63H12Z" fill="#E2E8F0" />
            <rect x="27" y="54" width="10" height="5" rx="2" fill="#6366F1" />
            {/* Glass Bubble Helmet */}
            <circle cx="32" cy="33" r="21" fill="#312E81" fillOpacity="0.45" stroke="#C4B5FD" strokeWidth="2.2" />
            {/* Cat Ears Inside */}
            <polygon points="19,27 21,16 28,22" fill="#F8FAFC" />
            <polygon points="45,27 43,16 36,22" fill="#F8FAFC" />
            <polygon points="21,25 22,19 26,22.5" fill="#F472B6" />
            <polygon points="43,25 42,19 38,22.5" fill="#F472B6" />
            {/* Cat Face */}
            <ellipse cx="32" cy="35" rx="14" ry="12.5" fill="#FFFFFF" />
            <circle cx="26" cy="34" r="2.7" fill="#4C1D95" />
            <circle cx="38" cy="34" r="2.7" fill="#4C1D95" />
            <circle cx="26.9" cy="33" r="1" fill="#38BDF8" />
            <circle cx="38.9" cy="33" r="1" fill="#38BDF8" />
            <polygon points="32,39 30,37 34,37" fill="#F472B6" />
            <path d="M29 41Q32 43.5 35 41" stroke="#4C1D95" strokeWidth="1.5" strokeLinecap="round" />
            {/* Helmet Glass Glare + Stars */}
            <path d="M17 22A18 18 0 0 1 28 15" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
            <circle cx="48" cy="14" r="1.5" fill="#FDE047" />
            <circle cx="12" cy="46" r="1.2" fill="#7DD3FC" />
          </g>
        )}

        {avatarId === 'scholar_owl' && (
          <g>
            {/* Graduation Mortarboard */}
            <polygon points="32,7 51,15 32,22 13,15" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
            <path d="M47 16V26" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="47" cy="27" r="2" fill="#FACC15" />
            {/* Owl Head & Tufts */}
            <ellipse cx="32" cy="38" rx="18" ry="17" fill="#6366F1" />
            <ellipse cx="32" cy="42" rx="12" ry="11" fill="#E0E7FF" />
            {/* Huge Expressive Owl Eyes */}
            <circle cx="24" cy="35" r="7" fill="#FFFFFF" />
            <circle cx="40" cy="35" r="7" fill="#FFFFFF" />
            <circle cx="24.5" cy="35" r="3.6" fill="#0F172A" />
            <circle cx="39.5" cy="35" r="3.6" fill="#0F172A" />
            <circle cx="25.5" cy="33.8" r="1.3" fill="#34D399" />
            <circle cx="40.5" cy="33.8" r="1.3" fill="#34D399" />
            {/* Golden Monocle on Right Eye */}
            <circle cx="40" cy="35" r="7.4" stroke="#FACC15" strokeWidth="2" />
            <path d="M47 38Q50 45 47 52" stroke="#FACC15" strokeWidth="1.4" strokeDasharray="2 2" />
            {/* Beak */}
            <polygon points="32,45 28.5,39.5 35.5,39.5" fill="#F59E0B" />
          </g>
        )}

        {avatarId === 'volt_mech' && (
          <g>
            {/* Antenna */}
            <line x1="32" y1="10" x2="32" y2="18" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="32" cy="9" r="3" fill="#38BDF8" />
            {/* Ear Pods */}
            <rect x="10" y="28" width="5" height="14" rx="2.5" fill="#38BDF8" />
            <rect x="49" y="28" width="5" height="14" rx="2.5" fill="#38BDF8" />
            {/* Glossy White Chassis */}
            <rect x="14" y="18" width="36" height="32" rx="13" fill="#F8FAFC" />
            {/* Dark LED Face Screen */}
            <rect x="18" y="23" width="28" height="19" rx="8" fill="#0F172A" />
            {/* Glowing Curved Happy Eyes */}
            <path d="M22 32Q25.5 27.5 29 32" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M35 32Q38.5 27.5 42 32" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M28 37.5Q32 40 36 37.5" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
            {/* Chest Core */}
            <path d="M21 52H43L46 62H18Z" fill="#CBD5E1" />
            <circle cx="32" cy="57" r="3" fill="#38BDF8" />
          </g>
        )}

        {avatarId === 'blaze_falcon' && (
          <g>
            {/* Fiery Crest Feathers */}
            <path d="M22 20L28 9L32 18L39 10L41 21Z" fill="#FACC15" />
            {/* Falcon Head */}
            <path d="M15 36C15 23 22 17 32 17C42 17 49 23 49 36C49 48 41 54 32 54C23 54 15 48 15 36Z" fill="#EA580C" />
            <path d="M18 35C22 28 42 28 46 35C45 46 39 52 32 52C25 52 19 46 18 35Z" fill="#FEF3C7" />
            {/* Fierce Brow & Emerald Eyes */}
            <path d="M19 31L29 34" stroke="#7C2D12" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M45 31L35 34" stroke="#7C2D12" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="24.5" cy="35.5" r="2.6" fill="#0F172A" />
            <circle cx="39.5" cy="35.5" r="2.6" fill="#0F172A" />
            <circle cx="25.2" cy="34.8" r="1" fill="#34D399" />
            <circle cx="40.2" cy="34.8" r="1" fill="#34D399" />
            {/* Hooked Gold Beak */}
            <path d="M27 40Q32 37 37 40L32 49Z" fill="#F59E0B" />
          </g>
        )}

        {avatarId === 'zen_shiba' && (
          <g>
            {/* Floating Golden Halo */}
            <ellipse cx="32" cy="11" rx="14" ry="3.5" stroke="#FDE047" strokeWidth="2" opacity="0.9" />
            {/* Shiba Ears */}
            <polygon points="15,28 18,14 27,21" fill="#F59E0B" />
            <polygon points="49,28 46,14 37,21" fill="#F59E0B" />
            {/* Face */}
            <ellipse cx="32" cy="36" rx="18" ry="16" fill="#F59E0B" />
            <path d="M16 38C20 34 26 35 32 38C38 35 44 34 48 38C47 47 40 52 32 52C24 52 17 47 16 38Z" fill="#FEFCE8" />
            {/* Forehead Jade Lotus Mark */}
            <polygon points="32,24 34.5,28 32,31 29.5,28" fill="#34D399" />
            {/* Peaceful Smiling Eyes */}
            <path d="M21 37Q24.5 33.5 28 37" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M36 37Q39.5 33.5 43 37" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            {/* Rosy Cheeks & Nose */}
            <circle cx="20" cy="42" r="2.4" fill="#FDA4AF" opacity="0.65" />
            <circle cx="44" cy="42" r="2.4" fill="#FDA4AF" opacity="0.65" />
            <ellipse cx="32" cy="41.5" rx="2.5" ry="1.8" fill="#1E293B" />
            <path d="M29 45Q32 47.5 35 45" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {avatarId === 'alpha_wolf' && (
          <g>
            {/* Sharp Wolf Ears */}
            <polygon points="14,30 16,10 27,20" fill="#3B82F6" />
            <polygon points="17.5,24 18.5,14 24.5,20" fill="#BAE6FD" />
            <polygon points="50,30 48,10 37,20" fill="#3B82F6" />
            <polygon points="46.5,24 45.5,14 39.5,20" fill="#BAE6FD" />
            {/* Wolf Head */}
            <path d="M14 34L20 20H44L50 34L43 50L32 55L21 50Z" fill="#2563EB" />
            <path d="M18 37L26 35L32 42L38 35L46 37L41 49L32 54L23 49Z" fill="#E0F2FE" />
            {/* Sharp Amber Eyes */}
            <polygon points="21,32 28,34 22,36" fill="#FBBF24" />
            <polygon points="43,32 36,34 42,36" fill="#FBBF24" />
            {/* Lightning Bolt Scar */}
            <path d="M41 40L44 43L42 44L45 48" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Snout */}
            <polygon points="32,45 28.5,41.5 35.5,41.5" fill="#0F172A" />
            <path d="M28 48.5H36" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
          </g>
        )}

        {avatarId === 'royal_knight' && (
          <g>
            {/* Golden Crown */}
            <path d="M19 21L22 11L28 17L32 9L36 17L42 11L45 21Z" fill="#FBBF24" />
            {/* Sapphire Helm */}
            <path d="M17 23H47V39C47 48 40 55 32 57C24 55 17 48 17 39V23Z" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.6" />
            {/* Glowing Visor Slit */}
            <path d="M21 33H43L40 39H24Z" fill="#0F172A" />
            <line x1="24" y1="36" x2="30" y2="36" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="34" y1="36" x2="40" y2="36" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            {/* Center Gold Trim */}
            <line x1="32" y1="23" x2="32" y2="55" stroke="#FDE047" strokeWidth="2" opacity="0.85" />
          </g>
        )}
      </svg>
    </div>
  );
}

function extractQuestionSubject(q, fallbackSubject = 'General') {
  const rawExplicit = q?.section || q?.subject;
  let raw = typeof rawExplicit === 'string' && rawExplicit.trim() ? rawExplicit.trim() : '';
  if (!raw && typeof q?.pyq_tag === 'string' && q.pyq_tag.includes('•')) {
    const parts = q.pyq_tag.split('•').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) raw = parts[parts.length - 1];
  }
  if (!raw && typeof q?.id === 'string') {
    const lowerId = q.id.toLowerCase();
    if (/-gk\d+$/.test(lowerId)) raw = 'GK';
    else if (/-gi\d+$/.test(lowerId)) raw = 'Reasoning';
    else if (/-qa\d+$/.test(lowerId)) raw = 'Quant';
    else if (/-en\d+$/.test(lowerId)) raw = 'English';
  }
  if (!raw) return fallbackSubject || 'General';
  const low = raw.toLowerCase();
  if (low.startsWith('english')) return 'English';
  if (low === 'gk' || low.includes('general knowledge') || low.includes('general awareness')) return 'GK';
  if (low.includes('reason') || low.includes('intelligence')) return 'Reasoning';
  if (low.includes('quant') || low.includes('aptitude') || low.includes('numerical')) return 'Quant';
  if (low.includes('phys')) return 'Physics';
  if (low.includes('math')) return 'Maths';
  if (low.includes('chem')) return 'Chemistry';
  if (low.includes('bio')) return 'Biology';
  return raw;
}

// Safe Firebase App / Auth / Firestore Initialization (Vite HMR safe)
let firebaseApp = null;
let firebaseAuth = null;
let firestoreDb = null;
let googleProvider = null;

if (APP_CONFIG.FIREBASE_ENABLED) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(APP_CONFIG.FIREBASE_CONFIG);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('[RANKOS] Firebase init fallback:', err);
  }
}

// ================================================================
// PRODUCTION AUTH & CLOUD FIRESTORE SERVICES
// ================================================================
const authService = {
  isOwner(user) {
    return Boolean(
      user &&
      !user.isDemo &&
      user.provider === 'firebase_google' &&
      typeof user.email === 'string' &&
      user.email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase()
    );
  },
  normalizeFirebaseUser(fbUser) {
    if (!fbUser) return null;
    const email = (fbUser.email || '').trim().toLowerCase();
    const rawName = fbUser.displayName || email.split('@')[0] || 'Aspirant';
    const nameParts = rawName.trim().split(/\s+/).filter(Boolean);
    const parsedFirst =
      nameParts.length > 1 && nameParts[0].toLowerCase() === 'the'
        ? nameParts[1]
        : nameParts[0] || 'Aspirant';
    const firstName =
      email === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra'
        : parsedFirst;
    return {
      uid: fbUser.uid,
      email,
      firstName,
      displayName: email === OWNER_EMAIL.toLowerCase() ? 'Pushpendra Singh' : rawName,
      photoURL: fbUser.photoURL || '',
      photoInitial: firstName.charAt(0).toUpperCase(),
      provider: 'firebase_google',
      isDemo: false
    };
  },
  buildDemoUserFromEmail(email) {
    const clean = email.trim().toLowerCase();
    const prefix = clean.split('@')[0] || 'aspirant';
    const parts = prefix.replace(/[._-]+/g, ' ').split(' ').filter(Boolean);
    const firstName =
      clean === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra'
        : parts[0]
          ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
          : 'Aspirant';
    const displayName =
      clean === OWNER_EMAIL.toLowerCase()
        ? 'Pushpendra Singh'
        : parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') || 'Aspirant';
    return {
      uid: `demo_${clean.replace(/[^a-z0-9]/g, '_')}`,
      email: clean,
      firstName,
      displayName,
      photoURL: '',
      photoInitial: firstName.charAt(0).toUpperCase(),
      provider: 'demo_preview',
      isDemo: true
    };
  },
  async signInWithGoogle() {
    if (!firebaseAuth || !googleProvider) {
      const err = new Error('Firebase Auth unavailable in this environment.');
      err.code = 'auth/unauthorized-domain';
      throw err;
    }
    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      return this.normalizeFirebaseUser(result.user);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        await signInWithRedirect(firebaseAuth, googleProvider);
        return null;
      }
      throw err;
    }
  },
  async checkRedirectResult() {
    if (!firebaseAuth) return null;
    try {
      const result = await getRedirectResult(firebaseAuth);
      return result?.user ? this.normalizeFirebaseUser(result.user) : null;
    } catch {
      return null;
    }
  },
  onAuthChange(callback) {
    if (!firebaseAuth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(firebaseAuth, (fbUser) => {
      callback(this.normalizeFirebaseUser(fbUser));
    });
  },
  async signOut() {
    if (firebaseAuth) {
      try {
        await firebaseSignOut(firebaseAuth);
      } catch {
        // ignore if already signed out or demo mode
      }
    }
    return true;
  }
};

const dbService = {
  // Local fallback state persistence
  loadLocal() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveLocal(state) {
    try {
      // Scalability fix: never dump full tests/notes catalog into STORAGE_KEY (prevents 5MB quota overflow)
      const light = {
        theme: state.theme,
        uiLang: state.uiLang,
        liteMode: state.liteMode,
        targetExamId: state.targetExamId,
        hasSelectedExam: state.hasSelectedExam,
        examDates: state.examDates || {},
        attempts: (state.attempts || []).slice(0, 50),
        mistakes: (state.mistakes || []).slice(0, 100),
        masteredMistakeKeys: (state.masteredMistakeKeys || []).slice(0, 500),
        mistakesClearedToday: state.mistakesClearedToday || 0,
        mistakesClearedDate: state.mistakesClearedDate || null,
        bookmarkedNotes: state.bookmarkedNotes || [],
        dailyGoals: state.dailyGoals || [],
        streakDays: state.streakDays || 0,
        lastActiveDate: state.lastActiveDate || null,
        xp: state.xp || 0,
        weeklyXp: state.weeklyXp || 0,
        weekKey: state.weekKey || getISOWeekKey(),
        focusSessionsCompleted: state.focusSessionsCompleted || 0,
        dailyGoalsDate: state.dailyGoalsDate || getLocalDateKey(),
        avatarId: state.avatarId || 'sky_fox',
        equippedBadgeId: state.equippedBadgeId || null,
        bestBlitzXp: state.bestBlitzXp || 0
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
      return true;
    } catch {
      return false;
    }
  },
  // 15-Minute Catalog Cache helpers
  readCatalogCache() {
    try {
      const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.cachedAt !== 'number') return null;
      if (Date.now() - parsed.cachedAt > CATALOG_CACHE_TTL_MS) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  writeCatalogCache(payload) {
    try {
      window.localStorage.setItem(
        CATALOG_CACHE_KEY,
        JSON.stringify({ ...payload, cachedAt: Date.now() })
      );
    } catch {
      // ignore quota errors
    }
  },
  clearCatalogCache() {
    try {
      window.localStorage.removeItem(CATALOG_CACHE_KEY);
    } catch {
      // ignore
    }
  },

  // Fetch tests, notes, exam_config (with 15-min localStorage cache) + exam_votes
  async fetchCatalog({ forceRefresh = false } = {}) {
    if (!forceRefresh) {
      const cached = this.readCatalogCache();
      if (cached) {
        return { ...cached, fromCache: true, cloudLive: true };
      }
    }
    if (!firestoreDb) {
      return { tests: null, notes: null, examConfig: {}, voteCounts: {}, cloudLive: false };
    }
    try {
      const [testsSnap, metaSnap, notesSnap, configSnap, votesSnap, globalSettingsSnap] = await Promise.all([
        getDocs(collection(firestoreDb, 'tests')),
        getDocs(collection(firestoreDb, 'test_meta')),
        getDocs(collection(firestoreDb, 'notes')),
        getDocs(collection(firestoreDb, 'exam_config')),
        getDocs(collection(firestoreDb, 'exam_votes')),
        getDoc(doc(firestoreDb, 'app_settings', 'global')).catch(() => null)
      ]);
      const globalSettings = globalSettingsSnap && globalSettingsSnap.exists() ? globalSettingsSnap.data() : null;

      const testsMap = new Map();
      testsSnap.docs.forEach((d) => {
        const data = d.data();
        const qs = Array.isArray(data.questions) ? data.questions : [];
        testsMap.set(d.id, {
          id: d.id,
          ...data,
          questions: qs,
          questionCount: qs.length > 0 ? qs.length : (data.questionCount || 0)
        });
      });
      metaSnap.docs.forEach((d) => {
        const meta = d.data();
        const existing = testsMap.get(d.id);
        const existingQs = existing && Array.isArray(existing.questions) ? existing.questions : [];
        testsMap.set(d.id, {
          ...(existing || {}),
          ...meta,
          id: d.id,
          questions: existingQs,
          questionCount: typeof meta.questionCount === 'number' && meta.questionCount > 0
            ? meta.questionCount
            : (existingQs.length || existing?.questionCount || 0)
        });
      });

      const tests = Array.from(testsMap.values()).sort((a, b) => {
        const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
        if (yearDiff !== 0) return yearDiff;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
      const notes = notesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const examConfig = {};
      configSnap.docs.forEach((d) => {
        examConfig[d.id] = d.data();
      });
      const voteCounts = {};
      const votedByUid = {};
      votesSnap.docs.forEach((d) => {
        const data = d.data();
        if (data?.examId) {
          voteCounts[data.examId] = (voteCounts[data.examId] || 0) + 1;
          if (data.uid) {
            if (!votedByUid[data.uid]) votedByUid[data.uid] = [];
            votedByUid[data.uid].push(data.examId);
          }
        }
      });

      const payload = { tests, notes, examConfig, voteCounts, votedByUid, globalSettings };
      this.writeCatalogCache(payload);
      return { ...payload, fromCache: false, cloudLive: true };
    } catch (err) {
      console.warn('[RANKOS] Firestore catalog fetch fallback:', err);
      return { tests: null, notes: null, examConfig: {}, voteCounts: {}, votedByUid: {}, cloudLive: false };
    }
  },

  // Student Profile Sync: users/{uid} (Distinguishes 'not_found' vs network 'error' to prevent progress overwrite!)
  async fetchUserProfile(uid) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return { status: 'not_found', data: null };
    try {
      const snap = await getDoc(doc(firestoreDb, 'users', uid));
      if (snap.exists()) return { status: 'found', data: snap.data() };
      return { status: 'not_found', data: null };
    } catch (err) {
      console.warn('[RANKOS] fetchUserProfile network error:', err);
      return { status: 'error', data: null, error: err };
    }
  },
  async saveUserProfile(uid, profileData) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return false;
    try {
      const attemptsArr = Array.isArray(profileData.attempts) ? profileData.attempts : [];
      const totalSolvedCount = attemptsArr.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
      const identityPatch = profileData.user
        ? {
            uid,
            email: (profileData.user.email || '').trim().toLowerCase(),
            displayName: profileData.user.displayName || profileData.user.firstName || 'Aspirant',
            firstName: profileData.user.firstName || 'Aspirant',
            photoURL: profileData.user.photoURL || ''
          }
        : { uid };
      await setDoc(
        doc(firestoreDb, 'users', uid),
        {
          ...identityPatch,
          deviceType: detectDeviceType(),
          targetExam: profileData.targetExamId || null,
          hasSelectedExam: Boolean(profileData.hasSelectedExam),
          xp: profileData.xp || 0,
          weeklyXp: profileData.weeklyXp || 0,
          weekKey: profileData.weekKey || getISOWeekKey(),
          streak: profileData.streakDays || 0,
          lastActiveDate: profileData.lastActiveDate || null,
          focusSessionsCompleted: profileData.focusSessionsCompleted || 0,
          testsCompletedCount: attemptsArr.length,
          totalSolvedCount,
          completedAttempts: attemptsArr.slice(0, 50),
          savedMistakes: (profileData.mistakes || []).slice(0, 100),
          masteredMistakeKeys: (profileData.masteredMistakeKeys || []).slice(0, 500),
          mistakesClearedToday: profileData.mistakesClearedToday || 0,
          mistakesClearedDate: profileData.mistakesClearedDate || null,
          bookmarkedNotes: profileData.bookmarkedNotes || [],
          dailyGoals: profileData.dailyGoals || [],
          examDates: profileData.examDates || {},
          uiLang: profileData.uiLang || 'en',
          liteMode: Boolean(profileData.liteMode),
          dailyGoalsDate: profileData.dailyGoalsDate || getLocalDateKey(),
          avatarId: profileData.avatarId || 'sky_fox',
          equippedBadgeId: profileData.equippedBadgeId || null,
          bestBlitzXp: profileData.bestBlitzXp || 0,
          cleanProfileV2: true,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] saveUserProfile fallback:', err);
      return false;
    }
  },
  async recordUserLogin(userObj, existingProfile = null) {
    if (!firestoreDb || !userObj?.uid || userObj.isDemo) return false;
    try {
      const nowIso = new Date().toISOString();
      const prevCount = typeof existingProfile?.loginCount === 'number' ? existingProfile.loginCount : 0;
      const joinedAt = existingProfile?.joinedAt || nowIso;
      await setDoc(
        doc(firestoreDb, 'users', userObj.uid),
        {
          uid: userObj.uid,
          email: (userObj.email || '').trim().toLowerCase(),
          displayName: userObj.displayName || userObj.firstName || 'Aspirant',
          firstName: userObj.firstName || 'Aspirant',
          photoURL: userObj.photoURL || '',
          deviceType: detectDeviceType(),
          lastLoginAt: nowIso,
          joinedAt,
          loginCount: prevCount + 1,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] recordUserLogin fallback:', err);
      return false;
    }
  },
  async fetchAllUsers() {
    if (!firestoreDb) return { status: 'offline', users: [], error: 'Firestore not connected' };
    try {
      const [usersSnap, lbSnap] = await Promise.all([
        getDocs(collection(firestoreDb, 'users')),
        getDocs(collection(firestoreDb, 'leaderboard')).catch(() => null)
      ]);
      const lbMap = new Map();
      if (lbSnap) {
        lbSnap.docs.forEach((d) => lbMap.set(d.id, d.data()));
      }
      const mergedMap = new Map();
      usersSnap.docs.forEach((d) => {
        const u = d.data() || {};
        const lb = lbMap.get(d.id) || {};
        const resolvedName = u.displayName || u.firstName || lb.name || '';
        mergedMap.set(d.id, {
          id: d.id,
          ...u,
          displayName: resolvedName,
          firstName: u.firstName || (resolvedName ? resolvedName.split(/\s+/)[0] : ''),
          photoURL: u.photoURL || lb.photoURL || '',
          avatarId: u.avatarId || lb.avatarId || 'sky_fox',
          equippedBadgeId: u.equippedBadgeId || lb.equippedBadgeId || null,
          xp: typeof u.xp === 'number' ? u.xp : (Number(lb.xp) || 0),
          targetExam: u.targetExam || lb.targetExam || null
        });
      });
      if (lbSnap) {
        lbSnap.docs.forEach((d) => {
          if (!mergedMap.has(d.id)) {
            const lb = d.data() || {};
            mergedMap.set(d.id, {
              id: d.id,
              uid: d.id,
              displayName: lb.name || '',
              firstName: lb.name ? lb.name.split(/\s+/)[0] : '',
              photoURL: lb.photoURL || '',
              avatarId: lb.avatarId || 'sky_fox',
              equippedBadgeId: lb.equippedBadgeId || null,
              xp: Number(lb.xp) || 0,
              targetExam: lb.targetExam || null,
              updatedAt: lb.updatedAt || null
            });
          }
        });
      }
      return { status: 'ok', users: Array.from(mergedMap.values()), error: null };
    } catch (err) {
      const code = err?.code || '';
      if (code === 'permission-denied' || String(err?.message || '').toLowerCase().includes('permission')) {
        return { status: 'permission_denied', users: [], error: 'Firestore rules block reading users collection for owner.' };
      }
      return { status: 'error', users: [], error: err?.message || 'Failed to fetch users' };
    }
  },
  async saveGlobalSettings(settingsPatch) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(
      doc(firestoreDb, 'app_settings', 'global'),
      { ...settingsPatch, updatedAt: serverTimestamp() },
      { merge: true }
    );
    this.clearCatalogCache();
  },
  async deleteUserAccountData(uid) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return true;
    await Promise.all([
      deleteDoc(doc(firestoreDb, 'users', uid)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'leaderboard', uid)).catch(() => {})
    ]);
    return true;
  },

  // Lazy-load full questions for split tests (supports >100Q mocks without 1MB doc bloat)
  async fetchTestQuestions(testId) {
    if (!firestoreDb) return null;
    try {
      const qSnap = await getDoc(doc(firestoreDb, 'test_questions', testId));
      if (qSnap.exists() && Array.isArray(qSnap.data().questions)) {
        return qSnap.data().questions;
      }
      const legacySnap = await getDoc(doc(firestoreDb, 'tests', testId));
      if (legacySnap.exists() && Array.isArray(legacySnap.data().questions)) {
        return legacySnap.data().questions;
      }
      return null;
    } catch {
      return null;
    }
  },

  // Public Leaderboard Sync: leaderboard/{uid} (tracks both Weekly XP & All-Time XP)
  async syncLeaderboardEntry(user, { xp, weeklyXp, weekKey, accuracy, targetExam, avatarId, equippedBadgeId }) {
    if (!firestoreDb || !user?.uid || user.isDemo) return false;
    try {
      await setDoc(
        doc(firestoreDb, 'leaderboard', user.uid),
        {
          uid: user.uid,
          name: user.displayName || user.firstName || 'Aspirant',
          photoURL: user.photoURL || '',
          avatarId: avatarId || 'sky_fox',
          equippedBadgeId: equippedBadgeId || null,
          xp: Math.max(0, Number(xp) || 0),
          weeklyXp: Math.max(0, Number(weeklyXp) || 0),
          weekKey: weekKey || getISOWeekKey(),
          accuracy: Math.max(0, Math.min(100, Number(accuracy) || 0)),
          targetExam: targetExam || 'SSC CGL',
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.warn('[RANKOS] syncLeaderboardEntry fallback:', err);
      return false;
    }
  },
  async fetchLeaderboard() {
    if (!firestoreDb) return null;
    try {
      const q = query(collection(firestoreDb, 'leaderboard'), orderBy('xp', 'desc'), limit(25));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.warn('[RANKOS] fetchLeaderboard fallback:', err);
      return null;
    }
  },

  // Vote-to-Unlock: exam_votes/{examId}_{uid}
  async castExamVote(examId, uid) {
    if (!firestoreDb || !uid || uid.startsWith('demo_')) return false;
    try {
      await setDoc(doc(firestoreDb, 'exam_votes', `${examId}_${uid}`), {
        examId,
        uid,
        createdAt: serverTimestamp()
      });
      this.clearCatalogCache();
      return true;
    } catch (err) {
      console.warn('[RANKOS] castExamVote fallback:', err);
      return false;
    }
  },

  // Owner Admin Writes (immediately invalidate 15-min catalog cache)
  async saveTest(testObj) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    const { questions, ...meta } = testObj;
    await Promise.all([
      setDoc(doc(firestoreDb, 'test_meta', testObj.id), { ...meta, questionCount: (questions || []).length, updatedAt: serverTimestamp() }),
      setDoc(doc(firestoreDb, 'test_questions', testObj.id), { id: testObj.id, questions: questions || [], updatedAt: serverTimestamp() }),
      // Backward compatibility for small tests (<40 questions)
      (questions || []).length <= 40
        ? setDoc(doc(firestoreDb, 'tests', testObj.id), { ...testObj, updatedAt: serverTimestamp() })
        : Promise.resolve()
    ]);
    this.clearCatalogCache();
  },
  async deleteTest(testId) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await Promise.all([
      deleteDoc(doc(firestoreDb, 'tests', testId)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'test_meta', testId)).catch(() => {}),
      deleteDoc(doc(firestoreDb, 'test_questions', testId)).catch(() => {})
    ]);
    this.clearCatalogCache();
  },
  async saveNote(noteObj) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(doc(firestoreDb, 'notes', noteObj.id), { ...noteObj, updatedAt: serverTimestamp() });
    this.clearCatalogCache();
  },
  async deleteNote(noteId) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await deleteDoc(doc(firestoreDb, 'notes', noteId));
    this.clearCatalogCache();
  },
  async saveExamStatus(examId, status) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    await setDoc(
      doc(firestoreDb, 'exam_config', examId),
      { examId, status, updatedAt: serverTimestamp() },
      { merge: true }
    );
    this.clearCatalogCache();
  },
  async uploadStarterSeedPacks(exams, tests, notes) {
    if (!firestoreDb) throw new Error('Firestore not connected');
    const ops = [];
    tests.forEach((t) => {
      ops.push(setDoc(doc(firestoreDb, 'tests', t.id), { ...t, updatedAt: serverTimestamp() }));
    });
    notes.forEach((n) => {
      ops.push(setDoc(doc(firestoreDb, 'notes', n.id), { ...n, updatedAt: serverTimestamp() }));
    });
    exams.forEach((ex) => {
      ops.push(
        setDoc(
          doc(firestoreDb, 'exam_config', ex.id),
          { examId: ex.id, status: ex.status, updatedAt: serverTimestamp() },
          { merge: true }
        )
      );
    });
    await Promise.all(ops);
    this.clearCatalogCache();
  }
};

function getRankTier(xp = 0) {
  if (xp >= 3000) return { level: 5, name: 'AIR League', min: 3000, next: 5000, progress: 100 };
  if (xp >= 1500) return { level: 4, name: 'Topper', min: 1500, next: 3000, progress: Math.round(((xp - 1500) / 1500) * 100) };
  if (xp >= 800) return { level: 3, name: 'Strategist', min: 800, next: 1500, progress: Math.round(((xp - 800) / 700) * 100) };
  if (xp >= 300) return { level: 2, name: 'Contender', min: 300, next: 800, progress: Math.round(((xp - 300) / 500) * 100) };
  return { level: 1, name: 'Starter', min: 0, next: 300, progress: Math.round((xp / 300) * 100) };
}

function copyTextSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function downloadJsonFile(filename, data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // ignore
  }
}

function getGreetingPrefix() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

// ================================================================
// COMPLETE 28-EXAM REGISTRY (GOVT EXAMS + NEET & JEE)
// ================================================================
const INITIAL_EXAMS = [
  // Medical & Engineering (NEET & JEE) — 3 Exams
  { id: 'neet-ug', name: 'NEET UG', fullName: 'National Eligibility cum Entrance Test (Medical)', category: 'Medical & Engg', status: 'LIVE', votes: 214, accent: '#10B981' },
  { id: 'jee-main', name: 'JEE Main', fullName: 'Joint Entrance Examination (NITs, IIITs & GFTIs)', category: 'Medical & Engg', status: 'LIVE', votes: 198, accent: '#6366F1' },
  { id: 'jee-advanced', name: 'JEE Advanced', fullName: 'Joint Entrance Examination for IITs', category: 'Medical & Engg', status: 'COMING_SOON', votes: 147, accent: '#8B5CF6' },

  // SSC (7)
  { id: 'ssc-cgl', name: 'SSC CGL', fullName: 'Combined Graduate Level', category: 'SSC', status: 'LIVE', votes: 142, accent: '#2563EB' },
  { id: 'ssc-chsl', name: 'SSC CHSL', fullName: 'Combined Higher Secondary Level', category: 'SSC', status: 'COMING_SOON', votes: 98, accent: '#3B82F6' },
  { id: 'ssc-cpo', name: 'SSC CPO', fullName: 'Sub-Inspector in Delhi Police & CAPF', category: 'SSC', status: 'COMING_SOON', votes: 64, accent: '#0EA5E9' },
  { id: 'ssc-mts', name: 'SSC MTS', fullName: 'Multi-Tasking Staff & Havaldar', category: 'SSC', status: 'COMING_SOON', votes: 71, accent: '#0284C7' },
  { id: 'ssc-gd', name: 'SSC GD Constable', fullName: 'General Duty Constable (CAPFs)', category: 'SSC', status: 'COMING_SOON', votes: 89, accent: '#2563EB' },
  { id: 'ssc-je', name: 'SSC JE', fullName: 'Junior Engineer (Civil/Mech/Elec)', category: 'SSC', status: 'COMING_SOON', votes: 53, accent: '#1D4ED8' },
  { id: 'ssc-steno', name: 'SSC Stenographer', fullName: 'Grade C & D Stenographer', category: 'SSC', status: 'COMING_SOON', votes: 37, accent: '#38BDF8' },

  // Banking & Insurance (7)
  { id: 'sbi-po', name: 'SBI PO', fullName: 'State Bank of India Probationary Officer', category: 'Banking', status: 'LIVE', votes: 128, accent: '#0284C7' },
  { id: 'sbi-clerk', name: 'SBI Clerk', fullName: 'Junior Associate (Customer Support)', category: 'Banking', status: 'COMING_SOON', votes: 94, accent: '#0EA5E9' },
  { id: 'ibps-po', name: 'IBPS PO', fullName: 'Probationary Officer / Management Trainee', category: 'Banking', status: 'COMING_SOON', votes: 112, accent: '#2563EB' },
  { id: 'ibps-clerk', name: 'IBPS Clerk', fullName: 'CRP Clerical Cadre', category: 'Banking', status: 'COMING_SOON', votes: 79, accent: '#3B82F6' },
  { id: 'ibps-rrb-po', name: 'IBPS RRB PO', fullName: 'Regional Rural Banks Officer Scale-I', category: 'Banking', status: 'COMING_SOON', votes: 67, accent: '#0284C7' },
  { id: 'rbi-grade-b', name: 'RBI Grade B', fullName: 'Reserve Bank of India Officer Grade B', category: 'Banking', status: 'COMING_SOON', votes: 84, accent: '#1D4ED8' },
  { id: 'lic-aao', name: 'LIC AAO', fullName: 'Assistant Administrative Officer', category: 'Banking', status: 'COMING_SOON', votes: 46, accent: '#0EA5E9' },

  // Railways (4)
  { id: 'rrb-ntpc', name: 'RRB NTPC', fullName: 'Non-Technical Popular Categories', category: 'Railways', status: 'LIVE', votes: 135, accent: '#2563EB' },
  { id: 'rrb-alp', name: 'RRB ALP', fullName: 'Assistant Loco Pilot & Technician', category: 'Railways', status: 'COMING_SOON', votes: 88, accent: '#0284C7' },
  { id: 'rrb-je', name: 'RRB JE', fullName: 'Railway Junior Engineer', category: 'Railways', status: 'COMING_SOON', votes: 61, accent: '#0EA5E9' },
  { id: 'rrb-group-d', name: 'RRB Group D', fullName: 'Level-1 Track Maintainer & Posts', category: 'Railways', status: 'COMING_SOON', votes: 105, accent: '#3B82F6' },

  // Defence & Aviation (5)
  { id: 'upsc-cds', name: 'UPSC CDS', fullName: 'Combined Defence Services', category: 'Defence & Aviation', status: 'COMING_SOON', votes: 91, accent: '#1D4ED8' },
  { id: 'afcat', name: 'AFCAT', fullName: 'Air Force Common Admission Test', category: 'Defence & Aviation', status: 'COMING_SOON', votes: 77, accent: '#0EA5E9' },
  { id: 'upsc-nda', name: 'UPSC NDA', fullName: 'National Defence Academy & NA', category: 'Defence & Aviation', status: 'COMING_SOON', votes: 83, accent: '#2563EB' },
  { id: 'capf-ac', name: 'CAPF AC', fullName: 'Central Armed Police Forces Asst. Commandant', category: 'Defence & Aviation', status: 'COMING_SOON', votes: 52, accent: '#0284C7' },
  { id: 'aai-je-atc', name: 'AAI JE (ATC)', fullName: 'Airports Authority of India Air Traffic Control', category: 'Defence & Aviation', status: 'LIVE', votes: 156, accent: '#0EA5E9' },

  // UPSC & Teaching (2)
  { id: 'upsc-cse', name: 'UPSC CSE Prelims', fullName: 'Civil Services Examination (GS & CSAT)', category: 'UPSC & Teaching', status: 'COMING_SOON', votes: 119, accent: '#1D4ED8' },
  { id: 'ctet', name: 'CTET', fullName: 'Central Teacher Eligibility Test', category: 'UPSC & Teaching', status: 'COMING_SOON', votes: 68, accent: '#3B82F6' }
];

const EXAM_CATEGORIES = ['All', 'Medical & Engg', 'SSC', 'Banking', 'Railways', 'Defence & Aviation', 'UPSC & Teaching'];

// ================================================================
// PRE-LOADED ULTRA-QUALITY BILINGUAL SEED DATA (6 LIVE EXAMS)
// ================================================================
const INITIAL_TESTS = [
  // 1. NEET UG — PYQ Set (Biology + Physics + Chemistry)
  {
    id: 'neet-ug-pyq-1',
    exam_id: 'neet-ug',
    category: 'PYQ',
    title: 'NEET UG — Biology, Physics & Chemistry PYQs',
    subject: 'PCB Mixed',
    topic: 'NCERT High-Yield Concepts',
    year: 2024,
    duration_minutes: 12,
    marks_positive: 4,
    marks_negative: 1,
    questions: [
      {
        id: 'neet-q1',
        pyq_tag: 'NEET UG 2024',
        difficulty: 'Easy',
        question: {
          en: 'Which hormone is primarily responsible for triggering ovulation during the menstrual cycle?',
          hi: 'मासिक धर्म चक्र के दौरान अंडोत्सर्ग (Ovulation) को प्रेरित करने के लिए मुख्य रूप से कौन सा हार्मोन उत्तरदायी है?'
        },
        options: {
          en: ['FSH', 'LH (Luteinizing Hormone)', 'Progesterone', 'Oxytocin'],
          hi: ['FSH', 'LH (ल्यूटिनाइजिंग हार्मोन)', 'प्रोजेस्टेरोन', 'ऑक्सीटोसिन']
        },
        correct_index: 1,
        solution: {
          short_trick: 'NCERT Direct: Day 14 = "LH Surge" -> Graafian follicle ruptures -> Ovulation.',
          detailed: 'Rapid secretion of Luteinizing Hormone (LH) leading to its maximum level during the mid-cycle (around day 14), called the LH surge, induces rupture of the Graafian follicle and release of the ovum.',
          exam_trap: 'FSH follicle growth karata hai, lekin rupture/ovulation ka main trigger LH surge hai. Dono ko swap mat karna.'
        }
      },
      {
        id: 'neet-q2',
        pyq_tag: 'NEET UG 2024',
        difficulty: 'Medium',
        question: {
          en: 'In Mendel’s dihybrid cross between round-yellow (RRYY) and wrinkled-green (rryy) pea seeds, what is the phenotypic ratio in the F2 generation?',
          hi: 'गोल-पीले (RRYY) और झुर्रीदार-हरे (rryy) मटर के बीजों के बीच मेंडल के द्विसंकर क्रॉस में F2 पीढ़ी का फीनोटाइपिक अनुपात क्या होता है?'
        },
        options: {
          en: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '9 : 7'],
          hi: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '9 : 7']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Multiply two monohybrid ratios: (3:1) × (3:1) = 9 : 3 : 3 : 1.',
          detailed: 'By the Law of Independent Assortment, combining two independent 3:1 monohybrid crosses produces 9 Round-Yellow : 3 Round-Green : 3 Wrinkled-Yellow : 1 Wrinkled-Green.',
          exam_trap: 'NCERT Trap: Phenotypic ratio 9:3:3:1 hai; Genotypic ratio 1:2:1:2:4:2:1:2:1 hota hai. Question mein "phenotypic" check karein.'
        }
      },
      {
        id: 'neet-q3',
        pyq_tag: 'NEET UG 2023',
        difficulty: 'Medium',
        question: {
          en: 'What is the hybridization and shape of the XeF4 molecule according to VSEPR theory?',
          hi: 'VSEPR सिद्धांत के अनुसार XeF4 अणु का संकरण (Hybridization) और आकृति क्या है?'
        },
        options: {
          en: ['sp³d, See-saw', 'sp³d², Square Planar', 'sp³d², Octahedral', 'sp³, Tetrahedral'],
          hi: ['sp³d, सी-सॉ', 'sp³d², वर्ग समतलीय (Square Planar)', 'sp³d², अष्टफलकीय', 'sp³, चतुष्फलकीय']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Steric Number = (8 + 4)/2 = 6 (sp³d²). 4 Bond pairs + 2 Lone pairs -> Square Planar!',
          detailed: 'Xenon has 8 valence electrons; 4 form sigma bonds with F atoms, leaving 2 lone pairs. Total 6 electron pairs => octahedral geometry (sp³d²), and with 2 axial lone pairs the molecular shape is Square Planar.',
          exam_trap: 'Geometry (Octahedral) aur Shape (Square Planar) mein difference hai—NEET hamesha Shape puch kar Octahedral trap option mein deta hai.'
        }
      },
      {
        id: 'neet-q4',
        pyq_tag: 'NEET UG 2024',
        difficulty: 'Easy',
        question: {
          en: 'The half-life of a radioactive substance is 20 minutes. How much time will it take for 75% of the sample to decay?',
          hi: 'एक रेडियोधर्मी पदार्थ की अर्ध-आयु (Half-life) 20 मिनट है। नमूने के 75% क्षय होने में कितना समय लगेगा?'
        },
        options: {
          en: ['20 min', '40 min', '60 min', '80 min'],
          hi: ['20 मिनट', '40 मिनट', '60 मिनट', '80 मिनट']
        },
        correct_index: 1,
        solution: {
          short_trick: '75% decay = 25% remaining = (1/4) = (1/2)². So 2 half-lives = 2 × 20 = 40 min.',
          detailed: 'After 1st half-life (20 min), 50% remains. After 2nd half-life (40 min), 25% remains, meaning 75% has decayed.',
          exam_trap: 'Check karein "75% decayed" (25% left -> 2 T½) pucha hai ya "75% remaining" — word reading mein galti hoti hai.'
        }
      },
      {
        id: 'neet-q5',
        pyq_tag: 'NEET UG 2023',
        difficulty: 'Medium',
        question: {
          en: 'Which of the following blood groups is called the "Universal Donor" due to the absence of A and B antigens on RBCs?',
          hi: 'RBCs पर A और B एंटीजन की अनुपस्थिति के कारण निम्नलिखित में से किस रक्त समूह को "सार्वत्रिक दाता" (Universal Donor) कहा जाता है?'
        },
        options: {
          en: ['AB+', 'O-', 'O+', 'A-'],
          hi: ['AB+', 'O-', 'O+', 'A-']
        },
        correct_index: 1,
        solution: {
          short_trick: 'No A, No B, No Rh antigen = O negative (O-). Universal Recipient = AB+.',
          detailed: 'O-negative RBCs lack A, B, and Rh(D) surface antigens, so they do not trigger agglutination antibodies in recipients of any ABO/Rh blood group.',
          exam_trap: 'O+ mein Rh antigen hota hai, isliye strict Universal Donor hamesha O- (O negative) hota hai.'
        }
      }
    ]
  },

  // 2. JEE Main — PYQ Set (Physics + Chemistry + Maths)
  {
    id: 'jee-main-pyq-1',
    exam_id: 'jee-main',
    category: 'PYQ',
    title: 'JEE Main — Physics, Chemistry & Maths PYQs',
    subject: 'PCM Mixed',
    topic: 'Electrostatics, Calculus & Thermo',
    year: 2024,
    duration_minutes: 15,
    marks_positive: 4,
    marks_negative: 1,
    questions: [
      {
        id: 'jee-q1',
        pyq_tag: 'JEE Main 2024 (Jan Shift 1)',
        difficulty: 'Medium',
        question: {
          en: 'Evaluate the definite integral: ∫₀^(π/2) [ sin(x) / (sin(x) + cos(x)) ] dx.',
          hi: 'निश्चित समाकलन का मान ज्ञात कीजिए: ∫₀^(π/2) [ sin(x) / (sin(x) + cos(x)) ] dx।'
        },
        options: {
          en: ['π / 2', 'π / 4', 'π / 8', '1'],
          hi: ['π / 2', 'π / 4', 'π / 8', '1']
        },
        correct_index: 1,
        solution: {
          short_trick: 'King’s Rule Shortcut: For ∫ₐᵇ f(x)/[f(x)+f(a+b-x)] dx, answer is ALWAYS (b - a)/2 = (π/2 - 0)/2 = π/4!',
          detailed: 'Let I = ∫₀^(π/2) sin(x)/(sin(x)+cos(x)) dx. Replacing x by (π/2 - x) gives I = ∫₀^(π/2) cos(x)/(cos(x)+sin(x)) dx. Adding both: 2I = ∫₀^(π/2) 1 dx = π/2 => I = π/4.',
          exam_trap: 'Integral solve karne mat baithna—King’s property (b-a)/2 directly 3 seconds mein exact answer deti hai.'
        }
      },
      {
        id: 'jee-q2',
        pyq_tag: 'JEE Main 2024 (Apr Shift 2)',
        difficulty: 'Easy',
        question: {
          en: 'An electric dipole of moment p is placed in a uniform electric field E. What is the maximum torque experienced by the dipole?',
          hi: 'आघूर्ण p वाले एक विद्युत द्विध्रुव को एकसमान विद्युत क्षेत्र E में रखा गया है। द्विध्रुव पर लगने वाला अधिकतम बल आघूर्ण (Torque) क्या होगा?'
        },
        options: {
          en: ['Zero', 'pE', '2pE', 'pE / 2'],
          hi: ['शून्य', 'pE', '2pE', 'pE / 2']
        },
        correct_index: 1,
        solution: {
          short_trick: 'τ = pE sin(θ). Maximum at θ = 90° -> sin(90°) = 1 -> τ_max = pE.',
          detailed: 'The torque vector on an electric dipole in a uniform field is τ = p × E, with magnitude pE sinθ. It reaches its maximum value pE when the dipole is perpendicular to the field (θ = 90°).',
          exam_trap: 'Potential energy U = -pE cosθ (min at 0°, max at 180°) aur Torque τ = pE sinθ (max at 90°) ke angles confuse mat karein.'
        }
      },
      {
        id: 'jee-q3',
        pyq_tag: 'JEE Main 2023 (Jan Shift 2)',
        difficulty: 'Medium',
        question: {
          en: 'For a spontaneous process at constant temperature and pressure, what must be true about Gibbs Free Energy change (ΔG)?',
          hi: 'स्थिर ताप और दाब पर एक स्वतः प्रवर्तित (Spontaneous) प्रक्रम के लिए गिब्स मुक्त ऊर्जा परिवर्तन (ΔG) के बारे में क्या सत्य होना चाहिए?'
        },
        options: {
          en: ['ΔG > 0', 'ΔG = 0', 'ΔG < 0', 'ΔH > 0 always'],
          hi: ['ΔG > 0', 'ΔG = 0', 'ΔG < 0', 'हमेशा ΔH > 0']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Spontaneous = "Go!" = Negative ΔG (ΔG < 0). Equilibrium = 0. Non-spontaneous = Positive.',
          detailed: 'At constant T and P, ΔG = ΔH - TΔS. A negative value (ΔG < 0) indicates total entropy of the universe increases, making the reaction thermodynamically spontaneous.',
          exam_trap: 'ΔH < 0 (exothermic) akela spontaneity guarantee nahi karta—high temperature par TΔS dominate kar sakta hai.'
        }
      },
      {
        id: 'jee-q4',
        pyq_tag: 'JEE Main 2024 (Jan Shift 2)',
        difficulty: 'Medium',
        question: {
          en: 'Find the limit: lim (x → 0) [ (1 - cos 2x) / x² ].',
          hi: 'सीमा का मान ज्ञात कीजिए: lim (x → 0) [ (1 - cos 2x) / x² ]।'
        },
        options: {
          en: ['0', '1', '2', '4'],
          hi: ['0', '1', '2', '4']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Standard Form: (1 - cos kx) / x² -> k² / 2. Here k = 2 -> 2² / 2 = 2.',
          detailed: 'Using 1 - cos(2x) = 2 sin²(x), the limit becomes lim(x→0) 2 · (sin x / x)² = 2 × 1² = 2. Alternatively apply L’Hôpital’s rule twice: 2sin(2x)/2x -> 4cos(2x)/2 = 2.',
          exam_trap: 'Standard limit (1 - cos x)/x² = 1/2 hota hai; yahan 2x hai isliye k²/2 = 4/2 = 2 hoga, 1 nahi.'
        }
      },
      {
        id: 'jee-q5',
        pyq_tag: 'JEE Main 2023 (Apr Shift 1)',
        difficulty: 'Easy',
        question: {
          en: 'The de Broglie wavelength λ of an electron accelerated through a potential difference V volts is approximately:',
          hi: 'V वोल्ट के विभवांतर से त्वरित एक इलेक्ट्रॉन की डी-ब्रोग्ली तरंगदैर्ध्य λ लगभग कितनी होती है?'
        },
        options: {
          en: ['12.27 / √V Å', '12.27 × √V Å', '1.227 / V Å', '6.626 / √V Å'],
          hi: ['12.27 / √V Å', '12.27 × √V Å', '1.227 / V Å', '6.626 / √V Å']
        },
        correct_index: 0,
        solution: {
          short_trick: 'Golden JEE Constant: λ_electron ≈ 12.27 / √V Å (or 1.227 / √V nm).',
          detailed: 'Since λ = h / √(2meV), substituting h = 6.626×10⁻³⁴, m = 9.1×10⁻³¹, and e = 1.6×10⁻¹⁹ yields λ ≈ 12.27 / √V Angstroms.',
          exam_trap: 'Units dhyan se dekho: Angstrom (Å) mein 12.27/√V hai, nanometer (nm) mein 1.227/√V hota hai.'
        }
      }
    ]
  },

  // 3. SSC CGL — PYQ & Mock
  {
    id: 'ssc-cgl-tier1-pyq-1',
    exam_id: 'ssc-cgl',
    category: 'PYQ',
    title: 'SSC CGL Tier-1 High-Yield PYQ Set',
    subject: 'Mixed',
    topic: 'Maths, Reasoning & English',
    year: 2024,
    duration_minutes: 12,
    marks_positive: 2,
    marks_negative: 0.5,
    questions: [
      {
        id: 'ssc-q1',
        pyq_tag: 'SSC CGL 2024 Tier-1 (Shift 2)',
        difficulty: 'Medium',
        question: {
          en: 'If the price of sugar increases by 25%, by what percentage should a family reduce its consumption so that total expenditure remains unchanged?',
          hi: 'यदि चीनी की कीमत में 25% की वृद्धि होती है, तो परिवार को अपनी खपत में कितने प्रतिशत की कमी करनी चाहिए ताकि कुल खर्च समान रहे?'
        },
        options: {
          en: ['25%', '20%', '16.67%', '15%'],
          hi: ['25%', '20%', '16.67%', '15%']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Ratio Hack: +25% = +1/4 (4 -> 5). Wapas 4 par aane ke liye -1/5 = 20%.',
          detailed: 'Let original price = Rs. 100 and consumption = 100 kg (Expenditure = Rs. 10,000). New price = Rs. 125. To keep expenditure Rs. 10,000, new consumption = 10000 / 125 = 80 kg. Percentage reduction = (20 / 100) × 100 = 20%.',
          exam_trap: 'Students jaldi mein 25% tick kar dete hain. Base hamesha NEW price (5 ya 125) hota hai, old nahi.'
        }
      },
      {
        id: 'ssc-q2',
        pyq_tag: 'SSC CGL 2024 Tier-1 (Shift 1)',
        difficulty: 'Easy',
        question: {
          en: 'If x + 1/x = 5, find the value of x² + 1/x².',
          hi: 'यदि x + 1/x = 5 है, तो x² + 1/x² का मान ज्ञात कीजिए।'
        },
        options: {
          en: ['27', '25', '23', '21'],
          hi: ['27', '25', '23', '21']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Direct Identity: If x + 1/x = k, then x² + 1/x² = k² - 2 = 5² - 2 = 23.',
          detailed: 'Squaring both sides of x + 1/x = 5: (x + 1/x)² = 25 => x² + 1/x² + 2(x)(1/x) = 25 => x² + 1/x² = 25 - 2 = 23.',
          exam_trap: 'Sign confusion: Plus se plus square jaane par (-2) hota hai, (+2) nahi. (+2) tab lagta hai jab x - 1/x diya ho.'
        }
      },
      {
        id: 'ssc-q3',
        pyq_tag: 'SSC CGL 2023 Tier-1 (Shift 3)',
        difficulty: 'Medium',
        question: {
          en: 'A and B can complete a piece of work in 12 days and 18 days respectively. Working together, in how many days will they finish the work?',
          hi: 'A और B किसी कार्य को क्रमशः 12 दिन और 18 दिन में पूरा कर सकते हैं। एक साथ कार्य करते हुए वे इस कार्य को कितने दिनों में पूरा करेंगे?'
        },
        options: {
          en: ['7.2 days', '6.5 days', '7.5 days', '8 days'],
          hi: ['7.2 दिन', '6.5 दिन', '7.5 दिन', '8 दिन']
        },
        correct_index: 0,
        solution: {
          short_trick: 'LCM Method: Total Work = LCM(12, 18) = 36 units. Efficiency A=3, B=2. Total = 36 / (3+2) = 36/5 = 7.2 days.',
          detailed: 'A completes 1/12 of work per day and B completes 1/18 per day. Together in 1 day = 1/12 + 1/18 = (3+2)/36 = 5/36. Hence total days = 36/5 = 7.2 days.',
          exam_trap: 'Direct average (12+18)/2 = 15 galti se mat lagana. Combined time hamesha dono individual times se chhota hota hai.'
        }
      },
      {
        id: 'ssc-q4',
        pyq_tag: 'SSC CGL 2024 Tier-1 (Shift 3)',
        difficulty: 'Easy',
        question: {
          en: 'Find the missing number in the series: 7, 15, 31, 63, ?',
          hi: 'श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 7, 15, 31, 63, ?'
        },
        options: {
          en: ['125', '126', '127', '129'],
          hi: ['125', '126', '127', '129']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Pattern: (×2 + 1) every step -> 63 × 2 + 1 = 127. Ya 2^n - 1 (2^7 - 1 = 127).',
          detailed: '7×2 + 1 = 15; 15×2 + 1 = 31; 31×2 + 1 = 63; 63×2 + 1 = 127. Also notice differences double each time: +8, +16, +32, +64.',
          exam_trap: '63×2 = 126 par ruk kar Option B mark karna common speed mistake hai—(+1) add karna na bhulein.'
        }
      },
      {
        id: 'ssc-q5',
        pyq_tag: 'SSC CGL 2023 Tier-1 (Shift 2)',
        difficulty: 'Medium',
        question: {
          en: 'In a certain code language, "CLOCK" is written as "KCOLC". How will "STEPS" be written in that code?',
          hi: 'एक निश्चित कूट भाषा में, "CLOCK" को "KCOLC" लिखा जाता है। उसी कूट में "STEPS" को कैसे लिखा जाएगा?'
        },
        options: {
          en: ['SPETS', 'PSETS', 'SPTES', 'SETPS'],
          hi: ['SPETS', 'PSETS', 'SPTES', 'SETPS']
        },
        correct_index: 0,
        solution: {
          short_trick: 'Exact Reverse Order: S-T-E-P-S ko ulta padho -> S-P-E-T-S.',
          detailed: 'Each letter of CLOCK (C-L-O-C-K) is reversed from right to left to form K-C-O-L-C. Applying the exact reversal to S-T-E-P-S gives S-P-E-T-S.',
          exam_trap: 'Options A (SPETS) aur C (SPTES) bahut similar dikhte hain—middle 3 letters (P-E-T) dhyan se verify karein.'
        }
      },
      {
        id: 'ssc-q6',
        pyq_tag: 'SSC CGL 2024 Tier-1 (Shift 1)',
        difficulty: 'Hard',
        question: {
          en: 'Choose the most appropriate synonym of the word "EPHEMERAL".',
          hi: 'शब्द "EPHEMERAL" का सबसे उपयुक्त पर्यायवाची (Synonym) चुनिए।'
        },
        options: {
          en: ['Eternal', 'Transitory', 'Rigid', 'Abundant'],
          hi: ['Eternal (शाश्वत)', 'Transitory (क्षणिक)', 'Rigid (कठोर)', 'Abundant (प्रचुर)']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Memory Hook: E-phemeral = "Ek pal ka" (short-lived). Transitory = temporary / brief.',
          detailed: 'Ephemeral means lasting for a very short time. Transitory carries the exact same meaning. Eternal is its antonym.',
          exam_trap: 'SSC frequently puts the exact Antonym ("Eternal") as Option A to trap candidates who misread Synonym vs Antonym.'
        }
      }
    ]
  },
  {
    id: 'ssc-cgl-mock-1',
    exam_id: 'ssc-cgl',
    category: 'Mock',
    title: 'SSC CGL Tier-1 Mini Mock #1',
    subject: 'Maths',
    topic: 'Arithmetic & Algebra',
    year: 2025,
    duration_minutes: 10,
    marks_positive: 2,
    marks_negative: 0.5,
    questions: [
      {
        id: 'ssc-m1',
        pyq_tag: 'SSC CGL Expected 2025',
        difficulty: 'Medium',
        question: {
          en: 'A shopkeeper sells an article at a profit of 20%. If he had bought it at 10% less and sold it for Rs. 18 less, he would have gained 25%. Find the original cost price.',
          hi: 'एक दुकानदार एक वस्तु को 20% के लाभ पर बेचता है। यदि उसने इसे 10% कम में खरीदा होता और ₹18 कम में बेचा होता, तो उसे 25% का लाभ होता। वास्तविक क्रय मूल्य ज्ञात कीजिए।'
        },
        options: {
          en: ['Rs. 200', 'Rs. 240', 'Rs. 180', 'Rs. 250'],
          hi: ['₹200', '₹240', '₹180', '₹250']
        },
        correct_index: 1,
        solution: {
          short_trick: '100-Unit Method: CP1=100, SP1=120. CP2=90, SP2=90×1.25=112.5. Diff = 7.5 units = Rs.18 -> 1 unit = 2.4 -> CP = 240.',
          detailed: 'Assume CP = 100x. Original SP = 120x. New CP = 90x. New SP at 25% profit = 90x × (5/4) = 112.5x. Given 120x - 112.5x = 18 => 7.5x = 18 => x = 2.4. Thus CP = 100 × 2.4 = Rs. 240.',
          exam_trap: 'New profit 25% hamesha NEW CP (90) par calculate hota hai, old CP (100) par nahi.'
        }
      },
      {
        id: 'ssc-m2',
        pyq_tag: 'SSC CGL Expected 2025',
        difficulty: 'Easy',
        question: {
          en: 'Two trains of lengths 140 m and 160 m are running in opposite directions at 50 km/h and 40 km/h. In how many seconds will they cross each other completely?',
          hi: '140 मीटर और 160 मीटर लंबी दो ट्रेनें विपरीत दिशाओं में 50 किमी/घंटा और 40 किमी/घंटा की गति से चल रही हैं। वे एक-दूसरे को पूरी तरह कितने सेकंड में पार करेंगी?'
        },
        options: {
          en: ['10 sec', '12 sec', '15 sec', '18 sec'],
          hi: ['10 सेकंड', '12 सेकंड', '15 सेकंड', '18 सेकंड']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Total Dist = 300m. Rel Speed = 90 km/h = 25 m/s (90 × 5/18). Time = 300 / 25 = 12 sec.',
          detailed: 'In opposite directions, relative speed = 50 + 40 = 90 km/h = 90 × (5/18) = 25 m/s. Total distance to cross = 140 + 160 = 300 m. Time = Distance / Speed = 300 / 25 = 12 seconds.',
          exam_trap: 'km/h ko m/s mein convert karne ke liye 5/18 se multiply karna na bhulein; 18/5 se multiply karne par galat answer aata hai.'
        }
      },
      {
        id: 'ssc-m3',
        pyq_tag: 'SSC CGL Expected 2025',
        difficulty: 'Medium',
        question: {
          en: 'What is the compound interest on Rs. 10,000 for 2 years at 10% per annum, compounded annually?',
          hi: '₹10,000 पर 10% वार्षिक चक्रवृद्धि ब्याज की दर से 2 वर्ष का चक्रवृद्धि ब्याज क्या होगा?'
        },
        options: {
          en: ['Rs. 2,000', 'Rs. 2,100', 'Rs. 2,200', 'Rs. 2,050'],
          hi: ['₹2,000', '₹2,100', '₹2,200', '₹2,050']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Effective CI % for 2 yrs = 10 + 10 + (10×10)/100 = 21%. 21% of 10,000 = Rs. 2,100.',
          detailed: 'Year 1 interest = 10% of 10,000 = 1,000. Year 2 interest = 1,000 + 10% of 1,000 = 1,100. Total CI = 1,000 + 1,100 = Rs. 2,100.',
          exam_trap: 'Simple Interest (20% = 2,000) Option A mein diya hota hai. Question mein Compound Interest pucha hai.'
        }
      }
    ]
  },

  // 4. SBI PO
  {
    id: 'sbi-po-prelims-pyq-1',
    exam_id: 'sbi-po',
    category: 'PYQ',
    title: 'SBI PO Prelims — Quant & Reasoning PYQs',
    subject: 'Quant & Reasoning',
    topic: 'Number Series, Syllogism & DI',
    year: 2024,
    duration_minutes: 10,
    marks_positive: 1,
    marks_negative: 0.25,
    questions: [
      {
        id: 'sbi-q1',
        pyq_tag: 'SBI PO Prelims 2024',
        difficulty: 'Medium',
        question: {
          en: 'Statements: All pens are books. Some books are tables. Conclusions: I. Some pens are tables. II. Some tables are books.',
          hi: 'कथन: सभी पेन किताबें हैं। कुछ किताबें मेज हैं। निष्कर्ष: I. कुछ पेन मेज हैं। II. कुछ मेज किताबें हैं।'
        },
        options: {
          en: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
          hi: ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'न तो I और न ही II अनुसरण करता है']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Pen aur Table ke beech koi direct link nahi (definite false). "Some A are B" always implies "Some B are A" -> Only II.',
          detailed: 'From "All pens are books" and "Some books are tables", no definite relationship exists between pens and tables, so I does not follow. By direct conversion of "Some books are tables", "Some tables are books" definitely follows.',
          exam_trap: 'Possibility aur Definite conclusion mein confuse mat ho. "Some pens are tables" sirf possibility mein sahi hoga, definite mein nahi.'
        }
      },
      {
        id: 'sbi-q2',
        pyq_tag: 'SBI PO Prelims 2024',
        difficulty: 'Easy',
        question: {
          en: 'Find the wrong number in the series: 12, 14, 18, 26, 40, 74',
          hi: 'दी गई श्रृंखला में गलत संख्या ज्ञात कीजिए: 12, 14, 18, 26, 40, 74'
        },
        options: {
          en: ['18', '26', '40', '74'],
          hi: ['18', '26', '40', '74']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Differences: +2, +4, +8, +16, +32. 26 + 16 = 42 hona chahiye (not 40), aur 42 + 32 = 74 matches!',
          detailed: 'Differences between consecutive terms double: 14-12=2, 18-14=4, 26-18=8. Next difference should be 16 => 26 + 16 = 42. Checking next: 42 + 32 = 74. So 40 is the wrong term.',
          exam_trap: '74 ko galat mat samajhna—hamesha agla term verify karke confirm karein ki kaunsa number pattern break kar raha hai.'
        }
      },
      {
        id: 'sbi-q3',
        pyq_tag: 'SBI PO Prelims 2023',
        difficulty: 'Medium',
        question: {
          en: 'Statement: P > Q = R ≥ S < T. Which of the following conclusions is DEFINITELY true?',
          hi: 'कथन: P > Q = R ≥ S < T। निम्नलिखित में से कौन सा निष्कर्ष निश्चित रूप से सत्य है?'
        },
        options: {
          en: ['P > T', 'P > S', 'R < T', 'Q = S'],
          hi: ['P > T', 'P > S', 'R < T', 'Q = S']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Open Gate Rule: P se S tak signs hain (> , = , ≥). Sab same direction mein aur ek strict ">" hai -> P > S is 100% True.',
          detailed: 'Between P and S, the chain is P > Q = R ≥ S. Since P > R and R ≥ S, it strictly follows that P > S. Between P and T, opposite signs (≥ and <) block any definite relation.',
          exam_trap: 'Opposite signs (≥ aur <) aate hi gate band ho jata hai—P > T ya R < T kabhi definite nahi ho sakte.'
        }
      },
      {
        id: 'sbi-q4',
        pyq_tag: 'SBI PO Prelims 2024',
        difficulty: 'Medium',
        question: {
          en: 'A boat travels 36 km downstream in 3 hours and 24 km upstream in 4 hours. Find the speed of the boat in still water.',
          hi: 'एक नाव धारा के अनुकूल 36 किमी 3 घंटे में और धारा के प्रतिकूल 24 किमी 4 घंटे में तय करती है। शांत जल में नाव की चाल ज्ञात कीजिए।'
        },
        options: {
          en: ['8 km/h', '9 km/h', '10 km/h', '7.5 km/h'],
          hi: ['8 किमी/घंटा', '9 किमी/घंटा', '10 किमी/घंटा', '7.5 किमी/घंटा']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Downstream (D) = 36/3 = 12. Upstream (U) = 24/4 = 6. Still Water = (D + U)/2 = (12 + 6)/2 = 9 km/h.',
          detailed: 'Downstream speed (b + s) = 36 / 3 = 12 km/h. Upstream speed (b - s) = 24 / 4 = 6 km/h. Adding both: 2b = 18 => b = 9 km/h.',
          exam_trap: 'Stream speed (D-U)/2 = 3 km/h aur Boat speed (D+U)/2 = 9 km/h ko swap mat karna.'
        }
      },
      {
        id: 'sbi-q5',
        pyq_tag: 'SBI PO Prelims 2023',
        difficulty: 'Hard',
        question: {
          en: 'The ratio of present ages of Rahul and Sneha is 4 : 5. After 6 years, the ratio becomes 5 : 6. What is Rahul’s present age?',
          hi: 'राहुल और स्नेहा की वर्तमान आयु का अनुपात 4 : 5 है। 6 वर्ष बाद यह अनुपात 5 : 6 हो जाता है। राहुल की वर्तमान आयु क्या है?'
        },
        options: {
          en: ['20 years', '24 years', '28 years', '30 years'],
          hi: ['20 वर्ष', '24 वर्ष', '28 वर्ष', '30 वर्ष']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Unit Jump: 4->5 (+1 unit) and 5->6 (+1 unit). Both equal +1 unit = 6 years -> Rahul = 4 × 6 = 24 years.',
          detailed: 'Let present ages be 4x and 5x. After 6 years: (4x + 6)/(5x + 6) = 5/6 => 24x + 36 = 25x + 30 => x = 6. Rahul’s present age = 4 × 6 = 24 years.',
          exam_trap: 'Question mein PRESENT age puchi hai (24), 6 saal baad ki age (30) tick mat kar dena.'
        }
      }
    ]
  },

  // 5. RRB NTPC
  {
    id: 'rrb-ntpc-cbt1-pyq-1',
    exam_id: 'rrb-ntpc',
    category: 'PYQ',
    title: 'RRB NTPC CBT-1 — Science & Maths PYQs',
    subject: 'Science & Maths',
    topic: 'Physics, Biology & Arithmetic',
    year: 2024,
    duration_minutes: 10,
    marks_positive: 1,
    marks_negative: 0.33,
    questions: [
      {
        id: 'rrb-q1',
        pyq_tag: 'RRB NTPC CBT-1',
        difficulty: 'Easy',
        question: {
          en: 'What is the SI unit of electric resistance?',
          hi: 'विद्युत प्रतिरोध (Electric Resistance) का SI मात्रक क्या है?'
        },
        options: {
          en: ['Ampere', 'Volt', 'Ohm', 'Watt'],
          hi: ['एम्पियर', 'वोल्ट', 'ओम (Ohm)', 'वाट']
        },
        correct_index: 2,
        solution: {
          short_trick: 'V = IR -> R = V/I -> Ohm (Ω). Yaad rakho: Resistance rokta hai, "Om" shanti!',
          detailed: 'According to Ohm’s law, R = V/I. The SI unit of electrical resistance is the Ohm (Ω), equal to 1 Volt per Ampere.',
          exam_trap: 'Resistance (Ohm) aur Resistivity (Ohm-meter) ke units mein Railways bahut confuse karta hai.'
        }
      },
      {
        id: 'rrb-q2',
        pyq_tag: 'RRB NTPC CBT-1',
        difficulty: 'Easy',
        question: {
          en: 'Which organelle is known as the "Powerhouse of the Cell"?',
          hi: 'किस कोशिकांग को "कोशिका का ऊर्जा गृह" (Powerhouse of the Cell) कहा जाता है?'
        },
        options: {
          en: ['Ribosome', 'Lysosome', 'Mitochondria', 'Golgi Apparatus'],
          hi: ['राइबोसोम', 'लाइसोसोम', 'माइटोकॉन्ड्रिया', 'गॉल्जी काय']
        },
        correct_index: 2,
        solution: {
          short_trick: 'M = Mitochondria = Mighty Power (ATP generator). Ribosome = Protein, Lysosome = Suicidal Bag.',
          detailed: 'Mitochondria generate most of the cell’s chemical energy in the form of ATP (Adenosine Triphosphate) through cellular respiration.',
          exam_trap: 'Lysosome (Suicidal bag) aur Ribosome (Protein factory) ke nicknames mix mat karna.'
        }
      },
      {
        id: 'rrb-q3',
        pyq_tag: 'RRB NTPC CBT-1',
        difficulty: 'Medium',
        question: {
          en: 'If the HCF of two numbers is 12 and their LCM is 180, and one number is 36, find the other number.',
          hi: 'यदि दो संख्याओं का HCF 12 है और उनका LCM 180 है, तथा एक संख्या 36 है, तो दूसरी संख्या ज्ञात कीजिए।'
        },
        options: {
          en: ['48', '60', '72', '54'],
          hi: ['48', '60', '72', '54']
        },
        correct_index: 1,
        solution: {
          short_trick: 'First × Second = HCF × LCM -> Second = (12 × 180) / 36 = 180 / 3 = 60.',
          detailed: 'Using the property Product of two numbers = HCF × LCM: 36 × N = 12 × 180 => N = 2160 / 36 = 60.',
          exam_trap: 'Ye formula SIRF 2 numbers ke liye valid hai, 3 numbers ke liye directly apply nahi hota.'
        }
      },
      {
        id: 'rrb-q4',
        pyq_tag: 'RRB NTPC CBT-1',
        difficulty: 'Medium',
        question: {
          en: 'Which law of Newton explains why passengers jerk forward when a moving bus stops suddenly?',
          hi: 'न्यूटन का कौन सा नियम बताता है कि चलती बस के अचानक रुकने पर यात्री आगे की ओर क्यों झुक जाते हैं?'
        },
        options: {
          en: ['First Law (Law of Inertia)', 'Second Law', 'Third Law', 'Law of Gravitation'],
          hi: ['प्रथम नियम (जड़त्व का नियम)', 'द्वितीय नियम', 'तृतीय नियम', 'गुरुत्वाकर्षण का नियम']
        },
        correct_index: 0,
        solution: {
          short_trick: 'Bus ruk gayi par body motion mein rehna chahti hai = Inertia of Motion = Newton’s 1st Law.',
          detailed: 'By Newton’s First Law of Motion (Law of Inertia), the lower part of the body stops with the bus while the upper body tends to stay in motion, causing a forward jerk.',
          exam_trap: 'Third Law (Action-Reaction) rocket propulsion ya gun recoil mein lagta hai, bus jerk mein nahi.'
        }
      },
      {
        id: 'rrb-q5',
        pyq_tag: 'RRB NTPC CBT-1',
        difficulty: 'Medium',
        question: {
          en: 'The average of 5 consecutive odd numbers is 27. What is the largest of these numbers?',
          hi: '5 क्रमागत विषम संख्याओं का औसत 27 है। इनमें से सबसे बड़ी संख्या क्या है?'
        },
        options: {
          en: ['29', '31', '33', '35'],
          hi: ['29', '31', '33', '35']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Average = Middle Number (3rd) = 27. Largest (5th) = 27 + 2 + 2 = 31.',
          detailed: 'For 5 consecutive odd numbers, the middle (3rd) number equals the average = 27. The 5 numbers are 23, 25, 27, 29, 31. Largest = 31.',
          exam_trap: 'Consecutive odd/even mein gap 2 ka hota hai, 1 ka nahi—27 + 2 = 29 tick karna common trap hai.'
        }
      }
    ]
  },

  // 6. AAI JE (ATC)
  {
    id: 'aai-je-atc-pyq-1',
    exam_id: 'aai-je-atc',
    category: 'PYQ',
    title: 'AAI JE (ATC) — Physics & Maths Core PYQs',
    subject: 'Physics & Maths',
    topic: 'Matrices, Kinematics & Electrostatics',
    year: 2023,
    duration_minutes: 10,
    marks_positive: 1,
    marks_negative: 0,
    questions: [
      {
        id: 'atc-q1',
        pyq_tag: 'AAI JE ATC 2023 (Shift 1)',
        difficulty: 'Medium',
        question: {
          en: 'If A is a 3×3 matrix with determinant |A| = 4, what is the value of |2A|?',
          hi: 'यदि A एक 3×3 आव्यूह (Matrix) है जिसका सारणिक |A| = 4 है, तो |2A| का मान क्या होगा?'
        },
        options: {
          en: ['8', '16', '32', '64'],
          hi: ['8', '16', '32', '64']
        },
        correct_index: 2,
        solution: {
          short_trick: 'Formula: |kA| = k^n · |A| (where n = order). Here 2³ × 4 = 8 × 4 = 32.',
          detailed: 'When a matrix of order n×n is multiplied by scalar k, every row gets multiplied by k, so the determinant scales by k^n. For n=3, k=2: |2A| = 2³ × |A| = 8 × 4 = 32.',
          exam_trap: 'Students jaldi mein 2 × 4 = 8 mark kar dete hain. Hamesha order "n" ko power mein lagayein!'
        }
      },
      {
        id: 'atc-q2',
        pyq_tag: 'AAI JE ATC 2023 (Shift 2)',
        difficulty: 'Easy',
        question: {
          en: 'A ball is thrown vertically upwards with a velocity of 20 m/s. Taking g = 10 m/s², what is the maximum height reached?',
          hi: 'एक गेंद को 20 m/s के वेग से ऊर्ध्वाधर ऊपर की ओर फेंका जाता है। g = 10 m/s² मानते हुए, प्राप्त अधिकतम ऊँचाई क्या होगी?'
        },
        options: {
          en: ['10 m', '20 m', '40 m', '15 m'],
          hi: ['10 मीटर', '20 मीटर', '40 मीटर', '15 मीटर']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Direct Formula: H_max = u² / (2g) = (20 × 20) / (2 × 10) = 400 / 20 = 20 m.',
          detailed: 'At maximum height final velocity v = 0. Using v² = u² - 2gH => 0 = 20² - 2(10)H => 20H = 400 => H = 20 m.',
          exam_trap: 'Denominator mein "2g" hota hai, sirf "g" nahi (u²/g = 40 m classic trap option hai).'
        }
      },
      {
        id: 'atc-q3',
        pyq_tag: 'AAI JE ATC 2023 (Shift 1)',
        difficulty: 'Medium',
        question: {
          en: 'Two point charges are separated by distance r. If the distance between them is doubled (2r), the electrostatic force between them becomes:',
          hi: 'दो बिंदु आवेश r दूरी पर स्थित हैं। यदि उनके बीच की दूरी दोगुनी (2r) कर दी जाए, तो उनके बीच का स्थिरवैद्युत बल हो जाएगा:'
        },
        options: {
          en: ['Half (F/2)', 'One-fourth (F/4)', 'Double (2F)', 'Four times (4F)'],
          hi: ['आधा (F/2)', 'एक-चौथाई (F/4)', 'दोगुना (2F)', 'चार गुना (4F)']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Coulomb Inverse Square: F ∝ 1/r². r doubled -> (2)² = 4 times kam -> F/4.',
          detailed: 'By Coulomb’s Law, F = k·q₁q₂ / r². Replacing r with 2r gives F_new = k·q₁q₂ / (2r)² = F / 4.',
          exam_trap: 'Electric Potential (V ∝ 1/r) aur Force/Field (F, E ∝ 1/r²) ko mix mat karna.'
        }
      },
      {
        id: 'atc-q4',
        pyq_tag: 'AAI JE ATC 2022',
        difficulty: 'Medium',
        question: {
          en: 'For any square matrix A of order n, what is the determinant of its adjoint, |adj(A)|?',
          hi: 'कोटि n के किसी भी वर्ग आव्यूह A के लिए, उसके सहखंडज (adjoint) का सारणिक |adj(A)| क्या होता है?'
        },
        options: {
          en: ['|A|^n', '|A|^(n-1)', '|A|^(n+1)', 'n|A|'],
          hi: ['|A|^n', '|A|^(n-1)', '|A|^(n+1)', 'n|A|']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Golden ATC Identity: |adj(A)| = |A|^(n-1). (For 3×3 matrix, |adj(A)| = |A|²).',
          detailed: 'Since A · adj(A) = |A| · I_n, taking determinant on both sides gives |A| · |adj(A)| = |A|^n => |adj(A)| = |A|^(n-1).',
          exam_trap: '|adj(adj A)| = |A|^((n-1)²) hota hai—dono identities ko exam se pehle crisp revise karein.'
        }
      },
      {
        id: 'atc-q5',
        pyq_tag: 'AAI JE ATC 2023 (Shift 2)',
        difficulty: 'Easy',
        question: {
          en: 'What is the electric field inside a hollow uniformly charged spherical conducting shell?',
          hi: 'एक खोखले एकसमान आवेशित गोलीय चालक कोश (spherical shell) के भीतर विद्युत क्षेत्र कितना होता है?'
        },
        options: {
          en: ['Maximum at center', 'Zero everywhere inside', 'Proportional to r', 'Inversely proportional to r²'],
          hi: ['केंद्र पर अधिकतम', 'भीतर हर जगह शून्य', 'r के समानुपाती', 'r² के व्युत्क्रमानुपाती']
        },
        correct_index: 1,
        solution: {
          short_trick: 'Gauss Law: Enclosed charge q_in = 0 inside hollow shell -> Electric Field E = 0 everywhere inside.',
          detailed: 'By Gauss’s Law, ∮E·dA = q_enclosed / ε₀. Since all charge resides on the outer surface of a conductor, q_enclosed = 0 inside, hence E = 0 everywhere inside (while potential V is constant and non-zero).',
          exam_trap: 'E inside = 0 hota hai, lekin Potential V inside ZERO NAHI hota—V surface ke equal constant rehta hai!'
        }
      }
    ]
  }
];

const INITIAL_NOTES = [
  {
    id: 'note-neet-physiology-genetics',
    exam_id: 'neet-ug',
    subject: 'Biology',
    chapter: 'Human Physiology & Genetics — NCERT Rapid Traps',
    estimated_read_mins: 5,
    sections: [
      {
        heading: '1. Endocrine & Reproductive Triggers (NCERT)',
        core_concept: 'NEET frequently tests exact hormonal surges and target organs from NCERT Class 11 & 12.',
        formulas: [
          'Ovulation = LH Surge (Day 14)  |  Corpus Luteum secretes Progesterone',
          'Oxytocin = Milk Ejection (Posterior Pituitary)  |  Prolactin = Milk Synthesis (Anterior Pituitary)',
          'Emergency Hormone = Adrenaline (Adrenal Medulla)'
        ],
        short_trick: 'P for Prolactin = Produce milk. O for Oxytocin = Out (Eject milk). Never swap!',
        exam_trap: 'Posterior pituitary hormones (ADH & Oxytocin) are SYNTHESIZED in the Hypothalamus, only stored/released by posterior pituitary.'
      },
      {
        heading: '2. Mendelian Ratios & Genetic Disorders',
        core_concept: 'Differentiate Incomplete Dominance, Co-dominance, and Sex-linked recessive inheritance instantly.',
        formulas: [
          'Incomplete Dominance (Snapdragon): Phenotypic = Genotypic = 1 : 2 : 1',
          'ABO Blood Group: Co-dominance (IA, IB) + Multiple Allelism (3 alleles)',
          'Haemophilia & Colour Blindness: X-linked Recessive'
        ],
        short_trick: 'Sickle Cell Anaemia = Point mutation (GAG -> GUG, Glutamic acid replaced by Valine at 6th position of β-globin).',
        exam_trap: 'Down Syndrome is Trisomy 21 (47 chromosomes, autosome), whereas Klinefelter (47, XXY) and Turner (45, XO) are sex-chromosome disorders.'
      }
    ]
  },
  {
    id: 'note-jee-electrostatics-calculus',
    exam_id: 'jee-main',
    subject: 'Physics & Maths',
    chapter: 'Electrostatics & Calculus — High-Yield Formulas',
    estimated_read_mins: 5,
    sections: [
      {
        heading: '1. Electrostatics Core Field & Potential',
        core_concept: 'Memorize axial vs equatorial dipole formulas and Gaussian shell behavior for 10-second JEE Main hits.',
        formulas: [
          'Dipole Axial Field: E = 2kp / r³   |   Equatorial Field: E = kp / r³',
          'Dipole Torque: τ = p × E   |   Potential Energy: U = -p · E',
          'Hollow Conducting Shell: E_in = 0, V_in = kQ / R (Constant)'
        ],
        short_trick: 'Axial field is ALWAYS 2× Equatorial field (direction along p for axial, opposite to p for equatorial).',
        exam_trap: 'Equatorial plane par Electric Potential V = 0 hota hai, lekin Electric Field E = kp/r³ (NON-ZERO) hota hai!'
      },
      {
        heading: '2. Definite Integrals & Limits Shortcuts',
        core_concept: 'Use King’s Rule and standard expansion limits to skip multi-page integration in JEE Main.',
        formulas: [
          'King’s Rule: ∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b - x) dx',
          'lim(x→0) (1 - cos kx) / x² = k² / 2',
          'Walli’s Formula for ∫₀^(π/2) sinⁿx dx speeds up even/odd powers'
        ],
        short_trick: 'Whenever numerator + shifted numerator = denominator, answer is directly (b - a)/2.',
        exam_trap: 'Check continuity at endpoints before applying L’Hôpital’s rule—it ONLY applies to 0/0 or ∞/∞ indeterminate forms.'
      }
    ]
  },
  {
    id: 'note-ssc-percentage',
    exam_id: 'ssc-cgl',
    subject: 'Maths',
    chapter: 'Percentage Mastery — Rapid Revision',
    estimated_read_mins: 5,
    sections: [
      {
        heading: '1. Fraction to Percentage Ratios',
        core_concept: 'Converting percentages to standard fractions turns slow decimal multiplication into 5-second mental ratios.',
        formulas: [
          '1/6 = 16.67%  |  1/7 = 14.28%  |  1/8 = 12.5%',
          '1/9 = 11.11%  |  1/11 = 9.09%  |  1/12 = 8.33%',
          '3/8 = 37.5%   |  5/8 = 62.5%   |  4/7 = 57.14%'
        ],
        short_trick: 'AB Rule (Constant Product): Agar Price +x/y badhe, toh Consumption hamesha -x/(x+y) kam hoga.',
        exam_trap: 'Never confuse 1/9 (11.11%) with 1/11 (9.09%). Trick: 9 ke saath 11, aur 11 ke saath 9.'
      },
      {
        heading: '2. Successive Percentage Change',
        core_concept: 'Used for compound interest, successive discounts, area changes of rectangles/circles, and population growth.',
        formulas: [
          'Net % Change (2 steps) = A + B + (A × B) / 100',
          'Equal +x% and -x% change always gives Loss = (x² / 100)%'
        ],
        short_trick: '3 ya zyada steps ke liye formula mat lagao—seedha Ratio multiplication (Initial : Final) use karo.',
        exam_trap: 'Never plug 3 changes into A + B + AB/100 in a single step; always pair two first or use fractions.'
      }
    ]
  },
  {
    id: 'note-sbi-syllogism',
    exam_id: 'sbi-po',
    subject: 'Reasoning',
    chapter: 'Syllogism & Inequalities — Speed Rules',
    estimated_read_mins: 4,
    sections: [
      {
        heading: '1. Syllogism — Only a Few & Either-Or',
        core_concept: 'In Banking Prelims, "Only a few A are B" means BOTH "Some A are B" AND "Some A are NOT B".',
        formulas: [
          'Either-Or 3 Conditions: Same elements + Both individually false + Complementary pair',
          'Complementary Pairs: (Some + No) OR (Some + Some Not)'
        ],
        short_trick: '"All A are B" aur "No A is B" kabhi Either-Or nahi banate—hamesha "Neither Nor" hota hai.',
        exam_trap: '"Only A are B" ka matlab "All B are A" hota hai, aur B ka kisi aur se koi relation nahi ho sakta.'
      },
      {
        heading: '2. Coded Inequalities — Priority Order',
        core_concept: 'Treat >, ≥, = as open gates moving in one direction. Opposite symbols instantly break any definite conclusion.',
        formulas: [
          'Priority 1 (Boss): > or <',
          'Priority 2: ≥ or ≤   |   Priority 3: ='
        ],
        short_trick: 'Agar chain mein ek bhi Boss (> ya <) hai aur direction same hai, toh answer hamesha Boss sign hoga.',
        exam_trap: 'Between two elements with opposite signs, Either-Or requires ALL 3 relations (<, >, =) covered.'
      }
    ]
  },
  {
    id: 'note-rrb-physics',
    exam_id: 'rrb-ntpc',
    subject: 'Science',
    chapter: 'Physics Units & Laws — High-Yield Sheet',
    estimated_read_mins: 4,
    sections: [
      {
        heading: '1. Most Repeated SI Units',
        core_concept: 'RRB NTPC CBT-1 reliably asks 2–3 direct SI unit and measuring instrument questions every shift.',
        formulas: [
          'Force: Newton (N)  |  Work/Energy: Joule (J)  |  Power: Watt (W)',
          'Pressure: Pascal (Pa)  |  Frequency: Hertz (Hz)  |  Resistance: Ohm (Ω)',
          'Electric Charge: Coulomb (C)  |  Lens Power: Dioptre (D)'
        ],
        short_trick: 'Power of Lens (D) = 1 / f(in meters). Convex (+) aur Concave (-).',
        exam_trap: 'Light Year aur Parsec DISTANCE ke units hain, TIME ke nahi!'
      },
      {
        heading: '2. Newton’s Three Laws of Motion',
        core_concept: 'Connect real-life railway/daily scenarios to the exact law in under 5 seconds.',
        formulas: [
          '1st Law: Inertia (Bus brake jerk, carpet beating)',
          '2nd Law: F = ma (Cricket fielder pulling hands back to reduce impulse)',
          '3rd Law: Action = -Reaction (Rocket launch, boat moving back)'
        ],
        short_trick: '1st Law defines Force; 2nd Law measures Force (F = ma); 3rd Law gives Nature of Force (pairs).',
        exam_trap: 'Action aur Reaction hamesha DO ALAG bodies par lagte hain, isliye ek-dusre ko cancel nahi karte.'
      }
    ]
  },
  {
    id: 'note-atc-matrices',
    exam_id: 'aai-je-atc',
    subject: 'Maths',
    chapter: 'Matrices & Determinants Formulas',
    estimated_read_mins: 5,
    sections: [
      {
        heading: '1. Determinant & Adjoint Power Rules',
        core_concept: 'For any n×n square matrix A, determinant identities solve AAI JE ATC questions in 5 seconds without expanding.',
        formulas: [
          '|kA| = k^n · |A|',
          '|adj(A)| = |A|^(n-1)',
          '|adj(adj(A))| = |A|^((n-1)²)',
          '|A⁻¹| = 1 / |A|   |   |Aᵀ| = |A|'
        ],
        short_trick: 'Singular Matrix => |A| = 0 (Inverse does NOT exist). Orthogonal Matrix => A·Aᵀ = I => |A| = ±1.',
        exam_trap: 'Diagonal / Triangular matrix ka determinant seedha main diagonal elements ka product hota hai—expand karke time waste na karein.'
      },
      {
        heading: '2. Special Matrix Properties',
        core_concept: 'Quickly classify Symmetric, Skew-Symmetric, Idempotent, and Involutory matrices.',
        formulas: [
          'Symmetric: Aᵀ = A   |   Skew-Symmetric: Aᵀ = -A',
          'Idempotent: A² = A  |   Involutory: A² = I'
        ],
        short_trick: 'Odd order (3×3, 5×5) Skew-Symmetric matrix ka determinant HAMESHA ZERO (0) hota hai!',
        exam_trap: 'Even order (2×2) Skew-Symmetric matrix ka determinant zero nahi hota—wo perfect square hota hai.'
      }
    ]
  }
];

const INITIAL_DEMO_ATTEMPTS = [
  {
    id: 'demo_att_5',
    testId: 'ssc-cgl-tier1-pyq-1',
    examId: 'ssc-cgl',
    testTitle: 'SSC CGL Tier-1 High-Yield PYQ Set',
    date: '2026-12-11T18:30:00Z',
    score: 10,
    maxScore: 12,
    correct: 5,
    wrong: 1,
    skipped: 0,
    accuracy: 83,
    avgTimeSec: 36,
    percentile: 91.4,
    answers: { 'ssc-q1': 1, 'ssc-q2': 2, 'ssc-q3': 0, 'ssc-q4': 2, 'ssc-q5': 0, 'ssc-q6': 0 }
  },
  {
    id: 'demo_att_4',
    testId: 'jee-main-pyq-1',
    examId: 'jee-main',
    testTitle: 'JEE Main — Physics, Chemistry & Maths PYQs',
    date: '2026-12-10T16:00:00Z',
    score: 15,
    maxScore: 20,
    correct: 4,
    wrong: 1,
    skipped: 0,
    accuracy: 80,
    avgTimeSec: 41,
    percentile: 88.2,
    answers: { 'jee-q1': 1, 'jee-q2': 1, 'jee-q3': 2, 'jee-q4': 1, 'jee-q5': 0 }
  },
  {
    id: 'demo_att_3',
    testId: 'sbi-po-prelims-pyq-1',
    examId: 'sbi-po',
    testTitle: 'SBI PO Prelims — Quant & Reasoning PYQs',
    date: '2026-12-09T14:20:00Z',
    score: 3.25,
    maxScore: 5,
    correct: 3,
    wrong: 1,
    skipped: 1,
    accuracy: 75,
    avgTimeSec: 44,
    percentile: 81.5,
    answers: { 'sbi-q1': 1, 'sbi-q2': 2, 'sbi-q3': 1, 'sbi-q4': 0 }
  },
  {
    id: 'demo_att_2',
    testId: 'ssc-cgl-mock-1',
    examId: 'ssc-cgl',
    testTitle: 'SSC CGL Tier-1 Mini Mock #1',
    date: '2026-12-08T11:15:00Z',
    score: 4.1,
    maxScore: 6,
    correct: 2,
    wrong: 1,
    skipped: 0,
    accuracy: 67,
    avgTimeSec: 48,
    percentile: 78.6,
    answers: { 'ssc-m1': 1, 'ssc-m2': 1, 'ssc-m3': 0 }
  },
  {
    id: 'demo_att_1',
    testId: 'rrb-ntpc-cbt1-pyq-1',
    examId: 'rrb-ntpc',
    testTitle: 'RRB NTPC CBT-1 — Science & Maths PYQs',
    date: '2026-12-07T09:40:00Z',
    score: 3.1,
    maxScore: 5,
    correct: 3,
    wrong: 1,
    skipped: 1,
    accuracy: 62,
    avgTimeSec: 50,
    percentile: 74.1,
    answers: { 'rrb-q1': 2, 'rrb-q2': 2, 'rrb-q3': 1, 'rrb-q4': 2 }
  }
];

const INITIAL_DEMO_MISTAKES = [
  {
    key: 'ssc-cgl-tier1-pyq-1__ssc-q6',
    testId: 'ssc-cgl-tier1-pyq-1',
    examId: 'ssc-cgl',
    subject: 'English',
    question: INITIAL_TESTS[2].questions[5],
    savedAt: Date.now() - 86400000
  },
  {
    key: 'aai-je-atc-pyq-1__atc-q1',
    testId: 'aai-je-atc-pyq-1',
    examId: 'aai-je-atc',
    subject: 'Maths',
    question: INITIAL_TESTS[6].questions[0],
    savedAt: Date.now() - 43200000
  }
];

const WEEKLY_PEERS = [
  { id: 'p1', name: 'Aarav S.', exam: 'JEE Main', xp: 2480, accuracy: 91, initial: 'A' },
  { id: 'p2', name: 'Priya M.', exam: 'NEET UG', xp: 2150, accuracy: 89, initial: 'P' },
  { id: 'p3', name: 'Rohit K.', exam: 'SSC CGL', xp: 1820, accuracy: 86, initial: 'R' },
  { id: 'p4', name: 'Sneha V.', exam: 'SBI PO', xp: 1490, accuracy: 84, initial: 'S' },
  { id: 'p5', name: 'Kabir R.', exam: 'AAI JE (ATC)', xp: 1120, accuracy: 80, initial: 'K' },
  { id: 'p6', name: 'Ananya D.', exam: 'RRB NTPC', xp: 890, accuracy: 78, initial: 'A' },
  { id: 'p7', name: 'Vikram P.', exam: 'SSC CGL', xp: 640, accuracy: 73, initial: 'V' }
];

// ================================================================
// JSON SCHEMAS, SAMPLES & AI PROMPT FOR ADMIN STUDIO
// ================================================================
const SAMPLE_TEST_JSON = {
  id: "ssc-cgl-percentage-pyq-1",
  exam_id: "ssc-cgl",
  category: "PYQ",
  title: "Percentage — High-Yield PYQs",
  subject: "Maths",
  topic: "Percentage",
  year: 2024,
  duration_minutes: 15,
  marks_positive: 2,
  marks_negative: 0.5,
  questions: [
    {
      id: "q1",
      pyq_tag: "SSC CGL 2024 Tier-1 (Shift 2)",
      difficulty: "Medium",
      question: {
        en: "If the price of sugar increases by 25%, by what % should consumption drop so expenditure stays unchanged?",
        hi: "यदि चीनी की कीमत में 25% की वृद्धि होती है, तो खर्च समान रखने के लिए खपत कितने % कम करनी चाहिए?"
      },
      options: {
        en: ["25%", "20%", "16.67%", "15%"],
        hi: ["25%", "20%", "16.67%", "15%"]
      },
      correct_index: 1,
      solution: {
        short_trick: "Ratio Hack: +25% = +1/4 (4 -> 5). Wapas 4 par aane ke liye -1/5 = 20%.",
        detailed: "Let Price = Rs.100, Qty = 100 (Total = Rs.10,000). New Price = Rs.125. New Qty = 10000/125 = 80. Reduction = 20%.",
        exam_trap: "Students jaldi mein 25% tick kar dete hain. Base hamesha NEW price (5 ya 125) hota hai, old nahi."
      }
    }
  ]
};

const SAMPLE_NOTE_JSON = {
  id: "note-ssc-ratio-proportion",
  exam_id: "ssc-cgl",
  subject: "Maths",
  chapter: "Ratio & Proportion — Rapid Revision",
  estimated_read_mins: 4,
  sections: [
    {
      heading: "1. Mean, Third & Fourth Proportional",
      core_concept: "Direct one-line proportional formulas frequently tested in SSC Tier-1.",
      formulas: [
        "Mean Proportional of a & b = √(ab)",
        "Third Proportional of a & b = b² / a",
        "Fourth Proportional of a, b, c = (b × c) / a"
      ],
      short_trick: "Third Proportional mein second number ko square karke first se divide karo (b²/a).",
      exam_trap: "Never swap a and b in Third Proportional—order of numbers in the question strictly matters."
    }
  ]
};

const AI_TEST_PROMPT = `Generate a valid JSON object for RANKOS (Govt Exams, NEET & JEE) following this EXACT schema. Return ONLY raw valid JSON (no markdown fences):
{
  "id": "unique-slug-id",
  "exam_id": "ssc-cgl | neet-ug | jee-main | sbi-po | rrb-ntpc | aai-je-atc",
  "category": "PYQ",
  "title": "Topic — High-Yield PYQs",
  "subject": "Maths",
  "topic": "Topic Name",
  "year": 2024,
  "duration_minutes": 15,
  "marks_positive": 2,
  "marks_negative": 0.5,
  "questions": [
    {
      "id": "q1",
      "pyq_tag": "Exam 2024",
      "difficulty": "Easy | Medium | Hard",
      "question": { "en": "English question text", "hi": "Hindi question text" },
      "options": { "en": ["A", "B", "C", "D"], "hi": ["A", "B", "C", "D"] },
      "correct_index": 0,
      "solution": {
        "short_trick": "10-second Hinglish/English trick",
        "detailed": "Step-by-step explanation",
        "exam_trap": "Common mistake students make"
      }
    }
  ]
}
Create 5 authentic bilingual questions for [EXAM NAME] on [TOPIC].`;

const AI_NOTE_PROMPT = `Generate a valid JSON object for RANKOS Short Notes following this EXACT schema. Return ONLY raw valid JSON:
{
  "id": "note-unique-slug",
  "exam_id": "ssc-cgl | neet-ug | jee-main",
  "subject": "Maths",
  "chapter": "Chapter Title — Rapid Revision",
  "estimated_read_mins": 5,
  "sections": [
    {
      "heading": "1. Section Title",
      "core_concept": "Crisp 1-2 line concept",
      "formulas": ["Formula 1", "Formula 2"],
      "short_trick": "10-second exam shortcut",
      "exam_trap": "Common exam trap to avoid"
    }
  ]
}
Create a high-yield revision chapter for [EXAM NAME] on [CHAPTER].`;

// ================================================================
// STRICT REAL-TIME JSON VALIDATORS
// ================================================================
function validateSingleTestObject(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { valid: false, error: 'Each test item must be a JSON object.', data: null };
  }
  for (const field of ['id', 'exam_id', 'category', 'title', 'subject', 'topic']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) {
      return { valid: false, error: `Missing or invalid "${field}".`, data: null };
    }
  }
  if (!validExamIds.includes(obj.exam_id)) {
    return { valid: false, error: `Unknown exam_id "${obj.exam_id}". Use a valid slug (e.g., ssc-cgl, neet-ug, jee-main, aai-je-atc).`, data: null };
  }
  if (!['PYQ', 'Mock'].includes(obj.category)) {
    return { valid: false, error: `"category" must be "PYQ" or "Mock".`, data: null };
  }
  if (obj.pyq_type !== undefined && obj.pyq_type !== null && !['full', 'subject_wise'].includes(obj.pyq_type)) {
    return { valid: false, error: `"pyq_type" must be "full" or "subject_wise" when provided.`, data: null };
  }
  if (obj.mock_type !== undefined && obj.mock_type !== null && !['full', 'chapter', 'sectional'].includes(obj.mock_type)) {
    return { valid: false, error: `"mock_type" must be "full", "chapter", or "sectional" when provided.`, data: null };
  }
  if (typeof obj.year !== 'number' || obj.year < 2000 || obj.year > 2035) {
    return { valid: false, error: `"year" must be a valid number.`, data: null };
  }
  if (typeof obj.duration_minutes !== 'number' || obj.duration_minutes <= 0) {
    return { valid: false, error: `"duration_minutes" must be positive.`, data: null };
  }
  const normalized = { ...obj };
  const defaultScheme = EXAM_MARKING_SCHEMES[normalized.exam_id] || { positive: 1, negative: 0 };
  if (normalized.marks_positive === undefined || normalized.marks_positive === null) normalized.marks_positive = defaultScheme.positive;
  if (normalized.marks_negative === undefined || normalized.marks_negative === null) normalized.marks_negative = defaultScheme.negative;
  if (typeof normalized.marks_positive !== 'number' || normalized.marks_positive <= 0) {
    return { valid: false, error: `"marks_positive" must be positive.`, data: null };
  }
  if (typeof normalized.marks_negative !== 'number' || normalized.marks_negative < 0) {
    return { valid: false, error: `"marks_negative" must be >= 0.`, data: null };
  }
  if (!Array.isArray(normalized.questions) || normalized.questions.length === 0) {
    return { valid: false, error: `"questions" must be a non-empty array.`, data: null };
  }
  for (let i = 0; i < normalized.questions.length; i++) {
    const q = normalized.questions[i];
    const label = `Question ${i + 1}`;
    if (!q || typeof q !== 'object') return { valid: false, error: `${label}: must be an object.`, data: null };
    if (!q.id || typeof q.id !== 'string') return { valid: false, error: `${label}: missing string "id".`, data: null };
    if (!q.question || typeof q.question.en !== 'string' || !q.question.en.trim()) return { valid: false, error: `${label}: missing "question.en".`, data: null };
    if (typeof q.question.hi !== 'string' || !q.question.hi.trim()) return { valid: false, error: `${label}: missing "question.hi".`, data: null };
    if (!q.options || !Array.isArray(q.options.en) || q.options.en.length !== 4) return { valid: false, error: `${label}: options.en must have 4 items.`, data: null };
    if (!Array.isArray(q.options.hi) || q.options.hi.length !== 4) return { valid: false, error: `${label}: options.hi must have 4 items.`, data: null };
    if (typeof q.correct_index !== 'number' || q.correct_index < 0 || q.correct_index > 3) return { valid: false, error: `${label}: correct_index must be 0-3.`, data: null };
    if (
      !q.solution ||
      !isValidBilingualSolutionField(q.solution.short_trick) ||
      !isValidBilingualSolutionField(q.solution.detailed) ||
      !isValidBilingualSolutionField(q.solution.exam_trap)
    ) {
      return { valid: false, error: `${label}: solution must include short_trick, detailed, and exam_trap (string or {en, hi}).`, data: null };
    }
  }
  return { valid: true, error: null, data: normalized };
}

function expandChapterBundleToTests(bundleObj, validExamIds) {
  const examId = String(bundleObj.exam_id || '').trim();
  const subject = String(bundleObj.subject || '').trim();
  const chapterName = String(bundleObj.chapter || bundleObj.topic || bundleObj.title || '').trim();
  if (!examId || !validExamIds.includes(examId)) {
    return { valid: false, error: `Unknown exam_id "${examId}" in chapter bundle.`, data: null };
  }
  if (!subject) return { valid: false, error: 'Missing "subject" in chapter bundle.', data: null };
  if (!chapterName) return { valid: false, error: 'Missing "chapter" (or "topic") in chapter bundle.', data: null };

  // Resolve canonical chapter_slug against registry if available
  const reg = EXAM_CHAPTER_REGISTRY[examId];
  let resolvedSlug = String(bundleObj.chapter_slug || '').trim().toLowerCase();
  let resolvedChapterName = chapterName;
  if (reg) {
    const subjObj = reg.subjects.find((s) => normalizeChapterKey(s.name) === normalizeChapterKey(subject));
    if (subjObj) {
      const matchedCh = subjObj.chapters.find((c) => matchItemToChapter({ chapter_slug: resolvedSlug, chapter: chapterName, topic: chapterName, subject }, c, subjObj.name));
      if (matchedCh) {
        resolvedSlug = matchedCh.slug;
        resolvedChapterName = matchedCh.name;
      }
    }
  }
  if (!resolvedSlug) {
    resolvedSlug = chapterName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const category = ['PYQ', 'Mock'].includes(bundleObj.category) ? bundleObj.category : 'Mock';
  const mockType = ['full', 'chapter', 'sectional'].includes(bundleObj.mock_type) ? bundleObj.mock_type : 'chapter';
  const year = typeof bundleObj.year === 'number' ? bundleObj.year : new Date().getFullYear();
  const defaultScheme = EXAM_MARKING_SCHEMES[examId] || { positive: 1, negative: 0 };
  const marksPositive = typeof bundleObj.marks_positive === 'number' ? bundleObj.marks_positive : defaultScheme.positive;
  const marksNegative = typeof bundleObj.marks_negative === 'number' ? bundleObj.marks_negative : defaultScheme.negative;
  const defaultDuration = typeof bundleObj.duration_minutes === 'number' && bundleObj.duration_minutes > 0
    ? bundleObj.duration_minutes
    : (['Physics', 'Maths'].includes(subject) ? 18 : 15);
  const subjSlug = subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  let rawSets = [];
  if (Array.isArray(bundleObj.sets) && bundleObj.sets.length > 0) {
    rawSets = bundleObj.sets.map((s, idx) => ({
      setNum: typeof s?.set_number === 'number' ? s.set_number : idx + 1,
      level: s?.level || CHAPTER_SET_LADDER[idx]?.level || `Set ${idx + 1}`,
      title: s?.title || `${resolvedChapterName} — Set ${typeof s?.set_number === 'number' ? s.set_number : idx + 1} (${s?.level || CHAPTER_SET_LADDER[idx]?.level || 'Practice'})`,
      id: s?.id || `${examId}-${subjSlug}-${resolvedSlug}-set-${typeof s?.set_number === 'number' ? s.set_number : idx + 1}`,
      duration_minutes: typeof s?.duration_minutes === 'number' && s.duration_minutes > 0 ? s.duration_minutes : defaultDuration,
      questions: s?.questions
    }));
  } else if (Array.isArray(bundleObj.questions) && bundleObj.questions.length > 0) {
    // Auto-split flat questions array (e.g. 100 Qs -> 5 sets x 20 Qs)
    const perSet = typeof bundleObj.questions_per_set === 'number' && bundleObj.questions_per_set > 0 ? bundleObj.questions_per_set : 20;
    const numSets = Math.ceil(bundleObj.questions.length / perSet);
    for (let i = 0; i < numSets; i++) {
      const slice = bundleObj.questions.slice(i * perSet, (i + 1) * perSet);
      const lvl = CHAPTER_SET_LADDER[i]?.level || `Set ${i + 1}`;
      rawSets.push({
        setNum: i + 1,
        level: lvl,
        title: `${resolvedChapterName} — Set ${i + 1} (${lvl})`,
        id: `${examId}-${subjSlug}-${resolvedSlug}-set-${i + 1}`,
        duration_minutes: defaultDuration,
        questions: slice
      });
    }
  } else {
    return { valid: false, error: 'Chapter bundle must contain a non-empty "sets" array (or "questions" array to auto-split).', data: null };
  }

  const expanded = [];
  const seenIds = new Set();
  for (let i = 0; i < rawSets.length; i++) {
    const s = rawSets[i];
    const candidate = {
      id: s.id,
      exam_id: examId,
      category,
      mock_type: mockType,
      title: s.title,
      subject,
      topic: resolvedChapterName,
      chapter: resolvedChapterName,
      chapter_slug: resolvedSlug,
      set_number: s.setNum,
      set_level: s.level,
      year,
      duration_minutes: s.duration_minutes,
      marks_positive: marksPositive,
      marks_negative: marksNegative,
      questions: s.questions
    };
    const check = validateSingleTestObject(candidate, validExamIds);
    if (!check.valid) {
      return { valid: false, error: `Set ${s.setNum} -> ${check.error}`, data: null };
    }
    if (seenIds.has(check.data.id)) {
      return { valid: false, error: `Duplicate set id "${check.data.id}" in Set ${s.setNum}.`, data: null };
    }
    seenIds.add(check.data.id);
    expanded.push(check.data);
  }
  return {
    valid: true,
    error: null,
    data: expanded,
    bundleMeta: {
      isChapterBundle: true,
      chapter: resolvedChapterName,
      chapterSlug: resolvedSlug,
      subject,
      examId,
      setCount: expanded.length
    }
  };
}

function validateTestJson(rawStr, validExamIds) {
  if (!rawStr || !rawStr.trim()) return { valid: false, error: 'Paste or upload a JSON file to validate.', data: null };
  let obj;
  try {
    obj = JSON.parse(rawStr);
  } catch (e) {
    return { valid: false, error: `JSON Syntax Error: ${e.message}`, data: null };
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) return { valid: false, error: 'Bulk array cannot be empty.', data: null };
    const validated = [];
    const seenIds = new Set();
    for (let idx = 0; idx < obj.length; idx++) {
      const item = obj[idx];
      // Even allow an array of chapter_5sets bundles!
      if (item && typeof item === 'object' && !Array.isArray(item) && (item.bundle_type === 'chapter_5sets' || Array.isArray(item.sets))) {
        const expRes = expandChapterBundleToTests(item, validExamIds);
        if (!expRes.valid) return { valid: false, error: `Bundle #${idx + 1} -> ${expRes.error}`, data: null };
        for (const t of expRes.data) {
          if (seenIds.has(t.id)) return { valid: false, error: `Duplicate test id "${t.id}".`, data: null };
          seenIds.add(t.id);
          validated.push(t);
        }
        continue;
      }
      const res = validateSingleTestObject(item, validExamIds);
      if (!res.valid) return { valid: false, error: `Test #${idx + 1} (${item?.id || 'unnamed'}) -> ${res.error}`, data: null };
      if (seenIds.has(res.data.id)) {
        return { valid: false, error: `Duplicate test id "${res.data.id}" found at item #${idx + 1}.`, data: null };
      }
      seenIds.add(res.data.id);
      validated.push(res.data);
    }
    return { valid: true, error: null, data: validated };
  }
  // Single-JSON 5-Set Chapter Bundle Object!
  if (obj && typeof obj === 'object' && (obj.bundle_type === 'chapter_5sets' || Array.isArray(obj.sets) || obj.auto_split_sets)) {
    return expandChapterBundleToTests(obj, validExamIds);
  }
  return validateSingleTestObject(obj, validExamIds);
}

function validateSingleNoteObject(obj, validExamIds) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { valid: false, error: 'Each note must be a JSON object.', data: null };
  for (const field of ['id', 'exam_id', 'subject', 'chapter']) {
    if (typeof obj[field] !== 'string' || !obj[field].trim()) return { valid: false, error: `Missing or invalid "${field}".`, data: null };
  }
  if (!validExamIds.includes(obj.exam_id)) return { valid: false, error: `Unknown exam_id "${obj.exam_id}".`, data: null };
  if (typeof obj.estimated_read_mins !== 'number' || obj.estimated_read_mins <= 0) return { valid: false, error: `"estimated_read_mins" must be positive.`, data: null };
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) return { valid: false, error: `"sections" must be a non-empty array.`, data: null };
  for (let i = 0; i < obj.sections.length; i++) {
    const s = obj.sections[i];
    const label = `Section ${i + 1}`;
    if (!s.heading || typeof s.heading !== 'string') return { valid: false, error: `${label}: missing "heading".`, data: null };
    if (!s.core_concept || typeof s.core_concept !== 'string') return { valid: false, error: `${label}: missing "core_concept".`, data: null };
    if (!Array.isArray(s.formulas)) return { valid: false, error: `${label}: "formulas" must be an array.`, data: null };
    if (typeof s.short_trick !== 'string') return { valid: false, error: `${label}: missing "short_trick".`, data: null };
    if (typeof s.exam_trap !== 'string') return { valid: false, error: `${label}: missing "exam_trap".`, data: null };
  }
  return { valid: true, error: null, data: obj };
}

function validateNoteJson(rawStr, validExamIds) {
  if (!rawStr || !rawStr.trim()) return { valid: false, error: 'Paste or upload a Notes JSON file to validate.', data: null };
  let obj;
  try {
    obj = JSON.parse(rawStr);
  } catch (e) {
    return { valid: false, error: `JSON Syntax Error: ${e.message}`, data: null };
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) return { valid: false, error: 'Bulk notes array cannot be empty.', data: null };
    const validated = [];
    const seenIds = new Set();
    for (let i = 0; i < obj.length; i++) {
      const res = validateSingleNoteObject(obj[i], validExamIds);
      if (!res.valid) return { valid: false, error: `Note #${i + 1} (${obj[i]?.id || 'unnamed'}) -> ${res.error}`, data: null };
      if (seenIds.has(res.data.id)) return { valid: false, error: `Duplicate note id "${res.data.id}".`, data: null };
      seenIds.add(res.data.id);
      validated.push(res.data);
    }
    return { valid: true, error: null, data: validated };
  }
  return validateSingleNoteObject(obj, validExamIds);
}

// ================================================================
// DEFAULT APP STATE
// ================================================================
function getLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeNextStreak(prevStreak = 0, lastActiveDate = null) {
  const today = getLocalDateKey();
  if (lastActiveDate === today) {
    return { streakDays: Math.max(1, prevStreak), lastActiveDate: today };
  }
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);
  if (lastActiveDate === yesterday) {
    return { streakDays: Math.max(1, prevStreak) + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

function getFreshDailyGoals() {
  return [
    { id: 'g1', title: 'Solve 1 PYQ Set', subtitle: 'Build speed & pattern recall', done: false },
    { id: 'g2', title: 'Review 1 Short Note', subtitle: 'Lock in formulas & traps', done: false },
    { id: 'g3', title: 'Clear 2 Mistakes', subtitle: 'Master 2 items in Mistake Vault', done: false }
  ];
}

function createFreshUserProgress() {
  return {
    targetExamId: null,
    hasSelectedExam: false,
    attempts: [],
    mistakes: [],
    masteredMistakeKeys: [],
    mistakesClearedToday: 0,
    mistakesClearedDate: null,
    bookmarkedNotes: [],
    examDates: {},
    dailyGoals: getFreshDailyGoals(),
    dailyGoalsDate: getLocalDateKey(),
    streakDays: 0,
    lastActiveDate: null,
    xp: 0,
    weeklyXp: 0,
    weekKey: getISOWeekKey(),
    focusSessionsCompleted: 0,
    bestBlitzXp: 0,
    avatarId: 'sky_fox',
    equippedBadgeId: null,
    baseSolvedOffset: 0
  };
}

function createDefaultState() {
  return {
    theme: 'dark',
    uiLang: 'en',
    liteMode: false,
    user: null,
    exams: INITIAL_EXAMS,
    tests: INITIAL_TESTS,
    notes: INITIAL_NOTES,
    gkCapsules: INITIAL_GK_CAPSULES,
    userVotes: {},
    ...createFreshUserProgress()
  };
}

// ================================================================
// CUSTOM SVG EMBLEM, GOOGLE ICON, ACCURACY RING & CONFETTI BURST
// ================================================================
function RankosEmblem({ size = 44, uid = 'main', isDark = false }) {
  const gLeft = `rkLeft_${uid}`;
  const gRight = `rkRight_${uid}`;
  const gPrism = `rkPrism_${uid}`;
  const gShadow = `rkDrop_${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gLeft} x1="8" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? "#F5D993" : "#4936D1"} />
          <stop offset="55%" stopColor={isDark ? "#CFA14E" : "#6352F5"} />
          <stop offset="100%" stopColor={isDark ? "#8D6322" : "#3B28B5"} />
        </linearGradient>
        <linearGradient id={gRight} x1="16" y1="8" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? "#FFF2CC" : "#B2A5FF"} />
          <stop offset="55%" stopColor={isDark ? "#E2BC6D" : "#7C6CFF"} />
          <stop offset="100%" stopColor={isDark ? "#A97D33" : "#5542EC"} />
        </linearGradient>
        <linearGradient id={gPrism} x1="22" y1="10" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="65%" stopColor={isDark ? "#FEF3C7" : "#EDE9FE"} stopOpacity="0.92" />
          <stop offset="100%" stopColor={isDark ? "#E6C77E" : "#C4B5FD"} stopOpacity="0.78" />
        </linearGradient>
        <filter id={gShadow} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={isDark ? "#DFB96E" : "#5542EC"} floodOpacity="0.34" />
        </filter>
      </defs>
      <g filter={`url(#${gShadow})`}>
        <path d="M32 6C21 15 11 26 9 36C18 33 25 36 32 58C29 41 31 25 32 6Z" fill={`url(#${gLeft})`} />
        <path d="M32 6C43 15 53 26 55 36C46 33 39 36 32 58C35 41 33 25 32 6Z" fill={`url(#${gRight})`} />
        <path d="M32 11L44 27.5L32 42L20 27.5L32 11Z" fill={`url(#${gPrism})`} />
        <path d="M32 18L37.5 27.5L32 35L26.5 27.5L32 18Z" fill={`url(#${gLeft})`} fillOpacity="0.90" />
      </g>
    </svg>
  );
}

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const RK_SPRINGS = {
  tap: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

function AccuracyRing({ value = 0, size = 76, isDark = false, onDark = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (clamped / 100) * circ;
  const strokeColor =
    clamped >= 75
      ? (isDark || onDark ? '#22C58B' : '#0D8A61')
      : clamped >= 50
        ? '#6352F5'
        : clamped > 0
          ? (isDark || onDark ? '#F45572' : '#D12C4E')
          : (isDark || onDark ? 'rgba(245,240,230,0.2)' : 'rgba(20,18,38,0.16)');
  const trackColor = onDark
    ? 'rgba(255,255,255,0.14)'
    : isDark
      ? 'rgba(245,240,230,0.10)'
      : 'rgba(20,18,38,0.08)';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono-num text-base font-bold leading-none ${onDark ? 'text-white' : 'text-[var(--rk-ink)]'}`}>
          {clamped}%
        </span>
      </div>
    </div>
  );
}

const RANK_JOURNEY_TIERS = [
  { level: 1, name: 'Starter', short: 'Starter', xp: 0 },
  { level: 2, name: 'Contender', short: 'Contender', xp: 300 },
  { level: 3, name: 'Strategist', short: 'Strategist', xp: 800 },
  { level: 4, name: 'Topper', short: 'Topper', xp: 1500 },
  { level: 5, name: 'AIR League', short: 'AIR', xp: 3000 }
];

function computeRankConduitProgress(xp = 0, rankTier) {
  const tier = rankTier || getRankTier(xp);
  const curIdx = Math.max(0, Math.min(RANK_JOURNEY_TIERS.length - 1, (tier.level || 1) - 1));
  const nextTier = RANK_JOURNEY_TIERS[curIdx + 1] || null;
  const xpRemaining = nextTier ? Math.max(0, nextTier.xp - xp) : 0;
  const tierProgress = Math.min(100, Math.max(0, tier.progress || 0));
  const overallProgress = nextTier
    ? ((curIdx + tierProgress / 100) / (RANK_JOURNEY_TIERS.length - 1)) * 100
    : 100;
  return { tier, curIdx, nextTier, xpRemaining, tierProgress, overallProgress };
}

// THE PRODUCT SPINE: One Rising Line answering "Kitna upar gaya main?"
// Appears on Home (hero), Dock (dock), Scorecard (scorecard), and Profile (profile).
function RankConduit({
  xp = 0,
  rankTier,
  variant = 'hero',
  isDark = false,
  fromPct = null,
  toPct = null,
  earnedXp = 0,
  onDark = false
}) {
  const reduced = useReducedMotion();
  const { tier, curIdx, nextTier, xpRemaining, overallProgress } = computeRankConduitProgress(xp, rankTier);

  // Rising polyline waypoints across 5 tiers (bottom-left -> top-right)
  const nodes = [
    { x: 16, y: 38 },
    { x: 108, y: 31 },
    { x: 200, y: 24 },
    { x: 292, y: 17 },
    { x: 384, y: 10 }
  ];

  const getPointAtPct = (pct) => {
    const p = Math.max(0, Math.min(100, pct)) / 100;
    const segFloat = p * (nodes.length - 1);
    const segIdx = Math.min(nodes.length - 2, Math.floor(segFloat));
    const localT = segFloat - segIdx;
    const a = nodes[segIdx];
    const b = nodes[segIdx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT
    };
  };

  if (variant === 'dock') {
    const scaleVal = Math.max(0.08, Math.min(1, overallProgress / 100));
    return (
      <div className="w-full px-6 pt-0 pointer-events-none" aria-hidden="true">
        <div className="relative h-[3px] w-full rounded-full overflow-hidden bg-[var(--rk-border)]">
          <motion.div
            className="h-full w-full origin-left rounded-full"
            style={{ backgroundColor: 'var(--rk-gold)' }}
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: scaleVal }}
            transition={RK_SPRINGS.reward}
          />
        </div>
      </div>
    );
  }

  const targetPct = variant === 'scorecard' && typeof toPct === 'number' ? toPct : overallProgress;
  const startPct = variant === 'scorecard' && typeof fromPct === 'number' ? fromPct : Math.max(0, targetPct - 12);
  const fullPath = `M ${nodes.map((n) => `${n.x} ${n.y}`).join(' L ')}`;
  const activePt = getPointAtPct(targetPct);
  const trackStroke = onDark
    ? 'rgba(255,255,255,0.16)'
    : isDark
      ? 'rgba(245,240,230,0.13)'
      : 'rgba(20,18,38,0.12)';
  const goldStroke = isDark || onDark ? '#DFB96E' : '#B8862D';

  const compact = variant === 'hero' || variant === 'scorecard';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: goldStroke }}
          />
          <span className={`rk-caption font-semibold truncate ${onDark ? 'text-white/90' : 'text-[var(--rk-ink)]'}`}>
            {variant === 'scorecard'
              ? (earnedXp > 0 ? `+${earnedXp} XP climbed` : 'Rank Journey')
              : nextTier
                ? `Lv ${tier.level} ${tier.name} · ${xpRemaining.toLocaleString()} XP to ${nextTier.name}`
                : `Lv 5 ${tier.name} · Peak Tier`}
          </span>
        </div>
        <span
          className="font-mono-num rk-caption font-bold shrink-0"
          style={{ color: goldStroke }}
        >
          {variant === 'scorecard' ? `${Math.round(targetPct)}%` : `${xp.toLocaleString()} XP`}
        </span>
      </div>

      {/* Rising SVG Conduit Line */}
      <div className="relative">
        <svg
          viewBox="0 0 400 48"
          className={compact ? 'w-full h-11 overflow-visible' : 'w-full h-14 overflow-visible'}
          role="img"
          aria-label={`Rank Journey progress ${Math.round(targetPct)} percent`}
        >
          {/* Baseline rising track */}
          <path
            d={fullPath}
            fill="none"
            stroke={trackStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Achieved gold rising conduit */}
          <motion.path
            d={fullPath}
            fill="none"
            stroke={goldStroke}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? { pathLength: targetPct / 100 } : { pathLength: startPct / 100 }}
            animate={{ pathLength: Math.max(0.02, targetPct / 100) }}
            transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 5 Tier Waypoint Nodes */}
          {RANK_JOURNEY_TIERS.map((t, idx) => {
            const pt = nodes[idx];
            const nodePct = (idx / (RANK_JOURNEY_TIERS.length - 1)) * 100;
            const reached = variant === 'scorecard' ? targetPct >= nodePct - 0.5 : idx <= curIdx;
            const isCurrent = variant !== 'scorecard' && idx === curIdx;
            return (
              <g key={t.level}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isCurrent ? 5.5 : 3.5}
                  fill={reached ? goldStroke : (onDark ? '#151329' : 'var(--rk-surface-1)')}
                  stroke={reached ? goldStroke : trackStroke}
                  strokeWidth={isCurrent ? 2.5 : 1.8}
                />
              </g>
            );
          })}

          {/* Leading Active Position Marker */}
          <motion.g
            initial={reduced ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={RK_SPRINGS.reward}
            style={{ transformOrigin: `${activePt.x}px ${activePt.y}px` }}
          >
            <circle cx={activePt.x} cy={activePt.y} r="7.5" fill={goldStroke} fillOpacity="0.22" />
            <circle cx={activePt.x} cy={activePt.y} r="4" fill={goldStroke} />
          </motion.g>
        </svg>

        {/* Tier Labels */}
        <div className="grid grid-cols-5 mt-0.5">
          {RANK_JOURNEY_TIERS.map((t, idx) => {
            const isCurrent = variant !== 'scorecard' && idx === curIdx;
            const passed = variant !== 'scorecard' && idx < curIdx;
            return (
              <div
                key={t.level}
                className={`flex flex-col ${idx === 0 ? 'items-start' : idx === 4 ? 'items-end' : 'items-center'}`}
              >
                <span
                  className={`text-[11px] font-semibold leading-tight ${
                    isCurrent
                      ? 'font-bold'
                      : passed
                        ? (onDark ? 'text-white/80' : 'text-[var(--rk-ink-2)]')
                        : (onDark ? 'text-white/45' : 'text-[var(--rk-muted)]')
                  }`}
                  style={isCurrent ? { color: goldStroke } : undefined}
                >
                  {t.short}
                </span>
                {variant === 'profile' && (
                  <span className={`font-mono-num text-[10px] ${onDark ? 'text-white/45' : 'text-[var(--rk-muted)]'}`}>
                    {t.xp >= 1000 ? `${t.xp / 1000}k` : t.xp}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RankJourneyRoadmap({ xp = 0, rankTier, isDark = false }) {
  return <RankConduit xp={xp} rankTier={rankTier} variant="hero" isDark={isDark} />;
}

function WeeklyActivityStrip({ attempts = [], streakDays = 0, isDark = false }) {
  const days = useMemo(() => {
    const out = [];
    const today = new Date();
    const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = getLocalDateKey(d);
      const dayAttempts = attempts.filter((a) => a.date && getLocalDateKey(new Date(a.date)) === key);
      const solved = dayAttempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
      out.push({
        key,
        label: dayLetters[d.getDay()],
        isToday: i === 0,
        active: dayAttempts.length > 0,
        count: dayAttempts.length,
        solved
      });
    }
    return out;
  }, [attempts]);

  const activeDays = days.filter((d) => d.active).length;
  const weekSolved = days.reduce((acc, d) => acc + d.solved, 0);

  return (
    <div className="rk-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[12px] rk-pill-gold flex items-center justify-center shrink-0">
            <Flame size={16} />
          </div>
          <div className="min-w-0">
            <p className="rk-body font-bold truncate">Last 7 days</p>
            <p className="rk-caption text-[var(--rk-muted)] truncate">
              <span className="font-mono-num font-bold text-[var(--rk-ink)]">{streakDays}d</span> streak · <span className="font-mono-num font-bold text-[var(--rk-ink)]">{weekSolved}</span> Qs solved
            </p>
          </div>
        </div>
        <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2.5 py-1 rounded-[12px] shrink-0">
          {activeDays}/7d
        </span>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => (
          <div
            key={d.key}
            title={`${d.key}: ${d.count} test(s), ${d.solved} Qs`}
            className={`rounded-[12px] py-2 flex flex-col items-center justify-center gap-1.5 border ${
              d.active
                ? 'rk-pill-gold'
                : d.isToday
                  ? 'border-dashed border-[var(--rk-action-border)] bg-[var(--rk-surface-2)] text-[var(--rk-ink)]'
                  : 'border-[var(--rk-border)] bg-[var(--rk-surface-2)] text-[var(--rk-muted)]'
            }`}
          >
            <span className="text-[11px] font-bold">{d.label}</span>
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: d.active
                  ? (isDark ? '#DFB96E' : '#B8862D')
                  : 'var(--rk-border-strong)'
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickSearchModal({ open, onClose, exams, tests, notes, targetExam, isDark, onJumpExam, onJumpChapter, onStartTest, onJumpTool }) {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const tools = [
      { id: 'tool-blitz', kind: 'Tool', title: '60-Sec Speed Blitz', sub: 'Rapid-fire combo XP arcade', action: () => onJumpTool('blitz') },
      { id: 'tool-focus', kind: 'Tool', title: 'Focus Timer (Pomodoro)', sub: '25m / 50m study blocks (+25 XP)', action: () => onJumpTool('focus') },
      { id: 'tool-lb', kind: 'Tool', title: 'Weekly Rankers Leaderboard', sub: 'Compare weekly & all-time XP', action: () => onJumpTool('leaderboard') },
      { id: 'tool-vault', kind: 'Tool', title: 'Mistake Vault & Flashcards', sub: 'Review saved errors & 3D cards', action: () => onJumpTool('revise') }
    ];
    if (!term) {
      const liveExams = exams.filter((e) => e.status === 'LIVE').slice(0, 4).map((ex) => ({
        id: `ex-${ex.id}`, kind: 'Exam', title: ex.name, sub: ex.fullName, action: () => onJumpExam(ex.id)
      }));
      return [...tools, ...liveExams];
    }
    const matched = [];
    tools.forEach((t) => {
      if (t.title.toLowerCase().includes(term) || t.sub.toLowerCase().includes(term)) matched.push(t);
    });
    exams.forEach((ex) => {
      if (ex.name.toLowerCase().includes(term) || ex.fullName.toLowerCase().includes(term) || ex.category.toLowerCase().includes(term)) {
        matched.push({ id: `ex-${ex.id}`, kind: ex.status === 'LIVE' ? 'Exam' : 'Vote', title: ex.name, sub: ex.fullName, action: () => onJumpExam(ex.id) });
      }
    });
    const reg = EXAM_CHAPTER_REGISTRY[targetExam?.id] || EXAM_CHAPTER_REGISTRY['aai-je-atc'];
    if (reg) {
      reg.subjects.forEach((s) => {
        s.chapters.forEach((ch) => {
          if (ch.name.toLowerCase().includes(term) || ch.focus.toLowerCase().includes(term) || s.name.toLowerCase().includes(term)) {
            matched.push({
              id: `ch-${s.name}-${ch.slug}`,
              kind: `${s.name} Ch`,
              title: ch.name,
              sub: `${ch.priority} Priority • ${ch.pyqs}`,
              action: () => onJumpChapter(targetExam?.id || 'aai-je-atc', s.name, ch.slug)
            });
          }
        });
      });
    }
    tests.forEach((t) => {
      if (String(t.title || '').toLowerCase().includes(term) || String(t.topic || '').toLowerCase().includes(term)) {
        matched.push({
          id: `tst-${t.id}`,
          kind: t.category || 'Test',
          title: t.title,
          sub: `${getTestQuestionCount(t)} Qs • ${t.duration_minutes}m`,
          action: () => onStartTest(t, 'practice')
        });
      }
    });
    notes.forEach((n) => {
      if (String(n.chapter || '').toLowerCase().includes(term) || String(n.subject || '').toLowerCase().includes(term)) {
        matched.push({
          id: `nt-${n.id}`,
          kind: 'Note',
          title: n.chapter,
          sub: `${n.subject} • ${n.estimated_read_mins}m read`,
          action: () => onJumpTool('note', { examId: n.exam_id, noteId: n.id })
        });
      }
    });
    return matched.slice(0, 14);
  }, [q, exams, tests, notes, targetExam, onJumpExam, onJumpChapter, onStartTest, onJumpTool]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20" onClick={onClose}>
      <div className="modal-pop frosted-modal w-full max-w-lg overflow-hidden flex flex-col max-h-[75vh]" onClick={(e) => e.stopPropagation()}>
        <div className="p-3.5 border-b border-black/5 dark:border-white/10 flex items-center gap-2.5">
          <Search size={17} className={isDark ? 'text-amber-300 shrink-0' : 'text-violet-600 shrink-0'} />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to exams, chapters, PYQs, notes, Blitz..."
            className="flex-1 bg-transparent text-sm font-semibold outline-none placeholder:opacity-50"
          />
          <button type="button" onClick={onClose} aria-label="Close Search" className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center shrink-0">
            <X size={14} />
          </button>
        </div>
        <div className="overflow-y-auto p-2.5 space-y-1">
          {results.length === 0 ? (
            <p className="text-center text-xs font-semibold opacity-60 py-8">No matching exams, chapters, or tools found.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  item.action();
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-violet-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold truncate">{item.title}</p>
                  <p className="text-[11px] opacity-65 truncate">{item.sub}</p>
                </div>
                <span className="pill-ice text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0">{item.kind}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function ConfettiBurst({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: `${(i * 3.7) % 100}%`,
    delay: `${(i % 7) * 0.08}s`,
    color: ['#38BDF8', '#2563EB', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'][i % 6]
  }));
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{ left: p.left, animationDelay: p.delay, backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}

// ================================================================
// MAIN APPLICATION
// ================================================================
const NAV_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'exams', label: 'Exams', icon: BookOpen },
  { id: 'revise', label: 'Revise', icon: Layers },
  { id: 'insights', label: 'Insights', icon: BarChart3 }
];

export default function App() {
  const [appState, setAppState] = useState(() => {
    const saved = dbService.loadLocal();
    if (saved && typeof saved === 'object') {
      const todayKey = getLocalDateKey();
      const goalsFresh = saved.dailyGoalsDate === todayKey && Array.isArray(saved.dailyGoals) && saved.dailyGoals.length > 0
        ? saved.dailyGoals
        : getFreshDailyGoals();
      return { ...createDefaultState(), ...saved, dailyGoals: goalsFresh, dailyGoalsDate: todayKey };
    }
    return createDefaultState();
  });

  // Firebase Auth & Cloud Firestore Live Status
  const [authChecking, setAuthChecking] = useState(APP_CONFIG.FIREBASE_ENABLED && Boolean(firebaseAuth));
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [sandboxAuthFallback, setSandboxAuthFallback] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('checking'); // 'checking' | 'live' | 'fallback'
  const [cloudLeaderboard, setCloudLeaderboard] = useState([]);
  const [profileReadyUid, setProfileReadyUid] = useState(null);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [legalModal, setLegalModal] = useState(null); // null | 'privacy' | 'terms'
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalledPwa, setIsInstalledPwa] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  });
  const [showIosInstallModal, setShowIosInstallModal] = useState(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(false);
  const isIosDevice = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  }, []);
  const [unfinishedTest, setUnfinishedTest] = useState(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_TEST_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.testId && (!parsed.endTimeMs || parsed.endTimeMs > Date.now())) return parsed;
      return null;
    } catch { return null; }
  });

  // Navigation & Drawer State
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'exams' | 'revise' | 'insights'
  const [reviseSegment, setReviseSegment] = useState('mistakes'); // 'mistakes' | 'flashcards' | 'saved'
  const [specialView, setSpecialView] = useState(null); // null | 'blitz' | 'leaderboard' | 'focus'
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickLaunchOpen, setQuickLaunchOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [examInnerTab, setExamInnerTab] = useState('mock');
  const [examInitialFolder, setExamInitialFolder] = useState(null);
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [globalAnnouncement, setGlobalAnnouncement] = useState(null);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState(null);

  // Active Test / Practice Engine State
  const [activeSession, setActiveSession] = useState(null);
  const [scorecardAttempt, setScorecardAttempt] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (appState.user && appState.hasSelectedExam && !activeSession) {
          setShowQuickSearch((v) => !v);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appState.user, appState.hasSelectedExam, activeSession]);

  // Modals, Confetti & Toasts
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customEmailInput, setCustomEmailInput] = useState('');
  const [customEmailError, setCustomEmailError] = useState('');
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const triggerConfetti = useCallback(() => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2600);
  }, []);

  const awardXp = useCallback((amount, reason) => {
    if (!amount || amount <= 0) return;
    const curWeek = getISOWeekKey();
    setAppState((prev) => {
      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
      return { ...prev, xp: (prev.xp || 0) + amount, weeklyXp: baseWeekly + amount, weekKey: curWeek };
    });
    if (reason) showToast(`+${amount} XP • ${reason}`, 'success');
  }, [showToast]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    dbService.saveLocal(appState);
  }, [appState]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsInstalledPwa(true);
      showToast('RANKOS installed on your device!', 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [showToast]);

  const canPromptInstall = !isInstalledPwa && (Boolean(installPrompt) || isIosDevice);

  // ================================================================
  // ONESIGNAL WEB PUSH NOTIFICATIONS (SDK v16 — PWA SAFE SCOPE)
  // ================================================================
  const [pushStatus, setPushStatus] = useState(() => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return 'default';
  });
  const [pushBusy, setPushBusy] = useState(false);
  const oneSignalRef = useRef(null);
  const oneSignalInitRef = useRef(false);

  const syncPushStatusFromSdk = useCallback((OneSignal) => {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        setPushStatus('denied');
        return;
      }
      const optedIn = Boolean(OneSignal?.User?.PushSubscription?.optedIn);
      if (optedIn) {
        setPushStatus('subscribed');
      } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        setPushStatus('opted_out');
      } else {
        setPushStatus('default');
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !APP_CONFIG.ONESIGNAL_APP_ID || oneSignalInitRef.current) return;
    const isSecure = window.location.protocol === 'https:' || IS_LOCAL_DEV;
    if (!isSecure || typeof Notification === 'undefined') {
      setPushStatus('unsupported');
      return;
    }
    oneSignalInitRef.current = true;
    window.OneSignalDeferred = window.OneSignalDeferred || [];

    if (!document.getElementById('onesignal-sdk-v16')) {
      const script = document.createElement('script');
      script.id = 'onesignal-sdk-v16';
      script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      script.defer = true;
      document.head.appendChild(script);
    }

    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init({
          appId: APP_CONFIG.ONESIGNAL_APP_ID,
          serviceWorkerParam: { scope: '/push/onesignal/' },
          serviceWorkerPath: 'OneSignalSDKWorker.js',
          allowLocalhostAsSecureOrigin: IS_LOCAL_DEV
        });
        oneSignalRef.current = OneSignal;
        syncPushStatusFromSdk(OneSignal);
        if (OneSignal?.User?.PushSubscription?.addEventListener) {
          OneSignal.User.PushSubscription.addEventListener('change', () => {
            syncPushStatusFromSdk(OneSignal);
          });
        }
      } catch (err) {
        console.warn('[RANKOS] OneSignal init warning:', err);
      }
    });
  }, [syncPushStatusFromSdk]);

  // Automatically tag user's target exam & Firebase UID in OneSignal for exam-wise targeting!
  useEffect(() => {
    if (!appState.user || appState.user.isDemo || !APP_CONFIG.ONESIGNAL_APP_ID) return;
    const examId = appState.targetExamId || 'unselected';
    const examObj = appState.exams.find((e) => e.id === examId);
    const examName = examObj ? examObj.name : 'All Exams';
    const uid = appState.user.uid;
    const isOwnerAccount = authService.isOwner(appState.user);

    const applyTags = async (OneSignal) => {
      try {
        if (uid && typeof OneSignal.login === 'function') {
          await OneSignal.login(uid).catch(() => {});
        }
        if (OneSignal?.User?.addTags) {
          await OneSignal.User.addTags({
            target_exam: examId,
            target_exam_name: examName,
            role: isOwnerAccount ? 'owner' : 'student'
          });
        }
      } catch {
        // ignore if user hasn't subscribed yet
      }
    };

    if (oneSignalRef.current) {
      applyTags(oneSignalRef.current);
    } else if (typeof window !== 'undefined' && Array.isArray(window.OneSignalDeferred)) {
      window.OneSignalDeferred.push(applyTags);
    }
  }, [appState.user, appState.targetExamId, appState.exams, pushStatus]);

  const handleTogglePushNotifications = useCallback(async () => {
    if (pushBusy) return;
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      if (isIosDevice && !isInstalledPwa) {
        setShowIosInstallModal(true);
        showToast('On iPhone, install RANKOS to Home Screen first to enable alerts', 'info');
      } else {
        showToast('Push notifications are not supported on this browser', 'info');
      }
      return;
    }
    if (Notification.permission === 'denied') {
      setPushStatus('denied');
      showToast('Alerts blocked in browser. Tap lock icon in address bar → Notifications → Allow.', 'error');
      return;
    }
    const OneSignal = oneSignalRef.current;
    if (!OneSignal) {
      showToast('Notification service is loading — please try again in 2 seconds', 'info');
      return;
    }
    setPushBusy(true);
    try {
      if (pushStatus === 'subscribed') {
        await OneSignal.User.PushSubscription.optOut();
        syncPushStatusFromSdk(OneSignal);
        showToast('Push alerts paused. You can turn them back ON anytime.', 'info');
      } else {
        if (Notification.permission !== 'granted' && OneSignal?.Notifications?.requestPermission) {
          await OneSignal.Notifications.requestPermission();
        }
        if (OneSignal?.User?.PushSubscription?.optIn) {
          await OneSignal.User.PushSubscription.optIn();
        }
        syncPushStatusFromSdk(OneSignal);
        if (Notification.permission === 'granted') {
          showToast('Exam & Mock Alerts enabled!', 'success');
        } else {
          showToast('Please tap Allow to receive exam & mock alerts', 'info');
        }
      }
    } catch (err) {
      console.warn('[RANKOS] Push toggle error:', err);
      showToast('Could not update notification settings. Please retry.', 'error');
    } finally {
      setPushBusy(false);
    }
  }, [pushBusy, pushStatus, isIosDevice, isInstalledPwa, showToast, syncPushStatusFromSdk]);

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => null);
      if (choice?.outcome === 'accepted') {
        setInstallPrompt(null);
        showToast('Installing RANKOS...', 'success');
      }
      return;
    }
    if (isIosDevice) {
      setShowIosInstallModal(true);
      return;
    }
    showToast('Open Chrome menu (⋮) -> tap "Install app" or "Add to Home screen"', 'info');
  };

  const isOwner = authService.isOwner(appState.user);

  // Sync Catalog (tests, notes, exam_config, exam_votes) with 15-min localStorage cache
  const refreshCloudCatalog = useCallback(async (forceRefresh = false) => {
    const res = await dbService.fetchCatalog({ forceRefresh });
    if (!res.cloudLive) {
      setCloudStatus('fallback');
      return;
    }
    setCloudStatus('live');
    setAppState((prev) => {
      const nextTests = Array.isArray(res.tests) && res.tests.length > 0 ? res.tests : prev.tests;
      const nextNotes = Array.isArray(res.notes) && res.notes.length > 0 ? res.notes : prev.notes;
      const nextExams = prev.exams.map((ex) => {
        const cfg = res.examConfig?.[ex.id];
        const extraVotes = res.voteCounts?.[ex.id] || 0;
        return {
          ...ex,
          status: cfg?.status || ex.status,
          votes: Math.max(ex.votes, (INITIAL_EXAMS.find((ix) => ix.id === ex.id)?.votes || ex.votes) + extraVotes)
        };
      });
      const nextGk = Array.isArray(res.globalSettings?.gkCapsules) && res.globalSettings.gkCapsules.length > 0
        ? res.globalSettings.gkCapsules
        : prev.gkCapsules;
      return { ...prev, tests: nextTests, notes: nextNotes, exams: nextExams, gkCapsules: nextGk };
    });
    if (res.globalSettings && 'announcement' in res.globalSettings) {
      setGlobalAnnouncement(res.globalSettings.announcement || null);
    }
  }, []);

  // Load Redirect Result & Listen to Real Firebase Auth Session
  useEffect(() => {
    let mounted = true;
    authService.checkRedirectResult().then((redirectUser) => {
      if (mounted && redirectUser) {
        setAppState((prev) => ({ ...prev, user: redirectUser }));
      }
    });

    const unsub = authService.onAuthChange(async (fbUser) => {
      if (!mounted) return;
      if (fbUser) {
        // Start with a clean slate for this account until its Firestore profile loads
        setProfileReadyUid(null);
        setAppState((prev) => ({
          ...prev,
          ...createFreshUserProgress(),
          user: fbUser
        }));
        setSandboxAuthFallback(false);
        setProfileLoadError(false);
        const profileRes = await dbService.fetchUserProfile(fbUser.uid);
        if (mounted) {
          if (profileRes.status === 'error') {
            // CRITICAL SAFETY FIX: Do NOT set profileReadyUid and do NOT overwrite cloud progress on network error!
            setProfileLoadError(true);
            setAuthChecking(false);
            return;
          }
          const remoteProfile = profileRes.status === 'found' ? profileRes.data : null;
          if (remoteProfile) {
            const rawAttempts = Array.isArray(remoteProfile.completedAttempts) ? remoteProfile.completedAttempts : [];
            const realAttempts = rawAttempts.filter((a) => !String(a?.id || '').startsWith('demo_att_'));
            const hadLeakedDemo = !remoteProfile.cleanProfileV2 && rawAttempts.length > realAttempts.length;
            const chosenExamFlag = Boolean(remoteProfile.hasSelectedExam && remoteProfile.targetExam);
            const curWeek = getISOWeekKey();
            const todayKey = getLocalDateKey();

            if (hadLeakedDemo && realAttempts.length === 0) {
              const cleanFresh = createFreshUserProgress();
              setAppState((prev) => ({
                ...prev,
                ...cleanFresh,
                targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
                hasSelectedExam: chosenExamFlag,
                user: fbUser
              }));
              dbService.saveUserProfile(fbUser.uid, {
                ...cleanFresh,
                user: fbUser,
                targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
                hasSelectedExam: chosenExamFlag
              });
            } else {
              const rawMistakes = Array.isArray(remoteProfile.savedMistakes) ? remoteProfile.savedMistakes : [];
              const cleanMistakes = hadLeakedDemo
                ? rawMistakes.filter((m) => m.key !== 'ssc-cgl-tier1-pyq-1__ssc-q6' && m.key !== 'aai-je-atc-pyq-1__atc-q1')
                : rawMistakes;
              setAppState((prev) => ({
                ...prev,
                targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
                hasSelectedExam: chosenExamFlag,
                xp: typeof remoteProfile.xp === 'number' ? remoteProfile.xp : 0,
                weeklyXp: remoteProfile.weekKey === curWeek && typeof remoteProfile.weeklyXp === 'number' ? remoteProfile.weeklyXp : 0,
                weekKey: curWeek,
                streakDays: typeof remoteProfile.streak === 'number' ? remoteProfile.streak : 0,
                lastActiveDate: remoteProfile.lastActiveDate || null,
                focusSessionsCompleted: typeof remoteProfile.focusSessionsCompleted === 'number' ? remoteProfile.focusSessionsCompleted : 0,
                attempts: realAttempts,
                mistakes: cleanMistakes,
                masteredMistakeKeys: Array.isArray(remoteProfile.masteredMistakeKeys) ? remoteProfile.masteredMistakeKeys : [],
                mistakesClearedToday: remoteProfile.mistakesClearedDate === todayKey ? (remoteProfile.mistakesClearedToday || 0) : 0,
                mistakesClearedDate: remoteProfile.mistakesClearedDate || null,
                bookmarkedNotes: Array.isArray(remoteProfile.bookmarkedNotes) ? remoteProfile.bookmarkedNotes : [],
                examDates: remoteProfile.examDates && typeof remoteProfile.examDates === 'object' ? remoteProfile.examDates : {},
                uiLang: remoteProfile.uiLang === 'hi' ? 'hi' : prev.uiLang,
                liteMode: typeof remoteProfile.liteMode === 'boolean' ? remoteProfile.liteMode : prev.liteMode,
                avatarId: remoteProfile.avatarId || 'sky_fox',
                equippedBadgeId: remoteProfile.equippedBadgeId || null,
                bestBlitzXp: typeof remoteProfile.bestBlitzXp === 'number' ? remoteProfile.bestBlitzXp : 0,
                dailyGoalsDate: todayKey,
                dailyGoals: remoteProfile.dailyGoalsDate === todayKey && Array.isArray(remoteProfile.dailyGoals) && remoteProfile.dailyGoals.length > 0
                  ? remoteProfile.dailyGoals
                  : getFreshDailyGoals()
              }));
            }
          }
          dbService.recordUserLogin(fbUser, remoteProfile);
          setProfileReadyUid(fbUser.uid);
        }
        refreshCloudCatalog(false);
      } else {
        setProfileReadyUid(null);
        setAppState((prev) => (prev.user?.isDemo ? prev : { ...prev, ...createFreshUserProgress(), user: null }));
      }
      setAuthChecking(false);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [refreshCloudCatalog]);

  // Debounced Student Profile Sync to Firestore users/{uid} (only after profile load finishes)
  const profileSyncTimerRef = useRef(null);
  useEffect(() => {
    if (!appState.user || appState.user.isDemo || cloudStatus !== 'live' || profileLoadError || profileReadyUid !== appState.user.uid) return;
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    profileSyncTimerRef.current = setTimeout(() => {
      dbService.saveUserProfile(appState.user.uid, appState);
    }, 900);
    return () => {
      if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    };
  }, [
    appState.user,
    appState.targetExamId,
    appState.hasSelectedExam,
    appState.xp,
    appState.weeklyXp,
    appState.weekKey,
    appState.streakDays,
    appState.lastActiveDate,
    appState.focusSessionsCompleted,
    appState.attempts,
    appState.mistakes,
    appState.masteredMistakeKeys,
    appState.mistakesClearedToday,
    appState.examDates,
    appState.uiLang,
    appState.liteMode,
    appState.bookmarkedNotes,
    appState.dailyGoals,
    appState.dailyGoalsDate,
    appState.avatarId,
    appState.equippedBadgeId,
    appState.bestBlitzXp,
    cloudStatus,
    profileLoadError,
    profileReadyUid
  ]);

  // Fetch live Firestore leaderboard whenever opening Leaderboard view
  useEffect(() => {
    if (specialView === 'leaderboard' && cloudStatus === 'live') {
      dbService.fetchLeaderboard().then((rows) => {
        if (Array.isArray(rows)) setCloudLeaderboard(rows);
      });
    }
  }, [specialView, cloudStatus]);

  useEffect(() => {
    if (!isOwner && isAdminMode) setIsAdminMode(false);
  }, [isOwner, isAdminMode]);

  const isDark = appState.theme === 'dark';
  const uiLang = appState.uiLang === 'hi' ? 'hi' : 'en';
  const tUi = UI_I18N[uiLang];
  const toggleTheme = () => setAppState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  const toggleUiLang = () => setAppState((prev) => ({ ...prev, uiLang: prev.uiLang === 'hi' ? 'en' : 'hi' }));
  const toggleLiteMode = () => setAppState((prev) => ({ ...prev, liteMode: !prev.liteMode }));

  const clearOverlayViews = () => {
    setIsAdminMode(false);
    setSpecialView(null);
    setSelectedExamId(null);
    setActiveNoteId(null);
    setIsDrawerOpen(false);
  };

  const handleGoogleSignIn = async () => {
    if (googleSigningIn) return;
    setGoogleSigningIn(true);
    try {
      const userObj = await authService.signInWithGoogle();
      if (userObj) {
        setAppState((prev) => ({ ...prev, user: userObj }));
        setActiveTab('home');
        clearOverlayViews();
        setActiveSession(null);
        setScorecardAttempt(null);
        showToast(`Signed in as ${userObj.firstName}`, 'success');
      }
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google Sign-In cancelled', 'info');
      } else if (IS_PREVIEW_HOST && (code === 'auth/unauthorized-domain' || code === 'auth/operation-not-supported-in-this-environment')) {
        setSandboxAuthFallback(true);
        setShowGoogleModal(true);
        showToast('Preview sandbox — choose a Demo account to explore the redesign.', 'info');
      } else {
        showToast(err?.message || 'Google Sign-In failed. Please retry.', 'error');
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleLogin = (email) => {
    const clean = email.trim();
    if (!clean || !clean.includes('@') || !clean.includes('.')) {
      setCustomEmailError('Please enter a valid email address.');
      return;
    }
    const userObj = authService.buildDemoUserFromEmail(clean);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: userObj }));
    setCloudStatus('fallback');
    setShowGoogleModal(false);
    setCustomEmailInput('');
    setCustomEmailError('');
    setActiveTab('home');
    clearOverlayViews();
    setActiveSession(null);
    setScorecardAttempt(null);
    showToast(`Demo Preview: Welcome, ${userObj.firstName}`, 'success');
  };

  const handleSignOut = async () => {
    await authService.signOut();
    setProfileReadyUid(null);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: null }));
    clearOverlayViews();
    setActiveSession(null);
    setScorecardAttempt(null);
    setActiveTab('home');
    showToast('Signed out cleanly', 'info');
  };

  const handleRequestSignOut = () => {
    setIsDrawerOpen(false);
    setConfirmDialog({
      title: 'Sign out of RANKOS?',
      message: 'Your XP, streak, attempts, avatar, and Mistake Vault stay safely synced in the cloud.',
      confirmLabel: 'Sign Out',
      danger: false,
      onConfirm: async () => {
        setConfirmDialog(null);
        await handleSignOut();
      }
    });
  };

  const handleSelectAvatar = (avatarId) => {
    const chosen = CHARACTER_AVATARS.find((a) => a.id === avatarId);
    setAppState((prev) => ({ ...prev, avatarId }));
    if (appState.user && !appState.user.isDemo && cloudStatus === 'live') {
      const curWeek = getISOWeekKey();
      dbService.syncLeaderboardEntry(appState.user, {
        xp: appState.xp || 0,
        weeklyXp: appState.weekKey === curWeek ? (appState.weeklyXp || 0) : 0,
        weekKey: curWeek,
        accuracy: appState.attempts[0]?.accuracy || 0,
        targetExam: targetExam?.name || 'SSC CGL',
        avatarId,
        equippedBadgeId: appState.equippedBadgeId || null
      });
    }
    setShowAvatarPicker(false);
    showToast(`Avatar switched to ${chosen ? chosen.name : 'New Character'}!`, 'success');
  };

  const handleEquipBadge = (badgeId) => {
    const nextBadge = appState.equippedBadgeId === badgeId ? null : badgeId;
    const meta = ACHIEVEMENT_BADGES.find((b) => b.id === nextBadge);
    setAppState((prev) => ({ ...prev, equippedBadgeId: nextBadge }));
    if (appState.user && !appState.user.isDemo && cloudStatus === 'live') {
      const curWeek = getISOWeekKey();
      dbService.syncLeaderboardEntry(appState.user, {
        xp: appState.xp || 0,
        weeklyXp: appState.weekKey === curWeek ? (appState.weeklyXp || 0) : 0,
        weekKey: curWeek,
        accuracy: appState.attempts[0]?.accuracy || 0,
        targetExam: targetExam?.name || 'SSC CGL',
        avatarId: appState.avatarId || 'sky_fox',
        equippedBadgeId: nextBadge
      });
    }
    showToast(meta ? `Equipped "${meta.name}" badge on Leaderboard!` : 'Badge unequipped', 'success');
  };

  const handleVoteExam = (examId) => {
    if (!appState.user) return;
    const emailKey = appState.user.email.toLowerCase();
    const votedList = appState.userVotes[emailKey] || [];
    if (votedList.includes(examId)) {
      showToast('You already voted for this exam', 'info');
      return;
    }
    setAppState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? { ...ex, votes: ex.votes + 1 } : ex)),
      userVotes: {
        ...prev.userVotes,
        [emailKey]: [...(prev.userVotes[emailKey] || []), examId]
      }
    }));
    if (appState.user && !appState.user.isDemo) {
      dbService.castExamVote(examId, appState.user.uid);
    }
    showToast('Vote recorded! Top-voted exams unlock first.', 'success');
  };

  const handleToggleMistake = (testId, examId, subject, question) => {
    const key = `${testId}__${question.id}`;
    setAppState((prev) => {
      const exists = prev.mistakes.some((m) => m.key === key);
      if (exists) return { ...prev, mistakes: prev.mistakes.filter((m) => m.key !== key) };
      return { ...prev, mistakes: [{ key, testId, examId, subject, question, savedAt: Date.now() }, ...prev.mistakes] };
    });
  };

  const handleToggleBookmarkNote = (noteId) => {
    setAppState((prev) => {
      const exists = prev.bookmarkedNotes.includes(noteId);
      return {
        ...prev,
        bookmarkedNotes: exists ? prev.bookmarkedNotes.filter((id) => id !== noteId) : [...prev.bookmarkedNotes, noteId]
      };
    });
  };

  const handleCompleteTest = (attemptObj) => {
    const earnedXp = 50 + (attemptObj.correct || 0) * 10;
    const curWeek = getISOWeekKey();
    const matchedTest = appState.tests.find((t) => t.id === attemptObj.testId) || activeSession?.test;
    let autoSavedWrong = 0;

    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    setUnfinishedTest(null);

    setAppState((prev) => {
      const nextStreak = computeNextStreak(prev.streakDays, prev.lastActiveDate);
      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
      const existingKeys = new Set(prev.mistakes.map((m) => m.key));
      const addedMistakes = [];
      if (matchedTest && Array.isArray(matchedTest.questions)) {
        matchedTest.questions.forEach((q) => {
          const sel = attemptObj.answers?.[q.id];
          if (sel !== undefined && sel !== null && sel !== q.correct_index) {
            const key = `${matchedTest.id}__${q.id}`;
            if (!existingKeys.has(key)) {
              existingKeys.add(key);
              addedMistakes.push({
                key,
                testId: matchedTest.id,
                examId: matchedTest.exam_id,
                subject: matchedTest.subject || 'General',
                topic: matchedTest.topic || matchedTest.subject || 'General',
                question: q,
                savedAt: Date.now(),
                intervalDays: 1,
                nextReviewAt: Date.now() + 86400000
              });
            }
          }
        });
      }
      autoSavedWrong = addedMistakes.length;
      return {
        ...prev,
        ...nextStreak,
        xp: (prev.xp || 0) + earnedXp,
        weeklyXp: baseWeekly + earnedXp,
        weekKey: curWeek,
        attempts: [attemptObj, ...prev.attempts],
        mistakes: [...addedMistakes, ...prev.mistakes],
        dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g1' ? { ...g, done: true } : g))
      };
    });
    setActiveSession(null);
    setScorecardAttempt({ ...attemptObj, earnedXp });
    if (appState.user && !appState.user.isDemo) {
      const nextXp = (appState.xp || 0) + earnedXp;
      const nextWeekly = (appState.weekKey === curWeek ? (appState.weeklyXp || 0) : 0) + earnedXp;
      dbService.syncLeaderboardEntry(appState.user, {
        xp: nextXp,
        weeklyXp: nextWeekly,
        weekKey: curWeek,
        accuracy: attemptObj.accuracy,
        targetExam: targetExam?.name || 'SSC CGL',
        avatarId: appState.avatarId || 'sky_fox',
        equippedBadgeId: appState.equippedBadgeId || null
      });
    }
    const scorePct = Math.round((attemptObj.score / Math.max(1, attemptObj.maxScore)) * 100);
    const wrongSuffix = autoSavedWrong > 0 ? ` • ${autoSavedWrong} wrong auto-saved to Vault` : '';
    if (scorePct >= 75) {
      triggerConfetti();
      showToast(`Awesome ${scorePct}%! +${earnedXp} XP${wrongSuffix}`, 'success');
    } else {
      showToast(`Submitted • +${earnedXp} XP${wrongSuffix}`, 'success');
    }
  };

  const startTestSession = async (test, mode = 'timed', returnTo = 'exam', resumeData = null) => {
    let readyTest = test;
    if (!Array.isArray(test.questions) || test.questions.length === 0) {
      showToast('Loading test questions...', 'info');
      const loadedQs = await dbService.fetchTestQuestions(test.id);
      if (!loadedQs || loadedQs.length === 0) {
        showToast('Could not load questions. Check internet connection.', 'error');
        return;
      }
      readyTest = { ...test, questions: loadedQs, questionCount: loadedQs.length };
      setAppState((prev) => ({
        ...prev,
        tests: prev.tests.map((t) => (t.id === test.id ? { ...t, questions: loadedQs, questionCount: loadedQs.length } : t))
      }));
    }
    setScorecardAttempt(null);
    setSpecialView(null);
    setActiveSession({ test: readyTest, mode, returnTo, resumeData });
  };

  const handleSelectOnboardingExam = (examId) => {
    const picked = appState.exams.find((e) => e.id === examId);
    setAppState((prev) => ({
      ...prev,
      targetExamId: examId,
      hasSelectedExam: true
    }));
    if (appState.user && !appState.user.isDemo && cloudStatus === 'live') {
      dbService.saveUserProfile(appState.user.uid, {
        ...appState,
        targetExamId: examId,
        hasSelectedExam: true
      });
    }
    setActiveTab('home');
    showToast(`Target exam set to ${picked ? picked.name : examId}`, 'success');
  };

  const targetExam = useMemo(
    () => appState.exams.find((e) => e.id === appState.targetExamId) || appState.exams.find((e) => e.status === 'LIVE') || appState.exams[0],
    [appState.exams, appState.targetExamId]
  );

  const rankTier = useMemo(() => getRankTier(appState.xp || 0), [appState.xp]);
  const activeNavIndex = Math.max(0, NAV_TABS.findIndex((t) => t.id === activeTab));

  // ================================================================
  // NATIVE ANDROID / PWA HARDWARE BACK BUTTON MANAGER (V2 — HASH STACK)
  // Uses genuine user-activated unique hash entries (#r1, #r2...) so
  // Android Chrome / Installed PWA NEVER skips entries or closes early.
  // ================================================================
  const [childBackDepth, setChildBackDepth] = useState(0);
  const subBackHandlerRef = useRef(null);
  const historyDepthRef = useRef(0);
  const historySeqRef = useRef(0);
  const ignorePopCountRef = useRef(0);
  const handlingPopRef = useRef(false);
  const handleHardwareBackRef = useRef(() => false);

  const registerBackHandler = useCallback((fn) => {
    subBackHandlerRef.current = fn;
    return () => {
      if (subBackHandlerRef.current === fn) subBackHandlerRef.current = null;
    };
  }, []);

  const hasGlobalModalOpen = Boolean(
    confirmDialog ||
    showQuickSearch ||
    showAvatarPicker ||
    showTargetPicker ||
    legalModal ||
    showIosInstallModal ||
    showGoogleModal
  );

  let currentNavDepth = 0;
  if (appState.user && appState.hasSelectedExam) {
    if (activeTab !== 'home') currentNavDepth += 1;
    if (selectedExamId) currentNavDepth += 1;
    if (specialView) currentNavDepth += 1;
    if (isOwner && isAdminMode) currentNavDepth += 1;
    if (scorecardAttempt) currentNavDepth += 1;
    if (activeSession) currentNavDepth += 1;
    currentNavDepth += childBackDepth;
    if (isDrawerOpen) currentNavDepth += 1;
    if (hasGlobalModalOpen) currentNavDepth += 1;
  } else if (hasGlobalModalOpen) {
    currentNavDepth = 1;
  }

  // Always points to latest React state (zero stale closures!)
  handleHardwareBackRef.current = (targetHistoryIdx) => {
    // Priority 1: Global modals & Left Navigation Drawer
    if (confirmDialog) {
      setConfirmDialog(null);
      return true;
    }
    if (showQuickSearch) {
      setShowQuickSearch(false);
      return true;
    }
    if (showAvatarPicker) {
      setShowAvatarPicker(false);
      return true;
    }
    if (showTargetPicker) {
      setShowTargetPicker(false);
      return true;
    }
    if (legalModal) {
      setLegalModal(null);
      return true;
    }
    if (showIosInstallModal) {
      setShowIosInstallModal(false);
      return true;
    }
    if (showGoogleModal) {
      setShowGoogleModal(false);
      setCustomEmailError('');
      return true;
    }
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      return true;
    }

    // Priority 2: Active screen's internal sub-navigation (Test Engine modals/guard, Exam folders/subjects/notes, Admin QuickEdit)
    if (typeof subBackHandlerRef.current === 'function') {
      // If user jumped directly from Home via a 1-tap shortcut (so history popped straight back to idx 0)
      // and is NOT in an active test, return cleanly to Home so 1 tap forward = 1 back press!
      if (targetHistoryIdx === 0 && !activeSession && !scorecardAttempt && selectedExamId && activeTab === 'home') {
        setSelectedExamId(null);
        setExamInitialFolder(null);
        setActiveNoteId(null);
        setChildBackDepth(0);
        return true;
      }
      const childHandled = subBackHandlerRef.current();
      if (childHandled) return true;
    }

    // Priority 3: Screen-level navigation stack
    if (activeSession) {
      setActiveSession(null);
      return true;
    }
    if (scorecardAttempt) {
      setScorecardAttempt(null);
      return true;
    }
    if (isOwner && isAdminMode) {
      setIsAdminMode(false);
      return true;
    }
    if (specialView) {
      setSpecialView(null);
      return true;
    }
    if (selectedExamId) {
      setSelectedExamId(null);
      setExamInitialFolder(null);
      setActiveNoteId(null);
      return true;
    }
    if (appState.user && appState.hasSelectedExam && activeTab !== 'home') {
      setActiveTab('home');
      return true;
    }

    return false;
  };

  // Normalize initial base history state ONCE on mount (replaceState only — never skippable!)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const baseUrl = window.location.pathname + window.location.search;
    window.history.replaceState({ rankosIdx: 0, seq: 0 }, '', baseUrl);
    historyDepthRef.current = 0;
  }, []);

  // Push ONE genuine user-activated hash entry per forward step; pop back cleanly on inbuilt '<' buttons
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState || authChecking) return;

    if (handlingPopRef.current) {
      handlingPopRef.current = false;
      return;
    }

    const baseUrl = window.location.pathname + window.location.search;

    if (currentNavDepth > historyDepthRef.current) {
      // Push EXACTLY 1 real user-activated entry with a distinct hash (#r1, #r2...)
      // Never push multiple entries in one tick (Chromium marks consecutive entries without gesture as skippable!)
      const nextDepth = historyDepthRef.current + 1;
      const nextSeq = historySeqRef.current + 1;
      historyDepthRef.current = nextDepth;
      historySeqRef.current = nextSeq;
      window.history.pushState({ rankosIdx: nextDepth, seq: nextSeq }, '', `${baseUrl}#r${nextSeq}`);
    } else if (currentNavDepth < historyDepthRef.current) {
      // User clicked an inbuilt Back button or Home tab -> keep browser history 100% synced!
      const stepsBack = historyDepthRef.current - currentNavDepth;
      historyDepthRef.current = currentNavDepth;
      ignorePopCountRef.current += 1;
      window.history.go(-stepsBack);
    }
  }, [currentNavDepth, authChecking]);

  // Listen for Android hardware Back button / swipe-back gesture
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (event) => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }
      const nextIdx = typeof event?.state?.rankosIdx === 'number'
        ? event.state.rankosIdx
        : Math.max(0, historyDepthRef.current - 1);
      historyDepthRef.current = nextIdx;
      handlingPopRef.current = true;
      handleHardwareBackRef.current(nextIdx);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleResetDemoConfirm = () => {
    setIsDrawerOpen(false);
    setConfirmDialog({
      title: 'Reset My Progress?',
      message: 'This clears your attempts, XP, streak, mistakes, bookmarks, and daily goals back to zero. Published exams and tests stay intact.',
      confirmLabel: 'Reset Progress',
      danger: true,
      onConfirm: () => {
        const fresh = createFreshUserProgress();
        setAppState((prev) => ({
          ...prev,
          ...fresh,
          targetExamId: prev.targetExamId,
          hasSelectedExam: prev.hasSelectedExam
        }));
        if (appState.user && !appState.user.isDemo && cloudStatus === 'live') {
          dbService.saveUserProfile(appState.user.uid, {
            ...fresh,
            user: appState.user,
            targetExamId: appState.targetExamId,
            hasSelectedExam: appState.hasSelectedExam
          });
        }
        setConfirmDialog(null);
        showToast('Progress reset to zero', 'info');
      }
    });
  };

  // ================================================================
  // RENDER ROOT (CALM vs REWARD MOOD + MOTIONCONFIG FOR LITE/REDUCED)
  // ================================================================
  const currentMood = activeSession || specialView === 'focus' || (!selectedExamId && !specialView && !isAdminMode && activeTab === 'revise')
    ? 'calm'
    : scorecardAttempt
      ? 'reward'
      : 'default';

  return (
    <MotionConfig reducedMotion={appState.liteMode ? 'always' : 'user'}>
    <div
      data-theme={appState.theme}
      data-lite={appState.liteMode ? "true" : "false"}
      data-lang={uiLang}
      data-mood={currentMood}
      className="rankos-root min-h-screen w-full"
    >

      <ConfettiBurst active={showConfetti && !appState.liteMode} />

      {/* AUTH SESSION CHECKING OR PROFILE LOADING: DIRECTIONAL SPLASH */}
      {profileLoadError && appState.user ? (
        <div className="login-canvas min-h-[100dvh] flex flex-col items-center justify-center p-6">
          <div className="rk-glass-modal max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-[12px] pill-coral mx-auto flex items-center justify-center">
              <WifiOff size={22} />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">Connection interrupted</h2>
              <p className="rk-caption text-[var(--rk-muted)]">
                Could not reach cloud sync. Your local XP, streak, and mocks are safe — retry when network returns.
              </p>
            </div>
            <div className="flex justify-center gap-2.5 pt-1">
              <button type="button" onClick={handleSignOut} className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold">Sign Out</button>
              <button type="button" onClick={() => window.location.reload()} className="rk-btn-primary min-h-[44px] px-5 rk-caption">Retry Sync</button>
            </div>
          </div>
        </div>
      ) : authChecking || (appState.user && !appState.user.isDemo && profileReadyUid !== appState.user.uid) ? (
        <UltraBootSplash isDark={isDark} />
      ) : !appState.user ? (
        <UltraLoginScreen
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onGoogleSignIn={handleGoogleSignIn}
          signingIn={googleSigningIn}
          showDemoFallback={IS_PREVIEW_HOST || (IS_LOCAL_DEV && sandboxAuthFallback)}
          onOpenDemoPicker={() => setShowGoogleModal(true)}
          onOpenLegal={(which) => setLegalModal(which)}
          GoogleGIconComponent={GoogleGIcon}
        />
      ) : !appState.hasSelectedExam && !(isOwner && isAdminMode) ? (
        <UltraOnboardingScreen
          user={appState.user}
          exams={appState.exams}
          tests={appState.tests}
          notes={appState.notes}
          userVotes={appState.userVotes[appState.user.email.toLowerCase()] || []}
          isOwner={isOwner}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onVote={handleVoteExam}
          onConfirmExam={handleSelectOnboardingExam}
          onOpenAdmin={() => setIsAdminMode(true)}
          onSignOut={handleRequestSignOut}
        />
      ) : activeSession ? (
        /* CBT TEST / PRACTICE ENGINE */
        <TestEngineScreen
          session={activeSession}
          registerBackHandler={registerBackHandler}
          onBackDepthChange={setChildBackDepth}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onExit={() => setActiveSession(null)}
          onSubmit={handleCompleteTest}
          showToast={showToast}
        />
      ) : scorecardAttempt ? (
        /* POST-TEST SCORECARD & SOLUTIONS */
        <ScorecardScreen
          attempt={scorecardAttempt}
          test={appState.tests.find((t) => t.id === scorecardAttempt.testId)}
          isDark={isDark}
          mistakes={appState.mistakes}
          onToggleMistake={handleToggleMistake}
          onBack={() => setScorecardAttempt(null)}
          onRetake={() => {
            const t = appState.tests.find((x) => x.id === scorecardAttempt.testId);
            if (t) startTestSession(t, 'timed', 'home');
          }}
        />
      ) : (
        /* AUTHENTICATED SHELL */
        <div className={`min-h-screen flex flex-col ${!isAdminMode ? 'lg:pl-[96px]' : ''}`}>
          {/* Desktop Floating Left OS Icon Rail (Image 3 Signature Architecture!) */}
          {!isAdminMode && (
            <UltraLeftOsRail
              navTabs={NAV_TABS}
              activeTab={activeTab}
              selectedExamId={selectedExamId}
              specialView={specialView}
              mistakesCount={appState.mistakes.length}
              isDark={isDark}
              tUi={tUi}
              onSelectTab={(tabId) => {
                clearOverlayViews();
                setQuickLaunchOpen(false);
                setActiveTab(tabId);
              }}
              onLaunchBlitz={() => { clearOverlayViews(); setSpecialView('blitz'); }}
              onOpenFocus={() => { clearOverlayViews(); setSpecialView('focus'); }}
              onOpenLeaderboard={() => { clearOverlayViews(); setSpecialView('leaderboard'); }}
              onOpenDrawer={() => setIsDrawerOpen(true)}
            />
          )}

          {/* Ultra Pro Max Top Architectural Header */}
          <UltraTopBar
            appState={appState}
            targetExam={targetExam}
            navTabs={NAV_TABS}
            activeTab={activeTab}
            selectedExamId={selectedExamId}
            specialView={specialView}
            isAdminMode={isAdminMode}
            isOwner={isOwner}
            isDark={isDark}
            uiLang={uiLang}
            tUi={tUi}
            onOpenDrawer={() => setIsDrawerOpen(true)}
            onSelectTab={(tabId) => {
              clearOverlayViews();
              setQuickLaunchOpen(false);
              setActiveTab(tabId);
            }}
            onOpenTargetPicker={() => setShowTargetPicker(true)}
            onOpenSearch={() => setShowQuickSearch(true)}
            onToggleUiLang={toggleUiLang}
            onToggleTheme={toggleTheme}
            onToggleAdmin={() => {
              setIsAdminMode((prev) => !prev);
              setSpecialView(null);
              setSelectedExamId(null);
              setActiveNoteId(null);
            }}
            onOpenLeaderboard={() => {
              clearOverlayViews();
              setSpecialView('leaderboard');
            }}
            onOpenAvatarPicker={() => setShowAvatarPicker(true)}
            CharacterAvatarComponent={CharacterAvatar}
          />

          {/* Main Content Area — smooth spring choreography */}
          <AnimatePresence mode="wait">
          <motion.main
            key={`${activeTab}_${specialView || ''}_${selectedExamId || ''}_${isAdminMode ? 'admin' : 'user'}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-32"
          >
            {isOwner && isAdminMode ? (
              <OwnerAdminStudio
                appState={appState}
                registerBackHandler={registerBackHandler}
                onBackDepthChange={setChildBackDepth}
                setAppState={setAppState}
                cloudStatus={cloudStatus}
                globalAnnouncement={globalAnnouncement}
                setGlobalAnnouncement={setGlobalAnnouncement}
                onRefreshCloud={() => refreshCloudCatalog(true)}
                isDark={isDark}
                showToast={showToast}
                setConfirmDialog={setConfirmDialog}
              />
            ) : specialView === 'blitz' ? (
              <UltraSpeedBlitzScreen
                tests={appState.tests}
                targetExam={targetExam}
                isDark={isDark}
                onBack={() => setSpecialView(null)}
                RichMathTextComponent={RichMathText}
                getBilingualText={getBilingualText}
                onAwardXp={(xpWon) => {
                  const curWeek = getISOWeekKey();
                  if (xpWon > 0) {
                    setAppState((prev) => {
                      const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
                      return {
                        ...prev,
                        ...computeNextStreak(prev.streakDays, prev.lastActiveDate),
                        xp: (prev.xp || 0) + xpWon,
                        weeklyXp: baseWeekly + xpWon,
                        weekKey: curWeek,
                        bestBlitzXp: Math.max(prev.bestBlitzXp || 0, xpWon)
                      };
                    });
                    showToast(`+${xpWon} XP • 60-Sec Speed Blitz`, 'success');
                  }
                  if (xpWon >= 60) triggerConfetti();
                  if (appState.user && !appState.user.isDemo && xpWon > 0) {
                    const nextWeekly = (appState.weekKey === curWeek ? (appState.weeklyXp || 0) : 0) + xpWon;
                    dbService.syncLeaderboardEntry(appState.user, {
                      xp: (appState.xp || 0) + xpWon,
                      weeklyXp: nextWeekly,
                      weekKey: curWeek,
                      accuracy: appState.attempts[0]?.accuracy || 0,
                      targetExam: targetExam?.name || 'SSC CGL',
                      avatarId: appState.avatarId || 'sky_fox',
                      equippedBadgeId: appState.equippedBadgeId || null
                    });
                  }
                }}
              />
            ) : specialView === 'leaderboard' ? (
              <UltraLeaderboardScreen
                appState={appState}
                cloudLeaderboard={cloudLeaderboard}
                cloudStatus={cloudStatus}
                rankTier={rankTier}
                targetExam={targetExam}
                isDark={isDark}
                onBack={() => setSpecialView(null)}
                onLaunchBlitz={() => setSpecialView('blitz')}
                helpers={{ getISOWeekKey, getWeeklyResetCountdown }}
                CharacterAvatarComponent={CharacterAvatar}
              />
            ) : specialView === 'focus' ? (
              <UltraFocusTimerScreen
                sessionsCompleted={appState.focusSessionsCompleted || 0}
                isDark={isDark}
                onBack={() => setSpecialView(null)}
                onSessionComplete={() => {
                  setAppState((prev) => ({
                    ...prev,
                    ...computeNextStreak(prev.streakDays, prev.lastActiveDate),
                    focusSessionsCompleted: (prev.focusSessionsCompleted || 0) + 1,
                    xp: (prev.xp || 0) + 25
                  }));
                  triggerConfetti();
                  showToast('Focus session complete! +25 XP earned', 'success');
                }}
              />
            ) : selectedExamId ? (
              <ExamDetailScreen
                exam={appState.exams.find((e) => e.id === selectedExamId)}
                registerBackHandler={registerBackHandler}
                onBackDepthChange={setChildBackDepth}
                tests={appState.tests.filter((t) => t.exam_id === selectedExamId)}
                notes={appState.notes.filter((n) => n.exam_id === selectedExamId)}
                attempts={appState.attempts}
                bookmarkedNotes={appState.bookmarkedNotes}
                onToggleBookmark={handleToggleBookmarkNote}
                innerTab={examInnerTab}
                setInnerTab={(tab) => {
                  setExamInnerTab(tab);
                  setExamInitialFolder(null);
                }}
                initialFolder={examInitialFolder}
                activeNoteId={activeNoteId}
                setActiveNoteId={setActiveNoteId}
                isDark={isDark}
                onBack={() => {
                  setSelectedExamId(null);
                  setExamInitialFolder(null);
                  setActiveNoteId(null);
                }}
                onStartTest={(test, mode) => startTestSession(test, mode, 'exam')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onNoteReadComplete={() => {
                  setAppState((prev) => ({
                    ...prev,
                    xp: (prev.xp || 0) + 20,
                    dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g2' ? { ...g, done: true } : g))
                  }));
                  showToast('Chapter revised! +20 XP', 'success');
                }}
              />
            ) : activeTab === 'home' ? (
              <UltraHomeDashboard
                appState={appState}
                setAppState={setAppState}
                targetExam={targetExam}
                rankTier={rankTier}
                isDark={isDark}
                onOpenExam={(examId, tab = 'mock', folder = null) => {
                  setSelectedExamId(examId);
                  setExamInnerTab(tab);
                  setExamInitialFolder(folder);
                }}
                onStartTest={(test, mode) => startTestSession(test, mode, 'home')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onGoRevise={() => setActiveTab('revise')}
                onLaunchBlitz={() => setSpecialView('blitz')}
                onOpenLeaderboard={() => setSpecialView('leaderboard')}
                onOpenFocus={() => setSpecialView('focus')}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                globalAnnouncement={globalAnnouncement && globalAnnouncement.active && globalAnnouncement.id !== dismissedAnnouncementId ? globalAnnouncement : null}
                onDismissAnnouncement={() => globalAnnouncement?.id && setDismissedAnnouncementId(globalAnnouncement.id)}
                unfinishedTest={unfinishedTest}
                onResumeUnfinished={() => {
                  if (!unfinishedTest) return;
                  const t = appState.tests.find((x) => x.id === unfinishedTest.testId);
                  if (t) startTestSession(t, unfinishedTest.mode || 'timed', 'home', unfinishedTest);
                  else {
                    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
                    setUnfinishedTest(null);
                  }
                }}
                onDiscardUnfinished={() => {
                  try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
                  setUnfinishedTest(null);
                }}
                showInstallBanner={canPromptInstall && !installBannerDismissed}
                onInstallApp={handleInstallApp}
                onDismissInstallBanner={() => setInstallBannerDismissed(true)}
                onAllGoalsCelebration={() => {
                  triggerConfetti();
                  awardXp(40, 'Daily Sprint Complete');
                }}
                helpers={{
                  INITIAL_GK_CAPSULES,
                  getLocalDateKey,
                  isSubjectWisePyq,
                  compareFullPyqs,
                  compareSubjectWisePyqs,
                  getTestAttemptSummary,
                  getEffectiveMarking,
                  formatCleanTestTitle,
                  getTestQuestionCount,
                  extractQuestionSubject
                }}
              />
            ) : activeTab === 'exams' ? (
              <UltraExamsDirectory
                exams={appState.exams}
                tests={appState.tests}
                notes={appState.notes}
                userVotes={appState.userVotes[appState.user.email.toLowerCase()] || []}
                isDark={isDark}
                onVote={handleVoteExam}
                onOpenExam={(examId) => {
                  setSelectedExamId(examId);
                  setExamInnerTab('pyq');
                  setExamInitialFolder(null);
                }}
              />
            ) : activeTab === 'revise' ? (
              <ReviseSuperHub
                appState={appState}
                setAppState={setAppState}
                segment={reviseSegment}
                setSegment={setReviseSegment}
                isDark={isDark}
                showToast={showToast}
                onMasterMistake={(itemKey) => {
                  const todayKey = getLocalDateKey();
                  const alreadyRewarded = (appState.masteredMistakeKeys || []).includes(itemKey);
                  const curWeek = getISOWeekKey();
                  setAppState((prev) => {
                    const prevToday = prev.mistakesClearedDate === todayKey ? (prev.mistakesClearedToday || 0) : 0;
                    const nextCleared = prevToday + 1;
                    const baseWeekly = prev.weekKey === curWeek ? (prev.weeklyXp || 0) : 0;
                    return {
                      ...prev,
                      mistakes: prev.mistakes.filter((m) => m.key !== itemKey),
                      masteredMistakeKeys: alreadyRewarded ? (prev.masteredMistakeKeys || []) : [...(prev.masteredMistakeKeys || []), itemKey],
                      mistakesClearedToday: nextCleared,
                      mistakesClearedDate: todayKey,
                      xp: alreadyRewarded ? (prev.xp || 0) : (prev.xp || 0) + 15,
                      weeklyXp: alreadyRewarded ? baseWeekly : baseWeekly + 15,
                      weekKey: curWeek,
                      dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g3' ? { ...g, done: nextCleared >= 2 } : g))
                    };
                  });
                  showToast(alreadyRewarded ? 'Mistake cleared!' : '+15 XP • Mistake Mastered (1-time reward)', 'success');
                }}
                onOpenNote={(examId, noteId) => {
                  setSelectedExamId(examId);
                  setExamInnerTab('notes');
                  setActiveNoteId(noteId);
                }}
                onPracticeMistakes={(filteredMistakes) => {
                  if (filteredMistakes.length === 0) return;
                  const virtualTest = {
                    id: 'mistakes-practice',
                    exam_id: filteredMistakes[0].examId,
                    category: 'PYQ',
                    title: 'Mistake Vault Drill',
                    subject: 'Revision',
                    topic: 'Mistake Vault',
                    year: 2025,
                    duration_minutes: Math.max(5, filteredMistakes.length * 2),
                    marks_positive: 2,
                    marks_negative: 0,
                    questions: filteredMistakes.map((m) => m.question)
                  };
                  startTestSession(virtualTest, 'practice', 'revise');
                }}
              />
            ) : (
              <UltraProfileScreen
                appState={appState}
                isOwner={isOwner}
                rankTier={rankTier}
                targetExam={targetExam}
                isDark={isDark}
                uiLang={uiLang}
                onToggleTheme={toggleTheme}
                onToggleUiLang={toggleUiLang}
                onToggleLiteMode={toggleLiteMode}
                isInstalledPwa={isInstalledPwa}
                onInstallApp={handleInstallApp}
                pushStatus={pushStatus}
                pushBusy={pushBusy}
                onTogglePush={handleTogglePushNotifications}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                onOpenAvatarPicker={() => setShowAvatarPicker(true)}
                onEquipBadge={handleEquipBadge}
                onOpenLeaderboard={() => setSpecialView('leaderboard')}
                onOpenLegal={(which) => setLegalModal(which)}
                helpers={{ computeUserBadges, CHARACTER_AVATARS }}
                CharacterAvatarComponent={CharacterAvatar}
                BadgeGlyphComponent={BadgeGlyph}
                onLaunchWeakDrill={(weakTopic) => {
                  const qs = appState.tests
                    .filter((t) => (t.topic || t.subject || 'General') === weakTopic || t.subject === weakTopic)
                    .flatMap((t) => t.questions || [])
                    .slice(0, 10);
                  if (qs.length === 0) {
                    showToast('No questions found for this topic yet', 'info');
                    return;
                  }
                  startTestSession({
                    id: `weak-drill-${Date.now()}`,
                    exam_id: targetExam.id,
                    category: 'PYQ',
                    title: `Weak Focus Drill: ${weakTopic}`,
                    subject: weakTopic,
                    topic: weakTopic,
                    year: new Date().getFullYear(),
                    duration_minutes: Math.max(5, qs.length * 2),
                    marks_positive: 2,
                    marks_negative: 0,
                    questions: qs
                  }, 'practice', 'insights');
                }}
                onExportMyData={() => {
                  downloadJsonFile(`rankos-my-data-${getLocalDateKey()}.json`, {
                    user: { email: appState.user?.email, name: appState.user?.displayName },
                    exportedAt: new Date().toISOString(),
                    xp: appState.xp,
                    weeklyXp: appState.weeklyXp,
                    streakDays: appState.streakDays,
                    attempts: appState.attempts,
                    mistakes: appState.mistakes,
                    bookmarkedNotes: appState.bookmarkedNotes
                  });
                  showToast('Your personal data exported (.json)', 'success');
                }}
                onDeleteAccount={() => {
                  setConfirmDialog({
                    title: 'Delete My Account & Data?',
                    message: 'This permanently deletes your RANKOS cloud profile, attempts, mistakes, XP, and leaderboard entry (DPDP Act right to erasure).',
                    confirmLabel: 'Delete Permanently',
                    danger: true,
                    onConfirm: async () => {
                      try {
                        if (appState.user?.uid) await dbService.deleteUserAccountData(appState.user.uid);
                        try {
                          window.localStorage.removeItem(STORAGE_KEY);
                          window.localStorage.removeItem(ACTIVE_TEST_KEY);
                        } catch {}
                        setConfirmDialog(null);
                        await handleSignOut();
                        showToast('Account data deleted cleanly', 'info');
                      } catch (err) {
                        showToast(`Could not delete cloud data: ${err?.message || 'Error'}`, 'error');
                      }
                    }
                  });
                }}
                onSignOut={handleRequestSignOut}
                onResetProgress={handleResetDemoConfirm}
              />
            )}
          </motion.main>
          </AnimatePresence>

          {/* 5-SLOT FLOATING MOBILE DOCK WITH ELEVATED CENTER RANKOS ORB + QUICK LAUNCH SHEET */}
          {!isAdminMode && (
            <>
              <UltraMobileDock
                navTabs={NAV_TABS}
                activeTab={activeTab}
                selectedExamId={selectedExamId}
                specialView={specialView}
                mistakesCount={appState.mistakes.length}
                isDark={isDark}
                tUi={tUi}
                quickMenuOpen={quickLaunchOpen}
                onToggleQuickMenu={() => setQuickLaunchOpen((v) => !v)}
                onSelectTab={(tabId) => {
                  clearOverlayViews();
                  setQuickLaunchOpen(false);
                  setActiveTab(tabId);
                }}
              />
              <UltraQuickLaunchSheet
                open={quickLaunchOpen}
                onClose={() => setQuickLaunchOpen(false)}
                isDark={isDark}
                unfinishedTest={unfinishedTest}
                mistakesCount={appState.mistakes.length}
                onResumeUnfinished={() => {
                  if (!unfinishedTest) return;
                  const t = appState.tests.find((x) => x.id === unfinishedTest.testId);
                  if (t) startTestSession(t, unfinishedTest.mode || 'timed', 'home', unfinishedTest);
                }}
                onLaunchBlitz={() => { clearOverlayViews(); setSpecialView('blitz'); }}
                onOpenFocus={() => { clearOverlayViews(); setSpecialView('focus'); }}
                onGoRevise={() => { clearOverlayViews(); setActiveTab('revise'); }}
                onOpenLeaderboard={() => { clearOverlayViews(); setSpecialView('leaderboard'); }}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
              />
            </>
          )}

          {/* UPPER-LEFT FULL SLIDE-OUT LIQUID-GLASS NAVIGATION DRAWER */}
          {isDrawerOpen && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex"
              onClick={() => setIsDrawerOpen(false)}
            >
              <aside
                className="drawer-slide frosted-modal rounded-l-none rounded-r-[32px] w-[310px] max-w-[86vw] h-full flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top Profile + XP Tier Strip */}
                <div className="navy-card rounded-none rounded-tr-[28px] p-5 space-y-3 shrink-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { setIsDrawerOpen(false); setShowAvatarPicker(true); }}
                      className="flex items-center gap-3 min-w-0 text-left group"
                      title="Change Character Avatar"
                    >
                      <div className="relative shrink-0">
                        <CharacterAvatar avatarId={appState.avatarId} size={46} fallbackInitial={appState.user.photoInitial} />
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E5BA69] border border-[#07080D] flex items-center justify-center text-[#090A0D]">
                          <Edit3 size={9} />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-white truncate group-hover:text-[#F8E1A6] transition-colors">{appState.user.displayName}</p>
                        <p className="text-[11px] text-[#B6AFA3] truncate">{appState.user.email}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDrawerOpen(false)}
                      className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 hover:bg-white/20"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#E5BA69] font-mono-num">
                      LVL {rankTier.level} • {rankTier.name} • {(appState.xp || 0).toLocaleString()} XP
                    </span>
                    <span className="bg-[#E5BA69]/20 text-[#F8E1A6] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 font-mono-num">
                      <Flame size={11} /> {appState.streakDays}d
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(8, rankTier.progress)}%`,
                        background: 'linear-gradient(90deg, #B6822A, #E5BA69, #FFF0C2)'
                      }}
                    />
                  </div>
                </div>

                {/* Scrollable Drawer Sections */}
                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                  {/* Section 1: Study Hub */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Study Hub</p>
                    {[
                      { label: 'Home Dashboard', icon: Home, onClick: () => { clearOverlayViews(); setActiveTab('home'); } },
                      { label: `All Exams (${appState.exams.length} Govt, NEET & JEE)`, icon: Compass, onClick: () => { clearOverlayViews(); setActiveTab('exams'); } },
                      { label: 'Mock Tests', icon: Play, onClick: () => { clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('mock'); } },
                      { label: 'PYQ Vault', icon: BookOpen, onClick: () => { clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('pyq'); } },
                      { label: 'Short Notes Library', icon: FileText, onClick: () => { clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('notes'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className="w-full px-3 py-2.5 rounded-[14px] flex items-center gap-3 text-xs font-bold text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)] transition-colors"
                        >
                          <Icon size={16} className="text-[var(--rk-terracotta)] shrink-0" />
                          <span className="truncate">{row.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 2: Power Tools & Revision */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider opacity-55">Power Tools &amp; Revision</p>
                    {[
                      { label: 'Mistake Vault', icon: AlertTriangle, badge: appState.mistakes.length > 0 ? String(appState.mistakes.length) : null, onClick: () => { clearOverlayViews(); setActiveTab('revise'); setReviseSegment('mistakes'); } },
                      { label: '3D Formula Flashcards', icon: Layers, onClick: () => { clearOverlayViews(); setActiveTab('revise'); setReviseSegment('flashcards'); } },
                      { label: '60-Sec Speed Blitz', icon: Zap, badge: 'FUN', onClick: () => { clearOverlayViews(); setSpecialView('blitz'); } },
                      { label: 'Focus Timer (Pomodoro)', icon: Timer, onClick: () => { clearOverlayViews(); setSpecialView('focus'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs font-bold transition-colors ${isDark ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-blue-50/90 text-slate-700'}`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={16} className="text-sky-500 shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.badge && (
                            <span className="pill-mint text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0">{row.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 3: Progress & Community */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider opacity-55">Progress &amp; Community</p>
                    <button
                      type="button"
                      onClick={() => { clearOverlayViews(); setActiveTab('insights'); }}
                      className={`w-full px-3 py-2.5 rounded-2xl flex items-center gap-3 text-xs font-bold transition-colors ${isDark ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-blue-50/90 text-slate-700'}`}
                    >
                      <BarChart3 size={16} className="text-indigo-500 shrink-0" />
                      <span>Performance Insights</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { clearOverlayViews(); setSpecialView('leaderboard'); }}
                      className={`w-full px-3 py-2.5 rounded-2xl flex items-center gap-3 text-xs font-bold transition-colors ${isDark ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-blue-50/90 text-slate-700'}`}
                    >
                      <Trophy size={16} className="text-amber-500 shrink-0" />
                      <span>Weekly Rankers Leaderboard</span>
                    </button>
                    {pushStatus !== 'unsupported' && (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={handleTogglePushNotifications}
                        className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs font-bold transition-colors ${isDark ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-blue-50/90 text-slate-700'}`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          {pushStatus === 'subscribed' ? (
                            <Bell size={16} className="text-emerald-500 shrink-0" />
                          ) : (
                            <BellOff size={16} className="text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">Exam &amp; Mock Alerts</span>
                        </span>
                        <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          pushStatus === 'subscribed' ? 'pill-mint' : pushStatus === 'denied' ? 'pill-coral' : 'pill-ice'
                        }`}>
                          {pushBusy ? '...' : pushStatus === 'subscribed' ? 'ON' : pushStatus === 'denied' ? 'BLOCKED' : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Section 4: STRICTLY OWNER ONLY */}
                  {isOwner && (
                    <div className="space-y-1.5 pt-1">
                      <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider opacity-55">Owner Controls</p>
                      <button
                        type="button"
                        onClick={() => {
                          clearOverlayViews();
                          setIsAdminMode(true);
                        }}
                        className="btn-liquid-blue w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                      >
                        <Shield size={15} />
                        <span>Open Admin Studio</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Drawer Bottom Footer */}
                <div className={`p-3.5 border-t space-y-2 shrink-0 ${isDark ? 'border-slate-700/60' : 'border-slate-200/80'}`}>
                  {!isInstalledPwa && (
                    <button
                      type="button"
                      onClick={() => { setIsDrawerOpen(false); handleInstallApp(); }}
                      className="btn-liquid-blue w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                    >
                      <Smartphone size={14} />
                      <span>Install RANKOS App</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="tactile-btn py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      {isDark ? <Sun size={13} className="text-amber-300" /> : <Moon size={13} />}
                      <span>{isDark ? 'Light' : 'Dark'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleUiLang}
                      className="tactile-btn py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <Globe size={13} className="text-blue-500" />
                      <span>{uiLang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestSignOut}
                    className="tactile-btn w-full py-2.5 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* GOOGLE ACCOUNT PICKER MODAL */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md">
          <div className="modal-pop frosted-modal w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => {
                setShowGoogleModal(false);
                setCustomEmailError('');
              }}
              className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center absolute top-4 right-4"
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 rounded-full bg-white shadow flex items-center justify-center">
                <GoogleGIcon />
              </div>
              <div>
                <h3 className="text-lg font-extrabold">Choose an account</h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>to continue to {APP_NAME}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => handleLogin(OWNER_EMAIL)}
                className="w-full p-3.5 rounded-2xl tactile-btn flex items-center gap-3 text-left"
              >
                <div className="w-10 h-10 rounded-full btn-liquid-blue flex items-center justify-center text-sm font-extrabold shrink-0">P</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold truncate">Pushpendra Singh</p>
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">Owner</span>
                  </div>
                  <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{OWNER_EMAIL}</p>
                </div>
                <ChevronRight size={16} className="text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleLogin('aspirant.demo@gmail.com')}
                className="w-full p-3.5 rounded-2xl tactile-btn flex items-center gap-3 text-left"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center text-sm font-extrabold shrink-0">A</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold truncate">Demo Aspirant</p>
                    <span className="pill-mint text-[10px] font-bold px-2 py-0.5 rounded-full">Student</span>
                  </div>
                  <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>aspirant.demo@gmail.com</p>
                </div>
                <ChevronRight size={16} className="text-slate-400 shrink-0" />
              </button>

              <div className={`pt-3 mt-3 border-t ${isDark ? 'border-slate-700/60' : 'border-slate-200/80'}`}>
                <label className={`block text-xs font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Or test any custom email
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={customEmailInput}
                    onChange={(e) => {
                      setCustomEmailInput(e.target.value);
                      setCustomEmailError('');
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(customEmailInput); }}
                    placeholder="name@example.com"
                    className="tactile-input flex-1 rounded-full px-4 py-2.5 text-sm"
                  />
                  <button type="button" onClick={() => handleLogin(customEmailInput)} className="btn-liquid-blue px-4 py-2.5 text-xs">
                    Continue
                  </button>
                </div>
                {customEmailError && <p className="text-xs text-rose-500 font-semibold mt-1.5 pl-2">{customEmailError}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TARGET EXAM PICKER MODAL */}
      {showTargetPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md">
          <div className="modal-pop frosted-modal w-full max-w-md p-5 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold">Select Target Exam</h3>
              <button type="button" onClick={() => setShowTargetPicker(false)} className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center">
                <X size={15} />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pr-1">
              {appState.exams.filter((e) => e.status === 'LIVE' || e.status === 'BETA').map((exam) => {
                const selected = exam.id === appState.targetExamId;
                return (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => {
                      setAppState((prev) => ({ ...prev, targetExamId: exam.id, hasSelectedExam: true }));
                      setShowTargetPicker(false);
                      showToast(`Target exam set to ${exam.name}`, 'success');
                    }}
                    className={`w-full p-3.5 rounded-2xl flex items-center justify-between transition-all ${
                      selected ? 'btn-liquid-blue text-white' : 'tactile-btn text-left'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold">{exam.name}</p>
                      <p className={`text-xs ${selected ? 'text-sky-100' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {exam.fullName}
                      </p>
                    </div>
                    {selected && <CheckCircle2 size={18} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* GENERIC IN-PAGE CONFIRMATION MODAL */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md">
          <div className="modal-pop frosted-modal w-full max-w-sm p-6">
            <h3 className="text-lg font-extrabold mb-1.5">{confirmDialog.title}</h3>
            <p className={`text-sm mb-5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{confirmDialog.message}</p>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setConfirmDialog(null)} className="tactile-btn px-4 py-2 rounded-full text-sm font-semibold">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className={`px-5 py-2 rounded-full text-sm font-bold text-white ${
                  confirmDialog.danger ? 'bg-gradient-to-b from-rose-500 to-rose-600 shadow-lg shadow-rose-500/35' : 'btn-liquid-blue'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DPDP COMPLIANCE: PRIVACY POLICY & TERMS MODAL */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md">
          <div className="modal-pop frosted-modal w-full max-w-lg max-h-[82vh] flex flex-col p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Scale size={16} className="text-blue-600" />
                <span>{legalModal === 'privacy' ? 'Privacy Policy (DPDP Compliant)' : 'Terms of Service'}</span>
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} aria-label="Close" className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center"><X size={15} /></button>
            </div>
            <div className={`overflow-y-auto text-xs leading-relaxed space-y-3 pr-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {legalModal === 'privacy' ? (
                <>
                  <p><strong>1. Data We Collect:</strong> When you sign in with Google, RANKOS stores your name, email, profile photo URL, selected target exam, test attempts, XP, saved mistakes, and bookmarks in Google Firebase (Mumbai region — asia-south1).</p>
                  <p><strong>2. Purpose:</strong> Your data is used solely to sync your exam preparation progress across devices and power the optional Weekly Rankers leaderboard. We never sell or share your personal data with third-party advertisers.</p>
                  <p><strong>3. Your Rights (India DPDP Act):</strong> You can export a complete copy of your data (.json) or permanently erase your entire account &amp; cloud profile anytime from <strong>Insights → Account &amp; Privacy</strong>.</p>
                  <p><strong>4. Contact:</strong> For data requests, email <strong>pushpendrasinghnitharwal@gmail.com</strong>.</p>
                </>
              ) : (
                <>
                  <p><strong>1. Educational Purpose:</strong> RANKOS is an independent exam preparation platform for Indian Government Exams, NEET, and JEE. It is not affiliated with SSC, IBPS, RRB, NTA, UPSC, or AAI.</p>
                  <p><strong>2. Fair Use:</strong> Automated scraping, attempting to manipulate leaderboard scores, or abusing database APIs may result in account suspension.</p>
                  <p><strong>3. Content Accuracy:</strong> While every PYQ and short trick is curated carefully, always verify official exam notifications and answer keys on respective government portals.</p>
                </>
              )}
            </div>
            <div className="pt-4 mt-2 flex justify-end">
              <button type="button" onClick={() => setLegalModal(null)} className="btn-liquid-blue px-5 py-2 text-xs">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* iOS SAFARI INSTALL GUIDE MODAL */}
      {showIosInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md">
          <div className="modal-pop frosted-modal w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Smartphone size={16} className="text-blue-600" />
                <span>Install RANKOS on iPhone</span>
              </h3>
              <button type="button" onClick={() => setShowIosInstallModal(false)} aria-label="Close" className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center"><X size={15} /></button>
            </div>
            <ol className={`text-xs space-y-2.5 list-decimal pl-4 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              <li>Open this site in <strong>Safari</strong> browser.</li>
              <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom bar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
            </ol>
            <div className="flex justify-end pt-1">
              <button type="button" onClick={() => setShowIosInstallModal(false)} className="btn-liquid-blue px-5 py-2 text-xs">Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* CHARACTER AVATAR PICKER MODAL */}
      {showAvatarPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md" onClick={() => setShowAvatarPicker(false)}>
          <div className="modal-pop frosted-modal w-full max-w-md max-h-[84vh] flex flex-col p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3 shrink-0">
              <div>
                <h3 className="text-base font-extrabold">Choose Your Character</h3>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Displayed on your Profile, Drawer &amp; Leaderboard</p>
              </div>
              <button type="button" onClick={() => setShowAvatarPicker(false)} className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center">
                <X size={15} />
              </button>
            </div>
            <div className="overflow-y-auto grid grid-cols-2 gap-2.5 pr-1 py-1">
              {CHARACTER_AVATARS.map((av) => {
                const selected = (appState.avatarId || 'sky_fox') === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => handleSelectAvatar(av.id)}
                    className={`p-3 rounded-2xl flex items-center gap-3 text-left transition-all ${
                      selected ? 'pill-ice ring-2 ring-blue-500 shadow-md' : 'tactile-btn hover:scale-[1.01]'
                    }`}
                  >
                    <CharacterAvatar avatarId={av.id} size={46} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold truncate">{av.name}</p>
                      <p className={`text-[10px] font-semibold truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{av.title}</p>
                    </div>
                    {selected && <CheckCircle2 size={15} className="text-blue-600 dark:text-sky-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RAYCAST / SPOTLIGHT ⌘K COMMAND PALETTE */}
      <UltraCommandPalette
        open={showQuickSearch}
        onClose={() => setShowQuickSearch(false)}
        exams={appState.exams}
        tests={appState.tests}
        notes={appState.notes}
        targetExam={targetExam}
        isDark={isDark}
        examChapterRegistry={EXAM_CHAPTER_REGISTRY}
        getTestQuestionCount={getTestQuestionCount}
        onJumpExam={(examId) => {
          clearOverlayViews();
          const ex = appState.exams.find((e) => e.id === examId);
          if (ex && (ex.status === 'LIVE' || ex.status === 'BETA')) {
            setSelectedExamId(examId);
            setExamInnerTab('mock');
          } else {
            setActiveTab('exams');
          }
        }}
        onJumpChapter={(examId) => {
          clearOverlayViews();
          setSelectedExamId(examId);
          setExamInnerTab('mock');
          setExamInitialFolder('chapter');
        }}
        onStartTest={(test, mode) => {
          clearOverlayViews();
          startTestSession(test, mode, 'home');
        }}
        onJumpTool={(tool, payload) => {
          clearOverlayViews();
          if (tool === 'revise') setActiveTab('revise');
          else if (tool === 'note' && payload) {
            setSelectedExamId(payload.examId);
            setExamInnerTab('notes');
            setActiveNoteId(payload.noteId);
          } else {
            setSpecialView(tool);
          }
        }}
      />

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-[20px] rk-glass-dock flex items-center gap-2 rk-caption font-bold"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                toast.type === 'success'
                  ? 'var(--rk-success)'
                  : toast.type === 'error'
                    ? 'var(--rk-danger)'
                    : 'var(--rk-action)'
            }}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
    </MotionConfig>
  );
}

// ================================================================
// SCREEN 1: ULTRA-CLEAN LIQUID-GLASS LOGIN SCREEN (ZERO QUIZ)
// ================================================================
function CleanLoginScreen({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  signingIn = false,
  showDemoFallback = false,
  onOpenDemoPicker,
  onOpenLegal
}) {
  return (
    <div className="login-canvas min-h-[100dvh] flex flex-col justify-between relative overflow-hidden">
      {/* Architectural Top Bar */}
      <header className="w-full border-b border-[var(--rk-border)] bg-[var(--rk-surface-1)]/80 backdrop-blur-md">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[12px] app-squircle flex items-center justify-center">
              <RankosEmblem size={18} uid="topmark" isDark={isDark} />
            </div>
            <span className="font-display text-[15px] font-bold tracking-[-0.02em]">
              RANK<span className="text-[var(--rk-action-ink)]">OS</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light or Dark Theme"
            className="w-10 h-10 rounded-[12px] tactile-btn flex items-center justify-center"
          >
            {isDark ? <Sun size={17} className="text-[var(--rk-gold)]" /> : <Moon size={17} className="text-[var(--rk-action-ink)]" />}
          </button>
        </div>
      </header>

      {/* Editorial Split Product Stage */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Architectural Rank Conduit Showcase ("Kitna upar gaya main?") */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={RK_SPRINGS.layout}
            className="lg:col-span-7 rk-glass-hero p-6 sm:p-8 space-y-6 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num rk-caption font-bold px-2.5 py-1 rounded-[12px] bg-white/10 text-[#F3D999]">
                NEET · JEE · SSC · SBI · AAI JE ATC
              </span>
              <span className="font-mono-num rk-caption text-white/60">28+ Exams</span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-[32px] sm:text-[40px] leading-[1.08] tracking-[-0.03em] font-bold text-white">
                Kitna upar gaya main?
              </h1>
              <p className="rk-body-lg text-white/75 max-w-lg">
                Zero-distraction bilingual CBT mocks, weightage-first chapter ladders, KaTeX formula flashcards, and a live Rank Journey spine that rises with every mark.
              </p>
            </div>

            {/* Live Signature Rank Conduit Preview */}
            <div className="rounded-[20px] bg-white/[0.05] border border-white/10 p-4 sm:p-5">
              <RankConduit xp={1120} variant="profile" onDark isDark />
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-[12px] bg-white/[0.05] border border-white/10 p-3">
                <p className="font-mono-num text-[18px] font-bold text-white">120-Q</p>
                <p className="rk-caption text-white/60">Calm CBT Engine</p>
              </div>
              <div className="rounded-[12px] bg-white/[0.05] border border-white/10 p-3">
                <p className="font-mono-num text-[18px] font-bold text-[#F3D999]">EN · हिं</p>
                <p className="rk-caption text-white/60">Instant Switch</p>
              </div>
              <div className="rounded-[12px] bg-white/[0.05] border border-white/10 p-3">
                <p className="font-mono-num text-[18px] font-bold text-white">5-Set</p>
                <p className="rk-caption text-white/60">Weightage Path</p>
              </div>
            </div>
          </motion.div>

          {/* Right: Crisp Sign-In Surface */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={RK_SPRINGS.layout}
            className="lg:col-span-5 rk-surface p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-[12px] app-squircle flex items-center justify-center mb-4">
                <RankosEmblem size={28} uid="hero" isDark={isDark} />
              </div>
              <h2 className="rk-display-sm">Start your climb</h2>
              <p className="rk-body text-[var(--rk-muted)]">
                Sync mocks, PYQ progress, Mistake Vault, and streaks seamlessly across phone and laptop.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={signingIn}
                onClick={onGoogleSignIn}
                className="group rk-btn-primary w-full min-h-[52px] px-3 flex items-center justify-between gap-2 disabled:opacity-75"
              >
                <span className="w-9 h-9 rounded-[12px] bg-white flex items-center justify-center shrink-0">
                  {signingIn ? <Loader2 size={17} className="animate-spin text-[#6352F5]" /> : <GoogleGIcon />}
                </span>
                <span className="flex-1 text-center rk-body-lg font-bold whitespace-nowrap">
                  {signingIn ? 'Signing in...' : 'Continue with Google'}
                </span>
                <span className="w-8 h-8 rounded-[12px] bg-white/15 flex items-center justify-center shrink-0">
                  <ArrowRight size={16} />
                </span>
              </button>

              {showDemoFallback && (
                <button
                  type="button"
                  onClick={onOpenDemoPicker}
                  className="tactile-btn w-full min-h-[48px] px-4 rounded-[12px] rk-body font-bold text-[var(--rk-action-ink)] border-[var(--rk-action-border)] flex items-center justify-center gap-2"
                >
                  <Play size={15} fill="currentColor" />
                  <span>Explore Live Demo (No Sign-In)</span>
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--rk-border)] flex items-center justify-between rk-caption text-[var(--rk-muted)]">
              <span>DPDP Compliant · Free core mocks</span>
              <span className="font-mono-num font-bold text-[var(--rk-ink)]">60fps</span>
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 text-center pt-2">
        <p className={`text-[10px] font-extrabold tracking-[0.24em] uppercase opacity-65 ${isDark ? 'text-amber-200/80' : 'text-slate-600'}`}>
          FOCUS &nbsp;•&nbsp; DISCIPLINE &nbsp;•&nbsp; RANK UP
        </p>
        {onOpenLegal && (
          <div className="mt-2 flex items-center justify-center gap-3 text-[11px] font-semibold opacity-70">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:underline">Privacy Policy</button>
            <span>•</span>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:underline">Terms</button>
          </div>
        )}
      </footer>
    </div>
  );
}

// ================================================================
// SCREEN 1B: FIRST-TIME TARGET EXAM ONBOARDING SCREEN
// ================================================================
function ExamOnboardingScreen({
  user,
  exams,
  tests,
  notes,
  userVotes,
  isOwner,
  isDark,
  onToggleTheme,
  onVote,
  onConfirmExam,
  onOpenAdmin,
  onSignOut
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All');

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exams
      .filter((ex) => (category === 'All' ? true : ex.category === category))
      .filter((ex) =>
        !q ? true : ex.name.toLowerCase().includes(q) || ex.fullName.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q)
      );
  }, [exams, searchQuery, category]);

  const liveExams = useMemo(
    () => filteredExams.filter((ex) => ex.status === 'LIVE' || ex.status === 'BETA'),
    [filteredExams]
  );

  const comingSoonExams = useMemo(
    () => filteredExams.filter((ex) => ex.status === 'COMING_SOON').sort((a, b) => b.votes - a.votes),
    [filteredExams]
  );

  const selectedExam = exams.find((e) => e.id === selectedId) || null;

  return (
    <div className="login-canvas min-h-[100dvh] flex flex-col relative overflow-x-hidden">
      {/* Architectural Top Bar */}
      <header className="sticky top-0 z-30 rk-glass-dock border-x-0 border-t-0 rounded-none">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[12px] app-squircle flex items-center justify-center">
              <RankosEmblem size={18} uid="onboard" isDark={isDark} />
            </div>
            <span className="font-display text-[15px] font-bold tracking-[-0.02em]">
              RANK<span className="text-[var(--rk-action-ink)]">OS</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isOwner && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="pill-ice min-h-[36px] px-3 rounded-[12px] rk-caption font-bold flex items-center gap-1"
              >
                <Shield size={13} />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Theme"
              className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center"
            >
              {isDark ? <Sun size={15} className="text-[var(--rk-gold)]" /> : <Moon size={15} className="text-[var(--rk-action-ink)]" />}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign Out"
              className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center text-[var(--rk-danger-ink)]"
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pt-6 pb-32 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={RK_SPRINGS.layout}
          className="space-y-1.5"
        >
          <h1 className="rk-display-md">
            Hi {user.firstName}, pick your target exam
          </h1>
          <p className="rk-body text-[var(--rk-muted)] max-w-lg">
            Your mocks, PYQ ladders, and daily sprints adapt immediately. You can switch anytime from the top bar.
          </p>
        </motion.div>

        {/* Search & Category Chips */}
        <div className="space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search NEET UG, JEE Main, SSC CGL, SBI PO, RRB NTPC, AAI JE..."
              aria-label="Search target exam"
              className="rk-input w-full min-h-[48px] pl-11 pr-4 rk-body"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {EXAM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 ${
                  category === cat ? 'rk-btn-primary' : 'tactile-btn'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Live & Ready Exams Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px] font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--rk-success)]" />
              <span>Ready to practice ({liveExams.length})</span>
            </h2>
            <span className="rk-caption text-[var(--rk-muted)]">Tap to select</span>
          </div>

          {liveExams.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {liveExams.map((exam) => {
                const isSelected = selectedId === exam.id;
                const testCount = tests.filter((t) => t.exam_id === exam.id).length;
                const noteCount = notes.filter((n) => n.exam_id === exam.id).length;
                return (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => setSelectedId(exam.id)}
                    className={`rk-surface p-4 sm:p-5 text-left flex flex-col justify-between gap-3.5 transition-colors ${
                      isSelected ? 'border-2 border-[var(--rk-action)] bg-[var(--rk-action-soft)]/40' : 'hover:bg-[var(--rk-surface-2)]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rk-pill-neutral rk-caption font-semibold px-2.5 py-0.5 rounded-[12px]">
                          {exam.category}
                        </span>
                        {isSelected ? (
                          <span className="w-6 h-6 rounded-full bg-[var(--rk-action)] text-white flex items-center justify-center shrink-0">
                            <Check size={13} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="pill-mint rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                            {exam.status}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-[19px] font-bold tracking-tight pt-0.5">{exam.name}</h3>
                      <p className="rk-caption text-[var(--rk-muted)] line-clamp-1">
                        {exam.fullName}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-[var(--rk-border)] flex items-center justify-between rk-caption font-bold">
                      <span className="font-mono-num text-[var(--rk-muted)]">{testCount} Tests · {noteCount} Notes</span>
                      <span className={isSelected ? 'text-[var(--rk-action-ink)]' : 'text-[var(--rk-muted)]'}>
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rk-surface p-6 text-center rk-body text-[var(--rk-muted)]">
              No live exams match this filter yet. Try &ldquo;All&rdquo; or back an upcoming exam below.
            </div>
          )}
        </section>

        {/* Community Unlock Queue */}
        {comingSoonExams.length > 0 && (
          <section className="space-y-3 pt-1">
            <h2 className="font-display text-[16px] font-bold text-[var(--rk-muted)]">
              Community Unlock Queue ({comingSoonExams.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {comingSoonExams.slice(0, searchQuery.trim() || category !== 'All' ? 30 : 6).map((exam) => {
                const hasVoted = userVotes.includes(exam.id);
                return (
                  <div key={exam.id} className="rk-surface p-3.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="rk-body font-bold truncate">{exam.name}</p>
                      <p className="font-mono-num rk-caption text-[var(--rk-muted)] truncate">
                        {exam.category} · {exam.votes} votes
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={hasVoted}
                      onClick={() => onVote(exam.id)}
                      className={`min-h-[36px] px-3 rounded-[12px] rk-caption font-bold flex items-center gap-1 shrink-0 ${
                        hasVoted ? 'rk-pill-gold cursor-default' : 'tactile-btn text-[var(--rk-action-ink)]'
                      }`}
                    >
                      {hasVoted ? <Check size={12} strokeWidth={3} /> : <ThumbsUp size={12} />}
                      <span>{hasVoted ? 'Backed' : 'Vote'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Bottom Continue Bar */}
      <div className="fixed bottom-3 inset-x-3 z-30">
        <div className="max-w-md mx-auto rk-glass-dock rounded-[20px] p-2">
          <button
            type="button"
            disabled={!selectedExam}
            onClick={() => selectedExam && onConfirmExam(selectedExam.id)}
            className={`w-full min-h-[50px] px-5 rounded-[12px] flex items-center justify-center gap-2 rk-body-lg font-bold transition-colors ${
              selectedExam
                ? 'rk-btn-primary'
                : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] cursor-not-allowed'
            }`}
          >
            <span className="whitespace-nowrap truncate">
              {selectedExam ? `Continue with ${selectedExam.name}` : 'Select an Exam to Continue'}
            </span>
            {selectedExam && <ArrowRight size={16} className="shrink-0" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ================================================================
// SCREEN A: SMART BENTO HOME DASHBOARD
// ================================================================
function HomeScreen({
  appState,
  setAppState,
  targetExam,
  rankTier,
  isDark,
  onOpenExam,
  onStartTest,
  onViewAttempt,
  onGoRevise,
  onLaunchBlitz,
  onOpenLeaderboard,
  onOpenFocus,
  onOpenAvatarPicker,
  globalAnnouncement,
  onDismissAnnouncement,
  tUi,
  unfinishedTest,
  onResumeUnfinished,
  onDiscardUnfinished,
  showInstallBanner,
  onInstallApp,
  onDismissInstallBanner,
  onAllGoalsCelebration
}) {
  const { user, attempts, tests, notes, dailyGoals, streakDays, gkCapsules = INITIAL_GK_CAPSULES, examDates = {} } = appState;
  const [gkIndex, setGkIndex] = useState(0);
  const [editingDate, setEditingDate] = useState(false);
  const [dateDraft, setDateDraft] = useState(examDates[targetExam.id] || '');
  const [sprintExpanded, setSprintExpanded] = useState(false);

  const daysLeft = useMemo(() => {
    const raw = examDates[targetExam.id];
    if (!raw) return null;
    const diff = Math.ceil((new Date(raw).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? diff : 0;
  }, [examDates, targetExam.id]);

  const stats = useMemo(() => {
    const latest = attempts[0];
    const todayKey = getLocalDateKey();
    const totalSolved = attempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const solvedToday = attempts
      .filter((a) => a.date && getLocalDateKey(new Date(a.date)) === todayKey)
      .reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0);
    const accuracy = latest ? latest.accuracy : 0;
    const latestScorePct = latest ? Math.max(0, Math.round((latest.score / Math.max(1, latest.maxScore)) * 100)) : null;
    const bestScorePct = attempts.length > 0
      ? Math.max(...attempts.map((a) => Math.max(0, Math.round((a.score / Math.max(1, a.maxScore)) * 100))))
      : null;
    const trend = [...attempts]
      .slice(0, 7)
      .reverse()
      .map((a, idx) => ({
        name: `M${idx + 1}`,
        score: Math.max(0, Math.round((a.score / Math.max(1, a.maxScore)) * 100))
      }));
    return { accuracy, totalSolved, solvedToday, latestScorePct, bestScorePct, trend };
  }, [attempts]);

  const examTests = tests.filter((t) => t.exam_id === targetExam.id);
  const examNotes = notes.filter((n) => n.exam_id === targetExam.id);
  const mocksOnly = useMemo(() => examTests.filter((t) => t.category === 'Mock'), [examTests]);
  const fullPyqs = useMemo(() => examTests.filter((t) => t.category === 'PYQ' && !isSubjectWisePyq(t)).sort(compareFullPyqs), [examTests]);
  const subjPyqs = useMemo(() => examTests.filter((t) => isSubjectWisePyq(t)).sort(compareSubjectWisePyqs), [examTests]);

  const carouselItems = useMemo(() => {
    const firstSetPerSubject = [];
    const seenSubj = new Set();
    subjPyqs.forEach((t) => {
      if (!seenSubj.has(t.subject)) {
        seenSubj.add(t.subject);
        firstSetPerSubject.push(t);
      }
    });
    const combined = [...mocksOnly.slice(0, 4), ...fullPyqs.slice(0, 6), ...firstSetPerSubject.slice(0, 4)];
    const prioritized = [...combined].sort((a, b) => {
      const aDone = attempts.some((x) => x.testId === a.id) ? 1 : 0;
      const bDone = attempts.some((x) => x.testId === b.id) ? 1 : 0;
      return aDone - bDone;
    }).slice(0, 8);

    return prioritized.map((t) => {
      const isSubj = isSubjectWisePyq(t);
      const summary = getTestAttemptSummary(t.id, attempts);
      const mk = getEffectiveMarking(t);
      return {
        id: t.id,
        type: t.category === 'Mock' ? 'mock' : isSubj ? 'drill' : 'pyq',
        badge: t.category === 'Mock' ? 'Mock Test' : isSubj ? `${t.subject} PYQ` : 'Full PYQ',
        title: formatCleanTestTitle(t.title, targetExam.name),
        meta: `${getTestQuestionCount(t)} Qs • ${t.duration_minutes}m • +${mk.positive}/${mk.negative > 0 ? `-${mk.negative}` : 'No Neg'}`,
        summary,
        test: t
      };
    });
  }, [mocksOnly, fullPyqs, subjPyqs, attempts, targetExam.name]);

  const doneCount = dailyGoals.filter((g) => g.done).length;
  const allGoalsDone = doneCount === dailyGoals.length && dailyGoals.length > 0;
  const nextGoal = dailyGoals.find((g) => !g.done) || null;
  const equippedBadge = ACHIEVEMENT_BADGES.find((b) => b.id === appState.equippedBadgeId);
  const isHi = appState.uiLang === 'hi';
  const streakAtRisk = streakDays > 0 && stats.solvedToday === 0;
  const trendStroke = isDark ? '#B3A9FF' : '#6352F5';

  const toggleGoal = (goalId) => {
    setAppState((prev) => {
      const nextGoals = prev.dailyGoals.map((g) => (g.id === goalId ? { ...g, done: !g.done } : g));
      const wasDone = prev.dailyGoals.every((g) => g.done);
      const nowDone = nextGoals.every((g) => g.done);
      if (!wasDone && nowDone) {
        setTimeout(() => onAllGoalsCelebration(), 60);
      }
      return { ...prev, dailyGoals: nextGoals, dailyGoalsDate: getLocalDateKey() };
    });
  };

  const handleGoalAction = (goalId) => {
    if (goalId === 'g1') onOpenExam(targetExam.id, 'pyq', 'full');
    else if (goalId === 'g2') onOpenExam(targetExam.id, 'notes', null);
    else onGoRevise();
  };

  const heroMode = unfinishedTest ? 'resume' : !allGoalsDone ? 'sprint' : 'countdown';
  const unfinishedAnswered = unfinishedTest && unfinishedTest.answers ? Object.keys(unfinishedTest.answers).length : 0;
  const nextRecommended = carouselItems[0] || null;

  return (
    <div className="space-y-5">
      {/* 1. QUIET IDENTITY HEADER */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenAvatarPicker}
            aria-label="Change Character Avatar"
            className="relative shrink-0 rounded-full focus-visible:outline-none"
          >
            <CharacterAvatar avatarId={appState.avatarId} size={44} fallbackInitial={user.photoInitial} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-[18px] sm:text-[20px] font-bold tracking-tight truncate">
                {getGreetingPrefix()}, {user.firstName}
              </h1>
              {equippedBadge && (
                <span className="rk-pill-gold text-[11px] font-bold px-2 py-0.5 rounded-[12px] inline-flex items-center gap-1">
                  <BadgeGlyph icon={equippedBadge.icon} size={11} />
                  <span>{equippedBadge.name}</span>
                </span>
              )}
            </div>
            <p className="rk-caption text-[var(--rk-muted)] truncate">
              {streakAtRisk
                ? (isHi ? `${streakDays} दिन की स्ट्रीक बचाने के लिए 1 प्रश्न हल करें` : `Solve 1 question today to protect your ${streakDays}d streak`)
                : `${targetExam.name} · ${rankTier.name}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          aria-label={`${streakDays} day study streak. Open Leaderboard`}
          className={`min-h-[40px] px-3 rounded-[12px] font-mono-num rk-caption font-bold flex items-center gap-1.5 shrink-0 ${
            streakDays > 0 ? 'rk-pill-gold' : 'rk-pill-neutral'
          }`}
        >
          <Flame size={14} />
          <span>{streakDays}d</span>
        </button>
      </div>

      {/* Live Owner Broadcast Announcement */}
      {globalAnnouncement && globalAnnouncement.message && (
        <div className="rk-surface p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
              globalAnnouncement.tone === 'amber' ? 'rk-pill-gold' : globalAnnouncement.tone === 'mint' ? 'pill-mint' : 'pill-ice'
            }`}>
              <Megaphone size={15} />
            </span>
            <p className="rk-body font-semibold leading-snug">{globalAnnouncement.message}</p>
          </div>
          <button
            type="button"
            onClick={onDismissAnnouncement}
            aria-label="Dismiss announcement"
            className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Installable App Banner */}
      {showInstallBanner && (
        <div className="rk-surface p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] pill-ice flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </div>
            <div className="min-w-0">
              <p className="rk-body font-bold truncate">Install RANKOS App</p>
              <p className="rk-caption text-[var(--rk-muted)] truncate">Fast offline launch &amp; full-screen CBT</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={onInstallApp} className="rk-btn-primary min-h-[40px] px-4 rk-caption">Install</button>
            <button type="button" onClick={onDismissInstallBanner} aria-label="Dismiss install banner" className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 2. ONE HERO DECISION — COMMANDING DARK ARCHITECTURAL STAGE (THE ONLY GLASS HERO ON HOME) */}
      <section className="rk-glass-hero p-5 sm:p-7 space-y-5 text-white">
        {heroMode === 'resume' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="bg-rose-500/20 text-rose-200 border border-rose-400/35 rk-caption font-bold px-2.5 py-1 rounded-[12px]">
                In progress · CBT
              </span>
              <span className="font-mono-num rk-caption font-semibold text-white/70">
                {unfinishedAnswered} answered
              </span>
            </div>
            <div className="space-y-1.5">
              <h2 className="rk-display-md text-white">
                {unfinishedTest.testTitle || 'Active CBT Session'}
              </h2>
              <p className="rk-body text-white/70">
                {isHi
                  ? 'आपका टाइमर और उत्तर सुरक्षित हैं। जहाँ छोड़ा था, वहीं से जारी रखें।'
                  : 'Your timer and answers are safe. Pick up right where you paused.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={RK_SPRINGS.tap}
                onClick={onResumeUnfinished}
                className="rk-btn-primary min-h-[48px] px-6 rk-body font-bold flex items-center justify-center gap-2 flex-1 sm:flex-none"
              >
                <Play size={15} fill="currentColor" />
                <span>{isHi ? 'टेस्ट जारी रखें' : 'Resume Test'}</span>
              </motion.button>
              <button
                type="button"
                onClick={onDiscardUnfinished}
                className="min-h-[48px] px-4 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white rk-caption font-bold"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {heroMode === 'sprint' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rk-caption font-bold px-2.5 py-1 rounded-[12px] bg-white/10 text-[#F3D999]">
                  {tUi.dailySprint}
                </span>
                <span className="font-mono-num rk-caption font-bold text-white/75">
                  {doneCount}/{dailyGoals.length} done
                </span>
              </div>
              {editingDate ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={dateDraft}
                    onChange={(e) => setDateDraft(e.target.value)}
                    aria-label="Target exam date"
                    className="rounded-[12px] bg-white/10 border border-white/20 text-white px-2.5 py-1 rk-caption font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAppState((prev) => ({ ...prev, examDates: { ...(prev.examDates || {}), [targetExam.id]: dateDraft } }));
                      setEditingDate(false);
                    }}
                    className="rk-btn-primary px-3 py-1.5 rk-caption"
                  >
                    Save
                  </button>
                  <button type="button" onClick={() => setEditingDate(false)} aria-label="Cancel date edit" className="w-8 h-8 rounded-[12px] bg-white/10 text-white flex items-center justify-center">
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setDateDraft(examDates[targetExam.id] || ''); setEditingDate(true); }}
                  className="rk-caption font-semibold text-white/70 hover:text-white flex items-center gap-1.5 min-h-[36px]"
                >
                  <Calendar size={13} />
                  <span className="font-mono-num">{daysLeft !== null ? `${daysLeft}d left` : 'Set exam date'}</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="rk-display-md text-white">
                {nextGoal ? nextGoal.title : `Ready for ${targetExam.name}`}
              </h2>
              {nextGoal && (
                <p className="rk-body text-white/70">{nextGoal.subtitle}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={RK_SPRINGS.tap}
                onClick={() => nextGoal ? handleGoalAction(nextGoal.id) : onOpenExam(targetExam.id, 'mock', 'chapter')}
                className="rk-btn-primary min-h-[48px] px-6 rk-body font-bold flex items-center justify-center gap-2 flex-1 sm:flex-none"
              >
                <Play size={15} fill="currentColor" />
                <span>{isHi ? 'आज का लक्ष्य शुरू करें' : 'Start Today’s Sprint'}</span>
              </motion.button>
              <button
                type="button"
                onClick={() => setSprintExpanded((v) => !v)}
                className="min-h-[48px] px-4 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white rk-caption font-bold flex items-center gap-1.5"
              >
                <span>{sprintExpanded ? 'Hide checklist' : 'Checklist'}</span>
                <ChevronDown size={14} className={`transition-transform ${sprintExpanded ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {sprintExpanded && (
              <div className="pt-2 space-y-2">
                {dailyGoals.map((goal) => (
                  <div key={goal.id} className="rounded-[12px] bg-white/[0.06] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[40px]"
                    >
                      <span
                        className={`w-6 h-6 rounded-[12px] flex items-center justify-center shrink-0 border ${
                          goal.done
                            ? 'bg-[#DFB96E]/20 border-[#DFB96E] text-[#F3D999]'
                            : 'bg-white/5 border-white/25'
                        }`}
                      >
                        {goal.done && <Check size={13} strokeWidth={3} />}
                      </span>
                      <span className={`rk-body font-semibold truncate ${goal.done ? 'line-through text-white/45' : 'text-white'}`}>
                        {goal.title}
                      </span>
                    </button>
                    {!goal.done && (
                      <button
                        type="button"
                        onClick={() => handleGoalAction(goal.id)}
                        className="rk-btn-primary px-3 py-1.5 rk-caption font-bold shrink-0"
                      >
                        Go
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {heroMode === 'countdown' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="bg-[#DFB96E]/20 text-[#F3D999] border border-[#DFB96E]/35 rk-caption font-bold px-2.5 py-1 rounded-[12px] inline-flex items-center gap-1.5">
                <Check size={13} strokeWidth={3} />
                <span>Daily Sprint 3/3 complete</span>
              </span>
              {editingDate ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={dateDraft}
                    onChange={(e) => setDateDraft(e.target.value)}
                    aria-label="Target exam date"
                    className="rounded-[12px] bg-white/10 border border-white/20 text-white px-2.5 py-1 rk-caption font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAppState((prev) => ({ ...prev, examDates: { ...(prev.examDates || {}), [targetExam.id]: dateDraft } }));
                      setEditingDate(false);
                    }}
                    className="rk-btn-primary px-3 py-1.5 rk-caption"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setDateDraft(examDates[targetExam.id] || ''); setEditingDate(true); }}
                  className="rk-caption font-semibold text-white/70 hover:text-white flex items-center gap-1"
                >
                  <Calendar size={13} />
                  <span>{daysLeft !== null ? 'Edit date' : 'Set exam date'}</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="rk-display-md text-white">
                {daysLeft !== null ? (
                  <>
                    <span className="font-mono-num text-[#F3D999]">{daysLeft}</span> days to {targetExam.name}
                  </>
                ) : (
                  nextRecommended ? nextRecommended.title : `Keep climbing in ${targetExam.name}`
                )}
              </h2>
              <p className="rk-body text-white/70">
                {nextRecommended
                  ? `Next up: ${nextRecommended.title} (${nextRecommended.meta})`
                  : 'Push one more mock to move higher on the Rank Journey.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={RK_SPRINGS.tap}
                onClick={() => nextRecommended ? onStartTest(nextRecommended.test, 'timed') : onOpenExam(targetExam.id, 'mock', 'chapter')}
                className="rk-btn-primary min-h-[48px] px-6 rk-body font-bold flex items-center justify-center gap-2 flex-1 sm:flex-none"
              >
                <Play size={15} fill="currentColor" />
                <span>{nextRecommended ? 'Start Next Paper' : 'Open Exam Hub'}</span>
              </motion.button>
              <button
                type="button"
                onClick={() => setSprintExpanded((v) => !v)}
                className="min-h-[48px] px-4 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white rk-caption font-bold"
              >
                {sprintExpanded ? 'Hide Sprint' : 'View Sprint'}
              </button>
            </div>

            {sprintExpanded && (
              <div className="pt-2 space-y-2">
                {dailyGoals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleGoal(goal.id)}
                    className="w-full rounded-[12px] bg-white/[0.06] border border-white/10 px-3 py-2.5 flex items-center gap-3 text-left"
                  >
                    <span className="w-5 h-5 rounded-[12px] bg-[#DFB96E]/20 border border-[#DFB96E] text-[#F3D999] flex items-center justify-center shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="rk-caption font-semibold line-through text-white/55 truncate">{goal.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* THE SIGNATURE SPINE: Rising Gold Rank Conduit ("Kitna upar gaya main?") */}
        <div className="pt-4 border-t border-white/12">
          <RankConduit xp={appState.xp || 0} rankTier={rankTier} variant="hero" onDark isDark />
        </div>
      </section>

      {/* 3. DEMOTED PERFORMANCE TELEMETRY: ACCURACY RING + LIVE TREND LINE */}
      <section className="rk-surface p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[16px] font-bold tracking-tight">
            {isHi ? 'प्रदर्शन और ट्रेंड' : 'Accuracy & Score Trend'}
          </h2>
          {attempts.length > 0 && (
            <button
              type="button"
              onClick={() => onViewAttempt(attempts[0])}
              className="rk-caption font-bold text-[var(--rk-action-ink)] hover:underline"
            >
              Last Scorecard
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          {/* Left: Accuracy Ring */}
          <div className="sm:col-span-4 flex items-center gap-4">
            <AccuracyRing value={stats.accuracy} size={76} isDark={isDark} />
            <div className="space-y-1 min-w-0">
              <p className="rk-body font-bold">{tUi.accuracy}</p>
              <p className="rk-caption text-[var(--rk-muted)]">
                <span className="font-mono-num font-bold text-[var(--rk-ink)]">{stats.totalSolved}</span> Qs solved
              </p>
              <p className="rk-caption text-[var(--rk-muted)]">
                <span className="font-mono-num font-bold text-[var(--rk-success-ink)]">+{stats.solvedToday}</span> today
                {stats.bestScorePct !== null && (
                  <> · Best <span className="font-mono-num font-bold text-[var(--rk-ink)]">{stats.bestScorePct}%</span></>
                )}
              </p>
            </div>
          </div>

          {/* Right: Live Trend Line or Directional Empty State */}
          <div className="sm:col-span-8 sm:border-l sm:border-[var(--rk-border)] sm:pl-4">
            {stats.trend.length > 0 ? (
              <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.trend} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rkTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={trendStroke} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={trendStroke} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" tick={{ fill: isDark ? '#A49E93' : '#555070', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: isDark ? '#A49E93' : '#555070', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#10131D' : '#141226',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F5F0E6'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={trendStroke}
                      strokeWidth={2.5}
                      fill="url(#rkTrendFill)"
                      dot={{ r: 3, fill: trendStroke, stroke: isDark ? '#10131D' : '#FFFFFF', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: trendStroke, stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rk-surface-sunken p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="rk-body font-bold text-[var(--rk-ink)]">
                    {isHi ? 'पहला मॉक दो, रैंक यहीं दिखेगा' : 'Pehla mock do, rank yahin dikhega'}
                  </p>
                  <p className="rk-caption text-[var(--rk-muted)]">
                    {isHi ? 'हर टेस्ट के बाद आपकी सटीकता और ट्रेंड लाइन अपडेट होगी।' : 'Your live score curve lights up after Test #1.'}
                  </p>
                </div>
                {nextRecommended && (
                  <button
                    type="button"
                    onClick={() => onStartTest(nextRecommended.test, 'timed')}
                    className="rk-btn-primary min-h-[40px] px-4 rk-caption shrink-0"
                  >
                    Start Test #1
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. GROUPED EXAM MODULES (ONE LAYERED SURFACE WITH INTERNAL HAIRLINES) */}
      <section className="rk-surface overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[var(--rk-border)]">
          {[
            {
              id: 'full-pyq',
              title: 'Full PYQs',
              count: String(fullPyqs.length),
              unit: fullPyqs.length === 1 ? 'paper' : 'papers',
              icon: BookOpen,
              onClick: () => onOpenExam(targetExam.id, 'pyq', 'full')
            },
            {
              id: 'subj-pyq',
              title: 'Subject PYQs',
              count: String(subjPyqs.length),
              unit: subjPyqs.length === 1 ? 'set' : 'sets',
              icon: FolderOpen,
              onClick: () => onOpenExam(targetExam.id, 'pyq', 'subject')
            },
            {
              id: 'mocks',
              title: 'Mock Tests',
              count: mocksOnly.length > 0
                ? String(mocksOnly.length)
                : EXAM_CHAPTER_REGISTRY[targetExam.id]
                  ? String(EXAM_CHAPTER_REGISTRY[targetExam.id].subjects.reduce((a, s) => a + s.chapters.length, 0))
                  : '0',
              unit: mocksOnly.length > 0 ? 'live' : 'chapters',
              icon: Target,
              onClick: () => onOpenExam(targetExam.id, 'mock', null)
            },
            {
              id: 'notes',
              title: 'Short Notes',
              count: String(examNotes.length),
              unit: examNotes.length === 1 ? 'chapter' : 'chapters',
              icon: FileText,
              onClick: () => onOpenExam(targetExam.id, 'notes', null)
            }
          ].map((tile) => {
            const TileIcon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="p-4 text-left hover:bg-[var(--rk-surface-2)] transition-colors flex flex-col justify-between gap-2.5 min-h-[88px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <TileIcon size={17} className="text-[var(--rk-action-ink)] shrink-0" />
                  <span className="font-mono-num rk-caption font-bold text-[var(--rk-ink)]">{tile.count}</span>
                </div>
                <div>
                  <p className="rk-body font-bold leading-snug">{tile.title}</p>
                  <p className="rk-caption text-[var(--rk-muted)]">{tile.unit}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. LINEAR-STYLE NUMBERED UP NEXT QUEUE (NO REPETITIVE ROUNDED CARDS) */}
      {carouselItems.length > 0 && (
        <section className="rk-surface overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--rk-border)] flex items-center justify-between">
            <h2 className="font-display text-[17px] font-bold tracking-tight">Up Next in {targetExam.name}</h2>
            <button
              type="button"
              onClick={() => onOpenExam(targetExam.id, 'pyq', null)}
              className="rk-caption font-bold text-[var(--rk-action-ink)] flex items-center gap-0.5 hover:underline"
            >
              <span>{tUi.seeAll}</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="divide-y divide-[var(--rk-border)]">
            {carouselItems.slice(0, 4).map((item, idx) => (
              <div
                key={item.id}
                className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--rk-surface-2)]/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)] pt-0.5 w-6 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="rk-body font-bold leading-snug">{item.title}</h3>
                      <span className="rk-pill-neutral rk-caption font-semibold px-2 py-0.5 rounded-[12px] shrink-0">{item.badge}</span>
                      {item.summary.attempted && (
                        <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2 py-0.5 rounded-[12px] inline-flex items-center gap-1 shrink-0">
                          <Check size={11} strokeWidth={3} />
                          <span>{item.summary.bestAttempt.score}/{item.summary.bestAttempt.maxScore}</span>
                        </span>
                      )}
                    </div>
                    <p className="rk-caption font-mono-num text-[var(--rk-muted)]">{item.meta}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-9 sm:pl-0">
                  {item.summary.attempted ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onViewAttempt(item.summary.latestAttempt)}
                        className="tactile-btn min-h-[40px] px-3.5 rk-caption font-bold"
                      >
                        Analysis
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartTest(item.test, 'timed')}
                        className="rk-btn-primary min-h-[40px] px-3.5 rk-caption flex items-center gap-1"
                      >
                        <RotateCcw size={13} />
                        <span>Retake</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onStartTest(item.test, 'practice')}
                        className="tactile-btn min-h-[40px] px-3.5 rk-caption font-bold"
                      >
                        {tUi.practice}
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartTest(item.test, 'timed')}
                        className="rk-btn-primary min-h-[40px] px-4 rk-caption flex items-center gap-1"
                      >
                        <Play size={12} fill="currentColor" />
                        <span>{tUi.start}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. TRAINING TOOLS STRIP (60s BLITZ · RANKERS · FOCUS · MISTAKE QUEUE) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: tUi.blitz, sub: 'Rapid combo XP', icon: Zap, onClick: onLaunchBlitz, badge: null },
          { label: tUi.rankers, sub: 'Weekly standings', icon: Trophy, onClick: onOpenLeaderboard, badge: null },
          { label: tUi.focus, sub: 'Calm 25m block', icon: Timer, onClick: onOpenFocus, badge: null },
          { label: 'Mistake Vault', sub: 'Clear your queue', icon: Layers, onClick: onGoRevise, badge: appState.mistakes.length > 0 ? String(appState.mistakes.length) : null }
        ].map((tool) => {
          const ToolIcon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              onClick={tool.onClick}
              className="rk-surface p-3.5 text-left flex items-center gap-3 min-h-[68px] hover:bg-[var(--rk-surface-2)] transition-colors"
            >
              <div className="w-10 h-10 rounded-[12px] rk-surface-sunken flex items-center justify-center shrink-0 text-[var(--rk-action-ink)]">
                <ToolIcon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="rk-body font-bold truncate">{tool.label}</p>
                  {tool.badge && (
                    <span className="pill-coral font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded-[12px] shrink-0">
                      {tool.badge}
                    </span>
                  )}
                </div>
                <p className="rk-caption text-[var(--rk-muted)] truncate">{tool.sub}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* 7. 7-DAY CONSISTENCY + DAILY GK CAPSULE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <WeeklyActivityStrip attempts={attempts} streakDays={streakDays} isDark={isDark} />
        </div>

        {gkCapsules.length > 0 && (
          <section className="lg:col-span-7 rk-surface p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Newspaper size={16} className="text-[var(--rk-action-ink)] shrink-0" />
                <h2 className="rk-body font-bold truncate">{tUi.dailyGk}</h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="Previous GK Capsule"
                  onClick={() => setGkIndex((i) => (i - 1 + gkCapsules.length) % gkCapsules.length)}
                  className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)] min-w-[34px] text-center">
                  {gkIndex + 1}/{gkCapsules.length}
                </span>
                <button
                  type="button"
                  aria-label="Next GK Capsule"
                  onClick={() => setGkIndex((i) => (i + 1) % gkCapsules.length)}
                  className="w-9 h-9 rounded-[12px] tactile-btn flex items-center justify-center"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
            <div className="rk-surface-sunken p-3.5 space-y-1.5">
              <span className="rk-pill-neutral rk-caption font-bold px-2 py-0.5 rounded-[12px] inline-block">
                {gkCapsules[gkIndex].tag}
              </span>
              <h3 className="rk-body font-bold">{gkCapsules[gkIndex].title}</h3>
              <p className="rk-caption text-[var(--rk-muted)] leading-relaxed">
                {gkCapsules[gkIndex].summary}
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
// ================================================================
// ENGAGEMENT A: 60-SECOND SPEED BLITZ ARCADE
// ================================================================
function SpeedBlitzScreen({ tests, targetExam, isDark, onBack, onAwardXp }) {
  const questionPool = useMemo(() => {
    const targetQs = tests.filter((t) => t.exam_id === targetExam.id).flatMap((t) => (Array.isArray(t.questions) ? t.questions : []));
    const otherQs = tests.filter((t) => t.exam_id !== targetExam.id).flatMap((t) => (Array.isArray(t.questions) ? t.questions : []));
    return [...targetQs, ...otherQs];
  }, [tests, targetExam.id]);

  const [phase, setPhase] = useState('ready'); // 'ready' | 'playing' | 'summary'
  const [timeLeft, setTimeLeft] = useState(60);
  const [qIdx, setQIdx] = useState(0);
  const [lang, setLang] = useState('en');
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [xpWon, setXpWon] = useState(0);
  const [flashState, setFlashState] = useState(null); // 'right' | 'wrong' | null
  const awardedRef = useRef(false);

  const multiplier = combo >= 4 ? 3 : combo >= 2 ? 2 : 1;
  const currentQ = questionPool[qIdx % Math.max(1, questionPool.length)];

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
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
    awardedRef.current = false;
    setTimeLeft(60);
    setQIdx(0);
    setCombo(0);
    setBestCombo(0);
    setHits(0);
    setAttemptsCount(0);
    setXpWon(0);
    setFlashState(null);
    setPhase('playing');
  };

  const handlePick = (idx) => {
    if (phase !== 'playing' || !currentQ) return;
    const correct = idx === currentQ.correct_index;
    setAttemptsCount((a) => a + 1);
    if (correct) {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 4 ? 3 : nextCombo >= 2 ? 2 : 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHits((h) => h + 1);
      setXpWon((x) => x + 10 * mult);
      setFlashState('right');
    } else {
      setCombo(0);
      setFlashState('wrong');
    }
    setTimeout(() => {
      setFlashState(null);
      setQIdx((i) => i + 1);
    }, 260);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="tactile-btn px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
          <ChevronLeft size={15} />
          <span>Back</span>
        </button>
        <button type="button" onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))} className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold">
          {lang === 'en' ? 'EN' : 'HI'}
        </button>
      </div>

      {phase === 'ready' && (
        <div className="navy-card p-7 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
            <Zap size={32} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold">60-Sec Speed Blitz</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-sm mx-auto">
              Rapid-fire MCQs from {targetExam.name} &amp; top exams. Chain right answers for 2x and 3x XP multipliers!
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap text-xs font-bold">
            <span className="bg-white/10 px-3 py-1 rounded-full">60 Seconds</span>
            <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full">Up to 3x Combo</span>
            <span className="bg-sky-500/20 text-sky-300 px-3 py-1 rounded-full">Live XP</span>
          </div>
          <button type="button" onClick={startBlitz} className="btn-liquid-blue px-8 py-3.5 text-sm inline-flex items-center gap-2">
            <Play size={16} fill="currentColor" />
            <span>Start 60s Blitz</span>
          </button>
        </div>
      )}

      {phase === 'playing' && currentQ && (
        <div className="space-y-4">
          {/* Glowing Countdown Bar + Stats */}
          <div className="navy-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className={`flex items-center gap-1.5 ${timeLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-sky-300'}`}>
                <Clock size={14} /> {timeLeft}s
              </span>
              <span className="bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full">
                {multiplier}x Combo ({combo})
              </span>
              <span className="text-emerald-300">+{xpWon} XP</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${timeLeft <= 10 ? 'bg-rose-500' : 'bg-gradient-to-r from-sky-400 to-emerald-400'}`}
                style={{ width: `${(timeLeft / 60) * 100}%` }}
              />
            </div>
          </div>

          {/* Rapid Question Card */}
          <div
            className={`glass-card p-5 sm:p-6 space-y-4 transition-all ${
              flashState === 'right' ? 'ring-2 ring-emerald-500' : flashState === 'wrong' ? 'ring-2 ring-rose-500' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">{currentQ.pyq_tag || 'Speed Q'}</span>
              <span className="text-xs font-bold opacity-65">Q #{attemptsCount + 1}</span>
            </div>
            <p className="text-sm sm:text-base font-extrabold leading-relaxed">
              <RichMathText text={currentQ.question[lang] || currentQ.question.en} />
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(currentQ.options[lang] || currentQ.options.en).map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePick(idx)}
                  className="tactile-btn p-3.5 rounded-2xl text-left flex items-center gap-3 text-xs sm:text-sm font-bold"
                >
                  <span className="w-7 h-7 rounded-full bg-blue-500/15 text-blue-600 dark:text-sky-300 flex items-center justify-center text-xs font-extrabold shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="min-w-0 flex-1"><RichMathText text={opt} /></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="navy-card p-7 text-center space-y-5">
          <p className="text-xs font-extrabold text-sky-300 uppercase tracking-wider">Blitz Complete</p>
          <h2 className="text-3xl font-extrabold">+{xpWon} XP Earned!</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/10 rounded-2xl p-3.5">
              <p className="text-xl font-extrabold text-emerald-300">
                {attemptsCount > 0 ? Math.round((hits / attemptsCount) * 100) : 0}%
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">Accuracy</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3.5">
              <p className="text-xl font-extrabold text-amber-300">{bestCombo}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Best Streak</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-3.5">
              <p className="text-xl font-extrabold text-white">{hits}/{attemptsCount}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Correct</p>
            </div>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-full bg-white/10 text-xs font-bold text-white">
              Home
            </button>
            <button type="button" onClick={startBlitz} className="btn-liquid-blue px-6 py-2.5 text-xs">
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
// ENGAGEMENT C: WEEKLY RANKERS LEADERBOARD
// ================================================================
function LeaderboardScreen({ appState, cloudLeaderboard = [], cloudStatus, rankTier, targetExam, isDark, onBack, onLaunchBlitz }) {
  const [boardScope, setBoardScope] = useState('weekly');
  const [examFilter, setExamFilter] = useState('all'); // 'all' | 'my_exam'
  const curWeek = getISOWeekKey();
  const latestAcc = appState.attempts[0]?.accuracy || 0;
  const myWeeklyXp = appState.weekKey === curWeek ? (appState.weeklyXp || 0) : 0;
  const resetCountdown = useMemo(() => getWeeklyResetCountdown(), []);

  const rows = useMemo(() => {
    const me = {
      id: appState.user.uid || 'me',
      name: `${appState.user.firstName} (You)`,
      exam: targetExam.name,
      xp: boardScope === 'weekly' ? myWeeklyXp : (appState.xp || 0),
      totalXp: appState.xp || 0,
      accuracy: latestAcc,
      initial: appState.user.photoInitial,
      avatarId: appState.avatarId || 'sky_fox',
      equippedBadgeId: appState.equippedBadgeId || null,
      isMe: true
    };
    const livePeers = (cloudLeaderboard || [])
      .filter((r) => r.uid !== appState.user.uid)
      .map((r) => ({
        id: r.uid || r.id,
        name: r.name || 'Aspirant',
        exam: r.targetExam || 'SSC CGL',
        xp: boardScope === 'weekly'
          ? (r.weekKey === curWeek ? (r.weeklyXp || 0) : 0)
          : (r.xp || 0),
        totalXp: r.xp || 0,
        accuracy: r.accuracy || 0,
        initial: (r.name || 'A').charAt(0).toUpperCase(),
        avatarId: r.avatarId || null,
        equippedBadgeId: r.equippedBadgeId || null,
        isMe: false
      }));
    const all = [...livePeers, me];
    const filtered = examFilter === 'my_exam' ? all.filter((r) => r.exam === targetExam.name || r.isMe) : all;
    return filtered.sort((a, b) => b.xp - a.xp);
  }, [appState.user, appState.xp, appState.avatarId, appState.equippedBadgeId, myWeeklyXp, latestAcc, targetExam.name, cloudLeaderboard, boardScope, examFilter, curWeek]);

  const myIdx = rows.findIndex((r) => r.isMe);
  const myRank = myIdx + 1;
  const aheadPlayer = myIdx > 0 ? rows[myIdx - 1] : null;
  const xpGapToAhead = aheadPlayer ? Math.max(1, aheadPlayer.xp - rows[myIdx].xp + 1) : 0;
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="tactile-btn px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
          <ChevronLeft size={15} />
          <span>Back</span>
        </button>
        <button type="button" onClick={onLaunchBlitz} className="btn-liquid-blue px-4 py-2 text-xs flex items-center gap-1.5">
          <Zap size={13} />
          <span>Earn XP Now</span>
        </button>
      </div>

      {/* Scope & Exam Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="tactile-input p-1 rounded-full grid grid-cols-2 gap-1 w-full sm:w-auto sm:min-w-[230px]">
          <button type="button" onClick={() => setBoardScope('weekly')} className={`py-1.5 px-3 rounded-full text-xs font-extrabold ${boardScope === 'weekly' ? 'btn-liquid-blue text-white' : ''}`}>
            This Week
          </button>
          <button type="button" onClick={() => setBoardScope('alltime')} className={`py-1.5 px-3 rounded-full text-xs font-extrabold ${boardScope === 'alltime' ? 'btn-liquid-blue text-white' : ''}`}>
            All Time
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExamFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${examFilter === 'all' ? 'pill-ice ring-1 ring-blue-400' : 'tactile-btn'}`}
          >
            All Exams
          </button>
          <button
            type="button"
            onClick={() => setExamFilter('my_exam')}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${examFilter === 'my_exam' ? 'pill-ice ring-1 ring-blue-400' : 'tactile-btn'}`}
          >
            {targetExam.name}
          </button>
        </div>
      </div>

      {/* Hero Summary + Weekly Reset Countdown + Competitive Chase Bar */}
      <div className="navy-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CharacterAvatar avatarId={appState.avatarId} size={52} fallbackInitial={appState.user.photoInitial} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider">
                  {boardScope === 'weekly' ? `Weekly Rankers (${curWeek})` : 'All-Time Hall of Fame'}
                </p>
                {boardScope === 'weekly' && (
                  <span className="text-[10px] font-bold bg-white/10 text-amber-300 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                    <Clock size={10} /> Resets in {resetCountdown}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5">Rank #{myRank}</h1>
              <p className="text-xs text-slate-300">
                Level {rankTier.level} • {rankTier.name} • {(boardScope === 'weekly' ? myWeeklyXp : (appState.xp || 0)).toLocaleString()} XP
              </p>
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
            <Trophy size={22} />
          </div>
        </div>

        {/* Competitive Chase Banner */}
        <div className="rounded-2xl bg-white/[0.08] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          {aheadPlayer ? (
            <>
              <span className="text-slate-200 font-semibold">
                <strong className="text-amber-300">{xpGapToAhead.toLocaleString()} XP</strong> to pass <strong>{aheadPlayer.name}</strong> (Rank #{myRank - 1})
              </span>
              <button type="button" onClick={onLaunchBlitz} className="px-2.5 py-1 rounded-full bg-sky-500 text-white text-[11px] font-extrabold shrink-0">
                Chase
              </button>
            </>
          ) : (
            <span className="text-emerald-300 font-extrabold flex items-center gap-1.5">
              <Crown size={14} className="text-amber-300" /> You&apos;re leading #1! Keep your streak alive to defend the crown.
            </span>
          )}
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className={`grid gap-2.5 sm:gap-4 ${top3.length === 1 ? 'grid-cols-1 max-w-xs mx-auto' : top3.length === 2 ? 'grid-cols-2 max-w-md mx-auto' : 'grid-cols-3'}`}>
        {top3.map((entry, idx) => {
          const medalStyles = [
            'bg-gradient-to-br from-amber-300 to-yellow-500 text-amber-950',
            'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900',
            'bg-gradient-to-br from-orange-300 to-amber-600 text-amber-950'
          ][idx];
          const badgeMeta = ACHIEVEMENT_BADGES.find((b) => b.id === entry.equippedBadgeId);
          return (
            <div key={entry.id} className={`glass-card p-3.5 sm:p-4 text-center space-y-2 ${entry.isMe ? 'ring-2 ring-blue-500' : ''}`}>
              <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${medalStyles}`}>
                {idx === 0 && <Crown size={10} />}
                <span>#{idx + 1}</span>
              </span>
              <div className="flex justify-center">
                <CharacterAvatar avatarId={entry.avatarId} size={50} fallbackInitial={entry.initial} />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold truncate">{entry.name}</p>
                <p className={`text-[10px] font-semibold truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{entry.exam}</p>
                {badgeMeta && (
                  <span className={`${badgeMeta.tone} text-[9px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5 mt-1`}>
                    <BadgeGlyph icon={badgeMeta.icon} size={9} />
                    <span>{badgeMeta.name}</span>
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-blue-600 dark:text-sky-400 tabular-nums">
                {entry.xp.toLocaleString()} XP
              </p>
            </div>
          );
        })}
      </div>

      {/* Ranked List */}
      {rest.length > 0 ? (
        <div className="glass-card p-3 sm:p-4 space-y-2">
          {rest.map((entry, idx) => {
            const badgeMeta = ACHIEVEMENT_BADGES.find((b) => b.id === entry.equippedBadgeId);
            const tier = getRankTier(entry.totalXp);
            return (
              <div
                key={entry.id}
                className={`p-3 rounded-2xl flex items-center justify-between gap-3 ${
                  entry.isMe ? 'pill-ice ring-2 ring-blue-500' : isDark ? 'bg-slate-900/40' : 'bg-white/65'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-xs font-extrabold text-center opacity-70">#{idx + 4}</span>
                  <CharacterAvatar avatarId={entry.avatarId} size={36} fallbackInitial={entry.initial} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs sm:text-sm font-extrabold truncate">{entry.name}</p>
                      {badgeMeta && (
                        <span className={`${badgeMeta.tone} text-[9px] font-extrabold px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5`}>
                          <BadgeGlyph icon={badgeMeta.icon} size={9} />
                          <span>{badgeMeta.name}</span>
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {entry.exam} • Lvl {tier.level} • {entry.accuracy}% acc
                    </p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-extrabold tabular-nums shrink-0">{entry.xp.toLocaleString()} XP</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card p-5 text-center">
          <p className="text-xs font-extrabold">Live Leaderboard Active</p>
          <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Complete tests or 60s Blitz to climb up. More rankers will appear here as students join!
          </p>
        </div>
      )}
    </div>
  );
}
// ================================================================
// ENGAGEMENT D: BUILT-IN GLASS FOCUS TIMER (POMODORO)
// ================================================================
function FocusTimerScreen({ sessionsCompleted, isDark, onBack, onSessionComplete }) {
  const presets = [
    { id: '25', label: '25m Deep Focus', seconds: 25 * 60 },
    { id: '50', label: '50m Exam Sprint', seconds: 50 * 60 },
    { id: '5', label: '5m Break', seconds: 5 * 60 }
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
  const size = 210;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - progress);

  return (
    <div data-mood="calm" className="max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold flex items-center gap-1.5">
          <ChevronLeft size={15} />
          <span>Back</span>
        </button>
        <span className="rk-pill-gold font-mono-num px-3 py-1 rounded-[12px] rk-caption font-bold">
          {sessionsCompleted} Sessions Done
        </span>
      </div>

      <div className="rk-surface p-6 sm:p-8 text-center space-y-6">
        <div className="space-y-1">
          <h1 className="rk-display-sm">Focus Timer</h1>
          <p className="rk-caption text-[var(--rk-muted)]">
            Distraction-free study block · Earn <span className="font-mono-num font-bold text-[var(--rk-gold-ink)]">+25 XP</span> on completion
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap justify-center gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p)}
              className={`min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold ${presetId === p.id ? 'rk-btn-primary' : 'tactile-btn'}`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Calm Circular SVG Ring */}
        <div className="relative inline-flex items-center justify-center my-2">
          <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--rk-border-strong)" strokeWidth={stroke} fill="none" />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke="var(--rk-action)"
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.45s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-num text-[38px] font-bold tracking-tight">{mins}:{secs}</span>
            <span className="rk-caption font-semibold text-[var(--rk-muted)] mt-1">
              {running ? 'Focusing' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Controls (min 48px) */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(activePreset.seconds);
            }}
            className="tactile-btn min-h-[48px] px-5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="rk-btn-primary min-h-[48px] px-8 rk-body font-bold flex items-center gap-2"
          >
            {running ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
            <span>{running ? 'Pause' : 'Start Focus'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ================================================================
// SCREEN B: EXAMS DIRECTORY (28 GOVT, NEET & JEE EXAMS)
// ================================================================
function ExamsDirectoryScreen({ exams, tests, notes, userVotes, isDark, onVote, onOpenExam }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams
      .filter((ex) => (category === 'All' ? true : ex.category === category))
      .filter((ex) =>
        !q ? true : ex.name.toLowerCase().includes(q) || ex.fullName.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const rank = { LIVE: 0, BETA: 1, COMING_SOON: 2 };
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return b.votes - a.votes;
      });
  }, [exams, query, category]);

  const liveList = useMemo(() => filtered.filter((ex) => ex.status === 'LIVE' || ex.status === 'BETA'), [filtered]);
  const voteList = useMemo(() => filtered.filter((ex) => ex.status === 'COMING_SOON'), [filtered]);

  const getVoteMilestone = (votes = 0) => {
    if (votes < 500) return 500;
    if (votes < 1000) return 1000;
    if (votes < 2000) return 2000;
    return Math.ceil((votes + 250) / 500) * 500;
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="rk-display-md">Exams</h1>
        <p className="rk-body text-[var(--rk-muted)]">
          <span className="font-mono-num font-bold text-[var(--rk-ink)]">{exams.length}</span> Indian exams — practice live mocks now or vote with the community to unlock the next batch.
        </p>
      </div>

      {/* Search & Categories */}
      <div className="space-y-3">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search NEET UG, JEE Main, SSC CGL, SBI PO, AAI JE..."
            aria-label="Search exams"
            className="rk-input w-full min-h-[48px] pl-11 pr-4 rk-body"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {EXAM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 ${
                category === cat ? 'rk-btn-primary' : 'tactile-btn'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* LIVE EXAMS */}
      {liveList.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px] font-bold">Live &amp; Ready</h2>
            <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">{liveList.length} exams</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {liveList.map((exam) => {
              const testCount = tests.filter((t) => t.exam_id === exam.id).length;
              const noteCount = notes.filter((n) => n.exam_id === exam.id).length;

              return (
                <div key={exam.id} className="rk-surface p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rk-pill-neutral rk-caption font-semibold px-2.5 py-0.5 rounded-[12px]">
                        {exam.category}
                      </span>
                      <span className={`${exam.status === 'LIVE' ? 'pill-mint' : 'rk-pill-gold'} rk-caption font-bold px-2.5 py-0.5 rounded-[12px] inline-flex items-center gap-1.5`}>
                        {exam.status === 'LIVE' && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-success)]" />}
                        <span>{exam.status}</span>
                      </span>
                    </div>
                    <h3 className="font-display text-[20px] font-bold tracking-tight pt-1">{exam.name}</h3>
                    <p className="rk-caption text-[var(--rk-muted)] line-clamp-1">{exam.fullName}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--rk-border)]">
                    <span className="font-mono-num rk-caption font-semibold text-[var(--rk-muted)]">
                      {testCount} Tests · {noteCount} Notes
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenExam(exam.id)}
                      className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1"
                    >
                      <span>Open</span>
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* COMMUNITY VOTE-TO-UNLOCK QUEUE (ALIVE, NEVER DISABLED-LOOKING) */}
      {voteList.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] font-bold">Community Unlock Queue</h2>
              <p className="rk-caption text-[var(--rk-muted)]">Top-voted exams enter production next. Back your exam to move it up.</p>
            </div>
            <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
              {voteList.reduce((acc, e) => acc + (e.votes || 0), 0).toLocaleString()} total votes
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {voteList.map((exam, idx) => {
              const hasVoted = userVotes.includes(exam.id);
              const goal = getVoteMilestone(exam.votes || 0);
              const pct = Math.min(100, Math.max(8, Math.round(((exam.votes || 0) / goal) * 100)));

              return (
                <div
                  key={exam.id}
                  className={`rk-surface p-5 flex flex-col justify-between gap-4 ${
                    idx < 3 ? 'border-[var(--rk-action-border)]' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rk-pill-neutral rk-caption font-semibold px-2.5 py-0.5 rounded-[12px]">
                        {exam.category}
                      </span>
                      <span className={`font-mono-num rk-caption font-bold px-2.5 py-0.5 rounded-[12px] ${idx === 0 ? 'rk-pill-gold' : 'rk-pill-neutral'}`}>
                        #{idx + 1} in queue
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-[18px] font-bold tracking-tight">{exam.name}</h3>
                      <p className="rk-caption text-[var(--rk-muted)] line-clamp-1">{exam.fullName}</p>
                    </div>
                  </div>

                  {/* Community Unlock Progress Bar */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--rk-border)]">
                    <div className="flex items-center justify-between rk-caption">
                      <span className="font-mono-num font-bold text-[var(--rk-ink)]">
                        {(exam.votes || 0).toLocaleString()} <span className="font-sans font-medium text-[var(--rk-muted)]">aspirants</span>
                      </span>
                      <span className="font-mono-num text-[var(--rk-muted)]">Goal {goal.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-2 rounded-[12px] bg-[var(--rk-surface-2)] overflow-hidden">
                      <div
                        className="h-full rounded-[12px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: hasVoted ? 'var(--rk-gold)' : 'var(--rk-action)'
                        }}
                      />
                    </div>
                    <motion.button
                      type="button"
                      whileTap={hasVoted ? undefined : { scale: 0.97 }}
                      transition={RK_SPRINGS.tap}
                      onClick={() => onVote(exam.id)}
                      disabled={hasVoted}
                      className={`w-full min-h-[44px] px-4 rounded-[12px] rk-caption font-bold flex items-center justify-center gap-2 ${
                        hasVoted
                          ? 'rk-pill-gold cursor-default'
                          : 'tactile-btn text-[var(--rk-action-ink)] border-[var(--rk-action-border)]'
                      }`}
                    >
                      {hasVoted ? <Check size={15} strokeWidth={3} /> : <ThumbsUp size={14} />}
                      <span>{hasVoted ? 'Backed by you' : 'Vote to unlock'}</span>
                    </motion.button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className="rk-surface p-10 text-center space-y-2">
          <p className="rk-body-lg font-bold">No exams match “{query}”</p>
          <p className="rk-caption text-[var(--rk-muted)]">Try clearing your search or switching back to “All” categories.</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setCategory('All'); }}
            className="tactile-btn min-h-[44px] px-4 rk-caption font-bold mt-2"
          >
            Show all exams
          </button>
        </div>
      )}
    </div>
  );
}

// ================================================================
// SCREEN C: INSIDE ANY LIVE EXAM (Mock Tests | PYQs | Short Notes)
// Upgraded with Weightage-Wise Chapter Registry, 5-Set Ladder & Notes Hub
// ================================================================
function ExamDetailScreen({
  exam,
  tests,
  notes,
  attempts,
  bookmarkedNotes,
  onToggleBookmark,
  innerTab,
  setInnerTab,
  initialFolder = null,
  activeNoteId,
  setActiveNoteId,
  isDark,
  onBack,
  onStartTest,
  onViewAttempt,
  onNoteReadComplete,
  registerBackHandler,
  onBackDepthChange
}) {
  // Drill-down folder navigation states (null = root!)
  const [pyqFolder, setPyqFolder] = useState(innerTab === 'pyq' ? initialFolder : null); // null | 'full' | 'subject'
  const [pyqSubject, setPyqSubject] = useState(null);
  const [pyqYear, setPyqYear] = useState('All');

  const [mockFolder, setMockFolder] = useState(innerTab === 'mock' ? initialFolder : null); // null | 'full' | 'chapter' | 'sectional'
  const [mockSubject, setMockSubject] = useState(null);
  const [mockChapterSlug, setMockChapterSlug] = useState(null);
  const [chapterPriorityFilter, setChapterPriorityFilter] = useState('All'); // 'All' | 'High' | 'Medium' | 'Low'
  const [chapterSearch, setChapterSearch] = useState('');

  const [noteSubject, setNoteSubject] = useState(null);
  const [notePriorityFilter, setNotePriorityFilter] = useState('All');
  const [noteSearch, setNoteSearch] = useState('');
  const [hideTricks, setHideTricks] = useState(false);
  const [noteFontScale, setNoteFontScale] = useState(1);
  const [noteScrollPct, setNoteScrollPct] = useState(0);

  const chapterRegistry = exam ? EXAM_CHAPTER_REGISTRY[exam.id] || null : null;

  useEffect(() => {
    if (!activeNoteId) {
      setNoteScrollPct(0);
      return undefined;
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setNoteScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeNoteId]);

  // Report internal sub-depth to App so every tap pushes a real hash history entry
  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    let depth = 0;
    if (activeNoteId) {
      depth = (noteSubject ? 1 : 0) + 1;
    } else if (innerTab === 'pyq') {
      depth = (pyqFolder ? 1 : 0) + (pyqSubject ? 1 : 0);
    } else if (innerTab === 'mock') {
      depth = (mockFolder ? 1 : 0) + (mockSubject ? 1 : 0) + (mockChapterSlug ? 1 : 0);
    } else if (innerTab === 'notes') {
      depth = noteSubject ? 1 : 0;
    }
    onBackDepthChange(depth);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, activeNoteId, innerTab, pyqFolder, pyqSubject, mockFolder, mockSubject, mockChapterSlug, noteSubject]);

  // Handle phone hardware Back step-by-step inside ExamDetailScreen
  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (activeNoteId) {
        setActiveNoteId(null);
        return true;
      }
      if (innerTab === 'pyq') {
        if (pyqSubject) {
          setPyqSubject(null);
          return true;
        }
        if (pyqFolder) {
          setPyqFolder(null);
          setPyqYear('All');
          return true;
        }
      }
      if (innerTab === 'mock') {
        if (mockChapterSlug) {
          setMockChapterSlug(null);
          return true;
        }
        if (mockSubject) {
          setMockSubject(null);
          setChapterPriorityFilter('All');
          setChapterSearch('');
          return true;
        }
        if (mockFolder) {
          setMockFolder(null);
          return true;
        }
      }
      if (innerTab === 'notes') {
        if (noteSubject) {
          setNoteSubject(null);
          setNotePriorityFilter('All');
          setNoteSearch('');
          return true;
        }
      }
      return false;
    });
  }, [registerBackHandler, activeNoteId, setActiveNoteId, innerTab, pyqSubject, pyqFolder, mockChapterSlug, mockSubject, mockFolder, noteSubject]);

  // Sync deep-link folder from Home 1-Tap Hub or reset cleanly when exam/tab changes
  useEffect(() => {
    setPyqSubject(null);
    setPyqYear('All');
    setMockSubject(null);
    setMockChapterSlug(null);
    setChapterPriorityFilter('All');
    setChapterSearch('');
    setNoteSubject(null);
    setNotePriorityFilter('All');
    setNoteSearch('');
    if (innerTab === 'pyq') {
      setPyqFolder(initialFolder || null);
      setMockFolder(null);
    } else if (innerTab === 'mock') {
      setMockFolder(initialFolder || null);
      setPyqFolder(null);
    } else {
      setPyqFolder(null);
      setMockFolder(null);
    }
  }, [exam?.id, innerTab, initialFolder]);

  if (!exam) return null;

  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) : null;

  // STRICT SEPARATION: Mock Tests NEVER show PYQs!
  const mockOnlyTests = tests.filter((t) => t.category === 'Mock');
  const fullMocks = mockOnlyTests.filter((t) => getMockType(t) === 'full');
  const chapterMocks = mockOnlyTests.filter((t) => getMockType(t) === 'chapter').sort((a, b) => {
    const sDiff = extractChapterSetNumber(a) - extractChapterSetNumber(b);
    return sDiff !== 0 ? sDiff : compareSubjectWisePyqs(a, b);
  });
  const sectionalMocks = mockOnlyTests.filter((t) => getMockType(t) === 'sectional').sort(compareSubjectWisePyqs);

  // PYQ Folders: Full Official Shifts vs Subject-wise PYQ Sets
  const pyqTests = tests.filter((t) => t.category === 'PYQ');
  const fullPyqTests = pyqTests.filter((t) => !isSubjectWisePyq(t)).sort(compareFullPyqs);
  const subjectWisePyqTests = pyqTests.filter((t) => isSubjectWisePyq(t)).sort(compareSubjectWisePyqs);

  const countAttemptedIn = (list) => list.filter((t) => attempts.some((a) => a.testId === t.id)).length;

  const buildSubjectGroups = (list) => {
    const map = {};
    list.forEach((t) => {
      const s = t.subject || 'General';
      if (!map[s]) map[s] = [];
      map[s].push(t);
    });
    return Object.keys(map)
      .sort((a, b) => {
        const ia = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((x) => x.toLowerCase() === a.toLowerCase());
        const ib = CANONICAL_PYQ_SUBJECT_ORDER.findIndex((x) => x.toLowerCase() === b.toLowerCase());
        const ra = ia === -1 ? 999 : ia;
        const rb = ib === -1 ? 999 : ib;
        return ra !== rb ? ra - rb : a.localeCompare(b);
      })
      .map((subject) => ({
        subject,
        items: map[subject],
        doneCount: countAttemptedIn(map[subject])
      }));
  };

  const pyqSubjectGroups = buildSubjectGroups(subjectWisePyqTests);
  const dynamicMockSubjectGroups = buildSubjectGroups(chapterMocks);

  const fullPyqYears = ['All', ...Array.from(new Set(fullPyqTests.map((t) => String(t.year)))).sort((a, b) => Number(b) - Number(a))];
  const filteredFullPyqs = fullPyqTests.filter((t) => (pyqYear === 'All' ? true : String(t.year) === pyqYear));
  const activePyqSubjectItems = pyqSubject ? (pyqSubjectGroups.find((g) => g.subject === pyqSubject)?.items || []) : [];
  const activeDynamicMockItems = mockSubject ? (dynamicMockSubjectGroups.find((g) => g.subject === mockSubject)?.items || []) : [];

  // Registry helpers for structured exams (e.g., AAI JE ATC 83 chapters)
  const totalRegistryChapters = chapterRegistry
    ? chapterRegistry.subjects.reduce((acc, s) => acc + s.chapters.length, 0)
    : 0;

  const getTestsForChapter = (subjectName, chObj) =>
    chapterMocks
      .filter((t) => matchItemToChapter(t, chObj, subjectName))
      .sort((a, b) => extractChapterSetNumber(a) - extractChapterSetNumber(b));

  const getNoteForChapter = (subjectName, chObj) =>
    notes.find((n) => matchItemToChapter(n, chObj, subjectName)) || null;

  const getSubjectAccent = (subj) => {
    const low = String(subj || '').toLowerCase();
    if (low.includes('phys')) return { pill: 'pill-ice', bar: 'from-sky-400 to-blue-600', iconBg: 'pill-ice' };
    if (low.includes('math')) return { pill: 'pill-violet', bar: 'from-violet-400 to-indigo-600', iconBg: 'pill-violet' };
    if (low.includes('eng')) return { pill: 'pill-mint', bar: 'from-emerald-400 to-teal-600', iconBg: 'pill-mint' };
    if (low.includes('reason')) return { pill: 'pill-butter', bar: 'from-amber-400 to-orange-500', iconBg: 'pill-butter' };
    if (low.includes('quant')) return { pill: 'pill-coral', bar: 'from-rose-400 to-pink-600', iconBg: 'pill-coral' };
    return { pill: 'pill-ice', bar: 'from-cyan-400 to-blue-600', iconBg: 'pill-ice' };
  };

  const getPriorityBadge = (priority) => {
    if (priority === 'High') return { cls: 'pill-coral', label: 'High Weightage' };
    if (priority === 'Medium') return { cls: 'pill-ice', label: 'Medium' };
    return { cls: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-600', label: 'Low' };
  };

  // Cross-link helper: jump from Note Reader straight into that chapter's 5-Set Mocks
  const jumpToChapterMocks = (subjectName, chapterSlug) => {
    setActiveNoteId(null);
    setInnerTab('mock');
    setTimeout(() => {
      setMockFolder('chapter');
      setMockSubject(subjectName);
      setMockChapterSlug(chapterSlug);
    }, 0);
  };

  // Clean Test Card (3 Radii, Mono Meta, Gold Completion Pill, Violet Primary Action)
  const renderTestCard = (test, showTopicSubtitle = false, ladderMeta = null) => {
    const summary = getTestAttemptSummary(test.id, attempts);
    const mk = getEffectiveMarking(test);
    const cleanTitle = formatCleanTestTitle(test.title, exam.name);
    const showTopic = showTopicSubtitle && test.topic && !test.topic.toLowerCase().includes(cleanTitle.toLowerCase());

    return (
      <div
        key={test.id}
        className={`rk-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
          summary.attempted ? 'border-[var(--rk-gold-border)]' : ''
        }`}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {ladderMeta && (
              <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                Set {ladderMeta.num} · {test.set_level || ladderMeta.level}
              </span>
            )}
            {summary.attempted && (
              <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2.5 py-0.5 rounded-[12px] inline-flex items-center gap-1 shrink-0">
                <Check size={11} strokeWidth={3} />
                <span>{summary.bestAttempt.score}/{summary.bestAttempt.maxScore} ({summary.bestPct}%)</span>
              </span>
            )}
          </div>
          <h3 className="rk-body-lg font-bold leading-snug">{cleanTitle}</h3>
          <p className="font-mono-num rk-caption text-[var(--rk-muted)]">
            {getTestQuestionCount(test)} Qs · {test.duration_minutes}m · +{mk.positive} / {mk.negative > 0 ? `-${mk.negative}` : '0'}
          </p>
          {showTopic && (
            <p className="rk-caption text-[var(--rk-muted)] truncate">{test.topic}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {summary.attempted ? (
            <>
              <button
                type="button"
                onClick={() => onViewAttempt && onViewAttempt(summary.latestAttempt)}
                className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
              >
                <BarChart3 size={14} className="text-[var(--rk-action-ink)]" />
                <span>Analysis</span>
              </button>
              <button
                type="button"
                onClick={() => onStartTest(test, 'practice')}
                className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold"
              >
                Practice
              </button>
              <button
                type="button"
                onClick={() => onStartTest(test, 'timed')}
                className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Re-attempt</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => onStartTest(test, 'practice')} className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold">
                Practice
              </button>
              <button type="button" onClick={() => onStartTest(test, 'timed')} className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5">
                <Play size={13} fill="currentColor" />
                <span>Timed Test</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  // ============================================================
  // FULL-SCREEN NOTE READER (WITH KATEX MATH + CROSS-LINK TO 5 SETS!)
  // ============================================================
  if (activeNote) {
    const isBookmarked = bookmarkedNotes.includes(activeNote.id);
    // Find linked chapter in registry (if any) to offer 1-tap Practice 5 Sets button
    let linkedChapter = null;
    if (chapterRegistry) {
      for (const s of chapterRegistry.subjects) {
        const ch = s.chapters.find((c) => matchItemToChapter(activeNote, c, s.name));
        if (ch) {
          linkedChapter = { subjectName: s.name, ch };
          break;
        }
      }
    }
    return (
      <div className="space-y-5 pb-12">
        {/* Sticky Editorial Top Scroll Reading Progress Ribbon */}
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none"
          style={{ backgroundColor: isDark ? 'rgba(230,190,115,0.12)' : 'rgba(11,18,33,0.08)' }}
        >
          <div
            className="h-full transition-[width] duration-150"
            style={{
              width: `${Math.max(4, noteScrollPct)}%`,
              background: isDark
                ? 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2C6)'
                : 'linear-gradient(90deg, #0B1221, #2557F5, #6AA1FF)'
            }}
          />
        </div>

        {/* Sticky Reader Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => { playTick(); setActiveNoteId(null); }}
            className="rk-btn-secondary min-h-[40px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5"
          >
            <ChevronLeft size={15} />
            <span>{noteSubject ? `${noteSubject} Notes` : 'Short Notes'}</span>
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="hidden sm:inline-flex font-mono-num text-[11px] font-bold px-2.5 py-1.5 rounded-full rk-pill-neutral">
              {noteScrollPct}% Read
            </span>
            <button
              type="button"
              onClick={() => {
                playTick();
                setNoteFontScale((s) => (s === 0.94 ? 1 : s === 1 ? 1.12 : 0.94));
              }}
              aria-label="Cycle reading font size"
              className="rk-btn-secondary min-h-[38px] px-3 rounded-full font-mono-num text-xs font-bold"
            >
              {noteFontScale > 1 ? 'A+' : noteFontScale < 1 ? 'A-' : 'A'}
            </button>
            <button
              type="button"
              onClick={() => { playTick(); setHideTricks((v) => !v); }}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${hideTricks ? 'rk-pill-gold border border-[var(--rk-gold-border)]' : 'rk-btn-secondary'}`}
            >
              {hideTricks ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{hideTricks ? 'Show Tricks' : 'Self-Test'}</span>
            </button>
            <button
              type="button"
              onClick={() => { playChime(); onToggleBookmark(activeNote.id); }}
              className={`w-9 h-9 rounded-full flex items-center justify-center ${isBookmarked ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
              aria-label="Bookmark Note"
            >
              {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            </button>
          </div>
        </div>

        {/* Magazine Editorial Hero Banner */}
        <div
          className="relative rounded-[26px] overflow-hidden border p-6 sm:p-7 space-y-3"
          style={{
            backgroundColor: isDark ? '#090C14' : '#0B1221',
            borderColor: isDark ? 'rgba(230,190,115,0.28)' : 'rgba(37,87,245,0.30)',
            color: '#FAF8F4',
            boxShadow: 'var(--rk-elev-2)'
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isDark
                ? 'radial-gradient(420px 240px at 92% 10%, rgba(230,190,115,0.16), transparent 72%)'
                : 'radial-gradient(420px 240px at 92% 10%, rgba(37,87,245,0.26), transparent 72%)'
            }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] bg-white/10 text-[#FAEAAC] border border-white/15">
                {activeNote.subject}
              </span>
              <span className="font-mono-num text-xs font-semibold text-white/70">
                {activeNote.estimated_read_mins}m read · {activeNote.sections.length} concepts
              </span>
            </div>
            {linkedChapter && (
              <button
                type="button"
                onClick={() => { playTick(); jumpToChapterMocks(linkedChapter.subjectName, linkedChapter.ch.slug); }}
                className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[11px] font-extrabold flex items-center gap-1.5 transition-colors border border-white/15"
              >
                <Target size={12} className="text-[#E6BE73]" />
                <span>Practice 5 Sets →</span>
              </button>
            )}
          </div>
          <h1 className="relative z-10 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            {activeNote.chapter}
          </h1>
        </div>

        {/* Concept Editorial Cards */}
        <div className="space-y-4" style={{ fontSize: `${15 * noteFontScale}px` }}>
          {activeNote.sections.map((sec, idx) => (
            <motion.article
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.28 }}
              className="rk-surface p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-[10px] rk-pill-terracotta shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--rk-ink)]">
                  {sec.heading}
                </h2>
              </div>

              {/* Core Concept & Glassmorphic Formula Vault */}
              <div className="rounded-[18px] p-4 space-y-3 bg-[var(--rk-surface-2)] border border-[var(--rk-border)] border-l-[3px] border-l-[var(--rk-terracotta)]">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--rk-muted)]">
                  Core Concept &amp; Formulas
                </p>
                <p className="leading-relaxed font-medium text-[var(--rk-ink)]">
                  <RichMathText text={sec.core_concept} />
                </p>
                {sec.formulas && sec.formulas.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {sec.formulas.map((f, fIdx) => (
                      <li
                        key={fIdx}
                        className="font-bold rounded-[12px] px-3.5 py-2.5 border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] overflow-x-auto"
                      >
                        <RichMathText text={f} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 10-Second Short Trick */}
              <div className="pill-mint rounded-[18px] p-4 border-l-[3px] border-l-[var(--rk-success)]">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5">
                  <Lightbulb size={14} />
                  <span>10-Second Short Trick</span>
                </div>
                {hideTricks ? (
                  <p className="text-xs font-semibold italic opacity-80">
                    Self-Test Recall active — tap &ldquo;Show Tricks&rdquo; above to verify.
                  </p>
                ) : (
                  <p className="font-semibold leading-relaxed">
                    <RichMathText text={sec.short_trick} />
                  </p>
                )}
              </div>

              {/* Common Exam Trap */}
              <div className="pill-coral rounded-[18px] p-4 border-l-[3px] border-l-[var(--rk-danger)]">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] mb-1.5">
                  <AlertTriangle size={14} />
                  <span>Common Exam Trap</span>
                </div>
                <p className="font-semibold leading-relaxed">
                  <RichMathText text={sec.exam_trap} />
                </p>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playSuccess();
              onNoteReadComplete();
              setActiveNoteId(null);
            }}
            className="rk-btn-primary min-h-[48px] px-6 text-sm flex items-center gap-2"
          >
            <CheckCircle2 size={16} />
            <span>Mark Chapter Revised (+20 XP)</span>
          </motion.button>
          {linkedChapter && (
            <button
              type="button"
              onClick={() => { playTick(); jumpToChapterMocks(linkedChapter.subjectName, linkedChapter.ch.slug); }}
              className="rk-btn-secondary min-h-[48px] px-5 text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
            >
              <Play size={14} className="text-[var(--rk-terracotta)]" />
              <span>Practice Chapter Mocks</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Reusable Subject Hub Renderer (Part B Technical + Part A Non-Tech) for both Mocks & Notes!
  const renderRegistrySubjectGrid = (mode) => {
    const isMockMode = mode === 'mock';
    const partB = chapterRegistry.subjects.filter((s) => s.part.includes('Part B'));
    const partA = chapterRegistry.subjects.filter((s) => s.part.includes('Part A'));

    const renderPartGroup = (title, badge, list) => (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-extrabold uppercase tracking-wider opacity-75">{title}</p>
          <span className="pill-ice text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">{badge}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 gap-3">
          {list.map((s) => {
            const st = getSubjectAccent(s.name);
            const highCount = s.chapters.filter((c) => c.priority === 'High').length;
            let liveCount = 0;
            let doneCount = 0;
            let totalTarget = s.chapters.length;

            if (isMockMode) {
              const subjTests = chapterMocks.filter((t) => normalizeChapterKey(t.subject) === normalizeChapterKey(s.name));
              liveCount = subjTests.length;
              doneCount = countAttemptedIn(subjTests);
              totalTarget = s.chapters.length * 5;
            } else {
              const subjNotes = s.chapters.filter((c) => Boolean(getNoteForChapter(s.name, c)));
              liveCount = subjNotes.length;
              doneCount = subjNotes.filter((c) => bookmarkedNotes.includes(getNoteForChapter(s.name, c)?.id)).length;
              totalTarget = s.chapters.length;
            }
            const pct = liveCount > 0 ? Math.round((doneCount / Math.max(1, liveCount)) * 100) : 0;

            return (
              <motion.button
                key={s.name}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                transition={RK_SPRINGS.tap}
                onClick={() => {
                  if (isMockMode) {
                    setMockSubject(s.name);
                    setMockChapterSlug(null);
                    setChapterPriorityFilter('All');
                    setChapterSearch('');
                  } else {
                    setNoteSubject(s.name);
                    setNotePriorityFilter('All');
                    setNoteSearch('');
                  }
                }}
                className="rk-crystal-block p-4 sm:p-5 text-left flex flex-col justify-between gap-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="rk-pill-terracotta font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                    {s.marks}
                  </span>
                  <ChevronRight size={14} className="text-[var(--rk-muted)] shrink-0" />
                </div>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] truncate">{s.name}</h3>
                  <p className="text-[11px] font-semibold mt-0.5 truncate text-[var(--rk-muted)]">
                    {s.chapters.length} Chapters · {highCount} High-Yield
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(liveCount > 0 ? 8 : 3, pct)}%`,
                        background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)'
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono-num font-bold">
                    <span className={liveCount > 0 ? 'text-[var(--rk-success)]' : 'text-[var(--rk-muted)]'}>
                      {isMockMode
                        ? (liveCount > 0 ? `${liveCount} Sets Live` : `${s.chapters.length * 5} Sets Planned`)
                        : (liveCount > 0 ? `${liveCount}/${s.chapters.length} Notes Live` : `${s.chapters.length} Chapters`)}
                    </span>
                    {isMockMode && liveCount > 0 && (
                      <span className="text-[var(--rk-muted)]">{doneCount}/{liveCount} Done</span>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );

    return (
      <div className="space-y-5">
        {renderPartGroup('Part B • Technical (10+2 NCERT)', '60 Marks', partB)}
        {renderPartGroup('Part A • Non-Technical', '60 Marks', partA)}
      </div>
    );
  };

  // Active Registry Subject & Chapter objects
  const activeMockSubjObj = chapterRegistry && mockSubject
    ? chapterRegistry.subjects.find((s) => s.name === mockSubject) || null
    : null;
  const activeMockChapterObj = activeMockSubjObj && mockChapterSlug
    ? activeMockSubjObj.chapters.find((c) => c.slug === mockChapterSlug) || null
    : null;
  const activeNoteSubjObj = chapterRegistry && noteSubject
    ? chapterRegistry.subjects.find((s) => s.name === noteSubject) || null
    : null;

  const totalExamTestsCount = Math.max(1, tests.length);
  const completedExamTestsCount = countAttemptedIn(tests);
  const examCompletionPct = Math.round((completedExamTestsCount / totalExamTestsCount) * 100);

  return (
    <div className="space-y-5">
      {/* Ultra Pro Max Exam Cockpit Header */}
      <div className="rk-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => { playTick(); onBack(); }}
            className="rk-btn-secondary w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--rk-ink)] truncate">
                {exam.name}
              </h1>
              <span className="pill-mint text-[10px] font-mono-num font-extrabold uppercase px-2.5 py-0.5 rounded-full shrink-0">
                {exam.status}
              </span>
            </div>
            <p className="text-xs font-medium text-[var(--rk-muted)] truncate mt-0.5">
              {chapterRegistry?.patternTag || exam.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Paper Mastery</p>
            <p className="font-mono-num text-xs font-extrabold text-[var(--rk-ink)] mt-0.5">
              {completedExamTestsCount} / {tests.length} Completed
            </p>
          </div>
          <AnimatedProgressRing percentage={examCompletionPct} size={56} strokeWidth={5} isDark={isDark} />
        </div>
      </div>

      {/* Spring-Sliding layoutId Cockpit Tabs: Mocks | PYQs | Notes */}
      <div className="rk-surface-sunken p-1.5 rounded-full grid grid-cols-3 gap-1 max-w-md border border-[var(--rk-border)]">
        {[
          { id: 'mock', label: mockOnlyTests.length > 0 ? `Mocks (${mockOnlyTests.length})` : 'Mocks' },
          { id: 'pyq', label: `PYQs (${pyqTests.length})` },
          { id: 'notes', label: `Notes (${notes.length})` }
        ].map((tab) => {
          const active = innerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { playTick(); setInnerTab(tab.id); }}
              className={`relative py-2.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="ultraExamInnerTabPill"
                  transition={RK_SPRINGS.layout}
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: 'var(--rk-action)' }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================
          TAB 1: MOCK TESTS (STRICT ZERO PYQs — WEIGHTAGE-WISE CHAPTER LADDER)
          ============================================================ */}
      {innerTab === 'mock' && (
        <div className="space-y-4">
          {mockFolder === null && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Folder 1: Chapter-wise Mocks (Primary Focus — 5 Sets x 20 Qs = 100 Qs/Chapter) */}
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => { playTick(); setMockFolder('chapter'); }}
                  className="relative rounded-[24px] overflow-hidden border p-5 text-left flex flex-col justify-between gap-4"
                  style={{
                    backgroundColor: isDark ? '#090C14' : '#0B1221',
                    borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(37,87,245,0.30)',
                    boxShadow: 'var(--rk-elev-2)'
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-[16px] bg-white/10 border border-white/15 text-[#FAEAAC] flex items-center justify-center shrink-0">
                      <FolderOpen size={22} />
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-300 text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full">
                      {chapterRegistry ? `${totalRegistryChapters} Chapters` : `${chapterMocks.length} Live`}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-white">Chapter-wise Mocks</h3>
                    <p className="text-xs text-white/70 mt-0.5">
                      {chapterRegistry
                        ? 'Weightage-wise 6 Subjects → 5 Sets × 20 Qs (100 Qs/chapter)'
                        : 'Subject → Chapter drills for targeted mastery'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold pt-2.5 border-t border-white/10">
                    <span className="text-[#E6BE73]">
                      {chapterMocks.length > 0
                        ? `${chapterMocks.length} Sets Live · ${countAttemptedIn(chapterMocks)} Done`
                        : chapterRegistry ? '6 Subjects · High-Yield First' : 'Ready for upload'}
                    </span>
                    <ChevronRight size={15} className="text-[#E6BE73]" />
                  </div>
                </motion.button>

                {/* Folder 2: Full-Length Mocks */}
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => { playTick(); setMockFolder('full'); }}
                  className="rk-crystal-block p-5 text-left flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl pill-ice flex items-center justify-center shrink-0">
                      <Target size={22} />
                    </div>
                    <span className="pill-ice text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                      {fullMocks.length} {fullMocks.length === 1 ? 'Mock' : 'Mocks'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">Full-Length Mocks</h3>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Complete 120-Q exam simulation on latest pattern
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold pt-2 border-t border-[var(--rk-border)]">
                    <span className={fullMocks.length > 0 ? 'text-[var(--rk-success-ink)]' : 'opacity-60'}>
                      {fullMocks.length > 0 ? `${countAttemptedIn(fullMocks)}/${fullMocks.length} Attempted` : 'Uploading Soon'}
                    </span>
                    <ChevronRight size={15} className="text-[var(--rk-terracotta)]" />
                  </div>
                </motion.button>

                {/* Folder 3: Sectional Boosters (shown whenever sectional mocks exist) */}
                {sectionalMocks.length > 0 && (
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => { playTick(); setMockFolder('sectional'); }}
                    className="rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 sm:col-span-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-[14px] pill-mint flex items-center justify-center shrink-0">
                          <Zap size={20} />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Sectional Speed Boosters</h3>
                          <p className="text-xs text-[var(--rk-muted)]">
                            {sectionalMocks.length} Sets · {countAttemptedIn(sectionalMocks)}/{sectionalMocks.length} Attempted
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-[var(--rk-terracotta)]" />
                    </div>
                  </motion.button>
                )}
              </div>

              {mockOnlyTests.length === 0 && pyqTests.length > 0 && (
                <div className="glass-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold">Explore Chapter Syllabus or Practice Official PYQs</p>
                    <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {pyqTests.length} official PYQs are already live in the PYQs tab.
                    </p>
                  </div>
                  <button type="button" onClick={() => setInnerTab('pyq')} className="btn-liquid-blue px-4 py-2 text-xs shrink-0">
                    Open PYQs →
                  </button>
                </div>
              )}
            </>
          )}

          {/* Inside Full-Length Mocks */}
          {mockFolder === 'full' && (
            <div className="space-y-3.5">
              <button type="button" onClick={() => setMockFolder(null)} className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5">
                <ChevronLeft size={14} />
                <span>Full-Length Mocks ({fullMocks.length})</span>
              </button>
              {fullMocks.length > 0 ? (
                <div className="space-y-3">{fullMocks.map((t) => renderTestCard(t, true))}</div>
              ) : (
                <div className="glass-card p-8 text-center space-y-2">
                  <p className="text-sm font-extrabold">No Full-Length Mocks published yet</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Upload a Mock JSON with category: &ldquo;Mock&rdquo; &amp; mock_type: &ldquo;full&rdquo; from Admin Studio.</p>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 1: CHAPTER-WISE MOCKS -> SUBJECT GRID */}
          {mockFolder === 'chapter' && !mockSubject && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => setMockFolder(null)} className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5">
                  <ChevronLeft size={14} />
                  <span>Chapter-wise Mocks • Select Subject</span>
                </button>
                {chapterMocks.length > 0 && (
                  <span className="pill-mint text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                    {countAttemptedIn(chapterMocks)}/{chapterMocks.length} Live Sets Done
                  </span>
                )}
              </div>

              {chapterRegistry ? (
                renderRegistrySubjectGrid('mock')
              ) : dynamicMockSubjectGroups.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {dynamicMockSubjectGroups.map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <button
                        key={g.subject}
                        type="button"
                        onClick={() => setMockSubject(g.subject)}
                        className="glass-card p-4 text-left space-y-2.5 hover:scale-[1.01] transition-transform"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`${st.pill} text-[10px] font-extrabold px-2.5 py-0.5 rounded-full`}>
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-slate-400" />
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold truncate">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full tactile-input overflow-hidden">
                            <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${Math.max(4, pct)}%` }} />
                          </div>
                          <p className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="glass-card p-8 text-center space-y-2">
                  <p className="text-sm font-extrabold">No Chapter-wise Tests published yet</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Upload a 5-Set Chapter JSON bundle from Admin Studio.</p>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 2: FIXED WEIGHTAGE-WISE CHAPTER LIST INSIDE SELECTED SUBJECT */}
          {mockFolder === 'chapter' && mockSubject && !mockChapterSlug && activeMockSubjObj && (() => {
            const st = getSubjectAccent(activeMockSubjObj.name);
            const subjTests = chapterMocks.filter((t) => normalizeChapterKey(t.subject) === normalizeChapterKey(activeMockSubjObj.name));
            const subjDone = countAttemptedIn(subjTests);
            const q = chapterSearch.trim().toLowerCase();
            const filteredChapters = activeMockSubjObj.chapters
              .map((ch, idx) => ({ ...ch, num: idx + 1 }))
              .filter((ch) => (chapterPriorityFilter === 'All' ? true : ch.priority === chapterPriorityFilter))
              .filter((ch) => !q || ch.name.toLowerCase().includes(q) || ch.focus.toLowerCase().includes(q));
            const hiCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'High').length;
            const medCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Medium').length;
            const lowCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Low').length;

            return (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => { setMockSubject(null); setChapterPriorityFilter('All'); setChapterSearch(''); }}
                    className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <ChevronLeft size={14} />
                    <span>Subjects</span>
                  </button>
                  <span className={`${st.pill} text-[11px] font-extrabold px-3 py-1 rounded-full`}>
                    {activeMockSubjObj.name} • {activeMockSubjObj.marks}
                  </span>
                </div>

                {/* Subject Overview Banner */}
                <div className="navy-card p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider">
                        {activeMockSubjObj.part} • {activeMockSubjObj.level}
                      </p>
                      <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                        {activeMockSubjObj.name} ({activeMockSubjObj.chapters.length} Chapters)
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-emerald-300 tabular-nums">{subjTests.length} Sets Live</p>
                      <p className="text-[10px] text-slate-300">{subjDone} Completed • 5 Sets/Ch</p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
                      style={{ width: `${Math.max(4, Math.round((subjDone / Math.max(1, subjTests.length || activeMockSubjObj.chapters.length * 5)) * 100))}%` }}
                    />
                  </div>
                </div>

                {/* Search + Weightage Priority Filter */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder={`Search ${activeMockSubjObj.name} chapters or topics...`}
                      className="tactile-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {[
                      { id: 'All', label: `All (${activeMockSubjObj.chapters.length})` },
                      { id: 'High', label: `High Priority (${hiCount})` },
                      { id: 'Medium', label: `Medium (${medCount})` },
                      { id: 'Low', label: `Low (${lowCount})` }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setChapterPriorityFilter(f.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all ${
                          chapterPriorityFilter === f.id ? 'btn-liquid-blue text-white' : 'tactile-btn'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Weightage-First Chapter Cards (High = heavier anchor, Low = lighter/compact) */}
                <div className="space-y-2.5">
                  {filteredChapters.map((ch) => {
                    const chTests = getTestsForChapter(activeMockSubjObj.name, ch);
                    const chDone = countAttemptedIn(chTests);
                    const chNote = getNoteForChapter(activeMockSubjObj.name, ch);
                    const isHigh = ch.priority === 'High';
                    const isLow = ch.priority === 'Low';

                    return (
                      <button
                        key={ch.slug}
                        type="button"
                        onClick={() => setMockChapterSlug(ch.slug)}
                        className={`w-full rk-surface text-left flex flex-col gap-3 transition-colors hover:bg-[var(--rk-surface-2)] ${
                          isHigh
                            ? 'p-4 sm:p-5 border-l-4 border-l-[var(--rk-danger)]'
                            : isLow
                              ? 'p-3.5 opacity-90'
                              : 'p-4 border-l-2 border-l-[var(--rk-action-border)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
                              {String(ch.num).padStart(2, '0')}
                            </span>
                            <span
                              className={`rk-caption font-bold px-2.5 py-0.5 rounded-[12px] ${
                                isHigh ? 'pill-coral' : isLow ? 'rk-pill-neutral' : 'pill-ice'
                              }`}
                            >
                              {isHigh ? 'High Weightage' : ch.priority}
                            </span>
                            <span className="font-mono-num rk-caption font-bold px-2 py-0.5 rounded-[12px] rk-pill-gold">
                              {ch.pyqs}
                            </span>
                            {ch.cls && (
                              <span className="rk-caption text-[var(--rk-muted)] font-semibold">
                                Class {ch.cls}
                              </span>
                            )}
                          </div>
                          <ChevronRight size={16} className="text-[var(--rk-muted)] shrink-0 mt-0.5" />
                        </div>

                        <div className="space-y-0.5">
                          <h3 className={`font-display font-bold leading-snug ${isHigh ? 'text-[17px]' : isLow ? 'text-[14px]' : 'text-[15px]'}`}>
                            {ch.name}
                          </h3>
                          <p className="rk-caption text-[var(--rk-muted)] line-clamp-1">
                            {ch.focus}
                          </p>
                        </div>

                        {/* Connected 5-Set Physical Mini-Path (Rail + Numbered Nodes, NOT Dots) */}
                        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--rk-border)]">
                          <div className="flex items-center flex-1 max-w-[200px]" aria-label={`${chDone} of 5 sets completed`}>
                            {[1, 2, 3, 4, 5].map((setNum, sIdx) => {
                              const setTest = chTests.find((t) => extractChapterSetNumber(t) === setNum) || chTests[setNum - 1];
                              const isDone = setTest && attempts.some((a) => a.testId === setTest.id);
                              const isLive = Boolean(setTest);
                              return (
                                <React.Fragment key={setNum}>
                                  <span
                                    title={`Set ${setNum}: ${isDone ? 'Completed' : isLive ? 'Live' : 'Queued'}`}
                                    className={`w-6 h-6 rounded-full font-mono-num text-[10px] font-bold flex items-center justify-center shrink-0 border ${
                                      isDone
                                        ? 'rk-pill-gold border-[var(--rk-gold)]'
                                        : isLive
                                          ? 'bg-[var(--rk-action)] text-white border-[var(--rk-action)]'
                                          : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border-strong)]'
                                    }`}
                                  >
                                    {isDone ? <Check size={11} strokeWidth={3} /> : setNum}
                                  </span>
                                  {sIdx < 4 && (
                                    <span
                                      className="h-[2px] flex-1"
                                      style={{
                                        backgroundColor: isDone
                                          ? 'var(--rk-gold)'
                                          : isLive
                                            ? 'var(--rk-action-border)'
                                            : 'var(--rk-border-strong)'
                                      }}
                                    />
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-2 rk-caption font-bold shrink-0">
                            {chNote && <span className="pill-mint text-[11px] px-2 py-0.5 rounded-[12px]">Notes</span>}
                            <span className="font-mono-num text-[var(--rk-muted)]">
                              {chTests.length > 0 ? `${chDone}/${chTests.length} done` : '5 sets queued'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredChapters.length === 0 && (
                    <div className="rk-surface p-8 text-center space-y-1">
                      <p className="rk-body font-bold">No chapters match this filter</p>
                      <p className="rk-caption text-[var(--rk-muted)]">Switch back to “All” priority or clear search.</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* LEVEL 2 FALLBACK (Non-Registry Exams) */}
          {mockFolder === 'chapter' && mockSubject && !activeMockSubjObj && (
            <div className="space-y-3.5">
              <button type="button" onClick={() => setMockSubject(null)} className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5">
                <ChevronLeft size={14} />
                <span>{mockSubject} Chapters ({activeDynamicMockItems.length})</span>
              </button>
              <div className="space-y-3">{activeDynamicMockItems.map((t) => renderTestCard(t, true))}</div>
            </div>
          )}

          {/* LEVEL 3: INSIDE A CHAPTER -> 5-SET PROGRESSION LADDER (5 x 20 = 100 Qs) */}
          {mockFolder === 'chapter' && activeMockSubjObj && activeMockChapterObj && (() => {
            const chTests = getTestsForChapter(activeMockSubjObj.name, activeMockChapterObj);
            const chDone = countAttemptedIn(chTests);
            const chNote = getNoteForChapter(activeMockSubjObj.name, activeMockChapterObj);
            const pri = getPriorityBadge(activeMockChapterObj.priority);
            const totalQsLive = chTests.reduce((acc, t) => acc + getTestQuestionCount(t), 0);

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMockChapterSlug(null)}
                    className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <ChevronLeft size={14} />
                    <span>{activeMockSubjObj.name} Chapters</span>
                  </button>
                  {chNote && (
                    <button
                      type="button"
                      onClick={() => {
                        setNoteSubject(activeMockSubjObj.name);
                        setActiveNoteId(chNote.id);
                      }}
                      className="pill-mint px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                    >
                      <FileText size={13} />
                      <span>Read Notes</span>
                    </button>
                  )}
                </div>

                {/* Navy Chapter Mastery Card */}
                <div className="navy-card p-5 space-y-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`${pri.cls} text-[10px] font-extrabold px-2.5 py-0.5 rounded-full`}>
                      {pri.label}
                    </span>
                    {activeMockChapterObj.cls && (
                      <span className="bg-white/10 text-slate-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                        Class {activeMockChapterObj.cls} NCERT
                      </span>
                    )}
                    <span className="bg-amber-400/20 text-amber-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                      {activeMockChapterObj.pyqs}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-white">{activeMockChapterObj.name}</h2>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      <strong className="text-sky-300">High-Yield Focus:</strong> {activeMockChapterObj.focus}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-300">{chDone}/5 Sets Completed</span>
                      <span className="text-slate-300">{chTests.length}/5 Sets Live • {totalQsLive}/100 Qs</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
                        style={{ width: `${Math.max(4, Math.round((chDone / 5) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* PHYSICAL 5-SET CLIMBING PATH (CONNECTED VERTICAL LADDER RAIL) */}
                <div className="relative pl-10 space-y-3.5">
                  {CHAPTER_SET_LADDER.map((slot, slotIdx) => {
                    const matchedTest = chTests.find((t) => extractChapterSetNumber(t) === slot.num) || null;
                    const summary = matchedTest ? getTestAttemptSummary(matchedTest.id, attempts) : { attempted: false };
                    const isCompleted = summary.attempted;
                    const isLastSlot = slotIdx === CHAPTER_SET_LADDER.length - 1;
                    const prevDone = slotIdx === 0 || (() => {
                      const prevTest = chTests.find((t) => extractChapterSetNumber(t) === CHAPTER_SET_LADDER[slotIdx - 1].num);
                      return prevTest ? attempts.some((a) => a.testId === prevTest.id) : false;
                    })();
                    const isNextActive = Boolean(matchedTest) && !isCompleted && prevDone;

                    return (
                      <div key={slot.num} className="relative">
                        {/* Vertical Connector Line to Next Rung */}
                        {!isLastSlot && (
                          <span
                            aria-hidden="true"
                            className="absolute -left-[25px] top-8 bottom-[-18px] w-[2px]"
                            style={{
                              backgroundColor: isCompleted
                                ? 'var(--rk-gold)'
                                : matchedTest
                                  ? 'var(--rk-action-border)'
                                  : 'transparent',
                              borderLeft: !isCompleted && !matchedTest ? '2px dashed var(--rk-border-strong)' : undefined
                            }}
                          />
                        )}

                        {/* Physical Rung Milestone Node */}
                        <span
                          aria-hidden="true"
                          className={`absolute -left-10 top-4 w-8 h-8 rounded-full font-mono-num rk-caption font-bold flex items-center justify-center border-2 ${
                            isCompleted
                              ? 'rk-pill-gold border-[var(--rk-gold)]'
                              : isNextActive
                                ? 'bg-[var(--rk-action)] text-white border-[var(--rk-action)]'
                                : matchedTest
                                  ? 'bg-[var(--rk-surface-1)] text-[var(--rk-ink)] border-[var(--rk-action-border)]'
                                  : 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border-strong)]'
                          }`}
                        >
                          {isCompleted ? <Check size={14} strokeWidth={3} /> : slot.num}
                        </span>

                        {matchedTest ? (
                          renderTestCard(matchedTest, false, slot)
                        ) : (
                          <div className="rk-surface p-4 flex items-center justify-between gap-3 border-dashed">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="rk-body font-bold">Set {slot.num} · {slot.level}</span>
                                <span className="font-mono-num rk-caption text-[var(--rk-muted)]">20 Qs</span>
                              </div>
                              <p className="rk-caption text-[var(--rk-muted)] truncate">{slot.desc}</p>
                            </div>
                            <span className="rk-pill-neutral px-3 py-1.5 rounded-[12px] rk-caption font-bold shrink-0">
                              Next batch
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Extra sets (>5) if present */}
                  {chTests
                    .filter((t) => !CHAPTER_SET_LADDER.some((s) => s.num === extractChapterSetNumber(t)))
                    .map((t) => renderTestCard(t, false))}
                </div>
              </div>
            );
          })()}

          {/* Inside Sectional Boosters */}
          {mockFolder === 'sectional' && (
            <div className="space-y-3.5">
              <button type="button" onClick={() => setMockFolder(null)} className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5">
                <ChevronLeft size={14} />
                <span>Sectional Boosters ({sectionalMocks.length})</span>
              </button>
              <div className="space-y-3">{sectionalMocks.map((t) => renderTestCard(t, true))}</div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: PYQs (REAL DRILL-DOWN FOLDERS + 2x3 SUBJECT GRID)
          ============================================================ */}
      {innerTab === 'pyq' && (
        <div className="space-y-4">
          {pyqFolder === null && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setPyqFolder('full')}
                className="glass-card p-5 text-left flex flex-col justify-between gap-4 hover:scale-[1.01] transition-transform"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl btn-liquid-blue flex items-center justify-center text-white shrink-0">
                    <FolderOpen size={22} />
                  </div>
                  <span className="pill-mint text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                    {fullPyqTests.length} {fullPyqTests.length === 1 ? 'Paper' : 'Papers'}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Full PYQ Papers</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Complete official shift papers ({fullPyqYears.length > 2 ? `${fullPyqYears[fullPyqYears.length - 1]}–${fullPyqYears[1]}` : 'Official PYQs'})
                  </p>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {countAttemptedIn(fullPyqTests)}/{fullPyqTests.length} Completed
                    </span>
                    <ChevronRight size={15} className="text-blue-500" />
                  </div>
                  <div className="w-full h-1.5 rounded-full tactile-input overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                      style={{ width: `${Math.max(4, Math.round((countAttemptedIn(fullPyqTests) / Math.max(1, fullPyqTests.length)) * 100))}%` }}
                    />
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPyqFolder('subject')}
                className="glass-card p-5 text-left flex flex-col justify-between gap-4 hover:scale-[1.01] transition-transform"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl pill-violet flex items-center justify-center shrink-0">
                    <Folder size={22} />
                  </div>
                  <span className="pill-violet text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                    {subjectWisePyqTests.length} {subjectWisePyqTests.length === 1 ? 'Set' : 'Sets'}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Subject-wise PYQs</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {pyqSubjectGroups.length > 0 ? `${pyqSubjectGroups.length} Subjects • Focused sectional sets` : 'Focused sectional sets by subject'}
                  </p>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {countAttemptedIn(subjectWisePyqTests)}/{subjectWisePyqTests.length} Completed
                    </span>
                    <ChevronRight size={15} className="text-blue-500" />
                  </div>
                  <div className="w-full h-1.5 rounded-full tactile-input overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-400 to-blue-500"
                      style={{ width: `${Math.max(4, Math.round((countAttemptedIn(subjectWisePyqTests) / Math.max(1, subjectWisePyqTests.length)) * 100))}%` }}
                    />
                  </div>
                </div>
              </button>
            </div>
          )}

          {pyqFolder === 'full' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { setPyqFolder(null); setPyqYear('All'); }}
                  className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>Full PYQ Papers ({fullPyqTests.length})</span>
                </button>
                <span className="pill-mint text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(fullPyqTests)}/{fullPyqTests.length} Done
                </span>
              </div>

              {fullPyqYears.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {fullPyqYears.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setPyqYear(y)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                        pyqYear === y ? 'btn-liquid-blue text-white' : 'tactile-btn'
                      }`}
                    >
                      {y === 'All' ? `All (${fullPyqTests.length})` : y}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {filteredFullPyqs.map((test) => renderTestCard(test, false))}
                {filteredFullPyqs.length === 0 && (
                  <div className="glass-card p-8 text-center text-sm font-semibold opacity-75">
                    No full PYQ papers found for this year.
                  </div>
                )}
              </div>
            </div>
          )}

          {pyqFolder === 'subject' && !pyqSubject && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPyqFolder(null)}
                  className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>Subject-wise PYQs ({subjectWisePyqTests.length})</span>
                </button>
                <span className="pill-mint text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(subjectWisePyqTests)}/{subjectWisePyqTests.length} Done
                </span>
              </div>

              {pyqSubjectGroups.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pyqSubjectGroups.map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <button
                        key={g.subject}
                        type="button"
                        onClick={() => setPyqSubject(g.subject)}
                        className="glass-card p-4 text-left space-y-2.5 hover:scale-[1.01] transition-transform"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`${st.pill} text-[10px] font-extrabold px-2.5 py-0.5 rounded-full`}>
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-slate-400" />
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold truncate">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full tactile-input overflow-hidden">
                            <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${Math.max(5, pct)}%` }} />
                          </div>
                          <p className={`text-[10px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="glass-card p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl pill-violet mx-auto flex items-center justify-center">
                    <Folder size={20} />
                  </div>
                  <p className="text-sm font-extrabold">No Subject-wise PYQs uploaded yet</p>
                  <p className={`text-xs max-w-xs mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Subject-wise PYQ sets for {exam.name} will appear here once published from Admin Studio.
                  </p>
                </div>
              )}
            </div>
          )}

          {pyqFolder === 'subject' && pyqSubject && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPyqSubject(null)}
                  className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>{pyqSubject} PYQs ({activePyqSubjectItems.length})</span>
                </button>
                <span className="pill-mint text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(activePyqSubjectItems)}/{activePyqSubjectItems.length} Done
                </span>
              </div>
              <div className="space-y-3">
                {activePyqSubjectItems.map((test) => renderTestCard(test, true))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 3: CHAPTER-WISE SHORT NOTES (SUBJECTS -> FIXED CHAPTER LIST)
          ============================================================ */}
      {innerTab === 'notes' && (
        chapterRegistry ? (
          <div className="space-y-4">
            {!noteSubject ? (
              <>
                <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold">Chapter-wise Short Notes ({totalRegistryChapters} Chapters)</p>
                    <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Formula sheets, 10s tricks &amp; common exam traps synced with your syllabus
                    </p>
                  </div>
                  <span className="pill-mint text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0">
                    {notes.length} Published
                  </span>
                </div>
                {renderRegistrySubjectGrid('notes')}
              </>
            ) : activeNoteSubjObj && (() => {
              const st = getSubjectAccent(activeNoteSubjObj.name);
              const q = noteSearch.trim().toLowerCase();
              const filteredChs = activeNoteSubjObj.chapters
                .map((ch, idx) => ({ ...ch, num: idx + 1, note: getNoteForChapter(activeNoteSubjObj.name, ch) }))
                .filter((ch) => (notePriorityFilter === 'All' ? true : ch.priority === notePriorityFilter))
                .filter((ch) => !q || ch.name.toLowerCase().includes(q) || ch.focus.toLowerCase().includes(q));
              const liveNotesCount = activeNoteSubjObj.chapters.filter((c) => Boolean(getNoteForChapter(activeNoteSubjObj.name, c))).length;

              return (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { setNoteSubject(null); setNotePriorityFilter('All'); setNoteSearch(''); }}
                      className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                    >
                      <ChevronLeft size={14} />
                      <span>All Subjects</span>
                    </button>
                    <span className={`${st.pill} text-[11px] font-extrabold px-3 py-1 rounded-full`}>
                      {activeNoteSubjObj.name} • {liveNotesCount}/{activeNoteSubjObj.chapters.length} Live
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={noteSearch}
                        onChange={(e) => setNoteSearch(e.target.value)}
                        placeholder={`Search ${activeNoteSubjObj.name} chapter notes...`}
                        className="tactile-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {['All', 'High', 'Medium', 'Low'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setNotePriorityFilter(f)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all ${
                            notePriorityFilter === f ? 'btn-liquid-blue text-white' : 'tactile-btn'
                          }`}
                        >
                          {f === 'All' ? 'All Priority' : `${f} Priority`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {filteredChs.map((ch) => {
                      const pri = getPriorityBadge(ch.priority);
                      const isBookmarked = ch.note && bookmarkedNotes.includes(ch.note.id);
                      return (
                        <div
                          key={ch.slug}
                          className={`glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            ch.note ? 'ring-1 ring-emerald-400/40' : 'opacity-80'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-extrabold opacity-45 tabular-nums">{String(ch.num).padStart(2, '0')}</span>
                              <span className={`${pri.cls} text-[10px] font-extrabold px-2 py-0.5 rounded-full`}>{pri.label}</span>
                              {ch.cls && (
                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                  Class {ch.cls}
                                </span>
                              )}
                              <span className="pill-butter text-[10px] font-extrabold px-2 py-0.5 rounded-full">{ch.pyqs}</span>
                            </div>
                            <h3 className="text-sm sm:text-base font-extrabold leading-snug">{ch.name}</h3>
                            <p className={`text-[11px] line-clamp-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {ch.note ? `${ch.note.sections.length} revision cards • ${ch.note.estimated_read_mins} min read` : `Focus: ${ch.focus}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {ch.note ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onToggleBookmark(ch.note.id)}
                                  className="w-9 h-9 rounded-full tactile-btn flex items-center justify-center text-blue-600 dark:text-sky-400"
                                  aria-label="Bookmark chapter"
                                >
                                  {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveNoteId(ch.note.id)}
                                  className="btn-liquid-blue px-4 py-2 text-xs flex items-center gap-1.5"
                                >
                                  <span>Read Notes</span>
                                  <ArrowRight size={13} />
                                </button>
                              </>
                            ) : (
                              <span className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                <Lock size={11} />
                                <span>Coming Soon</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {notes.map((note) => {
              const isBookmarked = bookmarkedNotes.includes(note.id);
              return (
                <div key={note.id} className="glass-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">{note.subject}</span>
                      <button type="button" onClick={() => onToggleBookmark(note.id)} className="text-blue-600 dark:text-sky-400" aria-label="Bookmark chapter">
                        {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                      </button>
                    </div>
                    <h3 className="text-base font-extrabold">{note.chapter}</h3>
                    <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{note.sections.length} key sections • {note.estimated_read_mins} min read</p>
                  </div>
                  <button type="button" onClick={() => setActiveNoteId(note.id)} className="btn-liquid-blue w-full py-2.5 text-xs flex items-center justify-center gap-1.5">
                    <span>Open Revision Cards</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
            {notes.length === 0 && <div className="glass-card p-8 text-center text-sm font-semibold opacity-75 sm:col-span-2">No short notes published yet.</div>}
          </div>
        )
      )}
    </div>
  );
}
// ================================================================
// REVISE SUPER-HUB (MISTAKE VAULT | 3D FLASHCARDS | SAVED NOTES)
// ================================================================
function ReviseSuperHub({ appState, setAppState, segment, setSegment, isDark, showToast, onMasterMistake, onOpenNote, onPracticeMistakes }) {
  const { mistakes, exams, notes, bookmarkedNotes } = appState;
  const [examFilter, setExamFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [revealedTricks, setRevealedTricks] = useState({});
  const [masteredCountSession, setMasteredCountSession] = useState(0);
  const reducedMotion = useReducedMotion();

  const allCards = useMemo(() => {
    const cards = [];
    notes.forEach((n) => {
      const ex = exams.find((e) => e.id === n.exam_id);
      n.sections.forEach((sec, idx) => {
        cards.push({
          id: `${n.id}__${idx}`,
          examName: ex ? ex.name : n.exam_id,
          subject: n.subject,
          chapter: n.chapter,
          heading: sec.heading,
          core_concept: sec.core_concept,
          formulas: sec.formulas || [],
          short_trick: sec.short_trick,
          exam_trap: sec.exam_trap
        });
      });
    });
    return cards;
  }, [notes, exams]);

  const [vaultLang, setVaultLang] = useState(appState.uiLang === 'hi' ? 'hi' : 'en');
  const [deckIds, setDeckIds] = useState(() => allCards.map((c) => c.id));
  const [gotItIds, setGotItIds] = useState([]);
  const [isFlipped, setIsFlipped] = useState(false);

  // One-gesture swipe motion values for Flashcards (transform & opacity only)
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-8, 0, 8]);
  const knowOpacity = useTransform(dragX, [24, 96], [0, 1]);
  const reviewOpacity = useTransform(dragX, [-96, -24], [1, 0]);
  const didDragRef = useRef(false);

  useEffect(() => {
    setDeckIds((prev) => {
      const valid = prev.filter((id) => allCards.some((c) => c.id === id));
      const added = allCards.map((c) => c.id).filter((id) => !valid.includes(id) && !gotItIds.includes(id));
      return [...valid, ...added];
    });
  }, [allCards, gotItIds]);

  const currentCard = deckIds.length > 0 ? allCards.find((c) => c.id === deckIds[0]) : null;
  const subjects = ['All', ...Array.from(new Set(mistakes.map((m) => m.subject)))];
  const filteredMistakes = mistakes.filter((m) => {
    if (examFilter !== 'All' && m.examId !== examFilter) return false;
    if (subjectFilter !== 'All' && m.subject !== subjectFilter) return false;
    return true;
  });

  const savedNotesList = notes.filter((n) => bookmarkedNotes.includes(n.id));
  const totalVault = mistakes.length + masteredCountSession;
  const masteryPct = totalVault > 0 ? Math.round((masteredCountSession / totalVault) * 100) : 100;

  const handleFlashcardKnow = useCallback(() => {
    if (!currentCard) return;
    playChime();
    setIsFlipped(false);
    dragX.set(0);
    setGotItIds((prev) => [...prev, currentCard.id]);
    setDeckIds((prev) => prev.slice(1));
    showToast('Card mastered', 'success');
  }, [currentCard, dragX, showToast]);

  const handleFlashcardReviewAgain = useCallback(() => {
    if (!currentCard) return;
    playSoftTap();
    setIsFlipped(false);
    dragX.set(0);
    setDeckIds((prev) => (prev.length > 1 ? [...prev.slice(1), prev[0]] : prev));
    showToast('Queued for review again', 'info');
  }, [currentCard, dragX, showToast]);

  return (
    <div data-mood="calm" className="space-y-5">
      <div className="space-y-1">
        <h1 className="rk-display-md">Revise</h1>
        <p className="rk-body text-[var(--rk-muted)]">
          Clear your mistake queue, flip &amp; swipe flashcards, and revisit bookmarked notes.
        </p>
      </div>

      {/* Animated Segmented Control */}
      <div className="rk-surface-sunken p-1.5 rounded-[16px] grid grid-cols-3 gap-1 max-w-lg">
        {[
          { id: 'mistakes', label: `Mistakes (${mistakes.length})` },
          { id: 'flashcards', label: 'Flashcards' },
          { id: 'saved', label: `Saved (${savedNotesList.length})` }
        ].map((seg) => {
          const active = segment === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => setSegment(seg.id)}
              className={`relative min-h-[44px] px-2 rounded-[12px] rk-caption font-bold transition-colors truncate ${
                active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="ultraReviseSegPill"
                  transition={RK_SPRINGS.layout}
                  className="absolute inset-0 rounded-[12px] bg-[var(--rk-action)]"
                />
              )}
              <span className="relative z-10">{seg.label}</span>
            </button>
          );
        })}
      </div>

      {/* SEGMENT 1: MISTAKE VAULT — CLEAR-THE-QUEUE LOOP */}
      {segment === 'mistakes' && (
        <div className="space-y-4">
          {/* Queue Progress Bar Card */}
          <div className="rk-surface p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-display text-[17px] font-bold">
                  {mistakes.length === 0
                    ? 'Queue cleared'
                    : `${mistakes.length} mistake${mistakes.length > 1 ? 's' : ''} left in queue`}
                </p>
                <p className="rk-caption text-[var(--rk-muted)]">
                  Clear each mistake to lock in <span className="font-mono-num font-bold text-[var(--rk-gold-ink)]">+15 XP</span> and close gaps before exam day.
                </p>
              </div>
              {filteredMistakes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPracticeMistakes(filteredMistakes)}
                  className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
                >
                  <Play size={13} fill="currentColor" />
                  <span>Drill Queue ({filteredMistakes.length})</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono-num rk-caption text-[var(--rk-muted)]">
                <span>Session cleared: {masteredCountSession}</span>
                <span>{masteryPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-[12px] bg-[var(--rk-surface-2)] overflow-hidden">
                <motion.div
                  className="h-full origin-left rounded-[12px]"
                  style={{ backgroundColor: 'var(--rk-gold)' }}
                  initial={false}
                  animate={{ scaleX: Math.max(0.04, masteryPct / 100) }}
                  transition={RK_SPRINGS.layout}
                />
              </div>
            </div>
          </div>

          {/* Queue Filters */}
          {mistakes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                aria-label="Filter mistakes by exam"
                className="rk-input min-h-[44px] px-3.5 rk-caption font-bold"
              >
                <option value="All">All Exams</option>
                {Array.from(new Set(mistakes.map((m) => m.examId))).map((id) => {
                  const ex = exams.find((e) => e.id === id);
                  return <option key={id} value={id}>{ex ? ex.name : id}</option>;
                })}
              </select>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter mistakes by subject"
                className="rk-input min-h-[44px] px-3.5 rk-caption font-bold"
              >
                {subjects.map((s) => <option key={s} value={s}>Subject: {s}</option>)}
              </select>
              <button
                type="button"
                onClick={() => setVaultLang((l) => (l === 'en' ? 'hi' : 'en'))}
                aria-label="Toggle mistake language English or Hindi"
                className="tactile-btn min-h-[44px] w-[72px] rounded-[12px] rk-caption font-bold"
              >
                {vaultLang === 'en' ? 'EN · हिं' : 'हिं · EN'}
              </button>
            </div>
          )}

          {/* Queue Cards or Directional Empty State */}
          {filteredMistakes.length === 0 ? (
            <div className="rk-surface p-8 sm:p-10 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-[12px] rk-pill-gold mx-auto flex items-center justify-center">
                <CheckCircle2 size={22} />
              </div>
              <h3 className="font-display text-[18px] font-bold">
                {vaultLang === 'hi' ? 'क्यू साफ़ है — बढ़िया काम' : 'Queue saaf hai!'}
              </h3>
              <p className="rk-body text-[var(--rk-muted)] max-w-sm mx-auto">
                {vaultLang === 'hi'
                  ? 'अगले मॉक के गलत या कठिन प्रश्न अपने आप यहाँ रिवीजन के लिए आ जाएंगे।'
                  : 'Wrong answers from your next mock land here automatically so you never repeat the same mistake twice.'}
              </p>
            </div>
          ) : (
            <div className={`space-y-3 ${vaultLang === 'hi' ? 'rk-lang-hi' : ''}`}>
              <AnimatePresence initial={false}>
                {filteredMistakes.map((item, idx) => {
                  const ex = exams.find((e) => e.id === item.examId);
                  const isTrickOpen = Boolean(revealedTricks[item.key]);
                  return (
                    <motion.div
                      key={item.key}
                      layout={!reducedMotion}
                      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
                      transition={RK_SPRINGS.layout}
                      className="rk-surface p-4 sm:p-5 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
                            #{idx + 1}
                          </span>
                          <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                            {ex ? ex.name : item.examId}
                          </span>
                          <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                            {item.subject}
                          </span>
                        </div>
                        <span className="font-mono-num rk-caption text-[var(--rk-muted)]">
                          Next: {(item.intervalDays || 1)}d
                        </span>
                      </div>

                      <p className="rk-body-lg font-bold min-w-0 overflow-x-auto">
                        <RichMathText text={item.question.question[vaultLang] || item.question.question.en} />
                      </p>

                      <div className="pill-coral rounded-[12px] p-3 rk-caption font-semibold flex items-start gap-2">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                        <span className="min-w-0 overflow-x-auto">
                          <strong>{vaultLang === 'hi' ? 'परीक्षा जाल:' : 'Exam Trap:'}</strong>{' '}
                          <RichMathText text={getBilingualText(item.question.solution.exam_trap, vaultLang)} />
                        </span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setRevealedTricks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                          className="tactile-btn w-full min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2 text-[var(--rk-success-ink)]">
                            <Lightbulb size={15} />
                            <span>
                              {isTrickOpen
                                ? (vaultLang === 'hi' ? '10s शॉर्ट ट्रिक छुपाएं' : 'Hide 10s Short Trick')
                                : (vaultLang === 'hi' ? '10s शॉर्ट ट्रिक देखें' : 'Reveal 10s Short Trick')}
                            </span>
                          </span>
                          <ChevronDown size={15} className={`transition-transform ${isTrickOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isTrickOpen && (
                          <div className="pill-mint rounded-[12px] p-3.5 mt-2 rk-body font-medium min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(item.question.solution.short_trick, vaultLang)} />
                          </div>
                        )}
                      </div>

                      {/* Clear-the-Queue Action Footer */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--rk-border)]">
                        <button
                          type="button"
                          onClick={() => {
                            const nextInterval = (item.intervalDays || 1) === 1 ? 3 : item.intervalDays === 3 ? 7 : 14;
                            setAppState((prev) => ({
                              ...prev,
                              mistakes: prev.mistakes.map((m) =>
                                m.key === item.key
                                  ? { ...m, intervalDays: nextInterval, nextReviewAt: Date.now() + nextInterval * 86400000 }
                                  : m
                              )
                            }));
                            showToast(`Scheduled next review in ${nextInterval} days`, 'info');
                          }}
                          className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold"
                        >
                          Snooze ({(item.intervalDays || 1) === 1 ? '3d' : item.intervalDays === 3 ? '7d' : '14d'})
                        </button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={RK_SPRINGS.tap}
                          onClick={() => {
                            playSuccess();
                            setMasteredCountSession((c) => c + 1);
                            onMasterMistake(item.key);
                          }}
                          className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
                        >
                          <Check size={15} strokeWidth={3} />
                          <span>Mark Mastered (+15 XP)</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* SEGMENT 2: 3D FLIP FLASHCARDS + ONE-GESTURE KNOW / DON'T-KNOW SWIPE */}
      {segment === 'flashcards' && (
        <div className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num rk-caption font-bold rk-pill-gold px-3 py-1 rounded-[12px]">
              {gotItIds.length} / {allCards.length} mastered
            </span>
            {gotItIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setGotItIds([]);
                  setDeckIds(allCards.map((c) => c.id));
                  setIsFlipped(false);
                  dragX.set(0);
                }}
                className="rk-caption font-bold text-[var(--rk-action-ink)] flex items-center gap-1.5 min-h-[36px]"
              >
                <RefreshCw size={13} />
                <span>Reset Deck</span>
              </button>
            )}
          </div>

          {currentCard ? (
            <>
              <p className="rk-caption text-center text-[var(--rk-muted)]">
                Tap card to flip · Swipe right if you know it, left to review again
              </p>

              <div className="relative select-none pt-1 pb-5">
                {/* 3D Depth-Stacked Physical Cards Behind Active Card */}
                {deckIds.length > 2 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-5 bottom-0 rounded-[24px] border border-[var(--rk-border)] bg-[var(--rk-surface-2)]/70 opacity-55 scale-[0.92] transition-transform duration-300"
                  />
                )}
                {deckIds.length > 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-3 bottom-2 rounded-[24px] border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)]/85 opacity-80 scale-[0.96] shadow-md transition-transform duration-300"
                  />
                )}

                {/* Directional Swipe Feedback Overlays */}
                <motion.div
                  style={{ opacity: knowOpacity }}
                  className="pointer-events-none absolute top-4 right-4 z-20 pill-mint px-3 py-1.5 rounded-[12px] rk-caption font-bold"
                >
                  Know it ✓
                </motion.div>
                <motion.div
                  style={{ opacity: reviewOpacity }}
                  className="pointer-events-none absolute top-4 left-4 z-20 pill-coral px-3 py-1.5 rounded-[12px] rk-caption font-bold"
                >
                  Review again
                </motion.div>

                <motion.div
                  key={currentCard.id}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={RK_SPRINGS.layout}
                  drag={reducedMotion ? false : 'x'}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.65}
                  style={reducedMotion ? undefined : { x: dragX, rotate: cardRotate }}
                  onDragStart={() => { didDragRef.current = true; }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 85) {
                      handleFlashcardKnow();
                    } else if (info.offset.x < -85) {
                      handleFlashcardReviewAgain();
                    }
                    setTimeout(() => { didDragRef.current = false; }, 60);
                  }}
                  onClick={() => {
                    if (didDragRef.current) return;
                    playTick();
                    setIsFlipped((f) => !f);
                  }}
                  className="relative z-10 flip-scene cursor-grab active:cursor-grabbing touch-pan-y"
                >
                  <div className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* FRONT FACE */}
                    <div className="flip-face rk-surface p-5 sm:p-6 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                          {currentCard.examName} · {currentCard.subject}
                        </span>
                        <span className="rk-caption font-mono-num text-[var(--rk-muted)]">Front</span>
                      </div>

                      <div className="my-auto py-4 text-center space-y-2.5">
                        <p className="rk-caption font-bold text-[var(--rk-action-ink)]">{currentCard.chapter}</p>
                        <h3 className="rk-display-sm leading-snug">{currentCard.heading}</h3>
                        <p className="rk-body text-[var(--rk-muted)] min-w-0 overflow-x-auto">
                          <RichMathText text={currentCard.core_concept} />
                        </p>
                      </div>

                      <div className="text-center">
                        <span className="rk-pill-neutral inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] rk-caption font-bold">
                          <RotateCcw size={12} />
                          <span>Tap to flip for formula &amp; trick</span>
                        </span>
                      </div>
                    </div>

                    {/* BACK FACE */}
                    <div className="flip-face flip-back navy-card p-5 sm:p-6 flex flex-col justify-between overflow-y-auto">
                      <div className="flex items-center justify-between mb-2">
                        <span className="rk-caption font-bold text-[#F3D999]">Formulas &amp; 10s Trick</span>
                        <span className="rk-caption text-white/60">Tap to flip back</span>
                      </div>
                      <div className="space-y-2.5 my-auto">
                        {currentCard.formulas.slice(0, 3).map((f, idx) => (
                          <div key={idx} className="bg-white/10 border border-white/15 rounded-[12px] px-3 py-2 rk-caption font-bold text-white min-w-0 overflow-x-auto">
                            <RichMathText text={f} />
                          </div>
                        ))}
                        <div className="bg-emerald-500/20 border border-emerald-400/35 rounded-[12px] p-3 rk-caption text-emerald-100 min-w-0 overflow-x-auto">
                          <strong className="text-emerald-300">10s Trick:</strong> <RichMathText text={currentCard.short_trick} />
                        </div>
                        <div className="bg-rose-500/20 border border-rose-400/35 rounded-[12px] p-3 rk-caption text-rose-100 min-w-0 overflow-x-auto">
                          <strong className="text-rose-300">Trap:</strong> <RichMathText text={currentCard.exam_trap} />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Accessible Full-Height Know / Don't Know Buttons (min 48px) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleFlashcardReviewAgain}
                  className="tactile-btn min-h-[48px] rounded-[12px] rk-body font-bold flex items-center justify-center gap-2"
                >
                  <RotateCcw size={16} />
                  <span>Don&apos;t Know</span>
                </button>
                <button
                  type="button"
                  onClick={handleFlashcardKnow}
                  className="rk-btn-primary min-h-[48px] rk-body font-bold flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={16} />
                  <span>Know It</span>
                </button>
              </div>
            </>
          ) : (
            <div className="rk-surface p-8 sm:p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-[12px] rk-pill-gold mx-auto flex items-center justify-center">
                <Award size={22} />
              </div>
              <h3 className="font-display text-[18px] font-bold">Flashcard deck complete</h3>
              <p className="rk-body text-[var(--rk-muted)]">
                You mastered all <span className="font-mono-num font-bold text-[var(--rk-ink)]">{allCards.length}</span> formula cards.
              </p>
              <button
                type="button"
                onClick={() => {
                  setGotItIds([]);
                  setDeckIds(allCards.map((c) => c.id));
                  setIsFlipped(false);
                }}
                className="rk-btn-primary min-h-[44px] px-5 rk-caption font-bold"
              >
                Practice Deck Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* SEGMENT 3: SAVED NOTES */}
      {segment === 'saved' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {savedNotesList.map((note) => {
            const ex = exams.find((e) => e.id === note.exam_id);
            return (
              <div key={note.id} className="rk-surface p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                      {ex ? ex.name : note.exam_id} · {note.subject}
                    </span>
                    <span className="font-mono-num rk-caption text-[var(--rk-muted)]">{note.estimated_read_mins}m read</span>
                  </div>
                  <h3 className="rk-body-lg font-bold">{note.chapter}</h3>
                  <p className="rk-caption text-[var(--rk-muted)]">
                    <span className="font-mono-num font-bold">{note.sections.length}</span> revision cards
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNote(note.exam_id, note.id)}
                  className="rk-btn-primary w-full min-h-[44px] rk-caption font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Open Reader</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
          {savedNotesList.length === 0 && (
            <div className="rk-surface p-10 text-center sm:col-span-2 space-y-1.5">
              <p className="font-display text-[17px] font-bold">No bookmarked chapters yet</p>
              <p className="rk-body text-[var(--rk-muted)]">
                Open any chapter inside Exams → Notes and tap the bookmark icon to keep formula sheets one tap away.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ================================================================
// INSIGHTS & PROFILE SCREEN (XP TIER + SUBJECT BARS + LEADERBOARD LINK + ACCOUNT)
// ================================================================
function InsightsProfileScreen({
  appState,
  isOwner,
  rankTier,
  targetExam,
  isDark,
  uiLang,
  onToggleTheme,
  onToggleUiLang,
  onToggleLiteMode,
  isInstalledPwa,
  onInstallApp,
  pushStatus,
  pushBusy,
  onTogglePush,
  onOpenTargetPicker,
  onOpenAvatarPicker,
  onEquipBadge,
  onOpenLeaderboard,
  onOpenLegal,
  onLaunchWeakDrill,
  onExportMyData,
  onDeleteAccount,
  onSignOut,
  onResetProgress
}) {
  const { user, attempts, tests } = appState;
  const [showDangerZone, setShowDangerZone] = useState(false);

  const badges = useMemo(() => computeUserBadges(appState), [appState]);
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;
  const currentAvatar = CHARACTER_AVATARS.find((a) => a.id === (appState.avatarId || 'sky_fox')) || CHARACTER_AVATARS[1];

  const subjectBars = useMemo(() => {
    const palette = [
      'from-sky-400 to-blue-600',
      'from-violet-400 to-indigo-600',
      'from-emerald-400 to-teal-600',
      'from-rose-400 to-pink-600',
      'from-amber-400 to-orange-500'
    ];
    const map = {};
    attempts.forEach((a) => {
      const matchedTest = tests.find((t) => t.id === a.testId);
      const sub = matchedTest?.subject || a.subject || 'General';
      if (!map[sub]) map[sub] = { correct: 0, attempted: 0 };
      map[sub].correct += a.correct || 0;
      map[sub].attempted += (a.correct || 0) + (a.wrong || 0);
    });
    return Object.entries(map).map(([name, val], idx) => ({
      name,
      accuracy: val.attempted > 0 ? Math.round((val.correct / val.attempted) * 100) : 0,
      color: palette[idx % palette.length]
    }));
  }, [attempts, tests]);

  const weakestSubject = subjectBars.length > 0
    ? subjectBars.reduce((min, cur) => (cur.accuracy < min.accuracy ? cur : min), subjectBars[0])
    : null;

  const metrics = useMemo(() => {
    if (attempts.length === 0) return { avgSpeed: null, bestPct: 0, avgPct: 0 };
    const avgSpeed = Math.round(attempts.reduce((a, x) => a + (x.avgTimeSec || 40), 0) / attempts.length);
    const pcts = attempts.map((a) => Math.round((a.score / Math.max(1, a.maxScore)) * 100));
    return {
      avgSpeed,
      bestPct: Math.max(...pcts),
      avgPct: Math.round(pcts.reduce((s, v) => s + v, 0) / pcts.length)
    };
  }, [attempts]);

  // Parse collectible badge progress text like "42/100 Qs" into 0..100%
  const getBadgeProgressPct = (b) => {
    if (b.unlocked) return 100;
    const match = String(b.progress || '').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    if (!match) return 8;
    const cur = parseFloat(match[1]);
    const goal = Math.max(1, parseFloat(match[2]));
    return Math.min(99, Math.max(6, Math.round((cur / goal) * 100)));
  };

  // Sort subjects weakest-first so the aspirant immediately sees what to fix next
  const sortedSubjectBars = useMemo(
    () => [...subjectBars].sort((a, b) => a.accuracy - b.accuracy),
    [subjectBars]
  );

  const equippedBadgeObj = badges.find((b) => b.id === appState.equippedBadgeId && b.unlocked);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="rk-display-md">{uiLang === 'hi' ? 'प्रोफ़ाइल और प्रगति' : 'Insights & Profile'}</h1>
          <p className="rk-body text-[var(--rk-muted)]">
            {uiLang === 'hi' ? 'रैंक जर्नी, कलेक्टेबल बैज और विषयवार तैयारी' : 'Your rank climb, collectible badges, and honest subject gaps.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold flex items-center gap-2"
        >
          <Trophy size={15} className="text-[var(--rk-gold)]" />
          <span>Leaderboard</span>
        </button>
      </div>

      {/* CHARACTER AVATAR STAGE + RANK JOURNEY SPINE */}
      <section className="rk-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onOpenAvatarPicker}
              aria-label="Change character avatar"
              className="relative shrink-0 rounded-[20px] p-1 border border-[var(--rk-gold-border)] bg-[var(--rk-surface-2)] focus-visible:outline-none"
            >
              <CharacterAvatar avatarId={appState.avatarId || 'sky_fox'} size={68} />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--rk-action)] text-white flex items-center justify-center border-2 border-[var(--rk-surface-1)]">
                <Sparkles size={11} />
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="rk-display-sm truncate">{user?.name || 'Aspirant'}</h2>
                {isOwner && (
                  <span className="rk-pill-gold rk-caption font-bold px-2 py-0.5 rounded-[12px]">Admin</span>
                )}
              </div>
              <p className="rk-caption font-semibold text-[var(--rk-muted)]">
                {currentAvatar.name} · {currentAvatar.title}
              </p>
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <span className="rk-pill-gold rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                  {rankTier.label}
                </span>
                {equippedBadgeObj && (
                  <span className="rk-pill-neutral rk-caption font-semibold px-2.5 py-0.5 rounded-[12px]">
                    {equippedBadgeObj.title}
                  </span>
                )}
                <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
                  {appState.streak || 1}d streak
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onOpenAvatarPicker}
              className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold"
            >
              Character
            </button>
            <button
              type="button"
              onClick={onOpenTargetPicker}
              className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
            >
              <Target size={14} className="text-[var(--rk-action-ink)]" />
              <span>{targetExam?.name || 'Set Target'}</span>
            </button>
          </div>
        </div>

        {/* Full Signature Rank Conduit Spine */}
        <div className="pt-4 border-t border-[var(--rk-border)]">
          <RankConduit xp={appState.xp || 0} rankTier={rankTier} variant="profile" isDark={isDark} />
        </div>

        {/* Compact 3-Stat Performance Row (JetBrains Mono) */}
        <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-[var(--rk-border)]">
          <div className="rk-surface-sunken p-3 text-center">
            <p className="font-mono-num text-[20px] font-bold">{attempts.length}</p>
            <p className="rk-caption text-[var(--rk-muted)] mt-0.5">Mocks Done</p>
          </div>
          <div className="rk-surface-sunken p-3 text-center">
            <p className="font-mono-num text-[20px] font-bold text-[var(--rk-gold-ink)]">
              {attempts.length > 0 ? `${metrics.bestPct}%` : '—'}
            </p>
            <p className="rk-caption text-[var(--rk-muted)] mt-0.5">Best Score</p>
          </div>
          <div className="rk-surface-sunken p-3 text-center">
            <p className="font-mono-num text-[20px] font-bold">
              {metrics.avgSpeed ? `${metrics.avgSpeed}s` : '—'}
            </p>
            <p className="rk-caption text-[var(--rk-muted)] mt-0.5">Avg Pace/Q</p>
          </div>
        </div>
      </section>

      {/* HONEST SUBJECT STRENGTH BARS + "FIX THIS NEXT" ACTION */}
      <section className="rk-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] font-bold">Subject Strength</h2>
            <p className="rk-caption text-[var(--rk-muted)]">
              Sorted weakest-first so your next session earns maximum marks.
            </p>
          </div>
          {weakestSubject && (
            <button
              type="button"
              onClick={() => onLaunchWeakDrill(weakestSubject.name)}
              className="rk-btn-primary min-h-[40px] px-3.5 rk-caption font-bold flex items-center gap-1.5"
            >
              <Zap size={13} />
              <span>Fix {weakestSubject.name}</span>
            </button>
          )}
        </div>

        {sortedSubjectBars.length === 0 ? (
          <div className="rk-surface-sunken p-6 text-center space-y-1.5">
            <p className="rk-body font-bold">
              {uiLang === 'hi' ? 'पहला मॉक दो, विषयवार ताकत यहीं दिखेगी' : 'Pehla mock do, subject-wise taakat yahin dikhegi'}
            </p>
            <p className="rk-caption text-[var(--rk-muted)]">
              Finish any timed mock or practice test and RANKOS will pinpoint your weakest subject automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--rk-border)]">
            {sortedSubjectBars.map((sub) => {
              const statusLabel = sub.accuracy < 50 ? 'Needs work' : sub.accuracy < 75 ? 'Building' : 'Strong';
              const barColor = sub.accuracy < 50
                ? 'var(--rk-danger)'
                : sub.accuracy < 75
                  ? 'var(--rk-action)'
                  : 'var(--rk-success)';
              const statusCls = sub.accuracy < 50 ? 'pill-coral' : sub.accuracy < 75 ? 'rk-pill-neutral' : 'pill-mint';

              return (
                <div key={sub.name} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rk-body font-bold truncate">{sub.name}</span>
                      <span className={`${statusCls} rk-caption font-bold px-2 py-0.5 rounded-[12px] shrink-0`}>
                        {statusLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono-num rk-body font-bold">{sub.accuracy}%</span>
                      <button
                        type="button"
                        onClick={() => onLaunchWeakDrill(sub.name)}
                        className="tactile-btn min-h-[36px] px-3 rounded-[12px] rk-caption font-bold text-[var(--rk-action-ink)]"
                      >
                        {sub.accuracy < 75 ? 'Fix this next' : 'Sharpen'}
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-[12px] bg-[var(--rk-surface-2)] overflow-hidden">
                    <div
                      className="h-full rounded-[12px]"
                      style={{
                        width: `${Math.max(6, sub.accuracy)}%`,
                        backgroundColor: barColor
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* COLLECTIBLE BADGES TROPHY CASE (WITH PROGRESS BARS) */}
      <section className="rk-surface p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[18px] font-bold">Collectible Badges</h2>
            <p className="rk-caption text-[var(--rk-muted)]">
              Equip any earned medallion to display on your profile and leaderboard.
            </p>
          </div>
          <span className="rk-pill-gold font-mono-num rk-caption font-bold px-3 py-1 rounded-[12px]">
            {unlockedBadgesCount} / {badges.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {badges.map((b) => {
            const isEquipped = appState.equippedBadgeId === b.id && b.unlocked;
            const pct = getBadgeProgressPct(b);

            return (
              <div
                key={b.id}
                className={`rounded-[20px] p-4 border flex flex-col justify-between gap-3 ${
                  b.unlocked
                    ? isEquipped
                      ? 'bg-[var(--rk-gold-soft)] border-[var(--rk-gold)]'
                      : 'bg-[var(--rk-surface-1)] border-[var(--rk-gold-border)]'
                    : 'bg-[var(--rk-surface-2)] border-[var(--rk-border)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Sculpted Collectible Medallion */}
                  <div
                    className={`w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 border ${
                      b.unlocked
                        ? 'rk-pill-gold border-[var(--rk-gold)]'
                        : 'bg-[var(--rk-surface-1)] text-[var(--rk-muted)] border-[var(--rk-border-strong)]'
                    }`}
                  >
                    {b.unlocked ? <Award size={20} /> : <Lock size={16} />}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="rk-body font-bold truncate">{b.title}</p>
                      {b.unlocked && (
                        <span className="font-mono-num rk-caption font-bold text-[var(--rk-gold-ink)]">Earned</span>
                      )}
                    </div>
                    <p className="rk-caption text-[var(--rk-muted)] leading-snug">{b.desc}</p>
                  </div>
                </div>

                {b.unlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipBadge(b.id)}
                    className={`w-full min-h-[40px] rounded-[12px] rk-caption font-bold ${
                      isEquipped ? 'rk-pill-gold' : 'tactile-btn'
                    }`}
                  >
                    {isEquipped ? 'Equipped on Profile' : 'Equip Medallion'}
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono-num rk-caption text-[var(--rk-muted)]">
                      <span>{b.progress}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-[12px] bg-[var(--rk-surface-1)] overflow-hidden">
                      <div
                        className="h-full rounded-[12px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: 'var(--rk-gold)'
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* PREFERENCES & ACCOUNT */}
      <section className="rk-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--rk-border)]">
          <h2 className="font-display text-[17px] font-bold">Preferences &amp; Account</h2>
        </div>

        <div className="divide-y divide-[var(--rk-border)]">
          {/* Theme */}
          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="rk-body font-bold">Appearance</p>
              <p className="rk-caption text-[var(--rk-muted)]">
                {isDark ? 'NOVA Obsidian (Dark)' : 'ZENITH Porcelain (Light)'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold flex items-center gap-2"
            >
              {isDark ? <Sun size={15} className="text-[var(--rk-gold)]" /> : <Moon size={15} className="text-[var(--rk-action-ink)]" />}
              <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
            </button>
          </div>

          {/* Language */}
          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="rk-body font-bold">Interface Language</p>
              <p className="rk-caption text-[var(--rk-muted)]">
                {uiLang === 'hi' ? 'हिंदी (Devanagari +10% line-height)' : 'English (Bilingual exam toggle stays available)'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleUiLang}
              className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold"
            >
              {uiLang === 'hi' ? 'English' : 'हिंदी'}
            </button>
          </div>

          {/* Lite Mode */}
          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="rk-body font-bold">Lite Mode (Low-End Android 60fps)</p>
              <p className="rk-caption text-[var(--rk-muted)]">
                Disables blur, ambient motion, and confetti for battery savings.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleLiteMode}
              className={`min-h-[44px] px-4 rounded-[12px] rk-caption font-bold ${
                appState.liteMode ? 'rk-btn-primary' : 'tactile-btn'
              }`}
            >
              {appState.liteMode ? 'Lite: ON' : 'Lite: OFF'}
            </button>
          </div>

          {/* Study Reminders */}
          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="rk-body font-bold">Daily Study Reminders</p>
              <p className="rk-caption text-[var(--rk-muted)]">
                {pushStatus === 'granted' ? 'Notifications active' : 'Stay on streak with one gentle reminder'}
              </p>
            </div>
            <button
              type="button"
              onClick={onTogglePush}
              disabled={pushBusy}
              className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold"
            >
              {pushBusy ? 'Saving...' : pushStatus === 'granted' ? 'Enabled' : 'Enable'}
            </button>
          </div>

          {/* PWA Install */}
          {!isInstalledPwa && (
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="rk-body font-bold">Install RANKOS App</p>
                <p className="rk-caption text-[var(--rk-muted)]">Launch full-screen from your home screen.</p>
              </div>
              <button
                type="button"
                onClick={onInstallApp}
                className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold flex items-center gap-1.5"
              >
                <Download size={14} />
                <span>Install</span>
              </button>
            </div>
          )}

          {/* Account Actions & Privacy */}
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onExportMyData} className="tactile-btn min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold">
                Export My Data
              </button>
              <button type="button" onClick={() => onOpenLegal('privacy')} className="tactile-btn min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold">
                Privacy
              </button>
              <button type="button" onClick={() => onOpenLegal('terms')} className="tactile-btn min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold">
                Terms
              </button>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="tactile-btn min-h-[40px] px-4 rounded-[12px] rk-caption font-bold flex items-center gap-1.5 text-[var(--rk-danger-ink)]"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Collapsible Danger Zone */}
          <div>
            <button
              type="button"
              onClick={() => setShowDangerZone((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between rk-caption font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)]"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-[var(--rk-danger)]" />
                <span>Advanced · Reset or Delete Account</span>
              </span>
              <ChevronDown size={15} className={`transition-transform ${showDangerZone ? 'rotate-180' : ''}`} />
            </button>
            {showDangerZone && (
              <div className="px-5 pb-4 pt-2 border-t border-[var(--rk-border)] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="tactile-btn min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
                >
                  <RotateCcw size={13} />
                  <span>Reset My Progress</span>
                </button>
                <button
                  type="button"
                  onClick={onDeleteAccount}
                  className="tactile-btn min-h-[40px] px-3.5 rounded-[12px] rk-caption font-bold text-[var(--rk-danger-ink)] flex items-center gap-1.5"
                >
                  <Trash2 size={13} />
                  <span>Delete Account</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
// ================================================================
// CBT TEST ENGINE & PRACTICE MODE
// ================================================================
function TestEngineScreen({ session, isDark, onToggleTheme, mistakes, onToggleMistake, onExit, onSubmit, showToast, registerBackHandler, onBackDepthChange }) {
  const { test, mode, resumeData } = session;
  const questions = test.questions || [];
  const marking = useMemo(() => getEffectiveMarking(test), [test]);
  const marksPositive = marking.positive;
  const marksNegative = marking.negative;

  // Build subject/section groups so students can jump directly to any subject (GK, Reasoning, Quant, English, Physics, Maths...)
  const { questionSubjects, subjectSections } = useMemo(() => {
    const qSubs = questions.map((q) => extractQuestionSubject(q, test.subject || 'General'));
    const order = [];
    const map = {};
    qSubs.forEach((sub, idx) => {
      if (!map[sub]) {
        map[sub] = [];
        order.push(sub);
      }
      map[sub].push(idx);
    });
    return {
      questionSubjects: qSubs,
      subjectSections: order.map((name) => ({ name, indices: map[name] }))
    };
  }, [questions, test.subject]);

  const hasMultipleSections = subjectSections.length > 1;
  const [showStartBrief, setShowStartBrief] = useState(!resumeData);
  const [activeSection, setActiveSection] = useState('All');
  const [currentIndex, setCurrentIndex] = useState(resumeData?.currentIndex || 0);
  const [answers, setAnswers] = useState(resumeData?.answers || {});
  const [visited, setVisited] = useState(resumeData?.visited || { [questions[0]?.id]: true });
  const [marked, setMarked] = useState(resumeData?.marked || {});
  const [questionTimes, setQuestionTimes] = useState(resumeData?.questionTimes || {});
  const [lang, setLang] = useState('en');
  const [fontScale, setFontScale] = useState(1);

  const endTimeRef = useRef(
    resumeData?.endTimeMs && resumeData.endTimeMs > Date.now()
      ? resumeData.endTimeMs
      : Date.now() + test.duration_minutes * 60 * 1000
  );
  const [secondsLeft, setSecondsLeft] = useState(() =>
    mode === 'timed'
      ? (resumeData?.endTimeMs && resumeData.endTimeMs > Date.now()
          ? Math.max(0, Math.ceil((resumeData.endTimeMs - Date.now()) / 1000))
          : test.duration_minutes * 60)
      : test.duration_minutes * 60
  );
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  const startTimeRef = useRef(resumeData?.startedAt || Date.now());
  const qEnteredAtRef = useRef(Date.now());
  const lastQIdRef = useRef(questions[resumeData?.currentIndex || 0]?.id);
  const submittedRef = useRef(false);
  const desktopPaletteBtnRefs = useRef({});
  const mobilePaletteBtnRefs = useRef({});
  const currentQ = questions[currentIndex];
  const currentSubject = questionSubjects[currentIndex] || test.subject || 'General';

  const visibleIndices = useMemo(() => {
    if (activeSection === 'All' || !hasMultipleSections) {
      return questions.map((_, i) => i);
    }
    const found = subjectSections.find((s) => s.name === activeSection);
    return found ? found.indices : questions.map((_, i) => i);
  }, [activeSection, hasMultipleSections, questions, subjectSections]);

  const posInVisible = visibleIndices.indexOf(currentIndex);
  const activeSectionIdx = subjectSections.findIndex((s) => s.name === activeSection);
  const nextSectionObj = activeSection !== 'All' && activeSectionIdx >= 0 && activeSectionIdx < subjectSections.length - 1
    ? subjectSections[activeSectionIdx + 1]
    : null;

  const handleBeginTest = () => {
    const now = Date.now();
    startTimeRef.current = now;
    qEnteredAtRef.current = now;
    if (mode === 'timed') {
      endTimeRef.current = now + test.duration_minutes * 60 * 1000;
      setSecondsLeft(test.duration_minutes * 60);
    }
    setShowStartBrief(false);
  };

  const handleSelectSection = (sectionName) => {
    setActiveSection(sectionName);
    if (sectionName === 'All') return;
    const sec = subjectSections.find((s) => s.name === sectionName);
    if (sec && sec.indices.length > 0 && !sec.indices.includes(currentIndex)) {
      setCurrentIndex(sec.indices[0]);
    }
  };

  // Toggle option: clicking an already selected option cleanly DESELECTS it!
  const handleToggleOption = useCallback((idx) => {
    if (!currentQ) return;
    setAnswers((prev) => {
      if (prev[currentQ.id] === idx) {
        playSoftTap();
        const next = { ...prev };
        delete next[currentQ.id];
        return next;
      }
      playTick();
      return { ...prev, [currentQ.id]: idx };
    });
  }, [currentQ]);

  const handleGoPrev = useCallback(() => {
    if (posInVisible > 0) {
      setCurrentIndex(visibleIndices[posInVisible - 1]);
    } else if (activeSection === 'All' && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }, [posInVisible, visibleIndices, activeSection, currentIndex]);

  const handleGoNext = useCallback(() => {
    if (posInVisible >= 0 && posInVisible < visibleIndices.length - 1) {
      setCurrentIndex(visibleIndices[posInVisible + 1]);
    } else if (nextSectionObj && nextSectionObj.indices.length > 0) {
      setActiveSection(nextSectionObj.name);
      setCurrentIndex(nextSectionObj.indices[0]);
    } else if (activeSection === 'All' && currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }, [posInVisible, visibleIndices, nextSectionObj, activeSection, currentIndex, questions.length]);

  useEffect(() => {
    const prevId = lastQIdRef.current;
    const now = Date.now();
    if (prevId && currentQ && prevId !== currentQ.id) {
      const deltaSec = Math.max(0, Math.round((now - qEnteredAtRef.current) / 1000));
      setQuestionTimes((prev) => ({ ...prev, [prevId]: (prev[prevId] || 0) + deltaSec }));
      qEnteredAtRef.current = now;
      lastQIdRef.current = currentQ.id;
    }
  }, [currentQ]);

  // Auto-scroll active question button into view inside the desktop & mobile palettes
  useEffect(() => {
    const dBtn = desktopPaletteBtnRefs.current[currentIndex];
    if (dBtn && typeof dBtn.scrollIntoView === 'function') {
      dBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (showPaletteMobile) {
      const t = setTimeout(() => {
        const mBtn = mobilePaletteBtnRefs.current[currentIndex];
        if (mBtn && typeof mBtn.scrollIntoView === 'function') {
          mBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
      return () => clearTimeout(t);
    }
  }, [currentIndex, activeSection, showPaletteMobile]);

  useEffect(() => {
    if (submittedRef.current || showStartBrief) return;
    try {
      window.localStorage.setItem(ACTIVE_TEST_KEY, JSON.stringify({
        testId: test.id,
        testTitle: test.title,
        mode,
        currentIndex,
        answers,
        visited,
        marked,
        questionTimes,
        endTimeMs: mode === 'timed' ? endTimeRef.current : null,
        startedAt: startTimeRef.current
      }));
    } catch {}
  }, [test.id, test.title, mode, currentIndex, answers, visited, marked, questionTimes, showStartBrief]);

  const finalizeSubmit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const now = Date.now();
    const finalQTimes = { ...questionTimes };
    if (currentQ) {
      finalQTimes[currentQ.id] = (finalQTimes[currentQ.id] || 0) + Math.max(1, Math.round((now - qEnteredAtRef.current) / 1000));
    }
    const elapsedSec = Math.max(1, Math.round((now - startTimeRef.current) / 1000));
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    questions.forEach((q) => {
      const sel = answers[q.id];
      if (sel === undefined || sel === null) skipped += 1;
      else if (sel === q.correct_index) correct += 1;
      else wrong += 1;
    });

    const rawScore = Number((correct * marksPositive - wrong * marksNegative).toFixed(2));
    const maxScore = Number((questions.length * marksPositive).toFixed(2));
    const attemptedCount = correct + wrong;
    const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 100) : 0;
    const avgTimeSec = Math.round(elapsedSec / Math.max(1, questions.length));
    const scorePct = maxScore > 0 ? Math.max(0, Math.round((rawScore / maxScore) * 100)) : 0;

    onSubmit({
      id: `att_${Date.now()}`,
      testId: test.id,
      examId: test.exam_id,
      subject: test.subject || 'General',
      topic: test.topic || test.subject || 'General',
      testTitle: test.title,
      date: new Date().toISOString(),
      score: rawScore,
      maxScore,
      scorePct,
      marksPositive,
      marksNegative,
      correct,
      wrong,
      skipped,
      accuracy,
      avgTimeSec,
      questionTimes: finalQTimes,
      answers
    });
  }, [answers, currentQ, marksNegative, marksPositive, onSubmit, questionTimes, questions, test]);

  useEffect(() => {
    if (mode !== 'timed' || showStartBrief) return;
    const syncTimer = () => {
      const rem = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0) finalizeSubmit();
    };
    const interval = setInterval(syncTimer, 500);
    document.addEventListener('visibilitychange', syncTimer);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncTimer);
    };
  }, [mode, showStartBrief, finalizeSubmit]);

  useEffect(() => {
    if (currentQ && !showStartBrief) setVisited((prev) => ({ ...prev, [currentQ.id]: true }));
  }, [currentQ, showStartBrief]);

  // Report internal sub-depth to App so Start Test Now & Palette/Modals get genuine user-activated hash entries
  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    const depth = (!showStartBrief ? 1 : 0) + (showPaletteMobile || showSubmitModal || showExitModal ? 1 : 0);
    onBackDepthChange(depth);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, showStartBrief, showPaletteMobile, showSubmitModal, showExitModal]);

  // Handle phone hardware Back inside Test Engine safely (never lose a live timed test accidentally!)
  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (showPaletteMobile) {
        setShowPaletteMobile(false);
        return true;
      }
      if (showSubmitModal) {
        setShowSubmitModal(false);
        return true;
      }
      if (showExitModal) {
        setShowExitModal(false);
        return true;
      }
      if (showStartBrief) {
        onExit();
        return true;
      }
      if (mode === 'timed') {
        setShowExitModal(true);
        return true;
      }
      onExit();
      return true;
    });
  }, [registerBackHandler, showPaletteMobile, showSubmitModal, showExitModal, showStartBrief, mode, onExit]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showStartBrief || showSubmitModal || showExitModal || !currentQ) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (['1', '2', '3', '4'].includes(e.key)) handleToggleOption(Number(e.key) - 1);
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') handleGoNext();
      else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p') handleGoPrev();
      else if (e.key.toLowerCase() === 'm') {
        playTick();
        setMarked((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, handleGoNext, handleGoPrev, handleToggleOption, showStartBrief, showSubmitModal, showExitModal]);

  if (!currentQ) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const isUrgent = mode === 'timed' && !showStartBrief && secondsLeft < 300;
  const isCritical = mode === 'timed' && !showStartBrief && secondsLeft < 60;
  const selectedOpt = answers[currentQ.id];
  const isPracticeAnswered = mode === 'practice' && selectedOpt !== undefined;
  const mistakeKey = `${test.id}__${currentQ.id}`;
  const isSavedMistake = mistakes.some((m) => m.key === mistakeKey);
  const attemptedCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const unattemptedCount = questions.length - attemptedCount;
  const maxPossibleMarks = Number((questions.length * marksPositive).toFixed(2));
  const isLastInAll = activeSection === 'All' && currentIndex >= questions.length - 1;
  const isLastOverall = isLastInAll || (activeSection !== 'All' && posInVisible >= visibleIndices.length - 1 && !nextSectionObj);

  const paletteCounts = useMemo(() => {
    let ans = 0;
    let mrk = 0;
    let notAns = 0;
    let notVis = 0;
    questions.forEach((q) => {
      const isAns = answers[q.id] !== undefined;
      const isMrk = Boolean(marked[q.id]);
      const isVis = Boolean(visited[q.id]);
      if (isMrk) mrk += 1;
      else if (isAns) ans += 1;
      else if (isVis) notAns += 1;
      else notVis += 1;
    });
    return { ans, mrk, notAns, notVis };
  }, [questions, answers, marked, visited]);

  const getPaletteStyle = (q) => {
    const isCurrent = q.id === currentQ.id;
    const isAns = answers[q.id] !== undefined;
    const isMrk = Boolean(marked[q.id]);
    const isVis = Boolean(visited[q.id]);
    let base = 'bg-[var(--rk-surface-2)] text-[var(--rk-muted)] border-[var(--rk-border-strong)]';
    if (isMrk) base = 'bg-[var(--rk-action)] text-white border-[var(--rk-action)]';
    else if (isAns) base = 'bg-[var(--rk-success)] text-white border-[var(--rk-success)]';
    else if (isVis) base = 'bg-[var(--rk-danger)] text-white border-[var(--rk-danger)]';
    return `${base} ${isCurrent ? 'ring-2 ring-[var(--rk-ink)] ring-offset-2 ring-offset-[var(--rk-surface-1)]' : ''}`;
  };

  return (
    <div data-mood="calm" className="min-h-screen flex flex-col bg-[var(--rk-bg-0)] text-[var(--rk-ink)]">
      {/* CALM MODE CBT HEADER (360px-SAFE, ZERO ORNAMENT) */}
      <header className="sticky top-0 z-30 bg-[var(--rk-surface-1)] border-b border-[var(--rk-border-strong)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (mode === 'timed' && !showStartBrief ? setShowExitModal(true) : onExit())}
              aria-label="Exit test"
              className="tactile-btn min-h-[40px] px-3 rounded-[12px] rk-caption font-bold shrink-0"
            >
              Exit
            </button>
            <span className="hidden md:inline rk-body font-bold truncate max-w-[260px]">{test.title}</span>
          </div>

          {/* Dynamic Pressure Timer Pill: Calm Sapphire/Gold -> Amber (<5m) -> Pulse Critical (<60s) */}
          {mode === 'timed' ? (
            <motion.div
              role="timer"
              aria-live={isUrgent ? 'polite' : 'off'}
              animate={isCritical ? { scale: [1, 1.05, 1] } : { scale: 1 }}
              transition={isCritical ? { duration: 0.9, repeat: Infinity } : undefined}
              className={`h-10 px-3.5 rounded-full border flex items-center gap-1.5 shrink-0 font-mono-num text-[14px] font-extrabold ${
                isCritical
                  ? 'pill-coral border-[var(--rk-danger)] shadow-[0_0_16px_-4px_rgba(225,29,72,0.55)]'
                  : isUrgent
                  ? 'rk-pill-gold border-[var(--rk-gold)]'
                  : 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border-[var(--rk-border-strong)]'
              }`}
            >
              <Clock size={14} />
              <span>{mins}:{secs}</span>
            </motion.div>
          ) : (
            <span className="pill-mint h-9 px-3.5 rounded-full rk-caption font-bold inline-flex items-center shrink-0">
              Practice
            </span>
          )}

          {/* Fixed-width EN/HI toggle (zero layout jump) + Palette + Submit */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              aria-label={`Switch question language. Current: ${lang === 'en' ? 'English' : 'Hindi'}`}
              className="tactile-btn min-h-[40px] w-[62px] rounded-[12px] rk-caption font-bold flex items-center justify-center shrink-0"
            >
              {lang === 'en' ? 'EN · हिं' : 'हिं · EN'}
            </button>
            <button
              type="button"
              onClick={() => setShowPaletteMobile(true)}
              aria-label="Open Question Palette"
              className="lg:hidden tactile-btn min-h-[40px] min-w-[40px] px-2 rounded-[12px] flex items-center justify-center gap-1 shrink-0"
            >
              <Grid size={15} />
              <span className="font-mono-num text-[11px] font-bold hidden xs:inline">{currentIndex + 1}/{questions.length}</span>
            </button>
            {mode === 'timed' && (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="rk-btn-primary min-h-[40px] px-3.5 rk-caption shrink-0"
              >
                Submit
              </button>
            )}
          </div>
        </div>

        {/* Section Switcher Bar (TCS iON / NTA CBT Fidelity) */}
        {hasMultipleSections && (
          <div className="border-t border-[var(--rk-border)] bg-[var(--rk-bg-0)]">
            <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => handleSelectSection('All')}
                className={`min-h-[36px] px-3 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeSection === 'All' ? 'rk-btn-primary' : 'tactile-btn'
                }`}
              >
                <span>All</span>
                <span className="font-mono-num text-[11px] opacity-85">{attemptedCount}/{questions.length}</span>
              </button>
              {subjectSections.map((sec) => {
                const secDone = sec.indices.filter((idx) => answers[questions[idx].id] !== undefined).length;
                const isActiveSec = activeSection === sec.name;
                const isCurrentHere = activeSection === 'All' && currentSubject === sec.name;
                return (
                  <button
                    key={sec.name}
                    type="button"
                    onClick={() => handleSelectSection(sec.name)}
                    className={`min-h-[36px] px-3 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isActiveSec
                        ? 'rk-btn-primary'
                        : isCurrentHere
                          ? 'pill-ice'
                          : 'tactile-btn'
                    }`}
                  >
                    <span>{sec.name}</span>
                    <span className="font-mono-num text-[11px] opacity-85">{secDone}/{sec.indices.length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Multi-Segment CBT Telemetry Micro-Ribbon (Answered · Marked · Remaining) */}
        <div className="w-full h-[3px] bg-[var(--rk-border)] flex overflow-hidden">
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.ans / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-success)'
            }}
          />
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.mrk / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-terracotta)'
            }}
          />
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round((paletteCounts.notAns / Math.max(1, questions.length)) * 100)}%`,
              backgroundColor: 'var(--rk-danger)'
            }}
          />
        </div>
      </header>

      {/* MAIN CBT STAGE */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 pt-4 pb-28 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={`rk-surface p-4 sm:p-6 space-y-4 min-w-0 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}
          >
            {/* Question Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rk-border)]">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono-num rk-caption font-bold px-2.5 py-1 rounded-[12px] bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border border-[var(--rk-border-strong)]">
                  Q {currentIndex + 1} / {questions.length}
                </span>
                <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-1 rounded-[12px]">{currentSubject}</span>
                <span className="pill-mint font-mono-num rk-caption font-bold px-2 py-1 rounded-[12px]">+{marksPositive}</span>
                <span className={`${marksNegative > 0 ? 'pill-coral' : 'rk-pill-neutral'} font-mono-num rk-caption font-bold px-2 py-1 rounded-[12px]`}>
                  {marksNegative > 0 ? `-${marksNegative}` : '0'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setFontScale((s) => (s === 0.92 ? 1 : s === 1 ? 1.14 : 0.92))}
                  aria-label="Cycle question font size"
                  className="tactile-btn min-h-[36px] min-w-[36px] px-2 rounded-[12px] font-mono-num rk-caption font-bold"
                >
                  {fontScale > 1 ? 'A+' : fontScale < 1 ? 'A-' : 'A'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle Light or Dark Theme"
                  className="tactile-btn min-h-[36px] min-w-[36px] rounded-[12px] flex items-center justify-center"
                >
                  {isDark ? <Sun size={14} /> : <Moon size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleMistake(test.id, test.exam_id, currentSubject, currentQ);
                    showToast(isSavedMistake ? 'Removed from Mistake Vault' : 'Saved to Mistake Vault', 'info');
                  }}
                  aria-label={isSavedMistake ? 'Remove from Mistake Vault' : 'Save to Mistake Vault'}
                  className={`min-h-[36px] px-2.5 rounded-[12px] rk-caption font-bold flex items-center gap-1 ${isSavedMistake ? 'pill-coral' : 'tactile-btn'}`}
                >
                  <Bookmark size={13} />
                  <span>{isSavedMistake ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            {currentQ.pyq_tag && (
              <p className="rk-caption font-mono-num font-semibold text-[var(--rk-muted)]">{currentQ.pyq_tag}</p>
            )}

            {/* Question Stem — KaTeX Overflow Safe */}
            <div
              className="font-semibold text-[var(--rk-ink)] space-y-3 whitespace-pre-line min-w-0 max-w-full overflow-x-auto"
              style={{ fontSize: `${15 * fontScale}px`, lineHeight: lang === 'hi' ? 1.72 : 1.56 }}
            >
              <RichMathText text={currentQ.question[lang] || currentQ.question.en} />
              {currentQ.image_url && (
                <img
                  src={currentQ.image_url}
                  alt="Question diagram"
                  className="max-h-60 rounded-[12px] border border-[var(--rk-border-strong)] object-contain bg-white p-2"
                />
              )}
            </div>

            {/* Options — Large Min 52px Tap Targets, KaTeX Overflow Safe */}
            <div className="space-y-2.5 pt-1" role="radiogroup" aria-label="Answer options">
              {(currentQ.options[lang] || currentQ.options.en).map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === currentQ.correct_index;
                let stateClass = 'bg-[var(--rk-surface-1)] border-[var(--rk-border-strong)] hover:bg-[var(--rk-surface-2)]';
                if (isPracticeAnswered) {
                  if (isCorrect) stateClass = 'pill-mint border-[var(--rk-success)]';
                  else if (isSelected && !isCorrect) stateClass = 'pill-coral border-[var(--rk-danger)]';
                } else if (isSelected) {
                  stateClass = 'bg-[var(--rk-action-soft)] border-[var(--rk-action)] text-[var(--rk-ink)]';
                }
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    whileTap={{ scale: 0.985 }}
                    transition={RK_SPRINGS.tap}
                    onClick={() => handleToggleOption(idx)}
                    className={`w-full min-h-[54px] px-3.5 py-3 rounded-[14px] border text-left flex items-center gap-3 transition-colors ${stateClass}`}
                    style={{ fontSize: `${14.5 * fontScale}px`, lineHeight: lang === 'hi' ? 1.68 : 1.5 }}
                  >
                    <span
                      className={`w-8 h-8 rounded-[10px] font-mono-num rk-caption font-bold flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[var(--rk-action)] text-[var(--rk-action-text)] border-[var(--rk-action)]'
                          : 'bg-[var(--rk-surface-2)] text-[var(--rk-ink)] border-[var(--rk-border-strong)]'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-medium flex-1 min-w-0 overflow-x-auto">
                      <RichMathText text={opt} />
                    </span>
                    {isPracticeAnswered && isCorrect && <CheckCircle2 size={18} className="text-[var(--rk-success)] shrink-0" />}
                    {isPracticeAnswered && isSelected && !isCorrect && <XCircle size={18} className="text-[var(--rk-danger)] shrink-0" />}
                  </motion.button>
                );
              })}
            </div>

            {/* Subtle Desktop Keyboard Pro Keycaps */}
            <div className="hidden lg:flex items-center justify-between gap-2 pt-3 border-t border-[var(--rk-border)] text-[11px] text-[var(--rk-muted)]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[10px]">1–4</kbd> Select Option</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[10px]">N / P</kbd> Next / Prev</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-[var(--rk-border-strong)] bg-[var(--rk-surface-2)] font-mono-num text-[10px]">M</kbd> Mark Review</span>
              </div>
              <span className="font-mono-num font-bold">{attemptedCount}/{questions.length} Answered</span>
            </div>
          </motion.div>
          </AnimatePresence>

          {/* Instant Solution Cards (Practice Mode) */}
          {isPracticeAnswered && (
            <div className={`space-y-3 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}>
              <div className="pill-mint rounded-[20px] p-4 space-y-1">
                <div className="flex items-center gap-1.5 rk-caption font-bold">
                  <Lightbulb size={14} />
                  <span>{lang === 'hi' ? '10-सेकंड शॉर्ट ट्रिक' : '10-Second Short Trick'}</span>
                </div>
                <p className="rk-body font-semibold min-w-0 overflow-x-auto">
                  <RichMathText text={getBilingualText(currentQ.solution.short_trick, lang)} />
                </p>
              </div>
              <div className="rk-surface p-4 space-y-1">
                <p className="rk-caption font-bold text-[var(--rk-action-ink)]">
                  {lang === 'hi' ? 'विस्तृत हल' : 'Step-by-Step Solution'}
                </p>
                <p className="rk-body text-[var(--rk-ink-2)] min-w-0 overflow-x-auto">
                  <RichMathText text={getBilingualText(currentQ.solution.detailed, lang)} />
                </p>
              </div>
              <div className="pill-coral rounded-[20px] p-4 space-y-1">
                <div className="flex items-center gap-1.5 rk-caption font-bold">
                  <AlertTriangle size={14} />
                  <span>{lang === 'hi' ? 'सामान्य परीक्षा जाल' : 'Common Exam Trap'}</span>
                </div>
                <p className="rk-body font-semibold min-w-0 overflow-x-auto">
                  <RichMathText text={getBilingualText(currentQ.solution.exam_trap, lang)} />
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Sticky CBT Question Palette (120-Question Ready) */}
        <aside className="hidden lg:block lg:col-span-4">
          <div className="rk-surface p-4 sticky top-28 flex flex-col max-h-[calc(100vh-140px)]">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--rk-border)] shrink-0">
              <h3 className="rk-body font-bold">Question Palette</h3>
              <span className="font-mono-num rk-caption font-bold text-[var(--rk-muted)]">
                {activeSection === 'All' ? `${questions.length} Qs` : `${activeSection} (${visibleIndices.length})`}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 py-3 pr-1">
              <div className="grid grid-cols-5 gap-2">
                {visibleIndices.map((qIdx) => {
                  const q = questions[qIdx];
                  const isAnsAndMrk = Boolean(marked[q.id]) && answers[q.id] !== undefined;
                  return (
                    <button
                      key={q.id}
                      ref={(el) => { desktopPaletteBtnRefs.current[qIdx] = el; }}
                      type="button"
                      onClick={() => setCurrentIndex(qIdx)}
                      aria-label={`Question ${qIdx + 1}`}
                      className={`rk-palette-cell relative min-h-[44px] rounded-[12px] border font-mono-num rk-caption font-bold flex items-center justify-center ${getPaletteStyle(q)}`}
                    >
                      <span>{qIdx + 1}</span>
                      {isAnsAndMrk && (
                        <span className="w-2 h-2 rounded-full bg-[var(--rk-success)] ring-1 ring-white absolute top-1 right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Official CBT Palette States Legend */}
            <div className="pt-3 border-t border-[var(--rk-border)] space-y-2.5 shrink-0">
              <div className="grid grid-cols-2 gap-2 rk-caption font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-success)] shrink-0" />
                  <span>Answered (<span className="font-mono-num">{paletteCounts.ans}</span>)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-danger)] shrink-0" />
                  <span>Not Answered (<span className="font-mono-num">{paletteCounts.notAns}</span>)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-action)] shrink-0" />
                  <span>Marked (<span className="font-mono-num">{paletteCounts.mrk}</span>)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)] shrink-0" />
                  <span>Not Visited (<span className="font-mono-num">{paletteCounts.notVis}</span>)</span>
                </div>
              </div>
              <p className="rk-caption text-[var(--rk-muted)]">Keys: 1-4 select · ←/→ move · M mark</p>
            </div>
          </div>
        </aside>
      </main>

      {/* THUMB-REACHABLE CBT BOTTOM BAR (ALL TARGETS >= 48px) */}
      <footer
        className="fixed bottom-0 inset-x-0 z-30 bg-[var(--rk-surface-1)] border-t border-[var(--rk-border-strong)]"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 pt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAnswers((prev) => { const next = { ...prev }; delete next[currentQ.id]; return next; })}
              className="tactile-btn min-h-[48px] px-3 sm:px-4 rounded-[12px] rk-caption font-bold"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setMarked((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
              aria-pressed={Boolean(marked[currentQ.id])}
              className={`min-h-[48px] px-3 sm:px-4 rounded-[12px] rk-caption font-bold flex items-center gap-1.5 border ${
                marked[currentQ.id]
                  ? 'bg-[var(--rk-action-soft)] border-[var(--rk-action)] text-[var(--rk-action-ink)]'
                  : 'tactile-btn'
              }`}
            >
              <Flag size={15} />
              <span>{marked[currentQ.id] ? 'Marked' : 'Mark'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-1 sm:flex-none justify-end">
            <button
              type="button"
              disabled={posInVisible <= 0}
              onClick={handleGoPrev}
              aria-label="Previous question"
              className="tactile-btn min-h-[48px] min-w-[48px] px-3 rounded-[12px] rk-caption font-bold disabled:opacity-40 flex items-center justify-center"
            >
              <ChevronLeft size={18} />
              <span className="hidden sm:inline ml-0.5">Prev</span>
            </button>

            {!isLastOverall ? (
              <button
                type="button"
                onClick={handleGoNext}
                className="rk-btn-primary min-h-[48px] px-4 sm:px-6 rk-body font-bold flex-1 sm:flex-none flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <span>{posInVisible >= visibleIndices.length - 1 && nextSectionObj ? `Next: ${nextSectionObj.name}` : 'Save & Next'}</span>
                <ChevronRight size={16} />
              </button>
            ) : mode === 'timed' ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="rk-btn-primary min-h-[48px] px-5 rk-body font-bold flex-1 sm:flex-none"
              >
                Finish Test
              </button>
            ) : (
              <button
                type="button"
                onClick={onExit}
                className="rk-btn-primary min-h-[48px] px-5 rk-body font-bold flex-1 sm:flex-none"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Pre-Test Marking Scheme Brief (Glass Modal) */}
      {showStartBrief && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="modal-pop rk-glass-modal w-full max-w-md p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-0.5 rounded-[12px] inline-block">
                  {mode === 'timed' ? 'CBT Exam Brief' : 'Practice Mode'}
                </span>
                <h2 className="rk-display-sm leading-snug">{test.title}</h2>
              </div>
              <button type="button" onClick={onExit} aria-label="Close brief" className="w-10 h-10 rounded-[12px] tactile-btn flex items-center justify-center shrink-0">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="pill-mint rounded-[12px] p-3.5">
                <p className="rk-caption font-semibold opacity-85">Correct</p>
                <p className="font-mono-num text-xl font-bold mt-0.5">+{marksPositive}</p>
              </div>
              <div className={`${marksNegative > 0 ? 'pill-coral' : 'rk-pill-neutral'} rounded-[12px] p-3.5`}>
                <p className="rk-caption font-semibold opacity-85">Wrong</p>
                <p className="font-mono-num text-xl font-bold mt-0.5">
                  {marksNegative > 0 ? `-${marksNegative}` : '0'}
                </p>
              </div>
              <div className="rk-surface-sunken p-3">
                <p className="rk-caption text-[var(--rk-muted)]">Paper</p>
                <p className="font-mono-num rk-body font-bold mt-0.5">{questions.length} Qs · {maxPossibleMarks}M</p>
              </div>
              <div className="rk-surface-sunken p-3">
                <p className="rk-caption text-[var(--rk-muted)]">Duration</p>
                <p className="font-mono-num rk-body font-bold mt-0.5">{mode === 'timed' ? `${test.duration_minutes} min` : 'Untimed'}</p>
              </div>
            </div>

            {hasMultipleSections && (
              <div className="space-y-1.5">
                <p className="rk-caption font-bold text-[var(--rk-muted)]">Sections included</p>
                <div className="flex flex-wrap gap-1.5">
                  {subjectSections.map((sec) => (
                    <span key={sec.name} className="rk-pill-neutral px-2.5 py-1 rounded-[12px] rk-caption font-semibold">
                      {sec.name} <span className="font-mono-num">({sec.indices.length})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <p className="rk-caption text-[var(--rk-muted)]">
              Tap a selected option again to clear it. Timer turns urgent only in the last 5 minutes.
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button type="button" onClick={onExit} className="tactile-btn min-h-[48px] px-4 rk-caption font-bold">Cancel</button>
              <button type="button" onClick={handleBeginTest} className="rk-btn-primary min-h-[48px] px-6 rk-body font-bold flex items-center gap-2">
                <Play size={14} fill="currentColor" />
                <span>{mode === 'timed' ? 'Start CBT Test' : 'Start Practice'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile 120-Question CBT Palette Drawer */}
      {showPaletteMobile && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex justify-end"
          onClick={() => setShowPaletteMobile(false)}
        >
          <div
            className="bg-[var(--rk-surface-1)] border-l border-[var(--rk-border-strong)] w-[320px] max-w-[90vw] h-full p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 space-y-3 pb-3 border-b border-[var(--rk-border)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[17px] font-bold">Question Palette</h3>
                  <p className="font-mono-num rk-caption text-[var(--rk-muted)]">
                    +{marksPositive} / {marksNegative > 0 ? `-${marksNegative}` : '0'} · {questions.length} Qs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaletteMobile(false)}
                  aria-label="Close Question Palette"
                  className="w-10 h-10 rounded-[12px] tactile-btn flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              {hasMultipleSections && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => handleSelectSection('All')}
                    className={`min-h-[36px] px-3 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 ${activeSection === 'All' ? 'rk-btn-primary' : 'tactile-btn'}`}
                  >
                    All ({questions.length})
                  </button>
                  {subjectSections.map((sec) => (
                    <button
                      key={sec.name}
                      type="button"
                      onClick={() => handleSelectSection(sec.name)}
                      className={`min-h-[36px] px-3 rounded-[12px] rk-caption font-bold whitespace-nowrap shrink-0 ${activeSection === sec.name ? 'rk-btn-primary' : 'tactile-btn'}`}
                    >
                      {sec.name} ({sec.indices.length})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Scrollable 5-column 120-Q Grid */}
            <div className="flex-1 overflow-y-auto min-h-0 py-3 pr-1">
              <div className="grid grid-cols-5 gap-2">
                {visibleIndices.map((qIdx) => {
                  const q = questions[qIdx];
                  const isAnsAndMrk = Boolean(marked[q.id]) && answers[q.id] !== undefined;
                  return (
                    <button
                      key={q.id}
                      ref={(el) => { mobilePaletteBtnRefs.current[qIdx] = el; }}
                      type="button"
                      onClick={() => { setCurrentIndex(qIdx); setShowPaletteMobile(false); }}
                      aria-label={`Jump to question ${qIdx + 1}`}
                      className={`rk-palette-cell relative min-h-[44px] rounded-[12px] border font-mono-num rk-caption font-bold flex items-center justify-center ${getPaletteStyle(q)}`}
                    >
                      <span>{qIdx + 1}</span>
                      {isAnsAndMrk && (
                        <span className="w-2 h-2 rounded-full bg-[var(--rk-success)] ring-1 ring-white absolute top-1 right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Official CBT States Legend */}
            <div className="grid grid-cols-2 gap-2 rk-caption font-semibold pt-3 border-t border-[var(--rk-border)] shrink-0">
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-success)]" /> Answered ({paletteCounts.ans})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-danger)]" /> Not Answered ({paletteCounts.notAns})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-action)]" /> Marked ({paletteCounts.mrk})</div>
              <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--rk-surface-2)] border border-[var(--rk-border-strong)]" /> Not Visited ({paletteCounts.notVis})</div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Visual Pre-Submit Summary Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="modal-pop rk-glass-modal w-full max-w-md p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Pre-Submit Check</p>
                <h3 className="font-display text-xl font-extrabold text-[var(--rk-ink)] mt-0.5">Ready to Submit Test?</h3>
              </div>
              <span className="rk-pill-gold px-2.5 py-1 rounded-full font-mono-num text-xs font-extrabold">
                {Math.round((attemptedCount / Math.max(1, questions.length)) * 100)}% Filled
              </span>
            </div>

            {/* Proportional Breakdown Bar */}
            <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[var(--rk-surface-2)]">
              <div style={{ width: `${Math.round((attemptedCount / Math.max(1, questions.length)) * 100)}%`, backgroundColor: 'var(--rk-success)' }} />
              <div style={{ width: `${Math.round((markedCount / Math.max(1, questions.length)) * 100)}%`, backgroundColor: 'var(--rk-terracotta)' }} />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="pill-mint rounded-[14px] p-3">
                <p className="font-mono-num text-2xl font-extrabold">{attemptedCount}</p>
                <p className="rk-caption font-semibold">Answered</p>
              </div>
              <div className="pill-coral rounded-[14px] p-3">
                <p className="font-mono-num text-2xl font-extrabold">{unattemptedCount}</p>
                <p className="rk-caption font-semibold">Skipped</p>
              </div>
              <div className="rk-pill-terracotta rounded-[14px] p-3">
                <p className="font-mono-num text-2xl font-extrabold">{markedCount}</p>
                <p className="rk-caption font-semibold">Marked</p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={() => setShowSubmitModal(false)} className="rk-btn-secondary min-h-[46px] px-4 rk-caption font-bold">Resume Paper</button>
              <button type="button" onClick={() => { playSuccess(); finalizeSubmit(); }} className="rk-btn-primary min-h-[46px] px-5 rk-body font-bold">Submit &amp; Score</button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="modal-pop rk-glass-modal w-full max-w-sm p-6 space-y-4">
            <h3 className="rk-display-sm">Leave this test?</h3>
            <p className="rk-body text-[var(--rk-muted)]">Your current timed attempt will not be scored if you exit now.</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowExitModal(false)} className="tactile-btn min-h-[48px] px-4 rk-caption font-bold">Stay</button>
              <button
                type="button"
                onClick={() => { try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {} onExit(); }}
                className="min-h-[48px] px-5 rounded-[12px] rk-body font-bold text-white bg-[var(--rk-danger)]"
              >
                Exit Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================
// POST-TEST SCORECARD & SOLUTIONS
// ================================================================
function ScorecardScreen({ attempt, test, isDark, mistakes, onToggleMistake, onBack, onRetake }) {
  const [filter, setFilter] = useState('All');
  const [lang, setLang] = useState('en');
  const scorePct = typeof attempt.scorePct === 'number'
    ? attempt.scorePct
    : Math.max(0, Math.round((attempt.score / Math.max(1, attempt.maxScore)) * 100));

  const handleShareScorecard = () => {
    try {
      playChime();
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 620;
      const ctx = c.getContext('2d');

      // Deep NOVA Obsidian background
      const bgGrad = ctx.createLinearGradient(0, 0, 1080, 620);
      bgGrad.addColorStop(0, '#04060B');
      bgGrad.addColorStop(0.55, '#0B101B');
      bgGrad.addColorStop(1, '#06080F');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 620);

      // Ambient Champagne Gold + Sapphire Studio Halos
      const goldHalo = ctx.createRadialGradient(890, 140, 20, 890, 140, 340);
      goldHalo.addColorStop(0, 'rgba(230, 190, 115, 0.24)');
      goldHalo.addColorStop(1, 'rgba(230, 190, 115, 0)');
      ctx.fillStyle = goldHalo;
      ctx.fillRect(0, 0, 1080, 620);

      const blueHalo = ctx.createRadialGradient(160, 520, 20, 160, 520, 320);
      blueHalo.addColorStop(0, 'rgba(37, 87, 245, 0.18)');
      blueHalo.addColorStop(1, 'rgba(37, 87, 245, 0)');
      ctx.fillStyle = blueHalo;
      ctx.fillRect(0, 0, 1080, 620);

      // Brushed Metallic Gold Outer Frame
      ctx.strokeStyle = 'rgba(230, 190, 115, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, 1032, 572);

      // Top Left Vector Triangle Emblem + Wordmark
      ctx.beginPath();
      ctx.moveTo(78, 92);
      ctx.lineTo(58, 56);
      ctx.lineTo(98, 56);
      ctx.closePath();
      ctx.strokeStyle = '#E6BE73';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('RANKOS  •  NOVA PERFORMANCE TROPHY', 114, 82);

      // Top-Right Percentile Pill
      const estBand = scorePct >= 90 ? 'TOP 1% PACE' : scorePct >= 80 ? 'TOP 5% ZONE' : scorePct >= 68 ? 'TOP 15% PACE' : `${scorePct}% SCORE`;
      ctx.fillStyle = 'rgba(230, 190, 115, 0.15)';
      ctx.fillRect(838, 52, 184, 38);
      ctx.strokeStyle = 'rgba(230, 190, 115, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(838, 52, 184, 38);
      ctx.fillStyle = '#FAEAAC';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(estBand, 864, 77);

      // Test Title
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText((attempt.testTitle || 'Mock Test').slice(0, 42), 58, 152);

      // 4 Sculpted Crystal Telemetry Cards
      const cards = [
        { label: 'FINAL SCORE', val: `${attempt.score} / ${attempt.maxScore}`, accent: '#FAEAAC' },
        { label: 'PERCENTAGE', val: `${scorePct}%`, accent: '#E6BE73' },
        { label: 'ACCURACY', val: `${attempt.accuracy}%`, accent: '#34D399' },
        { label: 'AVG SPEED', val: `${attempt.avgTimeSec}s / Q`, accent: '#60A5FA' }
      ];
      cards.forEach((item, i) => {
        const x = 58 + i * 246;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.fillRect(x, 206, 226, 168);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x, 206, 226, 168);
        ctx.fillStyle = '#9BA3B5';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(item.label, x + 22, 248);
        ctx.fillStyle = item.accent;
        ctx.font = 'bold 38px sans-serif';
        ctx.fillText(item.val, x + 22, 326);
      });

      // Proportional Attempt Bar
      const totalC = Math.max(1, (attempt.correct || 0) + (attempt.wrong || 0) + (attempt.skipped || 0));
      const barW = 964;
      const wCorrect = Math.round(((attempt.correct || 0) / totalC) * barW);
      const wWrong = Math.round(((attempt.wrong || 0) / totalC) * barW);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(58, 416, barW, 12);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(58, 416, wCorrect, 12);
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(58 + wCorrect, 416, wWrong, 12);

      // Breakdown Stats + Footer
      ctx.fillStyle = '#D1D7E3';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(`Correct: ${attempt.correct}    •    Wrong: ${attempt.wrong}    •    Skipped: ${attempt.skipped}`, 58, 476);

      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('Practice free CBT Mocks & PYQs at rankos-app-gamma.vercel.app', 58, 548);

      const url = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `rankos-trophy-${Date.now()}.png`;
      a.click();
    } catch {}
  };

  const chartData = [
    { name: 'Correct', value: attempt.correct, color: '#10B981' },
    { name: 'Wrong', value: attempt.wrong, color: '#F43F5E' },
    { name: 'Skipped', value: attempt.skipped, color: '#94A3B8' }
  ];

  const [loadedQuestions, setLoadedQuestions] = useState(() => (Array.isArray(test?.questions) ? test.questions : []));
  const [loadingSolutions, setLoadingSolutions] = useState(false);

  useEffect(() => {
    if (Array.isArray(test?.questions) && test.questions.length > 0) {
      setLoadedQuestions(test.questions);
      return;
    }
    if (!attempt?.testId) return;
    let active = true;
    setLoadingSolutions(true);
    dbService.fetchTestQuestions(attempt.testId).then((qs) => {
      if (!active) return;
      if (Array.isArray(qs) && qs.length > 0) setLoadedQuestions(qs);
      setLoadingSolutions(false);
    });
    return () => { active = false; };
  }, [test, attempt?.testId]);

  const questions = loadedQuestions;
  const subjectBreakdown = useMemo(() => {
    if (!questions || questions.length === 0) return [];
    const mk = {
      positive: typeof attempt.marksPositive === 'number' ? attempt.marksPositive : getEffectiveMarking(test).positive,
      negative: typeof attempt.marksNegative === 'number' ? attempt.marksNegative : getEffectiveMarking(test).negative
    };
    const order = [];
    const map = {};
    questions.forEach((q) => {
      const sub = extractQuestionSubject(q, test?.subject || 'General');
      if (!map[sub]) {
        map[sub] = { subject: sub, total: 0, correct: 0, wrong: 0, skipped: 0, timeSec: 0 };
        order.push(sub);
      }
      const bucket = map[sub];
      bucket.total += 1;
      bucket.timeSec += attempt.questionTimes?.[q.id] || 0;
      const sel = attempt.answers?.[q.id];
      if (sel === undefined || sel === null) bucket.skipped += 1;
      else if (sel === q.correct_index) bucket.correct += 1;
      else bucket.wrong += 1;
    });
    return order.map((sub) => {
      const b = map[sub];
      const attempted = b.correct + b.wrong;
      const score = Number((b.correct * mk.positive - b.wrong * mk.negative).toFixed(2));
      const maxScore = Number((b.total * mk.positive).toFixed(2));
      const accuracy = attempted > 0 ? Math.round((b.correct / attempted) * 100) : 0;
      const scorePct = maxScore > 0 ? Math.max(0, Math.round((score / maxScore) * 100)) : 0;
      const avgSec = attempted > 0 && b.timeSec > 0 ? Math.round(b.timeSec / attempted) : null;
      return { ...b, attempted, score, maxScore, accuracy, scorePct, avgSec };
    });
  }, [questions, attempt, test]);

  const strongestSub = useMemo(() => {
    const attemptedSubs = subjectBreakdown.filter((s) => s.attempted > 0);
    if (attemptedSubs.length < 2) return null;
    return attemptedSubs.reduce((best, cur) => (cur.accuracy > best.accuracy ? cur : best), attemptedSubs[0]);
  }, [subjectBreakdown]);

  const weakestSub = useMemo(() => {
    const attemptedSubs = subjectBreakdown.filter((s) => s.attempted > 0);
    if (attemptedSubs.length < 2) return null;
    return attemptedSubs.reduce((min, cur) => (cur.accuracy < min.accuracy ? cur : min), attemptedSubs[0]);
  }, [subjectBreakdown]);

  const reducedMotion = useReducedMotion();
  const [revealPhase, setRevealPhase] = useState(() => (reducedMotion ? 3 : 1));
  const [displayScore, setDisplayScore] = useState(() => (reducedMotion ? attempt.score : 0));

  // 3-Second Orchestrated Reward Reveal:
  // 0.0s - 1.0s: Score count-up
  // 1.0s - 2.0s: Rank estimate + Rank Journey Conduit climb
  // 2.0s - 3.0s: Subject breakdown & full scannable solutions
  useEffect(() => {
    if (reducedMotion) {
      setRevealPhase(3);
      setDisplayScore(attempt.score);
      return undefined;
    }
    setRevealPhase(1);
    setDisplayScore(0);

    let rafId = null;
    const startTs = performance.now();
    const targetScore = Number(attempt.score || 0);
    const hasDecimal = !Number.isInteger(targetScore);
    const countDuration = 950;

    const tick = (now) => {
      const t = Math.min(1, (now - startTs) / countDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = targetScore * eased;
      setDisplayScore(hasDecimal ? Number(current.toFixed(2)) : Math.round(current));
      if (t < 1) rafId = requestAnimationFrame(tick);
      else setDisplayScore(targetScore);
    };
    rafId = requestAnimationFrame(tick);

    const t2 = setTimeout(() => setRevealPhase(2), 1000);
    const t3 = setTimeout(() => setRevealPhase(3), 2050);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [attempt.id, attempt.score, reducedMotion]);

  const rankEstimate = useMemo(() => {
    if (scorePct >= 90) return { band: 'Top 1% · AIR League pace', percentile: '99th %ile est.' };
    if (scorePct >= 80) return { band: 'Top 5% · Selection zone', percentile: '95th %ile est.' };
    if (scorePct >= 68) return { band: 'Top 15% · Cutoff competitive', percentile: '85th %ile est.' };
    if (scorePct >= 52) return { band: 'Top 35% · Climbing fast', percentile: '65th %ile est.' };
    return { band: 'Base phase · Clear mistakes to surge', percentile: `${Math.max(10, scorePct)}th %ile est.` };
  }, [scorePct]);

  const totalQs = Math.max(1, (attempt.correct || 0) + (attempt.wrong || 0) + (attempt.skipped || 0));
  const correctPctBar = Math.round(((attempt.correct || 0) / totalQs) * 100);
  const wrongPctBar = Math.round(((attempt.wrong || 0) / totalQs) * 100);
  const skippedPctBar = Math.max(0, 100 - correctPctBar - wrongPctBar);

  const filteredQs = questions.filter((q) => {
    const sel = attempt.answers[q.id];
    if (filter === 'Correct') return sel === q.correct_index;
    if (filter === 'Wrong') return sel !== undefined && sel !== q.correct_index;
    if (filter === 'Skipped') return sel === undefined;
    return true;
  });

  const filterCounts = {
    All: questions.length,
    Wrong: attempt.wrong || 0,
    Correct: attempt.correct || 0,
    Skipped: attempt.skipped || 0
  };

  return (
    <div data-mood="reward" className="min-h-screen max-w-4xl mx-auto px-4 pt-5 pb-28 space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="tactile-btn min-h-[44px] px-4 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
        >
          <ChevronLeft size={16} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          {revealPhase < 3 && (
            <button
              type="button"
              onClick={() => {
                setDisplayScore(attempt.score);
                setRevealPhase(3);
              }}
              className="rk-caption font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] px-2 min-h-[40px]"
            >
              Skip reveal
            </button>
          )}
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
            aria-label="Toggle scorecard language English or Hindi"
            className="tactile-btn min-h-[44px] w-[68px] rounded-[12px] rk-caption font-bold"
          >
            {lang === 'en' ? 'EN · हिं' : 'हिं · EN'}
          </button>
          <button
            type="button"
            onClick={handleShareScorecard}
            aria-label="Download Scorecard PNG"
            className="tactile-btn min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5"
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">Share PNG</span>
          </button>
          {test && (
            <button type="button" onClick={onRetake} className="rk-btn-primary min-h-[44px] px-4 rk-caption font-bold">
              Retake
            </button>
          )}
        </div>
      </div>

      {/* REWARD STAGE HERO: PHASE 1 (SCORE COUNT-UP) + PHASE 2 (RANK ESTIMATE & CONDUIT) */}
      <section className="navy-card rk-reward-stage p-5 sm:p-7 space-y-6 relative overflow-hidden">
        <img
          src="/art/nova-hero-eclipse.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-35 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(100deg, rgba(6,7,11,0.95) 0%, rgba(6,7,11,0.78) 58%, rgba(6,7,11,0.42) 100%)'
          }}
        />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="rk-caption font-semibold text-white/65">Test Result</p>
            <h1 className="rk-display-sm text-white leading-snug">{attempt.testTitle}</h1>
          </div>
          {attempt.earnedXp > 0 && (
            <motion.span
              initial={reducedMotion ? false : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={RK_SPRINGS.reward}
              className="rk-pill-gold font-mono-num rk-caption font-bold px-3 py-1.5 rounded-[12px] shrink-0"
            >
              +{attempt.earnedXp} XP
            </motion.span>
          )}
        </div>

        {/* PHASE 1: Eclipse Score Ring + Score Count-Up */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-7 flex items-center gap-5">
            <div className="shrink-0">
              <AnimatedProgressRing percentage={scorePct} size={108} strokeWidth={9} isDark={true} label="SCORE" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="rk-caption text-white/60 uppercase tracking-[0.14em] font-bold">Final Score</p>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-mono-num text-[38px] sm:text-[44px] font-extrabold leading-none text-white">
                  {displayScore}
                </span>
                <span className="font-mono-num text-[18px] font-semibold text-white/50">
                  / {attempt.maxScore}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#FAEAAC]">{rankEstimate.percentile}</p>
            </div>
          </div>

          <div className="sm:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Accuracy</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{attempt.accuracy}%</p>
            </div>
            <div className="rounded-[16px] bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Avg time / Q</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{attempt.avgTimeSec}s</p>
            </div>
          </div>
        </div>

        {/* PHASE 2: Rank Estimate + Rising Rank Conduit */}
        <AnimatePresence>
          {revealPhase >= 2 && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={RK_SPRINGS.reward}
              className="relative z-10 pt-5 border-t border-white/12 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="rk-caption text-white/60">Estimated Standing</p>
                  <p className="font-display text-[18px] font-bold text-[#F3D999] mt-0.5">{rankEstimate.band}</p>
                </div>
                <span className="font-mono-num rk-caption font-bold px-3 py-1 rounded-[12px] bg-white/10 text-white">
                  {rankEstimate.percentile}
                </span>
              </div>

              <RankConduit
                variant="scorecard"
                onDark
                isDark={isDark}
                fromPct={Math.max(4, scorePct - 18)}
                toPct={Math.max(10, scorePct)}
                earnedXp={attempt.earnedXp || 0}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* PHASE 3: FAST SCANNABLE SUMMARY + SUBJECT BREAKDOWN + SOLUTIONS */}
      <AnimatePresence>
        {revealPhase >= 3 && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={RK_SPRINGS.reward}
            className="space-y-5"
          >
            {/* Compact Scannable Correct / Wrong / Skipped Bar */}
            <section className="rk-surface p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold">Attempt Breakdown</h2>
                <span className="font-mono-num rk-caption text-[var(--rk-muted)]">{totalQs} Questions</span>
              </div>

              {/* Single proportional bar */}
              <div className="w-full h-3 rounded-[12px] overflow-hidden flex bg-[var(--rk-surface-2)]">
                {correctPctBar > 0 && (
                  <div style={{ width: `${correctPctBar}%`, backgroundColor: 'var(--rk-success)' }} />
                )}
                {wrongPctBar > 0 && (
                  <div style={{ width: `${wrongPctBar}%`, backgroundColor: 'var(--rk-danger)' }} />
                )}
                {skippedPctBar > 0 && (
                  <div style={{ width: `${skippedPctBar}%`, backgroundColor: 'var(--rk-border-strong)' }} />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="pill-mint rounded-[12px] px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Correct</span>
                  <span className="font-mono-num rk-body font-bold">{attempt.correct}</span>
                </div>
                <div className="pill-coral rounded-[12px] px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Wrong</span>
                  <span className="font-mono-num rk-body font-bold">{attempt.wrong}</span>
                </div>
                <div className="rk-pill-neutral rounded-[12px] px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Skipped</span>
                  <span className="font-mono-num rk-body font-bold">{attempt.skipped}</span>
                </div>
              </div>
            </section>

            {/* Subject-wise Breakdown (when multi-subject paper) */}
            {subjectBreakdown.length > 1 && (
              <section className="rk-surface p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[16px] font-bold">Subject Breakdown</h2>
                    <p className="rk-caption text-[var(--rk-muted)]">Score, accuracy &amp; speed across sections</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {strongestSub && (
                      <span className="pill-mint rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                        Best: {strongestSub.subject} ({strongestSub.accuracy}%)
                      </span>
                    )}
                    {weakestSub && strongestSub && weakestSub.subject !== strongestSub.subject && (
                      <span className="pill-coral rk-caption font-bold px-2.5 py-0.5 rounded-[12px]">
                        Focus: {weakestSub.subject} ({weakestSub.accuracy}%)
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {subjectBreakdown.map((sec) => {
                    const barColor =
                      sec.accuracy >= 75
                        ? 'var(--rk-success)'
                        : sec.accuracy >= 50
                          ? 'var(--rk-action)'
                          : 'var(--rk-danger)';
                    return (
                      <div key={sec.subject} className="rk-surface-sunken p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rk-body font-bold">{sec.subject}</span>
                          <span className="font-mono-num rk-caption font-bold text-[var(--rk-ink)]">
                            {sec.score} / {sec.maxScore}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-[12px] bg-[var(--rk-surface-3)] overflow-hidden">
                          <div
                            className="h-full rounded-[12px]"
                            style={{ width: `${Math.max(4, sec.scorePct)}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <div className="flex items-center justify-between rk-caption">
                          <span className="flex items-center gap-2.5 font-mono-num font-bold">
                            <span className="text-[var(--rk-success-ink)]">+{sec.correct}</span>
                            <span className="text-[var(--rk-danger-ink)]">-{sec.wrong}</span>
                            <span className="text-[var(--rk-muted)]">{sec.skipped} skip</span>
                          </span>
                          <span className="font-mono-num text-[var(--rk-muted)]">
                            {sec.attempted > 0 ? `${sec.accuracy}%` : '--'}
                            {sec.avgSec !== null ? ` · ${sec.avgSec}s/Q` : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Fast Scannable Question-by-Question Review & One-Tap Mistake Vault */}
            {test && (
              <section className={`space-y-4 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <h2 className="font-display text-[18px] font-bold">Question Review</h2>
                  <div className="rk-surface-sunken p-1 rounded-full flex items-center gap-1 flex-wrap border border-[var(--rk-border)]">
                    {['All', 'Wrong', 'Correct', 'Skipped'].map((f) => {
                      const active = filter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { playTick(); setFilter(f); }}
                          className={`relative min-h-[38px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 transition-colors ${
                            active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="ultraScorecardFilterPill"
                              transition={RK_SPRINGS.layout}
                              className="absolute inset-0 rounded-full"
                              style={{ backgroundColor: 'var(--rk-action)' }}
                            />
                          )}
                          <span className="relative z-10">{f}</span>
                          <span className="relative z-10 font-mono-num opacity-80">{filterCounts[f]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3.5">
                  {filteredQs.map((q, idx) => {
                    const sel = attempt.answers[q.id];
                    const isCorrect = sel === q.correct_index;
                    const isSkipped = sel === undefined;
                    const key = `${test.id}__${q.id}`;
                    const isSaved = mistakes.some((m) => m.key === key);
                    const qTime = attempt.questionTimes?.[q.id];

                    return (
                      <div key={q.id} className="rk-surface p-4 sm:p-5 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`rk-caption font-bold px-2.5 py-1 rounded-[12px] ${
                                isSkipped ? 'rk-pill-neutral' : isCorrect ? 'pill-mint' : 'pill-coral'
                              }`}
                            >
                              {isSkipped ? 'Skipped' : isCorrect ? 'Correct' : 'Wrong'}
                            </span>
                            {qTime !== undefined && (
                              <span className="font-mono-num rk-caption font-bold px-2.5 py-1 rounded-[12px] rk-pill-neutral">
                                {qTime}s
                              </span>
                            )}
                            {!isSkipped && !isCorrect && qTime !== undefined && (
                              <span className="rk-pill-gold rk-caption font-bold px-2.5 py-1 rounded-[12px]">
                                {qTime < 15 ? 'Rushed' : qTime > 60 ? 'Concept gap' : 'Review'}
                              </span>
                            )}
                            {q.pyq_tag && <span className="rk-caption text-[var(--rk-muted)]">{q.pyq_tag}</span>}
                          </div>

                          {/* Prominent One-Tap Add to Mistake Vault */}
                          <button
                            type="button"
                            onClick={() => onToggleMistake(test.id, test.exam_id, test.subject, q)}
                            className={`min-h-[44px] px-3.5 rounded-[12px] rk-caption font-bold flex items-center gap-1.5 ${
                              isSaved ? 'pill-coral' : 'tactile-btn'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                            <span>{isSaved ? 'In Mistake Vault' : 'Add to Mistake Vault'}</span>
                          </button>
                        </div>

                        <p className="rk-body-lg font-bold min-w-0 overflow-x-auto">
                          <span className="font-mono-num text-[var(--rk-muted)] mr-1.5">{idx + 1}.</span>
                          <RichMathText text={q.question[lang] || q.question.en} />
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(q.options[lang] || q.options.en).map((opt, oIdx) => {
                            const right = oIdx === q.correct_index;
                            const picked = oIdx === sel;
                            return (
                              <div
                                key={oIdx}
                                className={`px-3.5 py-2.5 rounded-[12px] rk-body font-semibold flex items-center justify-between gap-2 border ${
                                  right
                                    ? 'pill-mint'
                                    : picked
                                      ? 'pill-coral'
                                      : 'bg-[var(--rk-surface-2)] border-[var(--rk-border)] text-[var(--rk-ink-2)]'
                                }`}
                              >
                                <span className="min-w-0 flex-1 overflow-x-auto">
                                  <span className="font-mono-num font-bold mr-1.5">{String.fromCharCode(65 + oIdx)}.</span>
                                  <RichMathText text={opt} />
                                </span>
                                {right && <CheckCircle2 size={16} className="shrink-0" />}
                                {picked && !right && <XCircle size={16} className="shrink-0" />}
                              </div>
                            );
                          })}
                        </div>

                        <div className="pill-mint rounded-[12px] p-3.5 space-y-1">
                          <p className="rk-caption font-bold">{lang === 'hi' ? '10-सेकंड शॉर्ट ट्रिक' : '10-Second Short Trick'}</p>
                          <p className="rk-body font-medium min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(q.solution.short_trick, lang)} />
                          </p>
                        </div>

                        <div className="rk-surface-sunken p-3.5 space-y-1">
                          <p className="rk-caption font-bold text-[var(--rk-action-ink)]">{lang === 'hi' ? 'विस्तृत हल' : 'Detailed Solution'}</p>
                          <p className="rk-body text-[var(--rk-ink-2)] min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(q.solution.detailed, lang)} />
                          </p>
                        </div>

                        <div className="pill-coral rounded-[12px] p-3.5 space-y-1">
                          <p className="rk-caption font-bold">{lang === 'hi' ? 'सामान्य परीक्षा जाल' : 'Common Exam Trap'}</p>
                          <p className="rk-body font-medium min-w-0 overflow-x-auto">
                            <RichMathText text={getBilingualText(q.solution.exam_trap, lang)} />
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {loadingSolutions && (
                    <div className="rk-surface p-8 text-center rk-body font-semibold flex items-center justify-center gap-2 text-[var(--rk-muted)]">
                      <Loader2 size={16} className="animate-spin text-[var(--rk-action)]" />
                      <span>Loading detailed solutions...</span>
                    </div>
                  )}

                  {!loadingSolutions && filteredQs.length === 0 && (
                    <div className="rk-surface p-8 text-center space-y-1">
                      <p className="rk-body font-bold">No {filter.toLowerCase()} questions in this attempt</p>
                      <p className="rk-caption text-[var(--rk-muted)]">Switch filter tabs above to inspect other questions.</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ================================================================
// OWNER ADMIN STUDIO (STRICTLY LOCKED TO OWNER_EMAIL)
// ================================================================
function OwnerAdminStudio({ appState, setAppState, cloudStatus, globalAnnouncement, setGlobalAnnouncement, onRefreshCloud, isDark, showToast, setConfirmDialog, registerBackHandler, onBackDepthChange }) {
  const [adminTab, setAdminTab] = useState('users');
  const [usersList, setUsersList] = useState([]);
  const [usersStatus, setUsersStatus] = useState('idle'); // 'idle' | 'loading' | 'ok' | 'permission_denied' | 'error'
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'today' | 'week' | 'mobile' | 'desktop'
  const [userSort, setUserSort] = useState('recent'); // 'recent' | 'xp' | 'tests' | 'joined'
  const [fallbackLeaderboardUsers, setFallbackLeaderboardUsers] = useState([]);

  // Broadcast & Daily GK Manager state
  const [annMessage, setAnnMessage] = useState(globalAnnouncement?.message || '');
  const [annTone, setAnnTone] = useState(globalAnnouncement?.tone || 'blue');
  const [annActive, setAnnActive] = useState(Boolean(globalAnnouncement?.active));
  const [newGkTag, setNewGkTag] = useState('Current Affairs');
  const [newGkTitle, setNewGkTitle] = useState('');
  const [newGkSummary, setNewGkSummary] = useState('');

  const [testJsonText, setTestJsonText] = useState('');
  const [loadedTestFile, setLoadedTestFile] = useState(null); // { name, sizeKb, raw } for large bulk files (zero textarea lag)
  const [previewTestIdx, setPreviewTestIdx] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(null); // { current, total, title }
  const [noteJsonText, setNoteJsonText] = useState('');
  const [helperSubj, setHelperSubj] = useState('Physics');
  const [helperChSlug, setHelperChSlug] = useState('electromagnetic-waves');
  const [previewLang, setPreviewLang] = useState('en');
  const [manageQuery, setManageQuery] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [cloudBusy, setCloudBusy] = useState(null); // string key when writing to Firestore

  const validExamIds = useMemo(() => appState.exams.map((e) => e.id), [appState.exams]);
  const effectiveTestRaw = loadedTestFile ? loadedTestFile.raw : testJsonText;
  const testValidation = useMemo(() => validateTestJson(effectiveTestRaw, validExamIds), [effectiveTestRaw, validExamIds]);
  const noteValidation = useMemo(() => validateNoteJson(noteJsonText, validExamIds), [noteJsonText, validExamIds]);

  const loadAllUsers = useCallback(async () => {
    setUsersStatus('loading');
    setUsersError('');
    const res = await dbService.fetchAllUsers();
    if (res.status === 'ok') {
      setUsersList(res.users);
      setUsersStatus('ok');
    } else if (res.status === 'permission_denied') {
      setUsersStatus('permission_denied');
      setUsersError(res.error);
      const lb = await dbService.fetchLeaderboard();
      if (Array.isArray(lb)) setFallbackLeaderboardUsers(lb);
    } else {
      setUsersStatus('error');
      setUsersError(res.error || 'Could not load users');
    }
  }, []);

  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    onBackDepthChange(editingItem ? 1 : 0);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, editingItem]);

  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (editingItem) {
        setEditingItem(null);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, editingItem]);

  useEffect(() => {
    if (adminTab === 'users' && cloudStatus === 'live' && usersStatus === 'idle') {
      loadAllUsers();
    }
  }, [adminTab, cloudStatus, usersStatus, loadAllUsers]);

  useEffect(() => {
    if (globalAnnouncement) {
      setAnnMessage(globalAnnouncement.message || '');
      setAnnTone(globalAnnouncement.tone || 'blue');
      setAnnActive(Boolean(globalAnnouncement.active));
    }
  }, [globalAnnouncement]);

  const userStats = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const weekMs = 7 * dayMs;
    const normalized = usersList.map((u) => {
      const lastSeenMs = Math.max(toTimestampMs(u.lastLoginAt), toTimestampMs(u.updatedAt));
      const joinedMs = toTimestampMs(u.joinedAt) || lastSeenMs;
      const attemptsCount = typeof u.testsCompletedCount === 'number'
        ? u.testsCompletedCount
        : (Array.isArray(u.completedAttempts) ? u.completedAttempts.length : 0);
      const solvedCount = typeof u.totalSolvedCount === 'number'
        ? u.totalSolvedCount
        : (Array.isArray(u.completedAttempts)
            ? u.completedAttempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0)
            : 0);
      const examObj = appState.exams.find((e) => e.id === u.targetExam);
      const hasSyncedEmail = Boolean(u.email && String(u.email).includes('@'));
      return {
        id: u.uid || u.id,
        hasSyncedEmail,
        email: hasSyncedEmail ? u.email : 'Old app version • Auto-syncs on next open',
        displayName: u.displayName || u.firstName || (hasSyncedEmail ? u.email.split('@')[0] : 'Student'),
        firstName: u.firstName || 'Student',
        avatarId: u.avatarId || 'sky_fox',
        equippedBadgeId: u.equippedBadgeId || null,
        targetExamId: u.targetExam || null,
        targetExamName: examObj ? examObj.name : (u.targetExam || 'Not Selected'),
        xp: Number(u.xp) || 0,
        streak: Number(u.streak) || 0,
        attemptsCount,
        solvedCount,
        loginCount: Number(u.loginCount) || 1,
        deviceType: u.deviceType || 'Legacy',
        lastSeenMs,
        joinedMs,
        isActiveToday: lastSeenMs > 0 && (now - lastSeenMs) <= dayMs,
        isActiveWeek: lastSeenMs > 0 && (now - lastSeenMs) <= weekMs
      };
    });

    const activeToday = normalized.filter((u) => u.isActiveToday).length;
    const activeWeek = normalized.filter((u) => u.isActiveWeek).length;
    const totalAttemptsAll = normalized.reduce((acc, u) => acc + u.attemptsCount, 0);
    const totalSolvedAll = normalized.reduce((acc, u) => acc + u.solvedCount, 0);
    const examDistMap = {};
    normalized.forEach((u) => {
      examDistMap[u.targetExamName] = (examDistMap[u.targetExamName] || 0) + 1;
    });
    const examDistribution = Object.entries(examDistMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const q = userSearch.trim().toLowerCase();
    const filtered = normalized
      .filter((u) => {
        if (userFilter === 'today' && !u.isActiveToday) return false;
        if (userFilter === 'week' && !u.isActiveWeek) return false;
        if (userFilter === 'mobile' && u.deviceType !== 'Mobile') return false;
        if (userFilter === 'desktop' && u.deviceType !== 'Desktop') return false;
        if (q) {
          const hay = `${u.displayName} ${u.email} ${u.targetExamName} ${u.id}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (userSort === 'xp') return b.xp - a.xp;
        if (userSort === 'tests') return b.attemptsCount - a.attemptsCount;
        if (userSort === 'joined') return b.joinedMs - a.joinedMs;
        return b.lastSeenMs - a.lastSeenMs;
      });

    const unsyncedEmailCount = normalized.filter((u) => !u.hasSyncedEmail).length;
    return {
      totalUsers: normalized.length,
      unsyncedEmailCount,
      activeToday,
      activeWeek,
      totalAttemptsAll,
      totalSolvedAll,
      examDistribution,
      filtered
    };
  }, [usersList, appState.exams, userSearch, userFilter, userSort]);

  const handleSaveAnnouncement = async () => {
    if (cloudStatus !== 'live') {
      showToast('Firestore offline — cannot broadcast live', 'error');
      return;
    }
    setCloudBusy('save-ann');
    try {
      const nextAnn = annMessage.trim()
        ? { id: `ann_${Date.now()}`, message: annMessage.trim(), tone: annTone, active: annActive, updatedAt: new Date().toISOString() }
        : { id: `ann_${Date.now()}`, message: '', tone: annTone, active: false, updatedAt: new Date().toISOString() };
      await dbService.saveGlobalSettings({ announcement: nextAnn });
      setGlobalAnnouncement(nextAnn);
      showToast(nextAnn.active && nextAnn.message ? 'Live announcement published to all users!' : 'Announcement cleared', 'success');
    } catch (err) {
      showToast(`Broadcast failed: ${err?.message || 'Check Firestore rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleAddDailyGk = async () => {
    if (!newGkTitle.trim() || !newGkSummary.trim()) {
      showToast('Enter both GK Title and Summary', 'error');
      return;
    }
    const nextItem = {
      id: `gk_${Date.now()}`,
      tag: newGkTag.trim() || 'GK',
      title: newGkTitle.trim(),
      summary: newGkSummary.trim()
    };
    const nextList = [nextItem, ...(appState.gkCapsules || INITIAL_GK_CAPSULES)].slice(0, 15);
    setCloudBusy('save-gk');
    try {
      if (cloudStatus === 'live') {
        await dbService.saveGlobalSettings({ gkCapsules: nextList });
      }
      setAppState((prev) => ({ ...prev, gkCapsules: nextList }));
      setNewGkTitle('');
      setNewGkSummary('');
      showToast('Daily GK capsule published live!', 'success');
    } catch (err) {
      showToast(`GK save failed: ${err?.message || 'Check Firestore rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleDeleteDailyGk = async (gkId) => {
    const nextList = (appState.gkCapsules || []).filter((g) => g.id !== gkId);
    setCloudBusy('save-gk');
    try {
      if (cloudStatus === 'live') {
        await dbService.saveGlobalSettings({ gkCapsules: nextList });
      }
      setAppState((prev) => ({ ...prev, gkCapsules: nextList }));
      showToast('GK capsule removed', 'info');
    } catch (err) {
      showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const bulkSummary = useMemo(() => {
    if (!testValidation.valid || !testValidation.data) return null;
    const list = Array.isArray(testValidation.data) ? testValidation.data : [testValidation.data];
    const totalQuestions = list.reduce((acc, item) => acc + (item.questions?.length || 0), 0);
    const subjectMap = {};
    list.forEach((item) => {
      const s = item.subject || 'General';
      subjectMap[s] = (subjectMap[s] || 0) + 1;
    });
    return { list, isArray: Array.isArray(testValidation.data), totalQuestions, subjectEntries: Object.entries(subjectMap) };
  }, [testValidation]);

  useEffect(() => {
    setPreviewTestIdx(0);
  }, [effectiveTestRaw]);

  const handleTestFileUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const raw = String(e.target?.result || '');
      if (raw.length > 120000) {
        setLoadedTestFile({ name: file.name, sizeKb: Math.max(1, Math.round(raw.length / 1024)), raw });
        setTestJsonText('');
      } else {
        setLoadedTestFile(null);
        setTestJsonText(raw);
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (file, setter) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setter(String(e.target?.result || ''));
    reader.readAsText(file);
  };

  const publishTest = async () => {
    if (!testValidation.valid || !testValidation.data) return;
    if (cloudStatus !== 'live') {
      showToast('Cloud Firestore offline — cannot publish live! Check connection/rules.', 'error');
      return;
    }
    const items = Array.isArray(testValidation.data) ? testValidation.data : [testValidation.data];
    setCloudBusy('publish-test');
    const publishedItems = [];
    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        setUploadProgress({ current: i + 1, total: items.length, title: item.title });
        await dbService.saveTest(item);
        publishedItems.push(item);
      }
      setAppState((prev) => {
        let next = [...prev.tests];
        publishedItems.forEach((rawTest) => {
          const newTest = { ...rawTest, questionCount: (rawTest.questions || []).length };
          const exists = next.some((t) => t.id === newTest.id);
          next = exists ? next.map((t) => (t.id === newTest.id ? newTest : t)) : [newTest, ...next];
        });
        return { ...prev, tests: next };
      });
      const totalQs = publishedItems.reduce((acc, x) => acc + (x.questions?.length || 0), 0);
      showToast(`Published ${publishedItems.length} test${publishedItems.length > 1 ? 's' : ''} (${totalQs.toLocaleString()} Qs) live to Firestore!`, 'success');
      setTestJsonText('');
      setLoadedTestFile(null);
    } catch (err) {
      if (publishedItems.length > 0) {
        setAppState((prev) => {
          let next = [...prev.tests];
          publishedItems.forEach((rawTest) => {
            const newTest = { ...rawTest, questionCount: (rawTest.questions || []).length };
            const exists = next.some((t) => t.id === newTest.id);
            next = exists ? next.map((t) => (t.id === newTest.id ? newTest : t)) : [newTest, ...next];
          });
          return { ...prev, tests: next };
        });
      }
      showToast(`Upload paused after ${publishedItems.length}/${items.length}: ${err?.message || 'Check rules'}`, 'error');
    } finally {
      setUploadProgress(null);
      setCloudBusy(null);
    }
  };

  const publishNote = async () => {
    if (!noteValidation.valid || !noteValidation.data) return;
    if (cloudStatus !== 'live') {
      showToast('Cloud Firestore offline — cannot publish live! Check connection/rules.', 'error');
      return;
    }
    const items = Array.isArray(noteValidation.data) ? noteValidation.data : [noteValidation.data];
    setCloudBusy('publish-note');
    const published = [];
    try {
      for (let i = 0; i < items.length; i++) {
        await dbService.saveNote(items[i]);
        published.push(items[i]);
      }
      setAppState((prev) => {
        let next = [...prev.notes];
        published.forEach((n) => {
          const exists = next.some((x) => x.id === n.id);
          next = exists ? next.map((x) => (x.id === n.id ? n : x)) : [n, ...next];
        });
        return { ...prev, notes: next };
      });
      showToast(
        published.length > 1
          ? `Published ${published.length} Chapter Notes live to Firestore!`
          : `Published "${published[0].chapter}" live to Firestore!`,
        'success'
      );
      setNoteJsonText('');
    } catch (err) {
      showToast(`Firestore publish failed: ${err?.message || 'Check rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleUploadStarterSeedToCloud = async () => {
    setCloudBusy('seed-cloud');
    try {
      await dbService.uploadStarterSeedPacks(INITIAL_EXAMS, INITIAL_TESTS, INITIAL_NOTES);
      await onRefreshCloud();
      showToast('All 6 live exam starter packs uploaded to Cloud Firestore!', 'success');
    } catch (err) {
      showToast(`Seed upload failed: ${err?.message || 'Check Firestore rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleImportBackup = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      setCloudBusy('import-backup');
      try {
        const parsed = JSON.parse(String(e.target?.result || ''));
        if (!Array.isArray(parsed.exams) || !Array.isArray(parsed.tests) || !Array.isArray(parsed.notes)) {
          showToast('Invalid backup file format', 'error');
          return;
        }
        if (cloudStatus === 'live') {
          await dbService.uploadStarterSeedPacks(parsed.exams, parsed.tests, parsed.notes);
        }
        setAppState((prev) => ({
          ...prev,
          exams: parsed.exams,
          tests: parsed.tests,
          notes: parsed.notes,
          userVotes: parsed.userVotes || prev.userVotes
        }));
        showToast(cloudStatus === 'live' ? 'Backup restored to Firestore!' : 'Backup restored locally!', 'success');
      } catch (err) {
        showToast(`Could not restore backup: ${err?.message || 'Invalid JSON'}`, 'error');
      } finally {
        setCloudBusy(null);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Admin Studio</h1>
          <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">Owner</span>
          <span className={`${cloudStatus === 'live' ? 'pill-mint' : 'pill-butter'} text-[11px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1`}>
            {cloudStatus === 'live' ? <Cloud size={12} /> : <CloudOff size={12} />}
            <span>{cloudStatus === 'live' ? 'Firestore Live' : 'Sandbox Fallback'}</span>
          </span>
        </div>
        <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Publish single or multi-test JSON bundles &amp; notes, edit questions inline, and manage all {appState.exams.length} exams (Govt, NEET &amp; JEE).
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'users', label: `Users & Pulse${usersStatus === 'ok' ? ` (${userStats.totalUsers})` : ''}` },
          { id: 'upload-tests', label: 'Upload Tests' },
          { id: 'upload-notes', label: 'Upload Notes' },
          { id: 'broadcast', label: 'Broadcast & GK' },
          { id: 'manage', label: 'Manage & Edit' },
          { id: 'exams', label: 'Exams & Backup' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setAdminTab(t.id)}
            className={`py-2 px-4 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
              adminTab === t.id ? 'btn-liquid-blue text-white' : 'tactile-btn'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ============================================================
          ADMIN TAB: LIVE USERS DIRECTORY & FOUNDER PULSE
          ============================================================ */}
      {adminTab === 'users' && (
        <div className="space-y-4">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="pill-mint text-[11px] font-extrabold px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                <Activity size={12} />
                <span>Live User Monitor</span>
              </span>
              {usersStatus === 'ok' && (
                <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing {userStats.filtered.length} of {userStats.totalUsers} accounts
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {usersStatus === 'ok' && userStats.filtered.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    downloadCsvFile(
                      `rankos-users-${getLocalDateKey()}.csv`,
                      ['Name', 'Email', 'Target Exam', 'XP', 'Streak', 'Tests Completed', 'Questions Solved', 'Logins', 'Device', 'Last Active', 'Joined'],
                      userStats.filtered.map((u) => [
                        u.displayName,
                        u.email,
                        u.targetExamName,
                        u.xp,
                        u.streak,
                        u.attemptsCount,
                        u.solvedCount,
                        u.loginCount,
                        u.deviceType,
                        u.lastSeenMs ? new Date(u.lastSeenMs).toLocaleString('en-IN') : '',
                        u.joinedMs ? new Date(u.joinedMs).toLocaleDateString('en-IN') : ''
                      ])
                    );
                    showToast('Users CSV exported!', 'success');
                  }}
                  className="tactile-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Download size={13} />
                  <span>Export CSV</span>
                </button>
              )}
              <button
                type="button"
                disabled={usersStatus === 'loading'}
                onClick={loadAllUsers}
                className="btn-liquid-blue px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw size={13} className={usersStatus === 'loading' ? 'animate-spin' : ''} />
                <span>{usersStatus === 'loading' ? 'Refreshing...' : 'Refresh Users'}</span>
              </button>
            </div>
          </div>

          {/* Permission Denied Helper (One-Time Firestore Rule Setup!) */}
          {usersStatus === 'permission_denied' && (
            <div className="glass-card p-5 space-y-3 border border-amber-400/50">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl pill-butter flex items-center justify-center shrink-0">
                  <Shield size={18} />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold">One-Time Firebase Rule Update Needed</h3>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Abhi Firestore rules sirf individual user ko apna doc read karne dete hain. Apne Firebase Console → <strong>Firestore Database → Rules</strong> mein yeh owner rule paste karke <strong>Publish</strong> kar do — uske baad saare logged-in users ki full list yahan live aa jayegi:
                  </p>
                </div>
              </div>
              <pre className={`rounded-2xl p-3.5 text-[11px] font-mono overflow-x-auto ${isDark ? 'bg-slate-950/80 text-sky-300' : 'bg-slate-900 text-sky-200'}`}>
                {OWNER_FIRESTORE_RULES_SNIPPET}
              </pre>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyTextSafe(OWNER_FIRESTORE_RULES_SNIPPET).then(() => showToast('Firestore Owner Rules copied! Paste in Firebase Console.', 'success'))}
                  className="btn-liquid-blue px-4 py-2 text-xs flex items-center gap-1.5"
                >
                  <Copy size={13} />
                  <span>Copy Firestore Rules</span>
                </button>
                <button type="button" onClick={loadAllUsers} className="tactile-btn px-4 py-2 rounded-full text-xs font-bold">
                  I&apos;ve Updated Rules — Retry
                </button>
              </div>
              {fallbackLeaderboardUsers.length > 0 && (
                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 space-y-2">
                  <p className="text-xs font-extrabold opacity-80">Public Leaderboard Active Learners ({fallbackLeaderboardUsers.length}):</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {fallbackLeaderboardUsers.map((u) => (
                      <div key={u.id} className="p-2.5 rounded-xl tactile-btn flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CharacterAvatar avatarId={u.avatarId} size={32} fallbackInitial={(u.name || 'A').charAt(0)} />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold truncate">{u.name}</p>
                            <p className="text-[10px] opacity-70 truncate">{u.targetExam}</p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-blue-600 dark:text-sky-400 shrink-0">{(u.xp || 0).toLocaleString()} XP</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {usersStatus === 'error' && (
            <div className="glass-card p-6 text-center space-y-2">
              <p className="text-sm font-extrabold text-rose-500">Could not load users</p>
              <p className="text-xs opacity-75">{usersError}</p>
            </div>
          )}

          {usersStatus === 'loading' && (
            <div className="glass-card p-10 text-center flex flex-col items-center gap-2">
              <Loader2 size={22} className="animate-spin text-blue-500" />
              <p className="text-xs font-bold opacity-75">Loading registered users from Firestore...</p>
            </div>
          )}

          {usersStatus === 'ok' && (
            <>
              {/* 4 Founder KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="navy-card p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider">Total Users</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">{userStats.totalUsers}</p>
                  <p className="text-[10px] text-slate-300">Signed in accounts</p>
                </div>
                <div className="glass-card p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Active Today</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeToday}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last 24 hours</p>
                </div>
                <div className="glass-card p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Active 7d</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeWeek}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Weekly active</p>
                </div>
                <div className="glass-card p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-blue-600 dark:text-sky-400 uppercase tracking-wider">Total Tests</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.totalAttemptsAll}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{userStats.totalSolvedAll.toLocaleString()} Qs solved</p>
                </div>
              </div>

              {/* Legacy Users Info Banner (Only shown if pre-update accounts haven't reopened yet) */}
              {userStats.unsyncedEmailCount > 0 && (
                <div className="glass-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 border border-amber-400/45">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-amber-700 dark:text-amber-300">
                      {userStats.unsyncedEmailCount} account{userStats.unsyncedEmailCount === 1 ? '' : 's'} logged in before today&apos;s update
                    </p>
                    <p className={`text-[11px] mt-0.5 leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Their Google Name &amp; Email will auto-sync the moment they reopen RANKOS. You can see all emails right now in Firebase Authentication.
                    </p>
                  </div>
                  <a
                    href={`https://console.firebase.google.com/project/${APP_CONFIG.FIREBASE_CONFIG.projectId}/authentication/users`}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-btn px-3.5 py-2 rounded-full text-[11px] font-extrabold text-blue-600 dark:text-sky-400 shrink-0"
                  >
                    Open Firebase Auth ↗
                  </a>
                </div>
              )}

              {/* Target Exam Distribution Bar */}
              {userStats.examDistribution.length > 0 && (
                <div className="glass-card p-4 space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Student Target Exams</p>
                  <div className="flex flex-wrap gap-2">
                    {userStats.examDistribution.map(([examName, cnt]) => (
                      <span key={examName} className="pill-ice text-xs font-extrabold px-3 py-1 rounded-full">
                        {examName}: {cnt}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Search, Filter & Sort Controls */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search user by name, email or target exam..."
                      className="tactile-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                    />
                  </div>
                  <select
                    value={userSort}
                    onChange={(e) => setUserSort(e.target.value)}
                    className="tactile-input rounded-full px-4 py-2.5 text-xs font-bold"
                  >
                    <option value="recent">Sort: Last Active</option>
                    <option value="xp">Sort: Highest XP</option>
                    <option value="tests">Sort: Most Tests</option>
                    <option value="joined">Sort: Newest Joined</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all', label: `All (${userStats.totalUsers})` },
                    { id: 'today', label: `Active Today (${userStats.activeToday})` },
                    { id: 'week', label: `Active 7d (${userStats.activeWeek})` },
                    { id: 'mobile', label: 'Mobile' },
                    { id: 'desktop', label: 'Desktop' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setUserFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                        userFilter === f.id ? 'btn-liquid-blue text-white' : 'tactile-btn'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Logged-In Users Directory */}
              <div className="space-y-2.5">
                {userStats.filtered.map((u, idx) => {
                  const tier = getRankTier(u.xp);
                  const isOwnerRow = u.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
                  return (
                    <div key={u.id} className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <CharacterAvatar avatarId={u.avatarId} size={44} fallbackInitial={u.displayName.charAt(0).toUpperCase()} />
                          {u.isActiveToday && (
                            <span
                              title="Active today"
                              className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 absolute -bottom-0.5 -right-0.5"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-extrabold opacity-50">#{idx + 1}</span>
                            <p className="text-sm font-extrabold truncate">{u.displayName}</p>
                            {isOwnerRow && <span className="pill-ice text-[9px] font-extrabold px-2 py-0.5 rounded-full">Owner</span>}
                            <span className="pill-violet text-[10px] font-bold px-2 py-0.5 rounded-full">{u.targetExamName}</span>
                          </div>
                          <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{u.email}</p>
                          <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <span>Last active: <strong>{formatRelativeTime(u.lastSeenMs)}</strong></span>
                            <span>•</span>
                            <span>{u.deviceType}</span>
                            <span>•</span>
                            <span>{u.loginCount} login{u.loginCount === 1 ? '' : 's'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:flex-col sm:items-end justify-between border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-200/60 dark:border-slate-700/60 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="pill-mint text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums">
                            {u.xp.toLocaleString()} XP
                          </span>
                          <span className="pill-butter text-[11px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                            <Flame size={10} /> {u.streak}d
                          </span>
                        </div>
                        <p className={`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          Lvl {tier.level} • {u.attemptsCount} Tests • {u.solvedCount} Qs
                        </p>
                      </div>
                    </div>
                  );
                })}
                {userStats.filtered.length === 0 && (
                  <div className="glass-card p-8 text-center text-xs font-semibold opacity-75">
                    No users match this search or filter.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================
          ADMIN TAB: BROADCAST ANNOUNCEMENT & LIVE DAILY GK MANAGER
          ============================================================ */}
      {adminTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Live Home Broadcast + OneSignal Push Launcher */}
          <div className="lg:col-span-5 space-y-4">
          {/* OneSignal Mobile Push Quick-Launcher */}
          <div className="navy-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-sky-400/20 border border-sky-300/35 flex items-center justify-center text-sky-300 shrink-0">
                  <Bell size={17} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white truncate">Mobile Push (OneSignal)</h3>
                  <p className="text-[10px] text-sky-300 font-semibold truncate">Connected • Auto Exam Tagging ON</p>
                </div>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Send push alerts to phones even when RANKOS is closed. Filter by exam tag: <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">target_exam = aai-je-atc</code> (or <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">ssc-cgl</code>, <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">neet-ug</code>, <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">jee-main</code>).
            </p>
            <a
              href={`https://dashboard.onesignal.com/apps/${APP_CONFIG.ONESIGNAL_APP_ID}/notifications/new`}
              target="_blank"
              rel="noreferrer"
              className="btn-liquid-blue w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              <Bell size={13} />
              <span>Send Push Notification ↗</span>
            </a>
          </div>

          {/* Live Global Announcement Banner */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl pill-ice flex items-center justify-center shrink-0">
                <Megaphone size={17} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold">Live Home Broadcast</h3>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Shows at the top of every student&apos;s Home screen</p>
              </div>
            </div>

            <textarea
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              rows={3}
              placeholder="e.g., New AAI JE (ATC) Physics Chapter-wise Mocks are LIVE! Check Mocks tab."
              className="tactile-input w-full rounded-2xl p-3.5 text-xs font-semibold resize-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'blue', label: 'Blue', cls: 'pill-ice' },
                  { id: 'mint', label: 'Green', cls: 'pill-mint' },
                  { id: 'amber', label: 'Alert', cls: 'pill-butter' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAnnTone(t.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${annTone === t.id ? `${t.cls} ring-2 ring-blue-500` : 'tactile-btn opacity-70'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAnnActive((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold ${annActive ? 'pill-mint' : 'tactile-btn'}`}
              >
                {annActive ? 'Banner: ON' : 'Banner: OFF'}
              </button>
            </div>

            <button
              type="button"
              disabled={cloudBusy === 'save-ann'}
              onClick={handleSaveAnnouncement}
              className="btn-liquid-blue w-full py-2.5 text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {cloudBusy === 'save-ann' && <Loader2 size={14} className="animate-spin" />}
              <span>Save Broadcast Live</span>
            </button>
          </div>
          </div>

          {/* Live Daily GK & Current Affairs Publisher */}
          <div className="lg:col-span-7 glass-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl pill-butter flex items-center justify-center shrink-0">
                  <Newspaper size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">Daily GK &amp; Current Affairs</h3>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Push fresh daily capsules without editing code</p>
                </div>
              </div>
              <span className="pill-ice text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                {(appState.gkCapsules || []).length} Live
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newGkTag}
                onChange={(e) => setNewGkTag(e.target.value)}
                placeholder="Tag (Polity / Science)"
                className="tactile-input rounded-xl px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                value={newGkTitle}
                onChange={(e) => setNewGkTitle(e.target.value)}
                placeholder="Capsule Headline..."
                className="tactile-input sm:col-span-2 rounded-xl px-3 py-2 text-xs font-bold"
              />
            </div>
            <textarea
              value={newGkSummary}
              onChange={(e) => setNewGkSummary(e.target.value)}
              rows={2}
              placeholder="Crisp 1-2 line exam-oriented summary or trick..."
              className="tactile-input w-full rounded-2xl p-3 text-xs resize-none"
            />
            <button
              type="button"
              disabled={cloudBusy === 'save-gk'}
              onClick={handleAddDailyGk}
              className="btn-liquid-blue px-5 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus size={14} />
              <span>Add &amp; Publish GK Capsule</span>
            </button>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
              {(appState.gkCapsules || []).map((g) => (
                <div key={g.id} className={`p-3 rounded-2xl flex items-start justify-between gap-2 ${isDark ? 'bg-slate-900/50' : 'bg-white/75'}`}>
                  <div className="min-w-0">
                    <span className="pill-butter text-[9px] font-extrabold px-2 py-0.5 rounded-full">{g.tag}</span>
                    <p className="text-xs font-extrabold mt-1">{g.title}</p>
                    <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{g.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDailyGk(g.id)}
                    className="w-7 h-7 rounded-full tactile-btn flex items-center justify-center text-rose-500 shrink-0"
                    title="Remove capsule"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'upload-tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 glass-card p-5 space-y-4">
            {/* 1-JSON 5-Set Chapter Bundle Helper (AAI JE ATC 83-Chapter Registry) */}
            {(() => {
              const atcReg = EXAM_CHAPTER_REGISTRY['aai-je-atc'];
              const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
              const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
              return (
                <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">1-JSON 5-Set Chapter Generator (100 Qs)</span>
                    <button
                      type="button"
                      onClick={() => copyTextSafe(chObj.slug).then(() => showToast(`Copied slug: ${chObj.slug}`, 'success'))}
                      className="text-[10px] font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full"
                    >
                      slug: {chObj.slug}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={subjObj.name}
                      onChange={(e) => {
                        const nextS = atcReg.subjects.find((s) => s.name === e.target.value) || atcReg.subjects[0];
                        setHelperSubj(nextS.name);
                        setHelperChSlug(nextS.chapters[0].slug);
                      }}
                      className="tactile-input rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {atcReg.subjects.map((s) => (
                        <option key={s.name} value={s.name}>{s.name} ({s.chapters.length} Chs)</option>
                      ))}
                    </select>
                    <select
                      value={chObj.slug}
                      onChange={(e) => setHelperChSlug(e.target.value)}
                      className="tactile-input rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {subjObj.chapters.map((c, idx) => (
                        <option key={c.slug} value={c.slug}>
                          {String(idx + 1).padStart(2, '0')}. [{c.priority}] {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyTextSafe(buildChapter5SetPrompt('aai-je-atc', subjObj.name, chObj)).then(() => showToast(`5-Set AI Prompt copied for ${chObj.name}!`, 'success'))}
                      className="btn-liquid-blue px-3.5 py-1.5 text-[11px] flex items-center gap-1.5"
                    >
                      <Sparkles size={13} />
                      <span>Copy 5-Set AI Prompt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_CHAPTER_5SET_BUNDLE, null, 2));
                      }}
                      className="tactile-btn px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <FileJson size={13} className="text-blue-600" />
                      <span>Load 5-Set Sample</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_TEST_JSON, null, 2));
                      }}
                      className="tactile-btn px-3 py-1.5 rounded-full text-[11px] font-bold"
                    >
                      Single Sample
                    </button>
                  </div>
                </div>
              );
            })()}

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleTestFileUpload(e.dataTransfer.files?.[0]); }}
              className="block tactile-input rounded-2xl p-4 text-center cursor-pointer border-2 border-dashed border-blue-400/50 hover:border-blue-500 transition-colors"
            >
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  handleTestFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-col items-center justify-center gap-1 text-xs font-bold text-blue-600 dark:text-sky-400">
                <div className="flex items-center gap-2">
                  <Upload size={15} />
                  <span>Drop single test or multi-test bundle (.json) here or click to browse</span>
                </div>
                <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Supports both single test objects and 1-click multi-set arrays (e.g., 22-set Subject-wise PYQ bundles)
                </span>
              </div>
            </label>

            {loadedTestFile ? (
              <div className="tactile-input rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl pill-ice flex items-center justify-center shrink-0">
                    <FileJson size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold truncate">{loadedTestFile.name}</p>
                    <p className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {loadedTestFile.sizeKb.toLocaleString()} KB loaded in fast memory mode (lag-free)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cloudBusy === 'publish-test'}
                  onClick={() => setLoadedTestFile(null)}
                  className="tactile-btn px-3 py-1.5 rounded-full text-xs font-bold text-rose-500 shrink-0 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            ) : (
              <textarea
                value={testJsonText}
                onChange={(e) => setTestJsonText(e.target.value)}
                rows={12}
                spellCheck={false}
                placeholder='Paste RANKOS Test / PYQ JSON object or array of tests [ { ... }, { ... } ]'
                className="tactile-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed resize-y"
              />
            )}

            {effectiveTestRaw.trim() && (
              <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2 ${testValidation.valid ? 'pill-mint' : 'pill-coral'}`}>
                {testValidation.valid ? <CheckCircle2 size={16} className="shrink-0" /> : <XCircle size={16} className="shrink-0" />}
                <span>
                  {testValidation.valid && bulkSummary
                    ? (testValidation.bundleMeta?.isChapterBundle
                        ? `Valid 5-Set Chapter Bundle — "${testValidation.bundleMeta.chapter}" (${testValidation.bundleMeta.subject}) • ${bulkSummary.list.length} Sets • ${bulkSummary.totalQuestions.toLocaleString()} Qs Ready`
                        : bulkSummary.isArray
                          ? `Valid Bulk Bundle — ${bulkSummary.list.length} Tests • ${bulkSummary.totalQuestions.toLocaleString()} Total Questions Ready`
                          : `Valid — ${bulkSummary.totalQuestions} Question${bulkSummary.totalQuestions > 1 ? 's' : ''} Ready`)
                    : testValidation.error}
                </span>
              </div>
            )}

            {uploadProgress && (
              <div className="glass-card p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="truncate pr-2">Uploading {uploadProgress.current} / {uploadProgress.total}: {uploadProgress.title}</span>
                  <span className="tabular-nums text-blue-600 dark:text-sky-400 shrink-0">
                    {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full tactile-input overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!testValidation.valid || cloudBusy === 'publish-test'}
              onClick={publishTest}
              className="btn-liquid-blue w-full py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {cloudBusy === 'publish-test' && <Loader2 size={15} className="animate-spin" />}
              <span>
                {cloudBusy === 'publish-test' && uploadProgress
                  ? `Uploading ${uploadProgress.current} / ${uploadProgress.total}...`
                  : bulkSummary?.isArray
                    ? `Publish All ${bulkSummary.list.length} Tests Live`
                    : 'Publish Live'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-5 glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Live Student Preview</h3>
              <button type="button" onClick={() => setPreviewLang((l) => (l === 'en' ? 'hi' : 'en'))} className="tactile-btn px-3 py-1 rounded-full text-xs font-extrabold">{previewLang === 'en' ? 'EN' : 'HI'}</button>
            </div>
            {testValidation.valid && bulkSummary ? (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {bulkSummary.isArray && (
                  <div className="p-3.5 rounded-2xl pill-violet space-y-2">
                    <p className="text-xs font-extrabold">
                      {bulkSummary.list.length} Tests Detected • {bulkSummary.totalQuestions.toLocaleString()} Total Questions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {bulkSummary.subjectEntries.map(([subj, cnt]) => (
                        <span key={subj} className="bg-white/70 dark:bg-slate-900/50 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                          {subj} ({cnt})
                        </span>
                      ))}
                    </div>
                    <select
                      value={previewTestIdx}
                      onChange={(e) => setPreviewTestIdx(Number(e.target.value))}
                      className="tactile-input w-full rounded-xl px-3 py-1.5 text-[11px] font-bold"
                    >
                      {bulkSummary.list.map((item, idx) => (
                        <option key={item.id} value={idx}>
                          Preview #{idx + 1}: {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {(() => {
                  const previewTest = bulkSummary.list[previewTestIdx] || bulkSummary.list[0];
                  const previewQs = previewTest.questions.slice(0, 5);
                  const hiddenCount = previewTest.questions.length - previewQs.length;
                  return (
                    <>
                      <div className="p-3 rounded-2xl pill-ice">
                        <p className="text-xs font-extrabold">{previewTest.title}</p>
                        <p className="text-[11px] font-semibold opacity-80">
                          {previewTest.exam_id} • {previewTest.category}{previewTest.pyq_type === 'subject_wise' ? ' (Subject-wise)' : ''} • {previewTest.duration_minutes} mins
                        </p>
                      </div>
                      {previewQs.map((q, idx) => (
                        <div key={q.id} className={`p-3.5 rounded-2xl border space-y-2 ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-white/75 border-white'}`}>
                          <p className="text-xs font-bold">Q{idx + 1}. <RichMathText text={q.question[previewLang]} /></p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {q.options[previewLang].map((o, oi) => (
                              <div key={oi} className={`text-[11px] px-2.5 py-1.5 rounded-xl font-semibold ${oi === q.correct_index ? 'pill-mint' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                {String.fromCharCode(65 + oi)}. <RichMathText text={o} />
                              </div>
                            ))}
                          </div>
                          <div className="pill-mint rounded-xl p-2 text-[11px] font-semibold"><strong>{previewLang === 'hi' ? 'ट्रिक:' : 'Trick:'}</strong> <RichMathText text={getBilingualText(q.solution.short_trick, previewLang)} /></div>
                          <div className="pill-coral rounded-xl p-2 text-[11px] font-semibold"><strong>{previewLang === 'hi' ? 'जाल (Trap):' : 'Trap:'}</strong> <RichMathText text={getBilingualText(q.solution.exam_trap, previewLang)} /></div>
                        </div>
                      ))}
                      {hiddenCount > 0 && (
                        <div className="text-center py-2 text-[11px] font-bold opacity-70">
                          + {hiddenCount} more validated questions in this test
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center opacity-60 text-xs font-semibold px-4">
                <Eye size={26} className="mb-2" />
                <p>Drop a single test or a 22-set Subject-wise PYQ bundle to preview how students will see it.</p>
              </div>
            )}
          </div>
        </div>
      )}
      {adminTab === 'upload-notes' && (() => {
        const atcReg = EXAM_CHAPTER_REGISTRY['aai-je-atc'];
        const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
        const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
        const noteList = noteValidation.valid && noteValidation.data
          ? (Array.isArray(noteValidation.data) ? noteValidation.data : [noteValidation.data])
          : [];
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 glass-card p-5 space-y-4">
              <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider">AAI ATC Chapter Notes Helper (Single or Bulk Array)</span>
                  <span className="text-[10px] font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full">{chObj.slug}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={subjObj.name}
                    onChange={(e) => {
                      const nextS = atcReg.subjects.find((s) => s.name === e.target.value) || atcReg.subjects[0];
                      setHelperSubj(nextS.name);
                      setHelperChSlug(nextS.chapters[0].slug);
                    }}
                    className="tactile-input rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    {atcReg.subjects.map((s) => (
                      <option key={s.name} value={s.name}>{s.name} ({s.chapters.length} Chs)</option>
                    ))}
                  </select>
                  <select
                    value={chObj.slug}
                    onChange={(e) => setHelperChSlug(e.target.value)}
                    className="tactile-input rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    {subjObj.chapters.map((c, idx) => (
                      <option key={c.slug} value={c.slug}>
                        {String(idx + 1).padStart(2, '0')}. [{c.priority}] {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyTextSafe(buildChapterNotePrompt('aai-je-atc', subjObj.name, chObj)).then(() => showToast(`Chapter Note AI Prompt copied for ${chObj.name}!`, 'success'))}
                    className="btn-liquid-blue px-3.5 py-1.5 text-[11px] flex items-center gap-1.5"
                  >
                    <Sparkles size={13} /><span>Copy Chapter Note Prompt</span>
                  </button>
                  <button type="button" onClick={() => setNoteJsonText(JSON.stringify(SAMPLE_NOTE_JSON, null, 2))} className="tactile-btn px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5">
                    <FileJson size={13} className="text-blue-600" /><span>Load Sample</span>
                  </button>
                </div>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFileUpload(e.dataTransfer.files?.[0], setNoteJsonText); }}
                className="block tactile-input rounded-2xl p-4 text-center cursor-pointer border-2 border-dashed border-blue-400/50"
              >
                <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { handleFileUpload(e.target.files?.[0], setNoteJsonText); e.target.value = ''; }} />
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-blue-600 dark:text-sky-400"><Upload size={15} /><span>Drop single or multi-chapter short notes (.json) here</span></div>
              </label>
              <textarea
                value={noteJsonText}
                onChange={(e) => setNoteJsonText(e.target.value)}
                rows={12}
                spellCheck={false}
                placeholder='Paste single Note JSON { ... } or bulk array [ { ... }, { ... } ]'
                className="tactile-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed resize-y"
              />
              {noteJsonText.trim() && (
                <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2 ${noteValidation.valid ? 'pill-mint' : 'pill-coral'}`}>
                  {noteValidation.valid ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  <span>
                    {noteValidation.valid
                      ? (noteList.length > 1
                          ? `Valid Bulk Notes — ${noteList.length} Chapters Ready`
                          : `Valid — ${noteList[0].sections.length} Section${noteList[0].sections.length > 1 ? 's' : ''} Ready`)
                      : noteValidation.error}
                  </span>
                </div>
              )}
              <button type="button" disabled={!noteValidation.valid || cloudBusy === 'publish-note'} onClick={publishNote} className="btn-liquid-blue w-full py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-45">
                {cloudBusy === 'publish-note' && <Loader2 size={15} className="animate-spin" />}
                <span>
                  {cloudBusy === 'publish-note'
                    ? 'Publishing to Cloud...'
                    : noteList.length > 1
                      ? `Publish All ${noteList.length} Notes Live`
                      : 'Publish Live'}
                </span>
              </button>
            </div>

            <div className="lg:col-span-5 glass-card p-5 space-y-3">
              <h3 className="text-sm font-extrabold">Live Notes Preview</h3>
              {noteList.length > 0 ? (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {noteList.length > 1 && (
                    <div className="pill-violet rounded-2xl p-3 text-xs font-extrabold">
                      {noteList.length} Chapter Notes detected (showing first preview below)
                    </div>
                  )}
                  <div className="pill-ice rounded-2xl p-3">
                    <p className="text-xs font-extrabold">{noteList[0].chapter}</p>
                    <p className="text-[11px] font-semibold opacity-80">{noteList[0].exam_id} • {noteList[0].subject} • {noteList[0].estimated_read_mins} min read</p>
                  </div>
                  {noteList[0].sections.map((s, idx) => (
                    <div key={idx} className="space-y-2 p-3 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-white/60 dark:border-slate-700">
                      <p className="text-xs font-extrabold">{s.heading}</p>
                      <p className="text-[11px]"><RichMathText text={s.core_concept} /></p>
                      <div className="pill-mint rounded-xl p-2 text-[11px] font-semibold"><RichMathText text={s.short_trick} /></div>
                      <div className="pill-coral rounded-xl p-2 text-[11px] font-semibold"><RichMathText text={s.exam_trap} /></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center opacity-60 text-xs font-semibold px-4">
                  <FileText size={26} className="mb-2" />
                  <p>Paste single or bulk Short Notes JSON to preview cards before publishing.</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {adminTab === 'manage' && (
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={manageQuery} onChange={(e) => setManageQuery(e.target.value)} placeholder="Search live tests, PYQs, or short notes..." className="tactile-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm" />
          </div>
          <div className="space-y-3">
            {appState.tests.filter((t) => !manageQuery.trim() || t.title.toLowerCase().includes(manageQuery.toLowerCase()) || t.exam_id.includes(manageQuery.toLowerCase())).map((t) => (
              <div key={t.id} className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">{t.exam_id}</span>
                    <span className="pill-butter text-[10px] font-bold px-2 py-0.5 rounded-full">{t.category}</span>
                    <span className="text-xs font-semibold opacity-70">{getTestQuestionCount(t)} Qs</span>
                  </div>
                  <h4 className="text-sm font-extrabold">{t.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      let ready = t;
                      if (!Array.isArray(t.questions) || t.questions.length === 0) {
                        showToast('Loading questions for editor...', 'info');
                        const qs = await dbService.fetchTestQuestions(t.id);
                        if (!qs || qs.length === 0) {
                          showToast('Could not load questions from Firestore', 'error');
                          return;
                        }
                        ready = { ...t, questions: qs, questionCount: qs.length };
                        setAppState((prev) => ({ ...prev, tests: prev.tests.map((x) => (x.id === t.id ? ready : x)) }));
                      }
                      setEditingItem({ type: 'test', data: JSON.parse(JSON.stringify(ready)), qIndex: 0 });
                    }}
                    className="tactile-btn px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 size={13} /><span>Quick Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      let ready = t;
                      if (!Array.isArray(t.questions) || t.questions.length === 0) {
                        showToast('Fetching full questions for export...', 'info');
                        const qs = await dbService.fetchTestQuestions(t.id);
                        if (qs && qs.length > 0) ready = { ...t, questions: qs, questionCount: qs.length };
                      }
                      downloadJsonFile(`${ready.id}.json`, ready);
                    }}
                    className="tactile-btn w-8 h-8 rounded-full flex items-center justify-center"
                    title="Export JSON"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({
                      title: 'Delete Test?',
                      message: `Delete "${t.title}" permanently?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        setCloudBusy(`del-${t.id}`);
                        try {
                          if (cloudStatus === 'live') await dbService.deleteTest(t.id);
                          setAppState((prev) => ({ ...prev, tests: prev.tests.filter((x) => x.id !== t.id) }));
                          setConfirmDialog(null);
                          showToast('Test deleted from Cloud', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="tactile-btn w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {appState.notes.filter((n) => !manageQuery.trim() || n.chapter.toLowerCase().includes(manageQuery.toLowerCase()) || n.exam_id.includes(manageQuery.toLowerCase())).map((n) => (
              <div key={n.id} className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">{n.exam_id}</span>
                    <span className="pill-mint text-[10px] font-bold px-2 py-0.5 rounded-full">Short Note</span>
                    <span className="text-xs font-semibold opacity-70">{n.sections.length} sections</span>
                  </div>
                  <h4 className="text-sm font-extrabold">{n.chapter}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditingItem({ type: 'note', data: JSON.parse(JSON.stringify(n)), qIndex: 0 })} className="tactile-btn px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Edit3 size={13} /><span>Quick Edit</span></button>
                  <button type="button" onClick={() => downloadJsonFile(`${n.id}.json`, n)} className="tactile-btn w-8 h-8 rounded-full flex items-center justify-center" title="Export JSON"><Download size={13} /></button>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({
                      title: 'Delete Short Note?',
                      message: `Delete "${n.chapter}" permanently?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        setCloudBusy(`del-${n.id}`);
                        try {
                          if (cloudStatus === 'live') await dbService.deleteNote(n.id);
                          setAppState((prev) => ({ ...prev, notes: prev.notes.filter((x) => x.id !== n.id) }));
                          setConfirmDialog(null);
                          showToast('Short Note deleted from Cloud', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="tactile-btn w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {adminTab === 'exams' && (
        <div className="space-y-5">
          <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold">Cloud Starter Seed Sync</h3>
                <span className="pill-mint text-[10px] font-extrabold px-2 py-0.5 rounded-full">6 Live Exams</span>
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Push SSC CGL, SBI PO, RRB NTPC, AAI JE ATC, NEET UG &amp; JEE Main starter PYQs, Short Notes, and 28-exam statuses into Firestore in one tap.
              </p>
            </div>
            <button
              type="button"
              disabled={cloudBusy === 'seed-cloud' || cloudStatus !== 'live'}
              onClick={handleUploadStarterSeedToCloud}
              className="btn-liquid-blue px-4 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {cloudBusy === 'seed-cloud' ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
              <span>{cloudBusy === 'seed-cloud' ? 'Uploading Seed Packs...' : 'Upload Starter Seed Data to Cloud'}</span>
            </button>
          </div>

          <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">Full Platform Backup</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Export or restore all {appState.exams.length} exams, tests, PYQs, short notes, and student votes.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  downloadJsonFile(`rankos-backup-${new Date().toISOString().slice(0, 10)}.json`, {
                    app: APP_NAME,
                    exportedAt: new Date().toISOString(),
                    exams: appState.exams,
                    tests: appState.tests,
                    notes: appState.notes,
                    userVotes: appState.userVotes
                  });
                  showToast('Full backup downloaded!', 'success');
                }}
                className="btn-liquid-blue px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <Download size={14} /><span>Export Full Backup (.json)</span>
              </button>
              <label className="tactile-btn px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Upload size={14} /><span>Import Backup (.json)</span>
                <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => handleImportBackup(e.target.files?.[0])} />
              </label>
            </div>
          </div>

          <div className="navy-card p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-sky-300 uppercase tracking-wider">Most Requested Exams (Coming Soon)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[...appState.exams].filter((e) => e.status === 'COMING_SOON').sort((a, b) => b.votes - a.votes).slice(0, 6).map((ex, i) => (
                <div key={ex.id} className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-white">#{i + 1} {ex.name}</p>
                    <p className="text-[11px] text-slate-400">{ex.category}</p>
                  </div>
                  <span className="text-sm font-extrabold text-sky-300 tabular-nums">{ex.votes}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <h3 className="text-base font-extrabold">{appState.exams.length}-Exam Rollout Control</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {appState.exams.map((ex) => (
                <div key={ex.id} className={`p-3.5 rounded-2xl flex items-center justify-between gap-2 border ${isDark ? 'bg-slate-900/40 border-slate-700/60' : 'bg-white/70 border-white'}`}>
                  <div>
                    <p className="text-sm font-extrabold">{ex.name}</p>
                    <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{ex.category} • {ex.votes} votes</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {['LIVE', 'BETA', 'COMING_SOON'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          setCloudBusy(`exam-${ex.id}`);
                          try {
                            if (cloudStatus === 'live') await dbService.saveExamStatus(ex.id, st);
                            setAppState((prev) => ({ ...prev, exams: prev.exams.map((x) => (x.id === ex.id ? { ...x, status: st } : x)) }));
                            showToast(`${ex.name} set to ${st}`, 'success');
                          } catch (err) {
                            showToast(`Status sync failed: ${err?.message || 'Error'}`, 'error');
                          } finally {
                            setCloudBusy(null);
                          }
                        }}
                        className={`px-2 py-1 rounded-full text-[10px] font-extrabold transition-all ${
                          ex.status === st ? (st === 'LIVE' ? 'pill-mint' : st === 'BETA' ? 'pill-butter' : 'bg-slate-700 text-white') : 'opacity-45 hover:opacity-80'
                        }`}
                      >
                        {st === 'COMING_SOON' ? 'SOON' : st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <QuickEditModal
          editingItem={editingItem}
          setEditingItem={setEditingItem}
          saving={cloudBusy === 'quick-edit'}
          onSave={async () => {
            setCloudBusy('quick-edit');
            try {
              if (editingItem.type === 'test') {
                if (cloudStatus === 'live') await dbService.saveTest(editingItem.data);
                setAppState((prev) => ({ ...prev, tests: prev.tests.map((t) => (t.id === editingItem.data.id ? editingItem.data : t)) }));
              } else {
                if (cloudStatus === 'live') await dbService.saveNote(editingItem.data);
                setAppState((prev) => ({ ...prev, notes: prev.notes.map((n) => (n.id === editingItem.data.id ? editingItem.data : n)) }));
              }
              setEditingItem(null);
              showToast(cloudStatus === 'live' ? 'Changes saved to Firestore!' : 'Changes saved locally!', 'success');
            } catch (err) {
              showToast(`Save failed: ${err?.message || 'Error'}`, 'error');
            } finally {
              setCloudBusy(null);
            }
          }}
        />
      )}
    </div>
  );
}

// ================================================================
// QUICK EDIT MODAL (INLINE QUESTION OR NOTE EDITOR)
// ================================================================
function QuickEditModal({ editingItem, setEditingItem, onSave, saving = false }) {
  const { type, data, qIndex } = editingItem;

  if (type === 'test') {
    const q = data.questions[qIndex];
    const updateQ = (fn) => {
      const clone = JSON.parse(JSON.stringify(data));
      fn(clone.questions[qIndex]);
      setEditingItem({ ...editingItem, data: clone });
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4">
        <div className="glass-card w-full max-w-2xl max-h-[88vh] flex flex-col p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-extrabold">Quick Edit — {data.title}</h3>
              <p className="text-xs opacity-70">Edit any question inline without re-uploading JSON</p>
            </div>
            <button type="button" onClick={() => setEditingItem(null)} className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center"><X size={15} /></button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
            {data.questions.map((item, idx) => (
              <button key={item.id} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'btn-liquid-blue text-white' : 'tactile-btn'}`}>Q{idx + 1}</button>
            ))}
          </div>
          <div className="overflow-y-auto space-y-3 pr-1 flex-1">
            <div>
              <label className="text-[11px] font-bold uppercase opacity-75">Question (English)</label>
              <textarea value={q.question.en} onChange={(e) => updateQ((x) => { x.question.en = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase opacity-75">Question (Hindi)</label>
              <textarea value={q.question.hi} onChange={(e) => updateQ((x) => { x.question.hi = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.en.map((opt, oi) => (
                <div key={oi}>
                  <label className="text-[11px] font-bold opacity-75">Option {String.fromCharCode(65 + oi)} (EN)</label>
                  <input type="text" value={opt} onChange={(e) => updateQ((x) => { x.options.en[oi] = e.target.value; })} className="tactile-input w-full rounded-xl px-3 py-2 text-xs mt-1" />
                </div>
              ))}
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase opacity-75">Correct Option</label>
              <select value={q.correct_index} onChange={(e) => updateQ((x) => { x.correct_index = Number(e.target.value); })} className="tactile-input rounded-full px-3.5 py-2 text-xs font-bold ml-3">
                {[0, 1, 2, 3].map((i) => <option key={i} value={i}>Option {String.fromCharCode(65 + i)}</option>)}
              </select>
            </div>
            {(['short_trick', 'detailed', 'exam_trap']).map((solKey) => {
              const labelMap = { short_trick: '10-Second Short Trick', detailed: 'Detailed Solution', exam_trap: 'Common Exam Trap' };
              const val = q.solution[solKey];
              if (val && typeof val === 'object') {
                return (
                  <div key={solKey} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]} (EN)</label>
                      <textarea value={val.en || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].en = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]} (HI)</label>
                      <textarea value={val.hi || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].hi = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                  </div>
                );
              }
              return (
                <div key={solKey}>
                  <label className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]}</label>
                  <textarea value={val || ''} onChange={(e) => updateQ((x) => { x.solution[solKey] = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
                </div>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-4 mt-2 border-t border-slate-200/60 dark:border-slate-700/60">
            <button type="button" onClick={() => setEditingItem(null)} className="tactile-btn px-4 py-2 rounded-full text-xs font-bold">Cancel</button>
            <button type="button" disabled={saving} onClick={onSave} className="btn-liquid-blue px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50">{saving && <Loader2 size={13} className="animate-spin" />}<span>{saving ? "Saving..." : "Save Changes"}</span></button>
          </div>
        </div>
      </div>
    );
  }

  const sec = data.sections[qIndex] || data.sections[0];
  const updateSec = (fn) => {
    const clone = JSON.parse(JSON.stringify(data));
    fn(clone.sections[qIndex]);
    setEditingItem({ ...editingItem, data: clone });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-card w-full max-w-2xl max-h-[88vh] flex flex-col p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-extrabold">Quick Edit — {data.chapter}</h3>
          <button type="button" onClick={() => setEditingItem(null)} className="w-8 h-8 rounded-full tactile-btn flex items-center justify-center"><X size={15} /></button>
        </div>
        <div className="flex items-center gap-1.5 pb-2 mb-3 overflow-x-auto">
          {data.sections.map((_, idx) => (
            <button key={idx} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'btn-liquid-blue text-white' : 'tactile-btn'}`}>Section {idx + 1}</button>
          ))}
        </div>
        <div className="overflow-y-auto space-y-3 pr-1 flex-1">
          <div>
            <label className="text-[11px] font-bold uppercase opacity-75">Heading</label>
            <input type="text" value={sec.heading} onChange={(e) => updateSec((x) => { x.heading = e.target.value; })} className="tactile-input w-full rounded-xl px-3 py-2 text-xs mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase opacity-75">Core Concept</label>
            <textarea value={sec.core_concept} onChange={(e) => updateSec((x) => { x.core_concept = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase opacity-75">10-Second Short Trick</label>
            <textarea value={sec.short_trick} onChange={(e) => updateSec((x) => { x.short_trick = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase opacity-75">Common Exam Trap</label>
            <textarea value={sec.exam_trap} onChange={(e) => updateSec((x) => { x.exam_trap = e.target.value; })} rows={2} className="tactile-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-4 mt-2 border-t border-slate-200/60 dark:border-slate-700/60">
          <button type="button" onClick={() => setEditingItem(null)} className="tactile-btn px-4 py-2 rounded-full text-xs font-bold">Cancel</button>
          <button type="button" disabled={saving} onClick={onSave} className="btn-liquid-blue px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50">{saving && <Loader2 size={13} className="animate-spin" />}<span>{saving ? "Saving..." : "Save Changes"}</span></button>
        </div>
      </div>
    </div>
  );
}
