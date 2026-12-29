# RankVolt — Design System

Strict, token-driven design language for the RankVolt React + Vite + Tailwind app.
This document is the single source of truth for tokens, type, spacing and buttons.
For *what to steal* from the wider ecosystem (open-source repos, edtech
benchmarks, audit numbers and the prioritised craft roadmap), read
`docs/UI-UX-NORTH-STAR.md`. All UI should consume the `--rk-*`
CSS tokens defined in `index.css`; never invent a new theme color inline in a
component. Official Google glyph colors and the RankVolt brand mark are the
only intentional exceptions.

Brand: a serious, high-trust, distraction-free competitive-exam utility.
Aesthetic North Star: Linear / Raycast surface craft in **both** modes
(elevation via 1px borders and a one-step background lift, not heavy shadows),
impeccable restraint, shadcn/ui clarity, and mobile-first 360–390px layouts.

**Theme contract:** Light Mode is the default for exam-day readability. Deep
Dark Navy is the opt-in night-study mode, available through the shared theme
toggle. The app state is the single source of truth; the First Page is not
special-cased to one theme.

---

## 0. Zero-Fake-Data Rule (non-negotiable)

Never fabricate placeholder user counts, ratings, topper stats, streaks, or
"students enrolled" numbers. The First Page uses only the supported-exam registry
and honest product copy. Empty states say "No data yet" — never invent a figure.

---

## 1. Color Tokens

`:root, [data-theme="light"]` defines the light default. `[data-theme="dark"]`
defines the opt-in Deep Dark Navy theme. Both scopes are explicit so a nested
screen cannot inherit the wrong palette from `<html>`.

| Token | Role | Light (default) | Dark (opt-in) |
|---|---|---|---|
| `--rk-bg-0` | **Canvas** (page base) | `#F4F6FA` | `#040508` |
| `--rk-bg-1` | Canvas tint / wells | `#EAEEF6` | `#080A10` |
| `--rk-surface-1` | **Surface** (cards, sheets) | `#FFFFFF` | `#0B0E15` |
| `--rk-surface-2` | Elevated / inset surface | `#F0F3F9` | `#121722` |
| `--rk-surface-3` | Strongest surface / hover well | `#E3E8F2` | `#1A2130` |
| `--rk-border` | Subtle 1px border | `rgba(11,18,33,0.09)` | `rgba(230,190,115,0.13)` |
| `--rk-border-strong` | 1px emphasis border | `rgba(11,18,33,0.17)` | `rgba(230,190,115,0.28)` |
| `--rk-ink` | **Primary text** (Deep Navy in light) | `#0B1221` | `#F5F3EE` |
| `--rk-muted` | Secondary copy | `#5A657A` | `#9198A8` |
| `--rk-action` | Solid primary / active fill | `#A6792A` (rich gold) | `#E6BE73` (champagne gold) |
| `--rk-action-hover` | Primary hover fill | `#D6A84E` | `#F3D28F` |
| `--rk-action-text` | Text on primary/action fill | `#06070B` | `#06070B` |
| `--rk-gold` | Gold CTA / focal accent | `#A6792A` | `#E6BE73` |
| `--rk-gold-bright` | Gold hover / bright accent | `#D6A84E` | `#FAEAAC` |
| `--rk-gold-ink` | Small gold text on a light tint | `#7A5612` | `#F8E2A8` |
| `--rk-gold-cta-ink` | Text on a gold CTA fill | `#06070B` | `#06070B` |
| `--rk-gold-soft` | Gold tint fill (badges) | `#FBF4E2` | `rgba(230,190,115,0.13)` |
| `--rk-gold-border` | Gold hairline | `rgba(167,121,42,0.38)` | `rgba(230,190,115,0.34)` |
| `--rk-accent` / `--rk-accent-text` / `--rk-accent-ink` | Electric accent, readable ink on accent fills, and small accent text | `#2557F5` / `#FFFFFF` / `#1B42C4` | `#E6BE73` / `#06070B` / `#F8E2A8` |
| `--rk-success` / `--rk-danger` | Semantic feedback | (per `index.css`) | (per `index.css`) |

**Rules**
- Light Mode uses the crisp off-white canvas, white surfaces, Deep Navy primary
  text, and subtle 1px `--rk-border` lines. Dark Mode uses the same spacing,
  typography, borders, and control geometry with a deep-navy canvas.
- Canvas → Surface → Elevated: differentiate only with a 1px `--rk-border` and a
  one-step background lift. `--rk-elev-1/2` shadows are reserved for
  reward/celebration moments, not ordinary cards.
- Text: `--rk-ink` on canvas/surface must clear WCAG AA. `--rk-muted` is for
  secondary copy ≥12px only. Use `--rk-gold-ink` for small gold text on a light
  tint; do not use bare gold as small text on the off-white canvas.
- Gold is a focal accent only — **max 10% of any screen's visual weight** (one
  CTA, one active state, one accent line). Where a gold CTA is used, its ink uses
  `--rk-gold-cta-ink` / `--rk-action-text`, never white text on light gold. Base
  themes use `#06070B`; soft light uses `#000000` on `#2F6BFF` (4.67:1), because
  the base deep ink is only 4.48:1 there. The First Page reserves refined gold
  for tiny accents such as the lightning mark.
- Accent discipline: use at most one focal accent per screen. Shared screens may
  use one gold CTA or active state; the First Page uses only a tiny gold micro-accent.

### Reference AA contrast pairs

These pairs were checked with the WCAG relative-luminance formula (normal text
requires 4.5:1; the values below are the measured ratios):

| Pair | Light | Dark |
|---|---:|---:|
| Primary ink / canvas | 17.29:1 | 18.38:1 |
| Muted text / canvas | 5.43:1 | 7.05:1 |
| Muted text / surface | 5.87:1 | 6.67:1 |
| Action text / action fill | 5.17:1 | 11.48:1 |
| Action text / hover fill | 9.18:1 | 13.83:1 |
| Gold-ink / gold-soft | 6.04:1 | — |

The official Google button keeps Google's own brand colors. Surrounding auth and
fallback controls use the theme tokens above; the First Page uses no gold frame.

---

## 2. Typography Scale

Fonts (self-hosted via `@fontsource`, see `main.jsx`):
`--rk-font-display` Space Grotesk · `--rk-font-sans` Plus Jakarta Sans ·
`--rk-font-mono` JetBrains Mono · `--rk-font-hi` Noto Sans Devanagari.

Tight, high-signal scale. Step ratio ≈ 1.25. No more than one display size per
screen.

| Name | Size | Weight | Line | Tracking | Font | Use |
|---|---|---|---|---|---|---|
| Display XL (hero) | 38 → 50px | 800 | 1.03 | -0.03em | Display | First Page H1 only |
| H2 | 24 → 28px | 700 | 1.1 | -0.02em | Display | Section titles |
| H3 | 18px | 700 | 1.2 | -0.01em | Display | Card titles |
| Body | 15px | 400/500 | 1.5 | 0 | Sans | Default copy |
| Caption | 13px | 500 | 1.45 | 0 | Sans | Meta, labels |
| **Micro / Legal** | **12px (hard floor)** | 500 | 1.5 | 0 | Sans | Footnotes, T&Cs |
| Mono label | 12px | 700 | 1 | 0.16em | Mono | UPPERCASE eyebrows, badges |
| Micro label (`.rk-micro`) | 11px | 600 | 1.2 | 0.04em | Mono/Sans | UPPERCASE eyebrows inside dense cards |

**Hard rules**
- **12px is the minimum for sentence-case copy.** The one exception is an
  UPPERCASE micro-label rendered through `.rk-micro` (11px / 600 / 0.04em) —
  arbitrary 8–11px font classes stay banned.
- **Mobile must not rescale the ramp.** `html` pins `text-size-adjust: 100%`, and
  the 16px field floor (iOS focus-zoom guard) is scoped to iOS via
  `@supports (-webkit-touch-callout: none)` — applying it on Android forced
  search fields and selects to 16px inside 11–13px rows, which reads as
  "irregular, too big" on every screen.
- **Perceived size = case × tracking × weight, not just px.** 12px extrabold
  uppercase with 0.10em tracking reads like a 15px headline on a 360px phone;
  the same label at 11px/600/0.04em reads like a label. When a dashboard feels
  "too big", cut tracking and weight before cutting point size.
- **Home is on one audited ramp** (`tests/homeTypeScale.test.js` fails CI on any
  off-scale size or radius):

  | Role | Size / weight | Example |
  |---|---|---|
  | Screen greeting | 17px / 700 | "Hello, Pushpendra" |
  | Section heading | 15px / 700 | "What do you want to practice today?" |
  | Card + tile title | 13px / 700 | "Today's Targets", "PYQs" |
  | Value / metric number | 13px / 700 | "17%", "5/60" |
  | Row title, button | 12px / 600–700 | "AFCAT Full Mock 1" |
  | Micro label | 11px / 600 | `.rk-micro` eyebrows, day letters |
  | Meta / sub-line | 11px / 500 | "Across all your tests" |
  | Hero number | 18px (20px ≥ sm) | readiness score only |

  Radii: **10** (chip / icon well) · **12** (row, input) · **14** (card, tile,
  CTA) · **full** (pill). Nothing in between.

  Admin Studio runs one notch tighter: screen title 16px / 700, KPI numbers
  15px (16 ≥ sm), tabs + chips + fields 11px. **11px is the floor for meta and
  admin chrome; 8–10.5px stays banned.**
- **Density budget for Home on a 360px phone:** header ≤ 88px, progress card
  ≤ 330px, primary action ≤ 52px, tiles ≤ 90px tall. If a new block pushes past
  the budget, tighten the block — do not shrink the page's scroll room.
- Hindi / Devanagari (`[data-lang="hi"]`): use `--rk-font-hi`, and increase
  line-height by ~1.08×. Never let EN/हिंदी toggle clip or overflow its control;
  controls must size to the longer of the two scripts.
- One display size per viewport. Hierarchy comes from weight + color + spacing,
  not from many sizes.
- Numeric / marking data (`+3 / −1`, `₹99`) uses `--rk-font-mono` + the
  `font-mono-num` class for tabular alignment.

---

## 3. Spacing & Radius

**Spacing** — 4px base grid. Use the tokens, not arbitrary values:
`--rk-sp-1` 4 · `--rk-sp-2` 8 · `--rk-sp-3` 12 · `--rk-sp-4` 16 ·
`--rk-sp-5` 20 · `--rk-sp-6` 24 · `--rk-sp-8` 32.

- Vertical rhythm between major blocks: 24–32px (`sp-6`/`sp-8`).
- Intra-card padding: 20px (`sp-5`); dense controls 12–16px.
- Section side padding: `sp-5` (20px) mobile, `sp-8` (32px) ≥768px.
- **Touch targets: minimum 44 × 44px.** This includes icon-only buttons, exam
  pills, language toggles, option rows, redirect links, and footer legal links.

**Radius** — three radii + pill. No other values.
`--rk-r-xs` 4 (badges/inline chips) · `--rk-r-sm` 12 (buttons, inputs, option
rows) · `--rk-r-md` 20 (cards, surfaces) · `--rk-r-lg` 28 (large sheets/modals) ·
`9999px` = pill (chips, toggles, segmented controls only).

- A surface and everything inside it share one radius family: a `rk-r-md` card
  holds `rk-r-sm` controls — never mix stray radii except true pills.
- Borders are **1px** `--rk-border`. No 1.5px/2px experiments. No gradients on
  borders.

---

## 4. Button Hierarchy

Three visual levels; `gold` is the token-driven alias for the primary CTA, not a
fourth visual language.

| Level | Class / variant | Fill | Text | Border | Use |
|---|---|---|---|---|---|
| **Primary** | `rk-btn-primary` / `primary` / `gold` | `--rk-action` / `--rk-gold` | `--rk-action-text` / `--rk-gold-cta-ink` | none / gold hairline | The single highest-intent action (Sign in, Start mock). |
| **Secondary** | `rk-btn-secondary` / `secondary` | `--rk-surface-1` or `--rk-surface-2` | `--rk-ink` | 1px `--rk-border-strong` | Alternative / supporting action. |
| **Ghost** | text link | transparent | `--rk-ink` / `--rk-muted` | none, underline-on-hover | Low-emphasis redirect and legal links. |

**Rules**
- Shared gold buttons use `--rk-gold-cta-ink` on their gold fill. The base
  light/dark value is deep ink (`#06070B`); soft light uses pure black for AA,
  and soft dark uses `#15181F`. The First Page is the deliberate exception: it renders the native Google button
  directly without an outer frame and uses a theme-aware ink/off-white redirect
  CTA. Refined gold stays limited to micro accents on that screen.
- One primary per screen. If two actions seem equal, demote one to secondary or
  ghost.
- Min height 44px (52px for the dominant sign-in pill on shared screens). Full-width on mobile.
- Active state: `scale(0.97)` micro-press, 150ms (`--rk-dur-tap`). No glow or
  neon.
- Icons: crisp inline SVG only (lucide-react). No emoji or raster icons.

---

## 5. Anti-Slop — Do's & Don'ts

**Do**
- Drive every color, radius, space, and shadow from `--rk-*` tokens.
- Express elevation with 1px low-opacity borders + a one-step background lift.
- Keep signal-to-noise high: one focal accent, generous whitespace, tight type
  scale.
- Size every control to its longest bilingual label; let Devanagari breathe.
- Use real, muted, high-trust language. Empty > fake.
- Give Light and Dark the same intentional hierarchy and interaction geometry.

**Don't**
- ❌ Hardcode theme hex/rgba in components. Token-drift is the #1 defect.
- ❌ Glowing neon gradients, radial spotlight backgrounds, or heavy drop shadows
  for ordinary elevation.
- ❌ Nest a card inside a card. The First Page must not reintroduce a sample CBT
  widget or an exam-switcher strip.
- ❌ Inconsistent radii/padding within one surface.
- ❌ Generic SaaS filler, fake topper quotes, stars, or invented social proof.
- ❌ Sub-12px text, sub-44px touch targets, or text that clips/overflows at 360px.
- ❌ Spend gold on more than ~10% of the screen (outside the First Page's tiny accents) or on more than one focal accent.
- ❌ Two Pass/upgrade surfaces on one screen. One price-led CTA, one place
  (`Home`: the metal Pass card). Status elsewhere is a quiet chip — never a
  44px price pill, never a second gold banner inside another card.
- ❌ More than one display-size number per screen. On `Home` the readiness value
  is the only one; card metrics stay at 16–20px.
- ❌ Install a third-party component framework — compose from these primitives.

---

## 6. Token → Primitive Map (for implementers)

`index.css` defines `.rk-surface`, `.rk-acrylic-block`, `.rk-btn-primary`,
`.rk-btn-secondary`, `.rk-input`, `.rk-pill-gold`, and related primitives. Build
screens from these classes plus the tokens above. When editing a screen, replace
every inline theme color with the matching `--rk-*` token so light/dark stay
correct by construction. `Card`, `Button`, `Chip`, and `SegmentedControl` in
`src/design-system/index.jsx` already consume the shared tokens.

---

## 7. Theme Boot, PWA & Verification

- `index.html` ships `data-theme="light"` and `theme-color #F4F6FA`, so a new
  visitor never starts with a dark or white flash.
- `public/preboot.js` reads the saved `rankvolt_prod_state_v1` state (with legacy
  fallbacks) before React mounts. It applies `data-theme`, `color-scheme`, the
  legacy preboot class, and `theme-color`: light `#F4F6FA`, dark `#040508`.
  Missing/corrupt storage safely falls back to Light.
- `App.jsx` keeps `<html>`, the React root, and the meta theme-color synchronized
  after every theme toggle. Saved Dark remains Dark; only a missing or invalid
  saved theme defaults to Light. Shared presentational components also default
  to Light when their optional `isDark` prop is omitted; explicit dark-only brand
  or scorecard treatments remain intentional.
- Public legal footer links retain real `/terms`, `/privacy`, and `/refund`
  destinations so they work in a standalone PWA and can be opened in a new tab.
  `onOpenLegal` remains wired for existing in-app modal callers such as
  PassScreen; it is not a replacement for those public URLs.
- Verification requires lint, production build, programmatic contrast checks,
  and 360px / 1440px layout checks. Google Sign-In must remain clickable and
  initialize GIS without an overlay intercepting the button.

---

## 8. First Page composition

- Mobile uses a minimal logo/theme/install top bar, a wrapped exam-coverage row,
  a tight two-to-three-line hero, one elevated auth card, a lightweight value
  list, and a grounded footer. There is no sample CBT preview or horizontal exam
  switcher.
- Desktop (1024px+) uses a centered two-column grid: hero, exam tags and value
  list on the left; the elevated auth card on the right.
- The auth card owns the native, rectangular Google button without a competing
  outer pill frame. Its fallback redirect CTA uses `--rk-ink` / `--rk-bg-0`;
  refined gold is limited to tiny accents.
- Exam tags and value items are non-interactive, quietly wrapped content. Every
  actual button or link, including legal and footer actions, has a minimum 44px
  touch target. Legal links retain public URLs when no in-app `onOpenLegal`
  handler is supplied.
