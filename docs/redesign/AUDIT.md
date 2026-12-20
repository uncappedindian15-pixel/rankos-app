# RANKOS UI/UX Redesign — Phase 0 Audit (read-only)

Scope: presentation layer only. Data, content, scoring, timers, auth, backend and routes are frozen.

## 0. Environment note

- The brief asked for branch `redesign/ui-ux-v2`. This session is bound to `arena/61e426e8-rankos-app` (base `1bbdc30`). All commits live on that branch; nothing was pushed to `main`.

## 1. Stack and structure

| Area | Finding |
| --- | --- |
| Build | Vite 5 + React 18 (StrictMode), no TypeScript, no ESLint config, no test runner. `npm run build` is the only automated gate, plus `validate:content` (needs a master-paper argument). |
| Styling | Tailwind 3 + a hand-written token system in `index.css` (`--rk-*`, ~160 vars, light "Platinum Sapphire" and dark "Nova Obsidian" themes, 3 accent skins). Heavy inline `style` objects in `index.html` and `main.jsx`. |
| Motion | framer-motion 11 (full bundle, not `LazyMotion`). |
| Routing | Custom hash/history router in `src/services/router.js`; top-level tab state in `App.jsx` (`activeTab`). |
| State | One big `appState` object in `App.jsx` (62 `useState`, ~300 state hooks total across files), `AppStateContext` for part of it, localStorage + IndexedDB (`idb-keyval`) + Firestore. |
| Fonts | Google Fonts loaded as render-blocking CSS from `fonts.googleapis.com` (4 families). |
| Math | KaTeX loaded from jsDelivr CDN (script + CSS) in `index.html`. |
| PWA | Hand-written `sw.js` (cache `rankos-shell-v16`, network-first for navigation and same-origin GETs). |

Source size: `App.jsx` is 350 KB / 7,081 lines in one file. Largest feature files: `OwnerAdminStudio.jsx` 98 KB (admin), `TestEngine.jsx` 57 KB, `Scorecard.jsx` 45 KB, `ArcadeAndFocus.jsx` 39 KB, `WarPrimitives.jsx` 32 KB, `motion.jsx` 35 KB.

## 2. Protected files (never modified by this redesign)

Data, content, backend, auth, scoring and config. Verified by `git diff --stat` in the PR.

| Path | Why protected |
| --- | --- |
| `api/**` (`start-test`, `submit-test`, `create-order`, `razorpay-webhook`, `admin-publish-test`, `_lib/*`) | Backend routes, grading, payments, R2 |
| `src/services/firebase.js`, `apiClient.js`, `offlineCache.js`, `r2Catalog.js`, `router.js` | Auth, DB, API client, cache, routing |
| `src/shared/testUtils.js` | Scoring-related helpers, level/XP math, date keys |
| `src/shared/content.jsx` | Bilingual content + KaTeX/math rendering (`RichMathText`) |
| `src/features/admin/OwnerAdminStudio.jsx` | Question/test authoring and publishing |
| `src/features/billing/PassModal.jsx` | Payment flow |
| `src/app/AppStateContext.jsx` | Global app state |
| `src/utils/browserEnv.js` | Environment detection |
| `src/ultra/sound.js` | Audio |
| `firestore.rules`, `vercel.json`, `vite.config.js` (aside from build perf hooks), `.env.example`, `.gitignore` | Security and deployment config |
| `scripts/*` | Content validation and admin claims |
| `docs/PHASE3_*.md` | Existing handoff docs |
| `public/art/*`, `public/avatars/*`, icons | Existing brand assets (not replaced) |
| `package-lock.json` (only changed by the font dependency addition) | Dependency integrity |

Logic-bearing files that are touched **only at the presentation layer**:

| Path | Allowed change | Not changed |
| --- | --- | --- |
| `App.jsx` | Import statements only (become lazy wrappers) | All state, handlers, effects, JSX |
| `src/features/cbt-engine/TestEngine.jsx` | Timer *display* moved into isolated child components | Timer math, expiry/auto-submit, `finalizeSubmit`, question-time accounting, answer/mark state, question data |
| `index.html`, `main.jsx`, `index.css` | Font loading, token imports | KaTeX loading, error boundary behaviour |

## 3. UI/UX problems found

1. **Exam timer re-renders the whole test screen every tick.** `TestEngine` holds `secondsLeft` (500 ms interval) and `liveQSec` (1 s interval) as React state. Every tick re-renders the question body, options and KaTeX output on a mid-range phone. This is the single biggest jank risk in the product.
2. **Every feature screen is eagerly imported.** `TestEngine`, `Scorecard`, `ReviseSuperHub`, the three arcade screens, the profile, exams directory, command palette, pass modal and all overlays are in the main entry chunk, although only the Home screen is needed on first paint.
3. **Render-blocking Google Fonts** (4 families, 3 requests) block first paint on slow 4G, and they are unavailable offline or when blocked by the network.
4. **Inline styles and duplicated Tailwind arbitrary values.** Colours like `#0B1221`, `rgba(...)` and `shadow-[...]` are repeated across hundreds of class strings, which makes theming and consistency brittle.
5. **Initial JS is ~133 KB gzip for the app shell plus ~103 KB gzip for Firebase**, before any route code. The 150 KB/route budget is not reachable without rewriting the Firebase service layer, which is out of scope (backend-adjacent).
6. **No automated quality gate** (no lint, no typecheck, no tests). Verification in this PR is limited to build plus manual and scripted checks.
7. **No progress analytics surface.** Attempt data (score %, accuracy, per-question time, subject) is stored but there is no trend, mastery or report view for students.
8. **Service worker** uses network-first for everything same-origin, so repeat loads wait on the network. Stale-while-revalidate for static assets is the correct strategy.
9. **Accessibility gaps** in the palette (colour-only state cues in some places) and in icon-only buttons without consistent `aria-label`s.

## 4. Baseline measurements (before this PR)

Source: `npx vite build` on the base commit (`/tmp/build0.log`, reproduced in `docs/redesign/PERF.md`).

| Chunk | Raw | gzip |
| --- | --- | --- |
| `index` (app shell, all eager screens) | 467.91 kB | 133.31 kB |
| `firebase` | 439.52 kB | 103.48 kB |
| `motion` (framer-motion) | 124.13 kB | 41.12 kB |
| `vendor` (react, react-dom) | 133.93 kB | 43.12 kB |
| `icons` (lucide) | 32.93 kB | 6.58 kB |
| `OwnerAdminStudio` (lazy, admin only) | 63.31 kB | 15.12 kB |
| `index.css` | 83.63 kB | 17.26 kB |

## 5. Plan (executed in this PR, in atomic commits)

1. **Self-hosted fonts** via `@fontsource` (Plus Jakarta Sans, Space Grotesk, JetBrains Mono, Noto Sans Devanagari). Removes the Google Fonts requests and preconnects. `font-display: swap`, unicode-range subsets, so only the glyphs and weights in use are downloaded.
2. **Route-level code splitting.** Heavy screens and overlays become `React.lazy` wrappers, with `Suspense` boundaries local to each screen (no whole-app suspension). App.jsx changes only its import lines.
3. **Timer isolation in the CBT engine.** The clock and per-question stopwatch become small components that own their own intervals. `TestEngine` no longer re-renders on each tick. Expiry, auto-submit and time accounting stay in `TestEngine` and are untouched.
4. **Design system foundation.** Additive tokens (motion, elevation, focus, safe-area, type scale) and a small set of primitives: Button, Card, Chip, Badge, Skeleton, ProgressRing, EmptyState, StatTile, Tabs/Segmented control.
5. **"My Progress" hub** from existing attempt data only (read-only): overview tiles, score/accuracy/speed trends (custom SVG, lazy), subject mastery (Weak / Improving / Strong, shown as text plus bars), radar chart, focus-next suggestions, consistency heatmap, shareable PNG card (canvas), empty state with an inline illustration.
6. **Documentation**: this audit, `PERF.md` (before/after) and `DESIGN_SYSTEM.md` (tokens and components), plus a "what to test" checklist in the PR.

Deferred (explicitly out of this PR, see PR "Not in this PR"): full redesign of every screen layout, onboarding redesign, and a Firebase SDK split. These require either design sign-off per screen or touch the protected backend layer.
