import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Calendar, Sparkles } from 'lucide-react';
import { BENTO_ITEM } from './motion';
import { formatCount } from '../shared/testUtils';

function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(d) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ================================================================
// 12-WEEK (84-DAY) STUDY CONSISTENCY HEATMAP
// Platinum Sapphire intensity tiers (Light) · Liquid Gold tiers (Dark)
// ================================================================
export function StudyConsistencyHeatmap({ attempts = [], streakDays = 0, lastActiveDate = null, isDark = true }) {
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, activeDaysCount, totalTests84, monthLabels } = useMemo(() => {
    const byDate = {};

    attempts.forEach((a) => {
      const ts = a.timestamp || a.completedAt || a.createdAt || a.date;
      if (!ts) return;
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return;
      const key = toDateKey(d);
      if (!byDate[key]) byDate[key] = { tests: 0, qs: 0, accSum: 0 };
      byDate[key].tests += 1;
      byDate[key].qs += (a.correct || 0) + (a.wrong || 0);
      byDate[key].accSum += Number(a.accuracy || 0);
    });

    // Reflect current streak continuity even on days with Focus/Notes activity
    if (streakDays > 0) {
      const anchor = lastActiveDate ? new Date(`${lastActiveDate}T12:00:00`) : new Date();
      if (!Number.isNaN(anchor.getTime())) {
        for (let s = 0; s < Math.min(streakDays, 84); s++) {
          const d = new Date(anchor);
          d.setDate(anchor.getDate() - s);
          const key = toDateKey(d);
          if (!byDate[key]) byDate[key] = { tests: 0, qs: 0, accSum: 0, streakDay: true };
          else byDate[key].streakDay = true;
        }
      }
    }

    // Build 12 full weeks (84 days) ending today
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const totalDays = 84;
    const start = new Date(today);
    start.setDate(today.getDate() - (totalDays - 1));

    const cols = [];
    const labels = [];
    let activeCount = 0;
    let tests84 = 0;
    let lastMonth = '';

    for (let w = 0; w < 12; w++) {
      const col = [];
      for (let r = 0; r < 7; r++) {
        const idx = w * 7 + r;
        const d = new Date(start);
        d.setDate(start.getDate() + idx);
        const key = toDateKey(d);
        const info = byDate[key];
        const tests = info?.tests || 0;
        const qs = info?.qs || 0;
        const avgAcc = tests > 0 ? Math.round(info.accSum / tests) : null;
        const isActive = tests > 0 || Boolean(info?.streakDay);
        if (isActive) activeCount += 1;
        tests84 += tests;

        let level = 0;
        if (tests >= 3 || qs >= 60) level = 4;
        else if (tests >= 2 || qs >= 30) level = 3;
        else if (tests >= 1 || qs >= 10) level = 2;
        else if (info?.streakDay) level = 1;

        if (r === 0) {
          const mLabel = d.toLocaleDateString('en-IN', { month: 'short' });
          labels.push(mLabel !== lastMonth ? mLabel : '');
          lastMonth = mLabel;
        }

        col.push({
          key,
          label: formatShortDate(d),
          isToday: idx === totalDays - 1,
          tests,
          qs,
          avgAcc,
          streakDay: Boolean(info?.streakDay),
          level
        });
      }
      cols.push(col);
    }

    return { weeks: cols, activeDaysCount: activeCount, totalTests84: tests84, monthLabels: labels };
  }, [attempts, streakDays, lastActiveDate]);

  const getTileStyle = (level, isToday) => {
    const darkPalette = [
      'rgba(255,255,255,0.045)',
      'rgba(230,190,115,0.24)',
      'rgba(230,190,115,0.48)',
      'rgba(230,190,115,0.74)',
      '#FAEAAC'
    ];
    const lightPalette = [
      'rgba(11,18,33,0.06)',
      'var(--rk-heat-1, rgba(37,87,245,0.22))',
      'var(--rk-heat-2, rgba(37,87,245,0.46))',
      'var(--rk-heat-3, rgba(37,87,245,0.74))',
      'var(--rk-heat-4, #0B1221)'
    ];
    const bg = isDark ? darkPalette[level] : lightPalette[level];
    return {
      backgroundColor: bg,
      boxShadow:
        level >= 4
          ? isDark
            ? '0 0 10px rgba(230,190,115,0.55)'
            : 'var(--rk-heat-glow, 0 0 8px rgba(37,87,245,0.35))'
          : undefined,
      outline: isToday
        ? isDark
          ? '1.5px solid #FAEAAC'
          : '1.5px solid var(--rk-heat-today, #2557F5)'
        : undefined
    };
  };

  const todayCell = weeks[weeks.length - 1]?.[6];
  const inspected = selectedDay || todayCell;

  return (
    <motion.section variants={BENTO_ITEM} className="rk-surface p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] flex items-center gap-1.5">
            <Calendar size={12} className="text-[var(--rk-terracotta)]" />
            <span>12-Week Study Consistency</span>
          </p>
          <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
            84-Day Focus Heatmap
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="rk-pill-terracotta px-2.5 py-1 rounded-full font-mono-num text-[11px] font-extrabold">
            {formatCount(activeDaysCount, 'Active Day', 'Active Days')}
          </span>
          <span className="rk-pill-gold px-2.5 py-1 rounded-full font-mono-num text-[11px] font-extrabold flex items-center gap-1">
            <Flame size={11} /> {formatCount(streakDays, 'day')} Streak
          </span>
        </div>
      </div>

      {/* Heatmap Matrix */}
      <div className="overflow-x-auto no-scrollbar pb-1">
        <div className="min-w-[300px] space-y-1.5">
          {/* Month Row */}
          <div className="grid grid-cols-12 gap-1.5 text-[10px] font-mono-num font-bold text-[var(--rk-muted)] px-0.5">
            {monthLabels.map((m, idx) => (
              <span key={idx} className="whitespace-nowrap">{m}</span>
            ))}
          </div>

          {/* 12 Weeks × 7 Days Grid */}
          <div className="grid grid-cols-12 gap-1.5">
            {weeks.map((col, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {col.map((cell) => (
                  <motion.button
                    key={cell.key}
                    type="button"
                    whileHover={{ scale: 1.24 }}
                    whileTap={{ scale: 0.92 }}
                    onMouseEnter={() => setSelectedDay(cell)}
                    onClick={() => setSelectedDay(cell)}
                    aria-label={`${cell.label}: ${cell.tests} mocks`}
                    className="w-full aspect-square rounded-[5px] transition-colors"
                    style={getTileStyle(cell.level, cell.isToday)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Day Inspector + Intensity Legend */}
      <div className="pt-3 border-t border-[var(--rk-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles size={13} className="text-[var(--rk-terracotta)] shrink-0" />
          {inspected ? (
            <span className="font-semibold text-[var(--rk-ink)] truncate">
              <span className="font-mono-num font-extrabold">{inspected.isToday ? 'Today' : inspected.label}</span>
              {' · '}
              {inspected.tests > 0
                ? `${formatCount(inspected.tests, 'Mock')} · ${formatCount(inspected.qs, 'question', 'questions')}${inspected.avgAcc !== null ? ` · ${inspected.avgAcc}% Acc` : ''}`
                : inspected.streakDay
                ? 'Active streak day (Notes / Focus)'
                : 'No activity logged'}
            </span>
          ) : (
            <span className="text-[var(--rk-muted)]">{formatCount(totalTests84, 'mock')} in last 84 days</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--rk-muted)] shrink-0">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="w-3 h-3 rounded-[3px] inline-block"
              style={getTileStyle(lvl, false)}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </motion.section>
  );
}
