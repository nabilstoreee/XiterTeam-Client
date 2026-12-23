import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export type DurationUnit = 'hour' | 'day' | 'week' | 'month' | 'year' | 'permanent';

export interface LinksConfig {
  group: string;
  channel: string;
  getKey: string;
}

export interface AppInfoConfig {
  version: string;
  release: string;
}

export interface DetailsInfoConfig {
  youtube: string;
  teleGroup: string;
  teleChannel: string;
  developer: string;
}

export type FloatMenuTab = string;
export type FloatMenuTabIcon = 'crosshair' | 'user' | 'eye' | 'wind' | 'star' | 'bolt' | 'shield' | 'wrench' | 'flame' | 'skull' | 'globe' | 'layers';
export type FloatMenuSection = 'top' | 'bottom';
export type FloatMenuControlType = 'checkbox' | 'slider' | 'select';
export type FloatMenuShape = 'square' | 'circle';
export type FloatButtonStyle = 'classic' | 'switch';

export interface FloatingMenuTabDTO {
  id: string;
  label: string;
  title: string;
  icon: FloatMenuTabIcon;
  order: number;
}

export interface FloatingMenuItemDTO {
  id: string;
  key: string;
  tab: FloatMenuTab;
  section: FloatMenuSection;
  type: FloatMenuControlType;
  label: string;
  shape: FloatMenuShape;
  min: number;
  max: number;
  step: number;
  defaultValue: string;
  options: string[];
  order: number;
}

export interface LicenseRecordDTO {
  id: string;
  key: string;
  note: string;
  unit: DurationUnit;
  amount: number;
  durationMs: number | null;
  extraMs: number;
  maxDevices: number | null;
  usedDevices: string[];
  usedDevicesCount: number;
  boundUids: string[];
  ownerUid: string | null;
  activateOnFirstLogin: boolean;
  autoStartAt: number | null;
  autoActivated: boolean;
  createdAt: number;
  activatedAt: number | null;
  expiresAt: number | null;
  blocked: boolean;
  blockedAt: number | null;
  blockedUntil: number | null;
  blockReason: string;
  blockUnit?: DurationUnit;
  blockAmount?: number;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const ADMIN_AUTH_EMAIL = 'admin@xiterteam.app';
const AUTO_START_IDLE_MS = 2.5 * 86_400_000;

const UNIT_MS: Record<Exclude<DurationUnit, 'permanent'>, number> = {
  hour: 3_600_000,
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 30 * 86_400_000,
  year: 365 * 86_400_000,
};

const VALID_UNITS = new Set<DurationUnit>(['hour', 'day', 'week', 'month', 'year', 'permanent']);

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
let sessionAdminKeyHash: string | null = null;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let authInitialized = false;
let currentAuthUser: User | null = auth.currentUser;
const authReadyPromise = new Promise<User | null>((resolve) => {
  const unsub = onAuthStateChanged(auth, (user) => {
    currentAuthUser = user;
    if (!authInitialized) {
      authInitialized = true;
      resolve(user);
    }
  });
  void unsub;
});

async function waitForAuthReady(): Promise<User | null> {
  if (authInitialized) return currentAuthUser;
  return Promise.race([
    authReadyPromise,
    new Promise<User | null>((resolve) => {
      setTimeout(() => resolve(auth.currentUser), 5000);
    }),
  ]);
}

async function hashKey(rawKey: string): Promise<string> {
  const normalized = rawKey.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function computeAutoStartAt(createdAt: number): number {
  const afterWait = new Date(createdAt + AUTO_START_IDLE_MS);
  const isMidnight =
    afterWait.getHours() === 0 &&
    afterWait.getMinutes() === 0 &&
    afterWait.getSeconds() === 0 &&
    afterWait.getMilliseconds() === 0;
  if (!isMidnight) {
    afterWait.setHours(0, 0, 0, 0);
    afterWait.setDate(afterWait.getDate() + 1);
  }
  return afterWait.getTime();
}

function generateRandomKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chunk = (len: number): string => {
    let out = '';
    const bytes = crypto.getRandomValues(new Uint8Array(len));
    for (let i = 0; i < len; i += 1) {
      out += chars[bytes[i] % chars.length];
    }
    return out;
  };
  return `XiterTeam-Client-${chunk(4)}-${chunk(4)}`;
}

function sanitizeExternalUrl(raw: unknown): { ok: boolean; value: string } {
  if (typeof raw !== 'string') return { ok: false, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > 300) return { ok: false, value: '' };
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, value: '' };
    }
    return { ok: true, value: u.toString() };
  } catch {
    return { ok: false, value: '' };
  }
}

function mapDocToRecord(id: string, data: Record<string, unknown>): LicenseRecordDTO {
  const usedDevices = Array.isArray(data.usedDevices)
    ? data.usedDevices.filter((x): x is string => typeof x === 'string')
    : [];
  const boundUids = Array.isArray(data.boundUids)
    ? data.boundUids.filter((x): x is string => typeof x === 'string')
    : [];
  return {
    id,
    key: typeof data.key === 'string' ? data.key : '',
    note: typeof data.note === 'string' ? data.note : '',
    unit: (VALID_UNITS.has(data.unit as DurationUnit) ? data.unit : 'day') as DurationUnit,
    amount: typeof data.amount === 'number' ? data.amount : 1,
    durationMs: typeof data.durationMs === 'number' ? data.durationMs : null,
    extraMs: typeof data.extraMs === 'number' ? data.extraMs : 0,
    maxDevices: typeof data.maxDevices === 'number' ? data.maxDevices : null,
    usedDevices,
    usedDevicesCount: usedDevices.length,
    boundUids,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : null,
    activateOnFirstLogin: Boolean(data.activateOnFirstLogin),
    autoStartAt: typeof data.autoStartAtMs === 'number' ? data.autoStartAtMs : null,
    autoActivated: Boolean(data.autoActivated),
    createdAt: typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now(),
    activatedAt: typeof data.activatedAtMs === 'number' ? data.activatedAtMs : null,
    expiresAt: typeof data.expiresAtMs === 'number' ? data.expiresAtMs : null,
    blocked: Boolean(data.blocked),
    blockedAt: typeof data.blockedAtMs === 'number' ? data.blockedAtMs : null,
    blockedUntil: typeof data.blockedUntilMs === 'number' ? data.blockedUntilMs : null,
    blockReason: typeof data.blockReason === 'string' ? data.blockReason : '',
    blockUnit: typeof data.blockUnit === 'string' ? (data.blockUnit as DurationUnit) : undefined,
    blockAmount: typeof data.blockAmount === 'number' ? data.blockAmount : undefined,
  };
}

class AppApiError extends Error {
  code: string;
  data?: Record<string, unknown>;
  constructor(code: string, message: string, data?: Record<string, unknown>) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

async function isUserAdmin(user: User | null): Promise<boolean> {
  if (!user || user.isAnonymous) return false;
  if (user.email === ADMIN_AUTH_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function fetchPublicConfig(): Promise<{
  links: LinksConfig;
  appInfo: AppInfoConfig;
  adminInitialized: boolean;
  floatButtonStyle: FloatButtonStyle;
  detailsInfo: DetailsInfoConfig;
}> {
  const path = 'appConfig/public';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'public'));
    if (!snap.exists()) {
      return {
        links: { group: '', channel: '', getKey: '' },
        appInfo: { version: '1.0', release: '1' },
        adminInitialized: false,
        floatButtonStyle: 'classic',
        detailsInfo: { youtube: '', teleGroup: '', teleChannel: '', developer: '' },
      };
    }
    const d = snap.data();
    return {
      links: {
        group: typeof d.group === 'string' ? d.group : '',
        channel: typeof d.channel === 'string' ? d.channel : '',
        getKey: typeof d.getKey === 'string' ? d.getKey : '',
      },
      appInfo: {
        version: typeof d.version === 'string' && d.version.trim() ? d.version.trim() : '1.0',
        release: typeof d.release === 'string' && d.release.trim() ? d.release.trim() : '1',
      },
      adminInitialized: Boolean(d.adminInitialized),
      floatButtonStyle: d.floatButtonStyle === 'switch' ? 'switch' : 'classic',
      detailsInfo: {
        youtube: typeof d.detailYoutube === 'string' ? d.detailYoutube.slice(0, 60) : '',
        teleGroup: typeof d.detailTeleGroup === 'string' ? d.detailTeleGroup.slice(0, 60) : '',
        teleChannel: typeof d.detailTeleChannel === 'string' ? d.detailTeleChannel.slice(0, 60) : '',
        developer: typeof d.detailDeveloper === 'string' ? d.detailDeveloper.slice(0, 60) : '',
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function writePublicAppConfig(patch: {
  links?: LinksConfig;
  appInfo?: AppInfoConfig;
  floatButtonStyle?: FloatButtonStyle;
  detailsInfo?: DetailsInfoConfig;
}) {
  const path = 'appConfig/public';
  const cur = await fetchPublicConfig();
  const links = patch.links || cur.links;
  const appInfo = patch.appInfo || cur.appInfo;
  const floatButtonStyle: FloatButtonStyle =
    patch.floatButtonStyle === 'switch'
      ? 'switch'
      : patch.floatButtonStyle === 'classic'
        ? 'classic'
        : cur.floatButtonStyle;
  const details = patch.detailsInfo || cur.detailsInfo;
  try {
    await setDoc(doc(db, 'appConfig', 'public'), {
      group: links.group || '',
      channel: links.channel || '',
      getKey: links.getKey || '',
      version: appInfo.version || '1.0',
      release: appInfo.release || '1',
      adminInitialized: true,
      floatButtonStyle,
      detailYoutube: String(details.youtube || '').trim().slice(0, 60),
      detailTeleGroup: String(details.teleGroup || '').trim().slice(0, 60),
      detailTeleChannel: String(details.teleChannel || '').trim().slice(0, 60),
      detailDeveloper: String(details.developer || '').trim().slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return {
    links,
    appInfo,
    floatButtonStyle,
    detailsInfo: {
      youtube: String(details.youtube || '').trim().slice(0, 60),
      teleGroup: String(details.teleGroup || '').trim().slice(0, 60),
      teleChannel: String(details.teleChannel || '').trim().slice(0, 60),
      developer: String(details.developer || '').trim().slice(0, 60),
    },
  };
}

function isProviderDisabledError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code || '';
  return code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation';
}

async function ensureAnonymousUser(forceFreshAnon = false): Promise<User> {
  const existing = auth.currentUser;
  if (existing && (!forceFreshAnon || existing.isAnonymous)) {
    return existing;
  }
  try {
    const res = await signInAnonymously(auth);
    return res.user;
  } catch (err) {
    if (isProviderDisabledError(err)) {
      throw new AppApiError(
        'AUTH_PROVIDER_DISABLED',
        'Provider Anonymous & Email/Password belum diaktifkan di Firebase Console.'
      );
    }
    throw err;
  }
}

async function ensureAdminDocAndConfig(user: User, cfg?: { links: LinksConfig; appInfo: AppInfoConfig; adminInitialized: boolean; floatButtonStyle?: FloatButtonStyle; detailsInfo?: DetailsInfoConfig }) {
  const adminPath = `admins/${user.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (!adminSnap.exists()) {
      await setDoc(doc(db, 'admins', user.uid), {
        email: ADMIN_AUTH_EMAIL,
        role: 'admin',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, adminPath);
  }

  const currentCfg = cfg || (await fetchPublicConfig());
  if (!currentCfg.adminInitialized) {
    await writePublicAppConfig({
      links: currentCfg.links,
      appInfo: currentCfg.appInfo,
      floatButtonStyle: currentCfg.floatButtonStyle,
      detailsInfo: currentCfg.detailsInfo,
    });
  }
}

async function reconcileLicenseDocForAdmin(rec: LicenseRecordDTO): Promise<LicenseRecordDTO> {
  const now = Date.now();
  const updates: Record<string, unknown> = {};
  let changed = false;

  if (rec.unit !== 'permanent' && rec.activateOnFirstLogin && !rec.activatedAt) {
    const autoAt = rec.autoStartAt || computeAutoStartAt(rec.createdAt);
    if (!rec.autoStartAt) {
      rec.autoStartAt = autoAt;
      updates.autoStartAtMs = autoAt;
      changed = true;
    }
    if (now >= autoAt) {
      rec.activatedAt = autoAt;
      rec.expiresAt = autoAt + (rec.durationMs || 0);
      rec.autoActivated = true;
      updates.activatedAtMs = rec.activatedAt;
      updates.expiresAtMs = rec.expiresAt;
      updates.autoActivated = true;
      changed = true;
    }
  }

  if (rec.blocked && rec.blockedUntil !== null && now >= rec.blockedUntil) {
    rec.blocked = false;
    rec.blockedAt = null;
    rec.blockedUntil = null;
    rec.blockReason = '';
    rec.blockUnit = undefined;
    rec.blockAmount = undefined;
    updates.blocked = false;
    updates.blockedAtMs = null;
    updates.blockedUntilMs = null;
    updates.blockReason = '';
    updates.blockUnit = deleteField();
    updates.blockAmount = deleteField();
    changed = true;
  }

  if (changed) {
    const path = `licenses/${rec.id}`;
    try {
      await updateDoc(doc(db, 'licenses', rec.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return rec;
}

const XiterFirebase = {
  async bootstrap() {
    const user = await waitForAuthReady();
    const cfg = await fetchPublicConfig();
    const admin = await isUserAdmin(user);
    return {
      user: user
        ? {
            uid: user.uid,
            email: user.email || '',
            isAnonymous: user.isAnonymous,
          }
        : null,
      isAdmin: admin,
      adminConfigured: cfg.adminInitialized || admin,
      links: cfg.links,
      appInfo: cfg.appInfo,
      floatButtonStyle: cfg.floatButtonStyle,
      detailsInfo: cfg.detailsInfo,
    };
  },

  async claimAdminKey(rawAdminKey: string) {
    const cleanKey = (rawAdminKey || '').trim();
    if (cleanKey.length < 6 || cleanKey.length > 80 || /\s/.test(cleanKey)) {
      throw new AppApiError(
        'INVALID_ADMIN_KEY',
        'Key admin minimal 6 karakter, maksimal 80 karakter, dan tanpa spasi.'
      );
    }

    let user: User;
    try {
      const created = await createUserWithEmailAndPassword(auth, ADMIN_AUTH_EMAIL, cleanKey);
      user = created.user;
    } catch (err) {
      if (isProviderDisabledError(err)) {
        throw new AppApiError(
          'AUTH_PROVIDER_DISABLED',
          'Provider Anonymous & Email/Password belum diaktifkan di Firebase Console.'
        );
      }
      const code = (err as { code?: string } | null)?.code || '';
      if (code === 'auth/email-already-in-use') {
        try {
          const signed = await signInWithEmailAndPassword(auth, ADMIN_AUTH_EMAIL, cleanKey);
          user = signed.user;
        } catch (signInErr) {
          if ((signInErr as { code?: string } | null)?.code === 'auth/too-many-requests') {
            throw new AppApiError('RATE_LIMITED', 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');
          }
          throw new AppApiError(
            'ADMIN_ALREADY_SET',
            'Key admin sudah pernah diatur. Silakan login memakai key admin tersebut.'
          );
        }
      } else {
        throw err;
      }
    }

    const cfg = await fetchPublicConfig();
    await ensureAdminDocAndConfig(user, cfg);
    sessionAdminKeyHash = await hashKey(cleanKey);

    return {
      role: 'admin' as const,
      links: cfg.links,
      appInfo: cfg.appInfo,
      floatButtonStyle: cfg.floatButtonStyle,
      detailsInfo: cfg.detailsInfo,
    };
  },

  async signOutUser() {
    sessionAdminKeyHash = null;
    if (auth.currentUser && !auth.currentUser.isAnonymous) {
      await signOut(auth);
    }
  },

  async loginWithKey(rawKey: string, deviceId: string) {
    const cleanKey = (rawKey || '').trim();
    if (!cleanKey || cleanKey.length > 80) {
      throw new AppApiError('ENTER_KEY', 'Silakan masukkan license key terlebih dahulu.');
    }
    if (!deviceId || deviceId.length < 8 || deviceId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(deviceId)) {
      throw new AppApiError('INVALID_DEVICE', 'HWID perangkat tidak valid.');
    }

    let user = await ensureAnonymousUser(false);
    const licenseId = await hashKey(cleanKey);
    const path = `licenses/${licenseId}`;

    let snap;
    try {
      snap = await getDoc(doc(db, 'licenses', licenseId));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      if (cleanKey.length >= 6) {
        try {
          const adminCred = await signInWithEmailAndPassword(auth, ADMIN_AUTH_EMAIL, cleanKey);
          const cfg = await fetchPublicConfig();
          await ensureAdminDocAndConfig(adminCred.user, cfg);
          sessionAdminKeyHash = licenseId;
          return {
            role: 'admin' as const,
            links: cfg.links,
            appInfo: cfg.appInfo,
            floatButtonStyle: cfg.floatButtonStyle,
            detailsInfo: cfg.detailsInfo,
          };
        } catch (adminErr) {
          if (isProviderDisabledError(adminErr)) {
            throw new AppApiError(
              'AUTH_PROVIDER_DISABLED',
              'Provider Anonymous & Email/Password belum diaktifkan di Firebase Console.'
            );
          }
          const code = (adminErr as { code?: string } | null)?.code || '';
          if (code === 'auth/too-many-requests') {
            throw new AppApiError('RATE_LIMITED', 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');
          }
        }
      }
      throw new AppApiError('KEY_NOT_FOUND', 'Key tidak ditemukan atau tidak valid.');
    }

    // If previous session was admin, switch cleanly to anonymous buyer identity before binding device
    if (!user.isAnonymous) {
      sessionAdminKeyHash = null;
      user = await ensureAnonymousUser(true);
    }

    const rec = mapDocToRecord(snap.id, snap.data() as Record<string, unknown>);
    const now = Date.now();

    if (rec.blocked && (rec.blockedUntil === null || now < rec.blockedUntil)) {
      throw new AppApiError(
        'KEY_BLOCKED',
        'Mohon maaf key anda diblokir sistem mohon untuk beli key ganti key yang baru',
        { blockedUntil: rec.blockedUntil }
      );
    }

    let activatedAtMs = rec.activatedAt;
    let expiresAtMs = rec.expiresAt;
    let autoActivated = rec.autoActivated;

    if (rec.unit !== 'permanent' && rec.activateOnFirstLogin && !activatedAtMs) {
      if (rec.autoStartAt && now >= rec.autoStartAt) {
        activatedAtMs = rec.autoStartAt;
        expiresAtMs = rec.autoStartAt + (rec.durationMs || 0);
        autoActivated = true;
      } else {
        activatedAtMs = now;
        expiresAtMs = now + (rec.durationMs || 0);
        autoActivated = false;
      }
    }

    if (expiresAtMs !== null && now > expiresAtMs) {
      throw new AppApiError('KEY_EXPIRED', 'Masa aktif key telah habis.', { expiresAt: expiresAtMs });
    }

    const alreadyDevice = rec.usedDevices.includes(deviceId);
    if (!alreadyDevice && rec.maxDevices !== null && rec.usedDevices.length >= rec.maxDevices) {
      throw new AppApiError('DEVICE_LIMIT', 'Batas perangkat telah tercapai.', {
        maxDevices: rec.maxDevices,
      });
    }

    const blockExpired = rec.blocked && rec.blockedUntil !== null && now >= rec.blockedUntil;
    const nextDevices = alreadyDevice ? rec.usedDevices : [...rec.usedDevices, deviceId];
    const nextUids = rec.boundUids.includes(user.uid) ? rec.boundUids : [...rec.boundUids, user.uid];
    const nextOwnerUid = rec.ownerUid || user.uid;

    const updatePayload: Record<string, unknown> = {
      ownerUid: nextOwnerUid,
      boundUids: nextUids,
      usedDevices: nextDevices,
      activatedAtMs: activatedAtMs,
      expiresAtMs: expiresAtMs,
      autoActivated: autoActivated,
      updatedAt: serverTimestamp(),
    };
    if (blockExpired) {
      updatePayload.blocked = false;
      updatePayload.blockedAtMs = null;
      updatePayload.blockedUntilMs = null;
      updatePayload.blockReason = '';
      updatePayload.blockUnit = deleteField();
      updatePayload.blockAmount = deleteField();
    }

    try {
      await updateDoc(doc(db, 'licenses', licenseId), updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    rec.ownerUid = nextOwnerUid;
    rec.boundUids = nextUids;
    rec.usedDevices = nextDevices;
    rec.usedDevicesCount = nextDevices.length;
    rec.activatedAt = activatedAtMs;
    rec.expiresAt = expiresAtMs;
    rec.autoActivated = autoActivated;
    if (blockExpired) {
      rec.blocked = false;
      rec.blockedAt = null;
      rec.blockedUntil = null;
      rec.blockReason = '';
      rec.blockUnit = undefined;
      rec.blockAmount = undefined;
    }

    const cfg = await fetchPublicConfig();
    return {
      role: 'user' as const,
      record: rec,
      links: cfg.links,
      appInfo: cfg.appInfo,
      floatButtonStyle: cfg.floatButtonStyle,
      detailsInfo: cfg.detailsInfo,
    };
  },

  async verifyActiveSession(role: 'admin' | 'user', keyId?: string, deviceId?: string) {
    let user = await waitForAuthReady();
    const cfg = await fetchPublicConfig();

    if (role === 'admin') {
      if (!user) {
        throw new AppApiError('UNAUTHORIZED', 'Sesi tidak valid atau telah berakhir.');
      }
      const admin = await isUserAdmin(user);
      if (!admin) {
        throw new AppApiError('FORBIDDEN', 'Akses admin diperlukan.');
      }
      return {
        role: 'admin' as const,
        links: cfg.links,
        appInfo: cfg.appInfo,
        floatButtonStyle: cfg.floatButtonStyle,
        detailsInfo: cfg.detailsInfo,
      };
    }

    if (!user) {
      user = await ensureAnonymousUser(false);
    }

    if (!keyId) {
      throw new AppApiError('KEY_UNAVAILABLE', 'Key tidak ditemukan.');
    }
    const path = `licenses/${keyId}`;
    let snap;
    try {
      snap = await getDoc(doc(db, 'licenses', keyId));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      throw new AppApiError('KEY_UNAVAILABLE', 'Key sudah dihapus atau tidak tersedia.');
    }

    const rec = mapDocToRecord(snap.id, snap.data() as Record<string, unknown>);
    const now = Date.now();

    if (rec.blocked && (rec.blockedUntil === null || now < rec.blockedUntil)) {
      throw new AppApiError(
        'KEY_BLOCKED',
        'Mohon maaf key anda diblokir sistem mohon untuk beli key ganti key yang baru'
      );
    }

    if (rec.expiresAt !== null && now > rec.expiresAt) {
      throw new AppApiError('KEY_EXPIRED', 'Masa aktif key telah berakhir.');
    }

    if (deviceId && !rec.usedDevices.includes(deviceId)) {
      throw new AppApiError('DEVICE_RESET', 'Perangkat telah direset oleh admin.');
    }

    return {
      role: 'user' as const,
      record: rec,
      links: cfg.links,
      appInfo: cfg.appInfo,
      floatButtonStyle: cfg.floatButtonStyle,
      detailsInfo: cfg.detailsInfo,
    };
  },

  async listKeys() {
    const path = 'licenses';
    let snap;
    try {
      const q = query(collection(db, path), orderBy('createdAtMs', 'desc'), limit(200));
      snap = await getDocs(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    const items = await Promise.all(
      snap.docs.map((d) => reconcileLicenseDocForAdmin(mapDocToRecord(d.id, d.data() as Record<string, unknown>)))
    );
    const cfg = await fetchPublicConfig();
    return {
      keys: items,
      links: cfg.links,
      appInfo: cfg.appInfo,
      floatButtonStyle: cfg.floatButtonStyle,
      detailsInfo: cfg.detailsInfo,
    };
  },

  async createKeys(payload: {
    customKey?: string;
    note?: string;
    unit: DurationUnit;
    amount?: number | null;
    activateOnFirstLogin?: boolean;
    deviceMode: 'limited' | 'unlimited';
    maxDevices?: number | null;
    qty?: number;
  }) {
    const unit = payload.unit;
    if (!VALID_UNITS.has(unit)) {
      throw new AppApiError('INVALID_UNIT', 'Satuan durasi tidak valid');
    }
    const customKey = (payload.customKey || '').trim();
    const note = (payload.note || '').trim().slice(0, 200);
    const amount = unit === 'permanent' ? 1 : Math.floor(Number(payload.amount));
    if (unit !== 'permanent' && (!Number.isFinite(amount) || amount < 1 || amount > 10000)) {
      throw new AppApiError('INVALID_AMOUNT', 'Durasi minimal 1');
    }
    const maxDevices =
      payload.deviceMode === 'unlimited' ? null : Math.floor(Number(payload.maxDevices));
    if (payload.deviceMode === 'limited' && (!maxDevices || maxDevices < 1 || maxDevices > 1000)) {
      throw new AppApiError('INVALID_DEVICE_COUNT', 'Jumlah perangkat minimal 1');
    }
    const qty = Math.min(20, Math.max(1, Math.floor(Number(payload.qty) || 1)));

    if (customKey.length > 80) {
      throw new AppApiError('KEY_TOO_LONG', 'Key maksimal 80 karakter');
    }
    if (customKey && /\s/.test(customKey)) {
      throw new AppApiError('INVALID_KEY_CHARS', 'Key tidak boleh mengandung spasi');
    }

    const activateOnFirstLogin = unit === 'permanent' ? false : Boolean(payload.activateOnFirstLogin);
    const durationMs = unit === 'permanent' ? null : amount * UNIT_MS[unit];
    const now = Date.now();
    const created: LicenseRecordDTO[] = [];

    for (let i = 0; i < qty; i += 1) {
      let keyVal = customKey ? (qty === 1 ? customKey : `${customKey}-${i + 1}`) : generateRandomKey();
      let licenseId = await hashKey(keyVal);

      if (!customKey) {
        let attempts = 0;
        while (attempts < 5) {
          const dupCheck = await getDoc(doc(db, 'licenses', licenseId)).catch((err) =>
            handleFirestoreError(err, OperationType.GET, `licenses/${licenseId}`)
          );
          if (!dupCheck.exists() && !created.some((c) => c.id === licenseId)) break;
          keyVal = generateRandomKey();
          licenseId = await hashKey(keyVal);
          attempts += 1;
        }
      } else {
        if (sessionAdminKeyHash && licenseId === sessionAdminKeyHash) {
          throw new AppApiError('KEY_CANNOT_BE_ADMIN', 'Tidak boleh memakai kode key admin.');
        }
        const existingSnap = await getDoc(doc(db, 'licenses', licenseId)).catch((err) =>
          handleFirestoreError(err, OperationType.GET, `licenses/${licenseId}`)
        );
        if (existingSnap.exists() || created.some((c) => c.id === licenseId)) {
          throw new AppApiError('KEY_EXISTS', `Key ${keyVal} sudah terdaftar`, { key: keyVal });
        }
      }

      const startsImmediately = unit !== 'permanent' && !activateOnFirstLogin;
      const autoStartAtMs =
        unit !== 'permanent' && activateOnFirstLogin ? computeAutoStartAt(now) : null;
      const activatedAtMs = unit === 'permanent' || startsImmediately ? now : null;
      const expiresAtMs =
        unit === 'permanent' ? null : startsImmediately ? now + (durationMs || 0) : null;

      const docData = {
        key: keyVal,
        note,
        unit,
        amount,
        durationMs,
        extraMs: 0,
        maxDevices,
        usedDevices: [] as string[],
        boundUids: [] as string[],
        ownerUid: null as string | null,
        activateOnFirstLogin,
        autoStartAtMs,
        autoActivated: false,
        createdAtMs: now + i,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        activatedAtMs,
        expiresAtMs,
        blocked: false,
        blockedAtMs: null as number | null,
        blockedUntilMs: null as number | null,
        blockReason: '',
      };

      const path = `licenses/${licenseId}`;
      try {
        await setDoc(doc(db, 'licenses', licenseId), docData);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      created.push(mapDocToRecord(licenseId, { ...docData, createdAtMs: now + i }));
    }

    const listRes = await this.listKeys();
    return { created, keys: listRes.keys };
  },

  async addTimeToKey(id: string, unit: DurationUnit, amountRaw: number) {
    if (!VALID_UNITS.has(unit)) {
      throw new AppApiError('INVALID_UNIT', 'Satuan durasi tidak valid');
    }
    const amount = unit === 'permanent' ? 1 : Math.floor(Number(amountRaw));
    if (unit !== 'permanent' && (!Number.isFinite(amount) || amount < 1 || amount > 10000)) {
      throw new AppApiError('INVALID_AMOUNT', 'Durasi minimal 1');
    }

    const path = `licenses/${id}`;
    const snap = await getDoc(doc(db, 'licenses', id)).catch((err) =>
      handleFirestoreError(err, OperationType.GET, path)
    );
    if (!snap.exists()) {
      throw new AppApiError('KEY_NOT_FOUND', 'Key tidak ditemukan');
    }
    const rec = mapDocToRecord(snap.id, snap.data() as Record<string, unknown>);
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };

    if (unit === 'permanent') {
      updates.unit = 'permanent';
      updates.amount = 1;
      updates.durationMs = null;
      updates.expiresAtMs = null;
      updates.activateOnFirstLogin = false;
      updates.autoStartAtMs = null;
      updates.autoActivated = false;
      if (!rec.activatedAt) updates.activatedAtMs = Date.now();
    } else {
      const addMs = amount * UNIT_MS[unit];
      if (!rec.activatedAt && rec.activateOnFirstLogin) {
        updates.durationMs = (rec.durationMs || 0) + addMs;
        updates.extraMs = (rec.extraMs || 0) + addMs;
      } else {
        const now = Date.now();
        const base = rec.expiresAt && rec.expiresAt > now ? rec.expiresAt : now;
        if (!rec.activatedAt || (rec.expiresAt && rec.expiresAt <= now)) {
          updates.activatedAtMs = now;
        }
        updates.expiresAtMs = base + addMs;
        updates.durationMs = (rec.durationMs || 0) + addMs;
        updates.extraMs = (rec.extraMs || 0) + addMs;
      }
    }

    try {
      await updateDoc(doc(db, 'licenses', id), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    const listRes = await this.listKeys();
    const updated = listRes.keys.find((k) => k.id === id) || rec;
    return { updated, keys: listRes.keys };
  },

  async resetKeyDevices(id: string) {
    const path = `licenses/${id}`;
    try {
      await updateDoc(doc(db, 'licenses', id), {
        usedDevices: [],
        boundUids: [],
        ownerUid: null,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    const listRes = await this.listKeys();
    return { keys: listRes.keys };
  },

  async blockKey(payload: { key?: string; id?: string; unit: DurationUnit; amount: number; reason?: string }) {
    const allowedUnits = new Set<DurationUnit>(['hour', 'day', 'week', 'year', 'permanent']);
    if (!allowedUnits.has(payload.unit)) {
      throw new AppApiError('INVALID_UNIT', 'Satuan waktu blokir tidak valid');
    }
    const amount = payload.unit === 'permanent' ? 1 : Math.floor(Number(payload.amount));
    if (payload.unit !== 'permanent' && (!Number.isFinite(amount) || amount < 1 || amount > 10000)) {
      throw new AppApiError('INVALID_AMOUNT', 'Jumlah durasi minimal 1');
    }

    const targetId = payload.id
      ? payload.id
      : payload.key
        ? await hashKey(payload.key)
        : '';
    if (!targetId) {
      throw new AppApiError('KEY_REQUIRED', 'Pilih atau masukkan key yang akan diblokir');
    }

    const path = `licenses/${targetId}`;
    const snap = await getDoc(doc(db, 'licenses', targetId)).catch((err) =>
      handleFirestoreError(err, OperationType.GET, path)
    );
    if (!snap.exists()) {
      throw new AppApiError('KEY_NOT_FOUND', 'Key tidak ditemukan di daftar key');
    }

    const now = Date.now();
    const blockedUntilMs =
      payload.unit === 'permanent'
        ? null
        : now + amount * UNIT_MS[payload.unit as Exclude<DurationUnit, 'permanent'>];

    try {
      await updateDoc(doc(db, 'licenses', targetId), {
        blocked: true,
        blockedAtMs: now,
        blockedUntilMs,
        blockReason: (payload.reason || '').trim().slice(0, 160),
        blockUnit: payload.unit,
        blockAmount: amount,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    const listRes = await this.listKeys();
    const updated = listRes.keys.find((k) => k.id === targetId);
    return { updated, keys: listRes.keys };
  },

  async unblockKey(id: string) {
    const path = `licenses/${id}`;
    try {
      await updateDoc(doc(db, 'licenses', id), {
        blocked: false,
        blockedAtMs: null,
        blockedUntilMs: null,
        blockReason: '',
        blockUnit: deleteField(),
        blockAmount: deleteField(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    const listRes = await this.listKeys();
    const updated = listRes.keys.find((k) => k.id === id);
    return { updated, keys: listRes.keys };
  },

  async deleteKey(id: string) {
    const path = `licenses/${id}`;
    try {
      await deleteDoc(doc(db, 'licenses', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    const listRes = await this.listKeys();
    return { keys: listRes.keys };
  },

  async saveLinks(links: LinksConfig, currentAppInfo: AppInfoConfig, currentButtonStyle?: FloatButtonStyle) {
    const groupRes = sanitizeExternalUrl(links.group);
    const channelRes = sanitizeExternalUrl(links.channel);
    const getKeyRes = sanitizeExternalUrl(links.getKey);
    if (!groupRes.ok || !channelRes.ok || !getKeyRes.ok) {
      throw new AppApiError('INVALID_URL', 'URL harus menggunakan format http:// atau https://');
    }
    const nextLinks = {
      group: groupRes.value,
      channel: channelRes.value,
      getKey: getKeyRes.value,
    };
    const saved = await writePublicAppConfig({
      links: nextLinks,
      appInfo: currentAppInfo,
      floatButtonStyle: currentButtonStyle,
    });
    return { links: saved.links, floatButtonStyle: saved.floatButtonStyle, detailsInfo: saved.detailsInfo };
  },

  async saveAppInfo(appInfo: AppInfoConfig, currentLinks: LinksConfig, currentButtonStyle?: FloatButtonStyle) {
    const version = (appInfo.version || '').trim().slice(0, 32);
    const release = (appInfo.release || '').trim().slice(0, 32);
    if (!version || !release) {
      throw new AppApiError('APP_INFO_REQUIRED', 'Version dan Release tidak boleh kosong');
    }
    const saved = await writePublicAppConfig({
      links: currentLinks,
      appInfo: { version, release },
      floatButtonStyle: currentButtonStyle,
    });
    return { appInfo: saved.appInfo, floatButtonStyle: saved.floatButtonStyle, detailsInfo: saved.detailsInfo };
  },

  async saveFloatButtonStyle(
    style: FloatButtonStyle,
    currentLinks?: LinksConfig,
    currentAppInfo?: AppInfoConfig
  ) {
    const saved = await writePublicAppConfig({
      links: currentLinks,
      appInfo: currentAppInfo,
      floatButtonStyle: style === 'switch' ? 'switch' : 'classic',
    });
    return { floatButtonStyle: saved.floatButtonStyle, detailsInfo: saved.detailsInfo };
  },

  async saveDetailsInfo(detailsInfo: DetailsInfoConfig) {
    const clean: DetailsInfoConfig = {
      youtube: String(detailsInfo.youtube || '').trim().slice(0, 60),
      teleGroup: String(detailsInfo.teleGroup || '').trim().slice(0, 60),
      teleChannel: String(detailsInfo.teleChannel || '').trim().slice(0, 60),
      developer: String(detailsInfo.developer || '').trim().slice(0, 60),
    };
    const saved = await writePublicAppConfig({ detailsInfo: clean });
    return { detailsInfo: saved.detailsInfo };
  },

  async listFloatingMenuItems(): Promise<FloatingMenuItemDTO[]> {
    const path = 'floatingMenuItems';
    try {
      const q = query(collection(db, path), orderBy('order', 'asc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        const rawTab = typeof x.tab === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(x.tab) ? x.tab : 'player';
        const tab = rawTab as FloatMenuTab;
        const section = (x.section === 'bottom' ? 'bottom' : 'top') as FloatMenuSection;
        const type = (x.type === 'slider' || x.type === 'select' ? x.type : 'checkbox') as FloatMenuControlType;
        const shape = (x.shape === 'circle' ? 'circle' : 'square') as FloatMenuShape;
        const min = typeof x.min === 'number' && Number.isFinite(x.min) ? Math.round(x.min) : 0;
        const maxRaw = typeof x.max === 'number' && Number.isFinite(x.max) ? Math.round(x.max) : 100;
        const max = maxRaw >= min ? maxRaw : min;
        const step = typeof x.step === 'number' && Number.isFinite(x.step) && x.step >= 1 ? Math.round(x.step) : 1;
        const options = Array.isArray(x.options)
          ? x.options.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map((v) => v.trim().slice(0, 60)).slice(0, 20)
          : [];
        return {
          id: d.id,
          key: typeof x.key === 'string' ? x.key : d.id,
          tab,
          section,
          type,
          label: typeof x.label === 'string' ? x.label : 'Fitur',
          shape,
          min,
          max,
          step,
          defaultValue: typeof x.defaultValue === 'string' ? x.defaultValue : type === 'slider' ? String(min) : type === 'select' ? (options[0] || '') : 'false',
          options,
          order: typeof x.order === 'number' && Number.isFinite(x.order) ? Math.round(x.order) : 0,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async saveFloatingMenuItem(
    raw: Partial<FloatingMenuItemDTO> & { id?: string; isNew?: boolean }
  ): Promise<FloatingMenuItemDTO[]> {
    const cleanTab = (typeof raw.tab === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(raw.tab) ? raw.tab : 'player') as FloatMenuTab;
    const cleanSection = (raw.section === 'bottom' ? 'bottom' : 'top') as FloatMenuSection;
    const cleanType = (raw.type === 'slider' || raw.type === 'select' ? raw.type : 'checkbox') as FloatMenuControlType;
    const cleanShape = (raw.shape === 'circle' ? 'circle' : 'square') as FloatMenuShape;
    const cleanLabel = String(raw.label || '').trim().slice(0, 60);
    if (!cleanLabel) {
      throw new AppApiError('INVALID_LABEL', 'Nama fitur tidak boleh kosong.');
    }

    let cleanMin = Math.round(Number(raw.min ?? 0));
    let cleanMax = Math.round(Number(raw.max ?? 100));
    let cleanStep = Math.round(Number(raw.step ?? 1));
    if (!Number.isFinite(cleanMin)) cleanMin = 0;
    if (!Number.isFinite(cleanMax)) cleanMax = 100;
    cleanMin = Math.max(-10000, Math.min(10000, cleanMin));
    cleanMax = Math.max(cleanMin, Math.min(10000, cleanMax));
    if (!Number.isFinite(cleanStep) || cleanStep < 1) cleanStep = 1;
    cleanStep = Math.min(1000, cleanStep);

    const cleanOptions =
      cleanType === 'select' && Array.isArray(raw.options)
        ? raw.options
            .map((v) => String(v || '').trim().slice(0, 60))
            .filter((v) => v.length > 0)
            .slice(0, 20)
        : [];
    if (cleanType === 'select' && cleanOptions.length === 0) {
      throw new AppApiError('INVALID_OPTIONS', 'Masukkan minimal 1 pilihan dropdown (pisahkan dengan koma).');
    }

    let cleanDefault = String(raw.defaultValue ?? '').trim().slice(0, 60);
    if (cleanType === 'checkbox') {
      cleanDefault = cleanDefault === 'true' ? 'true' : 'false';
    } else if (cleanType === 'slider') {
      const n = Number(cleanDefault);
      const clamped = Number.isFinite(n) ? Math.max(cleanMin, Math.min(cleanMax, Math.round(n))) : cleanMin;
      cleanDefault = String(clamped);
    } else {
      cleanDefault = cleanOptions.includes(cleanDefault) ? cleanDefault : cleanOptions[0];
    }

    const orderNum = Math.max(0, Math.min(9999, Math.round(Number(raw.order ?? 0))));
    const slug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 28) || 'item';
    const rawId = raw.id && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.id)
      ? raw.id
      : `fm_${slug}_${Date.now().toString(36)}`;
    const rawKey = raw.key && /^[a-zA-Z0-9_]{1,64}$/.test(raw.key)
      ? raw.key
      : rawId.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 64);

    const path = `floatingMenuItems/${rawId}`;
    try {
      const docRef = doc(db, 'floatingMenuItems', rawId);
      const existingSnap = await getDoc(docRef);
      const payload = {
        key: rawKey,
        tab: cleanTab,
        section: cleanSection,
        type: cleanType,
        label: cleanLabel,
        shape: cleanShape,
        min: cleanMin,
        max: cleanMax,
        step: cleanStep,
        defaultValue: cleanDefault,
        options: cleanOptions,
        order: orderNum,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(docRef, payload);
      } else {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuItems();
  },

  async seedFloatingMenuItems(items: FloatingMenuItemDTO[]): Promise<FloatingMenuItemDTO[]> {
    const path = 'floatingMenuItems';
    let existingIds = new Set<string>();
    try {
      const q = query(collection(db, path), limit(100));
      const snap = await getDocs(q);
      existingIds = new Set(snap.docs.map((d) => d.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    try {
      const batch = writeBatch(db);
      let writeCount = 0;
      items.slice(0, 80).forEach((item, idx) => {
        const id = /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : `fm_seed_${idx}`;
        if (existingIds.has(id)) return;
        const key = /^[a-zA-Z0-9_]{1,64}$/.test(item.key) ? item.key : id.replace(/[^a-zA-Z0-9_]/g, '_');
        const min = Math.max(-10000, Math.min(10000, Math.round(Number(item.min ?? 0))));
        const max = Math.max(min, Math.min(10000, Math.round(Number(item.max ?? 100))));
        const step = Math.max(1, Math.min(1000, Math.round(Number(item.step ?? 1))));
        const options = Array.isArray(item.options)
          ? item.options.map((v) => String(v || '').trim().slice(0, 60)).filter((v) => v.length > 0).slice(0, 20)
          : [];
        const ref = doc(db, 'floatingMenuItems', id);
        batch.set(ref, {
          key,
          tab: typeof item.tab === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(item.tab) ? item.tab : 'player',
          section: item.section === 'bottom' ? 'bottom' : 'top',
          type: item.type === 'slider' || item.type === 'select' ? item.type : 'checkbox',
          label: String(item.label || 'Fitur').trim().slice(0, 60),
          shape: item.shape === 'circle' ? 'circle' : 'square',
          min,
          max,
          step,
          defaultValue: String(item.defaultValue ?? '').slice(0, 60),
          options,
          order: Math.max(0, Math.min(9999, Math.round(Number(item.order ?? idx)))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        writeCount += 1;
      });
      if (writeCount > 0) {
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuItems();
  },

  async reorderFloatingMenuItems(pairs: { id: string; order: number }[]): Promise<FloatingMenuItemDTO[]> {
    const path = 'floatingMenuItems';
    try {
      const batch = writeBatch(db);
      pairs.forEach((p) => {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(p.id)) return;
        batch.update(doc(db, 'floatingMenuItems', p.id), {
          order: Math.max(0, Math.min(9999, Math.round(p.order))),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return this.listFloatingMenuItems();
  },

  async deleteFloatingMenuItem(id: string): Promise<FloatingMenuItemDTO[]> {
    const path = `floatingMenuItems/${id}`;
    try {
      await deleteDoc(doc(db, 'floatingMenuItems', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return this.listFloatingMenuItems();
  },

  async resetFloatingMenuItems(defaults: FloatingMenuItemDTO[]): Promise<FloatingMenuItemDTO[]> {
    const path = 'floatingMenuItems';
    let snap;
    try {
      const q = query(collection(db, path), limit(100));
      snap = await getDocs(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    try {
      const existingIds = new Set(snap.docs.map((d) => d.id));
      const cleanDefaults = defaults.slice(0, 80).map((item, idx) => {
        const id = /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : `fm_seed_${idx}`;
        const key = /^[a-zA-Z0-9_]{1,64}$/.test(item.key) ? item.key : id.replace(/[^a-zA-Z0-9_]/g, '_');
        const min = Math.max(-10000, Math.min(10000, Math.round(Number(item.min ?? 0))));
        const max = Math.max(min, Math.min(10000, Math.round(Number(item.max ?? 100))));
        const step = Math.max(1, Math.min(1000, Math.round(Number(item.step ?? 1))));
        const options = Array.isArray(item.options)
          ? item.options.map((v) => String(v || '').trim().slice(0, 60)).filter((v) => v.length > 0).slice(0, 20)
          : [];
        return {
          id,
          fields: {
            key,
            tab: typeof item.tab === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(item.tab) ? item.tab : 'player',
            section: item.section === 'bottom' ? 'bottom' : 'top',
            type: item.type === 'slider' || item.type === 'select' ? item.type : 'checkbox',
            label: String(item.label || 'Fitur').trim().slice(0, 60),
            shape: item.shape === 'circle' ? 'circle' : 'square',
            min,
            max,
            step,
            defaultValue: String(item.defaultValue ?? '').slice(0, 60),
            options,
            order: Math.max(0, Math.min(9999, Math.round(Number(item.order ?? idx)))),
          },
        };
      });
      const defaultIdSet = new Set(cleanDefaults.map((d) => d.id));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => {
        if (!defaultIdSet.has(d.id)) {
          batch.delete(d.ref);
        }
      });
      cleanDefaults.forEach((entry) => {
        const ref = doc(db, 'floatingMenuItems', entry.id);
        if (existingIds.has(entry.id)) {
          // Preserve immutable createdAt field so Firestore update rule passes
          batch.update(ref, {
            ...entry.fields,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...entry.fields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuItems();
  },

  async listFloatingMenuTabs(): Promise<FloatingMenuTabDTO[]> {
    const path = 'floatingMenuTabs';
    const validIcons = new Set<FloatMenuTabIcon>([
      'crosshair', 'user', 'eye', 'wind', 'star', 'bolt', 'shield', 'wrench', 'flame', 'skull', 'globe', 'layers',
    ]);
    try {
      const q = query(collection(db, path), orderBy('order', 'asc'), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        const label = typeof x.label === 'string' && x.label.trim() ? x.label.trim().slice(0, 24) : 'Tab';
        const title = typeof x.title === 'string' && x.title.trim() ? x.title.trim().slice(0, 40) : label;
        const icon = (typeof x.icon === 'string' && validIcons.has(x.icon as FloatMenuTabIcon) ? x.icon : 'star') as FloatMenuTabIcon;
        return {
          id: d.id,
          label,
          title,
          icon,
          order: typeof x.order === 'number' && Number.isFinite(x.order) ? Math.round(x.order) : 0,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async seedFloatingMenuTabs(tabs: FloatingMenuTabDTO[]): Promise<FloatingMenuTabDTO[]> {
    const path = 'floatingMenuTabs';
    const validIcons = new Set<FloatMenuTabIcon>([
      'crosshair', 'user', 'eye', 'wind', 'star', 'bolt', 'shield', 'wrench', 'flame', 'skull', 'globe', 'layers',
    ]);
    let existingIds = new Set<string>();
    try {
      const q = query(collection(db, path), limit(50));
      const snap = await getDocs(q);
      existingIds = new Set(snap.docs.map((d) => d.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    try {
      const batch = writeBatch(db);
      let count = 0;
      tabs.slice(0, 40).forEach((tb, idx) => {
        const id = /^[a-zA-Z0-9_]{1,64}$/.test(tb.id) ? tb.id : `tab_seed_${idx}`;
        if (existingIds.has(id) || ['configs', 'account'].includes(id)) return;
        const label = String(tb.label || 'Tab').trim().slice(0, 24);
        const title = (String(tb.title || '').trim() || label).slice(0, 40);
        const icon = (validIcons.has(tb.icon) ? tb.icon : 'star') as FloatMenuTabIcon;
        batch.set(doc(db, 'floatingMenuTabs', id), {
          label,
          title,
          icon,
          order: Math.max(0, Math.min(9999, Math.round(Number(tb.order ?? (idx + 1) * 10)))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      });
      if (count > 0) await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuTabs();
  },

  async saveFloatingMenuTab(raw: Partial<FloatingMenuTabDTO> & { id?: string }): Promise<FloatingMenuTabDTO[]> {
    const validIcons = new Set<FloatMenuTabIcon>([
      'crosshair', 'user', 'eye', 'wind', 'star', 'bolt', 'shield', 'wrench', 'flame', 'skull', 'globe', 'layers',
    ]);
    const cleanLabel = String(raw.label || '').trim().slice(0, 24);
    if (!cleanLabel) {
      throw new AppApiError('INVALID_TAB_LABEL', 'Nama tab tidak boleh kosong.');
    }
    const cleanTitle = (String(raw.title || '').trim() || cleanLabel).slice(0, 40);
    const cleanIcon = (raw.icon && validIcons.has(raw.icon) ? raw.icon : 'star') as FloatMenuTabIcon;
    const orderNum = Math.max(0, Math.min(9999, Math.round(Number(raw.order ?? 100))));
    const slug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24) || 'custom';
    const rawId = raw.id && /^[a-zA-Z0-9_]{1,64}$/.test(raw.id)
      ? raw.id
      : `tab_${slug}_${Date.now().toString(36)}`;
    if (['configs', 'account'].includes(rawId)) {
      throw new AppApiError('RESERVED_TAB_ID', 'Tab Configs dan Account tidak bisa diubah.');
    }

    const path = `floatingMenuTabs/${rawId}`;
    try {
      const docRef = doc(db, 'floatingMenuTabs', rawId);
      const existingSnap = await getDoc(docRef);
      const payload = {
        label: cleanLabel,
        title: cleanTitle,
        icon: cleanIcon,
        order: orderNum,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(docRef, payload);
      } else {
        await setDoc(docRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuTabs();
  },

  async reorderFloatingMenuTabs(pairs: { id: string; order: number }[]): Promise<FloatingMenuTabDTO[]> {
    const path = 'floatingMenuTabs';
    try {
      const batch = writeBatch(db);
      pairs.forEach((p) => {
        if (!/^[a-zA-Z0-9_]{1,64}$/.test(p.id) || ['configs', 'account'].includes(p.id)) return;
        batch.update(doc(db, 'floatingMenuTabs', p.id), {
          order: Math.max(0, Math.min(9999, Math.round(p.order))),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return this.listFloatingMenuTabs();
  },

  async deleteFloatingMenuTab(id: string): Promise<{ tabs: FloatingMenuTabDTO[]; items: FloatingMenuItemDTO[] }> {
    if (!/^[a-zA-Z0-9_]{1,64}$/.test(id) || ['configs', 'account'].includes(id)) {
      throw new AppApiError('INVALID_TAB_ID', 'Tab tidak valid atau tidak dapat dihapus.');
    }
    const tabPath = `floatingMenuTabs/${id}`;
    try {
      const itemsQ = query(collection(db, 'floatingMenuItems'), limit(100));
      const itemsSnap = await getDocs(itemsQ);
      const batch = writeBatch(db);
      itemsSnap.docs.forEach((d) => {
        if (d.data()?.tab === id) {
          batch.delete(d.ref);
        }
      });
      batch.delete(doc(db, 'floatingMenuTabs', id));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, tabPath);
    }
    const [tabs, items] = await Promise.all([this.listFloatingMenuTabs(), this.listFloatingMenuItems()]);
    return { tabs, items };
  },

  async resetFloatingMenuTabs(defaults: FloatingMenuTabDTO[]): Promise<FloatingMenuTabDTO[]> {
    const path = 'floatingMenuTabs';
    const validIcons = new Set<FloatMenuTabIcon>([
      'crosshair', 'user', 'eye', 'wind', 'star', 'bolt', 'shield', 'wrench', 'flame', 'skull', 'globe', 'layers',
    ]);
    let snap;
    try {
      const q = query(collection(db, path), limit(50));
      snap = await getDocs(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    try {
      const existingIds = new Set(snap.docs.map((d) => d.id));
      const defaultIdSet = new Set(defaults.map((d) => d.id));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => {
        if (!defaultIdSet.has(d.id)) batch.delete(d.ref);
      });
      defaults.slice(0, 40).forEach((tb, idx) => {
        const icon = (validIcons.has(tb.icon) ? tb.icon : 'star') as FloatMenuTabIcon;
        const fields = {
          label: String(tb.label || 'Tab').trim().slice(0, 24),
          title: (String(tb.title || '').trim() || String(tb.label || 'Tab').trim()).slice(0, 40),
          icon,
          order: Math.max(0, Math.min(9999, Math.round(Number(tb.order ?? (idx + 1) * 10)))),
        };
        const ref = doc(db, 'floatingMenuTabs', tb.id);
        if (existingIds.has(tb.id)) {
          batch.update(ref, { ...fields, updatedAt: serverTimestamp() });
        } else {
          batch.set(ref, { ...fields, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        }
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listFloatingMenuTabs();
  },
};

declare global {
  interface Window {
    XiterFirebase: typeof XiterFirebase;
  }
}

window.XiterFirebase = XiterFirebase;
window.dispatchEvent(new Event('xiter-firebase-ready'));
export default XiterFirebase;
