import { useEffect, useMemo, useState, useCallback } from 'react';
import { m } from 'framer-motion';
import { Share2, Flame, Target, Clock, BarChart3, Lightbulb, Trophy } from 'lucide-react';
import { Card, Chip, Button, ProgressRing, StatTile, SegmentedControl } from '../../design-system';
import { computeUserLevelStats, formatCount, getLocalDateKey } from '../../shared/testUtils';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';

/*
 * "My Progress" hub. READ-ONLY over existing attempt records (no schema, no writes).
 * Every metric is derived from fields the app already stores on each attempt:
 *   date, score, maxScore, scorePct, correct, wrong, skipped, accuracy, avgTimeSec,
 *   questionTimes (seconds per question id), subject.
 * Missing fields are skipped, never guessed.
 */

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function attemptTime(a) {
  const t = new Date(a?.date || a?.timestamp || a?.completedAt || a?.createdAt).getTime();
  return Number.isFinite(t) ? t : 0;
}
function scorePctOf(a) {
  if (isNum(a?.scorePct)) return clamp(a.scorePct, 0, 100);
  if (isNum(a?.score) && isNum(a?.maxScore) && a.maxScore > 0) return clamp((a.score / a.maxScore) * 100, 0, 100);
  return null;
}
function studySecondsOf(a) {
  if (isNum(a?.timeTakenSec) && a.timeTakenSec > 0) return a.timeTakenSec;
  if (a?.questionTimes && typeof a.questionTimes === 'object') {
    const sum = Object.values(a.questionTimes).reduce((s, v) => s + (Number(v) || 0), 0);
    if (sum > 0) return sum;
  }
  const attempted = (a?.correct || 0) + (a?.wrong || 0) + (a?.skipped || 0);
  return isNum(a?.avgTimeSec) && attempted > 0 ? a.avgTimeSec * attempted : 0;
}
export function masteryBand(pct) {
  if (!isNum(pct)) return null;
  if (pct < 40) return { key: 'weak', label: 'Weak', tone: 'danger' };
  if (pct < 70) return { key: 'improving', label: 'Improving', tone: 'warning' };
  return { key: 'strong', label: 'Strong', tone: 'success' };
}
function avg(list) {
  const v = list.filter(isNum);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}
const fmtDuration = (sec) => {
  if (!isNum(sec) || sec <= 0) return '0m';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

// Prefers-reduced-motion and low-end (data saver / low memory) disable count-up animation.
function shouldAnimate(liteMode = false) {
  if (liteMode || typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  if ((navigator.deviceMemory || 8) <= 2) return false;
  return true;
}

function CountUp({ value, suffix = '', liteMode = false }) {
  const [shown, setShown] = useState(isNum(value) ? value : 0);
  useEffect(() => {
    if (!isNum(value)) return undefined;
    if (!shouldAnimate(liteMode)) { setShown(value); return undefined; }
    let raf = 0;
    const start = performance.now();
    const dur = 650;
    const tick = (now) => {
      const t = clamp((now - start) / dur, 0, 1);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, liteMode]);
  return <>{isNum(value) ? `${shown}${suffix}` : '—'}</>;
}

/* ---------- Line / area trend (pure SVG, labelled) ---------- */
function TrendChart({ points, metric, label }) {
  const W = 320;
  const H = 150;
  const PAD = { l: 30, r: 10, t: 12, b: 22 };
  const values = points.map((p) => p.v);
  const isSpeed = metric === 'speed';
  const lo = isSpeed ? Math.max(0, Math.min(...values) * 0.8) : 0;
  const hi = isSpeed ? Math.max(...values) * 1.1 || 1 : 100;
  const x = (i) => PAD.l + (points.length === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (points.length - 1));
  const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo || 1)) * (H - PAD.t - PAD.b);
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = `${d} L${x(points.length - 1).toFixed(1)},${(H - PAD.b).toFixed(1)} L${x(0).toFixed(1)},${(H - PAD.b).toFixed(1)} Z`;
  const unit = isSpeed ? 's' : '%';
  const summary = `${label}: ${points.map((p) => `${Math.round(p.v)}${unit}`).join(', ')}`;
  const ticks = isSpeed ? [lo, (lo + hi) / 2, hi] : [0, 50, 100];
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="w-full h-auto overflow-visible">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--rk-border)" strokeDasharray="3 4" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="var(--rk-muted)" className="font-mono-num">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <m.path d={area} fill="var(--rk-action)" opacity={0.12} initial={{ opacity: 0 }} animate={{ opacity: 0.12 }} transition={{ duration: 0.5 }} />
        <m.path
          d={d}
          fill="none"
          stroke="var(--rk-action)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        {points.map((p, i) => (
          <circle key={p.key} cx={x(i)} cy={y(p.v)} r={3.5} fill="var(--rk-surface-1)" stroke="var(--rk-action)" strokeWidth={2}>
            <title>{`${p.title}: ${Math.round(p.v)}${unit}`}</title>
          </circle>
        ))}
        <text x={PAD.l} y={H - 4} fontSize="10" fill="var(--rk-muted)">Oldest</text>
        <text x={W - PAD.r} y={H - 4} fontSize="10" fill="var(--rk-muted)" textAnchor="end">Latest</text>
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

/* ---------- Radar (subject strength), labelled vertices ---------- */
function RadarChart({ subjects }) {
  const S = 300;
  const cx = S / 2;
  const cy = S / 2;
  const R = 76;
  const n = subjects.length;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = (clamp(v, 0, 100) / 100) * R;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = subjects.map((s, i) => pt(i, s.avgScore).join(',')).join(' ');
  const summary = `Subject strength radar: ${subjects.map((s) => `${s.name} ${Math.round(s.avgScore)}%`).join(', ')}`;
  return (
    <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={summary} className="w-full max-w-[280px] mx-auto h-auto overflow-visible">
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={subjects.map((_, i) => pt(i, ring).join(',')).join(' ')}
          fill="none"
          stroke="var(--rk-border)"
          strokeWidth={1}
        />
      ))}
      {subjects.map((_, i) => {
        const [px, py] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={px} y2={py} stroke="var(--rk-border)" />;
      })}
      <m.polygon
        points={poly}
        fill="var(--rk-action)"
        fillOpacity={0.18}
        stroke="var(--rk-action)"
        strokeWidth={2}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      />
      {subjects.map((s, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const lx = cx + Math.cos(a) * (R + 16);
        const ly = cy + Math.sin(a) * (R + 16);
        const anchor = Math.abs(lx - cx) < 4 ? 'middle' : lx > cx ? 'start' : 'end';
        return (
          <text key={s.name} x={lx} y={ly + 4} fontSize="10" fontWeight="700" fill="var(--rk-ink)" textAnchor={anchor}>
            {s.name.length > 11 ? `${s.name.slice(0, 10)}…` : s.name}
          </text>
        );
      })}
    </svg>
  );
}

/* ---------- Share card (client-side canvas, RankVolt branding) ---------- */
async function renderShareCard(stats) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  try {
    await document.fonts?.load('800 72px "Plus Jakarta Sans"');
  } catch {
    /* fall back to system font */
  }
  const font = '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';
  const bg = ctx.createLinearGradient(0, 0, 0, 1350);
  bg.addColorStop(0, '#070910');
  bg.addColorStop(1, '#0F1422');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);
  const glow = ctx.createRadialGradient(540, 420, 40, 540, 420, 520);
  glow.addColorStop(0, 'rgba(230, 190, 115,0.22)');
  glow.addColorStop(1, 'rgba(230, 190, 115,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = '#E6BE73';
  ctx.font = `800 52px ${font}`;
  ctx.fillText('RankVolt', 80, 120);
  ctx.fillStyle = '#9AA6BF';
  ctx.font = `600 34px ${font}`;
  ctx.fillText('My Progress', 80, 176);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 260px ${font}`;
  ctx.fillText(stats.avgScore == null ? '—' : `${stats.avgScore}%`, 540, 600);
  ctx.fillStyle = '#9AA6BF';
  ctx.font = `600 36px ${font}`;
  ctx.fillText('Average mock score', 540, 670);

  const tiles = [
    ['Mocks', String(stats.attempts)],
    ['Accuracy', stats.accuracy == null ? '—' : `${stats.accuracy}%`],
    ['Streak', `${stats.streak}d`],
    ['Study time', stats.studyTime]
  ];
  tiles.forEach(([label, value], i) => {
    const x = 80 + (i % 2) * 460;
    const y = 760 + Math.floor(i / 2) * 220;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x, y, 420, 180, 36);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9AA6BF';
    ctx.font = `700 30px ${font}`;
    ctx.fillText(label.toUpperCase(), x + 36, y + 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 66px ${font}`;
    ctx.fillText(value, x + 36, y + 136);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9AA6BF';
  ctx.font = `600 32px ${font}`;
  ctx.fillText(window.location.host, 540, 1265);
  return canvas;
}

export function ProgressHub({ attempts = [], streakDays = 0, xp = 0, isDark = false, uiLang = 'en', liteMode = false, targetExam, onPracticeSubject, onViewAttempt }) {
  const [metric, setMetric] = useState('score');
  const [sharing, setSharing] = useState(false);
  const hi = uiLang === 'hi';
  const t = (en, hiText) => (hi ? hiText : en);

  const examAttempts = useMemo(() => attempts.filter((attempt) => {
    const attemptExamId = attempt.examId || attempt.exam_id;
    return !targetExam?.id || !attemptExamId || attemptExamId === targetExam.id;
  }), [attempts, targetExam?.id]);
  const sorted = useMemo(() => [...examAttempts].sort((a, b) => attemptTime(a) - attemptTime(b)), [examAttempts]);

  const overview = useMemo(() => {
    const scores = sorted.map(scorePctOf);
    const accs = sorted.map((a) => (isNum(a.accuracy) ? a.accuracy : null));
    return {
      attempts: sorted.length,
      avgScore: avg(scores) == null ? null : Math.round(avg(scores)),
      bestScore: scores.some(isNum) ? Math.round(Math.max(...scores.filter(isNum))) : null,
      accuracy: avg(accs) == null ? null : Math.round(avg(accs)),
      studyTime: fmtDuration(sorted.reduce((s, a) => s + studySecondsOf(a), 0))
    };
  }, [sorted]);

  const levelStats = useMemo(() => computeUserLevelStats(xp, sorted, streakDays), [xp, sorted, streakDays]);

  const trendPoints = useMemo(() => {
    return sorted.slice(-12).map((a, i) => {
      const v = metric === 'score' ? scorePctOf(a) : metric === 'accuracy' ? (isNum(a.accuracy) ? a.accuracy : null) : (isNum(a.avgTimeSec) ? a.avgTimeSec : null);
      return v == null ? null : { key: `${a.id || i}-${i}`, v: clamp(v, 0, 100000), title: a.testTitle || a.subject || `Mock ${i + 1}` };
    }).filter(Boolean);
  }, [sorted, metric]);

  const subjects = useMemo(() => {
    const map = new Map();
    sorted.forEach((a) => {
      const name = a.subject || 'General';
      if (!map.has(name)) map.set(name, { name, scores: [], accs: [] });
      const g = map.get(name);
      const s = scorePctOf(a);
      if (isNum(s)) g.scores.push(s);
      if (isNum(a.accuracy)) g.accs.push(a.accuracy);
    });
    return [...map.values()]
      .map((g) => ({ name: g.name, n: Math.max(g.scores.length, g.accs.length), avgScore: avg(g.scores), avgAcc: avg(g.accs) }))
      .filter((g) => isNum(g.avgScore))
      .map((g) => ({ ...g, band: masteryBand(g.avgScore) }))
      .sort((a, b) => a.avgScore - b.avgScore);
  }, [sorted]);

  const focusNext = useMemo(() => subjects.filter((s) => s.band.key !== 'strong').slice(0, 2), [subjects]);

  const share = useCallback(async () => {
    setSharing(true);
    try {
      const canvas = await renderShareCard({
        avgScore: overview.avgScore,
        attempts: overview.attempts,
        accuracy: overview.accuracy,
        streak: streakDays,
        studyTime: overview.studyTime
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;
      const file = new File([blob], 'rankvolt-progress.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My RankVolt progress' });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'rankvolt-progress.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      /* user cancelled share sheet, or canvas unsupported: silent */
    } finally {
      setSharing(false);
    }
  }, [overview, streakDays]);

  const noAttempts = sorted.length === 0;

  const metricOptions = [
    { value: 'score', label: t('Score', 'स्कोर') },
    { value: 'accuracy', label: t('Accuracy', 'सटीकता') },
    { value: 'speed', label: t('Speed', 'गति') }
  ];

  const weekActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    const key = getLocalDateKey(date);
    const dayAttempts = sorted.filter((attempt) => { const time = attemptTime(attempt); return time > 0 && getLocalDateKey(new Date(time)) === key; });
    return { key, label: date.toLocaleDateString('en', { weekday: 'short' }), questions: dayAttempts.reduce((sum, item) => sum + Number(item.correct || 0) + Number(item.wrong || 0) + Number(item.skipped || 0), 0) };
  });
  const syllabusSubjects = SYLLABUS_SUMMARY[targetExam?.id]?.subjects || [];
  const masteryRows = syllabusSubjects.map((subject) => {
    const rows = sorted.filter((item) => item.subject === subject.name);
    const questions = rows.reduce((sum, item) => sum + Number(item.correct || 0) + Number(item.wrong || 0) + Number(item.skipped || 0), 0);
    const correctCount = rows.reduce((sum, item) => sum + Number(item.correct || 0), 0);
    const accuracyValue = questions ? Math.round(correctCount / questions * 100) : (avg(rows.map((item) => isNum(item.accuracy) ? item.accuracy : null)) ?? null);
    const speed = avg(rows.map((item) => isNum(item.avgTimeSec) ? item.avgTimeSec : null));
    const status = accuracyValue == null ? 'Not Started' : accuracyValue >= 75 ? 'Strong' : accuracyValue >= 50 ? 'Improving' : 'Needs Work';
    return { ...subject, rows, questions, accuracyValue, speed, status };
  });

  return (
    <section aria-labelledby="progress-hub-title" className="rv-progress-hub space-y-4">
      {noAttempts ? <Card><h3 className="font-extrabold">Your analytics start here</h3><p className="rk-body text-[var(--rk-muted)]">No completed attempts for {targetExam?.name || 'this exam'} yet. Finish a block or mock to populate scores, accuracy, speed, and subject mastery.</p></Card> : null}
      <Card aria-label="7-day consistency"><h3 className="text-[15px] font-extrabold mb-3">7-day consistency · questions solved</h3><div className="grid grid-cols-7 gap-2 items-end h-28">{weekActivity.map((day) => <div key={day.key} className="h-full flex flex-col justify-end items-center gap-1"><span className="text-[9px]">{day.questions}</span><div title={`${day.questions} questions`} className="w-full rounded-t bg-[var(--rk-action)]" style={{ height: `${Math.max(4, Math.min(100, day.questions / Math.max(1, ...weekActivity.map((x) => x.questions)) * 100))}%`, opacity: day.questions ? 1 : 0.25 }} /><span className="text-[9px]">{day.label}</span></div>)}</div></Card>
      <Card aria-label="Subject-wise mastery breakdown"><h3 className="text-[15px] font-extrabold mb-3">Subject-wise mastery breakdown</h3>{masteryRows.length ? <ul className="space-y-3">{masteryRows.map((row) => <li key={row.name} className="rounded-xl bg-[var(--rk-surface-2)] p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{row.name}</strong><Chip tone={row.status === 'Strong' ? 'success' : row.status === 'Needs Work' ? 'warning' : 'neutral'}>{row.status}</Chip></div><p className="text-xs text-[var(--rk-muted)] mt-1">Accuracy: {row.accuracyValue == null ? '—' : `${row.accuracyValue}%`} · {row.questions} Qs · Avg speed: {row.speed == null ? '—' : `${Math.round(row.speed)} sec/Q`}</p><button type="button" onClick={() => onPracticeSubject?.(row.name)} className="min-h-[44px] inline-flex items-center text-xs font-extrabold mt-2 text-[var(--rk-action-ink)]">Practice Now →</button></li>)}</ul> : <p className="rk-body">Exam subject data is not available yet.</p>}</Card>
      <Card aria-label="Recent attempts history"><h3 className="text-[15px] font-extrabold mb-3">Recent attempts</h3>{sorted.length ? <ul className="space-y-2">{[...sorted].reverse().slice(0, 10).map((attempt, index) => <li key={attempt.id || index} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--rk-surface-2)] p-3"><span><strong>{attempt.testTitle || attempt.title || attempt.subject || 'Practice attempt'}</strong><span className="block text-xs text-[var(--rk-muted)]">Score {scorePctOf(attempt) == null ? '—' : `${Math.round(scorePctOf(attempt))}%`} · Accuracy {isNum(attempt.accuracy) ? `${Math.round(attempt.accuracy)}%` : '—'} · {Number(attempt.scorePct) >= 50 ? 'Cutoff pace' : 'Keep building'}</span></span><button type="button" onClick={() => onViewAttempt?.(attempt)} className="min-h-[44px] inline-flex items-center text-xs font-extrabold">View scorecard</button></li>)}</ul> : <p className="rk-body text-[var(--rk-muted)]">Your completed chapter-wise mocks and tests will appear here, with scorecards and solutions.</p>}</Card>

      {/* Hero: level ring + average + share */}
      <Card className="flex items-center gap-4">
        <ProgressRing value={levelStats.levelProgressPct} size={76} stroke={7} label={`Level progress ${levelStats.levelProgressPct}%`}>
          <span className="font-mono-num text-[15px] font-extrabold text-[var(--rk-ink)]">L{levelStats.level}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h2 id="progress-hub-title" className="text-[18px] font-extrabold text-[var(--rk-ink)]">{t('My Progress', 'मेरी प्रगति')}</h2>
          <p className="rk-caption text-[var(--rk-muted)] truncate">{levelStats.levelName} · {formatCount(overview.attempts, 'mock', 'mocks')}</p>
          <p className="font-mono-num text-[var(--rk-type-xl)] font-extrabold text-[var(--rk-ink)] leading-tight mt-1">
            <CountUp value={overview.avgScore} suffix="%" liteMode={liteMode} />
            <span className="rk-caption font-bold text-[var(--rk-muted)] ml-2">{t('avg score', 'औसत स्कोर')}</span>
          </p>
        </div>
        <Button variant="secondary" onClick={share} disabled={sharing} aria-label={t('Share progress card', 'प्रगति कार्ड शेयर करें')} className="shrink-0 px-3">
          <Share2 size={16} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{t('Share', 'शेयर')}</span>
        </Button>
      </Card>

      {/* Overview tiles */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile label={t('Accuracy', 'सटीकता')} value={overview.accuracy == null ? '—' : <CountUp value={overview.accuracy} suffix="%" liteMode={liteMode} />} icon={Target} hint={`${t('Best', 'सर्वश्रेष्ठ')} ${overview.bestScore ?? '—'}%`} />
        <StatTile label={t('Streak', 'स्ट्रीक')} value={<CountUp value={streakDays} liteMode={liteMode} />} icon={Flame} tone="warning" hint={t('days in a row', 'लगातार दिन')} />
        <StatTile label={t('Mocks', 'मॉक')} value={<CountUp value={overview.attempts} liteMode={liteMode} />} icon={Trophy} hint={t('completed', 'पूरे किए')} />
        <StatTile label={t('Study time', 'अध्ययन समय')} value={overview.studyTime} icon={Clock} hint={t('across all mocks', 'सभी मॉक में')} />
      </div>

      {/* Trends */}
      <Card>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-[15px] font-extrabold text-[var(--rk-ink)] flex items-center gap-2">
              <BarChart3 size={16} aria-hidden="true" />
              {t('Trend · last 12 mocks', 'ट्रेंड · पिछले 12 मॉक')}
            </h3>
            <SegmentedControl options={metricOptions} value={metric} onChange={setMetric} label={t('Trend metric', 'ट्रेंड मेट्रिक')} />
          </div>
          {trendPoints.length >= 1 ? (
            <TrendChart
              points={trendPoints}
              metric={metric}
              label={metric === 'speed' ? 'Seconds per question' : metric === 'accuracy' ? 'Accuracy percent' : 'Score percent'}
            />
          ) : (
            <p className="rk-body text-[var(--rk-muted)]">{t('This metric is not recorded for your mocks yet.', 'इस मेट्रिक का डेटा अभी नहीं है।')}</p>
          )}
          {metric === 'speed' ? <p className="rk-caption text-[var(--rk-muted)]">{t('Lower is faster. Average seconds per question.', 'कम संख्या = तेज़। औसत सेकंड प्रति प्रश्न।')}</p> : null}
        </div>
      </Card>

      {/* Subject mastery */}
      <Card>
        <h3 className="text-[15px] font-extrabold text-[var(--rk-ink)] mb-3">{t('Subject mastery', 'विषय में महारत')}</h3>
        {subjects.length === 0 ? (
          <p className="rk-body text-[var(--rk-muted)]">{t('Subject breakdown appears after your first scored mock.', 'पहला स्कोर आने के बाद विषयवार विश्लेषण दिखेगा।')}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 md:items-center">
            {subjects.length >= 3 ? <RadarChart subjects={subjects.slice(0, 6)} /> : null}
            <ul className="space-y-3 m-0 p-0 list-none">
              {subjects.map((s) => (
                <li key={s.name} className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[14px] font-bold text-[var(--rk-ink)] truncate">{s.name}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-[13px] font-extrabold text-[var(--rk-ink)]">{Math.round(s.avgScore)}%</span>
                      <Chip tone={s.band.tone}>{s.band.label}</Chip>
                    </span>
                  </div>
                  <div
                    className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden"
                    role="meter"
                    aria-label={`${s.name}: ${Math.round(s.avgScore)} percent, ${s.band.label}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(s.avgScore)}
                  >
                    <m.div
                      className="h-full rounded-full bg-[var(--rk-action)] origin-left"
                      style={{ width: '100%' }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: clamp(s.avgScore, 0, 100) / 100 }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <p className="rk-caption text-[var(--rk-muted)] mt-1">{formatCount(s.n, 'mock', 'mocks')}{isNum(s.avgAcc) ? ` · ${Math.round(s.avgAcc)}% ${t('accuracy', 'सटीकता')}` : ''}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Focus next */}
      <Card>
        <h3 className="text-[15px] font-extrabold text-[var(--rk-ink)] mb-3 flex items-center gap-2">
          <Lightbulb size={16} aria-hidden="true" />
          {t('Focus next', 'अगला फ़ोकस')}
        </h3>
        {focusNext.length === 0 ? (
          <p className="rk-body text-[var(--rk-muted)]">{t('Every tracked subject is in the Strong band. Keep the streak going with a mixed mock.', 'सभी विषय Strong में हैं। मिक्स्ड मॉक से स्ट्रीक जारी रखें।')}</p>
        ) : (
          <ol className="space-y-2 m-0 p-0 list-none">
            {focusNext.map((s, i) => (
              <li key={s.name} className="flex items-start gap-3 rounded-[var(--rk-r-sm)] bg-[var(--rk-surface-2)] p-3">
                <span className="font-mono-num text-[13px] font-extrabold text-[var(--rk-action-ink)] mt-0.5">{i + 1}</span>
                <p className="rk-body text-[var(--rk-ink)] m-0 min-w-0">
                  {t('Revise', 'दोहराएँ')} <strong>{s.name}</strong> — {t('average', 'औसत')} {Math.round(s.avgScore)}% {t('over', 'में')} {formatCount(s.n, 'mock', 'mocks')}. {t('Target 60% next.', 'अगला लक्ष्य 60%।')}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </section>
  );
}

export default ProgressHub;
