# Design Direction: Kanji UAS Semester 5 (`kanjiuas-sms5`)

## Design Read & Dials

Reading this as: nocturnal Deep-Space Nebula Observatory kanji study console for 5th-semester students preparing for UAS (TM 9, 10, 12-14), dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **Dial: ENERGY 2 / RHYTHM 2 / MOTION 2**
  - **ENERGY 2 (Balanced)**: Cohesive deep-space cosmic spectrum (Nebula Violet, Pulsar Cyan, Supernova Rose on obsidian-indigo observatory plates) replacing earthy blue/green/yellow defaults while preserving calm, effortless reading focus.
  - **RHYTHM 2 (Consistent with deliberate breaks)**: Bespoke illustrated 3-card Astrarium mode entry on Home, panoramic `Semua TM` orbital chart hero + 5 cosmic spectral TM cards on Select, 6-column specimen grid on Kanji Select, and asymmetric 2:1 Practice Console + Sticky Observatory Sidebar on desktop collapsing cleanly across tablet, mobile, and 280px foldable screens.
  - **MOTION 2 (Purposeful transitions & living cosmos backdrop)**: Visibly animated WebGL1 galaxy background (`space-galaxy.frag`) with swirling galactic nebula clouds, 3-depth parallax drifting stars, 4-point diffraction glints, 2 staggered shooting stars, and smooth theme-reactive nebula shifts (paused on stroke drawing, hidden tabs, or `prefers-reduced-motion: reduce`), plus animated/static CSS fallback and KanjiVG stroke playback.

## Deep-Space Nebula WCAG AA Palette

Every foreground text, accent, control border, and filled-button label pair is mathematically verified at WCAG AA (`>= 4.5:1` normal text, `>= 3:1` non-text boundaries) against `--bg` (`#070816`), `--panel` (`#101228`), `--canvas-surface` (`#0B0D1F`), and filled `--on-accent` (`#070816`). Zero pure `#000000` or `#FFFFFF` values are used.

| Token / Role | Hex Value | Surface / Usage |
|---|---|---|
| `--bg` | `#070816` | Deep cosmic obsidian-violet void |
| `--panel` | `#101228` | Elevated observatory cards, practice sheet, sidebar |
| `--canvas-surface` | `#0B0D1F` | Recessed stroke canvas, reading input, choice keys |
| `--text` | `#EEF0FF` | Luminous starlight primary text and user stroke ink |
| `--muted` | `#A9AFD1` | Secondary metadata, hints, counts |
| `--on-accent` | `#070816` | Deep void ink on filled accent buttons and active pills |
| `--control-border` | `#5A6298` | Interactive borders (`3.19:1` to `3.33:1` against panel/canvas) |
| `home` | `#D6DCFF` / `#B0BAFA` / `#1F2347` / `#161936` / `#545C96` | Moonlight platinum-silver default |
| `reading` (`Yomikata`) | `#C9B4FF` / `#A98CFA` / `#271E4C` / `#1B1536` / `#644EA3` | Nebula Violet for reading recall |
| `writing` (`Kanji Renshuu`) | `#7FE3FF` / `#52CBF5` / `#122D46` / `#0D2034` / `#37729E` | Pulsar Cyan for stroke writing |
| `meaning` (`Tebak Arti`) | `#FAA8D4` / `#ED7DBB` / `#3E1C37` / `#2B1328` / `#8E447B` | Supernova Rose for meaning quiz |
| `Semua TM` | `#DFD6FF` / `#2A2350` | Starlight lavender-platinum combined deck |
| `TM 9` / `TM 10` / `TM 12` / `TM 13` / `TM 14` | `#7FE3FF` / `#A6BEFF` / `#CBB4FF` / `#E8A9F7` / `#FCA6CA` | Continuous cosmic spectrum: Pulsar Cyan -> Indigo -> Nebula Violet -> Quasar Orchid -> Supernova Rose |
| `--success` / `--stat-independent` | `#7EEBC7` | Valid states and independent correct count |
| `--stat-helped` | `#DFD6FF` | `Show answer` assisted count |
| `--red` / `--stat-skipped` | `#FFA3B8` | Error states and skipped count |
| `.meaning-id` / `.meaning-en` | `#6EEFD0` / `#F58CC4` | Indonesian glosses and optional English reference glosses |

## Self-Hosted Space & Main Typography (`Orbitron` + `DM Sans`) & Japanese CJK (`Hina Mincho`)

- **Space Display (`Orbitron`, self-hosted via `@fontsource/orbitron` weights 500, 600, 700, `.woff2` + legacy `.woff`)**: Geometric aerospace display typeface for the brand title, hero headline, mode titles, TM badges, choice key indices (`1-4`), and result numbers.
- **Main UI & Body (`DM Sans`, self-hosted via `@fontsource/dm-sans` weights 400, 500, 600, 700, 700 italic, `.woff2` + legacy `.woff`)**: Crisp geometric sans used as the main body font across navigation pills, Indonesian quiz choices, instructions, buttons, prompt meanings, and romaji placeholders.
- **Japanese Kanji & Furigana (`Hina Mincho` + local Mincho/CJK fallbacks)**: Expressive literary Mincho typeface keeping kanji brush strokes, kana, and `<rt>` furigana distinct and legible from `280px` foldable phones up to `1440px` monitors (bolded cleanly on practice prompts via `font-synthesis: weight`).

## Bespoke Cosmic Card Artwork (`public/space/*.webp` + legacy `.jpg`)

Three astronomical digital paintings color-graded to match the Nebula Violet, Pulsar Cyan, and Supernova Rose mode palette, served via `<picture>` with `.webp` primary (`14-22 KB`) and progressive `.jpg` fallback (`25-36 KB`) for legacy Safari `< 14`:

- `public/space/mode-yomikata.{webp,jpg}`: Nebula Violet clouds, constellation lines, and glowing crescent moon.
- `public/space/mode-renshuu.{webp,jpg}`: Pulsar Ice-Cyan aurora ribbons and fine orbital arcs.
- `public/space/mode-tebak-arti.{webp,jpg}`: Orion Supernova Rose nebula wisps, astrolabe rings, and ringed planet silhouette.

## Legacy Chrome & Safari Compatibility Architecture

Engineered to run smoothly across legacy Chrome (`>= 60-64`) and legacy Safari / iOS Safari (`>= 11-12`):

- **Dual build + polyfills**: `@vitejs/plugin-legacy` (`targets: chrome >= 60, safari >= 11, ios_saf >= 11`, `modernTargets: chrome >= 64, safari >= 12, ios_saf >= 12`, `modernPolyfills: true`), `build.target: ['es2017', 'chrome64', 'safari12']`, plus explicit `queueMicrotask` guard in `src/main.jsx`.
- **Legacy-safe JS runtime**: Zero `Array.prototype.at()`, zero `Object.fromEntries()`, zero `flat()`/`flatMap()`, zero `\p{...}` Unicode regex property escapes; callback + Promise dual `decodeAudioData` and split `AudioNode.connect()` for legacy Safari `webkitAudioContext`; Touch + Mouse drawing fallback in `WritingBox.jsx` when `PointerEvent` is unavailable; `experimental-webgl` fallback in `space-shader.js`.
- **Legacy-safe CSS**: Zero `color-mix()` (all translucent rims/sheens/glows precomputed in `study-themes.js`), zero `inset:` shorthand, zero logical `padding-inline`/`margin-block`, zero 8-digit hex `#RRGGBBAA`, fallback `font-size` before every `clamp()`, `100vh` before `100dvh`, `overflow-x: hidden` before `clip`, `grid-gap` before `gap`, `@supports not (inset: 0)` flex spacing fallback for Safari `< 14.1`, and `.woff` font fallback alongside `.woff2`.
