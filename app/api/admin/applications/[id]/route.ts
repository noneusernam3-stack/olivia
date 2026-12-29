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
  const { status, approvedAmount, interestRate, adminNote } = body;

  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const db = readDb();
  const appIdx = db.applications.findIndex((a) => a.id === id);
  if (appIdx === -1) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  const app = db.applications[appIdx];
  const now = new Date().toISOString();
  app.status = status;
  app.updatedAt = now;
  if (adminNote !== undefined) app.adminNote = String(adminNote);
  if (interestRate !== undefined) app.interestRate = Number(interestRate);

  if (status === 'approved') {
    const finalAmount = Number(approvedAmount) || app.requestedAmount;
    app.approvedAmount = finalAmount;

    const userIdx = db.users.findIndex((u) => u.id === app.userId);
    if (userIdx !== -1) {
      db.users[userIdx].creditUnlocked = true;
      db.users[userIdx].creditLimit = Math.max(db.users[userIdx].creditLimit, finalAmount);
      db.users[userIdx].kycStatus = 'verified';
    }

    // Generate 3 upcoming sample repayment installments if none exist for this app
    const hasRepayments = db.repayments.some((r) => r.applicationId === app.id);
    if (!hasRepayments) {
      const r = app.interestRate / 12 / 100;
      const n = app.tenureMonths;
      const emi = Math.round((finalAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
      for (let i = 1; i <= Math.min(n, 6); i++) {
        const due = new Date();
        due.setMonth(due.getMonth() + i);
        const interest = Math.round(finalAmount * r);
        const principal = Math.max(0, emi - interest);
        db.repayments.push({
          id: `rep_${Date.now()}_${i}`,
          userId: app.userId,
          applicationId: app.id,
          installmentNumber: i,
          dueDate: due.toISOString().split('T')[0],
          amount: emi,
          principal,
          interest,
          status: 'upcoming',
        });
      }
    }
  }

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    actorEmail: admin.email,
    action: `${status.toUpperCase()}_APPLICATION`,
    target: `${app.id} (${app.userName} - ₹${(app.approvedAmount || app.requestedAmount).toLocaleString('en-IN')})`,
    timestamp: now,
  });

  writeDb(db);
  return NextResponse.json({ application: app });
}
