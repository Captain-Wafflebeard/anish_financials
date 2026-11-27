# anish_financials

A mobile app for entering data into the **Delivery & Billing** Google Sheet from a phone,
so nobody has to fight the Google Sheets mobile UI.

> **Prototype 1:** data is stored on the phone in **SQLite**. The Google Sheet becomes the
> backend in the next phase. Only `app/src/sync/googleSheets.ts` needs to change for that.

| Login | Order desk home | New entry | Delivery (view-only order) | Billing | Owner dashboard |
|---|---|---|---|---|---|
| ![](docs/screenshots/01-login.png) | ![](docs/screenshots/02-home-order.png) | ![](docs/screenshots/05-new-entry-filled.png) | ![](docs/screenshots/08-delivery-form.png) | ![](docs/screenshots/10-billing-form.png) | ![](docs/screenshots/12-dashboard.png) |

## How it maps to the Google Sheet

Source sheet: `1qYMgc1xVOfGXIWokaE0Yl7bDrtG1g_lcaWw1RJNF-2Y`

| Sheet tab | In the app |
|---|---|
| **Delivery Entry** | *Delivery Entry* list + entry form (order + delivery sections) |
| **Billing Zone** | *Billing Zone* list + billing section of the same entry |
| **Owner Dashboard** | *Owner Dashboard*: same 4 KPIs, office filter, master records |
| **Master Lists** | *Master Lists* screen: offices, items (with default unit), units, shops, delivery persons, billing firms |

One delivery (`DEL-001` …) is one record holding every column of both its Delivery Entry
row and its Billing Zone row. The column headers (the Nepali + English text) and the
column order are defined in **`app/src/config/schema.ts`**. That file is the only place
to edit if the sheet changes.

## Roles: who fills what

| Role | Fills | Sees |
|---|---|---|
| **Owner / Admin** | everything; manages Master Lists & users | all screens, dashboard |
| **Order Desk** | Order section: chalani no., order date, order office, item, qty, unit, purchase shop, *Ready for delivery?* | Delivery Entry (no rates/amounts) |
| **Delivery** | Delivery section: delivery person, delivery date, office name, delivery remarks | Delivery Entry; "Ready" filter first, plus "Mine" |
| **Accountant / Billing** | Billing section: billed?, billing firm, bill no., bill date, rate (total is auto = qty × rate), billing remarks | Billing Zone (pending / billed), dashboard |

The workflow is **New → Ready → Delivered (bill pending) → Billed**, and each role's home
screen shows its own to-do count.

The demo logins are seeded on first launch. Change the PINs under *Users & Roles*.

| username | PIN | role |
|---|---|---|
| admin | 1234 | Owner |
| order | 1111 | Order Desk |
| ramesh | 1111 | Delivery (named after a Delivery Person in Master Lists) |
| accountant | 1111 | Accountant |

## Run it

```bash
cd app
npm install
npx expo start
```

Scan the QR code with **Expo Go** (Android/iOS), or press `w` for the browser.

## Project layout

```
app/src/
  config/schema.ts      columns, sections, tabs, roles  ← edit to match the sheet
  db/database.ts        SQLite tables + migrations
  db/seed.ts            master lists + the 7 existing rows copied from the sheet
  db/store.ts           DataStore interface + SqliteStore implementation
  sync/googleSheets.ts  Google Sheets sync (stub + plan)
  sync/exportCsv.ts     CSV export in exact sheet column order
  app/                  screens (expo-router)
```

## Next phase: Google Sheets as the backend

The plan is written at the top of `app/src/sync/googleSheets.ts`. The recommended route is a
small Google Apps Script web app bound to the sheet, which the phones POST pending records
to. That keeps Google credentials off the phones. Until then, *Owner Dashboard → Export
CSV* produces files with the exact columns of the *Delivery Entry* and *Billing Zone* tabs.
