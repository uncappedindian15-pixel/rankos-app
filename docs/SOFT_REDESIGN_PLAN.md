# RANKOS Soft redesign: foundation-first world-class plan (v2)

Status: Parts 1 to 5 DONE (Home: bento accents unified to cobalt, capsule card accents soft; hero and cockpit kept). Part 6 DONE (Exams: exam code badge no longer clips, e.g. JEE MAIN; cards and filters already soft). Part 7 DONE (verified, no code change needed: Practice header, segmented tabs, empty state, PYQ folder cards look soft in light and dark; math and content untouched). Part 8 DONE (verified, no code change: Revise segmented tabs, queue card, vault empty state, saved empty state in light and dark). Known logic note, not changed: empty queue shows 'Session cleared: 0' with 100% bar (display logic, needs a decision). Part 9 DONE (verified, no code change: card face, Know It / Don't Know buttons, mastery chip in light and dark; grading wording and logic unchanged). Not tested in this pass: flip and swipe gestures. Part 10 DONE (Stats: verified; collector card intentionally dark; tier ladder cobalt; heatmap soft; Settings theme label now 'Soft Ivory' / 'Soft Charcoal' instead of old brand names). Part 11 AUDITED, no code change: Scorecard dark hero kept by design (gold text sits inside it); chart semantic colours (correct green, wrong rose, skipped slate) work on soft; ProgressHub DOM has no hardcoded colours, its hex values are only the share-card canvas (kept). Heatmap uses --rk-heat fallback (cobalt in soft). Not verified: a real post-test report (needs a completed test) and the dark heatmap. Part 12 DONE: 'Colour skin' row in Profile opens a sheet with 5 skins (Soft Ivory default, Butter Cream, Sapphire & Gold, Rolex Emerald, Amethyst Platinum). Fixed bug: skin handler only accepted sapphire/emerald/amethyst, so soft and butter silently fell back to sapphire. Verified soft to butter switch in browser. Part 13 DONE (verified, no code change): CLS measured 0 on Home in default, reduced-motion and lite modes, no page errors. Reduced-motion rules present in index.css and tokens.css; MotionConfig follows user preference; press feedback (.rk-press, scale 0.97) in place. Onboarding (Part 14, partial): hardcoded navy panels and gold accents in AuthAndOnboarding.jsx now read --rk-onb-* variables. Soft sets ice accent and navy panels; other skins keep the old hex fallbacks, so their look is unchanged. NOT visually verified: onboarding only shows for a signed-in user with no exam selected, and sign-in is not possible in this sandbox. Home regression check after the change: overflow 0, no page errors. Part 15 DONE: verification report in docs/SOFT_REDESIGN_VERIFICATION.md; PR #26 opened (not merged). Performance and LCP targets are NOT met (75 and 4.9 s, same as main). Follow-up needed.
Part 4 decision (change from 5-slot idea): dock keeps 4 tabs (Home, Practice, Revise, Stats) plus the centre quick-launch key, because it is an existing feature entry point (Blitz, Focus, Mistake drill, Leaderboard). Profile stays reached from the header avatar. Tab id 'insights' and label 'Stats' are unchanged.
Part 3 deviation: avatars and illustrations are code (SVG in src/design-system/soft-avatars.jsx), not generated images. Reason: one consistent style, tiny size, tokens-aligned colours. Known: empty-state tile stays light in dark mode (fix in Part 14).
Supersedes v1. The Soft tokens from commit e974ea4 and cockpit overrides from dd1c97a are
temporary scaffolding and will be replaced by Part 1.

## 1. Non-negotiables
- Content and data are untouched: question banks, options, answers, explanations, PYQs, notes,
  tricks, flashcard content, exam/subject/topic data, JSON/DB seeds, Hindi and English text,
  math/LaTeX, images and tables inside questions.
- Backend, `api/`, auth, DB schema, scoring, timer, tick cadence, submit/evaluation logic,
  IDs, routes, env files, deployment config: no change.
- Layout, hierarchy, navigation placement and visuals are free to change. No screen is copied
  from the current app. Every existing function stays reachable (feature parity checklist, Part 15).
- Flashcards stay Know / Don't Know until the user decides otherwise.
- Light and dark are both first-class. Dark is charcoal, not pure black.
- Hinglish speaking user; UI stays bilingual (Hindi/English) with no clipping.

## 2. Design principles
1. Calm study surface: one primary action per screen.
2. Soft, tactile depth: neumorphic raised and inset surfaces, used sparingly (hero, primary cards).
3. Information first: numbers (countdown, mastery, accuracy) are the hero, decoration is secondary.
4. Exam-aware: every screen knows the active exam (NEET, SSC CGL, SBI PO, RRB NTPC, AAI JE ATC, JEE Main).
5. Accessible by default: WCAG AA, 44px targets, reduced motion, lite mode, safe-area.

## 3. Foundation (Part 1)
Tokens (both themes, single source file `src/design/tokens.css`, names `--ds-*`):
- Color, light: canvas `#EEF1F6`, surface `#F5F7FA`, well `#E3E8F0`, ink `#121826`,
  ink-2 `#3B4456`, muted `#5F6B7E` (AA on canvas), accent `#2F6BFF` (cobalt), accent-2 `#7FB8FF`
  (sky), success `#1F9D62`, warning `#D97706`, danger `#D9434F`.
- Color, dark: canvas `#15181F`, surface `#1C2029`, well `#12151B`, ink `#EEF1F7`,
  ink-2 `#C4CBD8`, muted `#9AA3B5` (AA on canvas), accent `#7DB7FF`, accent-2 `#B8D9FF`,
  success `#4ADE9A`, warning `#F5B54A`, danger `#FF7B84`.
- Subject accents (A–E rhythm reused as color coding, not decoration): five hues kept AA on both themes.
- Type: serif display (Instrument Serif) for names and big numerals only; UI sans (Plus Jakarta Sans);
  numerals tabular. Scale 12/14/16/18/22/28/40/56. Hindi font fallback tested at each size.
- Spacing 4pt grid. Radius: 12 chips, 20 cards, 28 hero, 999 pills.
- Elevation: raised (light key + dark shadow), inset well, flat. Max two raised layers on one screen.
- Motion tokens: 120/200/320 ms, ease-out standard. Reduced motion removes transform, keeps opacity.

Icons: one line-icon set (Lucide), 2px, 24px grid, 20px inline.

Avatars and illustrations (new, custom):
- Avatar system: 12 original avatars (6 styles x 2 themes), built as flat-with-soft-shadow
  characters. Exam archetypes (not real people). User picks one in Profile.
- Illustrations: empty states (no test yet, no notes, no mistakes, offline) and the post-test hero.
- Generated as options with `generate_image` (two candidates per request), user picks.

## 4. Component library (Part 2)
Button (primary, secondary, ghost, icon), Chip, Pill tabs (segmented), Card (raised, flat, well),
Stat tile, Progress (bar, ring, runway), Day strip (7-day tubes), Countdown numeral,
Avatar, Empty state, Sheet/Modal, Toast, Bottom nav item, Input, Toggle, Checkbox, Tooltip.
Each component: light and dark story, focus ring, disabled, loading, Hindi overflow test.

## 5. Information architecture (structure, not copy)
Primary navigation (5 slots): Home, Practice, Revise, Progress, Profile.
Secondary: Exams (switcher inside Home and Practice), Blitz and Focus (inside Practice),
Settings (from Profile), Onboarding and auth (no change to logic).
Every existing route and feature maps to one of these slots (Part 15 checklist).

## 6. Screen blueprints
- Home: greeting with serif name, countdown numeral with exam switcher, 7-day strip, one
  primary action (next practice), readiness card (accuracy, mastery, streak), quick access
  grid (Chapter sets, PYQ vault, Mock test, Flashcards, Notes, Mistakes), mentor/tip card.
- Practice: exam picker, chapter sets, PYQ folders, Blitz and Focus entry, empty states.
- CBT launchpad: visual chrome only (header, rules sheet, confirm). Timer and tick logic untouched.
- Revise: segmented (Notes, Tricks, Mistakes, Flashcards), reader view with Hindi/English toggle.
- Flashcards: card face, Know / Don't Know, progress well.
- Progress: heatmap, tier ladder, subject mastery, post-test report (scorecard hero).
- Profile: avatar picker, exam, language, theme, skin, data and reset actions.
- Onboarding: sign-in, exam pick, goal date, avatar pick (visual only; logic unchanged).

## 7. Parts and acceptance
| # | Part | Output | Accept when |
|---|------|--------|-------------|
| 1 | Foundation | tokens file, type, elevation, icons, theme wiring | token audit passes both themes |
| 2 | Components | library plus story page | each component passes light/dark, focus, Hindi |
| 3 | Avatars and illustrations | 12 avatars, 4 empty-state illustrations (options) | user picks set |
| 4 | Shell | bottom nav, header, drawer, safe-area | 44px targets, active state in both themes |
| 5 | Home | new layout per section 6 | no overflow 360–1280, data unchanged |
| 6 | Exams | exam switcher and cards | every exam selectable, no data change |
| 7 | Practice and PYQ | chapter sets, PYQ folders | math and images render as before |
| 8 | CBT chrome | launchpad, confirm, question chrome | timer and tick logic untouched |
| 9 | Revise | segmented, reader | notes and tricks text unchanged |
| 10 | Flashcards | card face, buttons | grading unchanged |
| 11 | Progress | heatmap, ladder, subject mastery | charts use new palette, numbers unchanged |
| 12 | Post-test report | scorecard hero and sections | numbers unchanged |
| 13 | Profile, avatars, settings | avatar picker, theme, skin | choices persist |
| 14 | Onboarding and motion | flows and states, reduced motion | CLS < 0.05, no layout shift |
| 15 | Verification and PR | screenshots, feature parity, Lighthouse, PR | see section 8 |

## 8. Verification
- Widths 360, 390, 768, 1280 x light and dark x every screen above: no horizontal overflow.
- Console errors: none. Hindi and English on every screen.
- Feature parity checklist: every route and action from main is reachable (generated in Part 15).
- Content diff: zero changes to content and data files (verified by git diff path list).
- Lighthouse mobile before (main) and after, on same machine. Honest reporting; targets are
  performance >= 95, LCP < 2 s, TBT < 150 ms, CLS < 0.05, INP < 100 ms, initial JS < 150 KB gzip per route.
- Lint and tests as the repo provides. `validate:content` run with explicit path.

## 9. Risks
- Current performance is below target (Butter branch: 72 vs main 75). New foundation must include a
  performance budget per part, not only at the end.
- Hindi text widths are larger; test at 360 first.
- Neumorphism loses contrast if overused; use it on at most two layers and keep ink AA.
- Gold accents in shared components (motion.jsx ring, nav orb) must be re-tokenized in Parts 4 and 11.

## 10. Decisions needed from user
1. Approve the palette direction (cobalt on ivory, ice-blue on charcoal).
2. Approve avatar style (flat-with-soft-shadow characters, 12 options).
3. Approve the 5-slot navigation (Home, Practice, Revise, Progress, Profile).
