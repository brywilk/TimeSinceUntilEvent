# Security

## Reporting a vulnerability

Please report security issues privately, through GitHub's **Security → Report a vulnerability** on this
repository, rather than in a public issue. Include steps to reproduce and the version (commit) you
tested. You should get a reply within a week.

## Hardening a deployment

**Accounts and secrets**
- Change the first `admin` password right after the first sign-in. Passwords must be 14+ characters.
- Set a long random `JWT_SECRET` (`openssl rand -base64 32`). Rotating it signs everyone out.
- Keep secrets in `flyctl secrets`, never in `fly.toml` or the repo. `.env` is git-ignored.

**API keys, Slack and MCP**
- API keys are shown once and stored only as a hash. Revoke unused keys from gear → 🔑 API Tokens.
- For Slack, always set `SLACK_SIGNING_SECRET`. Requests without a valid Slack signature are refused.
- For MCP, keep the API key inside your MCP gateway. The tracker trusts the identity header only because
  the gateway is the only thing that holds the key. Set `MCP_ALLOWED_USERS` to the people who may reset.

**Other**
- Optionally limit sign-in by country with `LOGIN_COUNTRIES`.
- The action log (gear → 📋 Activity Log) records sign-ins, failed sign-ins, resets, password changes, key use, and
  every backup, download, restore and database switch.
- **Backups are full copies of the database**, password hashes and API key hashes included. Store downloaded
  backups somewhere private.
- Restoring or changing the database location requires the admin to re-enter their password.

## What's stored

- One SQLite database (`data/incidents.db`), holding:
  - user names and bcrypt password hashes
  - trackers, incident history and settings
  - hashed API keys
  - an action log with IP addresses
- No data is sent to third parties, except:
  - each sign-in IP is sent to ipapi.co, only when `LOGIN_COUNTRIES` is set;
  - the server fetches the SANS ISC threat level from isc.sans.edu.
