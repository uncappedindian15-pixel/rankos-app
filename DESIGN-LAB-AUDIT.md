# RankVolt Design Lab — repository audit & concept brief

**Scope:** Step 1 only. This is a code-and-flow audit plus an isolated visual prototype. Production screens, Supabase, user data, marking, ranking, CBT and subscription logic remain untouched. The `/design-lab` surface is local-only, uses fixture copy and the canonical exam registry for its picker.

## Repository map reviewed

- **Entrypoint/build:** `main.jsx`, `index.html`, `index.css`, `src/design-system/soft-ui.css`, `vite.config.js`, `package.json`, `eslint.config.js`, `manifest.json`, `sw.js`, `vercel.json`, static brand icons and `.env.example`.
- **App composition/state:** `src/app/App.jsx`, `AppStateContext.jsx`, `Shell.jsx`, `lazyScreens.jsx`.
- **Core contracts:** `src/core/config.js`, `contentSchemas.js`, `examHelpers.js`, `exams.js`, `marking.js`, `pass.js`, `rank.js`, `syllabi.js`.
- **Data/services:** `src/data/decks.js`, `passService.js`, `rankService.js`; `src/services/backend.js`, `offlineCache.js`, `router.js`; `src/lib/supabase.ts`, `idbCache.ts`.
- **Design primitives:** `src/design-system/avatarBadges.jsx`, `index.jsx`, `primitives.jsx`, `soft-ui.css`; `src/shared/content.jsx`, `sessionSafety.js`, `sound.js`, `testUtils.js`; `src/utils/browserEnv.js`.
- **Feature screens:** Auth/Login + ExamPicker; Home/MissionCockpit; Study/ExamDirectory + ExamWorkspace; CBT/TestEngine + QuestionPalette + StopwatchPill; Revise/ReviseSuperHub; Progress/ProgressHub; Scorecard; Pass/PaywallModal; Profile; Admin/OwnerAdminStudio, DeckStudio, PassManager, ReportsQueue, templates and exam options.
- **Quality checks:** all files under `tests/` reviewed: admin exam selectors/templates, app empty-DB render, asset/deployment security, exam registry/marking, pass, rank, router, session-safety, and Vitest setup.
- **Living spec:** `REDESIGN.md` reviewed end-to-end by its architecture, feature, safety, phase, completion and merge sections. It is a historical implementation tracker and contains phase notes; it is not changed as part of this concept-selection step.

## Current product and state map

### App entry and identity

`main.jsx` mounts the production app by default. Supabase credentials are read by `src/lib/supabase.ts`; without configured public URL/key the client is unavailable and services degrade to empty/offline-safe results. Google sign-in is the auth route; owner access is case-insensitive and fixed to `pushpendrasinghnitharwal@gmail.com`. A missing/legacy exam selection routes to the 5-exam picker (no automatic exam choice). Existing service worker and app-shell/cache lifecycle are separate from this prototype.

### Primary navigation and state

`App.jsx` owns the auth/onboarding gate, selected/target exam, primary tabs (`home`, `practice`, `revise`, `insights`, plus the exam catalog surface), nested exam pillar/folder, special views, active test/scorecard, admin mode and overlays. `Shell.jsx` exposes the desktop rail, mobile four-tab dock, top bar, target-exam switcher and sheets/drawers. `AppStateContext` is a thin provider. The main persisted app data flows through `services/backend.js` and browser storage/IndexedDB; session safety helpers normalize incomplete auth/profile shapes.

### Study paths — five pillars

`ExamWorkspace.jsx` is the study hub and has five pillar tabs:
1. **Chapter Blocks** — subject → chapter → 20-question set; practice or timed sprint; per-set attempts/mastery.
2. **PYQ Vault** — full-paper and subject-wise PYQs, sorted/filterable by year/shift/subject.
3. **Full Mocks** — full-length papers / exam-style launch.
4. **Short Notes** — chapter library and reader, with bookmark/revised state and jump-to-chapter practice.
5. **Flashcards** — published decks and local review progress.

`MissionCockpit.jsx` offers the next action, daily goals, resume card and a four-card pillar shortcut set; flashcards remain reachable from the study hub and revision hub. This is one source of navigation duplication to consider in a later production redesign: the drawer lists **Flashcards** in Study Hub and separately **3D Formula Flashcards** in Power Tools & Revision. Also evaluate whether the homepage's overview stats and the Stats destination repeat the same KPI block. Neither is changed in Step 1.

### CBT, first-attempt rank and scorecard

`TestEngine.jsx` supports practice/timed modes, a drift-resistant end-time reference, autosave/resume state, language switching, answer selection/deselection, review flags, question palette, per-question timing, safe exit/submit and question reports. `core/marking.js` resolves stored per-test marks first, then paper-level registry marks, then the exam default. The five registry entries and exact paper schemes live in `core/exams.js`; CDS/NDA have multiple paper-level mark schemes. `core/rank.js` excludes practice/sprint/reattempts from official ranking, distinguishes first official attempts, and provides empty-safe rank/percentile, time-bucket, chapter-radar and cutoff helpers. `Scorecard.jsx` renders the completed attempt, score/marking, breakdowns, question filters and official field stats when available.

### Revise, progress and profile

`ReviseSuperHub.jsx` brings together the Mistake Vault, flashcard revision and saved/review material; mistakes are recorded with backend/local persistence. `ProgressHub.jsx` visualizes attempt history, timing, subject mastery and goals. `ProfileScreen.jsx` covers learner settings and progress; avatar badges are zero-image SVG/icon treatments via `avatarBadges.jsx`.

### Pass and owner operations

`core/pass.js` contains the pure access contract: owner bypass; beta opens all; paid modes allow explicitly free content or an active pass. `core/config.js` preserves RankVolt Pass pricing (`₹99 / 3 months`, `₹249 / 1 year`) and no AutoPay semantics. `data/passService.js` is the settings/subscription service; `PaywallModal.jsx` is the paywall. Admin-only tools are split across `OwnerAdminStudio`, `DeckStudio`, `PassManager` and `ReportsQueue`, with validators/templates and owner identity preserved. This audit does not exercise protected admin writes or make network/backend calls.

### Data, offline and tests

`backend.js` is the app-facing Supabase facade for auth, profiles, catalog metadata/payloads, attempts, note progress, mistakes, leaderboard and owner content operations. `idbCache.ts` is the versioned IndexedDB/localStorage fallback. `offlineCache.js` handles active-session recovery; `router.js` maps public URLs to app routes. `data/decks.js`, `passService.js`, and `rankService.js` are feature-specific services. Empty-result behavior is explicitly exercised by `appRendering.test.jsx` and per-exam cockpit/stats checks in `adminExamOptions.test.jsx`; pure core contracts have dedicated tests. Existing test coverage is valuable as a regression gate in any later phase.

## Audit notes to carry into a production redesign

- The five exam registry is `src/core/exams.js`; exam switchers should bind directly to it (the preview does).
- The registry and paper-level marking are authoritative. Do not infer scoring from a visual label or use a design mock for real score calculation.
- Five study pillars are implemented in the exam workspace; Home currently shortcuts four directly. A future Home should expose all five without creating two competing flashcard destinations.
- `REDESIGN.md` includes historical text that no longer fully mirrors the present `src/` tree and current implementation. Treat live source/tests as source of truth; reconcile the doc during the later approved rebuild, not now.
- Keep page transitions mostly transform/opacity, honor reduced motion, and avoid full-screen/backdrop blur repaints. Prototype motion is small CSS-only transition/keyframe use.
- Step 1 adds only `src/design-lab/*`, this audit, and a pathname-level entrypoint branch. `/design-lab` does not render the production React app and uses no Supabase/auth/data service calls. The existing production route continues to load `App.jsx`.

## Five original design directions

| # | Concept | Philosophy & layout | Light / dark palette | Buttons & motion | Signature line |
|---|---|---|---|---|---|
| 01 | **Flightline** | Aviation command deck: runway/grid details, stacked mission briefing, operational progress and clear next action. | Mist + deep teal + signal orange / midnight flight-deck teal + mint. | Square clipped controls; short tactical rise/slide. | “Your next rank is in reach.” |
| 02 | **Field Notes** | Warm printed study journal: editorial serif statements, ruled cues, calm checkbox rhythm and generous paper margins. | Oat paper + forest + vermilion / evergreen charcoal + sage. | Ink-like squared controls; page-lift/underline accents. | “Small steps. Strong service.” |
| 03 | **Voltage** | Futuristic tactical training OS: high-contrast command surfaces, mission telemetry, illuminated target paths and a custom aviation hero illustration. | Chalk + carbon + volt lime / near-black + electric chartreuse. | Hard rectangular controls; GPU-friendly radar scanline, signal pulse and status snap. | “Make every mark count.” |
| 04 | **Orbit** | Personal learning constellation: radial progress, spacious learning map, softly layered cards and a calm horizon. | Cloud + ultramarine + lilac / deep indigo + periwinkle. | Rounded capsule controls; gentle orbital/rise movement. | “Find your next orbit.” |
| 05 | **Formation** | Modern Indian study collective: confident saffron/indigo, geometric pattern cues, collective momentum and joyful color. | Warm ivory + saffron + indigo / plum-indigo + amber. | Asymmetric formation shapes; subtle stagger/flag-wave accents. | “Ready, together.” |

Each design has its own inline SVG aspirant avatar family (pilot, navigator, cadet); no image requests/assets are involved. The preview includes the same four sample screen types for all directions: Welcome, five-exam picker, home dashboard/navigation with all five pillars, and practice/20-Q block with an interactive CBT-style question card. Theme toggle is available globally; exam selection, navigation, answers and CTA states are interactive.

## Step 1 verification checklist

- [x] Production screens left visually untouched.
- [x] New isolated `/design-lab` route and five concept controls.
- [x] Light/dark tokens per direction.
- [x] Four navigable sample screens per direction.
- [x] Inline vector avatars and tap feedback; mobile-first 360–390 px layout.
- [x] Run lint, tests and production build after implementation; zero new warnings/errors and all suites pass.
