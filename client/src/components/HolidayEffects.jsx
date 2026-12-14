// Holiday header effects, drawn by the same engine as HeaderEffects.jsx (see the notes at its top).
// Shapes are drawn on the canvas (no images). Each effect has its festive colors, but in holiday mode
// without holiday colors (setHolidayTint(true)) they're drawn in the theme's colors instead, e.g.
// maize-and-blue Christmas lights. Flames stay flame-colored, and the kinara keeps its red, black and
// green candles, which carry meaning.
import { readable } from '../contrast';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TAU = Math.PI * 2;
function rgba(color, a) {
  const str = String(color).trim();
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(str);
  if (rgb) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${a})`;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
  if (!m) return `rgba(255,255,255,${a})`;
  const h = m[1].length === 3 ? m[1].replace(/./g, ch => ch + ch) : m[1];
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
}

// Which night/day of the holiday it is (the menorah and kinara light that many candles)
let holidayNow = null;
let joinedNow = [];
export const setHolidayDay = (holiday) => {
  holidayNow = holiday?.id && holiday.day > 0 ? { id: holiday.id, day: holiday.day } : null;
  joinedNow = Array.isArray(holiday?.joined) ? holiday.joined.filter(j => j.day > 0) : [];
};
const dayOf = (id) => (holidayNow?.id === id ? holidayNow.day : joinedNow.find(j => j.id === id)?.day ?? null);

// A holiday sharing today that joins in (Hanukkah during Christmas, Kwanzaa or New Year's): its menorah is
// drawn too, lit for the night, beside the showing holiday's effect. Called after every holiday effect draws.
export function drawJoined(ctx, w, h, t, effect) {
  for (const j of joinedNow) {
    if (j.effect !== 'menorah' || effect === 'menorah') continue;
    const lit = Math.min(8, j.day);
    const size = Math.min(h * 0.55, 70);
    // Next to the kinara when it's Kwanzaa too, otherwise at the sides
    const spots = effect === 'kinara' ? (w < 520 ? [w * 0.9] : [w * 0.2, w * 0.8]) : (w < 520 ? [w * 0.1] : [w * 0.09, w * 0.91]);
    for (const cx of spots) drawMenorah(ctx, cx, h - 4, size, lit, t);
  }
}

// Theme-colored mode
let tint = false;
export const setHolidayTint = (on) => { tint = !!on; cache.at = 0; };
const cache = { at: 0, base: ['#ffffff'], all: ['#ffffff'] };
const mix = (hex, to, t) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  const n = /^#?([0-9a-f]{6})$/i.exec(to);
  if (!m || !n) return hex;
  const a = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)), b = [0, 2, 4].map(i => parseInt(n[1].slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// The theme's distinct colors (main, accent, second color made visible on the background), plus lighter versions
function themePalette() {
  const now = performance.now();
  if (now - cache.at < 1000) return cache;
  const css = getComputedStyle(document.documentElement);
  // Computed values come back as rgb(...); the helpers below work in hex
  const hex = (c) => {
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(c);
    return m ? '#' + [m[1], m[2], m[3]].map(x => Math.round(+x).toString(16).padStart(2, '0')).join('') : c;
  };
  const v = (k, f) => hex(css.getPropertyValue(k).trim() || f);
  const bg = v('--background-color', '#000000');
  const raw = [v('--primary-color', '#00ff41'), v('--accent-color', '#00ff41'), v('--secondary-color', '#00aa00')];
  const base = [...new Set(raw.map(c => readable(c, bg, 3).toLowerCase()))];
  cache.base = base;
  cache.all = [...base, ...base.map(c => mix(c, '#ffffff', 0.4))];
  cache.dark = mix(base[0], '#000000', 0.45);
  cache.at = now;
  return cache;
}
// P(list): the festive list, or the theme palette. C(color, i): one festive color, or the theme's i-th
const P = (list) => (tint ? themePalette().all : list);
const C = (color, i = 0) => { if (!tint) return color; const b = themePalette().base; return b[i % b.length]; };
const DARK = (color) => (tint ? themePalette().dark : color);

export const HOLIDAY_EFFECT_LIST = [
  { id: 'newyear', label: "New Year's", hint: 'Champagne bubbles, gold confetti and midnight fireworks' },
  { id: 'lanterns', label: 'Lanterns', hint: 'Glowing red lanterns float up, with firecracker pops (Lunar New Year)' },
  { id: 'hearts', label: 'Hearts', hint: 'Hearts float up and wobble (Valentine\'s Day)' },
  { id: 'shamrocks', label: 'Shamrocks', hint: 'Tumbling clovers and the odd gold coin (St. Patrick\'s Day)' },
  { id: 'eggs', label: 'Spring Eggs', hint: 'Painted eggs and petals drift down (Easter)' },
  { id: 'sprouts', label: 'Sprouts', hint: 'Seedlings grow along the bottom while seeds drift by (Earth Day)' },
  { id: 'rainbow', label: 'Rainbow', hint: 'Rainbow ribbons flow across with sparkles (Pride)' },
  { id: 'flags', label: 'Flags', hint: 'Red, white and blue bunting with little waving flags (Flag Day)' },
  { id: 'pumpkins', label: 'Jack-o\'-Lanterns', hint: 'Flickering carved pumpkins, fog and bats (Halloween)' },
  { id: 'marigolds', label: 'Marigolds', hint: 'Papel picado banners and falling marigold petals (Día de los Muertos)' },
  { id: 'diyas', label: 'Diyas', hint: 'A row of flickering oil lamps and rising sparks (Diwali)' },
  { id: 'harvest', label: 'Harvest', hint: 'Fall leaves and acorns (Thanksgiving)' },
  { id: 'menorah', label: 'Menorah', hint: 'Candles lit for the night of Hanukkah, with falling stars' },
  { id: 'lights', label: 'String Lights', hint: 'Twinkling holiday lights along the top with light snow (Christmas)' },
  { id: 'kinara', label: 'Kinara', hint: 'Seven candles lit for the day of Kwanzaa' }
];

// ---- Shared pieces ----
function burst(s, x, y, colors, n = 32, speed = 70) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + rand(-0.08, 0.08), v = speed * rand(0.5, 1);
    s.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: pick(colors) });
  }
}
function drawSparks(ctx, s, dt, gravity = 70, fade = 0.9) {
  ctx.globalCompositeOperation = 'lighter';
  s.sparks = s.sparks.filter(sp => {
    sp.vx *= 1 - dt * 1.6; sp.vy = sp.vy * (1 - dt * 1.6) + gravity * dt;
    sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt * fade;
    ctx.globalAlpha = Math.max(0, sp.life); ctx.fillStyle = sp.color;
    ctx.fillRect(sp.x - 1, sp.y - 1, 2, 2);
    return sp.life > 0;
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawPopText(ctx, s, dt) {
  ctx.font = 'bold 15px "Courier New", monospace'; ctx.textAlign = 'center';
  s.pops = s.pops.filter(pp => {
    pp.life -= dt * 0.5; pp.y -= 14 * dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.5));
    ctx.fillStyle = '#000'; ctx.fillText(pp.text, pp.x + 1.5, pp.y + 1.5);
    ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
    return pp.life > 0;
  });
  ctx.globalAlpha = 1;
}
function glow(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function flame(ctx, x, y, size, t, seed) {
  const f = 0.85 + Math.sin(t * 11 + seed) * 0.08 + Math.sin(t * 23 + seed * 2) * 0.06;
  const hgt = size * 2.2 * f, wid = size * 0.75;
  glow(ctx, x, y - hgt * 0.4, size * 4, '#ffb347', 0.35 * f);
  const g = ctx.createRadialGradient(x, y - hgt * 0.3, 0, x, y - hgt * 0.3, hgt);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffe066'); g.addColorStop(0.7, '#ff9500'); g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y - hgt);
  ctx.bezierCurveTo(x + wid, y - hgt * 0.45, x + wid * 0.9, y, x, y);
  ctx.bezierCurveTo(x - wid * 0.9, y, x - wid, y - hgt * 0.45, x, y - hgt);
  ctx.fill();
}
function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.5, y + r * 0.05, x - r * 0.9, y - r * 1.15, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.15, x + r * 1.5, y + r * 0.05, x, y + r);
}
// Points along a sagging string between pegs across the top
function stringPoints(w, spacing, sag, step, y0 = 3) {
  const pts = [];
  for (let x0 = 0; x0 < w; x0 += spacing) {
    const x1 = Math.min(w, x0 + spacing);
    const n = Math.max(1, Math.round((x1 - x0) / step));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      pts.push({ x: x0 + (x1 - x0) * u, y: y0 + 4 * sag * u * (1 - u), seg: x0, u });
    }
  }
  return pts;
}
function drawString(ctx, w, spacing, sag, color, y0 = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let x0 = 0; x0 < w; x0 += spacing) {
    const x1 = Math.min(w, x0 + spacing);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 2 * sag, x1, y0);
  }
  ctx.stroke();
}
const year = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); };
const GOLDS = ['#ffd166', '#fff3b0', '#e6c35c', '#ffffff', '#c0c0c0'];
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
const LEAVES = ['#d9480f', '#f08c00', '#e8590c', '#c92a2a', '#fab005', '#a0522d'];

export const HOLIDAY_ENGINE = {
  newyear: {
    setup: () => ({ sparks: [], pops: [], next: 1, text: 0 }),
    count: (w) => w / 12,
    make: (w, h, first) => Math.random() < 0.45
      ? { kind: 'bubble', x: rand(0, w), y: first ? rand(0, h) : h + 4, r: rand(1, 3), vy: rand(20, 50), ph: rand(0, TAU) }
      : { kind: 'confetti', x: rand(0, w), y: first ? rand(0, h) : -6, vy: rand(25, 55), rot: rand(0, TAU), vr: rand(-6, 6), w: rand(3, 6), h: rand(2, 3), color: pick(P(GOLDS)), ph: rand(0, TAU) },
    step: (p, dt, w, h, s, t) => {
      if (p.kind === 'bubble') { p.y -= p.vy * dt; p.x += Math.sin(t * 3 + p.ph) * 8 * dt; return p.y > -5; }
      p.y += p.vy * dt; p.x += Math.sin(t * 2 + p.ph) * 18 * dt; p.rot += p.vr * dt; return p.y < h + 6;
    },
    draw: (ctx, p) => {
      if (p.kind === 'bubble') {
        ctx.strokeStyle = 'rgba(255,230,150,0.7)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
        return;
      }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.4));
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    },
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(0.7, 1.8) / mult;
        burst(s, rand(w * 0.06, w * 0.94), rand(h * 0.15, h * 0.55), P([...GOLDS, '#ff4d6d']), Math.floor(rand(26, 44)), rand(h * 0.5, h * 0.9));
        if (++s.text % 5 === 0) s.pops.push({ x: rand(w * 0.15, w * 0.85), y: h * 0.75, text: `HAPPY ${year()}!`, color: C('#ffd166'), life: 1.6 });
      }
    },
    after: (ctx, w, h, t, c, s, dt) => { drawSparks(ctx, s, dt, 50); drawPopText(ctx, s, dt); }
  },

  lanterns: {
    setup: () => ({ sparks: [], next: 1 }),
    count: (w) => Math.max(5, w / 90),
    make: (w, h, first) => {
      const size = rand(8, 14);
      return { x: rand(0, w), y: first ? rand(0, h) : h + size * 2, size, vy: rand(8, 18), ph: rand(0, TAU), flick: rand(0, TAU) };
    },
    step: (p, dt, w, h, s, t) => { p.y -= p.vy * dt; p.x += Math.sin(t * 0.8 + p.ph) * 6 * dt; return p.y > -p.size * 3; },
    draw: (ctx, p, c, s, t) => {
      const { x, y, size } = p, sw = Math.sin(t * 1.3 + p.ph) * 0.08;
      ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
      glow(ctx, 0, 0, size * 2.6, C('#ff6a3d'), 0.35 + Math.sin(t * 6 + p.flick) * 0.05);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
      g.addColorStop(0, tint ? mix(C(''), '#ffffff', 0.45) : '#ffb070'); g.addColorStop(0.55, C('#ff3b30')); g.addColorStop(1, DARK('#a3150c'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, size * 0.9, size, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(C('#ffd700', 1), 0.55); ctx.lineWidth = 0.8;
      for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(0, 0, size * 0.9 * Math.abs(k || 0.02), size, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = C('#ffd700', 1);
      ctx.fillRect(-size * 0.45, -size * 1.08, size * 0.9, size * 0.22);
      ctx.fillRect(-size * 0.45, size * 0.88, size * 0.9, size * 0.22);
      ctx.strokeStyle = C('#ffd700', 1); ctx.beginPath(); ctx.moveTo(0, size * 1.1); ctx.lineTo(0, size * 1.7); ctx.stroke();
      ctx.restore();
    },
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(1.2, 3) / mult;
        const x = rand(w * 0.05, w * 0.95), y = rand(h * 0.55, h * 0.9);
        burst(s, x, y, P(['#ff3b30', '#ffd700', '#fff3b0']), 18, h * 0.4);
      }
    },
    after: (ctx, w, h, t, c, s, dt) => drawSparks(ctx, s, dt, 40, 1.4)
  },

  // Flag Day: pennant bunting swagged along the top, and small stars-and-stripes flags fluttering down
  flags: {
    count: (w) => w / 60,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(h * 0.3, h) : -14, vy: rand(10, 22), vx: rand(-6, 6), size: rand(9, 15), ph: rand(0, TAU), tilt: rand(-0.35, 0.35) }),
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 0.9 + p.ph) * 10) * dt; return p.y < h + 16; },
    draw: (ctx, p, c, s, t) => {
      const fw = p.size * 1.6, fh = p.size, stripes = 7;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.tilt + Math.sin(t * 1.3 + p.ph) * 0.12);
      ctx.fillStyle = DARK('#5b4636'); ctx.fillRect(-1.2, -1, 1.4, fh * 1.9);   // pole
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 ? C('#ffffff', 1) : C('#e63946', 0);
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {        // each stripe ripples like cloth
          const x = (k / 8) * fw, y = (i / stripes) * fh + Math.sin(t * 4 + p.ph + k * 0.8) * fh * 0.06 * (k / 8);
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        for (let k = 8; k >= 0; k--) {
          const x = (k / 8) * fw, y = ((i + 1) / stripes) * fh + Math.sin(t * 4 + p.ph + k * 0.8) * fh * 0.06 * (k / 8);
          ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = C('#1d4ed8', 2); ctx.fillRect(0, 0, fw * 0.42, fh * 0.54);  // canton
      ctx.fillStyle = C('#ffffff', 1);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) ctx.fillRect(fw * (0.05 + q * 0.095), fh * (0.08 + r * 0.16), 1.1, 1.1);
      ctx.restore();
    },
    before: (ctx, w, h, t) => {
      // Bunting: two swags of triangle pennants, red, white and blue
      const colors = [C('#e63946', 0), C('#ffffff', 1), C('#1d4ed8', 2)];
      const span = Math.max(220, w / 3), sag = Math.min(14, h * 0.13);
      drawString(ctx, w, span, sag, tint ? DARK('') : 'rgba(255,255,255,0.55)', 3);
      stringPoints(w, span, sag, 26).forEach((pt, i) => {
        const sway = Math.sin(t * 1.5 + i * 0.6) * 1.2;
        ctx.fillStyle = colors[i % 3]; ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.moveTo(pt.x - 7, pt.y + 3); ctx.lineTo(pt.x + 7, pt.y + 3); ctx.lineTo(pt.x + sway, pt.y + 17); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
  },

  hearts: {
    count: (w) => w / 26,
    make: (w, h, first, s) => ({
      x: rand(0, w), y: first ? rand(0, h) : h + 12, r: rand(3, 8), vy: rand(14, 34), ph: rand(0, TAU),
      color: tint ? pick(P([])) : Math.random() < 0.5 ? pick(['#ff4d8d', '#ff2b4e', '#ffc2d6', '#ff85a1']) : (s?.c ? pick([s.c.primary, s.c.accent]) : '#ff4d8d')
    }),
    step: (p, dt, w, h, s, t) => { p.y -= p.vy * dt; p.x += Math.sin(t * 1.6 + p.ph) * 14 * dt; return p.y > -12; },
    draw: (ctx, p, c, s, t, w, h) => {
      const a = Math.min(1, Math.max(0, p.y / (h * 0.35)));
      const beat = 1 + Math.max(0, Math.sin(t * 5 + p.ph)) * 0.12;
      ctx.globalAlpha = 0.85 * a;
      ctx.fillStyle = p.color; heartPath(ctx, p.x, p.y, p.r * beat); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.45, p.y - p.r * 0.3, p.r * 0.18, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  shamrocks: {
    count: (w) => w / 30,
    make: (w, h, first) => Math.random() < 0.1
      ? { kind: 'coin', x: rand(0, w), y: first ? rand(0, h) : -8, vy: rand(40, 70), r: rand(3, 5), spin: rand(0, TAU) }
      : { kind: 'clover', x: rand(0, w), y: first ? rand(0, h) : -10, vy: rand(18, 38), r: rand(3, 6), rot: rand(0, TAU), vr: rand(-2, 2), ph: rand(0, TAU), color: pick(P(['#2ecc71', '#1e8449', '#58d68d', '#27ae60'])) },
    step: (p, dt, w, h, s, t) => {
      p.y += p.vy * dt;
      if (p.kind === 'coin') p.spin += dt * 6; else { p.rot += p.vr * dt; p.x += Math.sin(t * 1.3 + p.ph) * 16 * dt; }
      return p.y < h + 10;
    },
    draw: (ctx, p) => {
      if (p.kind === 'coin') {
        const sx = Math.abs(Math.cos(p.spin)) * 0.85 + 0.15;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sx, 1);
        ctx.fillStyle = C('#f1c40f', 1); ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#b7950b'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-p.r * 0.5, -p.r * 0.5, p.r * 0.3, p.r * 0.3);
        ctx.restore();
        return;
      }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + i * TAU / 3;
        heartPath(ctx, Math.cos(a) * p.r * 0.55, Math.sin(a) * p.r * 0.55, p.r * 0.55);
        ctx.save(); ctx.fill(); ctx.restore();
      }
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(p.r * 0.3, p.r, p.r * 0.1, p.r * 1.5); ctx.stroke();
      ctx.restore();
    }
  },

  eggs: {
    count: (w) => w / 34,
    make: (w, h, first) => Math.random() < 0.35
      ? { kind: 'petal', x: rand(0, w), y: first ? rand(0, h) : -6, vy: rand(16, 32), vx: rand(10, 30), rot: rand(0, TAU), vr: rand(-3, 3), size: rand(2.5, 4.5), color: pick(P(['#fdf4ff', '#fde68a', '#f9a8d4'])) }
      : { kind: 'egg', x: rand(0, w), y: first ? rand(0, h) : -12, vy: rand(16, 30), r: rand(5, 8), rot: rand(-0.5, 0.5), vr: rand(-0.8, 0.8), ph: rand(0, TAU),
        base: pick(P(['#f9a8d4', '#a5f3fc', '#fde68a', '#c4b5fd', '#86efac', '#fdba74'])), band: tint ? '#ffffff' : pick(['#ffffff', '#f472b6', '#60a5fa', '#a78bfa', '#34d399']), style: Math.floor(rand(0, 3)) },
    step: (p, dt, w, h, s, t) => {
      p.y += p.vy * dt; p.rot += p.vr * dt;
      p.x += (p.kind === 'petal' ? p.vx : Math.sin(t + p.ph) * 10) * dt;
      return p.y < h + 12;
    },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'petal') {
        ctx.fillStyle = p.color; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, TAU); ctx.fill();
        ctx.restore(); ctx.globalAlpha = 1; return;
      }
      const rx = p.r * 0.76, ry = p.r;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = p.base; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = p.band; ctx.fillStyle = p.band; ctx.lineWidth = 1.4;
      if (p.style === 0) { ctx.beginPath(); for (let i = -4; i <= 4; i++) ctx.lineTo(i * rx / 4, (i % 2 ? -1.5 : 1.5)); ctx.stroke(); }
      else if (p.style === 1) { ctx.fillRect(-rx, -ry * 0.2, rx * 2, ry * 0.28); ctx.fillRect(-rx, ry * 0.35, rx * 2, ry * 0.14); }
      else { for (const [dx, dy] of [[-0.4, -0.4], [0.35, -0.1], [-0.2, 0.35], [0.4, 0.5], [0, -0.75]]) { ctx.beginPath(); ctx.arc(dx * rx, dy * ry, p.r * 0.13, 0, TAU); ctx.fill(); } }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-rx * 0.35, -ry * 0.4, rx * 0.18, ry * 0.25, -0.4, 0, TAU); ctx.fill();
      ctx.restore();
    }
  },

  sprouts: {
    setup: () => ({}),
    count: (w) => w / 40,
    make: (w, h, first) => Math.random() < 0.6
      ? { kind: 'sprout', x: rand(0, w), age: first ? rand(0, 6) : 0, grow: rand(1.8, 3), hold: rand(3, 6), tall: rand(h * 0.12, h * 0.3), ph: rand(0, TAU), color: pick(P(['#34d399', '#22c55e', '#86efac', '#16a34a'])) }
      : { kind: 'seed', x: first ? rand(0, w) : -8, y: rand(h * 0.1, h * 0.8), vx: rand(15, 35), ph: rand(0, TAU), r: rand(3, 5) },
    step: (p, dt, w, h, s, t) => {
      if (p.kind === 'seed') { p.x += p.vx * dt; p.y += Math.sin(t * 1.5 + p.ph) * 10 * dt; return p.x < w + 10; }
      p.age += dt; return p.age < p.grow + p.hold + 1.2;
    },
    draw: (ctx, p, c, s, t, w, h) => {
      if (p.kind === 'seed') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.6;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r); ctx.stroke(); }
        ctx.fillStyle = '#d6c9a8'; ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6);
        return;
      }
      const g = Math.min(1, p.age / p.grow), fade = Math.max(0, 1 - Math.max(0, p.age - p.grow - p.hold) / 1.2);
      const sway = Math.sin(t * 1.4 + p.ph) * 4 * g, top = h - p.tall * g;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x, h); ctx.quadraticCurveTo(p.x + sway * 0.3, h - p.tall * g * 0.5, p.x + sway, top); ctx.stroke();
      const leaf = Math.max(0, (g - 0.45) / 0.55) * 6;
      if (leaf > 0) {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(p.x + sway - leaf * 0.7, top + 1, leaf, leaf * 0.45, -0.5, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x + sway + leaf * 0.7, top + 1, leaf, leaf * 0.45, 0.5, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  },

  rainbow: {
    count: (w) => w / 30,
    make: (w, h) => ({ x: rand(0, w), y: rand(0, h), life: rand(0.5, 1.5), max: 1.5, size: rand(1.5, 3), color: pick(P([...RAINBOW, '#ffffff'])) }),
    step: (p, dt) => { p.life -= dt; return p.life > 0; },
    draw: (ctx, p) => {
      const a = Math.sin((p.life / p.max) * Math.PI);
      ctx.globalAlpha = a; ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size, p.y - 0.5, p.size * 2, 1); ctx.fillRect(p.x - 0.5, p.y - p.size, 1, p.size * 2);
      ctx.globalAlpha = 1;
    },
    before: (ctx, w, h, t) => {
      const band = Math.min(h * 0.085, 24), amp = Math.min(h * 0.12, 40), mid = h * 0.55;
      ctx.lineWidth = band; ctx.globalAlpha = 0.28; ctx.lineCap = 'butt';
      (tint ? [...themePalette().base, ...themePalette().base].slice(0, 6) : RAINBOW).forEach((color, i) => {
        ctx.strokeStyle = color; ctx.beginPath();
        for (let x = -10; x <= w + 10; x += 8) {
          const y = mid + (i - 2.5) * band + Math.sin(x * 0.008 + t * 1.1) * amp + Math.sin(x * 0.021 - t * 0.7) * amp * 0.25;
          if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  },

  pumpkins: {
    setup: (w) => {
      const n = Math.max(3, Math.round(w / 170));
      return { pumpkins: Array.from({ length: n }, (_, i) => ({ x: (i + 0.5) * w / n + rand(-20, 20), r: rand(9, 14), seed: rand(0, 100), face: Math.floor(rand(0, 3)) })), bats: [], next: 1 };
    },
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) { s.next = t + rand(1.5, 4) / mult; const left = Math.random() < 0.5; s.bats.push({ x: left ? -15 : w + 15, y: rand(h * 0.1, h * 0.5), vx: (left ? 1 : -1) * rand(60, 120), ph: rand(0, TAU) }); }
    },
    before: (ctx, w, h, t) => {
      const fog = ctx.createLinearGradient(0, h * 0.6, 0, h);
      fog.addColorStop(0, 'rgba(160,140,200,0)'); fog.addColorStop(1, `rgba(160,140,200,${0.18 + Math.sin(t * 0.6) * 0.04})`);
      ctx.fillStyle = fog; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    },
    after: (ctx, w, h, t, c, s, dt) => {
      for (const p of s.pumpkins) {
        const r = p.r, x = p.x, y = h - r * 0.95;
        const f = 0.75 + Math.sin(t * 9 + p.seed) * 0.12 + Math.sin(t * 17 + p.seed) * 0.08;
        glow(ctx, x, y, r * 3, C('#ff9a1f', 1), 0.3 * f);
        for (const [dx, sx] of [[-0.45, 0.6], [0.45, 0.6], [0, 0.7]]) {
          ctx.fillStyle = dx === 0 ? C('#ff7518') : DARK('#e8650f');
          ctx.beginPath(); ctx.ellipse(x + dx * r, y, r * sx, r * 0.85, 0, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#3d6b1f'; ctx.fillRect(x - 1.5, y - r * 1.05, 3, r * 0.35);
        ctx.fillStyle = `rgba(255,${Math.round(190 + 50 * f)},60,${f})`;
        const ey = y - r * 0.2;
        ctx.beginPath(); ctx.moveTo(x - r * 0.5, ey + r * 0.12); ctx.lineTo(x - r * 0.3, ey - r * 0.2); ctx.lineTo(x - r * 0.1, ey + r * 0.12); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + r * 0.1, ey + r * 0.12); ctx.lineTo(x + r * 0.3, ey - r * 0.2); ctx.lineTo(x + r * 0.5, ey + r * 0.12); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - r * 0.55, y + r * 0.2);
        const teeth = p.face + 3;
        for (let i = 0; i <= teeth; i++) ctx.lineTo(x - r * 0.55 + (i / teeth) * r * 1.1, y + r * (i % 2 ? 0.28 : 0.42));
        ctx.lineTo(x + r * 0.55, y + r * 0.2); ctx.quadraticCurveTo(x, y + r * 0.75, x - r * 0.55, y + r * 0.2); ctx.fill();
      }
      ctx.fillStyle = '#120a14';
      s.bats = s.bats.filter(b => {
        b.x += b.vx * dt; b.y += Math.sin(t * 4 + b.ph) * 20 * dt;
        const flap = Math.sin(t * 18 + b.ph) * 5, dir = Math.sign(b.vx);
        ctx.beginPath(); ctx.moveTo(b.x, b.y);
        ctx.quadraticCurveTo(b.x - 6 * dir, b.y - 4 - flap, b.x - 11 * dir, b.y - flap);
        ctx.quadraticCurveTo(b.x - 6 * dir, b.y + 1, b.x, b.y + 2);
        ctx.quadraticCurveTo(b.x + 6 * dir, b.y + 1, b.x + 11 * dir, b.y - flap);
        ctx.quadraticCurveTo(b.x + 6 * dir, b.y - 4 - flap, b.x, b.y);
        ctx.fill();
        return b.x > -30 && b.x < w + 30;
      });
    }
  },

  marigolds: {
    count: (w) => w / 18,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : -6, vy: rand(18, 40), vx: rand(-8, 14), rot: rand(0, TAU), vr: rand(-4, 4), size: rand(2, 4), color: pick(P(['#ff8c00', '#ffa500', '#ffd000', '#ff7b00'])) }),
    step: (p, dt, w, h) => { p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt; return p.y < h + 6; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, TAU); ctx.fill(); ctx.restore();
    },
    before: (ctx, w, h, t) => {
      const colors = P(['#ff4d8d', '#ff8c00', '#ffd000', '#34d399', '#4dabf7', '#c026d3']);
      const fw = Math.max(18, Math.min(28, w / 30)), fh = Math.min(h * 0.32, fw * 1.15), gap = fw * 1.3;
      drawString(ctx, w, w + 1, 0, 'rgba(255,255,255,0.5)', 2);
      for (let i = 0, x = gap / 2; x < w; x += gap, i++) {
        const sw = Math.sin(t * 1.5 + i * 0.7) * 0.06;
        ctx.save(); ctx.translate(x, 2); ctx.rotate(sw);
        ctx.fillStyle = colors[i % colors.length]; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(-fw / 2, 0); ctx.lineTo(fw / 2, 0); ctx.lineTo(fw / 2, fh);
        for (let k = 1; k < 6; k++) ctx.lineTo(fw / 2 - k * fw / 6, fh - (k % 2 ? 4 : 0));
        ctx.lineTo(-fw / 2, fh); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1;
        for (const [dx, dy] of [[0, 0.35], [-0.25, 0.6], [0.25, 0.6], [0, 0.8], [-0.28, 0.2], [0.28, 0.2]]) {
          const cx = dx * fw, cy = dy * fh, r = fw * 0.08;
          ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  },

  diyas: {
    setup: (w) => ({ sparks: [], n: Math.max(5, Math.round(w / 70)), next: 0.5 }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) { s.next = t + rand(0.08, 0.25) / mult; s.sparks.push({ x: rand(0, w), y: h * rand(0.7, 0.95), vx: rand(-8, 8), vy: -rand(20, 45), life: 1, color: pick(P(['#ffd166', '#ffb347', '#fff3b0'])) }); }
    },
    after: (ctx, w, h, t, c, s, dt) => {
      drawSparks(ctx, s, dt, -5, 0.6);
      for (let i = 0; i < s.n; i++) {
        const x = (i + 0.5) * w / s.n, y = h - 7, r = Math.min(11, h * 0.09);
        ctx.fillStyle = tint ? C('', 0) : '#b5542b';
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + r * 0.6, y); ctx.quadraticCurveTo(x + r * 1.25, y - r * 0.15, x + r * 1.2, y - r * 0.35); ctx.lineTo(x + r * 0.9, y); ctx.fill();
        ctx.strokeStyle = C('#ffd166', 1); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r * 0.9, y); ctx.stroke();
        ctx.fillStyle = C('#ffd166', 1);
        for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(x + k * r * 0.35, y + r * 0.28, 0.9, 0, TAU); ctx.fill(); }
        flame(ctx, x + r * 1.1, y - r * 0.35, r * 0.35, t, i * 3.1);
      }
    }
  },

  harvest: {
    count: (w) => w / 34,
    make: (w, h, first) => Math.random() < 0.15
      ? { kind: 'acorn', x: rand(0, w), y: first ? rand(0, h) : -8, vy: rand(45, 80), rot: rand(0, TAU), vr: rand(-4, 4), size: rand(3, 4.5) }
      : { kind: 'leaf', x: rand(0, w), y: first ? rand(0, h) : -12, vy: rand(20, 42), rot: rand(0, TAU), vr: rand(-2.5, 2.5), size: rand(5, 9), ph: rand(0, TAU), color: pick(P(LEAVES)) },
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.rot += p.vr * dt; if (p.kind === 'leaf') p.x += Math.sin(t * 1.2 + p.ph) * 40 * dt; return p.y < h + 12; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'acorn') {
        ctx.fillStyle = '#a0522d'; ctx.beginPath(); ctx.ellipse(0, p.size * 0.35, p.size * 0.75, p.size, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5c3317'; ctx.beginPath(); ctx.ellipse(0, -p.size * 0.35, p.size * 0.9, p.size * 0.5, 0, Math.PI, TAU); ctx.fill();
        ctx.fillRect(-0.6, -p.size * 1.1, 1.2, p.size * 0.4);
      } else {
        ctx.scale(Math.abs(Math.sin(p.rot)) * 0.7 + 0.3, 1); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(0, -p.size);
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 1) * TAU / 10 * 2; ctx.lineTo(Math.cos(a - 0.3) * p.size * 0.5, Math.sin(a - 0.3) * p.size * 0.5); ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(60,20,0,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, p.size + 3); ctx.stroke();
      }
      ctx.restore();
    }
  },

  menorah: {
    count: (w) => w / 45,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : -8, vy: rand(14, 28), r: rand(2.5, 4.5), rot: rand(0, TAU), vr: rand(-1, 1), color: pick(P(['#4da3ff', '#c0c7d1', '#ffffff', '#9ecbff'])) }),
    step: (p, dt, w, h) => { p.y += p.vy * dt; p.rot += p.vr * dt; return p.y < h + 8; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = p.color; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.8;
      for (const off of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) { const a = off - Math.PI / 2 + i * TAU / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * p.r, Math.sin(a) * p.r); }
        ctx.closePath(); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    },
    after: (ctx, w, h, t) => {
      const lit = Math.min(8, dayOf('hanukkah') || 8);
      const size = Math.min(h * 0.55, 70), spots = w < 520 ? [w * 0.1] : [w * 0.09, w * 0.91];
      for (const cx of spots) drawMenorah(ctx, cx, h - 4, size, lit, t);
    }
  },

  lights: {
    ground: { kind: 'snow', land: true, per: 4 },   // the falling snow piles up (fewer, slower flakes)
    count: (w) => w / 22,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : -4, vy: rand(12, 30), r: rand(0.8, 2.2), ph: rand(0, TAU) }),
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 8 * dt; return p.y < h + 4; },
    draw: (ctx, p) => { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); },
    after: (ctx, w, h, t, c) => {
      const spacing = 120, sag = Math.min(14, h * 0.12);
      drawString(ctx, w, spacing, sag, tint ? rgba(DARK(''), 0.9) : 'rgba(40,70,40,0.9)');
      const colors = tint ? themePalette().base : ['#ff3b30', '#34c759', '#ffd60a', '#0a84ff', c?.accent || '#ff9f0a'];
      const step = Math.floor(t * 2.5);
      stringPoints(w, spacing, sag, 24).forEach((pt, i) => {
        const on = (i + step) % 4 !== 0 || Math.sin(t * 7 + i) > 0.7;
        const col = colors[i % colors.length];
        const y = pt.y + 2;
        if (on) glow(ctx, pt.x, y + 5, 12, col, 0.55);
        ctx.fillStyle = '#2b2b2b'; ctx.fillRect(pt.x - 1.5, y - 1, 3, 3);
        ctx.fillStyle = on ? col : rgba(col, 0.3);
        ctx.beginPath(); ctx.ellipse(pt.x, y + 5, 2.6, 4, 0, 0, TAU); ctx.fill();
      });
    }
  },

  kinara: {
    count: (w) => w / 40,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : -6, vy: rand(25, 50), rot: rand(0, TAU), vr: rand(-5, 5), w: rand(3, 5), h: rand(2, 3), color: pick(P(['#e53935', '#2e7d32', '#ffc107', '#111111'])) }),
    step: (p, dt, w, h) => { p.y += p.vy * dt; p.rot += p.vr * dt; return p.y < h + 6; },
    draw: (ctx, p) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.3)); ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); },
    after: (ctx, w, h, t) => {
      const lit = Math.min(7, dayOf('kwanzaa') || 7);
      const size = Math.min(h * 0.5, 64), spots = w < 520 ? [w * 0.1] : [w * 0.09, w * 0.91];
      for (const cx of spots) drawKinara(ctx, cx, h - 4, size, lit, t);
    }
  }
};

// A nine-branch menorah: night n lights the n right-most candles, plus the raised helper candle in the middle
function drawMenorah(ctx, cx, base, size, lit, t) {
  const gap = size / 9, armY = base - size * 0.45, metal = C('#d4af37', 1);
  ctx.strokeStyle = metal; ctx.fillStyle = metal; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, base - 3); ctx.lineTo(cx, armY - size * 0.12); ctx.stroke();
  ctx.fillRect(cx - size * 0.18, base - 3, size * 0.36, 3);
  for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(cx, armY, k * gap, 0, Math.PI); ctx.stroke(); }
  const cups = [];
  for (let k = 4; k >= 1; k--) cups.push({ x: cx - k * gap, y: armY });
  for (let k = 1; k <= 4; k++) cups.push({ x: cx + k * gap, y: armY });
  const candle = (x, y, on, seed) => {
    const ch = size * 0.16;
    ctx.fillStyle = metal; ctx.fillRect(x - 3, y - 2, 6, 2);
    ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x - 1.5, y - 2 - ch, 3, ch);
    if (on) flame(ctx, x, y - 2 - ch, 2.2, t, seed);
  };
  cups.forEach((cup, i) => candle(cup.x, cup.y, i >= 8 - lit, i * 1.7));
  candle(cx, armY - size * 0.12, true, 99);
}
// A kinara: three red, one black, three green candles; day n lights n of them, center first
const KINARA_ORDER = [3, 0, 6, 1, 5, 2, 4];
function drawKinara(ctx, cx, base, size, lit, t) {
  const gap = size / 7, holderY = base - size * 0.3, wood = '#7a4a24';
  ctx.fillStyle = wood;
  ctx.fillRect(cx - size * 0.55, holderY, size * 1.1, 4);
  ctx.fillRect(cx - 2, holderY, 4, base - holderY);
  ctx.fillRect(cx - size * 0.2, base - 3, size * 0.4, 3);
  const colors = ['#e53935', '#e53935', '#e53935', '#151515', '#2e7d32', '#2e7d32', '#2e7d32'];
  const on = new Set(KINARA_ORDER.slice(0, lit));
  for (let i = 0; i < 7; i++) {
    const x = cx + (i - 3) * gap, ch = size * (i === 3 ? 0.3 : 0.24);
    ctx.fillStyle = wood; ctx.fillRect(x - 3, holderY - 2, 6, 2);
    ctx.fillStyle = colors[i]; ctx.fillRect(x - 1.8, holderY - 2 - ch, 3.6, ch);
    if (i === 3) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.6; ctx.strokeRect(x - 1.8, holderY - 2 - ch, 3.6, ch); }
    if (on.has(i)) flame(ctx, x, holderY - 2 - ch, 2.3, t, i * 2.3);
  }
}
