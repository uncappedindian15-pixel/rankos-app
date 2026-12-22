# RankVolt promo assets

Social and marketing files. Nothing here is part of the app build.

## Logo pack (`logo/`)

| Files | Use |
| --- | --- |
| `brand-sheet.png` | One-page overview: logos, colours, type |
| `rankvolt-icon.svg`, `-1024.png`, `-512.png` | App icon (same artwork as `public/rankvolt-icon.svg`) |
| `rankvolt-horizontal-on-dark` / `-on-light` (`.svg`, `.png`) | Icon + wordmark |
| `rankvolt-stacked-on-dark` / `-on-light` (`.svg`, `.png`) | Icon, wordmark and tagline |
| `rankvolt-bolt-gold` / `-white` / `-navy` (`.svg`, `.png`) | Bolt on its own |
| `instagram-profile-1080.png`, `telegram-profile-512.png` | Profile photos, safe for circular cropping |

The icon, bolt and lockup PNGs have transparent backgrounds. Wordmark text in the
SVGs is converted to outlines, so no fonts are needed to use them. The `on-light`
lockups use a deeper gold for contrast.

## Regenerating

```sh
cd promo/source
npm install
npm run logo
```

Rendering uses headless Chromium from `@sparticuz/chromium`, so it needs Linux x64.
