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

// range(y): [first day, last day] of the holiday that starts in year y, or null
export const HOLIDAYS = [
  { id: 'newyear', name: "New Year's", emoji: '🥂', theme: "New Year's Eve", effect: 'newyear', when: 'Dec 31 – Jan 1', range: (y) => [day(y, 12, 31), day(y + 1, 1, 1)] },
  { id: 'valentine', name: "Valentine's Day", emoji: '💘', theme: 'Valentine', effect: 'hearts', when: 'Feb 13 – 14', range: (y) => [day(y, 2, 13), day(y, 2, 14)] },
  { id: 'stpatrick', name: "St. Patrick's Day", emoji: '☘️', theme: 'Lucky Clover', effect: 'shamrocks', when: 'Mar 16 – 17', range: (y) => [day(y, 3, 16), day(y, 3, 17)] },
  { id: 'earthday', name: 'Earth Day', emoji: '🌍', theme: 'Earth Day', effect: 'sprouts', when: 'Apr 22', range: (y) => [day(y, 4, 22), day(y, 4, 22)] },
  { id: 'july4', name: 'Independence Day (US)', emoji: '🎆', theme: 'Independence', effect: 'fireworks', when: 'Jul 3 – 4', range: (y) => [day(y, 7, 3), day(y, 7, 4)] },
  { id: 'muertos', name: 'Día de los Muertos', emoji: '💀', theme: 'Día de los Muertos', effect: 'marigolds', when: 'Nov 1 – 2', range: (y) => [day(y, 11, 1), day(y, 11, 2)] },
  { id: 'halloween', name: 'Halloween', emoji: '🎃', theme: 'Halloween', effect: 'pumpkins', when: 'Oct 24 – 31', range: (y) => [day(y, 10, 24), day(y, 10, 31)] },
  { id: 'thanksgiving', name: 'Thanksgiving (US)', emoji: '🦃', theme: 'Thanksgiving', effect: 'harvest', when: 'Mon – Fri of the 4th Thursday in Nov', range: (y) => { const t = nthWeekday(y, 11, 4, 4); return [addDays(t, -3), addDays(t, 1)]; } },
  { id: 'christmas', name: 'Christmas', emoji: '🎄', theme: 'Winter Holiday', effect: 'lights', when: 'Dec 18 – 25', range: (y) => [day(y, 12, 18), day(y, 12, 25)] },
  { id: 'hanukkah', name: 'Hanukkah', emoji: '🕎', theme: 'Hanukkah', effect: 'menorah', when: '8 nights (changes yearly)', range: (y) => { const s = fromTable(HANUKKAH, y); return s && [s, addDays(s, 8)]; } },
  { id: 'diwali', name: 'Diwali', emoji: '🪔', theme: 'Diwali', effect: 'diyas', when: '5 days (changes yearly)', range: (y) => { const s = fromTable(DIWALI, y); return s && [addDays(s, -2), addDays(s, 2)]; } },
  { id: 'lunar', name: 'Lunar New Year', emoji: '🏮', theme: 'Lunar New Year', effect: 'lanterns', when: 'Eve to the 3rd day (changes yearly)', range: (y) => { const s = fromTable(LUNAR_NEW_YEAR, y); return s && [addDays(s, -1), addDays(s, 2)]; } },
  { id: 'easter', name: 'Easter', emoji: '🐣', theme: 'Spring Bloom', effect: 'eggs', when: 'Good Friday – Easter Sunday', range: (y) => { const e = easter(y); return [addDays(e, -2), e]; } },
  { id: 'kwanzaa', name: 'Kwanzaa', emoji: '🕯️', theme: 'Kwanzaa', effect: 'kinara', when: 'Dec 26 – Jan 1', range: (y) => [day(y, 12, 26), day(y + 1, 1, 1)] },
  { id: 'pride', name: 'Pride Month', emoji: '🌈', theme: 'Pride', effect: 'rainbow', when: 'All of June', range: (y) => [day(y, 6, 1), day(y, 6, 30)] }
];
export const HOLIDAY_IDS = HOLIDAYS.map(h => h.id);

const dateOnly = (d) => day(d.getFullYear(), d.getMonth() + 1, d.getDate());
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The holiday's range that contains `today`, or the next one after it
function occurrence(h, today) {
  for (const y of [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]) {
    const r = h.range(y);
    if (r && today <= r[1]) return r;
  }
  return null;
}

// Saved list of switched-on holidays: null/empty means all of them
export const parseHolidaySet = (raw) => {
  if (raw == null || raw === '') return HOLIDAY_IDS;
  return String(raw).split(',').map(s => s.trim()).filter(id => HOLIDAY_IDS.includes(id));
};

const shape = (h, r, today) => {
  const out = { id: h.id, name: h.name, emoji: h.emoji, theme: h.theme, effect: h.effect, start: ymd(r[0]), end: ymd(r[1]) };
  // Which night/day of a multi-day holiday it is (the menorah and kinara light that many candles)
  const n = Math.round((dateOnly(today) - r[0]) / 86400000) + 1;
  if (n >= 1) out.day = n;
  return out;
};

// The holiday on now (only those switched on), or null
export function currentHoliday(enabledIds = HOLIDAY_IDS, now = new Date()) {
  const today = dateOnly(now);
  for (const h of HOLIDAYS) {
    if (!enabledIds.includes(h.id)) continue;
    const r = occurrence(h, today);
    if (r && r[0] <= today && today <= r[1]) return shape(h, r, today);
  }
  return null;
}

// Every holiday with its current or next dates, soonest first (for the settings screen)
export function holidayCalendar(enabledIds = HOLIDAY_IDS, now = new Date()) {
  const today = dateOnly(now);
  const current = currentHoliday(enabledIds, now);
  return HOLIDAYS.map(h => {
    const r = occurrence(h, today);
    return {
      id: h.id, name: h.name, emoji: h.emoji, theme: h.theme, effect: h.effect, when: h.when,
      enabled: enabledIds.includes(h.id),
      start: r ? ymd(r[0]) : null, end: r ? ymd(r[1]) : null,
      active: current?.id === h.id,
      days_away: r ? Math.max(0, Math.round((r[0] - today) / 86400000)) : null
    };
  }).sort((a, b) => (a.days_away ?? 1e9) - (b.days_away ?? 1e9));
}
