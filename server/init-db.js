import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcryptjs from 'bcryptjs';
import crypto from 'crypto';
import { realpathSync, mkdirSync } from 'fs';
import { pathToFileURL } from 'url';
import { dirname } from 'path';

// [name, category, primary, secondary, background, accent, text, danger]
// University themes use official school colors only (no marks or logos)
// Earlier theme names, renamed in place so active/saved selections carry over
const THEME_RENAMES = {
  'Maize & Blue': 'UMICH',
  'University of Michigan': 'UMICH',
  'University of Illinois': 'ILLINOIS',
  'Indiana University': 'IU',
  'University of Iowa': 'UIOWA',
  'University of Maryland': 'UMD',
  'Michigan State University': 'MSU',
  'University of Minnesota': 'UMN',
  'University of Nebraska': 'UNL',
  'Northwestern University': 'NORTHWESTERN',
  'Ohio State University': 'OSU',
  'University of Oregon': 'UOREGON',
  'Penn State University': 'PSU',
  'Purdue University': 'PURDUE',
  'Rutgers University': 'RUTGERS',
  'University of Washington': 'UW',
  'University of Wisconsin': 'WISC',
  'Illinois': 'ILLINOIS',
  'Indiana': 'IU',
  'Iowa': 'UIOWA',
  'Maryland': 'UMD',
  'Michigan State': 'MSU',
  'Minnesota': 'UMN',
  'Nebraska': 'UNL',
  'Northwestern': 'NORTHWESTERN',
  'Ohio State': 'OSU',
  'Oregon': 'UOREGON',
  'Penn State': 'PSU',
  'Purdue': 'PURDUE',
  'Rutgers': 'RUTGERS',
  'Washington': 'UW',
  'Wisconsin': 'WISC'
};

// Theme for new installs and new trackers; set DEFAULT_THEME to any theme name below
export const DEFAULT_THEME = process.env.DEFAULT_THEME || 'Matrix';

const THEMES = [
  ['Matrix', 'Classic', '#00FF41', '#00AA00', '#0a0e27', '#00FF41', '#00FF41', '#FF1744'],
  ['Dark Mode', 'Classic', '#1976D2', '#424242', '#121212', '#90CAF9', '#FFFFFF', '#F44336'],

  ['UMICH', 'Big Ten', '#FFCB05', '#00274C', '#001a3d', '#FFCB05', '#FFFFFF', '#FF4D4D'],
  ['ILLINOIS', 'Big Ten', '#FF5F05', '#13294B', '#0A1628', '#FF7A2E', '#FFFFFF', '#FF3B3B'],
  ['IU', 'Big Ten', '#E0303F', '#990000', '#1A0505', '#EEEDEB', '#FFFFFF', '#FFD000'],
  ['MSU', 'Big Ten', '#3FA37E', '#18453B', '#0B1F1A', '#FFFFFF', '#FFFFFF', '#FF3B3B'],
  ['NORTHWESTERN', 'Big Ten', '#A78BDB', '#4E2A84', '#12082A', '#FFFFFF', '#FFFFFF', '#FF3B3B'],
  ['OSU', 'Big Ten', '#E0243F', '#666F75', '#121416', '#D0D6DA', '#FFFFFF', '#FFD000'],
  ['PSU', 'Big Ten', '#96BEE6', '#1E407C', '#02122A', '#FFFFFF', '#FFFFFF', '#FF3B3B'],
  ['PURDUE', 'Big Ten', '#CFB991', '#555960', '#0D0D0D', '#DAAA00', '#FFFFFF', '#FF3B3B'],
  ['RUTGERS', 'Big Ten', '#E8174A', '#5F6A72', '#120207', '#F2F2F2', '#FFFFFF', '#FFD000'],
  ['UCLA', 'Big Ten', '#FFD100', '#2774AE', '#05182B', '#8BB8E8', '#FFFFFF', '#FF3B3B'],
  ['UIOWA', 'Big Ten', '#FFCD00', '#333333', '#0D0D0D', '#FFCD00', '#FFFFFF', '#FF3B3B'],
  ['UMD', 'Big Ten', '#E21833', '#000000', '#120406', '#FFD200', '#FFFFFF', '#FF8A00'],
  ['UMN', 'Big Ten', '#FFCC33', '#7A0019', '#1A0006', '#FFCC33', '#FFFFFF', '#FF3B3B'],
  ['UNL', 'Big Ten', '#E41C38', '#7A0E1D', '#140305', '#FDF2D9', '#FFFFFF', '#FFD000'],
  ['UOREGON', 'Big Ten', '#FEE123', '#154733', '#08190F', '#FEE123', '#FFFFFF', '#FF3B3B'],
  ['USC', 'Big Ten', '#FFCC00', '#990000', '#160404', '#FFCC00', '#FFFFFF', '#FF3B3B'],
  ['UW', 'Big Ten', '#9E7FD6', '#4B2E83', '#130A26', '#E8D3A2', '#FFFFFF', '#FF3B3B'],
  ['WISC', 'Big Ten', '#E5252B', '#9B0000', '#140303', '#FFFFFF', '#FFFFFF', '#FFD000'],

  ['Cyberpunk', 'Cyberpunk', '#FF10F0', '#00F0FF', '#1a0033', '#FF10F0', '#00F0FF', '#FF1744'],
  ['Synthwave', 'Cyberpunk', '#FF2E97', '#2DE2E6', '#1A0B2E', '#FFB86C', '#F8E9FF', '#FF3864'],
  ['Neon Tokyo', 'Cyberpunk', '#00F0FF', '#FF00A0', '#05010F', '#FF00A0', '#E6FBFF', '#FFD000'],
  ['Netrunner', 'Cyberpunk', '#FCEE0A', '#00F0FF', '#0A0A0A', '#00F0FF', '#F5F5F5', '#FF2A6D'],

  ['8-Bit Classic', 'Retro Gaming', '#FF2A3A', '#8B8B8B', '#1C1C1C', '#FFFFFF', '#E0E0E0', '#FFD000'],
  ['Power-Up', 'Retro Gaming', '#FF3B30', '#049CD8', '#0A1A4A', '#FBD000', '#FFFFFF', '#FF7A00'],
  ['Hero of the Woods', 'Retro Gaming', '#3FAE49', '#1E5E2A', '#0B1A0E', '#E6C15A', '#F0F7E8', '#FF3B3B'],
  ['Pocket Monochrome', 'Retro Gaming', '#9BBC0F', '#306230', '#0F380F', '#8BAC0F', '#9BBC0F', '#FF5252'],
  ['Purple Cube', 'Retro Gaming', '#8A7FD6', '#4F43AE', '#140E2E', '#C9C3FF', '#FFFFFF', '#FF3B3B']
];

export const DEFAULT_FEEDS = [
  'NVD - National Vulnerability Database',
  'SecurityFeed.io',
  'Microsoft Security Updates',
  'DarkWeb Intelligence',
  'GitHub Security Advisories'
];

export async function ensureSchema(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      is_admin BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS counters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      description TEXT,
      subtitle TEXT DEFAULT 'Cyber Security Events',
      days_since INTEGER DEFAULT 0,
      is_global BOOLEAN DEFAULT 0,
      last_reset_time TEXT,
      last_auto_increment TEXT DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS counter_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      counter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      can_reset BOOLEAN DEFAULT 1,
      can_manage_feeds BOOLEAN DEFAULT 1,
      can_manage_users BOOLEAN DEFAULT 0,
      assigned_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(counter_id, user_id),
      FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS counter_feeds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      counter_id INTEGER NOT NULL,
      feed_name TEXT NOT NULL,
      feed_type TEXT DEFAULT 'default',
      enabled BOOLEAN DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS default_feeds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feed_name TEXT NOT NULL,
      feed_type TEXT DEFAULT 'default',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS themes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      primary_color TEXT NOT NULL,
      secondary_color TEXT NOT NULL,
      background_color TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      text_color TEXT NOT NULL,
      danger_color TEXT NOT NULL,
      is_custom BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS global_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      active_theme TEXT DEFAULT 'Matrix',
      tracker_name TEXT DEFAULT '⚠️ INCIDENT TRACKER ⚠️',
      tracker_subtitle TEXT DEFAULT 'Cyber Security Events',
      incident_type TEXT DEFAULT 'Major Cyber Security Event',
      incident_font_size INTEGER DEFAULT 2,
      ticker_speed INTEGER DEFAULT 100,
      timezone TEXT DEFAULT 'America/New_York',
      background_pulse_enabled BOOLEAN DEFAULT 1,
      status_page_1_url TEXT,
      status_page_1_enabled BOOLEAN DEFAULT 0,
      status_page_1_label TEXT DEFAULT 'STATUS PAGE',
      status_page_2_url TEXT,
      status_page_2_enabled BOOLEAN DEFAULT 0,
      status_page_2_label TEXT DEFAULT 'STATUS PAGE 2',
      status_page_3_url TEXT,
      status_page_3_enabled BOOLEAN DEFAULT 0,
      status_page_3_label TEXT DEFAULT 'STATUS PAGE 3',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      source TEXT,
      severity TEXT,
      url TEXT,
      fetched_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reset_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      counter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      reason TEXT,
      reset_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS api_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      counter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      token_prefix TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_used_at TEXT,
      FOREIGN KEY (counter_id) REFERENCES counters(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_theme_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      theme_name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (theme_name) REFERENCES themes(name)
    );
  `);

  const themeCols = await db.all('PRAGMA table_info(themes)');
  if (!themeCols.some(c => c.name === 'category')) {
    await db.run("ALTER TABLE themes ADD COLUMN category TEXT DEFAULT 'Custom'");
  }

  for (const [from, to] of Object.entries(THEME_RENAMES)) {
    if (!await db.get('SELECT 1 FROM themes WHERE name = ?', [from])) continue;
    if (!await db.get('SELECT 1 FROM themes WHERE name = ?', [to])) {
      await db.run('UPDATE themes SET name = ? WHERE name = ?', [to, from]);
    } else {
      await db.run('DELETE FROM themes WHERE name = ?', [from]);
    }
    await db.run('UPDATE global_settings SET active_theme = ? WHERE active_theme = ?', [to, from]);
    await db.run('UPDATE user_theme_preferences SET theme_name = ? WHERE theme_name = ?', [to, from]);
  }

  // Built-in themes are upserted so palette changes ship with deploys
  for (const [name, category, primary, secondary, background, accent, text, danger] of THEMES) {
    const existing = await db.get('SELECT id FROM themes WHERE name = ?', [name]);
    if (existing) {
      await db.run(
        `UPDATE themes SET category = ?, primary_color = ?, secondary_color = ?, background_color = ?,
           accent_color = ?, text_color = ?, danger_color = ? WHERE id = ? AND is_custom = 0`,
        [category, primary, secondary, background, accent, text, danger, existing.id]
      );
    } else {
      await db.run(
        `INSERT INTO themes (name, category, primary_color, secondary_color, background_color, accent_color, text_color, danger_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, category, primary, secondary, background, accent, text, danger]
      );
    }
  }

  // Initialize global settings
  const settings = await db.get('SELECT * FROM global_settings WHERE id = 1');
  if (!settings) {
    await db.run(
      'INSERT INTO global_settings (id, active_theme, tracker_name, tracker_subtitle, incident_type, ticker_speed, timezone) VALUES (1, ?, ?, ?, ?, ?, ?)',
      [DEFAULT_THEME, '⚠️ INCIDENT TRACKER ⚠️', 'Cyber Security Events', 'Major Cyber Security Event', 100, process.env.TRACKER_TIMEZONE || 'America/New_York']
    );
  }

  // Create default admin user if none exists
  const adminCount = await db.get('SELECT COUNT(*) as count FROM users WHERE is_admin = 1');
  // First start only: the admin password comes from ADMIN_INITIAL_PASSWORD, or a random one is
  // generated and printed once in the server log. Change it after signing in (gear → My Account).
  if (adminCount.count === 0) {
    const given = process.env.ADMIN_INITIAL_PASSWORD;
    const password = given || crypto.randomBytes(15).toString('base64url');
    const hashedPassword = await bcryptjs.hash(password, 10);
    await db.run(
      'INSERT INTO users (username, password_hash, is_admin) VALUES (?, ?, 1)',
      ['admin', hashedPassword]
    );
    if (given) {
      console.log('✓ Created admin user "admin" with the password from ADMIN_INITIAL_PASSWORD');
      if (given.length < 14) console.warn('⚠ ADMIN_INITIAL_PASSWORD is shorter than 14 characters; change it after signing in');
    } else {
      console.log('✓ Created admin user "admin". One-time password (shown only now): ' + password);
      console.log('  Sign in and change it from the gear menu → My Account.');
    }
  }

  let globalCounter = await db.get('SELECT * FROM counters WHERE is_global = 1');
  if (!globalCounter) {
    await db.run(
      `INSERT INTO counters (name, description, is_global, days_since)
       VALUES (?, ?, 1, 0)`,
      ['🚨 GLOBAL INCIDENT COUNTER', 'Organization-wide security incident tracker']
    );
    globalCounter = await db.get('SELECT * FROM counters WHERE is_global = 1');
    console.log('✓ Created global counter');
  }

  // Seed default feeds only the first time, so admin deletions stick
  const seeded = await db.get("SELECT COUNT(*) AS count FROM default_feeds");
  if (seeded.count === 0) {
    for (const feedName of DEFAULT_FEEDS) {
      await db.run('INSERT INTO default_feeds (feed_name, feed_type) VALUES (?, ?)', [feedName, 'default']);
      await db.run(
        'INSERT INTO counter_feeds (counter_id, feed_name, feed_type, enabled) VALUES (?, ?, ?, 1)',
        [globalCounter.id, feedName, 'default']
      );
    }
    console.log('✓ Created default security feeds');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { dbLocation } = await import('./database.js');
  const { path } = dbLocation();
  mkdirSync(dirname(path), { recursive: true });
  const db = await open({ filename: path, driver: sqlite3.Database });
  await ensureSchema(db);
  console.log(`✓ Database initialized with ${THEMES.length} themes`);
  await db.close();
}
