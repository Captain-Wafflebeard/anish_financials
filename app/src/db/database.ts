import type { SQLiteDatabase } from 'expo-sqlite';
import { hashPin, newId } from '../lib/crypto';
import { DEMO_USERS, SEED_DELIVERIES, SEED_MASTERS } from './seed';

export const DB_NAME = 'anish_financials.db';

const MIGRATIONS: string[] = [
  // v1
  `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    pin_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );
  -- One row per delivery = one row in "Delivery Entry" + the matching row in "Billing Zone".
  CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY NOT NULL,
    sheet TEXT NOT NULL,                          -- 'deliveries'
    data TEXT NOT NULL,                           -- JSON { fieldKey: value }
    created_by INTEGER NOT NULL,
    created_by_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by_name TEXT,
    deleted INTEGER NOT NULL DEFAULT 0,
    sync_status TEXT NOT NULL DEFAULT 'pending',  -- pending | synced
    remote_row INTEGER                            -- sheet row number once synced
  );
  CREATE INDEX IF NOT EXISTS idx_records_sheet ON records(sheet, deleted, created_at);
  -- "Master Lists" tab
  CREATE TABLE IF NOT EXISTS masters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    list TEXT NOT NULL,
    value TEXT NOT NULL,
    extra TEXT NOT NULL DEFAULT '',               -- e.g. default unit for items
    sort INTEGER NOT NULL DEFAULT 0,
    UNIQUE(list, value)
  );
  CREATE TABLE IF NOT EXISTS counters (
    name TEXT PRIMARY KEY NOT NULL,
    value INTEGER NOT NULL
  );
  `,
];

/** Passed to <SQLiteProvider onInit>. Runs pending migrations and seeds first-run data. */
export async function migrateDb(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  const fresh = version === 0;
  while (version < MIGRATIONS.length) {
    await db.execAsync(MIGRATIONS[version]);
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
  if (fresh) await seed(db);
}

async function seed(db: SQLiteDatabase) {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const u of DEMO_USERS) {
      await db.runAsync(
        'INSERT OR IGNORE INTO users (name, username, pin_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
        u.name, u.username, await hashPin(u.username, u.pin), u.role, now,
      );
    }
    for (const [list, values] of Object.entries(SEED_MASTERS)) {
      let i = 0;
      for (const v of values) {
        const [value, extra] = Array.isArray(v) ? v : [v, ''];
        await db.runAsync('INSERT OR IGNORE INTO masters (list, value, extra, sort) VALUES (?, ?, ?, ?)', list, value, extra, i++);
      }
    }
    for (const [i, d] of SEED_DELIVERIES.entries()) {
      await db.runAsync(
        `INSERT INTO records (id, sheet, data, created_by, created_by_name, created_at, updated_at, sync_status, remote_row)
         VALUES (?, 'deliveries', ?, 0, 'Google Sheet', ?, ?, 'synced', ?)`,
        newId(), JSON.stringify(d), `${d.order_date}T00:00:00.000Z`, now, i + 2,
      );
    }
    await db.runAsync(`INSERT OR REPLACE INTO counters (name, value) VALUES ('DEL', ?)`, SEED_DELIVERIES.length);
  });
}
