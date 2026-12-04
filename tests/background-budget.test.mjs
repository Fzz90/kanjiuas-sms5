import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  backgroundSize,
  createBackgroundClock,
  createBackgroundQuality,
  isSoftwareWebGLRenderer,
  shouldPreferCssBackground,
  BACKGROUND_BUDGET,
} from '../src/lib/background-budget.js';
import { createSpaceRenderer, SPACE_SCENE } from '../src/lib/space-shader.js';

test('retina, tablet, 4K and reduced-quality buffers respect GPU budget and aspect', () => {
  for (const [w, h, dpr] of [[375, 812, 3], [820, 1180, 2], [1440, 1000, 2], [3840, 2160, 2]]) {
    for (const quality of [1, .5, .25]) {
      const size = backgroundSize(w, h, dpr, quality);
      assert.ok(size.width * size.height <= BACKGROUND_BUDGET.pixels * quality);
      assert.ok(size.width <= w * 1.5 && size.height <= h * 1.5);
      assert.ok(Math.abs(size.width / size.height - w / h) < .01);
    }
  }
  assert.deepEqual(backgroundSize(4000, 2000, 3, 1, [300, 200], 256), { width: 256, height: 128 });
  assert.deepEqual(backgroundSize(0, 0, 0), { width: 1, height: 1 });
});

test('background caps drawing to 30 fps on high-refresh displays without quantising phase', () => {
  const clock = createBackgroundClock();
  const frames = [];
  for (let index = 0; index < 240; index++) {
    const frame = clock.step(index * 1000 / 240);
    if (frame) frames.push(frame.elapsed);
  }
  assert.ok(frames.length <= 30 && frames.length >= 27);
  assert.equal(frames[0], 0);
  assert.ok(frames.at(-1) > .93);
  assert.ok(frames.some(time => time * 1000 !== Math.round(time * 1000)));
});

test('pause and resume preserve visible phase, excluding hidden time and pending frames', () => {
  const clock = createBackgroundClock();
  clock.step(0);
  const visible = clock.step(40).elapsed;
  assert.equal(clock.step(50), null);
  clock.pause();
  assert.equal(clock.step(60000).elapsed, visible);
  assert.equal(clock.step(60040).elapsed, visible + .04);
});

test('blocked, throwing, or software WebGL creation falls back cleanly without breaking application', () => {
  assert.ok(SPACE_SCENE);
  assert.equal(createSpaceRenderer({ getContext: () => null }, ''), null);
  assert.equal(createSpaceRenderer({ getContext: () => { throw new Error('Blocked'); } }, ''), null);

  let passedAttrs = null;
  const softwareCanvas = {
    getContext(_name, attrs) {
      passedAttrs = attrs;
      return {
        getExtension(ext) {
          return ext === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null;
        },
        getParameter(param) {
          return param === 0x9246 ? 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))' : null;
        },
      };
    },
  };
  assert.equal(createSpaceRenderer(softwareCanvas, ''), null);
  assert.equal(passedAttrs.failIfMajorPerformanceCaveat, true);
  assert.equal(isSoftwareWebGLRenderer('Google SwiftShader'), true);
  assert.equal(isSoftwareWebGLRenderer('llvmpipe (LLVM 15.0.7)'), true);
  assert.equal(isSoftwareWebGLRenderer('Apple M2 GPU'), false);
});

test('legacy Chrome/Safari and low-spec devices prefer the 60fps CSS animated space engine', () => {
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/72.0.3626.121 Safari/537.36',
    hardwareConcurrency: 4,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.2 Safari/605.1.15',
    hardwareConcurrency: 4,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 12_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1.2 Mobile/15E148 Safari/604.1',
    hardwareConcurrency: 4,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    hardwareConcurrency: 2,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    hardwareConcurrency: 8,
    deviceMemory: 2,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    hardwareConcurrency: 8,
    deviceMemory: 8,
    saveData: true,
  }), true);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    hardwareConcurrency: 8,
    deviceMemory: 8,
  }), false);
  assert.equal(shouldPreferCssBackground({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    hardwareConcurrency: 8,
  }), false);
});

test('isolated slow frames retain quality; sustained load reduces pixels before stopping motion', () => {
  const budget = createBackgroundQuality();
  for (let index = 0; index < 40; index++) { budget.sample(200); budget.sample(16); }
  assert.equal(budget.quality, 1);
  for (const expected of [.5, .25, .25]) {
    for (let index = 0; index < 11; index++) assert.equal(budget.sample(90), false);
    assert.equal(budget.sample(90), true);
    assert.equal(budget.quality, expected);
  }
  assert.equal(budget.staticMotion, true);
  assert.equal(budget.sample(200), false);
});
