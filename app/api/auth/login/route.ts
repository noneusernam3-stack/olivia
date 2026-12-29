import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { readDb, writeDb } from '@/lib/db';
import { signSessionToken, SESSION_COOKIE } from '@/lib/auth';
import { getClientInfo } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const db = readDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    const idx = db.users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
    const user = idx !== -1 ? db.users[idx] : null;
    const now = new Date().toISOString();

    if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
      db.loginLogs = db.loginLogs || [];
      db.loginLogs.push({
        id: `login_${Date.now()}`,
        userId: user?.id,
        email: normalizedEmail,
        role: user?.role,
        event: 'LOGIN_FAILED',
        ipAddress,
        userAgent,
        timestamp: now,
      });
      writeDb(db);
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    db.users[idx].lastIp = ipAddress;
    db.users[idx].lastUserAgent = userAgent;
    db.users[idx].lastLoginAt = now;
    db.loginLogs = db.loginLogs || [];
    db.loginLogs.push({
      id: `login_${Date.now()}`,
      userId: user.id,
      email: user.email,
      role: user.role,
      event: 'LOGIN_SUCCESS',
      ipAddress,
      userAgent,
      timestamp: now,
    });
    writeDb(db);

    const token = await signSessionToken({ userId: user.id, role: user.role });
    const { passwordHash: _, ...safeUser } = db.users[idx];

    const res = NextResponse.json({ user: safeUser });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Failed to sign in' }, { status: 500 });
  }
}
