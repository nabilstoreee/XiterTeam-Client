// Dirty Dozen security assertions against firestore.rules
export const DIRTY_DOZEN_SPECS = [
  { name: 'Shadow Field Injection on License', path: '/licenses/<sha256>', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed Unverified Admin Email', path: '/licenses', op: 'list', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated List on Licenses', path: '/licenses', op: 'list', expected: 'PERMISSION_DENIED' },
  { name: 'Non-Admin List Scraping on Licenses', path: '/licenses', op: 'list', expected: 'PERMISSION_DENIED' },
  { name: 'Self-Unblock Attack', path: '/licenses/<sha256>', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Expiry Extension Attack', path: '/licenses/<sha256>', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Device Slot Bypass', path: '/licenses/<sha256>', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Device Wipe Attack', path: '/licenses/<sha256>', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning', path: '/licenses/invalid..id', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'Forged Timestamp', path: '/licenses/<sha256>', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Public Config Tampering', path: '/appConfig/public', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Self-Admin Escalation', path: '/admins/<uid>', op: 'create', expected: 'PERMISSION_DENIED' },
];
