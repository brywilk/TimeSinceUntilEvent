import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRollover, formatRollover } from '../rollover';
import { say } from '../siteConfig';

const todayYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Days left as the tracker counts them: the target day arrives at the rollover time (HH:MM)
export function daysUntil(ymd, now = new Date(), rollover = '06:00') {
  const [y, m, d] = ymd.split('-').map(Number);
  const [rh, rm] = rollover.split(':').map(Number);
  const target = new Date(y, m - 1, d, rh, rm, 0);
  if (now >= target) return 0;
  const start = new Date(now);
  start.setHours(rh, rm, 0, 0);
  if (now < start) start.setDate(start.getDate() - 1);
  return Math.round((target - start) / 86400000);
}
// Whole hours left until the target day's rollover time (rounded up, like the tracker)
export function hoursUntil(ymd, now = new Date(), rollover = '06:00') {
  const [y, m, d] = ymd.split('-').map(Number);
  const [rh, rm] = rollover.split(':').map(Number);
  return Math.max(0, Math.ceil((new Date(y, m - 1, d, rh, rm, 0) - now) / 3600000));
}
const prettyDate = (ymd) => new Date(`${ymd}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

// Count up from the last incident, or down to a date. counterId is 'global' or a tracker id.
export default function CountModePanel({ counterId, current, fallbackLabel, onSaved, flash, fail }) {
  const rollover = useRollover();
  const savedMode = current?.count_mode === 'until' ? 'until' : 'since';
  const savedUnit = current?.count_unit === 'hours' ? 'hours' : 'days';
  const [mode, setMode] = useState(savedMode);
  const [unit, setUnit] = useState(savedUnit);
  const [date, setDate] = useState(current?.target_date || '');
  const [label, setLabel] = useState(current?.target_label || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setMode(savedMode);
    setUnit(savedUnit);
    setDate(current?.target_date || '');
    setLabel(current?.target_label || '');
  }, [savedMode, savedUnit, current?.target_date, current?.target_label]);

  const Unit = unit === 'hours' ? 'Hours' : 'Days';
  const changed = mode !== savedMode || unit !== savedUnit || (mode === 'until' && (date !== (current?.target_date || '') || label !== (current?.target_label || '')));
  const days = mode === 'until' && date ? daysUntil(date, new Date(), rollover) : null;
  const what = label.trim() || fallbackLabel || 'the date';
  const hoursLeft = mode === 'until' && date ? hoursUntil(date, new Date(), rollover) : null;

  const save = async () => {
    setBusy(true);
    try {
      const res = await axios.put(`/api/counter/${counterId}/count-mode`, mode === 'until' ? { mode, unit, target_date: date, target_label: label } : { mode, unit });
      window.dispatchEvent(new Event('counter-refresh'));
      await onSaved?.(res.data);
      flash(mode === 'until' ? `Counting down to ${prettyDate(date)} in ${unit}` : say(`Counting ${unit} since the last incident`));
    } catch (err) {
      fail(err, 'Failed to change the count');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="count-mode">
      <div className="segmented" role="radiogroup" aria-label="How the tracker counts">
        <button type="button" role="radio" aria-checked={mode === 'since'} className={mode === 'since' ? 'on' : ''} onClick={() => setMode('since')} disabled={busy}>
          <span className="seg-icon">▲</span> {Unit} Since
        </button>
        <button type="button" role="radio" aria-checked={mode === 'until'} className={mode === 'until' ? 'on' : ''} onClick={() => setMode('until')} disabled={busy}>
          <span className="seg-icon">▼</span> {Unit} Until
        </button>
      </div>
      <div className="settings-group">
        <label>Count in</label>
        <div className="segmented" role="radiogroup" aria-label="Count in days or hours">
          <button type="button" role="radio" aria-checked={unit === 'days'} className={unit === 'days' ? 'on' : ''} onClick={() => setUnit('days')} disabled={busy}>Days</button>
          <button type="button" role="radio" aria-checked={unit === 'hours'} className={unit === 'hours' ? 'on' : ''} onClick={() => setUnit('hours')} disabled={busy}>Hours</button>
        </div>
        <div className="api-hint">
          {unit === 'days'
            ? 'The number goes up (or down) once a day, at the rollover time.'
            : say('The number shows whole hours since the last incident (or until the date), updating every hour. The longest streak stays in days.')}
        </div>
      </div>
      <p className="api-hint">
        {mode === 'since'
          ? say('Counts up from the last logged incident. Logging one resets it to 0.')
          : `Counts down to a date, like an audit, a launch or a holiday. The day ticks over at ${formatRollover(rollover)}.`}
      </p>
      {mode === 'until' && (
        <>
          <div className="settings-group">
            <label htmlFor={`cd-date-${counterId}`}>Count down to</label>
            <input id={`cd-date-${counterId}`} type="date" value={date} min={todayYmd()} onChange={e => setDate(e.target.value)} disabled={busy} />
          </div>
          <div className="settings-group">
            <label htmlFor={`cd-label-${counterId}`}>What's happening</label>
            <input id={`cd-label-${counterId}`} type="text" value={label} maxLength={80} placeholder={fallbackLabel || 'e.g. Annual Audit'} onChange={e => setLabel(e.target.value)} disabled={busy} />
            <div className="api-hint">Shown under the number. Leave blank to use the tracker type.</div>
          </div>
          {date && (
            <div className="preview-line" aria-live="polite">
              <strong>{unit === 'hours' ? hoursLeft : days}</strong> {unit === 'hours' ? (hoursLeft === 1 ? 'hour' : 'hours') : (days === 1 ? 'day' : 'days')} until {what} · {prettyDate(date)}
            </div>
          )}
        </>
      )}
      {changed && (
        <div className="pw-row">
          <button type="button" onClick={() => { setMode(savedMode); setUnit(savedUnit); setDate(current?.target_date || ''); setLabel(current?.target_label || ''); }} disabled={busy}>✕ Cancel</button>
          <button type="button" className="primary" onClick={save} disabled={busy || (mode === 'until' && !date)}>{busy ? 'Saving…' : '✓ Save'}</button>
        </div>
      )}
    </div>
  );
}
