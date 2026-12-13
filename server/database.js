// Where the SQLite database lives, plus backup-file helpers.
//
// Location, in priority order:
//   1. DATABASE_PATH env var (locked: can't be changed from the settings screen)
//   2. A location chosen in the settings screen, saved in <CONFIG_DIR>/database.json
//   3. ./data/incidents.db
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync, unlinkSync, accessSync, openSync, readSync, closeSync, realpathSync, constants } from 'fs';
import { dirname, resolve, join, basename } from 'path';

// Same file, one spelling (e.g. macOS /tmp is really /private/tmp), even if the file doesn't exist yet
export function canonicalPath(p) {
  const full = resolve(p);
  try { return join(realpathSync(dirname(full)), basename(full)); } catch { return full; }
}

export const DEFAULT_DB_PATH = canonicalPath('./data/incidents.db');
const CONFIG_DIR = resolve(process.env.CONFIG_DIR || './data');
const CONFIG_FILE = join(CONFIG_DIR, 'database.json');

export function dbLocation() {
  if (process.env.DATABASE_PATH) return { path: canonicalPath(process.env.DATABASE_PATH), source: 'env' };
  try {
    const saved = JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
    if (saved?.databasePath) return { path: canonicalPath(saved.databasePath), source: 'settings' };
  } catch { /* no saved location */ }
  return { path: DEFAULT_DB_PATH, source: 'default' };
}

export function saveDbLocation(path) {
  mkdirSync(CONFIG_DIR, { recursive: true });
  if (!path || canonicalPath(path) === canonicalPath('./data/incidents.db')) {
    if (existsSync(CONFIG_FILE)) unlinkSync(CONFIG_FILE);
    return;
  }
  writeFileSync(CONFIG_FILE, JSON.stringify({ databasePath: canonicalPath(path), changedAt: new Date().toISOString() }, null, 2));
}

// Backups go next to the database unless BACKUP_DIR says otherwise
export const backupDir = (dbPath) => resolve(process.env.BACKUP_DIR || join(dirname(dbPath), 'backups'));
export const backupEveryHours = () => {
  const n = Number(process.env.BACKUP_EVERY_HOURS ?? 24);
  return Number.isFinite(n) && n >= 0 ? n : 24;
};
export const backupKeep = () => {
  const n = parseInt(process.env.BACKUP_KEEP ?? '14', 10);
  return Number.isFinite(n) && n >= 1 ? n : 14;
};

// On Fly only the mounted volume survives a restart or deploy
export function persistenceWarning(path) {
  if (process.env.FLY_APP_NAME && !canonicalPath(path).startsWith('/app/data/')) {
    return 'This location is outside the Fly volume (/app/data). It will be wiped on the next deploy or restart.';
  }
  return null;
}

const BACKUP_KINDS = ['auto', 'manual', 'pre-restore', 'pre-move'];
const BACKUP_RE = /^incidents-(\d{8})-(\d{6})-(auto|manual|pre-restore|pre-move)\.db$/;
export const isBackupName = (name) => BACKUP_RE.test(String(name || ''));

export function newBackupName(kind) {
  if (!BACKUP_KINDS.includes(kind)) throw new Error(`Unknown backup kind ${kind}`);
  const t = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  return `incidents-${t}-${kind}.db`;
}

export function listBackups(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(isBackupName)
    .map((name) => {
      const st = statSync(join(dir, name));
      return { name, kind: name.match(BACKUP_RE)[3], size: st.size, created_at: st.mtime.toISOString() };
    })
    .sort((a, b) => b.name.localeCompare(a.name));
}

// Keep the newest `keep` automatic backups; manual and safety backups are only removed by hand
export function pruneAutoBackups(dir, keep) {
  const autos = listBackups(dir).filter((b) => b.kind === 'auto');
  for (const b of autos.slice(keep)) unlinkSync(join(dir, b.name));
}

export function isSqliteFile(file) {
  try {
    const fd = openSync(file, 'r');
    const buf = Buffer.alloc(16);
    readSync(fd, buf, 0, 16, 0);
    closeSync(fd);
    return buf.toString('latin1') === 'SQLite format 3\u0000';
  } catch {
    return false;
  }
}

// A path someone typed into the settings screen: must be a .db/.sqlite file in a writable folder
export function checkDbPath(input) {
  const raw = String(input || '').trim();
  if (!raw) return { error: 'Enter a file path' };
  if (raw.includes('\0')) return { error: 'Invalid path' };
  const path = resolve(raw);
  if (!/\.(db|sqlite|sqlite3)$/i.test(path)) return { error: 'The file name must end in .db, .sqlite or .sqlite3' };
  const dir = dirname(path);
  if (!existsSync(dir)) return { error: `Folder ${dir} doesn't exist` };
  try { accessSync(dir, constants.W_OK); } catch { return { error: `The server can't write to ${dir}` }; }
  const real = canonicalPath(path);
  return { path: real, exists: existsSync(real) };
}
