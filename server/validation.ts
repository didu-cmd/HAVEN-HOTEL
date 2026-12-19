export interface DateRangeInput {
  checkIn: string;
  checkOut: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,22}$/;
const REF_CODE_RE = /^HVN-\d{4}-\d{4,6}$/;

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const [y1, m1, d1] = checkIn.split('-').map(Number);
  const [y2, m2, d2] = checkOut.split('-').map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 160 && EMAIL_RE.test(value.trim());
}

export function isValidPhone(value: unknown): value is string {
  return typeof value === 'string' && PHONE_RE.test(value.trim());
}

export function isValidReferenceCode(value: unknown): value is string {
  return typeof value === 'string' && REF_CODE_RE.test(value.trim().toUpperCase());
}

export function validateBookingDates(checkIn: unknown, checkOut: unknown): string | null {
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
    return 'Please provide valid check-in and check-out dates (YYYY-MM-DD).';
  }
  const today = getTodayIso();
  if (checkIn < today) {
    return 'Check-in date cannot be in the past.';
  }
  if (checkOut <= checkIn) {
    return 'Check-out date must be after check-in date.';
  }
  if (calculateNights(checkIn, checkOut) > 90) {
    return 'Maximum online reservation length is 90 nights. Please contact reception directly.';
  }
  return null;
}

export const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: ['checked_out'],
  checked_out: [],
  rejected: [],
  cancelled: [],
};

export function canTransitionStatus(current: string, next: string): boolean {
  const allowed = ALLOWED_STATUS_TRANSITIONS[current] ?? [];
  return allowed.includes(next);
}

export const VALID_BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'rejected',
  'cancelled',
  'checked_in',
  'checked_out',
] as const;

export const VALID_PAYMENT_STATUSES = [
  'unpaid',
  'deposit_paid',
  'paid',
  'refunded',
] as const;

export const VALID_ROOM_OPERATIONAL_STATUSES = [
  'operational',
  'cleaning',
  'maintenance',
] as const;

export function parsePositiveInt(value: unknown, min: number, max: number): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}
