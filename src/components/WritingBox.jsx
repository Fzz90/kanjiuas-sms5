import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';

const pathData = points => points.map((p, i) => `${i ? 'L' : 'M'}${(p.x * 109).toFixed(2)},${(p.y * 109).toFixed(2)}`).join(' ');
const hasPointerEvents = () => typeof window !== 'undefined' && 'PointerEvent' in window;

export default function WritingBox({ number, strokes, onChange, onActivity, asset, showAnswer, delay, failed, failedStroke, disabled, correctAnswer, allowDot = false, onAnswerAnimationStart, onAnswerAnimationEnd }) {
  const readOnly = disabled || showAnswer;
  const [liveStroke, setLiveStroke] = useState([]);
  const [localReplay, setLocalReplay] = useState(0);
  const pointer = useRef(null);
  const active = useRef([]);
  const frame = useRef(0);
  const token = useRef(Symbol('writing-box'));
  const cancelFrame = () => { cancelAnimationFrame(frame.current); frame.current = 0; };

  useEffect(() => () => {
    cancelFrame();
    if (onActivity) onActivity(token.current, false);
  }, [onActivity]);

  const toLocalPoint = (clientX, clientY, box) => ({
    x: Math.min(1, Math.max(0, (clientX - box.left) / box.width)),
    y: Math.min(1, Math.max(0, (clientY - box.top) / box.height)),
  });

  const startStroke = (id, clientX, clientY, target) => {
    const box = target.getBoundingClientRect();
    pointer.current = id;
    active.current = [toLocalPoint(clientX, clientY, box)];
    setLiveStroke(active.current.slice());
    if (onActivity) onActivity(token.current, true);
  };

  const appendSamples = (samples, target) => {
    const box = target.getBoundingClientRect();
    const next = active.current;
    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      const point = toLocalPoint(sample.clientX, sample.clientY, box);
      const prev = next[next.length - 1];
      if (!prev || Math.hypot(point.x - prev.x, point.y - prev.y) > .0025) next.push(point);
    }
    active.current = next;
    // Preserve every input sample; only redraw the preview once per screen frame.
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        setLiveStroke(active.current.slice());
      });
    }
  };

  const finishStroke = (id, endClient, target, cancelled = false) => {
    if (pointer.current !== id) return;
    const points = active.current.slice();
    if (!cancelled && endClient && points.length) {
      const box = target.getBoundingClientRect();
      const end = toLocalPoint(endClient.clientX, endClient.clientY, box);
      const lastPoint = points[points.length - 1];
      if (Math.hypot(end.x - lastPoint.x, end.y - lastPoint.y) > .0025) points.push(end);
    }
    pointer.current = null;
    active.current = [];
    cancelFrame();
    setLiveStroke([]);
    if (onActivity) onActivity(token.current, false);
    if (!cancelled && !readOnly && (points.length > 1 || allowDot)) {
      onChange([...strokes, points.length === 1 ? [points[0], { ...points[0] }] : points]);
    }
  };

  const useFallbackEvents = !hasPointerEvents();

  return (
    <div className={`writing-cell ${failed ? 'shake invalid' : ''}`}>
      <div className="cell-meta"><span>Kanji {number}</span><span>{strokes.length} stroke</span></div>
      <svg
        className="writing-box"
        width="109"
        height="109"
        viewBox="0 0 109 109"
        role="img"
        aria-label={`Kotak tulis kanji ${number}`}
        aria-describedby="writing-instruction"
        aria-disabled={Boolean(readOnly)}
        onPointerDown={useFallbackEvents ? undefined : event => {
          if (readOnly || pointer.current !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
          event.preventDefault();
          startStroke(event.pointerId, event.clientX, event.clientY, event.currentTarget);
          try { if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId); } catch {}
        }}
        onPointerMove={useFallbackEvents ? undefined : event => {
          if (readOnly || pointer.current !== event.pointerId) return;
          const coalesced = event.nativeEvent.getCoalescedEvents ? event.nativeEvent.getCoalescedEvents() : null;
          const samples = coalesced && coalesced.length ? coalesced : [event.nativeEvent];
          appendSamples(samples, event.currentTarget);
        }}
        onPointerUp={useFallbackEvents ? undefined : event => {
          finishStroke(event.pointerId, event, event.currentTarget, false);
          if (event.currentTarget.hasPointerCapture && event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={useFallbackEvents ? undefined : event => {
          finishStroke(event.pointerId, null, event.currentTarget, true);
          if (event.currentTarget.hasPointerCapture && event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onLostPointerCapture={useFallbackEvents ? undefined : event => {
          if (pointer.current === event.pointerId) finishStroke(event.pointerId, null, event.currentTarget, true);
        }}
        onMouseDown={useFallbackEvents ? event => {
          if (readOnly || pointer.current !== null || event.button !== 0) return;
          event.preventDefault();
          startStroke('mouse', event.clientX, event.clientY, event.currentTarget);
        } : undefined}
        onMouseMove={useFallbackEvents ? event => {
          if (readOnly || pointer.current !== 'mouse') return;
          appendSamples([event], event.currentTarget);
        } : undefined}
        onMouseUp={useFallbackEvents ? event => finishStroke('mouse', event, event.currentTarget, false) : undefined}
        onMouseLeave={useFallbackEvents ? event => finishStroke('mouse', event, event.currentTarget, false) : undefined}
        onTouchStart={useFallbackEvents ? event => {
          if (readOnly || pointer.current !== null || !event.touches.length) return;
          event.preventDefault();
          const touch = event.touches[0];
          startStroke(touch.identifier, touch.clientX, touch.clientY, event.currentTarget);
        } : undefined}
        onTouchMove={useFallbackEvents ? event => {
          if (readOnly || pointer.current === null) return;
          for (let i = 0; i < event.touches.length; i++) {
            if (event.touches[i].identifier === pointer.current) {
              event.preventDefault();
              appendSamples([event.touches[i]], event.currentTarget);
              break;
            }
          }
        } : undefined}
        onTouchEnd={useFallbackEvents ? event => {
          for (let i = 0; i < event.changedTouches.length; i++) {
            if (event.changedTouches[i].identifier === pointer.current) {
              finishStroke(pointer.current, event.changedTouches[i], event.currentTarget, false);
              break;
            }
          }
        } : undefined}
        onTouchCancel={useFallbackEvents ? event => finishStroke(pointer.current, null, event.currentTarget, true) : undefined}
      >
        <path className="guide-line" d="M54.5 0V109 M0 54.5H109" />
        <path className="guide-reticle" d="M8 15V8H15 M94 8H101V15 M8 94V101H15 M94 101H101V94" />
        <circle className="guide-center" cx="54.5" cy="54.5" r="1.4" />
        {showAnswer && asset && <g className="answer-shadow">{asset.paths.map((d, i) => <path key={i} d={d} />)}</g>}
        <g className="user-ink">
          {strokes.map((stroke, i) => <path key={i} className={failed && failedStroke === i ? 'stroke-error' : undefined} data-stroke-number={i + 1} d={pathData(stroke)} />)}
          {liveStroke.length > 0 && <path d={pathData(liveStroke)} />}
        </g>
        {showAnswer && asset && (
          <g
            key={localReplay}
            className="answer-animation"
            onAnimationEnd={event => {
              if (event.animationName === 'write-stroke' && event.target === event.currentTarget.lastElementChild && onAnswerAnimationEnd) onAnswerAnimationEnd();
            }}
          >
            {asset.paths.map((d, i) => {
              const strokeDelay = `${.5 + (localReplay ? 0 : delay) + i * .58}s`;
              return <path key={i} d={d} pathLength="1" style={{ '--stroke-delay': strokeDelay, WebkitAnimationDelay: strokeDelay, animationDelay: strokeDelay }} />;
            })}
          </g>
        )}
      </svg>
      {correctAnswer && (
        <div className="writing-correct-answer" role="status">
          <span>Jawaban kanji</span>
          <strong className="japanese" lang="ja">{correctAnswer}</strong>
        </div>
      )}
      <div className="cell-actions">
        {showAnswer ? (
          <button
            type="button"
            className="text-button cell-replay"
            aria-label={`Ulangi animasi kanji ${number}`}
            disabled={!asset}
            onClick={() => {
              if (onAnswerAnimationStart) onAnswerAnimationStart();
              setLocalReplay(previous => previous + 1);
            }}
          >
            <RotateCcw size={16} /> Ulangi Animasi
          </button>
        ) : (
          <>
            <button
              type="button"
              className="icon-button"
              aria-label={`Undo stroke kanji ${number}`}
              title="Undo stroke"
              disabled={readOnly || !strokes.length}
              onClick={() => onChange(strokes.slice(0, -1))}
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`Hapus kanji ${number}`}
              title="Hapus kotak"
              disabled={readOnly || !strokes.length}
              onClick={() => onChange([])}
            >
              <RotateCcw size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
