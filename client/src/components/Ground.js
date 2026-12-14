// Weather that builds up along the bottom of the header: snow mounds, blizzard drifts, hail heaps,
// sand dunes and rain puddles. Header only (page backgrounds skip it), and it stays low: each kind
// fills to a small share of the bar's height, in uneven mounds rather than a flat layer.
//
// An effect opts in with `ground: { kind, ... }`. Particles that touch the ground land on it when
// `land: true` (snow, Christmas snow); others feed it themselves through state.ground.land(x, amount),
// or with `feed` (amount per second, spread across the bar).
const TAU = Math.PI * 2;
const COL = 6; // px per column

const KINDS = {
  snow: { max: 0.22, settle: 0.5, grow: 6 },
  drift: { max: 0.26, settle: 0.35, skew: 1, grow: 5 },   // blizzard: deeper downwind (right)
  ice: { max: 0.14, settle: 0.25, grow: 5 },
  sand: { max: 0.2, settle: 0.6, grow: 5 },
  water: { max: 0.07, settle: 2.5, grow: 5 }
};

export function makeGround(opts, w, h) {
  const kind = KINDS[opts.kind] ? opts.kind : 'snow';
  const k = KINDS[kind];
  const n = Math.max(2, Math.ceil(w / COL) + 1);
  const heights = new Float32Array(n);
  // Each column's own limit makes the mounds: a few slow humps, plus a lean downwind for drifts
  const ph = [Math.random() * TAU, Math.random() * TAU, Math.random() * TAU];
  const cap = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const humps = 0.45 + 0.3 * Math.sin(x * 9.1 + ph[0]) + 0.17 * Math.sin(x * 23.3 + ph[1]) + 0.12 * Math.sin(x * 3.1 + ph[2]);
    const lean = k.skew ? 0.45 + 0.75 * x : 1;
    cap[i] = Math.max(0.12, humps * lean) * k.max * h;
    heights[i] = cap[i] * 0.3; // starts with a light layer, then fills in over a minute or two
  }
  const g = {
    kind, w, h, n, heights, cap, t: 0, feed: opts.feed || 0, landOnContact: !!opts.land,
    // Ground surface (from the top of the bar) at x
    top(x) {
      const f = Math.min(n - 1, Math.max(0, x / COL)), i = Math.floor(f), j = Math.min(n - 1, i + 1);
      return h - (heights[i] + (heights[j] - heights[i]) * (f - i));
    },
    // Add `amount` px² of material around x
    land(x, amount = 1) {
      const c = Math.round(x / COL);
      for (let d = -2; d <= 2; d++) {
        const i = c + d;
        if (i < 0 || i >= n) continue;
        const share = [0.1, 0.22, 0.36, 0.22, 0.1][d + 2];
        heights[i] += (amount * k.grow * share / COL) * Math.max(0, 1 - heights[i] / cap[i]);
      }
    },
    step(dt) {
      g.t += dt;
      if (g.feed) {
        const grains = g.feed * dt * w / 800;
        for (let i = 0; i < 3; i++) g.land(kind === 'drift' ? w * Math.sqrt(Math.random()) : Math.random() * w, grains / 3);
      }
      // Settle: steep steps slump into their neighbours, so it piles in soft mounds
      const s = Math.min(0.45, k.settle * dt * 4);
      for (let i = 1; i < n; i++) {
        const diff = heights[i] - heights[i - 1];
        if (Math.abs(diff) > 1.2) { const m = diff * s * 0.5; heights[i] -= m; heights[i - 1] += m; }
      }
    }
  };
  return g;
}

function surface(ctx, g, wobble = () => 0) {
  ctx.beginPath();
  ctx.moveTo(0, g.h + 1);
  let px = 0, py = g.h - g.heights[0] + wobble(0);
  ctx.lineTo(px, py);
  for (let i = 1; i < g.n; i++) {
    const x = i * COL, y = g.h - g.heights[i] + wobble(x);
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    px = x; py = y;
  }
  ctx.lineTo(g.w, py);
  ctx.lineTo(g.w, g.h + 1);
  ctx.closePath();
}

const deepest = (g) => { let m = 0; for (let i = 0; i < g.n; i++) m = Math.max(m, g.heights[i]); return m; };

export function drawGround(ctx, g, colors = {}) {
  const top = g.h - deepest(g) - 2;
  if (top > g.h - 0.6) return; // nothing built up yet
  ctx.save();
  if (g.kind === 'water') {
    const wob = (x) => Math.sin(x * 0.05 + g.t * 2.2) * 0.6;
    surface(ctx, g, wob);
    const grad = ctx.createLinearGradient(0, top, 0, g.h);
    grad.addColorStop(0, 'rgba(180,212,255,0.55)');
    grad.addColorStop(1, 'rgba(90,140,220,0.35)');
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(220,236,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    // Glints that slide along the surface, tinted by the theme
    ctx.strokeStyle = colors.text || '#ffffff';
    ctx.lineWidth = 1;
    for (let x = (g.t * 18) % 40; x < g.w; x += 40) {
      const y = g.top(x) + 1.2;
      if (y > g.h - 1) continue;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(g.t * 3 + x);
      ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.stroke();
    }
  } else if (g.kind === 'sand') {
    surface(ctx, g);
    const grad = ctx.createLinearGradient(0, top, 0, g.h);
    grad.addColorStop(0, 'rgba(226,192,128,0.92)');
    grad.addColorStop(1, 'rgba(168,124,70,0.92)');
    ctx.fillStyle = grad; ctx.fill();
    // Wind ripples creeping along the dunes
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(120,84,40,0.35)'; ctx.lineWidth = 1;
    for (let x = -(g.t * 10) % 14; x < g.w; x += 14) {
      const y = g.top(x) + 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 1.5, x + 9, y + 0.5); ctx.stroke();
    }
    ctx.restore();
    surface(ctx, g); ctx.strokeStyle = 'rgba(250,225,170,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  } else {
    // Snow, drifts and hail: white with a cool shadow underneath and a bright crust on top
    const ice = g.kind === 'ice';
    surface(ctx, g);
    const grad = ctx.createLinearGradient(0, top, 0, g.h);
    grad.addColorStop(0, ice ? 'rgba(236,247,255,0.95)' : 'rgba(255,255,255,0.97)');
    grad.addColorStop(1, ice ? 'rgba(170,205,235,0.9)' : 'rgba(196,216,238,0.92)');
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,1)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (ice) {
      // Little stones and sparkles in the heap
      ctx.save(); surface(ctx, g); ctx.clip();
      for (let x = 3; x < g.w; x += 9) {
        const y = g.top(x) + 2 + ((x * 7) % 5);
        if (y > g.h - 1) continue;
        ctx.fillStyle = 'rgba(150,190,225,0.55)';
        ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    for (let x = 11; x < g.w; x += 37) {
      const y = g.top(x) + 1.5;
      if (y > g.h - 2) continue;
      ctx.globalAlpha = Math.max(0, Math.sin(g.t * 2.4 + x * 0.7)) * 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 0.5, y - 0.5, 1.5, 1.5);
    }
  }
  ctx.restore();
}
