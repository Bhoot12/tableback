/**
 * Normalizes any Indian mobile string (+91, spaces, hyphens, leading 0)
 * into a strict 10-digit Indian mobile number starting with 6–9, or null.
 */
export function normalizeIndianMobile10(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  } else if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}

/**
 * Formats an Indian mobile number for Meta WhatsApp Cloud API (91XXXXXXXXXX).
 */
export function toWhatsAppIndiaNumber(raw: string | null | undefined): string | null {
  const mobile10 = normalizeIndianMobile10(raw);
  if (!mobile10) return null;
  return `91${mobile10}`;
}
