import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb, type StaffRow } from './db.ts';

export interface AuthStaffContext {
  id: string;
  username: string;
  displayName: string;
  role: 'manager' | 'receptionist';
}

declare global {
  namespace Express {
    interface Request {
      staff?: AuthStaffContext;
      sessionTokenHash?: string;
    }
  }
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SSE_TICKET_TTL_MS = 1000 * 30; // 30 seconds single-use ticket

const sseTickets = new Map<string, { staff: AuthStaffContext; expiresAt: number }>();

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyEnvPassword(candidate: string, envSecret: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getEnvReceptionPassword(): string {
  return (process.env.RECEPTION_ACCESS_PASSWORD || '').trim();
}

export function hasConfiguredStaffAccounts(): boolean {
  const db = getDb();
  const row = db
    .prepare('SELECT COUNT(*) as count FROM staff_accounts WHERE active = 1')
    .get() as { count: number };
  return row.count > 0;
}

export function createSession(staff: AuthStaffContext): { token: string; expiresAt: number } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;

  // Prune expired sessions lazily
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());

  db.prepare(`
    INSERT INTO sessions (token_hash, staff_id, staff_name, role, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    tokenHash,
    staff.id,
    staff.displayName,
    staff.role,
    expiresAt,
    new Date().toISOString(),
  );

  return { token, expiresAt };
}

export function revokeSession(tokenHash: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function createSseTicket(staff: AuthStaffContext): string {
  const now = Date.now();
  for (const [key, val] of sseTickets.entries()) {
    if (val.expiresAt <= now) sseTickets.delete(key);
  }
  const ticket = crypto.randomBytes(24).toString('base64url');
  sseTickets.set(ticket, { staff, expiresAt: now + SSE_TICKET_TTL_MS });
  return ticket;
}

export function consumeSseTicket(ticket: string): AuthStaffContext | null {
  const entry = sseTickets.get(ticket);
  if (!entry) return null;
  sseTickets.delete(ticket);
  if (entry.expiresAt <= Date.now()) return null;
  return entry.staff;
}

export function requireReceptionAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required for Haven Hotel Reception.' });
    return;
  }

  const token = header.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing session token.' });
    return;
  }

  const tokenHash = hashSessionToken(token);
  const db = getDb();
  const row = db
    .prepare(`
      SELECT token_hash, staff_id, staff_name, role, expires_at
      FROM sessions
      WHERE token_hash = ?
    `)
    .get(tokenHash) as
    | {
        token_hash: string;
        staff_id: string;
        staff_name: string;
        role: 'manager' | 'receptionist';
        expires_at: number;
      }
    | undefined;

  if (!row || row.expires_at <= Date.now()) {
    if (row) revokeSession(tokenHash);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  req.staff = {
    id: row.staff_id,
    username: row.staff_id === 'env-manager' ? 'manager' : row.staff_id,
    displayName: row.staff_name,
    role: row.role,
  };
  req.sessionTokenHash = tokenHash;
  next();
}

export function requireManagerRole(req: Request, res: Response, next: NextFunction): void {
  if (!req.staff || req.staff.role !== 'manager') {
    res.status(403).json({ error: 'Manager authorization required for this action.' });
    return;
  }
  next();
}

export function findActiveStaffByUsername(username: string): StaffRow | undefined {
  const db = getDb();
  return db
    .prepare('SELECT * FROM staff_accounts WHERE LOWER(username) = LOWER(?) AND active = 1')
    .get(username) as StaffRow | undefined;
}

export function listActiveStaff(): StaffRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM staff_accounts WHERE active = 1 ORDER BY created_at ASC')
    .all() as unknown as StaffRow[];
}

// Simple per-IP in-memory rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();

export function rateLimitAuth(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 12;
  const key = req.ip || req.socket.remoteAddress || 'unknown';

  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }

  if (current.count >= maxAttempts) {
    const retryMinutes = Math.max(1, Math.ceil((current.resetAt - now) / 60000));
    res.status(429).json({
      error: `Too many authentication attempts. Please wait ${retryMinutes} minute(s) before trying again.`,
    });
    return;
  }

  current.count += 1;
  next();
}

export function clearAuthAttemptsForIp(req: Request): void {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  authAttempts.delete(key);
}
