/**
 * RankVolt — Stats / Profile (Phase 1 shell version).
 * Deep analytics (radar, buckets, rank) land in Phase 3; this screen keeps
 * identity, target exam, badges, settings and account controls clean.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  Sun, Moon, Languages, Zap, Download, RotateCcw, LogOut,
  Target, Award, FileJson, ShieldAlert, Trophy,
} from 'lucide-react';
import { fetchTestLeaderboard, fetchTestRankStats } from '../../data/rankService.js';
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

  // ---- 1st-Attempt Leaderboard (Phase 3) ---------------------------------
  // Privacy-safe: rows carry rank + name + badge + score/time ONLY (the §8.5
  // RPC never returns emails/phones/ids). Until the RPC is applied this
  // renders an honest empty state — never fake ranks.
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetExam?.id, appState?.tests]);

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
      fetchTestLeaderboard({ examId: leaderboardTest.exam_id, testId: leaderboardTest.id, limit: 10 }),
      fetchTestRankStats(leaderboardTest.id),
    ]).then(([rows, stats]) => {
      if (!alive) return;
      setLbRows(rows);
      setLbMyStats(stats);
      setLbLoading(false);
    });
    return () => { alive = false; };
  }, [leaderboardTest?.id, leaderboardTest?.exam_id]);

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
          <span className="rk-chip-soft" data-active="true"><Award size={13} aria-hidden="true" /> Free Beta</span>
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

      {/* 1st-Attempt Leaderboard (Phase 3) — privacy-safe, first attempts only */}
      <section className="rk-raised overflow-hidden" aria-label="1st-attempt leaderboard">
        <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--rk-ink)' }}>
            <Trophy size={17} aria-hidden="true" style={{ color: 'var(--rk-accent)' }} /> 1st-Attempt Leaderboard
          </h2>
          <span className="rk-chip-soft" data-active="true">AIR</span>
        </div>
        <div className="px-4 pb-4 space-y-3">
          <p className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>
            Official ranks lock from your first attempt only — unlimited re-attempts never hurt your rank.
          </p>
          {!targetExam ? (
            <p className="rk-inset rounded-[var(--rk-r-md)] p-3.5 text-xs font-bold" style={{ color: 'var(--rk-muted)' }}>
              Pick a target exam above to see its leaderboard.
            </p>
          ) : lbLoading ? (
            <p className="rk-inset rounded-[var(--rk-r-md)] p-3.5 text-xs font-bold" style={{ color: 'var(--rk-muted)' }} aria-busy="true">
              Loading leaderboard…
            </p>
          ) : lbRows.length === 0 ? (
            <p className="rk-inset rounded-[var(--rk-r-md)] p-3.5 text-xs font-bold" style={{ color: 'var(--rk-muted)' }}>
              {leaderboardTest
                ? `No official first attempts yet for “${leaderboardTest.title}” — be the first to set the benchmark.`
                : 'No papers published for this exam yet — the leaderboard opens with the first official mock.'}
            </p>
          ) : (
            <>
              <ol className="space-y-2">
                {lbRows.map((row) => {
                  const isMe = lbMyStats?.myRank != null && row.rank === lbMyStats.myRank;
                  const medal = row.rank === 1 ? 'var(--rk-gold, #D9A62E)' : row.rank === 2 ? '#9AA7B8' : row.rank === 3 ? '#C08552' : undefined;
                  return (
                    <li
                      key={`${row.rank}-${row.name}`}
                      className={`flex items-center gap-3 p-3 rounded-[var(--rk-r-md)] ${isMe ? 'rk-btn-primary' : 'rk-inset'}`}
                      aria-label={`Rank ${row.rank}, ${row.name}, score ${row.score}`}
                    >
                      <span className="font-mono-num text-sm font-extrabold w-8 shrink-0 text-center" style={{ color: isMe ? 'inherit' : (medal || 'var(--rk-muted)') }}>
                        #{row.rank}
                      </span>
                      <DefenceBadge badgeId={row.avatarId} size={32} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-extrabold truncate">{row.name}{isMe ? ' (you)' : ''}</span>
                        <span className="block text-[11px] font-bold" style={isMe ? undefined : { color: 'var(--rk-muted)' }}>
                          {row.score}{row.maxScore ? ` / ${row.maxScore}` : ''}{row.timeSec ? ` · ${Math.floor(row.timeSec / 60)}m ${String(Math.round(row.timeSec % 60)).padStart(2, '0')}s` : ''}
                        </span>
                      </span>
                      {row.accuracy !== null ? (
                        <span className="font-mono-num text-xs font-extrabold shrink-0">{Math.round(row.accuracy)}%</span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              {lbMyStats && lbMyStats.totalFirstAttempts > 0 ? (
                <p className="text-[11px] font-bold" style={{ color: 'var(--rk-muted)' }}>
                  You: {lbMyStats.myRank ? `#${lbMyStats.myRank} of ${lbMyStats.totalFirstAttempts}` : 'unranked yet'}
                  {lbMyStats.percentile !== null ? ` · ${Math.round(lbMyStats.percentile)}th percentile` : ''} on this paper.
                </p>
              ) : null}
            </>
          )}
        </div>
      </section>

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
