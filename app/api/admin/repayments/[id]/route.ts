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
  const idx = db.repayments.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Repayment card not found' }, { status: 404 });
  }

  if (body.productName !== undefined) db.repayments[idx].productName = String(body.productName).trim();
  if (body.amount !== undefined) db.repayments[idx].amount = Number(body.amount);
  if (body.dueDate !== undefined) db.repayments[idx].dueDate = String(body.dueDate);
  if (body.iconType !== undefined) db.repayments[idx].iconType = body.iconType;
  if (body.hasNotificationDot !== undefined) {
    db.repayments[idx].hasNotificationDot = Boolean(body.hasNotificationDot);
  }
  if (body.paymentLink !== undefined) {
    db.repayments[idx].paymentLink = String(body.paymentLink).trim();
  }
  if (body.loanStatus !== undefined) {
    db.repayments[idx].loanStatus = body.loanStatus;
    db.repayments[idx].status =
      body.loanStatus === 'Repaid'
        ? 'paid'
        : body.loanStatus === 'Overdue'
        ? 'overdue'
        : 'upcoming';
  }

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    actorEmail: admin.email,
    action: 'UPDATED_REPAYMENT_CARD',
    target: `${db.repayments[idx].productName} (₹${db.repayments[idx].amount.toLocaleString('en-IN')})`,
    timestamp: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ repayment: db.repayments[idx] });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const db = readDb();
  const existing = db.repayments.find((r) => r.id === id);
  db.repayments = db.repayments.filter((r) => r.id !== id);
  if (existing) {
    db.auditLogs.push({
      id: `log_${Date.now()}`,
      actorEmail: admin.email,
      action: 'DELETED_REPAYMENT_CARD',
      target: `${existing.productName || existing.id}`,
      timestamp: new Date().toISOString(),
    });
  }
  writeDb(db);
  return NextResponse.json({ ok: true });
}
