import { useEffect, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import {
  Sun, Moon, Languages, Zap, RotateCcw, LogOut,
  Target, Award, FileJson, ShieldAlert, Trophy,
  Sparkles, Volume2, VolumeX, Flame, Lock, Crown,
  ArrowRight, Users, Wallet, MousePointerClick
} from 'lucide-react';
import { getPassSettings, fetchMySubscription, openRazorpayCheckout } from '../../data/passService.js';
import { subscriptionState } from '../../core/pass.js';
import { passExpirySummary } from '../../core/passDisplay.js';
import { mergeEffectiveSubscription, formatInr } from '../../core/growth.js';
import { isOwnerEmail } from '../../lib/supabase.ts';
import { fetchTestLeaderboard, fetchTestRankStats } from '../../data/rankService.js';
import { CharacterAvatar, findCharacterAvatar, resolveCharacterAvatarId } from '../../design-system/avatarBadges.jsx';
import { ProgressHub } from '../progress/ProgressHub.jsx';
import { computeUserLevelStats } from '../../shared/testUtils.js';
import { isSoundMuted, toggleSoundMuted, playTick, playChime, playSuccess } from '../../shared/sound.js';
import {
  BENTO_CONTAINER,
  BENTO_ITEM,
  AnimatedNumber,
  MissionRoadmap,
} from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { StudyConsistencyHeatmap } from '../../ultra/StudyHeatmap.jsx';

function SettingRow({ icon: Icon, title, sub, children }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span
        className="w-10 h-10 rounded-[14px] bg-[var(--rk-surface-2)] border border-[var(--rk-border)] flex items-center justify-center shrink-0"
        style={{ color: 'var(--rk-accent)' }}
        aria-hidden="true"
      >
        <Icon size={17} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-extrabold truncate text-[var(--rk-ink)]">{title}</span>
        {sub ? <span className="block text-[var(--rk-type-xs)] truncate text-[var(--rk-muted)]">{sub}</span> : null}
      </span>
      {children}
    </div>
  );
}

export function ProfileScreen({
  appState,
  targetExam,
  isDark,
  uiLang,
  liteMode = false,
  onToggleTheme,
  onToggleUiLang,
  onToggleLiteMode,
  onOpenTargetPicker,
  onOpenAvatarPicker,
  onOpenPass,
  onOpenLeaderboard,
  onOpenPartner,
  onRefreshPartnerAccess,
  isPartner = false,
  partnerAccess = null,
  onOpenLegal,
  onExportMyData,
  onDeleteAccount,
  onSignOut,
  onResetProgress,
  onLaunchWeakDrill,
  onViewAttempt,
}) {
  const user = appState?.user || {};
  const displayName = user.displayName || user.full_name || user.name || 'Aspirant';
  const attempts = useMemo(() => (Array.isArray(appState?.attempts) ? appState.attempts : []), [appState?.attempts]);
  const xp = Number(appState?.xp) || 0;
  const streakDays = Number(appState?.streakDays) || 0;
  const avatarId = resolveCharacterAvatarId(appState?.avatarId);
  const avatarMeta = findCharacterAvatar(avatarId);

  const [muted, setMuted] = useState(() => isSoundMuted());
  const levelStats = useMemo(() => computeUserLevelStats(xp), [xp]);

  // Collector Serial Number deterministic per user
  const collectorSerial = useMemo(() => {
    const raw = String(user.uid || user.id || user.email || displayName);
    let hash = 1042;
    for (let i = 0; i < raw.length; i += 1) hash = (hash * 31 + raw.charCodeAt(i)) % 9000 + 1000;
    return `#RV-2026-${hash}`;
  }, [user.uid, user.id, user.email, displayName]);

  // Collectible badges
  const badges = useMemo(() => {
    const maxAcc = attempts.reduce((mVal, a) => Math.max(mVal, Number(a.accuracy) || 0), 0);
    return [
      { id: 'first-blood', name: 'First Mock', desc: 'Complete 1 CBT paper', icon: Sparkles, unlocked: attempts.length >= 1 },
      { id: 'sharpshooter', name: 'Sharpshooter', desc: 'Hit 85%+ accuracy', icon: Target, unlocked: maxAcc >= 85 },
      { id: 'streak-7', name: '7-Day Discipline', desc: 'Maintain 7d streak', icon: Flame, unlocked: streakDays >= 7 },
      { id: 'blitz-ace', name: 'Blitz Ace', desc: 'Reach 500 Rank XP', icon: Zap, unlocked: xp >= 500 },
      { id: 'centurion', name: '1000 XP Officer', desc: 'Reach 1,000 Rank XP', icon: Trophy, unlocked: xp >= 1000 },
      { id: 'veteran', name: 'Exam Veteran', desc: 'Complete 10 full papers', icon: Crown, unlocked: attempts.length >= 10 },
    ];
  }, [attempts, streakDays, xp]);

  // ---- 1st-Attempt Leaderboard (Supabase RPC) -----------------------------
  const leaderboardTest = useMemo(() => {
    const examId = targetExam?.id;
    if (!examId) return null;
    const pool = (appState?.tests || []).filter((tt) => tt.exam_id === examId);
    const attemptedIds = new Set(attempts.map((a) => a.testId));
    return (
      pool.find((tt) => attemptedIds.has(tt.id)) ||
      pool.find((tt) => tt.category === 'Mock') ||
      pool.find((tt) => tt.category === 'PYQ') ||
      pool[0] ||
      null
    );
  }, [targetExam?.id, appState?.tests, attempts]);

  const [lbRows, setLbRows] = useState([]);
  const [lbMyStats, setLbMyStats] = useState(null);
  const [lbLoading, setLbLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!leaderboardTest?.id) {
      setLbRows([]);
      setLbMyStats(null);
      return undefined;
    }
    setLbLoading(true);
    Promise.all([
      fetchTestLeaderboard({ testId: leaderboardTest.id, limit: 10 }),
      fetchTestRankStats(leaderboardTest.id),
    ]).then(([rows, stats]) => {
      if (!alive) return;
      setLbRows(Array.isArray(rows) ? rows : []);
      setLbMyStats(stats || null);
      setLbLoading(false);
    }).catch(() => {
      if (!alive) return;
      setLbRows([]);
      setLbMyStats(null);
      setLbLoading(false);
    });
    return () => { alive = false; };
  }, [leaderboardTest?.id]);

  // ---- RankVolt Pass (Supabase Subscription) ------------------------------
  const [passSettings, setPassSettings] = useState({ mode: 'manual_upi', price3m: 99, price1y: 249, upiId: '', razorpayKeyId: '' });
  const [mySubscription, setMySubscription] = useState(null);
  const [passNote, setPassNote] = useState('');
  const userId = user.uid || user.id || null;

  useEffect(() => {
    let alive = true;
    getPassSettings().then(({ settings }) => { if (alive && settings) setPassSettings(settings); });
    if (userId) {
      fetchMySubscription(userId).then((sub) => { if (alive) setMySubscription(sub); });
    }
    return () => { alive = false; };
  }, [userId]);

  const passState = subscriptionState(mergeEffectiveSubscription(mySubscription, user.proExpiresAt));
  const passActive = passState.status === 'active' || isOwnerEmail(user.email);
  const passSummary = passExpirySummary(passState.endsAt);
  const passMode = passSettings.mode || 'manual_upi';

  const handleCheckout = async (plan) => {
    playTick();
    if (onOpenPass) {
      onOpenPass();
      return;
    }
    if (passMode === 'razorpay') {
      const res = await openRazorpayCheckout({ plan, user });
      if (res?.ok) {
        playSuccess();
        setPassNote('Payment verified! Your Pass is active.');
      } else if (res?.reason === 'not_configured') {
        setPassNote('Online checkout opens soon — founding prices locked.');
      } else if (res?.reason && res.reason !== 'dismissed') {
        setPassNote('Payment could not be completed. Please try again.');
      }
    }
  };

  return (
    <m.div
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-8"
    >
      {/* ============================================================
          1. 3D HOLOGRAPHIC COLLECTOR FOIL SLAB HERO
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="Collector profile">
        <TiltSpotlightCard
          maxTilt={4}
          className="rk-foil-slab p-5 sm:p-7 relative"
          style={{
            backgroundColor: '#070910',
            color: '#FAF8F4',
          }}
        >
          <img
            src="/art/nova-avatar-halo.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(6,8,14,0.94) 0%, rgba(11,16,30,0.82) 55%, rgba(6,8,14,0.94) 100%)',
            }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
            <m.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => { playTick(); onOpenAvatarPicker?.(); }}
              aria-label="Open 3D avatar showcase"
              className="self-start sm:self-center shrink-0 relative group"
            >
              <div
                className="p-1.5 rounded-[26px] border"
                style={{
                  borderColor: 'rgba(230,190,115,0.58)',
                  background: 'radial-gradient(circle at 50% 35%, rgba(230,190,115,0.24), rgba(11,18,33,0.92) 74%)',
                  boxShadow: '0 16px 36px -12px rgba(0,0,0,0.85), 0 0 24px -6px rgba(230,190,115,0.40)',
                }}
              >
                <CharacterAvatar avatarId={avatarId} name={displayName} size={94} shape="rounded" />
              </div>
              <span
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-extrabold uppercase tracking-[0.14em] whitespace-nowrap shadow-md"
                style={{
                  background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                  color: '#07090F',
                }}
              >
                Change
              </span>
            </m.button>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.18em] bg-[#E6BE73]/15 border border-[#E6BE73]/40 text-[#FAEAAC]">
                  {collectorSerial}
                </span>
                <span className="text-[var(--rk-type-xs)] font-bold text-[#9BA5BA]">
                  {avatarMeta.name} · {levelStats.currentTier?.name || 'Cadet'}
                </span>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white truncate">
                  {displayName}
                </h1>
                <p className="text-xs text-[#9BA5BA] truncate mt-0.5">
                  Target: <strong className="text-white">{targetExam?.name || 'Unset'}</strong>
                  {user.email ? ` · ${user.email}` : ''}
                </p>
              </div>

              {/* XP-to-next-level Holographic Beam */}
              <div className="space-y-1 max-w-md">
                <div className="flex items-center justify-between text-[var(--rk-type-xs)] font-mono-num font-bold text-[#C3CBE0]">
                  <span>Level {levelStats.level || 1} · {xp.toLocaleString('en-IN')} XP</span>
                  <span className="text-[#FAEAAC]">{levelStats.progressPct || 0}% to next tier</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max(4, levelStats.progressPct || 0)}%`,
                      background: 'linear-gradient(90deg, #3B7BFF 0%, #E6BE73 100%)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right 3 Sculpted KPIs */}
            <div className="grid grid-cols-3 sm:grid-cols-1 gap-2 sm:w-36 shrink-0">
              <div className="rounded-[16px] px-3 py-2 bg-white/[0.06] border border-white/10">
                <p className="text-[var(--rk-type-xs)] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Total XP</p>
                <p className="font-mono-num text-base font-extrabold text-[#FAEAAC]">
                  <AnimatedNumber value={xp} />
                </p>
              </div>
              <div className="rounded-[16px] px-3 py-2 bg-white/[0.06] border border-white/10">
                <p className="text-[var(--rk-type-xs)] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Streak</p>
                <p className="font-mono-num text-base font-extrabold text-[#6EE7B7]">
                  {streakDays}d
                </p>
              </div>
              <div className="rounded-[16px] px-3 py-2 bg-white/[0.06] border border-white/10">
                <p className="text-[var(--rk-type-xs)] font-bold uppercase tracking-[0.14em] text-[#9BA5BA]">Papers</p>
                <p className="font-mono-num text-base font-extrabold text-white">
                  {attempts.length}
                </p>
              </div>
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ============================================================
          2. 5-TIER RANK ASCENSION ROADMAP
         ============================================================ */}
      <m.section variants={BENTO_ITEM}>
        <MissionRoadmap
          xp={xp}
          isDark={isDark}
          title="Officer Rank Ascension"
          onAction={onOpenLeaderboard}
        />
      </m.section>

      {/* ============================================================
          3. 12-WEEK (84-DAY) STUDY CONSISTENCY HEATMAP
         ============================================================ */}
      <m.section variants={BENTO_ITEM}>
        <StudyConsistencyHeatmap
          attempts={attempts}
          streakDays={streakDays}
          lastActiveDate={appState?.lastActiveDate}
          isDark={isDark}
        />
      </m.section>

      {/* ============================================================
          4. TARGET EXAM PASS (RankVolt Pass Subscription Card)
         ============================================================ */}
      <m.section
        variants={BENTO_ITEM}
        aria-label="Target Exam Pass"
        className="rk-foil-slab p-5 sm:p-6 space-y-4 relative overflow-hidden"
        style={{ backgroundColor: '#070B14', color: '#FAF8F4' }}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-[14px] flex items-center justify-center border"
              style={{
                background: 'linear-gradient(145deg, rgba(230,190,115,0.22), rgba(37,87,245,0.18))',
                borderColor: 'rgba(230,190,115,0.48)',
                color: '#FAEAAC',
              }}
            >
              <Crown size={18} />
            </span>
            <div>
              <p className="text-[var(--rk-type-xs)] font-mono-num font-extrabold uppercase tracking-[0.18em] text-[#FAEAAC]">
                RankVolt Officer Pass
              </p>
              <h2 className="font-display text-lg font-extrabold text-white">
                Target Exam Pass
              </h2>
            </div>
          </div>

          {passActive ? (
            <span
              className="pill-mint px-3 py-1 rounded-full text-[var(--rk-type-xs)] font-extrabold inline-flex items-center gap-1.5"
              title={passSummary.daysLeftLabel ? `${passSummary.headerLabel} · ${passSummary.daysLeftLabel}` : passSummary.headerLabel}
            >
              <span className="font-mono-num text-[var(--rk-type-xs)] uppercase tracking-[0.12em]">PRO</span>
              <span aria-hidden="true">·</span>
              <span>{passSummary.headerLabel}</span>
              {passSummary.daysLeft ? (
                <span className="font-mono-num font-bold opacity-80">({passSummary.daysLeft}d)</span>
              ) : null}
            </span>
          ) : passMode === 'free_beta' ? (
            <span className="rk-pill-gold px-3 py-1 rounded-full text-xs font-extrabold">
              Free Beta Open
            </span>
          ) : (
            <m.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => handleCheckout('pass_3m')}
              className="min-h-[44px] px-4 rounded-full text-xs font-extrabold shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                color: '#07090F',
              }}
            >
              Unlock from ₹{passSettings.price3m}
            </m.button>
          )}
        </div>

        <p className="relative z-10 text-xs text-[#C8D1E6] leading-relaxed">
          {passActive
            ? 'All 5 Defence & Aviation exams, Chapter-Wise Mocks, PYQ Vaults, Full Mocks, Short Notes & Flashcards are unlocked on your account.'
            : passMode === 'free_beta'
            ? 'Every chapter-wise mock, full mock, PYQ vault, and revision deck is unlocked free during launch beta.'
            : `One Officer Pass unlocks all 5 exams (AAI JE ATC · AFCAT · ICG AC · CDS · NDA) — ₹${passSettings.price3m} for 3 Months or ₹${passSettings.price1y} for 1 Full Year. Zero AutoPay.`}
        </p>

        {passNote && <p className="relative z-10 text-xs font-bold text-[#FAEAAC]">{passNote}</p>}

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          {onOpenPass && (
            <button
              type="button"
              onClick={() => { playTick(); onOpenPass(); }}
              className="min-h-[44px] px-4 rounded-full text-xs font-extrabold bg-white/10 text-white border border-white/20 hover:bg-white/15 transition-colors"
            >
              View Pass poster &amp; plans
            </button>
          )}
          {onOpenAvatarPicker && (
            <button
              type="button"
              onClick={() => { playTick(); onOpenAvatarPicker(); }}
              className="min-h-[44px] px-4 rounded-full text-xs font-bold bg-white/5 text-[#FAEAAC] border border-[#E6BE73]/30 hover:bg-white/10 transition-colors"
            >
              Switch 3D Character Avatar
            </button>
          )}
        </div>
      </m.section>

      {/* ============================================================
          6. DEEP ANALYTICS (ProgressHub: Radar, Trend, Time Buckets, History)
         ============================================================ */}
      <m.section variants={BENTO_ITEM}>
        <ProgressHub
          attempts={attempts}
          streakDays={streakDays}
          xp={xp}
          targetExam={targetExam}
          isDark={isDark}
          onLaunchWeakDrill={onLaunchWeakDrill}
          onViewAttempt={onViewAttempt}
          onPracticeSubject={onLaunchWeakDrill}
        />
      </m.section>

      {/* ============================================================
          7. 1ST-ATTEMPT LEADERBOARD (Privacy-Safe Supabase RPC)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} aria-label="1st-Attempt Leaderboard" className="rk-surface p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-[12px] rk-pill-gold flex items-center justify-center">
              <Trophy size={16} />
            </span>
            <div>
              <p className="rk-kicker">Official Field Standing</p>
              <h2 className="font-display text-base font-extrabold text-[var(--rk-ink)]">
                1st-Attempt Leaderboard
              </h2>
            </div>
          </div>

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={() => { playTick(); onOpenLeaderboard(); }}
              className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold"
            >
              Open 3D Podium
            </button>
          )}
        </div>

        {!leaderboardTest ? (
          <p className="text-xs text-[var(--rk-muted)] rk-surface-sunken p-4">
            No papers published for this exam yet. Your official 1st-attempt rank appears here once papers go live.
          </p>
        ) : lbLoading ? (
          <div className="space-y-2">
            <span className="block h-10 rounded-xl rk-skeleton" />
            <span className="block h-10 rounded-xl rk-skeleton" />
          </div>
        ) : lbRows.length === 0 ? (
          <p className="text-xs text-[var(--rk-muted)] rk-surface-sunken p-4">
            Be the first aspirant to post an official 1st attempt on <strong>{leaderboardTest.title}</strong>.
          </p>
        ) : (
          <div className="space-y-2">
            {lbMyStats?.myRank && (
              <div className="rk-pill-gold px-3.5 py-2 rounded-[14px] text-xs font-mono-num font-extrabold flex items-center justify-between">
                <span>Your Official Rank on {leaderboardTest.title}</span>
                <span>#{lbMyStats.myRank}{lbMyStats.percentile !== null ? ` · ${lbMyStats.percentile}%ile` : ''}</span>
              </div>
            )}
            {lbRows.map((row, i) => (
              <div
                key={`${row.rank || i}-${row.name}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[14px] bg-[var(--rk-surface-2)] border border-[var(--rk-border)] text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center font-mono-num font-extrabold text-[var(--rk-accent)]">
                    #{row.rank || i + 1}
                  </span>
                  <span className="font-bold text-[var(--rk-ink)] truncate">{row.name || 'Aspirant'}</span>
                </div>
                <span className="font-mono-num font-extrabold text-[var(--rk-ink)] shrink-0">
                  {row.score ?? 0} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </m.section>

      {/* ============================================================
          8. COLLECTIBLE BADGES TROPHY SHELF
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-[12px] rk-pill-gold flex items-center justify-center">
              <Award size={16} />
            </span>
            <div>
              <p className="rk-kicker">Trophy Shelf</p>
              <h2 className="font-display text-base font-extrabold text-[var(--rk-ink)]">
                Officer Milestones
              </h2>
            </div>
          </div>
          <span className="text-xs font-mono-num font-extrabold text-[var(--rk-muted)]">
            {badges.filter((b) => b.unlocked).length}/{badges.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.id}
                className={`p-3.5 rounded-[18px] border flex items-center gap-2.5 ${
                  b.unlocked
                    ? 'bg-[var(--rk-surface-1)] border-[var(--rk-gold-border)]'
                    : 'bg-[var(--rk-surface-2)]/60 border-[var(--rk-border)] opacity-60'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                    b.unlocked ? 'rk-pill-gold' : 'bg-[var(--rk-surface-3)] text-[var(--rk-muted)]'
                  }`}
                >
                  {b.unlocked ? <Icon size={16} /> : <Lock size={14} />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{b.name}</p>
                  <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)] truncate">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </m.section>

      {/* ============================================================
          8.5 CREATOR PARTNER PROGRAM / STUDIO ENTRY
          Partners always get a visible door to their dashboard here, even
          when the side rail or drawer is closed on a phone.
         ============================================================ */}
      <m.section
        variants={BENTO_ITEM}
        className="rk-surface p-5 space-y-3.5"
        aria-label="Creator Partner Studio"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-[12px] rk-pill-gold flex items-center justify-center shrink-0">
              <Crown size={16} />
            </span>
            <div className="min-w-0">
              <p className="rk-kicker">Creators &amp; Telegram Admins</p>
              <h2 className="font-display text-base font-extrabold text-[var(--rk-ink)]">
                Partner Studio
              </h2>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-mono-num font-extrabold uppercase tracking-[0.08em] ${isPartner ? 'pill-mint' : 'rk-pill-gold'}`}>
            {isPartner ? 'Access active' : 'Invite only'}
          </span>
        </div>

        {isPartner ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rk-inset rounded-xl px-3 py-2.5">
                <span className="text-xs font-extrabold text-[var(--rk-muted)] inline-flex items-center gap-1">
                  <MousePointerClick size={11} /> Link Opens
                </span>
                <p className="font-mono-num text-base font-black text-[var(--rk-ink)]">
                  {partnerAccess?.stats ? Number(partnerAccess.stats.clicks || 0).toLocaleString('en-IN') : '—'}
                </p>
              </div>
              <div className="rk-inset rounded-xl px-3 py-2.5">
                <span className="text-xs font-extrabold text-[var(--rk-muted)] inline-flex items-center gap-1">
                  <Users size={11} /> Signups
                </span>
                <p className="font-mono-num text-base font-black text-[var(--rk-ink)]">
                  {partnerAccess?.stats ? Number(partnerAccess.stats.signups || 0).toLocaleString('en-IN') : '—'}
                </p>
              </div>
              <div className="rk-inset rounded-xl px-3 py-2.5">
                <span className="text-xs font-extrabold text-[var(--rk-muted)] inline-flex items-center gap-1">
                  <Trophy size={11} /> Passes Sold
                </span>
                <p className="font-mono-num text-base font-black text-[var(--rk-ink)]">
                  {partnerAccess?.stats ? Number(partnerAccess.stats.sales || 0).toLocaleString('en-IN') : '—'}
                </p>
              </div>
              <div className="rk-inset rounded-xl px-3 py-2.5 border border-[var(--rk-gold-border)]">
                <span className="text-xs font-extrabold text-[var(--rk-gold-ink)] inline-flex items-center gap-1">
                  <Wallet size={11} /> Pending
                </span>
                <p className="font-mono-num text-base font-black text-[var(--rk-ink)]">
                  {partnerAccess?.stats ? formatInr(partnerAccess.stats.pending_payout) : '—'}
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--rk-muted)] leading-relaxed">
              {partnerAccess?.partner_code
                ? <>Aapka code <strong className="font-mono-num text-[var(--rk-gold-ink)]">{partnerAccess.partner_code}</strong> live hai — kitne logo ne link khola, kitne signup hue, kaunsa Pass bika aur kitna paisa bana, sab studio mein.</>
                : 'Kitne logo ne aapki link kholi, kitne Pass bike aur kitna paisa bana — sab live studio mein.'}
            </p>
            <button
              type="button"
              onClick={() => { playTick(); onOpenPartner?.(); }}
              className="rk-btn-primary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
            >
              Open Partner Studio <ArrowRight size={13} />
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-[var(--rk-muted)] leading-relaxed">
              YouTube channels aur Telegram admins ke liye commission program: har 3M Pass par ₹20–₹30
              aur har 1Y Pass par ₹55–₹80, Sunday UPI payout ke saath. Apna creator code owner set karta hai.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => { playTick(); onOpenPartner?.(); }}
                className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold inline-flex items-center gap-2"
              >
                Check my partner access <ArrowRight size={13} />
              </button>
              {onRefreshPartnerAccess && (
                <button
                  type="button"
                  onClick={() => { playTick(); void onRefreshPartnerAccess(); }}
                  className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-extrabold"
                >
                  Refresh access
                </button>
              )}
            </div>
          </>
        )}
      </m.section>

      {/* ============================================================
          9. COMMAND CONTROLS & ACCOUNT SETTINGS
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface divide-y divide-[var(--rk-border)] overflow-hidden">
        <SettingRow icon={Target} title="Target Exam" sub={targetExam?.fullName || 'Choose active officer exam'}>
          <button type="button" onClick={() => { playTick(); onOpenTargetPicker?.(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
            Change
          </button>
        </SettingRow>

        <SettingRow icon={isDark ? Sun : Moon} title="Appearance" sub={isDark ? 'NOVA Obsidian Dark' : 'Platinum Sapphire Light'}>
          <button type="button" onClick={() => { playTick(); onToggleTheme?.(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
            {isDark ? 'Light' : 'Dark'}
          </button>
        </SettingRow>

        <SettingRow
          icon={Languages}
          title="Study Content Language"
          sub={uiLang === 'hi' ? 'हिंदी · Chapters, Questions, Notes & Flashcards' : 'English · Chapters, Questions, Notes & Flashcards'}
        >
          <button type="button" onClick={() => { playTick(); onToggleUiLang?.(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
            {uiLang === 'hi' ? 'Switch EN' : 'हिंदी'}
          </button>
        </SettingRow>

        <SettingRow icon={muted ? VolumeX : Volume2} title="Tactile Sound & Haptics" sub={muted ? 'Muted' : 'Crystal audio + Android haptic taps'}>
          <button
            type="button"
            onClick={() => {
              const next = toggleSoundMuted();
              setMuted(next);
              if (!next) playChime();
            }}
            className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold"
          >
            {muted ? 'Unmute' : 'On'}
          </button>
        </SettingRow>

        <SettingRow icon={Zap} title="Lite Performance Mode" sub={liteMode ? 'Reduced motion & effects active' : 'Full glass & 3D specular effects'}>
          <button type="button" onClick={() => { playTick(); onToggleLiteMode?.(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
            {liteMode ? 'On' : 'Off'}
          </button>
        </SettingRow>

        {onExportMyData && (
          <SettingRow icon={FileJson} title="Export My Data (DPDP)" sub="Download attempts, vault & profile as JSON">
            <button type="button" onClick={() => { playTick(); onExportMyData(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
              Export
            </button>
          </SettingRow>
        )}

        {onResetProgress && (
          <SettingRow icon={RotateCcw} title="Reset Local Progress" sub="Clears local attempts & streak cache">
            <button type="button" onClick={() => { playTick(); onResetProgress(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
              Reset
            </button>
          </SettingRow>
        )}

        <SettingRow icon={LogOut} title="Sign Out" sub={user.email || 'Signed in with Google'}>
          <button type="button" onClick={() => { playTick(); onSignOut?.(); }} className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-bold">
            Sign Out
          </button>
        </SettingRow>

        {onDeleteAccount && (
          <SettingRow icon={ShieldAlert} title="Delete Account" sub="Permanently erase your cloud profile & data">
            <button
              type="button"
              onClick={() => { playTick(); onDeleteAccount(); }}
              className="min-h-[44px] px-3.5 rounded-full text-xs font-bold bg-[var(--rk-danger-soft)] text-[var(--rk-danger-ink)] border border-[var(--rk-danger-border)]"
            >
              Delete
            </button>
          </SettingRow>
        )}
      </m.section>

      {onOpenLegal && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-[var(--rk-muted)] pt-1">
          <button type="button" onClick={() => onOpenLegal('privacy')} className="underline underline-offset-4 hover:text-[var(--rk-ink)]">
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenLegal('terms')} className="underline underline-offset-4 hover:text-[var(--rk-ink)]">
            Terms of Service
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenLegal('refund')} className="underline underline-offset-4 hover:text-[var(--rk-ink)]">
            Refund Policy
          </button>
          <span aria-hidden="true">·</span>
          <a href="mailto:supportrankvolt@gmail.com" className="underline underline-offset-4 hover:text-[var(--rk-ink)]">
            Support Email
          </a>
        </div>
      )}
    </m.div>
  );
}
