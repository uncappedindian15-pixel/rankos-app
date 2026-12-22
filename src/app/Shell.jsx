import { useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  Home, BookOpen, RefreshCw, BarChart3, Menu, Search, Sun, Moon,
  Download, ChevronDown, X, ShieldCheck, Check, WifiOff, ExternalLink,
  Volume2, VolumeX, Zap, Clock, Trophy, Layers, Flame, Sparkles, Play
} from 'lucide-react';
import { EXAMS } from '../core/exams.js';
import { CHARACTER_AVATARS, CharacterAvatar } from '../design-system/avatarBadges.jsx';
import { ULTRA_SPRINGS, UltraRankEmblem } from '../ultra/motion.jsx';
import {
  UltraAvatarShowcaseModal,
  UltraTargetExamModal,
  UltraConfirmModal,
} from '../ultra/CollectorOverlays.jsx';
import { isSoundMuted, toggleSoundMuted, playTick, playChime, playSoftTap } from '../shared/sound.js';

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
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss browser notice" className="shrink-0 opacity-75 hover:opacity-100">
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
// 1. VISIONOS LIQUID GLASS FLOATING LEFT OS RAIL (Desktop lg+)
// =========================================================================
export function LeftRail({
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  mistakesCount = 0,
  isDark = false,
  tUi,
  onSelectTab,
  onOpenDrawer,
  onOpenTool,
}) {
  const tabs = resolveNavTabs(navTabs, tUi);
  const quickTools = [
    { id: 'blitz', label: '60s Speed Blitz', icon: Zap },
    { id: 'focus', label: 'Focus Chamber', icon: Clock },
    { id: 'leaderboard', label: 'Weekly Rankers', icon: Trophy },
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
        className="w-11 h-11 rounded-[16px] flex items-center justify-center mb-1 border"
        style={{
          background: isDark
            ? 'linear-gradient(145deg, #171D2B 0%, #090C14 100%)'
            : 'linear-gradient(145deg, #142240 0%, #0B1221 100%)',
          borderColor: isDark ? 'rgba(230,190,115,0.42)' : 'rgba(37,87,245,0.34)',
          boxShadow: 'var(--rk-elev-1)',
        }}
        title="RankVolt Command Center"
      >
        <UltraRankEmblem size={24} isDark={true} />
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
            <span className="relative z-10 text-[9px] font-bold tracking-tight">{t.label}</span>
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
                className={`w-10 h-10 rounded-[14px] flex items-center justify-center border transition-colors ${
                  active
                    ? 'rk-pill-gold border-[var(--rk-gold-border)]'
                    : 'border-transparent text-[var(--rk-muted)] hover:text-[var(--rk-ink)] hover:bg-[var(--rk-surface-2)]'
                }`}
              >
                <Icon size={16} />
              </m.button>
            );
          })}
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
  onOpenDrawer,
  onOpenTargetPicker,
  onOpenSearch,
  onOpenLeaderboard,
  onToggleUiLang,
  onToggleTheme,
  onToggleAdmin,
  onOpenProfile,
  onOpenAvatarPicker,
  canInstall = false,
  onInstallApp,
}) {
  const [muted, setMuted] = useState(() => isSoundMuted());
  const xp = Number(appState?.xp) || 0;
  const user = appState?.user || {};
  const rawAvatarId = appState?.avatarId;
  const avatarId = rawAvatarId && rawAvatarId !== 'monogram' ? rawAvatarId : 'sky_fox';
  const displayName = user.displayName || user.name || user.firstName || 'Aspirant';
  const isProfileOpen = activeTab === 'insights';

  const handleAvatarClick = () => {
    playTick();
    if (onOpenProfile) onOpenProfile();
    else onOpenAvatarPicker?.();
  };

  const handleToggleSound = () => {
    const next = toggleSoundMuted();
    setMuted(next);
    if (!next) playChime();
  };

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur-2xl border-b transition-colors"
      style={{
        backgroundColor: isDark ? 'rgba(6, 8, 14, 0.86)' : 'rgba(244, 246, 250, 0.86)',
        borderColor: isDark ? 'rgba(230, 190, 115, 0.14)' : 'rgba(11, 18, 33, 0.08)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-[60px] flex items-center justify-between gap-2">
        {/* Left cluster: Drawer + Brand + Target Exam Switcher */}
        <div className="flex items-center gap-2 min-w-0">
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onOpenDrawer?.(); }}
            aria-label="Open navigation menu"
            className="w-10 h-10 rounded-[14px] rk-btn-secondary flex items-center justify-center shrink-0"
          >
            <Menu size={18} />
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => { playTick(); onOpenTargetPicker?.(); }}
            aria-label="Active exam. Tap to change."
            className="min-h-[40px] pl-1.5 pr-3 py-1 rounded-full border flex items-center gap-2 min-w-0 transition-all"
            style={{
              backgroundColor: isDark ? 'rgba(17, 21, 31, 0.92)' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.12)',
              boxShadow: 'var(--rk-elev-1)',
            }}
          >
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #1E2538 0%, #0B0E17 100%)'
                  : 'linear-gradient(135deg, #142240 0%, #0B1221 100%)',
                border: `1px solid ${isDark ? 'rgba(230,190,115,0.45)' : 'rgba(37,87,245,0.35)'}`,
              }}
            >
              <UltraRankEmblem size={16} isDark={true} />
            </span>
            <span className="hidden sm:inline font-display font-extrabold text-[11px] tracking-[0.12em] text-[var(--rk-muted)]">
              RANKVOLT
            </span>
            <span className="hidden sm:inline w-px h-3.5 bg-[var(--rk-border-strong)]" />
            <span className="text-xs sm:text-[13px] font-extrabold text-[var(--rk-ink)] truncate max-w-[118px] sm:max-w-[200px]">
              {targetExam?.name || 'Select exam'}
            </span>
            <ChevronDown size={13} className="text-[var(--rk-muted)] shrink-0" />
          </m.button>
        </div>

        {/* Right cluster: Live XP Gold Pill + Search + Sound + Lang + Theme + Owner Studio + 3D Avatar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenLeaderboard && (
            <m.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); onOpenLeaderboard(); }}
              title="Open Weekly Rankers Leaderboard"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full rk-pill-gold text-xs font-mono-num font-extrabold"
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
              className="h-9 px-2.5 sm:px-3 rounded-full rk-btn-secondary flex items-center gap-1.5 text-xs font-bold"
            >
              <Search size={14} />
              <span className="hidden lg:inline text-[11px] text-[var(--rk-muted)]">⌘K</span>
            </m.button>
          )}

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleSound}
            aria-label={muted ? 'Unmute tactile sound' : 'Mute tactile sound'}
            title={muted ? 'Sound muted' : 'Tactile sound on'}
            className="hidden sm:flex w-9 h-9 rounded-full rk-btn-secondary items-center justify-center"
          >
            {muted ? <VolumeX size={14} className="text-[var(--rk-muted)]" /> : <Volume2 size={14} className="text-[var(--rk-accent)]" />}
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => { playTick(); onToggleUiLang?.(); }}
            aria-label={uiLang === 'hi' ? 'Study content in Hindi — switch to English' : 'Study content in English — switch to Hindi'}
            title="Study content language (Chapters, Questions, Solutions, Notes & Flashcards)"
            className={`h-9 px-2.5 rounded-full text-[11px] font-extrabold tracking-wide inline-flex items-center gap-1 border transition-all ${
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
            className="w-9 h-9 rounded-full rk-btn-secondary flex items-center justify-center"
          >
            {isDark ? <Sun size={15} className="text-[#E6BE73]" /> : <Moon size={15} className="text-[#2557F5]" />}
          </m.button>

          {canInstall && onInstallApp && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onInstallApp(); }}
              title="Install RankVolt App"
              aria-label="Install RankVolt App"
              className="hidden sm:flex w-9 h-9 rounded-full rk-btn-secondary items-center justify-center"
            >
              <Download size={14} />
            </m.button>
          )}

          {isOwner && onToggleAdmin && (
            <m.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => { playTick(); onToggleAdmin(); }}
              title="Owner Admin Studio"
              aria-label="Owner Admin Studio"
              className={`w-9 h-9 rounded-full flex items-center justify-center border ${
                isAdminMode ? 'rk-btn-primary' : 'rk-pill-gold'
              }`}
            >
              <ShieldCheck size={15} />
            </m.button>
          )}

          <m.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.93 }}
            onClick={handleAvatarClick}
            aria-label="Open full profile"
            title={`${displayName} · Open Profile & Stats`}
            className="rounded-full p-0.5 transition-all shrink-0"
            style={{
              border: `2px solid ${
                isProfileOpen
                  ? '#E6BE73'
                  : isDark
                  ? 'rgba(230,190,115,0.52)'
                  : 'rgba(37,87,245,0.42)'
              }`,
              boxShadow: isProfileOpen ? '0 0 0 3px rgba(230,190,115,0.28)' : 'none',
            }}
          >
            <CharacterAvatar
              avatarId={avatarId}
              name={displayName}
              size={36}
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
  tUi,
  quickMenuOpen = false,
  onToggleQuickMenu,
  onSelectTab,
}) {
  const tabs = resolveNavTabs(navTabs, tUi);
  const leftTabs = tabs.slice(0, 2);
  const rightTabs = tabs.slice(2, 4);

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
        className="relative flex-1 min-h-[50px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-colors"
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
              backgroundColor: isDark ? '#E6BE73' : '#2557F5',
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
        <span className="text-[10px] font-extrabold tracking-tight leading-none">{t.label}</span>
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

        {/* Center Elevated Emblem Quick-Launch Orb */}
        <div className="relative px-1 -mt-5">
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

  const quickActions = [
    {
      id: 'blocks',
      title: 'Chapter Blocks',
      sub: `${targetExam?.name || 'Active Exam'} · 20Q sets`,
      icon: BookOpen,
      tone: 'rk-pill-accent',
      run: () => (onOpenExam ? onOpenExam(targetExam?.id || 'aai-je-atc', 'mock', 'chapter') : onOpenTargetPicker?.()),
    },
    {
      id: 'blitz',
      title: '60s Speed Blitz',
      sub: 'Combo XP rapid-fire',
      icon: Zap,
      tone: 'rk-pill-gold',
      run: () => onOpenTool?.('blitz'),
    },
    {
      id: 'focus',
      title: 'Focus Chamber',
      sub: '25m / 50m Pomodoro',
      icon: Clock,
      tone: 'pill-mint',
      run: () => onOpenTool?.('focus'),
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
      run: () => (onOpenExam ? onOpenExam(targetExam?.id || 'aai-je-atc', 'pyq') : onOpenTargetPicker?.()),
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
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 85 || info.velocity.y > 400) onClose?.();
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] border overflow-hidden"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            }}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>

            <div className="px-5 py-3.5 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[10px] rk-pill-gold flex items-center justify-center">
                  <Sparkles size={15} />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Quick Launch</h3>
                  <p className="text-[11px] text-[var(--rk-muted)]">{targetExam?.name || 'Officer Command'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick launch"
                className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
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
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#E6BE73]">
                      In-Progress CBT Session
                    </span>
                    <span className="text-[11px] font-mono-num font-bold text-[#9BA5BA]">
                      Q{(activeRun.currentIndex || 0) + 1}
                    </span>
                  </div>
                  <p className="font-display text-sm font-extrabold truncate">{activeRun.testTitle || 'Active Test'}</p>
                  <div className="flex items-center gap-2">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => { playChime(); onClose?.(); resumeFn?.(); }}
                      className="flex-1 min-h-[42px] rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5"
                      style={{ backgroundColor: '#E6BE73', color: '#07090F' }}
                    >
                      <Play size={13} />
                      <span>Resume Test</span>
                    </m.button>
                    {onDiscard && (
                      <button
                        type="button"
                        onClick={() => { playSoftTap(); onDiscard(); }}
                        className="min-h-[42px] px-3.5 rounded-full text-xs font-bold border border-white/20 text-white/80 hover:text-white"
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
                        <p className="text-[10px] font-semibold text-[var(--rk-muted)] truncate">{act.sub}</p>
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
// 8. INSTALL PWA APP SHEET (Native Swipe-Down Mobile Bottom Sheet)
// =========================================================================
export function InstallSheet({ open, isIOS, isIos, hasPrompt, isDark = false, onInstall, onClose, onDismiss }) {
  const closeFn = onDismiss || onClose;
  const ios = Boolean(isIOS || isIos);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label="Install RankVolt App"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={closeFn}
        >
          <m.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 90 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 85 || info.velocity.y > 400) closeFn?.();
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-t-[28px] sm:rounded-[26px] border p-5 space-y-4"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.30)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
            }}
          >
            <div className="sm:hidden flex justify-center -mt-2 pb-1">
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-[12px] rk-pill-gold flex items-center justify-center">
                  <Download size={16} />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Install RankVolt</h3>
                  <p className="text-[11px] text-[var(--rk-muted)]">Full-screen CBT · Offline cache</p>
                </div>
              </div>
              <button type="button" onClick={closeFn} aria-label="Close install dialog" className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center">
                <X size={14} />
              </button>
            </div>
            {hasPrompt ? (
              <m.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => { playChime(); onInstall?.(); }}
                className="w-full rk-btn-primary min-h-[48px] text-sm flex items-center justify-center gap-2"
              >
                <Check size={16} />
                <span>Install to Home Screen</span>
              </m.button>
            ) : (
              <div className="rk-surface-sunken p-3.5 text-xs text-[var(--rk-ink-2)] leading-relaxed space-y-1.5">
                {ios ? (
                  <p>In Safari, tap <strong>Share</strong> → <strong>Add to Home Screen</strong> for the full-screen native experience.</p>
                ) : (
                  <p>In Chrome on Android, tap the <strong>⋮ Menu</strong> → <strong>Add to Home screen / Install app</strong>.</p>
                )}
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
