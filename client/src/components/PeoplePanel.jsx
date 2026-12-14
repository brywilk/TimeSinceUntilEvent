import { useEffect, useState } from 'react';
import axios from 'axios';
import { PasswordField, generatePassword, MIN_PASSWORD } from './UsersPanel';
import { say } from '../siteConfig';

const ROLE_HELP = {
  member: 'Can view (even if private) and log or undo incidents',
  manager: 'Also edits this tracker and manages its people and API keys'
};

// People on one tracker. Accounts made here only work on this tracker and can't create trackers.
export default function PeoplePanel({ tracker, flash, fail }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const blank = { username: '', password: '', role: 'member' };
  const [form, setForm] = useState(blank);
  const [pwFor, setPwFor] = useState(null);
  const [pw, setPw] = useState('');

  const load = () => axios.get(`/api/counter/${tracker.id}/people`).then(res => setData(res.data)).catch(err => fail(err, 'Failed to load people'));
  useEffect(() => { load(); }, [tracker.id]);

  const run = async (fn, message, fallback) => {
    setBusy(true);
    try {
      await fn();
      await load();
      if (message) flash(message);
      return true;
    } catch (err) {
      fail(err, fallback);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = () => run(async () => {
    await axios.post(`/api/counter/${tracker.id}/people`, { ...form, username: form.username.trim() });
    setForm(blank);
  }, `${form.username.trim()} added`, 'Failed to add person');

  const setRole = (p, role) => run(() => axios.patch(`/api/counter/${tracker.id}/people/${p.id}`, { role }), `${p.username} is now a ${role}`, 'Failed to change role');

  const savePw = (p) => run(async () => {
    await axios.patch(`/api/counter/${tracker.id}/people/${p.id}`, { password: pw });
    setPwFor(null); setPw('');
  }, `New password set for ${p.username}`, 'Failed to set password');

  const remove = (p) => {
    const msg = p.tracker_only
      ? `Remove ${p.username}? Their account only exists for this tracker, so it is deleted along with any API keys they made.`
      : `Take ${p.username} off this tracker? Their own account stays.`;
    if (!confirm(msg)) return;
    run(() => axios.delete(`/api/counter/${tracker.id}/people/${p.id}`), `${p.username} removed`, 'Failed to remove');
  };

  if (!data) return <p className="no-feeds">Loading…</p>;
  const full = data.people.length >= data.limit;

  return (
    <div className="people-panel">
      <p className="api-hint">Accounts added here can sign in, but only this tracker is theirs. They can't create trackers or see anything else.</p>

      <div className="person-row">
        <span className="user-name">{data.owner?.username || 'no owner'}{data.owner?.id === data.you && <span className="you-tag"> (you)</span>}</span>
        <span className="admin-badge">OWNER</span>
      </div>

      {data.people.map(p => {
        const isMe = p.id === data.you;
        return (
          <div key={p.id} className="person-card">
            <div className="person-row">
              <span className="user-name">{p.username}{isMe && <span className="you-tag"> (you)</span>}</span>
              {isMe ? <span className="admin-badge">{p.role.toUpperCase()}</span> : (
                <select value={p.role} onChange={e => setRole(p, e.target.value)} disabled={busy} title={say(ROLE_HELP[p.role])}>
                  <option value="member">Member</option>
                  <option value="manager">Manager</option>
                </select>
              )}
            </div>
            {!isMe && (
              <div className="user-card-actions">
                {p.tracker_only && <button onClick={() => { setPwFor(pwFor === p.id ? null : p.id); setPw(''); }} disabled={busy}>🔑 {pwFor === p.id ? 'Cancel' : 'Password'}</button>}
                <button className="danger" onClick={() => remove(p)} disabled={busy}>🗑 Remove</button>
              </div>
            )}
            {pwFor === p.id && (
              <div className="user-pw-reset">
                <PasswordField value={pw} onChange={setPw} placeholder={`New password (min ${MIN_PASSWORD})`} disabled={busy} />
                <div className="pw-row">
                  <button type="button" onClick={() => setPw(generatePassword())} disabled={busy}>🎲 Generate</button>
                  <button type="button" className="primary" disabled={busy || pw.length < MIN_PASSWORD} onClick={() => savePw(p)}>✓ Save</button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {full ? <p className="api-hint">Limit of {data.limit} people reached.</p> : (
        <div className="create-user-form">
          <h4>Add a person</h4>
          <input type="text" placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} disabled={busy} autoComplete="off" data-1p-ignore="true" data-lpignore="true" />
          <PasswordField value={form.password} onChange={v => setForm({ ...form, password: v })} placeholder={`Password (min ${MIN_PASSWORD} chars)`} disabled={busy} />
          <button type="button" className="pw-generate" onClick={() => setForm({ ...form, password: generatePassword() })} disabled={busy}>🎲 Generate strong password</button>
          <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} disabled={busy}>
            <option value="member">Member</option>
            <option value="manager">Manager</option>
          </select>
          <div className="api-hint">{say(ROLE_HELP[form.role])}. Share the password with them yourself; it isn't shown again.</div>
          <button className="create-btn" onClick={add} disabled={busy || form.username.trim().length < 3 || form.password.length < MIN_PASSWORD}>➕ Add</button>
        </div>
      )}
    </div>
  );
}
