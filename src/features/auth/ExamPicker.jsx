/**
 * RankVolt — first-login exam picker (Phase 1).
 * NOTHING is auto-selected: the student explicitly picks one of the 5 exams
 * (legacy profiles holding old slugs land here too — see App sanitize logic).
 */
import { useState } from 'react';
import { Check, LogOut, Sun, Moon, Shield, Clock3, Layers } from 'lucide-react';
import { EXAMS, SYLLABUS_SUMMARY } from '../../core/exams.js';
import { RankvoltMark } from '../../app/Shell.jsx';
import { playTick } from '../../shared/sound.js';

export function ExamPicker({ user, isOwner = false, isDark, onToggleTheme, onConfirmExam, onOpenAdmin, onSignOut }) {
  const [picked, setPicked] = useState(null);
  const firstName = String(user?.displayName || user?.full_name || user?.name || '').trim().split(/\s+/)[0] || 'Aspirant';
  const pickedExam = EXAMS.find((e) => e.id === picked) || null;

  return (
    <div className="rv-auth-screen rv-exam-picker min-h-[100dvh] w-full px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <RankvoltMark size={44} />
            <div>
              <h1 className="font-display text-xl font-extrabold leading-tight" style={{ color: 'var(--rk-ink)' }}>
                Welcome, {firstName}
              </h1>
              <p className="text-xs font-bold" style={{ color: 'var(--rk-muted)' }}>Choose your exam to enter the cockpit</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button type="button" onClick={() => { playTick(); onToggleTheme?.(); }} aria-label="Toggle theme" className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center">
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button type="button" onClick={() => { playTick(); onSignOut?.(); }} aria-label="Sign out" className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center">
              <LogOut size={17} />
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Choose your exam">
          {EXAMS.map((exam) => {
            const active = picked === exam.id;
            const syllabus = SYLLABUS_SUMMARY[exam.id];
            return (
              <button
                key={exam.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => { playTick(); setPicked(exam.id); }}
                className="rk-press rk-focus-ring rk-raised w-full text-left p-4 min-h-[104px] flex flex-col gap-1.5"
                style={active ? { outline: '2px solid var(--rk-accent)', outlineOffset: '-2px' } : undefined}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-[15px] font-extrabold" style={{ color: 'var(--rk-ink)' }}>{exam.name}</span>
                  {active ? (
                    <span className="rk-btn-primary w-6 h-6 rounded-full flex items-center justify-center shrink-0" aria-hidden="true"><Check size={14} /></span>
                  ) : null}
                </span>
                <span className="text-[11px] leading-snug" style={{ color: 'var(--rk-muted)' }}>{exam.fullName}</span>
                <span className="text-xs font-extrabold" style={{ color: 'var(--rk-accent)' }}>{exam.tagline}</span>
                {syllabus ? (
                  <span className="text-[10px] font-bold inline-flex items-center gap-1" style={{ color: 'var(--rk-muted)' }}>
                    <Layers size={11} aria-hidden="true" /> {syllabus.totalChapters} chapters · {syllabus.subjects.length} subjects
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!pickedExam}
          onClick={() => { playTick(); if (pickedExam) onConfirmExam?.(pickedExam.id); }}
          className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[54px] rounded-full text-[15px] font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-45"
        >
          <Clock3 size={17} aria-hidden="true" />
          {pickedExam ? `Start with ${pickedExam.name}` : 'Pick an exam to continue'}
        </button>

        <p className="text-center text-[11px]" style={{ color: 'var(--rk-muted)' }}>
          You can switch your target exam anytime from Home.
        </p>

        {isOwner ? (
          <button type="button" onClick={() => { playTick(); onOpenAdmin?.(); }} className="rk-btn-secondary rk-press rk-focus-ring w-full min-h-[48px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2">
            <Shield size={16} aria-hidden="true" /> Open Owner Studio
          </button>
        ) : null}
      </div>
    </div>
  );
}
