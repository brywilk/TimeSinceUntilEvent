// Site details the server sends with /api/global-settings (set by env vars on the server).
// App.jsx fills this in before the menu renders.
// `defaults` is the starting wording for this install (general, or the security edition).
const config = { defaultTheme: 'Matrix', footerText: '', edition: null, defaults: {} }; // edition: null until the server says

export const setSiteConfig = (data) => {
  if (data?.default_theme) config.defaultTheme = data.default_theme;
  if (data?.edition) config.edition = data.edition;
  if (data?.defaults) config.defaults = data.defaults;
  config.footerText = data?.footer_text || '';
};
export const getDefaultTheme = () => config.defaultTheme;
export const getEdition = () => config.edition;
// Starting wording, e.g. siteDefault('ticker_title'); `fallback` until the server has answered
export const siteDefault = (key, fallback = '') => config.defaults[key] || fallback;
// "incident" wording in the security edition, "event" otherwise, keeping the case: say('Log an incident')
export const say = (text) => (config.edition !== 'general' ? text : String(text).replace(/incident(s?)/gi, (m, s) =>
  (m === m.toUpperCase() ? 'EVENT' + s.toUpperCase() : m[0] === 'I' ? 'Event' + s : 'event' + s)));
