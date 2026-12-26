# RankVolt — Design System

Strict, token-driven design language for the RankVolt React + Vite + Tailwind app.
This document is the single source of truth. **All UI must consume the `--rk-*` CSS
tokens defined in `index.css`; never hardcode hex/rgba inline in components.** Component
edits are out of scope for this document — it only defines the system.

Brand: a serious, high-trust, distraction-free competitive-exam utility.
Aesthetic North Star: Linear / Raycast dark-surface craft (elevation via 1px
low-opacity borders, not heavy shadows), impeccable (no AI-slop), shadcn/ui
(clean, accessible, unbloated — no heavy UI frameworks), mobile-first 360–390px.

---

## 0. Zero-Fake-Data Rule (non-negotiable)

Never fabricate placeholder user counts, ratings, topper stats, streaks, or
"students enrolled" numbers. Real interactive samples only (see `SAMPLE_PREVIEW`
in `LoginScreen.jsx`). Empty states say "No data yet" — never invent a figure.

---

## 1. Color Tokens

**Foundation = Deep Dark Navy.** Dark is the *default* theme (`data-theme="dark"`).
Light is a secondary, opt-in theme. The logged-out First Page must open in dark navy.
Gold is a focal accent only — **max 10% of any screen's visual weight** (one CTA,
one active state, one accent line). If more than ~10% of pixels are gold, pull back.

| Token | Role | Dark (default) | Light |
|---|---|---|---|
| `--rk-bg-0` | **Canvas** (page base) | `#040508` | `#F4F6FA` |
| `--rk-bg-1` | Canvas tint / wells | `#080A10` | `#EAEEF6` |
| `--rk-surface-1` | **Surface** (cards, sheets) | `#0B0E15` | `#FFFFFF` |
| `--rk-surface-2` | **Elevated surface** (nested/inset) | `#121722` | `#F0F3F9` |
| `--rk-surface-3` | Strongest surface / hover well | `#1A2130` | `#E3E8F2` |
| `--rk-border` | 1px subtle border | `rgba(230,190,115,0.13)` | `rgba(11,18,33,0.09)` |
| `--rk-border-strong` | 1px emphasis border | `rgba(230,190,115,0.28)` | `rgba(11,18,33,0.17)` |
| `--rk-ink` | **Text primary** (high contrast) | `#F5F3EE` | `#0B1221` |
| `--rk-muted` | **Text secondary** | `#9198A8` | `#5A657A` |
| `--rk-gold` | **Accent** (CTA / active / focal) | `#E6BE73` | `#B88830` |
| `--rk-gold-bright` | Gold on dark, hover/active | `#FAEAAC` | `#D6A84E` |
| `--rk-gold-soft` | Gold tint fill (badges) | `rgba(230,190,115,0.13)` | `#FBF4E2` |
| `--rk-gold-border` | Gold hairline | `rgba(230,190,115,0.34)` | `rgba(184,136,48,0.34)` |
| `--rk-action` | Solid primary-button fill | `#E6BE73` (gold) | `#B88830` (gold) |
| `--rk-action-text` | Text on primary button | `#06070B` | `#FFFFFF` |
| `--rk-action-hover` | Primary hover fill | `#F3D28F` | `#A6792A` |
| `--rk-success` / `--rk-danger` | Semantic feedback | (per `index.css`) | (per `index.css`) |

**Rules**
- Canvas → Surface → Elevated: differentiate *only* with a 1px `--rk-border` and a
  one-step background lift. **No drop shadows for elevation** (see §5). The
  `--rk-elev-1/2` shadows in `index.css` are reserved for reward/celebration moments only.
- Text: `--rk-ink` on canvas/surface must clear WCAG AA. `--rk-muted` is for
  secondary copy **≥12px** only. Gold text (`--rk-gold`) may be used as a focal line
  at display sizes; as *small* text (≤14px) it must still clear 4.5:1 — prefer
  `--rk-gold-soft` fills + `--rk-ink`/`--rk-gold-bright` text over bare gold-on-canvas.
- Accent discipline: one gold CTA per screen, gold for the *single* active state
  (e.g. selected exam pill), gold for one focal accent (e.g. headline keyword). Nothing else.

---

## 2. Typography Scale

Fonts (self-hosted via `@fontsource`, see `main.jsx`):
`--rk-font-display` Space Grotesk · `--rk-font-sans` Plus Jakarta Sans ·
`--rk-font-mono` JetBrains Mono · `--rk-font-hi` Noto Sans Devanagari.

Tight, high-signal scale. Step ratio ≈ 1.25. No more than one display size per screen.

| Name | Size | Weight | Line | Tracking | Font | Use |
|---|---|---|---|---|---|---|
| Display XL (hero) | 38 → 50px | 800 | 1.03 | -0.03em | Display | First Page H1 only |
| H2 | 24 → 28px | 700 | 1.1 | -0.02em | Display | Section titles |
| H3 | 18px | 700 | 1.2 | -0.01em | Display | Card titles |
| Body | 15px | 400/500 | 1.5 | 0 | Sans | Default copy |
| Caption | 13px | 500 | 1.45 | 0 | Sans | Meta, labels |
| **Micro / Legal** | **12px (hard floor)** | 500 | 1.5 | 0 | Sans | Footnotes, T&Cs |
| Mono label | 11px | 700 | 1 | 0.16em | Mono | UPPERCASE eyebrows, badges |

**Hard rules**
- **12px is the absolute minimum** for any readable text. The current 10.5px legal line
  is forbidden. Bump to 12px or demote to a link.
- Hindi / Devanagari (`[data-lang="hi"]`): use `--rk-font-hi`, and **increase line-height
  by ~1.08×** (Devanagari needs more vertical room). Never let EN/हिंदी toggle clip or
  overflow its control — controls must size to the longer of the two scripts.
- One display size per viewport. Hierarchy comes from weight + color + spacing, not
  from many sizes.
- Numeric / marking data (`+3 / −1`, `₹99`) uses `--rk-font-mono` + the `font-mono-num`
  class for tabular alignment.

---

## 3. Spacing & Radius

**Spacing** — 4px base grid. Use the tokens, not arbitrary values:
`--rk-sp-1` 4 · `--rk-sp-2` 8 · `--rk-sp-3` 12 · `--rk-sp-4` 16 ·
`--rk-sp-5` 20 · `--rk-sp-6` 24 · `--rk-sp-8` 32.

- Vertical rhythm between major blocks: 24–32px (`sp-6`/`sp-8`).
- Intra-card padding: 20px (`sp-5`); dense controls 12–16px.
- Section side padding: `sp-5` (20px) mobile, `sp-8` (32px) ≥768px.
- **Touch targets: minimum 44 × 44px.** Icon-only buttons, exam pills, language
  toggles, and option rows must all meet this. (Current: theme toggle 36px, exam
  pills 25px, EN/हिंदी 23px, option rows 43px — all non-compliant, fix required.)

**Radius** — three radii + pill. No other values.
`--rk-r-xs` 4 (badges/inline chips) · `--rk-r-sm` 12 (buttons, inputs, option rows) ·
`--rk-r-md` 20 (cards, surfaces) · `--rk-r-lg` 28 (large sheets/modals) ·
`9999px` = pill (chips, toggles, segmented controls only).

- A surface and everything *inside* it share one radius family: a `rk-r-md` card holds
  `rk-r-sm` controls — never mix `rk-r-md` outer with stray `rounded-full` inner boxes
  except true pills.
- Borders are **1px** `--rk-border`. No 1.5px/2px experiments. No gradients on borders.

---

## 4. Button Hierarchy

Exactly three button kinds. No other variants.

| Level | Class | Fill | Text | Border | Use |
|---|---|---|---|---|---|
| **Primary** | `rk-btn-primary` | `--rk-action` (gold) | `--rk-action-text` | none | The **single** highest-intent action per screen (Sign in, Start mock). |
| **Secondary** | `rk-btn-secondary` | `--rk-surface-1` | `--rk-ink` | 1px `--rk-border-strong` | Alternative / supporting action (Install app, Switch exam). |
| **Ghost** | (text link) | transparent | `--rk-ink`/`--rk-muted` | none, underline-on-hover | Low-emphasis: "Trouble signing in?", legal links. |

**Rules**
- **Gold = primary CTA.** The most important conversion action wears gold, not obsidian.
  (The current First Page renders "Continue with Google" in near-black `#0B1221` while
  gold is spent on a headline word — invert this: gold CTA, ink headline accent optional.)
- One primary per screen. If two actions seem equal, demote one to secondary/ghost.
- Min height 44px (52px for the dominant sign-in pill). Full-width on mobile.
- Active state: `scale(0.97)` micro-press, 150ms (`--rk-dur-tap`). No glow, no neon.
- Icons: crisp inline SVG only (lucide-react). No emoji, no raster icons.

---

## 5. Anti-Slop — Do's & Don'ts

**Do**
- Drive every color, radius, space, and shadow from `--rk-*` tokens.
- Express elevation with 1px low-opacity borders + a one-step background lift.
- Keep signal-to-noise high: one focal accent, generous whitespace, tight type scale.
- Size every control to its longest bilingual label; let Devanagari breathe.
- Use real, muted, high-trust language. Empty > fake.

**Don't**
- ❌ Hardcode hex/rgba in components (`#0B1221`, `rgba(15,23,42,0.12)`, `#9A6B14`…).
  Token-drift is the #1 current defect — migrate to `--rk-*`.
- ❌ Glowing neon gradients, radial "spotlight" backgrounds, or heavy drop shadows for
  ordinary elevation.
- ❌ Nest a card inside a card (the CBT preview must not sit in another bordered box).
- ❌ Inconsistent radii/padding within one surface.
- ❌ Generic SaaS filler ("Join thousands of aspirants!", fake topper quotes, stars).
- ❌ Sub-12px text, sub-44px touch targets, or text that clips/overflows on 360px.
- ❌ Spend gold on more than ~10% of the screen or on more than one active accent.
- ❌ Install a third-party component framework — compose from these primitives only.

---

## 6. Token → Primitive Map (for implementers)

`index.css` already defines `.rk-surface`, `.rk-acrylic-block`, `.rk-btn-primary`,
`.rk-btn-secondary`, `.rk-input`, `.rk-pill-gold`, etc. Build screens from these classes
plus the tokens above. When editing the First Page, replace every inline `style={{…}}`
color with the matching `--rk-*` token so light/dark stay correct by construction.
