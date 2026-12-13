import { HEADER_EFFECTS, EFFECT_LEVELS } from './HeaderEffects';

const GROUPS = [...new Set(HEADER_EFFECTS.map(e => e.group))];

// Grid of header effects plus a strength switch. `onPick` fires on every click so the
// header can preview it straight away; saving is up to the caller.
export default function EffectPicker({ effect, level, onPick, disabled }) {
  const current = HEADER_EFFECTS.find(e => e.id === effect) || HEADER_EFFECTS[0];
  return (
    <div className="effect-picker">
      {GROUPS.map(group => (
        <div key={group} className="effect-group">
          <div className="effect-group-label">{group}</div>
          <div className="effect-grid">
            {HEADER_EFFECTS.filter(e => e.group === group).map(e => (
              <button
                key={e.id}
                type="button"
                className={`effect-chip ${e.id === current.id ? 'active' : ''}`}
                onClick={() => onPick(e.id, level)}
                disabled={disabled}
                title={e.hint}
                aria-pressed={e.id === current.id}
              >
                {e.label}{e.id === 'lightning' ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="api-hint effect-hint">{current.hint}{current.id === 'lightning' ? ' (default)' : ''}</div>
      {current.id !== 'none' && (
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
