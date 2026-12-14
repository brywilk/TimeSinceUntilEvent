import { readable } from '../contrast';
import { getDefaultTheme } from '../siteConfig';
const CATEGORY_ORDER = ['Big Ten', 'Sports', 'Nature', 'Spooky', 'Holiday', 'Fun & Travel', 'US States', 'Countries', 'Cyberpunk', 'Retro Gaming', 'Terminal', 'Classic'];

export default function ThemePicker({ themes, activeId, onPick, disabled }) {
  const DEFAULT_THEME = getDefaultTheme();
  const groups = {};
  for (const t of themes) (groups[t.category || 'Custom'] ||= []).push(t);
  for (const list of Object.values(groups)) {
    list.sort((a, b) => (b.name === DEFAULT_THEME) - (a.name === DEFAULT_THEME) || a.name.localeCompare(b.name));
  }
  const names = Object.keys(groups).sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a), ib = CATEGORY_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });

  return (
    <div className="theme-picker">
      {names.map(category => (
        <div key={category} className="theme-group">
          <div className="theme-group-title">{category}</div>
          <div className="theme-grid">
            {groups[category].map(t => (
              <button
                key={t.id}
                className={`theme-option ${activeId === t.id ? 'active' : ''}`}
                onClick={() => onPick(t)}
                disabled={disabled}
                style={{ background: t.background_color, color: readable(t.text_color, t.background_color, 7), borderColor: readable(t.primary_color, t.background_color, 3) }}
              >
                <span className="theme-swatches">
                  {[t.primary_color, t.accent_color, t.secondary_color, t.danger_color].map((c, i) => (
                    <span key={i} style={{ background: c }} />
                  ))}
                </span>
                {t.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
