import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync as SqliteDatabaseSync } from 'node:sqlite';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : process.env.VERCEL
    ? path.join('/tmp', 'haven-hotel-data')
    : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'haven-hotel.db');

let dbInstance: SqliteDatabaseSync | null = null;

export interface RoomRow {
  id: string;
  slug: string;
  name: string;
  category_label: string;
  nightly_rate_usd: number;
  max_adults: number;
  max_children: number;
  max_occupancy: number;
  bed_configuration: string;
  size_sqm: string;
  total_inventory: number;
  maintenance_rooms: number;
  available_override: number;
  operational_status: 'operational' | 'cleaning' | 'maintenance';
  status_note: string;
  updated_at: string;
}

export interface ReservationRow {
  id: string;
  reference_code: string;
  room_id: string;
  room_name: string;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  room_count: number;
  nightly_rate_usd: number;
  subtotal_usd: number;
  discount_usd: number;
  promo_code: string | null;
  total_amount_usd: number;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  special_requests: string;
  send_reminders: number;
  payment_method: string;
  payment_status: 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'checked_in' | 'checked_out';
  cancellation_requested: number;
  modification_note: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  info_request_note: string | null;
  internal_notes: string;
  actual_check_in_at: string | null;
  actual_check_out_at: string | null;
  guest_notified_at: string | null;
  guest_notification_summary: string | null;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface AuditRow {
  id: string;
  reservation_id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  details: string;
  created_at: string;
}

export interface NotificationRow {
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
  reservation_id: string | null;
  is_read: number;
  created_at: string;
}

export interface StaffRow {
  id: string;
  username: string;
  display_name: string;
  role: 'manager' | 'receptionist';
  password_hash: string;
  password_salt: string;
  active: number;
  created_at: string;
}

export function getDb(): SqliteDatabaseSync {
  if (dbInstance) return dbInstance;

  const sqliteModule = process.getBuiltinModule?.('node:sqlite') as
    | { DatabaseSync?: typeof SqliteDatabaseSync }
    | undefined;
  const DatabaseSyncCtor = sqliteModule?.DatabaseSync;
  if (!DatabaseSyncCtor) {
    throw new Error('Built-in node:sqlite module is unavailable in this Node.js runtime.');
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSyncCtor(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  initSchema(db);
  seedDefaults(db);

  dbInstance = db;
  return db;
}

function initSchema(db: SqliteDatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category_label TEXT NOT NULL,
      nightly_rate_usd REAL NOT NULL,
      max_adults INTEGER NOT NULL,
      max_children INTEGER NOT NULL,
      max_occupancy INTEGER NOT NULL,
      bed_configuration TEXT NOT NULL,
      size_sqm TEXT NOT NULL,
      total_inventory INTEGER NOT NULL,
      maintenance_rooms INTEGER NOT NULL DEFAULT 0,
      available_override INTEGER NOT NULL DEFAULT 1,
      operational_status TEXT NOT NULL DEFAULT 'operational'
        CHECK (operational_status IN ('operational', 'cleaning', 'maintenance')),
      status_note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      label TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      min_nights INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      reference_code TEXT UNIQUE NOT NULL,
      room_id TEXT NOT NULL,
      room_name TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL,
      adults INTEGER NOT NULL,
      children INTEGER NOT NULL,
      room_count INTEGER NOT NULL,
      nightly_rate_usd REAL NOT NULL,
      subtotal_usd REAL NOT NULL,
      discount_usd REAL NOT NULL DEFAULT 0,
      promo_code TEXT,
      total_amount_usd REAL NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      special_requests TEXT NOT NULL DEFAULT '',
      send_reminders INTEGER NOT NULL DEFAULT 1,
      payment_method TEXT NOT NULL DEFAULT 'pay_at_hotel',
      payment_status TEXT NOT NULL DEFAULT 'unpaid'
        CHECK (payment_status IN ('unpaid', 'deposit_paid', 'paid', 'refunded')),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'checked_in', 'checked_out')),
      cancellation_requested INTEGER NOT NULL DEFAULT 0,
      modification_note TEXT,
      approved_by TEXT,
      approved_at TEXT,
      rejection_reason TEXT,
      info_request_note TEXT,
      internal_notes TEXT NOT NULL DEFAULT '',
      actual_check_in_at TEXT,
      actual_check_out_at TEXT,
      guest_notified_at TEXT,
      guest_notification_summary TEXT,
      source TEXT NOT NULL DEFAULT 'public_website',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (room_id) REFERENCES rooms(id)
    );

    CREATE INDEX IF NOT EXISTS idx_reservations_dates
      ON reservations (room_id, status, check_in, check_out);
    CREATE INDEX IF NOT EXISTS idx_reservations_status
      ON reservations (status, created_at);

    CREATE TABLE IF NOT EXISTS reservation_audit_log (
      id TEXT PRIMARY KEY,
      reservation_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_audit_reservation
      ON reservation_audit_log (reservation_id, created_at);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      reservation_id TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff_accounts (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('manager', 'receptionist')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      staff_id TEXT NOT NULL,
      staff_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('manager', 'receptionist')),
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hotel_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedDefaults(db: SqliteDatabaseSync): void {
  const now = new Date().toISOString();

  const existingRooms = db.prepare('SELECT COUNT(*) as count FROM rooms').get() as { count: number };
  if (existingRooms.count === 0) {
    const insertRoom = db.prepare(`
      INSERT INTO rooms (
        id, slug, name, category_label, nightly_rate_usd, max_adults, max_children,
        max_occupancy, bed_configuration, size_sqm, total_inventory, maintenance_rooms,
        available_override, operational_status, status_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'operational', '', ?)
    `);

    const seedRooms = [
      ['room-standard-single', 'standard-single-room', 'Standard Single Room', 'Individual Stay', 35, 1, 0, 1, '1 Single Bed', '18 m² (est.)', 6],
      ['room-standard-double', 'standard-double-room', 'Standard Double Room', 'Classic Comfort', 50, 2, 1, 2, '1 Double Bed', '24 m² (est.)', 8],
      ['room-twin', 'twin-room', 'Twin Room', 'Shared Accommodation', 50, 2, 1, 2, '2 Single Beds', '26 m² (est.)', 6],
      ['room-deluxe-double', 'deluxe-double-room', 'Deluxe Double Room', 'Elevated Space', 65, 2, 1, 3, '1 Queen Bed', '30 m² (est.)', 5],
      ['room-executive-suite', 'executive-suite', 'Executive Suite', 'Signature Suite', 90, 2, 2, 3, '1 King Bed & Lounge Area', '46 m² (est.)', 3],
      ['room-family', 'family-room', 'Family Room', 'Group & Family', 100, 3, 2, 4, '1 Double Bed + 2 Single Beds (est.)', '52 m² (est.)', 2],
    ] as const;

    for (const r of seedRooms) {
      insertRoom.run(...r, now);
    }
  }

  const existingPromos = db.prepare('SELECT COUNT(*) as count FROM promo_codes').get() as { count: number };
  if (existingPromos.count === 0) {
    const insertPromo = db.prepare(`
      INSERT INTO promo_codes (id, code, label, discount_percent, min_nights, active, expires_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    insertPromo.run('promo-direct15', 'DIRECT15', 'Direct Reservation Rate', 15, 1, '2027-06-30');
    insertPromo.run('promo-longstay20', 'LONGSTAY20', 'Extended Stay Benefit', 20, 4, '2027-06-30');
    insertPromo.run('promo-haven10', 'HAVEN10', 'Welcome Offer', 10, 1, '2027-12-31');
  }

  // NOTE: Intentionally do NOT seed fake reservations or hardcoded staff passwords.
  // Reservations only come from real website submissions or reception staff entry.
}

export function withImmediateTransaction<T>(fn: (db: SqliteDatabaseSync) => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn(db);
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback errors if transaction already ended
    }
    throw err;
  }
}

export function getBookedRoomUnits(
  db: SqliteDatabaseSync,
  roomId: string,
  checkIn: string,
  checkOut: string,
  excludeReservationId?: string,
): number {
  const sql = excludeReservationId
    ? `SELECT COALESCE(SUM(room_count), 0) as total
       FROM reservations
       WHERE room_id = ?
         AND status IN ('confirmed', 'checked_in')
         AND check_in < ?
         AND check_out > ?
         AND id != ?`
    : `SELECT COALESCE(SUM(room_count), 0) as total
       FROM reservations
       WHERE room_id = ?
         AND status IN ('confirmed', 'checked_in')
         AND check_in < ?
         AND check_out > ?`;

  const row = excludeReservationId
    ? (db.prepare(sql).get(roomId, checkOut, checkIn, excludeReservationId) as { total: number })
    : (db.prepare(sql).get(roomId, checkOut, checkIn) as { total: number });

  return Number(row?.total || 0);
}

export function getAvailableUnitsForRoom(
  db: SqliteDatabaseSync,
  room: RoomRow,
  checkIn: string,
  checkOut: string,
  excludeReservationId?: string,
): number {
  if (!room.available_override || room.operational_status === 'maintenance') {
    return 0;
  }
  const usableTotal = Math.max(0, room.total_inventory - room.maintenance_rooms);
  if (usableTotal === 0) return 0;
  const booked = getBookedRoomUnits(db, room.id, checkIn, checkOut, excludeReservationId);
  return Math.max(0, usableTotal - booked);
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(8).toString('hex')}`;
}

export function generateUniqueReference(db: SqliteDatabaseSync): string {
  const year = new Date().getFullYear();
  for (let i = 0; i < 20; i++) {
    const code = `HVN-${year}-${crypto.randomInt(1000, 9999)}`;
    const exists = db
      .prepare('SELECT 1 FROM reservations WHERE reference_code = ?')
      .get(code);
    if (!exists) return code;
  }
  return `HVN-${year}-${crypto.randomInt(100000, 999999)}`;
}

export function appendAuditLog(
  db: SqliteDatabaseSync,
  reservationId: string,
  actorName: string,
  actorRole: string,
  action: string,
  details: string,
): void {
  db.prepare(`
    INSERT INTO reservation_audit_log (id, reservation_id, actor_name, actor_role, action, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    generateId('aud'),
    reservationId,
    actorName,
    actorRole,
    action,
    details,
    new Date().toISOString(),
  );
}

export function createNotification(
  db: SqliteDatabaseSync,
  type: NotificationRow['type'],
  title: string,
  detail: string,
  reservationId: string | null = null,
): NotificationRow {
  const id = generateId('ntf');
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO notifications (id, type, title, detail, reservation_id, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(id, type, title, detail, reservationId, createdAt);

  return {
    id,
    type,
    title,
    detail,
    reservation_id: reservationId,
    is_read: 0,
    created_at: createdAt,
  };
}
