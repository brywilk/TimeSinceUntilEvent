import { useEffect, useRef, useState } from 'react';
import './ElectricBolts.css';

const rand = (min, max) => min + Math.random() * (max - min);
const PAD = 6;

// Tight box around the rendered title + subtitle text (not their full-width block boxes)
function textBounds(container) {
  const bar = container.parentElement;
  const barRect = bar.getBoundingClientRect();
  const rects = [];
  for (const el of bar.querySelectorAll('.title-section h1, .title-section .subtitle, .title-section .title-icon')) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.width) rects.push(r);
  }
  if (!rects.length) return null;
  return {
    width: barRect.width,
    height: barRect.height,
    left: Math.min(...rects.map(r => r.left)) - barRect.left - PAD,
    right: Math.max(...rects.map(r => r.right)) - barRect.left + PAD,
    top: Math.min(...rects.map(r => r.top)) - barRect.top - PAD,
    bottom: Math.max(...rects.map(r => r.bottom)) - barRect.top + PAD
  };
}

// Keep a point in the half-plane on `side` of the text box, so no segment can cross the letters
function clampToSide([x, y], side, b) {
  if (side === 'left') return [Math.min(x, b.left), y];
  if (side === 'right') return [Math.max(x, b.right), y];
  if (side === 'top') return [x, Math.min(y, b.top)];
  return [x, Math.max(y, b.bottom)];
}

// Jagged path from start to end, jitter tapering off so it lands on the target
function jagged(start, end, segments, jitter, side, b) {
  const [sx, sy] = start;
  const [ex, ey] = end;
  const len = Math.hypot(ex - sx, ey - sy) || 1;
  const nx = -(ey - sy) / len;
  const ny = (ex - sx) / len;
  const pts = [start];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const off = rand(-jitter, jitter) * (1 - t * 0.7);
    pts.push(clampToSide([sx + (ex - sx) * t + nx * off, sy + (ey - sy) * t + ny * off], side, b));
  }
  pts.push(end);
  return pts;
}

function makeFork(points, side, b) {
  const i = Math.floor(rand(1, points.length - 1));
  const [x, y] = points[i];
  const angle = rand(0, Math.PI * 2);
  const len = rand(10, 28);
  const end = clampToSide([x + Math.cos(angle) * len, y + Math.sin(angle) * len], side, b);
  return jagged([x, y], end, 3, 5, side, b);
}

function availableSides(b) {
  const sides = [];
  if (b.left > 30) sides.push('left', 'left');
  if (b.width - b.right > 30) sides.push('right', 'right');
  if (b.top > 10) sides.push('top');
  if (b.height - b.bottom > 10) sides.push('bottom');
  return sides;
}

// Bolt that arcs in from open space and strikes the edge of the text.
// `big` bolts (power surges) reach further, are more jagged and fork more.
function makeStrike(b, big = false, forcedSide = null) {
  const sides = availableSides(b);
  if (!sides.length) return null;
  const side = forcedSide && sides.includes(forcedSide) ? forcedSide : sides[Math.floor(Math.random() * sides.length)];
  let start, end;
  if (side === 'left' || side === 'right') {
    const edgeX = side === 'left' ? b.left : b.right;
    const room = side === 'left' ? b.left : b.width - b.right;
    const reach = Math.min(room - 4, big ? rand(120, 340) : rand(40, 160));
    end = [edgeX, rand(b.top + 4, b.bottom - 4)];
    start = [edgeX + (side === 'left' ? -reach : reach), rand(0, b.height)];
  } else {
    const edgeY = side === 'top' ? b.top : b.bottom;
    end = [rand(b.left + 10, b.right - 10), edgeY];
    start = [end[0] + rand(-90, 90), side === 'top' ? rand(0, edgeY * 0.4) : rand(edgeY + (b.height - edgeY) * 0.6, b.height)];
  }
  const points = big
    ? jagged(start, end, Math.round(rand(9, 14)), rand(14, 26), side, b)
    : jagged(start, end, Math.round(rand(5, 9)), rand(8, 18), side, b);
  const forkCount = big ? Math.floor(rand(2, 4)) : (Math.random() < 0.6 ? 1 : 0);
  const forks = Array.from({ length: forkCount }, () => makeFork(points, side, b));
  return { points, forks, big };
}

// Small crackle jumping off the edge of the text
function makeSpark(b) {
  const sides = availableSides(b);
  if (!sides.length) return null;
  const side = sides[Math.floor(Math.random() * sides.length)];
  const origin = side === 'left' ? [b.left, rand(b.top, b.bottom)]
    : side === 'right' ? [b.right, rand(b.top, b.bottom)]
    : side === 'top' ? [rand(b.left, b.right), b.top]
    : [rand(b.left, b.right), b.bottom];
  const out = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }[side];
  const len = rand(8, 22);
  const end = clampToSide([origin[0] + out[0] * len + rand(-10, 10), origin[1] + out[1] * len + rand(-10, 10)], side, b);
  const points = jagged(origin, end, 3, 5, side, b);
  return { points, forks: Math.random() < 0.5 ? [makeFork(points, side, b)] : [] };
}

let nextId = 0;
const toPoints = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export default function ElectricBolts() {
  const ref = useRef(null);
  const [bolts, setBolts] = useState([]);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    };

    const spawn = () => {
      const b = !document.hidden && ref.current && textBounds(ref.current);
      if (b) {
        setSize({ width: b.width, height: b.height });
        const count = Math.random() < 0.3 ? Math.floor(rand(2, 4)) : 1;
        const fresh = [];
        for (let i = 0; i < count; i++) {
          const shape = Math.random() < 0.55 ? makeStrike(b) : makeSpark(b);
          if (shape) fresh.push({ id: nextId++, duration: Math.round(rand(160, 320)), ...shape });
        }
        setBolts(prev => [...prev, ...fresh]);
        for (const bolt of fresh) later(() => setBolts(prev => prev.filter(x => x.id !== bolt.id)), bolt.duration);
      }
      later(spawn, rand(180, 900));
    };
    later(spawn, 400);

    // Power surge: a volley of big strikes from every open side, while the bar flashes and the title jolts
    const surge = () => {
      const b = !document.hidden && ref.current && textBounds(ref.current);
      const bar = ref.current?.parentElement;
      if (b && bar) {
        setSize({ width: b.width, height: b.height });
        const sides = [...new Set(availableSides(b))];
        const fresh = [];
        for (const side of sides) {
          const shots = side === 'left' || side === 'right' ? 2 : 1;
          for (let i = 0; i < shots; i++) {
            const shape = makeStrike(b, true, side);
            if (shape) fresh.push({ id: nextId++, duration: Math.round(rand(380, 540)), ...shape });
          }
        }
        setBolts(prev => [...prev, ...fresh]);
        for (const bolt of fresh) later(() => setBolts(prev => prev.filter(x => x.id !== bolt.id)), bolt.duration);
        bar.classList.remove('surging');
        void bar.offsetWidth; // restart the CSS animation
        bar.classList.add('surging');
        later(() => bar.classList.remove('surging'), 600);
      }
      later(surge, rand(5000, 11000));
    };
    later(surge, 1600);

    return () => {
      timers.forEach(clearTimeout);
      ref.current?.parentElement?.classList.remove('surging');
      setBolts([]);
    };
  }, []);

  return (
    <div className="electric-bolts" ref={ref} aria-hidden="true">
      {size.width > 0 && (
        <svg width={size.width} height={size.height} viewBox={`0 0 ${size.width} ${size.height}`}>
          {bolts.map(b => (
            <g key={b.id} className={`bolt ${b.big ? 'big' : ''}`} style={{ animationDuration: `${b.duration}ms` }}>
              {[b.points, ...b.forks].map((pts, i) => (
                <polyline key={`g${i}`} className="bolt-glow" points={toPoints(pts)} />
              ))}
              {[b.points, ...b.forks].map((pts, i) => (
                <polyline key={`c${i}`} className={`bolt-core ${i ? 'fork' : ''}`} points={toPoints(pts)} />
              ))}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
