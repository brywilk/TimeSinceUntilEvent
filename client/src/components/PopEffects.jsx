// Anime, comic and sci-fi header effects, drawn by the same engine as HeaderEffects.jsx (see the notes at its top).
// Everything is drawn on the canvas in the theme's colors (c = {primary, accent, secondary, text, danger}).
//   speedlines: manga action lines streaking across, with the odd impact burst
//   aura:       a power aura of energy flames rising from below, crackling now and then
//   comic:      halftone dots in the corners and POW! BAM! ZAP! bursts popping up
//   lasers:     a starfield crossed by laser bolts, flashing where they hit
//   ufo:        flying saucers drifting over, blinking, and beaming things up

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
const palette = (s) => (s?.c ? [s.c.primary, s.c.accent, s.c.secondary, s.c.danger] : ['#ffffff']);
// Keep pop-ups out of the middle, where the title is
const sideX = (w) => (Math.random() < 0.5 ? rand(w * 0.03, w * 0.2) : rand(w * 0.8, w * 0.97));
const stars = (w, h) => Array.from({ length: Math.round(w / 10) }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(0.4, 1.3), ph: rand(0, TAU) }));
function drawStars(ctx, list, t) {
  ctx.fillStyle = '#ffffff';
  for (const st of list) { ctx.globalAlpha = 0.3 + Math.max(0, Math.sin(t * 2 + st.ph)) * 0.6; ctx.fillRect(st.x, st.y, st.r, st.r); }
  ctx.globalAlpha = 1;
}
// A spiky comic burst
function burst(ctx, x, y, r, spikes, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * TAU, rr = i % 2 ? r * 0.62 : r * (0.92 + ((i * 37) % 7) / 40);
    ctx.lineTo(x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
}

export const POP_EFFECT_LIST = [
  { id: 'speedlines', label: 'Speed Lines', group: 'Anime & Comics', hint: 'Manga action lines streak across, with the odd impact burst' },
  { id: 'aura', label: 'Power Aura', group: 'Anime & Comics', hint: 'Energy flames rise from below and crackle, in the theme colors' },
  { id: 'comic', label: 'Comic Pop', group: 'Anime & Comics', hint: 'Halftone dots and POW! BAM! ZAP! bursts popping up beside the title' },
  { id: 'lasers', label: 'Laser Battle', group: 'Sci-Fi', hint: 'Laser bolts zip across a starfield and flash where they hit' },
  { id: 'ufo', label: 'Flying Saucers', group: 'Sci-Fi', hint: 'Saucers drift over, blinking, and now and then beam something up' }
];

const WORDS = ['POW!', 'BAM!', 'ZAP!', 'WHAM!', 'BOOM!', 'KRAK!', 'THWIP!', 'ZOOM!', 'BIFF!', 'KAPOW!'];

export const POP_ENGINE = {
  speedlines: {
    setup: () => ({ bursts: [], next: 1 }),
    count: (w) => Math.max(10, w / 40),
    make: (w, h, first, s) => {
      const dir = Math.random() < 0.5 ? 1 : -1, len = rand(w * 0.08, w * 0.3);
      return { x: first ? rand(0, w) : (dir > 0 ? -len : w + len), y: rand(0, h), len, v: dir * rand(w * 0.9, w * 1.8), lw: rand(0.6, 2.2),
        color: Math.random() < 0.55 ? '#ffffff' : pick(palette(s)), a: rand(0.25, 0.7) };
    },
    step: (p, dt, w) => { p.x += p.v * dt; return p.v > 0 ? p.x - p.len < w : p.x + p.len > 0; },
    draw: (ctx, p) => {
      const tail = p.x - Math.sign(p.v) * p.len;
      const g = ctx.createLinearGradient(tail, 0, p.x, 0);
      g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, p.a));
      ctx.strokeStyle = g; ctx.lineWidth = p.lw;
      ctx.beginPath(); ctx.moveTo(tail, p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    },
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) { s.next = t + rand(2.5, 5) / mult; s.bursts.push({ x: sideX(w), y: rand(h * 0.25, h * 0.75), life: 1, color: pick(palette(s)) }); }
    },
    before: (ctx, w, h, t, c, s, dt) => {
      s.bursts = s.bursts.filter(b => {
        b.life -= dt * 1.6;
        const k = 1 - b.life, R = Math.max(w, h) * 0.5;
        ctx.strokeStyle = rgba(b.color, Math.max(0, b.life) * 0.55); ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU + (i % 3) * 0.05, r0 = 10 + k * 40;
          ctx.moveTo(b.x + Math.cos(a) * r0, b.y + Math.sin(a) * r0);
          ctx.lineTo(b.x + Math.cos(a) * (r0 + R * (0.3 + (i % 4) * 0.12)), b.y + Math.sin(a) * (r0 + R * (0.3 + (i % 4) * 0.12)));
        }
        ctx.stroke();
        ctx.fillStyle = rgba('#ffffff', Math.max(0, b.life - 0.5) * 1.4);
        ctx.beginPath(); ctx.arc(b.x, b.y, 6 + k * 14, 0, TAU); ctx.fill();
        return b.life > 0;
      });
    }
  },

  aura: {
    setup: () => ({ sparks: [], next: 0.8 }),
    count: (w, h) => Math.max(24, w / 11) * (h > 320 ? 0.6 : 1),
    make: (w, h, first, s) => ({ x: rand(0, w), y: first ? rand(h * 0.7, h + 10) : h + rand(2, 10), vy: rand(Math.min(h, 200) * 0.25, Math.min(h, 200) * 0.5), r: rand(8, 16),
      ph: rand(0, TAU), life: 1, fade: rand(1.0, 1.7), color: Math.random() < 0.7 ? s?.c?.primary || '#ffffff' : s?.c?.accent || '#ffffff' }),
    step: (p, dt, w, h, s, t) => {
      p.y -= p.vy * dt; p.x += Math.sin(t * 3 + p.ph) * 18 * dt; p.life -= p.fade * dt; p.r *= 1 - 0.35 * dt;
      return p.life > 0 && p.y > -p.r;
    },
    draw: (ctx, p, c, s, t) => {
      // a flame tongue: round at the bottom, flickering to a point at the top
      const r = p.r * (0.85 + Math.sin(t * 14 + p.ph) * 0.15), top = p.y - r * 3.4, lean = Math.sin(t * 4 + p.ph) * r * 0.6;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, p.y + r, 0, top);
      g.addColorStop(0, rgba('#ffffff', p.life * 0.55)); g.addColorStop(0.3, rgba(p.color, p.life * 0.55)); g.addColorStop(1, rgba(p.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(p.x + lean, top);
      ctx.quadraticCurveTo(p.x + r * 1.1, p.y - r * 1.2, p.x + r * 0.75, p.y);
      ctx.arc(p.x, p.y, r * 0.75, 0, Math.PI);
      ctx.quadraticCurveTo(p.x - r * 1.1, p.y - r * 1.2, p.x + lean, top);
      ctx.fill(); ctx.restore();
    },
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(0.4, 1.4) / mult;
        let x = rand(0, w), y = h, pts = [[x, y]];
        const up = rand(h * 0.4, h * 0.9);
        for (let i = 0; i < 6; i++) { x += rand(-14, 14); y -= up / 6; pts.push([x, y]); }
        s.sparks.push({ pts, life: 1, color: pick(palette(s)) });
      }
    },
    before: (ctx, w, h, t, c) => {
      const g = ctx.createLinearGradient(0, h, 0, h * 0.35);   // the glow along the bottom
      g.addColorStop(0, rgba(c.primary, 0.28 + Math.sin(t * 2.4) * 0.06)); g.addColorStop(1, rgba(c.primary, 0));
      ctx.fillStyle = g; ctx.fillRect(0, h * 0.35, w, h * 0.65);
    },
    after: (ctx, w, h, t, c, s, dt) => {
      s.sparks = s.sparks.filter(sp => {
        sp.life -= dt * 3.5;
        ctx.strokeStyle = rgba('#ffffff', Math.max(0, sp.life)); ctx.lineWidth = 1.3;
        ctx.shadowColor = sp.color; ctx.shadowBlur = 8;
        ctx.beginPath(); sp.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        ctx.shadowBlur = 0;
        return sp.life > 0;
      });
    }
  },

  comic: {
    setup: () => ({ pops: [], next: 0.4 }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next && s.pops.length < 3 + mult) {
        s.next = t + rand(0.9, 1.9) / mult;
        const cols = palette(s);
        s.pops.push({ x: sideX(w), y: rand(h * 0.28, h * 0.72), r: Math.min(h * 0.32, 46) * rand(0.75, 1.1), age: 0, life: rand(1.4, 2.2),
          rot: rand(-0.3, 0.3), word: pick(WORDS), fill: cols[Math.floor(rand(0, 2))], spikes: Math.round(rand(9, 14)) });
      }
    },
    before: (ctx, w, h, t, c) => {
      // halftone dots fading in from the corners
      const step = 9;
      ctx.fillStyle = rgba(c.primary, 0.22);
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const k = Math.max(0, 1 - Math.min(x, w - x) / (w * 0.22)) * (0.4 + (y / h) * 0.6);
          if (k <= 0.05) continue;
          ctx.beginPath(); ctx.arc(x + ((y / step) % 2) * step / 2, y, k * step * 0.42, 0, TAU); ctx.fill();
        }
      }
    },
    after: (ctx, w, h, t, c, s, dt) => {
      s.pops = s.pops.filter(p => {
        p.age += dt;
        const inK = Math.min(1, p.age / 0.18), out = Math.max(0, (p.age - p.life + 0.3) / 0.3);
        const scale = (inK < 1 ? inK * 1.15 : 1 + Math.sin(p.age * 9) * 0.02) * (1 - out * 0.3);
        ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(scale, scale);
        burst(ctx, 0, 0, p.r, p.spikes, p.fill, '#111111');
        ctx.font = `900 ${Math.round(p.r * 0.62)}px Impact, "Arial Black", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(2, p.r * 0.1); ctx.strokeStyle = '#111111'; ctx.strokeText(p.word, 0, 1);
        ctx.fillStyle = '#ffffff'; ctx.fillText(p.word, 0, 1);
        ctx.restore();
        return p.age < p.life;
      });
    }
  },

  lasers: {
    setup: (w, h) => ({ stars: stars(w, h), bolts: [], flashes: [], next: 0.2 }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(0.07, 0.25) / mult;
        const fromLeft = Math.random() < 0.5, y0 = rand(h * 0.1, h * 0.9), y1 = rand(h * 0.1, h * 0.9);
        const c = s.c || {}, color = fromLeft ? c.primary || '#4FA3FF' : c.danger || '#FF3B3B';
        const bolt = { x: fromLeft ? -20 : w + 20, y: y0, tx: fromLeft ? rand(w * 0.55, w * 1.1) : rand(-w * 0.1, w * 0.45), ty: y1, v: rand(w * 0.7, w * 1.2), color };
        s.bolts.push(bolt);
        if (Math.random() < 0.5) s.bolts.push({ ...bolt, y: y0 + 7, ty: y1 + 7, x: bolt.x + (fromLeft ? -30 : 30) });   // twin cannons
      }
    },
    before: (ctx, w, h, t, c, s) => drawStars(ctx, s.stars, t),
    after: (ctx, w, h, t, c, s, dt) => {
      s.bolts = s.bolts.filter(b => {
        const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1, stepLen = b.v * dt;
        if (d < stepLen) { s.flashes.push({ x: b.tx, y: b.ty, life: 1, color: b.color }); return false; }
        b.x += (dx / d) * stepLen; b.y += (dy / d) * stepLen;
        const len = 44, ux = dx / d, uy = dy / d;
        ctx.save(); ctx.lineCap = 'round';
        ctx.shadowColor = b.color; ctx.shadowBlur = 10;
        ctx.strokeStyle = rgba(b.color, 0.95); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(b.x - ux * len, b.y - uy * len); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
        return true;
      });
      s.flashes = s.flashes.filter(f => {
        f.life -= dt * 3;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 16);
        g.addColorStop(0, rgba('#ffffff', Math.max(0, f.life))); g.addColorStop(0.4, rgba(f.color, Math.max(0, f.life) * 0.7)); g.addColorStop(1, rgba(f.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 16, 0, TAU); ctx.fill();
        return f.life > 0;
      });
    }
  },

  ufo: {
    setup: (w, h) => ({
      stars: stars(w, h),
      ships: Array.from({ length: w < 600 ? 2 : 3 }, (_, i) => ({ x: rand(0, w), y: rand(h * 0.22, h * 0.5), v: rand(16, 34) * (i % 2 ? -1 : 1), ph: rand(0, TAU), size: rand(22, 32), beam: 0, nextBeam: rand(1, 5), cargo: null }))
    }),
    before: (ctx, w, h, t, c, s) => drawStars(ctx, s.stars, t),
    after: (ctx, w, h, t, c, s, dt) => {
      for (const u of s.ships) {
        u.x += u.v * dt;
        if (u.x > w + 40) u.x = -40; if (u.x < -40) u.x = w + 40;
        const y = u.y + Math.sin(t * 1.6 + u.ph) * 5, S = Math.min(u.size, h * 0.3);
        // tractor beam, now and then, pulling up a cow or a person
        u.nextBeam -= dt;
        if (u.nextBeam <= 0 && !u.beam) { u.beam = 3; u.cargo = { e: pick(['🐄', '🐑', '🧍', '🚗', '🐔']), y: h - 8 }; }
        if (u.beam > 0) {
          u.beam -= dt;
          const a = Math.min(1, u.beam, 3 - u.beam) * 0.45;
          const g = ctx.createLinearGradient(0, y, 0, h);
          g.addColorStop(0, rgba(c.accent, a)); g.addColorStop(1, rgba(c.accent, a * 0.3));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(u.x - S * 0.25, y + S * 0.15); ctx.lineTo(u.x + S * 0.25, y + S * 0.15); ctx.lineTo(u.x + S * 0.9, h); ctx.lineTo(u.x - S * 0.9, h); ctx.closePath(); ctx.fill();
          if (u.cargo) {
            u.cargo.y -= ((h - y) / 2.6) * dt;
            ctx.globalAlpha = Math.max(0, Math.min(1, (u.cargo.y - y) / 20));
            ctx.font = `${Math.round(S * 0.5)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000000';
            ctx.fillText(u.cargo.e, u.x + Math.sin(t * 4) * 2, u.cargo.y); ctx.globalAlpha = 1;
          }
          if (u.beam <= 0) { u.beam = 0; u.cargo = null; u.nextBeam = rand(4, 9); }
        }
        // dome, hull and lights
        ctx.fillStyle = rgba(c.accent, 0.55);
        ctx.beginPath(); ctx.ellipse(u.x, y - S * 0.12, S * 0.32, S * 0.28, 0, Math.PI, TAU); ctx.fill();
        const hull = ctx.createLinearGradient(0, y - S * 0.15, 0, y + S * 0.18);
        hull.addColorStop(0, '#d9dee8'); hull.addColorStop(1, '#6b7280');
        ctx.fillStyle = hull; ctx.beginPath(); ctx.ellipse(u.x, y, S * 0.75, S * 0.2, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < 5; i++) {
          const lx = u.x + (i - 2) * S * 0.28, on = Math.sin(t * 6 + i * 1.3 + u.ph) > 0;
          ctx.fillStyle = on ? (i % 2 ? c.primary : c.danger) : 'rgba(40,40,50,0.8)';
          ctx.beginPath(); ctx.arc(lx, y + S * 0.03, S * 0.06, 0, TAU); ctx.fill();
        }
      }
    }
  }
};
