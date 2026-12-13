// Holiday calendar: which holiday (if any) is on, for holiday themes and the Holiday header effect.
// Dates are calendar days in the tracker time zone (the server runs in it). Where two overlap,
// the one listed first wins, so short, specific days beat long windows.
// Lunar New Year, Diwali and Hanukkah move each year and come from the tables below.

const day = (y, m, d) => new Date(y, m - 1, d);
const addDays = (date, n) => { const x = new Date(date); x.setDate(x.getDate() + n); return x; };
const nthWeekday = (y, m, weekday, n) => {
  const first = day(y, m, 1);
  return day(y, m, 1 + ((weekday - first.getDay() + 7) % 7) + (n - 1) * 7);
};
// Western Easter (anonymous Gregorian algorithm)
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), dd = ((h + l - 7 * m + 114) % 31) + 1;
  return day(y, month, dd);
}
const fromTable = (table, y) => (table[y] ? day(y, ...table[y]) : null);
const LUNAR_NEW_YEAR = { 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
const DIWALI = { 2025: [10, 20], 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };
const HANUKKAH = { 2025: [12, 14], 2026: [12, 4], 2027: [12, 24], 2028: [12, 12], 2029: [12, 1], 2030: [12, 20] }; // first candle (evening)

// anchor(y): the holiday's main day in year y. before/after: how many days around it the holiday shows
// (the defaults; admins can change them). For New Year's the anchor is Jan 1 of the following year.
export const HOLIDAYS = [
  { id: 'newyear', name: "New Year's", emoji: '🥂', theme: "New Year's Eve", effect: 'newyear', anchor: (y) => day(y + 1, 1, 1), before: 1, after: 0 },
  { id: 'valentine', name: "Valentine's Day", emoji: '💘', theme: 'Valentine', effect: 'hearts', anchor: (y) => day(y, 2, 14), before: 1, after: 0 },
  { id: 'stpatrick', name: "St. Patrick's Day", emoji: '☘️', theme: 'Lucky Clover', effect: 'shamrocks', anchor: (y) => day(y, 3, 17), before: 1, after: 0 },
  { id: 'earthday', name: 'Earth Day', emoji: '🌍', theme: 'Earth Day', effect: 'sprouts', anchor: (y) => day(y, 4, 22), before: 0, after: 0 },
  { id: 'july4', name: 'Independence Day (US)', emoji: '🎆', theme: 'Independence', effect: 'fireworks', anchor: (y) => day(y, 7, 4), before: 1, after: 0 },
  { id: 'muertos', name: 'Día de los Muertos', emoji: '💀', theme: 'Día de los Muertos', effect: 'marigolds', anchor: (y) => day(y, 11, 1), before: 0, after: 1 },
  { id: 'halloween', name: 'Halloween', emoji: '🎃', theme: 'Halloween', effect: 'pumpkins', anchor: (y) => day(y, 10, 31), before: 7, after: 0 },
  { id: 'thanksgiving', name: 'Thanksgiving (US)', emoji: '🦃', theme: 'Thanksgiving', effect: 'harvest', anchor: (y) => nthWeekday(y, 11, 4, 4), before: 3, after: 1 },
  { id: 'christmas', name: 'Christmas', emoji: '🎄', theme: 'Winter Holiday', effect: 'lights', anchor: (y) => day(y, 12, 25), before: 7, after: 0 },
  { id: 'hanukkah', name: 'Hanukkah', emoji: '🕎', theme: 'Hanukkah', effect: 'menorah', anchor: (y) => fromTable(HANUKKAH, y), before: 0, after: 8, moves: true },
  { id: 'diwali', name: 'Diwali', emoji: '🪔', theme: 'Diwali', effect: 'diyas', anchor: (y) => fromTable(DIWALI, y), before: 2, after: 2, moves: true },
  { id: 'lunar', name: 'Lunar New Year', emoji: '🏮', theme: 'Lunar New Year', effect: 'lanterns', anchor: (y) => fromTable(LUNAR_NEW_YEAR, y), before: 1, after: 2, moves: true },
  { id: 'easter', name: 'Easter', emoji: '🐣', theme: 'Spring Bloom', effect: 'eggs', anchor: (y) => easter(y), before: 2, after: 0, moves: true },
  { id: 'kwanzaa', name: 'Kwanzaa', emoji: '🕯️', theme: 'Kwanzaa', effect: 'kinara', anchor: (y) => day(y, 12, 26), before: 0, after: 6 },
  { id: 'pride', name: 'Pride Month', emoji: '🌈', theme: 'Pride', effect: 'rainbow', anchor: (y) => day(y, 6, 1), before: 0, after: 29 }
];
export const MAX_HOLIDAY_SPREAD = 60; // days before or after the main day

// Saved date changes: {id: [before, after]}, from the global_settings.holiday_dates JSON
export const parseHolidayDates = (raw) => {
  let obj = {};
  try { obj = JSON.parse(raw || '{}') || {}; } catch { obj = {}; }
  const out = {};
  for (const h of HOLIDAYS) {
    const v = obj[h.id];
    if (Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0 && n <= MAX_HOLIDAY_SPREAD)) out[h.id] = v;
  }
  return out;
};
const spread = (h, dates) => dates?.[h.id] || [h.before, h.after];
const rangeOf = (h, y, dates) => {
  const a = h.anchor(y);
  if (!a) return null;
  const [before, after] = spread(h, dates);
  return [addDays(a, -before), addDays(a, after)];
};

export const HOLIDAY_IDS = HOLIDAYS.map(h => h.id);

const dateOnly = (d) => day(d.getFullYear(), d.getMonth() + 1, d.getDate());
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The holiday's range that contains `today`, or the next one after it
function occurrence(h, today, dates) {
  for (const y of [today.getFullYear() - 2, today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]) {
    const r = rangeOf(h, y, dates);
    if (r && today <= r[1]) return { r, anchor: h.anchor(y) };
  }
  return null;
}

// Saved list of switched-on holidays: null/empty means all of them
export const parseHolidaySet = (raw) => {
  if (raw == null || raw === '') return HOLIDAY_IDS;
  return String(raw).split(',').map(s => s.trim()).filter(id => HOLIDAY_IDS.includes(id));
};

const shape = (h, o, today) => {
  const out = { id: h.id, name: h.name, emoji: h.emoji, theme: h.theme, effect: h.effect, start: ymd(o.r[0]), end: ymd(o.r[1]) };
  // Which night/day of the holiday it is, counted from its main day (the menorah and kinara light that many candles)
  const n = Math.round((dateOnly(today) - o.anchor) / 86400000) + 1;
  if (n >= 1) out.day = n;
  return out;
};

// The holiday on now (only those switched on), or null
export function currentHoliday(enabledIds = HOLIDAY_IDS, now = new Date(), dates = {}) {
  const today = dateOnly(now);
  for (const h of HOLIDAYS) {
    if (!enabledIds.includes(h.id)) continue;
    const o = occurrence(h, today, dates);
    if (o && o.r[0] <= today && today <= o.r[1]) return shape(h, o, today);
  }
  return null;
}

// Every holiday with its current or next dates, soonest first (for the settings screen)
export function holidayCalendar(enabledIds = HOLIDAY_IDS, now = new Date(), dates = {}) {
  const today = dateOnly(now);
  const current = currentHoliday(enabledIds, now, dates);
  return HOLIDAYS.map(h => {
    const o = occurrence(h, today, dates);
    const [before, after] = spread(h, dates);
    return {
      id: h.id, name: h.name, emoji: h.emoji, theme: h.theme, effect: h.effect,
      enabled: enabledIds.includes(h.id),
      day: o ? ymd(o.anchor) : null,                // the holiday's main day this time round
      start: o ? ymd(o.r[0]) : null, end: o ? ymd(o.r[1]) : null,
      before, after, default_before: h.before, default_after: h.after,
      custom: !!dates[h.id], moves: !!h.moves,
      active: current?.id === h.id,
      days_away: o ? Math.max(0, Math.round((o.r[0] - today) / 86400000)) : null
    };
  }).sort((a, b) => (a.days_away ?? 1e9) - (b.days_away ?? 1e9));
}
