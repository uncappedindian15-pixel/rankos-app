# RANKOS design system (v2 foundation)

Source of truth: `index.css` (existing `--rk-*` tokens, light "Platinum Sapphire" and dark "Nova Obsidian" themes) plus `src/design-system/tokens.css` (additive, v2) and `src/design-system/index.jsx` (components).

Nothing in this layer changes existing class names or variables. Existing screens keep working unchanged, and new components can be adopted screen by screen.

## 1. Tokens

### Colour (existing, dark-first)
| Token | Role |
| --- | --- |
| `--rk-bg-0` / `--rk-bg-1` | Page background (dark base `#06070B` family) |
| `--rk-surface-1/2/3` | Card, inset, track surfaces |
| `--rk-ink`, `--rk-ink-2`, `--rk-muted` | Primary, secondary, tertiary text |
| `--rk-border`, `--rk-border-strong` | Hairlines and interactive borders |
| `--rk-action`, `--rk-action-hover`, `--rk-action-text`, `--rk-action-soft`, `--rk-action-ink` | Primary action and sapphire accent |
| `--rk-success`, `--rk-gold`, `--rk-danger` | Status (always paired with text, never colour alone) |

### Elevation (new)
`--rk-elev-1` (cards), `--rk-elev-2` (sheets), `--rk-elev-3` (modals). Shadows are paint-only and never animated.

### Motion (new)
| Token | Value | Use |
| --- | --- | --- |
| `--rk-dur-fast` | 120 ms | Press feedback |
| `--rk-dur-base` | 220 ms | State changes |
| `--rk-dur-slow` | 420 ms | Entrances |
| `--rk-ease-out` | `cubic-bezier(0.22,1,0.36,1)` | Default |
| `--rk-ease-spring` | `cubic-bezier(0.34,1.56,0.64,1)` | Playful settle (rewards only) |

Rules: animate only `transform` and `opacity`. Respect `prefers-reduced-motion` and `[data-lite="true"]` (the existing low-end toggle). Both disable shimmer and rise animations, and keep state changes.

### Type scale (new, px)
`--rk-type-xs` 12 · `--rk-type-sm` 14 · `--rk-type-md` 16 · `--rk-type-lg` 20 · `--rk-type-xl` 28 · `--rk-type-2xl` 36.

Hindi (`data-lang="hi"`) keeps its taller line-heights from `index.css`. Numbers use `font-mono-num`, so counts do not jitter when they change.

### Fonts
Self-hosted via `@fontsource`: Plus Jakarta Sans (UI), Space Grotesk (display), JetBrains Mono (numerals), Noto Sans Devanagari (Hindi). Only `latin` and `devanagari` subsets, `font-display: swap`. The language toggle does not change the font stack, so layout does not shift.

### Spacing, radius, touch
Existing 4/8 pt spacing scale (`--rk-sp-*`) and radii (`--rk-r-sm` 12, `--rk-r-md` 20, `--rk-r-lg` 32). Minimum tap target `--rk-tap-min` = 44 px.

### Safe areas
`--rk-safe-t` and `--rk-safe-b` wrap `env(safe-area-inset-*)`. Use them for fixed bars and sheets.

### Focus
`.rk-focus-ring:focus-visible` shows a 2 px ring with a 4 px halo. It applies to keyboard focus only.

## 2. Components (`src/design-system/index.jsx`)

| Component | Props | Notes |
| --- | --- | --- |
| `Card` | `as`, `interactive`, `className` | Surface, border, elevation 1. `interactive` adds press feedback and hover border. |
| `Button` | `variant` (`primary` · `secondary` · `ghost`), `disabled`, standard button props | 44 px min height. Press feedback. |
| `Chip` / `Badge` | `tone` (`neutral` · `success` · `warning` · `danger` · `info`), `icon` | Tone is always paired with text. Truncates safely. |
| `Skeleton` | `className`, `aria-label` | Shimmer by transform. `role="status"`. |
| `ProgressRing` | `value` (0–100), `size`, `stroke`, `label`, `color` | SVG `role="img"` with a text label. Stroke transition only. |
| `EmptyState` | `illustration`, `title`, `body`, `action` | Friendly copy plus an inline SVG illustration. |
| `StatTile` | `label`, `value`, `hint`, `icon`, `tone` | Overview tile. Values can be nodes (e.g. count-ups). |
| `SegmentedControl` | `options`, `value`, `onChange`, `label` | `role="tablist"`. Arrow keys move selection. |

### Usage
```jsx
import { Card, Button, Chip, ProgressRing, EmptyState, StatTile, SegmentedControl } from '../design-system';

<Card interactive onClick={open}>...</Card>
<Chip tone="success">Strong</Chip>
<ProgressRing value={72} label="Level progress 72%">L3</ProgressRing>
```

## 3. Accessibility checklist for components
- Icon-only buttons need an `aria-label` (see the share button).
- Charts are SVG `role="img"` with a text summary, plus a screen-reader figcaption where a trend is shown.
- No state is conveyed by colour alone: mastery bands use text labels, and the trend has an oldest/latest axis.
- Tap targets are at least 44 px.

## 4. Not yet migrated
Existing screens still use their inline `rk-*` classes. Migrating each screen to these primitives is intentionally incremental, so that protected logic and content stay untouched.
