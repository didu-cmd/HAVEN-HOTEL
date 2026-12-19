import { Reservation, RoomCategory } from '../types/hotel';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const nextY = date.getFullYear();
  const nextM = String(date.getMonth() + 1).padStart(2, '0');
  const nextD = String(date.getDate()).padStart(2, '0');
  return `${nextY}-${nextM}-${nextD}`;
}

export function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - start.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights > 0 ? nights : 0;
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function getAvailableRoomCount(
  room: RoomCategory,
  checkIn: string,
  checkOut: string,
  reservations: Reservation[],
): number {
  if (!room.availableOverride || room.totalInventory <= 0) {
    return 0;
  }
  if (!checkIn || !checkOut || calculateNights(checkIn, checkOut) <= 0) {
    return room.totalInventory;
  }

  const bookedCount = reservations
    .filter((res) => res.roomId === room.id && res.status !== 'cancelled' && res.status !== 'checked_out')
    .filter((res) => datesOverlap(checkIn, checkOut, res.checkIn, res.checkOut))
    .reduce((sum, res) => sum + res.roomCount, 0);

  return Math.max(0, room.totalInventory - bookedCount);
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return 'Select date';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `HVN-${year}-${num}`;
}

export function getReservationStatusLabel(status: Reservation['status']): string {
  switch (status) {
    case 'pending_review':
      return 'Pending Review';
    case 'confirmed':
      return 'Confirmed';
    case 'checked_in':
      return 'Checked In';
    case 'checked_out':
      return 'Checked Out';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function validateBookingDates(
  checkIn: string,
  checkOut: string,
): string | null {
  const today = getTodayIso();
  if (!checkIn || !checkOut) {
    return 'Please select both check-in and check-out dates.';
  }
  if (checkIn < today) {
    return 'Check-in date cannot be in the past.';
  }
  if (checkOut <= checkIn) {
    return 'Check-out date must be after your check-in date.';
  }
  return null;
}
