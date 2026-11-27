/**
 * Google Sheets sync — PLACEHOLDER for the next phase.
 *
 * Target spreadsheet: https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>
 *
 * How it will work:
 *  1. Google Cloud project → enable "Google Sheets API".
 *  2. Recommended: a tiny backend (Google Apps Script web app bound to the
 *     sheet, or a Cloud Function with a service account) that the phone POSTs
 *     records to. No Google credentials live on the phones and the app's own
 *     login/roles still apply. Alternative: Google Sign-In on the device with
 *     the https://www.googleapis.com/auth/spreadsheets scope.
 *  3. For every record with sync_status = 'pending':
 *       - new delivery  → values.append to "Delivery Entry" with toTabRow(r,'delivery_entry')
 *       - billing info  → write billing columns (J–P) of the "Billing Zone" row
 *                         whose column A equals the Delivery ID
 *       - edits         → values.update on the stored remote_row
 *     then store.markSynced(id, row).
 *  4. Pull: read "Master Lists" and both tabs back down so every phone sees
 *     the same data (replace SqliteStore list methods with cached remote data).
 *
 * OPEN QUESTION for the owner: if "Billing Zone" columns A–I (and Delivery
 * Entry "Billed?") are formulas in the sheet, the sync must only write the
 * billing columns there. Check the sheet before wiring this up.
 */
import { FIELDS, SHEET_TABS, type TabId } from '../config/schema';
import type { DataStore, SheetRecord } from '../db/store';

export const SPREADSHEET_ID = '1qYMgc1xVOfGXIWokaE0Yl7bDrtG1g_lcaWw1RJNF-2Y';

export const headerRow = (tab: TabId) => SHEET_TABS[tab].columns.map((k) => FIELDS[k].label);

export const toTabRow = (r: SheetRecord, tab: TabId) => SHEET_TABS[tab].columns.map((k) => r.data[k] ?? '');

export interface SyncResult {
  synced: number;
  failed: number;
  message: string;
}

export async function syncToGoogleSheets(store: DataStore): Promise<SyncResult> {
  const pending = await store.pendingRecords();
  // TODO: replace with real Sheets API calls (see plan above).
  return {
    synced: 0,
    failed: 0,
    message:
      `${pending.length} entr${pending.length === 1 ? 'y is' : 'ies are'} saved on this phone and waiting.\n\n` +
      'Google Sheets sync is not connected in this prototype yet. Use "Export CSV" on the dashboard to copy data into the sheet for now.',
  };
}
