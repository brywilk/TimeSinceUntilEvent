import { useEffect, useState } from 'react';
import axios from 'axios';

const MAX_LINKS = 12;
const host = (url) => { try { return new URL(url).host; } catch { return url; } };

// Quick links for everyone; admins get an editor underneath
export default function LinksPanel({ links, canEdit, onSaved, flash, fail }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(links);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!editing) setDraft(links); }, [links, editing]);

  const set = (i, field, value) => setDraft(d => d.map((l, j) => (j === i ? { ...l, [field]: value } : l)));
  const move = (i, dir) => setDraft(d => {
    const next = [...d];
    const j = i + dir;
    if (j < 0 || j >= next.length) return d;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  const save = async () => {
    setBusy(true);
    try {
      await axios.put('/api/global-links', { links: draft.filter(l => l.url.trim()) });
      await onSaved();
      setEditing(false);
      flash('Links saved');
    } catch (err) {
      fail(err, 'Failed to save links');
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <div className="links-editor">
        {draft.map((l, i) => (
          <div key={i} className="link-edit-row">
            <div className="link-edit-fields">
              <input type="text" placeholder="Label" value={l.label} maxLength={40} onChange={e => set(i, 'label', e.target.value)} disabled={busy} />
              <input type="text" placeholder="https://..." value={l.url} onChange={e => set(i, 'url', e.target.value)} disabled={busy} />
            </div>
            <div className="link-edit-tools">
              <button onClick={() => move(i, -1)} disabled={busy || i === 0} title="Move up">▲</button>
              <button onClick={() => move(i, 1)} disabled={busy || i === draft.length - 1} title="Move down">▼</button>
              <button onClick={() => setDraft(d => d.filter((_, j) => j !== i))} disabled={busy} title="Remove">✕</button>
            </div>
          </div>
        ))}
        {draft.length < MAX_LINKS && (
          <button className="link-add" onClick={() => setDraft(d => [...d, { label: '', url: '' }])} disabled={busy}>➕ Add link</button>
        )}
        <div className="link-edit-actions">
          <button className="save-btn" onClick={save} disabled={busy}>{busy ? 'SAVING...' : '✓ SAVE'}</button>
          <button className="link-cancel" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="quick-links">
      {links.length === 0 && <p className="no-feeds">No links yet.</p>}
      {links.map((l, i) => (
        <a key={i} className="quick-link" href={l.url} target="_blank" rel="noopener noreferrer">
          <span className="quick-link-label">📡 {l.label}</span>
          <span className="quick-link-host">{host(l.url)} ↗</span>
        </a>
      ))}
      {canEdit && <button className="link-add" onClick={() => setEditing(true)}>✎ Edit links</button>}
    </div>
  );
}
