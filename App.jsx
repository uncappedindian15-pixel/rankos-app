import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig, useReducedMotion, useMotionValue, useTransform } from 'framer-motion';
import { UltraLeftOsRail, UltraTopBar, UltraMobileDock, UltraQuickLaunchSheet } from './src/ultra/NavigationShell';
import { UltraOnboardingScreen } from './src/ultra/AuthAndOnboarding';
import { GuestAuthSheet } from './src/ultra/GuestAuthSheet';
import { InstallBottomSheet } from './src/ultra/InstallBottomSheet';
import { BrowserEnvBanner } from './src/ultra/BrowserEnvBanner';
import { getBrowserEnv } from './src/utils/browserEnv';
import { UltraHomeDashboard } from './src/ultra/HomeDashboard';
import { UltraExamsDirectory } from './src/ultra/ExamsExperience';
import { UltraFocusTimerScreen, UltraSpeedBlitzScreen, UltraLeaderboardScreen } from './src/ultra/ArcadeAndFocus';
import { UltraProfileScreen } from './src/ultra/ProfileAndRevise';
import { UltraBootSplash } from './src/ultra/BootSplash';
import { UltraCommandPalette } from './src/ultra/CommandPalette';
import { DynamicIslandToast, UltraAvatarShowcaseModal, UltraTargetExamModal, UltraConfirmModal } from './src/ultra/CollectorOverlays';
import { AnimatedProgressRing, ScrollToTopPill, SculptedEmptyState } from './src/ultra/motion';
import { playTick, playChime, playSuccess, playSoftTap } from './src/ultra/sound';
import {
  APP_CONFIG,
  APP_NAME,
  OWNER_EMAIL,
  STORAGE_KEY,
  ACTIVE_TEST_KEY,
  IS_LOCAL_DEV,
  IS_PREVIEW_HOST,
  authService,
  dbService
} from './src/services/firebase';
import { offlineCache } from './src/services/offlineCache';
import { ApiClientError, startServerTest, submitServerTest } from './src/services/apiClient';
import { PassModal } from './src/features/billing/PassModal.jsx';
import { RichMathText, getBilingualText, isValidBilingualSolutionField } from './src/shared/content.jsx';
import { computeUserLevelStats, RANKOS_LEVEL_TIERS, formatCount } from './src/shared/testUtils';
import { ReviseSuperHub } from './src/features/revise/ReviseSuperHub.jsx';
import { TestEngineScreen } from './src/features/cbt-engine/TestEngine.jsx';
import { ScorecardScreen } from './src/features/scorecard/Scorecard.jsx';
import { buildRankosRoute, currentRankosUrl, parseRankosRoute } from './src/services/router';
import { AppStateProvider } from './src/app/AppStateContext.jsx';

const LazyOwnerAdminStudio = React.lazy(() => import('./src/features/admin/OwnerAdminStudio.jsx'));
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
  LogIn,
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

const UI_I18N = {
  en: {
    home: 'Home', exams: 'Exams', practice: 'Practice', revise: 'Revise', insights: 'Stats', stats: 'Stats',
    accuracy: 'Accuracy', solved: 'Questions Solved', bestScore: 'Score %',
    scoreTrend: 'Score Trend (%)', quickLaunch: 'Quick Launch', dailySprint: 'Daily Sprint',
    dailyGk: 'Daily GK & Current Affairs', blitz: '60s Blitz', rankers: 'Rankers', focus: 'Focus',
    seeAll: 'See all', start: 'Start', admin: 'Admin', student: 'Student'
  },
  hi: {
    home: 'होम', exams: 'परीक्षाएँ', practice: 'अभ्यास', revise: 'रिवीजन', insights: 'स्टैट्स', stats: 'स्टैट्स',
    accuracy: 'सटीकता', solved: 'हल किए प्रश्न', bestScore: 'स्कोर %',
    scoreTrend: 'स्कोर ट्रेंड (%)', quickLaunch: 'त्वरित अभ्यास', dailySprint: 'दैनिक लक्ष्य',
    dailyGk: 'दैनिक जीके व करंट अफेयर्स', blitz: '60s ब्लिट्ज़', rankers: 'रैंकर्स', focus: 'फोकस',
    seeAll: 'सभी देखें', start: 'शुरू करें', admin: 'एडमिन', student: 'छात्र'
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
  clean = clean
    .replace(/\s*\((?:Full\s+)?(?:\d+|[A-Za-z]+)\s*Qs\)\s*$/i, '')
    .replace(/\s*\((?:Full\s+)?(?:\d+|[A-Za-z]+)\s*Questions?\)\s*$/i, '')
    .trim();
  return clean || String(title || '').trim();
}

function getTestAttemptSummary(testId, attempts = []) {
  const list = attempts.filter((a) => a.testId === testId);
  if (list.length === 0) return { attempted: false, count: 0, bestAttempt: null, latestAttempt: null, bestPct: null };
  const latestAttempt = list[0];
  const scoreValue = (attempt) => {
    const score = Number(attempt?.score);
    return Number.isFinite(score) ? score : Number.NEGATIVE_INFINITY;
  };
  const bestAttempt = list.reduce((best, cur) => (scoreValue(cur) > scoreValue(best) ? cur : best), list[0]);
  const score = Number(bestAttempt?.score);
  const maxScore = Number(bestAttempt?.maxScore);
  const bestPct = Number.isFinite(score) && Number.isFinite(maxScore) && maxScore > 0
    ? Math.max(0, Math.round((score / maxScore) * 100))
    : null;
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
    function signedIn() { return request.auth != null; }
    function isAdmin() { return signedIn() && request.auth.token.admin == true; }
    match /users/{uid} {
      allow read: if isAdmin() || (signedIn() && request.auth.uid == uid);
      allow create: if isAdmin() || (signedIn() && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['displayName', 'avatar', 'accentSkin', 'targetExam', 'examDate', 'liteMode']));
      allow update: if isAdmin() || (signedIn() && request.auth.uid == uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['displayName', 'avatar', 'accentSkin', 'targetExam', 'examDate', 'liteMode']));
    }
    match /leaderboard/{uid} { allow read: if true; allow write: if isAdmin(); }
    match /attempts/{attemptId} { allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid); allow write: if isAdmin(); }
    match /mistake_vault/{mistakeId} { allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid); allow write: if isAdmin(); }
    match /question_reports/{reportId} { allow create: if signedIn() && request.resource.data.uid == request.auth.uid; allow read, update, delete: if isAdmin(); }
    match /exam_votes/{voteId} { allow read: if true; allow create: if signedIn() && request.resource.data.uid == request.auth.uid; }
    match /app_settings/{settingId} { allow read: if true; allow write: if isAdmin(); }
    match /test_private/{testId} { allow read, write: if isAdmin(); }
    match /{collection}/{docId} { allow read: if collection in ['tests', 'test_meta', 'test_questions', 'notes', 'exam_config']; allow write: if isAdmin(); }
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
// 10 SCULPTED 3D COLLECTOR CHARACTER AVATARS & 8 ACHIEVEMENT BADGES
// ================================================================
const CHARACTER_AVATARS = [
  { id: 'chai_panda', name: 'Chai Ninja', title: 'Midnight Grinder', accent: '#E6BE73', bg: ['#0B1221', '#1E293B'] },
  { id: 'sky_fox', name: 'Captain Sky', title: 'ATC Radar Ace', accent: '#2557F5', bg: ['#060E1F', '#102A63'] },
  { id: 'cyber_ronin', name: 'Ronin-X', title: 'Sapphire Tactician', accent: '#3B7BFF', bg: ['#070910', '#161F38'] },
  { id: 'cosmo_cat', name: 'Cosmo Neko', title: 'Orbit Explorer', accent: '#60A5FA', bg: ['#0A1024', '#1E2B58'] },
  { id: 'scholar_owl', name: 'Night Owl', title: '2 AM Topper', accent: '#E6BE73', bg: ['#0A0D18', '#1A223B'] },
  { id: 'volt_mech', name: 'Volt-09', title: 'Speed Engine', accent: '#38BDF8', bg: ['#090D18', '#17284D'] },
  { id: 'blaze_falcon', name: 'Solar Falcon', title: 'Apex Striker', accent: '#E6BE73', bg: ['#090A10', '#241D12'] },
  { id: 'zen_shiba', name: 'Zen Master', title: 'Calm Accuracy', accent: '#10B981', bg: ['#061A16', '#0A352C'] },
  { id: 'alpha_wolf', name: 'Thunder Wolf', title: 'Pack Leader', accent: '#3B82F6', bg: ['#070C19', '#142959'] },
  { id: 'royal_knight', name: 'Grandmaster', title: 'AIR Strategist', accent: '#E6BE73', bg: ['#070A12', '#1B2236'] }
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
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CHARACTER_AVATARS.find((a) => a.id === avatarId);

  if (!meta || imgFailed) {
    return (
      <div
        className={`rounded-full flex items-center justify-center font-extrabold text-white shrink-0 border border-white/20 ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(12, Math.round(size * 0.4)),
          background: meta
            ? `linear-gradient(145deg, ${meta.bg[0]}, ${meta.bg[1]})`
            : 'linear-gradient(145deg, #2557F5, #0B1221)'
        }}
      >
        {fallbackInitial}
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 shadow-lg ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: meta.bg[0],
        border: `1.5px solid ${meta.accent}66`,
        boxShadow: `0 6px 18px -6px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(255,255,255,0.14)`
      }}
    >
      <img
        src={`/avatars/${meta.id}.jpg`}
        alt={meta.name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-center select-none pointer-events-none"
      />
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

function getRankTier(xp = 0, attempts = [], streak = 0) {
  const stats = computeUserLevelStats(xp, attempts, streak);
  return {
    level: stats.level,
    name: stats.levelName,
    min: stats.levelFloorXp,
    next: stats.levelNextXp,
    progress: stats.levelProgressPct
  };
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
  { id: 'neet-ug', name: 'NEET UG', short: 'NEET', fullName: 'National Eligibility cum Entrance Test (Medical)', category: 'Medical & Engg', status: 'LIVE', votes: 214, accent: '#10B981' },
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

function mergeGuestProgressIntoState(baseState, handoff) {
  const guest = handoff?.progress;
  if (!guest || typeof guest !== 'object') return baseState;
  const remoteAttempts = Array.isArray(baseState.attempts) ? baseState.attempts : [];
  const guestAttempts = Array.isArray(guest.attempts) ? guest.attempts : [];
  const attemptIds = new Set(remoteAttempts.map((attempt) => attempt?.id).filter(Boolean));
  const mergedAttempts = [
    ...remoteAttempts,
    ...guestAttempts.filter((attempt) => !attemptIds.has(attempt?.id))
  ].slice(0, 50);
  const remoteMistakes = Array.isArray(baseState.mistakes) ? baseState.mistakes : [];
  const guestMistakes = Array.isArray(guest.mistakes) ? guest.mistakes : [];
  const mistakeMap = new Map(remoteMistakes.map((mistake) => [mistake.key, mistake]));
  guestMistakes.forEach((mistake) => {
    if (mistake?.key && !mistakeMap.has(mistake.key)) mistakeMap.set(mistake.key, mistake);
  });
  const remoteVotes = baseState.userVotes && typeof baseState.userVotes === 'object' ? baseState.userVotes : {};
  const guestVotes = guest.userVotes && typeof guest.userVotes === 'object' ? guest.userVotes : {};

  return {
    ...baseState,
    targetExamId: baseState.targetExamId || guest.targetExamId || null,
    hasSelectedExam: Boolean(baseState.hasSelectedExam || guest.hasSelectedExam),
    attempts: mergedAttempts,
    mistakes: Array.from(mistakeMap.values()).slice(0, 100),
    masteredMistakeKeys: Array.from(new Set([...(baseState.masteredMistakeKeys || []), ...(guest.masteredMistakeKeys || [])])).slice(0, 500),
    mistakesClearedToday: Math.max(baseState.mistakesClearedToday || 0, guest.mistakesClearedToday || 0),
    mistakesClearedDate: baseState.mistakesClearedDate || guest.mistakesClearedDate || null,
    bookmarkedNotes: Array.from(new Set([...(baseState.bookmarkedNotes || []), ...(guest.bookmarkedNotes || [])])),
    examDates: { ...(guest.examDates || {}), ...(baseState.examDates || {}) },
    dailyGoals: Array.isArray(baseState.dailyGoals) && baseState.dailyGoals.some((goal) => goal.done)
      ? baseState.dailyGoals
      : (guest.dailyGoals || baseState.dailyGoals),
    dailyGoalsDate: baseState.dailyGoalsDate || guest.dailyGoalsDate,
    streakDays: Math.max(baseState.streakDays || 0, guest.streakDays || 0),
    lastActiveDate: baseState.lastActiveDate || guest.lastActiveDate || null,
    xp: Math.max(baseState.xp || 0, guest.xp || 0),
    weeklyXp: Math.max(baseState.weeklyXp || 0, guest.weeklyXp || 0),
    weekKey: baseState.weekKey || guest.weekKey,
    focusSessionsCompleted: Math.max(baseState.focusSessionsCompleted || 0, guest.focusSessionsCompleted || 0),
    bestBlitzXp: Math.max(baseState.bestBlitzXp || 0, guest.bestBlitzXp || 0),
    avatarId: baseState.avatarId !== 'sky_fox' ? baseState.avatarId : (guest.avatarId || baseState.avatarId),
    equippedBadgeId: baseState.equippedBadgeId || guest.equippedBadgeId || null,
    userVotes: { ...guestVotes, ...remoteVotes },
    theme: guest.theme || baseState.theme,
    uiLang: guest.uiLang || baseState.uiLang,
    liteMode: typeof guest.liteMode === 'boolean' ? guest.liteMode : baseState.liteMode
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

const RANK_JOURNEY_TIERS = RANKOS_LEVEL_TIERS.map((tier) => ({
  level: tier.level,
  name: tier.name,
  short: tier.level === 5 ? 'AIR' : tier.name,
  xp: tier.minXp
}));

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
              <span className="font-mono-num font-bold text-[var(--rk-ink)]">{formatCount(streakDays, 'day')}</span> streak · <span className="font-mono-num font-bold text-[var(--rk-ink)]">{formatCount(weekSolved, 'question', 'questions')}</span> solved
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
  { id: 'practice', label: 'Practice', icon: BookOpen },
  { id: 'revise', label: 'Revise', icon: Layers },
  { id: 'insights', label: 'Stats', icon: BarChart3 }
];

const BOOT_SESSION_FLAG = '__rankosInitialBootDone';
function hasCompletedBootInThisDocument() {
  return typeof window !== 'undefined' && window[BOOT_SESSION_FLAG] === true;
}

export default function App() {
  const browserEnv = useMemo(() => getBrowserEnv(), []);
  const [appState, setAppState] = useState(() => {
    const saved = dbService.loadLocal();
    const cachedCatalog = dbService.readCatalogCache();
    const guestUser = authService.buildGuestUser();
    const baseState = saved && typeof saved === 'object'
      ? (() => {
          const todayKey = getLocalDateKey();
          const goalsFresh = saved.dailyGoalsDate === todayKey && Array.isArray(saved.dailyGoals) && saved.dailyGoals.length > 0
            ? saved.dailyGoals
            : getFreshDailyGoals();
          return { ...createDefaultState(), ...saved, user: saved.user || guestUser, dailyGoals: goalsFresh, dailyGoalsDate: todayKey };
        })()
      : { ...createDefaultState(), user: guestUser };

    // Use the synchronous local catalog cache for the first paint. The network/IndexedDB
    // refresh continues after auth resolves and never needs to cover the home screen.
    if (Array.isArray(cachedCatalog?.tests) && cachedCatalog.tests.length > 0) {
      return {
        ...baseState,
        tests: cachedCatalog.tests,
        notes: Array.isArray(cachedCatalog.notes) && cachedCatalog.notes.length > 0 ? cachedCatalog.notes : baseState.notes,
        gkCapsules: Array.isArray(cachedCatalog.globalSettings?.gkCapsules) && cachedCatalog.globalSettings.gkCapsules.length > 0
          ? cachedCatalog.globalSettings.gkCapsules
          : baseState.gkCapsules
      };
    }
    return baseState;
  });

  // Firebase Auth & Cloud Firestore Live Status
  // Keep the one initial splash visible until the first Auth callback (or the 1.5s safety timeout).
  const [authChecking, setAuthChecking] = useState(true);
  const [initialBootDone, setInitialBootDone] = useState(() => hasCompletedBootInThisDocument());
  const hasBootedRef = useRef(hasCompletedBootInThisDocument());
  const initialAuthResolvedRef = useRef(false);
  const authUidRef = useRef(null);
  const bootTimeoutRef = useRef(null);
  const catalogHydratedRef = useRef(false);
  const finishInitialBoot = useCallback(() => {
    if (hasBootedRef.current) {
      setInitialBootDone(true);
      setAuthChecking(false);
      return;
    }
    hasBootedRef.current = true;
    if (typeof window !== 'undefined') window[BOOT_SESSION_FLAG] = true;
    setInitialBootDone(true);
    setAuthChecking(false);
  }, []);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [sandboxAuthFallback, setSandboxAuthFallback] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('checking'); // 'checking' | 'live' | 'fallback'
  const [cloudLeaderboard, setCloudLeaderboard] = useState([]);
  const [profileReadyUid, setProfileReadyUid] = useState(null);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [legalModal, setLegalModal] = useState(null); // null | 'privacy' | 'terms'
  const [passModalOpen, setPassModalOpen] = useState(false);
  const installPromptRef = useRef(null);
  const [installPromptReady, setInstallPromptReady] = useState(false);
  const [isInstalledPwa, setIsInstalledPwa] = useState(() => browserEnv.isStandalone);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const installSheetShownRef = useRef(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    try {
      return Number(window.localStorage.getItem('rankos_install_dismissed_until_v1') || 0) > Date.now();
    } catch {
      return false;
    }
  });
  const [showIosInstallModal, setShowIosInstallModal] = useState(false);
  const [guestAuthSheet, setGuestAuthSheet] = useState(null);
  const guestAuthIntentRef = useRef(null);
  const pendingAuthIntentRef = useRef(null);
  const guestActionHandledRef = useRef(false);
  const [guestActionRequest, setGuestActionRequest] = useState(null);
  const guestActionNonceRef = useRef(0);
  const [visitCount, setVisitCount] = useState(0);
  const isIosDevice = browserEnv.isIos;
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
  const [accentSkin, setAccentSkin] = useState(() => {
    try {
      const saved = window.localStorage.getItem('rankos_accent_skin');
      return ['sapphire', 'emerald', 'amethyst'].includes(saved) ? saved : 'sapphire';
    } catch { return 'sapphire'; }
  });
  const handleChangeAccentSkin = useCallback((skinId) => {
    const next = ['sapphire', 'emerald', 'amethyst'].includes(skinId) ? skinId : 'sapphire';
    setAccentSkin(next);
    try { window.localStorage.setItem('rankos_accent_skin', next); } catch {}
  }, []);
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'practice' | 'revise' | 'insights' (exams remains a direct catalog route)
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
  const initialRoute = useMemo(() => {
    if (typeof window === 'undefined') return { name: 'home' };
    return parseRankosRoute(window.location.pathname, window.location.search);
  }, []);
  const initialRouteRef = useRef(initialRoute);
  const routeHydratedRef = useRef(false);
  const pendingDeepRouteRef = useRef(null);
  const guestResumeStartedRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (appState.user && !activeSession) {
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const referrerUid = params.get('ref');
    const voteExamId = params.get('vote');
    if (!referrerUid || !voteExamId) return;
    try {
      window.localStorage.setItem('rankos_exam_referral_v1', JSON.stringify({
        referrerUid,
        examId: voteExamId,
        visitedAt: new Date().toISOString()
      }));
    } catch {
      // Referral tracking is best-effort and must never block boot.
    }
  }, []);

  const buildExamVoteReferralUrl = useCallback((examId) => {
    const uid = appState.user?.uid || 'guest';
    return `https://rankos-app-gamma.vercel.app/exams?ref=${encodeURIComponent(uid)}&vote=${encodeURIComponent(examId)}`;
  }, [appState.user?.uid]);

  const handleShareExamReferral = useCallback(async (examId) => {
    const url = buildExamVoteReferralUrl(examId);
    const copied = await copyTextSafe(url);
    if (copied) showToast('Referral link copied — invite your study circle!', 'success');
    else showToast(url, 'info');
  }, [buildExamVoteReferralUrl, showToast]);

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

  // Keep rapid UI interactions buttery: persist the small local progress snapshot
  // after a short quiet window instead of synchronously writing on every state tick.
  useEffect(() => {
    const timer = window.setTimeout(() => dbService.saveLocal(appState), 180);
    return () => window.clearTimeout(timer);
  }, [appState]);

  useEffect(() => {
    offlineCache.saveMistakeVault(appState.mistakes || []);
  }, [appState.mistakes]);

  useEffect(() => {
    if (unfinishedTest) return undefined;
    let mounted = true;
    offlineCache.getActiveTest().then((snapshot) => {
      if (!mounted || !snapshot?.testId || (snapshot.endTimeMs && snapshot.endTimeMs <= Date.now())) return;
      setUnfinishedTest(snapshot);
    });
    return () => { mounted = false; };
  }, [unfinishedTest]);

  // IndexedDB is asynchronous, so hydrate it as soon as possible when localStorage
  // did not already provide a catalog for the first authenticated/guest paint.
  useEffect(() => {
    let mounted = true;
    const localCatalog = dbService.readCatalogCache();
    if (Array.isArray(localCatalog?.tests) && localCatalog.tests.length > 0) {
      catalogHydratedRef.current = true;
      return () => { mounted = false; };
    }
    offlineCache.getCatalogManifest().then((manifest) => {
      if (!mounted || catalogHydratedRef.current || !Array.isArray(manifest?.tests) || manifest.tests.length === 0) return;
      catalogHydratedRef.current = true;
      setAppState((prev) => ({
        ...prev,
        tests: manifest.tests,
        notes: Array.isArray(manifest.notes) && manifest.notes.length > 0 ? manifest.notes : prev.notes,
        gkCapsules: Array.isArray(manifest.globalSettings?.gkCapsules) && manifest.globalSettings.gkCapsules.length > 0
          ? manifest.globalSettings.gkCapsules
          : prev.gkCapsules
      }));
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onBeforeInstall = (event) => {
      // Android WebViews expose a partial install API that cannot complete the prompt.
      if (browserEnv.isInAppBrowser) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      installPromptRef.current = event;
      window.__rankosInstallPrompt = event;
      setInstallPromptReady(true);
    };
    const onAppInstalled = () => {
      installPromptRef.current = null;
      window.__rankosInstallPrompt = null;
      setInstallPromptReady(false);
      setInstallSheetOpen(false);
      setIsInstalledPwa(true);
      showToast('RANKOS installed on your device!', 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [browserEnv.isInAppBrowser, showToast]);

  const canShowInstallSheet = !isInstalledPwa && !browserEnv.isInAppBrowser;
  const hasNativeInstallPrompt = typeof window !== 'undefined' && Boolean(window.__rankosInstallPrompt);
  const isInstallDismissed = useCallback(() => {
    try {
      return Number(window.localStorage.getItem('rankos_install_dismissed_until_v1') || 0) > Date.now();
    } catch {
      return false;
    }
  }, []);

  const dismissInstallSheet = useCallback(() => {
    try {
      window.localStorage.setItem('rankos_install_dismissed_until_v1', String(Date.now() + 7 * 86400000));
    } catch {
      // Best effort — the in-memory guard still prevents repeat prompts this session.
    }
    installSheetShownRef.current = true;
    setInstallBannerDismissed(true);
    setInstallSheetOpen(false);
  }, []);

  const requestInstallSheet = useCallback((force = false) => {
    if (!canShowInstallSheet || (!force && (isInstallDismissed() || installSheetShownRef.current))) return;
    installSheetShownRef.current = true;
    setInstallSheetOpen(true);
  }, [canShowInstallSheet, isInstallDismissed]);

  useEffect(() => {
    if (visitCount !== 2 || !canShowInstallSheet || isInstallDismissed() || installSheetShownRef.current) return undefined;
    const timer = window.setTimeout(() => requestInstallSheet(), 900);
    return () => window.clearTimeout(timer);
  }, [canShowInstallSheet, isInstallDismissed, requestInstallSheet, visitCount]);

  // Count browser visits, not React renders. The second visit is one of the two intentional install moments.
  useEffect(() => {
    try {
      const previous = Number(window.localStorage.getItem('rankos_visit_count_v1') || 0);
      const next = previous + 1;
      window.localStorage.setItem('rankos_visit_count_v1', String(next));
      setVisitCount(next);
    } catch {
      setVisitCount(1);
    }
  }, []);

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
    if (browserEnv.isInAppBrowser) {
      showToast('Tap ⋮ → Open in Chrome to install RANKOS', 'info');
      return;
    }
    if (isIosDevice) {
      requestInstallSheet(true);
      return;
    }
    const promptEvent = installPromptRef.current
      || (typeof window !== 'undefined' ? window.__rankosInstallPrompt : null);
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      installPromptRef.current = null;
      window.__rankosInstallPrompt = null;
      setInstallPromptReady(false);
      if (choice?.outcome === 'accepted') {
        showToast('Installing RANKOS...', 'success');
      }
      return;
    }
    requestInstallSheet(true);
  };

  const isOwner = authService.isOwner(appState.user);
  const isGuestUser = Boolean(appState.user?.isGuest || appState.user?.provider === 'guest_local');

  const issueGuestAction = useCallback((intent) => {
    if (!intent?.action || guestActionHandledRef.current) return;
    guestActionHandledRef.current = true;
    setGuestActionRequest({ ...intent, nonce: guestActionNonceRef.current + 1 });
    guestActionNonceRef.current += 1;
  }, []);

  // Sync Catalog (tests, notes, exam_config, exam_votes) with 15-min localStorage cache
  const refreshCloudCatalog = useCallback(async (forceRefresh = false) => {
    const res = await dbService.fetchCatalog({ forceRefresh });
    if (!res.cloudLive) {
      setCloudStatus('fallback');
      return;
    }
    setCloudStatus('live');
    if (Array.isArray(res.tests) && res.tests.length > 0) catalogHydratedRef.current = true;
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

  // Load the first Firebase Auth result before leaving the single initial splash.
  // Profile/catalog reads remain background work after the shell is visible.
  useEffect(() => {
    let mounted = true;
    const resolveInitialAuth = () => {
      if (initialAuthResolvedRef.current) return;
      initialAuthResolvedRef.current = true;
      if (bootTimeoutRef.current) {
        window.clearTimeout(bootTimeoutRef.current);
        bootTimeoutRef.current = null;
      }
    };

    bootTimeoutRef.current = window.setTimeout(() => {
      if (!mounted || initialAuthResolvedRef.current) return;
      initialAuthResolvedRef.current = true;
      bootTimeoutRef.current = null;
      setAppState((prev) => ({
        ...prev,
        user: prev.user || authService.buildGuestUser()
      }));
      // Offline/slow-auth safety valve: guest-first access still opens after 1.5s.
      finishInitialBoot();
    }, 1500);

    const unsub = authService.onAuthChange(async (fbUser) => {
      if (!mounted) return;
      resolveInitialAuth();
      if (fbUser && authUidRef.current === fbUser.uid) {
        // A later callback may only contain the hydrated admin claim. Update the
        // identity without restarting profile/catalog hydration or the boot sequence.
        setAppState((prev) => ({ ...prev, user: fbUser }));
        return;
      }
      authUidRef.current = fbUser?.uid || null;

      if (fbUser) {
        const guestHandoff = authService.readGuestHandoff();
        pendingAuthIntentRef.current = guestHandoff?.pendingAction || null;
        setProfileReadyUid(null);
        // Preserve the local cached stats/catalog for the first authenticated paint.
        // Remote profile hydration below replaces them silently when it arrives.
        setAppState((prev) => mergeGuestProgressIntoState({
          ...prev,
          user: fbUser
        }, guestHandoff));
        setSandboxAuthFallback(false);
        setProfileLoadError(false);
        finishInitialBoot();

        // Start catalog sync immediately, but never use it as a full-screen gate.
        void refreshCloudCatalog(false);
        const profileRes = await dbService.fetchUserProfile(fbUser.uid);
        if (!mounted) return;
        if (profileRes.status === 'error') {
          // Keep the cached home visible. Do not overwrite local progress on a network error.
          setProfileLoadError(true);
          return;
        }
        const remoteProfile = profileRes.status === 'found' ? profileRes.data : null;
        if (remoteProfile) {
          const rawAttempts = Array.isArray(remoteProfile.completedAttempts) ? remoteProfile.completedAttempts : [];
          const realAttempts = rawAttempts.filter((a) => !String(a?.id || '').startsWith('demo_att_'));
          const hadLeakedDemo = !remoteProfile.cleanProfileV2 && rawAttempts.length > realAttempts.length;
          const chosenExamFlag = Boolean(remoteProfile.targetExam || (remoteProfile.hasSelectedExam && remoteProfile.targetExam));
          const remoteExamDates = remoteProfile.examDates && typeof remoteProfile.examDates === 'object'
            ? remoteProfile.examDates
            : remoteProfile.targetExam && remoteProfile.examDate
              ? { [remoteProfile.targetExam]: remoteProfile.examDate }
              : {};
          const curWeek = getISOWeekKey();
          const todayKey = getLocalDateKey();

          if (hadLeakedDemo && realAttempts.length === 0) {
            const cleanFresh = createFreshUserProgress();
            setAppState((prev) => mergeGuestProgressIntoState({
              ...prev,
              ...cleanFresh,
              targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
              hasSelectedExam: chosenExamFlag,
              user: fbUser
            }, guestHandoff));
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
            setAppState((prev) => mergeGuestProgressIntoState({
              ...prev,
              targetExamId: chosenExamFlag ? remoteProfile.targetExam : null,
              hasSelectedExam: chosenExamFlag,
              xp: typeof remoteProfile.xp === 'number' ? remoteProfile.xp : prev.xp,
              weeklyXp: remoteProfile.weekKey === curWeek && typeof remoteProfile.weeklyXp === 'number' ? remoteProfile.weeklyXp : prev.weeklyXp,
              weekKey: curWeek,
              streakDays: typeof remoteProfile.streak === 'number' ? remoteProfile.streak : prev.streakDays,
              lastActiveDate: remoteProfile.lastActiveDate || prev.lastActiveDate,
              focusSessionsCompleted: typeof remoteProfile.focusSessionsCompleted === 'number' ? remoteProfile.focusSessionsCompleted : prev.focusSessionsCompleted,
              attempts: realAttempts,
              mistakes: cleanMistakes,
              masteredMistakeKeys: Array.isArray(remoteProfile.masteredMistakeKeys) ? remoteProfile.masteredMistakeKeys : prev.masteredMistakeKeys,
              mistakesClearedToday: remoteProfile.mistakesClearedDate === todayKey ? (remoteProfile.mistakesClearedToday || 0) : 0,
              mistakesClearedDate: remoteProfile.mistakesClearedDate || null,
              bookmarkedNotes: Array.isArray(remoteProfile.bookmarkedNotes) ? remoteProfile.bookmarkedNotes : prev.bookmarkedNotes,
              examDates: remoteExamDates,
              uiLang: remoteProfile.uiLang === 'hi' ? 'hi' : prev.uiLang,
              liteMode: typeof remoteProfile.liteMode === 'boolean' ? remoteProfile.liteMode : prev.liteMode,
              avatarId: remoteProfile.avatarId || remoteProfile.avatar || prev.avatarId || 'sky_fox',
              equippedBadgeId: remoteProfile.equippedBadgeId || prev.equippedBadgeId || null,
              bestBlitzXp: typeof remoteProfile.bestBlitzXp === 'number' ? remoteProfile.bestBlitzXp : prev.bestBlitzXp,
              dailyGoalsDate: todayKey,
              dailyGoals: remoteProfile.dailyGoalsDate === todayKey && Array.isArray(remoteProfile.dailyGoals) && remoteProfile.dailyGoals.length > 0
                ? remoteProfile.dailyGoals
                : getFreshDailyGoals()
            }, guestHandoff));
          }
        }
        dbService.recordUserLogin(fbUser, remoteProfile);
        setProfileReadyUid(fbUser.uid);
      } else {
        setProfileReadyUid(null);
        // A first-time visitor becomes Guest after the auth check; keep any cached guest progress.
        setAppState((prev) => (prev.user?.isDemo ? prev : {
          ...prev,
          user: authService.buildGuestUser()
        }));
        finishInitialBoot();
        void refreshCloudCatalog(false);
      }
    });

    return () => {
      mounted = false;
      if (bootTimeoutRef.current) {
        window.clearTimeout(bootTimeoutRef.current);
        bootTimeoutRef.current = null;
      }
      unsub();
    };
  }, [finishInitialBoot, refreshCloudCatalog]);

  // Debounced Student Profile Sync to Firestore users/{uid} (only after profile load finishes)
  const profileSyncTimerRef = useRef(null);
  useEffect(() => {
    if (!appState.user || appState.user.isDemo || cloudStatus !== 'live' || profileLoadError || profileReadyUid !== appState.user.uid) return;
    if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    profileSyncTimerRef.current = setTimeout(() => {
      dbService.saveUserProfile(appState.user.uid, { ...appState, accentSkin });
    }, 900);
    return () => {
      if (profileSyncTimerRef.current) clearTimeout(profileSyncTimerRef.current);
    };
  }, [
    appState.user,
    appState.targetExamId,
    appState.examDates,
    appState.liteMode,
    appState.avatarId,
    accentSkin,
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

  const handleGuestRequireSignIn = useCallback((intent = {}) => {
    if (!isGuestUser) return;
    const action = intent.action || intent.reason || 'submit';
    const nextIntent = { action, snapshot: intent.snapshot || null };
    guestAuthIntentRef.current = nextIntent;
    guestActionHandledRef.current = false;
    authService.saveGuestHandoff({
      state: appState,
      activeTest: nextIntent.snapshot,
      pendingAction: nextIntent
    });
    setGuestAuthSheet({ reason: action });
  }, [appState, isGuestUser]);

  const closeGuestAuthSheet = useCallback(() => {
    guestAuthIntentRef.current = null;
    pendingAuthIntentRef.current = null;
    guestActionHandledRef.current = false;
    authService.clearGuestHandoff();
    setGuestAuthSheet(null);
  }, []);

  const handleOpenLeaderboard = () => {
    clearOverlayViews();
    setSpecialView('leaderboard');
  };

  const handleExportMyData = () => {
    if (isGuestUser) {
      handleGuestRequireSignIn({ action: 'backup' });
      return;
    }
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
  };

  const handleGoogleSignIn = async () => {
    if (googleSigningIn) return;
    const pendingIntent = guestAuthIntentRef.current;
    if (isGuestUser) {
      authService.saveGuestHandoff({
        state: appState,
        activeTest: pendingIntent?.snapshot || null,
        pendingAction: pendingIntent || null
      });
    }
    setGoogleSigningIn(true);
    try {
      const userObj = await authService.signInWithGoogle();
      if (userObj) {
        setAppState((prev) => ({ ...prev, user: userObj }));
        if (pendingIntent) issueGuestAction(pendingIntent);
        setGuestAuthSheet(null);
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
    const pendingIntent = guestAuthIntentRef.current;
    setAppState((prev) => ({ ...prev, user: userObj }));
    setCloudStatus('fallback');
    setShowGoogleModal(false);
    setGuestAuthSheet(null);
    setCustomEmailInput('');
    setCustomEmailError('');
    if (pendingIntent) issueGuestAction(pendingIntent);
    authService.clearGuestHandoff();
    showToast(`Demo Preview: Welcome, ${userObj.firstName}`, 'success');
  };

  useEffect(() => {
    if (!appState.user || isGuestUser || !pendingAuthIntentRef.current) return;
    const intent = pendingAuthIntentRef.current;
    pendingAuthIntentRef.current = null;
    issueGuestAction(intent);
    guestAuthIntentRef.current = null;
    setGuestAuthSheet(null);
    authService.clearGuestHandoff();
  }, [appState.user, isGuestUser, issueGuestAction]);

  useEffect(() => {
    const action = guestActionRequest;
    if (!action || !appState.user || isGuestUser || action.action === 'submit') return;

    if (action.action === 'leaderboard') {
      clearOverlayViews();
      setSpecialView('leaderboard');
      showToast('Signed in — your leaderboard profile is ready.', 'success');
    } else if (action.action === 'mistakes') {
      showToast('Signed in — Mistake Vault sync is now enabled.', 'success');
    } else if (action.action === 'signin') {
      showToast('Signed in — your local progress is now protected.', 'success');
    } else if (action.action === 'backup') {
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
      showToast('Signed in — your personal backup is downloading.', 'success');
    }

    setGuestActionRequest((current) => (current?.nonce === action.nonce ? null : current));
  }, [appState, guestActionRequest, isGuestUser, showToast]);

  const handleSignOut = async () => {
    await authService.signOut();
    authService.clearGuestHandoff();
    setProfileReadyUid(null);
    setAppState((prev) => ({ ...prev, ...createFreshUserProgress(), user: authService.buildGuestUser() }));
    clearOverlayViews();
    setActiveSession(null);
    setScorecardAttempt(null);
    setActiveTab('home');
    showToast('Signed out cleanly — guest mode is ready', 'info');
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
    setShowAvatarPicker(false);
    showToast(`Avatar switched to ${chosen ? chosen.name : 'New Character'}!`, 'success');
  };

  const handleEquipBadge = (badgeId) => {
    const nextBadge = appState.equippedBadgeId === badgeId ? null : badgeId;
    const meta = ACHIEVEMENT_BADGES.find((b) => b.id === nextBadge);
    setAppState((prev) => ({ ...prev, equippedBadgeId: nextBadge }));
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
    let referralUid = null;
    try {
      const referral = JSON.parse(window.localStorage.getItem('rankos_exam_referral_v1') || 'null');
      if (referral?.examId === examId && referral.referrerUid && referral.referrerUid !== appState.user.uid) referralUid = referral.referrerUid;
    } catch {}
    if (appState.user && !appState.user.isDemo) {
      dbService.castExamVote(examId, appState.user.uid, referralUid);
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

  const clearActiveTestRecovery = () => {
    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
  };

  const handleCompleteTest = async (attemptObj) => {
    if (attemptObj?.__serverSubmit) {
      try {
        const response = await submitServerTest({
          testId: attemptObj.testId,
          responses: attemptObj.responses,
          perQuestionSeconds: attemptObj.perQuestionSeconds,
          tabSwitchCount: attemptObj.tabSwitchCount,
          attemptId: attemptObj.attemptId
        });
        clearActiveTestRecovery();
        const verifiedAttempt = {
          ...(response.attempt || response.scorecard),
          serverVerified: true,
          earnedXp: response.earnedXp || response.attempt?.earnedXp || 0
        };
        handleCompleteTest(verifiedAttempt);
      } catch (error) {
        const hardSecurityErrors = new Set(['TEST_EXPIRED', 'TEST_SESSION_REQUIRED', 'ENTITLEMENT_REQUIRED', 'AUTH_REQUIRED', 'TOKEN_EXPIRED', 'INVALID_TOKEN']);
        if (hardSecurityErrors.has(error?.code)) {
          showToast(error?.message || 'Secure submission was rejected.', 'error');
        } else if (attemptObj.fallbackAttempt) {
          // The app remains usable in local/preview deployments until server env vars are populated.
          showToast('Secure grading is unavailable — using local fallback for this preview.', 'info');
          handleCompleteTest(attemptObj.fallbackAttempt);
        } else {
          showToast(error?.message || 'Could not submit this paper. Please retry.', 'error');
        }
      }
      return;
    }
    if (isGuestUser) {
      handleGuestRequireSignIn({ action: 'submit' });
      return;
    }
    const isFirstCompletedTest = (appState.attempts || []).length === 0;
    const earnedXp = typeof attemptObj.earnedXp === 'number' ? attemptObj.earnedXp : 50 + (attemptObj.correct || 0) * 10;
    const curWeek = getISOWeekKey();
    const catalogTest = appState.tests.find((t) => t.id === attemptObj.testId) || activeSession?.test;
    const verifiedQuestions = Array.isArray(attemptObj.questions) ? attemptObj.questions : [];
    const matchedTest = catalogTest && catalogTest.questions?.some((q) => Number.isInteger(q?.correct_index))
      ? catalogTest
      : verifiedQuestions.length > 0
        ? { ...(catalogTest || {}), questions: verifiedQuestions }
        : catalogTest;
    const historyAttempt = { ...attemptObj };
    delete historyAttempt.questions;
    delete historyAttempt.subjectBreakdown;
    delete historyAttempt.slowestQuestions;
    delete historyAttempt.records;
    let autoSavedWrong = 0;

    try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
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
        attempts: [historyAttempt, ...prev.attempts],
        mistakes: [...addedMistakes, ...prev.mistakes],
        dailyGoals: prev.dailyGoals.map((g) => (g.id === 'g1' ? { ...g, done: true } : g))
      };
    });
    setActiveSession(null);
    setScorecardAttempt({ ...attemptObj, earnedXp });
    const scorePct = Math.round((attemptObj.score / Math.max(1, attemptObj.maxScore)) * 100);
    const wrongSuffix = autoSavedWrong > 0 ? ` • ${autoSavedWrong} wrong auto-saved to Vault` : '';
    if (scorePct >= 75) {
      triggerConfetti();
      showToast(`Awesome ${scorePct}%! +${earnedXp} XP${wrongSuffix}`, 'success');
    } else {
      showToast(`Submitted • +${earnedXp} XP${wrongSuffix}`, 'success');
    }
    if (isFirstCompletedTest) requestInstallSheet();
  };

  const startTestSession = async (test, mode = 'timed', returnTo = 'exam', resumeData = null) => {
    let readyTest = test;
    let serverBacked = false;
    let serverLaunch = null;

    const isPaidTest = Boolean(test.isPaid || test.is_paid || test.paid);
    const hasClientAnswerKeys = Array.isArray(test.questions)
      && test.questions.some((question) => Number.isInteger(question?.correct_index));
    const requiresServer = mode !== 'practice' || isPaidTest || !hasClientAnswerKeys;
    if (requiresServer && isGuestUser && (isPaidTest || !hasClientAnswerKeys)) {
      handleGuestRequireSignIn({ action: 'signin' });
      showToast('Sign in to unlock this secure paper.', 'info');
      return;
    }

    // Ask the zero-trust function first for authenticated timed/live papers and paid practice.
    // This prevents a legacy cached Firestore pack containing answer_index/correct_index from
    // entering a server-backed session. Free practice keeps the existing local/offline path.
    if (requiresServer && !isGuestUser) {
      try {
        serverLaunch = await startServerTest(test.id, mode);
        serverBacked = Boolean(serverLaunch?.ok);
        if (serverLaunch?.test?.questions?.length) {
          readyTest = { ...test, ...serverLaunch.test, questions: serverLaunch.test.questions };
        }
      } catch (error) {
        if (error instanceof ApiClientError && error.code === 'ENTITLEMENT_REQUIRED') {
          showToast('This paper needs an active RANKOS Pass.', 'info');
          return;
        }
        if (isPaidTest || !hasClientAnswerKeys) {
          showToast('Secure grading is not configured yet for this paper.', 'info');
          return;
        }
        // Preview/local deployments continue with the seeded client path until server env vars are populated.
        serverLaunch = null;
      }
    }

    if (!Array.isArray(readyTest.questions) || readyTest.questions.length === 0) {
      showToast('Loading test questions...', 'info');
      const versionHash = test.versionHash || test.contentHash || test.updatedAt?.seconds || 'latest';
      const loadedQs = await dbService.fetchTestQuestions(test.id, versionHash, test.publicPath);
      if (loadedQs && loadedQs.length > 0) {
        readyTest = { ...readyTest, questions: loadedQs, questionCount: loadedQs.length };
        setAppState((prev) => ({
          ...prev,
          tests: prev.tests.map((t) => (t.id === test.id ? { ...t, questions: loadedQs, questionCount: loadedQs.length } : t))
        }));
      }
    }

    if (!readyTest.questions?.length) {
      showToast('Could not load questions. Check internet connection.', 'error');
      return;
    }
    setScorecardAttempt(null);
    setSpecialView(null);
    setActiveSession({ test: readyTest, mode, returnTo, resumeData, serverBacked });
  };

  useEffect(() => {
    const action = guestActionRequest;
    if (!action?.snapshot || action.action !== 'submit' || !appState.user || isGuestUser || activeSession) return;
    if (guestResumeStartedRef.current === action.nonce) return;
    const test = appState.tests.find((item) => item.id === action.snapshot.testId);
    if (!test) return;
    guestResumeStartedRef.current = action.nonce;
    startTestSession(test, action.snapshot.mode || 'timed', 'home', action.snapshot);
  }, [activeSession, appState.tests, appState.user, guestActionRequest, isGuestUser]);

  const applyRankosRoute = useCallback((route) => {
    if (!route) return;
    setIsDrawerOpen(false);
    setScorecardAttempt(null);
    setExamInitialFolder(null);
    setActiveNoteId(null);

    if (route.name === 'home') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('home');
      return;
    }
    if (route.name === 'exams') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('exams');
      return;
    }
    if (route.name === 'practice') {
      setActiveSession(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      setExamInnerTab('mock');
      setSelectedExamId(appState.targetExamId || appState.exams.find((exam) => exam.status === 'LIVE')?.id || appState.exams[0]?.id || null);
      return;
    }
    if (route.name === 'revise') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('revise');
      return;
    }
    if (route.name === 'profile' || route.name === 'insights') {
      setActiveSession(null);
      setSelectedExamId(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('insights');
      return;
    }
    if (route.name === 'leaderboard') {
      setActiveSession(null);
      setSelectedExamId(null);
      setIsAdminMode(false);
      setSpecialView('leaderboard');
      return;
    }
    if (route.name === 'admin') {
      if (isOwner) {
        setActiveSession(null);
        setSelectedExamId(null);
        setSpecialView(null);
        setIsAdminMode(true);
      }
      return;
    }
    if (route.name === 'exam') {
      setActiveSession(null);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      setSelectedExamId(route.examId);
      if (appState.exams.some((exam) => exam.id === route.examId)) {
        setAppState((prev) => ({ ...prev, targetExamId: route.examId, hasSelectedExam: true }));
      }
      return;
    }
    if (route.name === 'test' || route.name === 'live-mock') {
      const testId = route.testId || route.mockId;
      const test = appState.tests.find((item) => item.id === testId);
      setSpecialView(null);
      setIsAdminMode(false);
      setActiveTab('practice');
      const routedExamId = route.examId || test?.exam_id || null;
      setSelectedExamId(routedExamId);
      if (routedExamId && appState.exams.some((exam) => exam.id === routedExamId)) {
        setAppState((prev) => ({ ...prev, targetExamId: routedExamId, hasSelectedExam: true }));
      }
      if (test) {
        pendingDeepRouteRef.current = route;
        const resumeData = unfinishedTest?.testId === test.id ? unfinishedTest : null;
        startTestSession(test, route.mode || 'timed', 'exam', resumeData).finally(() => {
          pendingDeepRouteRef.current = null;
        });
      } else {
        pendingDeepRouteRef.current = route;
      }
    }
  }, [appState.tests, appState.targetExamId, appState.exams, isOwner, startTestSession, unfinishedTest]);

  useEffect(() => {
    const route = initialRouteRef.current;
    if (routeHydratedRef.current || !initialBootDone || authChecking || !appState.user) return;
    const needsExamSelection = route.name !== 'home' && route.name !== 'admin' && !appState.hasSelectedExam && !isGuestUser;
    if (needsExamSelection && route.name !== 'test' && route.name !== 'live-mock') return;
    if ((route.name === 'test' || route.name === 'live-mock') && !appState.tests.some((item) => item.id === (route.testId || route.mockId))) return;
    if (route.name === 'admin' && !isOwner) {
      routeHydratedRef.current = true;
      return;
    }
    applyRankosRoute(route);
    routeHydratedRef.current = true;
  }, [appState.user, appState.hasSelectedExam, appState.tests, isOwner, isGuestUser, initialBootDone, authChecking, applyRankosRoute]);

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

  const rankTier = useMemo(
    () => getRankTier(appState.xp || 0, appState.attempts || [], appState.streakDays || 0),
    [appState.xp, appState.attempts, appState.streakDays]
  );
  const activeNavIndex = Math.max(0, NAV_TABS.findIndex((t) => t.id === activeTab));
  const rankosRoutePath = useMemo(() => buildRankosRoute({
    activeTab,
    selectedExamId,
    activeSession,
    specialView,
    isAdminMode,
    isOwner
  }), [activeTab, selectedExamId, activeSession, specialView, isAdminMode, isOwner]);

  useEffect(() => {
    if (!routeHydratedRef.current || authChecking) return;
    if (pendingDeepRouteRef.current && !activeSession) return;
    if (currentRankosUrl() === rankosRoutePath) return;
    const currentState = typeof window !== 'undefined' ? (window.history.state || {}) : {};
    window.history.replaceState({ ...currentState, rankosRoute: true }, '', rankosRoutePath);
  }, [rankosRoutePath, authChecking, activeSession]);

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
    showGoogleModal ||
    installSheetOpen ||
    guestAuthSheet
  );

  let currentNavDepth = 0;
  if (appState.user) {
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
    if (guestAuthSheet) {
      closeGuestAuthSheet();
      return true;
    }
    if (installSheetOpen) {
      dismissInstallSheet();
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
    if (appState.user && activeTab !== 'home') {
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

    if (currentNavDepth > historyDepthRef.current) {
      // Push the current semantic route (not a hash-only pseudo route) so deep links remain shareable.
      // The hash still gives Android Chrome/PWA a unique entry for each forward step.
      const nextDepth = historyDepthRef.current + 1;
      const nextSeq = historySeqRef.current + 1;
      historyDepthRef.current = nextDepth;
      historySeqRef.current = nextSeq;
      window.history.pushState({ rankosIdx: nextDepth, seq: nextSeq, rankosRoute: true }, '', `${rankosRoutePath}#r${nextSeq}`);
    } else if (currentNavDepth < historyDepthRef.current) {
      // User clicked an inbuilt Back button or Home tab -> keep browser history 100% synced!
      const stepsBack = historyDepthRef.current - currentNavDepth;
      historyDepthRef.current = currentNavDepth;
      ignorePopCountRef.current += 1;
      window.history.go(-stepsBack);
    }
  }, [currentNavDepth, authChecking, rankosRoutePath]);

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
    <AppStateProvider value={{ appState, setAppState }}>
    <MotionConfig reducedMotion={appState.liteMode ? 'always' : 'user'}>
    <div
      data-theme={appState.theme}
      data-accent={accentSkin}
      data-lite={appState.liteMode ? "true" : "false"}
      data-lang={uiLang}
      data-mood={currentMood}
      className="rankos-root min-h-screen w-full"
    >

      <ConfettiBurst active={showConfetti && !appState.liteMode} />
      <BrowserEnvBanner env={browserEnv} isDark={isDark} />

      {/* One initial auth-aware splash only. Profile/catalog sync never covers the shell again. */}
      {!initialBootDone ? (
        <UltraBootSplash isDark={isDark} />
      ) : !appState.user ? (
        <div className="min-h-[100dvh]" aria-hidden="true" />
      ) : !appState.hasSelectedExam && !isGuestUser && !(isOwner && isAdminMode) ? (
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
          onShareReferral={handleShareExamReferral}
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
          onSaveExit={(snapshot) => {
            setUnfinishedTest(snapshot || null);
            setActiveSession(null);
          }}
          onSubmit={handleCompleteTest}
          showToast={showToast}
          isGuest={isGuestUser}
          onRequireSignIn={handleGuestRequireSignIn}
          guestAction={guestActionRequest}
          onGuestActionConsumed={(nonce) => setGuestActionRequest((current) => (current?.nonce === nonce ? null : current))}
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
          RankConduitComponent={RankConduit}
          userId={appState.user?.uid || null}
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
                if (tabId === 'practice') {
                  setSelectedExamId(targetExam.id);
                  setExamInnerTab('mock');
                }
                setActiveTab(tabId);
              }}
              onLaunchBlitz={() => { clearOverlayViews(); setSpecialView('blitz'); }}
              onOpenFocus={() => { clearOverlayViews(); setSpecialView('focus'); }}
              onOpenLeaderboard={handleOpenLeaderboard}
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
              if (tabId === 'practice') {
                setSelectedExamId(targetExam.id);
                setExamInnerTab('mock');
              }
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
            onOpenLeaderboard={handleOpenLeaderboard}
            onOpenAvatarPicker={() => setShowAvatarPicker(true)}
            CharacterAvatarComponent={CharacterAvatar}
            isGuest={isGuestUser}
            onSignIn={() => handleGuestRequireSignIn({ action: 'signin' })}
            canInstall={canShowInstallSheet}
            onInstallApp={handleInstallApp}
          />

          {/* Main Content Area — native 160ms spring page choreography */}
          <AnimatePresence mode="wait">
          <motion.main
            key={`${activeTab}_${specialView || ''}_${selectedExamId || ''}_${isAdminMode ? 'admin' : 'user'}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onAnimationStart={() => {
              if (typeof window !== 'undefined' && window.scrollY > 120) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            data-scroll-container="active"
            className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-32"
            style={{ paddingBottom: 'calc(8rem + env(safe-area-inset-bottom))' }}
          >
            {isOwner && isAdminMode ? (
              <React.Suspense
                fallback={<div className="rk-surface min-h-[240px] flex items-center justify-center"><Loader2 className="animate-spin" size={22} /></div>}
              >
                <LazyOwnerAdminStudio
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
                  CharacterAvatarComponent={CharacterAvatar}
                  adminData={{
                    INITIAL_GK_CAPSULES,
                    INITIAL_EXAMS,
                    INITIAL_TESTS,
                    INITIAL_NOTES,
                    EXAM_CHAPTER_REGISTRY,
                    SAMPLE_CHAPTER_5SET_BUNDLE,
                    SAMPLE_TEST_JSON,
                    SAMPLE_NOTE_JSON,
                    OWNER_FIRESTORE_RULES_SNIPPET,
                    validateTestJson,
                    validateNoteJson,
                    buildChapter5SetPrompt,
                    buildChapterNotePrompt
                  }}
                />
              </React.Suspense>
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
                onNotify={() => showToast(`We’ll notify you when ${appState.exams.find((item) => item.id === selectedExamId)?.name || targetExam?.name || 'this exam'} papers go live.`, 'info')}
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
                isDark={isDark}
                onOpenExam={(examId, tab = 'mock', folder = null) => {
                  setActiveTab('practice');
                  setSelectedExamId(examId);
                  setExamInnerTab(tab);
                  setExamInitialFolder(folder);
                }}
                onStartTest={(test, mode) => startTestSession(test, mode, 'home')}
                onViewAttempt={(attempt) => setScorecardAttempt(attempt)}
                onGoRevise={() => { setReviseSegment('mistakes'); setActiveTab('revise'); }}
                onLaunchBlitz={() => setSpecialView('blitz')}
                onOpenLeaderboard={handleOpenLeaderboard}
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
    offlineCache.clearActiveTest();
                    setUnfinishedTest(null);
                  }
                }}
                onDiscardUnfinished={() => {
                  try { window.localStorage.removeItem(ACTIVE_TEST_KEY); } catch {}
    offlineCache.clearActiveTest();
                  setUnfinishedTest(null);
                }}
                showInstallBanner={hasNativeInstallPrompt && !isInstalledPwa && !installBannerDismissed}
                onInstallApp={handleInstallApp}
                onDismissInstallBanner={dismissInstallSheet}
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
                attempts={appState.attempts}
                targetExamId={appState.targetExamId}
                userVotes={appState.userVotes[appState.user.email.toLowerCase()] || []}
                isDark={isDark}
                onVote={handleVoteExam}
                onShareReferral={handleShareExamReferral}
                onOpenExam={(examId, innerTab = 'pyq') => {
                  setActiveTab('practice');
                  setSelectedExamId(examId);
                  setExamInnerTab(innerTab || 'pyq');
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
                isGuest={isGuestUser}
                onRequireSignIn={handleGuestRequireSignIn}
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
                onExploreShortNotes={() => {
                  setSelectedExamId(targetExam.id);
                  setExamInnerTab('notes');
                  setExamInitialFolder(null);
                  setActiveNoteId(null);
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
                targetExam={targetExam}
                isDark={isDark}
                uiLang={uiLang}
                accentSkin={accentSkin}
                onChangeAccentSkin={(skinId) => {
                  handleChangeAccentSkin(skinId);
                  const names = { sapphire: 'Sapphire & Gold', emerald: 'Rolex Emerald', amethyst: 'Amethyst Platinum' };
                  showToast(`Skin switched · ${names[skinId] || 'Sapphire'}`, 'success');
                }}
                onToggleTheme={toggleTheme}
                onToggleUiLang={toggleUiLang}
                onToggleLiteMode={toggleLiteMode}
                isInstalledPwa={isInstalledPwa}
                onInstallApp={handleInstallApp}
                isGuest={isGuestUser}
                onSignIn={() => handleGuestRequireSignIn({ action: 'signin' })}
                isInAppBrowser={browserEnv.isInAppBrowser}
                pushStatus={pushStatus}
                pushBusy={pushBusy}
                onTogglePush={handleTogglePushNotifications}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
                onOpenAvatarPicker={() => setShowAvatarPicker(true)}
                onEquipBadge={handleEquipBadge}
                onOpenLeaderboard={handleOpenLeaderboard}
                onOpenPassModal={() => setPassModalOpen(true)}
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
                onExportMyData={handleExportMyData}
                onDeleteAccount={() => {
                  setConfirmDialog({
                    title: 'Delete My Account & Data?',
                    message: 'This permanently deletes your RANKOS cloud profile, attempts, mistakes, XP, and leaderboard entry (DPDP Act right to erasure).',
                    confirmLabel: 'Delete Permanently',
                    danger: true,
                    onConfirm: async () => {
                      try {
                        const cloudDeleted = appState.user?.uid
                          ? await dbService.deleteUserAccountData(appState.user.uid)
                          : false;
                        try {
                          window.localStorage.removeItem(STORAGE_KEY);
                          window.localStorage.removeItem(ACTIVE_TEST_KEY);
                          offlineCache.clearActiveTest();
                        } catch {}
                        setConfirmDialog(null);
                        await handleSignOut();
                        showToast(
                          cloudDeleted
                            ? 'Account data deleted cleanly'
                            : 'Local data cleared. Secure cloud erasure needs the server deletion workflow.',
                          'info'
                        );
                      } catch (err) {
                        showToast(`Could not delete cloud data: ${err?.message || 'Error'}`, 'error');
                      }
                    }
                  });
                }}
                onSignOut={isGuestUser ? () => handleGuestRequireSignIn({ action: 'signin' }) : handleRequestSignOut}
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
                  if (tabId === 'practice') {
                    setSelectedExamId(targetExam.id);
                    setExamInnerTab('mock');
                  }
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
                onGoRevise={() => { clearOverlayViews(); setReviseSegment('mistakes'); setActiveTab('revise'); }}
                onOpenLeaderboard={handleOpenLeaderboard}
                onOpenTargetPicker={() => setShowTargetPicker(true)}
              />
            </>
          )}

          {/* UPPER-LEFT FULL SLIDE-OUT CRYSTAL NAVIGATION DRAWER */}
          <AnimatePresence>
          {isDrawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex"
              onClick={() => setIsDrawerOpen(false)}
            >
              <motion.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                drag="x"
                dragConstraints={{ left: -320, right: 0 }}
                dragElastic={{ left: 0.15, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80 || info.velocity.x < -400) {
                    playTick();
                    setIsDrawerOpen(false);
                  }
                }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="rounded-l-none rounded-r-[30px] w-[314px] max-w-[86vw] h-full flex flex-col overflow-hidden border-r"
                style={{
                  backgroundColor: isDark ? '#090C14' : '#FFFFFF',
                  borderColor: isDark ? 'rgba(230,190,115,0.28)' : 'rgba(11,18,33,0.12)',
                  boxShadow: '24px 0 60px -16px rgba(0, 0, 0, 0.55)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top Profile + XP Tier + Target Exam Strip */}
                <div className="navy-card rounded-none rounded-tr-[28px] p-5 space-y-3 shrink-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowAvatarPicker(true); }}
                      className="flex items-center gap-3 min-w-0 text-left group"
                      title="Change Character Avatar"
                    >
                      <div className="relative shrink-0">
                        <CharacterAvatar avatarId={appState.avatarId} size={46} fallbackInitial={appState.user.photoInitial} />
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E6BE73] border border-[#07080D] flex items-center justify-center text-[#090A0D]">
                          <Edit3 size={9} />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-white truncate group-hover:text-[#F8E1A6] transition-colors">{appState.user.displayName}</p>
                        <p className="text-[11px] text-[#B6AFA3] truncate" title={appState.user.email || undefined}>{appState.user.email || 'Guest Mode'}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); }}
                      aria-label="Close navigation drawer"
                      className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 hover:bg-white/20"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* Quick Target Exam Chip inside Drawer */}
                  {targetExam && (
                    <button
                      type="button"
                      onClick={() => { playTick(); setIsDrawerOpen(false); setShowTargetPicker(true); }}
                      className="w-full px-3 py-1.5 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-[#E6BE73]/30 flex items-center justify-between gap-2 text-[11px] transition-colors"
                    >
                      <span className="flex items-center gap-1.5 font-bold text-[#F6F7FB] truncate">
                        <Target size={12} className="text-[#E6BE73] shrink-0" />
                        <span className="break-words text-left">{targetExam.name}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#E6BE73] shrink-0">Switch ›</span>
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#E6BE73] font-mono-num">
                      LVL {rankTier.level} • {rankTier.name} • {(appState.xp || 0).toLocaleString()} XP
                    </span>
                    <span className="bg-[#E6BE73]/20 text-[#F8E1A6] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 font-mono-num">
                      <Flame size={11} /> {formatCount(appState.streakDays, 'day')}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(8, rankTier.progress)}%`,
                        background: 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2CC)'
                      }}
                    />
                  </div>
                </div>

                {/* Scrollable Drawer Sections (100% Unified Platinum Sapphire / NOVA Obsidian Tokens) */}
                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                  {/* Section 1: Study Hub */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Study Hub</p>
                    {[
                      { label: 'Home Dashboard', icon: Home, active: activeTab === 'home' && !selectedExamId && !specialView, onClick: () => { playTick(); clearOverlayViews(); setActiveTab('home'); } },
                      { label: 'Practice', icon: BookOpen, active: activeTab === 'practice' && !specialView, onClick: () => { playTick(); clearOverlayViews(); setActiveTab('practice'); setSelectedExamId(targetExam.id); setExamInnerTab('mock'); } },
                      { label: `All Exams (${appState.exams.length} Govt, NEET & JEE)`, icon: Compass, active: activeTab === 'exams' && !selectedExamId && !specialView, onClick: () => { playTick(); clearOverlayViews(); setActiveTab('exams'); } },
                      { label: 'Mock Tests', icon: Play, active: Boolean(selectedExamId) && examInnerTab === 'mock', onClick: () => { playTick(); clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('mock'); } },
                      { label: 'PYQ Vault', icon: BookOpen, active: Boolean(selectedExamId) && examInnerTab === 'pyq', onClick: () => { playTick(); clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('pyq'); } },
                      { label: 'Short Notes Library', icon: FileText, active: Boolean(selectedExamId) && examInnerTab === 'notes', onClick: () => { playTick(); clearOverlayViews(); setSelectedExamId(targetExam.id); setExamInnerTab('notes'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`w-full px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={16} className="text-[var(--rk-terracotta)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.active && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 2: Power Tools & Revision */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Power Tools &amp; Revision</p>
                    {[
                      { label: 'Mistake Vault', icon: AlertTriangle, active: activeTab === 'revise' && reviseSegment === 'mistakes' && !specialView, badge: appState.mistakes.length > 0 ? String(appState.mistakes.length) : null, onClick: () => { playTick(); clearOverlayViews(); setActiveTab('revise'); setReviseSegment('mistakes'); } },
                      { label: '3D Formula Flashcards', icon: Layers, active: activeTab === 'revise' && reviseSegment === 'flashcards' && !specialView, onClick: () => { playTick(); clearOverlayViews(); setActiveTab('revise'); setReviseSegment('flashcards'); } },
                      { label: '60-Sec Speed Blitz', icon: Zap, active: specialView === 'blitz', badge: '60S', onClick: () => { playTick(); clearOverlayViews(); setSpecialView('blitz'); } },
                      { label: 'Focus Timer (Pomodoro)', icon: Timer, active: specialView === 'focus', onClick: () => { playTick(); clearOverlayViews(); setSpecialView('focus'); } }
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <button
                          key={row.label}
                          type="button"
                          onClick={row.onClick}
                          className={`w-full px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                            row.active
                              ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                              : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={16} className="text-[var(--rk-gold-ink)] shrink-0" />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.badge && (
                            <span className="rk-pill-gold text-[9px] font-mono-num font-extrabold px-2 py-0.5 rounded-full shrink-0">{row.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Section 3: Progress & Community */}
                  <div className="space-y-1">
                    <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Progress &amp; Community</p>
                    <button
                      type="button"
                      onClick={() => { playTick(); clearOverlayViews(); setActiveTab('insights'); }}
                      className={`w-full px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                        activeTab === 'insights' && !specialView
                          ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                          : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <BarChart3 size={16} className="text-[var(--rk-terracotta)] shrink-0" />
                        <span>Stats</span>
                      </span>
                      {activeTab === 'insights' && !specialView && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); handleOpenLeaderboard(); }}
                      className={`w-full px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-2 text-xs font-bold transition-colors border ${
                        specialView === 'leaderboard'
                          ? 'bg-[var(--rk-surface-2)] border-[var(--rk-border-strong)] text-[var(--rk-ink)]'
                          : 'border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Trophy size={16} className="text-[var(--rk-gold-ink)] shrink-0" />
                        <span>Weekly Rankers Leaderboard</span>
                      </span>
                      {specialView === 'leaderboard' && <span className="w-1.5 h-1.5 rounded-full bg-[var(--rk-gold)] shrink-0" />}
                    </button>
                    {pushStatus !== 'unsupported' && (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={() => { playTick(); handleTogglePushNotifications(); }}
                        className="w-full px-3 py-2.5 rounded-[14px] flex items-center justify-between gap-2 text-xs font-bold transition-colors border border-transparent text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          {pushStatus === 'subscribed' ? (
                            <Bell size={16} className="text-[var(--rk-success)] shrink-0" />
                          ) : (
                            <BellOff size={16} className="text-[var(--rk-muted)] shrink-0" />
                          )}
                          <span className="truncate">Exam &amp; Mock Alerts</span>
                        </span>
                        <span className={`text-[9px] font-mono-num font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          pushStatus === 'subscribed' ? 'pill-mint' : pushStatus === 'denied' ? 'pill-coral' : 'rk-pill-neutral'
                        }`}>
                          {pushBusy ? '...' : pushStatus === 'subscribed' ? 'ON' : pushStatus === 'denied' ? 'BLOCKED' : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Section 4: STRICTLY OWNER ONLY */}
                  {isOwner && (
                    <div className="space-y-1.5 pt-1">
                      <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--rk-muted)]">Owner Controls</p>
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          clearOverlayViews();
                          setIsAdminMode(true);
                        }}
                        className="rk-btn-primary w-full py-2.5 px-4 rounded-full text-xs flex items-center justify-center gap-2"
                      >
                        <Shield size={15} />
                        <span>Open Admin Studio</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Drawer Bottom Footer */}
                <div className="p-3.5 border-t border-[var(--rk-border)] space-y-2 shrink-0">
                  {!isInstalledPwa && !browserEnv.isInAppBrowser && (
                    <button
                      type="button"
                      onClick={() => { setIsDrawerOpen(false); handleInstallApp(); }}
                      className="rk-btn-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                    >
                      <Smartphone size={14} />
                      <span>Install RANKOS App</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleTheme(); }}
                      className="rk-btn-secondary py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      {isDark ? <Sun size={13} className="text-[#E6BE73]" /> : <Moon size={13} className="text-[#2557F5]" />}
                      <span>{isDark ? 'Light' : 'NOVA Dark'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); toggleUiLang(); }}
                      className="rk-btn-secondary py-2 px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <Globe size={13} className="text-[var(--rk-terracotta)]" />
                      <span>{uiLang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={isGuestUser ? () => handleGuestRequireSignIn({ action: 'signin' }) : handleRequestSignOut}
                    className="rk-btn-secondary w-full py-2.5 rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    {isGuestUser ? <LogIn size={14} /> : <LogOut size={14} />}
                    <span>{isGuestUser ? 'Sign In & Save Progress' : 'Sign Out'}</span>
                  </button>
                </div>
              </motion.aside>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      )}

      {/* GOOGLE ACCOUNT PICKER MODAL */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md">
          <div className="modal-pop rk-glass-modal w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => {
                playTick();
                setShowGoogleModal(false);
                setCustomEmailError('');
              }}
              className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center absolute top-4 right-4"
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 rounded-full bg-white shadow flex items-center justify-center">
                <GoogleGIcon />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">Choose an account</h3>
                <p className="text-xs text-[var(--rk-muted)]">to continue to {APP_NAME}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => { playTick(); handleLogin(OWNER_EMAIL); }}
                className="w-full p-3.5 rounded-2xl rk-btn-secondary flex items-center gap-3 text-left"
              >
                <div className="w-10 h-10 rounded-full rk-btn-primary flex items-center justify-center text-sm font-extrabold shrink-0">P</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[var(--rk-ink)] truncate">Pushpendra Singh</p>
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">Owner</span>
                  </div>
                  <p className="text-xs text-[var(--rk-muted)] truncate">{OWNER_EMAIL}</p>
                </div>
                <ChevronRight size={16} className="text-[var(--rk-muted)] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => { playTick(); handleLogin('aspirant.demo@gmail.com'); }}
                className="w-full p-3.5 rounded-2xl rk-btn-secondary flex items-center gap-3 text-left"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center text-sm font-extrabold shrink-0">A</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[var(--rk-ink)] truncate">Demo Aspirant</p>
                    <span className="pill-mint text-[10px] font-bold px-2 py-0.5 rounded-full">Student</span>
                  </div>
                  <p className="text-xs text-[var(--rk-muted)] truncate">aspirant.demo@gmail.com</p>
                </div>
                <ChevronRight size={16} className="text-[var(--rk-muted)] shrink-0" />
              </button>

              <div className="pt-3 mt-3 border-t border-[var(--rk-border)]">
                <label className="block text-xs font-semibold mb-2 text-[var(--rk-muted)]">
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
                    className="rk-input flex-1 rounded-full px-4 py-2.5 text-sm"
                  />
                  <button type="button" onClick={() => { playTick(); handleLogin(customEmailInput); }} className="rk-btn-primary px-4 py-2.5 rounded-full text-xs">
                    Continue
                  </button>
                </div>
                {customEmailError && <p className="text-xs text-[var(--rk-danger)] font-semibold mt-1.5 pl-2">{customEmailError}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CRYSTAL TARGET EXAM PICKER MODAL */}
      <UltraTargetExamModal
        open={showTargetPicker}
        exams={appState.exams}
        targetExamId={appState.targetExamId}
        userVotes={appState.userVotes[appState.user.email.toLowerCase()] || []}
        isDark={isDark}
        onClose={() => setShowTargetPicker(false)}
        onVote={handleVoteExam}
        onSelect={(exam) => {
          setAppState((prev) => ({ ...prev, targetExamId: exam.id, hasSelectedExam: true }));
          if (activeTab === 'practice' || selectedExamId) {
            setSelectedExamId(exam.id);
            setExamInnerTab('mock');
          }
          setShowTargetPicker(false);
          showToast(`Active exam set to ${exam.name}`, 'success');
        }}
      />

      {/* CRYSTAL CONFIRMATION MODAL */}
      <UltraConfirmModal
        dialog={confirmDialog}
        isDark={isDark}
        onCancel={() => setConfirmDialog(null)}
      />

      {/* DPDP COMPLIANCE: PRIVACY POLICY & TERMS MODAL */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md" onClick={() => setLegalModal(null)}>
          <div className="modal-pop rk-glass-modal w-full max-w-lg max-h-[82vh] flex flex-col p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-extrabold flex items-center gap-2 text-[var(--rk-ink)]">
                <Scale size={16} className="text-[var(--rk-terracotta)]" />
                <span>{legalModal === 'privacy' ? 'Privacy Policy (DPDP Compliant)' : 'Terms of Service'}</span>
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} aria-label="Close" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
            </div>
            <div className="overflow-y-auto text-xs leading-relaxed space-y-3 pr-1 text-[var(--rk-muted)]">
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
              <button type="button" onClick={() => setLegalModal(null)} className="rk-btn-primary px-5 py-2 text-xs">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* iOS SAFARI INSTALL GUIDE MODAL */}
      {showIosInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md" onClick={() => setShowIosInstallModal(false)}>
          <div className="modal-pop rk-glass-modal w-full max-w-sm p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold flex items-center gap-2 text-[var(--rk-ink)]">
                <Smartphone size={16} className="text-[var(--rk-terracotta)]" />
                <span>Install RANKOS on iPhone</span>
              </h3>
              <button type="button" onClick={() => setShowIosInstallModal(false)} aria-label="Close" className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
            </div>
            <ol className="text-xs space-y-2.5 list-decimal pl-4 leading-relaxed text-[var(--rk-muted)]">
              <li>Open this site in <strong>Safari</strong> browser.</li>
              <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom bar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
            </ol>
            <div className="flex justify-end pt-1">
              <button type="button" onClick={() => setShowIosInstallModal(false)} className="rk-btn-primary px-5 py-2 text-xs">Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* 3D COLLECTOR CHARACTER AVATAR SHOWCASE MODAL */}
      <UltraAvatarShowcaseModal
        open={showAvatarPicker}
        avatars={CHARACTER_AVATARS}
        currentAvatarId={appState.avatarId || 'sky_fox'}
        isDark={isDark}
        onSelect={handleSelectAvatar}
        onClose={() => setShowAvatarPicker(false)}
        CharacterAvatarComponent={CharacterAvatar}
      />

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

      {/* FLOATING BACK-TO-TOP GLASS PILL (hidden during live CBT paper) */}
      {!activeSession && <ScrollToTopPill />}

      <PassModal
        open={passModalOpen}
        onClose={() => setPassModalOpen(false)}
        appState={appState}
        isDark={isDark}
        showToast={showToast}
        onRequireSignIn={(intent) => {
          if (isGuestUser) handleGuestRequireSignIn(intent);
          else setShowGoogleModal(true);
        }}
      />

      <InstallBottomSheet
        open={installSheetOpen}
        isDark={isDark}
        isIos={isIosDevice}
        hasPrompt={installPromptReady}
        onInstall={async () => {
          await handleInstallApp();
          if (!isIosDevice) setInstallSheetOpen(false);
        }}
        onDismiss={dismissInstallSheet}
      />
      <GuestAuthSheet
        open={Boolean(guestAuthSheet)}
        reason={guestAuthSheet?.reason || 'submit'}
        isDark={isDark}
        signingIn={googleSigningIn}
        isInAppBrowser={browserEnv.isInAppBrowser}
        chromeIntentUrl={browserEnv.chromeIntentUrl}
        onGoogleSignIn={handleGoogleSignIn}
        onClose={closeGuestAuthSheet}
        GoogleGIconComponent={GoogleGIcon}
      />

      {/* APPLE DYNAMIC ISLAND ANIMATED TOAST CAPSULE */}
      <DynamicIslandToast toast={toast} isDark={isDark} />
    </div>
    </MotionConfig>
    </AppStateProvider>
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
  onNotify,
  registerBackHandler,
  onBackDepthChange
}) {
  // Drill-down folder navigation states (null = root!)
  const [pyqFolder, setPyqFolder] = useState(innerTab === 'pyq' ? initialFolder : null); // null | 'full' | 'subject'
  const [pyqSubject, setPyqSubject] = useState(null);
  const [pyqYear, setPyqYear] = useState('All');

  const [mockFolder, setMockFolder] = useState(innerTab === 'mock' ? (initialFolder || 'chapter') : null); // null | 'full' | 'chapter' | 'sectional'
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
      setMockFolder((current) => initialFolder || current || 'chapter');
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
    if (low.includes('reason')) return { pill: 'rk-pill-gold', bar: 'from-[#B88830] to-[#E6BE73]', iconBg: 'rk-pill-gold' };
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
            {summary.attempted && summary.bestAttempt && (
              <span className="rk-pill-gold font-mono-num rk-caption font-bold px-2.5 py-0.5 rounded-[12px] inline-flex items-center gap-1 shrink-0">
                <Check size={11} strokeWidth={3} />
                <span>
                  {Number.isFinite(Number(summary.bestAttempt.score)) ? Number(summary.bestAttempt.score) : '—'}
                  /
                  {Number.isFinite(Number(summary.bestAttempt.maxScore)) ? Number(summary.bestAttempt.maxScore) : '—'}
                  {typeof summary.bestPct === 'number' && Number.isFinite(summary.bestPct) ? ` (${summary.bestPct}%)` : ''}
                </span>
              </span>
            )}
          </div>
          <h3 className="rk-body-lg font-bold leading-snug">{cleanTitle}</h3>
          <p className="font-mono-num rk-caption text-[var(--rk-muted)]">
            {formatCount(getTestQuestionCount(test), 'question', 'questions')} · {test.duration_minutes}m · +{mk.positive} / {mk.negative > 0 ? `-${mk.negative}` : '0'}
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
                onClick={() => { playTick(); onViewAttempt && onViewAttempt(summary.latestAttempt); }}
                className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5"
              >
                <BarChart3 size={14} className="text-[var(--rk-action-ink)]" />
                <span>Analysis</span>
              </button>
              <button
                type="button"
                onClick={() => { playTick(); onStartTest(test, 'practice'); }}
                className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold"
              >
                Practice
              </button>
              <button
                type="button"
                onClick={() => { playTick(); onStartTest(test, 'timed'); }}
                className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Re-attempt</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { playTick(); onStartTest(test, 'practice'); }} className="rk-btn-secondary min-h-[44px] px-4 rounded-full rk-caption font-bold">
                Practice
              </button>
              <button type="button" onClick={() => { playTick(); onStartTest(test, 'timed'); }} className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold flex items-center gap-1.5">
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
          <span className="pill-ice text-[10px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">{badge}</span>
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

            const isLive = liveCount > 0;
            const plannedTotal = s.chapters.length * 5;
            return (
              <motion.button
                key={s.name}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={RK_SPRINGS.tap}
                onClick={() => {
                  playTick();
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
                className={`rk-crystal-block p-4 sm:p-5 text-left flex flex-col justify-between gap-3 relative overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rk-terracotta)] ${
                  isLive ? '' : 'opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                      isLive ? 'pill-mint' : 'rk-pill-neutral'
                    }`}
                  >
                    {isLive
                      ? isMockMode
                        ? `LIVE · ${formatCount(liveCount, 'Set')}`
                        : `LIVE · ${liveCount}/${s.chapters.length}`
                      : 'Coming Soon'}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-[var(--rk-muted)] whitespace-nowrap shrink-0">
                    {s.marks}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[15px] sm:text-base font-extrabold text-[var(--rk-ink)] truncate">
                    {s.name}
                  </h3>
                  <p className="text-[11px] font-medium mt-0.5 truncate text-[var(--rk-muted)]">
                    {formatCount(s.chapters.length, 'Chapter')} · {formatCount(highCount, 'High-Yield chapter')}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                    {pct > 0 && (
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(6, pct)}%`,
                          background: isDark
                            ? 'linear-gradient(90deg, #B88830, #E6BE73)'
                            : 'linear-gradient(90deg, #0B1221, #2557F5)'
                        }}
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num font-bold">
                    <span className={isLive ? 'text-[var(--rk-ink-soft)]' : 'text-[var(--rk-muted)]'}>
                      {isMockMode
                        ? isLive
                          ? `${doneCount}/${liveCount} Done`
                          : `${formatCount(plannedTotal, 'Set')} Syllabus`
                        : isLive
                          ? `${formatCount(liveCount, 'Note')} Ready`
                          : `${formatCount(s.chapters.length, 'Chapter')} Syllabus`}
                    </span>
                    <ChevronRight size={13} className="text-[var(--rk-muted)] shrink-0" />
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
    <div className="space-y-4 sm:space-y-5">
      {/* Ultra Pro Max Exam Cockpit Header — Single Clean Non-Wrapping Row on Mobile */}
      <div className="rk-surface p-3.5 sm:p-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => { playTick(); onBack(); }}
            aria-label="Back to exams"
            className="rk-btn-secondary w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[17px] sm:text-2xl font-extrabold tracking-tight text-[var(--rk-ink)] break-words leading-tight">
                {exam.name}
              </h1>
              <span className="pill-mint text-[9px] sm:text-[10px] font-mono-num font-extrabold uppercase px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                {exam.status}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-[var(--rk-muted)] mt-0.5 leading-relaxed break-words">
              {chapterRegistry?.patternTag || exam.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--rk-muted)]">Paper Mastery</p>
            <p className="font-mono-num text-xs font-extrabold text-[var(--rk-ink)] mt-0.5">
              {completedExamTestsCount} / {tests.length} Completed
            </p>
          </div>
          <div className="flex flex-col items-center">
            <AnimatedProgressRing percentage={examCompletionPct} size={52} strokeWidth={4.5} isDark={isDark} label="" />
            <span className="sm:hidden font-mono-num text-[9px] font-bold text-[var(--rk-muted)] mt-0.5">
              {completedExamTestsCount}/{tests.length}
            </span>
          </div>
        </div>
      </div>

      {/* Practice cockpit segments: Chapters | PYQs | Full Mocks */}
      <div className="rk-surface-sunken p-1.5 rounded-full grid grid-cols-3 gap-1 w-full max-w-lg border border-[var(--rk-border)]">
        {[
          { id: 'chapter', label: `Chapters (${chapterMocks.length})` },
          { id: 'pyq', label: `PYQs (${pyqTests.length})` },
          { id: 'full', label: `Full Mocks (${fullMocks.length})` }
        ].map((tab) => {
          const active = tab.id === 'pyq' ? innerTab === 'pyq' : innerTab === 'mock' && mockFolder === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playTick();
                if (tab.id === 'pyq') setInnerTab('pyq');
                else {
                  setInnerTab('mock');
                  setMockFolder(tab.id);
                  setMockSubject(null);
                  setMockChapterSlug(null);
                }
              }}
              className={`rk-tab-transition relative py-2.5 px-1 rounded-full text-[11px] sm:text-sm font-bold whitespace-nowrap ${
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

      {/* Spring-Sliding Drill-Down Stage: Mocks | PYQs | Notes */}
      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${innerTab}|${mockFolder || ''}|${mockSubject || ''}|${mockChapterSlug || ''}|${pyqFolder || ''}|${pyqSubject || ''}|${noteSubject || ''}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      >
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
                      {chapterRegistry ? formatCount(totalRegistryChapters, 'Chapter') : `${formatCount(chapterMocks.length, 'Set')} Live`}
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
                        ? `${formatCount(chapterMocks.length, 'Set')} Live · ${countAttemptedIn(chapterMocks)} Done`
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
                  className={`rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 focus:outline-none ${
                    fullMocks.length === 0 ? 'opacity-85' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl pill-ice flex items-center justify-center shrink-0">
                      <Target size={22} />
                    </div>
                    <span
                      className={`text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full ${
                        fullMocks.length > 0 ? 'pill-mint' : 'rk-pill-neutral'
                      }`}
                    >
                      {fullMocks.length > 0
                        ? `${fullMocks.length} ${fullMocks.length === 1 ? 'Mock Live' : 'Mocks Live'}`
                        : 'Coming Soon'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Full-Length Mocks</h3>
                    <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                      Complete 120-Q exam simulation on latest pattern
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold pt-2.5 border-t border-[var(--rk-border)]">
                    <span className={fullMocks.length > 0 ? 'text-[var(--rk-success-ink)]' : 'text-[var(--rk-muted)]'}>
                      {fullMocks.length > 0
                        ? `${countAttemptedIn(fullMocks)}/${fullMocks.length} Attempted`
                        : 'In Production · Chapter Mocks Live'}
                    </span>
                    <ChevronRight size={15} className="text-[var(--rk-muted)]" />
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
                <div className="rk-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--rk-ink)]">Explore Chapter Syllabus or Practice Official PYQs</p>
                    <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                      {pyqTests.length} official PYQs are already live in the PYQs tab.
                    </p>
                  </div>
                  <button type="button" onClick={() => { playTick(); setInnerTab('pyq'); }} className="rk-btn-primary px-4 py-2 rounded-full text-xs shrink-0">
                    Open PYQs →
                  </button>
                </div>
              )}
            </>
          )}

          {/* Inside Full-Length Mocks */}
          {mockFolder === 'full' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button type="button" onClick={() => { playTick(); setMockFolder(null); }} className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                  <ChevronLeft size={14} />
                  <span>Mock Folders</span>
                </button>
                <span className={`font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full ${fullMocks.length > 0 ? 'pill-mint' : 'rk-pill-neutral'}`}>
                  {fullMocks.length > 0 ? `${fullMocks.length} Live` : 'Coming Soon'}
                </span>
              </div>
              {fullMocks.length > 0 ? (
                <div className="space-y-3">{fullMocks.map((t) => renderTestCard(t, true))}</div>
              ) : (
                <div className="rk-surface p-7 sm:p-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl rk-surface-sunken flex items-center justify-center text-[var(--rk-muted)]">
                    <Target size={22} />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-extrabold text-[var(--rk-ink)]">Full-Length Mocks Arriving Soon</p>
                    <p className="text-xs text-[var(--rk-muted)] max-w-sm mx-auto">
                      Practice live Chapter-wise Mocks or Official Past Papers while full 120-Q simulations are being finalized.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button type="button" onClick={() => { playTick(); setMockFolder('chapter'); }} className="rk-btn-primary px-4 py-2 rounded-full text-xs">
                      Open Chapter Mocks
                    </button>
                    <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                      <Bell size={13} /> Notify me
                    </button>
                    {pyqTests.length > 0 && (
                      <button type="button" onClick={() => { playTick(); setMockFolder(null); setInnerTab('pyq'); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs">
                        Official PYQs ({pyqTests.length})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 1: CHAPTER-WISE MOCKS -> SUBJECT GRID */}
          {mockFolder === 'chapter' && !mockSubject && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setMockFolder(null); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  <ChevronLeft size={14} />
                  <span>Mock Folders</span>
                </button>
                {chapterMocks.length > 0 && (
                  <span className="pill-mint font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0">
                    {countAttemptedIn(chapterMocks)}/{chapterMocks.length} Done
                  </span>
                )}
              </div>

              {chapterRegistry ? (
                renderRegistrySubjectGrid('mock')
              ) : dynamicMockSubjectGroups.length > 0 ? (
                <>
                  <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                    <input
                      type="search"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder="Search subjects or chapter sets..."
                      className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {dynamicMockSubjectGroups.filter((g) => !chapterSearch.trim() || g.subject.toLowerCase().includes(chapterSearch.trim().toLowerCase())).map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <button
                        key={g.subject}
                        type="button"
                        onClick={() => { playTick(); setMockSubject(g.subject); }}
                        className="rk-crystal-block p-4 text-left space-y-2.5 focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="pill-mint font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-[var(--rk-muted)]" />
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] break-words">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                            {pct > 0 && (
                              <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${Math.max(6, pct)}%` }} />
                            )}
                          </div>
                          <p className="font-mono-num text-[10px] font-bold text-[var(--rk-muted)]">
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {dynamicMockSubjectGroups.filter((g) => !chapterSearch.trim() || g.subject.toLowerCase().includes(chapterSearch.trim().toLowerCase())).length === 0 && (
                  <div className="rk-surface p-7 text-center text-xs text-[var(--rk-muted)]">No subjects match that search.</div>
                )}
                </>
              ) : (
                <div className="rk-surface p-8 text-center space-y-2">
                  <p className="font-display text-sm font-extrabold text-[var(--rk-ink)]">No Chapter-wise Tests published yet</p>
                  <p className="text-xs text-[var(--rk-muted)]">Upload a 5-Set Chapter JSON bundle from Admin Studio.</p>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 2: FIXED WEIGHTAGE-WISE CHAPTER LIST INSIDE SELECTED SUBJECT */}
          {mockFolder === 'chapter' && mockSubject && !mockChapterSlug && activeMockSubjObj && (() => {
            const st = getSubjectAccent(activeMockSubjObj.name);
            const subjTests = chapterMocks.filter((t) => normalizeChapterKey(t.subject) === normalizeChapterKey(activeMockSubjObj.name));
            const subjDone = countAttemptedIn(subjTests);
            const subjPct = Math.round((subjDone / Math.max(1, subjTests.length || activeMockSubjObj.chapters.length * 5)) * 100);
            const q = chapterSearch.trim().toLowerCase();
            const priorityRank = { High: 0, Medium: 1, Low: 2 };
            const filteredChapters = activeMockSubjObj.chapters
              .map((ch, idx) => ({ ...ch, num: idx + 1 }))
              .filter((ch) => (chapterPriorityFilter === 'All' ? true : ch.priority === chapterPriorityFilter))
              .filter((ch) => !q || ch.name.toLowerCase().includes(q) || ch.focus.toLowerCase().includes(q))
              .sort((a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9) || a.num - b.num);
            const hiCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'High').length;
            const medCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Medium').length;
            const lowCount = activeMockSubjObj.chapters.filter((c) => c.priority === 'Low').length;

            return (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => { playTick(); setMockSubject(null); setChapterPriorityFilter('All'); setChapterSearch(''); }}
                    className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                  >
                    <ChevronLeft size={14} />
                    <span>Subjects</span>
                  </button>
                  <span className="rk-pill-gold font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full">
                    {activeMockSubjObj.name} · {activeMockSubjObj.marks}
                  </span>
                </div>

                {/* Subject Overview Banner */}
                <div className="navy-card p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider truncate">
                        {activeMockSubjObj.part} · {activeMockSubjObj.level}
                      </p>
                      <h2 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5 truncate">
                        {activeMockSubjObj.name} ({activeMockSubjObj.chapters.length} Ch)
                      </h2>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-sm font-extrabold text-emerald-300">
                        {subjTests.length > 0 ? `${formatCount(subjTests.length, 'Set')} Live` : 'Syllabus Ready'}
                      </p>
                      <p className="font-mono-num text-[10px] text-slate-300">{subjDone} Done · 5 Sets/Chapter</p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    {subjPct > 0 && (
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
                        style={{ width: `${Math.max(4, subjPct)}%` }}
                      />
                    )}
                  </div>
                </div>

                {/* Search + Weightage Priority Filter */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                    <input
                      type="text"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder={`Search ${activeMockSubjObj.name} chapters or topics...`}
                      className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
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
                        onClick={() => { playTick(); setChapterPriorityFilter(f.id); }}
                        className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all ${
                          chapterPriorityFilter === f.id ? 'rk-btn-primary' : 'rk-btn-secondary'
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
                              className={`rk-caption font-bold px-2.5 py-0.5 rounded-[12px] whitespace-nowrap ${
                                isHigh ? 'pill-coral' : isLow ? 'rk-pill-neutral' : 'pill-ice'
                              }`}
                            >
                              {isHigh ? 'High Weightage' : ch.priority}
                            </span>
                            <span className="font-mono-num rk-caption font-bold px-2 py-0.5 rounded-[12px] rk-pill-gold whitespace-nowrap">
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
                                          ? 'bg-[var(--rk-action)] text-[var(--rk-action-text)] border-[var(--rk-action)]'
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
              <button type="button" onClick={() => { playTick(); setMockSubject(null); }} className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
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
                    onClick={() => { playTick(); setMockChapterSlug(null); }}
                    className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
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
                    <span className="bg-[#E6BE73]/20 text-[#FAEAAC] font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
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
                                ? 'bg-[var(--rk-action)] text-[var(--rk-action-text)] border-[var(--rk-action)]'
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
              <div className="flex items-center justify-between gap-2">
                <button type="button" onClick={() => { playTick(); setMockFolder(null); }} className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5">
                  <ChevronLeft size={14} />
                  <span>Mock Folders</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {sectionalMocks.length} Sets
                </span>
              </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(() => {
                const fullDone = countAttemptedIn(fullPyqTests);
                const fullPct = fullPyqTests.length > 0 ? Math.round((fullDone / fullPyqTests.length) * 100) : 0;
                const subjDone = countAttemptedIn(subjectWisePyqTests);
                const subjPct = subjectWisePyqTests.length > 0 ? Math.round((subjDone / subjectWisePyqTests.length) * 100) : 0;
                return (
                  <>
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { playTick(); setPyqFolder('full'); }}
                      className={`rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 focus:outline-none ${fullPyqTests.length === 0 ? 'opacity-80' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-[16px] rk-btn-primary flex items-center justify-center shrink-0">
                          <FolderOpen size={22} />
                        </div>
                        <span className={`text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full ${fullPyqTests.length > 0 ? 'pill-mint' : 'rk-pill-neutral'}`}>
                          {fullPyqTests.length > 0 ? `${fullPyqTests.length} ${fullPyqTests.length === 1 ? 'Paper' : 'Papers'}` : 'Coming Soon'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">Full PYQ Papers</h3>
                        <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                          Complete official shift papers ({fullPyqYears.length > 2 ? `${fullPyqYears[fullPyqYears.length - 1]}–${fullPyqYears[1]}` : 'Official PYQs'})
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2.5 border-t border-[var(--rk-border)]">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={fullPyqTests.length > 0 ? 'text-[var(--rk-success-ink)] font-mono-num' : 'text-[var(--rk-muted)]'}>
                            {fullPyqTests.length > 0 ? `${fullDone}/${fullPyqTests.length} Completed` : 'Uploading Soon'}
                          </span>
                          <ChevronRight size={15} className="text-[var(--rk-muted)]" />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                          {fullPct > 0 && (
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(6, fullPct)}%`,
                                background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)'
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { playTick(); setPyqFolder('subject'); }}
                      className={`rk-crystal-block p-5 text-left flex flex-col justify-between gap-4 focus:outline-none ${subjectWisePyqTests.length === 0 ? 'opacity-80' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-12 h-12 rounded-[16px] rk-pill-terracotta flex items-center justify-center shrink-0">
                          <Folder size={22} />
                        </div>
                        <span className={`text-[11px] font-mono-num font-extrabold px-2.5 py-1 rounded-full ${subjectWisePyqTests.length > 0 ? 'rk-pill-terracotta' : 'rk-pill-neutral'}`}>
                          {subjectWisePyqTests.length > 0 ? `${subjectWisePyqTests.length} ${subjectWisePyqTests.length === 1 ? 'Set' : 'Sets'}` : 'Coming Soon'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">Subject-wise PYQs</h3>
                        <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                          {pyqSubjectGroups.length > 0 ? `${pyqSubjectGroups.length} Subjects · Focused sectional sets` : 'Focused sectional sets by subject'}
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2.5 border-t border-[var(--rk-border)]">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={subjectWisePyqTests.length > 0 ? 'text-[var(--rk-success-ink)] font-mono-num' : 'text-[var(--rk-muted)]'}>
                            {subjectWisePyqTests.length > 0 ? `${subjDone}/${subjectWisePyqTests.length} Completed` : 'Uploading Soon'}
                          </span>
                          <ChevronRight size={15} className="text-[var(--rk-muted)]" />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                          {subjPct > 0 && (
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(6, subjPct)}%`,
                                background: isDark ? 'linear-gradient(90deg, #B88830, #E6BE73)' : 'linear-gradient(90deg, #0B1221, #2557F5)'
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </motion.button>
                  </>
                );
              })()}
            </div>
          )}

          {pyqFolder === 'full' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setPyqFolder(null); setPyqYear('All'); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>PYQ Folders</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(fullPyqTests)}/{fullPyqTests.length} Done
                </span>
              </div>

              {fullPyqYears.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {fullPyqYears.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => { playTick(); setPyqYear(y); }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                        pyqYear === y ? 'rk-btn-primary' : 'rk-btn-secondary'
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
                  <div className="rk-surface p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[var(--rk-muted)]">No full PYQ papers found for this year.</p>
                    <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                      <Bell size={13} /> Notify me
                    </button>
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
                  onClick={() => { playTick(); setPyqFolder(null); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>PYQ Folders</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  {countAttemptedIn(subjectWisePyqTests)}/{subjectWisePyqTests.length} Done
                </span>
              </div>

              {pyqSubjectGroups.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pyqSubjectGroups.map((g) => {
                    const st = getSubjectAccent(g.subject);
                    const pct = Math.round((g.doneCount / Math.max(1, g.items.length)) * 100);
                    return (
                      <motion.button
                        key={g.subject}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => { playTick(); setPyqSubject(g.subject); }}
                        className="rk-crystal-block p-4 text-left space-y-2.5 focus:outline-none"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`${st.pill} font-mono-num text-[10px] font-extrabold px-2.5 py-0.5 rounded-full`}>
                            {g.items.length} {g.items.length === 1 ? 'Set' : 'Sets'}
                          </span>
                          <ChevronRight size={14} className="text-[var(--rk-muted)]" />
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] truncate">{g.subject}</h3>
                        <div className="space-y-1">
                          <div className="w-full h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                            {pct > 0 && (
                              <div className={`h-full rounded-full bg-gradient-to-r ${st.bar}`} style={{ width: `${Math.max(6, pct)}%` }} />
                            )}
                          </div>
                          <p className="font-mono-num text-[10px] font-bold text-[var(--rk-muted)]">
                            {g.doneCount}/{g.items.length} Done
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <div className="rk-surface p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl pill-violet mx-auto flex items-center justify-center">
                    <Folder size={20} />
                  </div>
                  <p className="font-display text-sm font-extrabold text-[var(--rk-ink)]">No Subject-wise PYQs uploaded yet</p>
                  <p className="text-xs max-w-xs mx-auto text-[var(--rk-muted)]">
                    Subject-wise PYQ sets for {exam.name} will appear here once published from Admin Studio.
                  </p>
                  <button type="button" onClick={() => { playTick(); onNotify?.(); }} className="rk-btn-secondary px-4 py-2 rounded-full text-xs inline-flex items-center gap-1.5">
                    <Bell size={13} /> Notify me
                  </button>
                </div>
              )}
            </div>
          )}

          {pyqFolder === 'subject' && pyqSubject && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { playTick(); setPyqSubject(null); }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <ChevronLeft size={14} />
                  <span>{pyqSubject} PYQs</span>
                </button>
                <span className="pill-mint font-mono-num text-[11px] font-extrabold px-2.5 py-1 rounded-full">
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
                <div className="rk-surface p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[var(--rk-ink)] truncate">
                      Chapter-wise Short Notes ({formatCount(totalRegistryChapters, 'chapter')})
                    </p>
                    <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                      Formula sheets, 10s tricks &amp; exam traps synced with syllabus
                    </p>
                  </div>
                  <span className="pill-mint font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0">
                    {formatCount(notes.length, 'note')} Live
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
                      onClick={() => { playTick(); setNoteSubject(null); setNotePriorityFilter('All'); setNoteSearch(''); }}
                      className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
                    >
                      <ChevronLeft size={14} />
                      <span>All Subjects</span>
                    </button>
                    <span className="rk-pill-gold font-mono-num text-[11px] font-extrabold px-3 py-1 rounded-full">
                      {activeNoteSubjObj.name} · {liveNotesCount}/{activeNoteSubjObj.chapters.length} Live
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rk-muted)]" />
                      <input
                        type="text"
                        value={noteSearch}
                        onChange={(e) => setNoteSearch(e.target.value)}
                        placeholder={`Search ${activeNoteSubjObj.name} chapter notes...`}
                        className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {['All', 'High', 'Medium', 'Low'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { playTick(); setNotePriorityFilter(f); }}
                          className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-all ${
                            notePriorityFilter === f ? 'rk-btn-primary' : 'rk-btn-secondary'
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
                          className={`rk-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            ch.note ? 'border-l-[3px] border-l-[var(--rk-success)]' : 'opacity-80'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-num text-[11px] font-bold text-[var(--rk-muted)]">{String(ch.num).padStart(2, '0')}</span>
                              <span className={`${pri.cls} text-[10px] font-extrabold px-2 py-0.5 rounded-full`}>{pri.label}</span>
                              {ch.cls && (
                                <span className="rk-pill-neutral text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  Class {ch.cls}
                                </span>
                              )}
                              <span className="rk-pill-gold font-mono-num text-[10px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap">{ch.pyqs}</span>
                            </div>
                            <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--rk-ink)] leading-snug">{ch.name}</h3>
                            <p className="text-[11px] text-[var(--rk-muted)] line-clamp-1">
                              {ch.note ? `${formatCount(ch.note.sections.length, 'revision card')} · ${formatCount(ch.note.estimated_read_mins, 'min')} read` : `Focus: ${ch.focus}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {ch.note ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => { playChime(); onToggleBookmark(ch.note.id); }}
                                  className={`w-9 h-9 rounded-full flex items-center justify-center ${isBookmarked ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                                  aria-label="Bookmark chapter"
                                >
                                  {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { playTick(); setActiveNoteId(ch.note.id); }}
                                  className="rk-btn-primary px-4 py-2 rounded-full text-xs flex items-center gap-1.5"
                                >
                                  <span>Read Notes</span>
                                  <ArrowRight size={13} />
                                </button>
                              </>
                            ) : (
                              <span className="rk-pill-neutral px-3 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1">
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
                <div key={note.id} className="rk-crystal-block p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">{note.subject}</span>
                      <button type="button" onClick={() => { playChime(); onToggleBookmark(note.id); }} className="text-[var(--rk-terracotta)]" aria-label="Bookmark chapter">
                        {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                      </button>
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">{note.chapter}</h3>
                    <p className="text-xs text-[var(--rk-muted)] mt-1">{note.sections.length} key sections · {note.estimated_read_mins} min read</p>
                  </div>
                  <button type="button" onClick={() => { playTick(); setActiveNoteId(note.id); }} className="rk-btn-primary w-full py-2.5 rounded-full text-xs flex items-center justify-center gap-1.5">
                    <span>Open Revision Cards</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
            {notes.length === 0 && <div className="rk-surface p-8 text-center text-sm font-semibold text-[var(--rk-muted)] sm:col-span-2">No short notes published yet.</div>}
          </div>
        )
      )}
      </motion.div>
      </AnimatePresence>
    </div>
  );
}
// ================================================================
