export const BACKGROUND_BUDGET = Object.freeze({ pixels: 480_000, dpr: 1.0, fps: 30 });

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|angle.*warp/i;

export function isSoftwareWebGLRenderer(rendererName) {
  return typeof rendererName === 'string' && SOFTWARE_RENDERER_RE.test(rendererName);
}

export function shouldPreferCssBackground(env = {}) {
  const userAgent = String(env.userAgent || '');
  const hardwareConcurrency = Number(env.hardwareConcurrency || 0);
  const deviceMemory = Number(env.deviceMemory || 0);
  const saveData = Boolean(env.saveData);

  if (saveData) return true;
  if (hardwareConcurrency > 0 && hardwareConcurrency <= 2) return true;
  if (deviceMemory > 0 && deviceMemory <= 2) return true;

  // Legacy Chrome (< 80) and older Android WebViews often stall on full-screen WebGL shaders.
  const chromeMatch = userAgent.match(/(?:Chrome|CriOS)\/(\d+)/i);
  if (chromeMatch && parseInt(chromeMatch[1], 10) < 80) return true;

  // Legacy Safari (< 14) and legacy iOS WebKit (< 14) perform much more smoothly on composited CSS layers.
  const iosMatch = userAgent.match(/OS (\d+)_(\d+)/i);
  if (iosMatch && /iPhone|iPad|iPod/i.test(userAgent) && parseInt(iosMatch[1], 10) < 14) return true;

  const isSafari = /Safari\//i.test(userAgent) && !/Chrome|CriOS|Chromium|Edg|OPR|Android/i.test(userAgent);
  const versionMatch = userAgent.match(/Version\/(\d+)/i);
  if (isSafari && versionMatch && parseInt(versionMatch[1], 10) < 14) return true;

  return false;
}

export function backgroundSize(width, height, pixelRatio = 1, quality = 1, maxViewport = [Infinity, Infinity], maxBuffer = Infinity) {
  const w = Math.max(1, width), h = Math.max(1, height);
  const ratio = Math.min(BACKGROUND_BUDGET.dpr, pixelRatio || 1,
    Math.sqrt(BACKGROUND_BUDGET.pixels * quality / (w * h)),
    maxViewport[0] / w, maxViewport[1] / h, maxBuffer / Math.max(w, h));
  return { width: Math.max(1, Math.floor(w * ratio)), height: Math.max(1, Math.floor(h * ratio)) };
}

export function createBackgroundClock() {
  let elapsed = 0, visibleElapsed = 0, previous = null, lastDraw = null;
  return {
    get elapsed() { return elapsed; },
    pause() { elapsed = visibleElapsed; previous = null; lastDraw = null; },
    step(timestamp, fps = BACKGROUND_BUDGET.fps) {
      const interval = previous === null ? 0 : Math.max(0, timestamp - previous);
      elapsed += interval / 1000;
      previous = timestamp;
      if (lastDraw !== null && timestamp - lastDraw < 1000 / fps) return null;
      lastDraw = timestamp;
      visibleElapsed = elapsed;
      return { elapsed, interval };
    },
  };
}

export function createBackgroundQuality() {
  let quality = 1, slowFrames = 0, staticMotion = false;
  return {
    get quality() { return quality; },
    get staticMotion() { return staticMotion; },
    sample(interval) {
      slowFrames = interval > 75 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames < 12 || staticMotion) return false;
      slowFrames = 0;
      if (quality > .25) quality /= 2;
      else staticMotion = true;
      return true;
    },
  };
}
