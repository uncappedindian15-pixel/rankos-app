import { useEffect, useState } from 'react';
import { m, AnimatePresence, useReducedMotionConfig, useDragControls } from 'framer-motion';
import {
  Home, BookOpen, RefreshCw, BarChart3, Menu, Search, Sun, Moon,
  Download, ChevronDown, X, ShieldCheck, Check, WifiOff, ExternalLink,
  Volume2, VolumeX, SlidersHorizontal, Trophy, Layers, Flame, Sparkles, Play, Crown, Bell, ChevronRight,
  Smartphone, FileText, Share, Gift, Briefcase, Zap
} from 'lucide-react';
import { EXAMS } from '../core/exams.js';
import { CHARACTER_AVATARS, CharacterAvatar, resolveCharacterAvatarId } from '../design-system/avatarBadges.jsx';
import { SidebarNavItem } from '../design-system/index.jsx';
import { ULTRA_SPRINGS, UltraRankEmblem, RankVoltLogo } from '../ultra/motion.jsx';
import {
  UltraAvatarShowcaseModal,
  UltraTargetExamModal,
  UltraConfirmModal,
} from '../ultra/CollectorOverlays.jsx';
import { isSoundMuted, toggleSoundMuted, playTick, playChime, playSoftTap } from '../shared/sound.js';
import { passExpirySummary } from '../core/passDisplay.js';

const DEFAULT_NAV_TABS = [
  { id: 'home', label: 'Home', hi: 'होम', icon: Home },
  { id: 'practice', label: 'Practice', hi: 'अभ्यास', icon: BookOpen },
  { id: 'revise', label: 'Revise', hi: 'रिवीजन', icon: RefreshCw },
  { id: 'insights', label: 'Stats', hi: 'स्टैट्स', icon: BarChart3 },
];

function resolveNavTabs(navTabs, tUi) {
  if (!Array.isArray(navTabs) || navTabs.length === 0) return DEFAULT_NAV_TABS;
  return navTabs.map((t) => ({
    ...t,
    label: (tUi && tUi[t.id]) || t.label || t.id,
    icon: t.icon || DEFAULT_NAV_TABS.find((d) => d.id === t.id)?.icon || Home,
  }));
}

// =========================================================================
// 0. BROWSER ENV BANNER & OFFLINE NETWORK STATUS BAR
// =========================================================================
export function BrowserEnvBanner({ env, isDark = false }) {
  const [dismissed, setDismissed] = useState(false);
  if (!env?.isInAppBrowser || dismissed) return null;
  return (
    <div
      role="status"
      className="px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 border-b"
      style={{
        backgroundColor: 'var(--rk-gold-soft)',
        borderColor: 'var(--rk-gold-border)',
        color: 'var(--rk-gold-ink)',
      }}
    >
      <span className="flex items-center gap-2 min-w-0">
        <ExternalLink size={13} className="shrink-0" />
        <span className="truncate">
          Open in Chrome or Safari for Google sign-in &amp; full-screen CBT install.
        </span>
      </span>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss browser notice" className="shrink-0 w-11 h-11 -my-2 rounded-full flex items-center justify-center opacity-75 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
}

export function NetworkStatus() {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine === false : false));

  useEffect(() => {
    const goOff = () => setOffline(true);
    const goOn = () => setOffline(false);
    window.addEventListener('offline', goOff);
    window.addEventListener('online', goOn);
    return () => {
      window.removeEventListener('offline', goOff);
      window.removeEventListener('online', goOn);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 px-4 py-1.5 text-center text-xs font-extrabold flex items-center justify-center gap-2 bg-[var(--rk-hero-dark-bg)] text-[var(--rk-hero-dark-ink)] border-b border-[var(--rk-hero-dark-border)]"
    >
      <WifiOff size={13} />
      <span>Offline mode — cached papers &amp; notes still work. Sync resumes automatically.</span>
    </div>
  );
}

// =========================================================================
// 0b. NEW-BUILD NOTICE (installed PWA picked up a fresh service worker)
// =========================================================================
/**
 * An installed RankVolt keeps the page it opened with, even after a new
 * deployment lands (the service worker only takes over the *next* load). That
 * is why a shipped redesign can look "unchanged" on a phone. This pill tells
 * the student a newer build exists and refreshes in one tap. The build stamp
 * makes "did I get it?" answerable.
 */
export function UpdateReadyPill({ visible, buildStamp }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 z-[60] w-[min(94vw,420px)]"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 92px)' }}
    >
      <div className="rk-surface flex items-center gap-2.5 rounded-[16px] px-3 py-2 shadow-lg">
        <RefreshCw size={14} className="text-[var(--rk-accent)] shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[var(--rk-type-xs)] font-extrabold text-[var(--rk-ink)] leading-tight">
            New version ready
          </p>
          {buildStamp ? (
            <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] font-mono-num truncate leading-tight">
              {buildStamp}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => { try { window.location.reload(); } catch { /* noop */ } }}
          className="rk-btn-primary min-h-[36px] px-3 rounded-full text-[var(--rk-type-xs)] font-extrabold shrink-0"
        >
          Refresh
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 1. DESKTOP SIDEBAR (w-64, Desktop lg+)
// =========================================================================
export function LeftRail({
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  mistakesCount = 0,
  isDark = false,
  hasPass = false,
  passPending = false,
  isPartner = false,
  tUi,
  userName,
  userMeta,
  avatarId,
  onOpenProfile,
  onSelectTab,
  onOpenDrawer,
  onOpenTool,
  onOpenPass,
}) {
  const tabs = resolveNavTabs(navTabs, tUi);
  const quickTools = [
    { id: 'custom-test', label: 'Custom Test Studio', icon: SlidersHorizontal },
    { id: 'leaderboard', label: 'Weekly Rankers', icon: Trophy },
    { id: 'refer', label: 'Refer & Earn Free Pro', icon: Gift },
    ...(isPartner ? [{ id: 'partner', label: 'Partner Studio', icon: Briefcase }] : []),
  ];

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col px-3 py-4 rk-os-rail rk-shell-sidebar overflow-y-auto"
    >
      <m.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => { playTick(); onSelectTab('home'); }}
        className="flex items-center gap-3 px-2 pb-2 text-left shrink-0"
        title="RankVolt Command Center"
      >
        <span
          className="w-10 h-10 rounded-[12px] overflow-hidden flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(145deg, #16233F 0%, #090E1A 100%)',
            border: '1px solid var(--rk-border-strong)',
            boxShadow: 'var(--rk-elev-1)',
          }}
        >
          <RankVoltLogo size={38} className="rounded-[10px]" alt="RankVolt" />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-[15px] font-extrabold tracking-[0.08em] leading-none text-[var(--rk-ink)]">RANKVOLT</span>
          <span className="block text-xs font-bold text-[var(--rk-muted)] mt-1 truncate">Officer CBT Command</span>
        </span>
      </m.button>

      <nav aria-label="Primary" className="mt-5 flex flex-col gap-1">
        {tabs.map((t) => {
          const active = !specialView && (
            (t.id === 'practice' && (activeTab === 'practice' || Boolean(selectedExamId))) ||
            (t.id !== 'practice' && !selectedExamId && activeTab === t.id)
          );
          return (
            <SidebarNavItem
              key={t.id}
              active={active}
              icon={t.icon}
              label={t.label}
              badge={t.id === 'revise' && mistakesCount > 0 ? mistakesCount : null}
              title={t.label}
              onClick={() => { playTick(); onSelectTab(t.id); }}
            />
          );
        })}
      </nav>

      {onOpenTool && (
        <>
          <p className="rk-micro text-[var(--rk-muted)] px-3 mt-6 mb-2">Tools</p>
          <div className="flex flex-col gap-1">
            {quickTools.map((tool) => (
              <SidebarNavItem
                key={tool.id}
                active={specialView === tool.id}
                icon={tool.icon}
                label={tool.label}
                title={tool.label}
                onClick={() => { playTick(); onOpenTool(tool.id); }}
              />
            ))}
          </div>
          {!hasPass && !passPending && onOpenPass && (
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => { playChime(); onOpenPass(); }}
              title="Unlock RankVolt Pass"
              aria-label="Unlock RankVolt Pass"
              className="w-full h-11 mt-3 px-3 rounded-[var(--rk-r-sm)] flex items-center gap-3 text-[13px] font-extrabold shadow-md"
              style={{
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 55%, #D97706 100%)',
                color: '#090E1A',
              }}
            >
              <Crown size={18} aria-hidden="true" />
              <span className="flex-1 text-left truncate">Unlock Pass</span>
            </m.button>
          )}
        </>
      )}

      <div className="flex-1" />

      <SidebarNavItem
        icon={Menu}
        label="All tools & menu"
        title="All tools & menu"
        aria-label="Open side menu"
        onClick={() => { playTick(); onOpenDrawer?.(); }}
      />

      {(userName || avatarId || onOpenProfile) && (
        <m.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => { playTick(); onOpenProfile?.(); }}
          className="mt-3 w-full flex items-center gap-3 rounded-[var(--rk-r-md)] border border-[var(--rk-border)] bg-[var(--rk-surface-2)] p-2.5 text-left transition-colors hover:border-[var(--rk-border-strong)]"
        >
          <CharacterAvatar
            avatarId={resolveCharacterAvatarId(avatarId)}
            name={userName || 'Aspirant'}
            size={38}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-extrabold text-[var(--rk-ink)] leading-tight">{userName || 'Aspirant'}</span>
            <span className="block truncate text-xs font-semibold text-[var(--rk-muted)] leading-tight mt-0.5">{userMeta || 'View profile'}</span>
          </span>
          <ChevronRight size={16} className="text-[var(--rk-muted)] shrink-0" aria-hidden="true" />
        </m.button>
      )}
    </aside>
  );
}

// =========================================================================
// 2. TOP BAR (h-14, max-w-6xl)
// =========================================================================
export function TopBar({
  appState,
  targetExam,
  activeTab,
  onSelectTab,
  isAdminMode = false,
  isOwner = false,
  isDark = false,
  uiLang = 'en',
  hasPass = false,
  passEndsAt = null,
  onOpenDrawer,
  onOpenTargetPicker,
  onOpenSearch,
  onOpenLeaderboard,
  onToggleUiLang,
  onToggleTheme,
  onToggleAdmin,
  onOpenProfile,
  onOpenPass,
  onOpenAvatarPicker,
  onOpenNotifications,
  notificationCount = 0,
  canInstall = false,
  onInstallApp,
  soundMuted,
  onToggleSound,
}) {
  const [localSoundMuted, setLocalSoundMuted] = useState(() => isSoundMuted());
  const muted = soundMuted ?? localSoundMuted;
  const xp = Number(appState?.xp) || 0;
  const user = appState?.user || {};
  const avatarId = resolveCharacterAvatarId(appState?.avatarId);
  const displayName = user.displayName || user.name || user.firstName || 'Aspirant';
  // Subtle PRO / Pass Active badge — exact expiry, no paywall round trip.
  const passBadge = hasPass ? passExpirySummary(passEndsAt) : null;
  const compactExamName = targetExam?.short
    || targetExam?.shortName
    || String(targetExam?.name || 'Select exam').replace(/\s*\([^)]*\)\s*/g, '').trim();

  const handleAvatarClick = () => {
    playTick();
    if (onOpenProfile) onOpenProfile();
    else onOpenAvatarPicker?.();
  };

  const handleToggleSound = () => {
    if (onToggleSound) {
      onToggleSound();
      return;
    }
    const next = toggleSoundMuted();
    setLocalSoundMuted(next);
    if (!next) playChime();
  };

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur-md border-b transition-colors lg:overflow-hidden"
      style={{
        backgroundColor: 'var(--rk-glass-bg)',
        borderColor: 'var(--rk-border)',
      }}
    >
      <div className="rv-topbar w-full max-w-6xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2 lg:min-w-0 lg:flex-nowrap lg:gap-2 lg:px-6 lg:overflow-hidden xl:gap-3">
        {/* Left cluster: Drawer + Brand + Target Exam Switcher */}
        <div className="rv-topbar-left rv-desktop-left flex items-center gap-2 min-w-0 lg:shrink-0">
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onOpenDrawer?.(); }}
            aria-label="Open navigation menu"
            className="lg:hidden w-11 h-11 rounded-[14px] rk-btn-secondary flex items-center justify-center shrink-0"
          >
            <Menu size={18} />
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => { playTick(); onOpenTargetPicker?.(); }}
            aria-label="Active exam. Tap to change."
            className="rv-topbar-exam min-h-[44px] max-w-[140px] sm:max-w-none pl-2 pr-2 sm:pl-1.5 rounded-full border flex items-center gap-1.5 sm:gap-2 min-w-0 transition-all lg:max-w-[96px] xl:max-w-[140px] 2xl:max-w-[160px] lg:shrink-0 lg:overflow-hidden lg:whitespace-nowrap"
            style={{
              backgroundColor: 'var(--rk-surface-1)',
              borderColor: 'var(--rk-border-strong)',
              boxShadow: 'var(--rk-elev-1)',
            }}
          >
            <span className="rv-header-brand contents lg:hidden">
              <span
                className="w-7 h-7 rounded-[8px] hidden sm:flex items-center justify-center shrink-0 overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #16233F 0%, #090E1A 100%)',
                  border: '1px solid var(--rk-border-strong)',
                }}
              >
                <RankVoltLogo size={26} className="rounded-[6px]" alt="RankVolt" />
              </span>
              <span className="hidden sm:inline font-display font-bold rk-micro text-[var(--rk-muted)]">
                RANKVOLT
              </span>
              <span className="hidden sm:inline w-px h-3.5 bg-[var(--rk-border-strong)]" />
            </span>
            <span className="sm:hidden flex-1 min-w-0 text-[12px] font-semibold text-[var(--rk-ink)] truncate lg:inline xl:hidden">
              {compactExamName}
            </span>
            <span className="hidden sm:inline text-[13px] font-bold text-[var(--rk-ink)] truncate max-w-[200px] lg:hidden lg:max-w-[64px] xl:inline xl:max-w-[112px] 2xl:max-w-[132px] lg:whitespace-nowrap">
              {targetExam?.name || 'Select exam'}
            </span>
            <ChevronDown size={12} className="text-[var(--rk-muted)] shrink-0" />
          </m.button>
        </div>

        {/* Right cluster: PRO Badge + Live XP Gold Pill + Search + Sound + Lang + Theme + Owner Studio + 3D Avatar */}
        <div className="rv-topbar-right rv-mobile-row2 flex items-center gap-1.5 shrink-0 max-lg:w-full max-lg:justify-between max-lg:gap-2 max-lg:px-3.5 max-lg:py-2 lg:flex lg:flex-1 lg:shrink lg:min-w-0">
          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => { playTick(); onSelectTab?.('home'); }}
            aria-label="RankVolt Home"
            className="rv-mobile-brand lg:hidden flex items-center gap-2.5 min-w-0"
          >
            <span className="rv-mobile-brand-badge w-9 h-9 rounded-xl shrink-0 bg-[#0F172A] dark:bg-[#1E293B] border border-amber-400/25 shadow-sm flex items-center justify-center text-amber-400">
              <Zap size={20} strokeWidth={2.5} fill="currentColor" className="text-amber-400" aria-hidden="true" />
            </span>
            <span className="rv-mobile-brand-copy flex flex-col leading-none min-w-0">
              <span className="rv-mobile-brand-name text-[16px] font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">RANKVOLT</span>
              <span className="rv-mobile-brand-tagline font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">OFFICER CBT</span>
            </span>
          </m.button>
          <div className="rv-mobile-actions flex items-center gap-2 shrink-0 lg:flex lg:flex-1 lg:shrink lg:min-w-0 lg:items-center lg:justify-between lg:gap-2 xl:gap-3 2xl:gap-2">
          <div className="rv-desktop-status contents lg:flex lg:items-center lg:gap-1 lg:min-w-0 lg:shrink-0 2xl:gap-1.5">
          {passBadge && (
            <m.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); onOpenPass?.(); }}
              title={`RankVolt Pass · ${passBadge.headerLabel} · ${passBadge.daysLeftLabel}`}
              aria-label={`RankVolt Pass active, ${passBadge.headerLabel}`}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1 px-2.5 rounded-full border rk-micro font-mono-num uppercase shrink-0 lg:min-h-9 lg:h-9 lg:gap-0.5 lg:px-1.5 lg:whitespace-nowrap xl:min-h-[44px] xl:h-11 xl:gap-1 xl:px-2.5 2xl:min-h-[44px] 2xl:h-11 2xl:px-2.5"
              style={{
                backgroundColor: 'var(--rk-success-soft)',
                borderColor: 'var(--rk-success-border)',
                color: 'var(--rk-success-ink)',
              }}
            >
              <ShieldCheck size={12} aria-hidden="true" className="lg:hidden xl:inline" />
              <span>PRO</span>
              <span className="hidden md:inline lg:hidden 2xl:inline normal-case font-bold tracking-normal text-[var(--rk-type-xs)]">
                · {passBadge.headerLabel}
              </span>
            </m.button>
          )}

          {onOpenLeaderboard && (
            <m.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); onOpenLeaderboard(); }}
              title="Open Weekly Rankers Leaderboard"
              className="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-full rk-pill-gold text-xs font-mono-num font-extrabold lg:min-h-9 lg:h-9 lg:gap-1 lg:px-1.5 lg:text-xs lg:shrink-0 lg:whitespace-nowrap xl:min-h-[44px] xl:h-11 xl:gap-1.5 xl:px-3 xl:text-xs 2xl:gap-1.5"
            >
              <Trophy size={12} className="lg:hidden xl:inline" />
              <span>{xp.toLocaleString('en-IN')} XP</span>
            </m.button>
          )}

          </div>

          {onOpenSearch && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onOpenSearch(); }}
              aria-label="Search exams, chapters and tools"
              title="Quick search (Ctrl+K)"
              className="rv-mobile-search h-11 min-w-[44px] max-w-[44px] sm:max-w-[230px] lg:max-w-md flex-1 px-2.5 sm:px-3.5 rounded-full rk-btn-secondary flex items-center justify-center sm:justify-start gap-2 text-xs font-bold max-lg:w-9 max-lg:h-9 max-lg:min-w-9 max-lg:max-w-9 max-lg:flex-none max-lg:px-0 max-lg:rounded-xl max-lg:border max-lg:border-slate-200/80 max-lg:bg-white max-lg:dark:bg-[#111827] lg:h-9 lg:w-full lg:min-w-[160px] lg:flex-1 xl:h-11"
            >
              <Search size={14} className="shrink-0" aria-hidden="true" />
              <span className="rv-mobile-search-label hidden sm:inline flex-1 min-w-0 truncate text-left text-[13px] font-semibold text-[var(--rk-muted)]">Search exams, chapters, tools…</span>
              <kbd className="hidden lg:inline-flex items-center h-6 px-1.5 rounded-[var(--rk-r-xs)] border border-[var(--rk-border)] bg-[var(--rk-surface-2)] text-[var(--rk-type-xs)] font-bold text-[var(--rk-muted)] shrink-0">⌘K</kbd>
            </m.button>
          )}

          <div className="rv-desktop-utilities contents lg:flex lg:items-center lg:gap-1 lg:min-w-0 lg:shrink-0 xl:gap-2 2xl:gap-1">
          {onOpenNotifications && (
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => { playTick(); onOpenNotifications(); }}
              aria-label={notificationCount > 0 ? `Notifications, ${notificationCount} unread` : 'Notifications'}
              title="Notifications"
              className="rv-mobile-notification relative w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center shrink-0 max-lg:hidden lg:w-9 lg:h-9 xl:w-11 xl:h-11"
            >
              <Bell size={15} aria-hidden="true" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-[var(--rk-action)] text-[var(--rk-action-text)] text-[12px] font-extrabold inline-flex items-center justify-center border border-[var(--rk-bg-0)]">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </m.button>
          )}

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleSound}
            aria-label={muted ? 'Unmute tactile sound' : 'Mute tactile sound'}
            title={muted ? 'Sound muted' : 'Tactile sound on'}
            className="hidden sm:flex w-11 h-11 rounded-full rk-btn-secondary items-center justify-center shrink-0 lg:w-9 lg:h-9 xl:w-11 xl:h-11"
          >
            {muted ? <VolumeX size={14} className="text-[var(--rk-muted)]" /> : <Volume2 size={14} className="text-[var(--rk-accent)]" />}
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleUiLang?.(); }}
            aria-label={uiLang === 'hi' ? 'Study content in Hindi — switch to English' : 'Study content in English — switch to Hindi'}
            title="Study content language (Chapters, Questions, Solutions, Notes & Flashcards)"
            className={`hidden lg:inline-flex h-11 min-w-[44px] px-2.5 rounded-full text-[var(--rk-type-xs)] font-extrabold tracking-wide items-center justify-center gap-1 border transition-all lg:h-9 lg:min-w-0 lg:gap-0.5 lg:px-2 lg:text-xs lg:shrink-0 xl:h-11 xl:min-w-[44px] xl:gap-1 xl:px-2.5 xl:text-[var(--rk-type-xs)] ${
              uiLang === 'hi' ? 'rk-pill-gold' : 'rk-btn-secondary'
            }`}
          >
            <span className={uiLang === 'en' ? 'opacity-100' : 'opacity-50'}>EN</span>
            <span className="opacity-35">/</span>
            <span className={`font-hi ${uiLang === 'hi' ? 'opacity-100' : 'opacity-60'}`}>हिं</span>
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleTheme?.(); }}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rv-mobile-theme w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center max-lg:w-9 max-lg:h-9 max-lg:rounded-xl max-lg:border max-lg:border-slate-200/80 max-lg:bg-white max-lg:dark:bg-[#111827] lg:w-9 lg:h-9 lg:shrink-0 xl:w-11 xl:h-11"
          >
            {isDark ? <Sun size={15} className="text-[var(--rk-action)]" aria-hidden="true" /> : <Moon size={15} className="text-[var(--rk-accent)]" aria-hidden="true" />}
          </m.button>

          {canInstall && onInstallApp && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onInstallApp(); }}
              title="Install RankVolt App"
              aria-label="Install RankVolt App"
              className="hidden lg:flex min-w-[44px] h-11 px-2.5 rounded-full rk-pill-gold items-center justify-center gap-1.5 border lg:min-w-9 lg:h-9 lg:px-2 lg:shrink-0 xl:min-w-[44px] xl:h-11 xl:px-2.5"
            >
              <Download size={14} />
              <span className="hidden xl:inline text-[var(--rk-type-xs)] font-extrabold">Install</span>
            </m.button>
          )}

          {isOwner && onToggleAdmin && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onToggleAdmin(); }}
              title="Owner Admin Studio"
              aria-label="Owner Admin Studio"
              className={`hidden lg:flex w-11 h-11 rounded-full items-center justify-center border lg:w-9 lg:h-9 lg:shrink-0 xl:w-11 xl:h-11 ${
                isAdminMode ? 'rk-btn-primary' : 'rk-pill-gold'
              }`}
            >
              <ShieldCheck size={15} />
            </m.button>
          )}

          <m.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={handleAvatarClick}
            aria-label="Open full profile"
            title={`${displayName} · Open Profile & Stats`}
            className="rv-mobile-avatar w-11 h-11 aspect-square rounded-full p-0 overflow-hidden shrink-0 flex items-center justify-center bg-transparent border-0 max-lg:w-9 max-lg:h-9 max-lg:rounded-full max-lg:ring-2 max-lg:ring-slate-200 max-lg:dark:ring-white/15 lg:w-9 lg:h-9 xl:w-11 xl:h-11"
            style={{ boxShadow: 'none' }}
          >
            <CharacterAvatar
              avatarId={avatarId}
              name={displayName}
              size={44}
              className="rv-mobile-avatar-image lg:!w-9 lg:!h-9 xl:!w-11 xl:!h-11"
            />
          </m.button>
          </div>
          </div>
        </div>
      </div>
    </header>
  );
}

// =========================================================================
// 3. MOBILE BOTTOM NAVIGATION (safe-area bar + Center Elevated Orb)
// =========================================================================
export function MobileDock({
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  mistakesCount = 0,
  isDark = false,
  hasPass = false,
  passPending = false,
  tUi,
  quickMenuOpen = false,
  onToggleQuickMenu,
  onOpenPass,
  onSelectTab,
}) {
  const tabs = resolveNavTabs(navTabs, tUi);
  const leftTabs = tabs.slice(0, 2);
  const rightTabs = tabs.slice(2, 4);
  const showPassOrb = !hasPass && !passPending && Boolean(onOpenPass);
  const passActive = specialView === 'pass';

  const renderSlot = (t) => {
    const Icon = t.icon;
    const active = !specialView && (
      (t.id === 'practice' && (activeTab === 'practice' || Boolean(selectedExamId))) ||
      (t.id !== 'practice' && !selectedExamId && activeTab === t.id)
    );
    return (
      <m.button
        key={t.id}
        type="button"
        whileTap={{ scale: 0.88 }}
        onClick={() => { playTick(); onSelectTab(t.id); }}
        aria-current={active ? 'page' : undefined}
        className="rv-dock-slot relative flex-1 min-w-0 min-h-[54px] pt-1 pb-2.5 rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-colors"
        style={{
          color: active ? 'var(--rk-accent)' : 'var(--rk-muted)',
        }}
      >
        {active && (
          <m.span
            layoutId="rkDockActiveDot"
            transition={ULTRA_SPRINGS.snappy}
            className="rv-dock-active-dot absolute bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-[var(--rk-action)]"
            style={{ marginLeft: 'var(--rv-dock-active-offset, -3px)' }}
          />
        )}
        <m.span animate={{ y: active ? -1.5 : 0 }} transition={ULTRA_SPRINGS.tap} className="relative">
          <Icon size={18} strokeWidth={active ? 2.5 : 2} className="rv-dock-icon" />
          {t.id === 'revise' && mistakesCount > 0 && (
            <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[var(--rk-accent)]" />
          )}
        </m.span>
        <span className="rv-dock-label block w-full min-w-0 max-w-full break-words text-[var(--rk-type-xs)] font-semibold leading-tight text-center">{t.label}</span>
      </m.button>
    );
  };

  return (
    <nav
      aria-label="Bottom navigation"
      className="rv-mobile-dock lg:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe pointer-events-none border-t border-[var(--rk-border)] bg-[var(--rk-glass-bg)] backdrop-blur-xl"
      style={{ paddingBottom: 'var(--rv-dock-padding-bottom, max(6px, env(safe-area-inset-bottom)))' }}
    >
      <div className="rv-dock-inner max-w-md mx-auto px-2 py-1.5 flex items-center justify-between gap-1 pointer-events-auto relative">
        {leftTabs.map(renderSlot)}

        {/* Center Elevated Orb: Non-Pass → Luxury Gold PASS Crown Orb | Pass Holder → Quick-Launch Functional Orb */}
        <div className="relative px-1 -mt-5 flex flex-col items-center">
          {showPassOrb ? (
            <m.button
              type="button"
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.91 }}
              transition={ULTRA_SPRINGS.snappy}
              onClick={() => { playChime(); onOpenPass(); }}
              aria-label="Unlock RankVolt Pass"
              aria-current={passActive ? 'page' : undefined}
              className="w-[46px] h-[46px] rounded-full flex flex-col items-center justify-center relative border"
              style={{
                background: 'linear-gradient(145deg, #FBBF24 0%, #F59E0B 52%, #D97706 100%)',
                borderColor: passActive ? '#FFFFFF' : 'rgba(251, 191, 36, 0.9)',
                color: '#090E1A',
                boxShadow: '0 6px 16px -6px rgba(245, 158, 11, 0.55), inset 0 1px 0 rgba(255,255,255,0.55)',
              }}
            >
              <Crown size={15} strokeWidth={2.4} className="relative z-10" />
              <span className="relative z-10 rk-micro font-mono-num leading-none mt-0.5">
                Pass
              </span>
            </m.button>
          ) : (
            <m.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.9 }}
              animate={{ rotate: quickMenuOpen ? 45 : 0 }}
              transition={ULTRA_SPRINGS.snappy}
              onClick={() => { playChime(); onToggleQuickMenu?.(); }}
              aria-label="Quick Launch actions"
              className="rk-dock-center-orb w-[52px] h-[52px] rounded-full flex items-center justify-center relative"
            >
              <UltraRankEmblem size={24} isDark={true} className="max-lg:hidden" />
              <Zap size={25} strokeWidth={2.4} fill="currentColor" className="text-[#F59E0B] lg:hidden" aria-hidden="true" />
            </m.button>
          )}
        </div>

        {rightTabs.map(renderSlot)}
      </div>
    </nav>
  );
}

// =========================================================================
// 4. TARGET EXAM PICKER MODAL (Native Swipe-Down Collector Sheet)
// =========================================================================
export function TargetExamModal({
  open,
  exams = EXAMS,
  targetExamId,
  isDark = false,
  onSelect,
  onClose,
}) {
  return (
    <UltraTargetExamModal
      open={open}
      exams={exams}
      targetExamId={targetExamId}
      isDark={isDark}
      onSelect={(exam) => {
        onSelect?.(exam);
      }}
      onClose={onClose}
    />
  );
}

// =========================================================================
// 5. 3D COLLECTOR CHARACTER AVATAR SHOWCASE MODAL
// =========================================================================
export function AvatarBadgePicker({
  open,
  currentAvatarId,
  avatarId,
  isDark = false,
  onSelect,
  onClose,
  CharacterAvatarComponent = CharacterAvatar,
}) {
  return (
    <UltraAvatarShowcaseModal
      open={open}
      avatars={CHARACTER_AVATARS}
      currentAvatarId={currentAvatarId || avatarId || 'sky_fox'}
      isDark={isDark}
      onSelect={(id) => {
        onSelect?.(id);
        onClose?.();
      }}
      onClose={onClose}
      CharacterAvatarComponent={CharacterAvatarComponent}
    />
  );
}

// =========================================================================
// 6. CRYSTAL CONFIRMATION MODAL
// =========================================================================
export function ConfirmModal({ dialog, isDark = false, onCancel }) {
  return <UltraConfirmModal dialog={dialog} isDark={isDark} onCancel={onCancel} />;
}

// =========================================================================
// 7. QUICK LAUNCH + RESUME TEST BOTTOM SHEET (Swipe-Down Native Sheet)
// =========================================================================
export function ResumeSheet({
  open,
  unfinishedTest,
  inProgress,
  targetExam,
  mistakesCount = 0,
  isDark = false,
  onResumeUnfinished,
  onResume,
  onDiscard,
  onGoRevise,
  onOpenTargetPicker,
  onOpenExam,
  onOpenTool,
  onClose,
}) {
  const activeRun = unfinishedTest || inProgress;
  const resumeFn = onResumeUnfinished || onResume;
  const dragControls = useDragControls();

  const openTargetExam = (tab, folder = null) => {
    if (targetExam?.id && onOpenExam) onOpenExam(targetExam.id, tab, folder);
    else onOpenTargetPicker?.();
  };

  const quickActions = [
    {
      id: 'blocks',
      title: 'Chapter-Wise Mocks',
      sub: `${targetExam?.name || 'Active Exam'} · 20 questions per chapter`,
      icon: BookOpen,
      tone: 'rk-pill-accent',
      run: () => openTargetExam('mock', 'chapter'),
    },
    {
      id: 'custom-test',
      title: 'Custom Test',
      sub: 'Self-made mock',
      icon: SlidersHorizontal,
      tone: 'rk-pill-gold',
      run: () => onOpenTool?.('custom-test'),
    },
    {
      id: 'notes',
      title: 'Short Notes',
      sub: 'Formulas & PYQ traps',
      icon: FileText,
      tone: 'pill-mint',
      run: () => openTargetExam('notes'),
    },
    {
      id: 'leaderboard',
      title: 'Weekly Rankers',
      sub: '3D Olympic Podium',
      icon: Trophy,
      tone: 'rk-pill-gold',
      run: () => onOpenTool?.('leaderboard'),
    },
    {
      id: 'pyq',
      title: 'PYQ Vault',
      sub: 'Previous year papers',
      icon: Flame,
      tone: 'rk-pill-accent',
      run: () => openTargetExam('pyq'),
    },
    {
      id: 'revise',
      title: 'Mistake Vault',
      sub: mistakesCount > 0 ? `${mistakesCount} traps saved` : 'Traps & 3D cards',
      icon: Layers,
      tone: 'pill-mint',
      run: () => (onGoRevise ? onGoRevise() : onOpenTool?.('revise')),
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick launch actions"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={onClose}
        >
          <m.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 90, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 85 || info.velocity.y > 400) onClose?.();
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse') dragControls.start(event);
            }}
            className="rv-quick-launch-sheet w-full max-w-md max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border overflow-hidden flex flex-col"
            style={{
              backgroundColor: isDark
                ? 'var(--rv-sheet-dark-bg, #111827)'
                : 'var(--rv-sheet-light-bg, #FFFFFF)',
              borderColor: isDark
                ? 'var(--rv-sheet-dark-border, rgba(245,158,11,0.32))'
                : 'var(--rv-sheet-light-border, rgba(11,18,33,0.14))',
              boxShadow: 'var(--rv-sheet-shadow, var(--rk-elev-2))',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            }}
          >
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(event) => {
                if (event.pointerType !== 'mouse') dragControls.start(event);
              }}
            >
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>

            <div className="px-5 py-3.5 border-b border-[var(--rk-border)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[10px] rk-pill-gold flex items-center justify-center">
                  <Sparkles size={15} />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)] max-lg:text-lg max-lg:font-bold max-lg:tracking-tight">Quick Launch</h3>
                  <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] max-lg:text-xs max-lg:font-normal max-lg:leading-relaxed max-lg:text-[var(--rk-muted)]">{targetExam?.name || 'Officer Command'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick launch"
                className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">
              {activeRun && (
                <div
                  className="p-4 rounded-[20px] border space-y-3"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(245,158,11,0.14) 0%, rgba(11,14,21,0.92) 100%)'
                      : 'linear-gradient(135deg, #0B1221 0%, #17274D 100%)',
                    borderColor: isDark ? 'rgba(245,158,11,0.42)' : 'rgba(37,87,245,0.35)',
                    color: '#F8FAFC',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rk-micro uppercase text-[#F59E0B]">
                      In-Progress CBT Session
                    </span>
                    <span className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[#9BA5BA] max-lg:tabular-nums max-lg:text-[#9BA5BA]">
                      Q{(activeRun.currentIndex || 0) + 1}
                    </span>
                  </div>
                  <p className="font-display text-sm font-extrabold truncate">{activeRun.testTitle || 'Active Test'}</p>
                  <div className="flex items-center gap-2">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => { playChime(); onClose?.(); resumeFn?.(); }}
                      className="flex-1 min-h-[44px] rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5"
                      style={{ backgroundColor: '#F59E0B', color: '#090E1A' }}
                    >
                      <Play size={13} />
                      <span>Resume Test</span>
                    </m.button>
                    {onDiscard && (
                      <button
                        type="button"
                        onClick={() => { playSoftTap(); onDiscard(); }}
                        className="min-h-[44px] px-3.5 rounded-full text-xs font-bold border border-white/20 text-white/80 hover:text-white"
                      >
                        Discard
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="rv-quick-launch-grid grid grid-cols-2 gap-2.5 max-lg:auto-rows-fr max-lg:gap-3 max-lg:items-stretch">
                {quickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <m.button
                      key={act.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        playTick();
                        onClose?.();
                        act.run?.();
                      }}
                      className="rv-quick-launch-tile p-3.5 rounded-[18px] bg-[var(--rk-surface-2)] border border-[var(--rk-border)] hover:border-[var(--rk-border-strong)] text-left flex items-center gap-2.5 transition-all max-lg:h-full max-lg:flex-col max-lg:items-stretch max-lg:justify-between max-lg:gap-0 max-lg:p-4 max-lg:rounded-2xl max-lg:bg-[var(--rk-surface-1)] max-lg:[box-shadow:var(--rv-soft-shadow)]"
                    >
                      <span className={`rv-quick-launch-icon w-9 h-9 rounded-[12px] ${act.tone} flex items-center justify-center shrink-0 max-lg:w-10 max-lg:h-10 max-lg:rounded-xl max-lg:mb-3`}>
                        <Icon size={16} />
                      </span>
                      <div className="rv-quick-launch-copy min-w-0 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:justify-end">
                        <p className="rv-quick-launch-title text-xs font-extrabold text-[var(--rk-ink)] truncate max-lg:text-[15px] max-lg:font-semibold max-lg:leading-snug max-lg:whitespace-normal max-lg:overflow-visible">
                          {act.title}
                        </p>
                        <p className="rv-quick-launch-subtitle text-[var(--rk-type-xs)] font-semibold text-[var(--rk-muted)] truncate max-lg:text-xs max-lg:font-normal max-lg:leading-relaxed max-lg:mt-1 max-lg:whitespace-normal max-lg:line-clamp-2 max-lg:text-[var(--rk-muted)] max-lg:tabular-nums">
                          {act.sub}
                        </p>
                      </div>
                    </m.button>
                  );
                })}
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

// =========================================================================
// 8. FIRST-LOGIN FLOATING APP INSTALL TAB / SHEET (Non-blocking & Luxury)
// =========================================================================
export function InstallSheet({ open, isIOS, isIos, hasPrompt, isDark = false, onInstall, onClose, onDismiss }) {
  const closeFn = onDismiss || onClose;
  const ios = Boolean(isIOS || isIos);
  const reducedMotion = useReducedMotionConfig();
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (!open) setShowSteps(false);
  }, [open]);

  const handlePrimaryInstall = () => {
    playChime();
    if (hasPrompt) {
      onInstall?.();
    } else {
      setShowSteps(true);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="false"
          aria-label="Install RankVolt App"
          tabIndex={-1}
          initial={reducedMotion ? false : { opacity: 0, y: 64, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 56, scale: 0.96 }}
          transition={reducedMotion ? { duration: 0 } : ULTRA_SPRINGS.fluid}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closeFn?.();
            }
          }}
          className="fixed left-3 right-3 bottom-[86px] lg:bottom-6 lg:left-auto lg:right-6 z-40 pointer-events-none flex justify-center lg:justify-end"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div
            className="pointer-events-auto w-full max-w-md max-h-[calc(100dvh-102px)] rounded-[26px] border overflow-y-auto overscroll-contain relative"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, rgba(11,16,30,0.97) 0%, rgba(7,10,18,0.98) 100%)'
                : 'linear-gradient(145deg, #0B1221 0%, #152548 56%, #0B1221 100%)',
              borderColor: 'rgba(245, 158, 11, 0.42)',
              boxShadow: '0 24px 56px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(245,158,11,0.18)',
              color: '#F8FAFC',
            }}
          >
            {/* Subtle Gold Top Accent Hairline */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{ background: 'linear-gradient(90deg, transparent, #F59E0B, #93C5FD, transparent)' }}
            />

            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0 border overflow-hidden"
                    style={{
                      background: 'linear-gradient(145deg, #16233F 0%, #090E1A 100%)',
                      borderColor: 'rgba(245,158,11,0.48)',
                      boxShadow: '0 8px 20px -6px rgba(37,87,245,0.55)',
                    }}
                  >
                    <RankVoltLogo size={46} className="rounded-[12px]" alt="RankVolt" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-[#F59E0B]/18 text-[#FBBF24] border border-[#F59E0B]/40">
                        <Smartphone size={9} /> Official App
                      </span>
                    </div>
                    <h3 className="font-display text-base font-extrabold text-white mt-1 leading-tight">
                      Install RankVolt on Home Screen
                    </h3>
                    <p className="text-xs text-[#C8D1E6] leading-snug mt-0.5">
                      Full-screen CBT exam hall · Offline short notes · Instant 1-tap launch
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { playTick(); closeFn?.(); }}
                  aria-label="Close install dialog"
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              {/* 3 Compact Feature Pills */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {['Full-Screen CBT', 'Offline Ready', 'Zero Bloat'].map((tag) => (
                  <span
                    key={tag}
                    className="py-2 px-2 rounded-[12px] text-[var(--rk-type-xs)] font-bold bg-white/[0.07] border border-white/12 text-[#E5ECFA]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Action Row or Inline Step-by-Step Guide */}
              {showSteps && !hasPrompt ? (
                <div className="rounded-[16px] p-3 bg-white/[0.08] border border-[#F59E0B]/30 text-xs text-[#E5ECFA] space-y-2 leading-relaxed">
                  {ios ? (
                    <div className="flex items-start gap-2">
                      <Share size={15} className="text-[#FBBF24] shrink-0 mt-0.5" />
                      <p>
                        In Safari, tap <strong className="text-[#FBBF24]">Share</strong> at the bottom → tap{' '}
                        <strong className="text-[#FBBF24]">Add to Home Screen</strong> → tap{' '}
                        <strong className="text-[#FBBF24]">Add</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <Download size={15} className="text-[#FBBF24] shrink-0 mt-0.5" />
                      <p>
                        In Chrome, tap the <strong className="text-[#FBBF24]">⋮ menu</strong> (top-right) → tap{' '}
                        <strong className="text-[#FBBF24]">Install app</strong> or{' '}
                        <strong className="text-[#FBBF24]">Add to Home screen</strong>.
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => { playTick(); closeFn?.(); }}
                    className="w-full min-h-[44px] rounded-full text-xs font-extrabold bg-white/15 hover:bg-white/22 text-white transition-colors"
                  >
                    Got it
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handlePrimaryInstall}
                    className="flex-1 min-h-[52px] px-4 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                      color: '#090E1A',
                    }}
                  >
                    {hasPrompt ? <Check size={15} /> : <Download size={15} />}
                    <span>Install App Now</span>
                  </m.button>
                  <button
                    type="button"
                    onClick={() => { playTick(); closeFn?.(); }}
                    className="min-h-[52px] px-4 rounded-full text-sm font-bold bg-white/10 hover:bg-white/16 text-[#C8D1E6] hover:text-white border border-white/15 transition-colors"
                  >
                    Later
                  </button>
                </div>
              )}
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
