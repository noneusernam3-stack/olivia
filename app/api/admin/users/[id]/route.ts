import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const changes: string[] = [];
  if (body.kycStatus) {
    db.users[idx].kycStatus = body.kycStatus;
    changes.push(`KYC=${body.kycStatus}`);
  }
  if (body.creditLimit !== undefined) {
    const newLimit = Math.max(0, Number(body.creditLimit) || 0);
    db.users[idx].creditLimit = newLimit;
    if (newLimit > 0 && body.creditUnlocked === undefined) {
      db.users[idx].creditUnlocked = true;
    }
    changes.push(`Limit=₹${newLimit.toLocaleString('en-IN')}`);
  }
  if (body.creditUnlocked !== undefined) {
    db.users[idx].creditUnlocked = Boolean(body.creditUnlocked);
    changes.push(`Unlocked=${Boolean(body.creditUnlocked)}`);
  }
  if (body.paymentGatewayUrl !== undefined) {
    db.users[idx].paymentGatewayUrl = String(body.paymentGatewayUrl || '').trim();
    changes.push(`Gateway=${db.users[idx].paymentGatewayUrl || 'cleared'}`);
  }
  if (body.role) {
    db.users[idx].role = body.role;
    changes.push(`Role=${body.role}`);
  }

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    actorEmail: admin.email,
    action: 'UPDATED_USER',
    target: `${db.users[idx].email} (${changes.join(', ')})`,
    timestamp: new Date().toISOString(),
  });

  writeDb(db);
  const { passwordHash: _, ...safeUser } = db.users[idx];
  return NextResponse.json({ user: safeUser });
}
