import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { say } from '../siteConfig';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Admin-only: download incident history as CSV (spreadsheets) or JSON, for every tracker or one,
// for all time, a year or a single month
export default function ExportPanel({ flash, fail }) {
  const [info, setInfo] = useState(null);
  const [tracker, setTracker] = useState('all');
  const [range, setRange] = useState('all'); // all | year | month
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [format, setFormat] = useState('csv');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios.get('/api/admin/export/summary').then(res => setInfo(res.data)).catch(err => fail(err, 'Failed to load incidents'));
  }, []);

  const selected = info?.trackers.find(t => String(t.id) === tracker);
  const periods = useMemo(() => {
    if (!info) return [];
    return info.periods[tracker === 'all' ? 'all' : String(selected?.counter_id)] || [];
  }, [info, tracker, selected]);
  const years = [...new Set(periods.map(p => p.year))];
  const monthsIn = periods.filter(p => p.year === Number(year));

  // Keep the year/month picks valid when the tracker changes
  useEffect(() => {
    if (!years.length) return;
    if (!years.includes(Number(year))) setYear(String(years[0]));
  }, [tracker, info]);
  useEffect(() => {
    if (!monthsIn.length) return;
    if (!monthsIn.some(p => p.month === Number(month))) setMonth(String(monthsIn[0].month));
  }, [year, tracker, info]);

  const count = range === 'all'
    ? periods.reduce((n, p) => n + p.count, 0)
    : range === 'year'
      ? monthsIn.reduce((n, p) => n + p.count, 0)
      : monthsIn.find(p => p.month === Number(month))?.count || 0;

  const download = async () => {
    setBusy(true);
    try {
      const params = { counter: tracker, format };
      if (range !== 'all') params.year = year;
      if (range === 'month') params.month = month;
      const res = await axios.get('/api/admin/export/incidents', { params, responseType: 'blob' });
      const name = (res.headers['content-disposition'] || '').match(/filename="([^"]+)"/)?.[1] || `incidents.${format}`;
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flash(`Downloaded ${name}`);
    } catch (err) {
      fail(err, 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  if (!info) return <p className="api-hint">Loading…</p>;
  if (!info.total) return <p className="api-hint">{say("No incidents have been logged yet, so there's nothing to export.")}</p>;

  const scopeName = tracker === 'all' ? 'all trackers' : selected?.name;
  const periodName = range === 'all' ? 'all time' : range === 'year' ? year : `${MONTHS[Number(month) - 1]} ${year}`;

  return (
    <div className="export-panel">
      <div className="settings-group">
        <label htmlFor="export-tracker">Tracker</label>
        <select id="export-tracker" value={tracker} onChange={e => setTracker(e.target.value)} disabled={busy}>
          <option value="all">All trackers ({info.total})</option>
          {info.trackers.map(t => (
            <option key={t.id} value={String(t.id)}>{t.main ? '★ ' : ''}{t.name} ({t.incidents})</option>
          ))}
        </select>
      </div>

      <div className="settings-group">
        <label>Dates</label>
        <div className="segmented" role="radiogroup" aria-label="Which dates">
          {[['all', 'All time'], ['year', 'A year'], ['month', 'A month']].map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={range === k} className={range === k ? 'on' : ''}
              onClick={() => setRange(k)} disabled={busy || (k !== 'all' && !years.length)}>{label}</button>
          ))}
        </div>
      </div>

      {range !== 'all' && years.length > 0 && (
        <div className="export-period">
          <select value={year} onChange={e => setYear(e.target.value)} disabled={busy} aria-label="Year">
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {range === 'month' && (
            <select value={month} onChange={e => setMonth(e.target.value)} disabled={busy} aria-label="Month">
              {monthsIn.map(p => <option key={p.month} value={p.month}>{MONTHS[p.month - 1]} ({p.count})</option>)}
            </select>
          )}
        </div>
      )}

      <div className="settings-group">
        <label>Format</label>
        <div className="segmented" role="radiogroup" aria-label="File format">
          <button type="button" role="radio" aria-checked={format === 'csv'} className={format === 'csv' ? 'on' : ''} onClick={() => setFormat('csv')} disabled={busy}>CSV</button>
          <button type="button" role="radio" aria-checked={format === 'json'} className={format === 'json' ? 'on' : ''} onClick={() => setFormat('json')} disabled={busy}>JSON</button>
        </div>
        <div className="api-hint">
          {format === 'csv'
            ? 'Opens in Excel, Numbers or Google Sheets.'
            : 'For scripts and other tools.'}
          {' '}Each row has the tracker, time (UTC and {info.timezone}), reason, who logged it and how long the streak before it lasted.
        </div>
      </div>

      <div className="preview-line" aria-live="polite">
        <strong>{count}</strong> {say(count === 1 ? 'incident' : 'incidents')} · {scopeName} · {periodName}
      </div>

      <div className="pw-row">
        <button type="button" className="primary" onClick={download} disabled={busy || !count}>
          {busy ? 'Preparing…' : `⬇ Download ${format.toUpperCase()}`}
        </button>
      </div>
    </div>
  );
}
