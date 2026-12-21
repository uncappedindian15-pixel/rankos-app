/**
 * RankVolt — Stats / Profile (Phase 1 shell version).
 * Deep analytics (radar, buckets, rank) land in Phase 3; this screen keeps
 * identity, target exam, badges, settings and account controls clean.
 */
import React, { useState } from 'react';
import {
  Sun, Moon, Languages, Zap, Download, Trash2, RotateCcw, LogOut,
  Target, Award, FileJson, ShieldAlert,
} from 'lucide-react';
import { DEFENCE_BADGES, DefenceBadge } from '../../design-system/avatarBadges.jsx';
import { ProgressHub } from '../progress/ProgressHub.jsx';
import { playTick } from '../../shared/sound.js';

function Row({ icon: Icon, title, sub, children }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="rk-inset w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ color: 'var(--rk-accent)' }} aria-hidden="true">
        <Icon size={17} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-extrabold truncate" style={{ color: 'var(--rk-ink)' }}>{title}</span>
        {sub ? <span className="block text-[11px] truncate" style={{ color: 'var(--rk-muted)' }}>{sub}</span> : null}
      </span>
      {children}
    </div>
  );
}

export function ProfileScreen({
  appState, targetExam, isDark, uiLang,
  onToggleTheme, onToggleUiLang, onToggleLiteMode,
  onOpenTargetPicker, onOpenAvatarPicker, onSaveWhatsapp,
  onOpenLegal, onExportMyData, onDeleteAccount, onSignOut, onResetProgress,
}) {
  const user = appState?.user || {};
  const displayName = user.displayName || user.full_name || user.name || 'Aspirant';
  const [whatsapp, setWhatsapp] = useState(appState?.whatsappNumber || '');
  const attempts = Array.isArray(appState?.attempts) ? appState.attempts : [];

  return (
    <div className="space-y-4">
      {/* Identity */}
      <section className="rk-raised p-4 flex items-center gap-3.5" aria-label="Profile">
        <button type="button" onClick={() => { playTick(); onOpenAvatarPicker?.(); }} className="rk-focus-ring rk-press rounded-full shrink-0" aria-label="Change your badge">
          <DefenceBadge badgeId={appState?.avatarId} size={56} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-lg font-extrabold truncate" style={{ color: 'var(--rk-ink)' }}>{displayName}</h1>
          <p className="text-xs truncate" style={{ color: 'var(--rk-muted)' }}>{user.email || ''}</p>
          <p className="text-[11px] font-extrabold mt-1" style={{ color: 'var(--rk-accent)' }}>
            {Number(appState?.xp || 0).toLocaleString('en-IN')} XP · {appState?.streakDays || 0} day streak · {attempts.length} attempts
          </p>
        </div>
      </section>

      {/* Target exam pass */}
      <section className="rk-raised overflow-hidden" aria-label="Target exam">
        <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>Target Exam Pass</h2>
          <span className="rk-chip-soft" data-active="true"><Award size={13} aria-hidden="true" /> Active</span>
        </div>
        <div className="px-4 pb-4">
          <p className="text-sm font-bold" style={{ color: 'var(--rk-ink)' }}>{targetExam ? `${targetExam.name} — ${targetExam.tagline}` : 'No exam selected'}</p>
          <button type="button" onClick={() => { playTick(); onOpenTargetPicker?.(); }} className="rk-btn-secondary rk-press rk-focus-ring w-full min-h-[46px] rounded-full text-sm font-extrabold mt-3 inline-flex items-center justify-center gap-2">
            <Target size={15} aria-hidden="true" /> Change target exam
          </button>
        </div>
      </section>

      {/* Badge picker entry */}
      <section className="rk-raised p-4" aria-label="Badges">
        <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] mb-3" style={{ color: 'var(--rk-muted)' }}>Officer badges</h2>
        <div className="flex items-center gap-2.5 flex-wrap">
          {DEFENCE_BADGES.map((b) => (
            <button
              key={b.id} type="button"
              onClick={() => { playTick(); onOpenAvatarPicker?.(); }}
              className="rk-focus-ring rk-press rounded-full"
              aria-label={`${b.name} badge — ${b.sub}`}
              title={`${b.name} · ${b.sub}`}
            >
              <DefenceBadge badgeId={b.id} size={44} />
            </button>
          ))}
        </div>
      </section>

      {/* Progress charts (existing hub, untouched) */}
      <ProgressHub attempts={attempts} streakDays={appState?.streakDays || 0} xp={appState?.xp || 0} isDark={isDark} uiLang={uiLang} />

      {/* Settings */}
      <section className="rk-raised divide-y" style={{ borderColor: 'var(--rk-border)' }} aria-label="Settings">
        <Row icon={isDark ? Sun : Moon} title={isDark ? 'Light mode' : 'Dark mode'} sub="Soft-UI in both themes">
          <button type="button" onClick={() => { playTick(); onToggleTheme?.(); }} aria-label="Toggle theme" className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold">
            {isDark ? 'Light' : 'Dark'}
          </button>
        </Row>
        <Row icon={Languages} title="Interface language" sub={uiLang === 'hi' ? 'हिंदी UI' : 'English UI'}>
          <button type="button" onClick={() => { playTick(); onToggleUiLang?.(); }} aria-label="Toggle interface language" className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold">
            {uiLang === 'hi' ? 'EN' : 'हिंदी'}
          </button>
        </Row>
        <Row icon={Zap} title="Lite mode" sub="Calmer motion, less battery">
          <button type="button" onClick={() => { playTick(); onToggleLiteMode?.(); }} aria-label="Toggle lite mode" aria-pressed={Boolean(appState?.liteMode)} className="rk-chip-soft rk-focus-ring" data-active={appState?.liteMode ? 'true' : undefined}>
            {appState?.liteMode ? 'On' : 'Off'}
          </button>
        </Row>
        {onSaveWhatsapp ? (
          <div className="px-4 py-3.5">
            <label htmlFor="rv-whatsapp" className="text-sm font-extrabold block" style={{ color: 'var(--rk-ink)' }}>WhatsApp number (optional)</label>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--rk-muted)' }}>Only for rank alerts you ask for. Never shown to other students.</p>
            <div className="flex gap-2 mt-2.5">
              <input
                id="rv-whatsapp" type="tel" inputMode="tel" autoComplete="tel"
                value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="98XXXXXXXX" maxLength={15}
                className="rk-inset flex-1 min-w-0 min-h-[46px] rounded-full px-4 text-sm font-bold outline-none"
                style={{ color: 'var(--rk-ink)' }}
              />
              <button type="button" onClick={() => { playTick(); onSaveWhatsapp?.(whatsapp); }} className="rk-btn-primary rk-press rk-focus-ring min-h-[46px] px-5 rounded-full text-sm font-extrabold shrink-0">
                Save
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Privacy + account */}
      <section className="rk-raised divide-y" aria-label="Privacy and account">
        <Row icon={FileJson} title="Privacy & Terms" sub="DPDP-compliant data rights">
          <span className="flex gap-2">
            <button type="button" onClick={() => { playTick(); onOpenLegal?.('privacy'); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold">Privacy</button>
            <button type="button" onClick={() => { playTick(); onOpenLegal?.('terms'); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold">Terms</button>
          </span>
        </Row>
        <Row icon={Download} title="Export my data" sub="Full JSON copy of your progress">
          <button type="button" onClick={() => { playTick(); onExportMyData?.(); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold">Export</button>
        </Row>
        <Row icon={RotateCcw} title="Reset progress" sub="Restart XP, attempts & vault">
          <button type="button" onClick={() => { playTick(); onResetProgress?.(); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold">Reset</button>
        </Row>
        <Row icon={ShieldAlert} title="Delete account & data" sub="Permanent · cannot be undone">
          <button type="button" onClick={() => { playTick(); onDeleteAccount?.(); }} className="rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold" style={{ background: 'var(--rk-danger)', color: '#fff' }}>Delete</button>
        </Row>
        <Row icon={LogOut} title="Sign out" sub="Progress stays saved in your account">
          <button type="button" onClick={() => { playTick(); onSignOut?.(); }} className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-4 rounded-full text-xs font-extrabold">Sign out</button>
        </Row>
      </section>
    </div>
  );
}
