# Security Specification & Dirty Dozen Payloads

## Data Invariants
1. **Default Deny**: All unmatched paths deny reads and writes.
2. **Admin Isolation**: Only verified bootstrapped admin (`jrnabil570@gmail.com` with `email_verified == true`) or `/admins/{uid}` documents may list, create, or delete `/licenses`, manage `/admins`, or update `/appConfig/public`.
3. **Zero Enumeration of Licenses**: `allow list` on `/licenses` is restricted strictly to admins; single-doc `get` requires a verified user and a valid 64-char SHA-256 document ID.
4. **Immutable License Terms**: Non-admin users may never modify `key`, `unit`, `amount`, `durationMs`, `extraMs`, `maxDevices`, `blocked`, `blockedUntilMs`, or `createdAt`, and cannot unban or extend an already-activated key.
5. **Strict Device & UID Bounds**: `usedDevices` and `boundUids` are capped (`<= 50`), non-admins cannot remove prior devices, and `usedDevices.size()` cannot exceed `maxDevices`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.

## Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on License**: `{ ..., isAdmin: true }` -> Rejected by `hasOnly(...)`.
2. **Spoofed Unverified Admin Email**: `auth.token = { email: 'jrnabil570@gmail.com', email_verified: false }` -> Rejected by `email_verified == true`.
3. **Unauthenticated List on `/licenses`**: `list /licenses` with `auth == null` -> Rejected by `isAdmin()`.
4. **Non-Admin List Scraping on `/licenses`**: `list /licenses` with normal verified user -> Rejected by `isAdmin()`.
5. **Self-Unblock Attack**: User updates `blocked: false` on a blocked key -> Rejected by `!existing().blocked` and `affectedKeys().hasOnly(...)`.
6. **Expiry Extension Attack**: User updates `expiresAtMs` on an active key -> Rejected because `expiresAtMs` must remain unchanged once activated.
7. **Device Slot Bypass**: User appends a 2nd HWID when `maxDevices == 1` -> Rejected by `incoming().usedDevices.size() <= existing().maxDevices`.
8. **Device Wipe Attack**: User replaces `usedDevices` with `['new-hwid']` removing existing HWID -> Rejected by `incoming().usedDevices.size() >= existing().usedDevices.size()` and `ownerUid` check.
9. **ID Poisoning**: `get /licenses/invalid..id` or 1.5KB string -> Rejected by `isValidKeyHash(licenseId)`.
10. **Forged Timestamp**: Create/update with client timestamp `createdAt != request.time` -> Rejected by `incoming().createdAt == request.time`.
11. **Public Config Tampering**: Non-admin attempts `update /appConfig/public` -> Rejected by `isAdmin()`.
12. **Self-Admin Escalation**: User creates `/admins/{uid}` -> Rejected by `isBootstrappedAdmin()`.
