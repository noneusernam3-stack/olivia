import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readDb();
  const repayments = db.repayments
    .filter((r) => r.userId === user.id)
    .sort((a, b) => a.installmentNumber - b.installmentNumber);

  return NextResponse.json({
    repayments,
    paymentGatewayUrl: user.paymentGatewayUrl?.trim() || db.settings?.paymentGatewayUrl || '',
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { repaymentId } = await req.json();
  const db = readDb();
  const idx = db.repayments.findIndex((r) => r.id === repaymentId && r.userId === user.id);
  if (idx === -1) return NextResponse.json({ error: 'Installment not found' }, { status: 404 });

  if (db.repayments[idx].status === 'paid') {
    return NextResponse.json({ error: 'Already paid' }, { status: 400 });
  }

  db.repayments[idx].status = 'paid';
  db.repayments[idx].loanStatus = 'Repaid';
  db.repayments[idx].hasNotificationDot = false;
  db.repayments[idx].paidAt = new Date().toISOString();

  const userIdx = db.users.findIndex((u) => u.id === user.id);
  if (userIdx !== -1) {
    db.users[userIdx].usedCredit = Math.max(
      0,
      db.users[userIdx].usedCredit - db.repayments[idx].principal
    );
  }

  writeDb(db);
  return NextResponse.json({ repayment: db.repayments[idx] });
}
