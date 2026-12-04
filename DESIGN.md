# Design Direction: Kanji UAS Semester 5 (`kanjiuas-sms5`)

## Design Read & Dials

Reading this as: nocturnal kanji study workbench for 5th-semester Japanese students preparing for UAS (TM 9, 10, 12-14), in a Deep-Cosmos Observatory style, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **Dial: ENERGY 2 / RHYTHM 2 / MOTION 2**
  - **ENERGY 2 (Balanced)**: Calm, legible nocturnal surfaces with clear mode-coded accents (`Yomikata`, `Kanji Renshuu`, `Tebak Arti`) and sharp focal hierarchy without loud neon noise.
  - **RHYTHM 2 (Consistent with deliberate breaks)**: Structured 3-card mode entry on Home, 5+1 meeting cards (featuring full-width `Semua TM`) on Select, 6-column kanji grid on Kanji Select, and asymmetric 2:1 Practice + Sidebar split on desktop collapsing cleanly to 1 column on tablet/mobile.
  - **MOTION 2 (Purposeful transitions & ambient drift)**: Subtle `space-galaxy.frag` WebGL1 starlight drift (paused during active stroke drawing, hidden tabs, or `prefers-reduced-motion: reduce`), KanjiVG stroke-order playback (`write-stroke`), and error shake feedback.

## Physical Scene & Identity Motif

- **Physical scene**: Late-night focused exam study desk under a quiet observatory sky. Students review 65 kanji across 5 meetings (TM 9, 10, 12, 13, 14; 646 unique jukugo, excluding TM 11) across reading recall (`Yomikata`), stroke-order writing (`Kanji Renshuu`), and furigana-assisted Indonesian meaning recognition (`Tebak Arti`).
- **Identity motif**: Observatory stamp mark (`漢` with double-framed asymmetric corner radius `12px 12px 12px 3px`), crosshair kanji writing squares, and semantic `<ruby>`/`<rt>` furigana above compound words.

## Deep-Cosmos WCAG AA Palette

All foreground text, accents, and filled-button label pairs are verified at WCAG AA (`>= 4.5:1` normal text, `>= 3:1` large text) against `--bg` (`#0B0F1A`), `--panel` (`#141B2D`), `--canvas-surface` (`#0F1524`), and filled `--on-accent` (`#0B0F1A`).

| Token / Role | Hex Value | Surface / Usage |
|---|---|---|
| `--bg` | `#0B0F1A` | Deep void canvas and footer base |
| `--panel` | `#141B2D` | Elevated study sheets, cards, sidebar, nav pill |
| `--canvas-surface` | `#0F1524` | Stroke drawing surface, reading input, choice buttons |
| `--text` | `#EAF0FA` | Primary body copy and user ink strokes |
| `--muted` | `#A8B6CC` | Secondary labels, counts, metadata |
| `--on-accent` | `#0B0F1A` | Dark ink on filled accent buttons and active pills |
| `home` accent / deep / soft / wash / border | `#BFD0EA` / `#9FB6D9` / `#243044` / `#1B2536` / `#485C7A` | Default observatory slate |
| `reading` (`Yomikata`) | `#A8C4FF` / `#82A6F2` / `#223150` / `#19243B` / `#425B8C` | Celestial blue for reading recall |
| `writing` (`Kanji Renshuu`) | `#8AE0C2` / `#65C9A7` / `#1B3A35` / `#152B29` / `#3B6D62` | Aurora mint-teal for stroke writing |
| `meaning` (`Tebak Arti`) | `#F2C088` / `#E0A362` / `#3B2D22` / `#2A201A` / `#75563D` | Warm amber starlight for meaning quiz |
| `Semua TM` / `TM 9` / `TM 10` / `TM 12` / `TM 13` / `TM 14` | `#C7B9FF` / `#F4A9A8` / `#ADBEFF` / `#8EDBC6` / `#EAB987` / `#DFACCF` | Per-meeting top accents and soft chips |
| `--success` / `--stat-independent` | `#8FE0B5` | Valid states and independent correct count |
| `--stat-helped` | `#C7B9FF` | `Show answer` assisted count |
| `--red` / `--stat-skipped` | `#FFA1AB` | Error states and skipped count |
| `.meaning-id` / `.meaning-en` | `#06D6A0` / `#E56399` | Indonesian glosses and optional English reference glosses |

## Typography & Furigana (`<ruby>` / `<rt>`) Rationale

- **Font pairing**: `Sour Gummy` handles Indonesian instructions, buttons, and study copy with a friendly human hand suited for student revision rather than sterile corporate sans; `Kosugi Maru` renders Japanese kanji, hiragana, and furigana with even, rounded stroke terminals that stay clear across Windows, macOS, and mobile browsers.
- **Semantic furigana (`FuriganaWord.jsx`)**: Precomputed segments render `<ruby>{text}<rp>(</rp><rt>{reading}</rt><rp>)</rp></ruby>` for kanji runs and `<span>{text}</span>` for okurigana or prefixes (`〜向け`, `申し込む`). CSS enforces `line-height: 2`, `padding-top: 0.25em`, and `rt { font-size: clamp(12px, 0.32em, 19px); }` so ruby readings above large headings never clip from `280px` up to `1440px`.

## `Tebak Arti` 4-Choice Anti-Collision Design

- **Full-bank distractor selection**: `buildMeaningQuestion(item, entries)` runs against the full 646-entry bank (never just the active kanji subset) and is memoized per `(session, item.id)` mount so wrong attempts never re-shuffle choices mid-question.
- **Collision guard**: `stemIndonesian` and `hasMeaningCollision` prevent two options from sharing identical words, identical formatted labels, or overlapping stemmed Indonesian roots across a 3-tier fallback (same-TM collision-free, any-TM collision-free, distinct label).
- **Interaction & touch hygiene**: Four large options (`min-height: 52px`) with `1-4` key badges support retry until correct or `Show answer` reveal. Keyboard shortcut hints (`.choice-shortcut-hint`) hide automatically on coarse-pointer touch devices (`@media (hover: none) and (pointer: coarse)`).

## WebGL1 `space-galaxy.frag` Adaptive Budget

- Custom WebGL1 fullscreen fragment shader (`src/shaders/space-galaxy.frag` + `src/lib/space-shader.js`) renders deep void (`#0B0F1A`), soft cosmic dust bands, and multi-layer twinkling stars with `alpha: false` and `powerPreference: 'low-power'`.
- `background-budget.js` caps rendering at `1,000,000` pixels and `dpr <= 1.5`, steps down `30 fps` to `20 fps` to static under sustained slow frames, pauses immediately while `WritingBox` pointer strokes are active, when `document.hidden` is true, or when `prefers-reduced-motion: reduce` matches, and falls back to a static CSS radial nebula + starfield on WebGL loss or unavailability.

## Purpose-Gate Decisions

- **R-01 (Color & Gradients)**: Radial nebula gradients exist strictly as a quiet low-luminance backdrop behind `#0B0F1A` (`::after` readability scrim at `0.46` opacity), and subtle radial prompt glow highlights only the active Japanese kanji/word focal area to guide eye focus without competing with UI text.
- **R-04 (Icons)**: Every icon maps directly to a concrete study action (`BookOpen` for `Yomikata`, `PenLine` for `Kanji Renshuu`, `Compass` for `Tebak Arti`, `Orbit` for `Semua TM`, `Volume2`/`VolumeX` for SFX state, `CheckCircle2`/`X` for answer feedback), with zero decorative sparkles or meaningless glyphs.
- **R-06 (Typography)**: `Sour Gummy` gives Indonesian study guidance an approachable student-notebook voice, while `Kosugi Maru` keeps Japanese kanji radicals, okurigana, and small `<rt>` furigana crisp; no monospace terminal aesthetic or wide-tracked uppercase filler labels are used.
- **R-08 (Button Arrows)**: Directional `ArrowRight` and `ArrowLeft` icons appear exclusively on navigation transitions (`Latihan membaca`, `Pilih kanji`, `Periksa jawaban`, `Lanjut`, `Lewati`) to signify forward/backward flow, never on static toggles, choice buttons, or tool controls.
- **R-10 (Glassmorphism)**: Zero `backdrop-filter` blur glassmorphism is stacked on cards, navbars, or sidebars; opaque `#141B2D` and `#0F1524` surfaces preserve crisp contrast over the WebGL starfield.
- **R-12 (Shadow)**: Soft elevation shadows (`--shadow`) are applied selectively to the floating `mode-nav` pill, top-level interactive cards, practice sheet, and sticky sidebar to separate interactive study panels from the deep void background.
- **R-13 (Glow)**: Focus glow is restricted to two focal elements: the `.practice-sheet` outer halo (`7%` accent mix) and `.prompt` word glow (`10%` accent mix) plus the `Semua TM` top card inset rim (`--all-tm-inset`), keeping all secondary controls matte.
- **R-19 (Animations)**: Motion serves clear UX moments only: low-frequency ambient starfield drift (`MOTION 2`, paused during stroke input and reduced-motion), staggered KanjiVG stroke-order playback (`write-stroke`), and error-validation feedback (`shake-box` and `wrong-stroke-blink`).
- **R-29 (Color Palette)**: Each screen stays anchored to 2 neutral cosmos cores (`#0B0F1A` void, `#141B2D` panel) plus 1 active mode accent (`#A8C4FF`, `#8AE0C2`, or `#F2C088`), with semantic feedback strictly confined to success (`#8FE0B5`), error (`#FFA1AB`), and meaning-gloss distinction (`#06D6A0` / `#E56399`).
