import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, Check, Flame, Globe, Lock, Share2, ShieldCheck, Sparkles, Sun, Moon,
  ThumbsUp, LogOut, Shield, BookOpen, FileText, Compass, Play
} from 'lucide-react';
import {
  ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, EclipseHalo,
  UltraRankEmblem, MissionRoadmap, ExamAdmitPass, WeeklyCurveSpark
} from './motion';
import { TiltSpotlightCard } from './WarPrimitives';
import { formatCount } from '../shared/testUtils';

// ================================================================
// ULTRA PRO MAX LOGIN SCREEN (NOVA Obsidian Dark <-> Platinum Sapphire Light)
// ================================================================
export function UltraLoginScreen({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  signingIn = false,
  showDemoFallback = false,
  onOpenDemoPicker,
  onOpenLegal,
  GoogleGIconComponent
}) {
  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className="rankos-root login-canvas min-h-screen flex flex-col justify-between relative overflow-hidden"
    >
      {/* Top Minimal Architectural Header */}
      <header className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-[12px] flex items-center justify-center border"
            style={{
              backgroundColor: isDark ? 'var(--rk-onb-bg-dark, #0B0E15)' : 'var(--rk-onb-bg, #0B1221)',
              borderColor: isDark ? 'rgba(230,190,115,0.45)' : 'rgba(11,18,33,0.2)'
            }}
          >
            <UltraRankEmblem size={22} isDark={true} />
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-[var(--rk-ink)]">RANKOS</span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mt-0.5">
              {isDark ? 'NOVA OBSIDIAN' : 'PLATINUM SAPPHIRE'}
            </span>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onToggleTheme}
          className="rk-btn-secondary h-9 px-3.5 rounded-full text-xs font-bold flex items-center gap-2"
        >
          {isDark ? <Sun size={14} className="text-[var(--rk-onb-accent,#E6BE73)]" /> : <Moon size={14} className="text-[#2557F5]" />}
          <span>{isDark ? 'Platinum Light' : 'NOVA Dark'}</span>
        </motion.button>
      </header>

      {/* Main Split Stage (Above-the-Fold on Mobile!) */}
      <main className="relative z-10 flex-1 flex items-center max-w-7xl w-full mx-auto px-4 sm:px-8 py-4 sm:py-10">
        <motion.div
          variants={BENTO_CONTAINER}
          initial="hidden"
          animate="show"
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 items-center"
        >
          {/* LEFT: Iconic 3D Tilting Atmospheric Warrior Eclipse Stage (Compact on Mobile so CTA stays Above-the-Fold) */}
          <motion.div variants={BENTO_ITEM} className="lg:col-span-7">
            <TiltSpotlightCard
              maxTilt={4}
              spotlightColor="rgba(229, 186, 105, 0.18)"
              className="rounded-[24px] sm:rounded-[32px] border p-5 sm:p-8 lg:p-10 min-h-[214px] sm:min-h-[360px] lg:min-h-[520px] flex flex-col justify-between"
              style={{
                backgroundColor: isDark ? 'var(--rk-onb-panel-dark, #06070B)' : 'var(--rk-onb-panel, #0F1E30)',
                borderColor: isDark ? 'rgba(229,186,105,0.34)' : 'rgba(15,30,48,0.22)',
                boxShadow: 'var(--rk-elev-2)'
              }}
            >
              {/* Bespoke Atmospheric Warrior + Eclipse Artwork */}
              <motion.img
                src="/art/nova-warrior-stage.jpg"
                alt=""
                aria-hidden="true"
                initial={{ scale: 1.07, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 0.92 }}
                transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(104deg, rgba(5,6,10,0.95) 0%, rgba(5,6,10,0.72) 52%, rgba(5,6,10,0.22) 100%)'
                }}
              />

              {/* Top Emblem + Pill */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold tracking-[0.12em] uppercase border border-[#E5BA69]/35 bg-black/50 text-[#F8E1A6]">
                  <Sparkles size={11} />
                  <span>Bilingual CBT · EN + हिंदी</span>
                </span>
                <span className="font-mono-num text-[10px] sm:text-xs font-bold text-[var(--rk-onb-accent,#E5BA69)]">
                  120-Q · 60 FPS
                </span>
              </div>

              {/* Editorial Manifesto Headline */}
              <div className="relative z-10 my-auto py-3 sm:py-6 lg:py-8 max-w-lg space-y-2.5 sm:space-y-4">
                <div className="hidden sm:block">
                  <EclipseHalo size={72} isDark={true} className="mb-2">
                    <UltraRankEmblem size={36} isDark={true} />
                  </EclipseHalo>
                </div>
                <h1 className="font-display text-[23px] sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08] text-[#F8F5EE] uppercase italic">
                  The grind looks lonely before it looks{' '}
                  <span className="text-[var(--rk-onb-accent,#E5BA69)] not-italic">legendary.</span>
                </h1>
                <p className="text-xs sm:text-[15px] text-[#C5BEB2] leading-relaxed max-w-md line-clamp-2 sm:line-clamp-none">
                  Real exam-interface PYQs, structured 5-Set Chapter Ladders, instant KaTeX solutions, and Mistake Vault mastery for India&apos;s toughest exams.
                </p>
              </div>

              {/* Bottom Weekly Progress Preview Strip (Desktop/Tablet) */}
              <div className="hidden sm:flex relative z-10 pt-4 border-t border-white/10 flex-row items-end justify-between gap-4">
                <div className="flex-1 max-w-xs">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-[#B9B2A6] mb-1">
                    <span>Weekly Trajectory</span>
                    <span className="font-mono-num text-[var(--rk-onb-accent,#E5BA69)]">+83%</span>
                  </div>
                  <WeeklyCurveSpark points={[18, 28, 24, 44, 40, 62, 58, 83]} isDark={true} />
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono-num text-[#DDD5C6]">
                  <span>NEET · JEE · ATC · SSC</span>
                </div>
              </div>
            </TiltSpotlightCard>
          </motion.div>

          {/* RIGHT: Sculpted Sign-In Command Panel (Visible Above-the-Fold on Mobile!) */}
          <motion.div variants={BENTO_ITEM} className="lg:col-span-5 space-y-4">
            <div className="rk-acrylic-block p-5 sm:p-8 space-y-5 sm:space-y-6">
              <div>
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--rk-terracotta)]">
                  Begin Your Ascent
                </p>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--rk-ink)] mt-0.5">
                  Enter RANKOS
                </h2>
                <p className="text-xs sm:text-sm text-[var(--rk-muted)] mt-1">
                  Cloud-synced attempts, streak protection, and cross-device Mistake Vault with one tap.
                </p>
              </div>

              {/* Primary Google Sign-In CTA */}
              <div className="space-y-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={ULTRA_SPRINGS.tap}
                  disabled={signingIn}
                  onClick={onGoogleSignIn}
                  className={`w-full min-h-[54px] px-5 rounded-full text-sm font-extrabold flex items-center justify-center gap-3 ${
                    isDark ? 'rk-btn-eclipse' : 'rk-btn-primary'
                  }`}
                >
                  {GoogleGIconComponent && <GoogleGIconComponent size={18} />}
                  <span>{signingIn ? 'Connecting securely...' : 'Continue with Google'}</span>
                  <ArrowRight size={16} />
                </motion.button>

                {showDemoFallback && onOpenDemoPicker && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={onOpenDemoPicker}
                    className="w-full min-h-[48px] px-5 rounded-full rk-btn-secondary text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <Play size={14} className="text-[var(--rk-terracotta)]" fill="currentColor" />
                    <span>Explore Live Demo (No Sign-In)</span>
                  </motion.button>
                )}
              </div>

              {/* Sculpted 3-Feature Trust Trio (Image 2 Hardware Squircles) */}
              <div className="grid grid-cols-3 gap-2.5 pt-2">
                {[
                  { icon: ShieldCheck, title: 'Real CBT', sub: '120-Q palette' },
                  { icon: Globe, title: 'Bilingual', sub: 'Instant EN/हिं' },
                  { icon: Flame, title: '5-Set Path', sub: 'Zero overwhelm' }
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="rk-surface-sunken p-3 text-center flex flex-col items-center gap-1.5">
                      <span className="rk-hardware-squircle w-8 h-8 flex items-center justify-center">
                        <Icon size={14} />
                      </span>
                      <p className="text-[11px] font-bold text-[var(--rk-ink)] leading-tight">{f.title}</p>
                      <p className="text-[10px] text-[var(--rk-muted)] leading-tight">{f.sub}</p>
                    </div>
                  );
                })}
              </div>

              {/* Legal Links */}
              <p className="text-[11px] text-center text-[var(--rk-muted)] pt-2 border-t border-[var(--rk-border)]">
                Protected under India DPDP Act ·{' '}
                <button type="button" onClick={() => onOpenLegal?.('privacy')} className="underline hover:text-[var(--rk-ink)]">
                  Privacy
                </button>{' '}
                ·{' '}
                <button type="button" onClick={() => onOpenLegal?.('terms')} className="underline hover:text-[var(--rk-ink)]">
                  Terms
                </button>
              </p>
            </div>

            {/* Compact Rank Roadmap Preview (Desktop/Tablet) */}
            <div className="hidden sm:block">
              <MissionRoadmap xp={420} isDark={isDark} compact title="5-Tier Rank Ascension" />
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}

// ================================================================
// ULTRA PRO MAX EXAM ONBOARDING SCREEN (Live Admit Pass + Unlock Queue)
// ================================================================
export function UltraOnboardingScreen({
  user,
  exams,
  tests,
  notes,
  userVotes,
  isOwner,
  isDark,
  onToggleTheme,
  onVote,
  onShareReferral,
  onConfirmExam,
  onOpenAdmin,
  onSignOut
}) {
  const isExamLive = (e) => String(e?.status || '').toUpperCase() === 'LIVE';
  const hasVoted = (id) => (Array.isArray(userVotes) ? userVotes.includes(id) : !!userVotes?.[id]);

  const liveExams = useMemo(() => exams.filter(isExamLive), [exams]);
  const upcomingExams = useMemo(
    () => [...exams.filter((e) => !isExamLive(e))].sort((a, b) => (b.votes || 0) - (a.votes || 0)),
    [exams]
  );

  const [selectedId, setSelectedId] = useState(liveExams[0]?.id || exams[0]?.id || '');
  const [catFilter, setCatFilter] = useState('All');

  const categories = useMemo(() => {
    const cats = new Set(liveExams.map((e) => e.category).filter(Boolean));
    return ['All', ...Array.from(cats)];
  }, [liveExams]);

  const filteredLive = useMemo(
    () => (catFilter === 'All' ? liveExams : liveExams.filter((e) => e.category === catFilter)),
    [liveExams, catFilter]
  );

  const selectedExam = liveExams.find((e) => e.id === selectedId) || liveExams[0] || exams[0];
  const selectedTestsCount = tests.filter((t) => t.exam_id === selectedExam?.id).length;
  const selectedNotesCount = notes.filter((n) => n.exam_id === selectedExam?.id).length;

  return (
    <div data-theme={isDark ? 'dark' : 'light'} className="rankos-root min-h-screen pb-28">
      {/* Top Bar */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          backgroundColor: isDark ? 'rgba(6,7,11,0.9)' : 'rgba(243,239,232,0.92)',
          borderColor: 'var(--rk-border)'
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-[12px] flex items-center justify-center border"
              style={{
                backgroundColor: isDark ? 'var(--rk-onb-panel-dark, #0D1017)' : 'var(--rk-onb-panel, #0F1E30)',
                borderColor: isDark ? 'rgba(229,186,105,0.45)' : 'rgba(15,30,48,0.2)'
              }}
            >
              <UltraRankEmblem size={22} isDark={true} />
            </div>
            <div>
              <p className="font-display text-base font-bold text-[var(--rk-ink)] leading-none">
                Choose Your Target Pass
              </p>
              <p className="text-[11px] text-[var(--rk-muted)] mt-0.5">
                Welcome, {user?.firstName || 'Aspirant'} — you can switch anytime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onToggleTheme}
              className="rk-btn-secondary w-9 h-9 rounded-[12px] flex items-center justify-center"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun size={15} className="text-[var(--rk-onb-accent,#E5BA69)]" /> : <Moon size={15} />}
            </motion.button>
            {isOwner && onOpenAdmin && (
              <button type="button" onClick={onOpenAdmin} className="rk-btn-secondary h-9 px-3 rounded-[12px] text-xs font-bold flex items-center gap-1.5">
                <Shield size={13} />
                <span className="hidden sm:inline">Studio</span>
              </button>
            )}
            <button type="button" onClick={onSignOut} className="rk-btn-secondary h-9 px-3 rounded-[12px] text-xs font-bold flex items-center gap-1.5">
              <LogOut size={13} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <motion.main
        variants={BENTO_CONTAINER}
        initial="hidden"
        animate="show"
        className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-8"
      >
        {/* Live Morphing Exam Admit Pass Preview */}
        {selectedExam && (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedExam.id}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.985 }}
              transition={ULTRA_SPRINGS.fluid}
            >
              <ExamAdmitPass
                exam={selectedExam}
                testCount={selectedTestsCount}
                noteCount={selectedNotesCount}
                ctaLabel={`Lock In ${selectedExam.short || selectedExam.name}`}
                onCta={() => onConfirmExam(selectedExam.id)}
                isDark={isDark}
              />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Category Filter Tabs */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--rk-terracotta)]">
                Live Now
              </p>
              <h2 className="rk-display-sm text-[var(--rk-ink)] mt-0.5">Select Your Primary Exam</h2>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => {
                const active = catFilter === cat;
                return (
                  <motion.button
                    key={cat}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCatFilter(cat)}
                    className={`relative px-3.5 h-9 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      active ? 'text-[var(--rk-action-text)]' : 'rk-btn-secondary'
                    }`}
                  >
                    {active && (
                      <motion.span
                        transition={ULTRA_SPRINGS.fluid}
                        className="absolute inset-0 rounded-full bg-[var(--rk-action)]"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Live Exams Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredLive.map((ex) => {
              const isSelected = ex.id === selectedExam?.id;
              const tCount = tests.filter((t) => t.exam_id === ex.id).length;
              const nCount = notes.filter((n) => n.exam_id === ex.id).length;
              return (
                <motion.button
                  key={ex.id}
                  type="button"
                  variants={BENTO_ITEM}
                  whileHover={{ y: -3, transition: ULTRA_SPRINGS.tap }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedId(ex.id)}
                  className="text-left p-5 rounded-[20px] transition-[transform,opacity,background-color,border-color,color,box-shadow] relative overflow-hidden"
                  style={{
                    backgroundColor: 'var(--rk-surface-1)',
                    border: isSelected
                      ? `2px solid ${isDark ? 'var(--rk-onb-accent,#E5BA69)' : 'var(--rk-onb-panel,#0F1E30)'}`
                      : '1px solid var(--rk-border)',
                    boxShadow: isSelected ? 'var(--rk-elev-2)' : 'var(--rk-elev-1)'
                  }}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="rk-hardware-squircle w-10 h-10 flex items-center justify-center text-[10px] font-display font-bold tracking-tight whitespace-nowrap">
                      {(ex.short || (ex.name === 'NEET UG' ? 'NEET' : ex.name) || 'EX').slice(0, 6)}
                    </span>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[var(--rk-action)] border-[var(--rk-action)] text-[var(--rk-action-text)]'
                          : 'border-[var(--rk-border-strong)]'
                      }`}
                    >
                      {isSelected && <Check size={13} strokeWidth={3} />}
                    </span>
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--rk-terracotta)]">
                    {ex.category || 'Competitive'}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[var(--rk-ink)] mt-0.5">
                    {ex.name}
                  </h3>
                  <p className="text-xs text-[var(--rk-muted)] mt-1 line-clamp-2">
                    {ex.fullName || ex.tagline || 'Structured PYQs, 5-Set Mocks & Notes'}
                  </p>

                  <div className="flex items-center gap-3 mt-4 pt-3 border-t border-[var(--rk-border)] text-[11px] font-mono-num text-[var(--rk-muted)]">
                    <span className="flex items-center gap-1">
                      <FileText size={12} /> {formatCount(tCount, 'test')}
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen size={12} /> {formatCount(nCount, 'note')}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Community Unlock Queue */}
        {upcomingExams.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--rk-gold-ink)]">
                  Community Unlock Queue
                </p>
                <h2 className="rk-display-sm text-[var(--rk-ink)] mt-0.5">Vote What Launches Next</h2>
              </div>
              <span className="rk-pill-gold px-3 py-1 rounded-full text-[11px] font-bold">
                Aspirant Powered
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {upcomingExams.map((ex, idx) => {
                const voted = hasVoted(ex.id);
                const votes = ex.votes || 0;
                const milestone = Math.max(250, Math.ceil((votes + 60) / 100) * 100);
                const pct = Math.min(100, Math.round((votes / milestone) * 100));
                return (
                  <motion.div
                    key={ex.id}
                    variants={BENTO_ITEM}
                    className="rk-surface p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          {idx === 0 && (
                            <span className="rk-pill-gold px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">
                              #1 Most Requested
                            </span>
                          )}
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--rk-muted)] flex items-center gap-1">
                            <Lock size={10} /> Coming Soon
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[var(--rk-ink)] mt-1.5">
                          {ex.name}
                        </h3>
                        <p className="text-xs text-[var(--rk-muted)] mt-0.5">
                          {ex.fullName || ex.tagline || 'Full bilingual PYQs & 5-Set chapter ladder'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          transition={ULTRA_SPRINGS.bounce}
                          onClick={() => onVote(ex.id)}
                          className={`min-h-[38px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 ${
                            voted ? 'rk-pill-gold' : 'rk-btn-secondary'
                          }`}
                        >
                          <ThumbsUp size={13} />
                          <span>{voted ? 'Backed' : 'Vote'}</span>
                        </motion.button>
                        {onShareReferral && (
                          <button type="button" onClick={() => onShareReferral(ex.id)} className="w-10 min-h-[38px] rounded-[12px] rk-btn-secondary flex items-center justify-center" aria-label={`Share ${ex.name} referral link`}>
                            <Share2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--rk-muted)] mb-1.5">
                        <span>{votes.toLocaleString()} aspirants backing</span>
                        <span>{pct}% to launch</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--rk-surface-3)] overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: Math.min(1, Math.max(0, (Math.max(8, pct)) / 100)) }}
                          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full w-full origin-left rounded-full"
                          style={{ backgroundColor: 'var(--rk-gold)' }}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </motion.main>

      {/* Sticky Glass Bottom Confirmation Bar */}
      {selectedExam && (
        <div
          className="fixed bottom-3 inset-x-3 z-40 max-w-3xl mx-auto"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="rk-glass-dock rounded-[24px] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="rk-hardware-squircle w-9 h-9 flex items-center justify-center shrink-0">
                <Compass size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--rk-muted)]">
                  Selected Target
                </p>
                <p className="text-sm font-bold text-[var(--rk-ink)] truncate">
                  {selectedExam.name}
                </p>
              </div>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={ULTRA_SPRINGS.tap}
              onClick={() => onConfirmExam(selectedExam.id)}
              className="rk-btn-primary min-h-[46px] px-5 text-sm flex items-center gap-2 shrink-0"
            >
              <span>Enter Dashboard</span>
              <ArrowRight size={15} />
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}
