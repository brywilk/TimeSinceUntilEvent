import { HEADER_EFFECTS, EFFECT_LEVELS, DEFAULT_HEADER_EFFECT } from './HeaderEffects';

// Grid of header effects plus a strength switch. `onPick` fires on every click so the
// header can preview it straight away; saving is up to the caller.
export default function EffectPicker({ effect, level, onPick, disabled, options = HEADER_EFFECTS, defaultId = DEFAULT_HEADER_EFFECT, levels = true, showGroups = true }) {
  const groups = [...new Set(options.map(e => e.group))];
  const current = options.find(e => e.id === effect) || options.find(e => e.id === defaultId) || options[0];
  return (
    <div className="effect-picker">
      {groups.map(group => (
        <div key={group} className="effect-group">
          {showGroups && <div className="effect-group-label">{group}</div>}
          <div className="effect-grid">
            {options.filter(e => e.group === group).map(e => (
              <button
                key={e.id}
                type="button"
                className={`effect-chip ${e.id === current.id ? 'active' : ''}`}
                onClick={() => onPick(e.id, level)}
                disabled={disabled}
                title={e.hint}
                aria-pressed={e.id === current.id}
              >
                {e.label}{e.id === defaultId ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="api-hint effect-hint">{current.hint}{current.id === defaultId ? ' (default)' : ''}</div>
      {levels && current.id !== 'none' && current.id !== 'matrix' && (
        <div className="effect-levels" role="group" aria-label="Strength">
          {EFFECT_LEVELS.map(l => (
            <button key={l.id} type="button" className={`effect-chip ${level === l.id ? 'active' : ''}`} onClick={() => onPick(current.id, l.id)} disabled={disabled}>
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
