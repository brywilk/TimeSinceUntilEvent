import { useEffect, useState } from 'react';
import axios from 'axios';

const formatTime = (raw) => raw
  ? new Date(raw.replace(' ', 'T') + 'Z').toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  : 'never';

export default function ApiTokens({ counterId, onChange }) {
  const [tokens, setTokens] = useState([]);
  const [name, setName] = useState('');
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const load = () => axios.get(`/api/counter/${counterId}/tokens`).then(res => setTokens(res.data)).catch(() => {});
  useEffect(() => { load(); }, [counterId]);

  const create = async () => {
    setError('');
    try {
      const res = await axios.post(`/api/counter/${counterId}/tokens`, { name: name.trim() });
      setCreated(res.data);
      setName('');
      load();
      onChange?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create token');
    }
  };

  const revoke = async (t) => {
    if (!confirm(`Revoke "${t.name}"? Anything using it will stop working.`)) return;
    await axios.delete(`/api/counter/${counterId}/tokens/${t.id}`).catch(() => {});
    if (created?.id === t.id) setCreated(null);
    load();
    onChange?.();
  };

  // Everything is built from the address this site is being used at, so every install shows its own
  const origin = window.location.origin;
  const curl = created &&
    `curl -X POST ${origin}/api/v1/reset \\\n  -H "X-API-Key: ${created.token}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"reason":"Describe the incident"}'`;
  const ticketCfg = created &&
    `URL:    ${origin}/api/v1/ticket   (POST, JSON)\nHeader: X-API-Key: ${created.token}\nBody:   {"id": "{ticket id}", "title": "{title}", "priority": "{priority}", "source": "Helpdesk"}`;
  const slackUrl = created && `${origin}/api/v1/slack?key=${created.token}`;
  const mcpConfig = created && `URL:    ${origin}/api/v1/mcp\nHeader: X-API-Key: ${created.token}`;

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      setCopied('');
    }
  };
  const copyLabel = (what, label) => (copied === what ? '✓ Copied' : label);

  return (
    <div className="api-tokens">
      <h4>🔑 Reset API Tokens</h4>
      <p className="api-hint">Let a script or monitoring tool reset this tracker without logging in.</p>

      {created && (
        <div className="token-reveal">
          <div className="token-warning">Copy this token now — it won't be shown again.</div>
          <code className="token-value">{created.token}</code>
          <div className="token-use">Reset from a script</div>
          <pre className="token-curl">{curl}</pre>
          <div className="token-use">Ticketing system webhook</div>
          <pre className="token-curl">{ticketCfg}</pre>
          <div className="token-use">Slack slash command Request URL</div>
          <pre className="token-curl">{slackUrl}</pre>
          <div className="token-use">MCP gateway</div>
          <pre className="token-curl">{mcpConfig}</pre>
          <div className="token-actions">
            <button onClick={() => copy(created.token, 'token')}>{copyLabel('token', 'Copy token')}</button>
            <button onClick={() => copy(curl, 'curl')}>{copyLabel('curl', 'Copy curl')}</button>
            <button onClick={() => copy(`${origin}/api/v1/ticket`, 'ticket')}>{copyLabel('ticket', 'Copy ticket URL')}</button>
            <button onClick={() => copy(slackUrl, 'slack')}>{copyLabel('slack', 'Copy Slack URL')}</button>
            <button onClick={() => copy(`${origin}/api/v1/mcp`, 'mcp')}>{copyLabel('mcp', 'Copy MCP URL')}</button>
            <button onClick={() => setCreated(null)}>Done</button>
          </div>
        </div>
      )}

      <div className="add-feed">
        <input type="text" placeholder="Token name (e.g. SIEM)" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={create} disabled={!name.trim()}>➕ Create</button>
      </div>
      {error && <div className="inline-error">{error}</div>}

      {tokens.length > 0 && (
        <div className="feeds-list">
          {tokens.map(t => (
            <div key={t.id} className="feed-item token-item">
              <span title={`Created by ${t.created_by || '?'} · last used ${formatTime(t.last_used_at)}`}>
                {t.name} <small>{t.token_prefix}… · used {formatTime(t.last_used_at)}</small>
              </span>
              <button className="delete-feed" onClick={() => revoke(t)} title="Revoke">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
