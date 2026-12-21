# RankVolt v2 — Redesign Blueprint & Living Tracker

> **Brand:** RankVolt · **Positioning:** India's cleanest, fastest Defence & Aviation
> Officer Exam Prep App (AAI JE ATC · AFCAT · ICG AC · UPSC CDS · UPSC NDA).
> **Scope lock:** the 5 exams only. No NEET/JEE/SSC/Banking/Railways anywhere in v2.

---

## 0. Document control

| Item | Value |
|---|---|
| **Current phase** | **Phase 5 — Final hardening + QA (complete). Pre-merge: NO merge without owner go-ahead** |
| **Status** | ⏸️ **STOPPED — all migrations applied+verified; Phase 5 QA passed; awaiting owner's final merge go-ahead** |
| Repo | `uncappedindian15-pixel/rankos-app` |
| Working branch (this session) | `arena/7e5ae161-rankos-app`, branched from `53a8edc` (`main`) |
| Base commit audited | `53a8edc` (plus read-only live-state checks, see §3) |
| Production DB | Supabase Free project **`rankvolt`** (`ap-south-1`/Mumbai, PG 17, `ACTIVE_HEALTHY`) — **read-only inspected; nothing modified** |
| Owner Admin (locked) | `pushpendrasinghnitharwal@gmail.com` (`OWNER_EMAIL` in `src/lib/supabase.ts`, `is_admin()` in Postgres — already consistent) |

**Branch guardrail (read before Phase 1).** The owner asked for a fresh
`redesign/rankvolt-v2` branch and "never merge to `main` without explicit approval".
This Arena session is pinned to `arena/7e5ae161-rankos-app` and cannot switch/create
branches, so **all v2 work will land here as regular commits**; nothing is merged to
`main`, pushed to production, or applied to live Supabase without the owner's explicit
per-phase approval. If the owner wants the literal `redesign/rankvolt-v2` branch name,
that needs a separate session/landing step before Phase 1 code starts. *(Decision D0.)*

**Hard rules honoured so far:** Phase 0 = audit + this file only. No app code changed,
no Supabase writes, no merges, no production deploys in this phase.

---

## 1. Verified stack (audited, not assumed)

| Layer | Reality in repo |
|---|---|
| Framework | React 18.3.1 + Vite 6.4, JSX (no TSX app code), PWA (`sw.js`, `manifest.json`, `public/preboot.js`) |
| Styling | Tailwind 3.4 (`darkMode: 'class'`) + CSS variables `--rk-*` (401 references in `index.css` alone) |
| Motion | `framer-motion` 11 via `LazyMotion`/`domAnimation` in `main.jsx` (already the light way) |
| Icons | `lucide-react` (manual chunk `icons-*.js`) |
| Math | **KaTeX is NOT an npm dependency.** `src/shared/content.jsx` lazy-loads `katex@0.16.11` JS+CSS from `cdn.jsdelivr.net` at first `$…$` render. CSP in `vercel.json` already allows jsDelivr. *(Decision D2.)* |
| Backend | Supabase JS v2 (`@supabase/supabase-js`), anon/publishable key only in browser — **no `service_role` anywhere in frontend** (verified) |
| Offline | IndexedDB wrapper `src/lib/idbCache.ts` — versioned `{version, data}` entries in DB `rankvolt-cache`, localStorage fallback |
| Fonts | `@fontsource/*` self-hosted (Plus Jakarta Sans, Space Grotesk, JetBrains Mono, Instrument Serif, Noto Sans Devanagari) |
| Push | OneSignal v16 lazy-injected from `App.jsx` + `OneSignalSDKWorker.js` *(Decision D3: keep or strip)* |
| Tests | `npm test` = Node test runner (`tests/*.test.js`, 11 tests) + Vitest/jsdom (`tests/appRendering.test.jsx`, 2 tests) |
| Lint | ESLint 9 flat config (`eslint.config.js`), `no-undef: error` |
| CI | GitHub Actions keep-alive only (`.github/workflows/supabase-keepalive.yml`, every 3 days) |
| Hosting | Vercel SPA (`vercel.json`: SPA rewrite + strict CSP/HSTS headers) |
| Payments plumbing | CSP already permits Razorpay checkout frames/scripts; **no Razorpay code exists yet** (`.env.example` has `VITE_RAZORPAY_KEY_ID` placeholder) |

Local files live at repo **root** (Vite root): `App.jsx` (266 KB), `main.jsx`,
`index.css`, `index.html`, `sw.js`, `manifest.json`. Phase 1 moves app code under
`src/` while keeping `index.html` at root.

---

## 2. Phase 0 QA gate — measured results (2026-12-21, this machine)

Fresh `npm ci` → lint → test → build. **No changes were made to source to get these.**

| Gate | Result | Detail |
|---|---|---|
| ESLint (`no-undef` across `src/`) | ⚠️ **2 errors / 406 warnings** (408 problems) | **Zero `no-undef` in real app code.** The 2 errors are config artefacts: (1) `OneSignalSDKWorker.js` — `importScripts is not defined` (service-worker globals missing from flat config); (2) `tests/appRendering.test.jsx` — `Definition for rule 'import/first' was not found` (stale eslint-disable for a plugin that isn't installed). 406 warnings are overwhelmingly `no-unused-vars` in `src/ultra/*` + `App.jsx`. |
| `npm test` | ✅ **13/13 pass** | Node suite 11/11; Vitest 2/2: logged-out → login screen only (no guest/dashboard), logged-in + **empty DB** → every tab renders with **zero ErrorBoundary crashes**. Two harmless React DOM warnings (`stroke-width`/`stroke-linejoin` attributes in preboot SVG). |
| `npm run build` | ✅ **passes in 5.6 s** | Entry `index-*.js` **264.7 KB / 75.8 KB gz** · `supabase-*.js` 232.7 KB / 60.8 gz · `vendor` (React) 134.7 / 43.2 gz · `motion` 81.5 / 29.0 gz · lazy `OwnerAdminStudio` 55.0 KB, `TestEngine` 36.3 KB, `Scorecard` 24.4 KB · CSS 98.2 KB / 19.9 gz. ~35 font files emitted (woff+woff2 pairs; browsers fetch woff2 only). |
| Mobile 360–390 px + light/dark | ⏸️ **Deferred to Phase 1** | Cannot meaningfully sign off the *new* Soft-UI until it exists. Existing mitigations noted: viewport-rescue reload in `main.jsx`, min 44 px targets, `viewport-fit=cover`, preboot splash. Phase 1 gate adds explicit 360 px overflow + contrast checks per screen. |

**Phase 1 lint exit criteria:** ESLint **0 errors** (fix worker globals + stale disable
comment in config), warnings burned down as dead files are deleted. Build budget:
entry JS ≤ 200 KB gz by end of Phase 5, no regression vs today's ~280 KB total gz JS.

---

## 3. Live Supabase audit (read-only — zero writes performed)

Project `rankvolt` (`abqhlzkrbrgoyzsbmwel`, Mumbai, Free). Public schema today:

| Table | Columns (essentials) | Notes |
|---|---|---|
| `profiles` | `id` (=auth uid), `email`, `full_name`, `avatar_id`, `selected_exam`, `whatsapp_number`, `total_xp`, `badges jsonb` | RLS: own insert/select/update |
| `tests` | `id`, `slug` unique, `title`, `exam_id`, `category`, `subject`, `chapter`, `shift_label`, `year`, `duration_mins`, `total_questions`, `positive_marks`, `negative_marks`, `sections_meta jsonb`, `version`, `is_published` | **0 rows at audit time** |
| `test_payloads` | `test_id` PK/FK, `questions_json jsonb`, `updated_at` | Questions live here, fetched on demand, IDB-cached by `version` |
| `notes` | `id`, `slug`, `exam_id`, `subject`, `chapter`, `title`, `content_json jsonb`, `version`, `is_published` | **0 rows at audit time** |
| `attempts` | `id`, `user_id`, `test_id`, `status`, `score`, `max_score`, `accuracy`, `correct/wrong/unattempted_count`, `time_taken_sec`, `remaining_sec`, `answers_json jsonb`, `completed_at` | Answers+per-question times stored inside `answers_json` |
| `mistake_vault` | `id`, `user_id`, `test_id`, `question_key`, `exam_id`, `subject`, `chapter`, `question_snapshot jsonb`, `is_mastered` | unique `(user_id, question_key)` upsert used by app |

Functions: `get_leaderboard(exam_filter, max_rows)` (SECURITY DEFINER, **XP-ordered —
not score/rank based**), `handle_new_user()`, `is_admin()` (JWT email == owner),
`set_updated_at()`. RLS: 14 policies; admin = owner email; students read published
tests/notes/payloads, own attempts/mistakes/profile only.

**Consequences:** (a) catalog is **empty**, so the 5-exam lock-down needs **no legacy-row
cleanup in production** (code-side registries are the problem, see §5); (b) every v2
schema change can be purely **additive**; (c) `selected_exam` is free text — existing
profiles may hold legacy slugs (e.g. `ssc-cgl`); Phase 1 app logic must force a fresh
5-exam pick for non-v2 values instead of auto-mapping silently. *(Decision D6.)*

---

## 4. Codebase anatomy (what actually exists today)

### 4.1 `App.jsx` — 5,528 lines, ~266 KB (the monolith)

One file owns: the **28-exam registry** (`INITIAL_EXAMS`, lines ~764–799) and
`EXAM_CATEGORIES` incl. *Medical & Engg / SSC / Banking / Railways*; the
**`EXAM_MARKING_SCHEMES`** table for all 28 exams; the **AAI-only chapter registry**
(`EXAM_CHAPTER_REGISTRY` — 83 chapters, only `aai-je-atc` key exists); AI prompt
builders + JSON validators for tests/notes; the giant **`ExamDetailScreen`**
(~lines 3998→EOF: Chapters | PYQs | Full Mocks segments, subject/chapter drill-downs,
notes reader); the main `App` shell (auth gate, nav state machine `activeTab /
specialView / selectedExamId / examInnerTab`, onboarding gate, OneSignal init,
local-state persistence `rankvolt_prod_state_v1`); gamification-flavoured widgets
(RankJourney, confetti, character avatars incl. `chai_panda`…); and legacy-exam
copy throughout (legal modal, meta strings, "Govt, NEET & JEE" labels).

### 4.2 `src/ultra/` — 17 files, ~7,100 lines (heavy-motion arcade layer)

| File | Lines | Verdict for v2 |
|---|---|---|
| `AuthAndOnboarding.jsx` | 486 | **Rewrite** (Phase 1 login + exam picker; behaviour is right — hard Google gate, no auto-select — skin is not) |
| `NavigationShell.jsx` | 657 | **Rewrite** (Phase 1 bottom dock + top bar in Soft-UI) |
| `motion.jsx` | 922 | **Salvage primitives only** (progress ring, empty state); rest deleted. Replace most motion with CSS (transform/opacity only) |
| `sound.js` | 119 | Keep tiny tick/chime util or drop — *owner call, cheap either way* |
| `HomeDashboard.jsx` | 395 | **Rewrite** → Mission Cockpit (Phase 1) |
| `ExamsExperience.jsx` | 250 | **Delete** → replaced by 5-exam switcher + study screens |
| `ArcadeAndFocus.jsx` | 922 | **Delete** (Speed Blitz, Focus/Pomodoro, leaderboard screen) — out of scope clutter |
| `CollectorOverlays.jsx` | 424 | **Delete** (avatar showcase, trophy collectors) → one simple toast/confirm (Phase 1 shell) |
| `CommandPalette.jsx` | 334 | **Delete** (desktop power-toy; zero value on budget Android) |
| `WarPrimitives.jsx` | 663 | **Delete** (war/arcade primitives) |
| `ProfileAndRevise.jsx` | 541 | **Salvage** profile bits into new shell/profile (Phase 3); delete as-is |
| `HomeComponents.jsx` | 154 | Salvage `CatalogEmptyState` pattern into design-system empty state |
| `ExamCockpitCard.jsx` | 137 | Rewrite as exam card (Phase 1/2) |
| `StudyHeatmap.jsx` | 235 | Delete in v2 (or fold a tiny streak strip into Progress, Phase 3) |
| `BrowserEnvBanner.jsx` / `NetworkStatus.jsx` / `InstallBottomSheet.jsx` | 51/44/93 | Keep concepts, rewrite minimal in shell (Phase 1) |

### 4.3 `src/features/` — the salvageable core (keep & evolve)

| File | Lines | State today |
|---|---|---|
| `cbt-engine/TestEngine.jsx` (+ `QuestionPalette`, `StopwatchPill`) | 1,218 | **Strong bones:** option **deselect** on re-tap ✅, Eng⇄Hin toggle ✅, Mark-for-Review ✅, palette ✅, resume via `resumeData` + end-time ref (drift-resistant pattern) ✅, per-question timing ✅. Missing: report-typo, bookmark-in-exam, timed-sprint/practice distinction polish. **Evolve in Phase 3, don't rewrite.** |
| `scorecard/Scorecard.jsx` | 862 | Subject time/accuracy breakdown ✅, filters (All/Correct/Wrong/Skipped/Slowest) partially ✅. **Rank is fake** — percentile estimated from score bands ("99th %ile est."). No You-vs-Avg-vs-Topper, no cutoff bar, no time buckets, no weak-chapter deep links, no Grid/List toggle, no question reattempt. **Major upgrade Phase 3.** |
| `revise/ReviseSuperHub.jsx` | 615 | Mistake Vault queue ✅ (auto-filled from wrong answers, synced to `mistake_vault`), 3D flip flashcards ✅ (swipe + Got It / Review Again) — **but cards are derived from notes, not real decks**; no server mastery. **Evolve Phase 2/3.** |
| `admin/OwnerAdminStudio.jsx` | 1,636 | Paste + file-upload JSON deployer for **tests & notes only**, strict validation (validators live in `App.jsx`, keyed to 28 exams), live preview, publish/unpublish, bulk delete, JSON export, users CSV, `version` bump on publish ✅. Missing: drag-drop, flashcards/PYQ/mock as first-class types, `is_free`, Pass Manager, Reports queue. **Modularise Phase 4.** |
| `progress/ProgressHub.jsx` | 476 | Charts hub — fold into Phase 3 analytics/profile. |

### 4.4 Data & shared layer (keep, split, extend)

- `src/services/backend.js` (945 lines): `authService`/`dbService` facade over the 6
  tables; `mapTestRow/mapNoteRow/mapAttemptRow`; `beginAttempt` reuses the open
  `in_progress` row (resume-safe ✅); `completeAttempt` writes score+times into
  `attempts.answers_json`; leaderboard via `get_leaderboard` RPC. No `block_number`,
  `is_free`, `is_first_attempt`, pass or report concepts exist **anywhere** (grep-verified).
- `src/lib/supabase.ts` (226): Google OAuth (`redirectTo: location.origin`), profile
  helpers, `EXAM_PICKER_OPTIONS` lists **16 exams** (NEET, JEE, SSC, Banking, CTET,
  UPSC CSE…) — must become the 5. `needsExamPicker()` correctly never auto-selects ✅.
- `src/lib/idbCache.ts` (246): versioned IDB cache ✅ — extend keys for decks/pass.
- `src/shared/content.jsx`: bilingual text + KaTeX lazy renderer ✅. `src/app/lazyScreens.jsx`:
  route-level code-splitting ✅ (keep pattern). `src/app/AppStateContext.jsx`: thin ✅.
- `src/services/offlineCache.js` + `router.js`: keep router; merge offlineCache into
  idbCache usage during Phase 2 tidy.

### 4.5 Assets & branding debt

- `public/avatars/` (12 webp, incl. **`doctor-in-making.webp`**) + `public/art/`
  (6 "nova/platinum" webp) ≈ 484 KB, **all precached by `sw.js`** (`rankvolt-v3`).
  Prime Phase 1 deletion candidates (precache bloat hurts first paint on 2G/3G).
- `manifest.json`, `index.html`, `sw.js`, `.env.example` still brand RankVolt as
  *"Govt Exams, NEET & JEE Prep"* / SSC-SBI-RRB. Phase 1 copy rewrite (non-functional,
  safe): *"Defence & Aviation Officer Exams — AAI JE, AFCAT, ICG AC, CDS, NDA"*.
- Three overlapping CSS layers today: `index.css` (1,271 lines) + `tokens.css` (97) +
  `soft-theme.css` (298, maps `--ds-*`→`--rk-*` under `data-accent="soft"`). Phase 1
  unifies into **one** token file + Soft-UI utility layer; `--rk-*` names retained
  during migration to minimise churn in salvaged components.

---

## 5. Product gaps vs the v2 spec (gap register)

| # | Spec requirement | Today | Phase |
|---|---|---|---|
| G1 | 5 exams only | 28-exam registry everywhere (App, picker, marking, categories, manifest/meta, prompts, `EXAM_PICKER_OPTIONS`) | 1 |
| G2 | Exact marking per exam/paper | AAI +1/0 ✅, AFCAT +3/−1 ✅, CDS +1/−0.33 ✅-ish, NDA-Maths +2.5/−0.83 ✅-ish — **but ICG (CGCAT) is missing → falls back to +1/0 (wrong; spec +4/−1)**; NDA-GAT +4/−1.33 & CDS per-paper values don't exist at exam level | 1 (registry) + 2/3 (per-test `sections_meta` authoritative) |
| G3 | Chapter-wise 20-Q blocks (mastery ladder) | AAI "5-Set × 20Q" ladder exists for **AAI only**; no `block_number` column; other 4 exams have no syllabus registry at all | 2 |
| G4 | Practice (instant solution) vs Timed Sprint modes | TestEngine has modes plumbing (`practice`/`timed`) but no chapter-block mastery UX | 2/3 |
| G5 | PYQ Vault (year/shift full + subject-wise) | Sorting/tag helpers exist (`parseShiftMeta`, subject-wise detection); needs vault UX hardening + `content_type` clarity | 2 |
| G6 | Full-length CBT mocks (TCS-iON grade) | Engine exists (see §4.3); report-typo + bookmark missing; timer needs drift-proof audit | 3 |
| G7 | Short Notes + KaTeX + "Mark Revised" | Notes reader inside `ExamDetailScreen`; IDB-cached ✅; **no revised/mastered state** (local or server) | 2 |
| G8 | Flashcard decks (Formulas/Vocab/GK) + mastery loop | Cards derived from notes; no decks table, no persisted mastery | 2 (deck read path) + 3 (progress sync) |
| G9 | Real 1st-attempt AIR rank & percentile | **Fake band estimates** in Scorecard; leaderboard is XP-based | 3 |
| G10 | Deep scorecard (vs Avg/Topper, cutoff bar, time buckets, radar→weak blocks, filtered solutions grid/list, question reattempt) | Partial (subject breakdown + basic filters only) | 3 |
| G11 | Auto Mistake Vault → Revise Hub | Works (wrong+bookmarked flow, `mistake_vault` sync) — keep, polish | 3 |
| G12 | RankVolt Pass ₹99/₹249, freemium `is_free`, Beta/UPI/Razorpay modes | **Nothing exists** (no table, no gating, no UI) | 4 |
| G13 | Admin Studio 2.0 (5 content types, drag-drop, Pass Manager, Reports) | Tests+notes only; no pass/reports | 4 |
| G14 | Report question typo (student→admin queue) | Missing end-to-end | 3 (button) + 4 (queue) |

---

## 6. Target architecture & folder structure (Phase 1+)

Design rules: one exam registry as single source of truth; `App.jsx` shell < ~300 lines;
features own their data calls; CSS = one design system; heavy screens stay lazy.

```
index.html                     (stays at root; title/meta/PWA copy → 5 exams)
src/
  main.jsx                     (slim: fonts, ErrorBoundary → own file, SW register)
  app/
    App.jsx                    (shell: auth gate → onboarding | cockpit; <300 lines)
    router.js                  (existing hash/query router, extended)
    lazyScreens.jsx            (existing pattern, re-pointed)
    providers/                 AuthProvider · ExamProvider · PassProvider (phase-wise)
  core/
    exams.js                   ★ THE 5-EXAM REGISTRY (only place exams are defined)
    syllabi/                   aai-je-atc.js · afcat.js · icg-cgcat.js ·
                               upsc-cds.js · upsc-nda.js (subjects→chapters→blocks)
    marking.js                 getEffectiveMarking (per-paper aware)
    config.js                  PASS_CONFIG { price3m: 99, price1y: 249,
                                             mode: 'beta'|'manual_upi'|'razorpay' }
    session.js                 login persistence + safety (from sessionSafety)
  data/
    supabase.ts                (kept; picker trimmed to 5 via core/exams.js)
    idbCache.ts                (kept; + deck/pass cache keys)
    tests.js                   catalog + payload fetch (versioned IDB)
    notes.js  decks.js  attempts.js  mistakes.js
    leaderboard.js             (1st-attempt RPCs, Phase 3)
    pass.js                    (Phase 4)   reports.js (Phase 3/4)   admin.js (Phase 4)
    backend.js                 (compatibility facade during migration, deleted by Phase 4)
  design-system/
    tokens.css                 (★ unified Light+Dark tokens; replaces 3-layer stack)
    soft-ui.css                (Neumorphism 2.0: raised/inset/pressed surfaces)
    primitives.jsx             (Button, Surface, Chip, Sheet, Skeleton, EmptyState…)
    RichMathText               (KaTeX renderer — from shared/content.jsx)
  features/
    auth/        LoginScreen · ExamPicker (no auto-select, ever)
    home/        MissionCockpit (5-exam switcher, continue-study, today's target)
    study/       BlockList (20-Q ladder+mastery) · PyqVault · MockList ·
                 NotesViewer ("Mark Revised") · Flashcards (3D flip, SR loop)
    exam/        TestEngine (evolved) · QuestionPalette · ExamClock (drift-proof)
    analytics/   Scorecard (deep) · MistakeVault/ReviseHub · ProgressHub
    pass/        PassPage · PaywallGate (is_free-aware) · ManualUpiFlow
    admin/       StudioShell · Deployer (5 types) · ContentManager ·
                 PassManager · ReportsQueue
  shared/        sessionSafety · testUtils · format helpers (kept)
public/          art/avatars pruned (Phase 1 decision D4); preboot.js kept
tests/           existing suites + per-phase additions (empty-DB render per exam/tab)
supabase/migrations/   ★ versioned SQL in repo; applied ONLY after owner approval
REDESIGN.md      (this file — living tracker, updated every phase)
```

Migration safety: salvaged components keep `--rk-*` variable names until their feature
phase rewrites them, so tokens.css can carry both old aliases and new Soft-UI tokens
without a big-bang break. `backend.js` facade stays until `data/*.js` services cover
all call sites feature-by-feature.

---

## 7. The 5 exams — canonical registry spec (Phase 1 implements exactly this)

Slugs preserved from today (DB compatibility). Marking at **paper** level; the stored
per-test `positive_marks`/`negative_marks` + `sections_meta` remain authoritative when
present, registry is the fallback.

| Slug | Exam | Papers (Qs · mins · marking) |
|---|---|---|
| `aai-je-atc` | AAI JE (ATC) — Junior Executive (Air Traffic Control) | Single paper · 120 Qs · 120 min · **+1 / 0** |
| `afcat` | AFCAT — Air Force Common Admission Test | Single paper · 100 Qs · 120 min · **+3 / −1** |
| `icg-cgcat` | ICG AC (CGCAT) — Assistant Commandant | Single paper · 100 Qs · 120 min · **+4 / −1** |
| `upsc-cds` | UPSC CDS (IMA/INA/AFA + OTA tracks) | English 120 · GK 120 · Elementary Maths 100 · 120 min each · **+1 / −⅓ per paper** (OTA: Eng+GK only) |
| `upsc-nda` | UPSC NDA & NA | Maths 120 · 150 min · **+2.5 / −0.83**; GAT 150 · 150 min · **+4 / −1.33** |

Syllabus registries for AFCAT / ICG / CDS / NDA must be drafted in Phase 2 from the
latest official notifications (marked **DRAFT — owner to confirm** before content
production); AAI's existing 83-chapter registry is carried over as-is.

---

## 8. Additive Supabase plan (DRAFT SQL — nothing applied without approval)

Free-plan safe: no new extensions, no realtime/storage buckets, indexes only where
queries filter. Each item ships as a dated file in `supabase/migrations/` and is
applied via the connector only after the owner approves that phase.

> **✅ APPLIED 2026-12-21 (owner-approved, Phase 2→3 gate):**
> `20261221101606 phase2_81_tests_block_freemium_columns` ·
> `20261221101612 phase2_83_flashcard_decks_progress` ·
> `20261221101624 phase2_notes_freemium_progress`.
> Verified live: `tests` +6 columns & 2 indexes; `notes.is_free`;
> `note_progress` (RLS on, 1 policy), `flashcard_decks` (RLS on, 2 policies),
> `flashcard_progress` (RLS on, 1 policy) — all checks via `pg_class`/`pg_policies`.
> **✅ ALSO APPLIED 2026-12-21 (owner-approved, Phase 3→4 gate):**
> `20261221102839 phase3_84_attempts_first_attempt_flags` ·
> `20261221102845 phase3_85_rank_rpc_privacy_safe` ·
> `20261221102852 phase3_87_question_reports` (incl. admin DELETE policy).
> Verified live: attempts flag columns=2 · RPCs+`is_admin()`=3, both RPCs pinned
> `search_path=public` · `question_reports` RLS on, 4 policies, 10 cols.
> §8.6 / §8.8 below remain **DRAFT — not applied** (Phase 4 approval gate).

### 8.1 `tests` — block ladder, freemium, benchmarks (Phase 2 + 4)
```sql
alter table public.tests
  add column if not exists content_type text not null default 'mock_full'
    check (content_type in ('block','pyq_full','pyq_subject','mock_full')),
  add column if not exists block_number int,              -- 1..5 within a chapter (20-Q ladder)
  add column if not exists paper text,                    -- 'nda-maths'|'nda-gat'|'cds-eng'|… (null = single-paper exam)
  add column if not exists track text,                    -- 'ima'|'ota'|… (CDS; else null)
  add column if not exists is_free boolean not null default false,
  add column if not exists cutoff_benchmark numeric;      -- reference cutoff for scorecard bar (nullable)
create index if not exists tests_exam_block_idx
  on public.tests (exam_id, content_type, subject, chapter, block_number);
create index if not exists tests_exam_published_idx
  on public.tests (exam_id, is_published);
-- Phase 4 (separate migration, after confirming zero legacy rows):
-- alter table public.tests add constraint tests_exam_lock
--   check (exam_id in ('aai-je-atc','afcat','icg-cgcat','upsc-cds','upsc-nda'));
```

### 8.2 `notes` — freemium + revised state (Phase 2/4)
```sql
alter table public.notes add column if not exists is_free boolean not null default false;
create table if not exists public.note_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid not null references public.notes(id) on delete cascade,
  revised_at timestamptz not null default now(),
  primary key (user_id, note_id));
alter table public.note_progress enable row level security;
drop policy if exists note_progress_own_all on public.note_progress;
create policy note_progress_own_all on public.note_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- notes.is_free needs no policy change: it inherits the existing notes RLS
-- (published-read for students, admin-write via is_admin()). Phase 4 gates
-- PRO notes client-side until payload RPCs land (see §8.6 note).
```

### 8.3 `flashcard_decks` + mastery (Phase 2 tables, Phase 3 sync)
```sql
create table if not exists public.flashcard_decks (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null, slug text not null,
  title text not null, subject text, category text not null default 'formula'
    check (category in ('formula','vocab','gk')),
  cards_json jsonb not null default '[]'::jsonb,   -- [{front, back}] bilingual-ready
  is_free boolean not null default false,
  is_published boolean not null default true,
  version int not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (exam_id, slug));
create table if not exists public.flashcard_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id uuid not null references public.flashcard_decks(id) on delete cascade,
  card_key text not null, status text not null check (status in ('known','again')),
  updated_at timestamptz not null default now(),
  primary key (user_id, deck_id, card_key));
alter table public.flashcard_decks enable row level security;
alter table public.flashcard_progress enable row level security;
drop policy if exists flashcard_decks_read_published on public.flashcard_decks;
create policy flashcard_decks_read_published on public.flashcard_decks
  for select using (is_published = true or is_admin());
drop policy if exists flashcard_decks_admin_write on public.flashcard_decks;
create policy flashcard_decks_admin_write on public.flashcard_decks
  for all using (is_admin()) with check (is_admin());
drop policy if exists flashcard_progress_own_all on public.flashcard_progress;
create policy flashcard_progress_own_all on public.flashcard_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

### 8.4 `attempts` — official first-attempt semantics (Phase 3)
```sql
alter table public.attempts
  add column if not exists is_first_attempt boolean not null default false,
  add column if not exists attempt_kind text not null default 'official'
    check (attempt_kind in ('official','reattempt','practice','sprint','mistake_drill'));
-- exactly one official first attempt per (user, test):
create unique index if not exists attempts_one_first_idx
  on public.attempts (user_id, test_id) where is_first_attempt;
-- Backfill A: lift flags the Phase-3 app already stores inside answers_json
-- (attemptKind / isFirstAttempt written by App.handleCompleteTest since 2026-12-21):
update public.attempts set
  is_first_attempt = coalesce((answers_json->>'isFirstAttempt')::boolean, false),
  attempt_kind = coalesce(answers_json->>'attemptKind', 'official')
where answers_json is not null;
-- Backfill B: any remaining official rows → earliest completed becomes first:
update public.attempts a set is_first_attempt = true
where a.status = 'completed' and a.attempt_kind = 'official'
  and not exists (
    select 1 from public.attempts b
    where b.user_id = a.user_id and b.test_id = a.test_id
      and b.status = 'completed' and b.attempt_kind = 'official'
      and b.created_at < a.created_at);
```
App-side rule (`data/attempts.js`): on completion, `is_first_attempt = true` only if no
prior `completed` attempt exists for that (user, test); in-exam **Question Reattempt
Mode** and unlimited retries write `attempt_kind='reattempt'` and never touch rank.
Per-question times already live in `answers_json.questionTimes` — scorecard buckets
compute client-side from them; no new columns needed for timings.

### 8.5 Privacy-safe rank RPCs (Phase 3) — replace fake estimates
```sql
-- Rank = 1st attempts ONLY. Tie-break: score desc, then lower time wins (D5).
create or replace function public.get_my_test_rank(p_test_id uuid)
returns table (my_rank int, total_1st_attempts int, percentile numeric,
               avg_score numeric, top_score numeric, avg_time_sec numeric, top_time_sec numeric)
language sql stable security definer set search_path = public as $$
  with firsts as (
    select user_id, score, time_taken_sec from public.attempts
    where test_id = p_test_id and status = 'completed' and is_first_attempt
  ), mine as (
    select score, time_taken_sec from firsts where user_id = auth.uid() limit 1
  )
  select
    case when exists (select 1 from mine)
      then (select count(*)::int + 1 from firsts, mine
              where firsts.score > mine.score
                 or (firsts.score = mine.score and firsts.time_taken_sec < mine.time_taken_sec))
      else null end as my_rank,
    (select count(*)::int from firsts) as total_1st_attempts,
    case when exists (select 1 from mine) and (select count(*) from firsts) > 0
      then round(100.0 * (select count(*) from firsts, mine where firsts.score < mine.score)
                 / (select count(*) from firsts), 2)
      else null end as percentile,
    (select round(avg(score), 2) from firsts) as avg_score,
    (select max(score) from firsts) as top_score,
    (select round(avg(time_taken_sec), 2) from firsts) as avg_time_sec,
    (select time_taken_sec from firsts order by score desc, time_taken_sec asc limit 1) as top_time_sec;
$$;
revoke all on function public.get_my_test_rank(uuid) from public;
grant execute on function public.get_my_test_rank(uuid) to authenticated;

-- Privacy-safe leaderboard: name + badge + score/time ONLY (no email/phone/ids).
create or replace function public.get_test_leaderboard(p_exam_id text, p_test_id uuid, p_limit int default 10)
returns table (rank int, full_name text, avatar_id text, score numeric,
               max_score numeric, time_taken_sec int, accuracy numeric)
language sql stable security definer set search_path = public as $$
  select row_number() over (order by a.score desc, a.time_taken_sec asc)::int as rank,
         p.full_name, p.avatar_id, a.score, a.max_score, a.time_taken_sec, a.accuracy
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  join public.tests t on t.id = a.test_id
  where a.test_id = p_test_id
    and (p_exam_id is null or t.exam_id = p_exam_id)
    and a.status = 'completed' and a.is_first_attempt
  order by a.score desc, a.time_taken_sec asc
  limit least(greatest(coalesce(p_limit, 10), 1), 100);
$$;
revoke all on function public.get_test_leaderboard(text, uuid, int) from public;
grant execute on function public.get_test_leaderboard(text, uuid, int) to authenticated;
```
Old XP-based `get_leaderboard` stays untouched until the new leaderboard UI ships
(Phase 3), then is deprecated in a follow-up migration. **Phase 2 owner note:**
since the legacy ultra Leaderboard was stripped in Phase 1, Phase 3 rebuilds a
clean Soft-UI, privacy-safe **1st-Attempt Leaderboard** inside Rank & Profile
(name + badge + score/time only — no emails, no user ids) on top of these RPCs. Tie-break = lower time wins
*(Decision D5 — owner may prefer shared ranks)*.

### 8.6 `subscriptions` — RankVolt Pass (Phase 4, pre-Razorpay)
```sql
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pass_3m','pass_1y')),
  status text not null default 'active' check (status in ('active','expired','revoked')),
  source text not null check (source in ('beta','manual_upi','admin_grant','razorpay')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  razorpay_order_id text, razorpay_payment_id text,   -- nullable until Razorpay goes live
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now());
create unique index if not exists subs_one_active_idx
  on public.subscriptions (user_id) where status = 'active';
alter table public.subscriptions enable row level security;
drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select using (auth.uid() = user_id or is_admin());
drop policy if exists subscriptions_admin_write on public.subscriptions;
create policy subscriptions_admin_write on public.subscriptions
  for all using (is_admin()) with check (is_admin());
-- Optional server-side gate helper (Phase 5 hardening, with payload RPC):
-- create function public.has_active_pass() returns boolean
--   language sql stable security definer set search_path = public as $$
--     select exists (select 1 from public.subscriptions
--       where user_id = auth.uid() and status = 'active' and ends_at > now()); $$;
```
Pricing/mode live in `core/config.js` (`PASS_CONFIG`: ₹99/3 mo, ₹249/1 yr,
`mode: 'beta' | 'manual_upi' | 'razorpay'`) — owner-editable by redeploy; a DB
`app_config` override is a Phase-4 stretch goal, not a blocker. **Enforcement note:**
`test_payloads` RLS currently lets any signed-in student fetch any published payload,
so `is_free` gating is client-side until Phase 4 adds a
`fetch_test_payload(p_test_id)` RPC that checks `is_free OR has_active_pass()` —
recommended in Phase 4 (the payload is the paid asset; metadata stays openly listable
for the storefront). Beta mode = everyone pass-active via one seeded `beta` row or a
config short-circuit; manual-UPI mode = student pays → owner 1-click grant (no
auto-reconciliation, zero AutoPay).

### 8.7 `question_reports` (Phase 3 button + Phase 4 queue)
```sql
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid references public.tests(id) on delete set null,
  question_key text not null, question_id text,
  note text, status text not null default 'open'
    check (status in ('open','resolved')),
  admin_note text, created_at timestamptz not null default now(),
  resolved_at timestamptz);
alter table public.question_reports enable row level security;
drop policy if exists question_reports_insert_own on public.question_reports;
create policy question_reports_insert_own on public.question_reports
  for insert with check (auth.uid() = user_id);
drop policy if exists question_reports_select_own on public.question_reports;
create policy question_reports_select_own on public.question_reports
  for select using (auth.uid() = user_id or is_admin());
drop policy if exists question_reports_admin_update on public.question_reports;
create policy question_reports_admin_update on public.question_reports
  for update using (is_admin()) with check (is_admin());
-- Client already sends user_id (data/rankService.js); until this migration
-- runs, reports queue safely on-device (rankvolt_question_reports_queue_v1).
```

### 8.8 `app_settings` — monetization config (Phase 4, DRAFT — not applied)
```sql
create table if not exists public.app_settings (
  key text primary key,                       -- 'pass' (single row, extensible)
  value jsonb not null default '{}'::jsonb,   -- {mode, price3m, price1y, upiId, razorpayKeyId}
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now());
alter table public.app_settings enable row level security;
drop policy if exists app_settings_read_all on public.app_settings;
create policy app_settings_read_all on public.app_settings
  for select using (true);                    -- public config (no secrets; Razorpay KEY ID is publishable)
drop policy if exists app_settings_admin_write on public.app_settings;
create policy app_settings_admin_write on public.app_settings
  for all using (is_admin()) with check (is_admin());
-- Seed (run in same approved migration):
-- insert into public.app_settings (key, value) values ('pass',
--   '{"mode":"free_beta","price3m":99,"price1y":249,"upiId":"","razorpayKeyId":""}'::jsonb)
-- on conflict (key) do nothing;
```
Client (`data/passService.js`) already reads/writes this row shape; until §8.8
lands it falls back to PASS_CONFIG + device-local override — zero behaviour change.

All migrations: `enable row level security`, `search_path` pinned on DEFINER
functions, owner-email admin via existing `is_admin()`, anon key only in frontend. ✅ Free-plan compliant.

---

## 9. Design system direction (Neumorphism 2.0 / Tactile Soft-UI)

One token file, both themes, 360 px-first. Principles locked for Phase 1:

- **Surfaces:** raised (dual soft shadow: light-grey + white) / inset-well / pressed —
  defined per theme in `soft-ui.css`; **shadows are paint-only, never animated**;
  motion = transform/opacity only (GPU, 60 fps on budget Android).
- **Type:** existing self-hosted stack kept (Plus Jakarta Sans UI, Space Grotesk display,
  JetBrains Mono numerals, Noto Devanagari for Hin). No new webfonts.
- **Targets:** ≥44 px touch, ≥4.5:1 text contrast both themes, visible `:focus-visible`
  rings, `prefers-reduced-motion` respected.
- **Exam identity:** one accent system for all 5 exams (blueprint navy + volt accent);
  per-exam hue chips only as tiny identifiers, never full reskins.
- **Dark mode:** class-based (`darkMode: 'class'` already), tokens flip centrally;
  preboot splash colours updated to match (no light-flash desktop-viewport glitch;
  existing `main.jsx` viewport-rescue + preboot retained).

---

## 10. Refined phase plan (each phase ends with the QA gate + STOP & wait)

**QA gate (every phase):** ESLint 0 errors (`no-undef` clean) · `npm test` incl.
empty-DB render across all 5 exams × all tabs, zero ErrorBoundary crashes ·
`npm run build` clean + bundle budget check · 360–390 px overflow + light/dark
contrast check on changed screens · summary → **STOP for owner approval**.

### Phase 1 — Cleanup, modular shell & Soft-UI system (Login + Mission Cockpit)
- Land `core/exams.js` (5 exams, per-paper marking incl. **ICG +4/−1 fix**), trim
  picker/marking/prompts/copy to the 5; legacy `selected_exam` → forced re-pick.
- De-bloat v1: delete `src/ultra` arcade/palette/collector/war files + unused art/
  avatars + `doctor-in-making.webp` (SW precache shrink); break `App.jsx` into
  `src/app/App.jsx` shell + providers; unify CSS → `tokens.css` + `soft-ui.css` +
  primitives; fix ESLint config (worker globals, stale disable) → 0 errors.
- Showcase: **Google Login** (hard gate, zero guest) + **Home Mission Cockpit**
  (5-exam switcher, continue-study, today's target) in Light + Dark at 360 px.
- *No Supabase migrations in Phase 1* (code-only; DB already empty & compatible).

### Phase 2 — 5-Pillar study screens
- Syllabus registries for all 5 exams (DRAFT → owner-confirmed); Chapter-Wise
  **20-Q Block ladder** (mastery states, Practice instant-solution + Timed Sprint),
  **PYQ Vault** (year/shift full + subject-wise), **Full Mock list**, **Short Notes
  viewer** (KaTeX, IDB-cached, **Mark Revised**), **3D Flip Flashcards** (real decks).
- Migrations: §8.1–8.3 (content_type/block_number/is_free columns, notes progress,
  flashcard decks) — *applied only after approval*.
- CDS marking corrected per owner Phase-2 note: English/GK **+0.833/−0.278**,
  Elementary Maths **+1/−0.333** (supersedes D7's −0.33 normalisation).

### Phase 3 — CBT engine upgrade & analytics
- TestEngine: drift-proof `ExamClock` audit, report-typo + bookmark, instant
  Eng⇄Hin, deselect, Mark-for-Review, scrollable palette, resume-safe autosave
  (already largely present — harden, don't rewrite).
- 1st-attempt rank engine (§8.4–8.5 RPCs) + deep Scorecard: You vs Avg vs Topper
  (score+time), cutoff benchmark bar, time buckets (Fast Correct / Overtime /
  Silly Mistake / Time Sink), Strong/Weak chapter radar → deep-link to weak 20-Q
  blocks, Solutions filters (Wrong/Unattempted/Bookmarked/Overtime) + Grid/List,
  **Question Reattempt Mode** (never pollutes rank). Auto Mistake Vault polish.
  Clean Soft-UI privacy-safe **1st-Attempt Leaderboard** inside Rank & Profile
  (rebuilt fresh — legacy ultra leaderboard was stripped in Phase 1).
  Migrations: §8.4–8.5 + §8.7 (reports table).

### Phase 4 — RankVolt Pass & Admin Studio 2.0
- `subscriptions` (§8.6), `PASS_CONFIG` (₹99 3-mo / ₹249 1-yr; modes beta →
  manual-UPI → Razorpay hook, zero AutoPay), `is_free` paywall gates + payload RPC.
- Admin Studio modularised: **1-Click JSON Deployer** (drag-drop + paste, strict
  validation, live preview, auto version-bump IDB refresh) for all 5 content types
  (20-Q Blocks, PYQs, Full Mocks, Short Notes, Flashcard Decks) with Free/Pro toggle;
  Content Manager (filter/publish/export/bulk-delete); **Pass Manager** (search email
  → grant/extend/revoke 3M/1Y in 1 click); Reports queue. Still locked to owner email.

### Phase 5 — Final QA, performance & merge prep
- Full regression (empty-DB + seeded-content renders, all 5 exams), 360 px/PWA
  audit, Lighthouse + bundle budgets, framer-motion/KaTeX decision cleanup,
  `backend.js` facade deletion, merge checklist → **owner's final go-ahead** before
  any merge to `main` or production promotion.

---

## 11. Decisions needed from owner (no code will pre-empt these)

| ID | Decision | Recommendation |
|---|---|---|
| D0 | Branch name `arena/…` (session-pinned) vs literal `redesign/rankvolt-v2` | Work here; create/rename at landing with your go-ahead |
| D1 | Keep `framer-motion` (LazyMotion, ~29 KB gz) or CSS-only motion | ✅ Proceeding with recommendation: kept (LazyMotion/domAnimation); re-evaluate Phase 5 |
| D2 | KaTeX via jsDelivr CDN (today) vs npm `katex` lazy chunk | Keep CDN lazy-load (zero bundle, CSP ready); npm only if offline-CDN failures observed |
| D3 | OneSignal push | ✅ **RESOLVED Phase 1: stripped completely** (worker, SDK init, CSP origins deleted) |
| D4 | Anime avatars/art | ✅ **RESOLVED Phase 1: all 12 avatars + 6 art files deleted** + removed from SW precache; replaced by SVG monograms + 6 Defence & Aviation vector badges |
| D5 | Rank tie-break: lower time wins, or shared ("122nd") ranks | Lower time wins (matches real CBT merit lists) |
| D6 | Profiles with legacy `selected_exam` (SSC/NEET/…): force re-pick vs map | Force re-pick on first v2 login (no silent mapping) |
| D7 | CDS negative: store −0.33 (current) vs −0.333… | ✅ **SUPERSEDED Phase 2 (owner): Eng/GK +0.833/−0.278, Maths +1/−0.333** |

Also confirm before Phase 2 content work: syllabus sources for AFCAT/ICG/CDS/NDA
(latest official notifications) and whether founding-offer `is_free` seed =
Block 1 + 1 mock + 1 PYQ set + starter notes/deck per exam (recommended).

---

## 13. Phase 1 completion log (2026-12-21)

**Delivered (code-only; zero Supabase changes):**

- **5-exam lock** — `src/core/exams.js` is now the single registry (papers, per-paper
  marking incl. ICG +4/−1 fix, NDA Maths +2.5/−0.83 & GAT +4/−1.33, CDS −0.33/paper,
  syllabus summaries). `core/marking.js` resolves per-test → per-paper → exam default.
  Picker (`supabase.ts`), validators (`core/contentSchemas.js`), helpers
  (`core/examHelpers.js`), duplicate marking in `testUtils.js`, manifest/index.html
  copy all trimmed to the 5. Legacy `selected_exam` slugs force a fresh pick
  (local-state sanitize + remote-profile flag + `needsExamPicker`).
- **De-bloat** — deleted `src/ultra/` (17 files), `public/art/` (6), `public/avatars/`
  (12, incl. `doctor-in-making.webp`), `OneSignalSDKWorker.js` + all OneSignal code/CSP,
  `soft-avatars.jsx`, Blitz/Focus/Leaderboard/Command-Palette surfaces and routes.
  Net: **57 files changed, +2,908 / −12,967 lines**.
- **Monolith split** — `App.jsx` (5,528 lines) → `src/app/App.jsx` (~2,900) +
  `core/{syllabi,examHelpers,contentSchemas}.js` (mechanically extracted, behaviour
  preserved) + `features/study/ExamDetailScreen.jsx` (lazy chunk) + new
  `app/Shell.jsx`, `features/auth/{LoginScreen,ExamPicker}.jsx`,
  `features/home/MissionCockpit.jsx`, `features/study/ExamDirectory.jsx`,
  `features/profile/ProfileScreen.jsx`, `design-system/{avatarBadges,primitives}.jsx`.
- **Soft-UI system** — unified `tokens.css`+`soft-theme.css`+new utilities into
  `design-system/soft-ui.css` (raised/inset/pressed, monogram, chips, exam switcher;
  transform-only press states). Showcase screens: **Google Login** (hard gate, theme
  toggle, 5-exam chips) and **Mission Cockpit** (5-exam switcher, pillars, today's
  target, resume card) + 4-tab dock / desktop rail / drawer / TopBar.
- **Syllabus chapter counts** (in `core/exams.js` SYLLABUS_SUMMARY): AAI JE ATC **83**
  (Physics 26 · Maths 24 · Reasoning 10 · Quant 10 · GK 7 · English 6 — live registry);
  AFCAT **40** draft (GA 12 · English 10 · Numerical+Reasoning 12 · Military Aptitude 6);
  ICG CGCAT **52** draft (Maths 14 · Physics 12 · GK 10 · English 8 · Reasoning 8);
  CDS **36** draft (GK 14 · Elem. Maths 12 · English 10);
  NDA **31** draft (GAT 18 · Maths 13). Drafts to be owner-confirmed in Phase 2.

**Phase 1 QA gate results:**

| Gate | Result |
|---|---|
| ESLint (`no-undef` strict) | ✅ **0 errors** (316 warnings remain — unused vars in salvaged legacy screens, burned down per-phase in Phases 2–4) |
| `npm test` | ✅ **18/18 pass** (16 node incl. new `coreExams` registry tests + 2 Vitest empty-DB renders across all tabs, zero ErrorBoundary crashes) |
| `npm run build` | ✅ clean; entry **264.7 KB → 158.1 KB** (75.8 → 48.9 KB gz), CSS 98.2 → 84 KB |
| 360–390 px overflow | ✅ static audit: no fixed widths >390px in new code; switcher scrolls horizontally; ≥44px targets; verify visually in the live preview (Light/Dark toggle on Login + in-app) |

**Known Phase-1 caveats:** preview runs without Supabase env vars, so Google sign-in
shows a config toast — the Login/Cockpit *designs* are fully inspectable, live auth
needs the Vercel env (unchanged from before). Salvaged screens (ExamDetail, TestEngine,
Scorecard, Revise, Admin) keep their existing skins until their phases rewrite them.

---

## 12. Phase checklist (living)

- [x] **Phase 0** — Audit complete; build/test/lint measured; live DB read-only verified;
      this blueprint written. Owner approved 2026-12-21 (D0/D3/D4 calls recorded).
- [x] **Phase 1** — 5-exam lock, de-bloat, modular shell, Soft-UI Login + Mission Cockpit →
      QA gate passed (0 ESLint errors, 18/18 tests, build green). Owner approved Phase 2.
- [x] **Phase 2 (code)** — 5-pillar Soft-UI workspace for all 5 exams + IDB decks service →
      QA gate passed (0 ESLint errors, 19/19 tests, build green). **⏸️ STOPPED: §8.1–8.3 SQL
      drafted in §8 above — awaiting owner approval before applying; Phase 3 not started.**
- [x] **Phase 3 (code)** — CBT report/bookmark hardening, 1st-attempt semantics (client+local),
      deep scorecard (comparison/cutoff/buckets/radar/reattempt), Soft-UI Leaderboard in
      Rank & Profile → QA gate passed (0 ESLint errors, 29/29 tests, build green).
      **⏸️ STOPPED: §8.4/8.5/8.7 drafted above — awaiting owner approval before applying.**
- [x] **Phase 4 (code)** — Pass page/paywall (3 modes), Admin Studio 2.0 (5-type deployer,
      deck studio, Pass Manager, Reports Queue), DB-config plumbing → QA gate passed
      (0 ESLint errors/warnings, 39/39 tests, build green). **⏸️ STOPPED: §8.6/8.8 drafted
      in §8 — awaiting owner approval before applying.**
- [x] **Phase 5 (code)** — server-side payload gating (RLS), SW `rankvolt-v2-prod` purge,
      PWA/icon/viewport verification, full regression + bundle audit, security greps.
      **⏸️ STOPPED pre-merge — §17 checklist below; merge only on owner's final go-ahead.**

*Resume protocol: read this file top-to-bottom; the first unchecked box is the next task.
Update §0 status + §12 ticks at the end of every phase. No phase starts without owner approval.*

---

## 14. Phase 2 completion log (2026-12-21) — code complete, SQL NOT applied

**Delivered (code-only; zero Supabase changes — §8.1–8.3 below are drafts for approval):**

- **CDS marking corrected (owner note)** — `core/exams.js`: English & GK
  **120 Qs · +0.833/−0.278**, Elementary Mathematics **100 Qs · +1/−0.333**
  (supersedes D7). Tests updated.
- **Chapter registries for all 5 exams** — `core/syllabi.js` gains
  `DRAFT_CHAPTER_REGISTRY` + `getChapterRegistryForExam()` (live AAI 83-chapter
  registry wins; AFCAT **40**, ICG **52**, CDS **36**, NDA **31** use owner-confirmed
  counts with standard-syllabus subject/chapter names — fine-tune names before
  content production) + `getRegistryChaptersTotal()`.
- **New Soft-UI workspace** — `features/study/ExamWorkspace.jsx` replaces the
  salvaged `ExamDetailScreen.jsx` (deleted). All 5 pillars, all 5 exams:
  1. **Chapter-Wise 20-Q Blocks** — subject → chapter → 5-block mastery ladder
     (B1 FREE badge, empty blocks show clean "Coming soon"), Practice (instant
     solutions) ⇄ Timed Sprint toggle, chapter search, best-% chip per block,
     unmatched-test safety net.
  2. **PYQ Vault** — Full Papers (year + shift tags, year filter) / Subject-wise
     PYQs (subject filter), sorted newest-first.
  3. **Full-Length Mocks** — official-pattern card from `PAPERS` (exact Qs/minutes/
     marking + CDS tracks) above the mock list.
  4. **Short Notes** — KaTeX reader (Core Concept & Formulas, mint 10-second-trick
     box with Self-Test hide mode, coral PYQ-Trap box), bookmark, font-size cycle,
     **Mark Revised** (persists in profile state; server sync via `note_progress`
     arrives with §8.2), "Practice this chapter" deep-link into Blocks.
  5. **Flashcards** — 3D flip cards (existing GPU flip CSS), **Revise Again / Got It**
     SR loop with local mastery progress; decks load from `src/data/decks.js`
     (IDB-cached) and degrade to a clean "Decks coming soon" until §8.3 is applied.
- **Backend passthroughs** (`services/backend.js`) — new columns mapped on read
  (`content_type, block_number, paper, track, is_free, cutoff_benchmark`) and
  notes `is_free` written only when defined, so the app works before and after
  the migrations.
- **Drawer** gains a **Flashcards** entry (`openExamSurface(id, 'cards')`).
- **Warning burn-down** — added `eslint-plugin-react` (`jsx-uses-vars`), pruned
  unused imports across Phase-1 screens + `App.jsx` pins: **ESLint warnings
  316 → 38** (0 errors throughout). Dev-only dependency; no runtime cost.

**Phase 2 QA gate results:**

| Gate | Result |
|---|---|
| ESLint | ✅ **0 errors, 38 warnings** (legacy salvaged screens; burn down in Phases 3–4) |
| `npm test` | ✅ **19/19 pass** (16 node incl. CDS marking + registry counts + 3 Vitest: login gate, full empty-DB tab tour, **new: empty-DB render of all 5 exams × all 5 pillars**, zero ErrorBoundary crashes) |
| `npm run build` | ✅ clean; `ExamWorkspace` lazy chunk 36.1 KB (9.0 gz); entry ~169 KB |
| 360–390 px | ✅ static audit: no fixed widths >390px in new/touched code; pillar tabs scroll horizontally; all targets ≥44px |

**⏸️ STOPPED for owner approval.** Next steps need your go-ahead:
1. Approve (or edit) the **§8.1–8.3 SQL** above → I apply via migrations, cost-free/additive.
2. Then Phase 3: CBT hardening + scorecard analytics + **1st-Attempt Leaderboard in
   Rank & Profile** (§8.5) + §8.4/§8.7.

Known caveats unchanged: preview has no Supabase env vars (designs inspectable, sign-in
needs Vercel env); `Scorecard.jsx` legacy share URL + old skins in TestEngine/Scorecard/
Revise/Admin are Phase 3–4 rewrite scope.

---

## 15. Phase 3 completion log (2026-12-21) — code complete, Phase-3 SQL NOT applied

**Prerequisite done first (owner-approved):** §8.1–8.3 applied to `rankvolt` and verified
live (migrations `20261221101606/12/24`; RLS confirmed on all 3 new tables — see §8 banner).

**Delivered (code-only beyond §8.1–8.3; zero other Supabase changes):**

- **Rank core** — `src/core/rank.js` (pure, node-tested): attempt-kind classification
  (`official|practice|sprint|reattempt|mistake_drill`), `countsForRank` (1st-official-only),
  percentile + rank-with-time-tiebreak, zero-NaN field summaries, 4 time buckets
  (Fast & Correct / Overtime Correct / Silly Mistake ≤20s wrong / Time Sink), chapter
  radar (weakest-first), cutoff verdict. `src/data/rankService.js` calls the §8.5 RPCs
  when present and degrades to honest nulls until they're applied.
- **1st-attempt semantics (live now, client-side)** — `App.handleCompleteTest` classifies
  every completion via `classifyCompletion` (practice never burns the official slot),
  stamps `attemptKind`/`isFirstAttempt`, persists them into `answers_json` today
  (`backend.js` whitelist) so §8.4 can lift them into columns later. Unlimited
  re-attempts + in-solution **Question Reattempt Mode** never touch the stored attempt.
- **CBT engine hardening** — was already strong (deadline `ExamClock`, per-question
  times, Eng⇄Hin, deselect-via-retap, Mark-for-Review, scrollable palettes,
  resume-safe autosave, distraction-free full-screen since the shell unmounts during a
  test). Added: **Report-typo button + modal** (→ `question_reports` when migrated,
  else on-device queue), **Bookmark** relabel (still feeds Mistake Vault), and
  `bookmarkedQuestions`/`markedQuestions`/`mode` in the attempt payload.
- **Scorecard** — fake "%ile est." **removed** (honest label until RPC data exists);
  **You vs Average vs Topper** (score+time; field stats activate with §8.5);
  **Cutoff Benchmark Bar** from the new `tests.cutoff_benchmark` column
  (Cleared/Missed by X, marker at benchmark); **4 Time-vs-Accuracy buckets**;
  **Strong/Weak Radar** with 1-tap deep-link into that subject's 20-Q Blocks
  (`onJumpToChapterBlocks` → `ExamWorkspace` externalJump); filters now exactly
  **All / Wrong / Unattempted / Bookmarked / Overtime**; **Grid⇄List** toggle;
  **Question Reattempt Mode** per wrong/skipped question; share-canvas legacy
  `rankos-app-gamma` URLs fixed to `window.location.origin`; dead `/art/` hero removed.
- **Mistake Vault** — auto-capture of wrong answers already wired; bookmarks now also
  flow into the attempt record. Revise hub mastery loop unchanged (Phase 4 polish).
- **Leaderboard** — clean Soft-UI **1st-Attempt Leaderboard** in Rank & Profile:
  rank/name/badge/score/time only (privacy-safe by RPC design), honest empty states
  until §8.5 lands. No emails/phones anywhere.
- **Warning burn-down** — dead code in `App.jsx` (unused emblems/rings/helpers/handlers)
  + stray React imports pruned: **ESLint warnings 38 → 9** (remaining: OwnerAdminStudio,
  ProgressHub, ReviseSuperHub, ExamDirectory, offlineCache, content — Phase 4 files).

**Phase 3 QA gate results:**

| Gate | Result |
|---|---|
| ESLint | ✅ **0 errors, 9 warnings** (untouched Phase-4 files only) |
| `npm test` | ✅ **29/29 pass** (26 node incl. 10 new `rank.test.js` semantics tests + 3 Vitest incl. empty-DB Leaderboard render; zero `NaN` paths locked by tests) |
| `npm run build` | ✅ clean; engine/scorecard/profile remain lazy chunks (~40/34/31 KB) |
| 360–390 px | ✅ audit: no fixed widths >390px in new code; palette 5-col×44px cells scrolls; scorecard grids collapse to 1-col |

**⏸️ STOPPED for owner approval of the Phase-3 SQL (§8.4 attempts flags · §8.5 rank RPCs ·
§8.7 question_reports — all drafted exactly in §8 above).** Approving applies them
additively; the app already speaks to them. Then Phase 4 (Pass ₹99/₹249 + Admin Studio 2.0).

Known caveats unchanged: preview has no Supabase env vars (sign-in needs Vercel env);
field comparison numbers stay "—" until §8.5 is applied (by design — never invented).

---

## 16. Phase 4 completion log (2026-12-21) — code complete, Phase-4 SQL NOT applied

**Prerequisite done first (owner-approved):** §8.4/§8.5/§8.7 applied to `rankvolt` and verified
live (migrations `20261221102839/45/52`; `question_reports` RLS + 4 policies incl. admin
DELETE — see §8 banner). Seed: nothing fake anywhere.

**Delivered (code-only beyond §8.4/8.5/8.7; live columns now written natively):**

- **RankVolt Pass (student side)** — pure gating core `core/pass.js`
  (`resolveAccess/isContentFree/subscriptionState/mergePassSettings`, node-tested matrix:
  free_beta opens all · manual_upi locks PRO · Block-1/is_free always open · active Pass
  opens · expired/revoked locks · **owner always bypasses**). `data/passService.js` reads
  settings DB-first (`app_settings`, §8.8 draft) with PASS_CONFIG + device-local fallback,
  and carries the **Razorpay one-time checkout hook** (no AutoPay, no subscriptions billing).
  Profile's Pass card now shows **₹99/3mo · ₹249/1yr**, the **"One-Time Payment · Zero
  AutoPay"** badge, mode banner (free_beta "Early Access Free" / manual_upi UPI instructions
  + UTR note / razorpay pay button), and live Pass-active state. Tapping locked PRO content
  opens the Soft-UI **paywall modal** (gate inside `startTestSession`; inert in free_beta).
- **Admin Studio 2.0** (strictly owner-locked as before) — monolith kept, extended cleanly:
  - **5-type deployer**: existing drag-drop/paste/validate/preview flows for tests+notes,
    new **Upload Decks** tab (`DeckStudio`: drop/paste, strict validation, live preview,
    Free/Pro + publish toggles, delete), **Copy Sample JSON Template** buttons for all 5
    types (Block/PYQ/Mock in Upload Tests, Note in Upload Notes, Deck in Deck Studio),
    Free/Pro + `cutoff_benchmark` now flow through `saveTest` meta, auto version-bump kept.
  - **Content Manager**: existing exam/pillar/subject/chapter/status filters, publish
    toggles, export, single+bulk delete — enriched by the new `is_free`/benchmark fields.
  - **Pass Manager** (new tab): student search, Pass status/expiry per student,
    **1-click Grant 3M / Grant 1Y / Revoke**, and the **Monetization settings panel**
    (mode/prices/UPI/Razorpay key) — persists to `app_settings` once §8.8 is approved.
  - **Reports Queue** (new tab): live `question_reports` list (open/resolved/dismissed,
    test + question + note), Resolve/Dismiss/Delete.
  - `features/admin/adminTemplates.js`: the 5 samples + pure validators (node-tested),
    samples also satisfy the monolith's strict `contentSchemas` validators.
- **Live-column wiring**: `completeAttempt` now writes real `is_first_attempt`/`attempt_kind`;
  `mapAttemptRow` prefers columns; **Mark Revised** syncs to `note_progress`; flashcard
  mastery mirrors to `flashcard_progress` (all best-effort, local state stays source of truth).
- **Warning burn-down to zero**: dead imports incl. monolith `Database`/`APP_CONFIG`,
  stray React defaults in legacy screens, unused local consts → **ESLint 0 errors / 0 warnings**.

**Phase 4 QA gate results:**

| Gate | Result |
|---|---|
| ESLint | ✅ **0 errors, 0 warnings** (entire repo) |
| `npm test` | ✅ **39/39 pass** (36 node incl. Pass gating matrix + 5-type template/validator tests; 3 Vitest incl. empty-DB Admin Studio 2.0 tabs: Upload Decks · Pass Manager · Reports Queue) |
| `npm run build` | ✅ clean; Admin Studio/PassManager/DeckStudio/ReportsQueue stay in the lazy admin chunk |
| 360–390 px | ✅ audit: no fixed widths >390px in new code; settings/student grids collapse; paywall sheet is full-width bottom sheet on mobile |

**⏸️ STOPPED for owner approval of the Phase-4 SQL (§8.6 `subscriptions` + §8.8 `app_settings`,
exact drafts in §8).** Approving applies them additively — the app already speaks to both.
Then Phase 5: final QA/perf, payload-gating RPC hardening (`has_active_pass` note in §8.6),
merge checklist → your final go-ahead.

Caveats unchanged: preview has no Supabase env vars; in `manual_upi`/`razorpay` modes the
paywall is client-side until Phase 5 adds the payload RPC (metadata stays openly listable).

---

## 17. Phase 5 completion log + merge checklist (2026-12-21) — STOPPED pre-merge

**Prerequisite done first (owner-approved):** §8.6 `subscriptions` + §8.8 `app_settings`
(+ `pass` seed `mode=free_beta`) applied and verified — RLS active on both
(`pg_class.relrowsecurity = true`; subs: select-own/admin-write · settings: public-read/admin-write).

**Delivered:**

- **Server-side payload gating (RLS, no client trust)** — migration
  `phase5_payload_gating_has_active_pass`: `pass_mode()` + `has_active_pass()` SECURITY
  DEFINER helpers (pinned `search_path`, `authenticated`-only execute; they read
  `app_settings`/`subscriptions` only → **zero recursion** with the gated tables).
  SELECT policies on `test_payloads`, `notes`, `flashcard_decks` now require
  `is_free = true OR pass_mode() = 'free_beta' OR has_active_pass() OR is_admin()`
  (payloads via their parent test's `is_free`). Console bypass is closed in
  `manual_upi`/`razorpay`; `free_beta` + owner + active-Pass paths verified by policy
  construction + the node gating matrix. Client mirror: in gated modes without a Pass,
  cached PRO payloads/notes are purged from IndexedDB on login (server RLS is the hard gate).
- **PWA / SW / mobile** — SW cache bumped to **`rankvolt-v2-prod`**; activate handler
  deletes every other cache (all legacy `rankos-*` and `rankvolt-v1..v4` gone on first
  activate). Viewport meta verified zoom-safe (`maximum-scale=5`, no `user-scalable=no`,
  `viewport-fit=cover`); `preboot.js` theme-only (no width hacks). Hard Google gate intact
  (zero guest paths; Vitest-covered). Icons verified: gold-bolt RankVolt mark on
  `icon-192/512/maskable/apple-touch`, all present in `dist/`; legacy gamma OG hosts removed.
- **E2E QA + bundle audit** — full suite below. Security greps: **zero Firebase**
  imports/deps (only historical comments + one internal helper name), **zero
  `service_role`** keys (only warning comments), **no fake/demo catalog data**
  (`tests: []` boot; Admin "seed packs" deploy only owner-provided JSON),
  `backup/rankos-firebase` does not exist in this repo and was never touched by any commit here.

**Phase 5 QA gate results:**

| Gate | Result |
|---|---|
| ESLint | ✅ **0 errors / 0 warnings** (entire repo) |
| `npm test` | ✅ **39/39 pass** (36 node: exams/marking, rank semantics, time buckets, Pass matrix, 5-type validators, assets/CSP; 3 Vitest: login gate, full empty-DB tab tour incl. Leaderboard + Admin 2.0 tabs, 5 exams × 5 pillars) |
| `npm run build` | ✅ clean |
| Entry gzip (budget ≤200 KB) | ✅ **entry `index` 185.95 KB / 56.74 KB gz** (Phase 0 baseline: 264.7/75.8 KB) |
| Lazy chunks (gz) | supabase 60.82 · vendor 43.22 · motion 28.78 · OwnerAdminStudio 21.01 · CSS 81.66/16.92 · TestEngine 10.60 · ProfileScreen 11.10 · Scorecard 9.19 · ExamWorkspace 8.62 · ReviseSuperHub 5.24 (initial set ≈206 KB gz; everything else lazy) |
| Live DB | ✅ 9 migrations applied+verified (§8 banner); RLS on every table incl. gated selects |

### 🚀 Exact merge & post-deploy checklist (owner executes the final go-ahead)

1. **Review**: `git log --oneline 53a8edc..arena/7e5ae161-rankos-app` + skim `git diff --stat 53a8edc..HEAD`.
2. **Vercel env** (Production): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (anon only — never service_role);
   optional later: `VITE_RAZORPAY_KEY_ID`.
3. **Supabase Auth**: add the production origin (e.g. `https://rankos-app.vercel.app`) to
   Authentication → URL Configuration redirect allowlist (Google OAuth callback).
4. **Merge** (choose one):
   - PR: `gh pr create --base main --head arena/7e5ae161-rankos-app` → review → merge; or
   - Direct: `git checkout main && git merge arena/7e5ae161-rankos-app && git push origin main`.
5. **Deploy**: Vercel auto-deploys `main`; confirm the deployment shows the new bundle
   (hard-refresh once — SW `rankvolt-v2-prod` purges old caches on activate).
6. **Smoke test on the live URL**: Google login → exam pick → open Block 1 → submit →
   scorecard (buckets/radar) → Rank & Profile leaderboard empty state → PWA install prompt →
   (owner) Admin Studio: Upload Decks sample deploy → Pass Manager shows `free_beta` from DB.
7. **Monetize when ready**: Admin Studio → Pass Manager → set mode `manual_upi` + UPI ID → Save
   (DB-backed via `app_settings`; PRO content locks server-side immediately).
8. **Rollback if needed**: Vercel → previous deployment → "Promote to Production" (instant);
   DB migrations are additive-only, so no data rollback is required.

---

### ✅ MERGED & LIVE (2026-12-21, owner final go-ahead)

- Branch pushed → **PR #38** created (`arena/7e5ae161-rankos-app` → `main`) → **MERGED** as
  **`be4059f`** ("Merge pull request #38 … RankVolt 2.0 — full redesign (Phases 1–5 …)").
- Vercel production deployment **`dpl_We66x7GQtx9wSUcDim3rzaUufkSy`** (commit `be4059f`, ref `main`):
  **READY + PROMOTED**, alias `rankos-in.vercel.app` assigned.
- Vercel env verified: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` present for
  production/preview/development (anon key only; legacy Firebase vars still on the project but unused).
- Live smoke fetch of `https://rankos-in.vercel.app/`: title "RankVolt — Defence & Aviation Officer Exam Prep",
  landing shows all 5 exams (AAI ATC · AFCAT · ICG AC · CDS · NDA) + Google sign-in gate — RankVolt 2.0 build serving.
- Remaining owner-side nice-to-haves (not blockers): Supabase Auth redirect allowlist already covers
  `rankos-in.vercel.app` (login worked pre-merge on this domain); delete stale Firebase env vars in Vercel
  at leisure; monetize later via Pass Manager (`manual_upi`) — mode is DB-backed `free_beta` now.
