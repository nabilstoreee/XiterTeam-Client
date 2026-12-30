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
  enableNetwork,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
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

export type PricePlanTheme = 'crimson' | 'coral' | 'dark' | 'gold' | 'rose';
export type PricePlanIcon = 'user' | 'crown' | 'briefcase' | 'skull' | 'gem' | 'shield' | 'star' | 'bolt';

export interface HubConfig {
  heroTitle: string;
  heroSubtitle: string;
  statusText: string;
  heroBannerUrl: string;
  loginBannerUrl: string;
  loginBgVideoUrl: string;
  infoBtnLabel: string;
  buyBtnLabel: string;
  supportBtnLabel: string;
  communityBtnLabel: string;
  infoTitle: string;
  infoImageUrl: string;
  infoPrompt: string;
  infoText: string;
  priceTitle: string;
  priceCtaLabel: string;
  buyTelegramUrl: string;
  supportUrl: string;
  communityUrl: string;
  socialTelegramUrl: string;
  socialInstagramUrl: string;
  socialTiktokUrl: string;
  floatMenuTitle: string;
  floatMenuSubtitle: string;
  appTitle: string;
  headerLogoUrl: string;
  gameCardLogoUrl: string;
  floatLogoUrl: string;
}

export interface PricePlanDTO {
  id: string;
  name: string;
  badge: string;
  duration: string;
  price: string;
  theme: PricePlanTheme;
  icon: PricePlanIcon;
  telegramUrl: string;
  order: number;
}

export type FontConfigMode = 'default' | 'preset' | 'google' | 'upload' | 'url';
export type FontConfigFormat = '' | 'truetype' | 'opentype' | 'woff' | 'woff2';

export interface FontConfig {
  mode: FontConfigMode;
  name: string;
  source: string;
  format: FontConfigFormat;
  scale: number;
}

export type StoreProductStatus = 'online' | 'maintenance' | 'offline';

export interface StoreDurationDTO {
  id: string;
  label: string;
  price: number;
  stockText: string;
  available: boolean;
}

export interface StoreProductDTO {
  id: string;
  name: string;
  badge: string;
  platform: string;
  tag: string;
  status: StoreProductStatus;
  soldText: string;
  imageUrl: string;
  apkUrl: string;
  notice: string;
  telegramUrl: string;
  durations: StoreDurationDTO[];
  order: number;
}

export interface StoreConfig {
  modalTitle: string;
  qrisImageUrl: string;
  qrisLabel: string;
  telegramUrl: string;
  whatsappNumber: string;
  paymentNote: string;
  enableQris: boolean;
  enableTelegram: boolean;
}

export type StoreOrderStatus = 'pending' | 'approved' | 'rejected';

export interface StoreOrderDTO {
  id: string;
  invoiceId: string;
  productId: string;
  productName: string;
  durationLabel: string;
  unitPrice: number;
  qty: number;
  totalPrice: number;
  paymentMethod: 'qris' | 'whatsapp' | 'telegram';
  buyerName: string;
  buyerContact: string;
  hwid: string;
  ownerUid: string;
  purchaseTimeText: string;
  status: StoreOrderStatus;
  adminNote: string;
  ticketHash?: string;
  generatedKey: string;
  generatedKeyExpiresAtMs: number | null;
  createdAtMs: number;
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
export const db = (() => {
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();
export const auth = getAuth(app);
let sessionAdminKeyHash: string | null = null;

function isTransientOfflineError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const msg = error instanceof Error ? error.message : String(error || '');
  return code === 'unavailable' || /client is offline|backend didn't respond|could not reach cloud firestore/i.test(msg);
}

async function getDocWithOfflineRetry(ref: ReturnType<typeof doc>, attempts = 2) {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await getDoc(ref);
    } catch (error) {
      lastError = error;
      if (isTransientOfflineError(error) && i + 1 < attempts) {
        await enableNetwork(db).catch(() => {});
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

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

function sanitizeAssetOrHttpsUrl(raw: unknown): { ok: boolean; value: string } {
  if (typeof raw !== 'string') return { ok: false, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > 500) return { ok: false, value: '' };
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..') && !trimmed.includes('\\')) {
    return { ok: true, value: trimmed };
  }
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

function sanitizeLogoOrAssetUrl(raw: unknown): { ok: boolean; value: string } {
  if (typeof raw !== 'string') return { ok: false, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 190000 ? { ok: true, value: trimmed } : { ok: false, value: '' };
  }
  return sanitizeAssetOrHttpsUrl(trimmed);
}

const DEFAULT_HUB_CONFIG: HubConfig = {
  heroTitle: 'XITERTEAM CLIENT',
  heroSubtitle: 'GLOBAL · TERUPDATE · STABIL',
  statusText: 'SERVER ONLINE',
  heroBannerUrl: '/assets/xiterteam_hub_hero.jpg',
  loginBannerUrl: '/assets/xiterteam_login_banner.jpg',
  loginBgVideoUrl: '',
  infoBtnLabel: 'XITERTEAM',
  buyBtnLabel: 'BELI AKUN',
  supportBtnLabel: 'SUPPORT',
  communityBtnLabel: 'COMMUNITY',
  infoTitle: 'XITERTEAM // INFO',
  infoImageUrl: '/assets/xiterteam_info_thumb.jpg',
  infoPrompt: 'root@xiterteam:~# exec --info',
  infoText: 'XITERTEAM CLIENT ADALAH PANEL RESMI BERBASIS LICENSE KEY YANG STABIL, RINGAN, DAN SELALU TERUPDATE. HUBUNGI ADMIN MELALUI TELEGRAM UNTUK PEMBELIAN KEY ATAU BANTUAN.',
  priceTitle: 'LIST HARGA AKSES',
  priceCtaLabel: 'HUBUNGI UNTUK BELI',
  buyTelegramUrl: '',
  supportUrl: '',
  communityUrl: '',
  socialTelegramUrl: '',
  socialInstagramUrl: '',
  socialTiktokUrl: '',
  floatMenuTitle: 'XiterTeam Client',
  floatMenuSubtitle: 'Premium C Panel',
  appTitle: 'XiterTeam Client',
  headerLogoUrl: '/assets/xiterteam_header_logo.png',
  gameCardLogoUrl: '',
  floatLogoUrl: '/assets/xiterteam_float_logo.png',
};

const VALID_PLAN_THEMES = new Set<PricePlanTheme>(['crimson', 'coral', 'dark', 'gold', 'rose']);
const VALID_PLAN_ICONS = new Set<PricePlanIcon>(['user', 'crown', 'briefcase', 'skull', 'gem', 'shield', 'star', 'bolt']);
const VALID_FONT_MODES = new Set<FontConfigMode>(['default', 'preset', 'google', 'upload', 'url']);
const VALID_FONT_FORMATS = new Set<FontConfigFormat>(['', 'truetype', 'opentype', 'woff', 'woff2']);

const DEFAULT_FONT_CONFIG: FontConfig = {
  mode: 'preset',
  name: 'Shaxizor',
  source: '/assets/font/shaxizor-web.ttf',
  format: 'truetype',
  scale: 100,
};

const VALID_STORE_STATUSES = new Set<StoreProductStatus>(['online', 'maintenance', 'offline']);

const DEFAULT_STORE_CONFIG: StoreConfig = {
  modalTitle: 'BELI AKUN',
  qrisImageUrl: '',
  qrisLabel: 'QRIS',
  telegramUrl: '',
  whatsappNumber: '',
  paymentNote: 'Setelah transfer sesuai nominal, kirim bukti pembayaran via WhatsApp admin beserta HWID Anda.',
  enableQris: true,
  enableTelegram: true,
};

const VALID_ORDER_STATUSES = new Set<StoreOrderStatus>(['pending', 'approved', 'rejected']);

function normalizeWhatsappNumber(raw: string): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits.slice(0, 20);
}

function parseDurationLabelForLicense(label: string): { unit: DurationUnit; amount: number } {
  const s = String(label || '').toLowerCase().trim();
  if (/permanen|permanent|lifetime|selama/i.test(s)) {
    return { unit: 'permanent', amount: 1 };
  }
  const numMatch = s.match(/(\d+)/);
  const rawNum = numMatch ? Math.max(1, Math.min(10000, parseInt(numMatch[1], 10))) : 1;
  if (/jam|hour|\bhr\b|\bh\b/i.test(s)) return { unit: 'hour', amount: rawNum };
  if (/minggu|week|\bwk\b|\bw\b/i.test(s)) return { unit: 'week', amount: rawNum };
  if (/bulan|month|\bmo\b|\bbln\b/i.test(s)) return { unit: 'month', amount: rawNum };
  if (/tahun|year|\byr\b|\bthn\b/i.test(s)) return { unit: 'year', amount: rawNum };
  return { unit: 'day', amount: rawNum };
}

async function generateTicketHash(): Promise<string> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  return hashKey(hex);
}

function mapDocToStoreOrder(id: string, x: Record<string, unknown>): StoreOrderDTO {
  const status = (typeof x.status === 'string' && VALID_ORDER_STATUSES.has(x.status as StoreOrderStatus)
    ? x.status
    : 'pending') as StoreOrderStatus;
  const method = x.paymentMethod === 'whatsapp' || x.paymentMethod === 'telegram' ? x.paymentMethod : 'qris';
  const resolvedId = typeof x.orderId === 'string' && x.orderId ? x.orderId : id;
  return {
    id: resolvedId,
    invoiceId: typeof x.invoiceId === 'string' ? x.invoiceId : resolvedId,
    productId: typeof x.productId === 'string' ? x.productId : '',
    productName: typeof x.productName === 'string' ? x.productName : 'XITERTEAM CLIENT',
    durationLabel: typeof x.durationLabel === 'string' ? x.durationLabel : '1 Hari',
    unitPrice: typeof x.unitPrice === 'number' && Number.isFinite(x.unitPrice) ? Math.round(x.unitPrice) : 0,
    qty: typeof x.qty === 'number' && Number.isFinite(x.qty) ? Math.max(1, Math.round(x.qty)) : 1,
    totalPrice: typeof x.totalPrice === 'number' && Number.isFinite(x.totalPrice) ? Math.round(x.totalPrice) : 0,
    paymentMethod: method,
    buyerName: typeof x.buyerName === 'string' ? x.buyerName : '',
    buyerContact: typeof x.buyerContact === 'string' ? x.buyerContact : '',
    hwid: typeof x.hwid === 'string' ? x.hwid : '',
    ownerUid: typeof x.ownerUid === 'string' ? x.ownerUid : '',
    purchaseTimeText: typeof x.purchaseTimeText === 'string' ? x.purchaseTimeText : '',
    status,
    adminNote: typeof x.adminNote === 'string' ? x.adminNote : '',
    ticketHash: typeof x.ticketHash === 'string' && /^[a-f0-9]{64}$/.test(x.ticketHash) ? x.ticketHash : undefined,
    generatedKey: typeof x.generatedKey === 'string' ? x.generatedKey : '',
    generatedKeyExpiresAtMs:
      typeof x.generatedKeyExpiresAtMs === 'number' && Number.isFinite(x.generatedKeyExpiresAtMs)
        ? Math.round(x.generatedKeyExpiresAtMs)
        : null,
    createdAtMs: typeof x.createdAtMs === 'number' && Number.isFinite(x.createdAtMs) ? Math.round(x.createdAtMs) : 0,
  };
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
  const defaultCfg = {
    links: { group: '', channel: '', getKey: '' },
    appInfo: { version: '1.0', release: '1' },
    adminInitialized: false,
    floatButtonStyle: 'classic' as FloatButtonStyle,
    detailsInfo: { youtube: '', teleGroup: '', teleChannel: '', developer: '' },
  };
  try {
    const snap = await getDocWithOfflineRetry(doc(db, 'appConfig', 'public'));
    if (!snap.exists()) return defaultCfg;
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
    if (isTransientOfflineError(error)) {
      console.warn('Firestore offline saat memuat appConfig/public; memakai konfigurasi bawaan sementara.');
      return defaultCfg;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
  return defaultCfg;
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
    const cleanHwid = (deviceId || '').trim();

    let user = await ensureAnonymousUser(false);
    const licenseId = await hashKey(cleanKey);
    const path = `licenses/${licenseId}`;

    let snap;
    try {
      snap = await getDocWithOfflineRetry(doc(db, 'licenses', licenseId));
    } catch (error) {
      if (isTransientOfflineError(error)) {
        throw new AppApiError(
          'NETWORK_OFFLINE',
          'Tidak dapat terhubung ke server database. Periksa koneksi internet lalu coba lagi.'
        );
      }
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

    if (!cleanHwid) {
      throw new AppApiError('ENTER_HWID', 'Silakan masukkan HWID Anda terlebih dahulu.');
    }
    if (cleanHwid.length < 8 || cleanHwid.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(cleanHwid)) {
      throw new AppApiError('INVALID_DEVICE', 'HWID perangkat tidak valid (8-64 karakter huruf, angka, - atau _).');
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

    const alreadyDevice = rec.usedDevices.includes(cleanHwid);
    if (!alreadyDevice && rec.maxDevices !== null && rec.usedDevices.length >= rec.maxDevices) {
      throw new AppApiError('DEVICE_LIMIT', 'Batas perangkat telah tercapai.', {
        maxDevices: rec.maxDevices,
      });
    }

    const blockExpired = rec.blocked && rec.blockedUntil !== null && now >= rec.blockedUntil;
    const nextDevices = alreadyDevice ? rec.usedDevices : [...rec.usedDevices, cleanHwid];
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
      snap = await getDocWithOfflineRetry(doc(db, 'licenses', keyId));
    } catch (error) {
      if (isTransientOfflineError(error)) {
        throw new AppApiError(
          'NETWORK_OFFLINE',
          'Tidak dapat terhubung ke server database. Periksa koneksi internet lalu coba lagi.'
        );
      }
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

  async fetchHubConfig(): Promise<HubConfig> {
    const path = 'appConfig/hub';
    try {
      const snap = await getDocWithOfflineRetry(doc(db, 'appConfig', 'hub'));
      if (!snap.exists()) return { ...DEFAULT_HUB_CONFIG };
      const d = snap.data() as Record<string, unknown>;
      const pick = (k: keyof HubConfig, max: number, allowEmpty = true): string => {
        const val = typeof d[k] === 'string' ? (d[k] as string).trim().slice(0, max) : '';
        if (!val && !allowEmpty) return DEFAULT_HUB_CONFIG[k];
        return val;
      };
      return {
        heroTitle: pick('heroTitle', 60, false),
        heroSubtitle: typeof d.heroSubtitle === 'string' ? d.heroSubtitle.trim().slice(0, 120) : DEFAULT_HUB_CONFIG.heroSubtitle,
        statusText: typeof d.statusText === 'string' ? d.statusText.trim().slice(0, 40) : DEFAULT_HUB_CONFIG.statusText,
        heroBannerUrl: pick('heroBannerUrl', 500, false),
        loginBannerUrl: pick('loginBannerUrl', 500, false),
        loginBgVideoUrl: typeof d.loginBgVideoUrl === 'string' ? d.loginBgVideoUrl.trim().slice(0, 500) : '',
        infoBtnLabel: pick('infoBtnLabel', 28, false),
        buyBtnLabel: pick('buyBtnLabel', 28, false),
        supportBtnLabel: pick('supportBtnLabel', 28, false),
        communityBtnLabel: pick('communityBtnLabel', 28, false),
        infoTitle: pick('infoTitle', 60, false),
        infoImageUrl: pick('infoImageUrl', 500, false),
        infoPrompt: typeof d.infoPrompt === 'string' ? d.infoPrompt.trim().slice(0, 80) : DEFAULT_HUB_CONFIG.infoPrompt,
        infoText: typeof d.infoText === 'string' ? d.infoText.trim().slice(0, 600) : DEFAULT_HUB_CONFIG.infoText,
        priceTitle: pick('priceTitle', 60, false),
        priceCtaLabel: pick('priceCtaLabel', 40, false),
        buyTelegramUrl: pick('buyTelegramUrl', 300, true),
        supportUrl: pick('supportUrl', 300, true),
        communityUrl: pick('communityUrl', 300, true),
        socialTelegramUrl: pick('socialTelegramUrl', 300, true),
        socialInstagramUrl: pick('socialInstagramUrl', 300, true),
        socialTiktokUrl: pick('socialTiktokUrl', 300, true),
        floatMenuTitle: pick('floatMenuTitle', 60, false),
        floatMenuSubtitle: typeof d.floatMenuSubtitle === 'string' && d.floatMenuSubtitle.trim()
          ? d.floatMenuSubtitle.trim().slice(0, 60)
          : DEFAULT_HUB_CONFIG.floatMenuSubtitle,
        appTitle: pick('appTitle', 60, false),
        headerLogoUrl: (() => {
          const r = sanitizeLogoOrAssetUrl(d.headerLogoUrl ?? '');
          return r.ok && r.value ? r.value : DEFAULT_HUB_CONFIG.headerLogoUrl;
        })(),
        gameCardLogoUrl: (() => {
          const r = sanitizeLogoOrAssetUrl(d.gameCardLogoUrl ?? '');
          return r.ok ? r.value : '';
        })(),
        floatLogoUrl: (() => {
          const r = sanitizeLogoOrAssetUrl(d.floatLogoUrl ?? '');
          return r.ok && r.value ? r.value : DEFAULT_HUB_CONFIG.floatLogoUrl;
        })(),
      };
    } catch (error) {
      if (isTransientOfflineError(error)) {
        console.warn('Firestore offline saat memuat appConfig/hub; memakai konfigurasi bawaan sementara.');
        return { ...DEFAULT_HUB_CONFIG };
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveHubConfig(raw: Partial<HubConfig>): Promise<HubConfig> {
    const heroBannerRes = sanitizeAssetOrHttpsUrl(raw.heroBannerUrl ?? DEFAULT_HUB_CONFIG.heroBannerUrl);
    const loginBannerRes = sanitizeAssetOrHttpsUrl(raw.loginBannerUrl ?? DEFAULT_HUB_CONFIG.loginBannerUrl);
    const loginBgVideoRes = raw.loginBgVideoUrl ? sanitizeAssetOrHttpsUrl(raw.loginBgVideoUrl) : { ok: true, value: '' };
    const infoImageRes = sanitizeAssetOrHttpsUrl(raw.infoImageUrl ?? DEFAULT_HUB_CONFIG.infoImageUrl);
    if (!heroBannerRes.ok || !loginBannerRes.ok || !infoImageRes.ok || !loginBgVideoRes.ok) {
      throw new AppApiError('INVALID_IMAGE_URL', 'URL foto/video harus berupa https://, http://, atau /assets/...');
    }
    const headerLogoRes = sanitizeLogoOrAssetUrl(raw.headerLogoUrl ?? DEFAULT_HUB_CONFIG.headerLogoUrl);
    const gameLogoRes = sanitizeLogoOrAssetUrl(raw.gameCardLogoUrl ?? '');
    const floatLogoRes = sanitizeLogoOrAssetUrl(raw.floatLogoUrl ?? DEFAULT_HUB_CONFIG.floatLogoUrl);
    if (!headerLogoRes.ok || !gameLogoRes.ok || !floatLogoRes.ok) {
      throw new AppApiError('INVALID_IMAGE_URL', 'Logo harus berupa foto valid (maks ~180KB), /assets/..., atau URL https://.');
    }
    const buyRes = sanitizeExternalUrl(raw.buyTelegramUrl ?? '');
    const supRes = sanitizeExternalUrl(raw.supportUrl ?? '');
    const comRes = sanitizeExternalUrl(raw.communityUrl ?? '');
    const tgRes = sanitizeExternalUrl(raw.socialTelegramUrl ?? '');
    const igRes = sanitizeExternalUrl(raw.socialInstagramUrl ?? '');
    const ttRes = sanitizeExternalUrl(raw.socialTiktokUrl ?? '');
    if (!buyRes.ok || !supRes.ok || !comRes.ok || !tgRes.ok || !igRes.ok || !ttRes.ok) {
      throw new AppApiError('INVALID_URL', 'URL link harus menggunakan format http:// atau https://');
    }

    const payload: HubConfig = {
      heroTitle: String(raw.heroTitle || DEFAULT_HUB_CONFIG.heroTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.heroTitle,
      heroSubtitle: String(raw.heroSubtitle ?? '').trim().slice(0, 120),
      statusText: String(raw.statusText ?? '').trim().slice(0, 40),
      heroBannerUrl: heroBannerRes.value || DEFAULT_HUB_CONFIG.heroBannerUrl,
      loginBannerUrl: loginBannerRes.value || DEFAULT_HUB_CONFIG.loginBannerUrl,
      loginBgVideoUrl: loginBgVideoRes.value,
      infoBtnLabel: String(raw.infoBtnLabel || DEFAULT_HUB_CONFIG.infoBtnLabel).trim().slice(0, 28) || DEFAULT_HUB_CONFIG.infoBtnLabel,
      buyBtnLabel: String(raw.buyBtnLabel || DEFAULT_HUB_CONFIG.buyBtnLabel).trim().slice(0, 28) || DEFAULT_HUB_CONFIG.buyBtnLabel,
      supportBtnLabel: String(raw.supportBtnLabel || DEFAULT_HUB_CONFIG.supportBtnLabel).trim().slice(0, 28) || DEFAULT_HUB_CONFIG.supportBtnLabel,
      communityBtnLabel: String(raw.communityBtnLabel || DEFAULT_HUB_CONFIG.communityBtnLabel).trim().slice(0, 28) || DEFAULT_HUB_CONFIG.communityBtnLabel,
      infoTitle: String(raw.infoTitle || DEFAULT_HUB_CONFIG.infoTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.infoTitle,
      infoImageUrl: infoImageRes.value || DEFAULT_HUB_CONFIG.infoImageUrl,
      infoPrompt: String(raw.infoPrompt ?? '').trim().slice(0, 80),
      infoText: String(raw.infoText ?? '').trim().slice(0, 600),
      priceTitle: String(raw.priceTitle || DEFAULT_HUB_CONFIG.priceTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.priceTitle,
      priceCtaLabel: String(raw.priceCtaLabel || DEFAULT_HUB_CONFIG.priceCtaLabel).trim().slice(0, 40) || DEFAULT_HUB_CONFIG.priceCtaLabel,
      buyTelegramUrl: buyRes.value,
      supportUrl: supRes.value,
      communityUrl: comRes.value,
      socialTelegramUrl: tgRes.value,
      socialInstagramUrl: igRes.value,
      socialTiktokUrl: ttRes.value,
      floatMenuTitle: String(raw.floatMenuTitle || DEFAULT_HUB_CONFIG.floatMenuTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.floatMenuTitle,
      floatMenuSubtitle: String(raw.floatMenuSubtitle ?? DEFAULT_HUB_CONFIG.floatMenuSubtitle).trim().slice(0, 60),
      appTitle: String(raw.appTitle || DEFAULT_HUB_CONFIG.appTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.appTitle,
      headerLogoUrl: headerLogoRes.value || DEFAULT_HUB_CONFIG.headerLogoUrl,
      gameCardLogoUrl: gameLogoRes.value,
      floatLogoUrl: floatLogoRes.value || DEFAULT_HUB_CONFIG.floatLogoUrl,
    };

    const path = 'appConfig/hub';
    try {
      await setDoc(doc(db, 'appConfig', 'hub'), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return payload;
  },

  async saveFloatingMenuBrand(floatMenuTitle: string, floatMenuSubtitle: string): Promise<HubConfig> {
    const cur = await this.fetchHubConfig();
    return this.saveHubConfig({
      ...cur,
      floatMenuTitle: String(floatMenuTitle || DEFAULT_HUB_CONFIG.floatMenuTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.floatMenuTitle,
      floatMenuSubtitle: String(floatMenuSubtitle ?? '').trim().slice(0, 60),
    });
  },

  async saveAppBranding(patch: {
    appTitle?: string;
    headerLogoUrl?: string;
    gameCardLogoUrl?: string;
    floatLogoUrl?: string;
  }): Promise<HubConfig> {
    const cur = await this.fetchHubConfig();
    return this.saveHubConfig({
      ...cur,
      appTitle: patch.appTitle !== undefined
        ? (String(patch.appTitle || DEFAULT_HUB_CONFIG.appTitle).trim().slice(0, 60) || DEFAULT_HUB_CONFIG.appTitle)
        : cur.appTitle,
      headerLogoUrl: patch.headerLogoUrl !== undefined
        ? (String(patch.headerLogoUrl || '').trim() || DEFAULT_HUB_CONFIG.headerLogoUrl)
        : cur.headerLogoUrl,
      gameCardLogoUrl: patch.gameCardLogoUrl !== undefined
        ? String(patch.gameCardLogoUrl || '').trim()
        : cur.gameCardLogoUrl,
      floatLogoUrl: patch.floatLogoUrl !== undefined
        ? (String(patch.floatLogoUrl || '').trim() || DEFAULT_HUB_CONFIG.floatLogoUrl)
        : cur.floatLogoUrl,
    });
  },

  async listPricePlans(): Promise<PricePlanDTO[]> {
    const path = 'pricePlans';
    try {
      const q = query(collection(db, path), orderBy('order', 'asc'), limit(30));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        const theme = (typeof x.theme === 'string' && VALID_PLAN_THEMES.has(x.theme as PricePlanTheme) ? x.theme : 'crimson') as PricePlanTheme;
        const icon = (typeof x.icon === 'string' && VALID_PLAN_ICONS.has(x.icon as PricePlanIcon) ? x.icon : 'user') as PricePlanIcon;
        return {
          id: d.id,
          name: typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 40) : 'PAKET',
          badge: typeof x.badge === 'string' ? x.badge.trim().slice(0, 40) : '',
          duration: typeof x.duration === 'string' && x.duration.trim() ? x.duration.trim().slice(0, 40) : 'Permanent',
          price: typeof x.price === 'string' && x.price.trim() ? x.price.trim().slice(0, 32) : 'Rp 0',
          theme,
          icon,
          telegramUrl: typeof x.telegramUrl === 'string' ? x.telegramUrl.trim().slice(0, 300) : '',
          order: typeof x.order === 'number' && Number.isFinite(x.order) ? Math.round(x.order) : 0,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async savePricePlan(raw: Partial<PricePlanDTO> & { id?: string }): Promise<PricePlanDTO[]> {
    const name = String(raw.name || '').trim().slice(0, 40);
    const duration = String(raw.duration || '').trim().slice(0, 40);
    const price = String(raw.price || '').trim().slice(0, 32);
    if (!name || !duration || !price) {
      throw new AppApiError('INVALID_PLAN', 'Nama paket, durasi, dan harga wajib diisi.');
    }
    const tgRes = sanitizeExternalUrl(raw.telegramUrl ?? '');
    if (!tgRes.ok) {
      throw new AppApiError('INVALID_URL', 'Link Telegram paket harus menggunakan format http:// atau https://');
    }
    const badge = String(raw.badge ?? '').trim().slice(0, 40);
    const theme = (raw.theme && VALID_PLAN_THEMES.has(raw.theme) ? raw.theme : 'crimson') as PricePlanTheme;
    const icon = (raw.icon && VALID_PLAN_ICONS.has(raw.icon) ? raw.icon : 'user') as PricePlanIcon;
    const orderNum = Math.max(0, Math.min(9999, Math.round(Number(raw.order ?? 100))));
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'plan';
    const rawId = raw.id && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.id)
      ? raw.id
      : `plan_${slug}_${Date.now().toString(36)}`;

    const path = `pricePlans/${rawId}`;
    try {
      const docRef = doc(db, 'pricePlans', rawId);
      const existingSnap = await getDoc(docRef);
      const fields = {
        name,
        badge,
        duration,
        price,
        theme,
        icon,
        telegramUrl: tgRes.value,
        order: orderNum,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(docRef, fields);
      } else {
        await setDoc(docRef, { ...fields, createdAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listPricePlans();
  },

  async seedPricePlans(plans: PricePlanDTO[]): Promise<PricePlanDTO[]> {
    const path = 'pricePlans';
    let existingIds = new Set<string>();
    try {
      const q = query(collection(db, path), limit(30));
      const snap = await getDocs(q);
      existingIds = new Set(snap.docs.map((d) => d.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    try {
      const batch = writeBatch(db);
      let count = 0;
      plans.slice(0, 25).forEach((p, idx) => {
        const id = /^[a-zA-Z0-9_-]{1,128}$/.test(p.id) ? p.id : `plan_seed_${idx}`;
        if (existingIds.has(id)) return;
        const theme = (VALID_PLAN_THEMES.has(p.theme) ? p.theme : 'crimson') as PricePlanTheme;
        const icon = (VALID_PLAN_ICONS.has(p.icon) ? p.icon : 'user') as PricePlanIcon;
        const tgRes = sanitizeExternalUrl(p.telegramUrl ?? '');
        batch.set(doc(db, 'pricePlans', id), {
          name: String(p.name || 'PAKET').trim().slice(0, 40),
          badge: String(p.badge ?? '').trim().slice(0, 40),
          duration: String(p.duration || 'Permanent').trim().slice(0, 40),
          price: String(p.price || 'Rp 0').trim().slice(0, 32),
          theme,
          icon,
          telegramUrl: tgRes.ok ? tgRes.value : '',
          order: Math.max(0, Math.min(9999, Math.round(Number(p.order ?? (idx + 1) * 10)))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      });
      if (count > 0) await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listPricePlans();
  },

  async reorderPricePlans(pairs: { id: string; order: number }[]): Promise<PricePlanDTO[]> {
    const path = 'pricePlans';
    try {
      const batch = writeBatch(db);
      pairs.forEach((p) => {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(p.id)) return;
        batch.update(doc(db, 'pricePlans', p.id), {
          order: Math.max(0, Math.min(9999, Math.round(p.order))),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return this.listPricePlans();
  },

  async deletePricePlan(id: string): Promise<PricePlanDTO[]> {
    const path = `pricePlans/${id}`;
    try {
      await deleteDoc(doc(db, 'pricePlans', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return this.listPricePlans();
  },

  async fetchFontConfig(): Promise<FontConfig> {
    const path = 'appConfig/font';
    try {
      const snap = await getDocWithOfflineRetry(doc(db, 'appConfig', 'font'));
      if (!snap.exists()) return { ...DEFAULT_FONT_CONFIG };
      const d = snap.data() as Record<string, unknown>;
      const mode = (typeof d.mode === 'string' && VALID_FONT_MODES.has(d.mode as FontConfigMode) ? d.mode : 'default') as FontConfigMode;
      const format = (typeof d.format === 'string' && VALID_FONT_FORMATS.has(d.format as FontConfigFormat) ? d.format : '') as FontConfigFormat;
      const name = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 60) : (mode === 'default' ? 'Default' : 'Custom Font');
      const source = typeof d.source === 'string' ? d.source.trim().slice(0, 700000) : '';
      const scaleRaw = typeof d.scale === 'number' && Number.isFinite(d.scale) ? Math.round(d.scale) : 100;
      const scale = Math.max(75, Math.min(125, scaleRaw));
      return { mode, name, source, format, scale };
    } catch (error) {
      if (isTransientOfflineError(error)) {
        console.warn('Firestore offline saat memuat appConfig/font; memakai font bawaan sementara.');
        return { ...DEFAULT_FONT_CONFIG };
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveFontConfig(raw: Partial<FontConfig>): Promise<FontConfig> {
    const mode = (typeof raw.mode === 'string' && VALID_FONT_MODES.has(raw.mode as FontConfigMode) ? raw.mode : 'default') as FontConfigMode;
    const format = (typeof raw.format === 'string' && VALID_FONT_FORMATS.has(raw.format as FontConfigFormat) ? raw.format : '') as FontConfigFormat;
    const scaleRaw = typeof raw.scale === 'number' && Number.isFinite(raw.scale) ? Math.round(raw.scale) : 100;
    const scale = Math.max(75, Math.min(125, scaleRaw));
    let name = String(raw.name || (mode === 'default' ? 'Default' : 'Custom Font')).trim().slice(0, 60);
    if (!name) name = mode === 'default' ? 'Default' : 'Custom Font';
    let source = String(raw.source ?? '').trim();

    if (mode === 'default') {
      source = '';
      name = 'Default';
    } else if (mode === 'url' || mode === 'preset') {
      const checked = sanitizeAssetOrHttpsUrl(source);
      if (!checked.ok || !checked.value) {
        throw new AppApiError('INVALID_FONT_URL', 'URL font harus berupa https://, http://, atau /assets/...');
      }
      source = checked.value.slice(0, 500);
    } else if (mode === 'upload') {
      if (!/^data:(font\/[a-z0-9.+-]+|application\/(font-[a-z0-9.+-]+|x-font-[a-z0-9.+-]+|octet-stream));base64,[A-Za-z0-9+/=]+$/i.test(source)) {
        throw new AppApiError('INVALID_FONT_FILE', 'File font tidak valid.');
      }
      if (source.length > 700000) {
        throw new AppApiError('FONT_TOO_LARGE', 'Ukuran file font terlalu besar (maksimal ~450 KB untuk sinkronisasi online).');
      }
    } else if (mode === 'google') {
      source = source.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 60);
      if (!source) {
        throw new AppApiError('INVALID_FONT_NAME', 'Nama Google Font tidak valid.');
      }
      name = source;
    }

    const payload: FontConfig = {
      mode,
      name,
      source,
      format: mode === 'default' || mode === 'google' ? '' : format,
      scale,
    };

    const path = 'appConfig/font';
    try {
      await setDoc(doc(db, 'appConfig', 'font'), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return payload;
  },

  async deleteFontConfig(): Promise<FontConfig> {
    const path = 'appConfig/font';
    try {
      await deleteDoc(doc(db, 'appConfig', 'font'));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return { mode: 'default', name: 'Default', source: '', format: '', scale: 100 };
  },

  async fetchStoreConfig(): Promise<StoreConfig> {
    const path = 'appConfig/store';
    try {
      const snap = await getDocWithOfflineRetry(doc(db, 'appConfig', 'store'));
      if (!snap.exists()) return { ...DEFAULT_STORE_CONFIG };
      const d = snap.data() as Record<string, unknown>;
      return {
        modalTitle: typeof d.modalTitle === 'string' && d.modalTitle.trim() ? d.modalTitle.trim().slice(0, 50) : DEFAULT_STORE_CONFIG.modalTitle,
        qrisImageUrl: typeof d.qrisImageUrl === 'string' ? d.qrisImageUrl.trim().slice(0, 400000) : '',
        qrisLabel: typeof d.qrisLabel === 'string' && d.qrisLabel.trim() ? d.qrisLabel.trim().slice(0, 40) : 'QRIS',
        telegramUrl: typeof d.telegramUrl === 'string' ? d.telegramUrl.trim().slice(0, 300) : '',
        whatsappNumber: typeof d.whatsappNumber === 'string' ? normalizeWhatsappNumber(d.whatsappNumber) : '',
        paymentNote: typeof d.paymentNote === 'string' ? d.paymentNote.trim().slice(0, 240) : DEFAULT_STORE_CONFIG.paymentNote,
        enableQris: typeof d.enableQris === 'boolean' ? d.enableQris : true,
        enableTelegram: typeof d.enableTelegram === 'boolean' ? d.enableTelegram : true,
      };
    } catch (error) {
      if (isTransientOfflineError(error)) {
        console.warn('Firestore offline saat memuat appConfig/store; memakai konfigurasi bawaan sementara.');
        return { ...DEFAULT_STORE_CONFIG };
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveStoreConfig(raw: Partial<StoreConfig>): Promise<StoreConfig> {
    const tgRes = sanitizeExternalUrl(raw.telegramUrl ?? '');
    if (!tgRes.ok) {
      throw new AppApiError('INVALID_URL', 'Link Telegram checkout harus menggunakan format http:// atau https://');
    }
    const rawQris = String(raw.qrisImageUrl ?? '').trim();
    let qrisImageUrl = '';
    if (rawQris) {
      if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(rawQris)) {
        if (rawQris.length > 400000) {
          throw new AppApiError('QRIS_TOO_LARGE', 'Ukuran gambar QRIS terlalu besar (maksimal ~280 KB setelah kompres).');
        }
        qrisImageUrl = rawQris;
      } else {
        const qRes = sanitizeAssetOrHttpsUrl(rawQris);
        if (!qRes.ok) {
          throw new AppApiError('INVALID_QRIS_URL', 'Gambar QRIS harus berupa upload gambar, /assets/..., atau https://...');
        }
        qrisImageUrl = qRes.value.slice(0, 500);
      }
    }
    const payload: StoreConfig = {
      modalTitle: String(raw.modalTitle || DEFAULT_STORE_CONFIG.modalTitle).trim().slice(0, 50) || DEFAULT_STORE_CONFIG.modalTitle,
      qrisImageUrl,
      qrisLabel: String(raw.qrisLabel || 'QRIS').trim().slice(0, 40) || 'QRIS',
      telegramUrl: tgRes.value.slice(0, 300),
      whatsappNumber: normalizeWhatsappNumber(raw.whatsappNumber || ''),
      paymentNote: String(raw.paymentNote ?? '').trim().slice(0, 240),
      enableQris: raw.enableQris !== false,
      enableTelegram: raw.enableTelegram !== false,
    };
    const path = 'appConfig/store';
    try {
      await setDoc(doc(db, 'appConfig', 'store'), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return payload;
  },

  async listStoreProducts(): Promise<StoreProductDTO[]> {
    const path = 'storeProducts';
    try {
      const q = query(collection(db, path), orderBy('order', 'asc'), limit(30));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const x = d.data() as Record<string, unknown>;
        const status = (typeof x.status === 'string' && VALID_STORE_STATUSES.has(x.status as StoreProductStatus) ? x.status : 'online') as StoreProductStatus;
        const rawDurs = Array.isArray(x.durations) ? x.durations : [];
        const durations: StoreDurationDTO[] = rawDurs
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 15)
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `d_${idx + 1}`,
            label: typeof item.label === 'string' && item.label.trim() ? item.label.trim().slice(0, 32) : '1 Hari',
            price: typeof item.price === 'number' && Number.isFinite(item.price) ? Math.max(0, Math.min(100000000, Math.round(item.price))) : 0,
            stockText: typeof item.stockText === 'string' ? item.stockText.trim().slice(0, 32) : 'Tersedia',
            available: typeof item.available === 'boolean' ? item.available : true,
          }));
        return {
          id: d.id,
          name: typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 50) : 'XITERTEAM CLIENT',
          badge: typeof x.badge === 'string' ? x.badge.trim().slice(0, 24) : '',
          platform: typeof x.platform === 'string' ? x.platform.trim().slice(0, 32) : '',
          tag: typeof x.tag === 'string' ? x.tag.trim().slice(0, 24) : '',
          status,
          soldText: typeof x.soldText === 'string' ? x.soldText.trim().slice(0, 32) : '',
          imageUrl: typeof x.imageUrl === 'string' ? x.imageUrl.trim().slice(0, 500) : '/assets/xiterteam_info_thumb.jpg',
          apkUrl: typeof x.apkUrl === 'string' ? x.apkUrl.trim().slice(0, 300) : '',
          notice: typeof x.notice === 'string' ? x.notice.trim().slice(0, 240) : '',
          telegramUrl: typeof x.telegramUrl === 'string' ? x.telegramUrl.trim().slice(0, 300) : '',
          durations: durations.length > 0 ? durations : [{ id: 'd_1', label: '1 Hari', price: 10000, stockText: 'Tersedia', available: true }],
          order: typeof x.order === 'number' && Number.isFinite(x.order) ? Math.round(x.order) : 0,
        };
      });
    } catch (error) {
      if (isTransientOfflineError(error)) {
        console.warn('Firestore offline saat memuat storeProducts.');
        return [];
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async upsertStoreProduct(raw: {
    id?: string;
    name: string;
    badge?: string;
    platform?: string;
    tag?: string;
    status?: StoreProductStatus;
    soldText?: string;
    imageUrl?: string;
    apkUrl?: string;
    notice?: string;
    telegramUrl?: string;
    durations: StoreDurationDTO[];
    order?: number;
  }): Promise<StoreProductDTO[]> {
    const name = String(raw.name || '').trim().slice(0, 50);
    if (!name) {
      throw new AppApiError('INVALID_PRODUCT_NAME', 'Nama produk wajib diisi.');
    }
    const imgRes = sanitizeAssetOrHttpsUrl(raw.imageUrl || '/assets/xiterteam_info_thumb.jpg');
    if (!imgRes.ok) {
      throw new AppApiError('INVALID_IMAGE_URL', 'URL foto produk harus berupa https://, http://, atau /assets/...');
    }
    const apkRes = sanitizeExternalUrl(raw.apkUrl ?? '');
    if (!apkRes.ok) {
      throw new AppApiError('INVALID_APK_URL', 'URL Unduh APK harus berupa http:// atau https://');
    }
    const tgRes = sanitizeExternalUrl(raw.telegramUrl ?? '');
    if (!tgRes.ok) {
      throw new AppApiError('INVALID_TG_URL', 'Link Telegram harus berupa http:// atau https://');
    }
    const cleanDurs = (Array.isArray(raw.durations) ? raw.durations : [])
      .slice(0, 15)
      .map((d, idx) => ({
        id: String(d.id || `d_${Date.now()}_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `d_${idx + 1}`,
        label: String(d.label || '').trim().slice(0, 32),
        price: Math.max(0, Math.min(100000000, Math.round(Number(d.price) || 0))),
        stockText: String(d.stockText ?? 'Tersedia').trim().slice(0, 32),
        available: d.available !== false,
      }))
      .filter((d) => d.label.length > 0);
    if (cleanDurs.length === 0) {
      throw new AppApiError('INVALID_DURATIONS', 'Minimal tambahkan 1 pilihan durasi dan harga.');
    }

    const status: StoreProductStatus = raw.status && VALID_STORE_STATUSES.has(raw.status) ? raw.status : 'online';
    const order = Math.max(0, Math.min(9999, Math.round(Number(raw.order) || 10)));
    const safeId = raw.id && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.id)
      ? raw.id
      : `prod_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const docRef = doc(db, 'storeProducts', safeId);
    const path = `storeProducts/${safeId}`;
    const fields = {
      name,
      badge: String(raw.badge ?? '').trim().slice(0, 24),
      platform: String(raw.platform ?? '').trim().slice(0, 32),
      tag: String(raw.tag ?? '').trim().slice(0, 24),
      status,
      soldText: String(raw.soldText ?? '').trim().slice(0, 32),
      imageUrl: imgRes.value || '/assets/xiterteam_info_thumb.jpg',
      apkUrl: apkRes.value.slice(0, 300),
      notice: String(raw.notice ?? '').trim().slice(0, 240),
      telegramUrl: tgRes.value.slice(0, 300),
      durations: cleanDurs,
      order,
    };

    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, { ...fields, updatedAt: serverTimestamp() });
      } else {
        await setDoc(docRef, { ...fields, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return this.listStoreProducts();
  },

  async reorderStoreProducts(orders: { id: string; order: number }[]): Promise<StoreProductDTO[]> {
    const path = 'storeProducts';
    try {
      const batch = writeBatch(db);
      orders.slice(0, 30).forEach((p) => {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(p.id)) return;
        batch.update(doc(db, 'storeProducts', p.id), {
          order: Math.max(0, Math.min(9999, Math.round(p.order))),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return this.listStoreProducts();
  },

  async deleteStoreProduct(id: string): Promise<StoreProductDTO[]> {
    const path = `storeProducts/${id}`;
    try {
      await deleteDoc(doc(db, 'storeProducts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return this.listStoreProducts();
  },

  async createStoreOrder(raw: {
    invoiceId: string;
    productId: string;
    productName: string;
    durationLabel: string;
    unitPrice: number;
    qty: number;
    totalPrice: number;
    paymentMethod: 'qris' | 'whatsapp' | 'telegram';
    buyerName: string;
    buyerContact?: string;
    hwid: string;
    purchaseTimeText: string;
  }): Promise<StoreOrderDTO> {
    let user = await waitForAuthReady();
    if (!user) user = await ensureAnonymousUser(false);
    const buyerName = String(raw.buyerName || '').trim().slice(0, 60);
    if (!buyerName) throw new AppApiError('INVALID_NAME', 'Nama pembeli wajib diisi.');
    const safeHwid = String(raw.hwid || 'UNKNOWN').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'UNKNOWN';
    const safeInvoice = String(raw.invoiceId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `XT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const ticketHash = await generateTicketHash();
    const nowMs = Date.now();
    const productId = String(raw.productId || 'xiterteam_client').trim().slice(0, 128) || 'xiterteam_client';
    const productName = String(raw.productName || 'XITERTEAM CLIENT').trim().slice(0, 60) || 'XITERTEAM CLIENT';
    const durationLabel = String(raw.durationLabel || '1 Hari').trim().slice(0, 40) || '1 Hari';
    const unitPrice = Math.max(0, Math.min(100000000, Math.round(Number(raw.unitPrice) || 0)));
    const qty = Math.max(1, Math.min(99, Math.round(Number(raw.qty) || 1)));
    const totalPrice = Math.max(0, Math.min(10000000000, Math.round(Number(raw.totalPrice) || 0)));
    const paymentMethod = raw.paymentMethod === 'whatsapp' || raw.paymentMethod === 'telegram' ? raw.paymentMethod : 'qris';
    const purchaseTimeText = String(raw.purchaseTimeText || new Date(nowMs).toLocaleString('id-ID')).trim().slice(0, 64);

    const docFields = {
      invoiceId: safeInvoice,
      productId,
      productName,
      durationLabel,
      unitPrice,
      qty,
      totalPrice,
      paymentMethod,
      buyerName,
      buyerContact: String(raw.buyerContact || '').trim().slice(0, 80),
      hwid: safeHwid,
      ownerUid: user.uid,
      purchaseTimeText,
      status: 'pending' as StoreOrderStatus,
      adminNote: '',
      ticketHash,
      createdAtMs: nowMs,
    };

    const statusDocFields = {
      orderId,
      invoiceId: safeInvoice,
      productId,
      productName,
      durationLabel,
      unitPrice,
      qty,
      totalPrice,
      paymentMethod,
      hwid: safeHwid,
      ownerUid: user.uid,
      purchaseTimeText,
      status: 'pending' as StoreOrderStatus,
      adminNote: '',
      createdAtMs: nowMs,
    };

    const path = `storeOrders/${orderId}`;
    try {
      const batch = writeBatch(db);
      const ts = serverTimestamp();
      batch.set(doc(db, 'storeOrders', orderId), {
        ...docFields,
        createdAt: ts,
        updatedAt: ts,
      });
      batch.set(doc(db, 'orderStatus', ticketHash), {
        ...statusDocFields,
        createdAt: ts,
        updatedAt: ts,
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return mapDocToStoreOrder(orderId, docFields);
  },

  async listMyStoreOrders(): Promise<StoreOrderDTO[]> {
    let user = await waitForAuthReady();
    if (!user) user = await ensureAnonymousUser(false);
    if (!(await isUserAdmin(user))) {
      return [];
    }
    const path = 'storeOrders';
    try {
      const q = query(collection(db, path), where('ownerUid', '==', user.uid), limit(20));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => mapDocToStoreOrder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code || '';
      if (isTransientOfflineError(error) || code === 'permission-denied') return [];
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getStoreOrderById(orderId: string): Promise<StoreOrderDTO | null> {
    if (!orderId || !/^[a-zA-Z0-9_-]{1,128}$/.test(orderId)) return null;
    let user = await waitForAuthReady();
    if (!user) user = await ensureAnonymousUser(false);
    const path = `storeOrders/${orderId}`;
    try {
      const snap = await getDocWithOfflineRetry(doc(db, 'storeOrders', orderId));
      if (!snap.exists()) return null;
      return mapDocToStoreOrder(snap.id, snap.data() as Record<string, unknown>);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code || '';
      if (isTransientOfflineError(error) || code === 'permission-denied' || code === 'not-found') {
        return null;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async getOrderStatusByTicketHash(ticketHash: string): Promise<StoreOrderDTO | null> {
    if (!ticketHash || !/^[a-f0-9]{64}$/.test(ticketHash)) return null;
    let user = await waitForAuthReady();
    if (!user) user = await ensureAnonymousUser(false);
    const path = `orderStatus/${ticketHash}`;
    try {
      const snap = await getDocWithOfflineRetry(doc(db, 'orderStatus', ticketHash));
      if (!snap.exists()) return null;
      const mapped = mapDocToStoreOrder(snap.id, snap.data() as Record<string, unknown>);
      mapped.ticketHash = ticketHash;
      return mapped;
    } catch (error) {
      const code = (error as { code?: string } | null)?.code || '';
      if (isTransientOfflineError(error) || code === 'permission-denied' || code === 'not-found') {
        return null;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async listAllStoreOrders(): Promise<StoreOrderDTO[]> {
    const path = 'storeOrders';
    try {
      const q = query(collection(db, path), orderBy('createdAtMs', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapDocToStoreOrder(d.id, d.data() as Record<string, unknown>));
    } catch (error) {
      if (isTransientOfflineError(error)) return [];
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async updateStoreOrderStatus(orderId: string, status: StoreOrderStatus, adminNote?: string): Promise<StoreOrderDTO[]> {
    if (!VALID_ORDER_STATUSES.has(status)) {
      throw new AppApiError('INVALID_STATUS', 'Status pesanan tidak valid.');
    }
    await waitForAuthReady();
    const path = `storeOrders/${orderId}`;
    const orderRef = doc(db, 'storeOrders', orderId);

    let existingSnap;
    try {
      existingSnap = await getDoc(orderRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    if (!existingSnap || !existingSnap.exists()) {
      throw new AppApiError('ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
    }
    const existingRaw = existingSnap.data() as Record<string, unknown>;
    const existingOrder = mapDocToStoreOrder(existingSnap.id, existingRaw);

    const cleanNote = String(adminNote ?? '').trim().slice(0, 240);
    const updateFields: Record<string, unknown> = {
      status,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    };

    if (status === 'approved' && !existingOrder.generatedKey) {
      const parsed = parseDurationLabelForLicense(existingOrder.durationLabel);
      const durationMs = parsed.unit === 'permanent' ? null : parsed.amount * UNIT_MS[parsed.unit];
      const now = Date.now();
      let keyVal = generateRandomKey();
      let licenseId = await hashKey(keyVal);
      let attempts = 0;
      while (attempts < 5) {
        const dupCheck = await getDoc(doc(db, 'licenses', licenseId)).catch((err) =>
          handleFirestoreError(err, OperationType.GET, `licenses/${licenseId}`)
        );
        if (!dupCheck.exists()) break;
        keyVal = generateRandomKey();
        licenseId = await hashKey(keyVal);
        attempts += 1;
      }
      const expiresAtMs = parsed.unit === 'permanent' ? null : now + (durationMs || 0);
      const maxDevices = Math.max(1, Math.min(99, Math.round(existingOrder.qty || 1)));
      const note = `Order ${existingOrder.invoiceId} - ${existingOrder.buyerName || 'Pembeli'}`.slice(0, 200);
      const licenseDoc = {
        key: keyVal,
        note,
        unit: parsed.unit,
        amount: parsed.amount,
        durationMs,
        extraMs: 0,
        maxDevices,
        usedDevices: [] as string[],
        boundUids: [] as string[],
        ownerUid: null as string | null,
        activateOnFirstLogin: false,
        autoStartAtMs: null as number | null,
        autoActivated: false,
        createdAtMs: now,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        activatedAtMs: now,
        expiresAtMs,
        blocked: false,
        blockedAtMs: null as number | null,
        blockedUntilMs: null as number | null,
        blockReason: '',
      };
      try {
        await setDoc(doc(db, 'licenses', licenseId), licenseDoc);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `licenses/${licenseId}`);
      }
      updateFields.generatedKey = keyVal;
      updateFields.generatedKeyExpiresAtMs = expiresAtMs;
    }

    try {
      await updateDoc(orderRef, updateFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    if (existingOrder.ticketHash && /^[a-f0-9]{64}$/.test(existingOrder.ticketHash)) {
      const statusRef = doc(db, 'orderStatus', existingOrder.ticketHash);
      try {
        const statusSnap = await getDoc(statusRef);
        const ticketUpdates: Record<string, unknown> = {
          status,
          adminNote: cleanNote,
          updatedAt: serverTimestamp(),
        };
        if (typeof updateFields.generatedKey === 'string') {
          ticketUpdates.generatedKey = updateFields.generatedKey;
          ticketUpdates.generatedKeyExpiresAtMs = updateFields.generatedKeyExpiresAtMs ?? null;
        }
        if (statusSnap.exists()) {
          await updateDoc(statusRef, ticketUpdates);
        } else {
          await setDoc(statusRef, {
            orderId: existingOrder.id,
            invoiceId: existingOrder.invoiceId,
            productId: existingOrder.productId,
            productName: existingOrder.productName,
            durationLabel: existingOrder.durationLabel,
            unitPrice: existingOrder.unitPrice,
            qty: existingOrder.qty,
            totalPrice: existingOrder.totalPrice,
            paymentMethod: existingOrder.paymentMethod,
            hwid: existingOrder.hwid,
            ownerUid: existingOrder.ownerUid,
            purchaseTimeText: existingOrder.purchaseTimeText,
            status,
            adminNote: cleanNote,
            ...(typeof ticketUpdates.generatedKey === 'string'
              ? {
                  generatedKey: ticketUpdates.generatedKey,
                  generatedKeyExpiresAtMs: ticketUpdates.generatedKeyExpiresAtMs ?? null,
                }
              : existingOrder.generatedKey
                ? {
                    generatedKey: existingOrder.generatedKey,
                    generatedKeyExpiresAtMs: existingOrder.generatedKeyExpiresAtMs ?? null,
                  }
                : {}),
            createdAtMs: existingOrder.createdAtMs || Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking sync to orderStatus mirror
      }
    }

    try {
      return await this.listAllStoreOrders();
    } catch {
      return [];
    }
  },

  async deleteStoreOrder(orderId: string): Promise<StoreOrderDTO[]> {
    await waitForAuthReady();
    const path = `storeOrders/${orderId}`;
    let ticketHash = '';
    try {
      const snap = await getDoc(doc(db, 'storeOrders', orderId));
      if (snap.exists()) {
        const raw = snap.data() as Record<string, unknown>;
        if (typeof raw.ticketHash === 'string' && /^[a-f0-9]{64}$/.test(raw.ticketHash)) {
          ticketHash = raw.ticketHash;
        }
      }
    } catch {
      // ignore pre-read failure
    }
    try {
      await deleteDoc(doc(db, 'storeOrders', orderId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    if (ticketHash) {
      try {
        await deleteDoc(doc(db, 'orderStatus', ticketHash));
      } catch {
        // ignore cleanup failure
      }
    }
    try {
      return await this.listAllStoreOrders();
    } catch {
      return [];
    }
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
