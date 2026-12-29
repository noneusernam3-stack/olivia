import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { readDb } from './db';
import { User } from './types';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'orivia-fintech-super-secret-key-2026'
);

export const SESSION_COOKIE = 'orivia_session';

export async function signSessionToken(payload: { userId: string; role: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET);
}

export async function verifySessionToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as { userId: string; role: string };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<Omit<User, 'passwordHash'> | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.userId) return null;

  const db = readDb();
  const user = db.users.find((u) => u.id === payload.userId);
  if (!user) return null;

  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}
