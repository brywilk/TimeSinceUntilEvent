import { useEffect, useState } from 'react';
import axios from 'axios';
import { say } from '../siteConfig';

export const MIN_PASSWORD = 14;

// Strong random password for handing to a new user (no look-alike characters)
export function generatePassword(length = 20) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_+=?';
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, b => chars[b % chars.length]).join('');
}

const permissionLabel = (u) => {
  if (u.scope_counter_id) return (u.scope_role || 'member').toUpperCase();
  if (u.is_admin) return 'ADMIN';
  const parts = [u.can_reset && 'RESET', u.can_edit_settings && 'SETTINGS'].filter(Boolean);
  return parts.length ? parts.join(' + ') : 'VIEW ONLY';
};

function PasswordField({ value, onChange, placeholder, disabled, autoComplete = 'new-password' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-field">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        data-1p-ignore={autoComplete === 'new-password' ? 'true' : undefined}
        data-lpignore={autoComplete === 'new-password' ? 'true' : undefined}
      />
      <button type="button" className="pw-show" onClick={() => setShow(s => !s)} title={show ? 'Hide' : 'Show'} tabIndex={-1}>
        {show ? '🙈' : '👁'}
      </button>
    </div>
  );
}
export { PasswordField };

const lengthHint = (pw) => pw && pw.length < MIN_PASSWORD
  ? <div className="pw-hint">{MIN_PASSWORD - pw.length} more character{MIN_PASSWORD - pw.length === 1 ? '' : 's'} needed</div>
  : null;

function UserCard({ u, me, busy, onToggle, onDelete, onSetPassword }) {
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState('');
  const isMe = u.id === me.id;

  return (
    <div className="user-card">
      <div className="user-card-head">
        <span className="user-name">{u.username}{isMe && <span className="you-tag"> (you)</span>}</span>
        <span className="admin-badge">{permissionLabel(u)}</span>
      </div>

      {u.scope_counter_id && (
        <div className="pw-hint">Only: {u.scope_tracker || 'a deleted tracker'} · change their role from that tracker's 👥 People</div>
      )}
      {!u.scope_counter_id && u.tracker_count > 0 && <div className="pw-hint">Owns {u.tracker_count} tracker{u.tracker_count === 1 ? '' : 's'}</div>}
      {!isMe && (
        <>
          {!u.scope_counter_id && <div className="perm-toggles">
            <label><input type="checkbox" checked={!!u.is_admin || !!u.can_reset} onChange={() => onToggle(u, 'can_reset')} disabled={busy || !!u.is_admin} /> Reset</label>
            <label><input type="checkbox" checked={!!u.is_admin || !!u.can_edit_settings} onChange={() => onToggle(u, 'can_edit_settings')} disabled={busy || !!u.is_admin} /> Settings</label>
            <label><input type="checkbox" checked={!!u.is_admin} onChange={() => onToggle(u, 'is_admin')} disabled={busy} /> Admin</label>
          </div>}
          <div className="user-card-actions">
            <button onClick={() => { setPwOpen(o => !o); setPw(''); }} disabled={busy}>🔑 {pwOpen ? 'Cancel' : 'Password'}</button>
            <button className="danger" onClick={() => onDelete(u)} disabled={busy}>🗑 Delete</button>
          </div>
          {pwOpen && (
            <div className="user-pw-reset">
              <PasswordField value={pw} onChange={setPw} placeholder={`New password (min ${MIN_PASSWORD})`} disabled={busy} />
              {lengthHint(pw)}
              <div className="pw-row">
                <button type="button" onClick={() => setPw(generatePassword())} disabled={busy}>🎲 Generate</button>
                <button
                  type="button"
                  className="primary"
                  disabled={busy || pw.length < MIN_PASSWORD}
                  onClick={async () => { if (await onSetPassword(u, pw)) { setPwOpen(false); setPw(''); } }}
                >✓ Save</button>
              </div>
            </div>
          )}
        </>
      )}
      {isMe && <div className="pw-hint">Change your own password under 🔐 My Account.</div>}
    </div>
  );
}

export default function UsersPanel({ me, flash, fail }) {
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);
  const blank = { username: '', password: '', can_reset: true, can_edit_settings: false, is_admin: false, scope_counter_id: '', role: 'member' };
  const [trackers, setTrackers] = useState([]);
  useEffect(() => { axios.get('/api/admin/trackers').then(res => setTrackers(res.data.trackers)).catch(() => {}); }, []);
  const [form, setForm] = useState(blank);

  const load = () => axios.get('/api/users').then(res => setUsers(res.data)).catch(err => fail(err, 'Failed to load users'));
  useEffect(() => { load(); }, []);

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

  const toggle = (u, field) => run(() => axios.put(`/api/users/${u.id}`, { [field]: !u[field] }), null, 'Failed to update user');
  const remove = (u) => confirm(`Delete user ${u.username}? Their trackers' API tokens stop working.`) &&
    run(() => axios.delete(`/api/users/${u.id}`), 'User deleted', 'Failed to delete user');
  const setPassword = (u, password) => run(() => axios.put(`/api/users/${u.id}`, { password }), `New password set for ${u.username}`, 'Failed to set password');

  const create = () => {
    if (!form.username.trim()) return fail({}, 'Username is required');
    if (form.password.length < MIN_PASSWORD) return fail({}, `Password must be at least ${MIN_PASSWORD} characters`);
    run(async () => {
      const body = { ...form, username: form.username.trim() };
      if (body.scope_counter_id) {
        body.scope_counter_id = Number(body.scope_counter_id);
        Object.assign(body, { is_admin: false, can_reset: false, can_edit_settings: false });
      } else {
        delete body.scope_counter_id; delete body.role;
      }
      await axios.post('/api/users', body);
      setForm(blank);
    }, 'User created', 'Failed to create user');
  };

  return (
    <div className="users-panel">
      {users.map(u => (
        <UserCard key={u.id} u={u} me={me} busy={busy} onToggle={toggle} onDelete={remove} onSetPassword={setPassword} />
      ))}

      <div className="create-user-form">
        <h4>Create Account</h4>
        <input
          type="text"
          placeholder="Username"
          value={form.username}
          onChange={e => setForm({ ...form, username: e.target.value })}
          disabled={busy}
          autoComplete="off"
          data-1p-ignore="true"
          data-lpignore="true"
        />
        <PasswordField value={form.password} onChange={v => setForm({ ...form, password: v })} placeholder={`Password (min ${MIN_PASSWORD} chars)`} disabled={busy} />
        {lengthHint(form.password)}
        <button type="button" className="pw-generate" onClick={() => setForm({ ...form, password: generatePassword() })} disabled={busy}>🎲 Generate strong password</button>
        <label className="tracker-sub-label">Access</label>
        <select value={form.scope_counter_id} onChange={e => setForm({ ...form, scope_counter_id: e.target.value })} disabled={busy}>
          <option value="">Whole site</option>
          {trackers.map(t => <option key={t.id} value={t.id}>Only: {t.name}</option>)}
        </select>
        {form.scope_counter_id ? (
          <>
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} disabled={busy}>
              <option value="member">Member</option>
              <option value="manager">Manager</option>
            </select>
            <div className="api-hint">
              {say(form.role === 'manager' ? 'Manager: views, logs incidents, edits the tracker and manages its people and API keys.' : 'Member: views (even if private) and logs or undoes incidents.')}
              {' '}This account only works on that tracker and can't create trackers.
            </div>
          </>
        ) : (
        <div className="perm-toggles">
          <label><input type="checkbox" checked={form.is_admin || form.can_reset} onChange={e => setForm({ ...form, can_reset: e.target.checked })} disabled={busy || form.is_admin} /> Reset counter</label>
          <label><input type="checkbox" checked={form.is_admin || form.can_edit_settings} onChange={e => setForm({ ...form, can_edit_settings: e.target.checked })} disabled={busy || form.is_admin} /> Change settings</label>
          <label><input type="checkbox" checked={form.is_admin} onChange={e => setForm({ ...form, is_admin: e.target.checked })} disabled={busy} /> Admin</label>
        </div>
        )}
        <button className="create-btn" onClick={create} disabled={busy || !form.username.trim() || form.password.length < MIN_PASSWORD}>➕ Create</button>
      </div>
    </div>
  );
}
