import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import ApiTokens from './ApiTokens';
import { getDefaultTheme } from '../siteConfig';

const MAX_LINKS = 3;
const CATEGORY_ORDER = ['Big Ten', 'Cyberpunk', 'Retro Gaming', 'Classic'];

const toForm = (t) => ({
  name: t.name,
  subtitle: t.subtitle || '',
  incident_type: t.incident_type || '',
  slug: t.slug || '',
  theme_name: t.theme_name || '',
  is_public: !!t.is_public,
  links: [...(t.links || []), { label: '', url: '' }, { label: '', url: '' }, { label: '', url: '' }].slice(0, MAX_LINKS)
});

function TrackerEditor({ tracker, themes, isAdmin, onSaved, onDeleted, flash, fail }) {
  const [form, setForm] = useState(() => toForm(tracker));
  const [busy, setBusy] = useState(false);
  const [showTokens, setShowTokens] = useState(false);
  useEffect(() => setForm(toForm(tracker)), [tracker.id]);

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const setLink = (i, field, value) => setForm(f => ({ ...f, links: f.links.map((l, j) => (j === i ? { ...l, [field]: value } : l)) }));

  const grouped = useMemo(() => {
    const groups = {};
    for (const t of themes) (groups[t.category || 'Classic'] ||= []).push(t);
    return CATEGORY_ORDER.filter(c => groups[c]).map(c => [c, groups[c]]);
  }, [themes]);

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...form, links: form.links.filter(l => l.url.trim()) };
      if (!body.theme_name) delete body.theme_name;
      await axios.put(`/api/counter/${tracker.id}`, body);
      await onSaved();
      flash('Tracker saved');
    } catch (err) {
      fail(err, 'Failed to save tracker');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    const reason = prompt(`Log an incident on "${tracker.name}"? Describe what happened:`);
    if (reason === null) return;
    try {
      await axios.post(`/api/counter/${tracker.id}/reset`, { reason: reason.trim() || 'No reason provided' });
      await onSaved();
      flash('Tracker reset to 0');
    } catch (err) {
      fail(err, 'Reset failed');
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${tracker.name}" permanently? Its history and API tokens go with it.`)) return;
    try {
      await axios.delete(`/api/counter/${tracker.id}`);
      await onDeleted();
      flash('Tracker deleted');
    } catch (err) {
      fail(err, 'Delete failed');
    }
  };

  return (
    <div className="tracker-editor">
      <div className="settings-group">
        <label>Name:</label>
        <input type="text" value={form.name} maxLength={80} onChange={e => set('name', e.target.value)} disabled={busy} />
      </div>
      <div className="settings-group">
        <label>Subtitle:</label>
        <input type="text" value={form.subtitle} maxLength={120} onChange={e => set('subtitle', e.target.value)} disabled={busy} />
      </div>
      <div className="settings-group">
        <label>Incident Type:</label>
        <input type="text" value={form.incident_type} maxLength={80} onChange={e => set('incident_type', e.target.value)} disabled={busy} />
      </div>
      <div className="settings-group">
        <label>Share Link:</label>
        <div className="slug-input">
          <span>/t/</span>
          <input type="text" value={form.slug} onChange={e => set('slug', e.target.value.toLowerCase())} disabled={busy} />
        </div>
      </div>
      <div className="settings-group">
        <label>Theme:</label>
        <select value={form.theme_name} onChange={e => set('theme_name', e.target.value)} disabled={busy}>
          {!form.theme_name && <option value="">Default ({getDefaultTheme()})</option>}
          {grouped.map(([cat, list]) => (
            <optgroup key={cat} label={cat}>
              {list.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="settings-group checkbox-group">
        <label>
          <input type="checkbox" checked={form.is_public} onChange={e => set('is_public', e.target.checked)} disabled={busy} />
          Public (anyone with the link can view)
        </label>
      </div>

      <label className="tracker-sub-label">Links:</label>
      {form.links.map((l, i) => (
        <div key={i} className="status-page-item">
          <input type="text" placeholder={`Label ${i + 1}`} value={l.label} maxLength={40} onChange={e => setLink(i, 'label', e.target.value)} disabled={busy} />
          <input type="text" placeholder="https://..." value={l.url} onChange={e => setLink(i, 'url', e.target.value)} disabled={busy} />
        </div>
      ))}

      <button className="save-btn" onClick={save} disabled={busy || !form.name.trim()}>{busy ? 'SAVING...' : '✓ SAVE'}</button>
      <div className="tracker-actions">
        <button className="reset-btn danger" onClick={reset}>🚨 LOG INCIDENT</button>
        {isAdmin && <button className="reset-btn" onClick={() => setShowTokens(s => !s)}>🔑 API {showTokens ? '▾' : '▸'}</button>}
        <button className="reset-btn" onClick={remove}>🗑 DELETE</button>
      </div>
      {isAdmin && showTokens && <ApiTokens counterId={tracker.id} />}
    </div>
  );
}

export default function MyTrackers({ themes, isAdmin, flash, fail }) {
  const [trackers, setTrackers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [newName, setNewName] = useState('');
  const [copied, setCopied] = useState(null);

  const load = () => axios.get('/api/my-counters').then(res => setTrackers(res.data)).catch(err => fail(err, 'Failed to load trackers'));
  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      const res = await axios.post('/api/counters', { name: newName.trim() });
      setNewName('');
      await load();
      setEditing(res.data.id);
      flash('Tracker created');
    } catch (err) {
      fail(err, 'Failed to create tracker');
    }
  };

  const shareUrl = (t) => `${window.location.origin}/t/${t.slug}`;
  const copy = async (t) => {
    try {
      await navigator.clipboard.writeText(shareUrl(t));
      setCopied(t.id);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* clipboard blocked */ }
  };

  return (
    <div className="my-trackers">
      <p className="api-hint">Your own trackers, each with its own page, theme and links.</p>

      {trackers.length === 0 && <p className="no-feeds">No trackers yet. Create one below.</p>}

      {trackers.map(t => (
        <div key={t.id} className={`tracker-card ${editing === t.id ? 'open' : ''}`}>
          <div className="tracker-row">
            <div className="tracker-days" title="Days since last incident">{t.days_since}</div>
            <div className="tracker-meta">
              <div className="tracker-name">{t.name}{!t.is_public && <span className="private-badge">PRIVATE</span>}</div>
              <div className="tracker-sub">🏆 record {Math.max(t.longest_streak || 0, t.days_since)}d · /t/{t.slug}</div>
            </div>
          </div>
          <div className="tracker-buttons">
            <a href={`/t/${t.slug}`} target="_blank" rel="noopener noreferrer">↗ Open</a>
            <button onClick={() => copy(t)}>{copied === t.id ? '✓ Copied' : '🔗 Copy link'}</button>
            <button onClick={() => setEditing(editing === t.id ? null : t.id)}>{editing === t.id ? '▾ Close' : '✎ Edit'}</button>
          </div>
          {editing === t.id && (
            <TrackerEditor
              tracker={t}
              themes={themes}
              isAdmin={isAdmin}
              onSaved={load}
              onDeleted={async () => { setEditing(null); await load(); }}
              flash={flash}
              fail={fail}
            />
          )}
        </div>
      ))}

      <div className="add-feed new-tracker">
        <input type="text" placeholder="New tracker name" value={newName} maxLength={80} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && newName.trim() && create()} />
        <button onClick={create} disabled={!newName.trim()}>➕ New</button>
      </div>
    </div>
  );
}
