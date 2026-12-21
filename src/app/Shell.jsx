/**
 * RankVolt — app shell (Phase 1): Soft-UI top bar, desktop rail, 4-tab mobile
 * dock, and the small modal/sheet family. Replaces src/ultra/NavigationShell,
 * CollectorOverlays and InstallBottomSheet (all deleted).
 */
import { useEffect, useState } from 'react';
import {
  Menu, Home, BookOpen, Layers, BarChart3, Sun, Moon, Download,
  Shield, Zap, X, Check, WifiOff, Compass, Smartphone,
} from 'lucide-react';
import { EXAMS } from '../core/exams.js';
import { DEFENCE_BADGES, DefenceBadge, MonogramAvatar } from '../design-system/avatarBadges.jsx';
import { playTick } from '../shared/sound.js';

export function RankvoltMark({ size = 34 }) {
  return (
    <span
      className="rk-monogram shrink-0"
      style={{ width: size, height: size, color: 'var(--rk-gold, #B8862D)' }}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M27.5 4L10 27h11L18.5 44 38 20H26.5L27.5 4Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Network + in-app-browser banners (were BrowserEnvBanner / NetworkStatus)
// ---------------------------------------------------------------------------

export function NetworkStatus() {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="fixed top-3 left-1/2 -translate-x-1/2 z-[90] rk-chip-soft" data-active="true">
      <WifiOff size={14} aria-hidden="true" /> Offline — progress saves on this device
    </div>
  );
}

export function BrowserEnvBanner({ env }) {
  if (!env?.isInAppBrowser) return null;
  return (
    <div role="note" className="mx-4 mt-3 rk-raised p-3 flex items-start gap-3 text-left">
      <Compass size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--rk-accent)' }} aria-hidden="true" />
      <p className="text-xs leading-relaxed" style={{ color: 'var(--rk-ink-2)' }}>
        <strong style={{ color: 'var(--rk-ink)' }}>Open in Chrome for the full experience.</strong>{' '}
        This in-app browser can block sign-in and timers. Tap ⋯ → Open in browser, then continue.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Top bar
// ---------------------------------------------------------------------------

export function TopBar({
  appState, targetExam, isAdminMode, isOwner, isDark, uiLang,
  onOpenDrawer, onToggleUiLang, onToggleTheme, onToggleAdmin,
  onOpenTargetPicker, onOpenAvatarPicker, CharacterAvatarComponent,
  canInstall, onInstallApp,
}) {
  const user = appState?.user || {};
  return (
    <header className="rv-topbar sticky top-0 z-40 backdrop-blur-md" style={{ background: 'var(--rk-bg-0)', borderBottom: '1px solid var(--rk-border)' }}>
      <div className="rv-topbar-inner max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => { playTick(); onOpenDrawer?.(); }}
          className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center shrink-0"
        >
          <Menu size={19} />
        </button>
        <button
          type="button"
          onClick={onOpenTargetPicker}
          className="rv-brand-switch rk-press rk-focus-ring flex items-center gap-2.5 min-h-[44px] px-1.5 rounded-full text-left"
          aria-label="Active exam. Tap to change."
        >
          <RankvoltMark size={34} />
          <span className="leading-tight min-w-0">
            <span className="rv-brand-name block font-display font-extrabold text-[15px] truncate" style={{ color: 'var(--rk-ink)' }}>RankVolt</span>
            <span className="rv-brand-exam block text-[10px] font-bold truncate" style={{ color: 'var(--rk-muted)' }}>
              {targetExam ? targetExam.name : 'Choose your exam'}
            </span>
          </span>
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => { playTick(); onToggleUiLang?.(); }}
          className="rk-btn-secondary rk-press rk-focus-ring min-h-[44px] px-3 rounded-full text-xs font-extrabold shrink-0"
          aria-label={`Interface language: ${uiLang === 'hi' ? 'Hindi' : 'English'}. Tap to switch.`}
        >
          {uiLang === 'hi' ? 'हिंदी' : 'EN'}
        </button>
        <button
          type="button"
          onClick={() => { playTick(); onToggleTheme?.(); }}
          className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center shrink-0"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {canInstall ? (
          <button
            type="button"
            onClick={() => { playTick(); onInstallApp?.(); }}
            className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full hidden sm:flex items-center justify-center shrink-0"
            aria-label="Install RankVolt app"
          >
            <Download size={17} />
          </button>
        ) : null}
        {isOwner ? (
          <button
            type="button"
            title="Owner Admin Studio"
            aria-label="Owner Admin Studio"
            onClick={() => { playTick(); onToggleAdmin?.(); }}
            className={`rv-owner-toggle rk-press rk-focus-ring min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 ${isAdminMode ? 'rk-btn-primary' : 'rk-btn-secondary'}`}
          >
            <Shield size={15} aria-hidden="true" /> Studio
          </button>
        ) : null}
        {CharacterAvatarComponent ? (
          <button
            type="button"
            onClick={() => { playTick(); onOpenAvatarPicker?.(); }}
            className="rk-press rk-focus-ring rounded-full shrink-0"
            aria-label="Your avatar. Tap to change badge."
          >
            <CharacterAvatarComponent avatarId={appState?.avatarId} fallbackInitial={(user.displayName || user.full_name || user.name || 'A').charAt(0)} size={40} />
          </button>
        ) : null}
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Desktop left rail (mobile uses the dock)
// ---------------------------------------------------------------------------

const TAB_ICONS = { home: Home, practice: BookOpen, revise: Layers, insights: BarChart3 };

export function LeftRail({ navTabs, activeTab, mistakesCount = 0, onSelectTab, onOpenDrawer }) {
  return (
    <aside aria-label="Primary" className="rv-rail hidden lg:flex fixed left-0 top-0 bottom-0 w-[96px] z-40 flex-col items-center py-4 gap-2" style={{ background: 'var(--rk-bg-0)', borderRight: '1px solid var(--rk-border)' }}>
      <RankvoltMark size={40} />
      <nav className="flex flex-col gap-1.5 mt-6 w-full px-2.5" aria-label="Sections">
        {(navTabs || []).map((tab) => {
          const Icon = tab.icon || TAB_ICONS[tab.id] || Home;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { playTick(); onSelectTab?.(tab.id); }}
              aria-current={active ? 'page' : undefined}
              className={`rv-rail-link rk-press rk-focus-ring relative min-h-[52px] rounded-[var(--rk-r-md)] flex flex-col items-center justify-center gap-1 text-[10px] font-extrabold ${active ? '' : ''}`}
              style={active
                ? { background: 'var(--rk-action)', color: 'var(--rk-action-text)' }
                : { color: 'var(--rk-muted)', background: 'var(--rk-surface-1)', border: '1px solid var(--rk-border)' }}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'revise' && mistakesCount > 0 ? (
                <span className="absolute top-1.5 right-2 min-w-[18px] h-[18px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center" style={{ background: 'var(--rk-danger)', color: '#fff' }}>
                  {mistakesCount > 99 ? '99+' : mistakesCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => { playTick(); onOpenDrawer?.(); }}
        className="rk-btn-secondary rk-press rk-focus-ring w-11 h-11 rounded-full flex items-center justify-center"
        aria-label="Open sections menu"
      >
        <Menu size={18} />
      </button>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Zero-clutter 4-tab mobile dock
// ---------------------------------------------------------------------------

export function MobileDock({ navTabs, activeTab, selectedExamId, mistakesCount = 0, onSelectTab }) {
  return (
    <nav
      aria-label="Bottom navigation"
      className="rv-dock lg:hidden fixed bottom-0 inset-x-0 z-40"
      style={{ background: 'var(--rk-surface-1)', borderTop: '1px solid var(--rk-border)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-4 max-w-lg mx-auto px-2 pt-1.5 pb-2">
        {(navTabs || []).map((tab) => {
          const Icon = tab.icon || TAB_ICONS[tab.id] || Home;
          const active = activeTab === tab.id || (Boolean(selectedExamId) && tab.id === 'practice');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { playTick(); onSelectTab?.(tab.id); }}
              aria-current={active ? 'page' : undefined}
              className="rv-dock-link rk-press rk-focus-ring relative min-h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5"
              style={active ? { background: 'var(--rk-action)', color: 'var(--rk-action-text)' } : { color: 'var(--rk-muted)' }}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="text-[10px] font-extrabold leading-none">{tab.label}</span>
              {tab.id === 'revise' && mistakesCount > 0 ? (
                <span className="absolute top-1 right-[22%] min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center" style={{ background: 'var(--rk-danger)', color: '#fff' }}>
                  {mistakesCount > 99 ? '99+' : mistakesCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Resume sheet (replaces the quick-launch sheet; blitz/focus removed in v2)
// ---------------------------------------------------------------------------

export function ResumeSheet({ open, onClose, unfinishedTest, mistakesCount = 0, onResumeUnfinished, onGoRevise, onOpenTargetPicker }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55">
      <button type="button" aria-label="Close quick actions" onClick={onClose} className="absolute inset-0 cursor-default" />
      <div
        role="dialog" aria-modal="true" aria-label="Quick actions"
        className="rk-surface w-full max-w-md rounded-t-[28px] p-5 space-y-3"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold" style={{ color: 'var(--rk-ink)' }}>Quick actions</h3>
          <button type="button" onClick={onClose} aria-label="Close quick actions" className="rk-btn-secondary rk-press rk-focus-ring w-10 h-10 rounded-full flex items-center justify-center"><X size={16} /></button>
        </div>
        {unfinishedTest ? (
          <button type="button" onClick={() => { onClose?.(); onResumeUnfinished?.(); }} className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[48px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2">
            <Zap size={16} aria-hidden="true" /> Resume unfinished paper
          </button>
        ) : null}
        <button type="button" onClick={() => { onClose?.(); onGoRevise?.(); }} className="rk-btn-secondary rk-press rk-focus-ring w-full min-h-[48px] rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2">
          <Layers size={16} aria-hidden="true" /> Revise Mistake Vault{mistakesCount > 0 ? ` (${mistakesCount})` : ''}
        </button>
        <button type="button" onClick={() => { onClose?.(); onOpenTargetPicker?.(); }} className="rk-btn-secondary rk-press rk-focus-ring w-full min-h-[48px] rounded-full text-sm font-extrabold">
          Switch target exam
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modals: target exam, avatar badge, confirm, install
// ---------------------------------------------------------------------------

export function TargetExamModal({ open, exams, targetExamId, onClose, onSelect }) {
  if (!open) return null;
  const list = (exams && exams.length > 0 ? exams : EXAMS).filter((e) => EXAMS.some((x) => x.id === e.id));
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 p-3">
      <button type="button" aria-label="Close target exam picker" onClick={onClose} className="absolute inset-0 cursor-default" />
      <div role="dialog" aria-modal="true" aria-label="Choose target exam" className="rv-dialog rk-surface rk-raised w-full max-w-lg max-h-[86vh] overflow-y-auto p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>Target exam</h3>
          <button type="button" onClick={onClose} aria-label="Close target exam picker" className="rk-btn-secondary rk-press rk-focus-ring w-10 h-10 rounded-full flex items-center justify-center"><X size={16} /></button>
        </div>
        <p className="text-xs" style={{ color: 'var(--rk-muted)' }}>RankVolt is built only for Defence &amp; Aviation officer exams. Pick one — you can switch anytime.</p>
        <div className="space-y-2">
          {list.map((exam) => {
            const active = exam.id === targetExamId;
            return (
              <button
                key={exam.id} type="button"
                onClick={() => { playTick(); onSelect?.(exam); }}
                className="rk-press rk-focus-ring w-full min-h-[56px] rounded-[var(--rk-r-md)] border px-4 py-3 flex items-center gap-3 text-left"
                style={{ background: 'var(--rk-surface-2)', borderColor: active ? 'var(--rk-accent)' : 'var(--rk-border)', color: 'var(--rk-ink)' }}
                aria-pressed={active}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-extrabold truncate">{exam.name}</span>
                  <span className="block text-[11px] truncate" style={{ color: 'var(--rk-muted)' }}>{exam.tagline || exam.fullName}</span>
                </span>
                {active ? <span className="rk-btn-primary w-7 h-7 rounded-full flex items-center justify-center shrink-0"><Check size={15} /></span> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AvatarBadgePicker({ open, currentAvatarId, onSelect, onClose, userName = '' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 p-3">
      <button type="button" aria-label="Close badge picker" onClick={onClose} className="absolute inset-0 cursor-default" />
      <div role="dialog" aria-modal="true" aria-label="Choose your badge" className="rv-dialog rk-surface rk-raised w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>Your badge</h3>
          <button type="button" onClick={onClose} aria-label="Close badge picker" className="rk-btn-secondary rk-press rk-focus-ring w-10 h-10 rounded-full flex items-center justify-center"><X size={16} /></button>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <button type="button" onClick={() => { playTick(); onSelect?.('monogram'); }} className="rk-press rk-focus-ring rk-inset min-h-[76px] rounded-[var(--rk-r-md)] flex flex-col items-center justify-center gap-1.5 p-2" aria-pressed={!currentAvatarId || currentAvatarId === 'monogram'}>
            <MonogramAvatar name={userName} size={42} />
            <span className="text-[10px] font-extrabold" style={{ color: 'var(--rk-ink-2)' }}>Initials</span>
          </button>
          {DEFENCE_BADGES.map((badge) => (
            <button
              key={badge.id} type="button"
              onClick={() => { playTick(); onSelect?.(badge.id); }}
              className="rk-press rk-focus-ring rk-inset min-h-[76px] rounded-[var(--rk-r-md)] flex flex-col items-center justify-center gap-1.5 p-2"
              aria-pressed={currentAvatarId === badge.id}
              aria-label={`${badge.name} badge — ${badge.sub}`}
            >
              <DefenceBadge badgeId={badge.id} size={42} />
              <span className="text-[10px] font-extrabold" style={{ color: 'var(--rk-ink-2)' }}>{badge.name}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-center" style={{ color: 'var(--rk-muted)' }}>Lightweight vector badges — no photos, works offline.</p>
      </div>
    </div>
  );
}

export function ConfirmModal({ dialog, onCancel }) {
  if (!dialog) return null;
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4" role="presentation">
      <div role="alertdialog" aria-modal="true" aria-label={dialog.title} className="rk-surface rk-raised w-full max-w-sm p-6 space-y-3 text-center">
        <h3 className="font-display text-base font-extrabold" style={{ color: 'var(--rk-ink)' }}>{dialog.title}</h3>
        {dialog.message ? <p className="text-sm leading-relaxed" style={{ color: 'var(--rk-muted)' }}>{dialog.message}</p> : null}
        <div className="flex gap-2.5 pt-1">
          <button type="button" onClick={onCancel} className="rk-btn-secondary rk-press rk-focus-ring flex-1 min-h-[46px] rounded-full text-sm font-extrabold">
            {dialog.cancelLabel || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => { playTick(); dialog.onConfirm?.(); }}
            className={`rk-press rk-focus-ring flex-1 min-h-[46px] rounded-full text-sm font-extrabold ${dialog.danger ? '' : 'rk-btn-primary'}`}
            style={dialog.danger ? { background: 'var(--rk-danger)', color: '#fff' } : undefined}
          >
            {dialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function InstallSheet({ open, isIos = false, hasPrompt = false, onInstall, onDismiss }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55">
      <button type="button" aria-label="Dismiss install prompt backdrop" onClick={onDismiss} className="absolute inset-0 cursor-default" />
      <div role="dialog" aria-modal="true" aria-label="Install RankVolt" className="rk-surface w-full max-w-md rounded-t-[28px] p-5 space-y-3" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold inline-flex items-center gap-2" style={{ color: 'var(--rk-ink)' }}><Smartphone size={18} aria-hidden="true" /> Install RankVolt</h3>
          <button type="button" onClick={onDismiss} aria-label="Dismiss install prompt" className="rk-btn-secondary rk-press rk-focus-ring w-10 h-10 rounded-full flex items-center justify-center"><X size={16} /></button>
        </div>
        {isIos ? (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rk-muted)' }}>
            In Safari, tap <strong style={{ color: 'var(--rk-ink)' }}>Share → Add to Home Screen</strong> to install RankVolt like an app.
          </p>
        ) : (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--rk-muted)' }}>
            Add RankVolt to your home screen for instant, offline-friendly prep — mocks cache on your phone, so revision keeps working anywhere.
          </p>
        )}
        <button type="button" onClick={() => { playTick(); onInstall?.(); }} disabled={!isIos && !hasPrompt} className="rk-btn-primary rk-press rk-focus-ring w-full min-h-[48px] rounded-full text-sm font-extrabold disabled:opacity-50">
          {isIos ? 'Got it' : 'Install app'}
        </button>
      </div>
    </div>
  );
}
