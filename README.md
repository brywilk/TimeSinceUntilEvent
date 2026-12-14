# 🚨 Days Since Last Incident

A cybersecurity "days since the last incident" tracker with a Matrix-style HUD. One main tracker for the
organization, shared trackers for teams and projects, countdowns to dates that matter, a live
security-events ticker, the SANS ISC threat level, and a reset API you can call from scripts, monitoring
tools, Slack or an AI assistant.

## ⚡ TL;DR

- **What it is:** a big "N days since the last incident" counter that ticks over every day (6:00 AM unless you
  change it) and resets when something happens. One main tracker, plus shared trackers for teams.
- **Run it locally:** `npm install && npm install --prefix client && npm run dev`, then open
  `http://localhost:5173` and sign in as `admin` with the one-time password printed in the terminal.
- **Put it online:** any host that runs Docker or Node 22, with one secret (`JWT_SECRET`) and a folder that
  persists. Fly.io has a step-by-step guide in [docs/DEPLOY.md](docs/DEPLOY.md).
- **Use it:** everything is in the ⚙ gear menu: log an incident, browse history, pick a theme, add trackers,
  make API keys, export incidents.
- **Hook it up:** reset or check it from scripts (API key), Slack (`/incident`) or an AI assistant (MCP).
- **Stays safe:** every deploy runs free security checks first (dependency audit, secret scan, a build
  and start test, and CodeQL on public copies). The checks also run daily, a daily scan rebuilds the
  running container when a fix is out, and Dependabot looks for updates every day. See
  [Security checks](#️-security-checks).

## ✨ Features

### Counting

- **Days Since** (default): the count goes up every day at **6:00 AM** in your time zone, with a
  longest-streak record and a progress bar toward beating it. **Change the time** in gear → Count &
  Reset → *When the number changes* (any time of day, for every tracker); changing it never adds or skips a
  day: if today's count-up already happened, the next one is tomorrow at the new time
- **Days Until**: any tracker can count down to a date instead (an audit, a launch, a holiday), with a
  label such as "SOC 2 Audit", a progress bar and the same daily rollover. On the day it celebrates;
  afterwards it shows how long ago the date was. Switch back to Days Since at any time
- **Start date**: say when the current streak began and the count is worked out from it; the record updates
  when that streak ends
- **Incident history** with reasons, 10 to a page (newest first). Open it from the gear menu, or just
  **click the LAST INCIDENT box** on the tracker (anyone who can see the tracker can). Browse **All**, **By year** (each month shows
  how many incidents it had) or **By month**; the arrows step to the next year or month that has incidents.
  The most recent reset can be **undone** if it was logged by mistake

### Trackers and people

- **Shared trackers** for every user (3 each by default, adjustable), each with its own page (`/t/<slug>`),
  count mode, theme, holiday mode, effects, title style, links and public/private setting
- **People on a tracker**: its owner adds accounts that only work on that tracker, as a **Member** (view and
  log incidents) or **Manager** (also edit it and manage its people and API keys). They can't create trackers
- **All Trackers** view for admins: turn every tracker off at once, turn one off, or delete one

### Look and feel

- **Themes** (69) in Big Ten, Sports, Nature, Spooky, Holiday, Cyberpunk, Retro Gaming, Terminal and Classic,
  with optional **random rotation** on a timer. Text stays readable on every theme: any text color too close
  to its background is lightened just enough to reach 5:1 contrast, keeping its hue
- **Holidays**: 15 holidays (New Year's, Lunar New Year, Valentine's Day, St. Patrick's Day, Easter, Earth
  Day, Pride Month, Independence Day, Halloween, Día de los Muertos, Diwali, Thanksgiving, Hanukkah,
  Christmas, Kwanzaa), each with its own theme and effect. Turn on **holiday mode** and, while a holiday is on, the
  header effect switches to the holiday's (Christmas lights, jack-o'-lanterns, hearts…) **drawn in your
  theme's colors**: your theme keeps its name and colors, so a maize-and-blue theme gets maize-and-blue
  Christmas lights. Tick **Use holiday colors** to bring in the holiday's colors too, as much as you like:
  **Subtle** (holiday accents), **Balanced** (default: your main color, holiday accents, a tinted
  background), **Festive** (holiday colors lead) or **Holiday only**. Pick **which holidays to use**, and
  **change when each one starts and stops** (Christmas runs all of December and Halloween all of October
  unless you change them): the change is saved as days around the holiday, so it repeats every year, even
  for holidays whose date moves. When two holidays share days, one shows; see
  [Holiday rules](#-holiday-rules)
- **Header effects** (55), animated behind the title:
  - Weather: Lightning (default), Thunderstorm, Rain, Snow, Aurora
  - Weather builds up along the bottom of the header: snow (and Christmas snow) settles in mounds,
    a blizzard drifts deeper downwind, hail heaps up, a sandstorm builds dunes and rain leaves
    puddles. It stays low, and page backgrounds don't do it
  - Natural disasters: Earthquake, Tornado, Volcano, Meteor Shower, Tsunami, Sandstorm, Hailstorm, Blizzard
  - Spooky: Blood Drip, Toxic Slime, Haunted Night
  - Gaming: 8-Bit Loot, Synthwave Grid, Warp Speed
  - Sports: Football, Basketball, Soccer, Baseball, Hockey, Stadium, Race Day
  - Cyber: Glitch, Binary Rain, Radar Sweep, Packet Storm, Firewall
  - Calm and party: Fireflies, Bubbles, Cherry Blossoms, Autumn Leaves, Confetti, Fireworks
  - Holidays: New Year's, Lanterns, Hearts, Shamrocks, Spring Eggs, Sprouts, Rainbow, Jack-o'-Lanterns,
    Marigolds, Diyas, Harvest, Menorah, String Lights, Kinara (the menorah and kinara light one candle per
    night of the holiday)
  - Smart: **Match Theme** (each theme has an effect that suits it), **Streak Mood** (on fire at 0 days,
    fireworks after a month), **Holiday Calendar** (today's holiday, otherwise Match Theme), or None
  - Three strengths, live preview while you choose, and colors that follow the theme
- **Background effects**: the Matrix code rain (default, in the theme's main color) or any of 38 full-page
  effects, Match Theme, Streak Mood, Holiday Calendar or none; set separately from the header
- **Title wording**: how the tracker name moves. **Match Effect** (default) picks a style that suits the
  header effect, or choose one: Surge, Broken, Steady, Glitch, Decrypt, Typewriter, Alarm, Wave, Bounce,
  Heartbeat, Shimmer, Chrome, Burning, Frozen, Haunted, Quake or Plain. Words never break across lines on phones
- **Title icons**: the emoji beside the name follow the header effect (⚠️ for lightning, 🌋 for volcano,
  🎄 for string lights…), or use the title's own emoji, or none

### The menu

- A **gear menu** for everyone. Visitors get history and links; signed-in people get settings by permission
- A **home screen** with quick actions (History, Log incident) and sections grouped as Tracker, Look & Feel,
  Content, Admin and Account. Each row shows its current value, e.g. "Matrix · random" or
  "Days until · Mar 1, 2027"
- **Search** (press `/`), one page per section with a Back button (Esc also goes back), tabs for the
  effects and for each shared tracker (Details, Count, Look, Links, People, API), and a save bar that
  appears only when something has changed. Rarely used reset tools sit in a collapsed Danger zone

### Integrations

- **Reset API keys** (admins, and a tracker's owner and managers for that tracker), a **Slack slash command**
  (`/incident`) and an **MCP server** for AI assistants, each with its own list of who may reset. All three
  report a countdown when a tracker is counting down
- **SANS ISC threat level** (Infocon) shown on the counter (with `TRACKER_EDITION=security`)
- A **security-events ticker** with its own name, speed and feed list

### Admin and security

- **Permissions per account**: reset the counter, change settings, admin
- **Built-in backups**: automatic and on-demand, with download, restore and a movable database location
- **Export incidents** (gear → 📤 Export Incidents): download history as **CSV** (Excel, Numbers, Google Sheets)
  or **JSON**, for every tracker or one, for all time, a year or a single month. Each row has the tracker,
  UTC and local time, reason, who logged it and how long the streak before it lasted. Exports are recorded
  in the Activity Log
- **Security**: 14-character minimum passwords, bcrypt hashing, 30-day sessions that renew on each visit,
  changing a password signs out other sessions, optional sign-in restriction by country
- Footer text and a source-code link that only admins see
- Works on phones, tablets and desktops

## 🎄 Holiday rules

Holidays only change the header (and, with **Use holiday colors**, the colors) when **holiday mode** is on.
Each holiday shows for a range of days around its **actual day(s)**: the day itself, or several for holidays
that last longer.

| Holiday | Shows (default) | Actual day(s) |
|---|---|---|
| 🥂 New Year's | Dec 31 – Jan 1 | Dec 31 – Jan 1 |
| 🏮 Lunar New Year | 1 day before – 2 after | the day (moves) |
| 💘 Valentine's Day | Feb 13 – 14 | Feb 14 |
| ☘️ St. Patrick's Day | Mar 16 – 17 | Mar 17 |
| 🐣 Easter | 2 days before – the day | the day (moves) |
| 🌍 Earth Day | Apr 22 | Apr 22 |
| 🌈 Pride Month | Jun 1 – 30 | the whole month |
| 🎆 Independence Day (US) | Jul 3 – 4 | Jul 4 |
| 🎃 Halloween | **all of October** | Oct 31 |
| 💀 Día de los Muertos | Nov 1 – 2 | Nov 1 – 2 |
| 🪔 Diwali | 2 days before – 2 after | the day (moves) |
| 🦃 Thanksgiving (US) | 3 days before – 1 after | the 4th Thursday of November |
| 🕎 Hanukkah | its 8 nights, plus the morning after | the 8 nights (moves) |
| 🎄 Christmas | **all of December** | Dec 25 |
| 🕯️ Kwanzaa | Dec 26 – Jan 1 | all 7 days |

You can change how many days each one shows before and after its main day (0–60) on the Holidays page;
the change repeats every year, even for holidays whose date moves. Dates that move (Lunar New Year,
Diwali, Hanukkah, Easter) are built in through 2030–2035.

**Only switched-on holidays count.** A holiday you've unchecked never shows, never wins or loses an overlap,
and never joins in; the others behave as if it weren't there. So with Kwanzaa unchecked, Hanukkah shows
all day on its nights, and with Hanukkah unchecked there's no menorah.

**When holidays share days**, only one shows. They're compared in this order:

1. **Its actual day beats a lead-up day.** A holiday on its actual day(s) wins over one that's only
   counting down to (or just after) its day. If neither is on its actual day, the one closer to it wins.
2. **The shorter one.** If both are on their actual days, the one with fewer actual days wins, so a
   one-day holiday isn't hidden by a week-long one.
3. Then the shorter range, then the order in the table above.

**Hanukkah wins at night over Kwanzaa.** When both are on, Kwanzaa shows during the day and Hanukkah
from 5 PM to 6 AM (tracker time), since its candles are lit at night. A Hanukkah night lasts until 6 AM, so
the candle count doesn't change at midnight.

**Hanukkah joins in.** On each of its eight nights its menorah is drawn alongside whatever holiday is
showing, lit for that night (next to the kinara during Kwanzaa).

What this means with the defaults:

| Days | Shows |
|---|---|
| October | Halloween, except Diwali on its days when they overlap (e.g. Oct 27–30, 2027) |
| December | Christmas, except Hanukkah's nights, Kwanzaa (Dec 26 – 30) and New Year's Eve |
| Dec 25 during Hanukkah | Christmas, with the lit menorah |
| Dec 26 – 30 during Hanukkah | Kwanzaa by day (with the lit menorah), Hanukkah from 5 PM to 6 AM |
| Dec 31 – Jan 1 | New Year's (with the menorah if it's still Hanukkah) |
| Feb 13 – 14 if Lunar New Year is close | Each on its own day |

The Holidays page shows which holiday is on now, and marks any others on that day as **also today**.
To preview a date or time (e.g. `HOLIDAY_DATE=2027-12-26T20:00`), see `HOLIDAY_DATE` under [Settings and previews](#settings-and-previews).

## 👥 Roles and permissions

**Site-wide accounts**

| Can do | Visitor | Signed in | + Reset | + Settings | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| View counter, history, links, share pages | ✅ | ✅ | ✅ | ✅ | ✅ |
| Own trackers (create up to the limit, edit, reset, delete, people, API keys) | | ✅ | ✅ | ✅ | ✅ |
| Change own password | | ✅ | ✅ | ✅ | ✅ |
| Log an incident / undo the latest reset / set the start date on the main tracker | | | ✅ | | ✅ |
| Main tracker title, count mode (since/until), theme, holidays, header and background effects, title wording and icons, rotation, ticker, feeds | | | | ✅ | ✅ |
| Main tracker links, users, API keys, endpoints, database and backups, action log, clear record | | | | | ✅ |
| All Trackers: turn trackers off, delete any tracker, set the trackers-per-person limit | | | | | ✅ |
| See the footer text and source-code link | | | | | ✅ |

**People on one tracker** (added from that tracker's 👥 People, or by an admin under Users)

| Can do on that tracker | Member | Manager | Owner | Admin |
|---|:-:|:-:|:-:|:-:|
| View it, even if private; log an incident; undo the latest reset | ✅ | ✅ | ✅ | ✅ |
| Edit name, count mode, theme, holiday mode, effects, links, start date; API keys; add people and change their role | | ✅ | ✅ | ✅ |
| Delete the tracker | | | ✅ | ✅ |

Accounts made for one tracker can't create trackers, can't get site-wide rights and are deleted with the
tracker. An API key stops working if whoever made it loses the right to manage that tracker's keys.

A tracker that's **turned off** keeps its data. Its page says it's off; nobody can reset or edit it (except
admins editing), its API keys, Slack and MCP calls are refused, and no new trackers can be made while all
trackers are off. The main tracker is never affected.

## 📦 Install

### TL;DR setup

```bash
git clone <this-repo-url> days-since && cd days-since
npm install && npm install --prefix client
npm run dev
```

Open `http://localhost:5173`, sign in as **`admin`** with the one-time password printed in the terminal, and
change it (gear → 🔐 My Account). That's it; the database is created for you.

To put it online, pick one:

| Where | How |
|---|---|
| **Fly.io** (cheapest always-there option) | Follow [docs/DEPLOY.md](docs/DEPLOY.md): about 10 minutes, then every push to `main` deploys itself |
| **Any server with Docker** | `docker build -t days-since .` then the `docker run` command below |
| **Any server with Node 22** | `npm ci && npm ci --prefix client && npm run build`, then `NODE_ENV=production JWT_SECRET=... npm start` |

### What you need

- **Node.js 22 or newer** (for running it yourself) or **Docker**
- Nothing else: SQLite is built in, and the database file is created and upgraded automatically on start

### Step by step (your own computer)

1. **Get the code and install packages**

   ```bash
   git clone <this-repo-url> days-since
   cd days-since
   npm install                  # server packages
   npm install --prefix client  # web page packages
   ```

2. **Start it**

   ```bash
   npm run dev                  # API on :3001, web page on :5173 (reloads as you edit)
   ```

3. **Sign in.** On a brand-new database the server creates an `admin` account and prints a one-time
   password once:

   ```
   ✓ Created admin user "admin". One-time password (shown only now): ...
   ```

   Open `http://localhost:5173`, open the ⚙ gear, sign in, then change the password straight away
   (gear → 🔐 My Account). To choose it yourself instead, set `ADMIN_INITIAL_PASSWORD` (14+ characters)
   before the very first start.

4. **Make it yours** from the gear menu: title (📝 Title & Text), theme (🎨), effects (✨), holidays (🎁),
   links, and people (👥 Users). The data lives in `data/incidents.db`.

### Running it for real (Docker)

```bash
docker build -t days-since .
docker run -d --name days-since -p 3001:3001 \
  -e JWT_SECRET="$(openssl rand -base64 32)" \
  -e TRACKER_TIMEZONE=America/New_York \
  -v days-since-data:/app/data \
  days-since
docker logs days-since   # the one-time admin password is here on the first start
```

Open `http://<server>:3001`. Keep the `-v` volume: it holds the database and backups. Put it behind HTTPS
(a reverse proxy such as Caddy or nginx, or your host's load balancer) before sharing the link.

### Running it for real (Node, no Docker)

```bash
npm ci && npm ci --prefix client
npm run build                                   # builds the web page into client/dist
NODE_ENV=production JWT_SECRET="$(openssl rand -base64 32)" npm start   # serves everything on :3001
```

Use a process manager (systemd, pm2) to keep it running, and keep the `data/` folder backed up or on
persistent storage. `JWT_SECRET` must stay the same between restarts, or everyone gets signed out.

### Settings and previews

Every setting is an environment variable (full list in [Configuration](#️-configuration)). To try some
locally, copy `.env.example` to `.env`, edit it, and load it before starting:

```bash
set -a; source .env; set +a; npm run dev
```

To see what a holiday looks like without waiting for it, start the server with `HOLIDAY_DATE` and turn on
holiday mode in gear → 🎁 Holidays:

```bash
HOLIDAY_DATE=2026-12-20 npm run dev   # acts as if it were Christmas week
```

## ⚙️ Configuration

| Variable | Required | Purpose |
|---|---|---|
| `JWT_SECRET` | Yes in production | Signs login sessions. The server refuses to start in production without it. |
| `NODE_ENV` | | `production` on Fly |
| `PORT` | | API port (default `3001`) |
| `SLACK_SIGNING_SECRET` | For Slack | Your Slack app's signing secret; every Slack request is verified with it |
| `SLACK_ALLOWED_USERS` | | Optional comma-separated Slack user IDs allowed to reset from Slack (anyone can check status and history) |
| `MCP_ALLOWED_USERS` | For MCP resets | Comma-separated identities (e.g. emails) allowed to reset through MCP. Not set = MCP can't reset. |
| `MCP_USER_HEADER` | | Header your MCP gateway puts the caller's identity in (default `X-User-Email`) |
| `ADMIN_INITIAL_PASSWORD` | | Password for the `admin` account created on the very first start. Not set = a random one is printed in the log. Ignored once an admin exists. |
| `DEFAULT_THEME` | | Theme for a new install and for new trackers (default `Matrix`; any theme name from the Theme menu) |
| `FOOTER_TEXT` | | Text in the bottom-left footer, shown only to signed-in admins, e.g. `Powered by Example Security Team` (default: none) |
| `SOURCE_URL` | | `https://` link to your copy of the source code, shown in the footer to signed-in admins only (default: none) |
| `LOGIN_COUNTRIES` | | ISO country codes allowed to sign in, e.g. `US` or `US,CA`. Looked up with ipapi.co; if the lookup fails the sign-in is allowed. Not set = anywhere. |
| `TRACKER_URL` | | Your custom domain, used by the wake-up workflow (default `https://<app>.fly.dev`) |
| `TRACKER_EDITION` | | Starting wording for a new install. Unset (default): general wording ("Event Tracker", "Days Since & Days Until", "Event", a **Latest Updates** feed of tips). `security`: cybersecurity wording ("Incident Tracker", "Major Cyber Security Event", a **Security Events Feed** of sample headlines, and the SANS ISC threat level). Everything can be renamed in the gear menu; a site that has saved its own wording keeps it |
| `TRACKER_TIMEZONE` | | IANA time zone the days tick over in (at the rollover time, 6:00 AM by default), and that sets weekdays vs. weekends for uptime (default `America/New_York`) |
| `DATABASE_PATH` | | Database file. Set = fixed (can't be changed in the app). Not set = `./data/incidents.db`, or whatever an admin picks in 🗄️ Database. |
| `BACKUP_DIR` | | Where backups are saved (default: a `backups` folder next to the database) |
| `BACKUP_EVERY_HOURS` | | Hours between automatic backups (default `24`; `0` turns them off) |
| `BACKUP_KEEP` | | How many automatic backups to keep (default `7`) |
| `CONFIG_DIR` | | Where the app saves a database location chosen in the app (default `./data`) |
| `MAX_RESTORE_UPLOAD` | | Largest database file accepted for restore by upload (default `200mb`) |
| `FLY_APP_NAME` | | Set by Fly automatically; enables the weekday keep-awake ping |
| `HOLIDAY_DATE` | | For testing only: `YYYY-MM-DD` (noon) or `YYYY-MM-DDTHH:MM` makes holidays act as if it were then, to preview a holiday's theme and effects (default: today) |

**Secrets** (`JWT_SECRET`, `SLACK_SIGNING_SECRET`, `ADMIN_INITIAL_PASSWORD`) go in `flyctl secrets set NAME=value`.
**Site details** (`DEFAULT_THEME`, `FOOTER_TEXT`, `SOURCE_URL`, `LOGIN_COUNTRIES`, `TRACKER_URL`, `TRACKER_TIMEZONE`, the MCP and Slack lists) can go in the
`[env]` section of `fly.toml`.

## 🚀 Deployment (Fly.io)

See **[docs/DEPLOY.md](docs/DEPLOY.md)** for a step-by-step first deploy. In short:

- Once a `FLY_API_TOKEN` repository secret is set, every push to `main` deploys through GitHub Actions,
  after the [security checks](#️-security-checks) pass. Without the secret the deploy job is skipped.
- To deploy by hand: `flyctl deploy`.
- The SQLite database lives on a Fly volume mounted at `/app/data`.

### Uptime schedule

- **Monday–Friday** (in `TRACKER_TIMEZONE`): always on. The server pings its own Fly address once a minute so it is
  never idle.
- **Saturday–Sunday:** when nobody is using it, Fly **suspends** the machine (its memory is saved). The
  next request, whether a visitor, Slack or MCP, resumes it in a few hundred milliseconds, with no
  separate wake-up call needed. After a deploy, or if Fly loses the snapshot, the first request does a
  normal cold start instead (a few seconds).
- `.github/workflows/wake.yml` pings the site Monday at 12:00 AM, weekdays at 5:50 AM, and daily at
  6:02 AM. Its times are written for the default time zone and rollover; shift them if you change
`TRACKER_TIMEZONE` or the rollover time (a sleeping machine still catches up as soon as someone visits).

Day counts never depend on the machine being awake: every count catches up on the daily rollovers it
missed the next time it is read.


## 🔌 Endpoints

Every endpoint lives on **your own tracker's address**. Wherever this README says
`https://<your-tracker-host>`, use the address your copy runs at: your custom domain, or
`https://<your-app>.fly.dev`. Nothing points at anyone else's server.

You never have to build these by hand:
- **🔌 Endpoints** (admin, in the gear menu) lists every machine endpoint with this site's real address
  and a copy button. It also shows whether Slack and MCP are set up, without revealing any secrets.
- When an admin creates a key in **🔑 API Tokens**, the box that shows the new key also gives you:
  - the `curl` command for the reset API;
  - the **Slack Request URL** with the key already in it;
  - the **MCP URL and header** for your gateway.

| Use | Method and path | Auth |
|---|---|---|
| Reset from a script or alert | `POST /api/v1/reset` | `X-API-Key` header |
| Status | `GET /api/v1/status` | `X-API-Key` header |
| Recent incidents | `GET /api/v1/history?limit=10` | `X-API-Key` header |
| Slack slash command | `POST /api/v1/slack?key=dsli_...` | Key in the URL + Slack signature |
| MCP server | `POST /api/v1/mcp` | `X-API-Key` or `Authorization: Bearer` |

To point Slack or an MCP gateway at a different address (e.g. after adding a domain), paste the new
address into the Slack command's Request URL or the gateway's server URL. The key stays the same.

## 🗄️ Database and backups

Everything lives in one SQLite file. Admins manage it from **🗄️ Database** in the gear menu.

**What the screen shows**
- Where the file is, and whether that location is the default, chosen in the app, or fixed by
  `DATABASE_PATH`.
- Size, last write, SQLite version, journal mode, and row counts for every table.

**Backups**
- **Automatic:** every `BACKUP_EVERY_HOURS` (default 24). The newest `BACKUP_KEEP` (default 7) are kept; older automatic ones are deleted.
  The check runs hourly, so a backup that was due while the machine was asleep happens when it wakes.
- **Back up now** makes a manual backup at any time.
- **⬇** downloads any backup as a `.db` file.
- **Safety backups:** taken automatically before every restore or switch.
- Manual and safety backups stay until you delete them (**✕**).
- Backups are consistent snapshots (`VACUUM INTO`), so they're safe to take while the tracker is in use.

**Restore**
- **↩** restores a saved backup. **Restore from a file** restores a `.db` you downloaded earlier.
- The file is checked before anything changes: it must be a SQLite database, pass an integrity check,
  contain the tracker's tables, and have at least one admin.
- A safety backup of the current data is taken first, and older backups are upgraded automatically.
- Restoring asks for your password and reloads the page. Everything goes back to that point in time:
  trackers, history, users and settings.

**Changing where the database lives**
- Type a file path on the server, then choose:
  - **Move the current data to this new file:** copies everything there and uses it from now on. The old
    file is left in place.
  - **Use the tracker database already there:** switches to an existing tracker database. A safety backup
    of the current one is taken first.
- The choice is saved in `CONFIG_DIR/database.json` and survives restarts.
- If `DATABASE_PATH` is set, the location is fixed and can only be changed there.
- On Fly, only the volume (`/app/data`) survives a deploy. The screen warns you if you pick anything else.

From the command line, a backup is just a file copy of a snapshot:

```bash
flyctl ssh sftp get /app/data/backups/<backup-file>.db ./ -a <your-app>
```

---

## 🌐 API

All endpoints are under `/api` on your tracker's host. Request and response bodies are JSON unless noted.

**Authentication**

- **Sessions:** `POST /api/login` returns a token. Send it as `Authorization: Bearer <token>`. Sessions
  last 30 days, and `GET /api/me` returns a renewed one.
- **API keys:** machine endpoints use a tracker's key sent as `X-API-Key: dsli_...`.

**Tracker ids:** `:id` is a tracker's numeric id. The tokens, start-date and count-mode endpoints also
accept `global` for the main tracker.

**Errors** come back as `{"error": "..."}` with a 4xx/5xx status.

### Machine API (API key)

| Method | Path | Body | Notes |
|---|---|---|---|
| `POST` | `/api/v1/reset` | `{"reason": "..."}` | Resets the key's tracker to 0. One reset per minute per key. Sending the same reason as the latest reset within 10 minutes returns `duplicate: true` and doesn't reset again. |
| `GET` | `/api/v1/status` | | `{tracker, days_since, longest_streak, last_reset_time, threat_level, count_mode}`, plus the countdown fields when counting down (Slack and MCP status then say how many days are left) |
| `GET` | `/api/v1/history?limit=10` | | `{tracker, incidents: [{id, reason, reset_at, streak_days}]}`, newest first (limit 1–50) |
| `POST` | `/api/v1/mcp` | MCP JSON-RPC | MCP server; see [MCP setup](#-mcp-setup) |
| `POST` | `/api/v1/slack?key=dsli_...` | Slack form post | Slack slash command; see [Slack setup](#-slack-setup) |

```bash
curl -X POST https://<your-tracker-host>/api/v1/reset \
  -H "X-API-Key: dsli_your_key" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Phishing compromise on finance laptop"}'

curl https://<your-tracker-host>/api/v1/status -H "X-API-Key: dsli_your_key"

curl "https://<your-tracker-host>/api/v1/history?limit=5" -H "X-API-Key: dsli_your_key"
```

API keys are made by admins in gear → Admin → 🔑 API Tokens, or by a tracker's owner or managers in
gear → 📊 My Trackers → the tracker → API. Each key belongs to one tracker:
- The key is shown once. Only a hash is stored.
- Keys can be revoked any time.
- A key stops working if whoever made it is deleted or loses the right to manage that tracker's keys.
- Resets made through a key show in History and can be undone like any other reset.

### Public

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/health` | `{ok, awakeWindow}` |
| `GET` | `/api/global-counter` | Main tracker count, last reset, longest streak, plus `count_mode` and, when counting down, `target_date, target_label, days_until, days_past, countdown_total, target_status` (`ahead`, `today` or `passed`) |
| `GET` | `/api/global-settings` | Title, subtitle, incident type, links, ticker name and speed, timezone, theme rotation, `holiday` (today's, or null), `holiday_themes` (holiday mode), `holiday_colors`, `holiday_blend`, `holiday_set` |
| `GET` | `/api/global-theme` | Active theme colors. During a holiday in holiday mode it adds `holiday`, `holiday_mode` and `holiday_colors`; with holiday colors on, the colors are blended (`holiday_blend`) and `holiday_theme` says from which theme. The name stays your theme's |
| `GET` | `/api/holidays` | `{holiday_themes, holiday_blend, enabled, current, holidays}`: every holiday with its current or next dates, soonest first |
| `GET` | `/api/themes` | All themes with category |
| `GET` | `/api/t/:slug` | A shared tracker (private ones only for its people and admins), with its effects, title style, `holiday`, `holiday_themes`, `holiday_blend`, `holiday_theme_active` and the same count fields as above. While a holiday is showing, its `theme` is the blended one and `base_theme` names the tracker's own |
| `GET` | `/api/counter/:id` | A tracker by id |
| `GET` | `/api/counter/:id/history?page=1&year=2026&month=12` | 10 per page, newest first: `{entries, total, page, pages, per_page, year, month, periods: [{year, month, count}], latest_id, can_undo, can_clear_record, longest_streak}`. `year` and `month` are optional filters in the tracker's time zone; usernames only for signed-in users |
| `GET` | `/api/counter/:id/feeds` | Ticker feed sources |
| `GET` | `/api/security-events` | Latest events for the ticker |
| `GET` | `/api/threat-level` | SANS ISC Infocon `{level, checkedAt}` (green/yellow/orange/red) |
| `GET` | `/api/user-ip` | Caller's IP as the server sees it |

### Session

| Method | Path | Body | Who |
|---|---|---|---|
| `POST` | `/api/login` | `{username, password}` | Anyone (from `LOGIN_COUNTRIES`, if set) → `{token, user, ip}` |
| `GET` | `/api/me` | | Signed in → user, permissions and a renewed token |
| `POST` | `/api/me/password` | `{current, next}` | Signed in; `next` ≥ 14 characters → new token, other sessions signed out |
| `GET` / `POST` | `/api/my-theme` | `{themeName}` | Signed in; personal theme preference |

### Trackers

| Method | Path | Body | Who |
|---|---|---|---|
| `GET` | `/api/my-counters` | | Signed in; trackers you own or were added to, with your `role`, `can_edit`, `can_delete` |
| `POST` | `/api/counters` | `{name, subtitle?, incident_type?}` | Signed in, up to the trackers-per-person limit (admins unlimited; one-tracker accounts can't) |
| `PUT` | `/api/counter/:id` | Any of `name, subtitle, incident_type, slug, theme_name, is_public, holiday_themes, holiday_colors, holiday_blend, links` (≤ 3 `{label, url}`), `header_effect, header_effect_level, background_effect, background_effect_level, title_style, title_icons` | Owner, manager or admin |
| `PUT` | `/api/counter/:id/count-mode` | `{mode: "since"\|"until", target_date?: "YYYY-MM-DD", target_label?}`: `until` needs a date of today or later. Returns the countdown fields. Use `global` as the id for the main tracker | Main tracker: settings permission. Others: owner, manager or admin |
| `DELETE` | `/api/counter/:id` | | Owner or admin (not the main tracker); also deletes accounts made only for it |
| `POST` | `/api/counter/:id/reset` | `{reason}` | Main tracker: reset permission. Others: owner, manager, member or admin |
| `DELETE` | `/api/counter/:id/history/:entryId` | | Same as reset; undoes the **latest** reset only and restores the count |
| `POST` | `/api/counter/:id/streak/clear` | | Main tracker: admin. Others: owner or admin |
| `POST` | `/api/counter/:id/start-date` | `{date: "YYYY-MM-DD", time?: "HH:MM", preview?: true}`; time defaults to the rollover time in the tracker time zone. Sets the count to the daily rollovers since then; can't be in the future or before the last logged incident. `preview` only returns `{days, record, new_record}`. Use `global` as the id for the main tracker | Main tracker: reset permission. Others: owner, manager or admin |
| `POST` | `/api/counter/:id/increment` | | Admin; adds one day |

### People on a tracker

| Method | Path | Body | Who |
|---|---|---|---|
| `GET` | `/api/counter/:id/people` | | Owner, manager or admin |
| `POST` | `/api/counter/:id/people` | `{username, password, role}`: `role` is `member` or `manager`; up to 25 per tracker | Same; creates an account that only works on this tracker |
| `PATCH` | `/api/counter/:id/people/:userId` | `{role?, password?}` (password only for this tracker's own accounts) | Same; not for yourself |
| `DELETE` | `/api/counter/:id/people/:userId` | | Same; a one-tracker account is deleted with its keys |

### Feeds

| Method | Path | Body | Who |
|---|---|---|---|
| `POST` | `/api/counter/:id/feeds` | `{feed_name, feed_type}` | Main tracker: settings permission. Others: owner/admin |
| `PATCH` | `/api/counter/:id/feeds/:feedId` | `{enabled}` | Same |
| `DELETE` | `/api/counter/:id/feeds/:feedId` | | Same |

### Main tracker settings

| Method | Path | Body | Who |
|---|---|---|---|
| `POST` | `/api/global-settings` | `tracker_name, tracker_subtitle, incident_type, incident_font_size, ticker_speed, ticker_title` (≤ 40 chars; blank = default), `timezone, background_pulse_enabled` | Settings permission |
| `POST` | `/api/global-theme` | `{themeName}` | Settings permission |
| `PUT` | `/api/theme-rotation` | `{enabled?, minutes?, pool?, shuffleNow?}`: `minutes` is one of 5, 15, 30, 60, 180, 360, 720, 1440; `pool` is `all` or a theme category | Settings permission |
| `PUT` | `/api/header-effect` | Any of `{effect, level, background, background_level, title_style, title_icons}`. `effect`: `lightning, storm, rain, snow, aurora, earthquake, tornado, volcano, meteors, tsunami, sandstorm, hail, blizzard, blood, slime, haunted, arcade, synthwave, warp, football, basketball, soccer, baseball, hockey, stadium, racing, glitch, binary, radar, network, firewall, fireflies, bubbles, sakura, leaves, confetti, fireworks, newyear, lanterns, hearts, shamrocks, eggs, sprouts, rainbow, pumpkins, marigolds, diyas, harvest, menorah, lights, kinara, theme, mood, holiday, none`. `background`: `matrix`, `theme`, `mood`, `holiday`, `none` or one of the full-page effects (`rain, snow, blizzard, hail, aurora, meteors, sandstorm, tsunami, tornado, volcano, blood, slime, haunted, arcade, synthwave, warp, stadium, glitch, binary, network, firewall, fireflies, bubbles, sakura, leaves, confetti, fireworks, newyear, lanterns, hearts, shamrocks, eggs, sprouts, rainbow, pumpkins, marigolds, harvest, lights`). Levels are `low`, `normal` or `high`. `title_style`: `match, surge, broken, steady, glitch, decrypt, typewriter, alarm, wave, bounce, heartbeat, shimmer, chrome, burning, frozen, haunted, quake, plain`. `title_icons`: `effect`, `title` or `none` | Settings permission |
| `PUT` | `/api/holidays` | `{themes?: bool (holiday mode), colors?: bool (use holiday colors), blend?: 25\|50\|75\|100, enabled?: [ids], dates?: {id: {before, after} \| null}}`: `dates` sets how many days (0–60) each holiday shows before and after its main day; `null` goes back to the usual dates. `blend` is Subtle (25), Balanced (50), Festive (75) or Holiday only (100). `GET /api/holidays` returns each holiday's `day`, `start`, `end`, `before`, `after`, whether it's `custom`, and `sharing` (on today but another one is showing); `current.also` lists the others on today, and `current.joined` any that draw alongside it (Hanukkah's menorah, with its `day`). Ids are `newyear, valentine, stpatrick, earthday, july4, muertos, halloween, thanksgiving, christmas, hanukkah, diwali, lunar, easter, kwanzaa, pride` | Settings permission |
| `GET` | `/api/rollover` | When the day count goes up each day: `{time: "HH:MM", timezone}` | Anyone |
| `PUT` | `/api/rollover` | `{time: "HH:MM"}` (24-hour) changes it for every tracker. Never adds or skips a day: if today's count-up already happened it next happens tomorrow at the new time | Settings permission |
| `PUT` | `/api/global-links` | `{links: [{label, url}]}` (≤ 12, http/https only) | Admin |

### Users (admin)

| Method | Path | Body |
|---|---|---|
| `GET` | `/api/users` | |
| `POST` | `/api/users` | `{username, password, can_reset?, can_edit_settings?, is_admin?}`, or `{username, password, scope_counter_id, role}` for an account that only works on one tracker; password ≥ 14 characters |
| `PUT` | `/api/users/:id` | Any of `password, can_reset, can_edit_settings, is_admin`; a new password signs that user out |
| `DELETE` | `/api/users/:id` | Also removes their API keys |

### All trackers (admin)

| Method | Path | Body |
|---|---|---|
| `GET` | `/api/admin/trackers` | → `{enabled, trackers: [...]}` with owner, people, key and incident counts |
| `PUT` | `/api/admin/trackers` | `{enabled}`: turn every tracker except the main one on or off |
| `PATCH` | `/api/admin/trackers/:id` | `{disabled}`: turn one tracker off or on |
| `GET` / `PUT` | `/api/admin/limits` | `{max_trackers_per_user}`: 0–100, default 3 |

Delete a tracker with `DELETE /api/counter/:id`.

### API keys (admin, or a tracker's owner and managers for that tracker)

| Method | Path | Body |
|---|---|---|
| `GET` | `/api/admin/token-trackers` | Every tracker with owner and key count |
| `GET` | `/api/counter/:id/tokens` | |
| `POST` | `/api/counter/:id/tokens` | `{name}` → includes the plaintext `token` once; up to 10 per tracker |
| `DELETE` | `/api/counter/:id/tokens/:tokenId` | |

### Admin utilities

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/action-log` | Last 100 actions |
| `GET` / `DELETE` | `/api/failed-logins` | View / clear failed logins |
| `POST` | `/api/admin/reset-global-counter-action` | Reset permission; start fresh: count 0, no last reset, record cleared |
| `POST` | `/api/admin/reset-to-midnight-action` | Reset permission; sets the last reset to 12:00 AM today |
| `POST` | `/api/admin/reset-global-counter` | Admin; count 0 and last reset cleared (no history entry) |
| `DELETE` | `/api/security-events` | Admin; clears the ticker events |
| `GET` | `/api/admin/integrations` | Admin; whether Slack and MCP are set up (no secrets) |

### Database (admin)

| Method | Path | Body | Notes |
|---|---|---|---|
| `GET` | `/api/admin/database` | | Location, size, SQLite details, table row counts, backup settings and list |
| `POST` | `/api/admin/database/backups` | | Make a manual backup |
| `GET` | `/api/admin/database/backups/:name` | | Download a backup |
| `DELETE` | `/api/admin/database/backups/:name` | | Delete a backup |
| `POST` | `/api/admin/database/restore` | `{backup, password}` | Restore a saved backup |
| `POST` | `/api/admin/database/restore-upload` | Raw `.db` file (`application/octet-stream`); `X-Confirm-Password` header | Restore an uploaded file |
| `POST` | `/api/admin/database/location` | `{path, mode: "move" \| "open", password}` | Move the data to a new file, or switch to an existing tracker database |
| `GET` | `/api/admin/export/summary` | | Every tracker with its incident count, and the months that have incidents (`periods.all`, `periods[<counter id>]`) |
| `GET` | `/api/admin/export/incidents?counter=all&format=csv&year=2026&month=12` | | Download incidents. `counter` is `all`, `global` or a tracker id; `format` is `csv` or `json`; `year` and `month` are optional |

---

## 💬 Slack setup

Slack can't send custom headers, so the Slack command uses its own endpoint. The tracker's API key goes
in the URL, and every request must carry a valid Slack signature, so a leaked URL alone can't reset
anything.

1. **Create an API key.** Admins: gear → 🔑 API Tokens, pick the tracker. A shared tracker's owner or
   managers: gear → 📊 My Trackers → the tracker → API. Create a key named e.g. "Slack" and copy it.
2. **Create a Slack app.** At <https://api.slack.com/apps> → *Create New App* → *From scratch*, pick your
   workspace.
3. **Add the signing secret to the tracker.** Under *Basic Information → App Credentials*, copy the
   **Signing Secret**, then run:
   ```bash
   flyctl secrets set SLACK_SIGNING_SECRET=your_signing_secret
   ```
4. **Add a slash command.** Under *Slash Commands → Create New Command*:
   - Command: `/incident`
   - Request URL: `https://<your-tracker-host>/api/v1/slack?key=dsli_your_key`
   - Short description: `Days since the last incident`
   - Usage hint: `[history | reset [what happened] | help]`
5. **Install the app.** Under *Install App*, install it to the workspace.
6. **Optional: restrict who can reset.** Run
   `flyctl secrets set SLACK_ALLOWED_USERS=U012ABCDEF,U034GHIJKL`. These are Slack member IDs, found under
   profile → ⋯ → *Copy member ID*. Everyone can still check the status.

Commands:

| Command | Result |
|---|---|
| `/incident` | Days since the last incident, record, last incident and SANS level (only you see it). A countdown tracker answers with the days left instead |
| `/incident history [number]` | The most recent incidents (default 5, up to 20), with how long each streak lasted (only you see it). `recent` and `list` also work. |
| `/incident reset` | Logs an incident with no reason, resets the counter and posts it in the channel |
| `/incident reset <what happened>` | Same, with a reason saved in History |
| `/incident help` | Lists the commands |

Slack resets are recorded in History as `<what happened> (via Slack by @name)`, or `No reason provided (via Slack by @name)`, and can be undone there.
If the same person sends the same reset again within 10 minutes (for example, after Slack showed a
timeout), the tracker answers "Already logged" instead of resetting a second time.
For more than one tracker, add another slash command (e.g. `/lab-incident`) with that tracker's key.
All commands share the same app and signing secret.

---

## 🤖 MCP setup

`POST /api/v1/mcp` is an [MCP](https://modelcontextprotocol.io) server. It uses the Streamable HTTP
transport, stateless with JSON responses, and is meant to be added to an MCP gateway. It speaks protocol
versions `2025-06-18`, `2025-03-26` and `2024-11-05`.

**Tools**

| Tool | Who | What it does |
|---|---|---|
| `get_status` | Everyone | Days since the last incident, longest streak, last incident time, SANS ISC level; for a countdown tracker, the days left to its date |
| `list_recent_incidents` | Everyone | Recent incidents (`limit` 1–50, default 10) with reason, time and streak length |
| `reset_counter` | People on `MCP_ALLOWED_USERS` | Resets the counter to 0 and logs an incident, with an optional `reason` |

**Setup**

1. **Create an API key** the same way as for Slack, named e.g. "MCP gateway".
2. **Register the server in your gateway.**
   - URL: `https://<your-tracker-host>/api/v1/mcp`
   - Auth header: `X-API-Key: dsli_your_key` or `Authorization: Bearer dsli_your_key`
   - Keep the key in the gateway. Users never see it.
3. **Forward the caller's identity.** Configure the gateway to send the signed-in user's identity on each
   request in `X-User-Email`. If your gateway uses a different header, set `MCP_USER_HEADER` to its name.
4. **Choose who can reset.** Run:
   ```bash
   flyctl secrets set MCP_ALLOWED_USERS=pat@example.edu,sam@example.edu
   ```
   - Matching ignores case.
   - Everyone else who reaches the server through the gateway can still use `get_status` and
     `list_recent_incidents`.
   - With no list set, `reset_counter` is turned off for everyone.

**Security notes**

- The tracker trusts the identity header because only the gateway holds the API key. Don't hand the key to
  individual clients, or they could send any identity they like.
- MCP resets are limited to one per minute per key, just like the other machine endpoints. The same
  reason from the same person within 10 minutes is treated as a retry and doesn't reset again.
- MCP resets show in History as `<reason> (via MCP by <identity>)`, or `No reason provided (via MCP by <identity>)`, and can be undone there.
- For a second tracker, register a second server in the gateway with that tracker's key.

Test it with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector --cli https://<your-tracker-host>/api/v1/mcp --transport http \
  --header "X-API-Key: dsli_your_key" --method tools/list
```

---

## 🐛 Troubleshooting

- **Slack says "dispatch_failed" or "Invalid Slack signature":** check `SLACK_SIGNING_SECRET` matches the
  app's signing secret exactly, then redeploy or restart.
- **Slack says "Invalid API key":** the key was revoked or mistyped. Create a new one and update the
  command's Request URL.
- **MCP reset says the gateway sent no identity:** the gateway isn't forwarding the user header. Check
  `MCP_USER_HEADER` matches the header it sends.
- **Slack shows `operation_timeout` on the first command of a weekend:** the machine was cold-starting
  (usually right after a deploy). The command still ran. Check History, or just repeat it: a repeated
  reset is recognized and not logged twice.
- **The header effect or colors changed for a holiday:** holiday mode is on (gear → 🎁 Holidays). Turn it
  off, or untick that holiday. If only the colors bother you, untick **Use holiday colors**, or set the
  blend to Subtle.
- **Log incident is missing:** the tracker is counting down (Days Until). Switch it back to Days Since
  under Count & Reset.
- **Logs:** `flyctl logs`
- **Rebuild from scratch:** `flyctl deploy --no-cache`

## 🛡️ Security checks

Free checks run in GitHub Actions ([.github/workflows/security.yml](.github/workflows/security.yml)) on every
push to `main` **before it deploys**, on pull requests, **every day**, and whenever you run them by hand. If
any check fails, the deploy doesn't happen and the site keeps running the last good version. A second daily
job scans the container that's actually running and rebuilds it when a fix is available (below).

| Check | What it does | Fails when |
|---|---|---|
| **Build and start** | Installs everything, checks the server code, builds the web page, starts the server on an empty database and calls a few endpoints | The build breaks, the server doesn't start, or an admin route answers without sign-in |
| **Dependency audit** | `npm audit` for the server and the web page | A package has a **high** or **critical** known vulnerability |
| **Private files stay private** | AI agent instruction files (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.cursor/` and similar) must never be in a public copy | Any such file is tracked in a public copy |
| **Secret scan** | [gitleaks](https://github.com/gitleaks/gitleaks) over the **whole git history** (rules in [.gitleaks.toml](.gitleaks.toml)) | Anything that looks like a real key, token or password is committed |
| **CodeQL** | GitHub's code analysis for JavaScript (`security-extended` queries) | Runs on **public** repositories only (free there; private ones need a paid plan). Findings appear under Security → Code scanning |
| **Daily container scan** | [.github/workflows/container.yml](.github/workflows/container.yml): [Trivy](https://github.com/aquasecurity/trivy) scans the image the Fly app is running, every day at 3:30 AM Eastern | See below |
| **Dependabot** | [.github/dependabot.yml](.github/dependabot.yml): checks **daily** and opens a pull request for package and Action updates | Never fails; it proposes updates |

**Daily container scan and rebuild**

1. Finds the image the Fly machine is running and scans its Alpine and Node packages.
2. If there's a **HIGH** or **CRITICAL** vulnerability **that has a fix**, it rebuilds **the same commit**
   with no cache, which picks up the latest `node:22-alpine` and Alpine updates, and deploys it. It rebuilds
   what's already running, so a rebuild never ships code that hasn't passed the checks.
3. It scans the new image and checks `/api/health`. If anything fixable is still there, the run **fails**
   with the list: that needs a package update in the code, which is usually already a Dependabot pull
   request.

A clean scan changes nothing. To rebuild anyway: Actions → Daily container scan → Run workflow, tick
**Rebuild**. It shares a queue with the normal deploy, so the two never overlap. It needs the same
`FLY_API_TOKEN` secret and a real app name in `fly.toml`; without them it does nothing.

The image is built in two stages, and the running image has only Node and the app: no npm, npx, yarn or
corepack. Those come with the Node base image, the app never uses them, and they're where most
container-scan findings come from. (So `npm` isn't available in `flyctl ssh console`; use `node`.)

**Checking that they work**

- **Actions** tab → **Security checks** shows each run; a green tick on a commit means every check passed.
- To run them now: Actions → Security checks → **Run workflow**.
- Same checks on your own computer:

  ```bash
  npm audit --audit-level=high && npm audit --audit-level=high --prefix client
  gitleaks git --config .gitleaks.toml --redact .     # brew install gitleaks
  ```

- Turn on **Dependabot alerts** and **Dependabot security updates** in Settings → Code security (free).
  Version updates are checked daily; security updates are opened as soon as an advisory is published,
  without waiting for the schedule.
- Same container scan by hand: `trivy image --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed <image>`.
- **Emergency deploy** while a check is failing: Actions → Deploy to Fly.io → Run workflow, tick **Skip the
  security checks**. Fix the check afterwards.
- A doc example that looks like a secret can be allowed in `.gitleaks.toml`; keep the pattern as narrow as
  possible.

## 🤝 Contributing

Pull requests are welcome. Open them against `main`; the security checks run on every PR. Changes are
reviewed and merged upstream, then arrive here in the next sync, and the PR is closed with a note when
that happens. For anything security-related, see [SECURITY.md](SECURITY.md) instead of opening a PR.

## 🔒 Security

See [SECURITY.md](SECURITY.md) for how to report a vulnerability and how to harden a deployment.

## 📄 License

[MIT](LICENSE)
