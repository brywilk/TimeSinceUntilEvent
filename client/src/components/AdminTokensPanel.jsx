import { useEffect, useState } from 'react';
import axios from 'axios';
import ApiTokens from './ApiTokens';

// Admins manage every tracker's reset API tokens from one place
export default function AdminTokensPanel({ fail }) {
  const [trackers, setTrackers] = useState([]);
  const [selected, setSelected] = useState('');

  const load = () => axios.get('/api/admin/token-trackers')
    .then(res => {
      setTrackers(res.data);
      setSelected(cur => cur || String(res.data[0]?.id || ''));
    })
    .catch(err => fail(err, 'Failed to load trackers'));
  useEffect(() => { load(); }, []);

  const label = (t) => {
    const base = t.is_global ? `🚨 Main tracker` : `${t.name}${t.owner ? ` — ${t.owner}` : ''}`;
    return t.token_count ? `${base} (${t.token_count} token${t.token_count === 1 ? '' : 's'})` : base;
  };

  return (
    <div className="admin-tokens">
      <p className="api-hint">Only admins can create tokens. Each one lets a script reset a single tracker.</p>
      <div className="settings-group">
        <label>Tracker:</label>
        <select value={selected} onChange={e => setSelected(e.target.value)}>
          {trackers.map(t => <option key={t.id} value={t.id}>{label(t)}</option>)}
        </select>
      </div>
      {selected && <ApiTokens key={selected} counterId={selected} onChange={load} />}
    </div>
  );
}
