import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STUDY_THEMES, MEETING_THEMES, themeStyle, meetingStyle } from '../src/lib/study-themes.js';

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

test('study themes and meeting themes cover expected modes/TMs and exclude TM 11', () => {
  assert.deepEqual(Object.keys(STUDY_THEMES).sort(), ['home', 'meaning', 'reading', 'writing']);
  assert.equal(Object.prototype.hasOwnProperty.call(MEETING_THEMES, 11), false);
  for (const key of ['all', 9, 10, 12, 13, 14]) {
    assert.ok(MEETING_THEMES[key], `Missing MEETING_THEMES[${key}]`);
  }
  assert.equal(themeStyle('meaning')['--accent'], STUDY_THEMES.meaning.accent);
  assert.equal(themeStyle('unknown')['--accent'], STUDY_THEMES.home.accent);
  assert.equal(meetingStyle(9)['--tm-accent'], MEETING_THEMES[9].accent);
});

test('all mode and meeting colors meet WCAG AA (>= 4.5:1) on Deep-Cosmos surfaces and filled accents', () => {
  const baseSurfaces = ['#0B0F1A', '#141B2D', '#0F1524'];
  const themes = { ...STUDY_THEMES, ...MEETING_THEMES };

  for (const [name, theme] of Object.entries(themes)) {
    for (const background of [...baseSurfaces, theme.soft, theme.wash].filter(Boolean)) {
      for (const foreground of [theme.accent, theme.deep].filter(Boolean)) {
        const ratio = contrast(foreground, background);
        assert.ok(ratio >= 4.5, `${name}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`);
      }
    }
    for (const fill of [theme.accent, theme.deep].filter(Boolean)) {
      const ratio = contrast('#0B0F1A', fill);
      assert.ok(ratio >= 4.5, `${name}: #0B0F1A on filled ${fill} is ${ratio.toFixed(2)}:1`);
    }
  }

  for (const color of ['#EAF0FA', '#A8B6CC', '#8FE0B5', '#FFA1AB']) {
    for (const surface of [...baseSurfaces, '#1C362E', '#3D222B']) {
      const ratio = contrast(color, surface);
      assert.ok(ratio >= 4.5, `${color} on ${surface}: ${ratio.toFixed(2)}:1`);
    }
  }

  // Meaning colors rendered on practice prompt surfaces
  for (const color of ['#06D6A0', '#E56399']) {
    for (const surface of baseSurfaces) {
      const ratio = contrast(color, surface);
      assert.ok(ratio >= 4.5, `${color} on ${surface}: ${ratio.toFixed(2)}:1`);
    }
  }

  // Result stat colors on #141B2D
  for (const statColor of ['#8FE0B5', '#C7B9FF', '#FFA1AB']) {
    const ratio = contrast(statColor, '#141B2D');
    assert.ok(ratio >= 4.5, `stat ${statColor} on #141B2D: ${ratio.toFixed(2)}:1`);
  }
});
