# Boot sequence & perceived performance (contract)

Owner report (26 Dec 2026): *"app open karne par thodi hallucination feel hoti hai,
smooth nahi khulta."* Three causes were found and fixed. This file is the rule
set so they do not come back.

## 1. One splash, owned by HTML — never by React

| Layer | File | Job |
|---|---|---|
| Pre-paint splash | `index.html` → `#rk-boot` | Sits **outside `#root`**, so React's first commit can never swap it for a different design. |
| Boot JS | `main.jsx` | Registers `rankvolt:app-ready`, cross-fades `#rk-boot` out, removes it after 420ms. |
| Ready signal | `src/app/bootSurface.js` → `signalAppReady()` | App calls it once `identityLoading` is false (plus a short paint delay). |
| Isolation | `#rk-boot` is a sibling of `#root` | Prevents the old "HTML splash → different React splash" double-splash. |
| Fail-safe | `public/preboot.js` (5s) | Even a stale cached bundle clears the splash. |
| React boot view | `src/ultra/BootSplash.jsx` | Renders the **same** `.rk-preboot` composition with the same CSS classes. Never a second design; no invented status copy ("Calibrating…", "Entering cockpit…"). |

Rules:
- Do **not** add a second splash component, and do **not** put splash markup inside `#root`.
- The reveal is gated on the default tab's chunk (`preloadHomeScreen()`, capped at
  1.2s) so the student lands on a finished dashboard, not a skeleton that turns
  into cards.
- CSP is `script-src 'self'` in production: no inline JS in `index.html`
  (JSON-LD data blocks are fine).
- Splash animations are pure CSS so `prefers-reduced-motion` disables them.

## 2. Never print a payment/membership state you have not read yet

While `passReady === false`, the app must not claim **PRO** *or* **Free Plan**.
`passPending` is passed to Home (`MissionCockpit`), the metal Pass card
(`WarPrimitives`), the desktop rail and the mobile dock; all of them show a
neutral "Checking Pass…" shell instead of a price or upsell. Paying students used
to see `Free Plan · Get Pass ₹99 → PRO` on every refresh.

## 3. Calm choreography

- `BENTO_CONTAINER`: `staggerChildren 0.035`, `delayChildren 0`.
- `BENTO_ITEM`: `opacity` + `y: 12` only — no `scale` (it re-blurs card text and
  reads as "still loading").
- Late-arriving blocks (announcement banner) animate `height: 0 → auto` so they
  slide the page open instead of snapping cards down.

## 4. Cache version

`sw.js` `CACHE_NAME` must be bumped on every shell-behaviour release
(currently `rankvolt-v15-boot-handoff`). `tests/assets.test.js` asserts the name
so an installed PWA always picks up the new HTML shell.

## Verification

`tests/bootSmoothness.test.jsx` locks all of the above (single splash surface,
no inline JS, reduced-motion block, ready signal, no false "Free Plan", stagger
limits). Run `npm test`, `npm run lint`, `npm run build`.
