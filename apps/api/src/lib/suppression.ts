import crypto from 'node:crypto';
import type { AppDb } from '../db/client.js';

function getCurrentPepperVersion(): number {
  const raw = Number(process.env.WA_SUPPRESSION_CURRENT_VERSION || '1');
  return Number.isInteger(raw) && raw >= 1 ? raw : 1;
}

function getPepperSecret(version: number): string {
  const explicit = process.env[`WA_SUPPRESSION_PEPPER_V${version}`]?.trim();
  if (explicit) return explicit;
  const fallbackBase =
    process.env.WA_SUPPRESSION_PEPPER?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    'tableback-local-suppression-pepper';
  return `${fallbackBase}:v${version}`;
}

export function normalizePhone10(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function hmacPhone(phone10: string, pepperVersion = getCurrentPepperVersion()): string {
  const clean = normalizePhone10(phone10);
  return crypto.createHmac('sha256', getPepperSecret(pepperVersion)).update(clean).digest('hex');
}

/**
 * Records a global cross-tenant STOP ALL suppression keyed by (pepper_version, phone_hmac).
 */
export function recordGlobalSuppression(
  db: AppDb,
  phone: string,
  now = new Date(),
  versionOverride?: number
): { pepperVersion: number; phoneHmac: string } {
  const clean = normalizePhone10(phone);
  const v = versionOverride ?? getCurrentPepperVersion();
  const digest = hmacPhone(clean, v);
  db.prepare(
    `INSERT OR IGNORE INTO global_wa_suppressions (pepper_version, phone_hmac, created_at)
     VALUES (?, ?, ?)`
  ).run(v, digest, now.toISOString());
  return { pepperVersion: v, phoneHmac: digest };
}

/**
 * Checks global STOP ALL suppression across current AND previous pepper versions
 * using the composite-PK tuple lookup so rolling v1 -> v2 rotation never drops a suppression.
 */
export function isGloballySuppressed(db: AppDb, phone: string): boolean {
  const clean = normalizePhone10(phone);
  if (!/^[6-9]\d{9}$/.test(clean)) return false;
  const vCurr = getCurrentPepperVersion();
  const vPrev = Math.max(1, vCurr - 1);
  const hmacCurr = hmacPhone(clean, vCurr);
  const hmacPrev = hmacPhone(clean, vPrev);
  const row = db
    .prepare(
      `SELECT 1 FROM global_wa_suppressions
       WHERE (pepper_version, phone_hmac) IN ((?, ?), (?, ?))
       LIMIT 1`
    )
    .get(vCurr, hmacCurr, vPrev, hmacPrev);
  return Boolean(row);
}
