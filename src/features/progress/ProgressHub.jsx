import { useEffect, useMemo, useState, useCallback } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import {
  Share2, Flame, Target, Clock, BarChart3, Lightbulb, Trophy,
  ChevronRight, TrendingUp, TrendingDown, Minus, ArrowUpRight, CalendarDays,
} from 'lucide-react';
import { Card, Chip, Button, ProgressRing, StatTile, SegmentedControl, EmptyState } from '../../design-system';
import { computeUserLevelStats, formatCount, getLocalDateKey } from '../../shared/testUtils';
import { SYLLABUS_SUMMARY } from '../../core/exams.js';

/*
 * "My Progress" hub. READ-ONLY over existing attempt records (no schema, no writes).
 * Every metric is derived from fields the app already stores on each attempt:
 *   date, score, maxScore, scorePct, correct, wrong, skipped, accuracy, avgTimeSec,
 *   questionTimes (seconds per question id), subject.
 * Missing fields are skipped, never guessed.
 *
 * Craft contract (docs/UI-UX-NORTH-STAR.md):
 *   - One hero number per screen, then supporting tiles, then charts, then lists.
 *   - Every label >= 12px, every interactive target >= 44px, every chart has an
 *     accessible text summary, and colour never carries meaning on its own.
 *   - Hindi and English read the same hierarchy; no English-only chart chrome.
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
function questionsOf(a) {
  return Number(a?.correct || 0) + Number(a?.wrong || 0) + Number(a?.skipped || 0);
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
const fmtShortDate = (time, locale) => {
  if (!time) return '—';
  try {
    return new Date(time).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  } catch {
    return '—';
  }
};

// Prefers-reduced-motion and low-end (data saver / low memory) disable count-up animation.
function shouldAnimate(liteMode = false) {
  if (liteMode || typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  if ((navigator.deviceMemory || 8) <= 2) return false;
  return true;
}

/* A count-up is decoration: screen readers get the final value once, in a live-safe span. */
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
  if (!isNum(value)) return <>—</>;
  return (
    <>
      <span aria-hidden="true">{`${shown}${suffix}`}</span>
      <span className="sr-only">{`${value}${suffix}`}</span>
    </>
  );
}

/* ---------- Small shared pieces ---------- */

function Label({ children }) {
  return (
    <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[var(--rk-ink)]">
      {children}
    </h3>
  );
}

function DeltaChip({ delta, suffix = ' pts', label }) {
  if (!isNum(delta) || Math.abs(delta) < 1) {
    return (
      <Chip tone="neutral" icon={Minus}>
        {label}
      </Chip>
    );
  }
  const up = delta > 0;
  return (
    <Chip tone={up ? 'success' : 'danger'} icon={up ? TrendingUp : TrendingDown}>
      {`${up ? '+' : '−'}${Math.abs(Math.round(delta))}${suffix}`}
    </Chip>
  );
}

/* ---------- 7-day consistency bars ---------- */

function ConsistencyBars({ days, hi, maxQuestions }) {
  const labels = hi
    ? ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className="flex items-end justify-between gap-1.5 sm:gap-2" role="list">
      {days.map((day) => {
        const pct = day.questions > 0 ? Math.max(10, Math.round((day.questions / Math.max(1, maxQuestions)) * 100)) : 4;
        return (
          <div key={day.key} role="listitem" className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span
              className={`font-mono-num text-[12px] font-bold leading-none ${day.questions ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)]'}`}
            >
              {day.questions || '·'}
            </span>
            <div
              className="relative flex h-24 w-full items-end justify-center rounded-[var(--rk-r-xs)] bg-[var(--rk-surface-2)]"
              role="img"
              aria-label={`${labels[day.weekday]}: ${day.questions} ${hi ? 'प्रश्न' : 'questions'}`}
            >
              <m.div
                className="w-full rounded-[var(--rk-r-xs)]"
                style={{
                  backgroundColor: day.questions ? 'var(--rk-action)' : 'var(--rk-border)',
                  opacity: day.isToday ? 1 : day.questions ? 0.82 : 1,
                }}
                initial={{ height: 0 }}
                animate={{ height: `${pct}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
              {day.isToday ? (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[var(--rk-r-xs)] ring-1 ring-inset ring-[var(--rk-border-strong)]" />
              ) : null}
            </div>
            <span className={`text-[12px] leading-none ${day.isToday ? 'font-extrabold text-[var(--rk-ink)]' : 'font-medium text-[var(--rk-muted)]'}`}>
              {labels[day.weekday]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Trend line / area (pure SVG, labelled, no gradient soup) ---------- */

function TrendChart({ points, metric, label, t }) {
  const reduced = useReducedMotion();
  const W = 340;
  const H = 178;
  const PAD = { l: 36, r: 14, t: 16, b: 30 };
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
  const mean = avg(values);
  const last = points[points.length - 1];
  const lastX = x(points.length - 1);
  const lastY = y(last.v);

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="h-auto w-full max-w-full">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(tick)} y2={y(tick)} stroke="var(--rk-border)" strokeDasharray="3 5" />
            <text x={PAD.l - 7} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="var(--rk-muted)" className="font-mono-num">
              {Math.round(tick)}
            </text>
          </g>
        ))}

        {isNum(mean) ? (
          <g>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(mean)}
              y2={y(mean)}
              stroke="var(--rk-border-strong)"
              strokeWidth={1}
              strokeDasharray="2 4"
            />
            <text x={W - PAD.r} y={y(mean) - 6} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--rk-muted)">
              {`${t('avg', 'औसत')} ${Math.round(mean)}${unit}`}
            </text>
          </g>
        ) : null}

        <m.path d={area} fill="var(--rk-action)" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 0.09 }} transition={{ duration: 0.5 }} />
        <m.path
          d={d}
          fill="none"
          stroke="var(--rk-action)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />

        {points.map((p, i) => (
          <g key={p.key}>
            <circle cx={x(i)} cy={y(p.v)} r={i === points.length - 1 ? 5 : 3.5} fill="var(--rk-surface-1)" stroke="var(--rk-action)" strokeWidth={2}>
              <title>{`${p.title}: ${Math.round(p.v)}${unit}`}</title>
            </circle>
          </g>
        ))}

        <text x={PAD.l} y={H - 8} fontSize="12" fill="var(--rk-muted)">{t('Oldest', 'पुराना')}</text>
        <text x={W - PAD.r} y={H - 8} fontSize="12" fill="var(--rk-muted)" textAnchor="end">{t('Latest', 'नवीनतम')}</text>

        <g aria-hidden="true">
          <rect x={lastX - 30} y={Math.max(0, lastY - 30)} width={60} height={19} rx={5} fill="var(--rk-ink)" opacity={0.92} />
          <text x={lastX} y={Math.max(0, lastY - 30) + 14} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--rk-surface-1)">
            {`${Math.round(last.v)}${unit}`}
          </text>
        </g>
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}

/* ---------- Radar (subject strength); labels use full names on hover ---------- */

function RadarChart({ subjects, t }) {
  const reduced = useReducedMotion();
  const S = 300;
  const cx = S / 2;
  const cy = S / 2;
  const R = 82;
  const n = subjects.length;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = (clamp(v, 0, 100) / 100) * R;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = subjects.map((s, i) => pt(i, s.avgScore).join(',')).join(' ');
  const summary = `${t('Subject strength radar', 'विषय शक्ति चक्र')}: ${subjects.map((s) => `${s.name} ${Math.round(s.avgScore)}%`).join(', ')}`;
  return (
    <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={summary} className="mx-auto h-auto w-full max-w-[300px]">
      {[25, 50, 75, 100].map((ring) => (
        <polygon key={ring} points={subjects.map((_, i) => pt(i, ring).join(',')).join(' ')} fill="none" stroke="var(--rk-border)" strokeWidth={1} />
      ))}
      {subjects.map((_, i) => {
        const [px, py] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={px} y2={py} stroke="var(--rk-border)" />;
      })}
      <m.polygon
        points={poly}
        fill="var(--rk-action)"
        fillOpacity={0.16}
        stroke="var(--rk-action)"
        strokeWidth={2}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      />
      {subjects.map((s, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const lx = cx + Math.cos(a) * (R + 22);
        const ly = cy + Math.sin(a) * (R + 22);
        const anchor = Math.abs(lx - cx) < 6 ? 'middle' : lx > cx ? 'start' : 'end';
        return (
          <text key={s.name} x={lx} y={ly + 4} fontSize="12" fontWeight="700" fill="var(--rk-ink)" textAnchor={anchor}>
            {s.short}
            <title>{`${s.name}: ${Math.round(s.avgScore)}%`}</title>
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
    ['Study time', stats.studyTime],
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

export function ProgressHub({
  attempts = [],
  streakDays = 0,
  xp = 0,
  isDark = false,
  uiLang = 'en',
  liteMode = false,
  targetExam,
  onPracticeSubject,
  onViewAttempt,
}) {
  const [metric, setMetric] = useState('score');
  const [sharing, setSharing] = useState(false);
  const [showAllAttempts, setShowAllAttempts] = useState(false);
  const hi = uiLang === 'hi';
  const locale = hi ? 'hi-IN' : 'en-IN';
  const t = useCallback((en, hiText) => (hi ? hiText : en), [hi]);

  const examAttempts = useMemo(() => attempts.filter((attempt) => {
    const attemptExamId = attempt.examId || attempt.exam_id;
    return !targetExam?.id || !attemptExamId || attemptExamId === targetExam.id;
  }), [attempts, targetExam?.id]);
  const sorted = useMemo(() => [...examAttempts].sort((a, b) => attemptTime(a) - attemptTime(b)), [examAttempts]);

  const overview = useMemo(() => {
    const scores = sorted.map(scorePctOf);
    const accs = sorted.map((a) => (isNum(a.accuracy) ? a.accuracy : null));
    const scoreList = scores.filter(isNum);
    return {
      attempts: sorted.length,
      avgScore: avg(scores) == null ? null : Math.round(avg(scores)),
      bestScore: scoreList.length ? Math.round(Math.max(...scoreList)) : null,
      accuracy: avg(accs) == null ? null : Math.round(avg(accs)),
      studyTime: fmtDuration(sorted.reduce((s, a) => s + studySecondsOf(a), 0)),
      questions: sorted.reduce((s, a) => s + questionsOf(a), 0),
    };
  }, [sorted]);

  const levelStats = useMemo(() => computeUserLevelStats(xp, sorted, streakDays), [xp, sorted, streakDays]);

  // Latest mock vs the running average: an honest, instantly readable trend.
  const latestVsAvg = useMemo(() => {
    if (sorted.length < 2 || !isNum(overview.avgScore)) return null;
    const latest = scorePctOf(sorted[sorted.length - 1]);
    if (!isNum(latest)) return null;
    return latest - overview.avgScore;
  }, [sorted, overview.avgScore]);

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
      if (!map.has(name)) map.set(name, { name, scores: [], accs: [], questions: 0 });
      const g = map.get(name);
      const s = scorePctOf(a);
      if (isNum(s)) g.scores.push(s);
      if (isNum(a.accuracy)) g.accs.push(a.accuracy);
      g.questions += questionsOf(a);
    });
    return [...map.values()]
      .map((g) => ({ name: g.name, n: Math.max(g.scores.length, g.accs.length), questions: g.questions, avgScore: avg(g.scores), avgAcc: avg(g.accs) }))
      .filter((g) => isNum(g.avgScore))
      .map((g) => ({ ...g, band: masteryBand(g.avgScore), short: g.name.length > 12 ? `${g.name.slice(0, 11)}…` : g.name }))
      .sort((a, b) => a.avgScore - b.avgScore);
  }, [sorted]);

  const focusNext = useMemo(() => subjects.filter((s) => s.band.key !== 'strong').slice(0, 2), [subjects]);

  const weekActivity = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      buckets.push({ key: getLocalDateKey(date), weekday: date.getDay(), questions: 0, isToday: offset === 0 });
    }
    const byKey = new Map(buckets.map((b) => [b.key, b]));
    sorted.forEach((attempt) => {
      const time = attemptTime(attempt);
      if (!time) return;
      const bucket = byKey.get(getLocalDateKey(new Date(time)));
      if (bucket) bucket.questions += questionsOf(attempt);
    });
    return buckets;
  }, [sorted]);

  const weekTotal = weekActivity.reduce((s, d) => s + d.questions, 0);
  const activeDays = weekActivity.filter((d) => d.questions > 0).length;
  const weekMax = Math.max(1, ...weekActivity.map((d) => d.questions));

  const syllabusSubjects = useMemo(() => SYLLABUS_SUMMARY[targetExam?.id]?.subjects || [], [targetExam?.id]);
  const masteryRows = useMemo(() => syllabusSubjects.map((subject) => {
    const rows = sorted.filter((item) => item.subject === subject.name);
    const questions = rows.reduce((sum, item) => sum + questionsOf(item), 0);
    const correctCount = rows.reduce((sum, item) => sum + Number(item.correct || 0), 0);
    const accuracyValue = questions ? Math.round((correctCount / questions) * 100) : (avg(rows.map((item) => (isNum(item.accuracy) ? item.accuracy : null))) ?? null);
    const speed = avg(rows.map((item) => (isNum(item.avgTimeSec) ? item.avgTimeSec : null)));
    const band = masteryBand(accuracyValue);
    const status = accuracyValue == null
      ? t('Not started', 'शुरू नहीं')
      : accuracyValue >= 75 ? t('Strong', 'मजबूत') : accuracyValue >= 50 ? t('Improving', 'सुधर रहा') : t('Needs work', 'मेहनत चाहिए');
    return { ...subject, rows, questions, accuracyValue, speed, status, band };
  }), [syllabusSubjects, sorted, t]);

  const share = useCallback(async () => {
    setSharing(true);
    try {
      const canvas = await renderShareCard({
        avgScore: overview.avgScore,
        attempts: overview.attempts,
        accuracy: overview.accuracy,
        streak: streakDays,
        studyTime: overview.studyTime,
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
  const visibleAttempts = showAllAttempts ? [...sorted].reverse() : [...sorted].reverse().slice(0, 5);

  const metricOptions = [
    { value: 'score', label: t('Score', 'स्कोर') },
    { value: 'accuracy', label: t('Accuracy', 'सटीकता') },
    { value: 'speed', label: t('Speed', 'गति') },
  ];

  return (
    <section aria-labelledby="progress-hub-title" className="rv-progress-hub space-y-4">

      {/* 1. Hero: one number, one ring, one action */}
      <Card className="relative overflow-hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`rk-kicker text-[var(--rk-muted)] ${hi ? 'rk-lang-hi' : ''}`}>{t('Performance snapshot', 'प्रदर्शन सार')}</p>
            <h2 id="progress-hub-title" className="mt-1 font-display text-[24px] sm:text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--rk-ink)]">
              {t('My Progress', 'मेरी प्रगति')}
            </h2>
            <p className="rk-caption mt-0.5 truncate text-[var(--rk-muted)]">
              {levelStats.levelName} · {targetExam?.name || t('All exams', 'सभी परीक्षाएँ')}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={share}
            disabled={sharing}
            aria-label={t('Share progress card', 'प्रगति कार्ड शेयर करें')}
            className="shrink-0 px-3"
          >
            <Share2 size={16} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t('Share', 'शेयर')}</span>
          </Button>
        </div>

        <div className="mt-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="rk-metric-hero text-[40px] font-extrabold text-[var(--rk-ink)] sm:text-[46px]">
                <CountUp value={overview.avgScore} suffix="%" liteMode={liteMode} />
              </span>
              {overview.attempts > 1 ? (
                <DeltaChip delta={latestVsAvg} label={t('steady', 'स्थिर')} />
              ) : null}
            </div>
            <p className="rk-caption mt-1 text-[var(--rk-muted)]">
              {t('Average score', 'औसत स्कोर')} · {formatCount(overview.attempts, 'mock', 'mocks')}
              {overview.bestScore != null ? ` · ${t('best', 'सर्वश्रेष्ठ')} ${overview.bestScore}%` : ''}
            </p>
          </div>
          <ProgressRing
            value={levelStats.levelProgressPct}
            size={84}
            stroke={7}
            label={`${t('Level progress', 'लेवल प्रगति')} ${levelStats.levelProgressPct}%`}
          >
            <div className="text-center leading-none">
              <span className="font-mono-num text-[18px] font-extrabold text-[var(--rk-ink)]">L{levelStats.level}</span>
              <span className="mt-0.5 block text-[12px] font-bold text-[var(--rk-muted)]">{levelStats.levelProgressPct}%</span>
            </div>
          </ProgressRing>
        </div>

        {levelStats.next ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--rk-muted)]">
            <ArrowUpRight size={13} aria-hidden="true" />
            {`${formatCount(levelStats.xpToNextLevel, 'XP', 'XP')} ${t('to', 'तक')} ${levelStats.next.name}`}
          </p>
        ) : null}
      </Card>

      {/* 2. Supporting numbers */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile hi={hi} label={t('Accuracy', 'सटीकता')} value={overview.accuracy == null ? '—' : <CountUp value={overview.accuracy} suffix="%" liteMode={liteMode} />} icon={Target} hint={`${t('best', 'सर्वश्रेष्ठ')} ${overview.bestScore ?? '—'}%`} />
        <StatTile hi={hi} label={t('Streak', 'स्ट्रीक')} value={<CountUp value={streakDays} liteMode={liteMode} />} icon={Flame} tone="warning" hint={t('days in a row', 'लगातार दिन')} />
        <StatTile hi={hi} label={t('Questions', 'प्रश्न')} value={<CountUp value={overview.questions} liteMode={liteMode} />} icon={Trophy} hint={t('attempted in total', 'कुल हल किए')} />
        <StatTile hi={hi} label={t('Study time', 'अध्ययन समय')} value={overview.studyTime} icon={Clock} hint={t('across all mocks', 'सभी मॉक में')} />
      </div>

      {/* 3. Empty state sits after the honest zeros, with the next real action */}
      {noAttempts ? (
        <Card>
          <EmptyState
            title={t('Your analytics start here', 'आपका विश्लेषण यहाँ से शुरू होगा')}
            body={t(
              'No completed attempts for this exam yet. Finish a chapter-wise mock to unlock scores, accuracy, speed and subject mastery.',
              'इस परीक्षा का कोई पूरा प्रयास नहीं है। पहला चैप्टर-वाइज़ मॉक पूरा करें — स्कोर, सटीकता, गति और विषय की पकड़ अपने आप दिखेगी।',
            )}
            action={(
              <Button variant="primary" onClick={() => onPracticeSubject?.(null)} className="px-5">
                {t('Start a chapter mock', 'चैप्टर मॉक शुरू करें')}
              </Button>
            )}
          />
        </Card>
      ) : null}

      {/* 4. Consistency */}
      <Card aria-label={t('7-day consistency', '7-दिन की निरंतरता')}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <Label>
            <CalendarDays size={16} aria-hidden="true" />
            {t('7-day consistency', '7-दिन की निरंतरता')}
          </Label>
          <p className="text-[12px] font-semibold text-[var(--rk-muted)]">
            {`${weekTotal} ${t('questions', 'प्रश्न')} · ${activeDays}/7 ${t('active days', 'सक्रिय दिन')}`}
          </p>
        </div>
        <ConsistencyBars days={weekActivity} hi={hi} maxQuestions={weekMax} />
        <p className="mt-3 text-[12px] leading-relaxed text-[var(--rk-muted)]">
          {weekTotal === 0
            ? t('A 20-question chapter mock is enough to start the habit.', 'आदत शुरू करने के लिए 20 सवाल का एक चैप्टर मॉक काफ़ी है।')
            : t('Bar height = questions solved that day. Today is outlined.', 'बार की ऊँचाई = उस दिन हल किए प्रश्न। आज का दिन घेरे में है।')}
        </p>
      </Card>

      {/* 5. Trend */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label>
            <BarChart3 size={16} aria-hidden="true" />
            {t('Trend · last 12 mocks', 'ट्रेंड · पिछले 12 मॉक')}
          </Label>
          <SegmentedControl options={metricOptions} value={metric} onChange={setMetric} label={t('Trend metric', 'ट्रेंड मेट्रिक')} />
        </div>
        <div className="mt-3">
          {trendPoints.length >= 1 ? (
            <TrendChart
              points={trendPoints}
              metric={metric}
              label={metric === 'speed' ? t('Seconds per question', 'प्रति प्रश्न सेकंड') : metric === 'accuracy' ? t('Accuracy percent', 'सटीकता प्रतिशत') : t('Score percent', 'स्कोर प्रतिशत')}
              t={t}
            />
          ) : (
            <p className="rk-body text-[var(--rk-muted)]">{t('This metric is not recorded for your mocks yet.', 'इस मेट्रिक का डेटा अभी दर्ज नहीं है।')}</p>
          )}
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-[var(--rk-muted)]">
          {metric === 'speed'
            ? t('Lower is faster. Dotted line is your average seconds per question.', 'कम = तेज़। बिंदु-रेखा आपका औसत सेकंड/प्रश्न है।')
            : t('Dotted line is your average. A rising line means the practice is working.', 'बिंदु-रेखा आपका औसत है। लाइन ऊपर जाए तो मेहनत रंग ला रही है।')}
        </p>
      </Card>

      {/* 6. Subject mastery (syllabus-complete, honest empty states) */}
      <Card aria-label={t('Subject-wise mastery breakdown', 'विषय-वार महारत विवरण')}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <Label>
            <Target size={16} aria-hidden="true" />
            {t('Subject-wise mastery', 'विषय-वार महारत')}
          </Label>
          <p className="text-[12px] font-semibold text-[var(--rk-muted)]">{t('Accuracy per subject', 'हर विषय की सटीकता')}</p>
        </div>

        {masteryRows.length === 0 ? (
          <p className="rk-body text-[var(--rk-muted)]">{t('Exam subject data is not available yet.', 'परीक्षा का विषय डेटा अभी उपलब्ध नहीं है।')}</p>
        ) : (
          <ul className="m-0 list-none space-y-3 p-0">
            {masteryRows.map((row) => {
              const pct = row.accuracyValue;
              const width = isNum(pct) ? clamp(pct, 0, 100) : 0;
              const color = row.band?.tone === 'success' ? 'var(--rk-success)' : row.band?.tone === 'warning' ? 'var(--rk-gold)' : row.band?.tone === 'danger' ? 'var(--rk-danger)' : 'var(--rk-border-strong)';
              return (
                <li key={row.name} className="rounded-[var(--rk-r-sm)] border border-[var(--rk-border)] bg-[var(--rk-surface-2)] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-[var(--rk-ink)]">{row.name}</p>
                      <p className="mt-0.5 text-[12px] text-[var(--rk-muted)]">
                        {`${row.questions} ${t('Qs', 'प्रश्न')} · ${row.speed == null ? '—' : `${Math.round(row.speed)}s/${t('Q', 'प्र')}`}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono-num text-[14px] font-extrabold text-[var(--rk-ink)]">{pct == null ? '—' : `${pct}%`}</span>
                      <Chip tone={row.band?.tone || 'neutral'}>{row.status}</Chip>
                    </div>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--rk-surface-3)]"
                    role="meter"
                    aria-label={`${row.name}: ${pct == null ? 0 : pct}%`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct == null ? 0 : pct}
                  >
                    <m.div
                      className="h-full origin-left rounded-full"
                      style={{ width: '100%', backgroundColor: color }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: width / 100 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  {onPracticeSubject ? (
                    <button
                      type="button"
                      onClick={() => onPracticeSubject(row.name)}
                      className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[var(--rk-action-ink)]"
                    >
                      {t('Practice this subject', 'इस विषय का अभ्यास')}
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {subjects.length >= 3 ? (
          <div className="mt-4 hidden border-t border-[var(--rk-border)] pt-4 md:block">
            <RadarChart subjects={subjects.slice(0, 6)} t={t} />
            <p className="mt-1 text-center text-[12px] text-[var(--rk-muted)]">
              {t('Shape shows where your scored mocks are strong.', 'आकार दिखाता है कि स्कोर वाले मॉक में ताकत कहाँ है।')}
            </p>
          </div>
        ) : null}
      </Card>

      {/* 7. Focus next */}
      <Card>
        <Label>
          <Lightbulb size={16} aria-hidden="true" />
          {t('Focus next', 'अगला फ़ोकस')}
        </Label>
        <div className="mt-3">
          {focusNext.length === 0 ? (
            <p className="rk-body text-[var(--rk-muted)]">
              {subjects.length === 0
                ? t('Finish one scored mock and RankVolt will pick your two weakest subjects here.', 'एक स्कोर वाला मॉक पूरा करें — RankVolt यहाँ आपके दो कमज़ोर विषय चुन देगा।')
                : t('Every tracked subject is in the Strong band. Keep the streak going with a mixed mock.', 'सभी विषय मजबूत हैं। मिक्स्ड मॉक से स्ट्रीक जारी रखें।')}
            </p>
          ) : (
            <ol className="m-0 list-none space-y-2 p-0">
              {focusNext.map((s, i) => (
                <li key={s.name} className="flex items-center gap-3 rounded-[var(--rk-r-sm)] bg-[var(--rk-surface-2)] p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--rk-surface-1)] font-mono-num text-[13px] font-extrabold text-[var(--rk-action-ink)]">
                    {i + 1}
                  </span>
                  <p className="m-0 min-w-0 flex-1 text-[13px] leading-relaxed text-[var(--rk-ink)]">
                    {`${t('Revise', 'दोहराएँ')} `}
                    <strong className="font-extrabold">{s.name}</strong>
                    {` — ${t('average', 'औसत')} ${Math.round(s.avgScore)}% ${t('over', 'में')} ${formatCount(s.n, 'mock', 'mocks')}.`}
                  </p>
                  {onPracticeSubject ? (
                    <button
                      type="button"
                      onClick={() => onPracticeSubject(s.name)}
                      aria-label={`${t('Practice', 'अभ्यास')} ${s.name}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[var(--rk-r-sm)] px-2 text-[13px] font-extrabold text-[var(--rk-action-ink)]"
                    >
                      {t('Start', 'शुरू')}
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </Card>

      {/* 8. Recent attempts */}
      <Card aria-label={t('Recent attempts history', 'हाल के प्रयासों का इतिहास')}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <Label>{t('Recent attempts', 'हाल के प्रयास')}</Label>
          {sorted.length > 5 ? (
            <button
              type="button"
              onClick={() => setShowAllAttempts((v) => !v)}
              className="inline-flex min-h-[44px] items-center text-[13px] font-extrabold text-[var(--rk-action-ink)]"
            >
              {showAllAttempts ? t('Show less', 'कम दिखाएँ') : `${t('Show all', 'सभी दिखाएँ')} (${sorted.length})`}
            </button>
          ) : null}
        </div>

        {sorted.length === 0 ? (
          <p className="rk-body text-[var(--rk-muted)]">
            {t('Your completed chapter-wise mocks and tests will appear here, with scorecards and solutions.', 'आपके पूरे किए चैप्टर-वाइज़ मॉक यहाँ दिखेंगे — स्कोरकार्ड और हल के साथ।')}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[var(--rk-border)] p-0">
            {visibleAttempts.map((attempt, index) => {
              const pct = scorePctOf(attempt);
              const band = masteryBand(pct);
              const time = attemptTime(attempt);
              const title = attempt.testTitle || attempt.title || attempt.subject || t('Practice attempt', 'अभ्यास प्रयास');
              return (
                <li key={attempt.id || index} className="flex items-center gap-3 py-2.5">
                  <span
                    className="flex h-10 w-12 shrink-0 items-center justify-center rounded-[var(--rk-r-xs)] font-mono-num text-[13px] font-extrabold"
                    style={{
                      backgroundColor: pct == null ? 'var(--rk-surface-2)' : 'var(--rk-surface-2)',
                      color: band?.tone === 'success' ? 'var(--rk-success)' : band?.tone === 'warning' ? 'var(--rk-gold-ink)' : band?.tone === 'danger' ? 'var(--rk-danger)' : 'var(--rk-muted)',
                    }}
                  >
                    {pct == null ? '—' : `${Math.round(pct)}%`}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold text-[var(--rk-ink)]">{title}</p>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--rk-muted)]">
                      {`${isNum(attempt.accuracy) ? `${Math.round(attempt.accuracy)}% ${t('accuracy', 'सटीकता')}` : t('accuracy —', 'सटीकता —')} · ${fmtShortDate(time, locale)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewAttempt?.(attempt)}
                    aria-label={`${t('View scorecard', 'स्कोरकार्ड देखें')}: ${title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-end gap-1 rounded-[var(--rk-r-sm)] px-1 text-[13px] font-extrabold text-[var(--rk-action-ink)]"
                  >
                    <span className="hidden sm:inline">{t('View', 'देखें')}</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

export default ProgressHub;
