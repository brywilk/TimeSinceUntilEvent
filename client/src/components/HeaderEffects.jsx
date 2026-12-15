import { useEffect, useRef } from 'react';
import './HeaderEffects.css';
import { HOLIDAY_ENGINE, HOLIDAY_EFFECT_LIST, drawJoined } from './HolidayEffects';
import { makeGround, drawGround } from './Ground';
import { FUN_ENGINE, FUN_EFFECT_LIST } from './FunEffects';
import { POP_ENGINE, POP_EFFECT_LIST } from './PopEffects';
export { setHolidayDay, setHolidayTint } from './HolidayEffects';

// Animated backdrops for the title bar. Lightning (the default) is drawn by ElectricBolts;
// everything else is drawn here on one canvas behind the title. Each effect is a small object:
//   count(w,h)        how many particles to keep alive
//   make(w,h,first)   a new particle (first = scattered across the bar on start)
//   step(p,dt,w,h,s)  move it; return false when it's done
//   draw(ctx,p,c,s)   paint it
//   setup / before / after / tick   for effects that need shared state or a backdrop
//   ground            weather that builds up along the bottom of the header (see Ground.js)
export const HEADER_EFFECTS = [
  { id: 'lightning', label: 'Lightning', group: 'Weather', hint: 'Bolts strike the title, with the odd power surge' },
  { id: 'storm', label: 'Thunderstorm', group: 'Weather', hint: 'Driving rain with lightning' },
  { id: 'rain', label: 'Rain', group: 'Weather', hint: 'Steady rain with splashes' },
  { id: 'snow', label: 'Snow', group: 'Weather', hint: 'Soft snow drifting in the wind' },
  { id: 'aurora', label: 'Aurora', group: 'Weather', hint: 'Northern lights rippling behind the title' },
  { id: 'earthquake', label: 'Earthquake', group: 'Disaster', hint: 'The bar shakes, the ground cracks and rocks fall' },
  { id: 'tornado', label: 'Tornado', group: 'Disaster', hint: 'A twister wanders across, flinging debris' },
  { id: 'volcano', label: 'Volcano', group: 'Disaster', hint: 'An eruption: lava, glowing bombs and ash' },
  { id: 'meteors', label: 'Meteor Shower', group: 'Disaster', hint: 'Fireballs streak in and hit the ground' },
  { id: 'tsunami', label: 'Tsunami', group: 'Disaster', hint: 'Waves rise, then a big one rolls through' },
  { id: 'sandstorm', label: 'Sandstorm', group: 'Disaster', hint: 'Blowing sand and dust clouds' },
  { id: 'hail', label: 'Hailstorm', group: 'Disaster', hint: 'Hailstones bounce and shatter' },
  { id: 'blizzard', label: 'Blizzard', group: 'Disaster', hint: 'Sideways snow in a whiteout' },
  { id: 'blood', label: 'Blood Drip', group: 'Spooky', hint: 'Blood oozes down from the top and drips' },
  { id: 'slime', label: 'Toxic Slime', group: 'Spooky', hint: 'Glowing green ooze' },
  { id: 'haunted', label: 'Haunted Night', group: 'Spooky', hint: 'A full moon, fog and bats' },
  { id: 'arcade', label: '8-Bit Loot', group: 'Gaming', hint: 'Pixel coins, hearts and gems rain down while a little critter hops along' },
  { id: 'synthwave', label: 'Synthwave Grid', group: 'Gaming', hint: 'Retro sunset over a scrolling neon grid' },
  { id: 'warp', label: 'Warp Speed', group: 'Gaming', hint: 'Stars streak past at light speed' },
  { id: 'football', label: 'Football', group: 'Sports', hint: 'Passes spiral over the field; touchdown!' },
  { id: 'basketball', label: 'Basketball', group: 'Sports', hint: 'Shots at the hoop: swish for +2 or +3' },
  { id: 'soccer', label: 'Soccer', group: 'Sports', hint: 'Balls bounce down the pitch into the net' },
  { id: 'baseball', label: 'Baseball', group: 'Sports', hint: 'Fly balls and the odd home run' },
  { id: 'hockey', label: 'Hockey', group: 'Sports', hint: 'Pucks rip across the ice' },
  { id: 'stadium', label: 'Stadium', group: 'Sports', hint: 'Sweeping lights, camera flashes and a crowd doing the wave' },
  { id: 'racing', label: 'Race Day', group: 'Sports', hint: 'Cars zoom past over a checkered strip' },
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
  ...FUN_EFFECT_LIST.map(e => ({ ...e, group: 'Fun & Travel' })),
  ...POP_EFFECT_LIST,
  ...HOLIDAY_EFFECT_LIST.map(e => ({ ...e, group: 'Holiday' })),
  { id: 'holiday', label: 'Holiday Calendar', group: 'Smart', hint: "Shows the effect for today's holiday (Holidays settings pick which ones count); on other days it matches the theme" },
  { id: 'theme', label: 'Match Theme', group: 'Smart', hint: "Follows the theme: Arctic gets a blizzard, Gridiron gets football, Halloween gets a haunted night, and so on (changes with theme rotation too)" },
  { id: 'mood', label: 'Streak Mood', group: 'Smart', hint: 'Changes with the count: on fire at 0 days, stormy for the first few, calm after two weeks, fireworks after a month' },
  { id: 'none', label: 'None', group: 'Off', hint: 'Just the title' }
];
export const DEFAULT_HEADER_EFFECT = 'lightning';

// Page backgrounds: the Matrix code rain (default) plus the effects that work full-screen
export const DEFAULT_BACKGROUND = 'matrix';
const BG_IDS = ['rain', 'snow', 'blizzard', 'hail', 'aurora', 'meteors', 'sandstorm', 'tsunami', 'tornado', 'volcano',
  'blood', 'slime', 'haunted', 'arcade', 'synthwave', 'warp', 'stadium', 'glitch', 'binary', 'network', 'firewall',
  'fireflies', 'bubbles', 'sakura', 'leaves', 'confetti', 'fireworks', 'circus', 'beach', 'pirates', 'rockets', 'place',
  'speedlines', 'aura', 'comic', 'lasers', 'ufo',
  'newyear', 'lanterns', 'hearts', 'shamrocks', 'eggs', 'sprouts', 'rainbow', 'flags', 'pumpkins', 'marigolds', 'harvest', 'lights'];
const BG_LABELS = { firewall: 'Embers', binary: 'Binary Columns', stadium: 'Spotlights' };
export const BACKGROUND_EFFECTS = [
  { id: 'matrix', label: 'Matrix Code', group: 'Classic', hint: 'Falling code in the theme color' },
  ...BG_IDS.map(id => {
    const e = HEADER_EFFECTS.find(x => x.id === id);
    return { ...e, label: BG_LABELS[id] || e.label };
  }),
  { id: 'theme', label: 'Match Theme', group: 'Smart', hint: 'Follows the theme, like the header option' },
  { id: 'mood', label: 'Streak Mood', group: 'Smart', hint: 'Changes with the count, like the header option' },
  { id: 'holiday', label: 'Holiday Calendar', group: 'Smart', hint: "Today's holiday, like the header option; otherwise matches the theme" },
  { id: 'none', label: 'None', group: 'Off', hint: 'A plain background' }
];
// What Match Theme / Streak Mood give for the background, where the header pick doesn't suit a full page
const BG_FALLBACK = { earthquake: 'meteors', football: 'stadium', basketball: 'stadium', soccer: 'stadium', baseball: 'stadium', hockey: 'blizzard', racing: 'warp', radar: 'network', lightning: 'matrix', storm: 'rain', diyas: 'fireflies', menorah: 'snow', kinara: 'confetti' };
const smartEffect = (id, days, theme, holiday) =>
  id === 'mood' ? moodEffect(days)
  : id === 'theme' ? themeEffect(theme)
  : id === 'holiday' ? (holiday?.effect || themeEffect(theme))
  : id;
export function resolveBackground(choice, days, theme, holiday) {
  const id = BACKGROUND_EFFECTS.some(e => e.id === choice) ? choice : DEFAULT_BACKGROUND;
  let actual = smartEffect(id, days, theme, holiday);
  actual = BG_FALLBACK[actual] || actual;
  return actual;
}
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

// Match Theme: the effect that suits each theme, then each category
const THEME_EFFECTS = {
  'Matrix': 'binary', 'Dark Mode': 'lightning',
  'Cyberpunk': 'glitch', 'Synthwave': 'synthwave', 'Neon Tokyo': 'rain', 'Netrunner': 'network', 'Vaporwave': 'synthwave',
  '8-Bit Classic': 'arcade', 'Power-Up': 'arcade', 'Hero of the Woods': 'fireflies', 'Pocket Monochrome': 'arcade', 'Purple Cube': 'warp',
  'Deep Forest': 'leaves', 'Ocean Depths': 'bubbles', 'Desert Sun': 'sandstorm', 'Arctic': 'blizzard', 'Volcanic': 'volcano', 'Aurora Borealis': 'aurora', 'Storm Front': 'storm',
  'Gridiron': 'football', 'Hardwood': 'basketball', 'Ice Rink': 'hockey', 'Ballpark': 'baseball', 'Pitch': 'soccer', 'Race Day': 'racing', 'Golden Trophy': 'confetti',
  'Halloween': 'pumpkins', 'Blood Moon': 'blood', 'Toxic Waste': 'slime', 'Graveyard': 'haunted',
  'Amber Terminal': 'binary', 'Blueprint': 'network', 'Mainframe': 'radar', 'Home Computer': 'arcade',
  'Winter Holiday': 'lights', 'Independence': 'fireworks', 'Valentine': 'hearts', 'Lucky Clover': 'shamrocks',
  "New Year's Eve": 'newyear', 'Lunar New Year': 'lanterns', 'Spring Bloom': 'eggs', 'Earth Day': 'sprouts', 'Pride': 'rainbow',
  'Día de los Muertos': 'marigolds', 'Diwali': 'diyas', 'Thanksgiving': 'harvest', 'Hanukkah': 'menorah', 'Kwanzaa': 'kinara',
  'Deep Space': 'meteors', 'Fault Line': 'earthquake', 'Twister': 'tornado',
  'Big Top': 'circus', 'Carnival Night': 'circus', 'Cotton Candy': 'confetti', 'Tropical Getaway': 'beach', 'Sunset Cruise': 'beach',
  'Road Trip': 'synthwave', 'Campfire': 'fireflies', 'Ski Lodge': 'snow', 'Pirate Cove': 'pirates', 'Space Camp': 'rockets',
  'Straw Hat Voyage': 'pirates', 'Hero Academy': 'aura', 'Cursed Energy': 'aura', 'Ninja Village': 'speedlines', 'Power Level': 'aura',
  'Spirit Forest': 'fireflies', 'Mecha Pilot': 'speedlines', 'Magical Girl': 'sakura', 'Shonen Showdown': 'speedlines',
  'Star Shield': 'comic', 'Iron Armor': 'comic', 'Thunder God': 'storm', 'Green Rage': 'earthquake', 'Wall Crawler': 'comic',
  'Night Vigilante': 'haunted', 'Steel Hero': 'comic', 'Amazon Warrior': 'comic', 'Scarlet Speedster': 'speedlines', 'Emerald Ring': 'aura',
  'Comic Pop': 'comic', 'Villain Lair': 'slime',
  'Starship Bridge': 'warp', 'Lightblade Duel': 'lasers', 'Desert Planet': 'sandstorm', 'Alien Hive': 'slime', 'Area 51': 'ufo',
  'Red Planet': 'rockets', 'Time Traveler': 'warp', 'Orbital Station': 'ufo', 'Hologram': 'glitch', 'Robot Uprising': 'lasers'
};
const CATEGORY_EFFECTS = { 'Big Ten': 'stadium', 'Sports': 'stadium', 'Cyberpunk': 'glitch', 'Retro Gaming': 'arcade', 'Nature': 'fireflies', 'Spooky': 'haunted', 'Terminal': 'binary', 'Holiday': 'confetti', 'Fun & Travel': 'confetti', 'US States': 'place', 'Countries': 'place', 'Anime': 'speedlines', 'Comics': 'comic', 'Sci-Fi': 'lasers' };
export const themeEffect = (theme) => THEME_EFFECTS[theme?.name] || CATEGORY_EFFECTS[theme?.category] || DEFAULT_HEADER_EFFECT;

// Which drawn effect a setting resolves to, and whether the lightning bolts show with it
export function resolveEffect(effect, days, theme, holiday) {
  const id = HEADER_EFFECTS.some(e => e.id === effect) ? effect : DEFAULT_HEADER_EFFECT;
  const actual = smartEffect(id, days, theme, holiday);
  return { actual, bolts: actual === 'lightning' || actual === 'storm' };
}

const rand = (a, b) => a + Math.random() * (b - a);
// A theme color ('#rrggbb', '#rgb', 'rgb(r, g, b)' or 'rgba(...)') at the given alpha
function hexA(color, a) {
  const str = String(color).trim();
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(str);
  if (rgb) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${a})`;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
  if (!m) return `rgba(255,255,255,${a})`;
  const h = m[1].length === 3 ? m[1].replace(/./g, ch => ch + ch) : m[1];
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
}
// The theme's colors (state.c is kept current by the engine), for effects that should match it
const themePalette = (s) => (s?.c ? [s.c.primary, s.c.accent, s.c.secondary, s.c.danger, '#ffffff'] : ['#ffffff']);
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
  if (!rows) return;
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
      if (p.y > (s.ground ? s.ground.top(p.x) : h)) { if (Math.random() < 0.35) { s.splashes.push({ x: p.x, life: 1 }); s.ground?.land(p.x, 0.12); } return false; }
      return true;
    },
    setup: () => ({ splashes: [] }),
    ground: { kind: 'water' },          // puddles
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
        ctx.beginPath(); ctx.ellipse(sp.x, (s.ground ? s.ground.top(sp.x) : h) - 2, (1 - sp.life) * 7, (1 - sp.life) * 2, 0, Math.PI, TAU); ctx.stroke();
        return sp.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  snow: {
    ground: { kind: 'snow', land: true },   // flakes pile up in mounds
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
    before: (ctx, w, h, t, c) => {
      ctx.globalCompositeOperation = 'lighter';
      const bands = [[c.primary, 0], [c.accent, 2.1], [c.secondary, 4.2]];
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
        ctx.fillStyle = c.accent; ctx.fillText(pp.text, pp.x, pp.y);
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
      sun.addColorStop(0, c.accent); sun.addColorStop(0.5, c.primary); sun.addColorStop(1, c.secondary);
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
      return { a, d, v: rand(0.6, 1.4), prev: d, tint: Math.random() < 0.35 };
    },
    step: (p, dt, w) => { p.prev = p.d; p.v *= 1 + dt * 1.6; p.d += p.v * 220 * dt * (0.2 + p.d / (w * 0.25)); return p.d < w * 0.75; },
    draw: (ctx, p, c, s, t, w, h) => {
      const cx = w / 2, cy = h / 2;
      ctx.strokeStyle = p.tint ? c.accent : '#ffffff'; ctx.globalAlpha = Math.min(1, p.d / (w * 0.2));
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
        s.slices = Array.from({ length: Math.floor(rand(3, 9)) }, () => ({ y: rand(0, h), hh: rand(2, h * 0.18), dx: rand(-40, 40), color: pick(['#ff00e6', '#00f0ff', '#ffffff', s.c?.accent || '#f5ff00']) }));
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
      g.addColorStop(0, hexA(c.accent, 0.9 * glow)); g.addColorStop(1, 'transparent');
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
    make: (w, h, first, s) => ({ x: rand(0, w), y: first ? rand(-h, h) : rand(-30, -5), vy: rand(40, 90), rot: rand(0, TAU), vr: rand(-8, 8), w: rand(3, 7), h: rand(2, 4), color: Math.random() < 0.75 ? pick(themePalette(s)) : pick(CONFETTI_COLORS), phase: rand(0, TAU) }),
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
        s.rockets.push({ x: rand(w * 0.08, w * 0.92), y: h, vy: -rand(h * 1.6, h * 2.4), top: rand(h * 0.12, h * 0.5), color: pick(themePalette(s)) });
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
// ---- Natural disasters ----
// Floating score/label text shared by several effects
function drawPops(ctx, s, dt, color = '#ffffff', size = 14) {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  s.pops = (s.pops || []).filter(pp => {
    pp.life -= dt * 0.7; pp.y -= 22 * dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.5));
    ctx.fillStyle = '#000'; ctx.fillText(pp.text, pp.x + 1.5, pp.y + 1.5);
    ctx.fillStyle = pp.color || color; ctx.fillText(pp.text, pp.x, pp.y);
    return pp.life > 0;
  });
  ctx.globalAlpha = 1;
}
const jaggedUp = (x, h) => {
  const pts = [[x, h]]; let cx = x, cy = h;
  const steps = Math.floor(rand(4, 8));
  for (let i = 0; i < steps; i++) { cx += rand(-14, 14); cy -= rand(h * 0.06, h * 0.16); pts.push([cx, cy]); }
  return pts;
};

const DISASTERS = {
  earthquake: {
    setup: () => ({ next: 0.8, until: 0, cracks: [], rocks: [] }),
    tick: (s, dt, w, h, t, bar, mult) => {
      if (t > s.next) {
        s.until = t + rand(1.1, 2.2); s.next = s.until + rand(3, 7) / mult;
        for (let i = 0; i < Math.round(rand(1, 3) * mult); i++) s.cracks.push({ pts: jaggedUp(rand(20, w - 20), h), grow: 0, life: 5 });
      }
      const quaking = t < s.until;
      bar?.classList.toggle('fx-quaking', quaking);
      if (quaking && Math.random() < dt * 14 * mult) s.rocks.push({ x: rand(0, w), y: -6, vy: rand(20, 80), vx: rand(-30, 30), r: rand(1.5, 4.5), rot: rand(0, TAU), bounced: 0 });
    },
    before: (ctx, w, h, t, c, s, dt) => {
      const quaking = t < s.until;
      if (quaking) ctx.translate(rand(-3, 3), rand(-2, 2));
      s.cracks = s.cracks.filter(cr => {
        cr.grow = Math.min(1, cr.grow + dt * 3); cr.life -= dt;
        const n = Math.max(2, Math.ceil(cr.pts.length * cr.grow));
        ctx.globalAlpha = Math.min(1, cr.life / 2);
        for (const [color, width] of [['rgba(0,0,0,0.85)', 3.5], [c.accent, 1]]) {
          ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
          cr.pts.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
        return cr.life > 0;
      });
      ctx.globalAlpha = 1;
      s.rocks = s.rocks.filter(r => {
        r.vy += 700 * dt; r.y += r.vy * dt; r.x += r.vx * dt; r.rot += dt * 5;
        if (r.y > h - r.r) { if (r.bounced++ > 1) return false; r.y = h - r.r; r.vy *= -0.4; }
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.fillStyle = '#6b5a4a'; ctx.fillRect(-r.r, -r.r * 0.8, r.r * 2, r.r * 1.6);
        ctx.restore();
        return true;
      });
      if (quaking) ctx.setTransform(ctx.getTransform().a, 0, 0, ctx.getTransform().d, 0, 0);
    }
  },
  tornado: {
    setup: (w, h) => ({ x: w * 0.2, dir: 1, debris: Array.from({ length: 40 }, () => ({ a: rand(0, TAU), y: rand(0, h), v: rand(3, 6), size: rand(1.5, 4), color: pick(['#5b4a3a', '#7a6a55', '#3d5a2a', '#999']) })) }),
    before: (ctx, w, h, t, c, s, dt) => {
      s.x += s.dir * 38 * dt;
      if (s.x > w * 0.9) s.dir = -1; if (s.x < w * 0.1) s.dir = 1;
      const radius = (y) => 5 + Math.pow(1 - y / h, 1.6) * h * 0.55;
      const center = (y) => s.x + Math.sin(y * 0.04 + t * 3) * 10 * (1 - y / h) + Math.sin(t * 0.7) * 6;
      // Dust at the base
      const dust = ctx.createRadialGradient(center(h), h, 0, center(h), h, h * 0.5);
      dust.addColorStop(0, 'rgba(150,130,100,0.45)'); dust.addColorStop(1, 'transparent');
      ctx.fillStyle = dust; ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 1.2;
      for (let y = 0; y < h; y += 4) {
        ctx.strokeStyle = `rgba(190,190,200,${0.12 + 0.18 * (y / h)})`;
        ctx.beginPath(); ctx.ellipse(center(y), y, radius(y), radius(y) * 0.16, 0, rand(0, 1), Math.PI + rand(1, 2)); ctx.stroke();
      }
      for (const d of s.debris) {
        d.a += d.v * dt * (1.5 + (1 - d.y / h)); d.y -= 22 * dt; if (d.y < 0) d.y = h;
        const r = radius(d.y), front = Math.sin(d.a) > 0;
        ctx.globalAlpha = front ? 0.95 : 0.35;
        ctx.fillStyle = d.color;
        ctx.fillRect(center(d.y) + Math.cos(d.a) * r - d.size / 2, d.y + Math.sin(d.a) * r * 0.16, d.size, d.size);
      }
      ctx.globalAlpha = 1;
    }
  },
  volcano: {
    setup: (w, h) => {
      const vw = Math.min(h * 1.5, w * 0.35), vx = w > 600 ? w - vw * 0.55 : w * 0.78;
      return { vx, vw, vh: h * 0.55, pops: [] };
    },
    count: (w) => Math.max(18, w / 25),
    make: (w, h, first, s) => {
      const cx = s.vx, cy = h - s.vh;
      if (Math.random() < 0.3) return { kind: 'bomb', x: cx + rand(-4, 4), y: cy, vx: rand(-90, 90), vy: -rand(h * 1.2, h * 2.2), life: 1 };
      return { kind: 'ash', x: cx + rand(-6, 6), y: first ? rand(0, cy) : cy, vx: rand(10, 40), vy: -rand(15, 40), r: rand(4, 10), life: first ? rand(0, 1) : 1 };
    },
    step: (p, dt, w, h) => {
      if (p.kind === 'bomb') { p.vy += h * 2.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.y < h; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += 8 * dt; p.life -= dt * 0.18; return p.life > 0;
    },
    before: (ctx, w, h, t, c, s) => {
      const { vx, vw, vh } = s, top = h - vh;
      const glow = ctx.createRadialGradient(vx, top, 0, vx, top, vh);
      glow.addColorStop(0, `rgba(255,90,0,${0.45 + Math.sin(t * 6) * 0.1})`); glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1c100a';
      ctx.beginPath(); ctx.moveTo(vx - vw / 2, h); ctx.lineTo(vx - vw * 0.08, top); ctx.lineTo(vx + vw * 0.08, top); ctx.lineTo(vx + vw / 2, h); ctx.fill();
      // Lava running down
      ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (const k of [-1, 0.4, 1]) {
        const g = ctx.createLinearGradient(0, top, 0, h);
        g.addColorStop(0, '#ffd23f'); g.addColorStop(0.6, '#ff4d00'); g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(vx + k * vw * 0.05, top);
        for (let y = top; y < h; y += 6) ctx.lineTo(vx + k * vw * 0.05 + (y - top) * k * 0.35 + Math.sin(y * 0.2 + k) * 2, y);
        ctx.stroke();
      }
    },
    draw: (ctx, p) => {
      if (p.kind === 'bomb') {
        ctx.fillStyle = '#ffb000'; ctx.shadowColor = '#ff4d00'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = `rgba(90,85,80,${0.35 * p.life})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      }
    }
  },
  meteors: {
    setup: () => ({ impacts: [] }),
    count: (w) => Math.max(3, w / 220),
    make: (w, h, first) => ({ x: rand(w * 0.1, w * 1.3), y: first ? rand(-h, h * 0.5) : rand(-h, -10), vx: -rand(220, 420), vy: rand(160, 300), size: rand(1.5, 3.2), trail: rand(40, 110) }),
    step: (p, dt, w, h, s) => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y >= h - 2) { s.impacts.push({ x: p.x, life: 1, size: p.size }); return false; }
      return p.x > -50;
    },
    draw: (ctx, p, c) => {
      const len = Math.hypot(p.vx, p.vy), ux = p.vx / len, uy = p.vy / len;
      const g = ctx.createLinearGradient(p.x, p.y, p.x - ux * p.trail, p.y - uy * p.trail);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, c.accent); g.addColorStop(1, 'transparent');
      ctx.strokeStyle = g; ctx.lineWidth = p.size; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * p.trail, p.y - uy * p.trail); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.shadowColor = c.accent; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      s.impacts = s.impacts.filter(im => {
        im.life -= dt * 1.4;
        const r = (1 - im.life) * 26 * im.size / 2;
        const g = ctx.createRadialGradient(im.x, h, 0, im.x, h, r + 1);
        g.addColorStop(0, `rgba(255,220,150,${im.life})`); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(im.x - r - 1, h - r - 1, r * 2 + 2, r + 2);
        return im.life > 0;
      });
    }
  },
  tsunami: {
    setup: () => ({ spray: [] }),
    before: (ctx, w, h, t, c, s, dt) => {
      const surge = Math.max(0, Math.sin(t * 0.55)) ** 3; // a big wave every ~11s
      const layers = [['#0b3c66', 0.28, 0.6, 0], ['#0e5a96', 0.22, 0.9, 1.3], ['#1a7fc4', 0.15, 1.3, 2.6]];
      layers.forEach(([color, base, speed, k], i) => {
        const level = h * (1 - base - surge * 0.32 * (i + 1) / 3);
        const crestX = ((t * 90 * speed) % (w + 400)) - 200;
        const y = (x) => level + Math.sin(x * 0.018 + t * speed * 2 + k) * 6 - Math.exp(-((x - crestX) ** 2) / 9000) * surge * h * 0.25;
        ctx.globalAlpha = 0.75; ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y(x));
        ctx.lineTo(w, h); ctx.fill();
        if (i === layers.length - 1) {
          ctx.globalAlpha = 0.8; ctx.strokeStyle = '#e6f7ff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); for (let x = 0; x <= w; x += 8) (x ? ctx.lineTo(x, y(x)) : ctx.moveTo(x, y(x))); ctx.stroke();
          if (surge > 0.3 && Math.random() < dt * 30) s.spray.push({ x: crestX + rand(-20, 20), y: y(crestX), vx: rand(-40, 80), vy: -rand(60, 140), life: 1 });
        }
      });
      ctx.fillStyle = '#e6f7ff';
      s.spray = s.spray.filter(sp => {
        sp.vy += 260 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
        ctx.globalAlpha = Math.max(0, sp.life); ctx.fillRect(sp.x, sp.y, 2, 2);
        return sp.life > 0;
      });
      ctx.globalAlpha = 1;
    }
  },
  sandstorm: {
    ground: { kind: 'sand', feed: 80 },     // dunes build up
    count: (w) => w / 3,
    make: (w, h, first) => ({ x: first ? rand(0, w) : rand(-60, -5), y: rand(0, h), vx: rand(280, 650), len: rand(4, 18), color: pick(['#d8b878', '#c49a5a', '#e8d2a0', '#a77b46']) }),
    step: (p, dt, w, h, s, t) => { p.x += p.vx * dt; p.y += Math.sin(t * 3 + p.x * 0.01) * 20 * dt; return p.x < w + 20; },
    before: (ctx, w, h, t) => {
      ctx.fillStyle = `rgba(190,150,90,${0.16 + Math.sin(t * 0.9) * 0.06})`; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const x = ((t * (60 + i * 25) + i * 300) % (w + 400)) - 200, y = h * (0.3 + i * 0.17), r = h * 0.6;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(200,160,100,0.25)'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    draw: (ctx, p) => {
      ctx.strokeStyle = p.color; ctx.globalAlpha = 0.6; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len, p.y); ctx.stroke(); ctx.globalAlpha = 1;
    }
  },
  hail: {
    ground: { kind: 'ice' },               // shattered hail heaps up
    setup: () => ({ shards: [] }),
    count: (w) => w / 14,
    make: (w, h, first) => ({ x: rand(0, w), y: first ? rand(-h, h) : rand(-40, -5), vy: rand(380, 620), vx: rand(-20, 20), r: rand(1.4, 3.6), bounces: 0 }),
    step: (p, dt, w, h, s) => {
      p.vy += 300 * dt; p.y += p.vy * dt; p.x += p.vx * dt;
      const floor = s.ground ? s.ground.top(p.x) : h;
      if (p.y > floor - p.r) {
        if (p.bounces++ >= 1) {
          s.ground?.land(p.x, 0.35);
          for (let i = 0; i < 3; i++) s.shards.push({ x: p.x, y: floor - 2, vx: rand(-60, 60), vy: -rand(30, 90), life: 1 });
          return false;
        }
        p.y = floor - p.r; p.vy = -p.vy * 0.32; p.vx = rand(-70, 70);
      }
      return true;
    },
    draw: (ctx, p) => {
      ctx.fillStyle = '#eaf6ff'; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      ctx.fillStyle = '#eaf6ff';
      s.shards = s.shards.filter(sh => {
        sh.vy += 400 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt * 2;
        ctx.globalAlpha = Math.max(0, sh.life); ctx.fillRect(sh.x, sh.y, 1.5, 1.5);
        return sh.life > 0 && sh.y < h;
      });
      ctx.globalAlpha = 1;
    }
  },
  blizzard: {
    ground: { kind: 'drift', feed: 80 },    // drifts, deeper downwind
    count: (w) => w / 3,
    make: (w, h, first) => ({ x: first ? rand(0, w) : rand(-80, -5), y: rand(-10, h), vx: rand(180, 380), vy: rand(30, 90), r: rand(0.8, 2.6) }),
    step: (p, dt, w, h, s, t) => { p.x += p.vx * dt * (1 + Math.sin(t * 0.8) * 0.3); p.y += p.vy * dt; return p.x < w + 10 && p.y < h + 10; },
    before: (ctx, w, h, t) => { ctx.fillStyle = `rgba(220,235,255,${0.08 + Math.max(0, Math.sin(t * 0.5)) * 0.12})`; ctx.fillRect(0, 0, w, h); },
    draw: (ctx, p) => {
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.4 + p.r / 5; ctx.lineWidth = p.r;
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
};

// ---- Sports (generic balls and venues; no team marks) ----
function drawBall(ctx, kind, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (kind === 'basketball') {
    ctx.fillStyle = '#e8762b'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a1a05'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 1.25, 0, r * 0.85, -0.85, 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 1.25, 0, r * 0.85, Math.PI - 0.85, Math.PI + 0.85); ctx.stroke();
  } else if (kind === 'soccer') {
    ctx.fillStyle = '#f5f5f5'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    const pent = (cx, cy, s) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } ctx.fill(); };
    pent(0, 0, r * 0.38);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; pent(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.28); }
    ctx.strokeStyle = '#555'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  } else if (kind === 'baseball') {
    ctx.fillStyle = '#fbf8ef'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#d0202f'; ctx.lineWidth = Math.max(0.8, r * 0.14);
    ctx.beginPath(); ctx.arc(-r * 1.35, 0, r, -0.75, 0.75); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 1.35, 0, r, Math.PI - 0.75, Math.PI + 0.75); ctx.stroke();
  } else if (kind === 'football') {
    ctx.fillStyle = '#7b3f17'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.6, r, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.22, -r * 0.28); ctx.lineTo(i * r * 0.22, r * 0.28); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r * 1.25, -r * 0.5); ctx.lineTo(-r * 1.25, r * 0.5); ctx.moveTo(r * 1.25, -r * 0.5); ctx.lineTo(r * 1.25, r * 0.5); ctx.stroke();
  }
  ctx.restore();
}

const SPORTS = {
  football: {
    setup: () => ({ pops: [] }),
    count: (w) => Math.max(2, w / 350),
    make: (w, h, first) => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      return { dir, x: dir > 0 ? -20 : w + 20, y: h * rand(0.7, 0.9), vx: dir * rand(220, 380), vy: -rand(h * 1.1, h * 1.6), spin: 0, delay: first ? rand(0, 2) : rand(0, 1.5) };
    },
    step: (p, dt, w, h, s) => {
      if (p.delay > 0) { p.delay -= dt; return true; }
      p.vy += h * 2.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.spin += dt * 18;
      if (p.y > h + 10) { if (Math.random() < 0.35) s.pops.push({ x: Math.min(w - 60, Math.max(60, p.x)), y: h * 0.7, text: pick(['TOUCHDOWN!', 'FIELD GOAL', 'FIRST DOWN']), life: 1.4 }); return false; }
      return p.x > -40 && p.x < w + 40;
    },
    before: (ctx, w, h, t, c) => {
      ctx.fillStyle = hexA(c.primary, 0.1); ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
      const gap = Math.max(50, w / 12);
      for (let x = (w % gap) / 2; x < w; x += gap) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let x = 0; x < w; x += gap / 5) { ctx.beginPath(); ctx.moveTo(x, h * 0.3); ctx.lineTo(x, h * 0.3 + 4); ctx.moveTo(x, h * 0.7); ctx.lineTo(x, h * 0.7 + 4); ctx.stroke(); }
    },
    draw: (ctx, p, c, s, t, w, h) => { if (p.delay <= 0) drawBall(ctx, 'football', p.x, p.y, h > 90 ? 6 : 5, Math.atan2(p.vy, p.vx) + Math.sin(p.spin) * 0.08); },
    after: (ctx, w, h, t, c, s, dt) => drawPops(ctx, s, dt, c.accent, h > 90 ? 16 : 12)
  },
  basketball: {
    setup: (w, h) => ({ hoop: { x: w - Math.min(90, w * 0.12), y: h * 0.38 }, pops: [], swish: 0 }),
    count: (w) => Math.max(1, w / 500),
    make: (w, h, first, s) => {
      const x0 = rand(w * 0.05, w * 0.55), y0 = h * 0.95, T = rand(1, 1.6), g = h * 1.8;
      const make = Math.random() < 0.65;
      const tx = s.hoop.x + (make ? 0 : pick([-16, 16])), ty = s.hoop.y - 4;
      return { x: x0, y: y0, vx: (tx - x0) / T, vy: (ty - y0 - 0.5 * g * T * T) / T, g, T, age: 0, make, three: x0 < w * 0.25, phase: 'fly', rot: 0, delay: first ? rand(0, 1.5) : rand(0.2, 1.2) };
    },
    step: (p, dt, w, h, s) => {
      if (p.delay > 0) { p.delay -= dt; return true; }
      p.age += dt; p.rot += dt * 6;
      if (p.phase === 'fly' && p.age >= p.T) {
        if (p.make) { p.phase = 'drop'; p.x = s.hoop.x; p.vx = 0; p.vy = 60; s.swish = 1; s.pops.push({ x: s.hoop.x - 30, y: s.hoop.y - 6, text: p.three ? '+3' : '+2', life: 1.2 }); }
        else { p.phase = 'miss'; p.vx = -p.vx * 0.35; p.vy = -Math.abs(p.vy) * 0.35; }
      }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.y < h + 20;
    },
    after: (ctx, w, h, t, c, s, dt) => {
      const { x, y } = s.hoop, r = h > 90 ? 15 : 12;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
      ctx.fillRect(x + r * 0.6, y - r * 2.2, 4, r * 2.8);
      s.swish = Math.max(0, s.swish - dt * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * r / 3.2, y); ctx.lineTo(x + i * r / 5 + Math.sin(t * 20) * s.swish * 3, y + r * 1.3 + s.swish * 6); ctx.stroke(); }
      ctx.strokeStyle = c.primary; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.28, 0, 0, TAU); ctx.stroke();
      drawPops(ctx, s, dt, c.accent, h > 90 ? 18 : 14);
    },
    draw: (ctx, p, c, s, t, w, h) => { if (p.delay <= 0) drawBall(ctx, 'basketball', p.x, p.y, h > 90 ? 8 : 6, p.rot); }
  },
  soccer: {
    setup: (w, h) => ({ goal: w - 18, pops: [] }),
    count: (w) => Math.max(2, w / 350),
    make: (w, h, first) => ({ x: first ? rand(-w * 0.5, w * 0.4) : rand(-60, -15), y: h * rand(0.4, 0.8), vx: rand(150, 300), vy: -rand(40, 140), rot: 0 }),
    step: (p, dt, w, h, s) => {
      const r = h > 90 ? 8 : 6;
      p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vx / r * dt;
      if (p.y > h - r) { p.y = h - r; p.vy = -Math.abs(p.vy) * 0.62; }
      if (p.x > s.goal - 4) { s.pops.push({ x: s.goal - 50, y: h * 0.45, text: 'GOAL!', life: 1.3 }); return false; }
      return true;
    },
    before: (ctx, w, h, t, c, s) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(w / 2, h, h * 0.55, Math.PI, TAU); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      // Goal net on the right
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
      ctx.strokeRect(s.goal, h * 0.25, 30, h * 0.75);
      ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      for (let y = h * 0.25; y < h; y += 6) { ctx.beginPath(); ctx.moveTo(s.goal, y); ctx.lineTo(w, y); ctx.stroke(); }
    },
    draw: (ctx, p, c, s, t, w, h) => drawBall(ctx, 'soccer', p.x, p.y, h > 90 ? 8 : 6, p.rot),
    after: (ctx, w, h, t, c, s, dt) => drawPops(ctx, s, dt, c.accent, h > 90 ? 18 : 14)
  },
  baseball: {
    setup: () => ({ pops: [] }),
    count: (w) => Math.max(2, w / 400),
    make: (w, h, first) => ({ x: -10, y: h * rand(0.75, 0.95), vx: rand(300, 520), vy: -rand(h * 0.9, h * 1.7), trail: [], rot: 0, delay: first ? rand(0, 2) : rand(0.3, 1.5), called: false }),
    step: (p, dt, w, h, s) => {
      if (p.delay > 0) { p.delay -= dt; return true; }
      p.vy += h * 1.3 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 20;
      p.trail.push([p.x, p.y]); if (p.trail.length > 14) p.trail.shift();
      if (!p.called && p.x > w * 0.75 && p.y < h * 0.4) { p.called = true; s.pops.push({ x: Math.min(w - 70, p.x), y: h * 0.75, text: 'HOME RUN!', life: 1.4 }); }
      return p.x < w + 20 && p.y < h + 20;
    },
    draw: (ctx, p, c, s, t, w, h) => {
      if (p.delay > 0) return;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
      p.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      drawBall(ctx, 'baseball', p.x, p.y, h > 90 ? 5 : 4, p.rot);
    },
    after: (ctx, w, h, t, c, s, dt) => drawPops(ctx, s, dt, c.accent, h > 90 ? 16 : 12)
  },
  hockey: {
    count: (w) => Math.max(3, w / 220),
    make: (w, h, first) => { const dir = Math.random() < 0.5 ? 1 : -1; return { x: first ? rand(0, w) : dir > 0 ? -10 : w + 10, y: rand(h * 0.2, h * 0.9), vx: dir * rand(250, 520), vy: rand(-120, 120), trail: [] }; },
    step: (p, dt, w, h) => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y < 6 || p.y > h - 6) p.vy = -p.vy;
      p.trail.push([p.x, p.y]); if (p.trail.length > 20) p.trail.shift();
      return p.x > -30 && p.x < w + 30;
    },
    before: (ctx, w, h) => {
      ctx.fillStyle = 'rgba(200,230,255,0.12)'; ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(220,30,40,0.45)'; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,90,220,0.45)';
      for (const x of [w * 0.3, w * 0.7]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(220,30,40,0.35)'; ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.32, 0, TAU); ctx.stroke();
    },
    draw: (ctx, p, c, s, t, w, h) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.beginPath();
      p.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      const r = h > 90 ? 7 : 5;
      ctx.fillStyle = '#0d0d0d'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#444'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, r, r * 0.45, 0, Math.PI, TAU); ctx.stroke();
    }
  },
  stadium: {
    setup: (w) => ({ flashes: [], crowd: Math.ceil(w / 9) }),
    before: (ctx, w, h, t, c, s, dt) => {
      // Spotlights sweeping from the corners
      ctx.globalCompositeOperation = 'lighter';
      [[0, 0.6], [w, -0.6], [w * 0.3, 0.3], [w * 0.7, -0.3]].forEach(([x, k], i) => {
        const a = -Math.PI / 2 + Math.sin(t * 0.7 + i * 1.7) * 0.7 + k * 0.4, len = h * 2.2, spread = 0.12;
        const g = ctx.createLinearGradient(x, h, x + Math.cos(a) * len, h + Math.sin(a) * len);
        g.addColorStop(0, hexA(i % 2 ? c.accent : c.primary, 0.32)); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, h);
        ctx.lineTo(x + Math.cos(a - spread) * len, h + Math.sin(a - spread) * len);
        ctx.lineTo(x + Math.cos(a + spread) * len, h + Math.sin(a + spread) * len); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      // The crowd doing the wave
      ctx.fillStyle = '#07070c';
      const wave = (t * 140) % (w + 300) - 150;
      for (let i = 0; i < s.crowd; i++) {
        const x = i * 9 + 4, lift = Math.exp(-((x - wave) ** 2) / 1800) * 9;
        ctx.beginPath(); ctx.arc(x, h - 9 - lift, 3.4, 0, TAU); ctx.fill();
        ctx.fillRect(x - 4, h - 7 - lift, 8, 8 + lift);
        if (lift > 6) { ctx.fillRect(x - 5, h - 18 - lift, 1.5, 7); ctx.fillRect(x + 3.5, h - 18 - lift, 1.5, 7); }
      }
      // Camera flashes in the stands
      if (Math.random() < dt * 9) s.flashes.push({ x: rand(0, w), y: h - rand(4, 20), life: 1 });
      s.flashes = s.flashes.filter(f => {
        f.life -= dt * 5;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 10);
        g.addColorStop(0, `rgba(255,255,255,${f.life})`); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(f.x - 10, f.y - 10, 20, 20);
        return f.life > 0;
      });
    }
  },
  racing: {
    count: (w) => w / 18,
    make: (w, h, first) => ({ x: first ? rand(0, w) : w + rand(0, 40), y: rand(0, h - 12), vx: -rand(500, 1100), len: rand(20, 70) }),
    step: (p, dt) => { p.x += p.vx * dt; return p.x + p.len > 0; },
    setup: () => ({ cars: [], next: 0.5 }),
    tick: (s, dt, w, h, t) => {
      if (t > s.next) { s.next = t + rand(1.5, 3.5); s.cars.push({ x: -80, y: h - (h > 90 ? 22 : 18), v: rand(500, 800), color: pick(themePalette(s)) }); }
    },
    draw: (ctx, p) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len, p.y); ctx.stroke();
    },
    after: (ctx, w, h, t, c, s, dt) => {
      // Scrolling checkered strip along the bottom
      const sq = 6, off = (t * 160) % (sq * 2);
      for (let row = 0; row < 2; row++) {
        for (let x = -sq * 2 + off; x < w; x += sq) {
          ctx.fillStyle = (Math.floor((x - off) / sq) + row) % 2 ? '#ffffff' : '#111111';
          ctx.fillRect(x, h - sq * (2 - row), sq, sq);
        }
      }
      s.cars = s.cars.filter(car => {
        car.x += car.v * dt;
        const L = h > 90 ? 46 : 36, H = L * 0.28, y = car.y;
        ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(car.x - L * 1.6, y + H * 0.2, L * 1.6, H * 0.6);
        ctx.fillStyle = car.color;
        ctx.beginPath(); ctx.moveTo(car.x, y + H); ctx.lineTo(car.x + L * 0.15, y + H * 0.2); ctx.lineTo(car.x + L * 0.55, y);
        ctx.lineTo(car.x + L * 0.8, y + H * 0.35); ctx.lineTo(car.x + L, y + H * 0.55); ctx.lineTo(car.x + L, y + H); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(car.x + L * 0.22, y + H, H * 0.42, 0, TAU); ctx.arc(car.x + L * 0.8, y + H, H * 0.42, 0, TAU); ctx.fill();
        return car.x < w + 60;
      });
    }
  }
};
Object.assign(ENGINE, DISASTERS, SPORTS, FUN_ENGINE, POP_ENGINE, HOLIDAY_ENGINE);

// A thunderstorm is heavy rain; the bolts come from ElectricBolts
ENGINE.storm = { ...ENGINE.rain, count: (w) => w / 3 };

function themeColors(el) {
  const css = getComputedStyle(el);
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return { primary: v('--primary-color', '#00ff41'), accent: v('--accent-color', '#00ff41'), secondary: v('--secondary-color', '#00aa00'), text: v('--text-color', '#ffffff'), danger: v('--danger-color', '#ff0040') };
}

export default function HeaderEffect({ effect, level = 'normal', className = '' }) {
  const ref = useRef(null);
  const inHeader = !className.includes('page-effect'); // build-up only in the header, not page backgrounds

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
      state.c = colors;
      state.ground = def.ground && inHeader ? makeGround(def.ground, w, h) : null;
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
      if (colorAge > 1) { colors = themeColors(bar); state.c = colors; colorAge = 0; } // follow theme changes and rotation
      ctx.clearRect(0, 0, w, h);
      def.tick?.(state, dt, w, h, t, bar, mult);
      def.before?.(ctx, w, h, t, colors, state, dt);
      if (def.make) {
        const target = Math.round(def.count(w, h) * mult);
        const g = state.ground;
        parts = parts.filter(p => {
          if (g?.landOnContact && p.y >= g.top(p.x)) { g.land(p.x, (p.r || 1.5) * 1.5 * (def.ground.per || 1)); return false; }
          return def.step(p, dt, w, h, state, t);
        });
        while (parts.length < target) parts.push(def.make(w, h, false, state));
        for (const p of parts) def.draw(ctx, p, colors, state, t, w, h);
      }
      if (state.ground) { state.ground.step(dt); drawGround(ctx, state.ground, colors); }
      def.after?.(ctx, w, h, t, colors, state, dt);
      if (HOLIDAY_ENGINE[effect]) drawJoined(ctx, w, h, t, effect);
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
  return <canvas className={`header-effect fx-${effect} ${className}`} ref={ref} aria-hidden="true" />;
}
