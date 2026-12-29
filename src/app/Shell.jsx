import { useEffect, useState } from 'react';
import { m, AnimatePresence, useReducedMotionConfig, useDragControls } from 'framer-motion';
import {
  Home, BookOpen, RefreshCw, BarChart3, Menu, Search, Sun, Moon,
  Download, ChevronDown, X, ShieldCheck, Check, WifiOff, ExternalLink,
  Volume2, VolumeX, SlidersHorizontal, Trophy, Layers, Flame, Sparkles, Play, Crown,
  Smartphone, FileText, Share, Gift, Briefcase
} from 'lucide-react';
import { EXAMS } from '../core/exams.js';
import { CHARACTER_AVATARS, CharacterAvatar, resolveCharacterAvatarId } from '../design-system/avatarBadges.jsx';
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
        backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : '#FFF7E6',
        borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(184,136,48,0.28)',
        color: isDark ? '#FAEAAC' : '#7A540E',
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
      className="sticky top-0 z-50 px-4 py-1.5 text-center text-xs font-extrabold flex items-center justify-center gap-2 bg-[#0B1221] text-[#FAEAAC] border-b border-[#E6BE73]/30"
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
          className="rk-btn-primary min-h-[44px] px-3 rounded-full text-[var(--rk-type-xs)] font-extrabold shrink-0"
        >
          Refresh
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 1. VISIONOS LIQUID GLASS FLOATING LEFT OS RAIL (Desktop lg+)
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
      className="hidden lg:flex fixed left-4 top-1/2 -translate-y-1/2 z-30 flex-col items-center py-3 px-2 rounded-[26px] rk-os-rail gap-1.5"
    >
      <m.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => { playTick(); onSelectTab('home'); }}
        className="w-11 h-11 rounded-[14px] flex items-center justify-center mb-1 border overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
          borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(15,23,42,0.18)',
          boxShadow: 'var(--rk-elev-1)',
        }}
        title="RankVolt Command Center"
      >
        <RankVoltLogo size={42} className="rounded-[12px]" alt="RankVolt" />
      </m.button>

      <div className="w-7 h-px bg-[var(--rk-border-strong)] my-0.5" />

      {tabs.map((t) => {
        const Icon = t.icon;
        const active = !specialView && (
          (t.id === 'practice' && (activeTab === 'practice' || Boolean(selectedExamId))) ||
          (t.id !== 'practice' && !selectedExamId && activeTab === t.id)
        );
        return (
          <m.button
            key={t.id}
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onSelectTab(t.id); }}
            aria-current={active ? 'page' : undefined}
            title={t.label}
            className="relative w-12 h-12 rounded-[16px] flex flex-col items-center justify-center gap-0.5 transition-colors"
            style={{
              color: active ? (isDark ? '#07090F' : '#FFFFFF') : 'var(--rk-muted)',
            }}
          >
            {active && (
              <m.span
                layoutId="rkOsRailIndicator"
                transition={ULTRA_SPRINGS.snappy}
                className="absolute inset-0 rounded-[16px]"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)'
                    : 'linear-gradient(135deg, #0B1221 0%, #1B2C52 100%)',
                  boxShadow: isDark
                    ? '0 8px 20px -6px rgba(230,190,115,0.55)'
                    : '0 8px 20px -6px rgba(11,18,33,0.45)',
                }}
              />
            )}
            <Icon size={17} strokeWidth={active ? 2.4 : 2} className="relative z-10" />
            <span className="relative z-10 text-[var(--rk-type-xs)] font-bold tracking-tight">{t.label}</span>
            {t.id === 'revise' && mistakesCount > 0 && !active && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--rk-accent)]" />
            )}
          </m.button>
        );
      })}

      {onOpenTool && (
        <>
          <div className="w-7 h-px bg-[var(--rk-border-strong)] my-0.5" />
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            const active = specialView === tool.id;
            return (
              <m.button
                key={tool.id}
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => { playTick(); onOpenTool(tool.id); }}
                title={tool.label}
                aria-label={tool.label}
                className={`w-11 h-11 rounded-[14px] flex items-center justify-center border transition-colors ${
                  active
                    ? 'rk-pill-gold border-[var(--rk-gold-border)]'
                    : 'border-transparent text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                }`}
              >
                <Icon size={16} />
              </m.button>
            );
          })}
          {!hasPass && !passPending && onOpenPass && (
            <m.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => { playChime(); onOpenPass(); }}
              title="Unlock RankVolt Pass"
              aria-label="Unlock RankVolt Pass"
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shadow-md"
              style={{
                background: 'linear-gradient(135deg, #F8E2A8 0%, #E6BE73 55%, #C6933A 100%)',
                color: '#07090F',
              }}
            >
              <Crown size={16} />
            </m.button>
          )}
        </>
      )}

      <div className="w-7 h-px bg-[var(--rk-border-strong)] my-0.5" />

      <m.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => { playTick(); onOpenDrawer?.(); }}
        aria-label="Open side menu"
        title="All tools & menu"
        className="w-11 h-11 rounded-[15px] flex items-center justify-center text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)] transition-colors"
      >
        <Menu size={18} />
      </m.button>
    </aside>
  );
}

// =========================================================================
// 2. FLOATING LIQUID GLASS TOP HUD BAR
// =========================================================================
export function TopBar({
  appState,
  targetExam,
  activeTab,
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
  const compactExamName = targetExam?.shortName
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
      className="sticky top-0 z-30 backdrop-blur-md border-b transition-colors"
      style={{
        backgroundColor: isDark ? 'rgba(6, 8, 14, 0.86)' : 'rgba(244, 246, 250, 0.86)',
        borderColor: isDark ? 'rgba(230, 190, 115, 0.14)' : 'rgba(11, 18, 33, 0.08)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-[60px] flex items-center justify-between gap-2">
        {/* Left cluster: Drawer + Brand + Target Exam Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onOpenDrawer?.(); }}
            aria-label="Open navigation menu"
            className="w-11 h-11 rounded-[14px] rk-btn-secondary flex items-center justify-center shrink-0"
          >
            <Menu size={18} />
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => { playTick(); onOpenTargetPicker?.(); }}
            aria-label="Active exam. Tap to change."
            className="min-h-[44px] min-w-[44px] max-w-[112px] sm:max-w-none pl-2 pr-2 sm:pl-1.5 rounded-full border flex items-center gap-1.5 sm:gap-2 transition-all"
            style={{
              backgroundColor: isDark ? 'rgba(17, 21, 31, 0.92)' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.12)',
              boxShadow: 'var(--rk-elev-1)',
            }}
          >
            <span
              className="w-7 h-7 rounded-[8px] hidden sm:flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #16233F 0%, #07090F 100%)',
                border: `1px solid ${isDark ? 'rgba(230,190,115,0.45)' : 'rgba(15,23,42,0.18)'}`,
              }}
            >
              <RankVoltLogo size={26} className="rounded-[6px]" alt="RankVolt" />
            </span>
            <span className="hidden sm:inline font-display font-bold rk-micro text-[var(--rk-muted)]">
              RANKVOLT
            </span>
            <span className="hidden sm:inline w-px h-3.5 bg-[var(--rk-border-strong)]" />
            <span className="sm:hidden flex-1 min-w-0 text-[12px] font-semibold text-[var(--rk-ink)] truncate">
              {compactExamName}
            </span>
            <span className="hidden sm:inline text-[13px] font-bold text-[var(--rk-ink)] truncate max-w-[200px]">
              {targetExam?.name || 'Select exam'}
            </span>
            <ChevronDown size={12} className="text-[var(--rk-muted)] shrink-0" />
          </m.button>
        </div>

        {/* Right cluster: PRO Badge + Live XP Gold Pill + Search + Sound + Lang + Theme + Owner Studio + 3D Avatar */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {passBadge && (
            <m.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); onOpenPass?.(); }}
              title={`RankVolt Pass · ${passBadge.headerLabel} · ${passBadge.daysLeftLabel}`}
              aria-label={`RankVolt Pass active, ${passBadge.headerLabel}`}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1 px-2.5 rounded-full border rk-micro font-mono-num uppercase shrink-0"
              style={{
                backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : 'rgba(12,148,104,0.10)',
                borderColor: isDark ? 'rgba(52,211,153,0.42)' : 'rgba(12,148,104,0.32)',
                color: isDark ? '#A7F3D0' : '#0C7A52',
              }}
            >
              <ShieldCheck size={12} aria-hidden="true" />
              <span>PRO</span>
              <span className="hidden md:inline normal-case font-bold tracking-normal text-[var(--rk-type-xs)]">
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
              className="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-full rk-pill-gold text-xs font-mono-num font-extrabold"
            >
              <Trophy size={12} />
              <span>{xp.toLocaleString('en-IN')} XP</span>
            </m.button>
          )}

          {onOpenSearch && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onOpenSearch(); }}
              aria-label="Search exams, chapters and tools"
              title="Quick search (Ctrl+K)"
              className="h-11 min-w-[44px] px-2 sm:px-3 rounded-full rk-btn-secondary flex items-center justify-center gap-1.5 text-xs font-bold"
            >
              <Search size={14} />
              <span className="hidden lg:inline text-[var(--rk-type-xs)] text-[var(--rk-muted)]">⌘K</span>
            </m.button>
          )}

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleSound}
            aria-label={muted ? 'Unmute tactile sound' : 'Mute tactile sound'}
            title={muted ? 'Sound muted' : 'Tactile sound on'}
            className="hidden sm:flex w-11 h-11 rounded-full rk-btn-secondary items-center justify-center shrink-0"
          >
            {muted ? <VolumeX size={14} className="text-[var(--rk-muted)]" /> : <Volume2 size={14} className="text-[var(--rk-accent)]" />}
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleUiLang?.(); }}
            aria-label={uiLang === 'hi' ? 'Study content in Hindi — switch to English' : 'Study content in English — switch to Hindi'}
            title="Study content language (Chapters, Questions, Solutions, Notes & Flashcards)"
            className={`hidden lg:inline-flex h-11 min-w-[44px] px-2.5 rounded-full text-[var(--rk-type-xs)] font-extrabold tracking-wide items-center justify-center gap-1 border transition-all ${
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
            className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"
          >
            {isDark ? <Sun size={15} className="text-[var(--rk-accent)]" /> : <Moon size={15} className="text-[var(--rk-accent)]" />}
          </m.button>

          {canInstall && onInstallApp && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onInstallApp(); }}
              title="Install RankVolt App"
              aria-label="Install RankVolt App"
              className="hidden lg:flex min-w-[44px] h-11 px-2.5 rounded-full rk-pill-gold items-center justify-center gap-1.5 border"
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
              className={`hidden lg:flex w-11 h-11 rounded-full items-center justify-center border ${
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
            className="w-11 h-11 aspect-square rounded-full p-0 overflow-hidden shrink-0 flex items-center justify-center bg-transparent border-0"
            style={{ boxShadow: 'none' }}
          >
            <CharacterAvatar
              avatarId={avatarId}
              name={displayName}
              size={44}
            />
          </m.button>
        </div>
      </div>
    </header>
  );
}

// =========================================================================
// 3. FLOATING 5-SLOT LIQUID GLASS MOBILE DOCK (Center Elevated Orb!)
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
        className="relative flex-1 min-w-0 min-h-[50px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-colors"
        style={{
          color: active ? (isDark ? '#E6BE73' : '#2557F5') : 'var(--rk-muted)',
        }}
      >
        {active && (
          <m.span
            layoutId="rkDockActiveBeam"
            transition={ULTRA_SPRINGS.snappy}
            className="absolute top-0.5 w-7 h-[3px] rounded-full"
            style={{
              backgroundColor: 'var(--rk-accent)',
              boxShadow: isDark ? '0 0 10px rgba(230,190,115,0.8)' : '0 0 10px rgba(37,87,245,0.65)',
            }}
          />
        )}
        <m.span animate={{ y: active ? -1.5 : 0 }} transition={ULTRA_SPRINGS.tap} className="relative">
          <Icon size={18} strokeWidth={active ? 2.5 : 2} />
          {t.id === 'revise' && mistakesCount > 0 && (
            <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[var(--rk-accent)]" />
          )}
        </m.span>
        <span className="block w-full min-w-0 max-w-full break-words text-[var(--rk-type-xs)] font-semibold leading-tight text-center">{t.label}</span>
      </m.button>
    );
  };

  return (
    <nav
      aria-label="Bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 px-3 pt-1 pointer-events-none"
      style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-md mx-auto rk-glass-dock rounded-[26px] px-2 py-1.5 flex items-center justify-between gap-1 pointer-events-auto relative">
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
                background: 'linear-gradient(145deg, #FFF3C4 0%, #E6BE73 48%, #B88628 100%)',
                borderColor: passActive ? '#FFFFFF' : 'rgba(255, 243, 196, 0.85)',
                color: '#07090F',
                boxShadow: '0 6px 16px -6px rgba(230, 190, 115, 0.55), inset 0 1px 0 rgba(255,255,255,0.7)',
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
              <UltraRankEmblem size={24} isDark={true} />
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
            className="w-full max-w-md max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border overflow-hidden flex flex-col"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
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
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Quick Launch</h3>
                  <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)]">{targetExam?.name || 'Officer Command'}</p>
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
                      ? 'linear-gradient(135deg, rgba(230,190,115,0.14) 0%, rgba(11,14,21,0.92) 100%)'
                      : 'linear-gradient(135deg, #0B1221 0%, #17274D 100%)',
                    borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(37,87,245,0.35)',
                    color: '#FAF8F4',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rk-micro uppercase text-[#E6BE73]">
                      In-Progress CBT Session
                    </span>
                    <span className="text-[var(--rk-type-xs)] font-mono-num font-bold text-[#9BA5BA]">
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
                      style={{ backgroundColor: '#E6BE73', color: '#07090F' }}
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

              <div className="grid grid-cols-2 gap-2.5">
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
                      className="p-3.5 rounded-[18px] bg-[var(--rk-surface-2)] border border-[var(--rk-border)] hover:border-[var(--rk-border-strong)] text-left flex items-center gap-2.5 transition-all"
                    >
                      <span className={`w-9 h-9 rounded-[12px] ${act.tone} flex items-center justify-center shrink-0`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{act.title}</p>
                        <p className="text-[var(--rk-type-xs)] font-semibold text-[var(--rk-muted)] truncate">{act.sub}</p>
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
              borderColor: 'rgba(230, 190, 115, 0.42)',
              boxShadow: '0 24px 56px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(230,190,115,0.18)',
              color: '#FAF8F4',
            }}
          >
            {/* Subtle Gold Top Accent Hairline */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{ background: 'linear-gradient(90deg, transparent, #E6BE73, #93C5FD, transparent)' }}
            />

            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0 border overflow-hidden"
                    style={{
                      background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)',
                      borderColor: 'rgba(230,190,115,0.48)',
                      boxShadow: '0 8px 20px -6px rgba(37,87,245,0.55)',
                    }}
                  >
                    <RankVoltLogo size={46} className="rounded-[12px]" alt="RankVolt" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-[#E6BE73]/18 text-[#FAEAAC] border border-[#E6BE73]/40">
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
                <div className="rounded-[16px] p-3 bg-white/[0.08] border border-[#E6BE73]/30 text-xs text-[#E5ECFA] space-y-2 leading-relaxed">
                  {ios ? (
                    <div className="flex items-start gap-2">
                      <Share size={15} className="text-[#FAEAAC] shrink-0 mt-0.5" />
                      <p>
                        In Safari, tap <strong className="text-[#FAEAAC]">Share</strong> at the bottom → tap{' '}
                        <strong className="text-[#FAEAAC]">Add to Home Screen</strong> → tap{' '}
                        <strong className="text-[#FAEAAC]">Add</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <Download size={15} className="text-[#FAEAAC] shrink-0 mt-0.5" />
                      <p>
                        In Chrome, tap the <strong className="text-[#FAEAAC]">⋮ menu</strong> (top-right) → tap{' '}
                        <strong className="text-[#FAEAAC]">Install app</strong> or{' '}
                        <strong className="text-[#FAEAAC]">Add to Home screen</strong>.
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
                      background: 'linear-gradient(135deg, #F8E2A8 0%, #E6BE73 100%)',
                      color: '#07090F',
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
