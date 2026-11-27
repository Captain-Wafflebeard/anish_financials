import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { SHEET_TABS, type TabId } from '../config/schema';
import type { DataStore } from '../db/store';
import { headerRow, toTabRow } from './googleSheets';

const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export async function buildCsv(store: DataStore, tab: TabId) {
  const rows = (await store.listRecords('deliveries')).reverse(); // oldest first, like the sheet
  return [headerRow(tab), ...rows.map((r) => toTabRow(r, tab))].map((r) => r.map(esc).join(',')).join('\n');
}

/** Exports a tab as CSV in the exact column order of the Google Sheet and opens the share sheet. */
export async function exportCsv(store: DataStore, tab: TabId) {
  const csv = '﻿' + (await buildCsv(store, tab)); // BOM so Excel shows Nepali correctly
  const name = `${SHEET_TABS[tab].tabName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: name });
}
