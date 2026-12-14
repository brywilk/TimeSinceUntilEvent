// Fun & Travel header effects, drawn by the same engine as HeaderEffects.jsx (see the notes at its top).
// Everything is drawn on the canvas in the theme's colors (c = {primary, accent, secondary, text, danger}).
//   circus: a striped big-top valance along the top, juggling balls tossed in arcs, and the odd balloon
//   beach:  a warm sun, rolling waves along the bottom, bouncing beach balls and a few gulls
//   pirates: a pirate ship sailing the waves under a jolly roger, with gold doubloons glinting down
//   rockets: a twinkling starfield and rockets lifting off from the pad on a trail of smoke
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
const palette = (s) => (s?.c ? [s.c.primary, s.c.accent, s.c.secondary, s.c.danger, '#ffffff'] : ['#ffffff']);

export const FUN_EFFECT_LIST = [
  { id: 'circus', label: 'Big Top', hint: 'A striped circus valance, juggling balls in the air and the odd balloon' },
  { id: 'beach', label: 'Beach Day', hint: 'Sunshine, rolling waves, bouncing beach balls and gulls' },
  { id: 'pirates', label: 'Pirate Ship', hint: 'A pirate ship sails the waves under the jolly roger, with gold doubloons falling' },
  { id: 'rockets', label: 'Rocket Launch', hint: 'Rockets lift off from the pad into a starry sky on a trail of smoke' }
];

// The sea surface at x (shared by the waves and anything floating on them)
const seaY = (x, base, amp, len, t, speed) => base + Math.sin(x / len + t * speed) * amp + Math.sin(x / (len * 0.43) - t * speed * 1.3) * amp * 0.4;
function drawSea(ctx, w, h, t, c, tall) {
  const layer = (base, amp, len, speed, color) => {
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, seaY(x, base, amp, len, t, speed));
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= w + 8; x += 8) { const y = seaY(x, base, amp, len, t, speed); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  };
  layer(h - tall, tall * 0.18, 70, 1.1, rgba(c.secondary, 0.45));
  layer(h - tall * 0.55, tall * 0.14, 46, 1.6, rgba(c.primary, 0.42));
}
function drawShip(ctx, x, y, size, dir, tilt, c, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(dir, 1);
  const L = size, H = size * 0.28;
  // hull
  ctx.fillStyle = '#5a3418';
  ctx.beginPath(); ctx.moveTo(-L * 0.5, -H); ctx.lineTo(L * 0.55, -H * 1.15); ctx.lineTo(L * 0.36, 0); ctx.lineTo(-L * 0.4, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(c.accent, 0.9); ctx.fillRect(-L * 0.44, -H * 0.72, L * 0.86, 1.6);           // trim
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.3 + i * L * 0.17, -H * 0.5, 2.2, 2.2);              // cannon ports
  // masts and sails
  ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 1.6;
  const masts = [[-L * 0.12, L * 0.78], [L * 0.2, L * 0.62]];
  for (const [mx, mh] of masts) {
    ctx.beginPath(); ctx.moveTo(mx, -H); ctx.lineTo(mx, -H - mh); ctx.stroke();
    const billow = Math.sin(t * 1.6 + mx) * L * 0.02;
    for (const [top, bot, wd] of [[0.18, 0.5, 0.26], [0.55, 0.92, 0.32]]) {
      const y1 = -H - mh * (1 - top), y2 = -H - mh * (1 - bot);
      ctx.fillStyle = 'rgba(240,230,210,0.92)';
      ctx.beginPath(); ctx.moveTo(mx - L * wd / 2, y1); ctx.lineTo(mx + L * wd / 2, y1);
      ctx.quadraticCurveTo(mx + L * wd / 2 + L * 0.06 + billow, (y1 + y2) / 2, mx + L * wd / 2, y2);
      ctx.lineTo(mx - L * wd / 2, y2); ctx.quadraticCurveTo(mx - L * wd / 2 + L * 0.06 + billow, (y1 + y2) / 2, mx - L * wd / 2, y1); ctx.fill();
    }
  }
  // jolly roger on the main mast
  const [fx, fh] = masts[0], fy = -H - fh, wave = Math.sin(t * 5) * 1.5;
  ctx.fillStyle = '#111111';
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - L * 0.2, fy + wave); ctx.lineTo(fx - L * 0.2, fy + L * 0.13 + wave); ctx.lineTo(fx, fy + L * 0.13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath(); ctx.arc(fx - L * 0.1, fy + L * 0.055 + wave / 2, L * 0.028, 0, TAU); ctx.fill();
  ctx.fillRect(fx - L * 0.14, fy + L * 0.095 + wave / 2, L * 0.08, 1.2);
  ctx.restore();
}

export const FUN_ENGINE = {
  circus: {
    count: (w) => Math.max(8, w / 70),
    make: (w, h, first, s) => {
      if (Math.random() < 0.12) {   // a balloon drifting up on its string
        return { kind: 'balloon', x: rand(0, w), y: first ? rand(h * 0.3, h) : h + 20, vy: rand(12, 22), r: rand(6, 9), ph: rand(0, TAU), color: pick(palette(s)) };
      }
      // A juggling ball tossed up from the bottom in an arc
      const x = rand(w * 0.05, w * 0.95), dir = Math.random() < 0.5 ? -1 : 1;
      const p = { kind: 'ball', x, y: h + 6, vx: dir * rand(20, 60), vy: -rand(h * 1.5, h * 2.3), g: h * 2.6, r: rand(3, 5), color: pick(palette(s)) };
      if (first) { const k = rand(0, 0.9); p.x += p.vx * k; p.y += p.vy * k + 0.5 * p.g * k * k; p.vy += p.g * k; }
      return p;
    },
    step: (p, dt, w, h, s, t) => {
      if (p.kind === 'balloon') { p.y -= p.vy * dt; p.x += Math.sin(t * 1.2 + p.ph) * 8 * dt; return p.y > -30; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.y < h + 10;
    },
    draw: (ctx, p, c, s, t) => {
      if (p.kind === 'balloon') {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y + p.r * 1.2);
        ctx.quadraticCurveTo(p.x + Math.sin(t * 2 + p.ph) * 4, p.y + p.r * 2.4, p.x, p.y + p.r * 3.6); ctx.stroke();
        ctx.fillStyle = p.color; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.85, p.r * 1.1, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p.x - 2, p.y + p.r * 1.25); ctx.lineTo(p.x + 2, p.y + p.r * 1.25); ctx.lineTo(p.x, p.y + p.r * 1.05); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.3, p.y - p.r * 0.4, p.r * 0.18, p.r * 0.3, -0.4, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        return;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.3, 0, TAU); ctx.fill();
    },
    before: (ctx, w, h, t, c) => {
      // The big-top valance: alternating stripes with scalloped edges, swaying a little
      const n = Math.max(10, Math.round(w / 46)), sw = w / n, depth = Math.min(16, h * 0.14);
      for (let i = 0; i < n; i++) {
        const x = i * sw, sway = Math.sin(t * 1.4 + i * 0.5) * 1.2;
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.88)' : rgba(c.primary, 0.92);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sw, 0); ctx.lineTo(x + sw, depth * 0.45);
        ctx.quadraticCurveTo(x + sw / 2, depth + sway + 4, x, depth * 0.45); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = rgba(c.accent, 0.9); ctx.fillRect(0, 0, w, 2.5);
      // Little gold tassels between scallops
      ctx.fillStyle = rgba(c.accent, 0.9);
      for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.arc(i * sw, depth * 0.5, 1.6, 0, TAU); ctx.fill(); }
    }
  },

  beach: {
    setup: () => ({ gulls: [], nextGull: 0.5 }),
    count: (w) => Math.max(2, w / 260),
    make: (w, h, first, s) => {
      const r = rand(6, 10), dir = Math.random() < 0.5 ? -1 : 1;
      return { x: first ? rand(0, w) : dir > 0 ? -r : w + r, y: h - rand(h * 0.3, h * 0.6), vx: dir * rand(30, 70), vy: 0, r, rot: rand(0, TAU),
        colors: [pick(palette(s)), '#ffffff', pick(palette(s))] };
    },
    step: (p, dt, w, h) => {
      const floor = h - Math.min(h * 0.12, 26) - p.r;
      p.vy += h * 3 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.rot += (p.vx / p.r) * dt;
      if (p.y > floor) { p.y = floor; p.vy = -Math.max(h * 0.9, Math.abs(p.vy) * 0.82); }
      return p.x > -20 && p.x < w + 20;
    },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = p.colors[i % 3];
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, p.r, i * TAU / 6, (i + 1) * TAU / 6); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.2, 0, TAU); ctx.fill();
      ctx.restore();
    },
    before: (ctx, w, h, t, c, s, dt) => {
      // The sun, top right, with slowly turning rays
      const sx = w < 520 ? w * 0.9 : w * 0.07, sy = Math.min(h * 0.32, 52), sr = Math.min(16, h * 0.14);
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.2);
      glow.addColorStop(0, rgba(c.accent, 0.55)); glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.fillRect(sx - sr * 3.2, sy - sr * 3.2, sr * 6.4, sr * 6.4);
      ctx.strokeStyle = rgba(c.accent, 0.6); ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12 + t * 0.15;
        ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * sr * 1.3, sy + Math.sin(a) * sr * 1.3); ctx.lineTo(sx + Math.cos(a) * sr * 1.8, sy + Math.sin(a) * sr * 1.8); ctx.stroke();
      }
      ctx.fillStyle = rgba(c.accent, 0.95); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      // Gulls gliding across
      if (t > s.nextGull) { s.nextGull = t + rand(3, 7); s.gulls.push({ x: -12, y: rand(h * 0.15, h * 0.45), v: rand(25, 45), ph: rand(0, TAU), size: rand(4, 7) }); }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.3;
      s.gulls = s.gulls.filter(g => {
        g.x += g.v * dt; const flap = Math.sin(t * 6 + g.ph) * g.size * 0.35;
        ctx.beginPath(); ctx.moveTo(g.x - g.size, g.y - flap); ctx.quadraticCurveTo(g.x - g.size * 0.4, g.y - g.size * 0.6, g.x, g.y);
        ctx.quadraticCurveTo(g.x + g.size * 0.4, g.y - g.size * 0.6, g.x + g.size, g.y - flap); ctx.stroke();
        return g.x < w + 12;
      });
    },
    after: (ctx, w, h, t, c) => {
      // Two layers of rolling waves with a foam line, in front of the balls' bounce
      const layer = (base, amp, len, speed, color, foam) => {
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, base + Math.sin(x / len + t * speed) * amp + Math.sin(x / (len * 0.43) - t * speed * 1.3) * amp * 0.4);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
        if (foam) {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
          for (let x = 0; x <= w + 8; x += 8) { const y = base + Math.sin(x / len + t * speed) * amp + Math.sin(x / (len * 0.43) - t * speed * 1.3) * amp * 0.4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
      };
      const tall = Math.min(h * 0.16, 34);
      layer(h - tall, tall * 0.18, 70, 1.1, rgba(c.secondary, 0.4), true);
      layer(h - tall * 0.55, tall * 0.14, 46, 1.6, rgba(c.primary, 0.5), true);
    }
  },

  pirates: {
    setup: (w) => ({ ships: Array.from({ length: w < 600 ? 1 : 2 }, (_, i) => ({ x: (i + 0.3) * w / 2, dir: i % 2 ? -1 : 1, v: rand(14, 24), size: rand(58, 70) * (i ? 0.8 : 1) })) }),
    count: (w) => Math.max(4, w / 120),
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h * 0.7) : -8, vy: rand(25, 45), r: rand(2.5, 4), spin: rand(0, TAU), vs: rand(3, 7) }),
    step: (p, dt, w, h) => { p.y += p.vy * dt; p.spin += p.vs * dt; return p.y < h * 0.85; },
    draw: (ctx, p, c) => {
      const sx = Math.abs(Math.cos(p.spin)) * 0.8 + 0.2;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sx, 1);
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.65, 0, TAU); ctx.stroke();
      ctx.restore();
      if (Math.sin(p.spin * 2) > 0.95) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(p.x - 0.5, p.y - p.r - 2, 1, 3); ctx.fillRect(p.x - 2, p.y - p.r - 1, 4, 1); }
    },
    after: (ctx, w, h, t, c, s, dt) => {
      const tall = Math.min(h * 0.18, 36), base = h - tall * 0.8;
      for (const sh of s.ships) {
        sh.x += sh.dir * sh.v * dt;
        if (sh.x > w + sh.size) sh.x = -sh.size; if (sh.x < -sh.size) sh.x = w + sh.size;
        const size = Math.min(sh.size, h * 0.42);
        const y = seaY(sh.x, base, tall * 0.18, 70, t, 1.1) + 2;
        const tilt = (seaY(sh.x + 6, base, tall * 0.18, 70, t, 1.1) - seaY(sh.x - 6, base, tall * 0.18, 70, t, 1.1)) / 12;
        drawShip(ctx, sh.x, y, size, sh.dir, tilt * 0.8, c, t);
      }
      drawSea(ctx, w, h, t, c, tall);
    }
  },

  rockets: {
    setup: (w, h) => ({
      stars: Array.from({ length: Math.round(w / 9) }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(0.4, 1.3), ph: rand(0, TAU) })),
      rockets: [], smoke: [], next: 0.3
    }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(0.8, 1.9) / mult;
        const size = rand(20, 30);
        s.rockets.push({ x: rand(w * 0.06, w * 0.94), y: h - 4, vy: -rand(4, 8), a: rand(h * 0.3, h * 0.5), size, drift: rand(-6, 6), hold: rand(0.3, 0.6) });
      }
    },
    before: (ctx, w, h, t, c, s) => {
      for (const st of s.stars) {
        ctx.globalAlpha = 0.35 + Math.max(0, Math.sin(t * 2 + st.ph)) * 0.6;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(st.x, st.y, st.r, st.r);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = rgba(c.secondary, 0.35); ctx.fillRect(0, h - 4, w, 4);   // the pad
    },
    after: (ctx, w, h, t, c, s, dt) => {
      // smoke first, so the rockets sit on top of it
      s.smoke = s.smoke.filter(p => {
        p.life -= dt * 0.7; p.r += dt * 9; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.fillStyle = `rgba(220,225,235,${Math.max(0, p.life) * 0.35})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
        return p.life > 0;
      });
      s.rockets = s.rockets.filter(r => {
        if (r.hold > 0) { r.hold -= dt; } else { r.vy -= r.a * dt; r.y += r.vy * dt; r.x += r.drift * dt; }
        const z = r.size, x = r.x, y = r.y;
        // exhaust
        const flick = 0.75 + Math.random() * 0.5;
        const g = ctx.createLinearGradient(x, y, x, y + z * 1.3 * flick);
        g.addColorStop(0, 'rgba(255,240,180,0.95)'); g.addColorStop(0.4, 'rgba(255,140,40,0.8)'); g.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - z * 0.16, y); ctx.lineTo(x + z * 0.16, y); ctx.lineTo(x, y + z * 1.3 * flick); ctx.closePath(); ctx.fill();
        if (Math.random() < 0.7) s.smoke.push({ x: x + rand(-2, 2), y: y + z * 0.3, r: rand(2, 4), vx: rand(-12, 12), vy: rand(4, 14), life: r.hold > 0 ? 0.8 : 0.6 });
        // body, fins, window and nose cone
        ctx.fillStyle = '#f1f4f8';
        ctx.beginPath(); ctx.moveTo(x, y - z); ctx.quadraticCurveTo(x + z * 0.22, y - z * 0.55, x + z * 0.18, y); ctx.lineTo(x - z * 0.18, y); ctx.quadraticCurveTo(x - z * 0.22, y - z * 0.55, x, y - z); ctx.fill();
        ctx.fillStyle = rgba(c.danger, 0.95);
        ctx.beginPath(); ctx.moveTo(x, y - z); ctx.quadraticCurveTo(x + z * 0.13, y - z * 0.8, x + z * 0.16, y - z * 0.68); ctx.lineTo(x - z * 0.16, y - z * 0.68); ctx.quadraticCurveTo(x - z * 0.13, y - z * 0.8, x, y - z); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - z * 0.18, y); ctx.lineTo(x - z * 0.36, y + z * 0.12); ctx.lineTo(x - z * 0.18, y - z * 0.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + z * 0.18, y); ctx.lineTo(x + z * 0.36, y + z * 0.12); ctx.lineTo(x + z * 0.18, y - z * 0.3); ctx.fill();
        ctx.fillStyle = rgba(c.primary, 0.95); ctx.beginPath(); ctx.arc(x, y - z * 0.45, z * 0.08, 0, TAU); ctx.fill();
        return y > -z * 2;
      });
    }
  }
};
