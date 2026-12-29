import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { readDb, writeDb } from '@/lib/db';
import { signSessionToken, SESSION_COOKIE } from '@/lib/auth';
import { User } from '@/lib/types';
import {
  getClientInfo,
  isValidAadhaar,
  isValidImageDataUrl,
  isValidPan,
  isValidPhone,
  normalizeAadhaar,
  normalizePhone,
} from '@/lib/validation';

export async function POST(req: Request) {
  try {
    const {
      name,
      email,
      phone,
      password,
      aadhaarNumber,
      panNumber,
      dateOfBirth,
      isStudent,
      profilePhoto,
    } = await req.json();

    if (!name || !email || !password || !phone) {
      return NextResponse.json(
        { error: 'Name, email, phone, and password are required' },
        { status: 400 }
      );
    }

    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number (starting with 6-9)' },
        { status: 400 }
      );
    }

    if (!isValidAadhaar(aadhaarNumber)) {
      return NextResponse.json(
        { error: 'Enter a valid 12-digit Aadhaar Card number' },
        { status: 400 }
      );
    }

    if (!isValidPan(panNumber)) {
      return NextResponse.json(
        { error: 'Enter a valid PAN Card number (format: ABCDE1234F)' },
        { status: 400 }
      );
    }

    if (!dateOfBirth) {
      return NextResponse.json({ error: 'Date of Birth is required' }, { status: 400 });
    }

    if (!isValidImageDataUrl(profilePhoto)) {
      return NextResponse.json(
        { error: 'Please upload your real original profile photo' },
        { status: 400 }
      );
    }

    const db = readDb();
    const exists = db.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase());
    if (exists) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const now = new Date().toISOString();

    const newUser: User = {
      id: `usr_${Date.now()}`,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: `+91 ${normalizePhone(phone)}`,
      passwordHash: bcrypt.hashSync(String(password), 10),
      role: 'user',
      kycStatus: 'pending',
      creditLimit: 0,
      usedCredit: 0,
      creditUnlocked: false,
      monthlyIncome: 0,
      panNumber: String(panNumber).toUpperCase().trim(),
      aadhaarNumber: normalizeAadhaar(aadhaarNumber),
      dateOfBirth: String(dateOfBirth).trim(),
      isStudent: Boolean(isStudent),
      profilePhoto,
      lastIp: ipAddress,
      lastUserAgent: userAgent,
      lastLoginAt: now,
      createdAt: now,
    };

    db.users.push(newUser);
    db.loginLogs = db.loginLogs || [];
    db.loginLogs.push({
      id: `login_${Date.now()}`,
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      event: 'REGISTER',
      ipAddress,
      userAgent,
      timestamp: now,
    });
    writeDb(db);

    const token = await signSessionToken({ userId: newUser.id, role: newUser.role });
    const { passwordHash: _, ...safeUser } = newUser;

    const res = NextResponse.json({ user: safeUser }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}
