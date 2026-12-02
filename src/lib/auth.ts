import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './db';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const SESSION_COOKIE = 'mcog_admin';
const SESSION_DAYS = 14;

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'editor';
}

// ---- Passwords: scrypt$<salt hex>$<hash hex> (scripts/create-user.mjs writes the same format)

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

// ---- Sessions: cookie value is "<userId>.<expiry ms>.<hmac>", signed with SESSION_SECRET.

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET must be set (32+ characters)');
  return value;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export async function startSession(userId: number): Promise<void> {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${expires}`;
  const store = await cookies();
  store.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(expires),
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

function readSessionUserId(value: string | undefined): number | null {
  if (!value) return null;
  const [id, expires, signature] = value.split('.');
  if (!id || !expires || !signature) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(expires) < Date.now()) return null;
  return Number(id);
}

/** The signed-in user, or null. Re-reads the account so removed users lose access at once. */
export async function currentUser(): Promise<AdminUser | null> {
  const store = await cookies();
  const userId = readSessionUserId(store.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const rows = await db()`SELECT id, email, name, role FROM admin_users WHERE id = ${userId}`;
  return (rows[0] as AdminUser | undefined) ?? null;
}

export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect('/admin/login');
  return user;
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/admin');
  return user;
}
