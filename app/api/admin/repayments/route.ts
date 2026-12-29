import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { RepaymentInstallment } from '@/lib/types';

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { userId, productName, amount, dueDate, iconType, loanStatus, hasNotificationDot, paymentLink } = body;

  if (!userId || !productName || !amount || !dueDate) {
    return NextResponse.json(
      { error: 'userId, productName, amount, and dueDate are required' },
      { status: 400 }
    );
  }

  const db = readDb();
  const newItem: RepaymentInstallment = {
    id: `rep_${Date.now()}`,
    userId: String(userId),
    applicationId: 'admin_custom',
    productName: String(productName).trim(),
    iconType: iconType || 'red-bag',
    loanStatus: loanStatus || 'Loan Succeed',
    hasNotificationDot: Boolean(hasNotificationDot),
    paymentLink: paymentLink ? String(paymentLink).trim() : '',
    installmentNumber: db.repayments.filter((r) => r.userId === userId).length + 1,
    dueDate: String(dueDate),
    amount: Number(amount),
    principal: Math.round(Number(amount) * 0.85),
    interest: Math.round(Number(amount) * 0.15),
    status: loanStatus === 'Repaid' ? 'paid' : loanStatus === 'Overdue' ? 'overdue' : 'upcoming',
  };

  db.repayments.push(newItem);
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    actorEmail: admin.email,
    action: 'CREATED_REPAYMENT_CARD',
    target: `${newItem.productName} (₹${newItem.amount.toLocaleString('en-IN')})`,
    timestamp: new Date().toISOString(),
  });
  writeDb(db);

  return NextResponse.json({ repayment: newItem }, { status: 201 });
}
