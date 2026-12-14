import { useEffect, useState } from 'react';
import axios from 'axios';
import HolidayBlend from './HolidayBlend';

const shortRange = (start, end) => {
  const a = new Date(`${start}T12:00:00`), b = new Date(`${end}T12:00:00`);
  const md = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (start === end) return md(a);
  return a.getMonth() === b.getMonth() ? `${md(a)} – ${b.getDate()}` : `${md(a)} – ${md(b)}`;
};
const noon = (ymd) => new Date(`${ymd}T12:00:00`);
const ymdOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (ymd, n) => { const d = noon(ymd); d.setDate(d.getDate() + n); return ymdOf(d); };
const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 86400000);
const MAX_SPREAD = 60;

// Pick when a holiday starts and stops showing. Saved as days around its main day, so it repeats each year.
function DateEditor({ h, busy, onSave, onClose }) {
  const [start, setStart] = useState(h.start);
  const [end, setEnd] = useState(h.end);
  const before = daysBetween(start, h.day), after = daysBetween(h.day, end);
  const valid = start && end && before >= 0 && after >= 0 && before <= MAX_SPREAD && after <= MAX_SPREAD;
  const mainDay = noon(h.day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <div className="date-editor">
      <div className="date-row">
        <label>Starts<input type="date" value={start} min={shift(h.day, -MAX_SPREAD)} max={h.day} onChange={e => setStart(e.target.value)} disabled={busy} /></label>
        <label>Ends<input type="date" value={end} min={h.day} max={shift(h.day, MAX_SPREAD)} onChange={e => setEnd(e.target.value)} disabled={busy} /></label>
      </div>
      <p className="api-hint">
        {valid ? `${before} day${before === 1 ? '' : 's'} before and ${after} after ${mainDay}. ` : `Pick a start on or before ${mainDay} and an end on or after it (up to ${MAX_SPREAD} days either side). `}
        {h.moves ? 'Its date moves each year; this keeps the same number of days around it.' : 'Repeats every year.'}
      </p>
      <div className="pw-row">
        <button type="button" onClick={onClose} disabled={busy}>✕ Cancel</button>
        {h.custom && <button type="button" onClick={() => onSave(null)} disabled={busy}>↺ Default</button>}
        <button type="button" className="primary" onClick={() => onSave({ before, after })} disabled={busy || !valid}>✓ Save</button>
      </div>
    </div>
  );
}

const away = (h) => (h.active ? 'ON NOW' : h.sharing ? 'also today' : h.days_away === 0 ? 'today' : h.days_away === 1 ? 'tomorrow' : h.days_away != null ? `in ${h.days_away} days` : '');

// Holiday themes for the main tracker, and which holidays count (also used by the Holiday Calendar effect)
export default function HolidaysPanel({ onChanged, flash, fail, onOpenEffects }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    axios.get('/api/holidays').then(res => setData(res.data)).catch(err => fail(err, 'Failed to load holidays'));
  }, []);

  const save = async (changes, message) => {
    setBusy(true);
    try {
      const res = await axios.put('/api/holidays', changes);
      setData(res.data);
      await onChanged?.();
      if (message) flash(message);
    } catch (err) {
      fail(err, 'Failed to save holidays');
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <p className="api-hint">Loading…</p>;
  const enabled = new Set(data.enabled);
  const toggle = (id) => {
    const next = new Set(enabled);
    next.has(id) ? next.delete(id) : next.add(id);
    save({ enabled: data.holidays.map(h => h.id).filter(x => next.has(x)) });
  };
  const next = data.holidays.find(h => h.enabled && !h.active && !h.sharing);

  return (
    <div className="holidays-panel">
      <div className={`today-card ${data.current ? 'on' : ''}`}>
        {data.current ? (
          <>
            <span className="today-emoji">{data.current.emoji}</span>
            <div><strong>{data.current.name}</strong> is on now<div className="api-hint">until {shortRange(data.current.end, data.current.end)}</div>
              {data.current.also?.length > 0 && <div className="api-hint">Also today: {data.current.also.map(a => `${a.emoji} ${a.name}`).join(', ')}. When holidays share days, the one on its actual day shows (the shorter one if both are), and Hanukkah shows over Kwanzaa from 5 PM to 6 AM. Switched-off holidays never count.</div>}</div>
          </>
        ) : (
          <>
            <span className="today-emoji">🗓️</span>
            <div>No holiday today{next && <div className="api-hint">Next: {next.emoji} {next.name} {away(next)}</div>}</div>
          </>
        )}
      </div>

      <label className="switch-row">
        <input type="checkbox" checked={data.holiday_themes} onChange={e => save({ themes: e.target.checked }, e.target.checked ? 'Holiday mode on' : 'Holiday mode off')} disabled={busy} />
        <span className="switch" aria-hidden="true" />
        <span>
          <strong>Holiday mode</strong>
          <span className="api-hint">During a holiday the header effect switches to the holiday's (Christmas lights, pumpkins…). Your theme's name and colors stay, and the effect is drawn in them.</span>
        </span>
      </label>
      {data.holiday_themes && (
        <>
          <label className="check-row">
            <input type="checkbox" checked={!!data.holiday_colors} onChange={e => save({ colors: e.target.checked }, e.target.checked ? 'Holiday colors on' : 'Holiday colors off')} disabled={busy} />
            <span>
              <strong>Use holiday colors</strong>
              <span className="api-hint">Also change the colors to the holiday's{data.current?.theme ? ` (now ${data.current.theme})` : ''}, blended with your theme as much as you choose below.</span>
            </span>
          </label>
          {data.holiday_colors && (
            <HolidayBlend value={data.holiday_blend} disabled={busy}
              holiday={data.current?.theme}
              onChange={(v) => save({ blend: v }, 'Blend saved')} />
          )}
        </>
      )}
      <p className="api-hint">
        Without holiday mode you can still pick <strong>Holiday Calendar</strong> in{' '}
        {onOpenEffects ? <button type="button" className="link-btn" onClick={onOpenEffects}>Effects</button> : 'Effects'}.
        Shared trackers have their own holiday mode in their settings.
      </p>

      <div className="list-head">
        <span>Which holidays to use</span>
        <span className="list-head-actions">
          <button type="button" className="link-btn" onClick={() => save({ enabled: data.holidays.map(h => h.id) })} disabled={busy}>All</button>
          <button type="button" className="link-btn" onClick={() => save({ enabled: [] })} disabled={busy}>None</button>
        </span>
      </div>
      <ul className="holiday-list">
        {data.holidays.map(h => (
          <li key={h.id} className={`${h.active ? 'active' : ''} ${enabled.has(h.id) ? '' : 'off'}`}>
            <div className="holiday-row">
              <label>
                <input type="checkbox" checked={enabled.has(h.id)} onChange={() => toggle(h.id)} disabled={busy} />
                <span className="holiday-emoji" aria-hidden="true">{h.emoji}</span>
                <span className="holiday-main">
                  <span className="holiday-name">{h.name}</span>
                  <span className="holiday-meta">{h.start ? shortRange(h.start, h.end) : 'no date listed this year'}{h.custom ? ' · custom' : ''} · {h.theme}</span>
                </span>
                <span className={`holiday-when ${h.active ? 'now' : ''}`}>{away(h)}</span>
              </label>
              {h.day && (
                <button type="button" className="edit-dates" onClick={() => setEditing(editing === h.id ? null : h.id)} aria-expanded={editing === h.id} aria-label={`Change the dates for ${h.name}`} title="Change the dates">✎</button>
              )}
            </div>
            {editing === h.id && (
              <DateEditor
                key={`${h.start}-${h.end}`}
                h={h}
                busy={busy}
                onClose={() => setEditing(null)}
                onSave={async (v) => { await save({ dates: { [h.id]: v } }, v ? `${h.name} dates saved` : `${h.name} back to its usual dates`); setEditing(null); }}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
