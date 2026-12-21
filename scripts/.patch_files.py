#!/usr/bin/env python3
"""Multi-file cleanup: guest mode, demo data, queues, PLATINUM, nav breakpoints."""
import sys

applied, failed = [], []

def patch(path, pairs, cuts=None):
    """pairs: list of (old, new, label, count). cuts: list of (start, end, label, incl)."""
    try:
        src = open(path).read()
    except FileNotFoundError:
        failed.append(f'{path}: FILE NOT FOUND'); return
    lines = src.split('\n')
    for item in (pairs or []):
        old, new, label = item[0], item[1], item[2]
        count = item[3] if len(item) > 3 else 1
        n = src.count(old)
        if n != count:
            failed.append(f'{path} :: {label} (found {n}, want {count})')
            continue
        src = src.replace(old, new)
        lines = src.split('\n')
        applied.append(f'{path} :: {label}')
    for item in (cuts or []):
        start, end, label = item[0], item[1], item[2]
        incl = item[3] if len(item) > 3 else True
        matches = [i for i, l in enumerate(lines) if start in l]
        if not matches:
            # already cut?
            if end and any(end in l for l in lines) and start not in src:
                applied.append(f'{path} :: {label} (already)')
                continue
            failed.append(f'{path} :: {label} START not found: {start[:70]!r}')
            continue
        si = matches[0]
        try:
            ei = next(i for i in range(si + 1, len(lines)) if end in lines[i])
        except StopIteration:
            failed.append(f'{path} :: {label} END not found: {end[:70]!r}')
            continue
        if incl:
            ei += 1
        del lines[si:ei]
        src = '\n'.join(lines)
        applied.append(f'{path} :: {label}')
    open(path, 'w').write(src)

# ============================== AuthAndOnboarding.jsx ==============================
patch('src/ultra/AuthAndOnboarding.jsx', [
    # LoginScreen: drop demo fallback props + button
    ("""export function UltraLoginScreen({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  signingIn = false,
  showDemoFallback = false,
  onOpenDemoPicker,
  onOpenLegal,
  GoogleGIconComponent
}) {""",
"""export function UltraLoginScreen({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  signingIn = false,
  onOpenLegal,
  GoogleGIconComponent
}) {""", 'login props'),
    ("""                {showDemoFallback && onOpenDemoPicker && (
                  <m.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    transition={ULTRA_SPRINGS.tap}
                    onClick={onOpenDemoPicker}
                    className="w-full min-h-[48px] px-5 rounded-full rk-btn-secondary text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <Play size={14} className="text-[var(--rk-accent)]" fill="currentColor" />
                    <span>Explore Live Demo (No Sign-In)</span>
                  </m.button>
                )}
""", "", 'demo button'),
    # PLATINUM/NOVA labels
    ("// ULTRA PRO MAX LOGIN SCREEN (NOVA Obsidian Dark <-> Platinum Sapphire Light)",
     "// RANKVOLT LOGIN SCREEN (Dark <-> Light)", 'login header comment'),
    ("""            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mt-0.5">
              {isDark ? 'NOVA OBSIDIAN' : 'PLATINUM SAPPHIRE'}
            </span>""",
"""            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--rk-muted)] mt-0.5">
              Govt Exams · NEET · JEE
            </span>""", 'login subtitle'),
    ("<span>{isDark ? 'Platinum Light' : 'NOVA Dark'}</span>",
     "<span>{isDark ? 'Light' : 'Dark'}</span>", 'theme toggle label'),
    # Onboarding props
    ("""  user,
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
  // Upcoming exams keep registry priority order — never sort by fake vote counts.
  const upcomingExams = useMemo(() => exams.filter((e) => !isExamLive(e)), [exams]);
""",
"""  user,
  exams,
  tests,
  notes,
  isOwner,
  isDark,
  onToggleTheme,
  onConfirmExam,
  onOpenAdmin,
  onSignOut
}) {
  const isExamLive = (e) => String(e?.status || '').toUpperCase() === 'LIVE';

  const liveExams = useMemo(() => exams.filter(isExamLive), [exams]);
""", 'onboarding props/votes'),
], cuts=[
    ('        {/* Community Unlock Queue */}', '      </m.main>', 'onboarding Queue', False),
])

# ============================== ExamsExperience.jsx ==============================
patch('src/ultra/ExamsExperience.jsx', [
    ("""export function UltraExamsDirectory({
  exams,
  tests,
  notes,
  attempts = [],
  targetExamId = null,
  userVotes,
  isDark,
  onVote,
  onOpenExam,
  onShareReferral
}) {""",
"""export function UltraExamsDirectory({
  exams,
  tests,
  notes,
  attempts = [],
  targetExamId = null,
  isDark,
  onOpenExam
}) {""", 'exams dir props'),
    ("""  const isExamLive = (e) => String(e?.status || '').toUpperCase() === 'LIVE';
  const hasVoted = (id) => (Array.isArray(userVotes) ? userVotes.includes(id) : !!userVotes?.[id]);
""",
"""  const isExamLive = (e) => String(e?.status || '').toUpperCase() === 'LIVE';
""", 'hasVoted'),
], cuts=[
    ('  const upcomingExams = useMemo(() => {', '  }, [exams, category, query]);', 'upcomingExams memo'),
    ('      {/* Community Vote-to-Unlock Queue */}', '    </m.div>', 'exams Queue', False),
])

# ============================== NavigationShell.jsx ==============================
patch('src/ultra/NavigationShell.jsx', [
    ("""  isGuest = false,
  onSignIn,
  canInstall = false,""",
"""  canInstall = false,""", 'topbar guest props'),
    ("""                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-mono-num font-extrabold uppercase tracking-widest rk-pill-gold shrink-0">
                  {isDark ? 'NOVA' : 'PLATINUM'}
                </span>
""", "", 'NOVA/PLATINUM pill'),
    ("  Play, Trophy, X, Sparkles, Shield, Target, Volume2, VolumeX, Download, LogIn",
     "  Play, Trophy, X, Sparkles, Shield, Target, Volume2, VolumeX, Download", 'LogIn import'),
], cuts=[
    ('          {isGuest && (', '          )}', 'Sign In button'),
    ('        {/* Tablet Center Nav (md only; lg+ uses sculpted Left OS Rail!) */}', '        {/* Right HUD Controls */}', 'tablet nav (md-only overlaps dock)', False),
])

# ============================== TestEngine.jsx ==============================
patch('src/features/cbt-engine/TestEngine.jsx', [
    ("""  isGuest = false,
  onRequireSignIn,
  guestAction,
  onGuestActionConsumed
}) {""",
"""}), {""", 'TE props placeholder'),  # replaced below
])
# Fix TE props properly (placeholder above intentionally wrong? no — do it right)
src = open('src/features/cbt-engine/TestEngine.jsx').read()
bad = """  isGuest = false,
  onRequireSignIn,
  guestAction,
  onGuestActionConsumed
}) {
}) {"""
if bad in src:
    src = src.replace(bad, "}) {")
    open('src/features/cbt-engine/TestEngine.jsx', 'w').write(src)
    applied.append('TestEngine.jsx :: props fixed')

patch('src/features/cbt-engine/TestEngine.jsx', [
    ("""  const requestSubmit = useCallback(() => {
    if (isGuest) {
      const snapshot = persistActiveSnapshotNow();
      setShowSubmitModal(false);
      onRequireSignIn?.({ action: 'submit', snapshot });
      showToast?.('Sign in to save your score and unlock full analysis.', 'info');
      return;
    }
    setShowSubmitModal(true);
  }, [isGuest, onRequireSignIn, persistActiveSnapshotNow, showToast]);""",
"""  const requestSubmit = useCallback(() => {
    setShowSubmitModal(true);
  }, []);""", 'requestSubmit'),
    ("""      if (rem <= 0) {
        if (isGuest) {
          if (!guestExpiryPromptedRef.current) {
            guestExpiryPromptedRef.current = true;
            requestSubmit();
          }
        } else {
          finalizeSubmit();
        }
      }""",
"""      if (rem <= 0) {
        finalizeSubmit();
      }""", 'timer guest branch'),
    ("  }, [mode, showStartBrief, finalizeSubmit, isGuest, requestSubmit]);",
     "  }, [mode, showStartBrief, finalizeSubmit]);", 'timer deps'),
], cuts=[
    ('  const consumedGuestActionRef = useRef(null);', '  }, [finalizeSubmit, guestAction, onGuestActionConsumed]);', 'guest action effect+refs'),
])

# ============================== ReviseSuperHub.jsx ==============================
patch('src/features/revise/ReviseSuperHub.jsx', [
    ("""  isGuest = false,
  onRequireSignIn
}) {""", "}) {", 'revise props'),
    ("""                {isGuest ? (
                  <button
                    type="button"
                    onClick={() => onRequireSignIn?.({ action: 'mistakes' })}
                    className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full rk-caption font-bold flex items-center gap-1.5"
                  >
                    <Cloud size={14} />
                    <span>Sync Vault</span>
                  </button>
                ) : (
                  <span className="rk-pill-mint min-h-[36px] px-3 rounded-full rk-caption font-bold inline-flex items-center gap-1.5">
                    <Cloud size={13} />
                    <span>Cloud synced</span>
                  </span>
                )}""",
"""                <span className="rk-pill-mint min-h-[36px] px-3 rounded-full rk-caption font-bold inline-flex items-center gap-1.5">
                  <Cloud size={13} />
                  <span>Cloud synced</span>
                </span>""", 'revise cloud pill'),
])

# ============================== ProfileAndRevise.jsx ==============================
patch('src/ultra/ProfileAndRevise.jsx', [
    ("""  isGuest = false,
  onSignIn,
  isInAppBrowser = false,""",
"""  isInAppBrowser = false,""", 'profile guest props'),
    ("""  onOpenLeaderboard,
  onOpenPassModal,
  onOpenLegal,""",
"""  onOpenLeaderboard,
  onOpenLegal,""", 'profile pass prop'),
    ("""  const settingsRows = [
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
""",
"""  const settingsRows = [
    {
      icon: Target,
      label: 'Target Exam Pass',
      value: targetExam?.name || 'Select Exam',
      onClick: onOpenTargetPicker
    },
    {
      icon: MessageCircle,
      label: 'WhatsApp Number',
      value: appState.whatsappNumber || 'Add (optional)',
      onClick: () => {
        setWhatsappDraft(appState.whatsappNumber || '');
        setWhatsappEdit(true);
      }
    },
""", 'settings rows'),
    ("""              <span className="w-8 h-8 rounded-rk-sm pill-coral flex items-center justify-center">
                {isGuest ? <LogIn size={15} /> : <LogOut size={15} />}
              </span>
              <span className="text-sm font-bold text-[var(--rk-danger-ink)]">{isGuest ? 'Sign In & Save Progress' : 'Sign Out'}</span>""",
"""              <span className="w-8 h-8 rounded-rk-sm pill-coral flex items-center justify-center">
                <LogOut size={15} />
              </span>
              <span className="text-sm font-bold text-[var(--rk-danger-ink)]">Sign Out</span>""", 'signout row'),
])

# ============================== HomeDashboard.jsx ==============================
patch('src/ultra/HomeDashboard.jsx', [
    ("""  const {
    INITIAL_GK_CAPSULES,
    getLocalDateKey,""",
"""  const {
    getLocalDateKey,""", 'helpers GK'),
    ("""    dailyGoals = [],
    streakDays = 0,
    gkCapsules = INITIAL_GK_CAPSULES,
    examDates = {}
  } = appState;
  const [gkIndex, setGkIndex] = useState(0);
""",
"""    dailyGoals = [],
    streakDays = 0,
    examDates = {}
  } = appState;
""", 'gk state'),
    ("""  const capsuleCount = Array.isArray(gkCapsules) ? gkCapsules.length : 0;
  const currentGk = capsuleCount > 0 ? gkCapsules[gkIndex % capsuleCount] : null;
""", "", 'gk derived'),
    ("import { AtmosphericQuoteCard } from './WarPrimitives';\n", "", 'AQ import'),
], cuts=[
    ('      {currentGk && (', '      )}', 'gk render block'),
])

# ============================== HomeComponents.jsx ==============================
patch('src/ultra/HomeComponents.jsx', [
    ("  const first = typeof raw === 'string' && raw && raw.toLowerCase() !== 'guest' ? raw : 'Aspirant';",
     "  const first = typeof raw === 'string' && raw ? raw : 'Aspirant';", 'greeting'),
])

# ============================== sessionSafety.js ==============================
patch('src/shared/sessionSafety.js', [
    ("  const emailDisplay = safeStr(user?.email) || 'Guest Mode';",
     "  const emailDisplay = safeStr(user?.email) || 'Aspirant';", 'email fallback'),
])

# ============================== backend.js ==============================
patch('src/services/backend.js', [
    ("const GUEST_ID_KEY = 'rankvolt_guest_id_v1';\nconst GUEST_HANDOFF_KEY = 'rankvolt_guest_handoff_v1';\n", "", 'guest keys'),
    ("    return Boolean(user && !user.isDemo && !user.isGuest && isOwnerEmail(user.email));",
     "    return Boolean(user && isOwnerEmail(user.email));", 'isOwner'),
    ("    if (!client || !uid || uid.startsWith('demo_')) return { status: 'not_found', data: null };",
     "    if (!client || !uid) return { status: 'not_found', data: null };", 'guard1'),
    ("    if (!uid || uid.startsWith('demo_')) return false;",
     "    if (!uid) return false;", 'guard2', 2),
    ("    if (!client || !uid || uid.startsWith('demo_')) return false;",
     "    if (!client || !uid) return false;", 'guard3'),
], cuts=[
    ('  buildGuestUser() {', '  async signInWithGoogle() {', 'guest/demo methods', False),
])

# ============================== lazyScreens.jsx ==============================
patch('src/app/lazyScreens.jsx', [
    ("""export const GuestAuthSheet = withSuspense(
  named(() => import('../ultra/GuestAuthSheet.jsx'), 'GuestAuthSheet'),
  noFallback
);
""", "", 'GuestAuthSheet export'),
    ("""// Heavy full screens
export const TestEngineScreen = withSuspense(""",
"""// Heavy full screens
export const UltraHomeDashboard = withSuspense(
  named(() => import('../ultra/HomeDashboard.jsx'), 'UltraHomeDashboard'),
  <ScreenFallback />
);
export const TestEngineScreen = withSuspense(""", 'lazy HomeDashboard'),
])

# ============================== App.jsx: lazy HomeDashboard ==============================
patch('App.jsx', [
    ("import { UltraHomeDashboard } from './src/ultra/HomeDashboard';\n", "", 'static HD import'),
    ("""import {
  UltraExamsDirectory,""",
"""import {
  UltraHomeDashboard,
  UltraExamsDirectory,""", 'lazy HD import'),
])

# ============================== OwnerAdminStudio.jsx ==============================
patch('src/features/admin/OwnerAdminStudio.jsx', [
    ("""  const {
    INITIAL_GK_CAPSULES = [],
    INITIAL_EXAMS = [],
    INITIAL_TESTS = [],
    INITIAL_NOTES = [],
    EXAM_CHAPTER_REGISTRY = {},
    SAMPLE_CHAPTER_5SET_BUNDLE = {},
    SAMPLE_TEST_JSON = {},
    SAMPLE_NOTE_JSON = {},
    validateTestJson,""",
"""  const {
    INITIAL_EXAMS = [],
    EXAM_CHAPTER_REGISTRY = {},
    validateTestJson,""", 'adminData destructure'),
    ("""                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_CHAPTER_5SET_BUNDLE, null, 2));
                      }}
                      className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <FileJson size={13} className="text-blue-600" />
                      <span>Load 5-Set Sample</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_TEST_JSON, null, 2));
                      }}
                      className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold"
                    >
                      Single Sample
                    </button>
""", "", 'sample buttons'),
    ("""                  <button type="button" onClick={() => setNoteJsonText(JSON.stringify(SAMPLE_NOTE_JSON, null, 2))} className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5">
                    <FileJson size={13} className="text-blue-600" /><span>Load Sample</span>
                  </button>
""", "", 'note sample button'),
], cuts=[
    ('  const handleUploadStarterSeedToCloud = async () => {', '  const handleImportBackup = (file) => {', 'seed upload fn', False),
    ('          <div className="rk-surface p-5 flex flex-wrap items-center justify-between gap-3">\n            <div>\n              <div className="flex items-center gap-2">\n                <h3 className="text-base font-extrabold">Cloud Starter Seed Sync</h3>', '          <div className="rk-surface p-5 flex flex-wrap items-center justify-between gap-3">\n            <div>\n              <h3 className="text-base font-extrabold">Full Platform Backup</h3>', 'seed card', False),
    ('          <div className="navy-card p-5 space-y-3">\n            <h3 className="text-sm font-extrabold text-sky-300 uppercase tracking-wider">Most Requested Exams (Coming Soon)</h3>', '        </div>\n      )}', 'votes card', False),
])

print(f'APPLIED {len(applied)}:')
for a in applied:
    print(' +', a)
if failed:
    print(f'FAILED {len(failed)}:')
    for f in failed:
        print(' !', f)
    sys.exit(1)
print('ALL FILES PATCHED')
