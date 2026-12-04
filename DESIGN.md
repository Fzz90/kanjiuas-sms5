# Design Direction: Kanji UAS Semester 5 (`kanjiuas-sms5`)

## Design Read & Dials

Reading this as: nocturnal Japanese planetarium and star-chart kanji study console for 5th-semester students preparing for UAS (TM 9, 10, 12-14), in a **Deep-Cosmos Astrarium / Observatory** style, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **Dial: ENERGY 2 / RHYTHM 2 / MOTION 2**
  - **ENERGY 2 (Balanced)**: Atmospheric cosmic visual craft paired with calm, razor-sharp nocturnal study plates (`#101729`, `#0B1120`) and mode-coded astral spectra (`Yomikata` sapphire, `Kanji Renshuu` aurora emerald, `Tebak Arti` solar amber).
  - **RHYTHM 2 (Consistent with deliberate breaks)**: Bespoke illustrated 3-card Astrarium mode entry on Home, panoramic `Semua TM` orbital chart hero + 5 star-catalog meeting cards on Select, 6-column specimen grid on Kanji Select, and asymmetric 2:1 Practice Console + Sticky Observatory Sidebar on desktop collapsing smoothly across tablet, phone, and 280px foldable viewports.
  - **MOTION 2 (Purposeful transitions & living cosmos backdrop)**: Visibly animated WebGL1 galaxy background (`space-galaxy.frag`) with swirling galactic nebula clouds, 3-depth parallax drifting stars, optical diffraction glints, two delicate staggered shooting stars, and smooth theme-reactive nebula color transitions (paused immediately during active writing strokes, hidden tabs, or `prefers-reduced-motion: reduce`), plus KanjiVG stroke-order playback and exponential ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`) micro-interactions.

## Physical Scene & Identity Motif

- **Physical scene**: Late-night UAS exam preparation inside a quiet Japanese planetarium observatory (`プラネタリウム`) under an open drifting galaxy. Students train 65 kanji across 5 meetings (TM 9, 10, 12, 13, 14; 646 unique jukugo, excluding TM 11) through reading recall (`Yomikata`), stroke-order calligraphy (`Kanji Renshuu`), and furigana-assisted Indonesian meaning recognition (`Tebak Arti`).
- **Identity motif**: Double-ringed celestial observatory crest (`漢` medallion), star-chart calibration reticles inside writing squares and card stages, bespoke cosmic observatory card artwork (`public/space/mode-*.webp`), and vector orbital diagrams on `Semua TM`.

## Deep-Cosmos Astrarium WCAG AA Palette

Every foreground text, accent, control border, and filled-button label pair is mathematically verified at WCAG AA (`>= 4.5:1` normal text, `>= 3:1` non-text boundaries) against `--bg` (`#070B16`), `--panel` (`#101729`), `--canvas-surface` (`#0B1120`), and filled `--on-accent` (`#070B16`). Zero pure `#000000` or `#FFFFFF` values are used.

| Token / Role | Hex Value | Surface / Usage |
|---|---|---|
| `--bg` | `#070B16` | Deep cosmos void backdrop |
| `--panel` | `#101729` | Elevated observatory cards, practice sheet, sidebar |
| `--canvas-surface` | `#0B1120` | Recessed stroke canvas, reading input, choice keys |
| `--text` | `#EDF3FC` | Starlight primary text and user stroke ink |
| `--muted` | `#A3B4CE` | Secondary metadata, hints, counts |
| `--on-accent` | `#070B16` | Deep obsidian ink on filled accent buttons and active pills |
| `--control-border` | `#556C94` | Interactive borders (`>= 3.36:1` against panel/canvas surfaces) |
| `home` accent / deep / soft / wash / border | `#C2D5F2` / `#9BB7E2` / `#1C2840` / `#141E32` / `#4A628A` | Default starlight silver-blue |
| `reading` (`Yomikata`) | `#A6C8FF` / `#82AEFA` / `#192B4C` / `#12203A` / `#42639C` | Nebula sapphire for reading recall |
| `writing` (`Kanji Renshuu`) | `#86E5C6` / `#5ECDA9` / `#133531` / `#0E2726` / `#357367` | Aurora emerald-teal for stroke writing |
| `meaning` (`Tebak Arti`) | `#F5C484` / `#E3A459` / `#38291D` / `#261D16` / `#7A593A` | Solar amber starlight for meaning quiz |
| `Semua TM` / `TM 9` / `TM 10` / `TM 12` / `TM 13` / `TM 14` | `#CCBFFF` / `#F7ADA9` / `#B0C2FF` / `#8CE0C9` / `#F0BE86` / `#E5B0D4` | Per-meeting spectral top rims and chips |
| `--success` / `--stat-independent` | `#8FE0B5` | Valid states and independent correct count |
| `--stat-helped` | `#CCBFFF` | `Show answer` assisted count |
| `--red` / `--stat-skipped` | `#FFA1AB` | Error states and skipped count |
| `.meaning-id` / `.meaning-en` | `#06D6A0` / `#E56399` | Indonesian glosses and optional English reference glosses |

## Typography & Furigana (`<ruby>` / `<rt>`) System

Three role-specific typefaces outside common AI defaults (`Exo 2`, `Lexend`, `Zen Kaku Gothic New`):

- **Display / Observatory Chrome (`Exo 2`, weights 500, 600, 700)**: Geometric-aerospace display sans with crisp squared apertures and clean `tabular-nums`, used for the brand title, mode nav, headings, TM badges, choice key indices (`1-4`), and CTAs.
- **Indonesian Body & Study Copy (`Lexend`, weights 400, 500, 600)**: Screen-fluency sans designed to eliminate visual crowding on long study sessions, with light-on-dark compensation (`letter-spacing: 0.01em`, `line-height: 1.65-1.68`) so Indonesian choices in `Tebak Arti` scan cleanly.
- **Japanese Kanji & Furigana (`Zen Kaku Gothic New`, weights 400, 500, 700)**: Architectural modern Japanese gothic keeping dense kanji radicals (`職`, `協`, `優`, `報`, `険`) and small `<rt>` furigana crisp from `280px` foldable phones up to `1440px` monitors.
- **Semantic furigana (`FuriganaWord.jsx`)**: Precomputed segments render `<ruby>{text}<rp>(</rp><rt>{reading}</rt><rp>)</rp></ruby>` for kanji runs and `<span>{text}</span>` for okurigana/prefixes (`〜向け`, `申し込む`). CSS enforces `line-height: 2`, `padding-top: 0.25em`, and `rt { font-size: clamp(12px, 0.32em, 19px); }`.

## Bespoke Cosmic Card Artwork (`public/space/*.webp`)

Three purpose-crafted digital astronomical paintings generated via `image-generator` and optimized to WebP (`800x450`, 15-22 KB each, loaded via `assetUrl('space/...')` for subpath-safe GitHub Pages hosting):

- `public/space/mode-yomikata.webp`: Midnight sapphire nebula, constellation lines, and crescent moon framing a calm dark center for `星座 / せいざ`.
- `public/space/mode-renshuu.webp`: Deep cosmic teal aurora ribbons and concentric orbital arcs framing a calm dark center for the stroke-writing box `星`.
- `public/space/mode-tebak-arti.webp`: Warm golden-amber starlight nebula, celestial astrolabe arcs, and a softly rim-lit ringed planet framing a calm dark center for furigana `星座 (せいざ)` and `konstelasi; rasi bintang`.

Every preview stage applies a dual radial+vertical readability scrim (`>= 7:1` center contrast) before overlaying live HTML typography.

## Animated WebGL1 Galaxy Engine (`space-galaxy.frag`)

- Custom WebGL1 fullscreen fragment shader (`src/shaders/space-galaxy.frag` + `src/lib/space-shader.js`) renders:
  - Tilted Milky Way galactic arm with animated domain-warped FBM nebula flow and subtle dark cosmic dust lane.
  - Smooth mode-reactive nebula color interpolation (`home`, `reading`, `writing`, `meaning`).
  - Three-depth parallax drifting starfield with multi-frequency twinkling, spectral star tints, and 4-point optical diffraction spikes on bright foreground stars.
  - Two staggered procedural shooting stars gliding periodically across the sky.
- `background-budget.js` keeps GPU cost strictly capped (`<= 1,000,000` pixels, `dpr <= 1.5`, `30 fps` cap stepping down to `20 fps` then static under sustained load), pauses instantaneously while drawing strokes in `WritingBox`, on hidden tabs, or under `prefers-reduced-motion: reduce`, and falls back to an animated/static CSS nebula starfield when WebGL is unavailable or lost.

## Purpose-Gate Decisions

- **R-01 (Color & Gradients)**: Living galactic nebula gradients serve the requested Space/Galaxy identity behind a controlled radial readability vignette (`0.16` center to `0.42` edge), while subtle corner starlight sheens on TM cards encode meeting identity.
- **R-04 (Icons)**: Every icon maps directly to a concrete study action (`BookOpen`, `PenLine`, `Compass`, `Orbit`, `Volume2`/`VolumeX`, `CheckCircle2`/`X`), with zero emoji or decorative sparkles.
- **R-06 (Typography)**: `Exo 2` + `Lexend` + `Zen Kaku Gothic New` carry distinct observatory display, fluent Indonesian reading, and crisp Japanese glyph roles; none appear on AI reflex-default lists.
- **R-08 (Button Arrows)**: Directional arrows appear exclusively on navigation transitions (`Latihan membaca`, `Pilih kanji`, `Periksa jawaban`, `Lanjut`, `Lewati`).
- **R-10 (Glassmorphism)**: Strictly capped at 1 element (`.mode-nav` floating orbital bar with `blur(10px)`); all study cards, practice sheets, and sidebars remain crisp opaque/96% observatory plates.
- **R-12 & R-13 (Shadow & Glow)**: Elevation shadow anchors primary floating surfaces; subtle focal glow is restricted to `.practice-sheet` (`.prompt::before`) and `.all-tm-card`. Zero side-stripe `border-left` accents are used anywhere (`.answer-note` uses a full perimeter border).
- **R-19 (Animations)**: Living cosmic backdrop drift matches the user's explicit request for an animated Space/Galaxy background, obeys `prefers-reduced-motion: reduce`, and pauses automatically during pen strokes; UI transitions use `180-240ms` exponential ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`).
