import React, { useMemo, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  Edit3, Trophy, Target, Sun, Moon, Globe, Zap, Bell, Download, LogIn,
  ChevronRight, Shield, LogOut, Trash2, RotateCcw, AlertTriangle,
  Sparkles, ArrowRight, FileText, BarChart3, Crown, MessageCircle, Check, X
} from 'lucide-react';
import {
  BENTO_CONTAINER, BENTO_ITEM, AnimatedNumber,
  EclipseHalo, MissionRoadmap, SculptedEmptyState
} from './motion';
import { TiltSpotlightCard } from './WarPrimitives';
import { isSoundEnabled, toggleSoundEnabled, playTick } from './sound';
import { StudyConsistencyHeatmap } from './StudyHeatmap';
import { ProgressHub } from '../app/lazyScreens.jsx';
import { computeUserLevelStats, formatCount } from '../shared/testUtils';

// ================================================================
// ULTRA PRO MAX PROFILE & INSIGHTS (Image 1 Top-Left "MY PROFILE"!)
// ================================================================
export function UltraProfileScreen({
  appState,
  isOwner,
  targetExam,
  isDark,
  uiLang,
  onToggleTheme,
  onToggleUiLang,
  onToggleLiteMode,
  isInstalledPwa,
  onInstallApp,
  isGuest = false,
  onSignIn,
  isInAppBrowser = false,
  pushStatus,
  pushBusy,
  onTogglePush,
  onOpenTargetPicker,
  onOpenAvatarPicker,
  onOpenLeaderboard,
  onOpenPassModal,
  onOpenLegal,
  onLaunchWeakDrill,
  onExportMyData,
  onDeleteAccount,
  onSignOut,
  onResetProgress,
  onSaveWhatsapp,
  helpers,
  CharacterAvatarComponent
}) {
  const { CHARACTER_AVATARS } = helpers;
  const { user, attempts = [], tests = [] } = appState;
  const [showDangerZone, setShowDangerZone] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [whatsappEdit, setWhatsappEdit] = useState(false);
  const [whatsappDraft, setWhatsappDraft] = useState('');
  const [whatsappSaving, setWhatsappSaving] = useState(false);

  const currentAvatar = CHARACTER_AVATARS.find((a) => a.id === (appState.avatarId || 'sky_fox')) || CHARACTER_AVATARS[0];
  const totalXp = appState.xp || 0;
  const levelStats = useMemo(
    () => computeUserLevelStats(totalXp, attempts, appState.streakDays || 0),
    [totalXp, attempts, appState.streakDays]
  );
  const levelNum = levelStats.level;
  const levelFloorXp = levelStats.levelFloorXp;
  const levelNextXp = levelStats.levelNextXp;
  const levelProgressPct = levelStats.levelProgressPct;
  const xpToNextLevel = levelStats.xpToNextLevel;

  const subjectBars = useMemo(() => {
    const map = {};
    attempts.forEach((a) => {
      const matchedTest = tests.find((t) => t.id === a.testId);
      const sub = matchedTest?.subject || a.subject || 'General';
      const correct = Number(a.correct);
      const wrong = Number(a.wrong);
      const safeCorrect = Number.isFinite(correct) && correct >= 0 ? correct : 0;
      const safeWrong = Number.isFinite(wrong) && wrong >= 0 ? wrong : 0;
      if (!map[sub]) map[sub] = { correct: 0, attempted: 0 };
      map[sub].correct += safeCorrect;
      map[sub].attempted += safeCorrect + safeWrong;
    });
    return Object.entries(map)
      .map(([name, val]) => ({
        name,
        accuracy: val.attempted > 0 ? Math.round((val.correct / val.attempted) * 100) : 0,
        attempted: Number.isFinite(val.attempted) ? val.attempted : 0
      }))
      .sort((a, b) => a.accuracy - b.accuracy);
  }, [attempts, tests]);

  const settingsRows = [
    ...(isGuest
      ? [{
          icon: LogIn,
          label: 'Save Progress & Sign In',
          value: 'Google · optional',
          onClick: onSignIn
        }]
      : []),
    {
      icon: Crown,
      label: 'Unlock RankVolt Pass',
      value: '₹199 · ₹449',
      onClick: onOpenPassModal
    },
    {
      icon: Target,
      label: 'Target Exam Pass',
      value: targetExam?.name || 'Select Exam',
      onClick: onOpenTargetPicker
    },
    ...(isGuest
      ? []
      : [{
          icon: MessageCircle,
          label: 'WhatsApp Number',
          value: appState.whatsappNumber || 'Add (optional)',
          onClick: () => {
            setWhatsappDraft(appState.whatsappNumber || '');
            setWhatsappEdit(true);
          }
        }]),
    {
      icon: isDark ? Sun : Moon,
      label: 'Appearance Theme',
      value: isDark ? 'Soft Charcoal' : 'Soft Ivory',
      onClick: onToggleTheme
    },
    {
      icon: Globe,
      label: 'Interface Language',
      value: uiLang === 'hi' ? 'हिंदी (Hindi)' : 'English',
      onClick: onToggleUiLang
    },
    {
      icon: Zap,
      label: 'Android Lite Mode',
      value: appState.liteMode ? 'Active' : 'Full Motion',
      onClick: onToggleLiteMode
    },
    {
      icon: Sparkles,
      label: 'Tactile UI Sounds',
      value: soundOn ? 'Enabled' : 'Muted',
      onClick: () => setSoundOn(toggleSoundEnabled())
    },
    {
      icon: Trophy,
      label: 'Weekly Aspirant League',
      value: 'View Standings',
      onClick: onOpenLeaderboard
    },
    {
      icon: Bell,
      label: 'Study Reminders',
      value: pushBusy ? 'Updating...' : pushStatus === 'enabled' ? 'Enabled' : 'Off',
      onClick: onTogglePush
    },
    ...(!isInstalledPwa && !isInAppBrowser
      ? [{
          icon: Download,
          label: 'Install RankVolt PWA',
          value: 'Install · 2MB',
          onClick: onInstallApp
        }]
      : []),
    {
      icon: FileText,
      label: 'Export Personal Data (DPDP)',
      value: '.JSON',
      onClick: onExportMyData
    },
    {
      icon: Shield,
      label: 'Privacy & Terms',
      value: 'DPDP Act',
      onClick: () => onOpenLegal?.('privacy')
    }
  ];

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="max-w-4xl mx-auto space-y-6 pb-8"
    >
      {/* ================================================================
          ROW 1: 3D HOLOGRAPHIC COLLECTOR FOIL SLAB (Profile Identity Card)
         ================================================================ */}
      <m.section variants={BENTO_ITEM}>
        <TiltSpotlightCard
          maxTilt={4}
          spotlightColor="rgba(230, 190, 115, 0.20)"
          className="rk-foil-slab p-6 sm:p-8 text-center"
          style={{
            backgroundColor: isDark ? '#07080D' : '#0D1729',
            color: '#FAF6EE'
          }}
        >
          <img
            src="/art/nova-avatar-halo.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-25 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 22%, rgba(230,190,115,0.18) 0%, rgba(6,7,11,0.94) 68%)'
            }}
          />

          {/* Top Embossed Collector Slab Header (Serial + Equipped Seal) */}
          <div className="relative z-10 flex items-center justify-between gap-2 text-[9px] font-mono-num uppercase tracking-[0.22em] text-white/60 mb-4">
            <span>RankVolt COLLECTOR FOIL</span>
            <span>
              #RK-2026-{String(Math.min(9999, Math.max(1001, ((totalXp * 17 + (user?.email?.length || 7) * 131) % 8998) + 1001)))}
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center">
            {/* Character Avatar framed inside Rotating Golden Eclipse Halo! */}
            <m.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { playTick(); onOpenAvatarPicker(); }}
              className="relative group"
              title="Change Character Avatar"
            >
              <EclipseHalo size={120} isDark={true}>
                {CharacterAvatarComponent && (
                  <CharacterAvatarComponent
                    avatarId={appState.avatarId}
                    size={102}
                    fallbackInitial={user?.photoInitial || 'A'}
                  />
                )}
              </EclipseHalo>
              <span className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#E6BE73] text-[#090A0D] border-2 border-[#07080D] flex items-center justify-center shadow-lg">
                <Edit3 size={13} />
              </span>
            </m.button>

            {/* Display Name + Motto + Level Plaque */}
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.04em] uppercase text-[#FAF6EE] mt-4">
              {user?.displayName || user?.name || user?.firstName || 'Aspirant'}
            </h1>
            <p className="rk-kicker text-[#E6BE73] mt-1.5">
              Focus · Discipline · {currentAvatar?.name || 'Rank'}
            </p>

            <div className="mt-3.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E6BE73]/55 bg-[#E6BE73]/12 text-[#FAEAAC] text-xs font-mono-num font-extrabold tracking-widest uppercase">
              <span>Level {levelNum}</span>
              <span className="opacity-45">·</span>
              <span>{levelStats.levelName}</span>
            </div>

            {/* Live XP-to-Next-Level Progress Beam */}
            <div className="w-full max-w-xs mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-[#B8B0A2]">
                <span>{levelStats.next ? `${Math.max(0, totalXp - levelFloorXp)} / ${levelNextXp - levelFloorXp} XP` : 'MAX TIER'}</span>
                <span className="text-[#E6BE73]">{levelStats.next ? `${xpToNextLevel} XP to Lvl ${levelNum + 1}` : 'AIR LEAGUE'}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <m.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, Math.max(0, (Math.max(levelProgressPct > 0 ? 6 : 0, levelProgressPct)) / 100)) }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full origin-left rounded-full"
                  style={{ background: 'linear-gradient(90deg, #B88830, #E6BE73, #FFF2C6)' }}
                />
              </div>
            </div>

            <div className="rk-divider max-w-md mt-6 mb-5 opacity-45" />

            {/* 3-Column Sculpted Editorial KPI Row */}
            <div className="w-full max-w-md grid grid-cols-3 gap-3">
              <div>
                <p className="rk-kicker text-[#9E978B]">Streak</p>
                <AnimatedNumber value={appState.streakDays || 0} className="rk-metric-hero text-[26px] sm:text-3xl font-extrabold text-white mt-1.5 block" />
              </div>
              <div className="border-x border-white/10">
                <p className="rk-kicker text-[#9E978B]">Mocks</p>
                <AnimatedNumber value={attempts.length} className="rk-metric-hero text-[26px] sm:text-3xl font-extrabold text-white mt-1.5 block" />
              </div>
              <div>
                <p className="rk-kicker text-[#9E978B]">Total XP</p>
                <AnimatedNumber value={appState.xp || 0} className="rk-metric-hero text-[26px] sm:text-3xl font-extrabold text-[#E6BE73] mt-1.5 block" />
              </div>
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ================================================================
          ROW 2: MISSION ROADMAP
         ================================================================ */}
      <m.div variants={BENTO_ITEM}>
        <MissionRoadmap
          xp={appState.xp || 0}
          attempts={attempts}
          streak={appState.streakDays || 0}
          isDark={isDark}
          onAction={onOpenLeaderboard}
        />
      </m.div>

      {/* ================================================================
          ROW 2.5: 12-WEEK (84-DAY) STUDY CONSISTENCY HEATMAP
         ================================================================ */}
      <StudyConsistencyHeatmap
        attempts={attempts}
        streakDays={appState.streakDays || 0}
        lastActiveDate={appState.lastActiveDate}
        isDark={isDark}
      />

      {/* ================================================================
          ROW 2.6: MY PROGRESS HUB (trends, subject mastery, focus next, share card)
          Read-only over existing attempt records. Lazy-loaded.
         ================================================================ */}
      <ProgressHub
        attempts={attempts}
        streakDays={appState.streakDays || 0}
        xp={appState.xp || 0}
        isDark={isDark}
        uiLang={uiLang}
      />

      {/* ================================================================
          ROW 3: HONEST SUBJECT STRENGTH BARS (Weakest-First + Fix Next!)
         ================================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-accent)]">
              Weakest-First Diagnostic
            </p>
            <h2 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
              Subject Strength Matrix
            </h2>
          </div>
          {isOwner && (
            <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">
              Owner Account
            </span>
          )}
        </div>

        {subjectBars.length === 0 ? (
          <SculptedEmptyState
            compact
            icon={BarChart3}
            kicker="DIAGNOSTIC · STANDBY"
            title="No telemetry recorded yet"
            description="Complete your first timed mock or PYQ to generate honest weakest-first subject strength bars."
          />
        ) : (
          <div className="space-y-3.5">
            {subjectBars.map((s) => {
              const tone = s.accuracy >= 75
                ? 'var(--rk-success)'
                : s.accuracy >= 50
                ? 'var(--rk-gold)'
                : 'var(--rk-danger)';
              return (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-[var(--rk-ink)] truncate">{s.name}</span>
                      {s.attempted > 0 && (
                        <span className="text-[11px] font-mono-num text-[var(--rk-muted)]">
                          ({formatCount(s.attempted, 'question', 'questions')})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono-num text-xs font-extrabold" style={{ color: tone }}>
                        {s.accuracy}%
                      </span>
                      {onLaunchWeakDrill && s.accuracy < 75 && (
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => onLaunchWeakDrill(s.name)}
                          className="text-[11px] font-bold text-[var(--rk-accent)] hover:underline flex items-center gap-0.5"
                        >
                          <span>Fix next</span>
                          <ArrowRight size={11} />
                        </m.button>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                    <m.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Math.min(1, Math.max(0, (Math.max(4, s.accuracy)) / 100)) }}
                      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full origin-left rounded-full"
                      style={{ backgroundColor: tone }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </m.section>

      {/* ================================================================
          ROW 5: NOVA COMMAND SETTINGS MENU (Image 1 Left Navigation Style!)
         ================================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--rk-border)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)]">
            Command Controls & Account
          </p>
        </div>

        <div className="divide-y divide-[var(--rk-border)]">
          {settingsRows.map((row) => {
            const Icon = row.icon;
            return (
              <m.button
                key={row.label}
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.99 }}
                onClick={row.onClick}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--rk-surface-2)]/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-rk-sm bg-[var(--rk-surface-2)] border border-[var(--rk-border)] flex items-center justify-center text-[var(--rk-accent)] shrink-0">
                    <Icon size={15} />
                  </span>
                  <span className="text-sm font-semibold text-[var(--rk-ink)] truncate">
                    {row.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono-num text-[var(--rk-muted)]">{row.value}</span>
                  <ChevronRight size={15} className="text-[var(--rk-muted)]" />
                </div>
              </m.button>
            );
          })}

          {/* Optional WhatsApp number (public.profiles.whatsapp_number) */}
          {whatsappEdit && (
            <div className="px-5 py-4 space-y-2.5 bg-[var(--rk-surface-2)]/60 border-t border-[var(--rk-border)]">
              <label className="text-xs font-bold text-[var(--rk-muted)]" htmlFor="whatsapp-number-input">
                WhatsApp Number <span className="font-normal">(optional — used only to reach you for result/updates)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="whatsapp-number-input"
                  type="tel"
                  inputMode="tel"
                  value={whatsappDraft}
                  onChange={(event) => setWhatsappDraft(event.target.value)}
                  placeholder="+91 98765 43210"
                  maxLength={20}
                  className="rk-input flex-1 min-w-0 rounded-xl px-3 py-2.5 text-sm"
                />
                <button
                  type="button"
                  disabled={whatsappSaving}
                  onClick={async () => {
                    setWhatsappSaving(true);
                    const ok = await onSaveWhatsapp?.(whatsappDraft.trim());
                    setWhatsappSaving(false);
                    setWhatsappEdit(false);
                    if (ok) playTick();
                  }}
                  className="rk-btn-primary min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check size={14} /> {whatsappSaving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setWhatsappEdit(false)}
                  className="rk-btn-secondary min-h-[44px] w-11 rounded-xl flex items-center justify-center"
                  aria-label="Cancel WhatsApp edit"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {/* Sign Out */}
          <button
            type="button"
            onClick={onSignOut}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--rk-danger-soft)]/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-rk-sm pill-coral flex items-center justify-center">
                {isGuest ? <LogIn size={15} /> : <LogOut size={15} />}
              </span>
              <span className="text-sm font-bold text-[var(--rk-danger-ink)]">{isGuest ? 'Sign In & Save Progress' : 'Sign Out'}</span>
            </div>
            <ChevronRight size={15} className="text-[var(--rk-danger-ink)]" />
          </button>
        </div>
      </m.section>

      {/* Collapsible Danger Zone */}
      <m.div variants={BENTO_ITEM} className="rk-surface p-4">
        <button
          type="button"
          onClick={() => setShowDangerZone((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-bold text-[var(--rk-muted)] hover:text-[var(--rk-danger-ink)]"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle size={14} />
            <span>Danger Zone (Reset Progress / Delete Account)</span>
          </span>
          <ChevronRight size={14} className={`transition-transform ${showDangerZone ? 'rotate-90' : ''}`} />
        </button>

        <AnimatePresence>
          {showDangerZone && (
            <m.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="pt-4 mt-3 border-t border-[var(--rk-border)] flex flex-wrap gap-2.5 overflow-hidden"
            >
              <button
                type="button"
                onClick={onResetProgress}
                className="rk-btn-secondary h-10 px-4 text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Reset Local Progress</span>
              </button>
              <button
                type="button"
                onClick={onDeleteAccount}
                className="pill-coral h-10 px-4 rounded-rk-sm text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>Delete Account & Cloud Data</span>
              </button>
            </m.div>
          )}
        </AnimatePresence>
      </m.div>
    </m.div>
  );
}
