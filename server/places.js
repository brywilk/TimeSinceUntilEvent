// US state and country themes. Each place has its flag (drawn by the Place Flag header effect), two
// title icons and a few "fun things" that drift through the header. The theme's colors are worked out
// from the flag's colors (see placePalette), so every place gets a dark, readable palette in its colors.
//
// Flag shapes (all sizes are fractions of the flag's width or height):
//   h / v      equal (or `ratio`-weighted) horizontal / vertical bands of `colors`
//   field      one color, with an optional `seal` (a round badge in that color)
//   canton     horizontal `stripes`, with a `canton` box top-left (cw, ch), `stars` dots in it, or a Union Jack
//   hoist      a vertical `band` at the hoist (bw) with a `star`, and horizontal `colors` on the rest
//   disc       a `field` with a centered `disc`
//   saltire    a `field` with a diagonal cross
//   diamond    a `field` with a centered `diamond` (and `border`)
//   rays       `rays` fanning from the bottom center over the top half, `bottom` below, a `star` in the middle
//   pennant    Ohio's swallowtail with red and white stripes and a blue triangle
//   quarters   Maryland's quartered banner
//   border     a `field` inside `borders` (outermost first)
// `emblems`: extra marks [{t: text or emoji, c: color, x, y, s: size as a fraction of height, b: bold}]
const NAVY = '#0A3161', RED = '#BF0A30', WHITE = '#FFFFFF', GOLD = '#FFD700';

export const US_STATES = [
  { name: 'Alabama', colors: [RED, WHITE, GOLD], flag: { type: 'saltire', field: WHITE, cross: '#B22234' }, icons: ['🌼', '🚀'], fun: ['🚀', '🏈', '🌼'] },
  { name: 'Alaska', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#0F204B', emblems: [
    { t: '★', c: GOLD, x: 0.8, y: 0.2, s: 0.22 }, { t: '★', c: GOLD, x: 0.2, y: 0.72, s: 0.13 }, { t: '★', c: GOLD, x: 0.32, y: 0.62, s: 0.13 },
    { t: '★', c: GOLD, x: 0.44, y: 0.66, s: 0.13 }, { t: '★', c: GOLD, x: 0.52, y: 0.56, s: 0.13 }, { t: '★', c: GOLD, x: 0.56, y: 0.42, s: 0.13 },
    { t: '★', c: GOLD, x: 0.68, y: 0.44, s: 0.13 }, { t: '★', c: GOLD, x: 0.66, y: 0.6, s: 0.13 }] }, icons: ['🐻', '🌌'], fun: ['❄️', '🐟', '🌌'] },
  { name: 'Arizona', colors: ['#CE5C17', '#002868', '#FED700'], flag: { type: 'rays', rays: [RED, '#FED700'], bottom: '#002868', star: '#CE5C17' }, icons: ['🌵', '🏜️'], fun: ['🌵', '☀️'] },
  { name: 'Arkansas', colors: [RED, NAVY, WHITE], flag: { type: 'diamond', field: RED, diamond: NAVY, border: WHITE, emblems: [{ t: '★', c: WHITE, x: 0.5, y: 0.5, s: 0.22 }] }, icons: ['💎', '🦆'], fun: ['💎', '🦆'] },
  { name: 'California', colors: ['#B22234', '#8B5A2B', GOLD], flag: { type: 'h', colors: [WHITE, '#B22234'], ratio: [8, 1], emblems: [{ t: '★', c: '#B22234', x: 0.12, y: 0.16, s: 0.2 }, { t: '🐻', x: 0.5, y: 0.5, s: 0.4 }] }, icons: ['🐻', '🌴'], fun: ['🌴', '🌊', '🍊'] },
  { name: 'Colorado', colors: [NAVY, RED, GOLD], flag: { type: 'h', colors: ['#002868', WHITE, '#002868'], emblems: [{ t: '●', c: GOLD, x: 0.36, y: 0.5, s: 0.36 }, { t: 'C', c: RED, x: 0.36, y: 0.52, s: 0.7, b: true }] }, icons: ['🏔️', '⛷️'], fun: ['❄️', '🏔️'] },
  { name: 'Connecticut', colors: [NAVY, WHITE, GOLD], flag: { type: 'field', field: '#1B3D8F', seal: WHITE }, icons: ['🍂', '⛵'], fun: ['🍂', '⛵'] },
  { name: 'Delaware', colors: ['#1F4E79', '#E8C48E', GOLD], flag: { type: 'diamond', field: '#1F4E79', diamond: '#E8C48E' }, icons: ['🐓', '💎'], fun: ['🐓', '🦀'] },
  { name: 'Florida', colors: ['#B22234', WHITE, '#3C8D2F'], flag: { type: 'saltire', field: WHITE, cross: '#B22234', seal: '#3C8D2F' }, icons: ['🌴', '🍊'], fun: ['🍊', '🌴', '🐊'] },
  { name: 'Georgia', colors: [RED, NAVY, GOLD], flag: { type: 'canton', stripes: [RED, WHITE, RED], canton: NAVY, cw: 0.33, ch: 0.67, seal: GOLD }, icons: ['🍑', '🥜'], fun: ['🍑', '🥜'] },
  { name: 'Hawaii', colors: ['#C8102E', '#012169', WHITE], flag: { type: 'canton', stripes: [WHITE, '#C8102E', '#012169', WHITE, '#C8102E', '#012169', WHITE, '#C8102E'], union: true, cw: 0.42, ch: 0.5 }, icons: ['🌺', '🏄'], fun: ['🌺', '🌴', '🌊'] },
  { name: 'Idaho', colors: [NAVY, GOLD, RED], flag: { type: 'field', field: '#002868', seal: GOLD }, icons: ['🥔', '🏔️'], fun: ['🥔', '🏔️'] },
  { name: 'Illinois', colors: ['#3C6E47', '#1C4E9B', GOLD], flag: { type: 'field', field: WHITE, seal: '#3C6E47' }, icons: ['🌭', '🏙️'], fun: ['🌽', '🌭'] },
  { name: 'Indiana', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#002868', emblems: [{ t: '🔥', x: 0.5, y: 0.42, s: 0.34 }, { t: '✦', c: GOLD, x: 0.5, y: 0.2, s: 0.18 }] }, icons: ['🏎️', '🌽'], fun: ['🏎️', '🌽'] },
  { name: 'Iowa', colors: ['#002868', RED, WHITE], flag: { type: 'v', colors: ['#002868', WHITE, RED] }, icons: ['🌽', '🐖'], fun: ['🌽', '🐖'] },
  { name: 'Kansas', colors: [NAVY, GOLD, '#4B9CD3'], flag: { type: 'field', field: '#1B3D8F', seal: '#4B9CD3', emblems: [{ t: '🌻', x: 0.5, y: 0.2, s: 0.26 }] }, icons: ['🌻', '🌾'], fun: ['🌻', '🌾'] },
  { name: 'Kentucky', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🐎', '🏇'], fun: ['🐎', '🏇'] },
  { name: 'Louisiana', colors: ['#002A86', GOLD, WHITE], flag: { type: 'field', field: '#002A86', seal: WHITE }, icons: ['🎷', '⚜️'], fun: ['🎷', '⚜️'] },
  { name: 'Maine', colors: [NAVY, GOLD, '#3C8D2F'], flag: { type: 'field', field: '#1B3D8F', seal: GOLD, emblems: [{ t: '🌲', x: 0.5, y: 0.5, s: 0.3 }] }, icons: ['🦞', '🌲'], fun: ['🦞', '🌲'] },
  { name: 'Maryland', colors: [GOLD, '#B22234', '#111111'], flag: { type: 'quarters' }, icons: ['🦀', '⚓'], fun: ['🦀'] },
  { name: 'Massachusetts', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: WHITE, seal: '#1B3D8F' }, icons: ['🦞', '⚓'], fun: ['🍂', '⚓'] },
  { name: 'Michigan', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🚗', '🌊'], fun: ['🍒', '🌊'] },
  { name: 'Minnesota', colors: ['#52C9E8', '#0F204B', WHITE], flag: { type: 'v', colors: ['#0F204B', '#52C9E8'], ratio: [1, 2], emblems: [{ t: '✦', c: WHITE, x: 0.17, y: 0.5, s: 0.3 }] }, icons: ['❄️', '🛶'], fun: ['❄️', '🛶', '🐟'] },
  { name: 'Mississippi', colors: [RED, NAVY, GOLD], flag: { type: 'v', colors: [RED, GOLD, NAVY, GOLD, RED], ratio: [3, 0.4, 10, 0.4, 3], emblems: [{ t: '✿', c: WHITE, x: 0.5, y: 0.5, s: 0.42 }] }, icons: ['🎸', '🌼'], fun: ['🎸', '🌼'] },
  { name: 'Missouri', colors: [RED, NAVY, WHITE], flag: { type: 'h', colors: [RED, WHITE, NAVY], seal: WHITE }, icons: ['🌉', '⚾'], fun: ['⚾', '🌉'] },
  { name: 'Montana', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🏔️', '🦬'], fun: ['🦬', '🏔️'] },
  { name: 'Nebraska', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🌽', '🌾'], fun: ['🌽', '🌾'] },
  { name: 'Nevada', colors: ['#003DA5', '#C0C0C0', GOLD], flag: { type: 'field', field: '#003DA5', emblems: [{ t: '★', c: '#E0E0E0', x: 0.16, y: 0.22, s: 0.26 }] }, icons: ['🎰', '🏜️'], fun: ['✨', '🎰'] },
  { name: 'New Hampshire', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🍁', '🏔️'], fun: ['🍁'] },
  { name: 'New Jersey', colors: ['#E8C48E', '#1B3D8F', WHITE], flag: { type: 'field', field: '#E8C48E', seal: '#1B3D8F' }, icons: ['🍅', '🎡'], fun: ['🍅', '🌊'] },
  { name: 'New Mexico', colors: [GOLD, RED, WHITE], flag: { type: 'field', field: GOLD, emblems: [{ t: '☀', c: RED, x: 0.5, y: 0.5, s: 0.8 }] }, icons: ['🌶️', '🎈'], fun: ['🌶️', '🎈'] },
  { name: 'New York', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🗽', '🍎'], fun: ['🍎', '🚕'] },
  { name: 'North Carolina', colors: [RED, NAVY, WHITE], flag: { type: 'hoist', band: NAVY, bw: 0.33, star: WHITE, colors: [RED, WHITE] }, icons: ['✈️', '🏖️'], fun: ['✈️', '🌲'] },
  { name: 'North Dakota', colors: [NAVY, GOLD, RED], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🌾', '🦬'], fun: ['🌾'] },
  { name: 'Ohio', colors: [RED, NAVY, WHITE], flag: { type: 'pennant' }, icons: ['🌰', '✈️'], fun: ['🌰', '✈️'] },
  { name: 'Oklahoma', colors: ['#4B9CD3', '#E8C48E', WHITE], flag: { type: 'field', field: '#4B9CD3', seal: '#E8C48E' }, icons: ['🤠', '🌪️'], fun: ['🌾', '🌪️'] },
  { name: 'Oregon', colors: ['#002868', GOLD, WHITE], flag: { type: 'field', field: '#002868', seal: GOLD }, icons: ['🌲', '🦫'], fun: ['🌲', '🌧️'] },
  { name: 'Pennsylvania', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🔔', '🥨'], fun: ['🥨', '🔔'] },
  { name: 'Rhode Island', colors: [GOLD, NAVY, WHITE], flag: { type: 'field', field: WHITE, emblems: [{ t: '⚓', c: '#D4A017', x: 0.5, y: 0.48, s: 0.5 }] }, icons: ['⚓', '⛵'], fun: ['⚓', '⛵'] },
  { name: 'South Carolina', colors: ['#003DA5', WHITE, '#3C8D2F'], flag: { type: 'field', field: '#003DA5', emblems: [{ t: '☾', c: WHITE, x: 0.16, y: 0.2, s: 0.24 }, { t: '🌴', x: 0.5, y: 0.52, s: 0.48 }] }, icons: ['🌴', '🌙'], fun: ['🌴', '🌙'] },
  { name: 'South Dakota', colors: ['#4B9CD3', GOLD, WHITE], flag: { type: 'field', field: '#4B9CD3', seal: GOLD }, icons: ['🗿', '🦬'], fun: ['🦬', '🗿'] },
  { name: 'Tennessee', colors: [RED, NAVY, WHITE], flag: { type: 'field', field: RED, seal: NAVY, emblems: [{ t: '★', c: WHITE, x: 0.5, y: 0.36, s: 0.16 }, { t: '★', c: WHITE, x: 0.42, y: 0.58, s: 0.16 }, { t: '★', c: WHITE, x: 0.58, y: 0.58, s: 0.16 }] }, icons: ['🎸', '🎶'], fun: ['🎸', '🎶'] },
  { name: 'Texas', colors: [RED, NAVY, WHITE], flag: { type: 'hoist', band: '#002868', bw: 0.33, star: WHITE, colors: [WHITE, RED] }, icons: ['🤠', '🌵'], fun: ['🤠', '⭐', '🌵'] },
  { name: 'Utah', colors: [NAVY, RED, GOLD], flag: { type: 'h', colors: [WHITE, NAVY, RED], ratio: [2, 1, 1], emblems: [{ t: '🐝', x: 0.5, y: 0.32, s: 0.34 }] }, icons: ['🏔️', '🐝'], fun: ['🐝', '❄️'] },
  { name: 'Vermont', colors: ['#3C8D2F', NAVY, GOLD], flag: { type: 'field', field: '#1B3D8F', seal: '#3C8D2F' }, icons: ['🍁', '🐄'], fun: ['🍁', '🧀'] },
  { name: 'Virginia', colors: [NAVY, WHITE, GOLD], flag: { type: 'field', field: '#1B3D8F', seal: WHITE }, icons: ['🏛️', '🌸'], fun: ['🌸', '🍂'] },
  { name: 'Washington', colors: ['#00664F', GOLD, WHITE], flag: { type: 'field', field: '#00664F', seal: GOLD }, icons: ['🌲', '☕'], fun: ['🌧️', '🌲', '🍎'] },
  { name: 'West Virginia', colors: [NAVY, GOLD, WHITE], flag: { type: 'border', field: WHITE, borders: ['#1B3D8F'], seal: GOLD }, icons: ['⛰️', '🦌'], fun: ['⛰️', '🍂'] },
  { name: 'Wisconsin', colors: [NAVY, GOLD, WHITE], flag: { type: 'field', field: '#1B3D8F', seal: GOLD }, icons: ['🧀', '🐄'], fun: ['🧀', '🐄'] },
  { name: 'Wyoming', colors: [NAVY, RED, WHITE], flag: { type: 'border', field: '#002868', borders: [RED, WHITE], emblems: [{ t: '🦬', x: 0.5, y: 0.5, s: 0.45 }] }, icons: ['🦬', '🤠'], fun: ['🦬'] }
];

// Countries. The list follows U.S. News & World Report's Best Countries ranking (see the README).
export const COUNTRIES = [
  { name: 'United States', colors: ['#B22234', '#3C3B6E', WHITE], flag: { type: 'canton', stripes: Array.from({ length: 13 }, (_, i) => (i % 2 ? WHITE : '#B22234')), canton: '#3C3B6E', cw: 0.4, ch: 7 / 13, stars: 50, starColor: WHITE }, icons: ['🇺🇸', '🦅'], fun: ['⭐', '🦅', '🗽'] },
  { name: 'Japan', colors: ['#BC002D', WHITE, '#E6E6E6'], flag: { type: 'disc', field: WHITE, disc: '#BC002D' }, icons: ['🇯🇵', '🗻'], fun: ['🌸', '🗻', '🍣'] },
  { name: 'Canada', colors: ['#D80621', WHITE, '#FF6B6B'], flag: { type: 'v', colors: ['#D80621', WHITE, '#D80621'], ratio: [1, 2, 1], emblems: [{ t: '🍁', x: 0.5, y: 0.52, s: 0.6 }] }, icons: ['🇨🇦', '🍁'], fun: ['🍁', '🦫', '🏒'] },
  { name: 'China', colors: ['#EE1C25', '#FFDE00', '#FFB300'], flag: { type: 'field', field: '#EE1C25', emblems: [
    { t: '★', c: '#FFDE00', x: 0.17, y: 0.27, s: 0.34 }, { t: '★', c: '#FFDE00', x: 0.33, y: 0.1, s: 0.11 }, { t: '★', c: '#FFDE00', x: 0.4, y: 0.2, s: 0.11 },
    { t: '★', c: '#FFDE00', x: 0.4, y: 0.35, s: 0.11 }, { t: '★', c: '#FFDE00', x: 0.33, y: 0.45, s: 0.11 }] }, icons: ['🇨🇳', '🐉'], fun: ['🏮', '🐉', '🐼'] }
];

// ---- Palette: dark background from the flag's darkest color, the main color lifted until it reads ----
const hex = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : [255, 255, 255]; };
const toHex = (rgb) => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (c) => {
  const [r, g, b] = hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const isWhite = (c) => lum(c) > 0.85;
// Brighten a color (in HSL, keeping its hue and most of its saturation) until it stands out on a dark background
function lift(c, minL = 0.52) {
  let [r, g, b] = hex(c).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (l >= minL) return c;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  const L = minL, S = Math.min(0.8, sat * 0.95), C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((hue / 60) % 2 - 1)), m = L - C / 2;
  const [r1, g1, b1] = hue < 60 ? [C, X, 0] : hue < 120 ? [X, C, 0] : hue < 180 ? [0, C, X] : hue < 240 ? [0, X, C] : hue < 300 ? [X, 0, C] : [C, 0, X];
  return toHex([r1 + m, g1 + m, b1 + m].map(v => v * 255));
}
const isRed = (c) => { const [r, g, b] = hex(c); return r > 150 && g < 110 && b < 110; };

export function placePalette(colors) {
  const strong = colors.filter(c => !isWhite(c));
  const main = strong[0] || colors[0];
  const darkest = [...strong].sort((a, b) => lum(a) - lum(b))[0] || '#0A1020';
  const background = mix(darkest, '#04060C', 0.84);
  const primary = lift(main);
  const secondary = colors[1] || main;
  // The accent: the flag's other strong color if it has one (gold, green...), else white
  const other = colors.slice(1).find(c => !isWhite(c) && c !== main && lum(c) > 0.12) || colors.slice(1).find(c => !isWhite(c) && c !== main);
  const accent = other ? lift(other, 0.6) : '#FFFFFF';
  const text = mix('#FFFFFF', main, 0.06);
  const danger = isRed(main) ? '#FFD23F' : '#FF4D4D';
  return { primary, secondary, background, accent, text, danger };
}

// Theme rows in the same shape as init-db's THEMES: [name, category, primary, secondary, background, accent, text, danger]
export const PLACE_THEMES = [
  ...US_STATES.map(p => ['US States', p]),
  ...COUNTRIES.map(p => ['Countries', p])
].map(([category, p]) => {
  const c = placePalette(p.colors);
  return [p.name, category, c.primary, c.secondary, c.background, c.accent, c.text, c.danger];
});

// What the page needs to draw a place: its flag, title icons and fun things, by theme name
export const PLACE_EXTRAS = Object.fromEntries([...US_STATES, ...COUNTRIES].map(p => [p.name, { flag: p.flag, icons: p.icons, fun: p.fun }]));
