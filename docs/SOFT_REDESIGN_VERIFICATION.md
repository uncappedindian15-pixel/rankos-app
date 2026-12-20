# Soft redesign: final verification (Part 15)

Scope: presentation layer only. No change to question banks, content, data, API, auth, scoring,
timer or routes. Protected-path check against origin/main: no files changed in api/, src/services/,
src/shared/, firestore.rules, vercel.json, twa-manifest.json, public/.well-known, scripts/, cbt-engine/.
TestEngine.jsx: no change on this branch (its 4-line style change is already in main via PR #25).

## Overflow sweep (scrollWidth minus viewport, px)
Routes: /, /exams, /practice, /revise, /insights, /profile. Widths: 360, 390, 768, 1280.
Result: 0 px everywhere, 0 page errors. Light mode covered for all routes and widths.
Dark mode: confirmed by screenshot on Home, Exams, Practice, Revise, Stats (390px). The automated
dark pass did not switch theme on /exams, /revise and /profile (script selector issue), so dark
overflow on those three routes is verified only by the 390px screenshots.

## Overflow matrix (final)
96 combinations: widths 360/390/768/1280 x routes / /exams /practice /revise /insights /profile x light/dark x EN/Hindi.
Result: overflow 0 px everywhere, page errors 0, root theme matched the requested theme every time.
Hindi screenshots at 360px (Home, Exams) show nav labels and cards without clipping. Hindi coverage is partial. DECISION (user, final): Hindi content is NOT to be translated in this redesign; body copy stays as is:
much of the body copy (e.g. "Set your NEET date", "Filter exams...") is still English. This is a content decision, not a layout bug. Do not raise it again as a defect.

## Lighthouse (mobile preset, simulated throttling, same machine)
| Metric | main (before) | Soft branch (after) | Target |
|---|---|---|---|
| Performance | 75 | 75 | >= 95 |
| Accessibility | 100 | 100 | >= 95 |
| Best practices | 93 | 93 | >= 95 |
| SEO | 91 | 91 | >= 95 |
| LCP | 4.9 s | 4.9 s | < 2 s |
| CLS | 0 | 0 | < 0.05 |
| TBT | 150 ms | 180 ms | < 150 ms |
| FCP | 2.9 s | 2.8 s | — |

Honest read: visual redesign does not change performance (75 on both). LCP and performance targets
are NOT met on either build. TBT is about 30 ms higher, within run-to-run noise but not verified as
noise. An accessibility regression (colour contrast, 96) was found during this check and fixed by
darkening the soft light muted and text-accent tokens; it now matches main at 100.

Performance follow-up (this pass): added a preconnect to cdn.jsdelivr.net for the KaTeX CSS. Three runs after the change:
Perf 80 / 76 / 75, LCP 4.9 / 4.8 / 4.9 s, TBT 150 / 140 / 180 ms. Run-to-run noise is large (FCP 1.4 to 2.9 s), so the gain is not proven.
LCP element is the Home H1. It renders as soon as React mounts (no auth gate found), so LCP is bound by JS parse and mount time:
vendor bundle ~470 ms, firebase chunk (auth and DB, on the critical path) 429 KB raw.
Not done: KaTeX CSS self-hosting. The npm package is 0.19.1, the live CDN is 0.16.11. Switching versions could change math rendering, which is not allowed.
Not done: splitting firebase out of the first load. It is auth wiring, which is out of scope.

## Bundle (gzip)
- index JS: main 96.74 kB, branch 96.81 kB (target: < 150 kB per route, met)
- index CSS: branch 22.23 kB
- firebase chunk: 103.48 kB (unchanged, separate chunk)

## validate:content
Script requires a master-paper JSON as input. The repo has no such file, and no content changed on
this branch. Not run against data; nothing to validate.

## Feature parity (checked by code path and screens)
- Home, Exams directory, Practice (chapters, PYQ folders, empty states), Revise (mistakes, flashcards,
  saved), Stats (tier ladder, heatmap, badges, settings list), Profile (colour skin sheet, theme,
  language, notifications rows) reachable and rendering.
- Navigation: 4 tabs + centre quick-launch (Blitz, Focus, Mistake drill, Leaderboard) kept.
- Skin switch: all 5 skins accepted (fixed a bug that silently fell back to sapphire).

## Not verified (must be checked on a real account or device)
- Onboarding screen (needs a signed-in user with no exam selected; no sign-in in the sandbox).
- Scorecard after a real completed test (needs a test run; not started).
- Flashcard flip and swipe gestures. Grading wording and logic unchanged.
- Hindi layout at 360px on each screen (Hindi font loads; spot checks only).
- Emerald and Amethyst skins visually (CSS is from the older palette).
- Splash preboot is still dark (held for first paint).
- Reduced-motion and lite mode: CLS 0 checked; visual behaviour in a real browser not reviewed.

## Known follow-ups
- LCP and performance: profile the Home route. Candidates: hero fonts, decorative SVG and motion on first paint.
- Empty mistakes queue shows "Session cleared: 0" with a 100% bar (display logic decision needed).
- Empty-state illustration tile is light in dark mode.
