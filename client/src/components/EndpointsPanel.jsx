import { useEffect, useState } from 'react';
import axios from 'axios';

// This site's machine endpoints, built from the address it's being used at, so every install
// shows its own. Admin only (API keys are admin-only too).
export default function EndpointsPanel({ fail }) {
  const [info, setInfo] = useState(null);
  const [copied, setCopied] = useState('');
  const origin = window.location.origin;

  useEffect(() => {
    axios.get('/api/admin/integrations').then(res => setInfo(res.data)).catch(err => fail(err, 'Failed to load endpoints'));
  }, []);

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1500);
    } catch { /* clipboard blocked */ }
  };

  const Endpoint = ({ id, method, path, note }) => (
    <div className="endpoint">
      <div className="endpoint-head">
        <span className={`endpoint-method m-${method.toLowerCase()}`}>{method}</span>
        <button className="endpoint-copy" onClick={() => copy(`${origin}${path}`, id)}>{copied === id ? '✓' : 'Copy'}</button>
      </div>
      <code className="endpoint-url">{origin}{path}</code>
      {note && <div className="endpoint-note">{note}</div>}
    </div>
  );

  const Status = ({ ok, children }) => (
    <div className={`endpoint-status ${ok ? 'ok' : 'off'}`}>{ok ? '✓' : '○'} {children}</div>
  );

  const slack = info?.slack, mcp = info?.mcp;

  return (
    <div className="endpoints-panel">
      <p className="api-hint">
        Every machine endpoint needs an API key from 🔑 API Tokens. Each key belongs to one tracker.
        The addresses below use this site's own address.
      </p>

      <h4>Scripts &amp; monitoring</h4>
      <Endpoint id="reset" method="POST" path="/api/v1/reset" note={'Header X-API-Key · body {"reason": "..."} (reason optional)'} />
      <Endpoint id="status" method="GET" path="/api/v1/status" note="Header X-API-Key" />
      <Endpoint id="history" method="GET" path="/api/v1/history?limit=10" note="Header X-API-Key" />

      <h4>Ticketing systems</h4>
      <Endpoint id="ticket" method="POST" path="/api/v1/ticket" note={'Header X-API-Key (or Bearer, or Basic with the key as password) · body: the ticket as JSON, e.g. {"id": "1234", "title": "...", "priority": "High"}. Each ticket resets once.'} />
      {info?.tickets && (
        <Status ok>
          {info.tickets.reset_priorities.length || info.tickets.reset_types.length
            ? `Only tickets with ${[info.tickets.reset_priorities.length && `priority ${info.tickets.reset_priorities.join(', ')}`, info.tickets.reset_types.length && `type ${info.tickets.reset_types.join(', ')}`].filter(Boolean).join(' and ')} reset`
            : 'Every ticket resets (set TICKET_RESET_PRIORITIES or TICKET_RESET_TYPES to limit)'}
        </Status>
      )}

      <h4>Slack</h4>
      <Endpoint id="slack" method="POST" path="/api/v1/slack?key=dsli_…" note="Slash command Request URL. Put the key in the URL; Slack can't send headers." />
      {slack && (
        <>
          <Status ok={slack.signing_secret_set}>
            {slack.signing_secret_set ? 'Signing secret is set' : 'Not set up: set SLACK_SIGNING_SECRET on the server'}
          </Status>
          <Status ok={slack.allowed_users > 0}>
            {slack.allowed_users > 0
              ? `Resets limited to ${slack.allowed_users} Slack user${slack.allowed_users === 1 ? '' : 's'}`
              : 'Anyone in the workspace can reset (set SLACK_ALLOWED_USERS to limit)'}
          </Status>
        </>
      )}

      <h4>MCP</h4>
      <Endpoint id="mcp" method="POST" path="/api/v1/mcp" note="Header X-API-Key or Authorization: Bearer. Streamable HTTP." />
      {mcp && (
        <>
          <Status ok={mcp.reset_allowed_users > 0}>
            {mcp.reset_allowed_users > 0
              ? `${mcp.reset_allowed_users} ${mcp.reset_allowed_users === 1 ? 'person' : 'people'} can reset (MCP_ALLOWED_USERS)`
              : 'Reset is off for everyone (set MCP_ALLOWED_USERS)'}
          </Status>
          <Status ok>Identity read from the {mcp.user_header} header</Status>
          <div className="endpoint-note">Tools: get_status, list_recent_incidents, reset_counter</div>
        </>
      )}

      {info && (
        <p className="api-hint endpoints-foot">
          {info.api_keys} API key{info.api_keys === 1 ? '' : 's'} in use. Limits: one reset per minute per key; the same
          reset repeated within {info.duplicate_window_minutes} minutes is ignored.
        </p>
      )}
    </div>
  );
}
