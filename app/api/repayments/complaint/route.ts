import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { repaymentId, productName, message } = await req.json();
  if (!message || !String(message).trim()) {
    return NextResponse.json({ error: 'Complaint message is required' }, { status: 400 });
  }

  const db = readDb();
  db.complaints = db.complaints || [];
  const complaint = {
    id: `cmp_${Date.now()}`,
    userId: user.id,
    userEmail: user.email,
    repaymentId: String(repaymentId || ''),
    productName: String(productName || 'Loan Product'),
    message: String(message).trim(),
    status: 'open' as const,
    createdAt: new Date().toISOString(),
  };

  db.complaints.push(complaint);
  writeDb(db);
  return NextResponse.json({ complaint }, { status: 201 });
}
