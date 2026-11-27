/**
 * SINGLE SOURCE OF TRUTH for the app's data model.
 *
 * Mirrors the Google Sheet
 *   https://docs.google.com/spreadsheets/d/1qYMgc1xVOfGXIWokaE0Yl7bDrtG1g_lcaWw1RJNF-2Y
 * which has these tabs:
 *   - Delivery Entry   (gid 456587922)  – one row per delivery (chalani)
 *   - Billing Zone     (gid 92501679)   – the same deliveries + billing columns
 *   - Owner Dashboard  (gid 0)          – KPIs, read only
 *   - Master Lists     (gid 1717911239) – dropdown values
 *
 * In the app, one "delivery" record holds every column of both the Delivery
 * Entry and Billing Zone rows (they share the Delivery ID). Each field belongs
 * to a SECTION, and each role may edit only certain sections, so:
 *   Order desk -> fills the order part, Delivery person -> the delivery part,
 *   Accountant -> the billing part, Owner -> everything.
 *
 * `label` is the EXACT header text of the column in Google Sheets.
 */

export type FieldType =
  | 'text'
  | 'multiline'
  | 'number'
  | 'currency'
  | 'date'
  | 'checkbox' // stored as "TRUE" / "FALSE" like Google Sheets checkboxes
  | 'master' // pick from a Master List
  | 'autonumber' // DEL-001
  | 'computed';

export type SectionId = 'order' | 'delivery' | 'billing';

export const SECTIONS: Record<SectionId, { title: string; icon: string; color: string }> = {
  order: { title: 'अर्डर विवरण (Order Details)', icon: '🧾', color: '#2563eb' },
  delivery: { title: 'डेलिभरी विवरण (Delivery Details)', icon: '🚚', color: '#ea580c' },
  billing: { title: 'बिलिङ विवरण (Billing Details)', icon: '💰', color: '#16a34a' },
};

export type MasterListId = 'offices' | 'items' | 'units' | 'shops' | 'delivery_persons' | 'billing_firms';

export const MASTER_LISTS: Record<MasterListId, { label: string; extraLabel?: string }> = {
  offices: { label: 'अफिस / पार्टीको नाम (Office / Party Name)' },
  items: { label: 'सामानको नाम (Item Name)', extraLabel: 'पूर्वनिर्धारित एकाइ (Default Unit)' },
  units: { label: 'एकाइ (Unit)' },
  shops: { label: 'किनेको पसल (Purchase Shop)' },
  delivery_persons: { label: 'डेलिभरी गर्ने व्यक्ति (Delivery Person)' },
  billing_firms: { label: 'बिल बनाउने फर्म (Billing Firm)' },
};

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  section: SectionId;
  required?: boolean;
  master?: MasterListId;
  prefix?: string;
  compute?: (v: Record<string, string>) => number;
  default?: 'today' | 'TRUE' | 'FALSE';
}

export const num = (s: string | undefined) => {
  const n = parseFloat((s ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const F = (f: FieldDef) => f;

export const FIELDS = {
  delivery_id: F({ key: 'delivery_id', label: 'डेलिभरी आईडी (Delivery ID)', type: 'autonumber', prefix: 'DEL', section: 'order' }),
  chalani_no: F({ key: 'chalani_no', label: 'चलानी नम्बर (Chalani Number)', type: 'text', section: 'order', required: true }),
  order_date: F({ key: 'order_date', label: 'अर्डर मिति (Order Date)', type: 'date', section: 'order', required: true, default: 'today' }),
  order_office: F({ key: 'order_office', label: 'अर्डर गर्ने अफिस (Order Office)', type: 'master', master: 'offices', section: 'order', required: true }),
  item_name: F({ key: 'item_name', label: 'सामानको नाम (Item Name)', type: 'master', master: 'items', section: 'order', required: true }),
  quantity: F({ key: 'quantity', label: 'परिमाण (Quantity)', type: 'number', section: 'order', required: true }),
  unit: F({ key: 'unit', label: 'एकाइ (Unit)', type: 'master', master: 'units', section: 'order', required: true }),
  purchase_shop: F({ key: 'purchase_shop', label: 'किनेको पसल (Purchase Shop)', type: 'master', master: 'shops', section: 'order' }),
  ready_for_delivery: F({ key: 'ready_for_delivery', label: 'डेलिभरीको लागि तयार? (Ready for Delivery?)', type: 'checkbox', section: 'order', default: 'FALSE' }),

  delivery_person: F({ key: 'delivery_person', label: 'डेलिभरी गर्ने व्यक्ति (Delivery Person)', type: 'master', master: 'delivery_persons', section: 'delivery', required: true }),
  delivery_date: F({ key: 'delivery_date', label: 'डेलिभरी मिति (Delivery Date)', type: 'date', section: 'delivery', required: true, default: 'today' }),
  office_name: F({ key: 'office_name', label: 'अफिसको नाम (Office Name)', type: 'master', master: 'offices', section: 'delivery', required: true }),
  delivery_remarks: F({ key: 'delivery_remarks', label: 'डेलिभरी कैफियत (Delivery Remarks)', type: 'multiline', section: 'delivery' }),

  billed: F({ key: 'billed', label: 'बिल बनेको? (Billed?)', type: 'checkbox', section: 'billing', default: 'FALSE' }),
  billing_firm: F({ key: 'billing_firm', label: 'बिल बनाउने फर्म (Billing Firm)', type: 'master', master: 'billing_firms', section: 'billing' }),
  bill_number: F({ key: 'bill_number', label: 'बिल नम्बर (Bill Number)', type: 'text', section: 'billing' }),
  bill_date: F({ key: 'bill_date', label: 'बिल मिति (Bill Date)', type: 'date', section: 'billing' }),
  rate: F({ key: 'rate', label: 'प्रति एकाइ दर रु. (Rate)', type: 'currency', section: 'billing', required: true }),
  total_amount: F({
    key: 'total_amount',
    label: 'जम्मा रकम रु. (Total Amount)',
    type: 'computed',
    section: 'billing',
    compute: (v) => Math.round(num(v.quantity) * num(v.rate) * 100) / 100,
  }),
  billing_remarks: F({ key: 'billing_remarks', label: 'बिल सम्बन्धी कैफियत (Billing Remarks)', type: 'multiline', section: 'billing' }),
} satisfies Record<string, FieldDef>;

export type FieldKey = keyof typeof FIELDS;
export const ALL_FIELDS: FieldDef[] = Object.values(FIELDS);

/** Fields in the order the entry form shows them, per section. */
export const FORM_LAYOUT: Record<SectionId, FieldKey[]> = {
  order: ['delivery_id', 'chalani_no', 'order_date', 'order_office', 'item_name', 'quantity', 'unit', 'purchase_shop', 'ready_for_delivery'],
  delivery: ['delivery_person', 'delivery_date', 'office_name', 'delivery_remarks'],
  billing: ['billed', 'billing_firm', 'bill_number', 'bill_date', 'rate', 'total_amount', 'billing_remarks'],
};

/** Google Sheets tabs and their columns, left to right (A, B, C …). */
export const SHEET_TABS = {
  delivery_entry: {
    tabName: 'Delivery Entry',
    gid: 456587922,
    columns: [
      'delivery_id', 'chalani_no', 'order_date', 'order_office', 'ready_for_delivery', 'delivery_person', 'delivery_date',
      'office_name', 'item_name', 'quantity', 'unit', 'purchase_shop', 'delivery_remarks', 'billed',
    ] as FieldKey[],
  },
  billing_zone: {
    tabName: 'Billing Zone',
    gid: 92501679,
    columns: [
      'delivery_id', 'delivery_date', 'delivery_person', 'office_name', 'item_name', 'quantity', 'unit', 'purchase_shop',
      'delivery_remarks', 'billed', 'billing_firm', 'bill_number', 'bill_date', 'rate', 'total_amount', 'billing_remarks',
    ] as FieldKey[],
  },
} as const;
export type TabId = keyof typeof SHEET_TABS;

/* ------------------------------------------------------------------ */
/* Roles                                                               */
/* ------------------------------------------------------------------ */

export type RoleId = 'admin' | 'order' | 'delivery' | 'accountant';
export type ScreenId = 'deliveries' | 'billing' | 'dashboard' | 'masters' | 'users';

export interface RoleDef {
  id: RoleId;
  label: string;
  description: string;
  canCreate: boolean; // can add new delivery entries
  edit: SectionId[]; // sections this role may fill/change
  screens: ScreenId[];
  canDelete?: boolean;
}

export const ROLES: RoleDef[] = [
  {
    id: 'admin',
    label: 'मालिक (Owner / Admin)',
    description: 'Sees everything, edits everything, manages lists and users',
    canCreate: true,
    canDelete: true,
    edit: ['order', 'delivery', 'billing'],
    screens: ['dashboard', 'deliveries', 'billing', 'masters', 'users'],
  },
  {
    id: 'order',
    label: 'अर्डर डेस्क (Order Desk)',
    description: 'Registers new orders / chalani and marks them ready for delivery',
    canCreate: true,
    edit: ['order'],
    screens: ['deliveries'],
  },
  {
    id: 'delivery',
    label: 'डेलिभरी (Delivery)',
    description: 'Delivers ready orders and records delivery details',
    canCreate: false,
    edit: ['delivery'],
    screens: ['deliveries'],
  },
  {
    id: 'accountant',
    label: 'लेखापाल (Accountant / Billing)',
    description: 'Makes bills for delivered items',
    canCreate: false,
    edit: ['billing'],
    screens: ['billing', 'dashboard'],
  },
];

export const getRole = (id: string) => ROLES.find((r) => r.id === id) ?? ROLES[1];
export const canEdit = (role: string, section: SectionId) => getRole(role).edit.includes(section);

/* ------------------------------------------------------------------ */
/* Record status helpers (same logic as the Owner Dashboard KPIs)      */
/* ------------------------------------------------------------------ */

export const isTrue = (v?: string) => (v ?? '').toUpperCase() === 'TRUE';
export const isDelivered = (d: Record<string, string>) => !!d.delivery_date && !!d.delivery_person;
export const isBilled = (d: Record<string, string>) => isTrue(d.billed);

export function statusOf(d: Record<string, string>): { label: string; color: string } {
  if (isBilled(d)) return { label: 'बिल भयो (Billed)', color: '#16a34a' };
  if (isDelivered(d)) return { label: 'बिल बाँकी (Bill Pending)', color: '#ca8a04' };
  if (isTrue(d.ready_for_delivery)) return { label: 'डेलिभरी तयार (Ready)', color: '#ea580c' };
  return { label: 'नयाँ अर्डर (New)', color: '#2563eb' };
}

/** "नेपाली (English)" -> { np, en } for two-line labels */
export function splitLabel(label: string) {
  const m = label.match(/^(.*?)\s*\((.*)\)\s*$/);
  return m ? { np: m[1], en: m[2] } : { np: label, en: '' };
}
