import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  clearAuthAttemptsForIp,
  consumeSseTicket,
  createSession,
  createSseTicket,
  findActiveStaffByUsername,
  getEnvReceptionPassword,
  hasConfiguredStaffAccounts,
  hashPassword,
  listActiveStaff,
  rateLimitAuth,
  requireManagerRole,
  requireReceptionAuth,
  revokeSession,
  verifyEnvPassword,
  verifyPassword,
} from './server/auth.ts';
import {
  appendAuditLog,
  createNotification,
  generateId,
  generateUniqueReference,
  getAvailableUnitsForRoom,
  getBookedRoomUnits,
  getDb,
  type NotificationRow,
  type ReservationRow,
  type RoomRow,
  withImmediateTransaction,
} from './server/db.ts';
import {
  calculateNights,
  canTransitionStatus,
  getTodayIso,
  isValidEmail,
  isValidIsoDate,
  isValidPhone,
  isValidReferenceCode,
  parsePositiveInt,
  sanitizeText,
  VALID_BOOKING_STATUSES,
  VALID_PAYMENT_STATUSES,
  VALID_ROOM_OPERATIONAL_STATUSES,
  validateBookingDates,
} from './server/validation.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Ensure database is initialized & seeded on boot
getDb();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// Baseline security headers (omitting X-Frame-Options for AI Studio preview iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Active SSE reception connections
interface SseClient {
  id: string;
  res: Response;
}
const sseClients = new Map<string, SseClient>();

function broadcastReceptionEvent(event: string, payload: Record<string, unknown>): void {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(data);
    } catch {
      sseClients.delete(id);
    }
  }
}

// Keep SSE connections alive every 25s
setInterval(() => {
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(': keepalive\n\n');
    } catch {
      sseClients.delete(id);
    }
  }
}, 25000).unref();

function serializeReservation(row: ReservationRow) {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    roomId: row.room_id,
    roomName: row.room_name,
    checkIn: row.check_in,
    checkOut: row.check_out,
    nights: row.nights,
    adults: row.adults,
    children: row.children,
    roomCount: row.room_count,
    nightlyRateUsd: row.nightly_rate_usd,
    subtotalUsd: row.subtotal_usd,
    discountUsd: row.discount_usd,
    promoCode: row.promo_code || undefined,
    totalAmountUsd: row.total_amount_usd,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    guestPhone: row.guest_phone,
    specialRequests: row.special_requests,
    sendReminders: Boolean(row.send_reminders),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    status: row.status,
    cancellationRequested: Boolean(row.cancellation_requested),
    modificationNote: row.modification_note || undefined,
    approvedBy: row.approved_by || undefined,
    approvedAt: row.approved_at || undefined,
    rejectionReason: row.rejection_reason || undefined,
    infoRequestNote: row.info_request_note || undefined,
    internalNotes: row.internal_notes,
    actualCheckInAt: row.actual_check_in_at || undefined,
    actualCheckOutAt: row.actual_check_out_at || undefined,
    guestNotifiedAt: row.guest_notified_at || undefined,
    guestNotificationSummary: row.guest_notification_summary || undefined,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeNotification(row: NotificationRow) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    detail: row.detail,
    reservationId: row.reservation_id,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

// ==================== PUBLIC API ====================

app.get('/api/public/rooms', (req: Request, res: Response) => {
  const db = getDb();
  const checkIn = typeof req.query.checkIn === 'string' && isValidIsoDate(req.query.checkIn)
    ? req.query.checkIn
    : getTodayIso();
  const tomorrowDate = new Date(`${checkIn}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const defaultOut = tomorrowDate.toISOString().slice(0, 10);
  const checkOut = typeof req.query.checkOut === 'string' && isValidIsoDate(req.query.checkOut) && req.query.checkOut > checkIn
    ? req.query.checkOut
    : defaultOut;

  const rooms = db.prepare('SELECT * FROM rooms ORDER BY nightly_rate_usd ASC').all() as unknown as RoomRow[];
  res.json({
    checkIn,
    checkOut,
    rooms: rooms.map((room) => {
      const availableUnits = getAvailableUnitsForRoom(db, room, checkIn, checkOut);
      return {
        id: room.id,
        slug: room.slug,
        name: room.name,
        nightlyRateUsd: room.nightly_rate_usd,
        totalInventory: room.total_inventory,
        availableOverride: Boolean(room.available_override) && room.operational_status !== 'maintenance',
        operationalStatus: room.operational_status,
        availableUnits,
      };
    }),
  });
});

app.get('/api/public/promos', (_req: Request, res: Response) => {
  const db = getDb();
  const promos = db
    .prepare('SELECT code, label, discount_percent, min_nights, expires_at FROM promo_codes WHERE active = 1')
    .all() as unknown as {
      code: string;
      label: string;
      discount_percent: number;
      min_nights: number;
      expires_at: string;
    }[];
  res.json({
    promos: promos.map((p) => ({
      code: p.code,
      label: p.label,
      discountPercent: p.discount_percent,
      minNights: p.min_nights,
      expiresAt: p.expires_at,
    })),
  });
});

app.post('/api/bookings', (req: Request, res: Response) => {
  const body = req.body || {};
  const roomId = sanitizeText(body.roomId, 64);
  const checkIn = sanitizeText(body.checkIn, 12);
  const checkOut = sanitizeText(body.checkOut, 12);
  const guestName = sanitizeText(body.guestName, 120);
  const guestEmail = sanitizeText(body.guestEmail, 160).toLowerCase();
  const guestPhone = sanitizeText(body.guestPhone, 40);
  const specialRequests = sanitizeText(body.specialRequests, 1000);
  const promoCodeRaw = sanitizeText(body.promoCode, 40).toUpperCase();
  const sendReminders = Boolean(body.sendReminders);
  const paymentMethod = ['pay_at_hotel', 'telebirr_preview', 'card_preview'].includes(body.paymentMethod)
    ? String(body.paymentMethod)
    : 'pay_at_hotel';

  const adults = parsePositiveInt(body.adults, 1, 20);
  const children = parsePositiveInt(body.children ?? 0, 0, 15);
  const roomCount = parsePositiveInt(body.roomCount ?? 1, 1, 10);

  if (!roomId) {
    res.status(400).json({ error: 'Please select a valid room category.' });
    return;
  }
  const dateErr = validateBookingDates(checkIn, checkOut);
  if (dateErr) {
    res.status(400).json({ error: dateErr });
    return;
  }
  if (!guestName || guestName.length < 2) {
    res.status(400).json({ error: 'Please enter the primary guest full name.' });
    return;
  }
  if (!isValidEmail(guestEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!isValidPhone(guestPhone)) {
    res.status(400).json({ error: 'Please enter a valid contact phone number.' });
    return;
  }
  if (adults === null || children === null || roomCount === null) {
    res.status(400).json({ error: 'Invalid guest or room count.' });
    return;
  }

  try {
    const result = withImmediateTransaction((db) => {
      const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(roomId) as RoomRow | undefined;
      if (!room) {
        return { error: 'Selected room category was not found.', status: 404 as const };
      }
      if (!room.available_override || room.operational_status === 'maintenance') {
        return { error: `${room.name} is temporarily unavailable for booking.`, status: 409 as const };
      }
      if (adults + children > room.max_occupancy * roomCount) {
        return {
          error: `Selected occupancy exceeds room capacity (max ${room.max_occupancy * roomCount} guests).`,
          status: 400 as const,
        };
      }

      const availableUnits = getAvailableUnitsForRoom(db, room, checkIn, checkOut);
      if (availableUnits < roomCount) {
        return {
          error:
            availableUnits === 0
              ? `No ${room.name} units remain available for ${checkIn} to ${checkOut}.`
              : `Only ${availableUnits} ${room.name} unit(s) remain available for those dates.`,
          status: 409 as const,
        };
      }

      const nights = calculateNights(checkIn, checkOut);
      const subtotalUsd = Math.round(room.nightly_rate_usd * nights * roomCount * 100) / 100;

      // Server-side promo validation (never trust client discount/total)
      let appliedPromoCode: string | null = null;
      let discountUsd = 0;
      if (promoCodeRaw) {
        const promo = db
          .prepare('SELECT * FROM promo_codes WHERE UPPER(code) = ? AND active = 1')
          .get(promoCodeRaw) as
          | { code: string; discount_percent: number; min_nights: number; expires_at: string }
          | undefined;
        if (promo && nights >= promo.min_nights && promo.expires_at >= getTodayIso()) {
          appliedPromoCode = promo.code;
          discountUsd = Math.round((subtotalUsd * promo.discount_percent) / 100);
        }
      }

      const totalAmountUsd = Math.max(0, Math.round((subtotalUsd - discountUsd) * 100) / 100);
      const id = generateId('res');
      const referenceCode = generateUniqueReference(db);
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO reservations (
          id, reference_code, room_id, room_name, check_in, check_out, nights,
          adults, children, room_count, nightly_rate_usd, subtotal_usd, discount_usd,
          promo_code, total_amount_usd, guest_name, guest_email, guest_phone,
          special_requests, send_reminders, payment_method, payment_status,
          status, cancellation_requested, internal_notes, source, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending', 0, '', 'public_website', ?, ?)
      `).run(
        id,
        referenceCode,
        room.id,
        room.name,
        checkIn,
        checkOut,
        nights,
        adults,
        children,
        roomCount,
        room.nightly_rate_usd,
        subtotalUsd,
        discountUsd,
        appliedPromoCode,
        totalAmountUsd,
        guestName,
        guestEmail,
        guestPhone,
        specialRequests,
        sendReminders ? 1 : 0,
        paymentMethod,
        now,
        now,
      );

      appendAuditLog(
        db,
        id,
        guestName,
        'guest',
        'BOOKING_SUBMITTED',
        `Submitted via public website (${room.name} × ${roomCount}, ${checkIn} to ${checkOut}). Status set to PENDING.`,
      );

      const notif = createNotification(
        db,
        'new_booking',
        `New booking request · ${referenceCode}`,
        `${guestName} requested ${roomCount} × ${room.name} (${checkIn} to ${checkOut}).`,
        id,
      );

      const created = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as unknown as ReservationRow;
      return { created, notif, status: 201 as const };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const booking = serializeReservation(result.created);
    broadcastReceptionEvent('booking_created', {
      booking,
      notification: serializeNotification(result.notif),
    });

    res.status(201).json({
      booking: {
        referenceCode: booking.referenceCode,
        roomName: booking.roomName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        adults: booking.adults,
        children: booking.children,
        roomCount: booking.roomCount,
        subtotalUsd: booking.subtotalUsd,
        discountUsd: booking.discountUsd,
        promoCode: booking.promoCode,
        totalAmountUsd: booking.totalAmountUsd,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        status: booking.status,
        createdAt: booking.createdAt,
      },
    });
  } catch (err) {
    console.error('Error creating reservation:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Unable to record reservation right now. Please contact reception.' });
  }
});

// Safe guest status lookup requiring exact reference code AND matching email
app.get('/api/public/booking-lookup', (req: Request, res: Response) => {
  const ref = sanitizeText(req.query.ref, 32).toUpperCase();
  const email = sanitizeText(req.query.email, 160).toLowerCase();
  if (!isValidReferenceCode(ref) || !isValidEmail(email)) {
    res.status(400).json({ error: 'Provide both a valid booking reference (HVN-YYYY-XXXX) and matching email.' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare('SELECT * FROM reservations WHERE reference_code = ? AND LOWER(guest_email) = ?')
    .get(ref, email) as ReservationRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'No reservation found matching that reference and email address.' });
    return;
  }

  res.json({
    booking: {
      referenceCode: row.reference_code,
      roomName: row.room_name,
      checkIn: row.check_in,
      checkOut: row.check_out,
      nights: row.nights,
      adults: row.adults,
      children: row.children,
      roomCount: row.room_count,
      totalAmountUsd: row.total_amount_usd,
      status: row.status,
      paymentStatus: row.payment_status,
      cancellationRequested: Boolean(row.cancellation_requested),
      rejectionReason: row.rejection_reason || undefined,
      infoRequestNote: row.info_request_note || undefined,
      modificationNote: row.modification_note || undefined,
      createdAt: row.created_at,
    },
  });
});

// Guest modification or cancellation request (requires matching ref + email)
app.post('/api/public/booking-request', (req: Request, res: Response) => {
  const body = req.body || {};
  const ref = sanitizeText(body.referenceCode, 32).toUpperCase();
  const email = sanitizeText(body.email, 160).toLowerCase();
  const type = body.type === 'cancel' ? 'cancel' : 'modify';
  const note = sanitizeText(body.note, 600);

  if (!isValidReferenceCode(ref) || !isValidEmail(email)) {
    res.status(400).json({ error: 'Valid booking reference and matching email are required.' });
    return;
  }

  const result = withImmediateTransaction((db) => {
    const row = db
      .prepare('SELECT * FROM reservations WHERE reference_code = ? AND LOWER(guest_email) = ?')
      .get(ref, email) as ReservationRow | undefined;
    if (!row) {
      return { error: 'Matching reservation not found.', status: 404 as const };
    }
    if (['cancelled', 'rejected', 'checked_out'].includes(row.status)) {
      return { error: 'This reservation can no longer be modified online.', status: 409 as const };
    }

    const now = new Date().toISOString();
    const message = note || (type === 'cancel' ? 'Guest requested cancellation review.' : 'Guest requested modification.');

    if (type === 'cancel') {
      db.prepare(`
        UPDATE reservations
        SET cancellation_requested = 1, modification_note = ?, updated_at = ?
        WHERE id = ?
      `).run(message, now, row.id);
    } else {
      db.prepare(`
        UPDATE reservations
        SET modification_note = ?, updated_at = ?
        WHERE id = ?
      `).run(message, now, row.id);
    }

    appendAuditLog(
      db,
      row.id,
      row.guest_name,
      'guest',
      type === 'cancel' ? 'CANCELLATION_REQUESTED' : 'MODIFICATION_REQUESTED',
      message,
    );

    const notif = createNotification(
      db,
      'cancellation_request',
      type === 'cancel'
        ? `Cancellation request · ${row.reference_code}`
        : `Modification request · ${row.reference_code}`,
      `${row.guest_name}: ${message}`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  broadcastReceptionEvent('booking_updated', {
    booking: serializeReservation(result.updated),
    notification: serializeNotification(result.notif),
  });

  res.json({ ok: true, message: 'Your request has been sent to Haven Hotel Reception.' });
});

// ==================== RECEPTION AUTH API ====================

app.get('/api/reception/auth/status', (_req: Request, res: Response) => {
  const envConfigured = getEnvReceptionPassword().length > 0;
  const hasStaff = hasConfiguredStaffAccounts();
  res.json({
    portalName: 'Haven Hotel Reception',
    envConfigured,
    setupRequired: !envConfigured && !hasStaff,
    staffCount: hasStaff ? listActiveStaff().length : 0,
  });
});

// One-time bootstrap setup when no RECEPTION_ACCESS_PASSWORD env secret and no staff accounts exist
app.post('/api/reception/auth/setup', rateLimitAuth, (req: Request, res: Response) => {
  if (getEnvReceptionPassword().length > 0) {
    res.status(403).json({
      error: 'Reception password is managed via server environment configuration.',
    });
    return;
  }

  const displayName = sanitizeText(req.body?.displayName, 80) || 'Reception Manager';
  const username = sanitizeText(req.body?.username, 40).toLowerCase() || 'manager';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }

  const result = withImmediateTransaction((db) => {
    const existing = db.prepare('SELECT COUNT(*) as count FROM staff_accounts').get() as { count: number };
    if (existing.count > 0) {
      return { error: 'Reception portal has already been initialized. Please sign in.', status: 409 as const };
    }

    const { hash, salt } = hashPassword(password);
    const id = generateId('stf');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO staff_accounts (id, username, display_name, role, password_hash, password_salt, active, created_at)
      VALUES (?, ?, ?, 'manager', ?, ?, 1, ?)
    `).run(id, username, displayName, hash, salt, now);

    return {
      staff: {
        id,
        username,
        displayName,
        role: 'manager' as const,
      },
      status: 201 as const,
    };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  clearAuthAttemptsForIp(req);
  const session = createSession(result.staff);
  res.status(201).json({
    token: session.token,
    expiresAt: session.expiresAt,
    staff: result.staff,
  });
});

app.post('/api/reception/auth/login', rateLimitAuth, (req: Request, res: Response) => {
  const username = sanitizeText(req.body?.username, 60).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!password) {
    res.status(400).json({ error: 'Please enter the reception password.' });
    return;
  }

  const envPassword = getEnvReceptionPassword();

  // Check if staff account matches username first (allows individual receptionist logins)
  if (username) {
    const account = findActiveStaffByUsername(username);
    if (account && verifyPassword(password, account.password_hash, account.password_salt)) {
      clearAuthAttemptsForIp(req);
      const staff = {
        id: account.id,
        username: account.username,
        displayName: account.display_name,
        role: account.role,
      };
      const session = createSession(staff);
      res.json({ token: session.token, expiresAt: session.expiresAt, staff });
      return;
    }
  } else {
    // Allow password-only reception desk login against primary manager / env secret
    const accounts = listActiveStaff();
    const matched = accounts.find((acc) =>
      verifyPassword(password, acc.password_hash, acc.password_salt),
    );
    if (matched) {
      clearAuthAttemptsForIp(req);
      const staff = {
        id: matched.id,
        username: matched.username,
        displayName: matched.display_name,
        role: matched.role,
      };
      const session = createSession(staff);
      res.json({ token: session.token, expiresAt: session.expiresAt, staff });
      return;
    }
  }

  // Env-configured password always grants manager access and overrides bootstrap setup
  if (envPassword.length > 0 && verifyEnvPassword(password, envPassword)) {
    clearAuthAttemptsForIp(req);
    const staff = {
      id: 'env-manager',
      username: username || 'manager',
      displayName: 'Reception Manager',
      role: 'manager' as const,
    };
    const session = createSession(staff);
    res.json({ token: session.token, expiresAt: session.expiresAt, staff });
    return;
  }

  if (!envPassword && !hasConfiguredStaffAccounts()) {
    res.status(409).json({
      error: 'Reception portal has not been initialized yet. Complete first-run setup.',
      setupRequired: true,
    });
    return;
  }

  res.status(401).json({ error: 'Invalid credentials. Access to Haven Hotel Reception denied.' });
});

app.get('/api/reception/auth/me', requireReceptionAuth, (req: Request, res: Response) => {
  res.json({ staff: req.staff });
});

app.post('/api/reception/auth/logout', requireReceptionAuth, (req: Request, res: Response) => {
  if (req.sessionTokenHash) {
    revokeSession(req.sessionTokenHash);
  }
  res.json({ ok: true });
});

// ==================== REAL-TIME SSE STREAM ====================

app.post('/api/reception/stream-ticket', requireReceptionAuth, (req: Request, res: Response) => {
  const ticket = createSseTicket(req.staff!);
  res.json({ ticket });
});

app.get('/api/reception/stream', (req: Request, res: Response) => {
  const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : '';
  const staff = consumeSseTicket(ticket);
  if (!staff) {
    res.status(401).json({ error: 'Invalid or expired stream ticket.' });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  const clientId = generateId('sse');
  sseClients.set(clientId, { id: clientId, res });
  res.write(`event: connected\ndata: ${JSON.stringify({ staffName: staff.displayName })}\n\n`);

  req.on('close', () => {
    sseClients.delete(clientId);
  });
});

// ==================== RECEPTION DASHBOARD & BOOKINGS ====================

app.get('/api/reception/dashboard', requireReceptionAuth, (_req: Request, res: Response) => {
  const db = getDb();
  const today = getTodayIso();

  const totalBookings = (db.prepare('SELECT COUNT(*) as c FROM reservations').get() as { c: number }).c;
  const pendingCount = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'pending'").get() as { c: number }).c;
  const confirmedCount = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'confirmed'").get() as { c: number }).c;
  const cancelledCount = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'cancelled'").get() as { c: number }).c;
  const rejectedCount = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'rejected'").get() as { c: number }).c;
  const todaysCheckIns = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'confirmed' AND check_in = ?").get(today) as { c: number }).c;
  const todaysCheckOuts = (db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'checked_in' AND check_out = ?").get(today) as { c: number }).c;
  const occupiedRooms = (db.prepare("SELECT COALESCE(SUM(room_count), 0) as c FROM reservations WHERE status = 'checked_in'").get() as { c: number }).c;

  const rooms = db.prepare('SELECT * FROM rooms').all() as unknown as RoomRow[];
  const totalUsableRooms = rooms.reduce((sum, r) => {
    if (!r.available_override || r.operational_status === 'maintenance') return sum;
    return sum + Math.max(0, r.total_inventory - r.maintenance_rooms);
  }, 0);
  const totalInventory = rooms.reduce((sum, r) => sum + r.total_inventory, 0);
  const maintenanceTotal = rooms.reduce((sum, r) => {
    if (r.operational_status === 'maintenance') return sum + r.total_inventory;
    return sum + r.maintenance_rooms;
  }, 0);

  const tomorrowDate = new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);

  const availableRoomsToday = rooms.reduce(
    (sum, r) => sum + getAvailableUnitsForRoom(db, r, today, tomorrow),
    0,
  );

  const confirmedRevenueUsd = (
    db.prepare(
      "SELECT COALESCE(SUM(total_amount_usd), 0) as s FROM reservations WHERE status IN ('confirmed', 'checked_in', 'checked_out')",
    ).get() as { s: number }
  ).s;

  const unreadNotifications = (
    db.prepare('SELECT COUNT(*) as c FROM notifications WHERE is_read = 0').get() as { c: number }
  ).c;

  const recentPending = db
    .prepare("SELECT * FROM reservations WHERE status = 'pending' ORDER BY created_at DESC LIMIT 6")
    .all() as unknown as ReservationRow[];

  const expectedArrivalsToday = db
    .prepare("SELECT * FROM reservations WHERE status = 'confirmed' AND check_in = ? ORDER BY created_at ASC")
    .all(today) as unknown as ReservationRow[];

  const stayingNow = db
    .prepare("SELECT * FROM reservations WHERE status = 'checked_in' ORDER BY check_out ASC")
    .all() as unknown as ReservationRow[];

  res.json({
    today,
    metrics: {
      totalBookings,
      pendingCount,
      confirmedCount,
      todaysCheckIns,
      todaysCheckOuts,
      occupiedRooms,
      availableRooms: availableRoomsToday,
      cancelledCount,
      rejectedCount,
      totalInventory,
      totalUsableRooms,
      maintenanceTotal,
      confirmedRevenueUsd,
      unreadNotifications,
    },
    recentPending: recentPending.map(serializeReservation),
    expectedArrivalsToday: expectedArrivalsToday.map(serializeReservation),
    stayingNow: stayingNow.map(serializeReservation),
  });
});

app.get('/api/reception/bookings', requireReceptionAuth, (req: Request, res: Response) => {
  const db = getDb();
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const sortBy = req.query.sort === 'check_in' ? 'check_in ASC, created_at DESC' : 'created_at DESC';

  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (statusFilter !== 'all' && (VALID_BOOKING_STATUSES as readonly string[]).includes(statusFilter)) {
    clauses.push('status = ?');
    params.push(statusFilter);
  }

  if (search) {
    clauses.push('(LOWER(guest_name) LIKE ? OR LOWER(guest_phone) LIKE ? OR LOWER(reference_code) LIKE ? OR LOWER(guest_email) LIKE ?)');
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `SELECT * FROM reservations ${where} ORDER BY ${sortBy}`;
  const rows = db.prepare(sql).all(...params) as unknown as ReservationRow[];

  res.json({ bookings: rows.map(serializeReservation) });
});

app.get('/api/reception/bookings/:id', requireReceptionAuth, (req: Request, res: Response) => {
  const db = getDb();
  const id = String(req.params.id);
  const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
  if (!row) {
    res.status(404).json({ error: 'Reservation not found.' });
    return;
  }

  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(row.room_id) as RoomRow | undefined;
  const availableForDates = room
    ? getAvailableUnitsForRoom(db, room, row.check_in, row.check_out, row.id)
    : 0;

  const audit = db
    .prepare('SELECT * FROM reservation_audit_log WHERE reservation_id = ? ORDER BY created_at DESC')
    .all(id) as unknown as {
      id: string;
      reservation_id: string;
      actor_name: string;
      actor_role: string;
      action: string;
      details: string;
      created_at: string;
    }[];

  res.json({
    booking: serializeReservation(row),
    availabilityCheck: {
      roomName: row.room_name,
      requestedUnits: row.room_count,
      availableUnitsForDates: availableForDates,
      canApprove: row.status === 'pending' && availableForDates >= row.room_count,
    },
    auditLog: audit.map((a) => ({
      id: a.id,
      actorName: a.actor_name,
      actorRole: a.actor_role,
      action: a.action,
      details: a.details,
      createdAt: a.created_at,
    })),
  });
});

// ATOMIC APPROVAL — prevents double bookings via BEGIN IMMEDIATE transaction
app.post('/api/reception/bookings/:id/approve', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const staff = req.staff!;

  try {
    const result = withImmediateTransaction((db) => {
      const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
      if (!row) return { error: 'Reservation not found.', status: 404 as const };
      if (!canTransitionStatus(row.status, 'confirmed')) {
        return {
          error: `Cannot approve a reservation currently marked as ${row.status.toUpperCase()}.`,
          status: 409 as const,
        };
      }

      const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(row.room_id) as RoomRow | undefined;
      if (!room) return { error: 'Linked room category not found.', status: 404 as const };

      if (!room.available_override || room.operational_status === 'maintenance') {
        return {
          error: `Cannot approve: ${room.name} is currently marked unavailable or under maintenance.`,
          status: 409 as const,
        };
      }

      const available = getAvailableUnitsForRoom(db, room, row.check_in, row.check_out, row.id);
      if (available < row.room_count) {
        return {
          error: `Double-booking prevented: Only ${available} unit(s) of ${room.name} are available for ${row.check_in} to ${row.check_out} (${row.room_count} requested).`,
          status: 409 as const,
        };
      }

      const now = new Date().toISOString();
      const guestNotificationSummary = `Confirmation prepared for ${row.guest_email} (${row.reference_code}: ${row.room_name} × ${row.room_count}, ${row.check_in} – ${row.check_out}).`;

      db.prepare(`
        UPDATE reservations
        SET status = 'confirmed',
            approved_by = ?,
            approved_at = ?,
            guest_notified_at = ?,
            guest_notification_summary = ?,
            updated_at = ?
        WHERE id = ?
      `).run(staff.displayName, now, now, guestNotificationSummary, now, row.id);

      appendAuditLog(
        db,
        row.id,
        staff.displayName,
        staff.role,
        'BOOKING_APPROVED',
        `Approved after server-side availability verification (${available} available, ${row.room_count} reserved). Status -> CONFIRMED.`,
      );

      const notif = createNotification(
        db,
        'booking_approved',
        `Reservation confirmed · ${row.reference_code}`,
        `${staff.displayName} confirmed ${row.guest_name} (${row.room_name} × ${row.room_count}).`,
        row.id,
      );

      const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
      return { updated, notif, status: 200 as const };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const booking = serializeReservation(result.updated);
    broadcastReceptionEvent('booking_updated', {
      booking,
      notification: serializeNotification(result.notif),
    });

    res.json({ booking, message: 'Reservation approved and inventory reserved.' });
  } catch (err) {
    console.error('Approval error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Unable to approve reservation due to a server error.' });
  }
});

app.post('/api/reception/bookings/:id/reject', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const reason = sanitizeText(req.body?.reason, 600);
  const staff = req.staff!;

  if (!reason) {
    res.status(400).json({ error: 'Please provide a reason for rejecting this request.' });
    return;
  }

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };
    if (!canTransitionStatus(row.status, 'rejected')) {
      return {
        error: `Cannot reject a reservation currently marked as ${row.status.toUpperCase()}.`,
        status: 409 as const,
      };
    }

    const now = new Date().toISOString();
    const guestNotificationSummary = `Rejection notice prepared for ${row.guest_email}: ${reason}`;

    db.prepare(`
      UPDATE reservations
      SET status = 'rejected',
          rejection_reason = ?,
          guest_notified_at = ?,
          guest_notification_summary = ?,
          updated_at = ?
      WHERE id = ?
    `).run(reason, now, guestNotificationSummary, now, row.id);

    appendAuditLog(
      db,
      row.id,
      staff.displayName,
      staff.role,
      'BOOKING_REJECTED',
      `Rejected request. Reason: ${reason}`,
    );

    const notif = createNotification(
      db,
      'booking_rejected',
      `Booking rejected · ${row.reference_code}`,
      `${staff.displayName} rejected ${row.guest_name}'s request. Reason: ${reason}`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', {
    booking,
    notification: serializeNotification(result.notif),
  });
  res.json({ booking });
});

app.post('/api/reception/bookings/:id/request-info', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const note = sanitizeText(req.body?.note, 600);
  const staff = req.staff!;

  if (!note) {
    res.status(400).json({ error: 'Please enter the details needed from the guest.' });
    return;
  }

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reservations
      SET info_request_note = ?,
          guest_notified_at = ?,
          guest_notification_summary = ?,
          updated_at = ?
      WHERE id = ?
    `).run(note, now, `Information request prepared for ${row.guest_email}: ${note}`, now, row.id);

    appendAuditLog(db, row.id, staff.displayName, staff.role, 'INFO_REQUESTED', note);

    const notif = createNotification(
      db,
      'info_requested',
      `Info requested · ${row.reference_code}`,
      `${staff.displayName} requested more details from ${row.guest_name}.`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', {
    booking,
    notification: serializeNotification(result.notif),
  });
  res.json({ booking });
});

app.post('/api/reception/bookings/:id/cancel', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const reason = sanitizeText(req.body?.reason, 600) || 'Cancelled by reception staff.';
  const staff = req.staff!;

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };
    if (!canTransitionStatus(row.status, 'cancelled')) {
      return {
        error: `Cannot cancel a reservation currently marked as ${row.status.toUpperCase()}.`,
        status: 409 as const,
      };
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'cancelled',
          rejection_reason = ?,
          cancellation_requested = 0,
          updated_at = ?
      WHERE id = ?
    `).run(reason, now, row.id);

    appendAuditLog(db, row.id, staff.displayName, staff.role, 'BOOKING_CANCELLED', reason);

    const notif = createNotification(
      db,
      'cancellation_request',
      `Reservation cancelled · ${row.reference_code}`,
      `${staff.displayName} cancelled ${row.guest_name}'s booking. Inventory released.`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', {
    booking,
    notification: serializeNotification(result.notif),
  });
  res.json({ booking });
});

app.post('/api/reception/bookings/:id/check-in', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const staff = req.staff!;

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };
    if (!canTransitionStatus(row.status, 'checked_in')) {
      return {
        error: `Only CONFIRMED reservations can be checked in (current status: ${row.status.toUpperCase()}).`,
        status: 409 as const,
      };
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'checked_in',
          actual_check_in_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(now, now, row.id);

    appendAuditLog(db, row.id, staff.displayName, staff.role, 'GUEST_CHECKED_IN', `Checked in at ${now}.`);

    const notif = createNotification(
      db,
      'checked_in',
      `Guest checked in · ${row.reference_code}`,
      `${row.guest_name} checked in (${row.room_name} × ${row.room_count}).`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', {
    booking,
    notification: serializeNotification(result.notif),
  });
  res.json({ booking });
});

app.post('/api/reception/bookings/:id/check-out', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const staff = req.staff!;

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };
    if (!canTransitionStatus(row.status, 'checked_out')) {
      return {
        error: `Only CHECKED-IN guests can be checked out (current status: ${row.status.toUpperCase()}).`,
        status: 409 as const,
      };
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'checked_out',
          actual_check_out_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(now, now, row.id);

    appendAuditLog(db, row.id, staff.displayName, staff.role, 'GUEST_CHECKED_OUT', `Checked out at ${now}.`);

    const notif = createNotification(
      db,
      'checked_out',
      `Guest checked out · ${row.reference_code}`,
      `${row.guest_name} checked out (${row.room_name} × ${row.room_count}).`,
      row.id,
    );

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', {
    booking,
    notification: serializeNotification(result.notif),
  });
  res.json({ booking });
});

app.patch('/api/reception/bookings/:id/notes', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const staff = req.staff!;
  const hasNotes = typeof req.body?.internalNotes === 'string';
  const hasPayment = typeof req.body?.paymentStatus === 'string';

  if (!hasNotes && !hasPayment) {
    res.status(400).json({ error: 'Provide internalNotes or paymentStatus to update.' });
    return;
  }

  const internalNotes = hasNotes ? sanitizeText(req.body.internalNotes, 2000) : undefined;
  const paymentStatus = hasPayment ? String(req.body.paymentStatus) : undefined;
  if (paymentStatus && !(VALID_PAYMENT_STATUSES as readonly string[]).includes(paymentStatus)) {
    res.status(400).json({ error: 'Invalid payment status.' });
    return;
  }

  const result = withImmediateTransaction((db) => {
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as ReservationRow | undefined;
    if (!row) return { error: 'Reservation not found.', status: 404 as const };

    const now = new Date().toISOString();
    const nextNotes = internalNotes !== undefined ? internalNotes : row.internal_notes;
    const nextPayment = paymentStatus !== undefined ? paymentStatus : row.payment_status;

    db.prepare(`
      UPDATE reservations
      SET internal_notes = ?, payment_status = ?, updated_at = ?
      WHERE id = ?
    `).run(nextNotes, nextPayment, now, row.id);

    const changeParts: string[] = [];
    if (internalNotes !== undefined && internalNotes !== row.internal_notes) {
      changeParts.push('Updated internal staff notes');
    }
    if (paymentStatus !== undefined && paymentStatus !== row.payment_status) {
      changeParts.push(`Payment status: ${row.payment_status} -> ${paymentStatus}`);
    }
    if (changeParts.length > 0) {
      appendAuditLog(db, row.id, staff.displayName, staff.role, 'DETAILS_UPDATED', changeParts.join(' · '));
    }

    const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id) as unknown as ReservationRow;
    return { updated, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent('booking_updated', { booking });
  res.json({ booking });
});

// ==================== ROOM MANAGEMENT ====================

app.get('/api/reception/rooms', requireReceptionAuth, (_req: Request, res: Response) => {
  const db = getDb();
  const today = getTodayIso();
  const tomorrowDate = new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);

  const rooms = db.prepare('SELECT * FROM rooms ORDER BY nightly_rate_usd ASC').all() as unknown as RoomRow[];

  const payload = rooms.map((room) => {
    const occupiedNow = (
      db.prepare(
        "SELECT COALESCE(SUM(room_count), 0) as c FROM reservations WHERE room_id = ? AND status = 'checked_in'",
      ).get(room.id) as { c: number }
    ).c;

    const reservedToday = getBookedRoomUnits(db, room.id, today, tomorrow);
    const availableToday = getAvailableUnitsForRoom(db, room, today, tomorrow);

    const upcoming = db
      .prepare(`
        SELECT id, reference_code, guest_name, check_in, check_out, room_count, status
        FROM reservations
        WHERE room_id = ? AND status IN ('pending', 'confirmed', 'checked_in') AND check_out >= ?
        ORDER BY check_in ASC
        LIMIT 8
      `)
      .all(room.id, today) as unknown as {
        id: string;
        reference_code: string;
        guest_name: string;
        check_in: string;
        check_out: string;
        room_count: number;
        status: string;
      }[];

    return {
      id: room.id,
      slug: room.slug,
      name: room.name,
      categoryLabel: room.category_label,
      nightlyRateUsd: room.nightly_rate_usd,
      totalInventory: room.total_inventory,
      maintenanceRooms: room.maintenance_rooms,
      availableOverride: Boolean(room.available_override),
      operationalStatus: room.operational_status,
      statusNote: room.status_note,
      occupiedNow,
      reservedToday,
      availableToday,
      updatedAt: room.updated_at,
      upcomingReservations: upcoming.map((u) => ({
        id: u.id,
        referenceCode: u.reference_code,
        guestName: u.guest_name,
        checkIn: u.check_in,
        checkOut: u.check_out,
        roomCount: u.room_count,
        status: u.status,
      })),
    };
  });

  res.json({ rooms: payload });
});

app.patch('/api/reception/rooms/:id', requireReceptionAuth, (req: Request, res: Response) => {
  const id = String(req.params.id);
  const staff = req.staff!;
  const body = req.body || {};

  const result = withImmediateTransaction((db) => {
    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id) as RoomRow | undefined;
    if (!room) return { error: 'Room category not found.', status: 404 as const };

    const nextStatus = typeof body.operationalStatus === 'string' &&
      (VALID_ROOM_OPERATIONAL_STATUSES as readonly string[]).includes(body.operationalStatus)
      ? body.operationalStatus
      : room.operational_status;

    const nextMaintenance = body.maintenanceRooms !== undefined
      ? parsePositiveInt(body.maintenanceRooms, 0, room.total_inventory)
      : room.maintenance_rooms;
    if (nextMaintenance === null) {
      return { error: `Maintenance units must be between 0 and ${room.total_inventory}.`, status: 400 as const };
    }

    const nextOverride = body.availableOverride !== undefined
      ? (body.availableOverride ? 1 : 0)
      : room.available_override;

    const nextNote = body.statusNote !== undefined
      ? sanitizeText(body.statusNote, 400)
      : room.status_note;

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE rooms
      SET operational_status = ?, maintenance_rooms = ?, available_override = ?, status_note = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStatus, nextMaintenance, nextOverride, nextNote, now, room.id);

    const notif = createNotification(
      db,
      'room_status',
      `Room status updated · ${room.name}`,
      `${staff.displayName}: ${nextStatus.toUpperCase()}, ${nextMaintenance} unit(s) in maintenance${nextNote ? ` (${nextNote})` : ''}.`,
      null,
    );

    const updated = db.prepare('SELECT * FROM rooms WHERE id = ?').get(room.id) as unknown as RoomRow;
    return { updated, notif, status: 200 as const };
  });

  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  broadcastReceptionEvent('room_updated', {
    roomId: result.updated.id,
    notification: serializeNotification(result.notif),
  });
  res.json({ ok: true });
});

// ==================== NOTIFICATIONS ====================

app.get('/api/reception/notifications', requireReceptionAuth, (_req: Request, res: Response) => {
  const db = getDb();
  const today = getTodayIso();
  const tomorrowDate = new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);

  const rows = db
    .prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 60')
    .all() as unknown as NotificationRow[];

  const upcomingArrivals = db
    .prepare(
      "SELECT id, reference_code, guest_name, room_name, check_in, room_count FROM reservations WHERE status = 'confirmed' AND check_in IN (?, ?) ORDER BY check_in ASC",
    )
    .all(today, tomorrow) as unknown as {
      id: string;
      reference_code: string;
      guest_name: string;
      room_name: string;
      check_in: string;
      room_count: number;
    }[];

  const upcomingDepartures = db
    .prepare(
      "SELECT id, reference_code, guest_name, room_name, check_out, room_count FROM reservations WHERE status = 'checked_in' AND check_out IN (?, ?) ORDER BY check_out ASC",
    )
    .all(today, tomorrow) as unknown as {
      id: string;
      reference_code: string;
      guest_name: string;
      room_name: string;
      check_out: string;
      room_count: number;
    }[];

  res.json({
    notifications: rows.map(serializeNotification),
    upcomingArrivals: upcomingArrivals.map((r) => ({
      id: r.id,
      referenceCode: r.reference_code,
      guestName: r.guest_name,
      roomName: r.room_name,
      date: r.check_in,
      roomCount: r.room_count,
    })),
    upcomingDepartures: upcomingDepartures.map((r) => ({
      id: r.id,
      referenceCode: r.reference_code,
      guestName: r.guest_name,
      roomName: r.room_name,
      date: r.check_out,
      roomCount: r.room_count,
    })),
  });
});

app.post('/api/reception/notifications/read-all', requireReceptionAuth, (_req: Request, res: Response) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1').run();
  res.json({ ok: true });
});

app.post('/api/reception/notifications/:id/read', requireReceptionAuth, (req: Request, res: Response) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(String(req.params.id));
  res.json({ ok: true });
});

// ==================== STAFF MANAGEMENT (RBAC: MANAGER ONLY) ====================

app.get('/api/reception/staff', requireReceptionAuth, requireManagerRole, (_req: Request, res: Response) => {
  const rows = listActiveStaff();
  res.json({
    staff: rows.map((s) => ({
      id: s.id,
      username: s.username,
      displayName: s.display_name,
      role: s.role,
      createdAt: s.created_at,
    })),
  });
});

app.post('/api/reception/staff', requireReceptionAuth, requireManagerRole, (req: Request, res: Response) => {
  const username = sanitizeText(req.body?.username, 40).toLowerCase();
  const displayName = sanitizeText(req.body?.displayName, 80);
  const role = req.body?.role === 'manager' ? 'manager' : 'receptionist';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !/^[a-z0-9._-]{3,40}$/.test(username)) {
    res.status(400).json({ error: 'Username must be 3–40 characters (letters, numbers, dot, dash, underscore).' });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: 'Display name is required.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }

  try {
    const db = getDb();
    const { hash, salt } = hashPassword(password);
    const id = generateId('stf');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO staff_accounts (id, username, display_name, role, password_hash, password_salt, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, username, displayName, role, hash, salt, now);

    res.status(201).json({
      staff: { id, username, displayName, role, createdAt: now },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('UNIQUE')) {
      res.status(409).json({ error: 'That username already exists.' });
      return;
    }
    res.status(500).json({ error: 'Unable to create staff account.' });
  }
});

// ==================== FRONTEND SERVING ====================

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Haven Hotel server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
