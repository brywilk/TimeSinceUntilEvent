// Keeps theme colors readable: any color used for text that's too close to the background is nudged
// lighter (or darker, on a light background) just until it reaches the WCAG contrast target.
// The hue stays the same, so school and brand colors still look like themselves.

const parse = (hex) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1];
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (rgb) => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const luminance = (rgb) => {
  const [r, g, b] = rgb.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export function readable(color, background, target = 4.5) {
  const fg = parse(color), bg = parse(background);
  if (!fg || !bg || contrast(fg, bg) >= target) return color;
  const toward = luminance(bg) < 0.4 ? [255, 255, 255] : [0, 0, 0];
  // Smallest mix toward white/black that reaches the target
  let lo = 0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const mixed = fg.map((v, k) => v + (toward[k] - v) * mid);
    if (contrast(mixed, bg) >= target + 0.05) hi = mid; else lo = mid; // small cushion for hex rounding
  }
  return toHex(fg.map((v, k) => v + (toward[k] - v) * hi));
}

// The theme with its text colors made readable on its background
export function readableTheme(theme) {
  if (!theme) return theme;
  const bg = theme.background_color;
  return {
    ...theme,
    // 5:1 rather than the 4.5:1 minimum: much of the HUD text is small
    primary_color: readable(theme.primary_color, bg, 5),
    accent_color: readable(theme.accent_color, bg, 5),
    text_color: readable(theme.text_color, bg, 7),
    danger_color: readable(theme.danger_color, bg, 5)
  };
}
