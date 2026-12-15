import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcryptjs from 'bcryptjs';
import crypto from 'crypto';
import { realpathSync, mkdirSync } from 'fs';
import { pathToFileURL } from 'url';
import { dirname } from 'path';
import { WORDING } from './edition.js';
import { PLACE_THEMES } from './places.js';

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
  ['Purple Cube', 'Retro Gaming', '#8A7FD6', '#4F43AE', '#140E2E', '#C9C3FF', '#FFFFFF', '#FF3B3B'],
  ['Vaporwave', 'Cyberpunk', '#FF71CE', '#01CDFE', '#1B0B2E', '#B967FF', '#FFFB96', '#FF3864'],

  ['Deep Forest', 'Nature', '#4CAF50', '#2E7D32', '#0B1A0F', '#A5D66F', '#E8F5E9', '#FF5252'],
  ['Ocean Depths', 'Nature', '#29B6F6', '#01579B', '#021526', '#4DD0E1', '#E1F5FE', '#FF5252'],
  ['Desert Sun', 'Nature', '#F4A261', '#E76F51', '#1F1209', '#FFD166', '#FFF3E0', '#E63946'],
  ['Arctic', 'Nature', '#B3E5FC', '#4FC3F7', '#0A1A2A', '#FFFFFF', '#E3F2FD', '#FF6B6B'],
  ['Volcanic', 'Nature', '#FF5722', '#BF360C', '#120604', '#FFB300', '#FFE0B2', '#FF1744'],
  ['Aurora Borealis', 'Nature', '#64FFDA', '#7C4DFF', '#050B1A', '#B388FF', '#E0F7FA', '#FF4081'],
  ['Storm Front', 'Nature', '#90A4AE', '#37474F', '#0A0F14', '#E1F5FE', '#ECEFF1', '#FFD54F'],
  ['Deep Space', 'Nature', '#7986CB', '#283593', '#03040D', '#FFAB40', '#E8EAF6', '#FF5252'],
  ['Fault Line', 'Nature', '#BCAAA4', '#5D4037', '#120D0A', '#FF8A65', '#EFEBE9', '#FF3D00'],
  ['Twister', 'Nature', '#A5D6A7', '#546E7A', '#0D1210', '#DCE775', '#F1F8E9', '#FF5252'],

  ['Gridiron', 'Sports', '#3FBF5F', '#1B5E20', '#08160B', '#FFFFFF', '#F1F8E9', '#FFD600'],
  ['Hardwood', 'Sports', '#F28C28', '#8D5524', '#160C05', '#FFD08A', '#FFF8EE', '#FF3B3B'],
  ['Ice Rink', 'Sports', '#8FD3FF', '#1E5AA8', '#06121F', '#FFFFFF', '#F0F8FF', '#E3263A'],
  ['Ballpark', 'Sports', '#E63946', '#1D3557', '#0A1324', '#F1FAEE', '#F1FAEE', '#FFB703'],
  ['Pitch', 'Sports', '#2ECC71', '#145A32', '#04140A', '#F4F6F7', '#F4F6F7', '#FF5252'],
  ['Race Day', 'Sports', '#FFFFFF', '#E10600', '#0B0B0B', '#E10600', '#F5F5F5', '#FFD400'],
  ['Golden Trophy', 'Sports', '#FFD54F', '#B8860B', '#141005', '#FFF3B0', '#FFFDE7', '#FF5252'],

  ['Halloween', 'Spooky', '#FF7518', '#6A1B9A', '#0D0612', '#FFB347', '#FDE9D9', '#B5FF3A'],
  ['Blood Moon', 'Spooky', '#C1121F', '#780000', '#0A0203', '#FF4D4D', '#F8D7D7', '#FFD000'],
  ['Toxic Waste', 'Spooky', '#7CFC00', '#2E7D32', '#071006', '#CCFF00', '#E8FFD6', '#FF3B3B'],
  ['Graveyard', 'Spooky', '#9E9E9E', '#455A64', '#0B0D0F', '#CFD8DC', '#ECEFF1', '#B71C1C'],

  ['Amber Terminal', 'Terminal', '#FFB000', '#B37A00', '#100A00', '#FFCC4D', '#FFB000', '#FF4D4D'],
  ['Mainframe', 'Terminal', '#33FF99', '#0F7A4A', '#000000', '#CCFFE6', '#33FF99', '#FF3366'],
  ['Blueprint', 'Terminal', '#9AD0FF', '#2C6FBF', '#0A2A5C', '#FFFFFF', '#E6F2FF', '#FF6B6B'],
  ['Home Computer', 'Terminal', '#A5A5FF', '#4040E0', '#1A1A6E', '#FFFFFF', '#D6D6FF', '#FF6B6B'],

  ['Winter Holiday', 'Holiday', '#E53935', '#2E7D32', '#0A140C', '#FFD54F', '#FFFFFF', '#FF8A80'],
  ['Independence', 'Holiday', '#E63946', '#1D4ED8', '#070B1F', '#FFFFFF', '#F8FAFC', '#FFD000'],
  ['Valentine', 'Holiday', '#FF4D8D', '#B5179E', '#1A0611', '#FFC2D6', '#FFE6EF', '#FFD000'],
  ['Lucky Clover', 'Holiday', '#2ECC71', '#1E8449', '#06140B', '#F1C40F', '#E8F8EF', '#FF5252'],
  ["New Year's Eve", 'Holiday', '#FFD166', '#C0C0C0', '#07070F', '#FFF3B0', '#F8F8FF', '#FF4D6D'],
  ['Lunar New Year', 'Holiday', '#FF3B30', '#B8860B', '#1A0505', '#FFD700', '#FFF4E0', '#FF9F0A'],
  ['Spring Bloom', 'Holiday', '#F9A8D4', '#86EFAC', '#140F1A', '#FDE68A', '#FDF4FF', '#FB7185'],
  ['Earth Day', 'Holiday', '#34D399', '#2563EB', '#04130E', '#A7F3D0', '#ECFDF5', '#F59E0B'],
  ['Pride', 'Holiday', '#FF5FA2', '#7C3AED', '#0E0A16', '#FFD23F', '#FFFFFF', '#FF3B30'],
  ['Día de los Muertos', 'Holiday', '#FF8C00', '#C026D3', '#12061A', '#FFD000', '#FFF1F2', '#E11D48'],
  ['Diwali', 'Holiday', '#FF9933', '#B5179E', '#140716', '#FFD166', '#FFF8E7', '#FF4D4D'],
  ['Thanksgiving', 'Holiday', '#E07A2E', '#8B4513', '#140C05', '#F4C430', '#FFF3E0', '#C0392B'],
  ['Hanukkah', 'Holiday', '#4DA3FF', '#C0C7D1', '#050B1A', '#FFE08A', '#F0F6FF', '#FF6B6B'],
  ['Kwanzaa', 'Holiday', '#E53935', '#2E7D32', '#0A0A0A', '#FFC107', '#FFFFFF', '#FF7043'],

  ['Big Top', 'Fun & Travel', '#E63946', '#FFD166', '#160A0E', '#FFD166', '#FFF5E6', '#FF7B00'],
  ['Carnival Night', 'Fun & Travel', '#FF4FD8', '#2DE2E6', '#120A24', '#FFE66D', '#FFF6FF', '#FF3B5C'],
  ['Cotton Candy', 'Fun & Travel', '#FF8FCF', '#8FD3FF', '#1A1026', '#BDE0FE', '#FFF0FA', '#FF4D6D'],
  ['Tropical Getaway', 'Fun & Travel', '#00C2A8', '#FF7F50', '#03201F', '#FFD166', '#F0FFFB', '#FF4D4D'],
  ['Sunset Cruise', 'Fun & Travel', '#FF8C42', '#C04CFD', '#170B24', '#FFD3A5', '#FFF4EA', '#FF3B5C'],
  ['Road Trip', 'Fun & Travel', '#F4A259', '#2A9D8F', '#141A1C', '#E9C46A', '#FDF6EC', '#E63946'],
  ['Campfire', 'Fun & Travel', '#FF7A1A', '#3E7A4C', '#0C120D', '#FFC15E', '#FFF4E0', '#FF3B3B'],
  ['Ski Lodge', 'Fun & Travel', '#9AD1FF', '#B23A48', '#0B1420', '#FFFFFF', '#F4F8FF', '#FF5A5F'],
  ['Pirate Cove', 'Fun & Travel', '#E0B04A', '#1F6F8B', '#0B1418', '#F2D38A', '#F5EBDD', '#D7263D'],
  ['Space Camp', 'Fun & Travel', '#4FA3FF', '#F26B21', '#060B1C', '#FFFFFF', '#E8F1FF', '#FF3B3B'],

  // Anime, Comics and Sci-Fi: inspired by the genres and their famous stories, with names of their own
  ['Straw Hat Voyage', 'Anime', '#E63946', '#1D6FA3', '#0A1220', '#F4C542', '#FFF6E5', '#FF7B00'],
  ['Hero Academy', 'Anime', '#2BB673', '#1F3A93', '#07130E', '#FFD23F', '#F2FFF7', '#E63946'],
  ['Cursed Energy', 'Anime', '#8B6CFF', '#1B1F3B', '#07060F', '#4FD1FF', '#EEEAFF', '#FF3B6B'],
  ['Ninja Village', 'Anime', '#FF8C1A', '#1E3A8A', '#120A04', '#FFD166', '#FFF4E6', '#E63946'],
  ['Power Level', 'Anime', '#FF9F1C', '#2E5EAA', '#0B0A14', '#FFE14D', '#FFF8E1', '#FF3B3B'],
  ['Spirit Forest', 'Anime', '#7CC08B', '#4A7C59', '#0A140F', '#F6E7A1', '#F1FFF4', '#E07A5F'],
  ['Mecha Pilot', 'Anime', '#9B6CFF', '#3DDC84', '#0B0716', '#FF8C1A', '#F4EEFF', '#FF3B3B'],
  ['Magical Girl', 'Anime', '#FF6FB5', '#4C6FFF', '#150A1C', '#FFE066', '#FFF0F8', '#FF4D6D'],
  ['Shonen Showdown', 'Anime', '#FF4D4D', '#FFD23F', '#120808', '#FFFFFF', '#FFF2F0', '#FF9F1C'],

  ['Star Shield', 'Comics', '#3B7BFF', '#D7263D', '#060C1E', '#FFFFFF', '#EEF3FF', '#FF4D4D'],
  ['Iron Armor', 'Comics', '#E63946', '#8A1C1C', '#140608', '#FFC93C', '#FFF4E8', '#FF7B00'],
  ['Thunder God', 'Comics', '#5AA9FF', '#B23A48', '#070B16', '#E0E6F0', '#EEF4FF', '#FFD23F'],
  ['Green Rage', 'Comics', '#4CAF50', '#7B3FA0', '#08120A', '#C3F26A', '#F0FFF0', '#FF4D4D'],
  ['Wall Crawler', 'Comics', '#E63946', '#1D4ED8', '#0E0712', '#FFFFFF', '#FFF0F2', '#FF7B00'],
  ['Night Vigilante', 'Comics', '#FFD23F', '#3A3F4B', '#06070A', '#9AA4B2', '#E8EAF0', '#FF4D4D'],
  ['Steel Hero', 'Comics', '#2F7BFF', '#D7263D', '#050B1C', '#FFD23F', '#EEF4FF', '#FF4D4D'],
  ['Amazon Warrior', 'Comics', '#E63946', '#1F3A93', '#12060A', '#FFC93C', '#FFF4EC', '#FF7B00'],
  ['Scarlet Speedster', 'Comics', '#FF3B3B', '#FFC93C', '#140606', '#FFE14D', '#FFF4E6', '#FF9F1C'],
  ['Emerald Ring', 'Comics', '#2ECC71', '#1E2B24', '#04100A', '#B8FFCF', '#EFFFF4', '#FF4D4D'],
  ['Comic Pop', 'Comics', '#FFD23F', '#E63946', '#0E0E16', '#4FA3FF', '#FFFBEA', '#FF4D4D'],
  ['Villain Lair', 'Comics', '#9B5DE5', '#2EC4B6', '#0B0614', '#B9F18C', '#F5EEFF', '#FF3B3B'],

  ['Starship Bridge', 'Sci-Fi', '#F2C14E', '#3D7DD8', '#05070F', '#E63946', '#F1F4FA', '#FF4D4D'],
  ['Lightblade Duel', 'Sci-Fi', '#4FA3FF', '#E63946', '#04050A', '#7CFC00', '#EAF2FF', '#FF3B3B'],
  ['Desert Planet', 'Sci-Fi', '#E8A33D', '#8C4A2F', '#140C05', '#5DA9E9', '#FFF3E0', '#E63946'],
  ['Alien Hive', 'Sci-Fi', '#9EF01A', '#2B2D42', '#05080A', '#D0FF6B', '#ECFFE0', '#FF3B3B'],
  ['Area 51', 'Sci-Fi', '#39FF88', '#7A7F8C', '#04090A', '#C6FF3D', '#EAFFF2', '#FF4D4D'],
  ['Red Planet', 'Sci-Fi', '#E2552D', '#8B2E16', '#140705', '#FFB38A', '#FFF0E8', '#FFD23F'],
  ['Time Traveler', 'Sci-Fi', '#3F7FE6', '#B8C2D9', '#050A18', '#FFE7A0', '#EEF3FF', '#FF4D4D'],
  ['Orbital Station', 'Sci-Fi', '#E8EEF5', '#5B8DEF', '#070A12', '#FF8C1A', '#F4F7FB', '#FF4D4D'],
  ['Hologram', 'Sci-Fi', '#3DF5FF', '#8E5CF7', '#030A12', '#FFFFFF', '#E8FDFF', '#FF4D6D'],
  ['Robot Uprising', 'Sci-Fi', '#FF3B3B', '#5C6370', '#0A0A0C', '#C0C7D1', '#F3F4F6', '#FFD23F']
];

export const DEFAULT_FEEDS = WORDING.feeds;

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
      subtitle TEXT DEFAULT '${WORDING.tracker_subtitle}',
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
      tracker_name TEXT DEFAULT '${WORDING.tracker_name}',
      tracker_subtitle TEXT DEFAULT '${WORDING.tracker_subtitle}',
      incident_type TEXT DEFAULT '${WORDING.incident_type}',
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
  for (const [name, category, primary, secondary, background, accent, text, danger] of [...THEMES, ...PLACE_THEMES]) {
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
      [DEFAULT_THEME, WORDING.tracker_name, WORDING.tracker_subtitle, WORDING.incident_type, 100, process.env.TRACKER_TIMEZONE || 'America/New_York']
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
      WORDING.main_counter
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
  console.log(`✓ Database initialized with ${THEMES.length + PLACE_THEMES.length} themes`);
  await db.close();
}
