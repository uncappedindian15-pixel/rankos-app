import { useEffect, useMemo, useState } from 'react';
import { m, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, Download, LayoutGrid, List, RotateCcw, Smartphone, Target, XCircle } from 'lucide-react';
import { AnimatedProgressRing } from '../../design-system/primitives.jsx';
import { playChime, playSoftTap, playTick } from '../../shared/sound.js';
import { dbService, APP_CONFIG, isUuid } from '../../services/backend';
import { isFreeTest } from '../../core/testAccess.js';
import { QuestionFigure, RichMathText, getBilingualText } from '../../shared/content.jsx';
import { extractQuestionSubject, getEffectiveMarking, formatCount } from '../../shared/testUtils';
import { timeBuckets as computeTimeBuckets, chapterRadar as computeRadar, cutoffVerdict, overtimeThresholdSec, TIME_BUCKET_META } from '../../core/rank.js';
import { fetchTestRankStats } from '../../data/rankService.js';
import { questionKey } from '../../core/progress.js';
import { getExamById } from '../../core/exams.js';

function ordinalSuffix(n) {
  const v = Math.abs(Math.round(Number(n) || 0)) % 100;
  if (v >= 11 && v <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][Math.min(3, Math.abs(Math.round(Number(n) || 0)) % 10)] || 'th';
}
function fmtDuration(sec) {
  const s = Math.round(Number(sec) || 0);
  if (s <= 0) return '—';
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`;
}

const RK_SPRINGS = {
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

const EMPTY_RECORD = Object.freeze({});

function reviewOptions(question, lang) {
  const options = question?.options;
  if (Array.isArray(options)) return options;
  return options?.[lang] || options?.en || [];
}

export function ScorecardScreen({ attempt = {}, test: testProp = null, isDark, contentLang = 'en', mistakes = [], onToggleMistake, onBack, onRetake, RankConduitComponent, userId = null, onJumpToChapterBlocks }) {
  const RankConduit = RankConduitComponent;
  const attemptTestId = attempt?.testId || attempt?.test_id || '';
  const attemptDbId = attempt?.attemptDbId || (isUuid(attempt?.id) ? attempt.id : null);
  const attemptClientId = attempt?.clientId || attempt?.client_attempt_id
    || (typeof attempt?.id === 'string' && attempt.id.startsWith('att_') ? attempt.id : null);
  const hasTestMetadata = Boolean(testProp && typeof testProp === 'object');
  // A historical attempt remains reviewable through the ownership RPC after its
  // paper becomes paid. Derive display metadata without inventing access flags.
  const test = useMemo(() => ({
    ...(hasTestMetadata ? testProp : {}),
    id: testProp?.id || attemptTestId,
    exam_id: testProp?.exam_id || testProp?.examId || attempt?.examId || '',
    title: testProp?.title || attempt?.testTitle || 'Attempt review',
    subject: testProp?.subject || attempt?.subject || 'General',
    total_questions: testProp?.total_questions || attempt?.questionCount || null,
    positive_marks: testProp?.positive_marks ?? attempt?.marksPositive ?? null,
    negative_marks: testProp?.negative_marks ?? attempt?.marksNegative ?? null,
  }), [testProp, hasTestMetadata, attemptTestId, attempt]);
  const [filter, setFilter] = useState('All');
  const [lang, setLang] = useState(contentLang === 'hi' ? 'hi' : 'en');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [rankStats, setRankStats] = useState(null);
  const [reattemptOpen, setReattemptOpen] = useState({});
  const [reattemptPicks, setReattemptPicks] = useState({});

  useEffect(() => {
    setLang(contentLang === 'hi' ? 'hi' : 'en');
  }, [contentLang]);

  // Official 1st-attempt field stats (§8.5 RPC) — null until migrated; UI stays honest.
  useEffect(() => {
    let alive = true;
    if (!test?.id) return undefined;
    fetchTestRankStats(test.id).then((s) => { if (alive) setRankStats(s); });
    return () => { alive = false; };
  }, [test?.id]);
  const toMetric = (value, fallback = 0) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  };
  const score = toMetric(attempt?.score);
  const maxScore = Math.max(0, toMetric(attempt?.maxScore));
  const correct = Math.max(0, toMetric(attempt?.correct));
  const wrong = Math.max(0, toMetric(attempt?.wrong));
  const skipped = Math.max(0, toMetric(attempt?.skipped));
  const accuracy = Math.min(100, Math.max(0, toMetric(attempt?.accuracy)));
  const avgTimeSec = Math.max(0, toMetric(attempt?.avgTimeSec));
  const answers = attempt?.answers || EMPTY_RECORD;
  const questionTimes = attempt?.questionTimes || EMPTY_RECORD;
  const rawScorePct = Number(attempt?.scorePct);
  const scorePct = Math.min(100, Math.max(0,
    Number.isFinite(rawScorePct) ? rawScorePct : maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
  ));

  const handleShareScorecard = () => {
    try {
      playChime();
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 620;
      const ctx = c.getContext('2d');

      // Deep NOVA Obsidian background
      const bgGrad = ctx.createLinearGradient(0, 0, 1080, 620);
      bgGrad.addColorStop(0, '#070910');
      bgGrad.addColorStop(0.55, '#0F1422');
      bgGrad.addColorStop(1, '#090D18');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 620);

      // Ambient Champagne Gold + Sapphire Studio Halos
      const goldHalo = ctx.createRadialGradient(890, 140, 20, 890, 140, 340);
      goldHalo.addColorStop(0, 'rgba(230, 190, 115, 0.22)');
      goldHalo.addColorStop(1, 'rgba(230, 190, 115, 0)');
      ctx.fillStyle = goldHalo;
      ctx.fillRect(0, 0, 1080, 620);

      const blueHalo = ctx.createRadialGradient(160, 520, 20, 160, 520, 320);
      blueHalo.addColorStop(0, 'rgba(59, 123, 255, 0.14)');
      blueHalo.addColorStop(1, 'rgba(59, 123, 255, 0)');
      ctx.fillStyle = blueHalo;
      ctx.fillRect(0, 0, 1080, 620);

      // Brushed Metallic Gold Outer Frame
      ctx.strokeStyle = 'rgba(230, 190, 115, 0.36)';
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
      ctx.fillText('RankVolt  •  PERFORMANCE TROPHY', 114, 82);

      // Top-Right Percentile Pill
      const estBand = scorePct >= 90 ? 'TOP 1% PACE' : scorePct >= 80 ? 'TOP 5% ZONE' : scorePct >= 68 ? 'TOP 15% PACE' : `${scorePct}% SCORE`;
      ctx.fillStyle = 'rgba(230, 190, 115, 0.12)';
      ctx.fillRect(838, 52, 184, 38);
      ctx.strokeStyle = 'rgba(230, 190, 115, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(838, 52, 184, 38);
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(estBand, 864, 77);

      // Test Title
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText((attempt.testTitle || 'Mock Test').slice(0, 42), 58, 152);

      // 4 Sculpted Crystal Telemetry Cards
      const cards = [
        { label: 'FINAL SCORE', val: `${score} / ${maxScore}`, accent: '#FAF8F4' },
        { label: 'PERCENTAGE', val: `${scorePct}%`, accent: '#E6BE73' },
        { label: 'ACCURACY', val: `${accuracy}%`, accent: '#34D399' },
        { label: 'AVG SPEED', val: `${avgTimeSec}s / Q`, accent: '#60A5FA' }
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
      const totalC = Math.max(1, (correct || 0) + (wrong || 0) + (skipped || 0));
      const barW = 964;
      const wCorrect = Math.round(((correct || 0) / totalC) * barW);
      const wWrong = Math.round(((wrong || 0) / totalC) * barW);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(58, 416, barW, 12);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(58, 416, wCorrect, 12);
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(58 + wCorrect, 416, wWrong, 12);

      // Breakdown Stats + Footer
      ctx.fillStyle = '#D1D7E3';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(`Correct: ${correct}    •    Wrong: ${wrong}    •    Skipped: ${skipped}`, 58, 476);

      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`Practice free CBT Mocks & PYQs at ${window.location.host}`, 58, 548);

      const url = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `rankvolt-trophy-${Date.now()}.png`;
      a.click();
    } catch {}
  };

  const handleShareStatus = () => {
    try {
      playChime();
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      const examName = String(test?.examName || test?.exam_id || attempt.examId || 'RankVolt Exam').replace(/[-_]/g, ' ');
      const deepLink = `${window.location.origin}/exam/${encodeURIComponent(test?.exam_id || attempt.examId || 'exams')}`;
      const fastest = subjectBreakdown
        .filter((subject) => subject.avgSec !== null && subject.attempted > 0)
        .sort((a, b) => a.avgSec - b.avgSec)[0];
      const fastestSubject = fastest?.subject || test?.subject || 'All subjects';
      const scoreValue = `${score} / ${maxScore}`;

      const background = ctx.createLinearGradient(0, 0, 1080, 1920);
      background.addColorStop(0, '#070910');
      background.addColorStop(0.48, '#0F1422');
      background.addColorStop(1, '#06080F');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 1080, 1920);
      const goldHalo = ctx.createRadialGradient(840, 300, 20, 840, 300, 560);
      goldHalo.addColorStop(0, 'rgba(230, 190, 115,0.22)');
      goldHalo.addColorStop(1, 'rgba(230, 190, 115,0)');
      ctx.fillStyle = goldHalo;
      ctx.fillRect(0, 0, 1080, 1920);
      const sapphireHalo = ctx.createRadialGradient(170, 1500, 30, 170, 1500, 520);
      sapphireHalo.addColorStop(0, 'rgba(59, 123, 255,0.18)');
      sapphireHalo.addColorStop(1, 'rgba(59, 123, 255,0)');
      ctx.fillStyle = sapphireHalo;
      ctx.fillRect(0, 0, 1080, 1920);

      ctx.strokeStyle = 'rgba(230, 190, 115,0.36)';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, 1020, 1860);
      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('RankVolt  •  PERFORMANCE TROPHY', 72, 112);
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 56px sans-serif';
      ctx.fillText(examName.slice(0, 24), 72, 255);
      ctx.fillStyle = '#C3CBE0';
      ctx.font = '28px sans-serif';
      ctx.fillText('Your next rank starts with this attempt.', 72, 315);

      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fillRect(72, 410, 936, 410);
      ctx.strokeStyle = 'rgba(230, 190, 115,0.28)';
      ctx.strokeRect(72, 410, 936, 410);
      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('SCORE', 120, 485);
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 92px sans-serif';
      ctx.fillText(`${scorePct}%`, 120, 610);
      ctx.fillStyle = '#C5D2E8';
      ctx.font = 'bold 29px sans-serif';
      ctx.fillText(scoreValue, 120, 680);
      ctx.fillStyle = '#9BA3B5';
      ctx.font = '24px sans-serif';
      ctx.fillText('Keep climbing — every review compounds.', 120, 742);

      const metrics = [
        ['ACCURACY', `${accuracy || 0}%`],
        ['FASTEST SUBJECT', String(fastestSubject).slice(0, 18)],
        ['CORRECT', `${correct || 0}`],
        ['WRONG / SKIPPED', `${wrong || 0} / ${skipped || 0}`]
      ];
      metrics.forEach(([label, value], index) => {
        const x = 72 + (index % 2) * 480;
        const y = 900 + Math.floor(index / 2) * 220;
        ctx.fillStyle = 'rgba(255,255,255,0.055)';
        ctx.fillRect(x, y, 432, 170);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.strokeRect(x, y, 432, 170);
        ctx.fillStyle = '#9BA3B5';
        ctx.font = 'bold 21px sans-serif';
        ctx.fillText(label, x + 28, y + 48);
        ctx.fillStyle = index === 0 ? '#34D399' : '#FAF8F4';
        ctx.font = 'bold 38px sans-serif';
        ctx.fillText(value, x + 28, y + 112);
      });

      const barX = 72;
      const barY = 1385;
      const barW = 936;
      const total = Math.max(1, (correct || 0) + (wrong || 0) + (skipped || 0));
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(barX, barY, barW, 18);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(barX, barY, Math.round(((correct || 0) / total) * barW), 18);
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(barX + Math.round(((correct || 0) / total) * barW), barY, Math.round(((wrong || 0) / total) * barW), 18);
      ctx.fillStyle = '#D1D7E3';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`${correct || 0} correct  •  ${wrong || 0} wrong  •  ${skipped || 0} skipped`, barX, 1490);
      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText('Share your climb with your study circle', 72, 1665);
      ctx.fillStyle = '#C3CBE0';
      ctx.font = '23px sans-serif';
      ctx.fillText('Practice free CBT mocks and PYQs at RankVolt', 72, 1720);
      ctx.fillStyle = '#60A5FA';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(deepLink, 72, 1780);

      const anchor = document.createElement('a');
      anchor.href = canvas.toDataURL('image/png');
      anchor.download = `rankvolt-status-${Date.now()}.png`;
      anchor.click();
    } catch {
      // Browser canvas/download permissions can reject silently.
    }
  };


  const testQuestions = useMemo(() => (Array.isArray(test?.questions) ? test.questions : []), [test?.questions]);
  const attemptQuestions = useMemo(() => (Array.isArray(attempt?.questions) ? attempt.questions : []), [attempt?.questions]);
  const testHasAnswerKeys = testQuestions.some((question) => Number.isInteger(question?.correct_index));
  // Start empty so a previous attempt or an embedded paid payload can never
  // paint before the access-aware loader has run.
  const [loadedQuestions, setLoadedQuestions] = useState([]);
  const [loadedQuestionsAttemptId, setLoadedQuestionsAttemptId] = useState(attemptTestId);
  const [loadingSolutions, setLoadingSolutions] = useState(false);
  const [solutionsFailed, setSolutionsFailed] = useState(false);
  const [solutionsRetry, setSolutionsRetry] = useState(0);

  useEffect(() => {
    // A cancelled fetch never clears its own flags, so reset them on every run.
    setLoadedQuestionsAttemptId(attemptTestId);
    setLoadedQuestions([]);
    setLoadingSolutions(false);
    setSolutionsFailed(false);

    // Cloud-backed attempts use ownership RPCs only. Embedded current-catalog
    // questions are not an authorization substitute for a historical attempt.
    const localAttemptQuestions = !APP_CONFIG.SUPABASE_ENABLED && attemptQuestions.length > 0;
    const verifiedSyntheticQuestions = testProp?.isSynthetic === true
      && testProp?.id === attemptTestId
      && testHasAnswerKeys
      && testQuestions.length > 0
      && (!APP_CONFIG.SUPABASE_ENABLED || attempt?.syntheticVerified === true
        || (testProp?.localOnly === true && testProp?.starterBank === true));
    const localTestQuestions = !APP_CONFIG.SUPABASE_ENABLED
      && !testProp?.isSynthetic
      && testProp?.id === attemptTestId
      && isFreeTest(testProp)
      && testHasAnswerKeys
      && testQuestions.length > 0;
    if (localAttemptQuestions) {
      setLoadedQuestions(attemptQuestions);
      return;
    }
    if (verifiedSyntheticQuestions || localTestQuestions) {
      setLoadedQuestions(testQuestions);
      return;
    }
    if (!attemptTestId) return;
    if (!APP_CONFIG.SUPABASE_ENABLED) {
      setSolutionsFailed(true);
      setLoadingSolutions(false);
      return;
    }

    let active = true;
    setLoadingSolutions(true);
    const loadSolutions = async () => {
      try {
        // The exact-attempt RPC checks ownership and completion server-side.
        // There is deliberately no current-catalog fallback: a deleted or
        // inaccessible source must produce an honest unavailable state.
        const qs = attemptClientId
          ? await dbService.fetchAttemptSolutions(attemptTestId, attemptDbId, attemptClientId)
          : await dbService.fetchAttemptSolutions(attemptTestId, attemptDbId);
        if (!active) return;
        if (Array.isArray(qs) && qs.length > 0) setLoadedQuestions(qs);
        else setSolutionsFailed(true);
      } catch {
        if (active) setSolutionsFailed(true);
      } finally {
        if (active) setLoadingSolutions(false);
      }
    };
    void loadSolutions();
    return () => { active = false; };
  }, [attemptTestId, attemptDbId, attemptClientId, attemptQuestions, attempt?.syntheticVerified, testProp, testHasAnswerKeys, testQuestions, solutionsRetry]);

  const questions = useMemo(
    () => (loadedQuestionsAttemptId === attemptTestId && Array.isArray(loadedQuestions)
      ? loadedQuestions.filter((q) => q && typeof q === 'object')
      : []),
    [loadedQuestions, loadedQuestionsAttemptId, attemptTestId],
  );
  // Filters must not renumber questions: Q7 stays Q7 in the Wrong tab.
  const questionNumbers = useMemo(() => new Map(questions.map((q, i) => [q.id, i + 1])), [questions]);
  const subjectBreakdown = useMemo(() => {
    if (!questions || questions.length === 0) return [];
    const mk = {
      positive: typeof attempt?.marksPositive === 'number' ? attempt.marksPositive : getEffectiveMarking(test).positive,
      negative: typeof attempt?.marksNegative === 'number' ? attempt.marksNegative : getEffectiveMarking(test).negative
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
      const qSeconds = Number(questionTimes?.[q.id]);
      bucket.timeSec += Number.isFinite(qSeconds) ? Math.max(0, qSeconds) : 0;
      const sel = answers?.[q.id];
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
  }, [questions, attempt, test, answers, questionTimes]);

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
  const [displayScore, setDisplayScore] = useState(() => (reducedMotion ? score : 0));

  // 3-Second Orchestrated Reward Reveal:
  // 0.0s - 1.0s: Score count-up
  // 1.0s - 2.0s: Rank estimate + Rank Journey Conduit climb
  // 2.0s - 3.0s: Subject breakdown & full scannable solutions
  useEffect(() => {
    if (reducedMotion) {
      setRevealPhase(3);
      setDisplayScore(score);
      return undefined;
    }
    setRevealPhase(1);
    setDisplayScore(0);

    let rafId = null;
    const startTs = performance.now();
    const targetScore = Number(score || 0);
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
  }, [attempt.id, score, reducedMotion]);

  const percentileLabel = rankStats && rankStats.totalFirstAttempts > 0 && rankStats.percentile !== null
    ? `${rankStats.percentile}${ordinalSuffix(rankStats.percentile)} percentile · ${rankStats.totalFirstAttempts} first attempts`
    : attempt?.isFirstAttempt
      ? 'Official 1st attempt locked for rank'
      : 'Re-attempt · official rank stays with your 1st attempt';

  const totalQs = Math.max(0, correct + wrong + skipped);
  const totalQsForBar = Math.max(1, totalQs);
  // Exam context belongs on a result card: a student preparing for two exams
  // must not have to guess which paper (and which marking) this is.
  const examMeta = getExamById(test?.exam_id || test?.examId || attempt?.examId) || null;
  const examLabel = examMeta?.name || '';
  const hasAttemptMarking = typeof attempt?.marksPositive === 'number' || typeof attempt?.marksNegative === 'number';
  const marking = hasTestMetadata || hasAttemptMarking ? getEffectiveMarking(test) : null;
  const totalQuestions = Number(attempt?.questionCount || test?.total_questions || questions.length || totalQs) || totalQs;
  const markingLabel = marking
    ? `+${Math.round(marking.positive * 100) / 100} / −${Math.round(marking.negative * 100) / 100}`
    : 'marking not recorded';
  const correctPctBar = Math.round((correct / totalQsForBar) * 100);
  const wrongPctBar = Math.round((wrong / totalQsForBar) * 100);
  const skippedPctBar = Math.max(0, 100 - correctPctBar - wrongPctBar);

  const overtimeSec = overtimeThresholdSec(avgTimeSec);
  const bookmarkedIds = useMemo(() => {
    const ids = new Set(Array.isArray(attempt?.bookmarkedQuestions) ? attempt.bookmarkedQuestions : []);
    (mistakes || []).forEach((mm) => {
      if (mm.testId !== test?.id) return;
      const qid = mm.question?.id ?? String(mm.key || '').split('__').pop();
      if (qid) ids.add(qid);
    });
    // Drill questions keep the key of their source test, so also match by key.
    const savedKeys = new Set((mistakes || []).map((mm) => mm.key));
    questions.forEach((q) => { if (savedKeys.has(questionKey(test?.id, q))) ids.add(q.id); });
    return ids;
  }, [attempt, mistakes, questions, test?.id]);

  const filteredQs = questions.filter((q) => {
    const sel = answers[q.id];
    const attempted = sel !== undefined && sel !== null;
    if (filter === 'Wrong') return attempted && sel !== q.correct_index;
    if (filter === 'Unattempted') return !attempted;
    if (filter === 'Bookmarked') return bookmarkedIds.has(q.id);
    if (filter === 'Overtime') return (Number(questionTimes?.[q.id]) || 0) > overtimeSec;
    return true;
  });

  const filterCounts = {
    All: questions.length,
    Wrong: questions.filter((q) => { const s = answers[q.id]; return s !== undefined && s !== null && s !== q.correct_index; }).length,
    Unattempted: questions.filter((q) => answers[q.id] === undefined || answers[q.id] === null).length,
    Bookmarked: questions.filter((q) => bookmarkedIds.has(q.id)).length,
    Overtime: questions.filter((q) => (Number(questionTimes?.[q.id]) || 0) > overtimeSec).length
  };

  const bucketCounts = useMemo(() => computeTimeBuckets(attempt, questions), [attempt, questions]);
  const radarRows = useMemo(() => computeRadar(attempt, questions, {
    subjectOf: (q) => extractQuestionSubject(q, test?.subject || 'General'),
    fallbackSubject: test?.subject || 'General',
    marks: marking || { positive: 1, negative: 0 }
  }), [attempt, questions, marking, test?.subject]);
  const cutoff = cutoffVerdict(score, test?.cutoff_benchmark);
  const myTimeSec = Number(attempt?.timeTakenSec) > 0 ? Number(attempt.timeTakenSec) : avgTimeSec * Math.max(1, totalQs);

  return (
    <div data-mood="reward" className="rv-scorecard-page min-h-screen max-w-4xl mx-auto px-4 pt-5 pb-28 space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => { playTick(); onBack(); }}
          className="rk-btn-secondary min-h-[44px] px-4 rounded-full rk-caption font-bold flex items-center gap-1.5"
        >
          <ChevronLeft size={16} />
          <span>Back</span>
        </button>
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:justify-start sm:gap-2 max-w-full">
          {revealPhase < 3 && (
            <button
              type="button"
              onClick={() => {
                playTick();
                setDisplayScore(score);
                setRevealPhase(3);
              }}
              className="rk-caption font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] px-2 min-h-[44px]"
            >
              Skip reveal
            </button>
          )}
          <button
            type="button"
            onClick={() => { playTick(); setLang((l) => (l === 'en' ? 'hi' : 'en')); }}
            aria-label="Toggle scorecard language English or Hindi"
            className="rk-btn-secondary min-h-[44px] w-[68px] rounded-full rk-caption font-bold"
          >
            {lang === 'en' ? 'EN · हिं' : 'हिं · EN'}
          </button>
          <button
            type="button"
            onClick={handleShareScorecard}
            aria-label="Download scorecard PNG"
            className="rk-btn-secondary min-h-[44px] px-3 rounded-full rk-caption font-bold flex items-center gap-1.5"
          >
            <Download size={14} aria-hidden="true" />
            <span className="sm:hidden">PNG</span>
            <span className="hidden sm:inline">Scorecard PNG</span>
          </button>
          <button
            type="button"
            onClick={handleShareStatus}
            aria-label="Download 9:16 WhatsApp status card"
            className="rk-btn-secondary min-h-[44px] px-3 rounded-full rk-caption font-bold flex items-center gap-1.5"
          >
            <Smartphone size={14} aria-hidden="true" />
            <span className="sm:hidden">9:16</span>
            <span className="hidden sm:inline">Status 9:16</span>
          </button>
          {hasTestMetadata && (
            <button type="button" onClick={() => { playTick(); onRetake(); }} className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold">
              Retake
            </button>
          )}
        </div>
      </div>

      {/* REWARD STAGE HERO: PHASE 1 (SCORE COUNT-UP) + PHASE 2 (RANK ESTIMATE & CONDUIT) */}
      <section className="navy-card rk-reward-stage p-5 sm:p-7 space-y-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(100deg, rgba(12,18,15,0.96) 0%, rgba(12,18,15,0.78) 58%, rgba(12,18,15,0.4) 100%)'
          }}
        />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="rk-caption font-semibold text-white/65">
              {examLabel ? `${examLabel} · ` : ''}Test Result
            </p>
            <h1 className="rk-display-sm text-white leading-snug line-clamp-2 break-words" title={attempt.testTitle}>{attempt.testTitle}</h1>
            <p className="rk-caption font-semibold text-white/55">
              {`${totalQuestions} ${totalQuestions === 1 ? 'question' : 'questions'} · ${markingLabel}`}
            </p>
          </div>
          {attempt.practiceOnly && (
            <span className="rk-pill-neutral font-mono-num rk-caption font-bold px-3 py-1.5 rounded-rk-sm shrink-0">
              Practice only · no XP
            </span>
          )}
          {attempt.earnedXp > 0 && (
            <m.span
              initial={reducedMotion ? false : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={RK_SPRINGS.reward}
              className="rk-pill-gold font-mono-num rk-caption font-bold px-3 py-1.5 rounded-rk-sm shrink-0"
            >
              +{attempt.earnedXp} XP
            </m.span>
          )}
        </div>

        {/* PHASE 1: Eclipse Score Ring + Score Count-Up */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-7 flex items-center gap-5">
            <div className="shrink-0">
              <AnimatedProgressRing percentage={scorePct} size={108} strokeWidth={9} isDark={true} label="SCORE" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="rk-kicker text-white/60">Final Score</p>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-mono-num text-[38px] sm:text-[44px] font-extrabold leading-none text-white">
                  {displayScore}
                </span>
                <span className="font-mono-num text-[18px] font-semibold text-white/50">
                  / {maxScore}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#FAF8F4]">{percentileLabel}</p>
            </div>
          </div>

          <div className="sm:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-rk-md bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Accuracy</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{accuracy}%</p>
            </div>
            <div className="rounded-rk-md bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Avg time / Q</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{avgTimeSec}s</p>
            </div>
          </div>
        </div>

        {/* PHASE 2: Official rank + Rising Rank Conduit */}
        <AnimatePresence>
          {revealPhase >= 2 && (
            <m.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={RK_SPRINGS.reward}
              className="relative z-10 pt-5 border-t border-white/12 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Only a real rank from other students' first attempts; never a guess from the score. */}
                {rankStats?.myRank && rankStats.totalFirstAttempts > 1 ? (
                  <div>
                    <p className="rk-caption text-white/60">Official Standing</p>
                    <p className="font-display text-[18px] font-bold text-[#F3D999] mt-0.5">
                      Rank {rankStats.myRank} of {rankStats.totalFirstAttempts}
                    </p>
                  </div>
                ) : null}
                <span className="font-mono-num rk-caption font-bold px-3 py-1 rounded-rk-sm bg-white/10 text-white">
                  {percentileLabel}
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
            </m.div>
          )}
        </AnimatePresence>
      </section>

      {/* PHASE 3: FAST SCANNABLE SUMMARY + SUBJECT BREAKDOWN + SOLUTIONS */}
      <AnimatePresence>
        {revealPhase >= 3 && (
          <m.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={RK_SPRINGS.reward}
            className="space-y-5"
          >
            {/* Compact Scannable Correct / Wrong / Skipped Bar */}
            <section className="rk-surface p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold">Attempt Breakdown</h2>
                <span className="font-mono-num rk-caption text-[var(--rk-muted)]">{formatCount(totalQs, 'Question')}</span>
              </div>

              {/* Single proportional bar */}
              <div className="w-full h-3 rounded-rk-sm overflow-hidden flex bg-[var(--rk-surface-2)]">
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
                <div className="pill-mint rounded-rk-sm px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Correct</span>
                  <span className="font-mono-num rk-body font-bold">{correct}</span>
                </div>
                <div className="pill-coral rounded-rk-sm px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Wrong</span>
                  <span className="font-mono-num rk-body font-bold">{wrong}</span>
                </div>
                <div className="rk-pill-neutral rounded-rk-sm px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Skipped</span>
                  <span className="font-mono-num rk-body font-bold">{skipped}</span>
                </div>
              </div>
            </section>

            {/* You vs Average vs Topper + Cutoff Benchmark (Phase 3) */}
            <section className="rk-surface p-4 sm:p-5 space-y-3.5" aria-label="You versus average and topper">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="font-display text-[16px] font-bold">You vs Average vs Topper</h2>
                {attempt?.isFirstAttempt ? (
                  <span className="pill-mint rk-caption font-bold px-2.5 py-1 rounded-rk-sm">Official 1st attempt</span>
                ) : (
                  <span className="rk-pill-neutral rk-caption font-bold px-2.5 py-1 rounded-rk-sm">Re-attempt · rank locked</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rk-surface-sunken p-3 space-y-1 text-center">
                  <p className="rk-caption font-bold" style={{ color: 'var(--rk-accent)' }}>YOU</p>
                  <p className="font-mono-num text-xl font-extrabold">{score}</p>
                  <p className="rk-caption text-[var(--rk-muted)]">{fmtDuration(myTimeSec)}</p>
                </div>
                <div className="rk-surface-sunken p-3 space-y-1 text-center">
                  <p className="rk-caption font-bold text-[var(--rk-text-2)]">AVERAGE</p>
                  <p className="font-mono-num text-xl font-extrabold">{rankStats?.avgScore ?? '—'}</p>
                  <p className="rk-caption text-[var(--rk-muted)]">{rankStats ? fmtDuration(rankStats.avgTimeSec) : '—'}</p>
                </div>
                <div className="rk-surface-sunken p-3 space-y-1 text-center">
                  <p className="rk-caption font-bold text-[var(--rk-gold-ink, var(--rk-accent))]">TOPPER</p>
                  <p className="font-mono-num text-xl font-extrabold">{rankStats?.topScore ?? '—'}</p>
                  <p className="rk-caption text-[var(--rk-muted)]">{rankStats ? fmtDuration(rankStats.topTimeSec) : '—'}</p>
                </div>
              </div>
              {rankStats && rankStats.totalFirstAttempts > 0 ? (
                <p className="rk-caption text-[var(--rk-muted)]">
                  Based on {rankStats.totalFirstAttempts} official 1st attempts
                  {rankStats.myRank ? ` · your rank #${rankStats.myRank}` : ''}
                  {rankStats.percentile !== null ? ` · ${rankStats.percentile}${ordinalSuffix(rankStats.percentile)} percentile` : ''}
                </p>
              ) : (
                <p className="rk-caption text-[var(--rk-muted)]">
                  Field comparisons unlock once official 1st attempts open for this paper — your score is saved either way.
                </p>
              )}
              {cutoff && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between rk-caption font-bold gap-2">
                    <span style={{ color: cutoff.cleared ? 'var(--rk-success-ink)' : 'var(--rk-danger-ink)' }}>
                      {cutoff.cleared ? `Cleared cutoff by ${cutoff.diff} marks` : `Missed cutoff by ${cutoff.diff} marks`}
                    </span>
                    <span className="text-[var(--rk-muted)] shrink-0">Benchmark {cutoff.benchmark}</span>
                  </div>
                  <div className="relative w-full h-2.5 rounded-full bg-[var(--rk-surface-3)]" role="img" aria-label={`Score ${score} against cutoff benchmark ${cutoff.benchmark}`}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(0, scorePct))}%`, backgroundColor: cutoff.cleared ? 'var(--rk-success)' : 'var(--rk-danger)' }} />
                    <div className="absolute -top-1 -bottom-1 w-[3px] rounded" style={{ left: `${maxScore > 0 ? Math.min(100, (cutoff.benchmark / maxScore) * 100) : 0}%`, backgroundColor: 'var(--rk-ink)' }} aria-hidden="true" />
                  </div>
                </div>
              )}
            </section>

            {/* Time-vs-Accuracy Buckets (Phase 3) */}
            <section className="rk-surface p-4 sm:p-5 space-y-3.5" aria-label="Time versus accuracy buckets">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold">Time vs Accuracy</h2>
                <span className="rk-caption text-[var(--rk-muted)]">Overtime &gt; {overtimeSec}s/Q</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {['fastCorrect', 'overtimeCorrect', 'sillyMistake', 'timeSink'].map((b) => (
                  <div key={b} className="rk-surface-sunken p-3 space-y-0.5">
                    <p className="rk-caption font-bold">{TIME_BUCKET_META[b].label}</p>
                    <p className="font-mono-num text-lg font-extrabold">{bucketCounts[b] || 0}</p>
                    <p className="rk-caption text-[var(--rk-muted)]">{TIME_BUCKET_META[b].hint}</p>
                  </div>
                ))}
              </div>
              {bucketCounts.skipped > 0 ? (
                <p className="rk-caption text-[var(--rk-muted)]">{bucketCounts.skipped} skipped — unattempted questions hide marks you already know.</p>
              ) : null}
            </section>

            {/* Strong / Weak Radar → 1-tap into 20-Q Blocks (Phase 3) */}
            {radarRows.some((r) => r.attempted > 0) && (
              <section className="rk-surface p-4 sm:p-5 space-y-3" aria-label="Strong and weak chapters">
                <h2 className="font-display text-[16px] font-bold">Strong / Weak Radar</h2>
                <div className="space-y-2.5">
                  {radarRows.filter((r) => r.attempted > 0).slice(0, 6).map((r, ri) => (
                    <div key={r.subject} className="rk-surface-sunken p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rk-body font-bold truncate">
                          {ri === 0 ? 'Weakest · ' : ''}{r.subject}
                        </span>
                        <span className="font-mono-num rk-caption font-bold shrink-0">{r.accuracy}% · {r.correct}/{r.total}</span>
                      </div>
                      <div className="w-full h-2 rounded-rk-sm bg-[var(--rk-surface-3)] overflow-hidden">
                        <div className="h-full rounded-rk-sm" style={{ width: `${r.accuracy}%`, backgroundColor: r.accuracy >= 70 ? 'var(--rk-success)' : r.accuracy >= 45 ? 'var(--rk-action)' : 'var(--rk-danger)' }} />
                      </div>
                      <button
                        type="button"
                        onClick={() => { playTick(); onJumpToChapterBlocks?.(test?.exam_id || attempt?.examId, r.subject); }}
                        className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full rk-caption font-bold inline-flex items-center gap-1.5"
                      >
                        <Target size={13} aria-hidden="true" /> Practice {r.subject} blocks
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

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
                      <span className="pill-mint rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm">
                        Best: {strongestSub.subject} ({strongestSub.accuracy}%)
                      </span>
                    )}
                    {weakestSub && strongestSub && weakestSub.subject !== strongestSub.subject && (
                      <span className="pill-coral rk-caption font-bold px-2.5 py-0.5 rounded-rk-sm">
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
                        <div className="w-full h-2 rounded-rk-sm bg-[var(--rk-surface-3)] overflow-hidden">
                          {sec.scorePct > 0 && (
                            <div
                              className="h-full rounded-rk-sm"
                              style={{ width: `${sec.scorePct}%`, backgroundColor: barColor }}
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between rk-caption">
                          <span className="flex items-center gap-2.5 font-mono-num font-bold">
                            <span className="text-[var(--rk-success-ink)]">+{sec.correct}</span>
                            <span className="text-[var(--rk-danger-ink)]">-{sec.wrong}</span>
                            <span className="text-[var(--rk-muted)]">{formatCount(sec.skipped, 'skip')}</span>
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
            {attempt?.testId && (
              <section className={`space-y-4 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="space-y-1">
                    <h2 className="font-display text-[18px] font-bold">Question Review</h2>
                    <span className="rk-pill-mint inline-flex px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold">
                      Solutions &amp; Detailed Analysis · Free for all
                    </span>
                  </div>
                  <div className="rk-surface-sunken p-1 rounded-full flex items-center gap-1 border border-[var(--rk-border)] shrink-0" role="group" aria-label="Solution layout">
                    <button
                      type="button"
                      onClick={() => { playTick(); setViewMode('list'); }}
                      aria-pressed={viewMode === 'list'}
                      aria-label="List view"
                      className={`rk-focus-ring min-h-[44px] px-3 rounded-full rk-caption font-bold flex items-center gap-1.5 ${viewMode === 'list' ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                    >
                      <List size={14} aria-hidden="true" /> List
                    </button>
                    <button
                      type="button"
                      onClick={() => { playTick(); setViewMode('grid'); }}
                      aria-pressed={viewMode === 'grid'}
                      aria-label="Grid view"
                      className={`rk-focus-ring min-h-[44px] px-3 rounded-full rk-caption font-bold flex items-center gap-1.5 ${viewMode === 'grid' ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
                    >
                      <LayoutGrid size={14} aria-hidden="true" /> Grid
                    </button>
                  </div>
                  <div className="rk-surface-sunken p-1 rounded-full flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full border border-[var(--rk-border)]">
                    {['All', 'Wrong', 'Unattempted', 'Bookmarked', 'Overtime'].map((f) => {
                      const active = filter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { playTick(); setFilter(f); }}
                          className={`relative min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                            active ? 'text-[var(--rk-action-text)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
                          }`}
                        >
                          {active && (
                            <m.span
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

                <div className={viewMode === 'grid' ? 'grid sm:grid-cols-2 gap-3.5' : 'rk-scroll-list space-y-3.5'}>
                  {filteredQs.map((q) => {
                    const sel = answers[q.id];
                    const isCorrect = sel === q.correct_index;
                    const isSkipped = sel === undefined || sel === null;
                    const key = questionKey(test.id || attemptTestId, q);
                    const isSaved = mistakes.some((m) => m.key === key);
                    const qTime = questionTimes?.[q.id];
                    const reattemptPick = reattemptPicks[q.id];
                    // Answer and solution stay hidden until the student picks again.
                    const reattempting = Boolean(reattemptOpen[q.id]) && reattemptPick === undefined;

                    return (
                      <div key={q.id} className="rk-surface p-4 sm:p-5 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`rk-caption font-bold px-2.5 py-1 rounded-rk-sm ${
                                isSkipped ? 'rk-pill-neutral' : isCorrect ? 'pill-mint' : 'pill-coral'
                              }`}
                            >
                              {isSkipped ? 'Skipped' : isCorrect ? 'Correct' : 'Wrong'}
                            </span>
                            {qTime !== undefined && (
                              <span className="font-mono-num rk-caption font-bold px-2.5 py-1 rounded-rk-sm rk-pill-neutral">
                                {qTime}s
                              </span>
                            )}
                            {!isSkipped && !isCorrect && qTime !== undefined && (
                              <span className="rk-pill-gold rk-caption font-bold px-2.5 py-1 rounded-rk-sm">
                                {qTime < 15 ? 'Rushed' : qTime > 60 ? 'Concept gap' : 'Review'}
                              </span>
                            )}
                            {q.pyq_tag && <span className="rk-caption text-[var(--rk-muted)]">{q.pyq_tag}</span>}
                          </div>

                          {/* Prominent One-Tap Add to Mistake Vault */}
                          <button
                            type="button"
                            onClick={() => { isSaved ? playSoftTap() : playChime(); onToggleMistake?.(test.id || attemptTestId, test.exam_id || attempt?.examId || '', extractQuestionSubject(q, test.subject || 'General'), q); }}
                            className={`min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 ${
                              isSaved ? 'pill-coral' : 'rk-btn-secondary'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                            <span>{isSaved ? 'In Mistake Vault' : 'Add to Mistake Vault'}</span>
                          </button>
                        </div>

                        <div className="rk-body-lg font-bold min-w-0 overflow-x-auto space-y-3">
                          <p className="whitespace-pre-line">
                            <span className="font-mono-num text-[var(--rk-muted)] mr-1.5">{questionNumbers.get(q.id)}.</span>
                            <RichMathText text={getBilingualText(q?.question, lang)} />
                          </p>
                          <QuestionFigure src={q.image_url} />
                        </div>

                        {!reattempting && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {reviewOptions(q, lang).map((opt, oIdx) => {
                              const right = oIdx === q.correct_index;
                              const picked = oIdx === sel;
                              return (
                                <div
                                  key={oIdx}
                                  className={`px-3.5 py-2.5 rounded-rk-sm rk-body font-semibold flex items-center justify-between gap-2 border ${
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
                        )}

                        {!isCorrect && (
                          <div className="space-y-2">
                            {reattemptOpen[q.id] ? (
                              <>
                                <p className="rk-caption font-bold text-[var(--rk-muted)]">Reattempt — pick again. This never changes your official 1st-attempt score.</p>
                                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Reattempt options">
                                  {reviewOptions(q, lang).map((opt, oIdx) => {
                                    const picked = reattemptPick === oIdx;
                                    const right = oIdx === q.correct_index;
                                    return (
                                      <button
                                        key={oIdx}
                                        type="button"
                                        disabled={!reattempting}
                                        aria-pressed={picked}
                                        onClick={() => { playTick(); setReattemptPicks((prev) => ({ ...prev, [q.id]: oIdx })); if (right) playChime(); }}
                                        className={`rk-focus-ring min-h-[48px] px-3 py-2 rounded-rk-sm rk-body font-semibold text-left border ${picked ? (right ? 'pill-mint' : 'pill-coral') : 'rk-btn-secondary'}`}
                                      >
                                        <span className="font-mono-num font-bold mr-1.5">{String.fromCharCode(65 + oIdx)}.</span>
                                        <RichMathText text={opt} />
                                      </button>
                                    );
                                  })}
                                </div>
                                {reattempting && (
                                  <button
                                    type="button"
                                    onClick={() => { playTick(); setReattemptOpen((prev) => ({ ...prev, [q.id]: false })); }}
                                    className="rk-focus-ring min-h-[44px] px-2 rk-caption font-bold underline text-[var(--rk-muted)]"
                                  >
                                    Show solution
                                  </button>
                                )}
                                {reattemptPick !== undefined && (
                                  <p className={`rk-caption font-bold ${reattemptPick === q.correct_index ? 'text-[var(--rk-success-ink)]' : 'text-[var(--rk-danger-ink)]'}`}>
                                    {reattemptPick === q.correct_index
                                      ? 'Correct on reattempt — recovery locked in. Official rank still uses your 1st attempt.'
                                      : 'Not quite — read the solution below, then drill it from the Mistake Vault.'}
                                  </p>
                                )}
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => { playTick(); setReattemptOpen((prev) => ({ ...prev, [q.id]: true })); }}
                                className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full rk-caption font-bold inline-flex items-center gap-1.5"
                              >
                                <RotateCcw size={14} aria-hidden="true" /> Reattempt this question
                              </button>
                            )}
                          </div>
                        )}

                        {!reattempting && (
                          <>
                            <div className="pill-mint rounded-rk-sm p-3.5 space-y-1">
                              <p className="rk-caption font-bold">{lang === 'hi' ? 'ट्रिक और सीधा उत्तर' : 'Quick Trick & Answer'}</p>
                              <p className="rk-body font-medium min-w-0 overflow-x-auto">
                                <RichMathText text={getBilingualText(q?.solution?.short_trick, lang)} />
                              </p>
                            </div>

                            <div className="rk-sol-blue rounded-rk-sm p-3.5 space-y-1">
                              <p className="rk-caption font-bold">{lang === 'hi' ? 'विस्तृत हल' : 'Detailed Solution'}</p>
                              <p className="rk-body min-w-0 overflow-x-auto whitespace-pre-line">
                                <RichMathText text={getBilingualText(q?.solution?.detailed, lang)} />
                              </p>
                            </div>

                            <div className="pill-coral rounded-rk-sm p-3.5 space-y-1">
                              <p className="rk-caption font-bold">{lang === 'hi' ? 'सामान्य परीक्षा जाल' : 'Common Exam Trap'}</p>
                              <p className="rk-body font-medium min-w-0 overflow-x-auto">
                                <RichMathText text={getBilingualText(q?.solution?.exam_trap, lang)} />
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}

                  {loadingSolutions && (
                    <div className="space-y-3">
                      {[1, 2].map((sk) => (
                        <div key={sk} className="rk-surface p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="h-6 w-24 rounded-full rk-shimmer" />
                            <div className="h-8 w-36 rounded-full rk-shimmer" />
                          </div>
                          <div className="h-5 w-4/5 rounded-lg rk-shimmer" />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="h-11 rounded-xl rk-shimmer" />
                            <div className="h-11 rounded-xl rk-shimmer" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {solutionsFailed && (
                    <div className="rk-surface p-8 text-center space-y-3" role="alert">
                      <p className="rk-body font-bold">Solutions could not be loaded</p>
                      <p className="rk-caption text-[var(--rk-muted)]">Check your internet connection, then try again.</p>
                      <button
                        type="button"
                        onClick={() => { playTick(); setSolutionsRetry((n) => n + 1); }}
                        className="rk-btn-primary rk-focus-ring min-h-[44px] px-4 rounded-full rk-caption font-bold"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {!loadingSolutions && !solutionsFailed && filteredQs.length === 0 && (
                    <div className="rk-surface p-8 text-center space-y-1">
                      <p className="rk-body font-bold">No {filter.toLowerCase()} questions in this attempt</p>
                      <p className="rk-caption text-[var(--rk-muted)]">Switch filter tabs above to inspect other questions.</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </m.div>
        )}
      </AnimatePresence>

    </div>
  );
}
