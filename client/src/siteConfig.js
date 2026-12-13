// Site details the server sends with /api/global-settings (set by env vars on the server).
// App.jsx fills this in before the menu renders.
const config = { defaultTheme: 'Matrix', footerText: '' };

export const setSiteConfig = (data) => {
  if (data?.default_theme) config.defaultTheme = data.default_theme;
  config.footerText = data?.footer_text || '';
};
export const getDefaultTheme = () => config.defaultTheme;
