import { useState } from 'react';
import { m } from 'framer-motion';
import { CheckCircle2, ArrowRight, Sparkles, Compass, Download } from 'lucide-react';
import { EXAMS, SYLLABUS_SUMMARY } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem } from '../../ultra/motion.jsx';
import { playTick, playChime } from '../../shared/sound.js';

export function ExamPicker({
  user,
  exams,
  theme,
  isDark: isDarkProp,
  isOwner = false,
  canInstall = false,
  onInstallApp,
  onConfirm,
  onConfirmExam,
  onOpenAdmin,
  onSignOut,
}) {
  const isDark = typeof isDarkProp === 'boolean' ? isDarkProp : theme === 'dark';
  const examList = Array.isArray(exams) && exams.length > 0 ? exams : EXAMS;
  const [selectedId, setSelectedId] = useState(examList[0]?.id || 'aai-je-atc');
  const [saving, setSaving] = useState(false);

  const rawName = user?.firstName || user?.displayName || user?.name || '';
  const firstName = String(rawName).trim().split(/\s+/)[0] || 'Aspirant';
  const submitExam = onConfirmExam || onConfirm;

  const handleConfirm = async () => {
    if (!selectedId || saving) return;
    setSaving(true);
    playChime();
    try {
      await submitExam?.(selectedId);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="rankvolt-root min-h-[100dvh] w-full flex flex-col justify-center p-4 sm:p-6"
      data-theme={isDark ? 'dark' : 'light'}
    >
      <m.div
        variants={BENTO_CONTAINER}
        initial="hidden"
        animate="show"
        className="max-w-2xl w-full mx-auto space-y-6 py-6"
      >
        <m.div variants={BENTO_ITEM} className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full rk-pill-gold text-[10px] font-extrabold uppercase tracking-[0.2em]">
            <UltraRankEmblem size={14} isDark={isDark} />
            <span>Mission Briefing</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--rk-ink)]">
            Welcome, {firstName}. Pick your target exam.
          </h1>
          <p className="text-xs sm:text-sm text-[var(--rk-muted)] max-w-md mx-auto">
            Your Dashboard, Chapter Blocks, PYQ Vault, and 1st-Attempt Leaderboard calibrate instantly. You can switch anytime.
          </p>
        </m.div>

        <m.div variants={BENTO_ITEM} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXAMS.map((exam) => {
            const active = selectedId === exam.id;
            const summary = SYLLABUS_SUMMARY[exam.id];
            const chapters = summary?.totalChapters || 0;
            const marking = exam.marking
              ? `+${exam.marking.correct} / ${exam.marking.wrong ? `-${exam.marking.wrong}` : '0'}`
              : '';

            return (
              <m.button
                key={exam.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => { playTick(); setSelectedId(exam.id); }}
                className="rk-pass-ticket p-4 text-left flex flex-col justify-between gap-3 border transition-all"
                style={
                  active
                    ? {
                        background: isDark
                          ? 'linear-gradient(145deg, rgba(230,190,115,0.16) 0%, rgba(11,14,22,0.96) 100%)'
                          : 'linear-gradient(145deg, #0B1221 0%, #182952 100%)',
                        borderColor: isDark ? '#E6BE73' : '#2557F5',
                        color: '#FAF8F4',
                        boxShadow: 'var(--rk-elev-2)',
                      }
                    : {
                        backgroundColor: 'var(--rk-surface-1)',
                        borderColor: 'var(--rk-border-strong)',
                        color: 'var(--rk-ink)',
                      }
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                      style={{ color: active ? '#E6BE73' : 'var(--rk-accent)' }}
                    >
                      <Compass size={11} />
                      <span>{exam.category || 'Officer Exam'}</span>
                    </span>
                    <h2 className="font-display text-lg font-extrabold mt-0.5 truncate">{exam.name}</h2>
                  </div>
                  {active ? (
                    <CheckCircle2 size={20} className="text-[#E6BE73] shrink-0" />
                  ) : (
                    <span className="pill-mint text-[10px] font-mono-num font-bold px-2 py-0.5 rounded-full shrink-0">
                      LIVE
                    </span>
                  )}
                </div>

                <p className={`text-xs leading-snug ${active ? 'text-[#C3CBE0]' : 'text-[var(--rk-muted)]'}`}>
                  {exam.fullName}
                </p>

                <div className="flex items-center justify-between text-[11px] font-mono-num font-bold pt-2 border-t border-current/10">
                  <span>{chapters} Syllabus Chapters</span>
                  <span>{marking}</span>
                </div>
              </m.button>
            );
          })}
        </m.div>

        <m.div variants={BENTO_ITEM} className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <m.button
            type="button"
            disabled={saving}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleConfirm}
            className="rk-btn-primary min-h-[52px] px-8 rounded-full text-sm font-extrabold inline-flex items-center gap-2 shadow-xl disabled:opacity-60"
          >
            <Sparkles size={15} />
            <span>{saving ? 'Calibrating Cockpit…' : 'Enter Officer Cockpit'}</span>
            <ArrowRight size={16} />
          </m.button>
          {canInstall && onInstallApp && (
            <button
              type="button"
              onClick={() => { playTick(); onInstallApp(); }}
              className="rk-pill-gold min-h-[48px] px-5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 border"
            >
              <Download size={14} />
              <span>Install App</span>
            </button>
          )}
          {isOwner && onOpenAdmin && (
            <button type="button" onClick={onOpenAdmin} className="rk-btn-secondary min-h-[48px] px-5 rounded-full text-xs font-bold">
              Owner Studio
            </button>
          )}
          {onSignOut && (
            <button type="button" onClick={onSignOut} className="rk-btn-secondary min-h-[48px] px-5 rounded-full text-xs font-bold">
              Sign Out
            </button>
          )}
        </m.div>
      </m.div>
    </div>
  );
}
