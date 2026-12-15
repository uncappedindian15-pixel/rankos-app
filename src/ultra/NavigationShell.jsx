import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, Search, Sun, Moon, ChevronDown, Zap, Timer, RotateCcw,
  Play, Trophy, X, Sparkles, Shield, Target
} from 'lucide-react';
import { ULTRA_SPRINGS, UltraRankEmblem, AnimatedNumber, computeRoadmapState } from './motion';

// ================================================================
// ULTRA PRO MAX DESKTOP / TABLET TOP BAR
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
  CharacterAvatarComponent
}) {
  const { pct } = computeRoadmapState(appState.xp || 0);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-xl transition-colors"
      style={{
        backgroundColor: isDark ? 'rgba(6, 7, 11, 0.88)' : 'rgba(243, 239, 232, 0.90)',
        borderColor: 'var(--rk-border)'
      }}
    >
      {/* Ultra-fine 2px Top Rank Conduit hairline */}
      <div
        aria-hidden="true"
        className="w-full h-[2px] overflow-hidden"
        style={{ backgroundColor: isDark ? 'rgba(229,186,105,0.10)' : 'rgba(14,27,43,0.06)' }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(5, pct)}%` }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="h-full"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, #B6822A, #E5BA69, #FFF1C2)'
              : 'linear-gradient(90deg, #0F1E30, #C86A34, #E5BA69)'
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Menu + Brand + Target Exam Switcher */}
        <div className="flex items-center gap-2.5 min-w-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={ULTRA_SPRINGS.tap}
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="rk-btn-secondary w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
          >
            <Menu size={17} />
          </motion.button>

          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2 text-left shrink-0 group"
          >
            <motion.div
              whileHover={{ rotate: 6, scale: 1.05 }}
              transition={ULTRA_SPRINGS.bounce}
              className="w-9 h-9 rounded-[12px] flex items-center justify-center border"
              style={{
                backgroundColor: isDark ? '#0D1017' : '#0F1E30',
                borderColor: isDark ? 'rgba(229,186,105,0.45)' : 'rgba(15,30,48,0.2)'
              }}
            >
              <UltraRankEmblem size={22} isDark={true} />
            </motion.div>
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[17px] font-bold tracking-tight text-[var(--rk-ink)]">
                  RANKOS
                </span>
                <span className="hidden lg:inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-mono-num font-bold uppercase tracking-widest rk-pill-gold">
                  PRO
                </span>
              </div>
              <span className="hidden sm:block text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mt-0.5">
                {isDark ? 'NOVA ECLIPSE' : 'ALABASTER'}
              </span>
            </div>
          </button>

          {targetExam && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenTargetPicker}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-[12px] text-xs font-bold border border-[var(--rk-border-strong)] bg-[var(--rk-surface-1)] text-[var(--rk-ink)] hover:border-[var(--rk-gold)] transition-colors max-w-[165px]"
              title="Change Target Exam"
            >
              <Target size={13} className="text-[var(--rk-terracotta)] shrink-0" />
              <span className="truncate">{targetExam.short || targetExam.name}</span>
              <ChevronDown size={13} className="text-[var(--rk-muted)] shrink-0" />
            </motion.button>
          )}
        </div>

        {/* Center: Primary Navigation Tabs (md+) with Framer Motion layoutId */}
        {!isAdminMode && (
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id && !selectedExamId && !specialView;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={ULTRA_SPRINGS.tap}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-4 h-10 rounded-[12px] text-[13px] font-bold flex items-center gap-2 transition-colors ${
                    active ? 'text-[var(--rk-ink)]' : 'text-[var(--rk-muted)] hover:text-[var(--rk-ink)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ultraDesktopTabPill"
                      transition={ULTRA_SPRINGS.fluid}
                      className="absolute inset-0 rounded-[12px]"
                      style={{
                        backgroundColor: isDark ? 'rgba(229,186,105,0.14)' : 'rgba(15,30,48,0.08)',
                        border: isDark ? '1px solid rgba(229,186,105,0.34)' : '1px solid rgba(15,30,48,0.16)'
                      }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon size={15} strokeWidth={active ? 2.3 : 1.9} style={{ color: active ? 'var(--rk-terracotta)' : undefined }} />
                    <span>{tUi[item.id] || item.label}</span>
                    {item.id === 'revise' && appState.mistakes.length > 0 && (
                      <span className="w-2 h-2 rounded-full bg-[var(--rk-danger)]" />
                    )}
                  </span>
                </motion.button>
              );
            })}
          </nav>
        )}

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Live XP Pill */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenLeaderboard}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-[12px] rk-pill-gold text-xs font-extrabold"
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
            className="rk-btn-secondary w-9 h-9 rounded-[12px] flex items-center justify-center"
            title="Search (Ctrl+K)"
          >
            <Search size={15} />
          </motion.button>

          {/* Bilingual EN / हिं */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleUiLang}
            className="rk-btn-secondary h-9 w-[46px] rounded-[12px] text-[11px] font-extrabold flex items-center justify-center"
            title="Switch Interface Language"
          >
            {uiLang === 'hi' ? 'EN' : 'हिं'}
          </motion.button>

          {/* Theme Switcher: NOVA Eclipse <-> Alabaster Architect */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.90, rotate: 18 }}
            transition={ULTRA_SPRINGS.bounce}
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to Alabaster Light theme' : 'Switch to NOVA Eclipse Dark theme'}
            className="rk-btn-secondary w-9 h-9 rounded-[12px] flex items-center justify-center"
            title={isDark ? 'Switch to Alabaster Light' : 'Switch to NOVA Dark'}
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
                {isDark ? <Sun size={16} className="text-[#E5BA69]" /> : <Moon size={16} className="text-[#0F1E30]" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          {/* Owner Admin Studio Toggle */}
          {isOwner && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleAdmin}
              className={`h-9 px-2.5 rounded-[12px] text-[11px] font-bold flex items-center gap-1.5 ${
                isAdminMode ? 'rk-btn-terracotta' : 'rk-btn-secondary'
              }`}
              title="Owner Admin Studio"
            >
              <Shield size={13} />
              <span className="hidden xl:inline">{isAdminMode ? 'Exit Studio' : 'Studio'}</span>
            </motion.button>
          )}

          {/* Avatar Quick Trigger */}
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
  const leftTabs = navTabs.slice(0, 2);   // Home, Exams
  const rightTabs = navTabs.slice(2, 4);  // Revise, Insights

  const renderDockTab = (item) => {
    const Icon = item.icon;
    const active = activeTab === item.id && !selectedExamId && !specialView && !quickMenuOpen;
    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={ULTRA_SPRINGS.tap}
        onClick={() => onSelectTab(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center min-h-[50px] py-1 rounded-[18px] transition-colors ${
          active ? 'text-[var(--rk-terracotta)]' : 'text-[var(--rk-muted)]'
        }`}
      >
        {active && (
          <motion.span
            layoutId="ultraMobileDockGlow"
            transition={ULTRA_SPRINGS.fluid}
            className="absolute inset-x-1.5 inset-y-1 rounded-[16px]"
            style={{
              backgroundColor: isDark ? 'rgba(229,186,105,0.12)' : 'rgba(200,106,52,0.11)'
            }}
          />
        )}
        <span className="relative z-10 flex flex-col items-center">
          <span className="relative">
            <Icon size={20} strokeWidth={active ? 2.3 : 1.85} />
            {item.id === 'revise' && mistakesCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[var(--rk-danger)] ring-2 ring-[var(--rk-surface-1)] absolute -top-0.5 -right-1" />
            )}
          </span>
          <span className="text-[10px] font-bold mt-1 leading-none">
            {tUi[item.id] || item.label}
          </span>
        </span>
      </motion.button>
    );
  };

  return (
    <nav
      aria-label="Bottom navigation"
      className="md:hidden fixed bottom-3 inset-x-3 z-40 max-w-md mx-auto"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="rk-glass-dock rounded-[32px] px-2 py-1.5 grid grid-cols-5 items-center relative">
        {leftTabs.map(renderDockTab)}

        {/* SIGNATURE CENTER ELEVATED EMBLEM ORB (Image 1 & Image 3!) */}
        <div className="flex items-center justify-center -mt-6">
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.90 }}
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
  );
}

// ================================================================
// QUICK LAUNCH COMMAND SHEET (Triggered by Center Dock Orb)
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end justify-center p-3 pb-24 md:items-center md:pb-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.96 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(e) => e.stopPropagation()}
            className="rk-glass-modal w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--rk-gold)]" />
                <h3 className="font-display text-base font-bold text-[var(--rk-ink)]">
                  Quick Launch Command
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
                  backgroundColor: isDark ? 'rgba(229,186,105,0.16)' : '#0F1E30',
                  border: isDark ? '1px solid rgba(229,186,105,0.45)' : '1px solid #0F1E30',
                  color: '#FAF6EE'
                }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#E5BA69]">
                    Unfinished Paper Saved
                  </p>
                  <p className="text-sm font-bold truncate mt-0.5">
                    Resume {unfinishedTest.testTitle || 'Active Mock'}
                  </p>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#E5BA69] text-[#090A0D] flex items-center justify-center shrink-0">
                  <Play size={16} fill="currentColor" />
                </span>
              </motion.button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: '60s Speed Blitz', sub: 'Combo XP arcade', icon: Zap, onClick: onLaunchBlitz },
                { label: 'Focus Mode', sub: '25m deep sprint', icon: Timer, onClick: onOpenFocus },
                { label: 'Mistake Vault', sub: `${mistakesCount} saved Qs`, icon: RotateCcw, onClick: onGoRevise },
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
                    className="rk-acrylic-block p-3.5 text-left flex flex-col gap-2.5"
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
