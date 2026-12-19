export type ReceptionBookingStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'checked_in'
  | 'checked_out';

export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';

export type RoomOperationalStatus = 'operational' | 'cleaning' | 'maintenance';

export interface ReceptionStaffMember {
  id: string;
  username: string;
  displayName: string;
  role: 'manager' | 'receptionist';
  createdAt?: string;
}

export interface ServerReservation {
  id: string;
  referenceCode: string;
  roomId: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  roomCount: number;
  nightlyRateUsd: number;
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  totalAmountUsd: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  sendReminders: boolean;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: ReceptionBookingStatus;
  cancellationRequested: boolean;
  modificationNote?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  infoRequestNote?: string;
  internalNotes: string;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  guestNotifiedAt?: string;
  guestNotificationSummary?: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface ServerNotification {
  id: string;
  type:
    | 'new_booking'
    | 'booking_approved'
    | 'booking_rejected'
    | 'cancellation_request'
    | 'info_requested'
    | 'checked_in'
    | 'checked_out'
    | 'room_status'
    | 'system';
  title: string;
  detail: string;
  reservationId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardMetrics {
  totalBookings: number;
  pendingCount: number;
  confirmedCount: number;
  todaysCheckIns: number;
  todaysCheckOuts: number;
  occupiedRooms: number;
  availableRooms: number;
  cancelledCount: number;
  rejectedCount: number;
  totalInventory: number;
  totalUsableRooms: number;
  maintenanceTotal: number;
  confirmedRevenueUsd: number;
  unreadNotifications: number;
}

export interface ReceptionRoomStatus {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string;
  nightlyRateUsd: number;
  totalInventory: number;
  maintenanceRooms: number;
  availableOverride: boolean;
  operationalStatus: RoomOperationalStatus;
  statusNote: string;
  occupiedNow: number;
  reservedToday: number;
  availableToday: number;
  updatedAt: string;
  upcomingReservations: {
    id: string;
    referenceCode: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
    roomCount: number;
    status: ReceptionBookingStatus;
  }[];
}

export interface PublicRoomAvailability {
  id: string;
  slug: string;
  name: string;
  nightlyRateUsd: number;
  totalInventory: number;
  availableOverride: boolean;
  operationalStatus: RoomOperationalStatus;
  availableUnits: number;
}

export interface PublicBookingConfirmation {
  referenceCode: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  roomCount: number;
  subtotalUsd: number;
  discountUsd: number;
  promoCode?: string;
  totalAmountUsd: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  status: ReceptionBookingStatus;
  createdAt: string;
}

export interface PublicLookupBooking {
  referenceCode: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  roomCount: number;
  totalAmountUsd: number;
  status: ReceptionBookingStatus;
  paymentStatus: PaymentStatus;
  cancellationRequested: boolean;
  rejectionReason?: string;
  infoRequestNote?: string;
  modificationNote?: string;
  createdAt: string;
}

// Keep session token strictly in memory (never localStorage or sessionStorage)
let inMemoryReceptionToken: string | null = null;

export function setReceptionToken(token: string | null): void {
  inMemoryReceptionToken = token;
}

export function getReceptionToken(): string | null {
  return inMemoryReceptionToken;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (auth && inMemoryReceptionToken) {
    headers.Authorization = `Bearer ${inMemoryReceptionToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      setupRequired?: boolean;
    };
    err.status = res.status;
    if ((data as { setupRequired?: boolean }).setupRequired) {
      err.setupRequired = true;
    }
    throw err;
  }

  return data;
}

// ==================== PUBLIC ENDPOINTS ====================

export async function fetchPublicRoomAvailability(
  checkIn?: string,
  checkOut?: string,
): Promise<{ checkIn: string; checkOut: string; rooms: PublicRoomAvailability[] }> {
  const params = new URLSearchParams();
  if (checkIn) params.set('checkIn', checkIn);
  if (checkOut) params.set('checkOut', checkOut);
  const qs = params.toString();
  return requestJson(`/api/public/rooms${qs ? `?${qs}` : ''}`);
}

export async function submitPublicBooking(payload: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  roomCount: number;
  promoCode?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  sendReminders?: boolean;
  paymentMethod?: string;
}): Promise<{ booking: PublicBookingConfirmation }> {
  return requestJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function lookupPublicBooking(
  referenceCode: string,
  email: string,
): Promise<{ booking: PublicLookupBooking }> {
  const params = new URLSearchParams({
    ref: referenceCode.trim().toUpperCase(),
    email: email.trim().toLowerCase(),
  });
  return requestJson(`/api/public/booking-lookup?${params.toString()}`);
}

export async function submitPublicBookingRequest(payload: {
  referenceCode: string;
  email: string;
  type: 'cancel' | 'modify';
  note: string;
}): Promise<{ ok: boolean; message: string }> {
  return requestJson('/api/public/booking-request', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ==================== RECEPTION AUTH ENDPOINTS ====================

export async function fetchReceptionAuthStatus(): Promise<{
  portalName: string;
  envConfigured: boolean;
  setupRequired: boolean;
  staffCount: number;
}> {
  return requestJson('/api/reception/auth/status');
}

export async function setupReceptionAdmin(payload: {
  displayName: string;
  username: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; staff: ReceptionStaffMember }> {
  return requestJson('/api/reception/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginReception(payload: {
  username?: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; staff: ReceptionStaffMember }> {
  return requestJson('/api/reception/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentStaff(): Promise<{ staff: ReceptionStaffMember }> {
  return requestJson('/api/reception/auth/me', {}, true);
}

export async function logoutReception(): Promise<void> {
  try {
    await requestJson('/api/reception/auth/logout', { method: 'POST' }, true);
  } finally {
    setReceptionToken(null);
  }
}

export async function fetchSseTicket(): Promise<{ ticket: string }> {
  return requestJson('/api/reception/stream-ticket', { method: 'POST' }, true);
}

// ==================== RECEPTION OPERATIONS ENDPOINTS ====================

export async function fetchReceptionDashboard(): Promise<{
  today: string;
  metrics: DashboardMetrics;
  recentPending: ServerReservation[];
  expectedArrivalsToday: ServerReservation[];
  stayingNow: ServerReservation[];
}> {
  return requestJson('/api/reception/dashboard', {}, true);
}

export async function fetchReceptionBookings(filters: {
  status?: string;
  search?: string;
  sort?: 'created_at' | 'check_in';
}): Promise<{ bookings: ServerReservation[] }> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  if (filters.sort) params.set('sort', filters.sort);
  return requestJson(`/api/reception/bookings?${params.toString()}`, {}, true);
}

export async function fetchReceptionBookingDetail(id: string): Promise<{
  booking: ServerReservation;
  availabilityCheck: {
    roomName: string;
    requestedUnits: number;
    availableUnitsForDates: number;
    canApprove: boolean;
  };
  auditLog: AuditLogEntry[];
}> {
  return requestJson(`/api/reception/bookings/${encodeURIComponent(id)}`, {}, true);
}

export async function approveBooking(id: string): Promise<{ booking: ServerReservation; message: string }> {
  return requestJson(`/api/reception/bookings/${encodeURIComponent(id)}/approve`, { method: 'POST' }, true);
}

export async function rejectBooking(id: string, reason: string): Promise<{ booking: ServerReservation }> {
  return requestJson(
    `/api/reception/bookings/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
    true,
  );
}

export async function requestBookingInfo(id: string, note: string): Promise<{ booking: ServerReservation }> {
  return requestJson(
    `/api/reception/bookings/${encodeURIComponent(id)}/request-info`,
    { method: 'POST', body: JSON.stringify({ note }) },
    true,
  );
}

export async function cancelBooking(id: string, reason: string): Promise<{ booking: ServerReservation }> {
  return requestJson(
    `/api/reception/bookings/${encodeURIComponent(id)}/cancel`,
    { method: 'POST', body: JSON.stringify({ reason }) },
    true,
  );
}

export async function checkInBooking(id: string): Promise<{ booking: ServerReservation }> {
  return requestJson(`/api/reception/bookings/${encodeURIComponent(id)}/check-in`, { method: 'POST' }, true);
}

export async function checkOutBooking(id: string): Promise<{ booking: ServerReservation }> {
  return requestJson(`/api/reception/bookings/${encodeURIComponent(id)}/check-out`, { method: 'POST' }, true);
}

export async function updateBookingNotes(
  id: string,
  payload: { internalNotes?: string; paymentStatus?: PaymentStatus },
): Promise<{ booking: ServerReservation }> {
  return requestJson(
    `/api/reception/bookings/${encodeURIComponent(id)}/notes`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    true,
  );
}

export async function fetchReceptionRooms(): Promise<{ rooms: ReceptionRoomStatus[] }> {
  return requestJson('/api/reception/rooms', {}, true);
}

export async function updateReceptionRoom(
  id: string,
  payload: {
    operationalStatus?: RoomOperationalStatus;
    maintenanceRooms?: number;
    availableOverride?: boolean;
    statusNote?: string;
  },
): Promise<{ ok: boolean }> {
  return requestJson(
    `/api/reception/rooms/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    true,
  );
}

export async function fetchReceptionNotifications(): Promise<{
  notifications: ServerNotification[];
  upcomingArrivals: { id: string; referenceCode: string; guestName: string; roomName: string; date: string; roomCount: number }[];
  upcomingDepartures: { id: string; referenceCode: string; guestName: string; roomName: string; date: string; roomCount: number }[];
}> {
  return requestJson('/api/reception/notifications', {}, true);
}

export async function markAllReceptionNotificationsRead(): Promise<{ ok: boolean }> {
  return requestJson('/api/reception/notifications/read-all', { method: 'POST' }, true);
}

export async function markReceptionNotificationRead(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/reception/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }, true);
}

export async function fetchStaffList(): Promise<{ staff: ReceptionStaffMember[] }> {
  return requestJson('/api/reception/staff', {}, true);
}

export async function createStaffAccount(payload: {
  username: string;
  displayName: string;
  role: 'manager' | 'receptionist';
  password: string;
}): Promise<{ staff: ReceptionStaffMember }> {
  return requestJson(
    '/api/reception/staff',
    { method: 'POST', body: JSON.stringify(payload) },
    true,
  );
}
