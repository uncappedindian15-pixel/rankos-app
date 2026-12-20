# Performance report — before / after

Method: `vite build` for bundle sizes. Lighthouse 12 (mobile preset, simulated 4G + 4× CPU throttle, headless Chromium 131) against `vite preview` builds of the base commit `1bbdc30` and this branch. Three runs each, medians shown. Environment note: the sandbox has no outbound access to Google Fonts or jsDelivr, so the base run's font and KaTeX requests failed immediately. Real 4G users pay for those requests on the base build, so the base numbers here are optimistic.

## 1. Bundle size (gzip)

| Chunk | Before | After | Notes |
| --- | --- | --- | --- |
| `index` (entry, eager) | 133.31 kB | **93.48 kB** (−30%) | TestEngine, Scorecard, Revise, Arcade, Profile, Exams, palette, overlays, pass/sheets moved to lazy chunks |
| `vendor` (react) | 43.12 kB | 43.12 kB | unchanged |
| `motion` (framer-motion) | 41.12 kB | 41.12 kB | unchanged (full bundle, LazyMotion not adopted yet) |
| `icons` (lucide) | 6.58 kB | 6.58 kB | unchanged |
| `firebase` | 103.48 kB | 103.48 kB | unchanged (backend layer, out of scope) |
| **Eager JS on first load** | **327.6 kB** | **287.8 kB** (−12%) | |
| `index` CSS | 17.26 kB | 18.78 kB | +1.5 kB: design tokens + latin/devanagari font-face rules |
| Font files | Google Fonts (3 requests, render-blocking CSS) | self-hosted woff2, unicode-range subsets, downloaded only when rendered | |

Lazy chunks (loaded on demand, gzip): TestEngine 9.66 kB, Scorecard 7.99 kB, ProgressHub 7.35 kB, ProfileAndRevise 6.74 kB, ArcadeAndFocus 6.82 kB, ReviseSuperHub 5.18 kB, ExamsExperience 3.31 kB, CommandPalette 3.22 kB, CollectorOverlays 3.70 kB, PassModal 2.67 kB, GuestAuthSheet 1.74 kB, InstallBottomSheet 1.48 kB.

Budget status: initial JS per route is **287.8 kB gzip**, above the 150 kB target. Reaching it requires splitting the 103 kB Firebase SDK or moving to modular lazy imports in `src/services/firebase.js`. That file is protected (auth and DB), so it is deferred.

## 2. Lighthouse (mobile, median of 3)

| Metric | Before | After | Target |
| --- | --- | --- | --- |
| Performance score | 74 (74 / 71 / 76) | 74 (74 / 75 / 73) | ≥ 95 |
| Accessibility | 100 | 100 | ≥ 95 |
| Best Practices | 93 | 93 | ≥ 95 |
| SEO | 91 | 91 | ≥ 95 |
| FCP | 1.70 s | 1.75 s | — |
| LCP | 4.15 s | 4.11 s | < 2.0 s |
| TBT | 447 ms | 469 ms | < 150 ms |
| CLS | 0.000 | 0.001 | < 0.05 |
| Speed Index | 3.11 s | 3.11 s | — |
| TTI | 4.11 s | 4.71 s | — |

**Honest read:** Lighthouse performance did not move in this sandbox. The LCP and TBT targets are not met on either build. The cause is the app boot path: Firebase (103 kB gzip) and the eager entry chunk execute on the main thread before the first meaningful paint. Route splitting and the font change help the bundle budget and the render-blocking path, but the Home screen still needs the eager shell, so the Lighthouse score stays flat. TTI rose by about 0.6 s in this run. That is within this environment's variance, and it is not yet explained. Re-measure on a device before drawing conclusions from it.

The main-thread wins that Lighthouse cannot see:
- **Exam clock.** The `TestEngine` no longer re-renders the question body, options and KaTeX output every 500 ms (clock) or every 1 s (per-question pill). Only the small clock and pill components re-render. Verified in headless Chromium: the clock ticks 30:00 → 29:58 in 2.6 s, the question pill counts, and navigation resets it per question with no console errors.
- **Lazy overlays.** Command palette, pass modal and install/guest sheets do not parse until opened.

## 3. Not measured yet (needs device lab or live data)

- INP on a real mid-range Android over throttled 4G.
- Live CBT with real question banks (KaTeX-heavy content). The harness used short plain-text questions.
- Long-list virtualisation (PYQs and notes): not in this PR.

## 4. Next steps to reach budget

1. Split `firebase/firestore` and `firebase/auth` into lazily-imported service modules (needs a protected-file review).
2. Adopt `LazyMotion` with `domAnimation` (not measured yet; expected to cut a meaningful part of the 41 kB gzip motion chunk).
3. Pre-render the Home shell (static HTML skeleton already exists in `index.html` preboot) so LCP is the shell, not the JS.
4. Service worker: move static assets from network-first to stale-while-revalidate.
