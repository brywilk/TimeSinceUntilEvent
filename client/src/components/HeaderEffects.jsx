import { useEffect, useRef } from 'react';
import './HeaderEffects.css';

// Animated backdrops for the title bar. Lightning (the default) is drawn by ElectricBolts;
// everything else is drawn here on one canvas behind the title. Each effect is a small object:
//   count(w,h)        how many particles to keep alive
//   make(w,h,first)   a new particle (first = scattered across the bar on start)
//   step(p,dt,w,h,s)  move it; return false when it's done
//   draw(ctx,p,c,s)   paint it
//   setup / before / after / tick   for effects that need shared state or a backdrop
export const HEADER_EFFECTS = [
  { id: 'lightning', label: 'Lightning', group: 'Weather', hint: 'Bolts strike the title, with the odd power surge' },
  { id: 'storm', label: 'Thunderstorm', group: 'Weather', hint: 'Driving rain with lightning' },
  { id: 'rain', label: 'Rain', group: 'Weather', hint: 'Steady rain with splashes' },
  { id: 'snow', label: 'Snow', group: 'Weather', hint: 'Soft snow drifting in the wind' },
  { id: 'aurora', label: 'Aurora', group: 'Weather', hint: 'Northern lights rippling behind the title' },
  { id: 'blood', label: 'Blood Drip', group: 'Spooky', hint: 'Blood oozes down from the top and drips' },
  { id: 'slime', label: 'Toxic Slime', group: 'Spooky', hint: 'Glowing green ooze' },
  { id: 'haunted', label: 'Haunted Night', group: 'Spooky', hint: 'A full moon, fog and bats' },
  { id: 'arcade', label: '8-Bit Loot', group: 'Gaming', hint: 'Pixel coins, hearts and gems rain down while a little critter hops along' },
  { id: 'synthwave', label: 'Synthwave Grid', group: 'Gaming', hint: 'Retro sunset over a scrolling neon grid' },
  { id: 'warp', label: 'Warp Speed', group: 'Gaming', hint: 'Stars streak past at light speed' },
  { id: 'glitch', label: 'Glitch', group: 'Cyber', hint: 'The signal tears and the title splits into RGB' },
  { id: 'binary', label: 'Binary Rain', group: 'Cyber', hint: 'Columns of ones and zeros' },
  { id: 'radar', label: 'Radar Sweep', group: 'Cyber', hint: 'Radar scopes pick up blips' },
  { id: 'network', label: 'Packet Storm', group: 'Cyber', hint: 'Packets race across a network; some get blocked' },
  { id: 'firewall', label: 'Firewall', group: 'Cyber', hint: 'The bar is on fire: rising embers and heat' },
  { id: 'fireflies', label: 'Fireflies', group: 'Calm', hint: 'Glowing specks wander and pulse' },
  { id: 'bubbles', label: 'Bubbles', group: 'Calm', hint: 'Bubbles wobble up and pop' },
  { id: 'sakura', label: 'Cherry Blossoms', group: 'Calm', hint: 'Petals tumble on the breeze' },
  { id: 'leaves', label: 'Autumn Leaves', group: 'Calm', hint: 'Falling leaves in fall colors' },
  { id: 'confetti', label: 'Confetti', group: 'Party', hint: 'Celebrate a clean streak' },
  { id: 'fireworks', label: 'Fireworks', group: 'Party', hint: 'Rockets burst over the title' },
  { id: 'mood', label: 'Streak Mood', group: 'Smart', hint: 'Changes with the count: on fire at 0 days, stormy for the first few, calm after two weeks, fireworks after a month' },
  { id: 'none', label: 'None', group: 'Off', hint: 'Just the title' }
];
export const DEFAULT_HEADER_EFFECT = 'lightning';
export const EFFECT_LEVELS = [
  { id: 'low', label: 'Subtle', mult: 0.5 },
  { id: 'normal', label: 'Normal', mult: 1 },
  { id: 'high', label: 'Intense', mult: 1.8 }
];

// Streak Mood: the bar reacts to how the streak is going
export function moodEffect(days) {
  if (days == null) return 'fireflies';
  if (days <= 0) return 'firewall';
  if (days <= 2) return 'storm';
  if (days <= 6) return 'rain';
  if (days <= 13) return 'snow';
  if (days <= 29) return 'fireflies';
  return 'fireworks';
}

// Which drawn effect a setting resolves to, and whether the lightning bolts show with it
export function resolveEffect(effect, days) {
  const id = HEADER_EFFECTS.some(e => e.id === effect) ? effect : DEFAULT_HEADER_EFFECT;
  const actual = id === 'mood' ? moodEffect(days) : id;
  return { actual, bolts: actual === 'lightning' || actual === 'storm' };
}

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TAU = Math.PI * 2;

// ---- Pixel sprites for 8-Bit Loot (original designs) ----
const PALETTE = { '#': '#1b1b1b', '+': '#ffc928', 'o': '#d48a00', 'w': '#ffffff', 'r': '#ff2b4e', 'd': '#a3001b', 'y': '#ffe95c', 'c': '#3fe3ff', 'b': '#1279a8', 'g': '#7dff52', 'k': '#000000' };
const SPRITES = {
  coin: ['..####..', '.#++++#.', '#+w++oo#', '#+w+o+o#', '#+w+o+o#', '#++++oo#', '.#oooo#.', '..####..'],
  heart: ['.##.##.', '#rr#rw#', '#rrrrr#', '#rrrrd#', '.#rrd#.', '..#d#..', '...#...'],
  gem: ['.#####.', '#cwccb#', '#ccccb#', '.#ccb#.', '..#b#..', '...#...'],
  star: ['...#...', '..#y#..', '###y###', '#yyyyy#', '.#yyy#.', '#yy#yy#', '##...##']
};
const CRITTER = [
  ['..####..', '.#gggg#.', '#gwkgwk#', '#gggggg#', '#gg##gg#', '.#gggg#.', '.#.##.#.'],
  ['..####..', '.#gggg#.', '#gwkgwk#', '#gggggg#', '#gg##gg#', '.#gggg#.', '#..##..#']
];
const LOOT_TEXT = { coin: '+100', heart: '1UP', gem: '+500', star: 'BONUS' };
function drawSprite(ctx, rows, x, y, px, squashX = 1) {
  const w = rows[0].length;
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < w; col++) {
      const ch = rows[r][col];
      if (ch === '.' || ch === ' ') continue;
      ctx.fillStyle = PALETTE[ch];
      const cx = x + (col - w / 2) * px * squashX;
      ctx.fillRect(Math.round(cx), Math.round(y + r * px), Math.ceil(px * squashX), px);
    }
  }
}

// Drips shared by Blood and Slime
function dripEffect(colors) {
  return {
    setup: () => ({ splats: [], drops: [] }),
    count: (w) => Math.max(6, Math.round(w / 30)),
    make: (w, h, first) => ({
      x: rand(0, w), width: rand(4, 13), len: first ? rand(0, h * 0.5) : 0,
      max: rand(h * 0.25, h * 0.95), speed: rand(10, 38), stall: 0, wobble: rand(0, TAU)
    }),
    step: (p, dt, w, h, s) => {
      if (p.stall > 0) { p.stall -= dt; return true; }
      if (Math.random() < dt * 0.4) p.stall = rand(0.3, 1.6);
      p.len += p.speed * dt * (1 + p.len / h);
      if (p.len >= p.max) {
        s.drops.push({ x: p.x, y: p.len, vy: 20, r: p.width * 0.6 });
        p.retract = true;
      }
      if (p.retract) { p.len -= p.speed * 3 * dt; return p.len > 2; }
      return true;
    },
    before: (ctx, w, h, t) => {
      // A pool hanging along the top edge
      const g = ctx.createLinearGradient(0, 0, 0, 20);
      g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= w; x += 10) ctx.lineTo(x, 10 + Math.sin(x * 0.05 + t * 0.6) * 3 + Math.sin(x * 0.013) * 5);
      ctx.lineTo(w, 0);
      ctx.fill();
    },
    draw: (ctx, p) => {
      const g = ctx.createLinearGradient(0, 0, 0, p.len + p.width);
      g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(p.x - p.width / 2, 0);
      ctx.lineTo(p.x - p.width * 0.35, p.len);
      ctx.arc(p.x, p.len, p.width * 0.62, Math.PI, 0, true);
      ctx.lineTo(p.x + p.width / 2, 0);
      ctx.fill();
      ctx.fillStyle = colors[2];
      ctx.globalAlpha = 0.5;
      ctx.fillRect(p.x - p.width * 0.25, 2, 1, Math.max(0, p.len - 3));
      ctx.globalAlpha = 1;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      s.drops = s.drops.filter(d => {
        d.vy += 900 * dt; d.y += d.vy * dt;
        if (d.y >= h - 3) { s.splats.push({ x: d.x, y: h - 2, life: 1, r: d.r }); return false; }
        ctx.fillStyle = colors[1];
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 1.5, 0, 0, TAU);
        ctx.fill();
        return true;
      });
      s.splats = s.splats.filter(sp => {
        sp.life -= dt * 0.6;
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = colors[1];
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sp.r * (3 - sp.life * 1.5), sp.r * 0.6, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        return sp.life > 0;
      });
    }
  };
}

const LEAF_COLORS = ['#d9480f', '#f08c00', '#e8590c', '#c92a2a', '#fab005', '#a0522d'];
const CONFETTI_COLORS = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ffdb', '#b5179e', '#ffffff', '#f77f00'];

const ENGINE = {
  rain: {
    count: (w) => w / 5,
    make: (w, h, first) => ({ x: rand(-40, w), y: first ? rand(0, h) : rand(-h, 0), vy: rand(520, 820), len: rand(9, 18) }),
    step: (p, dt, w, h, s) => {
      p.y += p.vy * dt; p.x += p.vy * 0.12 * dt;
      if (p.y > h) { if (Math.random() < 0.35) s.splashes.push({ x: p.x, life: 1 }); return false; }
      return true;
    },
    setup: () => ({ splashes: [] }),
    draw: (ctx, p, c) => {
      ctx.strokeStyle = c.text; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len * 0.12, p.y - p.len); ctx.stroke();
      ctx.globalAlpha = 1;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      ctx.strokeStyle = c.text;
      s.splashes = s.splashes.filter(sp => {
        sp.life -= dt * 3;
        ctx.globalAlpha = Math.max(0, sp.life) * 0.5;
        ctx.beginPath(); ctx.ellipse(sp.x, h - 2, (1 - sp.life) * 7, (1 - sp.life) * 2, 0, Math.PI, TAU); ctx.stroke();
        return sp.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  snow: {
    count: (w) => w / 9,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : rand(-20, -4), r: rand(0.8, 3.2), vy: rand(14, 40), phase: rand(0, TAU) }),
    step: (p, dt, w, h, s, t) => {
      p.y += p.vy * dt * (0.6 + p.r / 3);
      p.x += (Math.sin(t * 0.8 + p.phase) * 14 + Math.sin(t * 0.13) * 22) * dt;
      if (p.x > w + 5) p.x = -5; if (p.x < -5) p.x = w + 5;
      return p.y < h + 5;
    },
    draw: (ctx, p) => {
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.35 + p.r / 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
  },
  aurora: {
    before: (ctx, w, h, t) => {
      ctx.globalCompositeOperation = 'lighter';
      const bands = [['#35ffb0', 0], ['#3aa8ff', 2.1], ['#c04dff', 4.2]];
      for (const [color, k] of bands) {
        const top = (x) => h * 0.32 + Math.sin(x * 0.0045 + t * 0.35 + k) * h * 0.16 + Math.sin(x * 0.012 - t * 0.55 + k) * h * 0.07;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'transparent'); g.addColorStop(0.35, color); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.22 + Math.sin(t * 0.7 + k) * 0.06;
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) ctx.lineTo(x, top(x));
        ctx.lineTo(w, h); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  },
  blood: dripEffect(['#4a0000', '#b0000f', '#ff5060']),
  slime: dripEffect(['#1d4d00', '#5fd615', '#d4ff8a']),
  haunted: {
    setup: (w, h) => ({ fog: Array.from({ length: 6 }, () => ({ x: rand(0, w), y: rand(h * 0.4, h), r: rand(h * 0.5, h), v: rand(6, 16) })) }),
    count: (w) => Math.max(3, w / 160),
    make: (w, h, first) => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      return { x: first ? rand(0, w) : dir > 0 ? -30 : w + 30, y: rand(h * 0.15, h * 0.8), dir, v: rand(50, 120), size: rand(7, 15), phase: rand(0, TAU) };
    },
    step: (p, dt, w, h, s, t) => {
      p.x += p.dir * p.v * dt; p.y += Math.sin(t * 2 + p.phase) * 20 * dt;
      return p.x > -40 && p.x < w + 40;
    },
    before: (ctx, w, h, t, c, s) => {
      const mr = Math.min(h * 0.26, 30), mx = w - mr - 18, my = mr + 12;
      const glow = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3);
      glow.addColorStop(0, 'rgba(255,250,220,0.35)'); glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(180,170,140,0.35)';
      for (const [dx, dy, r] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.22], [-0.05, 0.4, 0.12]]) {
        ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, TAU); ctx.fill();
      }
    },
    draw: (ctx, p, c, s, t) => {
      const flap = Math.sin(t * 14 + p.phase) * p.size * 0.8;
      ctx.fillStyle = '#0b0b10';
      ctx.shadowColor = c.danger; ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x - p.size, p.y - flap - p.size * 0.3, p.x - p.size * 1.8, p.y - flap * 0.6);
      ctx.quadraticCurveTo(p.x - p.size, p.y + p.size * 0.2, p.x, p.y + p.size * 0.35);
      ctx.quadraticCurveTo(p.x + p.size, p.y + p.size * 0.2, p.x + p.size * 1.8, p.y - flap * 0.6);
      ctx.quadraticCurveTo(p.x + p.size, p.y - flap - p.size * 0.3, p.x, p.y);
      ctx.fill();
      ctx.shadowBlur = 0;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      for (const f of s.fog) {
        f.x += f.v * dt; if (f.x - f.r > w) f.x = -f.r;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, 'rgba(200,200,220,0.13)'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
    }
  },
  arcade: {
    setup: (w) => ({ pops: [], critter: { x: rand(0, w), dir: 1, y: 0, vy: 0, frame: 0 } }),
    count: (w) => Math.max(4, w / 110),
    make: (w, h, first) => {
      const kind = pick(['coin', 'coin', 'coin', 'heart', 'gem', 'star']);
      return { kind, x: rand(20, w - 20), y: first ? rand(-h, h * 0.6) : rand(-60, -20), vy: rand(30, 70), spin: rand(0, TAU), bounced: false };
    },
    step: (p, dt, w, h, s) => {
      const px = h > 90 ? 4 : 3;
      const floor = h - SPRITES[p.kind].length * px - 2;
      p.vy += 260 * dt; p.y += p.vy * dt; p.spin += dt * 6;
      if (p.y >= floor) {
        if (!p.bounced) { p.bounced = true; p.y = floor; p.vy = -p.vy * 0.45; }
        else { s.pops.push({ x: p.x, y: floor, text: LOOT_TEXT[p.kind], life: 1 }); return false; }
      }
      return true;
    },
    draw: (ctx, p, c, s, t, w, h) => {
      const px = h > 90 ? 4 : 3;
      drawSprite(ctx, SPRITES[p.kind], p.x, p.y, px, p.kind === 'coin' ? Math.max(0.15, Math.abs(Math.cos(p.spin))) : 1);
    },
    after: (ctx, w, h, t, c, s, dt) => {
      const px = h > 90 ? 4 : 3;
      const cr = s.critter;
      cr.x += cr.dir * 40 * dt;
      if (cr.x > w - 20) cr.dir = -1; if (cr.x < 20) cr.dir = 1;
      if (cr.y === 0 && Math.random() < dt * 0.8) cr.vy = -170;
      cr.vy += 520 * dt; cr.y = Math.min(0, cr.y + cr.vy * dt); if (cr.y === 0) cr.vy = 0;
      cr.frame += dt * 6;
      drawSprite(ctx, CRITTER[Math.floor(cr.frame) % 2], cr.x, h - CRITTER[0].length * px - 1 + cr.y, px);
      ctx.font = `bold ${px * 4}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      s.pops = s.pops.filter(pp => {
        pp.life -= dt * 0.9; pp.y -= 30 * dt;
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.fillStyle = '#000'; ctx.fillText(pp.text, pp.x + 1, pp.y + 1);
        ctx.fillStyle = '#ffe95c'; ctx.fillText(pp.text, pp.x, pp.y);
        return pp.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  synthwave: {
    before: (ctx, w, h, t, c) => {
      const horizon = h * 0.62, cx = w / 2, sr = Math.min(h * 0.42, w * 0.2);
      // Striped sunset
      const sun = ctx.createLinearGradient(0, horizon - sr, 0, horizon);
      sun.addColorStop(0, '#ffd319'); sun.addColorStop(0.5, '#ff2975'); sun.addColorStop(1, '#8c1eff');
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, horizon, sr, Math.PI, TAU); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = 0.8; ctx.fillStyle = sun; ctx.fillRect(cx - sr, horizon - sr, sr * 2, sr);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 6; i++) {
        const y = horizon - sr * 0.5 + i * sr * 0.1 + ((t * 6) % (sr * 0.1));
        ctx.fillRect(cx - sr, y, sr * 2, 1.5 + i * 0.7);
      }
      ctx.restore();
      // Grid
      ctx.strokeStyle = c.primary; ctx.lineWidth = 1; ctx.shadowColor = c.primary; ctx.shadowBlur = 6;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
      for (let i = -14; i <= 14; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * 12, horizon); ctx.lineTo(cx + i * w * 0.16, h); ctx.stroke();
      }
      const depth = h - horizon, phase = (t * 0.6) % 1;
      for (let i = 0; i < 8; i++) {
        const z = (i + phase) / 8, y = horizon + depth * z * z;
        ctx.globalAlpha = 0.15 + z * 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
  },
  warp: {
    count: (w) => w / 6,
    make: (w, h, first) => {
      const a = rand(0, TAU), d = first ? rand(0, w * 0.5) : rand(0, 20);
      return { a, d, v: rand(0.6, 1.4), prev: d };
    },
    step: (p, dt, w) => { p.prev = p.d; p.v *= 1 + dt * 1.6; p.d += p.v * 220 * dt * (0.2 + p.d / (w * 0.25)); return p.d < w * 0.75; },
    draw: (ctx, p, c, s, t, w, h) => {
      const cx = w / 2, cy = h / 2;
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = Math.min(1, p.d / (w * 0.2));
      ctx.lineWidth = Math.min(2.2, 0.4 + p.d / (w * 0.25));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(p.a) * p.prev, cy + Math.sin(p.a) * p.prev * 0.5);
      ctx.lineTo(cx + Math.cos(p.a) * p.d, cy + Math.sin(p.a) * p.d * 0.5);
      ctx.stroke(); ctx.globalAlpha = 1;
    }
  },
  glitch: {
    setup: () => ({ next: rand(0.5, 2), until: 0, slices: [] }),
    tick: (s, dt, w, h, t, bar) => {
      if (t > s.next) {
        s.until = t + rand(0.12, 0.42); s.next = s.until + rand(1.2, 3.8);
        s.slices = Array.from({ length: Math.floor(rand(3, 9)) }, () => ({ y: rand(0, h), hh: rand(2, h * 0.18), dx: rand(-40, 40), color: pick(['#ff00e6', '#00f0ff', '#ffffff', '#f5ff00']) }));
      }
      bar?.classList.toggle('fx-glitching', t < s.until);
    },
    before: (ctx, w, h, t, c, s) => {
      ctx.globalAlpha = 0.06;
      for (let y = (t * 40) % 4; y < h; y += 4) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, y, w, 1); }
      if (t < s.until) {
        for (const sl of s.slices) {
          ctx.globalAlpha = rand(0.12, 0.35); ctx.fillStyle = sl.color;
          ctx.fillRect(sl.dx + rand(-6, 6), sl.y, w, sl.hh);
        }
      }
      ctx.globalAlpha = 1;
    }
  },
  binary: {
    setup: (w, h) => {
      const size = h > 90 ? 13 : 11;
      return { size, cols: Array.from({ length: Math.ceil(w / size) }, () => ({ y: rand(-h, h), v: rand(40, 120), chars: [] })) };
    },
    before: (ctx, w, h, t, c, s, dt) => {
      ctx.font = `${s.size}px "Courier New", monospace`; ctx.textAlign = 'center';
      s.cols.forEach((col, i) => {
        col.y += col.v * dt;
        if (col.y - s.size * 14 > h) { col.y = rand(-40, 0); col.v = rand(40, 120); }
        for (let k = 0; k < 14; k++) {
          const y = col.y - k * s.size;
          if (y < -s.size || y > h + s.size) continue;
          ctx.globalAlpha = k === 0 ? 0.95 : Math.max(0, 0.55 - k * 0.04);
          ctx.fillStyle = k === 0 ? '#ffffff' : c.accent;
          ctx.fillText(((i * 7 + k * 3 + Math.floor(t * 4)) % 3) ? '1' : '0', i * s.size + s.size / 2, y);
        }
      });
      ctx.globalAlpha = 1;
    }
  },
  radar: {
    setup: (w, h) => {
      const r = Math.min(h * 0.44, 70);
      const scopes = (w > 700 ? [w * 0.1, w * 0.9] : [w * 0.5]).map(x => ({ x, y: h / 2, r, blips: [] }));
      return { scopes };
    },
    before: (ctx, w, h, t, c, s, dt) => {
      const sweep = (t * TAU / 3.2) % TAU;
      for (const sc of s.scopes) {
        ctx.strokeStyle = c.accent; ctx.lineWidth = 1; ctx.globalAlpha = 0.35;
        for (const k of [0.33, 0.66, 1]) { ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r * k, 0, TAU); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(sc.x - sc.r, sc.y); ctx.lineTo(sc.x + sc.r, sc.y); ctx.moveTo(sc.x, sc.y - sc.r); ctx.lineTo(sc.x, sc.y + sc.r); ctx.stroke();
        // Fading wedge behind the sweep line
        for (let i = 0; i < 24; i++) {
          ctx.globalAlpha = 0.28 * (1 - i / 24);
          ctx.fillStyle = c.accent;
          ctx.beginPath(); ctx.moveTo(sc.x, sc.y); ctx.arc(sc.x, sc.y, sc.r, sweep - (i + 1) * 0.04, sweep - i * 0.04); ctx.fill();
        }
        if (Math.random() < dt * 1.4) sc.blips.push({ a: rand(0, TAU), d: rand(0.2, 0.95) * sc.r, life: 0 });
        sc.blips = sc.blips.filter(b => {
          const diff = (sweep - b.a + TAU) % TAU;
          if (diff < 0.15) b.life = 1;
          b.life -= dt * 0.45;
          if (b.life > 0) {
            ctx.globalAlpha = b.life; ctx.fillStyle = Math.random() < 0.02 ? c.danger : c.accent;
            ctx.beginPath(); ctx.arc(sc.x + Math.cos(b.a) * b.d, sc.y + Math.sin(b.a) * b.d, 2.4, 0, TAU); ctx.fill();
          }
          return b.life > -3;
        });
      }
      ctx.globalAlpha = 1;
    }
  },
  network: {
    setup: (w, h) => {
      const nodes = Array.from({ length: Math.max(8, Math.round(w / 70)) }, () => ({ x: rand(8, w - 8), y: rand(8, h - 8) }));
      const edges = [];
      nodes.forEach((n, i) => {
        nodes.map((m, j) => [j, Math.hypot(n.x - m.x, n.y - m.y)]).filter(([j]) => j !== i)
          .sort((a, b) => a[1] - b[1]).slice(0, 2).forEach(([j]) => edges.push([i, j]));
      });
      return { nodes, edges, blocked: [] };
    },
    count: (w) => w / 45,
    make: (w, h, first, s) => ({ e: pick(s.edges), t: first ? Math.random() : 0, v: rand(0.5, 1.4), bad: Math.random() < 0.1 }),
    step: (p, dt, w, h, s) => {
      p.t += p.v * dt;
      if (p.bad && p.t > 0.5) {
        const [a, b] = p.e.map(i => s.nodes[i]);
        s.blocked.push({ x: a.x + (b.x - a.x) * 0.5, y: a.y + (b.y - a.y) * 0.5, life: 1 });
        return false;
      }
      return p.t < 1;
    },
    before: (ctx, w, h, t, c, s) => {
      ctx.strokeStyle = c.primary; ctx.globalAlpha = 0.18; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [i, j] of s.edges) { ctx.moveTo(s.nodes[i].x, s.nodes[i].y); ctx.lineTo(s.nodes[j].x, s.nodes[j].y); }
      ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.fillStyle = c.primary;
      for (const n of s.nodes) ctx.fillRect(n.x - 2, n.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    },
    draw: (ctx, p, c, s) => {
      const [a, b] = p.e.map(i => s.nodes[i]);
      const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
      ctx.fillStyle = p.bad ? c.danger : c.accent; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.fillRect(x - 2, y - 2, 4, 4); ctx.shadowBlur = 0;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      ctx.strokeStyle = c.danger; ctx.lineWidth = 2;
      s.blocked = s.blocked.filter(bk => {
        bk.life -= dt * 1.2;
        ctx.globalAlpha = Math.max(0, bk.life);
        const r = 4 + (1 - bk.life) * 4;
        ctx.beginPath(); ctx.moveTo(bk.x - r, bk.y - r); ctx.lineTo(bk.x + r, bk.y + r); ctx.moveTo(bk.x + r, bk.y - r); ctx.lineTo(bk.x - r, bk.y + r); ctx.stroke();
        return bk.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  firewall: {
    count: (w) => w / 7,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : h + rand(0, 10), vy: rand(30, 90), life: 1, decay: rand(0.25, 0.6), r: rand(0.8, 2.4), phase: rand(0, TAU) }),
    step: (p, dt, w, h, s, t) => {
      p.y -= p.vy * dt; p.x += Math.sin(t * 3 + p.phase) * 18 * dt; p.life -= p.decay * dt;
      return p.life > 0 && p.y > -5;
    },
    before: (ctx, w, h, t) => {
      const heat = ctx.createLinearGradient(0, h, 0, h * 0.2);
      heat.addColorStop(0, `rgba(255,${80 + Math.sin(t * 5) * 20},0,0.32)`); heat.addColorStop(1, 'transparent');
      ctx.fillStyle = heat; ctx.fillRect(0, 0, w, h);
      // Licking flames along the bottom
      ctx.globalCompositeOperation = 'lighter';
      for (const [color, amp, k] of [['rgba(255,60,0,0.35)', 0.32, 0], ['rgba(255,170,0,0.3)', 0.2, 1.7]]) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) {
          const f = Math.abs(Math.sin(x * 0.045 + t * 4 + k)) * Math.abs(Math.sin(x * 0.017 - t * 2.3 + k));
          ctx.lineTo(x, h - f * h * amp - 2);
        }
        ctx.lineTo(w, h); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    draw: (ctx, p) => {
      ctx.fillStyle = p.life > 0.6 ? '#ffe066' : p.life > 0.3 ? '#ff8c1a' : '#ff3b1f';
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
  },
  fireflies: {
    count: (w) => Math.max(10, w / 28),
    make: (w, h) => ({ x: rand(0, w), y: rand(0, h), a: rand(0, TAU), v: rand(8, 24), phase: rand(0, TAU), rate: rand(1, 2.6) }),
    step: (p, dt, w, h) => {
      p.a += rand(-1.5, 1.5) * dt * 3; p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt;
      if (p.x < 0 || p.x > w) p.a = Math.PI - p.a; if (p.y < 0 || p.y > h) p.a = -p.a;
      return true;
    },
    draw: (ctx, p, c, s, t) => {
      const glow = Math.max(0, Math.sin(t * p.rate + p.phase));
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
      g.addColorStop(0, `rgba(230,255,120,${0.9 * glow})`); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g; ctx.fillRect(p.x - 9, p.y - 9, 18, 18);
    }
  },
  bubbles: {
    count: (w) => w / 30,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : h + 10, r: rand(2, 9), vy: rand(16, 45), phase: rand(0, TAU), popAt: rand(-10, h * 0.25) }),
    step: (p, dt, w, h, s, t) => {
      p.y -= p.vy * dt; p.x += Math.sin(t * 2 + p.phase) * 10 * dt;
      if (p.y < p.popAt) { s.pops.push({ x: p.x, y: p.y, r: p.r, life: 1 }); return false; }
      return true;
    },
    setup: () => ({ pops: [] }),
    draw: (ctx, p, c) => {
      ctx.strokeStyle = c.accent; ctx.globalAlpha = 0.55; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      ctx.strokeStyle = c.accent;
      s.pops = s.pops.filter(pp => {
        pp.life -= dt * 4; ctx.globalAlpha = Math.max(0, pp.life) * 0.6;
        for (let i = 0; i < 6; i++) {
          const a = i * TAU / 6, r1 = pp.r * (1.2 + (1 - pp.life)), r2 = r1 + 3;
          ctx.beginPath(); ctx.moveTo(pp.x + Math.cos(a) * r1, pp.y + Math.sin(a) * r1); ctx.lineTo(pp.x + Math.cos(a) * r2, pp.y + Math.sin(a) * r2); ctx.stroke();
        }
        return pp.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  sakura: {
    count: (w) => w / 22,
    make: (w, h, first) => ({ x: first ? rand(0, w) : rand(-w * 0.3, w), y: first ? rand(0, h) : -10, vy: rand(18, 40), vx: rand(20, 55), rot: rand(0, TAU), vr: rand(-3, 3), size: rand(3, 6), phase: rand(0, TAU) }),
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 1.5 + p.phase) * 25) * dt; p.rot += p.vr * dt; return p.y < h + 10 && p.x < w + 20; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 0.7)) * 0.8 + 0.2);
      ctx.fillStyle = '#ffb7d0'; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.quadraticCurveTo(p.size, -p.size * 0.2, 0, p.size); ctx.quadraticCurveTo(-p.size, -p.size * 0.2, 0, -p.size); ctx.fill();
      ctx.fillStyle = '#ff7aa8'; ctx.fillRect(-0.5, -p.size * 0.6, 1, p.size);
      ctx.restore();
    }
  },
  leaves: {
    count: (w) => w / 40,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(0, h) : -12, vy: rand(20, 45), rot: rand(0, TAU), vr: rand(-2.5, 2.5), size: rand(5, 9), phase: rand(0, TAU), color: pick(LEAF_COLORS) }),
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.x += Math.sin(t * 1.2 + p.phase) * 40 * dt; p.rot += p.vr * dt; return p.y < h + 12; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.abs(Math.sin(p.rot)) * 0.7 + 0.3, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.5, p.size * 0.7, p.size * 0.6, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.6, -p.size * 0.9, -p.size * 0.5, 0, -p.size); ctx.fill();
      ctx.strokeStyle = 'rgba(60,20,0,0.6)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(0, p.size + 3); ctx.stroke();
      ctx.restore();
    }
  },
  confetti: {
    count: (w) => w / 10,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(-h, h) : rand(-30, -5), vy: rand(40, 90), rot: rand(0, TAU), vr: rand(-8, 8), w: rand(3, 7), h: rand(2, 4), color: pick(CONFETTI_COLORS), phase: rand(0, TAU) }),
    step: (p, dt, w, h, s, t) => { p.y += p.vy * dt; p.x += Math.sin(t * 3 + p.phase) * 30 * dt; p.rot += p.vr * dt; return p.y < h + 10; },
    draw: (ctx, p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.3));
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
  },
  fireworks: {
    setup: () => ({ rockets: [], sparks: [], next: 0.2 }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.next = t + rand(0.5, 1.6) / mult;
        s.rockets.push({ x: rand(w * 0.08, w * 0.92), y: h, vy: -rand(h * 1.6, h * 2.4), top: rand(h * 0.12, h * 0.5), color: pick(['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ffdb', '#f72585', '#ffffff']) });
      }
    },
    after: (ctx, w, h, t, c, s, dt) => {
      s.rockets = s.rockets.filter(r => {
        r.y += r.vy * dt;
        ctx.fillStyle = '#fff3c4'; ctx.fillRect(r.x - 1, r.y, 2, 6);
        if (r.y <= r.top) {
          const n = Math.floor(rand(28, 48)), speed = rand(h * 0.6, h * 1.1);
          for (let i = 0; i < n; i++) {
            const a = i * TAU / n + rand(-0.05, 0.05), v = speed * rand(0.6, 1);
            s.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: Math.random() < 0.15 ? '#ffffff' : r.color });
          }
          return false;
        }
        return true;
      });
      ctx.globalCompositeOperation = 'lighter';
      s.sparks = s.sparks.filter(sp => {
        sp.vx *= 1 - dt * 1.8; sp.vy = sp.vy * (1 - dt * 1.8) + 90 * dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt * 0.8;
        ctx.globalAlpha = Math.max(0, sp.life); ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 1, sp.y - 1, 2, 2);
        return sp.life > 0;
      });
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
};
// A thunderstorm is heavy rain; the bolts come from ElectricBolts
ENGINE.storm = { ...ENGINE.rain, count: (w) => w / 3 };

function themeColors(el) {
  const css = getComputedStyle(el);
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return { primary: v('--primary-color', '#00ff41'), accent: v('--accent-color', '#00ff41'), text: v('--text-color', '#ffffff'), danger: v('--danger-color', '#ff0040') };
}

export default function HeaderEffect({ effect, level = 'normal' }) {
  const ref = useRef(null);

  useEffect(() => {
    const def = ENGINE[effect];
    const canvas = ref.current;
    if (!def || !canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const bar = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const mult = (EFFECT_LEVELS.find(l => l.id === level) || EFFECT_LEVELS[1]).mult;
    let w = 0, h = 0, state = {}, parts = [], colors = themeColors(bar), raf = 0, last = performance.now(), t = 0, colorAge = 0;

    const size = () => {
      const r = bar.getBoundingClientRect();
      if (Math.round(r.width) === w && Math.round(r.height) === h) return;
      w = Math.round(r.width); h = Math.round(r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state = def.setup ? def.setup(w, h) : {};
      const n = def.count ? Math.round(def.count(w, h) * mult) : 0;
      parts = def.make ? Array.from({ length: n }, () => def.make(w, h, true, state)) : [];
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(bar);

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden || !w || !h) return;
      t += dt;
      colorAge += dt;
      if (colorAge > 1) { colors = themeColors(bar); colorAge = 0; } // follow theme changes and rotation
      ctx.clearRect(0, 0, w, h);
      def.tick?.(state, dt, w, h, t, bar, mult);
      def.before?.(ctx, w, h, t, colors, state, dt);
      if (def.make) {
        const target = Math.round(def.count(w, h) * mult);
        parts = parts.filter(p => def.step(p, dt, w, h, state, t));
        while (parts.length < target) parts.push(def.make(w, h, false, state));
        for (const p of parts) def.draw(ctx, p, colors, state, t, w, h);
      }
      def.after?.(ctx, w, h, t, colors, state, dt);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      bar.classList.remove('fx-glitching');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [effect, level]);

  if (!ENGINE[effect]) return null;
  return <canvas className={`header-effect fx-${effect}`} ref={ref} aria-hidden="true" />;
}
