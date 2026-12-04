import { useEffect, useRef } from 'react';
import { createSpaceRenderer } from '../lib/space-shader.js';
import { createBackgroundClock, createBackgroundQuality } from '../lib/background-budget.js';
import fragmentShader from '../shaders/space-galaxy.frag?raw';
import './space-background.css';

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

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer = null;
    let frameId = 0;
    const clock = createBackgroundClock();
    const budget = createBackgroundQuality();

    const stop = () => {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      clock.pause();
    };
    const resize = (force = false) => {
      if (!renderer) return;
      const { width, height } = container.getBoundingClientRect();
      if (renderer.resize(width, height, window.devicePixelRatio, budget.quality) || force === true) {
        renderer.draw(clock.elapsed);
      }
    };
    const tick = timestamp => {
      const frame = clock.step(timestamp, budget.quality === 1 ? 30 : 20);
      if (frame) {
        // Sustained slow frames lower render load; transient layout spikes do not.
        if (budget.sample(frame.interval)) {
          if (!budget.staticMotion) resize();
          else {
            container.dataset.motion = 'static';
            stop();
            return;
          }
        }
        renderer?.draw(frame.elapsed);
      }
      frameId = window.requestAnimationFrame(tick);
    };
    const syncMotion = () => {
      stop();
      const isStatic = !renderer || pausedRef.current || preference.matches || budget.staticMotion || document.hidden;
      container.dataset.motion = isStatic ? 'static' : 'animated';
      if (!isStatic) {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    const applyTheme = nextTheme => {
      if (!renderer) return;
      const isStatic = container.dataset.motion === 'static';
      renderer.setTheme(nextTheme, isStatic);
      if (isStatic) renderer.draw(clock.elapsed);
    };
    const initialize = () => {
      renderer = createSpaceRenderer(canvas, fragmentShader, themeRef.current);
      resize(true); // Draw first frame immediately, including reduced-motion mounts.
      container.dataset.renderer = renderer ? 'webgl' : 'fallback';
      syncMotion();
    };
    const lost = event => {
      event.preventDefault();
      stop();
      renderer = null;
      container.dataset.renderer = 'fallback';
      container.dataset.motion = 'static';
    };
    const restored = () => initialize();

    syncRef.current = syncMotion;
    themeSyncRef.current = applyTheme;
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    initialize();

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(container);
    window.addEventListener('resize', resize);
    if (preference.addEventListener) preference.addEventListener('change', syncMotion);
    else preference.addListener?.(syncMotion);
    document.addEventListener('visibilitychange', syncMotion);

    return () => {
      stop();
      syncRef.current = null;
      themeSyncRef.current = null;
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      if (preference.removeEventListener) preference.removeEventListener('change', syncMotion);
      else preference.removeListener?.(syncMotion);
      document.removeEventListener('visibilitychange', syncMotion);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="space-background" ref={containerRef} data-theme={theme} aria-hidden="true">
      <div className="space-fallback-stars" />
      <canvas ref={canvasRef} />
    </div>
  );
}
