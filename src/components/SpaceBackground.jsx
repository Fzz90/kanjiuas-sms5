import { useEffect, useRef } from 'react';
import { createSpaceRenderer } from '../lib/space-shader.js';
import {
  createBackgroundClock,
  createBackgroundQuality,
  shouldPreferCssBackground,
} from '../lib/background-budget.js';
import fragmentShader from '../shaders/space-galaxy.frag?raw';
import './space-background.css';

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export default function SpaceBackground({ theme = 'home', paused = false }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const pausedRef = useRef(paused);
  const themeRef = useRef(theme);
  const syncRef = useRef(null);
  const themeSyncRef = useRef(null);

  useEffect(() => {
    pausedRef.current = paused;
    syncRef.current?.();
  }, [paused]);

  useEffect(() => {
    themeRef.current = theme;
    themeSyncRef.current?.(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const preference = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };

    const preferCss = shouldPreferCssBackground({
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      hardwareConcurrency: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 0,
      deviceMemory: typeof navigator !== 'undefined' ? navigator.deviceMemory : 0,
      saveData: typeof navigator !== 'undefined' && navigator.connection ? navigator.connection.saveData : false,
    });

    let renderer = null;
    let frameId = 0;
    let lastDrawTimestamp = null;
    const clock = createBackgroundClock();
    const budget = createBackgroundQuality();

    const stop = () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      lastDrawTimestamp = null;
      clock.pause();
    };

    const syncMotion = () => {
      stop();
      const shouldPause = pausedRef.current || preference.matches || document.hidden;
      if (!renderer) {
        container.dataset.renderer = 'css';
        container.dataset.motion = shouldPause ? 'static' : 'animated';
        return;
      }
      container.dataset.renderer = 'webgl';
      container.dataset.motion = shouldPause ? 'static' : 'animated';
      if (!shouldPause) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const fallbackToCss = () => {
      stop();
      if (renderer) {
        renderer.dispose();
        renderer = null;
      }
      syncMotion();
    };

    const resize = (force = false) => {
      if (!renderer) return;
      const rect = container.getBoundingClientRect();
      if (renderer.resize(rect.width, rect.height, window.devicePixelRatio, budget.quality) || force === true) {
        renderer.draw(clock.elapsed);
      }
    };

    function tick(timestamp) {
      const targetFps = budget.quality === 1 ? 30 : 20;
      const frame = clock.step(timestamp, targetFps);
      if (frame && renderer) {
        const drawDelta = lastDrawTimestamp === null ? 0 : Math.max(0, timestamp - lastDrawTimestamp);
        lastDrawTimestamp = timestamp;
        const t0 = nowMs();
        renderer.draw(frame.elapsed);
        const drawCost = nowMs() - t0;

        // Catch both GPU pipeline stalls (large frame gaps) and slow synchronous WebGL draws.
        const effectiveInterval = drawCost > 24
          ? 90
          : Math.max(frame.interval, drawDelta > 85 ? drawDelta : 0);

        if (budget.sample(effectiveInterval)) {
          if (!budget.staticMotion) {
            resize();
          } else {
            // Hand off seamlessly to the 60fps pure-CSS engine instead of freezing or lagging.
            fallbackToCss();
            return;
          }
        }
      }
      if (renderer) {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    const applyTheme = nextTheme => {
      if (!renderer) return;
      const isStatic = container.dataset.motion === 'static';
      renderer.setTheme(nextTheme, isStatic);
      if (isStatic) renderer.draw(clock.elapsed);
    };

    const initialize = () => {
      if (preferCss || budget.staticMotion) {
        fallbackToCss();
        return;
      }
      renderer = createSpaceRenderer(canvas, fragmentShader, themeRef.current);
      if (!renderer) {
        fallbackToCss();
        return;
      }
      resize(true); // Draw first frame immediately, including reduced-motion mounts.
      syncMotion();
    };

    const lost = event => {
      event.preventDefault();
      fallbackToCss();
    };
    const restored = () => {
      if (!preferCss && !budget.staticMotion) initialize();
    };

    syncRef.current = syncMotion;
    themeSyncRef.current = applyTheme;
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    initialize();

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => resize(false));
    if (observer) observer.observe(container);
    window.addEventListener('resize', resize);
    if (preference.addEventListener) preference.addEventListener('change', syncMotion);
    else if (preference.addListener) preference.addListener(syncMotion);
    document.addEventListener('visibilitychange', syncMotion);

    return () => {
      stop();
      syncRef.current = null;
      themeSyncRef.current = null;
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resize);
      if (preference.removeEventListener) preference.removeEventListener('change', syncMotion);
      else if (preference.removeListener) preference.removeListener(syncMotion);
      document.removeEventListener('visibilitychange', syncMotion);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      if (renderer) renderer.dispose();
    };
  }, []);

  return (
    <div className="space-background" ref={containerRef} data-theme={theme} data-renderer="css" aria-hidden="true">
      <div className="space-css-scene">
        <div className="space-nebula-layer space-nebula-a" />
        <div className="space-nebula-layer space-nebula-b" />
        <div className="space-stars-layer space-stars-far" />
        <div className="space-stars-layer space-stars-near" />
        <span className="space-meteor space-meteor-1" />
        <span className="space-meteor space-meteor-2" />
      </div>
      <canvas ref={canvasRef} />
    </div>
  );
}
