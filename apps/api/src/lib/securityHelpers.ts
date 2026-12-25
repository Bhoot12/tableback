import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';
import { generateCouponCode, newId } from './crypto.js';

function getPassTokenSecret(): string {
  const secret = process.env.JWT_SECRET?.trim() || process.env.ENCRYPTION_KEY?.trim();
  if (secret && secret.length >= 16) return secret;
  return 'tableback-dev-pass-token-secret-change-in-prod';
}

export function signPassToken(cafeId: string, phone: string, couponCode: string): string {
  return crypto
    .createHmac('sha256', getPassTokenSecret())
    .update(`${cafeId}:${phone}:${couponCode}`)
    .digest('hex')
    .slice(0, 32);
}

export function verifyPassToken(
  cafeId: string,
  phone: string,
  couponCode: string,
  provided: string | null | undefined
): boolean {
  if (!provided || typeof provided !== 'string') return false;
  const expected = signPassToken(cafeId, phone, couponCode);
  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function mintUniquePassCode(db: AppDb, cafeId: string, prefix: string): string {
  let code = generateCouponCode(prefix);
  let tries = 0;
  while (
    tries < 30 &&
    (db.prepare('SELECT 1 FROM customers WHERE cafe_id = ? AND coupon_code = ?').get(cafeId, code) ||
      db.prepare('SELECT 1 FROM qr_passes WHERE cafe_id = ? AND coupon_code = ?').get(cafeId, code))
  ) {
    code = generateCouponCode(prefix);
    tries += 1;
  }
  return code;
}

/**
 * Ensures a guest has an active single-use pass code for a campaign/birthday/festival/winback.
 * If their welcome coupon is still unredeemed, returns their existing code;
 * if already redeemed, mints a fresh unique single-use voucher in qr_passes!
 */
export function ensureActiveVoucherForCustomer(
  db: AppDb,
  cafeId: string,
  customerId: string,
  prefix: string,
  validDays = 30
): string {
  const cust = db
    .prepare('SELECT coupon_code, coupon_redeemed_at FROM customers WHERE id = ? AND cafe_id = ?')
    .get(customerId, cafeId) as { coupon_code: string; coupon_redeemed_at: string | null } | undefined;

  if (!cust) return mintUniquePassCode(db, cafeId, prefix);
  if (!cust.coupon_redeemed_at) return cust.coupon_code;

  // Welcome coupon already used — mint a fresh unique single-use promo voucher
  const freshCode = mintUniquePassCode(db, cafeId, prefix);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + Math.max(1, validDays) * 86400 * 1000).toISOString();
  db.prepare(`
    INSERT INTO qr_passes (id, cafe_id, customer_id, coupon_code, status, expires_at, created_at)
    VALUES (?, ?, ?, ?, 'active', ?, ?)
  `).run(newId('pass'), cafeId, customerId, freshCode, expiresAt, now.toISOString());
  return freshCode;
}

const DAYS_IN_MONTH = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Validates MM-DD or YYYY-MM-DD calendar dates (blocks Feb 30/31, Apr 31, month 13, etc.).
 */
export function isValidBirthdayString(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return true;
  const s = raw.trim();
  let year: number | null = null;
  let month = 0;
  let day = 0;

  if (/^\d{2}-\d{2}$/.test(s)) {
    const [m, d] = s.split('-').map(Number);
    month = m;
    day = d;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    year = y;
    month = m;
    day = d;
  } else {
    return false;
  }

  if (month < 1 || month > 12) return false;
  if (day < 1 || day > DAYS_IN_MONTH[month]) return false;
  if (year !== null) {
    const nowYear = new Date().getUTCFullYear();
    if (year < 1900 || year > nowYear) return false;
    if (month === 2 && day === 29) {
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      if (!leap) return false;
    }
  }
  return true;
}

export function isValidWhatsAppUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true;
  return /^https:\/\/(whatsapp\.com\/channel\/|chat\.whatsapp\.com\/|wa\.me\/)/i.test(url.trim());
}

export function isValidImageUrl(val: string | null | undefined): boolean {
  if (val === undefined || val === null || val === '') return true;
  return (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val) ||
    /^https?:\/\//i.test(val) ||
    val.startsWith('/images/')
  );
}

/**
 * Protects exported CSV spreadsheets from Excel/Calc formula injection (DDE).
 */
export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const needsPrefix = /^[=+\-@\t\r]/.test(s);
  const safe = needsPrefix ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Per-account failed login lockout (stops 4-digit PIN brute-forcing)
const failedLoginMap = new Map<string, { count: number; lockedUntil: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export function checkLoginLockout(key: string): { locked: boolean; retryMinutes?: number } {
  const rec = failedLoginMap.get(key);
  if (!rec) return { locked: false };
  if (rec.lockedUntil > Date.now()) {
    return { locked: true, retryMinutes: Math.max(1, Math.ceil((rec.lockedUntil - Date.now()) / 60000)) };
  }
  if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
    failedLoginMap.delete(key);
  }
  return { locked: false };
}

export function recordFailedLogin(key: string): { locked: boolean; attemptsRemaining: number } {
  const curr = failedLoginMap.get(key) || { count: 0, lockedUntil: 0 };
  const nextCount = curr.count + 1;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    failedLoginMap.set(key, { count: nextCount, lockedUntil: Date.now() + LOCKOUT_MS });
    return { locked: true, attemptsRemaining: 0 };
  }
  failedLoginMap.set(key, { count: nextCount, lockedUntil: 0 });
  return { locked: false, attemptsRemaining: MAX_FAILED_ATTEMPTS - nextCount };
}

export function clearLoginLockout(key: string): void {
  failedLoginMap.delete(key);
}

export function resetAllLoginLockouts(): void {
  failedLoginMap.clear();
}
