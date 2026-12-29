import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === sessionUser.id);
  if (idx === -1) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (body.name !== undefined) db.users[idx].name = String(body.name).trim();
  if (body.phone !== undefined) db.users[idx].phone = String(body.phone).trim();
  if (body.panNumber !== undefined) db.users[idx].panNumber = String(body.panNumber).toUpperCase().trim();
  if (body.aadhaarNumber !== undefined) db.users[idx].aadhaarNumber = String(body.aadhaarNumber).trim();
  if (body.dateOfBirth !== undefined) db.users[idx].dateOfBirth = String(body.dateOfBirth).trim();
  if (body.address !== undefined) db.users[idx].address = String(body.address).trim();
  if (body.isStudent !== undefined) db.users[idx].isStudent = Boolean(body.isStudent);
  if (body.profilePhoto !== undefined) db.users[idx].profilePhoto = String(body.profilePhoto);
  if (body.monthlyIncome !== undefined) db.users[idx].monthlyIncome = Number(body.monthlyIncome) || 0;
  if (body.submitKyc && db.users[idx].kycStatus === 'unverified') {
    db.users[idx].kycStatus = 'pending';
  }

  writeDb(db);
  const { passwordHash: _, ...safeUser } = db.users[idx];
  return NextResponse.json({ user: safeUser });
}
