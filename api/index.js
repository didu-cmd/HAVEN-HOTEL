// server/app.ts
import "dotenv/config";
import express from "express";

// server/auth.ts
import crypto2 from "node:crypto";

// server/db.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
var DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : process.env.VERCEL ? path.join("/tmp", "haven-hotel-data") : path.resolve(process.cwd(), "data");
var DB_PATH = path.join(DATA_DIR, "haven-hotel.db");
var dbInstance = null;
function getDb() {
  if (dbInstance) return dbInstance;
  const sqliteModule = process.getBuiltinModule?.("node:sqlite");
  const DatabaseSyncCtor = sqliteModule?.DatabaseSync;
  if (!DatabaseSyncCtor) {
    throw new Error("Built-in node:sqlite module is unavailable in this Node.js runtime.");
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSyncCtor(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  initSchema(db);
  seedDefaults(db);
  dbInstance = db;
  return db;
}
function initSchema(db) {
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
function seedDefaults(db) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const existingRooms = db.prepare("SELECT COUNT(*) as count FROM rooms").get();
  if (existingRooms.count === 0) {
    const insertRoom = db.prepare(`
      INSERT INTO rooms (
        id, slug, name, category_label, nightly_rate_usd, max_adults, max_children,
        max_occupancy, bed_configuration, size_sqm, total_inventory, maintenance_rooms,
        available_override, operational_status, status_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'operational', '', ?)
    `);
    const seedRooms = [
      ["room-standard-single", "standard-single-room", "Standard Single Room", "Individual Stay", 35, 1, 0, 1, "1 Single Bed", "18 m\xB2 (est.)", 6],
      ["room-standard-double", "standard-double-room", "Standard Double Room", "Classic Comfort", 50, 2, 1, 2, "1 Double Bed", "24 m\xB2 (est.)", 8],
      ["room-twin", "twin-room", "Twin Room", "Shared Accommodation", 50, 2, 1, 2, "2 Single Beds", "26 m\xB2 (est.)", 6],
      ["room-deluxe-double", "deluxe-double-room", "Deluxe Double Room", "Elevated Space", 65, 2, 1, 3, "1 Queen Bed", "30 m\xB2 (est.)", 5],
      ["room-executive-suite", "executive-suite", "Executive Suite", "Signature Suite", 90, 2, 2, 3, "1 King Bed & Lounge Area", "46 m\xB2 (est.)", 3],
      ["room-family", "family-room", "Family Room", "Group & Family", 100, 3, 2, 4, "1 Double Bed + 2 Single Beds (est.)", "52 m\xB2 (est.)", 2]
    ];
    for (const r of seedRooms) {
      insertRoom.run(...r, now);
    }
  }
  const existingPromos = db.prepare("SELECT COUNT(*) as count FROM promo_codes").get();
  if (existingPromos.count === 0) {
    const insertPromo = db.prepare(`
      INSERT INTO promo_codes (id, code, label, discount_percent, min_nights, active, expires_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    insertPromo.run("promo-direct15", "DIRECT15", "Direct Reservation Rate", 15, 1, "2027-06-30");
    insertPromo.run("promo-longstay20", "LONGSTAY20", "Extended Stay Benefit", 20, 4, "2027-06-30");
    insertPromo.run("promo-haven10", "HAVEN10", "Welcome Offer", 10, 1, "2027-12-31");
  }
}
function withImmediateTransaction(fn) {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const result = fn(db);
    db.exec("COMMIT;");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {
    }
    throw err;
  }
}
function getBookedRoomUnits(db, roomId, checkIn, checkOut, excludeReservationId) {
  const sql = excludeReservationId ? `SELECT COALESCE(SUM(room_count), 0) as total
       FROM reservations
       WHERE room_id = ?
         AND status IN ('confirmed', 'checked_in')
         AND check_in < ?
         AND check_out > ?
         AND id != ?` : `SELECT COALESCE(SUM(room_count), 0) as total
       FROM reservations
       WHERE room_id = ?
         AND status IN ('confirmed', 'checked_in')
         AND check_in < ?
         AND check_out > ?`;
  const row = excludeReservationId ? db.prepare(sql).get(roomId, checkOut, checkIn, excludeReservationId) : db.prepare(sql).get(roomId, checkOut, checkIn);
  return Number(row?.total || 0);
}
function getAvailableUnitsForRoom(db, room, checkIn, checkOut, excludeReservationId) {
  if (!room.available_override || room.operational_status === "maintenance") {
    return 0;
  }
  const usableTotal = Math.max(0, room.total_inventory - room.maintenance_rooms);
  if (usableTotal === 0) return 0;
  const booked = getBookedRoomUnits(db, room.id, checkIn, checkOut, excludeReservationId);
  return Math.max(0, usableTotal - booked);
}
function generateId(prefix) {
  return `${prefix}-${crypto.randomBytes(8).toString("hex")}`;
}
function generateUniqueReference(db) {
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  for (let i = 0; i < 20; i++) {
    const code = `HVN-${year}-${crypto.randomInt(1e3, 9999)}`;
    const exists = db.prepare("SELECT 1 FROM reservations WHERE reference_code = ?").get(code);
    if (!exists) return code;
  }
  return `HVN-${year}-${crypto.randomInt(1e5, 999999)}`;
}
function appendAuditLog(db, reservationId, actorName, actorRole, action, details) {
  db.prepare(`
    INSERT INTO reservation_audit_log (id, reservation_id, actor_name, actor_role, action, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    generateId("aud"),
    reservationId,
    actorName,
    actorRole,
    action,
    details,
    (/* @__PURE__ */ new Date()).toISOString()
  );
}
function createNotification(db, type, title, detail, reservationId = null) {
  const id = generateId("ntf");
  const createdAt = (/* @__PURE__ */ new Date()).toISOString();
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
    created_at: createdAt
  };
}

// server/auth.ts
var SESSION_TTL_MS = 1e3 * 60 * 60 * 12;
var SSE_TICKET_TTL_MS = 1e3 * 30;
var sseTickets = /* @__PURE__ */ new Map();
function hashPassword(password) {
  const salt = crypto2.randomBytes(16).toString("hex");
  const derived = crypto2.scryptSync(password, salt, 64).toString("hex");
  return { hash: derived, salt };
}
function verifyPassword(password, storedHash, storedSalt) {
  const derived = crypto2.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto2.timingSafeEqual(derived, expected);
}
function verifyEnvPassword(candidate, envSecret) {
  const a = crypto2.createHash("sha256").update(candidate).digest();
  const b = crypto2.createHash("sha256").update(envSecret).digest();
  return crypto2.timingSafeEqual(a, b);
}
function hashSessionToken(token) {
  return crypto2.createHash("sha256").update(token).digest("hex");
}
function getEnvReceptionPassword() {
  return (process.env.RECEPTION_ACCESS_PASSWORD || "").trim();
}
function hasConfiguredStaffAccounts() {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as count FROM staff_accounts WHERE active = 1").get();
  return row.count > 0;
}
function createSession(staff) {
  const db = getDb();
  const token = crypto2.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  db.prepare(`
    INSERT INTO sessions (token_hash, staff_id, staff_name, role, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    tokenHash,
    staff.id,
    staff.displayName,
    staff.role,
    expiresAt,
    (/* @__PURE__ */ new Date()).toISOString()
  );
  return { token, expiresAt };
}
function revokeSession(tokenHash) {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}
function createSseTicket(staff) {
  const now = Date.now();
  for (const [key, val] of sseTickets.entries()) {
    if (val.expiresAt <= now) sseTickets.delete(key);
  }
  const ticket = crypto2.randomBytes(24).toString("base64url");
  sseTickets.set(ticket, { staff, expiresAt: now + SSE_TICKET_TTL_MS });
  return ticket;
}
function consumeSseTicket(ticket) {
  const entry = sseTickets.get(ticket);
  if (!entry) return null;
  sseTickets.delete(ticket);
  if (entry.expiresAt <= Date.now()) return null;
  return entry.staff;
}
function requireReceptionAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required for Haven Hotel Reception." });
    return;
  }
  const token = header.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: "Missing session token." });
    return;
  }
  const tokenHash = hashSessionToken(token);
  const db = getDb();
  const row = db.prepare(`
      SELECT token_hash, staff_id, staff_name, role, expires_at
      FROM sessions
      WHERE token_hash = ?
    `).get(tokenHash);
  if (!row || row.expires_at <= Date.now()) {
    if (row) revokeSession(tokenHash);
    res.status(401).json({ error: "Session expired. Please sign in again." });
    return;
  }
  req.staff = {
    id: row.staff_id,
    username: row.staff_id === "env-manager" ? "manager" : row.staff_id,
    displayName: row.staff_name,
    role: row.role
  };
  req.sessionTokenHash = tokenHash;
  next();
}
function requireManagerRole(req, res, next) {
  if (!req.staff || req.staff.role !== "manager") {
    res.status(403).json({ error: "Manager authorization required for this action." });
    return;
  }
  next();
}
function findActiveStaffByUsername(username) {
  const db = getDb();
  return db.prepare("SELECT * FROM staff_accounts WHERE LOWER(username) = LOWER(?) AND active = 1").get(username);
}
function listActiveStaff() {
  const db = getDb();
  return db.prepare("SELECT * FROM staff_accounts WHERE active = 1 ORDER BY created_at ASC").all();
}
var authAttempts = /* @__PURE__ */ new Map();
function rateLimitAuth(req, res, next) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1e3;
  const maxAttempts = 12;
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }
  if (current.count >= maxAttempts) {
    const retryMinutes = Math.max(1, Math.ceil((current.resetAt - now) / 6e4));
    res.status(429).json({
      error: `Too many authentication attempts. Please wait ${retryMinutes} minute(s) before trying again.`
    });
    return;
  }
  current.count += 1;
  next();
}
function clearAuthAttemptsForIp(req) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  authAttempts.delete(key);
}

// server/validation.ts
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var PHONE_RE = /^[+\d][\d\s\-()]{6,22}$/;
var REF_CODE_RE = /^HVN-\d{4}-\d{4,6}$/;
function getTodayIso() {
  const now = /* @__PURE__ */ new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function isValidIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function calculateNights(checkIn, checkOut) {
  const [y1, m1, d1] = checkIn.split("-").map(Number);
  const [y2, m2, d2] = checkOut.split("-").map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  const diff = Math.round((end - start) / (1e3 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}
function sanitizeText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}
function isValidEmail(value) {
  return typeof value === "string" && value.length <= 160 && EMAIL_RE.test(value.trim());
}
function isValidPhone(value) {
  return typeof value === "string" && PHONE_RE.test(value.trim());
}
function isValidReferenceCode(value) {
  return typeof value === "string" && REF_CODE_RE.test(value.trim().toUpperCase());
}
function validateBookingDates(checkIn, checkOut) {
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
    return "Please provide valid check-in and check-out dates (YYYY-MM-DD).";
  }
  const today = getTodayIso();
  if (checkIn < today) {
    return "Check-in date cannot be in the past.";
  }
  if (checkOut <= checkIn) {
    return "Check-out date must be after check-in date.";
  }
  if (calculateNights(checkIn, checkOut) > 90) {
    return "Maximum online reservation length is 90 nights. Please contact reception directly.";
  }
  return null;
}
var ALLOWED_STATUS_TRANSITIONS = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["checked_in", "cancelled"],
  checked_in: ["checked_out"],
  checked_out: [],
  rejected: [],
  cancelled: []
};
function canTransitionStatus(current, next) {
  const allowed = ALLOWED_STATUS_TRANSITIONS[current] ?? [];
  return allowed.includes(next);
}
var VALID_BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "checked_in",
  "checked_out"
];
var VALID_PAYMENT_STATUSES = [
  "unpaid",
  "deposit_paid",
  "paid",
  "refunded"
];
var VALID_ROOM_OPERATIONAL_STATUSES = [
  "operational",
  "cleaning",
  "maintenance"
];
function parsePositiveInt(value, min, max) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

// server/app.ts
var app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use("/api", (_req, res, next) => {
  try {
    getDb();
    next();
  } catch (err) {
    console.error("Database initialization error:", err instanceof Error ? err.message : "unknown");
    res.status(503).json({
      error: "Database service unavailable. Ensure Node.js 22+ is enabled and storage is writable."
    });
  }
});
var sseClients = /* @__PURE__ */ new Map();
function broadcastReceptionEvent(event, payload) {
  const data = `event: ${event}
data: ${JSON.stringify(payload)}

`;
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(data);
    } catch {
      sseClients.delete(id);
    }
  }
}
setInterval(() => {
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(": keepalive\n\n");
    } catch {
      sseClients.delete(id);
    }
  }
}, 25e3).unref();
function serializeReservation(row) {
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
    promoCode: row.promo_code || void 0,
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
    modificationNote: row.modification_note || void 0,
    approvedBy: row.approved_by || void 0,
    approvedAt: row.approved_at || void 0,
    rejectionReason: row.rejection_reason || void 0,
    infoRequestNote: row.info_request_note || void 0,
    internalNotes: row.internal_notes,
    actualCheckInAt: row.actual_check_in_at || void 0,
    actualCheckOutAt: row.actual_check_out_at || void 0,
    guestNotifiedAt: row.guest_notified_at || void 0,
    guestNotificationSummary: row.guest_notification_summary || void 0,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function serializeNotification(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    detail: row.detail,
    reservationId: row.reservation_id,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at
  };
}
app.get("/api/public/rooms", (req, res) => {
  const db = getDb();
  const checkIn = typeof req.query.checkIn === "string" && isValidIsoDate(req.query.checkIn) ? req.query.checkIn : getTodayIso();
  const tomorrowDate = /* @__PURE__ */ new Date(`${checkIn}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const defaultOut = tomorrowDate.toISOString().slice(0, 10);
  const checkOut = typeof req.query.checkOut === "string" && isValidIsoDate(req.query.checkOut) && req.query.checkOut > checkIn ? req.query.checkOut : defaultOut;
  const rooms = db.prepare("SELECT * FROM rooms ORDER BY nightly_rate_usd ASC").all();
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
        availableOverride: Boolean(room.available_override) && room.operational_status !== "maintenance",
        operationalStatus: room.operational_status,
        availableUnits
      };
    })
  });
});
app.get("/api/public/promos", (_req, res) => {
  const db = getDb();
  const promos = db.prepare("SELECT code, label, discount_percent, min_nights, expires_at FROM promo_codes WHERE active = 1").all();
  res.json({
    promos: promos.map((p) => ({
      code: p.code,
      label: p.label,
      discountPercent: p.discount_percent,
      minNights: p.min_nights,
      expiresAt: p.expires_at
    }))
  });
});
app.post("/api/bookings", (req, res) => {
  const body = req.body || {};
  const roomId = sanitizeText(body.roomId, 64);
  const checkIn = sanitizeText(body.checkIn, 12);
  const checkOut = sanitizeText(body.checkOut, 12);
  const guestName = sanitizeText(body.guestName, 120);
  const guestEmail = sanitizeText(body.guestEmail, 160).toLowerCase();
  const guestPhone = sanitizeText(body.guestPhone, 40);
  const specialRequests = sanitizeText(body.specialRequests, 1e3);
  const promoCodeRaw = sanitizeText(body.promoCode, 40).toUpperCase();
  const sendReminders = Boolean(body.sendReminders);
  const paymentMethod = ["pay_at_hotel", "telebirr_preview", "card_preview"].includes(body.paymentMethod) ? String(body.paymentMethod) : "pay_at_hotel";
  const adults = parsePositiveInt(body.adults, 1, 20);
  const children = parsePositiveInt(body.children ?? 0, 0, 15);
  const roomCount = parsePositiveInt(body.roomCount ?? 1, 1, 10);
  if (!roomId) {
    res.status(400).json({ error: "Please select a valid room category." });
    return;
  }
  const dateErr = validateBookingDates(checkIn, checkOut);
  if (dateErr) {
    res.status(400).json({ error: dateErr });
    return;
  }
  if (!guestName || guestName.length < 2) {
    res.status(400).json({ error: "Please enter the primary guest full name." });
    return;
  }
  if (!isValidEmail(guestEmail)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (!isValidPhone(guestPhone)) {
    res.status(400).json({ error: "Please enter a valid contact phone number." });
    return;
  }
  if (adults === null || children === null || roomCount === null) {
    res.status(400).json({ error: "Invalid guest or room count." });
    return;
  }
  try {
    const result = withImmediateTransaction((db) => {
      const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId);
      if (!room) {
        return { error: "Selected room category was not found.", status: 404 };
      }
      if (!room.available_override || room.operational_status === "maintenance") {
        return { error: `${room.name} is temporarily unavailable for booking.`, status: 409 };
      }
      if (adults + children > room.max_occupancy * roomCount) {
        return {
          error: `Selected occupancy exceeds room capacity (max ${room.max_occupancy * roomCount} guests).`,
          status: 400
        };
      }
      const availableUnits = getAvailableUnitsForRoom(db, room, checkIn, checkOut);
      if (availableUnits < roomCount) {
        return {
          error: availableUnits === 0 ? `No ${room.name} units remain available for ${checkIn} to ${checkOut}.` : `Only ${availableUnits} ${room.name} unit(s) remain available for those dates.`,
          status: 409
        };
      }
      const nights = calculateNights(checkIn, checkOut);
      const subtotalUsd = Math.round(room.nightly_rate_usd * nights * roomCount * 100) / 100;
      let appliedPromoCode = null;
      let discountUsd = 0;
      if (promoCodeRaw) {
        const promo = db.prepare("SELECT * FROM promo_codes WHERE UPPER(code) = ? AND active = 1").get(promoCodeRaw);
        if (promo && nights >= promo.min_nights && promo.expires_at >= getTodayIso()) {
          appliedPromoCode = promo.code;
          discountUsd = Math.round(subtotalUsd * promo.discount_percent / 100);
        }
      }
      const totalAmountUsd = Math.max(0, Math.round((subtotalUsd - discountUsd) * 100) / 100);
      const id = generateId("res");
      const referenceCode = generateUniqueReference(db);
      const now = (/* @__PURE__ */ new Date()).toISOString();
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
        now
      );
      appendAuditLog(
        db,
        id,
        guestName,
        "guest",
        "BOOKING_SUBMITTED",
        `Submitted via public website (${room.name} \xD7 ${roomCount}, ${checkIn} to ${checkOut}). Status set to PENDING.`
      );
      const notif = createNotification(
        db,
        "new_booking",
        `New booking request \xB7 ${referenceCode}`,
        `${guestName} requested ${roomCount} \xD7 ${room.name} (${checkIn} to ${checkOut}).`,
        id
      );
      const created = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
      return { created, notif, status: 201 };
    });
    if ("error" in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const booking = serializeReservation(result.created);
    broadcastReceptionEvent("booking_created", {
      booking,
      notification: serializeNotification(result.notif)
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
        createdAt: booking.createdAt
      }
    });
  } catch (err) {
    console.error("Error creating reservation:", err instanceof Error ? err.message : "unknown");
    res.status(500).json({ error: "Unable to record reservation right now. Please contact reception." });
  }
});
app.get("/api/public/booking-lookup", (req, res) => {
  const ref = sanitizeText(req.query.ref, 32).toUpperCase();
  const email = sanitizeText(req.query.email, 160).toLowerCase();
  if (!isValidReferenceCode(ref) || !isValidEmail(email)) {
    res.status(400).json({ error: "Provide both a valid booking reference (HVN-YYYY-XXXX) and matching email." });
    return;
  }
  const db = getDb();
  const row = db.prepare("SELECT * FROM reservations WHERE reference_code = ? AND LOWER(guest_email) = ?").get(ref, email);
  if (!row) {
    res.status(404).json({ error: "No reservation found matching that reference and email address." });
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
      rejectionReason: row.rejection_reason || void 0,
      infoRequestNote: row.info_request_note || void 0,
      modificationNote: row.modification_note || void 0,
      createdAt: row.created_at
    }
  });
});
app.post("/api/public/booking-request", (req, res) => {
  const body = req.body || {};
  const ref = sanitizeText(body.referenceCode, 32).toUpperCase();
  const email = sanitizeText(body.email, 160).toLowerCase();
  const type = body.type === "cancel" ? "cancel" : "modify";
  const note = sanitizeText(body.note, 600);
  if (!isValidReferenceCode(ref) || !isValidEmail(email)) {
    res.status(400).json({ error: "Valid booking reference and matching email are required." });
    return;
  }
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE reference_code = ? AND LOWER(guest_email) = ?").get(ref, email);
    if (!row) {
      return { error: "Matching reservation not found.", status: 404 };
    }
    if (["cancelled", "rejected", "checked_out"].includes(row.status)) {
      return { error: "This reservation can no longer be modified online.", status: 409 };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const message = note || (type === "cancel" ? "Guest requested cancellation review." : "Guest requested modification.");
    if (type === "cancel") {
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
      "guest",
      type === "cancel" ? "CANCELLATION_REQUESTED" : "MODIFICATION_REQUESTED",
      message
    );
    const notif = createNotification(
      db,
      "cancellation_request",
      type === "cancel" ? `Cancellation request \xB7 ${row.reference_code}` : `Modification request \xB7 ${row.reference_code}`,
      `${row.guest_name}: ${message}`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  broadcastReceptionEvent("booking_updated", {
    booking: serializeReservation(result.updated),
    notification: serializeNotification(result.notif)
  });
  res.json({ ok: true, message: "Your request has been sent to Haven Hotel Reception." });
});
app.get("/api/reception/auth/status", (_req, res) => {
  const envConfigured = getEnvReceptionPassword().length > 0;
  const hasStaff = hasConfiguredStaffAccounts();
  res.json({
    portalName: "Haven Hotel Reception",
    envConfigured,
    setupRequired: !envConfigured && !hasStaff,
    staffCount: hasStaff ? listActiveStaff().length : 0
  });
});
app.post("/api/reception/auth/setup", rateLimitAuth, (req, res) => {
  if (getEnvReceptionPassword().length > 0) {
    res.status(403).json({
      error: "Reception password is managed via server environment configuration."
    });
    return;
  }
  const displayName = sanitizeText(req.body?.displayName, 80) || "Reception Manager";
  const username = sanitizeText(req.body?.username, 40).toLowerCase() || "manager";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: "Password must be between 6 and 128 characters." });
    return;
  }
  const result = withImmediateTransaction((db) => {
    const existing = db.prepare("SELECT COUNT(*) as count FROM staff_accounts").get();
    if (existing.count > 0) {
      return { error: "Reception portal has already been initialized. Please sign in.", status: 409 };
    }
    const { hash, salt } = hashPassword(password);
    const id = generateId("stf");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      INSERT INTO staff_accounts (id, username, display_name, role, password_hash, password_salt, active, created_at)
      VALUES (?, ?, ?, 'manager', ?, ?, 1, ?)
    `).run(id, username, displayName, hash, salt, now);
    return {
      staff: {
        id,
        username,
        displayName,
        role: "manager"
      },
      status: 201
    };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  clearAuthAttemptsForIp(req);
  const session = createSession(result.staff);
  res.status(201).json({
    token: session.token,
    expiresAt: session.expiresAt,
    staff: result.staff
  });
});
app.post("/api/reception/auth/login", rateLimitAuth, (req, res) => {
  const username = sanitizeText(req.body?.username, 60).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!password) {
    res.status(400).json({ error: "Please enter the reception password." });
    return;
  }
  const envPassword = getEnvReceptionPassword();
  if (username) {
    const account = findActiveStaffByUsername(username);
    if (account && verifyPassword(password, account.password_hash, account.password_salt)) {
      clearAuthAttemptsForIp(req);
      const staff = {
        id: account.id,
        username: account.username,
        displayName: account.display_name,
        role: account.role
      };
      const session = createSession(staff);
      res.json({ token: session.token, expiresAt: session.expiresAt, staff });
      return;
    }
  } else {
    const accounts = listActiveStaff();
    const matched = accounts.find(
      (acc) => verifyPassword(password, acc.password_hash, acc.password_salt)
    );
    if (matched) {
      clearAuthAttemptsForIp(req);
      const staff = {
        id: matched.id,
        username: matched.username,
        displayName: matched.display_name,
        role: matched.role
      };
      const session = createSession(staff);
      res.json({ token: session.token, expiresAt: session.expiresAt, staff });
      return;
    }
  }
  if (envPassword.length > 0 && verifyEnvPassword(password, envPassword)) {
    clearAuthAttemptsForIp(req);
    const staff = {
      id: "env-manager",
      username: username || "manager",
      displayName: "Reception Manager",
      role: "manager"
    };
    const session = createSession(staff);
    res.json({ token: session.token, expiresAt: session.expiresAt, staff });
    return;
  }
  if (!envPassword && !hasConfiguredStaffAccounts()) {
    res.status(409).json({
      error: "Reception portal has not been initialized yet. Complete first-run setup.",
      setupRequired: true
    });
    return;
  }
  res.status(401).json({ error: "Invalid credentials. Access to Haven Hotel Reception denied." });
});
app.get("/api/reception/auth/me", requireReceptionAuth, (req, res) => {
  res.json({ staff: req.staff });
});
app.post("/api/reception/auth/logout", requireReceptionAuth, (req, res) => {
  if (req.sessionTokenHash) {
    revokeSession(req.sessionTokenHash);
  }
  res.json({ ok: true });
});
app.post("/api/reception/stream-ticket", requireReceptionAuth, (req, res) => {
  const ticket = createSseTicket(req.staff);
  res.json({ ticket });
});
app.get("/api/reception/stream", (req, res) => {
  const ticket = typeof req.query.ticket === "string" ? req.query.ticket : "";
  const staff = consumeSseTicket(ticket);
  if (!staff) {
    res.status(401).json({ error: "Invalid or expired stream ticket." });
    return;
  }
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });
  res.flushHeaders();
  const clientId = generateId("sse");
  sseClients.set(clientId, { id: clientId, res });
  res.write(`event: connected
data: ${JSON.stringify({ staffName: staff.displayName })}

`);
  req.on("close", () => {
    sseClients.delete(clientId);
  });
});
app.get("/api/reception/dashboard", requireReceptionAuth, (_req, res) => {
  const db = getDb();
  const today = getTodayIso();
  const totalBookings = db.prepare("SELECT COUNT(*) as c FROM reservations").get().c;
  const pendingCount = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'pending'").get().c;
  const confirmedCount = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'confirmed'").get().c;
  const cancelledCount = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'cancelled'").get().c;
  const rejectedCount = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'rejected'").get().c;
  const todaysCheckIns = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'confirmed' AND check_in = ?").get(today).c;
  const todaysCheckOuts = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'checked_in' AND check_out = ?").get(today).c;
  const occupiedRooms = db.prepare("SELECT COALESCE(SUM(room_count), 0) as c FROM reservations WHERE status = 'checked_in'").get().c;
  const rooms = db.prepare("SELECT * FROM rooms").all();
  const totalUsableRooms = rooms.reduce((sum, r) => {
    if (!r.available_override || r.operational_status === "maintenance") return sum;
    return sum + Math.max(0, r.total_inventory - r.maintenance_rooms);
  }, 0);
  const totalInventory = rooms.reduce((sum, r) => sum + r.total_inventory, 0);
  const maintenanceTotal = rooms.reduce((sum, r) => {
    if (r.operational_status === "maintenance") return sum + r.total_inventory;
    return sum + r.maintenance_rooms;
  }, 0);
  const tomorrowDate = /* @__PURE__ */ new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const availableRoomsToday = rooms.reduce(
    (sum, r) => sum + getAvailableUnitsForRoom(db, r, today, tomorrow),
    0
  );
  const confirmedRevenueUsd = db.prepare(
    "SELECT COALESCE(SUM(total_amount_usd), 0) as s FROM reservations WHERE status IN ('confirmed', 'checked_in', 'checked_out')"
  ).get().s;
  const unreadNotifications = db.prepare("SELECT COUNT(*) as c FROM notifications WHERE is_read = 0").get().c;
  const recentPending = db.prepare("SELECT * FROM reservations WHERE status = 'pending' ORDER BY created_at DESC LIMIT 6").all();
  const expectedArrivalsToday = db.prepare("SELECT * FROM reservations WHERE status = 'confirmed' AND check_in = ? ORDER BY created_at ASC").all(today);
  const stayingNow = db.prepare("SELECT * FROM reservations WHERE status = 'checked_in' ORDER BY check_out ASC").all();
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
      unreadNotifications
    },
    recentPending: recentPending.map(serializeReservation),
    expectedArrivalsToday: expectedArrivalsToday.map(serializeReservation),
    stayingNow: stayingNow.map(serializeReservation)
  });
});
app.get("/api/reception/bookings", requireReceptionAuth, (req, res) => {
  const db = getDb();
  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  const sortBy = req.query.sort === "check_in" ? "check_in ASC, created_at DESC" : "created_at DESC";
  const clauses = [];
  const params = [];
  if (statusFilter !== "all" && VALID_BOOKING_STATUSES.includes(statusFilter)) {
    clauses.push("status = ?");
    params.push(statusFilter);
  }
  if (search) {
    clauses.push("(LOWER(guest_name) LIKE ? OR LOWER(guest_phone) LIKE ? OR LOWER(reference_code) LIKE ? OR LOWER(guest_email) LIKE ?)");
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const sql = `SELECT * FROM reservations ${where} ORDER BY ${sortBy}`;
  const rows = db.prepare(sql).all(...params);
  res.json({ bookings: rows.map(serializeReservation) });
});
app.get("/api/reception/bookings/:id", requireReceptionAuth, (req, res) => {
  const db = getDb();
  const id = String(req.params.id);
  const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!row) {
    res.status(404).json({ error: "Reservation not found." });
    return;
  }
  const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(row.room_id);
  const availableForDates = room ? getAvailableUnitsForRoom(db, room, row.check_in, row.check_out, row.id) : 0;
  const audit = db.prepare("SELECT * FROM reservation_audit_log WHERE reservation_id = ? ORDER BY created_at DESC").all(id);
  res.json({
    booking: serializeReservation(row),
    availabilityCheck: {
      roomName: row.room_name,
      requestedUnits: row.room_count,
      availableUnitsForDates: availableForDates,
      canApprove: row.status === "pending" && availableForDates >= row.room_count
    },
    auditLog: audit.map((a) => ({
      id: a.id,
      actorName: a.actor_name,
      actorRole: a.actor_role,
      action: a.action,
      details: a.details,
      createdAt: a.created_at
    }))
  });
});
app.post("/api/reception/bookings/:id/approve", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const staff = req.staff;
  try {
    const result = withImmediateTransaction((db) => {
      const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
      if (!row) return { error: "Reservation not found.", status: 404 };
      if (!canTransitionStatus(row.status, "confirmed")) {
        return {
          error: `Cannot approve a reservation currently marked as ${row.status.toUpperCase()}.`,
          status: 409
        };
      }
      const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(row.room_id);
      if (!room) return { error: "Linked room category not found.", status: 404 };
      if (!room.available_override || room.operational_status === "maintenance") {
        return {
          error: `Cannot approve: ${room.name} is currently marked unavailable or under maintenance.`,
          status: 409
        };
      }
      const available = getAvailableUnitsForRoom(db, room, row.check_in, row.check_out, row.id);
      if (available < row.room_count) {
        return {
          error: `Double-booking prevented: Only ${available} unit(s) of ${room.name} are available for ${row.check_in} to ${row.check_out} (${row.room_count} requested).`,
          status: 409
        };
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const guestNotificationSummary = `Confirmation prepared for ${row.guest_email} (${row.reference_code}: ${row.room_name} \xD7 ${row.room_count}, ${row.check_in} \u2013 ${row.check_out}).`;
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
        "BOOKING_APPROVED",
        `Approved after server-side availability verification (${available} available, ${row.room_count} reserved). Status -> CONFIRMED.`
      );
      const notif = createNotification(
        db,
        "booking_approved",
        `Reservation confirmed \xB7 ${row.reference_code}`,
        `${staff.displayName} confirmed ${row.guest_name} (${row.room_name} \xD7 ${row.room_count}).`,
        row.id
      );
      const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
      return { updated, notif, status: 200 };
    });
    if ("error" in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const booking = serializeReservation(result.updated);
    broadcastReceptionEvent("booking_updated", {
      booking,
      notification: serializeNotification(result.notif)
    });
    res.json({ booking, message: "Reservation approved and inventory reserved." });
  } catch (err) {
    console.error("Approval error:", err instanceof Error ? err.message : "unknown");
    res.status(500).json({ error: "Unable to approve reservation due to a server error." });
  }
});
app.post("/api/reception/bookings/:id/reject", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const reason = sanitizeText(req.body?.reason, 600);
  const staff = req.staff;
  if (!reason) {
    res.status(400).json({ error: "Please provide a reason for rejecting this request." });
    return;
  }
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    if (!canTransitionStatus(row.status, "rejected")) {
      return {
        error: `Cannot reject a reservation currently marked as ${row.status.toUpperCase()}.`,
        status: 409
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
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
      "BOOKING_REJECTED",
      `Rejected request. Reason: ${reason}`
    );
    const notif = createNotification(
      db,
      "booking_rejected",
      `Booking rejected \xB7 ${row.reference_code}`,
      `${staff.displayName} rejected ${row.guest_name}'s request. Reason: ${reason}`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", {
    booking,
    notification: serializeNotification(result.notif)
  });
  res.json({ booking });
});
app.post("/api/reception/bookings/:id/request-info", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const note = sanitizeText(req.body?.note, 600);
  const staff = req.staff;
  if (!note) {
    res.status(400).json({ error: "Please enter the details needed from the guest." });
    return;
  }
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE reservations
      SET info_request_note = ?,
          guest_notified_at = ?,
          guest_notification_summary = ?,
          updated_at = ?
      WHERE id = ?
    `).run(note, now, `Information request prepared for ${row.guest_email}: ${note}`, now, row.id);
    appendAuditLog(db, row.id, staff.displayName, staff.role, "INFO_REQUESTED", note);
    const notif = createNotification(
      db,
      "info_requested",
      `Info requested \xB7 ${row.reference_code}`,
      `${staff.displayName} requested more details from ${row.guest_name}.`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", {
    booking,
    notification: serializeNotification(result.notif)
  });
  res.json({ booking });
});
app.post("/api/reception/bookings/:id/cancel", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const reason = sanitizeText(req.body?.reason, 600) || "Cancelled by reception staff.";
  const staff = req.staff;
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    if (!canTransitionStatus(row.status, "cancelled")) {
      return {
        error: `Cannot cancel a reservation currently marked as ${row.status.toUpperCase()}.`,
        status: 409
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'cancelled',
          rejection_reason = ?,
          cancellation_requested = 0,
          updated_at = ?
      WHERE id = ?
    `).run(reason, now, row.id);
    appendAuditLog(db, row.id, staff.displayName, staff.role, "BOOKING_CANCELLED", reason);
    const notif = createNotification(
      db,
      "cancellation_request",
      `Reservation cancelled \xB7 ${row.reference_code}`,
      `${staff.displayName} cancelled ${row.guest_name}'s booking. Inventory released.`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", {
    booking,
    notification: serializeNotification(result.notif)
  });
  res.json({ booking });
});
app.post("/api/reception/bookings/:id/check-in", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const staff = req.staff;
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    if (!canTransitionStatus(row.status, "checked_in")) {
      return {
        error: `Only CONFIRMED reservations can be checked in (current status: ${row.status.toUpperCase()}).`,
        status: 409
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'checked_in',
          actual_check_in_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(now, now, row.id);
    appendAuditLog(db, row.id, staff.displayName, staff.role, "GUEST_CHECKED_IN", `Checked in at ${now}.`);
    const notif = createNotification(
      db,
      "checked_in",
      `Guest checked in \xB7 ${row.reference_code}`,
      `${row.guest_name} checked in (${row.room_name} \xD7 ${row.room_count}).`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", {
    booking,
    notification: serializeNotification(result.notif)
  });
  res.json({ booking });
});
app.post("/api/reception/bookings/:id/check-out", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const staff = req.staff;
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    if (!canTransitionStatus(row.status, "checked_out")) {
      return {
        error: `Only CHECKED-IN guests can be checked out (current status: ${row.status.toUpperCase()}).`,
        status: 409
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE reservations
      SET status = 'checked_out',
          actual_check_out_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(now, now, row.id);
    appendAuditLog(db, row.id, staff.displayName, staff.role, "GUEST_CHECKED_OUT", `Checked out at ${now}.`);
    const notif = createNotification(
      db,
      "checked_out",
      `Guest checked out \xB7 ${row.reference_code}`,
      `${row.guest_name} checked out (${row.room_name} \xD7 ${row.room_count}).`,
      row.id
    );
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", {
    booking,
    notification: serializeNotification(result.notif)
  });
  res.json({ booking });
});
app.patch("/api/reception/bookings/:id/notes", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const staff = req.staff;
  const hasNotes = typeof req.body?.internalNotes === "string";
  const hasPayment = typeof req.body?.paymentStatus === "string";
  if (!hasNotes && !hasPayment) {
    res.status(400).json({ error: "Provide internalNotes or paymentStatus to update." });
    return;
  }
  const internalNotes = hasNotes ? sanitizeText(req.body.internalNotes, 2e3) : void 0;
  const paymentStatus = hasPayment ? String(req.body.paymentStatus) : void 0;
  if (paymentStatus && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
    res.status(400).json({ error: "Invalid payment status." });
    return;
  }
  const result = withImmediateTransaction((db) => {
    const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
    if (!row) return { error: "Reservation not found.", status: 404 };
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nextNotes = internalNotes !== void 0 ? internalNotes : row.internal_notes;
    const nextPayment = paymentStatus !== void 0 ? paymentStatus : row.payment_status;
    db.prepare(`
      UPDATE reservations
      SET internal_notes = ?, payment_status = ?, updated_at = ?
      WHERE id = ?
    `).run(nextNotes, nextPayment, now, row.id);
    const changeParts = [];
    if (internalNotes !== void 0 && internalNotes !== row.internal_notes) {
      changeParts.push("Updated internal staff notes");
    }
    if (paymentStatus !== void 0 && paymentStatus !== row.payment_status) {
      changeParts.push(`Payment status: ${row.payment_status} -> ${paymentStatus}`);
    }
    if (changeParts.length > 0) {
      appendAuditLog(db, row.id, staff.displayName, staff.role, "DETAILS_UPDATED", changeParts.join(" \xB7 "));
    }
    const updated = db.prepare("SELECT * FROM reservations WHERE id = ?").get(row.id);
    return { updated, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const booking = serializeReservation(result.updated);
  broadcastReceptionEvent("booking_updated", { booking });
  res.json({ booking });
});
app.get("/api/reception/rooms", requireReceptionAuth, (_req, res) => {
  const db = getDb();
  const today = getTodayIso();
  const tomorrowDate = /* @__PURE__ */ new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const rooms = db.prepare("SELECT * FROM rooms ORDER BY nightly_rate_usd ASC").all();
  const payload = rooms.map((room) => {
    const occupiedNow = db.prepare(
      "SELECT COALESCE(SUM(room_count), 0) as c FROM reservations WHERE room_id = ? AND status = 'checked_in'"
    ).get(room.id).c;
    const reservedToday = getBookedRoomUnits(db, room.id, today, tomorrow);
    const availableToday = getAvailableUnitsForRoom(db, room, today, tomorrow);
    const upcoming = db.prepare(`
        SELECT id, reference_code, guest_name, check_in, check_out, room_count, status
        FROM reservations
        WHERE room_id = ? AND status IN ('pending', 'confirmed', 'checked_in') AND check_out >= ?
        ORDER BY check_in ASC
        LIMIT 8
      `).all(room.id, today);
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
        status: u.status
      }))
    };
  });
  res.json({ rooms: payload });
});
app.patch("/api/reception/rooms/:id", requireReceptionAuth, (req, res) => {
  const id = String(req.params.id);
  const staff = req.staff;
  const body = req.body || {};
  const result = withImmediateTransaction((db) => {
    const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(id);
    if (!room) return { error: "Room category not found.", status: 404 };
    const nextStatus = typeof body.operationalStatus === "string" && VALID_ROOM_OPERATIONAL_STATUSES.includes(body.operationalStatus) ? body.operationalStatus : room.operational_status;
    const nextMaintenance = body.maintenanceRooms !== void 0 ? parsePositiveInt(body.maintenanceRooms, 0, room.total_inventory) : room.maintenance_rooms;
    if (nextMaintenance === null) {
      return { error: `Maintenance units must be between 0 and ${room.total_inventory}.`, status: 400 };
    }
    const nextOverride = body.availableOverride !== void 0 ? body.availableOverride ? 1 : 0 : room.available_override;
    const nextNote = body.statusNote !== void 0 ? sanitizeText(body.statusNote, 400) : room.status_note;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE rooms
      SET operational_status = ?, maintenance_rooms = ?, available_override = ?, status_note = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStatus, nextMaintenance, nextOverride, nextNote, now, room.id);
    const notif = createNotification(
      db,
      "room_status",
      `Room status updated \xB7 ${room.name}`,
      `${staff.displayName}: ${nextStatus.toUpperCase()}, ${nextMaintenance} unit(s) in maintenance${nextNote ? ` (${nextNote})` : ""}.`,
      null
    );
    const updated = db.prepare("SELECT * FROM rooms WHERE id = ?").get(room.id);
    return { updated, notif, status: 200 };
  });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  broadcastReceptionEvent("room_updated", {
    roomId: result.updated.id,
    notification: serializeNotification(result.notif)
  });
  res.json({ ok: true });
});
app.get("/api/reception/notifications", requireReceptionAuth, (_req, res) => {
  const db = getDb();
  const today = getTodayIso();
  const tomorrowDate = /* @__PURE__ */ new Date(`${today}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const rows = db.prepare("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 60").all();
  const upcomingArrivals = db.prepare(
    "SELECT id, reference_code, guest_name, room_name, check_in, room_count FROM reservations WHERE status = 'confirmed' AND check_in IN (?, ?) ORDER BY check_in ASC"
  ).all(today, tomorrow);
  const upcomingDepartures = db.prepare(
    "SELECT id, reference_code, guest_name, room_name, check_out, room_count FROM reservations WHERE status = 'checked_in' AND check_out IN (?, ?) ORDER BY check_out ASC"
  ).all(today, tomorrow);
  res.json({
    notifications: rows.map(serializeNotification),
    upcomingArrivals: upcomingArrivals.map((r) => ({
      id: r.id,
      referenceCode: r.reference_code,
      guestName: r.guest_name,
      roomName: r.room_name,
      date: r.check_in,
      roomCount: r.room_count
    })),
    upcomingDepartures: upcomingDepartures.map((r) => ({
      id: r.id,
      referenceCode: r.reference_code,
      guestName: r.guest_name,
      roomName: r.room_name,
      date: r.check_out,
      roomCount: r.room_count
    }))
  });
});
app.post("/api/reception/notifications/read-all", requireReceptionAuth, (_req, res) => {
  const db = getDb();
  db.prepare("UPDATE notifications SET is_read = 1").run();
  res.json({ ok: true });
});
app.post("/api/reception/notifications/:id/read", requireReceptionAuth, (req, res) => {
  const db = getDb();
  db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ?").run(String(req.params.id));
  res.json({ ok: true });
});
app.get("/api/reception/staff", requireReceptionAuth, requireManagerRole, (_req, res) => {
  const rows = listActiveStaff();
  res.json({
    staff: rows.map((s) => ({
      id: s.id,
      username: s.username,
      displayName: s.display_name,
      role: s.role,
      createdAt: s.created_at
    }))
  });
});
app.post("/api/reception/staff", requireReceptionAuth, requireManagerRole, (req, res) => {
  const username = sanitizeText(req.body?.username, 40).toLowerCase();
  const displayName = sanitizeText(req.body?.displayName, 80);
  const role = req.body?.role === "manager" ? "manager" : "receptionist";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!username || !/^[a-z0-9._-]{3,40}$/.test(username)) {
    res.status(400).json({ error: "Username must be 3\u201340 characters (letters, numbers, dot, dash, underscore)." });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: "Display name is required." });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: "Password must be between 6 and 128 characters." });
    return;
  }
  try {
    const db = getDb();
    const { hash, salt } = hashPassword(password);
    const id = generateId("stf");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      INSERT INTO staff_accounts (id, username, display_name, role, password_hash, password_salt, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, username, displayName, role, hash, salt, now);
    res.status(201).json({
      staff: { id, username, displayName, role, createdAt: now }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("UNIQUE")) {
      res.status(409).json({ error: "That username already exists." });
      return;
    }
    res.status(500).json({ error: "Unable to create staff account." });
  }
});

// server/vercel.ts
var vercel_default = app;
export {
  vercel_default as default
};
