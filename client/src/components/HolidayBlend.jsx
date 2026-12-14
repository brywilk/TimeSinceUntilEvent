// How much of a holiday's theme comes through on top of your own (server: BLEND_LEVELS)
export const BLEND_OPTIONS = [
  { value: 25, label: 'Subtle', hint: 'Your theme, with holiday accent colors' },
  { value: 50, label: 'Balanced', hint: 'Your main color, holiday accents and a tinted background' },
  { value: 75, label: 'Festive', hint: 'Holiday colors lead, with your main color as the accent' },
  { value: 100, label: 'Holiday only', hint: 'The holiday theme replaces yours' }
];

export default function HolidayBlend({ value, onChange, disabled, base, holiday }) {
  const current = BLEND_OPTIONS.find(o => o.value === Number(value)) || BLEND_OPTIONS[1];
  return (
    <div className="holiday-blend">
      <div className="blend-label">Blend with your theme</div>
      <div className="segmented blend-seg" role="radiogroup" aria-label="Blend with your theme">
        {BLEND_OPTIONS.map(o => (
          <button key={o.value} type="button" role="radio" aria-checked={current.value === o.value}
            className={current.value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} disabled={disabled} title={o.hint}>
            {o.label}
          </button>
        ))}
      </div>
      <div className="api-hint">
        {current.hint}{base && holiday && current.value < 100 ? ` (${base} + ${holiday})` : ''}.
      </div>
    </div>
  );
}
