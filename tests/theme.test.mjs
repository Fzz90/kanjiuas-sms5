import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { STUDY_THEMES, MEETING_THEMES, themeStyle, meetingStyle } from '../src/lib/study-themes.js';
import { SPACE_THEME_PALETTES } from '../src/lib/space-shader.js';

function luminance(hex) {
  const channels = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test('study themes, meeting themes, and space shader palettes cover expected modes/TMs and exclude TM 11', () => {
  assert.deepEqual(Object.keys(STUDY_THEMES).sort(), ['home', 'meaning', 'reading', 'writing']);
  assert.deepEqual(Object.keys(SPACE_THEME_PALETTES).sort(), ['home', 'meaning', 'reading', 'writing']);
  assert.equal(Object.prototype.hasOwnProperty.call(MEETING_THEMES, 11), false);
  for (const key of ['all', 9, 10, 12, 13, 14]) {
    assert.ok(MEETING_THEMES[key], `Missing MEETING_THEMES[${key}]`);
  }
  assert.equal(themeStyle('meaning')['--accent'], STUDY_THEMES.meaning.accent);
  assert.equal(themeStyle('unknown')['--accent'], STUDY_THEMES.home.accent);
  assert.equal(meetingStyle(9)['--tm-accent'], MEETING_THEMES[9].accent);
  assert.ok(themeStyle('reading')['--accent-border-subtle'].startsWith('rgba('));
  assert.ok(meetingStyle(12)['--tm-sheen'].startsWith('rgba('));
});

test('all mode and meeting colors meet WCAG AA (>= 4.5:1) on Deep-Space Nebula surfaces and filled accents', () => {
  const baseSurfaces = ['#070816', '#101228', '#0B0D1F'];
  const themes = { ...STUDY_THEMES, ...MEETING_THEMES };

  for (const [name, theme] of Object.entries(themes)) {
    for (const background of [...baseSurfaces, theme.soft, theme.wash].filter(Boolean)) {
      for (const foreground of [theme.accent, theme.deep].filter(Boolean)) {
        const ratio = contrast(foreground, background);
        assert.ok(ratio >= 4.5, `${name}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`);
      }
    }
    for (const fill of [theme.accent, theme.deep].filter(Boolean)) {
      const ratio = contrast('#070816', fill);
      assert.ok(ratio >= 4.5, `${name}: #070816 on filled ${fill} is ${ratio.toFixed(2)}:1`);
    }
  }

  for (const color of ['#EEF0FF', '#A9AFD1', '#7EEBC7', '#FFA3B8']) {
    for (const surface of [...baseSurfaces, '#153430', '#3D1D2C']) {
      const ratio = contrast(color, surface);
      assert.ok(ratio >= 4.5, `${color} on ${surface}: ${ratio.toFixed(2)}:1`);
    }
  }

  // Non-text control border contrast >= 3:1 (WCAG 1.4.11)
  for (const surface of ['#101228', '#0B0D1F']) {
    const borderRatio = contrast('#5A6298', surface);
    assert.ok(borderRatio >= 3.0, `control-border #5A6298 on ${surface} is ${borderRatio.toFixed(2)}:1`);
  }

  // Meaning gloss colors rendered on practice prompt surfaces
  for (const color of ['#6EEFD0', '#F58CC4']) {
    for (const surface of baseSurfaces) {
      const ratio = contrast(color, surface);
      assert.ok(ratio >= 4.5, `${color} on ${surface}: ${ratio.toFixed(2)}:1`);
    }
  }

  // Result stat colors on #101228
  for (const statColor of ['#7EEBC7', '#DFD6FF', '#FFA3B8']) {
    const ratio = contrast(statColor, '#101228');
    assert.ok(ratio >= 4.5, `stat ${statColor} on #101228: ${ratio.toFixed(2)}:1`);
  }
});

test('bespoke space mode card artworks exist in both WebP and legacy JPEG fallback', () => {
  const spaceDir = resolve(process.cwd(), 'public', 'space');
  for (const base of ['mode-yomikata', 'mode-renshuu', 'mode-tebak-arti']) {
    for (const ext of ['webp', 'jpg']) {
      const full = resolve(spaceDir, `${base}.${ext}`);
      assert.ok(existsSync(full), `Missing artwork ${base}.${ext}`);
      const bytes = statSync(full).size;
      assert.ok(bytes > 2000 && bytes < 120_000, `${base}.${ext} unexpected size: ${bytes} bytes`);
    }
  }
});

test('CSS and JS sources stay free of legacy Chrome/Safari breaking features', () => {
  const cssFiles = [
    'src/styles.css',
    'src/theme.css',
    'src/components/space-background.css',
  ];
  for (const rel of cssFiles) {
    const css = readFileSync(resolve(process.cwd(), rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal(css.includes('color-mix('), false, `${rel} must not use color-mix()`);
    assert.equal(css.includes('backdrop-filter'), false, `${rel} must not use backdrop-filter over animated canvas`);
    assert.equal(/(?:^|[;{\s])inset\s*:/.test(css.replace(/@supports\s+not\s*\(inset:\s*0\)/g, '')), false, `${rel} must not use inset shorthand`);
    assert.equal(/#[0-9a-fA-F]{8}\b/.test(css), false, `${rel} must not use 8-digit hex colors`);
    assert.equal(/\b(?:padding|margin)-(?:inline|block)\s*:/.test(css), false, `${rel} must not use logical padding/margin shorthands`);
  }

  const jsFiles = [
    'src/App.jsx',
    'src/components/SpaceBackground.jsx',
    'src/components/WritingBox.jsx',
    'src/lib/background-budget.js',
    'src/lib/bank.js',
    'src/lib/grading.js',
    'src/lib/kanji-readings.js',
    'src/lib/meaning-quiz.js',
    'src/lib/sounds.js',
    'src/lib/space-shader.js',
  ];
  for (const rel of jsFiles) {
    const js = readFileSync(resolve(process.cwd(), rel), 'utf8').replace(/\/\/.*$/gm, '');
    assert.equal(/\.at\(\s*-?\d+\s*\)/.test(js), false, `${rel} must not use Array.prototype.at()`);
    assert.equal(js.includes('Object.fromEntries('), false, `${rel} must not use Object.fromEntries()`);
    assert.equal(/\\p\{/.test(js), false, `${rel} must not use Unicode property escapes \\p{...}`);
  }
});
