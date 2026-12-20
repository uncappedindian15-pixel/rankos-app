import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, Search, Sun, Moon, ChevronDown, Zap, Timer, RotateCcw,
  Play, Trophy, X, Sparkles, Shield, Target, Volume2, VolumeX, Download, LogIn
} from 'lucide-react';
import { ULTRA_SPRINGS, UltraRankEmblem, AnimatedNumber, computeRoadmapState } from './motion';
import { isSoundEnabled, toggleSoundEnabled, playTick } from './sound';
import { formatCount } from '../shared/testUtils';

// ================================================================
// DESKTOP FLOATING LEFT OS ICON RAIL (Directly inspired by Image 3!)
// ================================================================
export function UltraLeftOsRail({
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  mistakesCount = 0,
  isDark,
  tUi,
  onSelectTab,
  onLaunchBlitz,
  onOpenFocus,
  onOpenLeaderboard,
  onOpenDrawer
}) {
  const railItems = [
    ...navTabs.map((item) => ({
      id: item.id,
      label: tUi[item.id] || item.label,
      icon: item.icon,
      active: activeTab === item.id && !specialView && (item.id === 'practice' || !selectedExamId),
      badge: item.id === 'revise' && mistakesCount > 0 ? mistakesCount : null,
      onClick: () => onSelectTab(item.id)
    })),
    {
      id: 'blitz',
      label: 'Blitz',
      icon: Zap,
      active: specialView === 'blitz',
      onClick: onLaunchBlitz
    },
    {
      id: 'focus',
      label: 'Focus',
      icon: Timer,
      active: specialView === 'focus',
      onClick: onOpenFocus
    }
  ];

  return (
    <aside
      aria-label="Primary desktop navigation"
      className="hidden lg:flex flex-col items-center justify-between fixed left-4 top-4 bottom-4 z-40 w-[76px] py-3.5 rounded-[28px] rk-os-rail"
    >
      {/* Top Signature Emblem Medallion */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07, rotate: 6 }}
        whileTap={{ scale: 0.92 }}
        transition={ULTRA_SPRINGS.bounce}
        onClick={() => onSelectTab('home')}
        title="RANKOS Command Center"
        className="w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 border"
        style={{
          background: isDark ? 'var(--rk-nav-dark-core)' : 'var(--rk-nav-core-bg, linear-gradient(145deg, #2557F5 0%, #0B1221 100%))',
          borderColor: isDark ? 'rgba(230,190,115,0.65)' : 'var(--rk-nav-core-border, rgba(37,87,245,0.28))',
          boxShadow: isDark ? '0 0 22px -4px rgba(230,190,115,0.5)' : 'var(--rk-nav-core-shadow, 0 10px 24px -6px rgba(37,87,245,0.55))'
        }}
      >
        <UltraRankEmblem size={26} isDark={true} />
      </motion.button>

      {/* Center Tactile Squircles */}
      <nav className="flex flex-col items-center gap-2 w-full px-2">
        {railItems.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              title={item.label}
              className={`relative w-full py-2 rounded-[16px] flex flex-col items-center justify-center gap-1 transition-colors ${
                item.active ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
              }`}
            >
              {item.active && (
                <motion.span
                  transition={ULTRA_SPRINGS.fluid}
                  className="absolute inset-0 rounded-[16px] border"
                  style={{
                    backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : 'var(--rk-nav-active-bg, rgba(37,87,245,0.10))',
                    borderColor: isDark ? 'rgba(230,190,115,0.45)' : 'var(--rk-nav-active-border, rgba(37,87,245,0.32))',
                    boxShadow: isDark ? '0 0 16px -6px rgba(230,190,115,0.55)' : 'var(--rk-elev-1)'
                  }}
                />
              )}
              <span className="relative z-10 flex flex-col items-center">
                <span className="relative">
                  <Icon
                    size={19}
                    strokeWidth={item.active ? 2.3 : 1.8}
                    style={{ color: item.active ? 'var(--rk-terracotta)' : undefined }}
                  />
                  {item.badge && (
                    <span className="w-2 h-2 rounded-full bg-[var(--rk-danger)] ring-2 ring-[var(--rk-surface-1)] absolute -top-0.5 -right-1" />
                  )}
                </span>
                <span className="text-[9px] font-bold tracking-wide mt-1 leading-none">
                  {item.label}
                </span>
              </span>
            </motion.button>
          );
        })}
      </nav>

      {/* Bottom Trophy + Menu Drawer Squircles */}
      <div className="flex flex-col items-center gap-2">
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={onOpenLeaderboard}
          title="Weekly League"
          className={`w-11 h-11 rounded-[14px] flex items-center justify-center border transition-colors ${
            specialView === 'leaderboard' ? 'rk-pill-gold' : 'rk-btn-secondary'
          }`}
        >
          <Trophy size={16} />
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onOpenDrawer}
          title="Full Menu"
          aria-label="Open full navigation drawer"
          className="w-11 h-11 rounded-[14px] flex items-center justify-center border"
          style={{
            backgroundColor: isDark ? 'var(--rk-nav-dark-drawer)' : 'var(--rk-nav-drawer-bg, #0F1E30)',
            borderColor: isDark ? 'rgba(229,186,105,0.28)' : 'var(--rk-nav-drawer-bg, #0F1E30)',
            color: 'var(--rk-cream-fixed)'
          }}
        >
          <Menu size={16} />
        </motion.button>
      </div>
    </aside>
  );
}

// ================================================================
// ULTRA PRO MAX MINIMAL HUD HEADER (Pairs with Left OS Rail on lg+)
// ================================================================
export function UltraTopBar({
  appState,
  targetExam,
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  isAdminMode,
  isOwner,
  isDark,
  uiLang,
  tUi,
  onOpenDrawer,
  onSelectTab,
  onOpenTargetPicker,
  onOpenSearch,
  onToggleUiLang,
  onToggleTheme,
  onToggleAdmin,
  onOpenLeaderboard,
  onOpenAvatarPicker,
  CharacterAvatarComponent,
  isGuest = false,
  onSignIn,
  canInstall = false,
  onInstallApp
}) {
  const { pct } = computeRoadmapState(appState.xp || 0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const handleToggleSound = () => {
    setSoundOn(toggleSoundEnabled());
  };

  return (
    <header
      className="sticky top-0 z-30 border-b transition-colors"
      style={{
        backgroundColor: isDark ? 'rgba(4, 5, 8, 0.86)' : 'rgba(244, 246, 250, 0.88)',
        borderColor: 'var(--rk-border)'
      }}
    >
      {/* Ultra-fine 2px Top Rank Conduit hairline */}
      <div
        aria-hidden="true"
        className="w-full h-[2px] overflow-hidden"
        style={{ backgroundColor: isDark ? 'rgba(230,190,115,0.10)' : 'rgba(11,18,33,0.06)' }}
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.min(1, Math.max(0, (pct) / 100)) }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full origin-left"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, var(--rk-gold-deep), var(--rk-gold-fixed), var(--rk-gold-light))'
              : 'var(--rk-nav-progress, linear-gradient(90deg, #0B1221, #2557F5, #6EA3FF))'
          }}
        />
      </div>

      <div className="w-full max-w-full lg:max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3 overflow-x-hidden">
        {/* Left: Mobile Menu + Circular Brand Mark (hidden on lg+ where Left OS Rail lives) */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={ULTRA_SPRINGS.tap}
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="lg:hidden rk-btn-secondary w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[12px] flex items-center justify-center shrink-0"
          >
            <Menu size={17} />
          </motion.button>

          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2 sm:gap-2.5 text-left min-w-0 shrink-0"
            aria-label="Open RANKOS home"
          >
            <div
              className="lg:hidden w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: isDark ? 'var(--rk-nav-dark-core)' : 'var(--rk-nav-core-bg-solid, #0B1221)',
                borderColor: isDark ? 'rgba(230,190,115,0.45)' : 'rgba(11,18,33,0.2)'
              }}
            >
              <UltraRankEmblem size={21} isDark={true} />
            </div>
            <div className="hidden sm:block leading-none min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-[16px] sm:text-[19px] font-extrabold tracking-tight text-[var(--rk-ink)] truncate">
                  <span className="hidden sm:inline lg:hidden">RANKOS</span>
                  <span className="hidden lg:inline">
                    {appState.user ? `Hello, ${appState.user.firstName || 'Aspirant'}` : 'RANKOS'}
                  </span>
                </span>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-mono-num font-extrabold uppercase tracking-widest rk-pill-gold shrink-0">
                  {isDark ? 'NOVA' : 'PLATINUM'}
                </span>
              </div>
              <span className="hidden sm:block text-[10px] font-medium text-[var(--rk-muted)] mt-0.5 break-words leading-tight">
                {targetExam ? `Active Mission · ${targetExam.name}` : 'Ready for your next sprint'}
              </span>
            </div>
          </button>
        </div>

        {/* Tablet Center Nav (md only; lg+ uses sculpted Left OS Rail!) */}
        {!isAdminMode && (
          <nav aria-label="Tablet navigation" className="hidden md:flex lg:hidden items-center gap-1">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id && !specialView && (item.id === 'practice' || !selectedExamId);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`rk-tab-transition relative px-3.5 h-9 rounded-[12px] text-xs font-bold flex items-center gap-1.5 ${
                    active ? 'text-[var(--rk-ink)] rk-pill-gold' : 'text-[var(--rk-muted)]'
                  }`}
                >
                  <Icon size={14} />
                  <span>{tUi[item.id] || item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right HUD Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {canInstall && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onInstallApp}
              className="hidden sm:inline-flex rk-btn-secondary h-9 px-3 rounded-full text-[11px] font-extrabold items-center gap-1.5 shrink-0 whitespace-nowrap"
              title="Install RANKOS · 2MB"
            >
              <Download size={13} />
              <span>Install · 2MB</span>
            </motion.button>
          )}
          {isGuest && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onSignIn}
              className="rk-btn-primary w-[44px] h-[44px] sm:h-9 sm:w-auto px-0 sm:px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              title="Sign in to save progress"
            >
              <LogIn size={13} />
              <span className="hidden sm:inline">Sign In</span>
            </motion.button>
          )}
          {targetExam && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenTargetPicker}
              className="inline-flex items-center gap-1 h-9 px-2 sm:px-3 rounded-full text-[10px] sm:text-xs font-bold border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] text-[var(--rk-ink)] hover:border-[var(--rk-gold)] transition-colors max-w-[110px] sm:max-w-[168px] shrink-0 whitespace-normal"
              title={`Switch active exam · ${targetExam.name}`}
            >
              <Target size={13} className="text-[var(--rk-terracotta)] shrink-0" />
              <span className="break-words text-left leading-tight">{targetExam.short || targetExam.name}</span>
              <ChevronDown size={13} className="text-[var(--rk-muted)] shrink-0" />
            </motion.button>
          )}

          {/* Live XP Pill */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenLeaderboard}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full rk-pill-gold text-xs font-extrabold shrink-0"
            title="Open Weekly Leaderboard"
          >
            <Trophy size={13} />
            <AnimatedNumber value={appState.xp || 0} suffix=" XP" />
          </motion.button>

          {/* Search */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onOpenSearch}
            aria-label="Search tests and notes"
            className="rk-btn-secondary w-[44px] h-[44px] min-w-[44px] min-h-[44px] sm:w-9 sm:h-9 sm:min-w-0 sm:min-h-0 rounded-full flex items-center justify-center shrink-0"
            title="Search (Ctrl+K)"
          >
            <Search size={15} />
          </motion.button>

          {/* Bilingual EN / हिं */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleUiLang}
            className="hidden sm:flex rk-btn-secondary h-9 w-9 sm:w-[44px] rounded-full p-0 text-[11px] font-extrabold items-center justify-center shrink-0"
            title="Switch Interface Language"
          >
            {uiLang === 'hi' ? 'EN' : 'हिं'}
          </motion.button>

          {/* Tactile Micro-Sound Toggle (Desktop/Tablet header; also accessible in Profile Settings) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleSound}
            aria-label={soundOn ? 'Mute tactile UI sounds' : 'Enable tactile UI sounds'}
            title={soundOn ? 'Tactile Sounds: On' : 'Tactile Sounds: Muted'}
            className="hidden sm:flex rk-btn-secondary w-9 h-9 rounded-full items-center justify-center shrink-0"
          >
            {soundOn ? (
              <Volume2 size={14} className={isDark ? 'text-[var(--rk-gold-fixed)]' : 'text-[var(--rk-cobalt-fixed)]'} />
            ) : (
              <VolumeX size={14} className="opacity-55" />
            )}
          </motion.button>

          {/* Prominent Dual-Theme Pill Switcher: Platinum Sapphire <-> NOVA Obsidian */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={ULTRA_SPRINGS.bounce}
            onClick={() => { playTick(); onToggleTheme(); }}
            aria-label={isDark ? 'Switch to Platinum Light theme' : 'Switch to NOVA Obsidian Dark theme'}
            className="rk-btn-secondary w-[44px] h-[44px] min-w-[44px] min-h-[44px] sm:h-9 sm:min-h-0 p-0 sm:w-auto sm:px-3 rounded-full flex items-center justify-center gap-1.5 text-[11px] font-bold shrink-0"
            title={isDark ? 'Switch to Platinum Light' : 'Switch to NOVA Obsidian Dark'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isDark ? 'sun' : 'moon'}
                initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
                transition={{ duration: 0.18 }}
                className="flex items-center justify-center"
              >
                {isDark ? <Sun size={14} className="text-[var(--rk-gold-fixed)]" /> : <Moon size={14} className="text-[var(--rk-cobalt-fixed)]" />}
              </motion.span>
            </AnimatePresence>
            <span className="hidden sm:inline">{isDark ? 'Light' : 'NOVA Dark'}</span>
          </motion.button>

          {/* Owner Admin Studio */}
          {isOwner && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleAdmin}
              className={`hidden sm:flex h-9 px-3 rounded-full text-[11px] font-bold items-center gap-1.5 shrink-0 ${
                isAdminMode ? 'rk-btn-terracotta' : 'rk-btn-secondary'
              }`}
              title="Owner Admin Studio"
            >
              <Shield size={13} />
              <span className="hidden xl:inline">{isAdminMode ? 'Exit Studio' : 'Studio'}</span>
            </motion.button>
          )}

          {/* Avatar Trigger */}
          {CharacterAvatarComponent && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onOpenAvatarPicker}
              aria-label="Customize Character Avatar"
              className="hidden sm:flex items-center justify-center rounded-full p-0.5"
              style={{
                border: isDark ? '1.5px solid rgba(229,186,105,0.65)' : '1.5px solid rgba(15,30,48,0.22)'
              }}
            >
              <CharacterAvatarComponent
                avatarId={appState.avatarId}
                size={32}
                fallbackInitial={appState.user?.photoInitial || 'A'}
              />
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}

// ================================================================
// ICONIC 5-SLOT FLOATING MOBILE DOCK (Image 1 Eclipse Orb + Image 3 Terracotta Disc)
// ================================================================
export function UltraMobileDock({
  navTabs,
  activeTab,
  selectedExamId,
  specialView,
  mistakesCount = 0,
  isDark,
  tUi,
  quickMenuOpen,
  onToggleQuickMenu,
  onSelectTab
}) {
  const leftTabs = navTabs.slice(0, 2);
  const rightTabs = navTabs.slice(2, 4);

  const renderDockTab = (item) => {
    const Icon = item.icon;
    const active = activeTab === item.id && !specialView && (item.id === 'practice' || !selectedExamId) && !quickMenuOpen;
    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => onSelectTab(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`rk-gpu-tap relative flex flex-col items-center justify-center min-h-[50px] py-1 rounded-[18px] transition-colors ${
          active ? 'text-[var(--rk-terracotta)]' : 'text-[var(--rk-muted)]'
        }`}
      >
        {active && (
          <>
            <motion.span
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-1.5 inset-y-1 rounded-[16px]"
              style={{
                backgroundColor: 'var(--rk-terracotta-soft)',
                boxShadow: isDark
                  ? 'inset 0 1px 0 rgba(255,255,255,0.14)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.9)'
              }}
            />
            <motion.span
              transition={ULTRA_SPRINGS.fluid}
              className="absolute bottom-0.5 w-5 h-[3px] rounded-full"
              style={{
                backgroundColor: 'var(--rk-terracotta)',
                boxShadow: '0 0 10px var(--rk-terracotta)'
              }}
            />
          </>
        )}
        <motion.span
          animate={{ y: active ? -1.5 : 0, scale: active ? 1.05 : 1 }}
          transition={ULTRA_SPRINGS.tap}
          className="relative z-10 flex flex-col items-center"
        >
          <span className="relative">
            <Icon size={20} strokeWidth={active ? 2.35 : 1.85} />
            {item.id === 'revise' && mistakesCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[var(--rk-danger)] ring-2 ring-[var(--rk-surface-1)] absolute -top-0.5 -right-1" />
            )}
          </span>
          <span className="text-[10px] font-bold mt-1 leading-none">
            {tUi[item.id] || item.label}
          </span>
        </motion.span>
      </motion.button>
    );
  };

  return (
    <>
      <div className="rk-dock-scrim lg:hidden fixed bottom-0 inset-x-0 z-30 h-28 pointer-events-none" aria-hidden="true" />
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-3 inset-x-3 z-40 max-w-md mx-auto"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="rk-glass-dock rounded-[32px] px-2 py-1.5 grid grid-cols-5 items-center relative">
          {leftTabs.map(renderDockTab)}

        {/* CENTER ELEVATED EMBLEM ORB */}
        <div className="flex items-center justify-center -mt-6">
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.97 }}
            animate={{ rotate: quickMenuOpen ? 180 : 0 }}
            transition={ULTRA_SPRINGS.bounce}
            onClick={onToggleQuickMenu}
            aria-label="Open Quick Launch Actions"
            aria-expanded={quickMenuOpen}
            className="rk-dock-center-orb w-14 h-14 rounded-full flex items-center justify-center relative"
          >
            {quickMenuOpen ? (
              <X size={22} strokeWidth={2.5} />
            ) : (
              <UltraRankEmblem size={28} isDark={true} />
            )}
          </motion.button>
        </div>

          {rightTabs.map(renderDockTab)}
        </div>
      </nav>
    </>
  );
}

// ================================================================
// QUICK LAUNCH COMMAND SHEET
// ================================================================
export function UltraQuickLaunchSheet({
  open,
  onClose,
  isDark,
  unfinishedTest,
  mistakesCount,
  onResumeUnfinished,
  onLaunchBlitz,
  onOpenFocus,
  onGoRevise,
  onOpenLeaderboard,
  onOpenTargetPicker
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end justify-center p-0 sm:p-4 sm:items-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 90, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 75 || info.velocity.y > 380) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            className="rk-glass-modal w-full max-w-md rounded-t-[28px] sm:rounded-[26px] p-5 space-y-4"
            style={{ paddingBottom: 'max(22px, calc(16px + env(safe-area-inset-bottom)))' }}
          >
            {/* Mobile Native Sheet Grab Handle */}
            <div className="sm:hidden flex justify-center -mt-1.5 pb-0.5 cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--rk-gold)]" />
                <h3 className="font-display text-base font-bold text-[var(--rk-ink)]">
                  RANKOS Quick Study Tools
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick launch"
                className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            {unfinishedTest && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => { onClose(); onResumeUnfinished(); }}
                className="w-full p-3.5 rounded-[16px] flex items-center justify-between gap-3 text-left"
                style={{
                  backgroundColor: isDark ? 'rgba(229,186,105,0.16)' : 'var(--rk-nav-drawer-bg, #0F1E30)',
                  border: isDark ? '1px solid rgba(229,186,105,0.45)' : '1px solid var(--rk-nav-drawer-bg, #0F1E30)',
                  color: 'var(--rk-cream-fixed)'
                }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--rk-gold-strong)]">
                    Unfinished Paper Saved
                  </p>
                  <p className="text-sm font-bold truncate mt-0.5">
                    Resume {unfinishedTest.testTitle || 'Active Mock'}
                  </p>
                </div>
                <span className="w-9 h-9 rounded-full bg-[var(--rk-gold-strong)] text-[var(--rk-night-fixed)] flex items-center justify-center shrink-0">
                  <Play size={16} fill="currentColor" />
                </span>
              </motion.button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: '60s Speed Blitz', sub: 'Combo XP arcade', icon: Zap, onClick: onLaunchBlitz },
                { label: 'Focus Mode', sub: '25m deep sprint', icon: Timer, onClick: onOpenFocus },
                { label: 'Mistake Drill', sub: `${formatCount(mistakesCount, 'saved question')}`, icon: RotateCcw, onClick: onGoRevise },
                { label: 'Leaderboard', sub: 'Weekly league', icon: Trophy, onClick: onOpenLeaderboard }
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <motion.button
                    key={action.label}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={() => { onClose(); action.onClick(); }}
                    className="rk-crystal-block p-3.5 text-left flex flex-col gap-2.5"
                  >
                    <span className="rk-hardware-squircle w-9 h-9 flex items-center justify-center">
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[var(--rk-ink)]">{action.label}</p>
                      <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">{action.sub}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => { onClose(); onOpenTargetPicker(); }}
              className="w-full rk-btn-secondary min-h-[44px] text-xs font-bold flex items-center justify-center gap-2"
            >
              <Target size={14} className="text-[var(--rk-terracotta)]" />
              <span>Switch Target Exam</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
