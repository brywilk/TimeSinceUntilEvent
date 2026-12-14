import { useEffect, useState } from 'react';
import axios from 'axios';
import { say } from '../siteConfig';

// Admin view of every tracker on the site (not just your own): turn them all off, turn one off,
// or delete one. The main tracker isn't listed; it's never switched off.
export default function AllTrackersPanel({ flash, fail }) {
  const [data, setData] = useState(null);
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');

  const load = () => Promise.all([axios.get('/api/admin/trackers'), axios.get('/api/admin/limits')])
    .then(([t, l]) => { setData(t.data); setLimit(String(l.data.max_trackers_per_user)); })
    .catch(err => fail(err, 'Failed to load trackers'));
  useEffect(() => { load(); }, []);

  const run = async (fn, message, fallback) => {
    setBusy(true);
    try {
      await fn();
      await load();
      if (message) flash(message);
    } catch (err) {
      fail(err, fallback);
    } finally {
      setBusy(false);
    }
  };

  const setAll = (enabled) => {
    if (!enabled && !confirm('Turn off every tracker except the main one? Their pages will say they are off, and nobody can reset them or use their API keys until you turn them back on. Nothing is deleted.')) return;
    run(() => axios.put('/api/admin/trackers', { enabled }), enabled ? 'Trackers turned on' : 'All trackers turned off', 'Failed to change trackers');
  };

  const setOne = (t, disabled) => run(
    () => axios.patch(`/api/admin/trackers/${t.id}`, { disabled }),
    `${t.name} turned ${disabled ? 'off' : 'on'}`, 'Failed to change tracker');

  const remove = (t) => {
    const typed = prompt(`Delete "${t.name}" for good? Its history, ${t.keys} API key${t.keys === 1 ? '' : 's'} and any accounts made only for it are removed. This can't be undone.\n\nType the tracker's name to confirm:`);
    if (typed === null) return;
    if (typed.trim() !== t.name) return fail({}, 'Name did not match; nothing was deleted');
    run(() => axios.delete(`/api/counter/${t.id}`), `${t.name} deleted`, 'Delete failed');
  };

  const saveLimit = () => run(
    () => axios.put('/api/admin/limits', { max_trackers_per_user: Number(limit) }),
    'Limit saved', 'Failed to save limit');

  if (!data) return <p className="no-feeds">Loading…</p>;

  const q = filter.trim().toLowerCase();
  const shown = data.trackers.filter(t => !q || t.name.toLowerCase().includes(q) || (t.owner || '').toLowerCase().includes(q) || t.slug.includes(q));
  const offCount = data.trackers.filter(t => t.disabled).length;

  return (
    <div className="all-trackers">
      <p className="api-hint">Every tracker on the site, whoever made it. The main tracker is not affected by anything here.</p>

      <div className={`all-switch ${data.enabled ? 'on' : 'off'}`}>
        <div>
          <strong>{data.enabled ? '● Trackers are on' : '○ All trackers are off'}</strong>
          <div className="api-hint">
            {data.enabled
              ? `${data.trackers.length} tracker${data.trackers.length === 1 ? '' : 's'}${offCount ? `, ${offCount} turned off` : ''}`
              : 'Pages show they are off; no resets, edits, API keys or new trackers'}
          </div>
        </div>
        <button className={data.enabled ? 'danger' : 'primary'} onClick={() => setAll(!data.enabled)} disabled={busy}>
          {data.enabled ? 'Turn all off' : 'Turn all on'}
        </button>
      </div>

      <div className="settings-group limit-row">
        <label>Trackers per person</label>
        <div className="add-feed">
          <input type="number" min="0" max="100" value={limit} onChange={e => setLimit(e.target.value)} disabled={busy} />
          <button onClick={saveLimit} disabled={busy || limit === '' || !Number.isInteger(Number(limit))}>✓ Save</button>
        </div>
        <div className="api-hint">How many trackers a regular account can create. 0 stops new ones. Admins have no limit; accounts made for one tracker can't create any.</div>
      </div>

      {data.trackers.length > 5 && (
        <input className="tracker-filter" type="search" placeholder="Filter by name or owner" value={filter} onChange={e => setFilter(e.target.value)} />
      )}

      {data.trackers.length === 0 && <p className="no-feeds">No trackers yet besides the main one.</p>}

      {shown.map(t => {
        const off = t.disabled || !data.enabled;
        return (
          <div key={t.id} className={`tracker-card ${off ? 'is-off' : ''}`}>
            <div className="tracker-row">
              <div className="tracker-days" title={say('Days since last incident')}>{t.days_since}</div>
              <div className="tracker-meta">
                <div className="tracker-name">
                  <span className="tracker-name-text" title={t.name}>{t.name}</span>
                  {!t.is_public && <span className="private-badge">PRIVATE</span>}
                  {off && <span className="private-badge off-badge">OFF</span>}
                </div>
                <div className="tracker-sub">
                  👤 {t.owner || 'no owner'} · 👥 {t.people} · 🔑 {t.keys} · {t.incidents} {say(t.incidents === 1 ? 'incident' : 'incidents')}
                </div>
              </div>
            </div>
            <div className="tracker-buttons">
              <a href={`/t/${t.slug}`} target="_blank" rel="noopener noreferrer">↗ Open</a>
              <button onClick={() => setOne(t, !t.disabled)} disabled={busy} title={!data.enabled ? 'All trackers are off; this sets what happens when they come back on' : ''}>
                {t.disabled ? '▶ On' : '⏸ Off'}
              </button>
              <button className="danger" onClick={() => remove(t)} disabled={busy}>🗑 Delete</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
