import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function PATCH(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { paymentGatewayUrl } = await req.json();
  const db = readDb();
  db.settings = db.settings || {};
  db.settings.paymentGatewayUrl = String(paymentGatewayUrl || '').trim();

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    actorEmail: admin.email,
    action: 'UPDATED_PAYMENT_GATEWAY',
    target: db.settings.paymentGatewayUrl || '(cleared)',
    timestamp: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ settings: db.settings });
}
