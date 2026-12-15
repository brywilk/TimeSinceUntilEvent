# 🚨 Days Since Last Incident

A big, animated "**N days since the last event**" counter. It ticks over every day and resets to 0 when
something happens. Run one main tracker for your organization, give teams and projects their own shared
trackers, or count down to a date that matters. Reset it from the web page, a script, Slack or an AI
assistant.

It comes in two wordings, picked when you first install it (see [Editions](#editions)):

- **General** (default): "Event Tracker", "Days Since & Days Until", with a ticker of tips.
- **Security**: "Incident Tracker", "Major Cyber Security Event", a ticker of sample security headlines and
  the SANS ISC threat level.

Everything can be renamed later in the gear menu.

**Built with** Node.js 22, Express and SQLite on the server, and React with Vite for the web page. It runs
as one small Docker container or a plain Node process.

## 📑 Contents

- [Screenshots](#-screenshots)
- [Quick start](#-quick-start)
- [Features](#-features)
- [Holidays](#-holidays)
- [Roles and permissions](#-roles-and-permissions)
- [Configuration](#️-configuration)
- [Deploying](#-deploying)
- [Database and backups](#️-database-and-backups)
- [API](#-api), [Ticketing systems](#-ticketing-systems), [Slack](#-slack-setup), [MCP](#-mcp-setup)
- [Troubleshooting](#-troubleshooting)
- [Security checks](#️-security-checks)
- [Contributing](#-contributing), [Security](#-security), [License](#-license)

## 📸 Screenshots

These come from a demo install with made-up data.

| The tracker | Event history |
|---|---|
| ![A tracker showing 42 days since the last event, with lightning in the header](docs/images/tracker.png) | ![The history page listing past events with reasons and streak lengths](docs/images/history.png) |
| **The gear menu** | **Count and reset settings** |
| ![The gear menu home screen with quick actions and grouped sections](docs/images/menu.png) | ![Count & Reset settings: Days Since or Days Until, start date and the daily rollover time](docs/images/count-settings.png) |
| **Header and background effects** | **Holiday mode (Christmas week)** |
| ![The effects page with a live preview of the header effect](docs/images/effects.png) | ![Christmas lights and settling snow drawn in the Ocean Depths theme's colors](docs/images/holiday.png) |
| **Flag Day (Jun 14)** | |
| ![Flag Day: red, white and blue bunting with little waving flags](docs/images/flagday.png) | |

**Big Ten and Sports themes**, with the Football and Basketball effects, counting up and counting down:

| Big Ten theme, Football, counting up | Big Ten theme, Basketball, counting down |
|---|---|
| ![A gold-and-navy themed tracker with footballs, 17 days since the last turnover](docs/images/bigten-football.png) | ![A red-and-gray themed tracker with a hoop, 23 days until tip-off](docs/images/bigten-basketball.png) |
| **Gridiron (Sports), Football, counting down** | **Hardwood (Sports), Basketball, counting up** |
| ![A green field-themed tracker with footballs, 9 days until the season opener](docs/images/sports-football.png) | ![An orange court-themed tracker with a hoop, 17 days since a missed free throw](docs/images/sports-basketball.png) |

**Fun & Travel themes**, with Match Theme picking the effect:

| Big Top, counting up | Tropical Getaway, counting down |
|---|---|
| ![A red-and-gold circus themed tracker with a striped valance, juggling balls and balloons](docs/images/fun-circus.png) | ![A teal beach themed tracker with the sun, waves and beach balls, 12 days until vacation](docs/images/fun-vacation.png) |
| **Pirate Cove, counting up** | **Space Camp, counting down** |
| ![A gold-and-teal pirate themed tracker with ships sailing the waves and gold coins falling](docs/images/fun-pirate.png) | ![A navy space themed tracker with rockets lifting off, 19 days until launch day](docs/images/fun-spacecamp.png) |

**Anime, Comics and Sci-Fi**, with effects of their own:

| Hero Academy, counting up | Straw Hat Voyage, counting down |
|---|---|
| ![A green hero-school themed tracker with energy flames rising along the header](docs/images/anime-hero.png) | ![A red-and-gold pirate adventure themed tracker with ships on the waves, 26 days until setting sail](docs/images/anime-pirate.png) |
| **Comic Pop, counting up** | **Night Vigilante, counting down** |
| ![A comic book themed tracker with halftone dots and POW, BAM and THWIP bursts](docs/images/comics-pop.png) | ![A black-and-gold night vigilante themed tracker with a full moon and bats, 15 days until a premiere](docs/images/comics-vigilante.png) |
| **Lightblade Duel, counting up** | **Area 51, counting down** |
| ![A starfield themed tracker crossed by blue and red laser bolts](docs/images/scifi-lasers.png) | ![A green alien themed tracker with flying saucers beaming things up, 42 days until first contact](docs/images/scifi-ufo.png) |

**US States and Countries**, each with its own waving flag, title icons and fun things:

| United States | Japan, counting down |
|---|---|
| ![The United States theme: waving US flags, stars and eagles drifting through the header](docs/images/place-usa.png) | ![The Japan theme: waving Japanese flags and cherry blossoms, 40 days until cherry blossom season](docs/images/place-japan.png) |
| **Canada** | **China, counting down** |
| ![The Canada theme: waving Canadian flags and maple leaves, 17 days since the last event](docs/images/place-canada.png) | ![The China theme: waving Chinese flags with lanterns and dragons, 56 days until the Spring Festival](docs/images/place-china.png) |

<details>
<summary>All 100 country flags, as the Place Flag effect draws them</summary>

![The 100 country flags in ranking order, from Switzerland to Angola](docs/images/flags.png)
</details>

**Choosing a theme**: search, a chip for each group, regions for the states and countries, and the ranking order for countries:

![The theme chooser in the menu: a search box, group chips, region chips and country tiles with their flags, sorted by rank](docs/images/theme-picker.png)

<p align="center"><img src="docs/images/phone.png" alt="The tracker on a phone" width="300"></p>

## 🚀 Quick start

You need **Node.js 22 or newer**. Nothing else: SQLite is built in, and the database is created and
upgraded automatically.

```bash
git clone <this-repo-url> days-since && cd days-since
npm install && npm install --prefix client
npm run dev            # API on :3001, web page on :5173 (reloads as you edit)
```

On a brand-new database the server creates an `admin` account and prints a one-time password:

```
✓ Created admin user "admin". One-time password (shown only now): ...
```

1. Open `http://localhost:5173`, click the ⚙ gear and sign in as **`admin`**.
2. Change the password straight away (gear → 🔐 My Account). Passwords are at least 14 characters. To pick
   it yourself instead, set `ADMIN_INITIAL_PASSWORD` before the very first start.
3. Make it yours from the gear menu: 📝 Title & Text, 🎨 Theme, ✨ Effects, 🎁 Holidays, links and
   👥 Users. The data lives in `data/incidents.db`.

To put it online, see [Deploying](#-deploying).

## ✨ Features

### Counting

- **Days Since** (default): the count goes up once a day at the **rollover time** (6:00 AM in your time
  zone unless you change it), with a longest-streak record and a progress bar toward beating it.
- **Change the rollover time** in gear → Count & Reset → *When the number changes*. It applies to every
  tracker and never adds or skips a day: if today's count-up already happened, the next one is tomorrow at
  the new time.
- **Days Until**: any tracker can count down to a date instead (an audit, a launch, a holiday), with a
  label such as "SOC 2 Audit" and a progress bar. On the day it celebrates; afterwards it shows how long
  ago the date was. Switch back to Days Since at any time.
- **Days or hours**: a **Count in Days / Hours** toggle (gear → Count & Reset, or a tracker's Count tab).
  **Days** is the default. **Hours** shows whole hours since the last reset ("77 HOURS SINCE LAST"), or
  hours left until a countdown's date, and updates every hour. Records and the daily rollover stay in days.
- **Start date**: say when the current streak began and the count is worked out from it. The record
  updates when that streak ends.
- **History** with reasons, 10 to a page, newest first. Open it from the gear menu or by **clicking the
  LAST INCIDENT (or LAST EVENT) box** on the tracker. Browse **All**, **By year** (each month shows its
  count) or **By month**. The most recent reset can be **undone** if it was logged by mistake.

### Trackers and people

- **Shared trackers** for every user (3 each by default, adjustable), each with its own page
  (`/t/<slug>`), count mode, theme, holiday mode, effects, title style, links and public/private setting.
- **People on a tracker**: its owner adds accounts that only work on that tracker, as a **Member** (view
  and log) or **Manager** (also edit it and manage its people and API keys).
- **All Trackers** view for admins: turn every tracker off at once, turn one off, or delete one.

### Look and feel

- **260 themes** in Big Ten, Sports, Nature, Spooky, Holiday, Fun & Travel, Anime, Comics, Sci-Fi, US States, Countries, Cyberpunk,
  Retro Gaming, Terminal and Classic, with optional **random rotation** on a timer (from all themes, one group,
  or everything but the states and countries). Text stays readable on every theme: any text color too
  close to its background is lightened just enough to reach 5:1 contrast.
- **Fun & Travel themes**, with effects to match: Big Top (circus), Carnival Night, Cotton Candy,
  Tropical Getaway (vacation), Sunset Cruise, Road Trip, Campfire, Ski Lodge, Pirate Cove and Space Camp. Handy for counting down
  to a trip, a show or a break.
- **Anime, Comics and Sci-Fi themes**, inspired by the genres and their best-known stories but with names
  and colors of their own (no logos or characters):
  - Anime: Straw Hat Voyage (a pirate adventure), Hero Academy (a hero school), Cursed Energy (sorcerers
    and curses), Ninja Village, Power Level, Spirit Forest, Mecha Pilot, Magical Girl, Shonen Showdown
  - Comics: Star Shield, Iron Armor, Thunder God, Green Rage, Wall Crawler, Night Vigilante, Steel Hero,
    Amazon Warrior, Scarlet Speedster, Emerald Ring, Comic Pop, Villain Lair
  - Sci-Fi: Starship Bridge, Lightblade Duel, Desert Planet, Alien Hive, Area 51, Red Planet, Time Traveler,
    Orbital Station, Hologram, Robot Uprising
- **An easy theme chooser** (in the menu, and for each tracker): search by name, group or region; a chip for
  each group with its count; the states by region (Northeast, Midwest, South, West) and the countries by
  region (Europe, Asia, Middle East, Africa, Americas, Oceania) or by rank; a flag on every state and country
  tile; your recently used themes; and 🎲 to pick one of the themes showing at random.
- **US States and Countries**: a theme for each of the 50 states and the top 100 countries (see the note below),
  colored from its flag. Match Theme gives them **Place Flag**: the place's flag waving in the header, its
  own title icons (🤠 🌵 for Texas, 🇯🇵 🗻 for Japan) and its fun things drifting through.

  > **Where the country list comes from:** countries follow the
  > [U.S. News & World Report Best Countries ranking](https://www.usnews.com/news/best-countries/rankings).
  > The 100 country themes are its top 100, in its order (the chooser can sort by it). Colors come from
  > each country's flag. The flags are simplified (shapes and colors, without fine detail or writing).
  > Inclusion isn't an endorsement of the ranking. Georgia the country is "Georgia (Country)", so it
  > doesn't clash with the state.
- **Header effects**, animated behind the title, with three strengths, a live preview, and colors that
  follow the theme:
  - Weather: Lightning (default), Thunderstorm, Rain, Snow, Aurora
  - Natural disasters: Earthquake, Tornado, Volcano, Meteor Shower, Tsunami, Sandstorm, Hailstorm, Blizzard
  - Spooky: Blood Drip, Toxic Slime, Haunted Night
  - Gaming: 8-Bit Loot, Synthwave Grid, Warp Speed
  - Sports: Football, Basketball, Soccer, Baseball, Hockey, Stadium, Race Day
  - Cyber: Glitch, Binary Rain, Radar Sweep, Packet Storm, Firewall
  - Calm and party: Fireflies, Bubbles, Cherry Blossoms, Autumn Leaves, Confetti, Fireworks
  - Fun & Travel: **Big Top** (a striped circus valance, juggling balls and balloons) and **Beach Day**
    (sunshine, rolling waves, bouncing beach balls and gulls), **Pirate Ship** (a ship under the jolly
    roger sailing the waves, with gold doubloons falling) and **Rocket Launch** (rockets lifting off into a
    starry sky on a trail of smoke)
  - Anime and comics: **Speed Lines** (manga action lines and impact bursts), **Power Aura** (energy flames
    rising along the bottom, crackling), **Comic Pop** (halftone dots and POW! BAM! ZAP! bursts beside the
    title)
  - Sci-Fi: **Laser Battle** (laser bolts across a starfield, flashing where they hit) and **Flying Saucers**
    (saucers drifting over, now and then beaming up a cow)
  - Places: **Place Flag**: with a US state or country theme, that place's own flag waves at each side of
    the header while its fun things drift by (🍑 for Georgia, 🍁 for Canada, 🌸 for Japan…). With any other
    theme it flies a flag in the theme's colors
  - Holidays: New Year's, Lanterns, Hearts, Shamrocks, Spring Eggs, Sprouts, Rainbow, Flags,
    Jack-o'-Lanterns, Marigolds, Diyas, Harvest, Menorah, String Lights, Kinara (the menorah and kinara
    light one candle per night)
  - Smart: **Match Theme** (each theme has an effect that suits it), **Streak Mood** (on fire at 0 days,
    fireworks after a month), **Holiday Calendar** (today's holiday, otherwise Match Theme), or None
- **Weather builds up** along the bottom of the header: snow settles in mounds, a blizzard drifts deeper
  downwind, hail heaps up, a sandstorm builds dunes and rain leaves puddles. It stays low and only happens
  in the header.
- **Background effects**: the Matrix code rain (default, in the theme's main color), any of 49 full-page
  effects, Match Theme, Streak Mood, Holiday Calendar or none. Set separately from the header.
- **Title wording**: how the tracker name moves. **Match Effect** (default) picks a style that suits the
  header effect, or choose Surge, Broken, Steady, Glitch, Decrypt, Typewriter, Alarm, Wave, Bounce,
  Heartbeat, Shimmer, Chrome, Burning, Frozen, Haunted, Quake or Plain.
- **Title icons**: the emoji beside the name follow the header effect (⚠️ for lightning, 🌋 for volcano,
  🎄 for string lights…), or use the title's own emoji, or none.
- **Holiday mode**: 17 holidays, each with its own effect, drawn in your theme's colors. See
  [Holidays](#-holidays).

### The menu

- A **gear menu** for everyone. Visitors get history and links; signed-in people get settings by
  permission.
- A **home screen** with quick actions (History, Log incident) and sections grouped as Tracker, Look &
  Feel, Content, Admin and Account. Each row shows its current value, e.g. "Matrix · random".
- **Search** (press `/`), one page per section with a Back button (Esc also goes back), and a save bar that
  appears only when something has changed. Rarely used reset tools sit in a collapsed Danger zone.
- Works on phones, tablets and desktops.

### Integrations

- **API keys** for scripts and alerts (admins, and a tracker's owner and managers for that tracker), a
  **Slack slash command** (`/incident`) and an **MCP server** for AI assistants, each with its own list of
  who may reset. All three report a countdown when a tracker is counting down.
- A **ticketing-system webhook** (`POST /api/v1/ticket`): TeamDynamix, ServiceNow, Jira Service Management,
  Freshservice, Zendesk or anything that can send a web request logs an incident when a ticket comes in.
  Each ticket resets once, and you can limit it to certain priorities or types. See
  [Ticketing systems](#-ticketing-systems).
- A **scrolling ticker** with its own name, speed and feed list. It ships with sample items: tips in the
  general edition, security headlines in the security edition.
- The **SANS ISC threat level** (Infocon) on the counter, in the security edition.

### Admin and security

- **Permissions per account**: reset the counter, change settings, admin.
- **Built-in backups**: automatic and on demand, with download, restore and a movable database location.
- **Export** history as **CSV** (Excel, Numbers, Google Sheets) or **JSON**, for every tracker or one, for
  all time, a year or a month. Each row has the tracker, UTC and local time, reason, who logged it and how
  long the streak before it lasted. Exports are recorded in the Activity Log.
- **Sign-in safety**: 14-character minimum passwords, bcrypt hashing, 30-day sessions that renew on each
  visit, changing a password signs out other sessions, and optional sign-in restriction by country.
- Footer text and a source-code link that only admins see.

## 🎄 Holidays

Holidays only change the header (and, with **Use holiday colors**, the colors) when **holiday mode** is on
(gear → 🎁 Holidays).

- The holiday's effect is **drawn in your theme's colors**. Your theme keeps its name and colors, so a
  blue-and-gold theme gets blue-and-gold Christmas lights.
- Tick **Use holiday colors** to bring in the holiday's own colors too: **Subtle** (holiday accents),
  **Balanced** (default: your main color, holiday accents, a tinted background), **Festive** (holiday
  colors lead) or **Holiday only**.
- Pick **which holidays to use**, and **change when each one starts and stops**.

### When each holiday shows

Each holiday shows for a range of days around its **actual day(s)**: the day itself, or several for
holidays that last longer.

| Holiday | Shows (default) | Actual day(s) |
|---|---|---|
| 🥂 New Year's | Dec 31 – Jan 1 | Dec 31 – Jan 1 |
| 🏮 Lunar New Year | 1 day before – 2 after | the day (moves) |
| 💘 Valentine's Day | Feb 13 – 14 | Feb 14 |
| ☘️ St. Patrick's Day | Mar 16 – 17 | Mar 17 |
| 🐣 Easter | 2 days before – the day | the day (moves) |
| 🌍 Earth Day | Apr 22 | Apr 22 |
| 🌈 Pride Month | Jun 1 – 30 | the whole month |
| 🇺🇸 Flag Day (US) | Jun 14 | Jun 14 |
| 🎆 Independence Day (US) | Jul 3 – 4 | Jul 4 |
| 🪶 Indigenous Peoples' Day | the day | the 2nd Monday of October |
| 🎃 Halloween | **all of October** | Oct 31 |
| 💀 Día de los Muertos | Nov 1 – 2 | Nov 1 – 2 |
| 🪔 Diwali | 2 days before – 2 after | the day (moves) |
| 🦃 Thanksgiving (US) | 3 days before – 1 after | the 4th Thursday of November |
| 🕎 Hanukkah | its 8 nights, plus the morning after | the 8 nights (moves) |
| 🎄 Christmas | **all of December** | Dec 25 |
| 🕯️ Kwanzaa | Dec 26 – Jan 1 | all 7 days |

You can change how many days each one shows before and after its main day (0–60) on the Holidays page.
The change repeats every year, even for holidays whose date moves. Easter is worked out for any year;
the dates of Diwali and Hanukkah are built in through 2030, and Lunar New Year through 2035.

### When holidays share days

**Only switched-on holidays count.** A holiday you've unchecked never shows, never wins or loses an
overlap, and never joins in. The others behave as if it weren't there.

When two holidays share a day, only one shows. They're compared in this order:

1. **Its actual day beats a lead-up day.** A holiday on its actual day(s) wins over one that's only
   counting down to (or just after) its day. If neither is on its actual day, the one closer to it wins.
2. **The shorter one.** If both are on their actual days, the one with fewer actual days wins, so a
   one-day holiday isn't hidden by a week- or month-long one.
3. Then the shorter range, then the order in the table above.

Two special cases for Hanukkah:

- **It wins at night over Kwanzaa.** When both are on, Kwanzaa shows during the day and Hanukkah from 5 PM
  to 6 AM (tracker time), since its candles are lit at night. These hours are fixed.
- **It joins in.** On each of its eight nights its menorah is drawn alongside whatever holiday is showing,
  lit for that night (next to the kinara during Kwanzaa).

What this means with the defaults:

| Days | Shows |
|---|---|
| June | Pride Month, except Flag Day on Jun 14 |
| October | Halloween, except Indigenous Peoples' Day (2nd Monday) and Diwali on its days when they overlap (e.g. Oct 27–30, 2027) |
| December | Christmas, except during Hanukkah (all day), Kwanzaa (Dec 26 – 30) and New Year's Eve |
| Dec 25 during Hanukkah | Christmas, with the lit menorah |
| Dec 26 – 30 during Hanukkah | Kwanzaa by day (with the lit menorah), Hanukkah from 5 PM to 6 AM |
| Dec 31 – Jan 1 | New Year's (with the menorah if it's still Hanukkah) |
| Feb 13 – 14 if Lunar New Year is close | Each on its own day |

The Holidays page shows which holiday is on now, and marks any others on that day as **also today**. To
preview a date and time, see [Previewing a holiday](#previewing-a-holiday).

## 👥 Roles and permissions

**Site-wide accounts**

| Can do | Visitor | Signed in | + Reset | + Settings | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| View counter, history, links, share pages | ✅ | ✅ | ✅ | ✅ | ✅ |
| Own trackers (create up to the limit, edit, reset, delete, people, API keys) | | ✅ | ✅ | ✅ | ✅ |
| Change own password | | ✅ | ✅ | ✅ | ✅ |
| Log an incident / undo the latest reset / set the start date on the main tracker | | | ✅ | | ✅ |
| Main tracker title, count mode, rollover time, theme, holidays, effects, title wording and icons, rotation, ticker, feeds | | | | ✅ | ✅ |
| Main tracker links, users, API keys, endpoints, database and backups, Activity Log, clear record | | | | | ✅ |
| All Trackers: turn trackers off, delete any tracker, set the trackers-per-person limit | | | | | ✅ |
| See the footer text and source-code link | | | | | ✅ |

**People on one tracker** (added from that tracker's 👥 People, or by an admin under Users)

| Can do on that tracker | Member | Manager | Owner | Admin |
|---|:-:|:-:|:-:|:-:|
| View it, even if private; log an incident; undo the latest reset | ✅ | ✅ | ✅ | ✅ |
| Edit name, count mode, theme, holiday mode, effects, links, start date; API keys; add people and change their role | | ✅ | ✅ | ✅ |
| Delete the tracker | | | ✅ | ✅ |

- Accounts made for one tracker can't create trackers, can't get site-wide rights and are deleted with
  the tracker.
- An API key stops working if whoever made it loses the right to manage that tracker's keys.
- A tracker that's **turned off** keeps its data. Its page says it's off; nobody can reset or edit it
  (except admins editing), its API keys, Slack and MCP calls are refused, and no new trackers can be made
  while all trackers are off. The main tracker is never affected.

## ⚙️ Configuration

Most settings live in the app (gear menu) and are saved in the database. Environment variables cover
secrets, the server itself, and the starting values for a new install.

**Secrets** (on Fly: `flyctl secrets set NAME=value`)

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | **Required in production.** Signs login sessions; the server refuses to start without it. Keep it the same between restarts or everyone is signed out |
| `ADMIN_INITIAL_PASSWORD` | Password for the `admin` account made on the very first start (14+ characters). Not set = a random one is printed in the log. Ignored once an admin exists |
| `SLACK_SIGNING_SECRET` | Your Slack app's signing secret; every Slack request is checked with it |

**New-install defaults** (only used when the database is first created, or when a setting is blank)

| Variable | Default | Purpose |
|---|---|---|
| `TRACKER_EDITION` | general | `security` for the cybersecurity wording. See [Editions](#editions) |
| `DEFAULT_THEME` | `Matrix` | Theme for a new install and for new trackers (any theme name from the Theme menu) |

**Site details**

| Variable | Default | Purpose |
|---|---|---|
| `TRACKER_TIMEZONE` | `America/New_York` | IANA time zone the days roll over in, and that decides weekdays vs. weekends for uptime. The 📝 Title & Text time zone only changes how times are *shown* |
| `FOOTER_TEXT` | none | Bottom-left footer text, shown only to signed-in admins |
| `SOURCE_URL` | none | `https://` link to your copy of the source code, shown to admins in the footer |
| `LOGIN_COUNTRIES` | anywhere | ISO country codes allowed to sign in, e.g. `US` or `US,CA`. Looked up with ipapi.co; if the lookup fails the sign-in is allowed |
| `TRACKER_URL` | `https://<app>.fly.dev` | Your custom domain, used by the wake-up workflow |

**Slack, MCP and ticketing systems**

| Variable | Purpose |
|---|---|
| `SLACK_ALLOWED_USERS` | Comma-separated Slack member IDs allowed to reset from Slack. Not set = anyone in the workspace; everyone can check status and history |
| `MCP_ALLOWED_USERS` | Comma-separated identities (e.g. emails) allowed to reset through MCP. Not set = MCP can't reset |
| `TICKET_RESET_PRIORITIES` | Comma-separated ticket priorities that reset a tracker, e.g. `High,Emergency` (case doesn't matter). Not set = every priority |
| `TICKET_RESET_TYPES` | Comma-separated ticket types (or categories) that reset a tracker, e.g. `Security Incident`. Not set = every type |
| `MCP_USER_HEADER` | Header your MCP gateway puts the caller's identity in (default `X-User-Email`) |

**Server, database and backups**

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | | `production` when running for real |
| `PORT` | `3001` | Port the server listens on |
| `DATABASE_PATH` | `./data/incidents.db` | Database file. Set = fixed (can't be changed in the app). Not set = the default, or whatever an admin picks in 🗄️ Database |
| `CONFIG_DIR` | `./data` | Where a database location chosen in the app is remembered |
| `BACKUP_DIR` | `backups` next to the database | Where backups are saved |
| `BACKUP_EVERY_HOURS` | `24` | Hours between automatic backups (`0` turns them off) |
| `BACKUP_KEEP` | `7` | How many automatic backups to keep |
| `MAX_RESTORE_UPLOAD` | `200mb` | Largest database file accepted for restore by upload |
| `FLY_APP_NAME` | set by Fly | Turns on the weekday keep-awake ping |
| `HOLIDAY_DATE` | today | **Testing only.** `YYYY-MM-DD` (noon) or `YYYY-MM-DDTHH:MM`: holidays act as if it were then |

### A sample `.env`

Copy [.env.example](.env.example) to `.env` for local development and load it before starting:

```bash
cp .env.example .env
set -a; source .env; set +a; npm run dev
```

```bash
JWT_SECRET=change-me-to-a-long-random-string
TRACKER_EDITION=general
TRACKER_TIMEZONE=America/Chicago
DEFAULT_THEME=Ocean Depths
FOOTER_TEXT=Powered by Example Team
LOGIN_COUNTRIES=US,CA
```

On Fly, secrets go in `flyctl secrets set` and the rest in the `[env]` section of `fly.toml`.

### Editions

`TRACKER_EDITION` sets the **starting** wording. It's read when the database is first created and to fill
in any wording you've left blank, so set it before the first start.

| | General (default) | `security` |
|---|---|---|
| Tracker name | Event Tracker | Incident Tracker |
| Subtitle | Days Since & Days Until | Major Cyber Security Event |
| What gets logged | event | incident |
| Ticker | **Latest Updates**: tips | **Security Events Feed**: sample headlines |
| SANS ISC threat level | hidden | shown |

Every name can be changed later in 📝 Title & Text; a site that has saved its own wording keeps it.

### Previewing a holiday

To see a holiday without waiting for it, start the server with `HOLIDAY_DATE` and turn on holiday mode in
gear → 🎁 Holidays:

```bash
HOLIDAY_DATE=2026-12-20 npm run dev          # Christmas week
HOLIDAY_DATE=2027-12-26T20:00 npm run dev    # a Hanukkah night during Kwanzaa
```

## 🌍 Deploying

Any host that runs Docker or Node 22 works. You need one secret (`JWT_SECRET`), a folder that survives
restarts for the database, and HTTPS in front of it before you share the link.

| Where | How |
|---|---|
| **Fly.io** | Follow [docs/DEPLOY.md](docs/DEPLOY.md): about 10 minutes, then every push to `main` deploys itself after the [security checks](#️-security-checks) pass |
| **Any server with Docker** | [Docker](#docker), below |
| **Any server with Node 22** | [Node](#node-no-docker), below |

### Docker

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
(a reverse proxy such as Caddy or nginx, or your host's load balancer).

### Node (no Docker)

```bash
npm ci && npm ci --prefix client
npm run build                       # builds the web page into client/dist
export JWT_SECRET="$(openssl rand -base64 32)"   # store it somewhere; it must not change
NODE_ENV=production npm start       # serves everything on :3001
```

Use a process manager (systemd, pm2) to keep it running, and keep the `data/` folder on persistent
storage.

### Uptime on Fly.io

- **Monday–Friday** (in `TRACKER_TIMEZONE`): always on. The server pings its own Fly address once a minute
  so it is never idle.
- **Saturday–Sunday:** when nobody is using it, Fly **suspends** the machine. The next request, whether a
  visitor, Slack or MCP, resumes it in a few hundred milliseconds. After a deploy the first request is a
  normal cold start (a few seconds).
- `.github/workflows/wake.yml` pings the site Monday at 12:00 AM, weekdays at 5:50 AM and daily at 6:02 AM
  Eastern. Shift its times if you change `TRACKER_TIMEZONE` or the rollover time.

Day counts never depend on the machine being awake: a count catches up on any rollovers it missed the
next time it's read.

### Your tracker's address

Wherever this README says `https://<your-tracker-host>`, use the address your copy runs at: your custom
domain, or `https://<your-app>.fly.dev`. You rarely need to type it:

- **🔌 Endpoints** (admin, in the gear menu) lists every machine endpoint with this site's real address
  and a copy button, and shows whether Slack and MCP are set up (without revealing secrets).
- When you create an API key, the box that shows it also gives the `curl` command, the ticket webhook URL,
  the Slack Request URL with the key in it, and the MCP URL and header.

If the address changes (e.g. after adding a domain), paste the new one into the Slack command's Request
URL or the gateway's server URL. The key stays the same.

## 🗄️ Database and backups

Everything lives in one SQLite file. Admins manage it from **🗄️ Database** in the gear menu, which shows
where the file is (and whether that's the default, chosen in the app, or fixed by `DATABASE_PATH`), its
size, last write, SQLite version and row counts.

**Backups**
- **Automatic:** every `BACKUP_EVERY_HOURS` (default 24). The newest `BACKUP_KEEP` (default 7) are kept.
  The check runs hourly, so a backup that was due while the machine was asleep happens when it wakes.
- **Back up now** makes a manual backup; **⬇** downloads any backup as a `.db` file.
- **Safety backups** are taken automatically before every restore or switch.
- Manual and safety backups stay until you delete them (**✕**).
- Backups are consistent snapshots (`VACUUM INTO`), safe to take while the tracker is in use.

**Restore**
- **↩** restores a saved backup. **Restore from a file** restores a `.db` you downloaded earlier.
- The file is checked first: it must be a SQLite database, pass an integrity check, contain the tracker's
  tables and have at least one admin. Older backups are upgraded automatically.
- Restoring asks for your password and reloads the page. Trackers, history, users and settings all go
  back to that point in time.

**Changing where the database lives**
- Type a file path on the server, then choose **Move the current data to this new file** (the old file is
  left in place) or **Use the tracker database already there** (a safety backup is taken first).
- The choice is saved in `CONFIG_DIR/database.json` and survives restarts. If `DATABASE_PATH` is set, the
  location is fixed.
- On Fly, only the volume (`/app/data`) survives a deploy. The screen warns you if you pick anything else.

From the command line on Fly, a backup is a file copy:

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

**Examples with a session**

```bash
HOST=https://<your-tracker-host>
TOKEN=$(curl -s -X POST $HOST/api/login -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"your-password"}' | jq -r .token)

# Change the rollover time to 9:30 AM
curl -X PUT $HOST/api/rollover -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"time":"09:30"}'

# Download every tracker's history for 2026 as CSV
curl "$HOST/api/admin/export/incidents?counter=all&format=csv&year=2026" \
  -H "Authorization: Bearer $TOKEN" -o history-2026.csv
```

### Machine API (API key)

| Method | Path | Body | Notes |
|---|---|---|---|
| `POST` | `/api/v1/reset` | `{"reason": "..."}` | Resets the key's tracker to 0. One reset per minute per key. Sending the same reason as the latest reset within 10 minutes returns `duplicate: true` and doesn't reset again. |
| `POST` | `/api/v1/ticket` | The ticket as JSON or a form | Ticketing-system webhook; see [Ticketing systems](#-ticketing-systems). Also takes `Authorization: Bearer` or Basic auth |
| `GET` | `/api/v1/status` | | `{tracker, days_since, hours_since, longest_streak, last_reset_time, threat_level, count_mode, count_unit}`, plus the countdown fields when counting down (`days_until`, `hours_until`, …) |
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
| `GET` | `/api/global-counter` | Main tracker count, last reset, longest streak, plus `count_mode`, `count_unit` (`days` or `hours`) and `hours_since`; when counting down, `target_date, target_label, days_until, days_past, countdown_total, hours_until, hours_past, countdown_total_hours, target_status` (`ahead`, `today` or `passed`) |
| `GET` | `/api/global-settings` | Title, subtitle, incident type, links, ticker name and speed, timezone, theme rotation, `holiday` (today's, or null), `holiday_themes` (holiday mode), `holiday_colors`, `holiday_blend`, `holiday_set`, `edition` (`general` or `security`) and `defaults` (that edition's starting wording) |
| `GET` | `/api/global-theme` | Active theme colors. During a holiday in holiday mode it adds `holiday`, `holiday_mode` and `holiday_colors`; with holiday colors on, the colors are blended (`holiday_blend`) and `holiday_theme` says from which theme. The name stays your theme's |
| `GET` | `/api/holidays` | `{holiday_themes, holiday_blend, enabled, current, holidays}`: every holiday with its current or next dates, soonest first |
| `GET` | `/api/themes` | All themes with category |
| `GET` | `/api/places` | Each US state and country theme's flag, title icons, fun things, `region` and (countries) `rank`, by theme name |
| `GET` | `/api/t/:slug` | A shared tracker (private ones only for its people and admins), with its effects, title style, `holiday`, `holiday_themes`, `holiday_blend`, `holiday_theme_active` and the same count fields as above. While a holiday is showing, its `theme` is the blended one and `base_theme` names the tracker's own |
| `GET` | `/api/counter/:id` | A tracker by id |
| `GET` | `/api/counter/:id/history?page=1&year=2026&month=12` | 10 per page, newest first: `{entries, total, page, pages, per_page, year, month, periods: [{year, month, count}], latest_id, can_undo, can_clear_record, longest_streak}`. `year` and `month` are optional filters in the tracker's time zone; usernames only for signed-in users |
| `GET` | `/api/counter/:id/feeds` | Ticker feed sources |
| `GET` | `/api/security-events` | Latest ticker items |
| `GET` | `/api/threat-level` | SANS ISC Infocon `{level, checkedAt}` (green/yellow/orange/red); shown on the page in the security edition |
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
| `PUT` | `/api/counter/:id/count-mode` | `{mode?: "since"\|"until", unit?: "days"\|"hours", target_date?: "YYYY-MM-DD", target_label?}`: `until` needs a date of today or later; `unit` is the Days / Hours toggle (default `days`); leaving out `mode` keeps the current one. Returns the countdown fields. Use `global` as the id for the main tracker | Main tracker: settings permission. Others: owner, manager or admin |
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
| `PUT` | `/api/theme-rotation` | `{enabled?, minutes?, pool?, shuffleNow?}`: `minutes` is one of 5, 15, 30, 60, 180, 360, 720, 1440; `pool` is `all`, `no-places` (everything but the US States and Countries groups) or a theme category | Settings permission |
| `PUT` | `/api/header-effect` | Any of `{effect, level, background, background_level, title_style, title_icons}`. `effect`: `lightning, storm, rain, snow, aurora, earthquake, tornado, volcano, meteors, tsunami, sandstorm, hail, blizzard, blood, slime, haunted, arcade, synthwave, warp, football, basketball, soccer, baseball, hockey, stadium, racing, glitch, binary, radar, network, firewall, fireflies, bubbles, sakura, leaves, confetti, fireworks, circus, beach, pirates, rockets, place, speedlines, aura, comic, lasers, ufo, newyear, lanterns, hearts, shamrocks, eggs, sprouts, rainbow, flags, pumpkins, marigolds, diyas, harvest, menorah, lights, kinara, theme, mood, holiday, none`. `background`: `matrix`, `theme`, `mood`, `holiday`, `none` or one of the full-page effects (`rain, snow, blizzard, hail, aurora, meteors, sandstorm, tsunami, tornado, volcano, blood, slime, haunted, arcade, synthwave, warp, stadium, glitch, binary, network, firewall, fireflies, bubbles, sakura, leaves, confetti, fireworks, circus, beach, pirates, rockets, place, speedlines, aura, comic, lasers, ufo, newyear, lanterns, hearts, shamrocks, eggs, sprouts, rainbow, flags, pumpkins, marigolds, harvest, lights`). Levels are `low`, `normal` or `high`. `title_style`: `match, surge, broken, steady, glitch, decrypt, typewriter, alarm, wave, bounce, heartbeat, shimmer, chrome, burning, frozen, haunted, quake, plain`. `title_icons`: `effect`, `title` or `none` | Settings permission |
| `PUT` | `/api/holidays` | `{themes?: bool (holiday mode), colors?: bool (use holiday colors), blend?: 25\|50\|75\|100, enabled?: [ids], dates?: {id: {before, after} \| null}}`: `dates` sets how many days (0–60) each holiday shows before and after its main day; `null` goes back to the usual dates. `blend` is Subtle (25), Balanced (50), Festive (75) or Holiday only (100). `GET /api/holidays` returns each holiday's `day`, `start`, `end`, `before`, `after`, whether it's `custom`, and `sharing` (on today but another one is showing); `current.also` lists the others on today, and `current.joined` any that draw alongside it (Hanukkah's menorah, with its `day`). Ids are `newyear, valentine, stpatrick, earthday, flagday, july4, indigenous, muertos, halloween, thanksgiving, christmas, hanukkah, diwali, lunar, easter, kwanzaa, pride` | Settings permission |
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
| `DELETE` | `/api/security-events` | Admin; clears the ticker items |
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

## 🎫 Ticketing systems

`POST /api/v1/ticket` lets a help desk or ticketing system log an incident when a ticket comes in. It's
built to take whatever the system sends: field names are matched loosely, so you rarely have to reshape
anything.

**How it works**

- **Each ticket resets the tracker once.** The ticket's id is saved with the History entry, so the same
  ticket sent again (an update, a status change, a retry) answers `duplicate: true` and doesn't reset. If
  you undo that reset in History, the ticket can reset again.
- **Optional filters:** set `TICKET_RESET_PRIORITIES` and/or `TICKET_RESET_TYPES` and only matching tickets
  reset. Others answer `ignored: true` with the reason, so you can see why in the system's log.
- A tracker that's **counting down** ignores tickets.
- **History** shows `TeamDynamix ticket #4512: VPN down for remote staff (High)`, and the reset can be undone
  there like any other. The Activity Log records it as `TICKET_RESET`.
- Like the reset API, one reset per minute per key. A ticket that arrives within that minute gets
  `429` with `Retry-After: 60`; sending it again later is safe because it's never logged twice.
- Add `"dry_run": true` (or `?dry_run=1`) to test the setup: you get back what would happen, and nothing
  changes.

**Authentication** (use whichever your system supports): an `X-API-Key: dsli_...` header,
`Authorization: Bearer dsli_...`, or Basic auth with the key as the password (any user name).

**What it reads** (case, spaces and underscores don't matter; it also looks inside a `ticket`, `issue`,
`issue.fields`, `data` or `record` object, and uses `name` from values like `{"name": "High"}`)

| Field | Names it recognizes | Used for |
|---|---|---|
| Id | `id`, `ticket_id`, `TicketID`, `number`, `key`, `ticket` | Spotting repeats (needs an id or a title) |
| Title | `title`, `subject`, `summary`, `short_description`, `name` | The History reason |
| Priority | `priority`, `PriorityName`, `severity`, `urgency`, `impact` | The reason, and `TICKET_RESET_PRIORITIES` |
| Type | `type`, `TypeName`, `ticket_type`, `category`, `issuetype`, `classification` | `TICKET_RESET_TYPES` |
| Status | `status`, `StatusName`, `state` | Returned only |
| Link | `url`, `link`, `ticket_url`, `web_url` (`http(s)://` only) | Returned only |
| System | `source`, `system`, `app` | The reason (default `Ticket`), and keeping ids from different systems apart |

**Answers**

```json
{"success": true, "reset": true, "tracker": "Main tracker", "days_since": 0,
 "reason": "TeamDynamix ticket #4512: VPN down for remote staff (High)",
 "ticket": {"source": "TeamDynamix", "id": "4512", "title": "VPN down for remote staff", "priority": "High", ...}}
```

Repeats answer `"reset": false, "duplicate": true`; filtered tickets `"reset": false, "ignored": true, "why": "..."`.

**Setup**

1. **Create an API key** for the tracker (gear → 🔑 API Tokens, or the tracker's API tab), named e.g.
   "Help desk". The box that shows the key also shows the webhook URL.
2. **Point your system at it:** `POST https://<your-tracker-host>/api/v1/ticket`, JSON body, with the key in
   a header.
3. **Send a test** with `"dry_run": true`, then without it.

```bash
curl -X POST https://<your-tracker-host>/api/v1/ticket \
  -H "X-API-Key: dsli_your_key" -H "Content-Type: application/json" \
  -d '{"source":"Helpdesk","id":"4512","title":"VPN down for remote staff","priority":"High","dry_run":true}'
```

**Examples by system** (menu names vary by version; the idea is the same)

- **TeamDynamix:** in TDAdmin → the ticketing app → *Workflows*, add a **Web Service Provider** for your
  tracker's address with an API-key header `X-API-Key` = your key, then a **Web Service Method** (`POST`,
  `/api/v1/ticket`, JSON body). Map ticket fields into the body, for example
  `{"source": "TeamDynamix", "id": "{ID}", "title": "{Title}", "priority": "{PriorityName}", "type": "{TypeName}"}`,
  and call the method from a workflow step (e.g. in the workflow for security-incident tickets). TeamDynamix's
  own ticket JSON (`ID`, `Title`, `PriorityName`, `TypeName`, `StatusName`) is also understood as it is.
- **ServiceNow:** a **Business Rule** or **Flow** on the Incident table that sends a REST message (`POST`,
  header `X-API-Key`) with `{"source": "ServiceNow", "number": "${number}", "short_description": "${short_description}", "priority": "${priority}"}`.
- **Jira Service Management:** an **Automation rule** → *Send web request* (`POST`, header `X-API-Key`).
  Sending *Issue data* as the body works as it is (`key`, `summary` and `priority` are read from it); add
  `"source": "Jira"` with a custom body if you want it named in History.
- **Freshservice / Zendesk:** a **Workflow Automator** webhook or a **Trigger** → webhook to the URL above
  with the key header, and a JSON body of the ticket's id, subject and priority.
- **Anything else:** if it can send an HTTP `POST` with a header (or Basic auth), it works.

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
   flyctl secrets set MCP_ALLOWED_USERS=pat@example.com,sam@example.com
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
- **A ticket didn't reset the tracker:** look at the answer in your ticketing system's log. `duplicate`
  means that ticket already reset it, `ignored` says which filter stopped it, `429` means another reset
  happened in the last minute (send it again), and `401` means the key is missing or revoked. Test with
  `"dry_run": true`.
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
| **Public/private boundary tests** | Private repo only: publishing and importing are tested on throwaway copies | A private file or string could leak into the public copy, or an import could run untrusted code |
| **Build and start** | Installs everything, checks the server code, builds the web page, starts the server on an empty database and calls a few endpoints | The build breaks, the server doesn't start, or an admin route answers without sign-in |
| **Docker image starts** | Builds the Docker image and starts it the way Fly does | The image doesn't build or the server inside it doesn't answer |
| **Dependency audit** | `npm audit` for the server and the web page | A package has a **high** or **critical** known vulnerability |
| **Private files stay private** | AI agent instruction files (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `.cursor/` and similar) must never be in a public copy | Any such file is tracked in a public copy |
| **Secret scan** | [gitleaks](https://github.com/gitleaks/gitleaks) over the **whole git history** (rules in [.gitleaks.toml](.gitleaks.toml)) | Anything that looks like a real key, token or password is committed |
| **CodeQL** | GitHub's code analysis for JavaScript (`security-extended` queries) | Runs on **public** repositories only (free there; private ones need a paid plan). Findings appear under Security → Code scanning |
| **Daily container scan** | [.github/workflows/container.yml](.github/workflows/container.yml): [Trivy](https://github.com/aquasecurity/trivy) scans the image the Fly app is running, every day at 3:30 AM Eastern (4:30 AM in summer) | See below |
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
