# Deploying to Fly.io

This guide takes a fresh copy of the repo to a running tracker on [Fly.io](https://fly.io) with its own
domain, automatic deploys from GitHub, and the weekday/weekend uptime schedule. It costs very little: a
single shared-CPU machine with 256 MB of memory and a 1 GB volume.

## 1. Prerequisites

- A Fly.io account and [`flyctl`](https://fly.io/docs/flyctl/install/), signed in with `flyctl auth login`
- This repo on GitHub (for automatic deploys and the wake-up workflow)
- Optional: a domain you can add a DNS record to

## 2. Name your app

Edit `fly.toml`:

```toml
app = "your-app-name"      # must be unique on Fly
primary_region = "<region>"   # a region code near you; `flyctl platform regions` lists them
```

Create the app and its storage:

```bash
flyctl apps create your-app-name
flyctl volumes create incidents_data --region <region> --size 1 -a your-app-name
```

## 3. Set secrets

```bash
flyctl secrets set -a your-app-name JWT_SECRET="$(openssl rand -base64 32)"

# Optional: choose the first admin password yourself (otherwise one is printed in the log)
flyctl secrets set -a your-app-name ADMIN_INITIAL_PASSWORD="a-long-password-of-14-plus-characters"
```

## 4. Optional site details

Uncomment and edit the lines in the `[env]` section of `fly.toml`:

```toml
[env]
  NODE_ENV = "production"
  TRACKER_EDITION = "general"                      # or "security"; set before the first deploy
  DEFAULT_THEME = "Matrix"                         # any theme name from the Theme menu
  FOOTER_TEXT = "Powered by Example Security Team"   # admins only
  SOURCE_URL = "https://github.com/your-org/your-repo"  # admins only
  LOGIN_COUNTRIES = "US"                           # who may sign in; leave out to allow anywhere
  TRACKER_URL = "https://tracker.example.com"      # your domain, for the wake-up workflow
  TRACKER_TIMEZONE = "America/Chicago"             # days roll over here (6:00 AM unless changed in the app)
```

`TRACKER_EDITION` picks the starting wording ("Event Tracker" or "Incident Tracker"). It's used when the
database is first created, so set it before step 5; afterwards rename things in the gear menu instead.

Every option is listed under [Configuration](../README.md#️-configuration) in the README.

## 5. First deploy

```bash
flyctl deploy
```

When it finishes, open `https://your-app-name.fly.dev`. If you didn't set `ADMIN_INITIAL_PASSWORD`, find
the one-time password in the log:

```bash
flyctl logs -a your-app-name | grep "One-time password"
```

Sign in as `admin` and change the password (gear → 🔐 My Account). The password must be at least 14
characters.

## 6. Automatic deploys from GitHub

```bash
flyctl tokens create deploy -a your-app-name
```

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**. Name it
`FLY_API_TOKEN` and paste the token. From then on, every push to `main` deploys. Without the secret the
deploy workflow skips itself.

Each deploy runs the free [security checks](../README.md#️-security-checks) first (build and start test, Docker
image test, dependency audit, secret scan, private-files check, and CodeQL on public repositories). If one fails, nothing is deployed and
the site keeps the last good version.

## 7. Your own domain (optional)

1. Add a DNS record at your DNS provider. Either:
   - a **CNAME** `tracker.example.com → your-app-name.fly.dev`, or
   - the **A/AAAA** records that the next command prints.
2. Request the certificate:
   ```bash
   flyctl certs add tracker.example.com -a your-app-name
   flyctl certs check tracker.example.com -a your-app-name
   ```
   Let's Encrypt issues it within a minute or two once DNS resolves, and Fly renews it automatically.
   Repeat for each extra hostname.
3. Set `TRACKER_URL` in `fly.toml` to your domain so the wake-up pings use it.

Signed-in sessions are kept per hostname, so people sign in once on each address they use.

## 8. Uptime schedule

These settings are already in the repo:

- **`fly.toml`:** `auto_stop_machines = "suspend"` lets Fly suspend the machine when idle and resume it
  in a few hundred milliseconds on the next request.
- **Weekdays** (in `TRACKER_TIMEZONE`): the server pings itself once a minute, so it never goes idle.
- **Weekends:** it may be suspended when nobody is using it.
- **`.github/workflows/wake.yml`:** pings the site Monday at 12:00 AM, weekdays at 5:50 AM and daily at
  6:02 AM Eastern. It reads the address from `fly.toml` and does nothing while the app name is still the
  placeholder. If you change `TRACKER_TIMEZONE` or the rollover time, shift its times to match (a
  sleeping machine still catches up as soon as someone visits).

GitHub turns off scheduled workflows in forks and in repos with no activity for 60 days. Re-enable them
under **Actions** if pings stop.

## 9. Integrations

- **Reset API:** see [API](../README.md#-api). **Ticketing systems** (TeamDynamix, ServiceNow, Jira…): [Ticketing systems](../README.md#-ticketing-systems). **Slack:** [Slack setup](../README.md#-slack-setup).
  **MCP:** [MCP setup](../README.md#-mcp-setup).
- Slack and MCP secrets go in `flyctl secrets set` (`SLACK_SIGNING_SECRET`); the allow lists
  (`SLACK_ALLOWED_USERS`, `MCP_ALLOWED_USERS`) and ticket filters (`TICKET_RESET_PRIORITIES`,
  `TICKET_RESET_TYPES`) can go in either place.
- An admin creates API keys from gear → 🔑 API Tokens; a tracker's owner or managers from gear → 📊 My Trackers → the tracker → API.

## Backups

**Built in:** the tracker backs itself up every 24 hours into `/app/data/backups` on the volume.
Admins can also back up, download and restore from gear → 🗄️ Database. See
**Database and backups** in the [README](../README.md).

**Off the machine:** backups on the volume don't protect you if the volume is lost, so now and then
download one from the Database screen, or:

```bash
flyctl ssh sftp get /app/data/backups/<backup-file>.db ./ -a your-app-name
flyctl volumes list -a your-app-name                 # Fly also snapshots volumes daily:
flyctl volumes snapshots list <volume-id>
```

Keep `DATABASE_PATH` and `BACKUP_DIR` (if you set them) under `/app/data`; anything else is wiped on
deploy.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Deploy fails with `JWT_SECRET must be set in production` | Set it (step 3) |
| Health checks fail right after deploy | `flyctl logs -a your-app-name`; check that the volume exists in the same region |
| Lost the one-time admin password | Another admin can set a new one from 👥 Users. On a brand-new install with no data yet, you can instead delete and recreate the volume, then deploy again |
| Certificate stuck "Awaiting configuration" | DNS hasn't propagated yet; `dig +short tracker.example.com` should show the Fly address |
