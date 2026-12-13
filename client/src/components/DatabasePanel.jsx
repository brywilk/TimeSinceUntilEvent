import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

const KIND_LABEL = { auto: 'Automatic', manual: 'Manual', 'pre-restore': 'Before restore', 'pre-move': 'Before switch' };
const SOURCE_LABEL = { default: 'Default location', settings: 'Chosen here', env: 'Set by DATABASE_PATH' };

const formatSize = (bytes) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const formatTime = (iso) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

// Admin-only: where the database lives, backups, restore, and moving it somewhere else
export default function DatabasePanel({ flash, fail }) {
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [newPath, setNewPath] = useState('');
  const [mode, setMode] = useState('move');
  const [pending, setPending] = useState(null); // { title, detail, run(password) }
  const [password, setPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const confirmRef = useRef(null);
  // The confirm box sits at the bottom of the panel; bring it into view when it opens
  useEffect(() => { if (pending) confirmRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [pending]);

  const load = () => axios.get('/api/admin/database')
    .then(res => { setInfo(res.data); setNewPath(p => p || res.data.path); })
    .catch(err => fail(err, 'Failed to load database info'));
  useEffect(() => { load(); }, []);

  const backupNow = async () => {
    setBusy(true);
    try {
      const res = await axios.post('/api/admin/database/backups');
      flash(`Backup saved: ${res.data.name}`);
      await load();
    } catch (err) {
      fail(err, 'Backup failed');
    } finally {
      setBusy(false);
    }
  };

  const download = async (name) => {
    try {
      const res = await axios.get(`/api/admin/database/backups/${encodeURIComponent(name)}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      fail(err, 'Download failed');
    }
  };

  const remove = async (name) => {
    if (!confirm(`Delete backup ${name}? This can't be undone.`)) return;
    try {
      await axios.delete(`/api/admin/database/backups/${encodeURIComponent(name)}`);
      await load();
    } catch (err) {
      fail(err, 'Delete failed');
    }
  };

  // Restore and switching replace everything; they need the password and reload the page after
  const ask = (title, detail, run) => { setPending({ title, detail, run }); setPassword(''); setConfirmError(''); };
  const confirmPending = async () => {
    setBusy(true);
    setConfirmError('');
    try {
      const msg = await pending.run(password);
      setPending(null);
      flash(`${msg} Reloading…`);
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      setConfirmError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = (b) => ask(
    `Restore ${formatTime(b.created_at)}?`,
    'Everything (trackers, history, users, settings) goes back to this backup. A safety backup of the current data is taken first.',
    async (pw) => {
      const res = await axios.post('/api/admin/database/restore', { backup: b.name, password: pw });
      return `Restored. Safety copy: ${res.data.safety_backup}.`;
    }
  );

  const restoreUpload = () => ask(
    `Restore from ${file.name}?`,
    'Everything is replaced with the contents of this file. A safety backup of the current data is taken first.',
    async (pw) => {
      const res = await axios.post('/api/admin/database/restore-upload', file, {
        headers: { 'Content-Type': 'application/octet-stream', 'X-Confirm-Password': pw }
      });
      return `Restored from file. Safety copy: ${res.data.safety_backup}.`;
    }
  );

  const changeLocation = () => ask(
    mode === 'move' ? 'Move the database?' : 'Switch to that database?',
    mode === 'move'
      ? `The current data is copied to ${newPath} and used from now on. The old file is left where it is.`
      : `The tracker switches to the database already at ${newPath}. Its own users and data take over; you may need to sign in again.`,
    async (pw) => {
      const res = await axios.post('/api/admin/database/location', { path: newPath.trim(), mode, password: pw });
      return `Now using ${res.data.path}.${res.data.warning ? ` Warning: ${res.data.warning}` : ''}`;
    }
  );

  if (!info) return <p className="api-hint">Loading…</p>;
  const b = info.backups;

  return (
    <div className="database-panel">
      <div className="db-card">
        <div className="db-row"><span>Location</span><span className={`db-badge src-${info.source}`}>{SOURCE_LABEL[info.source]}</span></div>
        <code className="db-path">{info.path}</code>
        {info.warning && <div className="db-warning">⚠ {info.warning}</div>}
        <div className="db-facts">
          <span>Size</span><span>{formatSize(info.size)}</span>
          <span>Last write</span><span>{formatTime(info.modified_at)}</span>
          <span>SQLite</span><span>{info.sqlite_version}</span>
          <span>Journal</span><span>{info.journal_mode}</span>
          <span>Page size</span><span>{info.page_size} B</span>
        </div>
        <details className="db-tables">
          <summary>{info.tables.length} tables</summary>
          {info.tables.map(t => (
            <div key={t.name} className="db-table-row"><span>{t.name}</span><span>{t.rows.toLocaleString()}</span></div>
          ))}
        </details>
      </div>

      <h4>Backups</h4>
      <p className="api-hint">
        {b.every_hours ? `Automatic every ${b.every_hours} h, keeping the newest ${b.keep}.` : 'Automatic backups are off (BACKUP_EVERY_HOURS=0).'}
        {' '}Manual and safety backups are kept until you delete them.
      </p>
      <code className="db-path small">{b.dir}</code>
      {b.warning && <div className="db-warning">⚠ {b.warning}</div>}
      <button className="save-btn" onClick={backupNow} disabled={busy}>💾 BACK UP NOW</button>

      {b.list.length === 0
        ? <p className="api-hint">No backups yet.</p>
        : (
          <div className="db-backups">
            {b.list.map(x => (
              <div key={x.name} className="db-backup">
                <div className="db-backup-info">
                  <span>{formatTime(x.created_at)}</span>
                  <small>{KIND_LABEL[x.kind] || x.kind} · {formatSize(x.size)}</small>
                </div>
                <div className="db-backup-actions">
                  <button onClick={() => download(x.name)} title="Download">⬇</button>
                  <button onClick={() => restoreBackup(x)} title="Restore this backup" disabled={busy}>↩</button>
                  <button onClick={() => remove(x.name)} title="Delete" disabled={busy}>✕</button>
                </div>
              </div>
            ))}
          </div>
        )}

      <h4>Restore from a file</h4>
      <div className="settings-group">
        <input type="file" accept=".db,.sqlite,.sqlite3" onChange={e => setFile(e.target.files?.[0] || null)} disabled={busy} />
      </div>
      <button className="save-btn" onClick={restoreUpload} disabled={busy || !file}>↩ RESTORE FROM FILE</button>

      <h4>Database location</h4>
      {info.locked ? (
        <p className="api-hint">Set by the <code>DATABASE_PATH</code> environment variable, so it can't be changed here.</p>
      ) : (
        <>
          <div className="settings-group">
            <label>File path on the server</label>
            <input type="text" value={newPath} onChange={e => setNewPath(e.target.value)} placeholder={info.default_path} disabled={busy} />
          </div>
          <div className="db-modes">
            <label><input type="radio" name="dbmode" checked={mode === 'move'} onChange={() => setMode('move')} /> Move the current data to this new file</label>
            <label><input type="radio" name="dbmode" checked={mode === 'open'} onChange={() => setMode('open')} /> Use the tracker database already there</label>
          </div>
          <p className="api-hint">
            The default is <code>{info.default_path}</code>. On Fly, keep it under <code>/app/data</code> (the volume),
            or it's lost on the next deploy.
          </p>
          <button className="save-btn" onClick={changeLocation} disabled={busy || !newPath.trim() || newPath.trim() === info.path}>📁 CHANGE LOCATION</button>
        </>
      )}

      {pending && (
        <div className="db-confirm" ref={confirmRef}>
          <strong>{pending.title}</strong>
          <p>{pending.detail}</p>
          <div className="settings-group">
            <label>Confirm with your password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoFocus
              onKeyDown={e => e.key === 'Enter' && password && confirmPending()} />
          </div>
          {confirmError && <div className="inline-error">{confirmError}</div>}
          <div className="db-confirm-actions">
            <button className="reset-btn danger" onClick={confirmPending} disabled={busy || !password}>{busy ? 'WORKING…' : 'CONFIRM'}</button>
            <button className="save-btn" onClick={() => setPending(null)} disabled={busy}>CANCEL</button>
          </div>
        </div>
      )}
    </div>
  );
}
