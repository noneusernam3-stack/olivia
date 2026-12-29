import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb } from '@/lib/db';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const db = readDb();
  const safeUsers = db.users.map(({ passwordHash: _, ...u }) => u);
  const totalDisbursed = db.applications
    .filter((a) => a.status === 'approved')
    .reduce((sum, a) => sum + (a.approvedAmount || a.requestedAmount), 0);

  const totalCreditPool = safeUsers.reduce((sum, u) => sum + (u.creditLimit || 0), 0);

  const stats = {
    totalUsers: safeUsers.length,
    verifiedUsers: safeUsers.filter((u) => u.kycStatus === 'verified').length,
    totalApplications: db.applications.length,
    pendingApplications: db.applications.filter((a) => a.status === 'pending').length,
    approvedApplications: db.applications.filter((a) => a.status === 'approved').length,
    rejectedApplications: db.applications.filter((a) => a.status === 'rejected').length,
    totalDisbursed,
    totalCreditPool,
  };

  return NextResponse.json({
    stats,
    users: safeUsers,
    applications: [...db.applications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    repayments: db.repayments || [],
    complaints: [...(db.complaints || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    settings: db.settings || { paymentGatewayUrl: '' },
    loginLogs: [...(db.loginLogs || [])].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 50),
    auditLogs: [...db.auditLogs].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 50),
  });
}
