/**
 * RankVolt — hard Google Login gate (Phase 1 showcase screen #1).
 * No guest/demo path of any kind: signed-out students see ONLY this screen.
 */

import { Loader2, Sun, Moon, Target, BookOpen, FileText, Layers, ShieldCheck } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { RankvoltMark } from '../../app/Shell.jsx';
import { playTick } from '../../shared/sound.js';

const PILLARS = [
  { icon: Target, label: '20-Q chapter blocks' },
  { icon: BookOpen, label: 'PYQ vault' },
  { icon: FileText, label: 'Full CBT mocks' },
  { icon: Layers, label: 'Notes & flashcards' },
];

export function LoginScreen({ isDark, onToggleTheme, onGoogleSignIn, signingIn = false, authError = '', onOpenLegal }) {
  return (
    <div className="rv-auth-screen rv-login-screen min-h-[100dvh] w-full flex flex-col items-center justify-center px-4 py-10 relative">
      <button
        type="button"
        onClick={() => { playTick(); onToggleTheme?.(); }}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="rk-btn-secondary rk-press rk-focus-ring absolute top-4 right-4 w-11 h-11 rounded-full flex items-center justify-center"
      >
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center gap-3">
          <RankvoltMark size={64} />
          <div>
            <h1 className="font-display text-[34px] leading-none font-extrabold tracking-tight" style={{ color: 'var(--rk-ink)' }}>
              RankVolt
            </h1>
            <p className="mt-2 text-sm font-bold" style={{ color: 'var(--rk-accent)' }}>
              Defence &amp; Aviation Officer Exams
            </p>
            <p className="mt-1.5 text-xs leading-relaxed max-w-[320px] mx-auto" style={{ color: 'var(--rk-muted)' }}>
              One clean cockpit for India&apos;s five officer-entry exams — chapter blocks, PYQs, real CBT mocks and smart revision.
            </p>
          </div>
        </div>

        <div className="rv-auth-card rk-raised p-5 space-y-4">
          <div className="flex flex-wrap justify-center gap-2" aria-label="Supported exams">
            {EXAMS.map((exam) => (
              <span key={exam.id} className="rk-chip-soft" data-active={exam.id === 'upsc-nda' ? 'true' : undefined}>
                {exam.short}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => { playTick(); onGoogleSignIn?.(); }}
            disabled={signingIn}
            className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[54px] rounded-full text-[15px] font-extrabold inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            {signingIn ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : null}
            {signingIn ? 'Signing in…' : 'Continue with Google'}
          </button>

          {authError ? (
            <p className="pill-coral rounded-[var(--rk-r-sm)] p-3 text-xs font-semibold leading-relaxed" role="alert" aria-live="assertive">
              {authError}
            </p>
          ) : null}

          <p className="text-[11px] text-center leading-relaxed" style={{ color: 'var(--rk-muted)' }}>
            <ShieldCheck size={12} className="inline -mt-0.5 mr-1" aria-hidden="true" />
            Sign in once — your attempts, mistakes and rank stay saved on every device.
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-2.5" aria-label="What you get inside">
          {PILLARS.map(({ icon: Icon, label }) => (
            <li key={label} className="rk-inset min-h-[56px] rounded-[var(--rk-r-md)] px-3 py-2.5 flex items-center gap-2.5">
              <Icon size={17} className="shrink-0" style={{ color: 'var(--rk-accent)' }} aria-hidden="true" />
              <span className="text-xs font-extrabold leading-tight" style={{ color: 'var(--rk-ink)' }}>{label}</span>
            </li>
          ))}
        </ul>

        <p className="text-center text-[11px]" style={{ color: 'var(--rk-muted)' }}>
          By continuing you agree to our{' '}
          <button type="button" onClick={() => onOpenLegal?.('privacy')} className="underline font-bold rk-focus-ring rounded">Privacy Policy</button>
          {' '}and{' '}
          <button type="button" onClick={() => onOpenLegal?.('terms')} className="underline font-bold rk-focus-ring rounded">Terms</button>.
        </p>
      </div>
    </div>
  );
}

export function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}
