/**
 * Data access layer. Screens only talk to the `DataStore` interface, so the
 * SQLite implementation below can be swapped for (or wrapped by) a Google
 * Sheets implementation later without touching the UI.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { hashPin, newId } from '../lib/crypto';

export type RowData = Record<string, string>;

export interface SheetRecord {
  id: string;
  sheet: string;
  data: RowData;
  createdBy: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: 'pending' | 'synced';
  remoteRow: number | null;
}

export interface User {
  id: number;
  name: string;
  username: string;
  role: string;
  active: boolean;
}

export interface MasterItem {
  id: number;
  list: string;
  value: string;
  extra: string;
}

export interface DataStore {
  listRecords(sheet: string, opts?: { createdBy?: number; search?: string }): Promise<SheetRecord[]>;
  getRecord(id: string): Promise<SheetRecord | null>;
  addRecord(sheet: string, data: RowData, user: User): Promise<SheetRecord>;
  updateRecord(id: string, data: RowData, user: User): Promise<void>;
  deleteRecord(id: string): Promise<void>;
  nextNumber(counter: string): Promise<number>;
  pendingSyncCount(): Promise<number>;
  pendingRecords(): Promise<SheetRecord[]>;
  markSynced(id: string, remoteRow: number | null): Promise<void>;

  listMaster(list: string): Promise<MasterItem[]>;
  addMaster(list: string, value: string, extra?: string): Promise<void>;
  updateMaster(id: number, value: string, extra?: string): Promise<void>;
  deleteMaster(id: number): Promise<void>;

  login(username: string, pin: string): Promise<User | null>;
  listUsers(): Promise<User[]>;
  addUser(u: { name: string; username: string; role: string; pin: string }): Promise<void>;
  updateUser(id: number, u: { name?: string; role?: string; active?: boolean; pin?: string }): Promise<void>;
}

interface RecordRow {
  id: string;
  sheet: string;
  data: string;
  created_by: number;
  created_by_name: string;
  created_at: string;
  updated_at: string;
  sync_status: 'pending' | 'synced';
  remote_row: number | null;
}

interface UserRow {
  id: number;
  name: string;
  username: string;
  role: string;
  active: number;
  pin_hash: string;
}

const toRecord = (r: RecordRow): SheetRecord => ({
  id: r.id,
  sheet: r.sheet,
  data: JSON.parse(r.data),
  createdBy: r.created_by,
  createdByName: r.created_by_name,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  syncStatus: r.sync_status,
  remoteRow: r.remote_row,
});

const toUser = (r: UserRow): User => ({ id: r.id, name: r.name, username: r.username, role: r.role, active: !!r.active });

export class SqliteStore implements DataStore {
  constructor(private db: SQLiteDatabase) {}

  async listRecords(sheet: string, opts: { createdBy?: number; search?: string } = {}) {
    const where = ['sheet = ?', 'deleted = 0'];
    const params: (string | number)[] = [sheet];
    if (opts.createdBy != null) {
      where.push('created_by = ?');
      params.push(opts.createdBy);
    }
    if (opts.search?.trim()) {
      where.push('data LIKE ?');
      params.push(`%${opts.search.trim()}%`);
    }
    const rows = await this.db.getAllAsync<RecordRow>(
      `SELECT * FROM records WHERE ${where.join(' AND ')} ORDER BY created_at DESC`,
      params,
    );
    return rows.map(toRecord);
  }

  async getRecord(id: string) {
    const r = await this.db.getFirstAsync<RecordRow>('SELECT * FROM records WHERE id = ?', id);
    return r ? toRecord(r) : null;
  }

  async addRecord(sheet: string, data: RowData, user: User) {
    const now = new Date().toISOString();
    const id = newId();
    await this.db.runAsync(
      `INSERT INTO records (id, sheet, data, created_by, created_by_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      sheet,
      JSON.stringify(data),
      user.id,
      user.name,
      now,
      now,
    );
    return (await this.getRecord(id))!;
  }

  async updateRecord(id: string, data: RowData, user: User) {
    await this.db.runAsync(
      `UPDATE records SET data = ?, updated_at = ?, updated_by_name = ?, sync_status = 'pending' WHERE id = ?`,
      JSON.stringify(data),
      new Date().toISOString(),
      user.name,
      id,
    );
  }

  async deleteRecord(id: string) {
    // soft delete so the sync layer can also remove/mark the row in Google Sheets
    await this.db.runAsync(
      `UPDATE records SET deleted = 1, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
      new Date().toISOString(),
      id,
    );
  }

  async nextNumber(counter: string) {
    let value = 0;
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync(
        `INSERT INTO counters (name, value) VALUES (?, 1)
         ON CONFLICT(name) DO UPDATE SET value = value + 1`,
        counter,
      );
      const r = await this.db.getFirstAsync<{ value: number }>('SELECT value FROM counters WHERE name = ?', counter);
      value = r?.value ?? 1;
    });
    return value;
  }

  async pendingSyncCount() {
    const r = await this.db.getFirstAsync<{ c: number }>(`SELECT COUNT(*) AS c FROM records WHERE sync_status = 'pending'`);
    return r?.c ?? 0;
  }

  async pendingRecords() {
    const rows = await this.db.getAllAsync<RecordRow>(
      `SELECT * FROM records WHERE sync_status = 'pending' ORDER BY created_at ASC`,
    );
    return rows.map(toRecord);
  }

  async markSynced(id: string, remoteRow: number | null) {
    await this.db.runAsync(`UPDATE records SET sync_status = 'synced', remote_row = ? WHERE id = ?`, remoteRow, id);
  }

  async listMaster(list: string) {
    return this.db.getAllAsync<MasterItem>('SELECT id, list, value, extra FROM masters WHERE list = ? ORDER BY sort, value', list);
  }

  async addMaster(list: string, value: string, extra = '') {
    const r = await this.db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort) AS m FROM masters WHERE list = ?', list);
    await this.db.runAsync(
      'INSERT OR IGNORE INTO masters (list, value, extra, sort) VALUES (?, ?, ?, ?)',
      list, value.trim(), extra.trim(), (r?.m ?? 0) + 1,
    );
  }

  async updateMaster(id: number, value: string, extra = '') {
    await this.db.runAsync('UPDATE masters SET value = ?, extra = ? WHERE id = ?', value.trim(), extra.trim(), id);
  }

  async deleteMaster(id: number) {
    await this.db.runAsync('DELETE FROM masters WHERE id = ?', id);
  }

  async login(username: string, pin: string) {
    const r = await this.db.getFirstAsync<UserRow>('SELECT * FROM users WHERE username = ? AND active = 1', username.trim());
    if (!r) return null;
    return r.pin_hash === (await hashPin(r.username, pin)) ? toUser(r) : null;
  }

  async listUsers() {
    const rows = await this.db.getAllAsync<UserRow>('SELECT * FROM users ORDER BY active DESC, name');
    return rows.map(toUser);
  }

  async addUser(u: { name: string; username: string; role: string; pin: string }) {
    await this.db.runAsync(
      'INSERT INTO users (name, username, pin_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
      u.name.trim(),
      u.username.trim(),
      await hashPin(u.username.trim(), u.pin),
      u.role,
      new Date().toISOString(),
    );
  }

  async updateUser(id: number, u: { name?: string; role?: string; active?: boolean; pin?: string }) {
    const cur = await this.db.getFirstAsync<UserRow>('SELECT * FROM users WHERE id = ?', id);
    if (!cur) return;
    await this.db.runAsync(
      'UPDATE users SET name = ?, role = ?, active = ?, pin_hash = ? WHERE id = ?',
      u.name ?? cur.name,
      u.role ?? cur.role,
      u.active === undefined ? cur.active : u.active ? 1 : 0,
      u.pin ? await hashPin(cur.username, u.pin) : cur.pin_hash,
      id,
    );
  }
}
