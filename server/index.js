import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import cron from 'node-cron';
import axios from 'axios';
import crypto from 'crypto';
import { mkdirSync, unlinkSync, renameSync, copyFileSync, writeFileSync, statSync, existsSync } from 'fs';
import { dirname as pathDirname, join as pathJoin } from 'path';
import {
  dbLocation, saveDbLocation, backupDir, backupEveryHours, backupKeep, persistenceWarning,
  isBackupName, newBackupName, listBackups, pruneAutoBackups, isSqliteFile, checkDbPath, DEFAULT_DB_PATH
} from './database.js';
import { fetchSecurityEvents } from './security-feeds.js';
import { WORDING, wordingForClient } from './edition.js';
import { PLACE_EXTRAS } from './places.js';
import { ensureSchema, DEFAULT_THEME } from './init-db.js';
import { HOLIDAY_IDS, MAX_HOLIDAY_SPREAD, currentHoliday, holidayCalendar, parseHolidaySet, parseHolidayDates } from './holidays.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Days tick over at the rollover time (6:00 AM unless changed in Count & Reset) in this time zone
const TRACKER_TZ = process.env.TRACKER_TIMEZONE || 'America/New_York';
process.env.TZ = TRACKER_TZ;

const __dirname = dirname(fileURLToPath(import.meta.url));
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret';

let db;

let dbPath;

async function initDb(path = dbLocation().path) {
  mkdirSync(pathDirname(path), { recursive: true }); // ./data is git-ignored, so a fresh clone doesn't have it
  db = await open({
    filename: path,
    driver: sqlite3.Database
  });
  dbPath = path;
  db.configure('busyTimeout', 3000);
  await ensureSchema(db);

  // Comprehensive schema migration - check and add missing columns
  const migrations = [
    { table: 'users', column: 'can_reset', definition: 'BOOLEAN DEFAULT 1' },
    { table: 'counters', column: 'slug', definition: 'TEXT' },
    { table: 'counters', column: 'subtitle', definition: 'TEXT' },
    { table: 'counters', column: 'incident_type', definition: 'TEXT' },
    { table: 'counters', column: 'theme_name', definition: 'TEXT' },
    { table: 'counters', column: 'links', definition: "TEXT DEFAULT '[]'" },
    { table: 'counters', column: 'is_public', definition: 'BOOLEAN DEFAULT 1' },
    { table: 'counters', column: 'longest_streak', definition: 'INTEGER' },
    { table: 'counters', column: 'longest_streak_ended', definition: 'TEXT' },
    { table: 'reset_history', column: 'prev_state', definition: 'TEXT' },
    { table: 'users', column: 'can_edit_settings', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'users', column: 'password_changed_at', definition: 'TEXT' },
    { table: 'users', column: 'scope_counter_id', definition: 'INTEGER' },
    { table: 'counter_users', column: 'role', definition: "TEXT DEFAULT 'member'" },
    { table: 'global_settings', column: 'max_trackers_per_user', definition: 'INTEGER DEFAULT 3' },
    { table: 'global_settings', column: 'trackers_enabled', definition: 'BOOLEAN DEFAULT 1' },
    { table: 'counters', column: 'disabled', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'header_effect', definition: "TEXT DEFAULT 'lightning'" },
    { table: 'global_settings', column: 'header_effect_level', definition: "TEXT DEFAULT 'normal'" },
    { table: 'counters', column: 'header_effect', definition: "TEXT DEFAULT 'lightning'" },
    { table: 'counters', column: 'header_effect_level', definition: "TEXT DEFAULT 'normal'" },
    { table: 'global_settings', column: 'background_effect', definition: "TEXT DEFAULT 'matrix'" },
    { table: 'global_settings', column: 'background_effect_level', definition: "TEXT DEFAULT 'normal'" },
    { table: 'counters', column: 'background_effect', definition: "TEXT DEFAULT 'matrix'" },
    { table: 'counters', column: 'background_effect_level', definition: "TEXT DEFAULT 'normal'" },
    { table: 'global_settings', column: 'title_style', definition: "TEXT DEFAULT 'match'" },
    { table: 'global_settings', column: 'title_icons', definition: "TEXT DEFAULT 'effect'" },
    { table: 'counters', column: 'title_style', definition: "TEXT DEFAULT 'match'" },
    { table: 'counters', column: 'title_icons', definition: "TEXT DEFAULT 'effect'" },
    { table: 'counters', column: 'count_mode', definition: "TEXT DEFAULT 'since'" },
    { table: 'counters', column: 'count_unit', definition: "TEXT DEFAULT 'days'" },
    { table: 'counters', column: 'target_date', definition: 'TEXT' },
    { table: 'counters', column: 'target_label', definition: 'TEXT' },
    { table: 'counters', column: 'countdown_from', definition: 'TEXT' },
    { table: 'counters', column: 'holiday_themes', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'holiday_themes', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'holiday_blend', definition: 'INTEGER DEFAULT 50' },
    { table: 'global_settings', column: 'holiday_colors', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'counters', column: 'holiday_colors', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'counters', column: 'holiday_blend', definition: 'INTEGER DEFAULT 50' },
    { table: 'global_settings', column: 'holiday_set', definition: 'TEXT' },
    { table: 'global_settings', column: 'holiday_dates', definition: 'TEXT' },
    { table: 'global_settings', column: 'tracker_name', definition: `TEXT DEFAULT '${WORDING.tracker_name}'` },
    { table: 'global_settings', column: 'tracker_subtitle', definition: `TEXT DEFAULT '${WORDING.tracker_subtitle}'` },
    { table: 'global_settings', column: 'incident_type', definition: `TEXT DEFAULT '${WORDING.incident_type}'` },
    { table: 'global_settings', column: 'ticker_speed', definition: 'INTEGER DEFAULT 100' },
    { table: 'global_settings', column: 'ticker_title', definition: `TEXT DEFAULT '${WORDING.ticker_title}'` },
    { table: 'global_settings', column: 'timezone', definition: 'TEXT DEFAULT "America/New_York"' },
    { table: 'global_settings', column: 'quick_links', definition: 'TEXT' },
    { table: 'global_settings', column: 'isc_level', definition: 'TEXT' },
    { table: 'global_settings', column: 'isc_checked_at', definition: 'TEXT' },
    { table: 'global_settings', column: 'theme_rotate_enabled', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'theme_rotate_minutes', definition: 'INTEGER DEFAULT 60' },
    { table: 'global_settings', column: 'theme_rotate_pool', definition: "TEXT DEFAULT 'all'" },
    { table: 'global_settings', column: 'theme_rotated_at', definition: 'TEXT' },
    { table: 'global_settings', column: 'status_page_1_url', definition: 'TEXT' },
    { table: 'global_settings', column: 'status_page_1_enabled', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'status_page_1_label', definition: 'TEXT DEFAULT "STATUS PAGE"' },
    { table: 'global_settings', column: 'status_page_2_url', definition: 'TEXT' },
    { table: 'global_settings', column: 'status_page_2_enabled', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'status_page_2_label', definition: 'TEXT DEFAULT "STATUS PAGE 2"' },
    { table: 'global_settings', column: 'status_page_3_url', definition: 'TEXT' },
    { table: 'global_settings', column: 'status_page_3_enabled', definition: 'BOOLEAN DEFAULT 0' },
    { table: 'global_settings', column: 'status_page_3_label', definition: 'TEXT DEFAULT "STATUS PAGE 3"' },
    { table: 'global_settings', column: 'background_pulse_enabled', definition: 'BOOLEAN DEFAULT 1' },
    { table: 'global_settings', column: 'incident_font_size', definition: 'INTEGER DEFAULT 2' },
    { table: 'global_settings', column: 'rollover_time', definition: 'TEXT DEFAULT "06:00"' },
  ];

  // Ensure action_log table exists
  try {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS action_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        action TEXT NOT NULL,
        details TEXT,
        ip_address TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
    console.log('✓ action_log table ready');
  } catch (err) {
    console.error('action_log table error:', err.message);
  }

  for (const migration of migrations) {
    try {
      const columns = await db.all(`PRAGMA table_info(${migration.table})`);
      const exists = columns.some(col => col.name === migration.column);
      if (!exists) {
        await db.run(`ALTER TABLE ${migration.table} ADD COLUMN ${migration.column} ${migration.definition}`);
        console.log(`✓ Added ${migration.column} to ${migration.table}`);
      }
    } catch (err) {
      console.error(`Migration error for ${migration.table}.${migration.column}:`, err.message);
    }
  }

  await db.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_counters_slug ON counters(slug)');
  // Give pre-existing user trackers a public link name
  for (const c of await db.all('SELECT id, name FROM counters WHERE slug IS NULL AND is_global = 0')) {
    await db.run('UPDATE counters SET slug = ? WHERE id = ?', [await uniqueSlug(slugify(c.name)), c.id]);
  }

  // First start (or an install from before the links list): keep any old status-page links and
  // add the starter links. Admins edit the list from the gear menu afterwards.
  const gs = await db.get('SELECT * FROM global_settings WHERE id = 1');
  if (gs && gs.quick_links == null) {
    const links = globalLinks(gs);
    for (const starter of STARTER_LINKS) {
      if (!links.some(l => l.url === starter.url)) links.push(starter);
    }
    await db.run('UPDATE global_settings SET quick_links = ? WHERE id = 1', [JSON.stringify(links)]);
    console.log(`✓ Links list seeded (${links.length})`);
  }

  // Work out the longest streak for trackers that predate the column, from their reset history
  for (const c of await db.all('SELECT id, created_at, days_since FROM counters WHERE longest_streak IS NULL')) {
    const resets = await db.all('SELECT reset_at FROM reset_history WHERE counter_id = ? ORDER BY reset_at', [c.id]);
    let best = 0, bestEnded = null, prev = c.created_at;
    for (const r of resets) {
      const len = prev ? rolloverBoundariesBetween(fromSqliteUtc(prev), fromSqliteUtc(r.reset_at)) : 0;
      if (len > best) { best = len; bestEnded = r.reset_at; }
      prev = r.reset_at;
    }
    await db.run('UPDATE counters SET longest_streak = ?, longest_streak_ended = ? WHERE id = ?', [best, bestEnded, c.id]);
  }

  // Ensure reset_history table exists
  try {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS reset_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        counter_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        reason TEXT,
        reset_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    console.log('✓ reset_history table ready');
  } catch (err) {
    console.error('reset_history table error:', err.message);
  }

  // Which ticket (from a ticketing system) logged a reset, so the same ticket never resets twice
  try {
    const cols = await db.all('PRAGMA table_info(reset_history)');
    if (!cols.some(c => c.name === 'ticket_ref')) await db.run('ALTER TABLE reset_history ADD COLUMN ticket_ref TEXT');
    await db.run('CREATE INDEX IF NOT EXISTS idx_reset_history_ticket ON reset_history(counter_id, ticket_ref)');
  } catch (err) {
    console.error('reset_history ticket_ref error:', err.message);
  }

  // Add URL column to security_events if missing
  try {
    const columns = await db.all(`PRAGMA table_info(security_events)`);
    const hasUrl = columns.some(col => col.name === 'url');
    if (!hasUrl) {
      await db.run(`ALTER TABLE security_events ADD COLUMN url TEXT`);
      console.log('✓ Added url column to security_events');
    }
  } catch (err) {
    console.error('security_events url migration error:', err.message);
  }
}

const app = express();
app.use(cors());
app.use(express.json());
// Express 5 leaves req.body undefined when a request has no JSON body; handlers expect an object.
// Form-encoded requests (Slack) are skipped so their own parser still runs.
app.use((req, _res, next) => {
  if (req.body === undefined && !req.is('application/x-www-form-urlencoded')) req.body = {};
  next();
});

// While a restore or move swaps the database file, other API calls wait it out with a 503
let dbMaintenance = false;
app.use('/api', (req, res, next) => {
  if (dbMaintenance && req.path !== '/health') {
    return res.status(503).json({ error: 'Database maintenance in progress. Try again in a moment.' });
  }
  next();
});

// Serve static client files
app.use(express.static(join(__dirname, '../client/dist')));

// Helper to get client IP
// Fly's proxy sets Fly-Client-IP and overwrites any client-sent value; X-Forwarded-For is client-spoofable
const getClientIp = (req) => {
  const ip = req.headers['fly-client-ip'] || req.socket.remoteAddress || '';
  return ip.replace(/^::ffff:/, '');
};

// Helper to log actions
const logAction = async (userId, action, details, ipAddress) => {
  try {
    await db.run(
      'INSERT INTO action_log (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
      [userId || null, action, details || null, ipAddress]
    );
  } catch (err) {
    console.error('Failed to log action:', err);
  }
};

// An account with scope_counter_id belongs to that one tracker only: it never gets main-tracker or
// site-wide rights, whatever its other flags say. memberships = { [counterId]: 'member' | 'manager' }.
const toSessionUser = (row, memberships = {}) => {
  const scoped = !!row.scope_counter_id;
  return {
    id: row.id,
    username: row.username,
    isAdmin: !scoped && !!row.is_admin,
    canReset: !scoped && (!!row.is_admin || !!row.can_reset),
    canEditSettings: !scoped && (!!row.is_admin || !!row.can_edit_settings),
    scopeCounterId: row.scope_counter_id || null,
    memberships
  };
};

async function loadSessionUser(row) {
  const rows = await db.all('SELECT counter_id, role FROM counter_users WHERE user_id = ?', [row.id]);
  return toSessionUser(row, Object.fromEntries(rows.map(r => [r.counter_id, r.role === 'manager' ? 'manager' : 'member'])));
}

// Permissions are re-read from the DB on every request so demotions/deletions take effect immediately
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const [scheme, token] = String(authHeader || '').split(' ');
  // API keys (dsli_...) sent as a Bearer token, and Basic auth (the ticket webhook), are handled by
  // the /api/v1 routes, not as sessions
  if (!token || token.startsWith('dsli_') || /^basic$/i.test(scheme)) return next();

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Session expired' });
  }
  const row = await db.get('SELECT * FROM users WHERE id = ?', [payload.id]);
  if (!row) return res.status(401).json({ error: 'Session expired' });
  // Sessions from before a password change are signed out
  if (row.password_changed_at && payload.iat < Math.floor(fromSqliteUtc(row.password_changed_at).getTime() / 1000)) {
    return res.status(401).json({ error: 'Session expired' });
  }
  req.user = await loadSessionUser(row);
  next();
};

app.use('/api', authenticateToken);

// Sessions last 30 days and renew on every visit, so regular users never get bumped out
const SESSION_TTL = '30d';
const signSession = (userId) => jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: SESSION_TTL });

// Cheap endpoint for the keep-awake ping and uptime checks
app.get('/api/health', (req, res) => res.json({ ok: true, awakeWindow: isWeekdayLocal() }));

const MIN_PASSWORD_LENGTH = 14;
const passwordProblem = (pw) => {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (pw.length > 200) return 'Password is too long';
  return null;
};

async function setPassword(userId, password) {
  await db.run('UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?',
    [await bcryptjs.hash(password, 10), toSqliteUtc(new Date()), userId]);
}

// Change your own password (needs the current one); returns a fresh session token
app.post('/api/me/password', async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not logged in' });
    const { current, next } = req.body || {};
    const row = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!await bcryptjs.compare(String(current || ''), row.password_hash)) {
      await logAction(req.user.id, 'PASSWORD_CHANGE_FAILED', 'Wrong current password', getClientIp(req));
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const problem = passwordProblem(next);
    if (problem) return res.status(400).json({ error: problem });
    if (await bcryptjs.compare(next, row.password_hash)) {
      return res.status(400).json({ error: 'New password must be different' });
    }
    await setPassword(req.user.id, next);
    await logAction(req.user.id, 'PASSWORD_CHANGED', 'Changed own password', getClientIp(req));
    res.json({ success: true, token: signSession(req.user.id) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password' });
  }
});

app.get('/api/me', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Not logged in' });
  res.json({ ...req.user, ...await trackerAllowance(req.user), token: signSession(req.user.id) });
});

const isSafeUrl = (url) => !url || /^https?:\/\//i.test(url);

const canManageFeeds = async (user, counterId) => {
  if (!user) return false;
  const counter = await db.get('SELECT * FROM counters WHERE id = ?', [counterId]);
  if (!counter) return false;
  if (counter.is_global) return user.canEditSettings;
  return canEditTracker(user, counter);
};

// Helper to check if IP is from USA
// Site details that come from the environment rather than the database
// The footer text and the source-code link are only shown to admins, so they aren't sent to anyone else
const siteConfig = (user) => ({
  default_theme: DEFAULT_THEME,
  ...wordingForClient(),
  ...(user?.isAdmin ? {
    footer_text: process.env.FOOTER_TEXT || '',
    source_url: /^https:\/\//i.test(process.env.SOURCE_URL || '') ? process.env.SOURCE_URL : ''
  } : {})
});

// Optional sign-in restriction by country: LOGIN_COUNTRIES=US or US,CA (ISO codes). Unset = anywhere.
const loginCountries = () => String(process.env.LOGIN_COUNTRIES || '')
  .split(',').map(c => c.trim().toUpperCase()).filter(Boolean);

const loginAllowedFrom = async (ipAddress) => {
  const allowed = loginCountries();
  if (!allowed.length) return true;
  // Allow private/localhost IPs for development
  if (process.env.NODE_ENV !== 'production' &&
      (ipAddress === '::1' || ipAddress === '127.0.0.1' || ipAddress.startsWith('192.168.') || ipAddress.startsWith('10.'))) {
    return true;
  }

  try {
    // Use a free GeoIP API to check country
    const response = await axios.get(`https://ipapi.co/${ipAddress}/json/`, { timeout: 5000 });
    const country = response.data?.country_code;
    console.log(`[GeoIP] IP ${ipAddress} - Country: ${country}`);
    return allowed.includes(String(country || '').toUpperCase());
  } catch (err) {
    console.error(`[GeoIP] Lookup failed for ${ipAddress}:`, err.message);
    // If the lookup service is down, allow the sign-in rather than lock everyone out
    return true;
  }
};

app.post('/api/login', async (req, res) => {
  try {
    const clientIp = getClientIp(req);
    const { username, password } = req.body;
    // Country check first so a blocked caller can't learn whether the password was right
    if (!await loginAllowedFrom(clientIp)) {
      const where = loginCountries().join(', ');
      await logAction(null, 'LOGIN_DENIED_GEO', `Login attempt for ${username} from outside ${where}`, clientIp);
      return res.status(403).json({ error: `Access restricted to ${where} only` });
    }

    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user || !await bcryptjs.compare(password || '', user.password_hash)) {
      await logAction(null, 'LOGIN_FAILED', `Invalid credentials for ${username}`, clientIp);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signSession(user.id);
    await logAction(user.id, 'LOGIN_SUCCESS', `Logged in from ${clientIp}`, clientIp);
    res.json({ token, user: await loadSessionUser(user), ip: clientIp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Theme endpoints
// Flags, title icons and fun things for the US state and country themes (the Place Flag effect)
app.get('/api/places', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  res.json(PLACE_EXTRAS);
});

app.get('/api/themes', async (req, res) => {
  try {
    const themes = await db.all('SELECT * FROM themes ORDER BY name COLLATE NOCASE');
    res.json(themes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Random theme rotation: checked lazily whenever someone asks for the theme, so it also
// works when the machine has been asleep. Picks a different theme from the chosen pool.
const ROTATE_MINUTES = [5, 15, 30, 60, 180, 360, 720, 1440];
async function maybeRotateTheme(force = false) {
  const gs = await db.get('SELECT active_theme, theme_rotate_enabled, theme_rotate_minutes, theme_rotate_pool, theme_rotated_at FROM global_settings WHERE id = 1');
  if (!gs || (!force && !gs.theme_rotate_enabled)) return false;
  const minutes = gs.theme_rotate_minutes || 60;
  const last = gs.theme_rotated_at ? fromSqliteUtc(gs.theme_rotated_at).getTime() : 0;
  if (!force && Date.now() - last < minutes * 60 * 1000) return false;
  const poolName = gs.theme_rotate_pool || 'all';
  const pool = poolName === 'all'
    ? await db.all('SELECT name FROM themes WHERE name != ?', [gs.active_theme || ''])
    : poolName === 'no-places'   // everything but the US state and country themes
      ? await db.all("SELECT name FROM themes WHERE COALESCE(category, '') NOT IN ('US States', 'Countries') AND name != ?", [gs.active_theme || ''])
      : await db.all('SELECT name FROM themes WHERE category = ? AND name != ?', [poolName, gs.active_theme || '']);
  if (!pool.length) return false;
  const next = pool[Math.floor(Math.random() * pool.length)].name;
  await db.run('UPDATE global_settings SET active_theme = ?, theme_rotated_at = ? WHERE id = 1', [next, toSqliteUtc(new Date())]);
  return true;
}

app.get('/api/global-theme', async (req, res) => {
  try {
    await maybeRotateTheme().catch(err => console.error('Theme rotation failed:', err.message));
    const settings = await db.get('SELECT active_theme FROM global_settings WHERE id = 1');
    if (!settings || !settings.active_theme) {
      return res.status(500).json({ error: 'No theme configured' });
    }
    const theme = await db.get('SELECT * FROM themes WHERE name = ?', [settings.active_theme])
      || await db.get('SELECT * FROM themes WHERE name = ?', [DEFAULT_THEME]);
    if (!theme) {
      return res.status(500).json({ error: 'Theme not found' });
    }
    // Holiday mode: during a holiday the header effect follows it. The theme (name and colors) stays,
    // unless "Use holiday colors" is on, which blends in the holiday's colors.
    const hol = await siteHolidays();
    if (hol.themesOn && hol.holiday) {
      const look = hol.colorsOn ? await holidayLook(hol.holiday, theme, hol.blend) : null;
      if (look) return res.json({ ...look, holiday: hol.holiday, holiday_mode: true, holiday_colors: true, base_theme: theme.name });
      return res.json({ ...theme, holiday: hol.holiday, holiday_mode: true, holiday_colors: false });
    }
    res.json(theme);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/global-theme', async (req, res) => {
  try {
    if (!req.user?.canEditSettings) {
      return res.status(403).json({ error: 'Settings permission required' });
    }

    const { themeName } = req.body;
    if (!await db.get('SELECT 1 FROM themes WHERE name = ?', [themeName])) {
      return res.status(400).json({ error: 'Unknown theme' });
    }
    // A manual pick restarts the rotation timer so it stays up for a full interval
    await db.run('UPDATE global_settings SET active_theme = ?, theme_rotated_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1', [themeName, toSqliteUtc(new Date())]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/theme-rotation', async (req, res) => {
  try {
    if (!req.user?.canEditSettings) return res.status(403).json({ error: 'Settings permission required' });
    const { enabled, minutes, pool, shuffleNow } = req.body;
    const updates = {};
    if (enabled !== undefined) updates.theme_rotate_enabled = enabled ? 1 : 0;
    if (minutes !== undefined) {
      if (!ROTATE_MINUTES.includes(Number(minutes))) return res.status(400).json({ error: 'Unsupported interval' });
      updates.theme_rotate_minutes = Number(minutes);
    }
    if (pool !== undefined) {
      if (pool !== 'all' && pool !== 'no-places' && !await db.get('SELECT 1 FROM themes WHERE category = ?', [pool])) {
        return res.status(400).json({ error: 'Unknown theme group' });
      }
      updates.theme_rotate_pool = pool;
    }
    // Turning rotation on starts the clock now rather than switching instantly
    if (updates.theme_rotate_enabled === 1) updates.theme_rotated_at = toSqliteUtc(new Date());
    const cols = Object.keys(updates);
    if (cols.length) {
      await db.run(`UPDATE global_settings SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE id = 1`, Object.values(updates));
    }
    if (shuffleNow) await maybeRotateTheme(true);
    await logAction(req.user.id, 'THEME_ROTATION', JSON.stringify(req.body), getClientIp(req));
    const gs = await db.get('SELECT active_theme, theme_rotate_enabled, theme_rotate_minutes, theme_rotate_pool, theme_rotated_at FROM global_settings WHERE id = 1');
    res.json(gs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update theme rotation' });
  }
});

app.get('/api/my-theme', async (req, res) => {
  try {
    if (!req.user) {
      return res.json({ theme: null });
    }

    const pref = await db.get('SELECT theme_name FROM user_theme_preferences WHERE user_id = ?', [req.user.id]);
    if (!pref) {
      return res.json({ theme: null });
    }

    const theme = await db.get('SELECT * FROM themes WHERE name = ?', [pref.theme_name]);
    res.json({ theme });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/my-theme', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(403).json({ error: 'Must be logged in' });
    }

    const { themeName } = req.body;
    await db.run(
      'INSERT OR REPLACE INTO user_theme_preferences (user_id, theme_name) VALUES (?, ?)',
      [req.user.id, themeName]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Settings endpoints
// When the day count goes up each day. Anyone can read it; changing it needs settings permission.
// Changing it never adds or skips a day: if today's count-up already happened (at the old time), the
// next one is tomorrow at the new time; if not, it happens today at the new time (now, if that's passed).
app.get('/api/rollover', (req, res) => res.json({ time: rolloverText(), timezone: TRACKER_TZ }));
app.put('/api/rollover', async (req, res) => {
  try {
    if (!req.user?.canEditSettings) return res.status(403).json({ error: 'Settings permission required' });
    const m = ROLLOVER_RE.exec(String(req.body?.time || ''));
    if (!m) return res.status(400).json({ error: 'Time must be HH:MM (24-hour), e.g. 06:00' });
    const next = { h: +m[1], m: +m[2] };
    const before = rolloverText();
    if (next.h === ROLLOVER.h && next.m === ROLLOVER.m) return res.json({ time: before, timezone: TRACKER_TZ });
    const now = new Date();
    await applyDailyIncrements(now);                 // settle anything due under the old time first
    const doneToday = now >= rolloverOn(now);         // today's count-up already happened (old time)
    const anchor = rolloverOn(now, next);
    if (!doneToday) anchor.setDate(anchor.getDate() - 1);
    await db.run('UPDATE counters SET last_auto_increment = ?', [toSqliteUtc(anchor)]);
    await db.run('UPDATE global_settings SET rollover_time = ? WHERE id = 1', [`${m[1]}:${m[2]}`]);
    ROLLOVER = next;
    await applyDailyIncrements(new Date());          // today's, if the new time has already passed
    await logAction(req.user.id, 'ROLLOVER_TIME_SET', `Day count goes up at ${rolloverText()} (was ${before})`, getClientIp(req));
    res.json({ time: rolloverText(), timezone: TRACKER_TZ });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change the time' });
  }
});

app.get('/api/global-settings', async (req, res) => {
  try {
    const settings = await db.get('SELECT * FROM global_settings WHERE id = 1');
    const hol = await siteHolidays();
    const holidays = { holiday: hol.holiday, holiday_themes: hol.themesOn, holiday_colors: hol.colorsOn, holiday_blend: hol.blend, holiday_set: hol.set };
    res.json(settings ? { ...settings, links: globalLinks(settings), ...siteConfig(req.user), ...holidays } : { ...siteConfig(req.user), ...holidays });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const MAX_GLOBAL_LINKS = 12;
const STARTER_LINKS = [
  { label: 'CISA KEV', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
  { label: 'TLDR CVEs', url: 'https://tldrcve.com/cves' }
];

// Main tracker links; older installs kept up to 3 in the status_page_* columns
function globalLinks(settings) {
  if (settings.quick_links) return parseLinks(settings.quick_links);
  return [1, 2, 3]
    .filter(n => settings[`status_page_${n}_enabled`] && settings[`status_page_${n}_url`])
    .map(n => ({ label: settings[`status_page_${n}_label`] || 'STATUS PAGE', url: settings[`status_page_${n}_url`] }));
}

// Links are shown to everyone in the menu, but only admins can change them
app.put('/api/global-links', async (req, res) => {
  try {
    if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
    const { links } = req.body;
    if (!Array.isArray(links) || links.length > MAX_GLOBAL_LINKS) {
      return res.status(400).json({ error: `Up to ${MAX_GLOBAL_LINKS} links allowed` });
    }
    const clean = links
      .map(l => ({ label: String(l?.label || '').trim().slice(0, 40), url: String(l?.url || '').trim() }))
      .filter(l => l.url);
    if (clean.some(l => !/^https?:\/\//i.test(l.url))) {
      return res.status(400).json({ error: 'Links must start with http:// or https://' });
    }
    const saved = clean.map(l => ({ ...l, label: l.label || 'LINK' }));
    await db.run('UPDATE global_settings SET quick_links = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1', [JSON.stringify(saved)]);
    await logAction(req.user.id, 'LINKS_CHANGED', `${saved.length} link(s)`, getClientIp(req));
    res.json({ links: saved });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save links' });
  }
});

app.post('/api/global-settings', async (req, res) => {
  try {
    if (!req.user?.canEditSettings) {
      return res.status(403).json({ error: 'Settings permission required' });
    }
    if ((req.body.status_pages || []).some(p => !isSafeUrl(p?.url))) {
      return res.status(400).json({ error: 'Status page URLs must start with http:// or https://' });
    }

    const clientIp = getClientIp(req);
    const {
      tracker_name,
      tracker_subtitle,
      incident_type,
      ticker_speed,
      timezone,
      status_pages,
      background_pulse_enabled,
      incident_font_size,
      ticker_title
    } = req.body;

    let query = 'UPDATE global_settings SET tracker_name = ?, tracker_subtitle = ?, incident_type = ?, ticker_speed = ?, timezone = ?, background_pulse_enabled = ?, incident_font_size = ?';
    let params = [
      tracker_name,
      tracker_subtitle,
      incident_type || WORDING.incident_type,
      ticker_speed || 100,
      timezone || TRACKER_TZ,
      background_pulse_enabled !== undefined ? (background_pulse_enabled ? 1 : 0) : 1,
      incident_font_size || 2
    ];

    // Name shown above the security-events ticker; blank goes back to the default
    if (ticker_title !== undefined) {
      query += ', ticker_title = ?';
      params.push(String(ticker_title || '').trim().slice(0, 40) || WORDING.ticker_title);
    }

    if (status_pages) {
      query += ', status_page_1_url = ?, status_page_1_enabled = ?, status_page_1_label = ?';
      query += ', status_page_2_url = ?, status_page_2_enabled = ?, status_page_2_label = ?';
      query += ', status_page_3_url = ?, status_page_3_enabled = ?, status_page_3_label = ?';

      params.push(
        status_pages[0]?.url || null,
        status_pages[0]?.enabled ? 1 : 0,
        status_pages[0]?.label || 'STATUS PAGE',
        status_pages[1]?.url || null,
        status_pages[1]?.enabled ? 1 : 0,
        status_pages[1]?.label || 'STATUS PAGE 2',
        status_pages[2]?.url || null,
        status_pages[2]?.enabled ? 1 : 0,
        status_pages[2]?.label || 'STATUS PAGE 3'
      );
    }

    query += ', updated_at = CURRENT_TIMESTAMP WHERE id = 1';
    await db.run(query, params);
    await logAction(req.user.id, 'SETTINGS_CHANGED', 'Admin updated global settings', clientIp);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Main tracker's header and background effects: same permission as the rest of its settings
app.put('/api/header-effect', async (req, res) => {
  if (!req.user?.canEditSettings) return res.status(403).json({ error: 'Settings permission required' });
  const { effect, level, background, background_level, title_style, title_icons } = req.body || {};
  if ([effect, background, title_style, title_icons].every(v => v === undefined)) return res.status(400).json({ error: 'Pick an effect' });
  const problem = effectProblem(effect, level, background, background_level) || titleProblem(title_style, title_icons);
  if (problem) return res.status(400).json({ error: problem });
  const cols = Object.entries({ header_effect: effect, header_effect_level: level, background_effect: background, background_effect_level: background_level, title_style, title_icons })
    .filter(([, v]) => v !== undefined);
  await db.run(`UPDATE global_settings SET ${cols.map(([k]) => `${k} = ?`).join(', ')} WHERE id = 1`, cols.map(([, v]) => v));
  await logAction(req.user.id, 'EFFECTS_CHANGED', cols.map(([k, v]) => `${k}=${v}`).join(', '), getClientIp(req));
  res.json({ success: true });
});

// Counter endpoints
app.get('/api/global-counter', async (req, res) => {
  try {
    await ensureIncrements();
    const counter = await db.get('SELECT * FROM counters WHERE is_global = 1');
    res.json(counter && { ...counter, ...countdownFields(counter) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const MAX_TRACKER_LINKS = 3;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

const slugify = (text) => String(text || '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'tracker';

async function uniqueSlug(base) {
  let slug = base;
  while (await db.get('SELECT 1 FROM counters WHERE slug = ?', [slug])) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return slug;
}

const parseLinks = (raw) => {
  try { return JSON.parse(raw || '[]'); } catch { return []; }
};

// Title-bar animations (drawn in the browser; see client/src/components/HeaderEffects.jsx)
const HOLIDAY_EFFECTS = ['newyear', 'lanterns', 'hearts', 'shamrocks', 'eggs', 'sprouts', 'rainbow', 'flags', 'pumpkins',
  'marigolds', 'diyas', 'harvest', 'menorah', 'lights', 'kinara'];
const HEADER_EFFECTS = ['lightning', 'storm', 'rain', 'snow', 'aurora',
  'earthquake', 'tornado', 'volcano', 'meteors', 'tsunami', 'sandstorm', 'hail', 'blizzard',
  'blood', 'slime', 'haunted', 'arcade', 'synthwave', 'warp',
  'football', 'basketball', 'soccer', 'baseball', 'hockey', 'stadium', 'racing',
  'glitch', 'binary', 'radar', 'network', 'firewall', 'fireflies', 'bubbles', 'sakura',
  'leaves', 'confetti', 'fireworks', 'circus', 'beach', 'pirates', 'rockets', 'place', 'speedlines', 'aura', 'comic', 'lasers', 'ufo', ...HOLIDAY_EFFECTS, 'theme', 'mood', 'holiday', 'none'];
const BACKGROUND_EFFECTS = ['matrix', 'rain', 'snow', 'blizzard', 'hail', 'aurora', 'meteors', 'sandstorm', 'tsunami',
  'tornado', 'volcano', 'blood', 'slime', 'haunted', 'arcade', 'synthwave', 'warp', 'stadium', 'glitch', 'binary',
  'network', 'firewall', 'fireflies', 'bubbles', 'sakura', 'leaves', 'confetti', 'fireworks', 'circus', 'beach', 'pirates', 'rockets', 'place', 'speedlines', 'aura', 'comic', 'lasers', 'ufo',
  'newyear', 'lanterns', 'hearts', 'shamrocks', 'eggs', 'sprouts', 'rainbow', 'flags', 'pumpkins', 'marigolds', 'harvest', 'lights',
  'theme', 'mood', 'holiday', 'none'];
const TITLE_STYLES = ['match', 'surge', 'broken', 'steady', 'glitch', 'decrypt', 'typewriter', 'alarm', 'wave', 'bounce',
  'heartbeat', 'shimmer', 'chrome', 'burning', 'frozen', 'haunted', 'quake', 'plain'];
const TITLE_ICONS = ['effect', 'title', 'none'];
const titleProblem = (style, icons) =>
  (style !== undefined && !TITLE_STYLES.includes(style)) ? 'Unknown title style'
  : (icons !== undefined && !TITLE_ICONS.includes(icons)) ? 'Title icons must be effect, title or none' : null;
const EFFECT_LEVELS = ['low', 'normal', 'high'];
const effectProblem = (effect, level, background, backgroundLevel) =>
  (effect !== undefined && !HEADER_EFFECTS.includes(effect)) ? 'Unknown header effect'
  : (background !== undefined && !BACKGROUND_EFFECTS.includes(background)) ? 'Unknown background'
  : [level, backgroundLevel].some(l => l !== undefined && !EFFECT_LEVELS.includes(l)) ? 'Strength must be low, normal or high' : null;

// Count mode: 'since' counts up from the last incident; 'until' counts down to a target date.
// The countdown uses the same 6:00 AM rollover: the target day "arrives" at 6:00 AM.
const COUNT_MODES = ['since', 'until'];
// Count unit: 'days' (default) shows the day count; 'hours' shows whole hours instead
// (since the last reset, or until the target day's rollover). Days still drive records and rollovers.
const COUNT_UNITS = ['days', 'hours'];
const HOUR_MS = 60 * 60 * 1000;
function countdownFields(counter, now = new Date()) {
  const count_unit = counter?.count_unit === 'hours' ? 'hours' : 'days';
  if (counter?.count_mode !== 'until' || !counter.target_date) {
    const hours_since = counter?.last_reset_time
      ? Math.max(0, Math.floor((now - fromSqliteUtc(counter.last_reset_time)) / HOUR_MS))
      : (counter?.days_since || 0) * 24;
    return { count_mode: 'since', count_unit, hours_since };
  }
  const [y, m, d] = counter.target_date.split('-').map(Number);
  const target = new Date(y, m - 1, d, ROLLOVER.h, ROLLOVER.m, 0);
  const until = now < target ? rolloverBoundariesBetween(now, target) : 0;
  const past = now >= target ? rolloverBoundariesBetween(target, now) : 0;
  const from = counter.countdown_from ? fromSqliteUtc(counter.countdown_from) : null;
  return {
    count_mode: 'until',
    target_date: counter.target_date,
    target_label: counter.target_label || '',
    days_until: until,
    days_past: past,
    countdown_total: from && from < target ? Math.max(1, rolloverBoundariesBetween(from, target)) : null,
    target_status: until > 0 ? 'ahead' : past === 0 ? 'today' : 'passed',
    count_unit,
    hours_until: now < target ? Math.ceil((target - now) / HOUR_MS) : 0,
    hours_past: now >= target ? Math.floor((now - target) / HOUR_MS) : 0,
    countdown_total_hours: from && from < target ? Math.max(1, Math.ceil((target - from) / HOUR_MS)) : null
  };
}

// Holidays: the site-wide list of switched-on holidays, and which one is on today
// HOLIDAY_DATE=YYYY-MM-DD (noon) or YYYY-MM-DDTHH:MM pretends it's then for holidays only, to preview a holiday's look
const holidayNow = () => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(process.env.HOLIDAY_DATE || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0) : new Date();
};
async function siteHolidays() {
  const gs = await db.get('SELECT holiday_themes, holiday_set, holiday_dates, holiday_blend, holiday_colors FROM global_settings WHERE id = 1');
  const set = parseHolidaySet(gs?.holiday_set);
  const dates = parseHolidayDates(gs?.holiday_dates);
  return { themesOn: !!gs?.holiday_themes, colorsOn: !!gs?.holiday_colors, blend: blendLevel(gs?.holiday_blend), set, dates, holiday: currentHoliday(set, holidayNow(), dates) };
}
const holidayTheme = (h) => (h?.theme ? db.get('SELECT * FROM themes WHERE name = ?', [h.theme]) : null);

// How much of the holiday comes through on top of your own theme.
// 25 Subtle: your theme with holiday accents. 50 Balanced: your main color, holiday accents and a tinted
// background. 75 Festive: holiday main color with yours as the accent. 100 Holiday only: the holiday theme.
const BLEND_LEVELS = [25, 50, 75, 100];
const blendLevel = (v) => (BLEND_LEVELS.includes(Number(v)) ? Number(v) : 50);
const mixHex = (a, b, t) => {
  const p = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim()); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
  const x = p(a), y = p(b);
  if (!x || !y) return t >= 0.5 ? b : a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
function blendThemes(base, hol, level) {
  if (!base || level >= 100) return hol;
  const b = base, h = hol;
  const pick = {
    25: { primary_color: b.primary_color, accent_color: h.primary_color, secondary_color: h.secondary_color, danger_color: b.danger_color, tint: 0.12 },
    50: { primary_color: b.primary_color, accent_color: h.primary_color, secondary_color: h.accent_color, danger_color: h.danger_color, tint: 0.3 },
    75: { primary_color: h.primary_color, accent_color: b.primary_color, secondary_color: h.secondary_color, danger_color: h.danger_color, tint: 0.55 }
  }[level];
  const { tint, ...colors } = pick;
  return {
    ...h,
    ...colors,
    background_color: mixHex(b.background_color, h.background_color, tint),
    text_color: level >= 75 ? mixHex(b.text_color, h.text_color, 0.5) : b.text_color
  };
}
// The theme to show while a holiday is on: the holiday's own, or blended with the base theme
async function holidayLook(holiday, base, level) {
  const hol = await holidayTheme(holiday);
  if (!hol) return null;
  // Only the colors change: the theme keeps its own name (holiday_theme says where the colors came from)
  return { ...blendThemes(base, hol, level), name: base?.name || hol.name, category: base?.category || hol.category, holiday_theme: hol.name, holiday_blend: level };
}

// Public-facing shape of a tracker; owner-only fields added when `full`
async function trackerView(counter, full = false) {
  let theme = counter.theme_name
    ? await db.get('SELECT * FROM themes WHERE name = ?', [counter.theme_name])
    : null;
  const hol = await siteHolidays();
  const holidayOn = !!counter.holiday_themes && !!hol.holiday;
  const blend = blendLevel(counter.holiday_blend);
  let baseTheme = theme?.name || null;
  if (holidayOn && counter.holiday_colors) {
    // Trackers without their own theme blend with the site's theme
    const base = theme || await db.get('SELECT t.* FROM themes t JOIN global_settings g ON g.active_theme = t.name WHERE g.id = 1');
    baseTheme = base?.name || null;
    theme = await holidayLook(hol.holiday, base, blend) || theme;
  }
  const view = {
    id: counter.id,
    slug: counter.slug,
    name: counter.name,
    subtitle: counter.subtitle || '',
    incident_type: counter.incident_type || WORDING.tracker_incident,
    days_since: counter.days_since,
    last_reset_time: counter.last_reset_time,
    longest_streak: counter.longest_streak || 0,
    longest_streak_ended: counter.longest_streak_ended,
    links: parseLinks(counter.links),
    header_effect: counter.header_effect || 'lightning',
    header_effect_level: counter.header_effect_level || 'normal',
    background_effect: counter.background_effect || 'matrix',
    background_effect_level: counter.background_effect_level || 'normal',
    title_style: counter.title_style || 'match',
    title_icons: counter.title_icons || 'effect',
    holiday_themes: !!counter.holiday_themes,
    holiday: hol.holiday,
    holiday_theme_active: holidayOn,
    holiday_blend: blend,
    holiday_colors: !!counter.holiday_colors,
    ...(holidayOn && counter.holiday_colors ? { base_theme: baseTheme } : {}),
    ...countdownFields(counter),
    theme
  };
  const off = await trackerOff(counter);
  if (off) Object.assign(view, { disabled: true, disabled_reason: off });
  if (full) Object.assign(view, { is_public: !!counter.is_public, theme_name: counter.theme_name, created_at: counter.created_at });
  return view;
}

// Your role on a (non-main) tracker: admin, owner, manager, member, or null
const trackerRole = (user, counter) => {
  if (!user || !counter || counter.is_global) return null;
  if (user.isAdmin) return 'admin';
  if (counter.user_id === user.id) return 'owner';
  return user.memberships?.[counter.id] || null;
};
// Admins, the owner and managers edit a tracker and manage its people and keys; members only view and reset
const canEditTracker = (user, counter) => ['admin', 'owner', 'manager'].includes(trackerRole(user, counter));
const canViewTracker = (user, counter) => !!counter && (counter.is_global || !!counter.is_public || !!trackerRole(user, counter));
const canDeleteTracker = (user, counter) => ['admin', 'owner'].includes(trackerRole(user, counter));

// Admins can switch off one tracker, or every tracker except the main one. Nothing is deleted:
// an off tracker's page says so, and it can't be reset, edited or used by its API keys.
async function trackersEnabled() {
  const row = await db.get('SELECT trackers_enabled AS on_ FROM global_settings WHERE id = 1');
  return row?.on_ !== 0;
}
async function trackerOff(counter) {
  if (!counter || counter.is_global) return null;
  if (counter.disabled) return 'This tracker has been turned off by an admin';
  if (!await trackersEnabled()) return 'Trackers are turned off on this site';
  return null;
}
// For changes: admins can still edit an off tracker, everyone else gets told it's off
async function offForChanges(user, counter, res) {
  const off = await trackerOff(counter);
  if (off && !user?.isAdmin) { res.status(403).json({ error: off }); return true; }
  return false;
}
// What a visitor sees of an off tracker
const offView = (counter, reason) => ({ id: counter.id, slug: counter.slug, name: counter.name, disabled: true, disabled_reason: reason });

const DEFAULT_MAX_TRACKERS = 3;
const MAX_PEOPLE_PER_TRACKER = 25;
async function maxTrackersPerUser() {
  const row = await db.get('SELECT max_trackers_per_user AS n FROM global_settings WHERE id = 1');
  return Number.isInteger(row?.n) ? row.n : DEFAULT_MAX_TRACKERS;
}
// Whether this person may create another tracker. Tracker-only accounts never can, so it can't spiral.
async function trackerAllowance(user) {
  const { count } = await db.get('SELECT COUNT(*) AS count FROM counters WHERE user_id = ? AND is_global = 0', [user.id]);
  const limit = await maxTrackersPerUser();
  if (user.scopeCounterId) return { trackerCount: count, trackerLimit: 0, canCreateTrackers: false, createBlockedReason: 'Accounts that belong to one tracker can\'t create trackers' };
  if (user.isAdmin) return { trackerCount: count, trackerLimit: null, canCreateTrackers: true };
  if (!await trackersEnabled()) return { trackerCount: count, trackerLimit: limit, canCreateTrackers: false, createBlockedReason: 'Trackers are turned off on this site' };
  return {
    trackerCount: count,
    trackerLimit: limit,
    canCreateTrackers: count < limit,
    createBlockedReason: count < limit ? null : `Limit of ${limit} tracker${limit === 1 ? '' : 's'} reached`
  };
}

app.get('/api/my-counters', async (req, res) => {
  try {
    await ensureIncrements();
    if (!req.user) return res.json([]);
    const counters = await db.all(
      `SELECT c.* FROM counters c
       WHERE c.is_global = 0 AND (c.user_id = ? OR c.id IN (SELECT counter_id FROM counter_users WHERE user_id = ?))
       ORDER BY (c.user_id = ?) DESC, c.created_at DESC`,
      [req.user.id, req.user.id, req.user.id]
    );
    res.json(await Promise.all(counters.map(async c => ({
      ...await trackerView(c, true),
      role: trackerRole(req.user, c),
      can_edit: canEditTracker(req.user, c),
      can_delete: canDeleteTracker(req.user, c)
    }))));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load trackers' });
  }
});

app.post('/api/counters', async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Must be logged in' });

    const name = String(req.body.name || '').trim().slice(0, 80);
    if (!name) return res.status(400).json({ error: 'Tracker name required' });

    const allowance = await trackerAllowance(req.user);
    if (!allowance.canCreateTrackers) return res.status(403).json({ error: allowance.createBlockedReason });

    const slug = await uniqueSlug(slugify(name));
    const result = await db.run(
      `INSERT INTO counters (user_id, name, slug, subtitle, incident_type, theme_name, links, is_public, days_since, is_global)
       VALUES (?, ?, ?, ?, ?, ?, '[]', 1, 0, 0)`,
      [req.user.id, name, slug, String(req.body.subtitle || '').slice(0, 120),
       String(req.body.incident_type || WORDING.tracker_incident).slice(0, 80), DEFAULT_THEME]
    );
    await logAction(req.user.id, 'TRACKER_CREATED', `${name} (/t/${slug})`, getClientIp(req));
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [result.lastID]);
    res.json({ ...await trackerView(counter, true), role: 'owner', can_edit: true, can_delete: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create tracker' });
  }
});

app.put('/api/counter/:id', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter) return res.status(404).json({ error: 'Tracker not found' });
    if (!canEditTracker(req.user, counter)) return res.status(403).json({ error: 'Not your tracker' });
    if (await offForChanges(req.user, counter, res)) return;

    const updates = {};
    const { name, subtitle, incident_type, theme_name, links, is_public, slug,
      header_effect, header_effect_level, background_effect, background_effect_level, title_style, title_icons } = req.body;
    const fxProblem = effectProblem(header_effect, header_effect_level, background_effect, background_effect_level) || titleProblem(title_style, title_icons);
    if (fxProblem) return res.status(400).json({ error: fxProblem });
    for (const [col, val] of Object.entries({ header_effect, header_effect_level, background_effect, background_effect_level, title_style, title_icons })) {
      if (val !== undefined) updates[col] = val;
    }
    if (name !== undefined) {
      if (!String(name).trim()) return res.status(400).json({ error: 'Tracker name required' });
      updates.name = String(name).trim().slice(0, 80);
    }
    if (subtitle !== undefined) updates.subtitle = String(subtitle).slice(0, 120);
    if (incident_type !== undefined) updates.incident_type = String(incident_type).slice(0, 80);
    if (is_public !== undefined) updates.is_public = is_public ? 1 : 0;
    if (req.body.holiday_themes !== undefined) updates.holiday_themes = req.body.holiday_themes ? 1 : 0;
    if (req.body.holiday_blend !== undefined) {
      if (!BLEND_LEVELS.includes(Number(req.body.holiday_blend))) return res.status(400).json({ error: 'Blend must be 25, 50, 75 or 100' });
      updates.holiday_blend = Number(req.body.holiday_blend);
    }
    if (req.body.holiday_colors !== undefined) updates.holiday_colors = req.body.holiday_colors ? 1 : 0;
    if (theme_name !== undefined) {
      if (!await db.get('SELECT 1 FROM themes WHERE name = ?', [theme_name])) {
        return res.status(400).json({ error: 'Unknown theme' });
      }
      updates.theme_name = theme_name;
    }
    if (slug !== undefined && slug !== counter.slug) {
      if (!SLUG_RE.test(slug)) {
        return res.status(400).json({ error: 'Link name must be 3-40 lowercase letters, numbers or dashes' });
      }
      if (await db.get('SELECT 1 FROM counters WHERE slug = ? AND id != ?', [slug, counter.id])) {
        return res.status(400).json({ error: 'That link name is taken' });
      }
      updates.slug = slug;
    }
    if (links !== undefined) {
      if (!Array.isArray(links) || links.length > MAX_TRACKER_LINKS) {
        return res.status(400).json({ error: `Up to ${MAX_TRACKER_LINKS} links allowed` });
      }
      const clean = links
        .map(l => ({ label: String(l?.label || '').trim().slice(0, 40), url: String(l?.url || '').trim() }))
        .filter(l => l.url);
      if (clean.some(l => !isSafeUrl(l.url))) {
        return res.status(400).json({ error: 'Links must start with http:// or https://' });
      }
      updates.links = JSON.stringify(clean.map(l => ({ ...l, label: l.label || 'STATUS' })));
    }

    const cols = Object.keys(updates);
    if (cols.length) {
      await db.run(`UPDATE counters SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE id = ?`, [...Object.values(updates), counter.id]);
      await logAction(req.user.id, 'TRACKER_UPDATED', `${updates.name || counter.name}: ${cols.join(', ')}`, getClientIp(req));
    }
    res.json(await trackerView(await db.get('SELECT * FROM counters WHERE id = ?', [counter.id]), true));
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tracker' });
  }
});

// Public tracker page data
app.get('/api/t/:slug', async (req, res) => {
  try {
    await ensureIncrements();
    const counter = await db.get('SELECT * FROM counters WHERE slug = ? AND is_global = 0', [req.params.slug]);
    if (!counter || !canViewTracker(req.user, counter)) {
      return res.status(404).json({ error: 'Tracker not found' });
    }
    const off = await trackerOff(counter);
    if (off && !req.user?.isAdmin) return res.json(offView(counter, off));
    res.json(await trackerView(counter, canEditTracker(req.user, counter)));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load tracker' });
  }
});

app.get('/api/counter/:id', async (req, res) => {
  try {
    await ensureIncrements();
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter || !canViewTracker(req.user, counter)) {
      return res.status(404).json({ error: 'Tracker not found' });
    }
    const off = await trackerOff(counter);
    if (off && !req.user?.isAdmin) return res.json(offView(counter, off));
    res.json(counter.is_global ? { ...counter, ...countdownFields(counter) } : await trackerView(counter, canEditTracker(req.user, counter)));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load tracker' });
  }
});

app.post('/api/counter/:id/increment', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    // Only admins can manually increment
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    await db.run(
      'UPDATE counters SET days_since = days_since + 1, last_auto_increment = CURRENT_TIMESTAMP WHERE id = ?',
      [req.params.id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/counter/:id/reset', async (req, res) => {
  try {
    // Handle global counter (id = null or null string)
    let counterId = req.params.id;
    if (counterId === 'null' || counterId === null) {
      const globalCounter = await db.get('SELECT * FROM counters WHERE is_global = 1');
      if (!globalCounter) {
        return res.status(404).json({ error: 'Global counter not found' });
      }
      counterId = globalCounter.id;
    }

    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [counterId]);
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    const off = await trackerOff(counter);
    if (off) return res.status(403).json({ error: off });
    if (!await canResetCounter(req.user, counter)) {
      return res.status(403).json({ error: 'Not authorized to reset this counter' });
    }

    const reason = String(req.body.reason || '').trim().slice(0, 500) || 'No reason provided';
    await performReset(counter, req.user.id, reason);
    await logAction(req.user.id, 'RESET', `${counter.name}: ${reason}`, getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/counter/:id', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    // Can't delete global counter
    if (counter.is_global) {
      return res.status(403).json({ error: 'Cannot delete global counter' });
    }

    // Check permissions
    if (!canDeleteTracker(req.user, counter)) {
      return res.status(403).json({ error: 'Only the owner or an admin can delete this tracker' });
    }

    // SQLite doesn't enforce the foreign keys here, so clean up dependents explicitly
    for (const table of ['api_tokens', 'counter_feeds', 'reset_history', 'counter_users']) {
      await db.run(`DELETE FROM ${table} WHERE counter_id = ?`, [counter.id]).catch(() => {});
    }
    // Accounts that only existed for this tracker go with it
    const scopedUsers = await db.all('SELECT id FROM users WHERE scope_counter_id = ?', [counter.id]);
    for (const u of scopedUsers) {
      await db.run('DELETE FROM api_tokens WHERE user_id = ?', [u.id]);
      await db.run('DELETE FROM counter_users WHERE user_id = ?', [u.id]);
      await db.run('DELETE FROM users WHERE id = ?', [u.id]);
    }
    await db.run('DELETE FROM counters WHERE id = ?', [counter.id]);
    await logAction(req.user.id, 'TRACKER_DELETED', counter.name, getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Set when the current streak started. The count becomes the number of 6:00 AM rollovers since then,
// exactly as if the tracker had been counting all along; the record updates when this streak ends.
// Body: {date: 'YYYY-MM-DD', time?: 'HH:MM' (default 06:00, tracker time zone), preview?: true}
app.post('/api/counter/:id/start-date', async (req, res) => {
  try {
    const counter = await resolveCounter(req.params.id);
    if (!counter) return res.status(404).json({ error: 'Tracker not found' });
    const allowed = counter.is_global ? !!req.user?.canReset : canEditTracker(req.user, counter);
    if (!allowed) return res.status(403).json({ error: counter.is_global ? 'Reset permission required' : 'Only the owner, a manager or an admin can set the start date' });
    if (await offForChanges(req.user, counter, res)) return;

    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(req.body?.date || ''));
    const tm = /^(\d{2}):(\d{2})$/.exec(String(req.body?.time || rolloverText()));
    if (!dm || !tm) return res.status(400).json({ error: 'Date must be YYYY-MM-DD and time HH:MM' });
    const start = new Date(+dm[1], +dm[2] - 1, +dm[3], +tm[1], +tm[2]); // server runs in the tracker time zone
    if (isNaN(start) || start.getMonth() !== +dm[2] - 1 || +tm[1] > 23 || +tm[2] > 59) return res.status(400).json({ error: 'That date or time does not exist' });
    const now = new Date();
    if (start > now) return res.status(400).json({ error: "The start can't be in the future" });
    const last = await db.get('SELECT reset_at FROM reset_history WHERE counter_id = ? ORDER BY reset_at DESC LIMIT 1', [counter.id]);
    if (last && start < fromSqliteUtc(last.reset_at)) {
      return res.status(400).json({ error: `The start can't be before the last logged incident (${easternTime(fromSqliteUtc(last.reset_at).toISOString())})` });
    }
    const days = rolloverBoundariesBetween(start, now);
    if (days >= 10000) return res.status(400).json({ error: 'That is too far back' });
    const record = Math.max(counter.longest_streak || 0, days);
    if (req.body?.preview) return res.json({ days, start: start.toISOString(), record, new_record: days > (counter.longest_streak || 0) });

    await db.run('UPDATE counters SET days_since = ?, last_reset_time = ?, last_auto_increment = ? WHERE id = ?',
      [days, toSqliteUtc(start), toSqliteUtc(now), counter.id]);
    await logAction(req.user.id, 'START_DATE_SET', `${counter.is_global ? 'Main tracker' : counter.name}: since ${easternTime(start.toISOString())} = ${plural(days, 'day')}`, getClientIp(req));
    res.json({ success: true, days_since: days, start: start.toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to set the start date' });
  }
});

// Count up from the last incident ('since') or down to a date ('until').
// Body: {mode: 'since'|'until', target_date?: 'YYYY-MM-DD', target_label?: '...'}. id may be 'global'.
app.put('/api/counter/:id/count-mode', async (req, res) => {
  try {
    const counter = await resolveCounter(req.params.id);
    if (!counter) return res.status(404).json({ error: 'Tracker not found' });
    const allowed = counter.is_global ? !!req.user?.canEditSettings : canEditTracker(req.user, counter);
    if (!allowed) return res.status(403).json({ error: counter.is_global ? 'Settings permission required' : 'Only the owner, a manager or an admin can change how this tracker counts' });
    if (await offForChanges(req.user, counter, res)) return;

    const mode = req.body?.mode ?? (counter.count_mode === 'until' ? 'until' : 'since');
    if (!COUNT_MODES.includes(mode)) return res.status(400).json({ error: 'Mode must be since or until' });
    const unit = req.body?.unit;
    if (unit !== undefined && !COUNT_UNITS.includes(unit)) return res.status(400).json({ error: 'Unit must be days or hours' });
    const updates = { count_mode: mode };
    if (unit !== undefined) updates.count_unit = unit;
    if (req.body.target_label !== undefined) updates.target_label = String(req.body.target_label || '').trim().slice(0, 80) || null;
    if (mode === 'until') {
      const raw = req.body.target_date ?? counter.target_date;
      const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || ''));
      if (!dm) return res.status(400).json({ error: 'Pick the date to count down to (YYYY-MM-DD)' });
      const target = new Date(+dm[1], +dm[2] - 1, +dm[3], 6, 0, 0);
      if (isNaN(target) || target.getMonth() !== +dm[2] - 1) return res.status(400).json({ error: 'That date does not exist' });
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (target < today) return res.status(400).json({ error: 'Pick today or a later date' });
      if (rolloverBoundariesBetween(new Date(), target) >= 10000) return res.status(400).json({ error: 'That is too far away' });
      updates.target_date = raw;
      // Progress is measured from when this countdown was set
      if (counter.count_mode !== 'until' || counter.target_date !== raw || !counter.countdown_from) updates.countdown_from = toSqliteUtc(new Date());
    }
    const cols = Object.keys(updates);
    await db.run(`UPDATE counters SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE id = ?`, [...Object.values(updates), counter.id]);
    const after = await db.get('SELECT * FROM counters WHERE id = ?', [counter.id]);
    const info = countdownFields(after);
    await logAction(req.user.id, 'COUNT_MODE_SET', `${counter.is_global ? 'Main tracker' : counter.name}: ` +
      (mode === 'until' ? `counting down to ${after.target_date}${after.target_label ? ` (${after.target_label})` : ''}` : 'counting since the last incident') +
      ` in ${info.count_unit}`, getClientIp(req));
    res.json({ success: true, ...info });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change the count mode' });
  }
});

// Holiday calendar for the settings screen, and the main tracker's holiday options
app.get('/api/holidays', async (req, res) => {
  try {
    const hol = await siteHolidays();
    res.json({ holiday_themes: hol.themesOn, holiday_colors: hol.colorsOn, holiday_blend: hol.blend, enabled: hol.set, current: hol.holiday, holidays: holidayCalendar(hol.set, holidayNow(), hol.dates) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load holidays' });
  }
});

// Body: {themes?: bool (main tracker switches to holiday themes), enabled?: [holiday ids],
//        dates?: {id: {before, after} | null}} (days shown before/after the holiday's main day; null = default)
app.put('/api/holidays', async (req, res) => {
  try {
    if (!req.user?.canEditSettings) return res.status(403).json({ error: 'Settings permission required' });
    const { themes, colors, blend, enabled, dates } = req.body || {};
    const updates = {};
    if (dates !== undefined) {
      if (!dates || typeof dates !== 'object' || Array.isArray(dates)) return res.status(400).json({ error: 'dates must be an object' });
      const saved = (await siteHolidays()).dates;
      for (const [id, v] of Object.entries(dates)) {
        if (!HOLIDAY_IDS.includes(id)) return res.status(400).json({ error: 'Unknown holiday' });
        if (v === null) { delete saved[id]; continue; }
        const before = Number(v?.before), after = Number(v?.after);
        if (![before, after].every(n => Number.isInteger(n) && n >= 0 && n <= MAX_HOLIDAY_SPREAD)) {
          return res.status(400).json({ error: `Days before and after must be whole numbers from 0 to ${MAX_HOLIDAY_SPREAD}` });
        }
        saved[id] = [before, after];
      }
      updates.holiday_dates = Object.keys(saved).length ? JSON.stringify(saved) : null;
    }
    if (themes !== undefined) updates.holiday_themes = themes ? 1 : 0;
    if (colors !== undefined) updates.holiday_colors = colors ? 1 : 0;
    if (blend !== undefined) {
      if (!BLEND_LEVELS.includes(Number(blend))) return res.status(400).json({ error: 'Blend must be 25, 50, 75 or 100' });
      updates.holiday_blend = Number(blend);
    }
    if (enabled !== undefined) {
      if (!Array.isArray(enabled) || enabled.some(id => !HOLIDAY_IDS.includes(id))) return res.status(400).json({ error: 'Unknown holiday' });
      // Stored as a list; every holiday on is stored as null so new holidays are on by default
      updates.holiday_set = enabled.length === HOLIDAY_IDS.length ? null : (enabled.join(',') || 'none');
    }
    const cols = Object.keys(updates);
    if (!cols.length) return res.status(400).json({ error: 'Nothing to change' });
    await db.run(`UPDATE global_settings SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE id = 1`, Object.values(updates));
    await logAction(req.user.id, 'HOLIDAYS_CHANGED', JSON.stringify(req.body), getClientIp(req));
    const hol = await siteHolidays();
    res.json({ holiday_themes: hol.themesOn, holiday_colors: hol.colorsOn, holiday_blend: hol.blend, enabled: hol.set, current: hol.holiday, holidays: holidayCalendar(hol.set, holidayNow(), hol.dates) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save holidays' });
  }
});

// Security events endpoints
app.get('/api/security-events', async (req, res) => {
  try {
    const events = await db.all(
      'SELECT * FROM security_events ORDER BY fetched_at DESC LIMIT 50'
    );
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset history endpoints
const HISTORY_PAGE_SIZE = 10;
const localYearMonth = (raw) => {
  if (!raw) return { year: null, month: null };
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TRACKER_TZ, year: 'numeric', month: 'numeric' }).formatToParts(fromSqliteUtc(raw));
  return { year: +parts.find(p => p.type === 'year').value, month: +parts.find(p => p.type === 'month').value };
};
const prevStreak = (raw) => {
  try { const p = JSON.parse(raw || 'null'); return p && Number.isFinite(p.days_since) ? p.days_since : null; } catch { return null; }
};

app.get('/api/counter/:id/history', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter || !canViewTracker(req.user, counter)) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    const history = await db.all(
      `SELECT rh.*, u.username FROM reset_history rh
       LEFT JOIN users u ON rh.user_id = u.id
       WHERE rh.counter_id = ?
       ORDER BY rh.reset_at DESC, rh.id DESC`,
      [req.params.id]
    );
    // Month buckets use the tracker's time zone, so an 11 PM reset on the 31st stays in that month
    const all = history.map(({ prev_state, ...rest }) => ({ ...rest, ...localYearMonth(rest.reset_at), streak_days: prevStreak(prev_state) }));
    const periods = [];
    for (const e of all) {
      const last = periods[periods.length - 1];
      if (last && last.year === e.year && last.month === e.month) last.count++;
      else periods.push({ year: e.year, month: e.month, count: 1 });
    }
    const year = parseInt(req.query.year, 10) || null;
    const month = year ? (parseInt(req.query.month, 10) || null) : null;
    const filtered = all.filter(e => (!year || e.year === year) && (!month || e.month === month));
    const perPage = HISTORY_PAGE_SIZE;
    const pages = Math.max(1, Math.ceil(filtered.length / perPage));
    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), pages);
    const entries = filtered.slice((page - 1) * perPage, page * perPage);
    res.json({
      entries: req.user ? entries : entries.map(({ username, user_id, ...rest }) => rest),
      total: filtered.length,
      all_total: all.length,
      page, pages, per_page: perPage,
      year, month, periods,
      latest_id: all[0]?.id ?? null,
      can_undo: await canResetCounter(req.user, counter),
      can_clear_record: !!req.user && (counter.is_global ? req.user.isAdmin : canEditTracker(req.user, counter)),
      longest_streak: counter.longest_streak || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin export of incident history. ?counter=all|<id>&format=csv|json&year=YYYY&month=M
const csvCell = (v) => {
  let t = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; // keep spreadsheets from running it as a formula
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
// What there is to export: every tracker with its incident count and the months that have incidents
app.get('/api/admin/export/summary', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  try {
    const trackers = await db.all(
      `SELECT c.id, c.name, c.is_global, (SELECT COUNT(*) FROM reset_history h WHERE h.counter_id = c.id) AS incidents
       FROM counters c ORDER BY c.is_global DESC, c.name COLLATE NOCASE`);
    const rows = await db.all('SELECT counter_id, reset_at FROM reset_history');
    const periods = {};
    for (const r of rows) {
      const { year, month } = localYearMonth(r.reset_at);
      const key = `${year}-${month}`;
      for (const scope of ['all', String(r.counter_id)]) {
        const list = (periods[scope] ||= {});
        list[key] = list[key] || { year, month, count: 0 };
        list[key].count++;
      }
    }
    const sorted = Object.fromEntries(Object.entries(periods).map(([k, v]) =>
      [k, Object.values(v).sort((a, b) => b.year - a.year || b.month - a.month)]));
    res.json({
      timezone: TRACKER_TZ,
      total: rows.length,
      trackers: trackers.map(t => ({ id: t.is_global ? 'global' : t.id, counter_id: t.id, name: t.name, main: !!t.is_global, incidents: t.incidents })),
      periods: sorted
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load export summary' });
  }
});

app.get('/api/admin/export/incidents', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  try {
    const which = String(req.query.counter || 'all');
    const format = req.query.format === 'json' ? 'json' : 'csv';
    const year = parseInt(req.query.year, 10) || null;
    const month = year ? (parseInt(req.query.month, 10) || null) : null;
    if (month && (month < 1 || month > 12)) return res.status(400).json({ error: 'Month must be 1-12' });
    const params = [];
    let where = '';
    if (which !== 'all') {
      const counter = await resolveCounter(which);
      if (!counter) return res.status(404).json({ error: 'Tracker not found' });
      where = 'WHERE rh.counter_id = ?';
      params.push(counter.id);
    }
    const rows = await db.all(
      `SELECT rh.id, rh.counter_id, rh.reason, rh.reset_at, rh.prev_state, u.username, c.name AS tracker, c.is_global
       FROM reset_history rh
       LEFT JOIN users u ON rh.user_id = u.id
       LEFT JOIN counters c ON rh.counter_id = c.id
       ${where}
       ORDER BY rh.reset_at DESC, rh.id DESC`, params);
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TRACKER_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const localStamp = (d) => { const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };
    const incidents = rows.map(r => {
      const when = r.reset_at ? fromSqliteUtc(r.reset_at) : null;
      const ym = localYearMonth(r.reset_at);
      return {
        id: r.id,
        tracker: r.tracker || '(deleted tracker)',
        tracker_id: r.is_global ? 'global' : r.counter_id,
        reset_at: when ? when.toISOString() : null,
        local_time: when ? localStamp(when) : '',
        reason: r.reason || '',
        logged_by: r.username || '',
        streak_days: prevStreak(r.prev_state),
        ...ym
      };
    }).filter(i => (!year || i.year === year) && (!month || i.month === month))
      .map(({ year: _y, month: _m, ...rest }) => rest);

    const scope = which === 'all' ? 'all-trackers' : `tracker-${which}`;
    const period = year ? `-${year}${month ? '-' + String(month).padStart(2, '0') : ''}` : '';
    const name = `incidents-${scope}${period}.${format}`;
    await logAction(req.user.id, 'INCIDENTS_EXPORTED', `${incidents.length} incident(s), ${scope}${period}, ${format}`, getClientIp(req));
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('Cache-Control', 'no-store');
    if (format === 'json') {
      return res.json({ exported_at: new Date().toISOString(), timezone: TRACKER_TZ, count: incidents.length, incidents });
    }
    const cols = ['id', 'tracker', 'tracker_id', 'reset_at', 'local_time', 'reason', 'logged_by', 'streak_days'];
    const lines = [cols.join(','), ...incidents.map(i => cols.map(c => csvCell(i[c])).join(','))];
    res.type('text/csv').send('\uFEFF' + lines.join('\r\n') + '\r\n');
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

// Undo an accidental reset: removes the latest history entry and puts the count back,
// including the days that have ticked over since
app.delete('/api/counter/:id/history/:entryId', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter) return res.status(404).json({ error: 'Counter not found' });
    if (!await canResetCounter(req.user, counter)) {
      return res.status(403).json({ error: 'Reset permission required' });
    }
    const history = await db.all('SELECT * FROM reset_history WHERE counter_id = ? ORDER BY reset_at DESC, id DESC LIMIT 2', [counter.id]);
    const entry = history[0];
    if (!entry || String(entry.id) !== String(req.params.entryId)) {
      return res.status(400).json({ error: 'Only the most recent reset can be undone' });
    }

    let prev = null;
    try { prev = JSON.parse(entry.prev_state || 'null'); } catch { prev = null; }
    if (!prev) {
      // Older entries have no snapshot: rebuild it from the reset before this one
      const before = history[1]?.reset_at || null;
      const start = before || counter.created_at;
      prev = {
        days_since: start ? rolloverBoundariesBetween(fromSqliteUtc(start), fromSqliteUtc(entry.reset_at)) : 0,
        last_reset_time: before,
        longest_streak: counter.longest_streak || 0,
        longest_streak_ended: counter.longest_streak_ended
      };
    }

    // Days counted since the reset carry over on top of the restored count
    await db.run(
      `UPDATE counters SET days_since = ?, last_reset_time = ?, longest_streak = ?, longest_streak_ended = ? WHERE id = ?`,
      [prev.days_since + (counter.days_since || 0), prev.last_reset_time, prev.longest_streak, prev.longest_streak_ended, counter.id]
    );
    await db.run('DELETE FROM reset_history WHERE id = ?', [entry.id]);
    await logAction(req.user.id, 'RESET_UNDONE', `${counter.name}: "${entry.reason}"`, getClientIp(req));
    res.json({ success: true, days_since: prev.days_since + (counter.days_since || 0) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to undo reset' });
  }
});

// Clear a tracker's longest-streak record (main tracker: admins only)
app.post('/api/counter/:id/streak/clear', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!counter) return res.status(404).json({ error: 'Counter not found' });
    const allowed = req.user && (counter.is_global ? req.user.isAdmin : canEditTracker(req.user, counter));
    if (!allowed) return res.status(403).json({ error: 'Admin access required' });
    if (await offForChanges(req.user, counter, res)) return;
    await db.run('UPDATE counters SET longest_streak = 0, longest_streak_ended = NULL WHERE id = ?', [counter.id]);
    await logAction(req.user.id, 'STREAK_CLEARED', counter.name, getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear record' });
  }
});

// User management endpoints (admin only)
app.get('/api/users', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const users = await db.all(
      `SELECT u.id, u.username, u.is_admin, u.can_reset, u.can_edit_settings, u.created_at, u.scope_counter_id,
              c.name AS scope_tracker, cu.role AS scope_role,
              (SELECT COUNT(*) FROM counters o WHERE o.user_id = u.id AND o.is_global = 0) AS tracker_count
       FROM users u
       LEFT JOIN counters c ON c.id = u.scope_counter_id
       LEFT JOIN counter_users cu ON cu.user_id = u.id AND cu.counter_id = u.scope_counter_id
       ORDER BY u.created_at DESC`
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { username, password, is_admin, can_reset, can_edit_settings, scope_counter_id, role } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    if (passwordProblem(password)) {
      return res.status(400).json({ error: passwordProblem(password) });
    }
    if (await db.get('SELECT 1 FROM users WHERE username = ?', [username])) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // An account for one tracker only
    if (scope_counter_id) {
      const counter = await db.get('SELECT * FROM counters WHERE id = ? AND is_global = 0', [scope_counter_id]);
      if (!counter) return res.status(400).json({ error: 'Choose a tracker for this account' });
      const created = await createTrackerAccount(counter, String(username).trim(), password, role);
      if (created.error) return res.status(400).json({ error: created.error });
      await logAction(req.user.id, 'USER_CREATED', `Created ${created.username} (${created.role} of ${counter.name} only)`, getClientIp(req));
      return res.json({ success: true });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    await db.run(
      'INSERT INTO users (username, password_hash, is_admin, can_reset, can_edit_settings) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, is_admin ? 1 : 0, can_reset === false ? 0 : 1, can_edit_settings ? 1 : 0]
    );
    await logAction(req.user.id, 'USER_CREATED',
      `Created ${username} (${is_admin ? 'admin' : [can_reset !== false && 'reset', can_edit_settings && 'settings'].filter(Boolean).join('+') || 'view only'})`,
      getClientIp(req));

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const target = await db.get('SELECT id, username, scope_counter_id FROM users WHERE id = ?', [req.params.id]);
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.scope_counter_id && ['is_admin', 'can_reset', 'can_edit_settings'].some(f => req.body[f] !== undefined)) {
      return res.status(400).json({ error: "This account belongs to one tracker; change its role from that tracker's People" });
    }
    const { password } = req.body;
    if (password !== undefined) {
      if (passwordProblem(password)) return res.status(400).json({ error: passwordProblem(password) });
      if (target.id === req.user.id) {
        return res.status(400).json({ error: 'Use My Account to change your own password' });
      }
      await setPassword(target.id, password);
      await logAction(req.user.id, 'PASSWORD_RESET', `Set a new password for ${target.username}`, getClientIp(req));
    }
    for (const field of ['is_admin', 'can_reset', 'can_edit_settings']) {
      if (req.body[field] === undefined) continue;
      if (field === 'is_admin' && !req.body[field] && req.user.id === parseInt(req.params.id)) {
        return res.status(400).json({ error: 'Cannot remove your own admin rights' });
      }
      await db.run(`UPDATE users SET ${field} = ? WHERE id = ?`, [req.body[field] ? 1 : 0, req.params.id]);
    }
    await logAction(req.user.id, 'USER_UPDATED', `Updated user #${req.params.id}`, getClientIp(req));

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Prevent deleting yourself
    if (req.user.id === parseInt(req.params.id)) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await db.run('DELETE FROM api_tokens WHERE user_id = ?', [req.params.id]);
    await db.run('DELETE FROM counter_users WHERE user_id = ?', [req.params.id]);
    await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ---- People on one tracker ----
// The tracker's owner, its managers and admins add accounts that only work on this tracker.
// Member = view (even if private) and log/undo incidents. Manager = also edit the tracker and
// manage its people and API keys. Neither can create trackers or touch anything else.
const ROLES = ['member', 'manager'];
const canManagePeople = (user, counter) => !!counter && !counter.is_global && canEditTracker(user, counter);

async function createTrackerAccount(counter, username, password, role) {
  if (!/^[A-Za-z0-9._@-]{3,40}$/.test(username)) return { error: 'Usernames are 3-40 letters, numbers, dots, dashes, @ or _' };
  if (passwordProblem(password)) return { error: passwordProblem(password) };
  if (!ROLES.includes(role || 'member')) return { error: 'Role must be member or manager' };
  if (await db.get('SELECT 1 FROM users WHERE username = ?', [username])) return { error: 'That username is taken' };
  const { n } = await db.get('SELECT COUNT(*) AS n FROM counter_users WHERE counter_id = ?', [counter.id]);
  if (n >= MAX_PEOPLE_PER_TRACKER) return { error: `Limit of ${MAX_PEOPLE_PER_TRACKER} people per tracker` };
  const result = await db.run(
    'INSERT INTO users (username, password_hash, is_admin, can_reset, can_edit_settings, scope_counter_id) VALUES (?, ?, 0, 0, 0, ?)',
    [username, await bcryptjs.hash(password, 10), counter.id]
  );
  await db.run('INSERT INTO counter_users (counter_id, user_id, role, can_reset, can_manage_feeds, can_manage_users) VALUES (?, ?, ?, 1, 0, 0)',
    [counter.id, result.lastID, role || 'member']);
  return { id: result.lastID, username, role: role || 'member' };
}

async function trackerPerson(counter, userId) {
  return db.get(
    `SELECT u.id, u.username, u.scope_counter_id, cu.role FROM counter_users cu JOIN users u ON u.id = cu.user_id
     WHERE cu.counter_id = ? AND cu.user_id = ?`, [counter.id, userId]);
}

app.get('/api/counter/:id/people', async (req, res) => {
  const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
  if (!canManagePeople(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
  const owner = await db.get('SELECT id, username FROM users WHERE id = ?', [counter.user_id]);
  const people = await db.all(
    `SELECT u.id, u.username, cu.role, cu.assigned_at, (u.scope_counter_id = cu.counter_id) AS tracker_only
     FROM counter_users cu JOIN users u ON u.id = cu.user_id
     WHERE cu.counter_id = ? ORDER BY cu.role DESC, u.username COLLATE NOCASE`, [counter.id]);
  res.json({ owner, people: people.map(p => ({ ...p, tracker_only: !!p.tracker_only })), limit: MAX_PEOPLE_PER_TRACKER, you: req.user.id });
});

app.post('/api/counter/:id/people', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!canManagePeople(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
    if (await offForChanges(req.user, counter, res)) return;
    const created = await createTrackerAccount(counter, String(req.body?.username || '').trim(), String(req.body?.password || ''), req.body?.role);
    if (created.error) return res.status(400).json({ error: created.error });
    await logAction(req.user.id, 'PERSON_ADDED', `${created.username} as ${created.role} of ${counter.name}`, getClientIp(req));
    res.json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add person' });
  }
});

app.patch('/api/counter/:id/people/:userId', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!canManagePeople(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
    const person = await trackerPerson(counter, req.params.userId);
    if (!person) return res.status(404).json({ error: 'Not on this tracker' });
    if (person.id === req.user.id) return res.status(400).json({ error: 'Ask the owner or an admin to change your own access' });
    const { role, password } = req.body || {};
    if (role !== undefined) {
      if (!ROLES.includes(role)) return res.status(400).json({ error: 'Role must be member or manager' });
      await db.run('UPDATE counter_users SET role = ? WHERE counter_id = ? AND user_id = ?', [role, counter.id, person.id]);
      await logAction(req.user.id, 'PERSON_ROLE_CHANGED', `${person.username} is now ${role} of ${counter.name}`, getClientIp(req));
    }
    if (password !== undefined) {
      // Only for accounts that belong to this tracker; full accounts manage their own password
      if (person.scope_counter_id !== counter.id) return res.status(400).json({ error: "Only an admin can set this person's password" });
      if (passwordProblem(password)) return res.status(400).json({ error: passwordProblem(password) });
      await setPassword(person.id, password);
      await logAction(req.user.id, 'PASSWORD_RESET', `Set a new password for ${person.username} (${counter.name})`, getClientIp(req));
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update person' });
  }
});

app.delete('/api/counter/:id/people/:userId', async (req, res) => {
  try {
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [req.params.id]);
    if (!canManagePeople(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
    const person = await trackerPerson(counter, req.params.userId);
    if (!person) return res.status(404).json({ error: 'Not on this tracker' });
    if (person.id === req.user.id) return res.status(400).json({ error: "You can't remove yourself" });
    await db.run('DELETE FROM counter_users WHERE counter_id = ? AND user_id = ?', [counter.id, person.id]);
    if (person.scope_counter_id === counter.id) {
      // The account only existed for this tracker, so it goes too, with any keys it made
      await db.run('DELETE FROM api_tokens WHERE user_id = ?', [person.id]);
      await db.run('DELETE FROM users WHERE id = ?', [person.id]);
    }
    await logAction(req.user.id, 'PERSON_REMOVED', `${person.username} from ${counter.name}`, getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove person' });
  }
});

// Site-wide limits (admin)
app.get('/api/admin/limits', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  res.json({ max_trackers_per_user: await maxTrackersPerUser(), max_people_per_tracker: MAX_PEOPLE_PER_TRACKER });
});

app.put('/api/admin/limits', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  const n = Number(req.body?.max_trackers_per_user);
  if (!Number.isInteger(n) || n < 0 || n > 100) return res.status(400).json({ error: 'Trackers per person must be a whole number from 0 to 100' });
  await db.run('UPDATE global_settings SET max_trackers_per_user = ? WHERE id = 1', [n]);
  await logAction(req.user.id, 'LIMITS_CHANGED', `Trackers per person: ${n}`, getClientIp(req));
  res.json({ success: true, max_trackers_per_user: n });
});

// ---- All trackers (admin) ----
// Every tracker on the site with who owns it, so the main admin can turn trackers off or delete them
app.get('/api/admin/trackers', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  await ensureIncrements();
  const rows = await db.all(
    `SELECT c.id, c.name, c.slug, c.days_since, c.is_public, c.disabled, c.created_at, c.last_reset_time,
            u.username AS owner,
            (SELECT COUNT(*) FROM counter_users cu WHERE cu.counter_id = c.id) AS people,
            (SELECT COUNT(*) FROM api_tokens t WHERE t.counter_id = c.id) AS keys,
            (SELECT COUNT(*) FROM reset_history h WHERE h.counter_id = c.id) AS incidents
     FROM counters c LEFT JOIN users u ON u.id = c.user_id
     WHERE c.is_global = 0 ORDER BY c.name COLLATE NOCASE`
  );
  res.json({
    enabled: await trackersEnabled(),
    trackers: rows.map(r => ({ ...r, is_public: !!r.is_public, disabled: !!r.disabled }))
  });
});

// Turn every tracker except the main one on or off
app.put('/api/admin/trackers', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ error: 'enabled must be true or false' });
  await db.run('UPDATE global_settings SET trackers_enabled = ? WHERE id = 1', [req.body.enabled ? 1 : 0]);
  await logAction(req.user.id, req.body.enabled ? 'TRACKERS_ENABLED' : 'TRACKERS_DISABLED', 'All trackers', getClientIp(req));
  res.json({ success: true, enabled: req.body.enabled });
});

// Turn one tracker on or off
app.patch('/api/admin/trackers/:id', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  const counter = await db.get('SELECT * FROM counters WHERE id = ? AND is_global = 0', [req.params.id]);
  if (!counter) return res.status(404).json({ error: 'Tracker not found' });
  if (typeof req.body?.disabled !== 'boolean') return res.status(400).json({ error: 'disabled must be true or false' });
  await db.run('UPDATE counters SET disabled = ? WHERE id = ?', [req.body.disabled ? 1 : 0, counter.id]);
  await logAction(req.user.id, req.body.disabled ? 'TRACKER_DISABLED' : 'TRACKER_ENABLED', counter.name, getClientIp(req));
  res.json({ success: true, disabled: req.body.disabled });
});

// Admin utility endpoints
app.post('/api/admin/reset-global-counter', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const globalCounter = await db.get('SELECT * FROM counters WHERE is_global = 1');
    if (!globalCounter) {
      return res.status(404).json({ error: 'Global counter not found' });
    }

    await db.run(
      'UPDATE counters SET days_since = 0, last_reset_time = NULL WHERE id = ?',
      [globalCounter.id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/security-events', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    await db.run('DELETE FROM security_events');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Feed management endpoints
app.get('/api/counter/:id/feeds', async (req, res) => {
  try {
    let counterId = req.params.id;

    // If 'global', resolve to actual counter ID
    if (counterId === 'global') {
      const globalCounter = await db.get('SELECT id FROM counters WHERE is_global = 1');
      if (!globalCounter) {
        return res.json([]);
      }
      counterId = globalCounter.id;
    }

    const feeds = await db.all('SELECT * FROM counter_feeds WHERE counter_id = ? ORDER BY created_at DESC', [counterId]);
    res.json(feeds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/counter/:id/feeds', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(403).json({ error: 'Authentication required' });
    }

    const { feed_name, feed_type } = req.body;
    if (!feed_name) {
      return res.status(400).json({ error: 'Feed name required' });
    }

    let counterId = req.params.id;
    if (counterId === 'global') {
      counterId = (await db.get('SELECT id FROM counters WHERE is_global = 1'))?.id;
    }
    if (!await canManageFeeds(req.user, counterId)) {
      return res.status(403).json({ error: 'Not authorized to manage feeds for this counter' });
    }

    const result = await db.run(
      'INSERT INTO counter_feeds (counter_id, feed_name, feed_type, enabled) VALUES (?, ?, ?, 1)',
      [counterId, feed_name, feed_type || 'custom']
    );
    await logAction(req.user.id, 'FEED_ADDED', feed_name, getClientIp(req));

    res.json({ id: result.lastID, feed_name, feed_type: feed_type || 'custom', enabled: 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/counter/:id/feeds/:feedId', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(403).json({ error: 'Authentication required' });
    }

    // Get the feed to check counter
    const feed = await db.get('SELECT * FROM counter_feeds WHERE id = ?', [req.params.feedId]);
    if (!feed) {
      return res.status(404).json({ error: 'Feed not found' });
    }
    if (!await canManageFeeds(req.user, feed.counter_id)) {
      return res.status(403).json({ error: 'Not authorized to manage feeds for this counter' });
    }

    await db.run('DELETE FROM counter_feeds WHERE id = ?', [req.params.feedId]);
    await logAction(req.user.id, 'FEED_REMOVED', feed.feed_name, getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/counter/:id/feeds/:feedId', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(403).json({ error: 'Authentication required' });
    }

    const feed = await db.get('SELECT counter_id FROM counter_feeds WHERE id = ?', [req.params.feedId]);
    if (!feed) {
      return res.status(404).json({ error: 'Feed not found' });
    }
    if (!await canManageFeeds(req.user, feed.counter_id)) {
      return res.status(403).json({ error: 'Not authorized to manage feeds for this counter' });
    }

    const { enabled } = req.body;
    await db.run('UPDATE counter_feeds SET enabled = ? WHERE id = ?', [enabled ? 1 : 0, req.params.feedId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Reset API tokens ----
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function resolveCounter(idParam) {
  if (idParam === 'global') return db.get('SELECT * FROM counters WHERE is_global = 1');
  return db.get('SELECT * FROM counters WHERE id = ?', [idParam]);
}

async function canResetCounter(user, counter) {
  if (!user || !counter) return false;
  if (counter.is_global) return user.canReset;
  if (await trackerOff(counter)) return false; // turn it back on first, even as an admin
  return !!trackerRole(user, counter); // admin, owner, manager or member
}

// API keys: admins for any tracker; a tracker's owner and managers for that tracker only.
// The main tracker's keys are admin-only. A key stops working if whoever made it loses that right.
const canManageTokens = (user, counter) => !!user && !!counter && (counter.is_global ? user.isAdmin : canEditTracker(user, counter));

// Every tracker with its token count, for the admin API Tokens section
app.get('/api/admin/token-trackers', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  const rows = await db.all(
    `SELECT c.id, c.name, c.slug, c.is_global, u.username AS owner,
            (SELECT COUNT(*) FROM api_tokens t WHERE t.counter_id = c.id) AS token_count
     FROM counters c LEFT JOIN users u ON u.id = c.user_id
     ORDER BY c.is_global DESC, c.name COLLATE NOCASE`
  );
  res.json(rows);
});

app.get('/api/counter/:id/tokens', async (req, res) => {
  const counter = await resolveCounter(req.params.id);
  if (!canManageTokens(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
  const tokens = await db.all(
    `SELECT t.id, t.name, t.token_prefix, t.created_at, t.last_used_at, u.username AS created_by
     FROM api_tokens t LEFT JOIN users u ON u.id = t.user_id
     WHERE t.counter_id = ? ORDER BY t.created_at DESC`,
    [counter.id]
  );
  res.json(tokens);
});

app.post('/api/counter/:id/tokens', async (req, res) => {
  const counter = await resolveCounter(req.params.id);
  if (!canManageTokens(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
  if (await offForChanges(req.user, counter, res)) return;
  const name = String(req.body.name || '').trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: 'Token name required' });
  const { count } = await db.get('SELECT COUNT(*) AS count FROM api_tokens WHERE counter_id = ?', [counter.id]);
  if (count >= 10) return res.status(400).json({ error: 'Limit of 10 tokens per tracker' });

  const token = 'dsli_' + crypto.randomBytes(24).toString('base64url');
  const result = await db.run(
    'INSERT INTO api_tokens (counter_id, user_id, name, token_hash, token_prefix) VALUES (?, ?, ?, ?, ?)',
    [counter.id, req.user.id, name, hashToken(token), token.slice(0, 10)]
  );
  await logAction(req.user.id, 'API_TOKEN_CREATED', `${name} for ${counter.name}`, getClientIp(req));
  // The plaintext token is only ever returned here
  res.json({ id: result.lastID, name, token, token_prefix: token.slice(0, 10) });
});

app.delete('/api/counter/:id/tokens/:tokenId', async (req, res) => {
  const counter = await resolveCounter(req.params.id);
  if (!canManageTokens(req.user, counter)) return res.status(403).json({ error: 'Not authorized' });
  const tok = await db.get('SELECT name FROM api_tokens WHERE id = ? AND counter_id = ?', [req.params.tokenId, counter.id]);
  if (!tok) return res.status(404).json({ error: 'Token not found' });
  await db.run('DELETE FROM api_tokens WHERE id = ?', [req.params.tokenId]);
  await logAction(req.user.id, 'API_TOKEN_REVOKED', `${tok.name} for ${counter.name}`, getClientIp(req));
  res.json({ success: true });
});

// ---- Machine-to-machine API (API keys) ----

// Look up an API key and the tracker it resets; whoever made it must still be allowed to manage its keys
async function resolveApiKey(key) {
  if (!key) return { status: 401, error: 'Missing API key' };
  const tok = await db.get('SELECT * FROM api_tokens WHERE token_hash = ?', [hashToken(String(key))]);
  if (!tok) return { status: 401, error: 'Invalid API key' };
  const counter = await db.get('SELECT * FROM counters WHERE id = ?', [tok.counter_id]);
  if (!counter) return { status: 404, error: 'Tracker no longer exists' };
  const off = await trackerOff(counter);
  if (off) return { status: 403, error: off };
  const owner = await db.get('SELECT * FROM users WHERE id = ?', [tok.user_id]);
  if (!owner || !canManageTokens(await loadSessionUser(owner), counter)) {
    return { status: 401, error: 'API key is no longer valid' };
  }
  return { tok, counter };
}

// A retry of the same report shouldn't log a second incident. Slack shows an error when a reply
// takes over 3 seconds (e.g. while the machine wakes), even though the reset still went through,
// so people retry. If the latest reset on this tracker has the same reason (same text from the
// same person) within the last 10 minutes, it's treated as already logged.
const NO_REASON = 'No reason provided'; // same wording the web reset button uses
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const sameReason = (a, b) => String(a || '').trim().replace(/\s+/g, ' ').toLowerCase() ===
  String(b || '').trim().replace(/\s+/g, ' ').toLowerCase();
async function duplicateReset(counterId, reason) {
  const last = await db.get(
    'SELECT id, reason, reset_at FROM reset_history WHERE counter_id = ? ORDER BY reset_at DESC, id DESC LIMIT 1',
    [counterId]
  );
  if (!last || !sameReason(last.reason, reason)) return null;
  const ageMs = Date.now() - fromSqliteUtc(last.reset_at).getTime();
  if (ageMs > DUPLICATE_WINDOW_MS) return null;
  return { id: last.id, reset_at: fromSqliteUtc(last.reset_at).toISOString(), minutes_ago: Math.max(0, Math.round(ageMs / 60000)) };
}
const agoText = (m) => m < 1 ? 'less than a minute ago' : `${plural(m, 'minute')} ago`;

// One reset per minute per key
const apiResetTimes = new Map();
const resetTooSoon = (tokId) => Date.now() - (apiResetTimes.get(tokId) || 0) < 60 * 1000;

async function apiReset(tok, counter, reason, ip, via = 'API', ticketRef = null) {
  apiResetTimes.set(tok.id, Date.now());
  await performReset(counter, tok.user_id, reason, ticketRef);
  await db.run('UPDATE api_tokens SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?', [tok.id]);
  const type = { Slack: 'SLACK_RESET', MCP: 'MCP_RESET', Ticket: 'TICKET_RESET' }[via] || 'API_RESET';
  await logAction(tok.user_id, type, `${counter.name} via ${via} key "${tok.name}": ${reason}`, ip);
}

// Most recent incidents on a tracker, newest first. streak_days = how long the run lasted before it.
async function recentIncidents(counterId, limit = 10) {
  const n = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
  const rows = await db.all(
    'SELECT id, reason, reset_at, prev_state FROM reset_history WHERE counter_id = ? ORDER BY reset_at DESC, id DESC LIMIT ?',
    [counterId, n]
  );
  return rows.map((r) => {
    let prev = null;
    try { prev = JSON.parse(r.prev_state || 'null'); } catch { prev = null; }
    return {
      id: r.id,
      reason: r.reason || '',
      reset_at: r.reset_at ? fromSqliteUtc(r.reset_at).toISOString() : null,
      streak_days: prev && Number.isFinite(prev.days_since) ? prev.days_since : null
    };
  });
}

const easternTime = (iso) => iso
  ? new Date(iso).toLocaleString('en-US', { timeZone: TRACKER_TZ, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  : 'never';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Status reads the saved threat level; if it's stale (e.g. timers paused during standby), refresh in the background
const trackerStatus = (counter) => {
  const age = threatCache.checkedAt ? Date.now() - Date.parse(threatCache.checkedAt) : Infinity;
  if (age > 15 * 60 * 1000) refreshThreatLevel().catch(() => {});
  return trackerStatusFields(counter);
};
const trackerStatusFields = (counter) => ({
  tracker: counter.is_global ? 'Main tracker' : counter.name,
  days_since: counter.days_since,
  longest_streak: Math.max(counter.longest_streak || 0, counter.days_since),
  last_reset_time: counter.last_reset_time ? fromSqliteUtc(counter.last_reset_time).toISOString() : null,
  threat_level: threatCache.level,
  ...countdownFields(counter)
});
// One line about a countdown, for Slack and MCP ("12 days until the audit (Dec 25, 2026)")
const countdownText = (st, label) => {
  const what = st.target_label || label || 'the target date';
  const date = new Date(`${st.target_date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const hrs = st.count_unit === 'hours';
  if (st.target_status === 'ahead') return `${hrs ? plural(st.hours_until, 'hour') : plural(st.days_until, 'day')} until ${what} (${date})`;
  if (st.target_status === 'today') return `${what} is today (${date})`;
  return `${what} was ${hrs ? plural(st.hours_past, 'hour') : plural(st.days_past, 'day')} ago (${date})`;
};

// POST /api/v1/reset   header X-API-Key: dsli_...   body {"reason": "..."}
app.post('/api/v1/reset', async (req, res) => {
  try {
    const key = req.headers['x-api-key'];
    if (!key) return res.status(401).json({ error: 'Missing X-API-Key header' });
    const found = await resolveApiKey(key);
    if (found.error) return res.status(found.status).json({ error: found.error });
    const { tok, counter } = found;
    const reason = String(req.body?.reason || '').slice(0, 200) || `Reset via API (${tok.name})`;
    const dup = await duplicateReset(counter.id, reason);
    if (dup) return res.json({ success: true, duplicate: true, tracker: counter.name, reason, logged_at: dup.reset_at, message: `Already logged ${agoText(dup.minutes_ago)}; not reset again` });
    if (resetTooSoon(tok.id)) return res.status(429).json({ error: 'One reset per minute per key' });

    await apiReset(tok, counter, reason, getClientIp(req));
    res.json({ success: true, tracker: counter.name, days_since: 0, reason });
  } catch (err) {
    res.status(500).json({ error: 'Reset failed' });
  }
});

// GET /api/v1/status   header X-API-Key: dsli_...   (read-only; does not count as a use of the key)
app.get('/api/v1/status', async (req, res) => {
  try {
    await ensureIncrements();
    const found = await resolveApiKey(req.headers['x-api-key']);
    if (found.error) return res.status(found.status).json({ error: found.error });
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [found.counter.id]);
    res.json(trackerStatus(counter));
  } catch (err) {
    res.status(500).json({ error: 'Status failed' });
  }
});

// GET /api/v1/history?limit=10   header X-API-Key: dsli_...   (read-only)
app.get('/api/v1/history', async (req, res) => {
  try {
    const found = await resolveApiKey(req.headers['x-api-key']);
    if (found.error) return res.status(found.status).json({ error: found.error });
    res.json({ tracker: trackerStatus(found.counter).tracker, incidents: await recentIncidents(found.counter.id, req.query.limit) });
  } catch (err) {
    res.status(500).json({ error: 'History failed' });
  }
});

// ---- Ticketing systems (TeamDynamix, ServiceNow, Jira Service Management, Freshservice, Zendesk...) ----
// POST /api/v1/ticket   header X-API-Key: dsli_... (or Authorization: Bearer dsli_..., or Basic with the key
// as the password)   body: the ticket as JSON. A ticket resets the key's tracker once: the same ticket
// sent again (an update, a retry) is recognized by its id and not logged twice.
// Optional filters, for every tracker: TICKET_RESET_PRIORITIES and TICKET_RESET_TYPES (comma-separated,
// case-insensitive). When set, only tickets whose priority / type is on the list reset; the rest are ignored.
const csvEnv = (name) => String(process.env[name] || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

function ticketApiKey(req) {
  if (req.headers['x-api-key']) return String(req.headers['x-api-key']);
  const auth = String(req.headers.authorization || '');
  const bearer = /^Bearer\s+(\S+)$/i.exec(auth);
  if (bearer) return bearer[1];
  const basic = /^Basic\s+(\S+)$/i.exec(auth);
  if (basic) {
    const decoded = Buffer.from(basic[1], 'base64').toString('utf8');
    const pass = decoded.slice(decoded.indexOf(':') + 1);
    return pass.startsWith('dsli_') ? pass : decoded.split(':')[0];
  }
  return null;
}

// Pull the usual fields out of whatever shape the ticketing system sends. Field names are matched
// without regard to case, spaces or underscores, and looked for at the top level and in a nested
// ticket / issue / issue.fields / data / record object. {name: ...} values (e.g. Jira's priority) use the name.
const TICKET_FIELDS = {
  id: ['id', 'ticketid', 'ticket_id', 'ticketnumber', 'number', 'key', 'ticket'],
  title: ['title', 'subject', 'summary', 'shortdescription', 'name'],
  priority: ['priority', 'priorityname', 'severity', 'urgency', 'impact'],
  type: ['type', 'typename', 'tickettype', 'category', 'issuetype', 'classification'],
  status: ['status', 'statusname', 'state'],
  url: ['url', 'link', 'ticketurl', 'uri', 'weburl', 'htmlurl'],
  source: ['source', 'system', 'app', 'application']
};
function ticketFields(body) {
  const norm = (k) => String(k).toLowerCase().replace(/[\s_-]/g, '');
  const scopes = [body, body?.ticket, body?.issue, body?.issue?.fields, body?.data, body?.record]
    .filter(o => o && typeof o === 'object' && !Array.isArray(o));
  const text = (v) => {
    if (v && typeof v === 'object') v = v.name ?? v.value ?? v.display_value ?? v.id;
    return v == null || typeof v === 'object' ? '' : String(v).trim();
  };
  const out = {};
  for (const [field, names] of Object.entries(TICKET_FIELDS)) {
    out[field] = '';
    for (const scope of scopes) {
      const hit = Object.keys(scope).find(k => names.includes(norm(k)) && text(scope[k]));
      if (hit) { out[field] = text(scope[hit]); break; }
    }
  }
  if (out.url && !/^https?:\/\//i.test(out.url)) out.url = '';
  return {
    id: out.id.slice(0, 80), title: out.title.replace(/\s+/g, ' ').slice(0, 140),
    priority: out.priority.slice(0, 40), type: out.type.slice(0, 60), status: out.status.slice(0, 40),
    url: out.url.slice(0, 300), source: (out.source || 'Ticket').replace(/\s+/g, ' ').slice(0, 40)
  };
}

const ticketBody = express.urlencoded({ extended: false, limit: '100kb' });
app.post('/api/v1/ticket', ticketBody, async (req, res) => {
  try {
    const key = ticketApiKey(req);
    if (!key) return res.status(401).json({ error: 'Missing API key (X-API-Key header, Bearer token or Basic password)' });
    const found = await resolveApiKey(key);
    if (found.error) return res.status(found.status).json({ error: found.error });
    const { tok, counter } = found;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const t = ticketFields(body);
    const dryRun = ['1', 'true', 'yes'].includes(String(body.dry_run ?? req.query.dry_run ?? '').toLowerCase());
    const tracker = counter.is_global ? 'Main tracker' : counter.name;
    const ticket = { source: t.source, id: t.id || null, title: t.title || null, priority: t.priority || null, type: t.type || null, status: t.status || null, url: t.url || null };
    const ignore = (why) => res.json({ success: true, reset: false, ignored: true, why, tracker, ticket, ...(dryRun ? { dry_run: true } : {}) });

    if (!t.id && !t.title) return res.status(400).json({ error: 'The ticket needs an id or a title' });
    if (counter.count_mode === 'until') return ignore('This tracker is counting down to a date, so tickets do not reset it');
    const priorities = csvEnv('TICKET_RESET_PRIORITIES'), types = csvEnv('TICKET_RESET_TYPES');
    if (priorities.length && !priorities.includes(t.priority.toLowerCase())) return ignore(`Priority "${t.priority || 'none'}" is not on TICKET_RESET_PRIORITIES`);
    if (types.length && !types.includes(t.type.toLowerCase())) return ignore(`Type "${t.type || 'none'}" is not on TICKET_RESET_TYPES`);

    const label = `${t.source} ticket${t.id ? ` ${t.id.startsWith('#') ? '' : '#'}${t.id}` : ''}`;
    const reason = `${label}${t.title ? `: ${t.title}` : ''}${t.priority ? ` (${t.priority})` : ''}`.slice(0, 200);
    const ref = t.id ? `${t.source.toLowerCase()}:${t.id.toLowerCase()}` : null;

    const already = ref
      ? await db.get('SELECT reset_at FROM reset_history WHERE counter_id = ? AND ticket_ref = ? ORDER BY id DESC LIMIT 1', [counter.id, ref])
      : null;
    const dup = already ? { reset_at: fromSqliteUtc(already.reset_at).toISOString() } : await duplicateReset(counter.id, reason);
    if (dup) return res.json({ success: true, reset: false, duplicate: true, tracker, ticket, reason, logged_at: dup.reset_at, message: 'This ticket was already logged; not reset again' });
    if (dryRun) return res.json({ success: true, reset: false, dry_run: true, would_reset: true, tracker, ticket, reason });
    if (resetTooSoon(tok.id)) return res.set('Retry-After', '60').status(429).json({ error: 'One reset per minute per key; send it again in a minute (it will not be logged twice)' });

    await apiReset(tok, counter, reason, getClientIp(req), 'Ticket', ref);
    res.json({ success: true, reset: true, tracker, days_since: 0, ticket, reason });
  } catch (err) {
    res.status(500).json({ error: 'Ticket failed' });
  }
});
app.all('/api/v1/ticket', (req, res) => res.set('Allow', 'POST').status(405).json({ error: 'Use POST' }));

// ---- Slack slash command ----
// Slack can't send custom headers, so the tracker's API key goes in the URL (?key=dsli_...).
// Every request must also carry a valid Slack signature made with the app's signing secret
// (SLACK_SIGNING_SECRET), so a leaked URL alone can't reset anything.
// Optional SLACK_ALLOWED_USERS: comma-separated Slack user IDs allowed to reset.
const slackBody = express.urlencoded({ extended: false, limit: '50kb', verify: (req, _res, buf) => { req.rawBody = buf.toString('utf8'); } });

function slackSignatureOk(req) {
  const secret = process.env.SLACK_SIGNING_SECRET;
  const ts = req.headers['x-slack-request-timestamp'];
  const sig = String(req.headers['x-slack-signature'] || '');
  if (!secret || !ts || !sig.startsWith('v0=')) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false; // replay protection
  const expected = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${ts}:${req.rawBody || ''}`).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const slackReply = (res, text, inChannel = false) =>
  res.json({ response_type: inChannel ? 'in_channel' : 'ephemeral', text });

const SLACK_HELP = (cmd) => [
  `*${cmd}* — show days since the last incident`,
  `*${cmd} history [number]* — list recent incidents (default 5, up to 20)`,
  `*${cmd} reset [what happened]* — log an incident and reset the counter to 0 (the reason is optional)`,
  `*${cmd} help* — this message`
].join('\n');

app.post('/api/v1/slack', slackBody, async (req, res) => {
  try {
    if (req.body?.ssl_check) return res.sendStatus(200);
    if (!process.env.SLACK_SIGNING_SECRET) {
      return slackReply(res, ':warning: Slack is not set up on the tracker yet (SLACK_SIGNING_SECRET is missing).');
    }
    if (!slackSignatureOk(req)) return res.status(401).json({ error: 'Invalid Slack signature' });

    const found = await resolveApiKey(req.query.key);
    if (found.error) return slackReply(res, `:no_entry: ${found.error}. Ask an admin for a new key and update the command URL.`);
    const { tok } = found;

    const cmd = String(req.body.command || '/incident');
    const text = String(req.body.text || '').trim();
    const [word, ...rest] = text.split(/\s+/);
    const action = (word || 'status').toLowerCase();
    const slackUser = req.body.user_id ? `<@${req.body.user_id}>` : `@${req.body.user_name || 'someone'}`;

    if (action === 'help') return slackReply(res, SLACK_HELP(cmd));

    if (action === 'status') {
      await ensureIncrements();
      const st = trackerStatus(await db.get('SELECT * FROM counters WHERE id = ?', [tok.counter_id]));
      const when = st.last_reset_time
        ? new Date(st.last_reset_time).toLocaleString('en-US', { timeZone: TRACKER_TZ, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
        : 'never';
      if (st.count_mode === 'until') return slackReply(res, `:calendar: *${st.tracker}: ${countdownText(st)}*`);
      const icon = st.days_since === 0 ? ':rotating_light:' : ':white_check_mark:';
      return slackReply(res, `${icon} *${st.tracker}: ${st.count_unit === 'hours' ? plural(st.hours_since, 'hour') : plural(st.days_since, 'day')}* since the last incident\n` +
        `Longest streak: ${st.longest_streak} day${st.longest_streak === 1 ? '' : 's'} · Last incident: ${when} · SANS ISC: ${st.threat_level.toUpperCase()}`);
    }

    if (['history', 'recent', 'list', 'incidents'].includes(action)) {
      const n = Math.min(Math.max(parseInt(rest[0], 10) || 5, 1), 20);
      const list = await recentIncidents(tok.counter_id, n);
      const name = trackerStatus(found.counter).tracker;
      if (!list.length) return slackReply(res, `:white_check_mark: No incidents logged on ${name} yet.`);
      const lines = list.map((i) =>
        `• *${easternTime(i.reset_at)}* — ${i.reason || '_no reason given_'}` +
        (i.streak_days != null ? ` _(ended a streak of ${plural(i.streak_days, 'day')})_` : ''));
      return slackReply(res, `:clipboard: *Recent incidents on ${name}* (latest ${list.length})\n${lines.join('\n')}`);
    }

    if (action === 'reset') {
      const allowed = String(process.env.SLACK_ALLOWED_USERS || '').split(',').map(x => x.trim()).filter(Boolean);
      if (allowed.length && !allowed.includes(req.body.user_id)) {
        return slackReply(res, ':no_entry: You are not on the list of people allowed to reset the tracker from Slack.');
      }
      const what = rest.join(' ').trim().slice(0, 180);
      const reason = `${what || NO_REASON} (via Slack by @${req.body.user_name || req.body.user_id || 'unknown'})`;
      const dup = await duplicateReset(tok.counter_id, reason);
      if (dup) {
        return slackReply(res, `:white_check_mark: Already logged ${agoText(dup.minutes_ago)}${what ? `: _${what}_` : ''}. ` +
          'The counter was not reset again. (If Slack showed an error the first time, the reset still went through.)');
      }
      if (resetTooSoon(tok.id)) return slackReply(res, ':hourglass: The tracker was just reset. Try again in a minute.');

      const counter = await db.get('SELECT * FROM counters WHERE id = ?', [tok.counter_id]);
      const was = counter.days_since;
      await apiReset(tok, counter, reason, getClientIp(req), 'Slack');
      const name = counter.is_global ? 'the main tracker' : `*${counter.name}*`;
      return slackReply(res, `:rotating_light: ${slackUser} logged an incident on ${name}${what ? `: _${what}_` : ' (no reason given)'}\n` +
        `Counter reset to 0 (was ${was} day${was === 1 ? '' : 's'}). Logged by mistake? Undo it from History on the tracker.`, true);
    }

    return slackReply(res, `I didn't understand "${word}".\n${SLACK_HELP(cmd)}`);
  } catch (err) {
    console.error('[SLACK]', err);
    return slackReply(res, ':x: Something went wrong on the tracker. Try again shortly.');
  }
});

// ---- MCP server (Streamable HTTP, stateless JSON responses) ----
// Meant to sit behind an MCP gateway. Auth: the tracker's API key as `X-API-Key: dsli_...` or
// `Authorization: Bearer dsli_...` (keep the key in the gateway, not on users' machines).
// Everyone who reaches it through the gateway can check status and history. Resetting needs the
// caller's identity, which the gateway forwards in MCP_USER_HEADER (default x-user-email), to be
// listed in MCP_ALLOWED_USERS (comma-separated, case-insensitive). With no list set, reset is off.
const MCP_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const MCP_TOOLS = [
  {
    name: 'get_status',
    title: 'Get tracker status',
    description: 'Days since the last incident, the longest streak, when the last incident happened, and the SANS ISC threat level.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'list_recent_incidents',
    title: 'List recent incidents',
    description: 'Recent incidents on the tracker, newest first, with what happened, when (UTC ISO time), and how many days the streak before it lasted.',
    inputSchema: {
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'How many incidents to return' } },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'reset_counter',
    title: 'Log an incident and reset the counter',
    description: 'Logs a new incident and resets the days counter to 0. Only people on the tracker\'s reset list can do this. ' +
      'The reason is optional: include it if the user said what happened, otherwise reset without one. ' +
      'Confirm with the user before calling. A reset logged by mistake can be undone from History on the tracker.',
    inputSchema: {
      type: 'object',
      properties: { reason: { type: 'string', maxLength: 180, description: 'Optional. What happened, e.g. "Phishing compromise on finance laptop"' } },
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }
  }
];

const mcpUser = (req) => String(req.headers[(process.env.MCP_USER_HEADER || 'x-user-email').toLowerCase()] || '').trim();
const mcpResetters = () => String(process.env.MCP_ALLOWED_USERS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

const mcpText = (text, data, isError = false) => ({
  content: [{ type: 'text', text }],
  ...(data !== undefined ? { structuredContent: data } : {}),
  ...(isError ? { isError: true } : {})
});

async function mcpCallTool(name, args, ctx) {
  const { tok, req } = ctx;
  if (name === 'get_status') {
    await ensureIncrements();
    const st = trackerStatus(await db.get('SELECT * FROM counters WHERE id = ?', [tok.counter_id]));
    if (st.count_mode === 'until') return mcpText(`${st.tracker} is counting down: ${countdownText(st)}.`, st);
    return mcpText(`${st.tracker}: ${st.count_unit === 'hours' ? plural(st.hours_since, 'hour') : plural(st.days_since, 'day')} since the last incident. Longest streak: ${plural(st.longest_streak, 'day')}. ` +
      `Last incident: ${easternTime(st.last_reset_time)}. SANS ISC threat level: ${st.threat_level}.`, st);
  }
  if (name === 'list_recent_incidents') {
    const incidents = await recentIncidents(tok.counter_id, args.limit ?? 10);
    const tracker = trackerStatus(ctx.counter).tracker;
    const text = incidents.length
      ? incidents.map((i) => `- ${easternTime(i.reset_at)}: ${i.reason || '(no reason given)'}` +
          (i.streak_days != null ? ` (ended a streak of ${plural(i.streak_days, 'day')})` : '')).join('\n')
      : 'No incidents logged yet.';
    return mcpText(`Recent incidents on ${tracker}:\n${text}`, { tracker, incidents });
  }
  if (name === 'reset_counter') {
    const user = mcpUser(req);
    const allowed = mcpResetters();
    if (!allowed.length) return mcpText('Resetting through MCP is turned off on this tracker (no MCP_ALLOWED_USERS list is set).', undefined, true);
    if (!user) return mcpText('Resetting needs your identity, but the gateway did not send one. Ask an admin to check the MCP gateway setup.', undefined, true);
    if (!allowed.includes(user.toLowerCase())) return mcpText(`${user} is not on the list of people allowed to reset this tracker.`, undefined, true);
    const what = String(args.reason || '').trim().slice(0, 180);
    const reason = `${what || NO_REASON} (via MCP by ${user})`;
    const dup = await duplicateReset(tok.counter_id, reason);
    if (dup) {
      return mcpText(`This incident was already logged ${agoText(dup.minutes_ago)}, so the counter was not reset again.`,
        { success: true, duplicate: true, tracker: trackerStatus(ctx.counter).tracker, reason: what || null, logged_at: dup.reset_at });
    }
    if (resetTooSoon(tok.id)) return mcpText('The tracker was just reset. Try again in a minute.', undefined, true);
    const counter = await db.get('SELECT * FROM counters WHERE id = ?', [tok.counter_id]);
    const was = counter.days_since;
    await apiReset(tok, counter, reason, getClientIp(req), 'MCP');
    const tracker = trackerStatus(counter).tracker;
    return mcpText(`${what ? `Logged "${what}"` : 'Logged an incident (no reason given)'} on ${tracker}. The counter is now 0 (it was ${plural(was, 'day')}). ` +
      'If this was a mistake, it can be undone from History on the tracker.', { success: true, tracker, days_since: 0, previous_days: was, reason: what || null });
  }
  return null;
}

async function mcpHandle(msg, ctx) {
  const reply = (result) => ({ jsonrpc: '2.0', id: msg.id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(-32600, 'Invalid request');
  if (msg.id === undefined) return null; // notification (e.g. notifications/initialized): nothing to send back

  switch (msg.method) {
    case 'initialize': {
      const asked = msg.params?.protocolVersion;
      return reply({
        protocolVersion: MCP_PROTOCOL_VERSIONS.includes(asked) ? asked : MCP_PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'days-since-last-incident', title: 'Days Since Last Incident', version: '1.0.0' },
        instructions: 'Tracks days since the last cybersecurity incident. Use get_status and list_recent_incidents freely. ' +
          'Only call reset_counter when the user clearly asks to log a new incident, and confirm the description first.'
      });
    }
    case 'ping': return reply({});
    case 'tools/list': return reply({ tools: MCP_TOOLS });
    case 'tools/call': {
      const name = msg.params?.name;
      const args = msg.params?.arguments || {};
      if (!MCP_TOOLS.some(t => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      try {
        return reply(await mcpCallTool(name, args, ctx));
      } catch (err) {
        console.error('[MCP]', err);
        return reply(mcpText('The tracker hit an error. Try again shortly.', undefined, true));
      }
    }
    default: return fail(-32601, `Method not found: ${msg.method}`);
  }
}

app.post('/api/v1/mcp', async (req, res) => {
  try {
    const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const found = await resolveApiKey(req.headers['x-api-key'] || bearer || null);
    if (found.error) return res.status(found.status).json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: found.error } });

    const ctx = { tok: found.tok, counter: found.counter, req };
    const body = req.body;
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map(m => mcpHandle(m, ctx)))).filter(Boolean);
      return out.length ? res.json(out) : res.status(202).end();
    }
    const out = await mcpHandle(body, ctx);
    return out ? res.json(out) : res.status(202).end();
  } catch (err) {
    console.error('[MCP]', err);
    res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: 'Internal error' } });
  }
});
// Stateless server: no server-initiated SSE stream and no sessions to delete
app.all('/api/v1/mcp', (req, res) => res.set('Allow', 'POST').status(405).json({ error: 'Use POST' }));

// What's set up for the machine endpoints, for the Endpoints section of the menu (admin only).
// Reports only whether things are configured, never the secrets themselves.
app.get('/api/admin/integrations', async (req, res) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  const slackUsers = String(process.env.SLACK_ALLOWED_USERS || '').split(',').map(x => x.trim()).filter(Boolean);
  const keys = (await db.get('SELECT COUNT(*) AS n FROM api_tokens')).n;
  res.json({
    api_keys: keys,
    slack: { signing_secret_set: !!process.env.SLACK_SIGNING_SECRET, allowed_users: slackUsers.length },
    mcp: {
      reset_allowed_users: mcpResetters().length,
      user_header: process.env.MCP_USER_HEADER || 'X-User-Email',
      protocol_versions: MCP_PROTOCOL_VERSIONS
    },
    tickets: { reset_priorities: csvEnv('TICKET_RESET_PRIORITIES'), reset_types: csvEnv('TICKET_RESET_TYPES') },
    reset_rate_limit_seconds: 60,
    duplicate_window_minutes: DUPLICATE_WINDOW_MS / 60000
  });
});

// ---- Database: settings info, backups, restore, location (admin only) ----

const requireAdmin = (req, res) => {
  if (!req.user?.isAdmin) { res.status(403).json({ error: 'Admin access required' }); return false; }
  return true;
};

// Restoring or moving the database needs the admin's password again
async function passwordConfirmed(req) {
  const given = req.body?.password ?? req.headers['x-confirm-password'];
  if (!given) return false;
  const row = await db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  return !!row && bcryptjs.compare(String(given), row.password_hash);
}

async function createBackup(kind) {
  const dir = backupDir(dbPath);
  mkdirSync(dir, { recursive: true });
  const name = newBackupName(kind);
  await db.run('VACUUM INTO ?', [pathJoin(dir, name)]); // consistent snapshot, safe while running
  return listBackups(dir).find(b => b.name === name);
}

// Is this file a tracker database we can switch to? Checked read-only before anything changes.
async function checkTrackerDb(file) {
  if (!isSqliteFile(file)) return { error: "That file isn't a SQLite database" };
  let other;
  try {
    other = await open({ filename: file, driver: sqlite3.Database, mode: sqlite3.OPEN_READONLY });
    const ok = await other.get('PRAGMA quick_check');
    if (Object.values(ok || {})[0] !== 'ok') return { error: 'The database file is damaged (integrity check failed)' };
    const tables = (await other.all("SELECT name FROM sqlite_master WHERE type = 'table'")).map(t => t.name);
    const missing = ['users', 'counters', 'global_settings'].filter(t => !tables.includes(t));
    if (missing.length) return { error: `Not a tracker database (missing ${missing.join(', ')})` };
    const admins = (await other.get('SELECT COUNT(*) AS n FROM users WHERE is_admin = 1')).n;
    if (!admins) return { error: 'That database has no admin account, so nobody could sign in to manage it' };
    const counters = (await other.get('SELECT COUNT(*) AS n FROM counters')).n;
    return { admins, counters };
  } catch (err) {
    return { error: `Couldn't read that database: ${err.message}` };
  } finally {
    await other?.close().catch(() => {});
  }
}

// Close the current database, optionally replace files, and open `newPath` (running migrations).
// If opening fails, `rollback` puts things back and the previous database is reopened.
async function swapDatabase(newPath, { prepare, rollback } = {}) {
  const oldPath = dbPath;
  dbMaintenance = true;
  try {
    await db.close();
    try {
      if (prepare) await prepare();
      await initDb(newPath);
    } catch (err) {
      if (rollback) await rollback().catch(() => {});
      await initDb(oldPath);
      throw err;
    }
    await loadSavedThreatLevel().catch(() => {});
    await loadRollover().catch(() => {});
  } finally {
    dbMaintenance = false;
  }
}

const removeSidecars = (file) => {
  for (const ext of ['-journal', '-wal', '-shm']) if (existsSync(file + ext)) unlinkSync(file + ext);
};

// Replace the live database's contents with `srcFile`; a pre-restore backup is taken first
async function restoreFrom(srcFile) {
  const check = await checkTrackerDb(srcFile);
  if (check.error) return check;
  const safety = await createBackup('pre-restore');
  const safetyFile = pathJoin(backupDir(dbPath), safety.name);
  const target = dbPath;
  const putFile = (from) => {
    copyFileSync(from, target + '.restoring');
    removeSidecars(target);
    renameSync(target + '.restoring', target);
  };
  await swapDatabase(target, { prepare: () => putFile(srcFile), rollback: () => putFile(safetyFile) });
  return { ...check, safety_backup: safety.name };
}

async function autoBackupIfDue() {
  const every = backupEveryHours();
  if (!every || dbMaintenance || !db) return;
  const dir = backupDir(dbPath);
  // Trim to the keep limit even when no backup is due, so lowering BACKUP_KEEP takes effect right away
  try { pruneAutoBackups(dir, backupKeep()); } catch { /* folder not there yet */ }
  const last = listBackups(dir).find(b => b.kind === 'auto');
  if (last && Date.now() - Date.parse(last.created_at) < every * 3600 * 1000) return;
  const b = await createBackup('auto');
  pruneAutoBackups(dir, backupKeep());
  console.log(`[BACKUP] Saved ${b.name} (${Math.round(b.size / 1024)} KB)`);
}

app.get('/api/admin/database', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const loc = dbLocation();
    const st = statSync(dbPath);
    const tables = [];
    for (const { name } of await db.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) {
      tables.push({ name, rows: (await db.get(`SELECT COUNT(*) AS n FROM "${name.replace(/"/g, '""')}"`)).n });
    }
    const pragma = async (p) => Object.values(await db.get(`PRAGMA ${p}`) || {})[0];
    const dir = backupDir(dbPath);
    res.json({
      path: dbPath,
      source: loc.source,                // default | settings | env
      locked: loc.source === 'env',
      default_path: DEFAULT_DB_PATH,
      warning: persistenceWarning(dbPath),
      size: st.size,
      modified_at: st.mtime.toISOString(),
      sqlite_version: (await db.get('SELECT sqlite_version() AS v')).v,
      journal_mode: await pragma('journal_mode'),
      page_size: await pragma('page_size'),
      free_pages: await pragma('freelist_count'),
      tables,
      backups: {
        dir,
        every_hours: backupEveryHours(),
        keep: backupKeep(),
        dir_from_env: !!process.env.BACKUP_DIR,
        warning: persistenceWarning(pathJoin(dir, 'x.db')),
        list: listBackups(dir)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/database/backups', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const b = await createBackup('manual');
    await logAction(req.user.id, 'DB_BACKUP', `Backup ${b.name}`, getClientIp(req));
    res.json(b);
  } catch (err) {
    res.status(500).json({ error: `Backup failed: ${err.message}` });
  }
});

app.get('/api/admin/database/backups/:name', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (!isBackupName(req.params.name)) return res.status(400).json({ error: 'Unknown backup' });
  const file = pathJoin(backupDir(dbPath), req.params.name);
  if (!existsSync(file)) return res.status(404).json({ error: 'Backup not found' });
  await logAction(req.user.id, 'DB_BACKUP_DOWNLOADED', req.params.name, getClientIp(req));
  res.download(file, req.params.name);
});

app.delete('/api/admin/database/backups/:name', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (!isBackupName(req.params.name)) return res.status(400).json({ error: 'Unknown backup' });
  const file = pathJoin(backupDir(dbPath), req.params.name);
  if (!existsSync(file)) return res.status(404).json({ error: 'Backup not found' });
  unlinkSync(file);
  await logAction(req.user.id, 'DB_BACKUP_DELETED', req.params.name, getClientIp(req));
  res.json({ success: true });
});

// Restore from a saved backup: {"backup": "<name>", "password": "..."}
app.post('/api/admin/database/restore', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    if (!await passwordConfirmed(req)) return res.status(400).json({ error: 'Password is incorrect' });
    if (!isBackupName(req.body?.backup)) return res.status(400).json({ error: 'Choose a backup' });
    const file = pathJoin(backupDir(dbPath), req.body.backup);
    if (!existsSync(file)) return res.status(404).json({ error: 'Backup not found' });
    const userId = req.user.id, ip = getClientIp(req);
    const result = await restoreFrom(file);
    if (result.error) return res.status(400).json({ error: result.error });
    await logAction(userId, 'DB_RESTORED', `From ${req.body.backup} (safety copy ${result.safety_backup})`, ip);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: `Restore failed: ${err.message}. The previous database is still in use.` });
  }
});

// Restore from an uploaded .db file (raw body); password in the X-Confirm-Password header
app.post('/api/admin/database/restore-upload',
  express.raw({ type: 'application/octet-stream', limit: process.env.MAX_RESTORE_UPLOAD || '200mb' }),
  async (req, res) => {
    if (!requireAdmin(req, res)) return;
    let tmp;
    try {
      if (!await passwordConfirmed(req)) return res.status(400).json({ error: 'Password is incorrect' });
      if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Choose a database file to upload' });
      const dir = backupDir(dbPath);
      mkdirSync(dir, { recursive: true });
      tmp = pathJoin(dir, `.upload-${crypto.randomBytes(6).toString('hex')}.db`);
      writeFileSync(tmp, req.body);
      const userId = req.user.id, ip = getClientIp(req);
      const result = await restoreFrom(tmp);
      if (result.error) return res.status(400).json({ error: result.error });
      await logAction(userId, 'DB_RESTORED', `From an uploaded file (safety copy ${result.safety_backup})`, ip);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(500).json({ error: `Restore failed: ${err.message}. The previous database is still in use.` });
    } finally {
      if (tmp && existsSync(tmp)) unlinkSync(tmp);
    }
  });

// Change where the database lives.
//   {"path": "...", "mode": "move", "password": "..."}  copy the current data to a new file and use it
//   {"path": "...", "mode": "open", "password": "..."}  switch to a tracker database that's already there
app.post('/api/admin/database/location', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    if (dbLocation().source === 'env') {
      return res.status(409).json({ error: 'The location is set by the DATABASE_PATH environment variable. Change it there.' });
    }
    if (!await passwordConfirmed(req)) return res.status(400).json({ error: 'Password is incorrect' });
    const { mode } = req.body || {};
    const chk = checkDbPath(req.body?.path);
    if (chk.error) return res.status(400).json({ error: chk.error });
    if (chk.path === dbPath) return res.status(400).json({ error: "That's the database already in use" });
    const userId = req.user.id, ip = getClientIp(req), from = dbPath;

    if (mode === 'move') {
      if (chk.exists) return res.status(409).json({ error: 'A file already exists there. Pick a new file name, or choose "use the database already there".' });
      await db.run('VACUUM INTO ?', [chk.path]);
      try {
        await swapDatabase(chk.path);
      } catch (err) {
        unlinkSync(chk.path);
        throw err;
      }
      saveDbLocation(chk.path);
      await logAction(userId, 'DB_MOVED', `${from} → ${chk.path} (old file left in place)`, ip);
      return res.json({ success: true, path: chk.path, old_path: from, warning: persistenceWarning(chk.path) });
    }

    if (mode === 'open') {
      if (!chk.exists) return res.status(404).json({ error: 'No file there yet. To put the current data there, choose "move".' });
      const check = await checkTrackerDb(chk.path);
      if (check.error) return res.status(400).json({ error: check.error });
      const safety = await createBackup('pre-move');
      await swapDatabase(chk.path);
      saveDbLocation(chk.path);
      await logAction(userId, 'DB_SWITCHED', `${from} → ${chk.path} (safety copy ${safety.name})`, ip);
      return res.json({ success: true, path: chk.path, old_path: from, safety_backup: safety.name, warning: persistenceWarning(chk.path) });
    }

    res.status(400).json({ error: 'mode must be "move" or "open"' });
  } catch (err) {
    res.status(500).json({ error: `Couldn't change the database: ${err.message}. The previous database is still in use.` });
  }
});

// SANS ISC Infocon threat level, cached so we poll ISC at most every 15 minutes
const ISC_LEVELS = ['green', 'yellow', 'orange', 'red'];
// ISC can take several seconds to answer, so the level is refreshed in the background, the last
// known value is kept in the DB (survives restarts and standby), and two ISC feeds are tried.
const ISC_SOURCES = [
  { url: 'https://isc.sans.edu/infocon.txt', parse: (d) => String(d).trim().toLowerCase() },
  { url: 'https://isc.sans.edu/api/infocon?json', parse: (d) => String((typeof d === 'string' ? JSON.parse(d) : d)?.status || '').toLowerCase() }
];
let threatCache = { level: 'unknown', checkedAt: null };
let threatRefresh = null;

async function fetchIscLevel() {
  for (let attempt = 0; attempt < 3; attempt++) {
    const source = ISC_SOURCES[attempt % ISC_SOURCES.length];
    try {
      const { data } = await axios.get(source.url, {
        timeout: 15000,
        responseType: 'text',
        headers: { 'User-Agent': 'IncidentTracker/1.0' }
      });
      const level = source.parse(data);
      if (ISC_LEVELS.includes(level)) return level;
      console.error(`[ISC] Unexpected answer from ${source.url}:`, String(data).slice(0, 60));
    } catch (err) {
      console.error(`[ISC] ${source.url} failed:`, err.message);
    }
    await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
  }
  return null;
}

function refreshThreatLevel() {
  if (threatRefresh) return threatRefresh;
  threatRefresh = (async () => {
    const level = await fetchIscLevel();
    if (level) {
      threatCache = { level, checkedAt: new Date().toISOString() };
      await db.run('UPDATE global_settings SET isc_level = ?, isc_checked_at = ? WHERE id = 1', [level, toSqliteUtc(new Date())]).catch(() => {});
    }
  })().finally(() => { threatRefresh = null; });
  return threatRefresh;
}

async function loadSavedThreatLevel() {
  const row = await db.get('SELECT isc_level, isc_checked_at FROM global_settings WHERE id = 1').catch(() => null);
  if (row && ISC_LEVELS.includes(row.isc_level)) {
    threatCache = { level: row.isc_level, checkedAt: fromSqliteUtc(row.isc_checked_at).toISOString() };
  }
}

app.get('/api/threat-level', async (req, res) => {
  const age = threatCache.checkedAt ? Date.now() - Date.parse(threatCache.checkedAt) : Infinity;
  if (age > 15 * 60 * 1000) {
    const pending = refreshThreatLevel();
    // Nothing known yet: wait for this first answer (ISC can be slow), otherwise answer at once
    if (threatCache.level === 'unknown') {
      await Promise.race([pending.catch(() => {}), new Promise(r => setTimeout(r, 20000))]);
    }
  }
  res.json({ level: threatCache.level, checkedAt: threatCache.checkedAt, source: 'https://isc.sans.edu/' });
});

// Get user IP endpoint
app.get('/api/user-ip', async (req, res) => {
  try {
    const clientIp = getClientIp(req);
    res.json({ ip: clientIp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Action log endpoints
app.get('/api/action-log', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const logs = await db.all(`
      SELECT al.*, u.username
      FROM action_log al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT 100
    `);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/failed-logins', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const failedLogins = await db.all(`
      SELECT *
      FROM action_log
      WHERE action = 'LOGIN_FAILED'
      ORDER BY created_at DESC
      LIMIT 50
    `);
    res.json(failedLogins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/failed-logins', async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    await db.run("DELETE FROM action_log WHERE action = 'LOGIN_FAILED'");
    await logAction(req.user.id, 'CLEARED_FAILED_LOGINS', 'Admin cleared failed login attempts', getClientIp(req));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/reset-global-counter-action', async (req, res) => {
  try {
    if (!req.user?.canReset) {
      return res.status(403).json({ error: 'Reset permission required' });
    }

    const clientIp = getClientIp(req);
    const globalCounter = await db.get('SELECT id FROM counters WHERE is_global = 1');

    // Start fresh also wipes the record
    await db.run('UPDATE counters SET days_since = 0, last_reset_time = NULL, longest_streak = 0, longest_streak_ended = NULL WHERE id = ?', [globalCounter.id]);
    await logAction(req.user.id, 'GLOBAL_RESET', 'Admin reset global counter', clientIp);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/reset-to-midnight-action', async (req, res) => {
  try {
    if (!req.user?.canReset) {
      return res.status(403).json({ error: 'Reset permission required' });
    }

    const clientIp = getClientIp(req);
    const globalCounter = await db.get('SELECT id FROM counters WHERE is_global = 1');
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);

    await db.run('UPDATE counters SET last_reset_time = ? WHERE id = ?', [midnight.toISOString(), globalCounter.id]);
    await logAction(req.user.id, 'MIDNIGHT_RESET', 'Admin reset to midnight', clientIp);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Scheduled jobs
function setupScheduledJobs() {
  // Automatic backups: checked hourly (and at startup), so a backup still happens after standby
  cron.schedule('17 * * * *', () => autoBackupIfDue().catch(err => console.error('[BACKUP] Failed:', err.message)));
  autoBackupIfDue().catch(err => console.error('[BACKUP] Failed:', err.message));

  // Count up at the rollover time: checked every minute (cheap), so any time set in Count & Reset works
  cron.schedule('* * * * *', () => applyDailyIncrements(), { timezone: TRACKER_TZ });
  cron.schedule('5 * * * *', () => applyDailyIncrements(), { timezone: TRACKER_TZ });

  // Fetch security events (every hour)
  cron.schedule('0 * * * *', async () => {
    await populateSecurityEvents();
  });

  // Keep the SANS ISC threat level fresh without making visitors wait on ISC
  cron.schedule('*/15 * * * *', () => refreshThreatLevel());

  startKeepAwake();
}

// Standby only on weekends. Fly stops an idle machine, so on weekdays (tracker time zone) the server
// pings its own public address once a minute; that counts as traffic and keeps it running.
// On Saturday and Sunday the pings stop and Fly can put it to sleep until someone visits.
function isWeekdayLocal(now = new Date()) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: TRACKER_TZ, weekday: 'short' }).format(now);
  return day !== 'Sat' && day !== 'Sun';
}

function startKeepAwake() {
  const app = process.env.FLY_APP_NAME;
  if (!app) return; // only meaningful on Fly
  const url = `https://${app}.fly.dev/api/health`;
  let lastState = null;
  const tick = async () => {
    const awake = isWeekdayLocal();
    if (awake !== lastState) {
      console.log(awake ? '[KEEP-AWAKE] Weekday: staying online' : '[KEEP-AWAKE] Weekend: standby allowed when idle');
      lastState = awake;
    }
    if (!awake) return;
    try {
      await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'IncidentTracker-KeepAwake' } });
    } catch (err) {
      console.error('[KEEP-AWAKE] Ping failed:', err.message);
    }
  };
  tick();
  setInterval(tick, 60 * 1000);
}

// Reset a counter to 0. The state before the reset is saved on the history row so it can be undone,
// and the streak that's ending becomes the record if it beats it.
async function performReset(counter, userId, reason, ticketRef = null) {
  const prev = {
    days_since: counter.days_since,
    last_reset_time: counter.last_reset_time,
    longest_streak: counter.longest_streak || 0,
    longest_streak_ended: counter.longest_streak_ended
  };
  await db.run(
    `UPDATE counters SET longest_streak = days_since, longest_streak_ended = CURRENT_TIMESTAMP
     WHERE id = ? AND days_since > COALESCE(longest_streak, 0)`,
    [counter.id]
  );
  await db.run('UPDATE counters SET days_since = 0, last_reset_time = CURRENT_TIMESTAMP WHERE id = ?', [counter.id]);
  await db.run(
    'INSERT INTO reset_history (counter_id, user_id, reason, prev_state, ticket_ref) VALUES (?, ?, ?, ?, ?)',
    [counter.id, userId, reason, JSON.stringify(prev), ticketRef]
  );
}

const toSqliteUtc = (date) => date.toISOString().replace('T', ' ').slice(0, 19);
const fromSqliteUtc = (raw) => new Date(/[zZ]$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');

// When the day count goes up each day (tracker time zone), site-wide. Loaded from global_settings.
let ROLLOVER = { h: 6, m: 0 };
const ROLLOVER_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const rolloverText = () => `${String(ROLLOVER.h).padStart(2, '0')}:${String(ROLLOVER.m).padStart(2, '0')}`;
async function loadRollover() {
  const row = await db.get('SELECT rollover_time FROM global_settings WHERE id = 1').catch(() => null);
  const m = ROLLOVER_RE.exec(row?.rollover_time || '');
  ROLLOVER = m ? { h: +m[1], m: +m[2] } : { h: 6, m: 0 };
}
// The rollover moment on `day`'s date
const rolloverOn = (day, r = ROLLOVER) => { const d = new Date(day); d.setHours(r.h, r.m, 0, 0); return d; };

// Number of rollover moments (server TZ = TRACKER_TZ) in (since, now]
function rolloverBoundariesBetween(since, now) {
  const next = rolloverOn(since);
  if (next <= since) next.setDate(next.getDate() + 1);
  let count = 0;
  while (next <= now && count < 10000) {
    count++;
    next.setDate(next.getDate() + 1);
  }
  return count;
}

// Run the rollover catch-up before serving counts, at most once a minute, so a machine
// that just woke from standby never shows a stale number
let lastIncrementCheck = 0;
async function ensureIncrements() {
  if (Date.now() - lastIncrementCheck < 60 * 1000) return;
  lastIncrementCheck = Date.now();
  await applyDailyIncrements();
}

async function applyDailyIncrements(now = new Date()) {
  try {
    const counters = await db.all('SELECT id, name, last_auto_increment, created_at FROM counters');
    for (const c of counters) {
      const since = c.last_auto_increment || c.created_at;
      if (!since) {
        await db.run('UPDATE counters SET last_auto_increment = ? WHERE id = ?', [toSqliteUtc(now), c.id]);
        continue;
      }
      const days = rolloverBoundariesBetween(fromSqliteUtc(since), now);
      if (days > 0) {
        await db.run(
          'UPDATE counters SET days_since = days_since + ?, last_auto_increment = ? WHERE id = ?',
          [days, toSqliteUtc(now), c.id]
        );
        console.log(`[CRON] ${c.name}: +${days} day(s)`);
      }
    }
  } catch (err) {
    console.error('[CRON] Daily increment failed:', err);
  }
}

async function populateSecurityEvents() {
  try {
    const events = await fetchSecurityEvents();

    // Clear old events and add new ones
    await db.run('DELETE FROM security_events');

    for (const event of events) {
      await db.run(
        'INSERT INTO security_events (title, source, severity, url) VALUES (?, ?, ?, ?)',
        [event.title, event.source, event.severity, event.url || null]
      );
    }

    console.log('[SECURITY] Populated', events.length, 'security events');
  } catch (err) {
    console.error('[SECURITY] Error populating events:', err.message);
  }
}

// SPA fallback - serve index.html for all non-API routes
app.get('/{*splat}', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(join(__dirname, '../client/dist/index.html'));
});

const PORT = process.env.PORT || 3001;

async function start() {
  await initDb();
  await loadRollover();
  await loadSavedThreatLevel();
  refreshThreatLevel();
  setupScheduledJobs();
  await applyDailyIncrements();
  await populateSecurityEvents();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Global counter initialized`);
    console.log(`📱 Client serving from dist directory`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
