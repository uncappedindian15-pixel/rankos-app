# RANKOS "Soft" redesign: world-class plan

Direction: soft neumorphic system (ivory/grey light, charcoal dark), cobalt + ice-blue accents,
raised and inset tiles, serif hero kept (serif name, big countdown numeral, 7-day tubes).
Reference mockup chosen by user: light option 1 (greeting + countdown, day pills, mastery ring,
readiness card, Start CTA, 2x2 raised tiles, floating bottom nav).

Hard rules
- No clock or watch widget. No decorative time-of-day widgets that do not map to app data.
- Presentation only. No change to question banks, content, data, API, auth, scoring, timer, routes.
- Every screen works in light and dark. Dark is charcoal neumorphism, not pure black.
- Flashcards stay Know / Don't Know until the user decides otherwise.
- Keep existing features; restyle and restructure, do not remove functions.
- 44px tap targets, WCAG AA contrast, safe-area, no overflow at 360/390/768/1280, Hindi no clipping.

## Parts
| # | Part | Scope | Done when |
|---|------|-------|-----------|
| 1 | Foundation | Soft tokens (light + dark), neumorphic surface and well primitives, default skin = soft, font pairing | Home renders in soft light and dark, no overflow |
| 2 | Home hero and cockpit | Serif greeting, countdown numeral, 7-day tubes, mastery ring, readiness card, Start CTA | Matches reference structure, live data unchanged |
| 3 | Home tiles and quick access | 2x2 raised squircle tiles (Chapter Sets, PYQ Vault, Mock Test, Flashcards) with line icons | Tiles tap to same routes |
| 4 | Navigation | Floating bottom nav pill (5 items), header, drawer restyle, safe-area | Active state visible in both modes, 44px targets |
| 5 | Exams directory | Raised exam cards, target ticket, progress wells | Same actions, no data change |
| 6 | Practice and PYQ | Chapter sets, PYQ folders, empty states | Math and images render as before |
| 7 | CBT launchpad | Launchpad, confirm sheet, question screen chrome only | Timer and tick logic untouched; visual check only |
| 8 | Revise | Segmented control, notes, tricks, mistakes list | Labels wrap, no clipping |
| 9 | Flashcards | Card face, Know / Don't Know buttons, progress | Grading unchanged |
| 10 | Stats and progress | Dashboard widgets, heatmap, tier ladder, progress hub | Charts use soft palette |
| 11 | Post-test report | Scorecard hero and sections | Numbers unchanged |
| 12 | Settings and appearance | Theme toggle, skin picker (soft default, butter, sapphire, emerald, amethyst) | Choice persists |
| 13 | Motion and states | Press states, transitions, reduced-motion, lite mode | No layout shift, CLS < 0.05 |
| 14 | Verification and PR | Screenshots at 4 widths x 2 themes, Lighthouse, checklist, docs | PR with before/after and honest perf notes |

## Part 1 scope (in progress)
- `index.css`: `[data-accent="soft"]` tokens for light and dark (added).
- `App.jsx`: skin default is `soft` for new and guest sessions; saved choices are kept (done).
- Verify build and render. Screenshot light and dark at 390px.
