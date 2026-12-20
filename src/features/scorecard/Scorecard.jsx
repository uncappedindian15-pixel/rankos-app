import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, Flag, Share2, XCircle } from 'lucide-react';
import { AnimatedProgressRing } from '../../ultra/motion';
import { playChime, playSoftTap, playTick } from '../../ultra/sound';
import { dbService } from '../../services/firebase';
import { RichMathText, getBilingualText } from '../../shared/content.jsx';
import { extractQuestionSubject, getEffectiveMarking, formatCount } from '../../shared/testUtils';

const RK_SPRINGS = {
  layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
  reward: { type: 'spring', stiffness: 180, damping: 20, mass: 1.0 }
};

export function ScorecardScreen({ attempt, test, isDark, mistakes, onToggleMistake, onBack, onRetake, RankConduitComponent, userId = null }) {
  const RankConduit = RankConduitComponent;
  const [filter, setFilter] = useState('All');
  const [lang, setLang] = useState('en');
  const [issueQuestion, setIssueQuestion] = useState(null);
  const [issueType, setIssueType] = useState('wrong_answer');
  const [issueMessage, setIssueMessage] = useState('');
  const [reportingIssue, setReportingIssue] = useState(false);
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
  const answers = attempt?.answers || {};
  const questionTimes = attempt?.questionTimes || {};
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
        { label: 'FINAL SCORE', val: `${score} / ${maxScore}`, accent: '#FAEAAC' },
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
      ctx.fillText('Practice free CBT Mocks & PYQs at rankos-app-gamma.vercel.app', 58, 548);

      const url = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `rankos-trophy-${Date.now()}.png`;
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
      const examName = String(test?.examName || test?.exam_id || attempt.examId || 'RANKOS Exam').replace(/[-_]/g, ' ');
      const deepLink = `https://rankos-app-gamma.vercel.app/exam/${encodeURIComponent(test?.exam_id || attempt.examId || 'exams')}`;
      const fastest = subjectBreakdown
        .filter((subject) => subject.avgSec !== null && subject.attempted > 0)
        .sort((a, b) => a.avgSec - b.avgSec)[0];
      const fastestSubject = fastest?.subject || test?.subject || 'All subjects';
      const scoreValue = `${score} / ${maxScore}`;

      const background = ctx.createLinearGradient(0, 0, 1080, 1920);
      background.addColorStop(0, '#03050A');
      background.addColorStop(0.48, '#0B1428');
      background.addColorStop(1, '#050914');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 1080, 1920);
      const goldHalo = ctx.createRadialGradient(840, 300, 20, 840, 300, 560);
      goldHalo.addColorStop(0, 'rgba(230,190,115,0.28)');
      goldHalo.addColorStop(1, 'rgba(230,190,115,0)');
      ctx.fillStyle = goldHalo;
      ctx.fillRect(0, 0, 1080, 1920);
      const sapphireHalo = ctx.createRadialGradient(170, 1500, 30, 170, 1500, 520);
      sapphireHalo.addColorStop(0, 'rgba(37,87,245,0.28)');
      sapphireHalo.addColorStop(1, 'rgba(37,87,245,0)');
      ctx.fillStyle = sapphireHalo;
      ctx.fillRect(0, 0, 1080, 1920);

      ctx.strokeStyle = 'rgba(230,190,115,0.48)';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, 1020, 1860);
      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('RANKOS  •  NOVA PERFORMANCE TROPHY', 72, 112);
      ctx.fillStyle = '#FAF8F4';
      ctx.font = 'bold 56px sans-serif';
      ctx.fillText(examName.slice(0, 24), 72, 255);
      ctx.fillStyle = '#BFC8DB';
      ctx.font = '28px sans-serif';
      ctx.fillText('Your next rank starts with this attempt.', 72, 315);

      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fillRect(72, 410, 936, 410);
      ctx.strokeStyle = 'rgba(230,190,115,0.36)';
      ctx.strokeRect(72, 410, 936, 410);
      ctx.fillStyle = '#E6BE73';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('RANK / PERCENTILE', 120, 485);
      ctx.fillStyle = '#FAEAAC';
      ctx.font = 'bold 92px sans-serif';
      ctx.fillText(`${scorePct}%`, 120, 610);
      ctx.fillStyle = '#C5D2E8';
      ctx.font = 'bold 29px sans-serif';
      ctx.fillText(scoreValue, 120, 680);
      ctx.fillStyle = '#9BA3B5';
      ctx.font = '24px sans-serif';
      ctx.fillText(scorePct >= 90 ? 'Top 1% pace' : scorePct >= 80 ? 'Top 5% zone' : 'Keep climbing — every review compounds.', 120, 742);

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
        ctx.fillStyle = index === 0 ? '#34D399' : '#FAEAAC';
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
      ctx.fillStyle = '#BFC8DB';
      ctx.font = '23px sans-serif';
      ctx.fillText('Practice free CBT mocks and PYQs at RANKOS', 72, 1720);
      ctx.fillStyle = '#60A5FA';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(deepLink, 72, 1780);

      const anchor = document.createElement('a');
      anchor.href = canvas.toDataURL('image/png');
      anchor.download = `rankos-status-${Date.now()}.png`;
      anchor.click();
    } catch {
      // Browser canvas/download permissions can reject silently.
    }
  };

  const chartData = [
    { name: 'Correct', value: correct, color: '#10B981' },
    { name: 'Wrong', value: wrong, color: '#F43F5E' },
    { name: 'Skipped', value: skipped, color: '#94A3B8' }
  ];

  const testQuestions = useMemo(() => (Array.isArray(test?.questions) ? test.questions : []), [test?.questions]);
  const attemptQuestions = useMemo(() => (Array.isArray(attempt?.questions) ? attempt.questions : []), [attempt?.questions]);
  const testHasAnswerKeys = testQuestions.some((question) => Number.isInteger(question?.correct_index));
  const [loadedQuestions, setLoadedQuestions] = useState(() => (
    testHasAnswerKeys ? testQuestions : attemptQuestions.length > 0 ? attemptQuestions : testQuestions
  ));
  const [loadingSolutions, setLoadingSolutions] = useState(false);

  useEffect(() => {
    if (testHasAnswerKeys && testQuestions.length > 0) {
      setLoadedQuestions(testQuestions);
      return;
    }
    if (attemptQuestions.length > 0) {
      setLoadedQuestions(attemptQuestions);
      return;
    }
    if (!attempt?.testId) return;
    let active = true;
    setLoadingSolutions(true);
    const versionHash = test?.versionHash || test?.contentHash || test?.updatedAt?.seconds || 'latest';
    dbService.fetchTestQuestions(attempt.testId, versionHash, test?.publicPath).then((qs) => {
      if (!active) return;
      if (Array.isArray(qs) && qs.length > 0) setLoadedQuestions(qs);
      setLoadingSolutions(false);
    });
    return () => { active = false; };
  }, [attempt?.testId, attemptQuestions, test, testHasAnswerKeys, testQuestions]);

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

  const rankEstimate = useMemo(() => {
    if (scorePct >= 90) return { band: 'Top 1% · AIR League pace', percentile: '99th %ile est.' };
    if (scorePct >= 80) return { band: 'Top 5% · Selection zone', percentile: '95th %ile est.' };
    if (scorePct >= 68) return { band: 'Top 15% · Cutoff competitive', percentile: '85th %ile est.' };
    if (scorePct >= 52) return { band: 'Top 35% · Climbing fast', percentile: '65th %ile est.' };
    return { band: 'Base phase · Clear mistakes to surge', percentile: `${Math.max(10, scorePct)}th %ile est.` };
  }, [scorePct]);

  const totalQs = Math.max(0, correct + wrong + skipped);
  const totalQsForBar = Math.max(1, totalQs);
  const correctPctBar = Math.round((correct / totalQsForBar) * 100);
  const wrongPctBar = Math.round((wrong / totalQsForBar) * 100);
  const skippedPctBar = Math.max(0, 100 - correctPctBar - wrongPctBar);

  const slowestCount = questions.filter((q) => (questionTimes?.[q.id] || 0) >= 45).length;

  const filteredQs = (filter === 'Slowest'
    ? [...questions]
        .filter((q) => (questionTimes?.[q.id] || 0) > 0)
        .sort((a, b) => (questionTimes?.[b.id] || 0) - (questionTimes?.[a.id] || 0))
    : questions.filter((q) => {
        const sel = answers[q.id];
        if (filter === 'Correct') return sel === q.correct_index;
        if (filter === 'Wrong') return sel !== undefined && sel !== null && sel !== q.correct_index;
        if (filter === 'Skipped') return sel === undefined || sel === null;
        return true;
      }));

  const filterCounts = {
    All: questions.length,
    Wrong: wrong || 0,
    Correct: correct || 0,
    Skipped: skipped || 0,
    Slowest: slowestCount
  };

  return (
    <div data-mood="reward" className="min-h-screen max-w-4xl mx-auto px-4 pt-5 pb-28 space-y-5">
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
        <div className="flex items-center gap-2">
          {revealPhase < 3 && (
            <button
              type="button"
              onClick={() => {
                playTick();
                setDisplayScore(score);
                setRevealPhase(3);
              }}
              className="rk-caption font-bold text-[var(--rk-muted)] hover:text-[var(--rk-ink)] px-2 min-h-[40px]"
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
            aria-label="Download Scorecard PNG"
            className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5"
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">Share PNG</span>
          </button>
          <button
            type="button"
            onClick={handleShareStatus}
            aria-label="Download vertical WhatsApp Status trophy"
            className="rk-btn-primary min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5"
          >
            <Share2 size={14} />
            <span className="hidden sm:inline">Status 9:16</span>
          </button>
          {test && (
            <button type="button" onClick={() => { playTick(); onRetake(); }} className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold">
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
            <h1 className="rk-display-sm text-white leading-snug line-clamp-2 break-words" title={attempt.testTitle}>{attempt.testTitle}</h1>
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
                  / {maxScore}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#FAEAAC]">{rankEstimate.percentile}</p>
            </div>
          </div>

          <div className="sm:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Accuracy</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{accuracy}%</p>
            </div>
            <div className="rounded-[16px] bg-white/[0.06] border border-white/10 p-3.5">
              <p className="rk-caption text-white/60">Avg time / Q</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">{avgTimeSec}s</p>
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
                <span className="font-mono-num rk-caption text-[var(--rk-muted)]">{formatCount(totalQs, 'Question')}</span>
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
                  <span className="font-mono-num rk-body font-bold">{correct}</span>
                </div>
                <div className="pill-coral rounded-[12px] px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Wrong</span>
                  <span className="font-mono-num rk-body font-bold">{wrong}</span>
                </div>
                <div className="rk-pill-neutral rounded-[12px] px-3 py-2.5 flex items-center justify-between">
                  <span className="rk-caption font-bold">Skipped</span>
                  <span className="font-mono-num rk-body font-bold">{skipped}</span>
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
                          {sec.scorePct > 0 && (
                            <div
                              className="h-full rounded-[12px]"
                              style={{ width: `${Math.max(4, sec.scorePct)}%`, backgroundColor: barColor }}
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
            {test && (
              <section className={`space-y-4 ${lang === 'hi' ? 'rk-lang-hi' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <h2 className="font-display text-[18px] font-bold">Question Review</h2>
                  <div className="rk-surface-sunken p-1 rounded-full flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full border border-[var(--rk-border)]">
                    {['All', 'Wrong', 'Correct', 'Skipped', ...(slowestCount > 0 ? ['Slowest'] : [])].map((f) => {
                      const active = filter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { playTick(); setFilter(f); }}
                          className={`relative min-h-[38px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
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

                <div className="rk-scroll-list space-y-3.5">
                  {filteredQs.map((q, idx) => {
                    const sel = answers[q.id];
                    const isCorrect = sel === q.correct_index;
                    const isSkipped = sel === undefined || sel === null;
                    const key = `${test.id}__${q.id}`;
                    const isSaved = mistakes.some((m) => m.key === key);
                    const qTime = questionTimes?.[q.id];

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
                            onClick={() => { isSaved ? playSoftTap() : playChime(); onToggleMistake(test.id, test.exam_id, test.subject, q); }}
                            className={`min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 ${
                              isSaved ? 'pill-coral' : 'rk-btn-secondary'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                            <span>{isSaved ? 'In Mistake Vault' : 'Add to Mistake Vault'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => { playTick(); setIssueQuestion(q); setIssueMessage(''); setIssueType('wrong_answer'); }}
                            className="min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5 rk-btn-secondary"
                            aria-label={`Flag issue in question ${idx + 1}`}
                          >
                            <Flag size={15} />
                            <span>Flag issue</span>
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

      {issueQuestion && (
        <div className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="flag-question-title">
          <div className="rk-glass-modal w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="rk-caption text-[var(--rk-muted)]">Question {questions.findIndex((q) => q.id === issueQuestion.id) + 1}</p>
                <h3 id="flag-question-title" className="font-display text-lg font-bold">Flag Question Issue</h3>
              </div>
              <button type="button" onClick={() => setIssueQuestion(null)} className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center" aria-label="Close flag dialog"><XCircle size={17} /></button>
            </div>
            <p className="rk-caption text-[var(--rk-muted)]">Tell the RANKOS team what needs review. This report is sent to the admin question queue.</p>
            <select value={issueType} onChange={(event) => setIssueType(event.target.value)} className="rk-input w-full rounded-xl px-3 py-2.5 text-sm">
              <option value="wrong_answer">Answer key appears wrong</option>
              <option value="translation">Hindi / English translation issue</option>
              <option value="typo">Typo or formatting issue</option>
              <option value="other">Something else</option>
            </select>
            <textarea value={issueMessage} onChange={(event) => setIssueMessage(event.target.value)} rows={4} maxLength={500} placeholder="Optional note (up to 500 characters)" className="rk-input w-full rounded-xl p-3 text-sm resize-none" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIssueQuestion(null)} className="rk-btn-secondary min-h-[44px] px-4 rounded-full rk-caption font-bold">Cancel</button>
              <button
                type="button"
                disabled={reportingIssue}
                onClick={async () => {
                  setReportingIssue(true);
                  const ok = await dbService.reportQuestionIssue({ testId: test?.id || attempt.testId, questionId: issueQuestion.id, uid: userId, issueType, message: issueMessage });
                  setReportingIssue(false);
                  if (ok) {
                    setIssueQuestion(null);
                    setIssueMessage('');
                  }
                }}
                className="rk-btn-primary min-h-[44px] px-4 rounded-full rk-caption font-bold disabled:opacity-50"
              >{reportingIssue ? 'Sending…' : 'Send report'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
