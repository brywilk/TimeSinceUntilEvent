import { useState } from 'react';
import axios from 'axios';
import { MIN_PASSWORD, PasswordField } from './UsersPanel';

// Change your own password; the server hands back a fresh session so you stay signed in here
export default function AccountPanel({ user, flash, fail }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [busy, setBusy] = useState(false);

  const mismatch = confirmPw && next !== confirmPw;
  const short = next && next.length < MIN_PASSWORD;
  const ready = current && next.length >= MIN_PASSWORD && next === confirmPw;

  const save = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    try {
      const res = await axios.post('/api/me/password', { current, next });
      localStorage.setItem('token', res.data.token);
      axios.defaults.headers.common.Authorization = `Bearer ${res.data.token}`;
      setCurrent(''); setNext(''); setConfirmPw('');
      flash('Password changed. Other devices will need to sign in again.');
    } catch (err) {
      fail(err, 'Failed to change password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="account-panel" onSubmit={save}>
      <p className="api-hint">Signed in as <strong>{user.username}</strong>. Passwords need at least {MIN_PASSWORD} characters.</p>
      {/* Hidden username lets password managers save the new password against the right account */}
      <input type="text" name="username" value={user.username} autoComplete="username" readOnly hidden />
      <label className="field-label">Current password</label>
      <PasswordField value={current} onChange={setCurrent} placeholder="Current password" disabled={busy} autoComplete="current-password" />
      <label className="field-label">New password</label>
      <PasswordField value={next} onChange={setNext} placeholder={`At least ${MIN_PASSWORD} characters`} disabled={busy} />
      {short && <div className="pw-hint">{MIN_PASSWORD - next.length} more character{MIN_PASSWORD - next.length === 1 ? '' : 's'} needed</div>}
      <label className="field-label">Confirm new password</label>
      <PasswordField value={confirmPw} onChange={setConfirmPw} placeholder="Type it again" disabled={busy} />
      {mismatch && <div className="pw-hint bad">Passwords don't match</div>}
      <button type="submit" className="save-btn" disabled={busy || !ready}>{busy ? 'SAVING...' : '🔐 CHANGE PASSWORD'}</button>
    </form>
  );
}
