# Butter redesign: design system, verification and performance

## Scope
Presentation layer only. Data, question banks, content, API routes, auth, Firestore rules,
scoring, timer and evaluation logic are unchanged. The one protected file touched is
`src/features/cbt-engine/TestEngine.jsx`, and only 4 style/class lines changed (launchpad header
CSS vars). No timer, tick, submit or scoring code was edited.

## Tokens (index.css)
Activated with `data-accent="butter"`, which is the default for new and guest sessions.
Light is the default theme. Saved sapphire, emerald and amethyst choices are kept.

| Token | Light (Butter) | Dark (Midnight Butter) |
|---|---|---|
| bg-0 / bg-1 | #FAF3DC / #F4EBCB | #0D0E11 / #121319 |
| surface-1 / 2 / 3 | #FFFDF5 / #FBF5E3 / #F3EBCF | #16171C / #1B1C22 / #23252D |
| ink | #103B3B | #F6F1E3 |
| action (CTA, today) | #F2C230 | #F4C430 |
| terracotta (secondary) | #0F5C5C | #4FC3B8 |
| gold | #C8920E | #F4C430 |

- Type: Instrument Serif (names, section titles), Plus Jakarta Sans (UI), JetBrains Mono (numerals).
- Radius: 22 tiles, 24 cards, 99 pills (CTA, nav, subject rows, bars).
- Shapes: hex icon badges (`.rk-butter-hex`, plus hex tiles in Home modes), raised and inset layers.
- Subject letters A to E: #8FD14F, #F59E3B, #F0625A, #8B7CF6, #38C9D6 (toned per theme).
- Icons: Lucide, 18px in badges, 2.2 stroke.
- Motion: transform and opacity only. Progress bars use `scaleX`. Reduced-motion rule is global.

## Screens covered
Home (greeting, cockpit, bento tiles, queue), bottom nav and header, exam directory and
target ticket, Practice (chapter and PYQ tabs, empty state illustration), CBT launchpad header,
Revise (segmented control wrap fix), Stats (identity card kept dark by design, tier ladder,
progress hub, heatmap palette), PWA manifest colours.

## Known gaps (not done in this PR)
- Settings Appearance picker: `ACCENT_SKINS` is defined but never rendered, so users cannot switch skins in UI.
- Post-test report (Scorecard) hero remains the dark cinematic reward style.
- Share card (canvas) remains dark brand artwork.
- Flashcards keep Know / Again. Again/Hard/Good/Easy needs a logic and data change, so it is a separate decision.
- Splash (`index.html` preboot) remains dark for first paint.
- `WarPrimitives.jsx` and `motion.jsx` (one bar each) still animate `width`. ArcadeAndFocus timer bar intentionally unchanged.
- HomeDashboard accordion animates `height`.
- Mastery ring gradient is shared and is blue-navy in light; sapphire skin relies on it.

## Verification
- `npx vite build`: pass. No build warnings.
- No `lint` or `test` script exists in package.json. Type-check: none (JavaScript project).
- `validate:content` requires a master-paper path argument, and no data changed, so it was not run.
- Overflow (scrollWidth minus viewport) on the Home screen: 0 px at 360, 390, 768 and 1280.
- Console and page errors: none on Home, Practice, PYQ, Revise, Stats and the CBT launchpad route.
- Visual checks (Puppeteer, sample data): Home light and dark, nav, exam directory, Practice, PYQ, Revise, Stats, empty states.
- Not verified: live-data and non-zero progress states, Scorecard after a real attempt, admin studio,
  Hindi-language layouts at 360px, and reduced-motion and lite-mode behaviour in a browser.

## Performance (Lighthouse mobile preset, simulated throttling, same machine for both builds)
| Metric | main (before) | Butter branch (after) | Target |
|---|---|---|---|
| Performance | 75 | 72 | >= 95 |
| Accessibility | 100 | 100 | >= 95 |
| Best practices | 93 | 93 | >= 95 |
| SEO | 91 | 91 | >= 95 |
| LCP | 4.9 s | 5.1 s | < 2 s |
| CLS | 0 | 0 | < 0.05 |
| TBT | 140 ms | 230 ms | < 150 ms |
| FCP | 2.9 s | 3.0 s | — |
| Entry JS (gzip) | 96.37 kB | 96.74 kB | < 150 kB per route |
| Firebase chunk (gzip) | 103.48 kB | 103.48 kB | separate chunk (loaded-route check not done) |
| CSS (gzip) | — | 20.47 kB | — |

Honest read: the performance, LCP and TBT targets are not met. The branch is slightly slower
than main in this test (performance -3, TBT +90 ms). Likely contributors (not profiled): additional CSS and
decorative layers, and the nav blur. Next steps: profile TBT on the Home route, defer
non-critical decorative SVG and motion, and confirm the Firebase chunk is off the first-paint path.

## Test checklist
- [ ] Home light and dark at 360, 390, 768, 1280 px: no overflow.
- [ ] Hindi UI on Home and Practice at 360 px: no clipping.
- [ ] Bottom nav: safe-area inset respected on a notched device.
- [ ] Exam directory: target ticket border and progress.
- [ ] Practice: chapter and PYQ tabs, empty state illustration.
- [ ] CBT: launchpad header, palette states, timer urgency (visual only).
- [ ] Revise: segmented control labels wrap, queue and flashcard controls.
- [ ] Stats: tier ladder, progress hub empty and non-empty states.
- [ ] Reduced motion on: progress bars, cockpit ring, nav.
- [ ] Lite mode on: no decorative motion.
- [ ] Theme toggle: light to dark and back, with no flash of wrong colours.
- [ ] Protected files unchanged: `api/`, `src/services/`, `src/shared/testUtils.js`, `firestore.rules`, `vercel.json`, `twa-manifest.json`, data and content.
