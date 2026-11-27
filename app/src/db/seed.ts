/**
 * Initial data copied from the Google Sheet (Master Lists + the existing
 * Delivery Entry / Billing Zone rows) so the prototype starts with the same
 * content. Seeded deliveries are marked `synced` because they already exist
 * in the sheet.
 */
import type { MasterListId } from '../config/schema';

export const SEED_MASTERS: Record<MasterListId, (string | [string, string])[]> = {
  offices: [
    'Himalayan Traders Pvt. Ltd.',
    'Everest Corporate Office',
    'Bagmati Suppliers',
    'Kathmandu Valley Mart',
    'Sagarmatha Enterprises',
    'Annapurna Business Hub',
  ],
  items: [
    ['Mineral Water Jar 20L', 'Jar'],
    ['Mineral Water Bottle Box (1L x 12)', 'Box'],
    ['A4 Copy Paper Ream', 'Ream'],
    ['Packaging Tape Roll', 'Roll'],
    ['Thermal Billing Roll', 'Roll'],
    ['Office Sanitation Pack', 'Set'],
    ['Ballpoint Pen Box (50 Pcs)', 'Box'],
  ],
  units: ['Jar', 'Box', 'Ream', 'Roll', 'Set', 'Pcs', 'Kg', 'Ltr'],
  shops: ['New Road Wholesale Store', 'Kalimati Supply Center', 'Balkhu Traders', 'Chabahil General Suppliers', 'Thamel Stationery Hub'],
  delivery_persons: ['Ramesh Thapa', 'Suman Shrestha', 'Bikash Tamang', 'Sunil Gurung'],
  billing_firms: ['Shree Pashupati Enterprises', 'Kathmandu Beverage & Supply Pvt. Ltd.', 'Bagmati Commercial Traders'],
};

type Row = Record<string, string>;
const r = (
  id: string, ch: string, od: string, office: string, person: string, dd: string, item: string, qty: string, unit: string,
  shop: string, drem: string, billed: string, firm: string, billNo: string, billDate: string, rate: string, brem: string,
): Row => ({
  delivery_id: id, chalani_no: ch, order_date: od, order_office: office, ready_for_delivery: 'TRUE', delivery_person: person,
  delivery_date: dd, office_name: office, item_name: item, quantity: qty, unit, purchase_shop: shop, delivery_remarks: drem,
  billed, billing_firm: firm, bill_number: billNo, bill_date: billDate, rate,
  total_amount: String(Number(qty) * Number(rate)), billing_remarks: brem,
});

export const SEED_DELIVERIES: Row[] = [
  r('DEL-001', 'CH-101', '2025-05-10', 'Himalayan Traders Pvt. Ltd.', 'Ramesh Thapa', '2025-05-11', 'Mineral Water Jar 20L', '50', 'Jar', 'Kalimati Supply Center', 'मुख्य गोदाममा बुझाएको (Delivered to main godown)', 'TRUE', 'Shree Pashupati Enterprises', 'INV-2081-014', '2025-05-11', '50', 'बिल भुक्तानी प्रक्रियामा (Bill in payment process)'),
  r('DEL-002', 'CH-102', '2025-05-11', 'Everest Corporate Office', 'Suman Shrestha', '2025-05-12', 'A4 Copy Paper Ream', '20', 'Ream', 'New Road Wholesale Store', 'दोस्रो तल्ला प्रशासन शाखा (2nd floor admin section)', 'TRUE', 'Kathmandu Beverage & Supply Pvt. Ltd.', 'INV-2081-015', '2025-05-12', '520', 'आधिकारिक बिल जारी भइसकेको (Official bill issued)'),
  r('DEL-003', 'CH-103', '2025-05-12', 'Bagmati Suppliers', 'Bikash Tamang', '2025-05-13', 'Packaging Tape Roll', '40', 'Roll', 'Balkhu Traders', 'सुरक्षित प्याकिङ सहित बुझाएको (Delivered with safe packing)', 'TRUE', 'Bagmati Commercial Traders', 'INV-2081-016', '2025-05-13', '120', 'चेक मार्फत भुक्तानी हुने (Payment via cheque)'),
  r('DEL-004', 'CH-104', '2025-05-13', 'Kathmandu Valley Mart', 'Ramesh Thapa', '2025-05-14', 'Mineral Water Bottle Box (1L x 12)', '35', 'Box', 'Kalimati Supply Center', 'रिसेप्सन काउन्टरमा प्राप्त (Received at reception counter)', 'TRUE', 'Shree Pashupati Enterprises', 'INV-2081-017', '2025-05-14', '240', 'नगद भुक्तानी प्राप्त (Cash payment received)'),
  r('DEL-005', 'CH-105', '2025-05-15', 'Sagarmatha Enterprises', 'Suman Shrestha', '2025-05-15', 'Thermal Billing Roll', '60', 'Roll', 'Thamel Stationery Hub', 'शाखा प्रमुखलाई हस्तान्तरण (Handed over to branch chief)', 'FALSE', '', '', '', '85', 'बिल तयार गर्न बाँकी (Bill pending preparation)'),
  r('DEL-006', 'CH-106', '2025-05-16', 'Himalayan Traders Pvt. Ltd.', 'Sunil Gurung', '2025-05-16', 'Office Sanitation Pack', '15', 'Set', 'Chabahil General Suppliers', 'स्टोर किपरले चेकजाँच गरी बुझेको (Storekeeper verified)', 'FALSE', '', '', '', '450', 'दर प्रमाणीकरण हुँदै (Rate verification in progress)'),
  r('DEL-007', 'CH-107', '2025-05-17', 'Everest Corporate Office', 'Bikash Tamang', '2025-05-17', 'Ballpoint Pen Box (50 Pcs)', '10', 'Box', 'New Road Wholesale Store', 'सामान्य प्रशासनमा डेलिभरी (Delivered to general admin)', 'FALSE', '', '', '', '300', 'चलानी रुजु बाँकी (Chalani verification pending)'),
];

export const DEMO_USERS: { name: string; username: string; role: string; pin: string }[] = [
  { name: 'Owner', username: 'admin', role: 'admin', pin: '1234' },
  { name: 'Order Desk', username: 'order', role: 'order', pin: '1111' },
  // name matches a Delivery Person in Master Lists so "My deliveries" works
  { name: 'Ramesh Thapa', username: 'ramesh', role: 'delivery', pin: '1111' },
  { name: 'Accountant', username: 'accountant', role: 'accountant', pin: '1111' },
];
