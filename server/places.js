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
// `shapes`: extra shapes drawn in order on top, each with a color `c` (x and widths are fractions of the
//   width; y, heights and radii fractions of the height):
//   {r: [x, y, w, h]} box   {p: [x1, y1, x2, y2, ...]} polygon   {o: [x, y, r]} circle   {l: [x1, y1, x2, y2], w} line
//   {s: [x, y, r], n: points, rot} star   {cr: [x, y, r, x2, y2, r2]} crescent (the first circle less the second)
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

// Countries, in the order of U.S. News & World Report's Best Countries ranking (see the README); `rank` is
// the place in that list. Flags are simplified: the shapes and colors, without fine detail or writing.
// A flag here is 1.6 times as wide as it is tall, so for a round shape x is a fraction of the width and
// the radius a fraction of the height.
const h = (...colors) => ({ type: 'h', colors });
const v = (...colors) => ({ type: 'v', colors });
const plus = (flag, ...shapes) => ({ ...flag, shapes: [...(flag.shapes || []), ...shapes] });
// Scandinavian cross, with an optional inner cross
const nordic = (field, cross, inner) => ({ type: 'field', field, shapes: [
  { r: [0.28, 0, 0.14, 1], c: cross }, { r: [0, 0.39, 1, 0.22], c: cross },
  ...(inner ? [{ r: [0.31, 0, 0.08, 1], c: inner }, { r: [0, 0.445, 1, 0.11], c: inner }] : [])] });
// A triangle at the hoist reaching `depth` across
const tri = (c, depth = 0.45) => ({ p: [0, 0, depth, 0.5, 0, 1], c });
// The serrated white band at the hoist (Qatar, Bahrain)
const serrated = (to, teeth, c = WHITE) => {
  const pts = [0, 0];
  for (let i = 0; i <= teeth * 2; i++) pts.push(i % 2 ? to + 0.1 : to, i / (teeth * 2));
  return { p: [...pts, 0, 1], c };
};
// Five stars in a ring around x, y
const ring5 = (x, y, rr, r, c) => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return { s: [x + (Math.cos(a) * rr) / 1.6, y + Math.sin(a) * rr, r], c };
});
const C = (name, rank, region, colors, flag, icons, fun) => ({ name, rank, region, colors, flag, icons, fun });

export const COUNTRIES = [
  C('Switzerland', 1, 'Europe', ['#DA291C', WHITE], { type: 'field', field: '#DA291C', shapes: [{ r: [0.44, 0.2, 0.12, 0.6], c: WHITE }, { r: [0.31, 0.4, 0.38, 0.2], c: WHITE }] }, ['🇨🇭', '🏔️'], ['🧀', '🍫', '⌚']),
  C('Denmark', 2, 'Europe', ['#C8102E', WHITE], nordic('#C8102E', WHITE), ['🇩🇰', '🧱'], ['🧱', '🥐', '🚲']),
  C('Sweden', 3, 'Europe', ['#006AA7', '#FECC02'], nordic('#006AA7', '#FECC02'), ['🇸🇪', '👑'], ['🫐', '🦌', '❄️']),
  C('Germany', 4, 'Europe', ['#DD0000', '#FFCE00', '#000000'], h('#000000', '#DD0000', '#FFCE00'), ['🇩🇪', '🏰'], ['🥨', '🏰', '🚗']),
  C('Netherlands', 5, 'Europe', ['#21468B', '#FF7F00', '#AE1C28'], h('#AE1C28', WHITE, '#21468B'), ['🇳🇱', '🌷'], ['🌷', '🚲', '🧀']),
  C('Norway', 6, 'Europe', ['#BA0C2F', '#00205B', WHITE], nordic('#BA0C2F', WHITE, '#00205B'), ['🇳🇴', '🏔️'], ['❄️', '🐟', '⛷️']),
  C('United Kingdom', 7, 'Europe', ['#C8102E', '#012169', WHITE], { type: 'canton', stripes: ['#012169'], union: true, cw: 1, ch: 1 }, ['🇬🇧', '💂'], ['☕', '☂️', '👑']),
  C('Finland', 8, 'Europe', ['#002F6C', WHITE, '#6CACE4'], nordic(WHITE, '#002F6C'), ['🇫🇮', '🦌'], ['❄️', '🌲', '🦌']),
  C('Luxembourg', 9, 'Europe', ['#51ADDA', '#EA141D', WHITE], h('#EA141D', WHITE, '#51ADDA'), ['🇱🇺', '🏰'], ['🏰', '🌲', '🏦']),
  C('Austria', 10, 'Europe', ['#C8102E', WHITE, '#D4AF37'], h('#C8102E', WHITE, '#C8102E'), ['🇦🇹', '🎻'], ['🎻', '🏔️', '🎿']),
  C('Belgium', 11, 'Europe', ['#EF3340', '#FDDA24', '#000000'], v('#000000', '#FDDA24', '#EF3340'), ['🇧🇪', '🍫'], ['🍫', '🧇', '🍟']),
  C('France', 12, 'Europe', ['#002395', '#ED2939', WHITE], v('#002395', WHITE, '#ED2939'), ['🇫🇷', '🗼'], ['🥐', '🥖', '🧀']),
  C('Ireland', 13, 'Europe', ['#169B62', '#FF883E', WHITE], v('#169B62', WHITE, '#FF883E'), ['🇮🇪', '☘️'], ['☘️', '🌈', '🐑']),
  C('Australia', 14, 'Oceania', ['#00008B', '#E4002B', WHITE], { type: 'canton', stripes: ['#00008B'], union: true, cw: 0.5, ch: 0.5, shapes: [
    { s: [0.25, 0.76, 0.13], n: 7 }, { s: [0.76, 0.84, 0.07], n: 7 }, { s: [0.63, 0.46, 0.07], n: 7 }, { s: [0.76, 0.16, 0.07], n: 7 }, { s: [0.88, 0.4, 0.07], n: 7 }, { s: [0.81, 0.56, 0.04] }] },
    ['🇦🇺', '🦘'], ['🦘', '🐨', '🏄']),
  C('Iceland', 15, 'Europe', ['#02529C', '#DC1E35', WHITE], nordic('#02529C', WHITE, '#DC1E35'), ['🇮🇸', '🌋'], ['🌋', '❄️', '🐋']),
  C('Singapore', 16, 'Asia', ['#EF3340', WHITE], plus(h('#EF3340', WHITE), { cr: [0.16, 0.25, 0.17, 0.2, 0.25, 0.155], c: WHITE }, ...ring5(0.3, 0.25, 0.1, 0.04, WHITE)), ['🇸🇬', '🦁'], ['🌺', '🦁', '🍜']),
  C('Japan', 17, 'Asia', ['#BC002D', WHITE, '#E6E6E6'], { type: 'disc', field: WHITE, disc: '#BC002D' }, ['🇯🇵', '🗻'], ['🌸', '🗻', '🍣']),
  C('United States', 18, 'Americas', ['#B22234', '#3C3B6E', WHITE], { type: 'canton', stripes: Array.from({ length: 13 }, (_, i) => (i % 2 ? WHITE : '#B22234')), canton: '#3C3B6E', cw: 0.4, ch: 7 / 13, stars: 50, starColor: WHITE }, ['🇺🇸', '🦅'], ['⭐', '🦅', '🗽']),
  C('Canada', 19, 'Americas', ['#D80621', WHITE, '#FF6B6B'], { type: 'v', colors: ['#D80621', WHITE, '#D80621'], ratio: [1, 2, 1], emblems: [{ t: '🍁', x: 0.5, y: 0.52, s: 0.6 }] }, ['🇨🇦', '🍁'], ['🍁', '🦫', '🏒']),
  C('South Korea', 20, 'Asia', ['#CD2E3A', '#0047A0', WHITE], { type: 'field', field: WHITE, shapes: [
    { o: [0.5, 0.5, 0.25], c: '#0047A0' }, { cr: [0.5, 0.5, 0.25, 0.5, 0.75, 0.25], c: '#CD2E3A' }, { o: [0.42, 0.5, 0.125], c: '#CD2E3A' }, { o: [0.58, 0.5, 0.125], c: '#0047A0' }],
    emblems: [{ t: '☰', c: '#000000', x: 0.15, y: 0.22, s: 0.24 }, { t: '☵', c: '#000000', x: 0.85, y: 0.78, s: 0.24 }, { t: '☲', c: '#000000', x: 0.15, y: 0.78, s: 0.24 }, { t: '☷', c: '#000000', x: 0.85, y: 0.22, s: 0.24 }] },
    ['🇰🇷', '🎤'], ['🥢', '🎤', '🌸']),
  C('New Zealand', 21, 'Oceania', ['#012169', '#C8102E', WHITE], { type: 'canton', stripes: ['#012169'], union: true, cw: 0.5, ch: 0.5, shapes: [
    ...[[0.76, 0.8], [0.66, 0.42], [0.76, 0.17], [0.86, 0.38]].flatMap(([x, y]) => [{ s: [x, y, 0.085], c: WHITE }, { s: [x, y, 0.06], c: '#C8102E' }])] }, ['🇳🇿', '🥝'], ['🥝', '🐑', '🏉']),
  C('Czech Republic', 22, 'Europe', ['#11457E', '#D7141A', WHITE], plus(h(WHITE, '#D7141A'), tri('#11457E', 0.5)), ['🇨🇿', '🏰'], ['🏰', '🎻', '🌉']),
  C('Spain', 23, 'Europe', ['#AA151B', '#F1BF00', WHITE], { type: 'h', colors: ['#AA151B', '#F1BF00', '#AA151B'], ratio: [1, 2, 1], shapes: [{ o: [0.32, 0.5, 0.17], c: '#AA151B' }, { o: [0.32, 0.5, 0.11], c: '#F1BF00' }, { r: [0.3, 0.34, 0.04, 0.32], c: '#AA151B' }] }, ['🇪🇸', '💃'], ['🥘', '💃', '☀️']),
  C('Italy', 24, 'Europe', ['#009246', '#CE2B37', WHITE], v('#009246', WHITE, '#CE2B37'), ['🇮🇹', '🍕'], ['🍕', '🍝', '🛵']),
  C('Slovenia', 25, 'Europe', ['#005DA4', '#ED1C24', WHITE], plus(h(WHITE, '#005DA4', '#ED1C24'), { p: [0.18, 0.18, 0.36, 0.18, 0.36, 0.5, 0.27, 0.66, 0.18, 0.5], c: '#ED1C24' }, { p: [0.19, 0.2, 0.35, 0.2, 0.35, 0.49, 0.27, 0.63, 0.19, 0.49], c: '#005DA4' }, { p: [0.2, 0.48, 0.27, 0.3, 0.34, 0.48], c: WHITE }), ['🇸🇮', '🏔️'], ['🏔️', '🐝', '🌲']),
  C('Israel', 26, 'Middle East', ['#0038B8', WHITE, '#9BB8FF'], { type: 'field', field: WHITE, shapes: [{ r: [0, 0.1, 1, 0.14], c: '#0038B8' }, { r: [0, 0.76, 1, 0.14], c: '#0038B8' },
    { p: [0.5, 0.29, 0.6, 0.6, 0.4, 0.6], c: '#0038B8' }, { p: [0.5, 0.71, 0.6, 0.4, 0.4, 0.4], c: '#0038B8' },
    { p: [0.5, 0.37, 0.56, 0.42, 0.56, 0.58, 0.5, 0.63, 0.44, 0.58, 0.44, 0.42], c: WHITE }] }, ['🇮🇱', '🌊'], ['🍊', '🌴', '🐪']),
  C('Lithuania', 27, 'Europe', ['#006A44', '#FDB913', '#C1272D'], h('#FDB913', '#006A44', '#C1272D'), ['🇱🇹', '🏀'], ['🏀', '🌲', '🍯']),
  C('Portugal', 28, 'Europe', ['#DA291C', '#046A38', '#FFE900'], { type: 'v', colors: ['#046A38', '#DA291C'], ratio: [2, 3], shapes: [{ o: [0.4, 0.5, 0.22], c: '#FFE900' }, { o: [0.4, 0.5, 0.14], c: '#DA291C' }, { r: [0.37, 0.38, 0.06, 0.24], c: WHITE }] }, ['🇵🇹', '⛵'], ['⛵', '🐟', '🌊']),
  C('Poland', 29, 'Europe', ['#DC143C', WHITE], h(WHITE, '#DC143C'), ['🇵🇱', '🦅'], ['🥟', '🦅', '🌲']),
  C('Estonia', 30, 'Europe', ['#0072CE', '#000000', WHITE], h('#0072CE', '#000000', WHITE), ['🇪🇪', '💻'], ['🌲', '💻', '❄️']),
  C('Hungary', 31, 'Europe', ['#CE2939', '#477050', WHITE], h('#CE2939', WHITE, '#477050'), ['🇭🇺', '🏛️'], ['🌶️', '🏰', '♨️']),
  C('Latvia', 32, 'Europe', ['#9E3039', WHITE, '#D9A0A5'], { type: 'h', colors: ['#9E3039', WHITE, '#9E3039'], ratio: [2, 1, 2] }, ['🇱🇻', '🌲'], ['🌲', '🌼', '🏖️']),
  C('Malta', 33, 'Europe', ['#CF142B', WHITE, '#C0C0C0'], plus(v(WHITE, '#CF142B'), { r: [0.1, 0.08, 0.04, 0.26], c: '#A7A7A7' }, { r: [0.04, 0.18, 0.16, 0.07], c: '#A7A7A7' }), ['🇲🇹', '⛵'], ['⛵', '☀️', '🏛️']),
  C('Croatia', 34, 'Europe', ['#FF0000', '#171796', WHITE], plus(h('#FF0000', WHITE, '#171796'),
    ...Array.from({ length: 30 }, (_, i) => ({ r: [0.42 + (i % 5) * 0.032, 0.26 + Math.floor(i / 5) * 0.075, 0.032, 0.075], c: ((i % 5) + Math.floor(i / 5)) % 2 ? WHITE : '#FF0000' }))), ['🇭🇷', '⛵'], ['🐕', '⛵', '🌊']),
  C('Slovakia', 35, 'Europe', ['#0B4EA2', '#EE1C25', WHITE], plus(h(WHITE, '#0B4EA2', '#EE1C25'), { p: [0.2, 0.2, 0.42, 0.2, 0.42, 0.56, 0.31, 0.76, 0.2, 0.56], c: WHITE }, { p: [0.215, 0.23, 0.405, 0.23, 0.405, 0.55, 0.31, 0.72, 0.215, 0.55], c: '#EE1C25' },
    { r: [0.3, 0.28, 0.022, 0.32], c: WHITE }, { r: [0.27, 0.34, 0.08, 0.04], c: WHITE }, { r: [0.255, 0.44, 0.11, 0.04], c: WHITE }, { o: [0.31, 0.64, 0.09], c: '#0B4EA2' }), ['🇸🇰', '🏰'], ['🏔️', '🏰', '🌲']),
  C('Greece', 36, 'Europe', ['#0D5EAF', WHITE, '#7FB3E6'], { type: 'canton', stripes: Array.from({ length: 9 }, (_, i) => (i % 2 ? WHITE : '#0D5EAF')), canton: '#0D5EAF', cw: 0.37, ch: 5 / 9, shapes: [{ r: [0, 0.222, 0.37, 0.111], c: WHITE }, { r: [0.15, 0, 0.07, 0.556], c: WHITE }] }, ['🇬🇷', '🏛️'], ['🏛️', '🫒', '🌊']),
  C('Cyprus', 37, 'Europe', ['#D57800', '#4E5B31', WHITE], { type: 'field', field: WHITE, shapes: [{ p: [0.28, 0.46, 0.4, 0.38, 0.55, 0.36, 0.74, 0.26, 0.64, 0.4, 0.68, 0.5, 0.52, 0.56, 0.36, 0.56], c: '#D57800' }, { p: [0.36, 0.72, 0.5, 0.66, 0.64, 0.72, 0.5, 0.76], c: '#4E5B31' }] }, ['🇨🇾', '🏖️'], ['☀️', '🫒', '🏖️']),
  C('United Arab Emirates', 38, 'Middle East', ['#00732F', '#FF0000', '#000000'], { type: 'hoist', band: '#FF0000', bw: 0.25, colors: ['#00732F', WHITE, '#000000'] }, ['🇦🇪', '🏙️'], ['🐪', '🏙️', '☀️']),
  C('Bulgaria', 39, 'Europe', ['#00966E', '#D62612', WHITE], h(WHITE, '#00966E', '#D62612'), ['🇧🇬', '🌹'], ['🌹', '🏔️', '🍯']),
  C('Romania', 40, 'Europe', ['#002B7F', '#FCD116', '#CE1126'], v('#002B7F', '#FCD116', '#CE1126'), ['🇷🇴', '🏰'], ['🏰', '🦇', '🌲']),
  C('Malaysia', 41, 'Asia', ['#CC0001', '#010066', '#FFCC00'], { type: 'canton', stripes: Array.from({ length: 14 }, (_, i) => (i % 2 ? WHITE : '#CC0001')), canton: '#010066', cw: 0.5, ch: 8 / 14, shapes: [{ cr: [0.18, 0.285, 0.2, 0.215, 0.285, 0.17], c: '#FFCC00' }, { s: [0.34, 0.285, 0.15], n: 14, c: '#FFCC00' }] }, ['🇲🇾', '🌴'], ['🌴', '🐒', '🌺']),
  C('China', 42, 'Asia', ['#EE1C25', '#FFDE00', '#FFB300'], { type: 'field', field: '#EE1C25', emblems: [
    { t: '★', c: '#FFDE00', x: 0.17, y: 0.27, s: 0.34 }, { t: '★', c: '#FFDE00', x: 0.33, y: 0.1, s: 0.11 }, { t: '★', c: '#FFDE00', x: 0.4, y: 0.2, s: 0.11 },
    { t: '★', c: '#FFDE00', x: 0.4, y: 0.35, s: 0.11 }, { t: '★', c: '#FFDE00', x: 0.33, y: 0.45, s: 0.11 }] }, ['🇨🇳', '🐉'], ['🏮', '🐉', '🐼']),
  C('Chile', 43, 'Americas', ['#D52B1E', '#0039A6', WHITE], plus(h(WHITE, '#D52B1E'), { r: [0, 0, 0.33, 0.5], c: '#0039A6' }, { s: [0.165, 0.25, 0.15], c: WHITE }), ['🇨🇱', '🏔️'], ['🏔️', '🌶️', '🐧']),
  C('Costa Rica', 44, 'Americas', ['#CE1126', '#002B7F', WHITE], { type: 'h', colors: ['#002B7F', WHITE, '#CE1126', WHITE, '#002B7F'], ratio: [1, 1, 2, 1, 1] }, ['🇨🇷', '🦥'], ['🦥', '🌋', '🦜']),
  C('Uruguay', 45, 'Americas', ['#0038A8', '#FCD116', WHITE], { type: 'canton', stripes: Array.from({ length: 9 }, (_, i) => (i % 2 ? '#0038A8' : WHITE)), canton: WHITE, cw: 0.37, ch: 5 / 9, shapes: [{ s: [0.185, 0.278, 0.22], n: 16, c: '#FCD116' }, { o: [0.185, 0.278, 0.11], c: '#FCD116' }] }, ['🇺🇾', '⚽'], ['⚽', '☀️', '🧉']),
  C('Thailand', 46, 'Asia', ['#A51931', '#2D2A4A', WHITE], { type: 'h', colors: ['#A51931', WHITE, '#2D2A4A', WHITE, '#A51931'], ratio: [1, 1, 2, 1, 1] }, ['🇹🇭', '🐘'], ['🐘', '🛕', '🌶️']),
  C('Qatar', 47, 'Middle East', ['#8A1538', WHITE, '#C77A93'], { type: 'field', field: '#8A1538', shapes: [serrated(0.26, 9)] }, ['🇶🇦', '🐪'], ['🐪', '⚽', '🏙️']),
  C('Serbia', 48, 'Europe', ['#C6363C', '#0C4076', WHITE], plus(h('#C6363C', '#0C4076', WHITE), { p: [0.24, 0.2, 0.42, 0.2, 0.42, 0.58, 0.33, 0.74, 0.24, 0.58], c: '#C6363C' }, { r: [0.315, 0.28, 0.03, 0.36], c: WHITE }, { r: [0.27, 0.4, 0.12, 0.06], c: WHITE }, { p: [0.26, 0.13, 0.4, 0.13, 0.38, 0.2, 0.28, 0.2], c: '#D4AF37' }), ['🇷🇸', '🎾'], ['🎾', '🏰', '🌲']),
  C('Seychelles', 49, 'Africa', ['#003F87', '#FCD856', '#D62828'], { type: 'field', field: '#007A3D', shapes: [
    { p: [0, 1, 0, 0, 0.33, 0], c: '#003F87' }, { p: [0, 1, 0.33, 0, 0.67, 0], c: '#FCD856' }, { p: [0, 1, 0.67, 0, 1, 0, 1, 0.33], c: '#D62828' }, { p: [0, 1, 1, 0.33, 1, 0.67], c: WHITE }] }, ['🇸🇨', '🏝️'], ['🐢', '🏝️', '🐠']),
  C('Brazil', 50, 'Americas', ['#009C3B', '#FFDF00', '#002776'], { type: 'diamond', field: '#009C3B', diamond: '#FFDF00', shapes: [{ o: [0.5, 0.5, 0.23], c: '#002776' }, { l: [0.36, 0.44, 0.64, 0.54], c: WHITE, w: 0.05 }] }, ['🇧🇷', '⚽'], ['⚽', '🦜', '🏖️']),
  C('Saudi Arabia', 51, 'Middle East', ['#006C35', WHITE], { type: 'field', field: '#006C35', shapes: [{ r: [0.27, 0.66, 0.46, 0.04], c: WHITE }, { p: [0.73, 0.62, 0.78, 0.68, 0.73, 0.7], c: WHITE }] }, ['🇸🇦', '🌴'], ['🐪', '🌴', '🏜️']),
  C('Turkey', 52, 'Europe', ['#E30A17', WHITE, '#FF9AA0'], { type: 'field', field: '#E30A17', shapes: [{ cr: [0.36, 0.5, 0.25, 0.4, 0.5, 0.2], c: WHITE }, { s: [0.56, 0.5, 0.12], c: WHITE, rot: -0.32 }] }, ['🇹🇷', '🕌'], ['🧿', '☕', '🍬']),
  C('Kazakhstan', 53, 'Asia', ['#00AFCA', '#FEC50C', WHITE], { type: 'field', field: '#00AFCA', shapes: [{ s: [0.52, 0.42, 0.26], n: 32, c: '#FEC50C' }, { o: [0.52, 0.42, 0.14], c: '#FEC50C' }, { p: [0.38, 0.66, 0.52, 0.58, 0.66, 0.66, 0.52, 0.7], c: '#FEC50C' }, { r: [0.04, 0, 0.05, 1], c: '#FEC50C' }] }, ['🇰🇿', '🦅'], ['🐎', '🍎', '🚀']),
  C('Albania', 54, 'Europe', ['#E41E20', '#000000', WHITE], { type: 'field', field: '#E41E20', shapes: [{ p: [0.5, 0.24, 0.6, 0.3, 0.7, 0.2, 0.67, 0.46, 0.56, 0.55, 0.59, 0.78, 0.5, 0.7, 0.41, 0.78, 0.44, 0.55, 0.33, 0.46, 0.3, 0.2, 0.4, 0.3], c: '#000000' }] }, ['🇦🇱', '🦅'], ['🦅', '🏔️', '🏖️']),
  C('Georgia (Country)', 55, 'Europe', ['#FF0000', WHITE, '#FFB3B3'], { type: 'field', field: WHITE, shapes: [
    { r: [0.45, 0, 0.1, 1], c: '#FF0000' }, { r: [0, 0.42, 1, 0.16], c: '#FF0000' },
    ...[[0.22, 0.21], [0.78, 0.21], [0.22, 0.79], [0.78, 0.79]].flatMap(([x, y]) => [{ r: [x - 0.015, y - 0.1, 0.03, 0.2], c: '#FF0000' }, { r: [x - 0.06, y - 0.024, 0.12, 0.048], c: '#FF0000' }])] }, ['🇬🇪', '🍇'], ['🍇', '🏔️', '🥟']),
  C('Russia', 56, 'Europe', ['#0039A6', '#D52B1E', WHITE], h(WHITE, '#0039A6', '#D52B1E'), ['🇷🇺', '🪆'], ['🪆', '❄️', '🐻']),
  C('Vietnam', 57, 'Asia', ['#DA251D', '#FFFF00', WHITE], { type: 'field', field: '#DA251D', shapes: [{ s: [0.5, 0.52, 0.32], c: '#FFFF00' }] }, ['🇻🇳', '🍜'], ['🍜', '🛵', '🏮']),
  C('Belarus', 58, 'Europe', ['#C8313E', '#4AA657', WHITE], { type: 'h', colors: ['#C8313E', '#4AA657'], ratio: [2, 1], shapes: [{ r: [0, 0, 0.11, 1], c: WHITE },
    ...[0.12, 0.37, 0.62, 0.87].map(y => ({ p: [0.055, y - 0.09, 0.09, y, 0.055, y + 0.09, 0.02, y], c: '#C8313E' }))] }, ['🇧🇾', '🌲'], ['🌲', '🥔', '🦬']),
  C('Oman', 59, 'Middle East', ['#DB161B', '#008000', WHITE], { type: 'hoist', band: '#DB161B', bw: 0.25, colors: [WHITE, '#DB161B', '#008000'], shapes: [{ l: [0.06, 0.08, 0.19, 0.3], c: WHITE, w: 0.035 }, { l: [0.19, 0.08, 0.06, 0.3], c: WHITE, w: 0.035 }, { p: [0.105, 0.12, 0.145, 0.12, 0.155, 0.27, 0.125, 0.31, 0.095, 0.27], c: WHITE }] }, ['🇴🇲', '🐪'], ['🐪', '⛵', '🏜️']),
  C('Argentina', 60, 'Americas', ['#74ACDF', '#F6B40E', WHITE], plus(h('#74ACDF', WHITE, '#74ACDF'), { s: [0.5, 0.5, 0.15], n: 16, c: '#F6B40E' }, { o: [0.5, 0.5, 0.08], c: '#F6B40E' }), ['🇦🇷', '⚽'], ['⚽', '🧉', '🥩']),
  C('Kuwait', 61, 'Middle East', ['#007A3D', '#CE1126', WHITE], plus(h('#007A3D', WHITE, '#CE1126'), { p: [0, 0, 0.25, 0.33, 0.25, 0.67, 0, 1], c: '#000000' }), ['🇰🇼', '🏙️'], ['🐪', '⛵', '☀️']),
  C('Indonesia', 62, 'Asia', ['#FF0000', WHITE], h('#FF0000', WHITE), ['🇮🇩', '🌋'], ['🌋', '🦎', '🌺']),
  C('India', 63, 'Asia', ['#FF9933', '#138808', '#000080'], plus(h('#FF9933', WHITE, '#138808'), { o: [0.5, 0.5, 0.13], c: '#000080' }, { o: [0.5, 0.5, 0.105], c: WHITE }, { s: [0.5, 0.5, 0.105], n: 12, c: '#000080' }, { o: [0.5, 0.5, 0.03], c: '#000080' }), ['🇮🇳', '🐘'], ['🪔', '🐘', '🏏']),
  C('Colombia', 64, 'Americas', ['#FCD116', '#003893', '#CE1126'], { type: 'h', colors: ['#FCD116', '#003893', '#CE1126'], ratio: [2, 1, 1] }, ['🇨🇴', '☕'], ['☕', '🦜', '🌺']),
  C('Mexico', 65, 'Americas', ['#006847', '#CE1126', WHITE], { ...v('#006847', WHITE, '#CE1126'), emblems: [{ t: '🦅', x: 0.5, y: 0.5, s: 0.34 }] }, ['🇲🇽', '🌮'], ['🌮', '🌵', '🪅']),
  C('Panama', 66, 'Americas', ['#DA121A', '#072357', WHITE], { type: 'field', field: WHITE, shapes: [{ r: [0.5, 0, 0.5, 0.5], c: '#DA121A' }, { r: [0, 0.5, 0.5, 0.5], c: '#072357' }, { s: [0.25, 0.25, 0.13], c: '#072357' }, { s: [0.75, 0.75, 0.13], c: '#DA121A' }] }, ['🇵🇦', '🚢'], ['🚢', '🦜', '🌴']),
  C('Bahrain', 67, 'Middle East', ['#CE1126', WHITE, '#F08A96'], { type: 'field', field: '#CE1126', shapes: [serrated(0.24, 5)] }, ['🇧🇭', '🏎️'], ['🦪', '🏎️', '🌴']),
  C('Mongolia', 68, 'Asia', ['#C4272F', '#015197', '#F9CF02'], plus(v('#C4272F', '#015197', '#C4272F'), { o: [0.165, 0.22, 0.06], c: '#F9CF02' }, { cr: [0.165, 0.36, 0.08, 0.165, 0.3, 0.08], c: '#F9CF02' }, { r: [0.12, 0.47, 0.09, 0.05], c: '#F9CF02' }, { r: [0.12, 0.76, 0.09, 0.05], c: '#F9CF02' }, { r: [0.12, 0.47, 0.02, 0.34], c: '#F9CF02' }, { r: [0.19, 0.47, 0.02, 0.34], c: '#F9CF02' }, { o: [0.165, 0.64, 0.055], c: '#F9CF02' }), ['🇲🇳', '🐎'], ['🐎', '🐫', '🏕️']),
  C('Bosnia and Herzegovina', 69, 'Europe', ['#002395', '#FECB00', WHITE], { type: 'field', field: '#002395', shapes: [{ p: [0.27, 0, 0.73, 0, 0.73, 1], c: '#FECB00' },
    ...Array.from({ length: 9 }, (_, i) => { const y = 0.04 + i * 0.115; return { s: [0.27 + 0.46 * y - 0.08, y, 0.055], c: WHITE }; })] }, ['🇧🇦', '🌉'], ['🌉', '☕', '🏔️']),
  C('Armenia', 70, 'Europe', ['#D90012', '#0033A0', '#F2A800'], h('#D90012', '#0033A0', '#F2A800'), ['🇦🇲', '🏔️'], ['🍇', '🏔️', '♟️']),
  C('Ukraine', 71, 'Europe', ['#0057B7', '#FFD700', WHITE], h('#0057B7', '#FFD700'), ['🇺🇦', '🌻'], ['🌻', '🌾', '🥟']),
  C('Jordan', 72, 'Middle East', ['#CE1126', '#007A3D', '#000000'], plus(h('#000000', WHITE, '#007A3D'), tri('#CE1126', 0.5), { s: [0.16, 0.5, 0.085], n: 7, c: WHITE }), ['🇯🇴', '🏜️'], ['🐪', '🏜️', '🏛️']),
  C('Dominican Republic', 73, 'Americas', ['#CE1126', '#002D62', WHITE], { type: 'field', field: WHITE, shapes: [
    { r: [0, 0, 0.44, 0.4], c: '#002D62' }, { r: [0.56, 0, 0.44, 0.4], c: '#CE1126' }, { r: [0, 0.6, 0.44, 0.4], c: '#CE1126' }, { r: [0.56, 0.6, 0.44, 0.4], c: '#002D62' }, { o: [0.5, 0.5, 0.07], c: '#006300' }] }, ['🇩🇴', '⚾'], ['⚾', '🏝️', '🎶']),
  C('Morocco', 74, 'Africa', ['#C1272D', '#006233', WHITE], { type: 'field', field: '#C1272D', shapes: [{ s: [0.5, 0.52, 0.3], c: '#006233' }, { s: [0.5, 0.52, 0.2], c: '#C1272D' }] }, ['🇲🇦', '🐪'], ['🐪', '🫖', '🌴']),
  C('Peru', 75, 'Americas', ['#D91023', WHITE], v('#D91023', WHITE, '#D91023'), ['🇵🇪', '🦙'], ['🦙', '🏔️', '🌽']),
  C('Uzbekistan', 76, 'Asia', ['#0099B5', '#1EB53A', '#CE1126'], { type: 'h', colors: ['#0099B5', WHITE, '#1EB53A'], shapes: [
    { r: [0, 0.32, 1, 0.025], c: '#CE1126' }, { r: [0, 0.655, 1, 0.025], c: '#CE1126' }, { cr: [0.11, 0.16, 0.12, 0.14, 0.16, 0.11], c: WHITE },
    ...[[0.24, 0.24], [0.3, 0.24], [0.36, 0.24], [0.3, 0.15], [0.36, 0.15], [0.36, 0.06]].map(([x, y]) => ({ s: [x, y, 0.035], c: WHITE }))] }, ['🇺🇿', '🕌'], ['🍉', '🕌', '🐫']),
  C('Tunisia', 77, 'Africa', ['#E70013', WHITE], { type: 'field', field: '#E70013', shapes: [{ o: [0.5, 0.5, 0.26], c: WHITE }, { cr: [0.49, 0.5, 0.2, 0.53, 0.5, 0.16], c: '#E70013' }, { s: [0.54, 0.5, 0.1], c: '#E70013', rot: -0.3 }] }, ['🇹🇳', '🏛️'], ['🏛️', '🐪', '🫒']),
  C('Philippines', 78, 'Asia', ['#0038A8', '#CE1126', '#FCD116'], plus(h('#0038A8', '#CE1126'), tri(WHITE, 0.43), { s: [0.14, 0.5, 0.17], n: 8, c: '#FCD116' }, { o: [0.14, 0.5, 0.08], c: '#FCD116' },
    { s: [0.05, 0.12, 0.05], c: '#FCD116' }, { s: [0.05, 0.88, 0.05], c: '#FCD116' }, { s: [0.36, 0.5, 0.05], c: '#FCD116' }), ['🇵🇭', '🏝️'], ['🥭', '🏝️', '🐠']),
  C('Sri Lanka', 79, 'Asia', ['#8D153A', '#FFBE29', '#00534E'], { type: 'field', field: '#FFBE29', shapes: [{ r: [0.04, 0.06, 0.1, 0.88], c: '#00534E' }, { r: [0.14, 0.06, 0.1, 0.88], c: '#F7941D' }, { r: [0.27, 0.06, 0.69, 0.88], c: '#8D153A' }], emblems: [{ t: '🦁', x: 0.62, y: 0.5, s: 0.42 }] }, ['🇱🇰', '🐘'], ['🍵', '🐘', '🌴']),
  C('Egypt', 80, 'Africa', ['#CE1126', '#C09300', '#000000'], plus(h('#CE1126', WHITE, '#000000'), { p: [0.5, 0.36, 0.56, 0.42, 0.55, 0.6, 0.5, 0.64, 0.45, 0.6, 0.44, 0.42], c: '#C09300' }, { p: [0.44, 0.42, 0.36, 0.38, 0.4, 0.5], c: '#C09300' }, { p: [0.56, 0.42, 0.64, 0.38, 0.6, 0.5], c: '#C09300' }), ['🇪🇬', '🐪'], ['🐪', '🔺', '☀️']),
  C('South Africa', 81, 'Africa', ['#007749', '#FFB81C', '#E03C31'], { type: 'field', field: WHITE, shapes: [
    { p: [0.12, 0, 1, 0, 1, 0.31, 0.48, 0.31], c: '#E03C31' }, { p: [0.12, 1, 1, 1, 1, 0.69, 0.48, 0.69], c: '#001489' },
    { l: [-0.02, -0.03, 0.44, 0.5], c: '#007749', w: 0.22 }, { l: [-0.02, 1.03, 0.44, 0.5], c: '#007749', w: 0.22 }, { r: [0.43, 0.39, 0.57, 0.22], c: '#007749' },
    { p: [0, 0.1, 0.36, 0.5, 0, 0.9], c: '#FFB81C' }, { p: [0, 0.2, 0.28, 0.5, 0, 0.8], c: '#000000' }] }, ['🇿🇦', '🦁'], ['🦁', '🦒', '🐘']),
  C('Ecuador', 82, 'Americas', ['#FFDD00', '#034EA2', '#ED1C24'], { type: 'h', colors: ['#FFDD00', '#034EA2', '#ED1C24'], ratio: [2, 1, 1], shapes: [{ o: [0.5, 0.5, 0.15], c: '#C9A227' }, { o: [0.5, 0.5, 0.11], c: '#6CB4E4' }, { p: [0.44, 0.56, 0.5, 0.44, 0.56, 0.56], c: '#3C8D2F' }] }, ['🇪🇨', '🐢'], ['🐢', '🦎', '🌋']),
  C('Paraguay', 83, 'Americas', ['#D52B1E', '#0038A8', WHITE], plus(h('#D52B1E', WHITE, '#0038A8'), { o: [0.5, 0.5, 0.12], c: '#0038A8' }, { o: [0.5, 0.5, 0.095], c: WHITE }, { s: [0.5, 0.5, 0.06], c: '#FCD116' }), ['🇵🇾', '🧉'], ['🧉', '⚽', '🦜']),
  C('El Salvador', 84, 'Americas', ['#0047AB', WHITE, '#FFCC00'], plus(h('#0047AB', WHITE, '#0047AB'), { o: [0.5, 0.5, 0.12], c: '#2F7D32' }, { o: [0.5, 0.5, 0.09], c: WHITE }, { p: [0.45, 0.55, 0.5, 0.44, 0.55, 0.55], c: '#FFCC00' }), ['🇸🇻', '🌋'], ['🌋', '🏄', '☕']),
  C('Guatemala', 85, 'Americas', ['#4997D0', '#2FA84F', WHITE], plus(v('#4997D0', WHITE, '#4997D0'), { o: [0.5, 0.5, 0.15], c: '#3A7D3A' }, { o: [0.5, 0.5, 0.115], c: WHITE }, { o: [0.5, 0.46, 0.05], c: '#2FA84F' }, { r: [0.47, 0.5, 0.06, 0.06], c: '#C9A227' }), ['🇬🇹', '🌋'], ['🌋', '🦜', '☕']),
  C('Iran', 86, 'Middle East', ['#239F40', '#DA0000', WHITE], plus(h('#239F40', WHITE, '#DA0000'), { cr: [0.48, 0.5, 0.11, 0.52, 0.5, 0.09], c: '#DA0000' }, { cr: [0.52, 0.5, 0.11, 0.48, 0.5, 0.09], c: '#DA0000' }, { r: [0.49, 0.38, 0.02, 0.24], c: '#DA0000' }), ['🇮🇷', '🏛️'], ['🌹', '🫖', '🏛️']),
  C('Algeria', 87, 'Africa', ['#006233', '#D21034', WHITE], plus(v('#006233', WHITE), { cr: [0.52, 0.5, 0.25, 0.56, 0.5, 0.2], c: '#D21034' }, { s: [0.6, 0.5, 0.11], c: '#D21034', rot: -0.3 }), ['🇩🇿', '🏜️'], ['🏜️', '🐪', '🌴']),
  C('Bangladesh', 88, 'Asia', ['#006A4E', '#F42A41', WHITE], { type: 'field', field: '#006A4E', shapes: [{ o: [0.45, 0.5, 0.3], c: '#F42A41' }] }, ['🇧🇩', '🐅'], ['🐅', '🌾', '🛶']),
  C('Lebanon', 89, 'Middle East', ['#ED1C24', '#00A651', WHITE], { type: 'h', colors: ['#ED1C24', WHITE, '#ED1C24'], ratio: [1, 2, 1], shapes: [{ p: [0.5, 0.28, 0.6, 0.48, 0.55, 0.48, 0.64, 0.62, 0.36, 0.62, 0.45, 0.48, 0.4, 0.48], c: '#00A651' }, { r: [0.485, 0.62, 0.03, 0.08], c: '#00A651' }] }, ['🇱🇧', '🌲'], ['🌲', '🫒', '🏛️']),
  C('Ghana', 90, 'Africa', ['#006B3F', '#FCD116', '#CE1126'], plus(h('#CE1126', '#FCD116', '#006B3F'), { s: [0.5, 0.52, 0.17], c: '#000000' }), ['🇬🇭', '⭐'], ['🍫', '🥁', '⭐']),
  C('Cambodia', 91, 'Asia', ['#E00025', '#032EA1', WHITE], { type: 'h', colors: ['#032EA1', '#E00025', '#032EA1'], ratio: [1, 2, 1], shapes: [
    { p: [0.34, 0.68, 0.66, 0.68, 0.62, 0.6, 0.38, 0.6], c: WHITE }, { p: [0.46, 0.6, 0.5, 0.33, 0.54, 0.6], c: WHITE }, { p: [0.39, 0.6, 0.42, 0.42, 0.45, 0.6], c: WHITE }, { p: [0.55, 0.6, 0.58, 0.42, 0.61, 0.6], c: WHITE }] }, ['🇰🇭', '🛕'], ['🛕', '🐘', '🌾']),
  C('Kenya', 92, 'Africa', ['#BB0000', '#006600', '#000000'], { type: 'h', colors: ['#000000', WHITE, '#BB0000', WHITE, '#006600'], ratio: [6, 1, 6, 1, 6], shapes: [
    { l: [0.42, 0.12, 0.58, 0.88], c: WHITE, w: 0.03 }, { l: [0.58, 0.12, 0.42, 0.88], c: WHITE, w: 0.03 },
    { p: [0.5, 0.16, 0.57, 0.36, 0.57, 0.64, 0.5, 0.84, 0.43, 0.64, 0.43, 0.36], c: '#000000' }, { p: [0.5, 0.2, 0.53, 0.36, 0.53, 0.64, 0.5, 0.8, 0.47, 0.64, 0.47, 0.36], c: '#BB0000' }] }, ['🇰🇪', '🦁'], ['🦒', '🦓', '🦁']),
  C('Laos', 93, 'Asia', ['#CE1126', '#002868', WHITE], { type: 'h', colors: ['#CE1126', '#002868', '#CE1126'], ratio: [1, 2, 1], shapes: [{ o: [0.5, 0.5, 0.2], c: WHITE }] }, ['🇱🇦', '🐘'], ['🐘', '🏮', '🛶']),
  C('Pakistan', 94, 'Asia', ['#01411C', WHITE, '#8FD19E'], { type: 'field', field: '#01411C', shapes: [{ r: [0, 0, 0.25, 1], c: WHITE }, { cr: [0.6, 0.52, 0.28, 0.65, 0.44, 0.25], c: WHITE }, { s: [0.7, 0.38, 0.09], c: WHITE, rot: 0.3 }] }, ['🇵🇰', '🏏'], ['🏏', '🥭', '🏔️']),
  C('Iraq', 95, 'Middle East', ['#CE1126', '#007A3D', '#000000'], plus(h('#CE1126', WHITE, '#000000'), { r: [0.3, 0.47, 0.4, 0.06], c: '#007A3D' }), ['🇮🇶', '🌴'], ['🌴', '🏛️', '☀️']),
  C('Myanmar', 96, 'Asia', ['#34B233', '#FECB00', '#EA2839'], plus(h('#FECB00', '#34B233', '#EA2839'), { s: [0.5, 0.54, 0.36], c: WHITE }), ['🇲🇲', '🛕'], ['🛕', '🐘', '🏮']),
  C('Zimbabwe', 97, 'Africa', ['#319208', '#FFD200', '#DE2010'], plus(h('#319208', '#FFD200', '#DE2010', '#000000', '#DE2010', '#FFD200', '#319208'), { p: [0, 0, 0.47, 0.5, 0, 1], c: '#000000' }, tri(WHITE, 0.44), { s: [0.12, 0.5, 0.14], c: '#DE2010' }, { o: [0.12, 0.5, 0.05], c: '#FFD200' }), ['🇿🇼', '🦅'], ['🦅', '🐘', '🌊']),
  C('Nigeria', 98, 'Africa', ['#008751', WHITE, '#7FD1A8'], v('#008751', WHITE, '#008751'), ['🇳🇬', '🦅'], ['🥁', '🎶', '🌴']),
  C('Ethiopia', 99, 'Africa', ['#078930', '#FCDD09', '#DA121A'], plus(h('#078930', '#FCDD09', '#DA121A'), { o: [0.5, 0.5, 0.24], c: '#0F47AF' }, { s: [0.5, 0.52, 0.17], c: '#FCDD09' }, { s: [0.5, 0.52, 0.1], c: '#0F47AF' }), ['🇪🇹', '☕'], ['☕', '🦁', '🏔️']),
  C('Angola', 100, 'Africa', ['#CC092F', '#FFCB00', '#000000'], plus(h('#CC092F', '#000000'), { cr: [0.5, 0.5, 0.22, 0.53, 0.44, 0.17], c: '#FFCB00' }, { l: [0.4, 0.7, 0.6, 0.36], c: '#FFCB00', w: 0.06 }, { s: [0.57, 0.34, 0.07], c: '#FFCB00' }), ['🇦🇴', '🌴'], ['🌴', '🦓', '🌊'])
];

// US Census regions, for grouping the states in the theme picker
const STATE_REGIONS = { 'Connecticut': 'Northeast', 'Maine': 'Northeast', 'Massachusetts': 'Northeast', 'New Hampshire': 'Northeast', 'Rhode Island': 'Northeast', 'Vermont': 'Northeast', 'New Jersey': 'Northeast', 'New York': 'Northeast', 'Pennsylvania': 'Northeast', 'Illinois': 'Midwest', 'Indiana': 'Midwest', 'Michigan': 'Midwest', 'Ohio': 'Midwest', 'Wisconsin': 'Midwest', 'Iowa': 'Midwest', 'Kansas': 'Midwest', 'Minnesota': 'Midwest', 'Missouri': 'Midwest', 'Nebraska': 'Midwest', 'North Dakota': 'Midwest', 'South Dakota': 'Midwest', 'Delaware': 'South', 'Florida': 'South', 'Georgia': 'South', 'Maryland': 'South', 'North Carolina': 'South', 'South Carolina': 'South', 'Virginia': 'South', 'West Virginia': 'South', 'Alabama': 'South', 'Kentucky': 'South', 'Mississippi': 'South', 'Tennessee': 'South', 'Arkansas': 'South', 'Louisiana': 'South', 'Oklahoma': 'South', 'Texas': 'South', 'Arizona': 'West', 'Colorado': 'West', 'Idaho': 'West', 'Montana': 'West', 'Nevada': 'West', 'New Mexico': 'West', 'Utah': 'West', 'Wyoming': 'West', 'Alaska': 'West', 'California': 'West', 'Hawaii': 'West', 'Oregon': 'West', 'Washington': 'West' };
for (const st of US_STATES) st.region = STATE_REGIONS[st.name];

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
export const PLACE_EXTRAS = Object.fromEntries([...US_STATES, ...COUNTRIES].map(p => [p.name, { flag: p.flag, icons: p.icons, fun: p.fun, region: p.region, ...(p.rank ? { rank: p.rank } : {}) }]));
