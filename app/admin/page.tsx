'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  ShieldAlert,
  Activity,
  Eye,
  X,
  Globe,
  Sliders,
  Lock,
  Unlock,
  CreditCard,
  Trash2,
  Plus,
  MessageSquare,
} from 'lucide-react';
import type {
  AuditLog,
  Complaint,
  LoanApplication,
  LoginLog,
  RepaymentInstallment,
  User,
} from '@/lib/types';

interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  totalDisbursed: number;
  totalCreditPool: number;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<Omit<User, 'passwordHash'>[]>([]);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [repayments, setRepayments] = useState<RepaymentInstallment[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loginLogs, setLoginLogs] = useState<LoginLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [tab, setTab] = useState<'applications' | 'users' | 'repayments' | 'logins' | 'logs'>('applications');

  // New repayment card form state
  const [newRepUserId, setNewRepUserId] = useState('');
  const [newRepName, setNewRepName] = useState('Super Bank');
  const [newRepAmount, setNewRepAmount] = useState(3500);
  const [newRepDate, setNewRepDate] = useState('2026-12-27');
  const [newRepIcon, setNewRepIcon] = useState<'red-bag' | 'green-wallet' | 'lime-bag' | 'blue-bank'>('red-bag');
  const [newRepStatus, setNewRepStatus] = useState<'Loan Succeed' | 'Repaid' | 'Overdue' | 'Under Review'>('Loan Succeed');
  const [newRepPaymentLink, setNewRepPaymentLink] = useState('');
  const [paymentGatewayUrl, setPaymentGatewayUrl] = useState('');
  const [gatewaySaved, setGatewaySaved] = useState(false);
  const [repDrafts, setRepDrafts] = useState<Record<string, Partial<RepaymentInstallment>>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  // Inspect modal state
  const [inspectApp, setInspectApp] = useState<LoanApplication | null>(null);
  const [customApprovedAmount, setCustomApprovedAmount] = useState<number>(0);
  const [customRate, setCustomRate] = useState<number>(12);
  const [customNote, setCustomNote] = useState<string>('');

  // Per-user credit limit & payment gateway editor state
  const [limitDrafts, setLimitDrafts] = useState<Record<string, number>>({});
  const [userGatewayDrafts, setUserGatewayDrafts] = useState<Record<string, string>>({});

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        const loadedUsers: Omit<User, 'passwordHash'>[] = data.users || [];
        setUsers(loadedUsers);
        const drafts: Record<string, number> = {};
        const gwDrafts: Record<string, string> = {};
        loadedUsers.forEach((u) => {
          drafts[u.id] = u.creditLimit || 0;
          gwDrafts[u.id] = u.paymentGatewayUrl || '';
        });
        setLimitDrafts(drafts);
        setUserGatewayDrafts(gwDrafts);
        if (loadedUsers.length > 0 && !newRepUserId) {
          const demo = loadedUsers.find((u) => u.role === 'user') || loadedUsers[0];
          setNewRepUserId(demo.id);
        }
        setApplications(data.applications || []);
        const loadedReps: RepaymentInstallment[] = data.repayments || [];
        setRepayments(loadedReps);
        const rDrafts: Record<string, Partial<RepaymentInstallment>> = {};
        loadedReps.forEach((r) => {
          rDrafts[r.id] = {
            productName: r.productName || 'Super Bank',
            amount: r.amount,
            dueDate: r.dueDate,
            loanStatus: r.loanStatus || 'Loan Succeed',
            iconType: r.iconType || 'red-bag',
            hasNotificationDot: r.hasNotificationDot,
            paymentLink: r.paymentLink || '',
          };
        });
        setRepDrafts(rDrafts);
        setComplaints(data.complaints || []);
        setPaymentGatewayUrl(data.settings?.paymentGatewayUrl || '');
        setLoginLogs(data.loginLogs || []);
        setAuditLogs(data.auditLogs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const openInspect = (app: LoanApplication) => {
    setInspectApp(app);
    setCustomApprovedAmount(app.approvedAmount || app.requestedAmount);
    setCustomRate(app.interestRate || 12);
    setCustomNote(app.adminNote || '');
  };

  const handleApplicationDecision = async (
    id: string,
    status: 'approved' | 'rejected',
    amountToApprove: number,
    rate?: number,
    note?: string
  ) => {
    setActionId(id);
    try {
      await fetch(`/api/admin/applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          approvedAmount: status === 'approved' ? amountToApprove : undefined,
          interestRate: rate ?? 12,
          adminNote:
            note?.trim() ||
            (status === 'approved'
              ? `Approved ₹${amountToApprove.toLocaleString('en-IN')} by Admin Console`
              : 'Did not meet verification criteria'),
        }),
      });
      setInspectApp(null);
      await loadOverview();
    } finally {
      setActionId(null);
    }
  };

  const handleToggleKyc = async (u: Omit<User, 'passwordHash'>) => {
    const nextKyc = u.kycStatus === 'verified' ? 'pending' : 'verified';
    await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kycStatus: nextKyc }),
    });
    await loadOverview();
  };

  const handleSaveUserLimit = async (u: Omit<User, 'passwordHash'>) => {
    const newLimit = Number(limitDrafts[u.id] ?? u.creditLimit);
    setActionId(u.id);
    try {
      await fetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creditLimit: newLimit,
          creditUnlocked: newLimit > 0,
        }),
      });
      await loadOverview();
    } finally {
      setActionId(null);
    }
  };

  const handleSaveUserGateway = async (u: Omit<User, 'passwordHash'>) => {
    const gw = userGatewayDrafts[u.id] ?? '';
    setActionId(u.id);
    try {
      await fetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentGatewayUrl: gw }),
      });
      await loadOverview();
    } finally {
      setActionId(null);
    }
  };

  const handleToggleLock = async (u: Omit<User, 'passwordHash'>) => {
    await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creditUnlocked: !u.creditUnlocked }),
    });
    await loadOverview();
  };

  const handleSavePaymentGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    setGatewaySaved(false);
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentGatewayUrl }),
    });
    if (res.ok) {
      setGatewaySaved(true);
      await loadOverview();
    }
  };

  const handleAddRepaymentCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepUserId) return;
    await fetch('/api/admin/repayments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: newRepUserId,
        productName: newRepName,
        amount: newRepAmount,
        dueDate: newRepDate,
        iconType: newRepIcon,
        loanStatus: newRepStatus,
        paymentLink: newRepPaymentLink,
        hasNotificationDot: true,
      }),
    });
    setNewRepPaymentLink('');
    await loadOverview();
  };

  const handleSaveRepaymentCard = async (id: string) => {
    const draft = repDrafts[id];
    if (!draft) return;
    setActionId(id);
    try {
      await fetch(`/api/admin/repayments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      await loadOverview();
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteRepaymentCard = async (id: string) => {
    await fetch(`/api/admin/repayments/${id}`, { method: 'DELETE' });
    await loadOverview();
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading Admin Console...</div>;
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-500" />
        <h1 className="text-xl font-extrabold">Admin Access Required</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Sign in with an administrator account to access this panel.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-block rounded-full bg-[#FF5492] px-6 py-2.5 text-sm font-bold text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]"
        >
          Go to Sign in
        </Link>
      </div>
    );
  }

  const filteredApps =
    filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  const totalApps = stats?.totalApplications || 0;
  const approvedPct = totalApps ? Math.round(((stats?.approvedApplications || 0) / totalApps) * 100) : 0;
  const pendingPct = totalApps ? Math.round(((stats?.pendingApplications || 0) / totalApps) * 100) : 0;
  const rejectedPct = totalApps ? Math.max(0, 100 - approvedPct - pendingPct) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">OrviaLimit Admin Console</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Monitor users, logged IP addresses &amp; credentials, application analytics, and set custom credit limits.
        </p>
      </div>

      {/* KPI Cards */}
      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Total Users</span>
                <Users className="h-4 w-4 text-[#7C3AED] dark:text-[#5EEAD4]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold">{stats.totalUsers}</div>
              <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                {stats.verifiedUsers} KYC verified
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Pending Review</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold">{stats.pendingApplications}</div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                of {stats.totalApplications} applications
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Approved</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {stats.approvedApplications}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {approvedPct}% approval rate
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Rejected</span>
                <XCircle className="h-4 w-4 text-rose-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {stats.rejectedApplications}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {rejectedPct}% rejection rate
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Credit Pool</span>
                <IndianRupee className="h-4 w-4 text-[#FF5492] dark:text-[#5EEAD4]" />
              </div>
              <div className="mt-2 text-xl font-extrabold">
                ₹{stats.totalCreditPool.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Disbursed: ₹{stats.totalDisbursed.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Visual Application Breakdown Bar */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span>Application Status Distribution ({stats.totalApplications} Total)</span>
              <div className="flex gap-4">
                <span className="text-emerald-600 dark:text-emerald-400">Approved: {stats.approvedApplications}</span>
                <span className="text-amber-600 dark:text-amber-400">Pending: {stats.pendingApplications}</span>
                <span className="text-rose-600 dark:text-rose-400">Rejected: {stats.rejectedApplications}</span>
              </div>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-page)]">
              {approvedPct > 0 && (
                <div style={{ width: `${approvedPct}%` }} className="bg-emerald-500 transition-all" />
              )}
              {pendingPct > 0 && (
                <div style={{ width: `${pendingPct}%` }} className="bg-amber-400 transition-all" />
              )}
              {rejectedPct > 0 && (
                <div style={{ width: `${rejectedPct}%` }} className="bg-rose-500 transition-all" />
              )}
            </div>
          </div>
        </>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'applications', label: 'Applications', icon: FileText },
          { id: 'users', label: 'Users & Credit Limits', icon: Sliders },
          { id: 'repayments', label: 'Repayment Cards', icon: CreditCard },
          { id: 'logins', label: 'IP & Login Logs', icon: Globe },
          { id: 'logs', label: 'Audit Logs', icon: Activity },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                active
                  ? 'bg-[#7C3AED] text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Applications Tab */}
      {tab === 'applications' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Credit Applications</h2>
            <div className="flex gap-1.5">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    filter === f
                      ? 'bg-[#F3E8FF] text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold">{app.userName}</span>
                    <span className="text-xs text-[var(--text-secondary)]">{app.userEmail}</span>
                    {app.ipAddress && (
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold dark:bg-white/10">
                        IP: {app.ipAddress}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-bold text-[#7C3AED] dark:text-[#5EEAD4]">
                    Requested: ₹{app.requestedAmount.toLocaleString('en-IN')}
                    {app.approvedAmount ? ` • Approved: ₹${app.approvedAmount.toLocaleString('en-IN')}` : ''} ·{' '}
                    {app.tenureMonths} mo
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    PAN: {app.panNumber || 'N/A'} · Aadhaar: {app.aadhaarNumber || 'N/A'} · IFSC:{' '}
                    {app.ifscCode || 'N/A'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openInspect(app)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-bold hover:border-[#7C3AED]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect &amp; Set Limit
                  </button>

                  {app.status === 'pending' ? (
                    <>
                      <button
                        onClick={() =>
                          handleApplicationDecision(app.id, 'approved', app.requestedAmount)
                        }
                        disabled={actionId === app.id}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() =>
                          handleApplicationDecision(app.id, 'rejected', app.requestedAmount)
                        }
                        disabled={actionId === app.id}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-4 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                        app.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {app.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users & Custom Credit Limits Tab */}
      {tab === 'users' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-extrabold">Registered Users, Credentials &amp; Credit Limits</h2>
          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3E8FF] text-xs font-bold text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                      {u.profilePhoto ? (
                        <img src={u.profilePhoto} alt={u.name} className="h-full w-full object-cover" />
                      ) : (
                        u.name?.[0] || 'U'
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold">{u.name}</span>
                        <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-white/10">
                          {u.role}
                        </span>
                        {u.lastIp && (
                          <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-300">
                            IP: {u.lastIp}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {u.email} · {u.phone}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold">
                        PAN: {u.panNumber || '—'} · Aadhaar: {u.aadhaarNumber || '—'} · DOB: {u.dateOfBirth || '—'}
                      </div>
                      {u.lastLoginAt && (
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          Last login: {new Date(u.lastLoginAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Admin Credit Limit & KYC Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1">
                      <span className="text-xs font-bold text-[var(--text-secondary)]">₹</span>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={limitDrafts[u.id] ?? u.creditLimit}
                        onChange={(e) =>
                          setLimitDrafts((prev) => ({ ...prev, [u.id]: Number(e.target.value) }))
                        }
                        className="w-24 bg-transparent text-xs font-extrabold outline-none"
                      />
                      <button
                        onClick={() => handleSaveUserLimit(u)}
                        disabled={actionId === u.id}
                        className="rounded-lg bg-[#7C3AED] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
                      >
                        Set Limit
                      </button>
                    </div>

                    <button
                      onClick={() => handleToggleLock(u)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${
                        u.creditUnlocked
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {u.creditUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      {u.creditUnlocked ? 'Unlocked' : 'Locked'}
                    </button>

                    <button
                      onClick={() => handleToggleKyc(u)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize transition ${
                        u.kycStatus === 'verified'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      KYC: {u.kycStatus}
                    </button>
                  </div>
                </div>

                {/* Per-User Payment Gateway Link */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                    User Payment Gateway Link:
                  </span>
                  <input
                    type="text"
                    value={userGatewayDrafts[u.id] ?? ''}
                    onChange={(e) =>
                      setUserGatewayDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                    placeholder="https://rzp.io/l/... (leave blank to use global link)"
                    className="min-w-[240px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium outline-none focus:border-[#7C3AED]"
                  />
                  <button
                    onClick={() => handleSaveUserGateway(u)}
                    disabled={actionId === u.id}
                    className="rounded-xl bg-[#FF5492] px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
                  >
                    Save User Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Repayment Cards & Complaints Tab */}
      {tab === 'repayments' && (
        <div className="space-y-6">
          {/* Global Payment Gateway Link */}
          <form
            onSubmit={handleSavePaymentGateway}
            className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm"
          >
            <h2 className="mb-1 text-lg font-extrabold">Payment Gateway Link (Repay Button)</h2>
            <p className="mb-4 text-xs text-[var(--text-secondary)]">
              When a user clicks <strong>Repay</strong>, they will be redirected to this payment gateway link (unless a card has its own custom link).
            </p>
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={paymentGatewayUrl}
                onChange={(e) => setPaymentGatewayUrl(e.target.value)}
                placeholder="https://rzp.io/l/your-payment-link or https://your-gateway.com/pay"
                className="min-w-[260px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-[#7C3AED]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#7C3AED] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
              >
                Save Gateway Link
              </button>
            </div>
            {gatewaySaved && (
              <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Payment gateway link saved!
              </p>
            )}
          </form>

          {/* Add New Repayment Card */}
          <form
            onSubmit={handleAddRepaymentCard}
            className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm"
          >
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
              <Plus className="h-5 w-5 text-[#7C3AED] dark:text-[#5EEAD4]" />
              Add Repayment Card (Super Bank, U Cash, Magic loan, etc.)
            </h2>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <select
                value={newRepUserId}
                onChange={(e) => setNewRepUserId(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newRepName}
                onChange={(e) => setNewRepName(e.target.value)}
                placeholder="Product Name"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold outline-none"
                required
              />
              <input
                type="number"
                value={newRepAmount}
                onChange={(e) => setNewRepAmount(Number(e.target.value))}
                placeholder="Amount ₹"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold outline-none"
                required
              />
              <input
                type="date"
                value={newRepDate}
                onChange={(e) => setNewRepDate(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold outline-none"
                required
              />
              <select
                value={newRepIcon}
                onChange={(e) => setNewRepIcon(e.target.value as typeof newRepIcon)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold outline-none"
              >
                <option value="red-bag">Red Bag (Super Bank)</option>
                <option value="green-wallet">Green Wallet (U Cash)</option>
                <option value="lime-bag">Lime Bag (Magic loan)</option>
                <option value="blue-bank">Blue Bank</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:opacity-90 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
              >
                Add Card
              </button>
            </div>
          </form>

          {/* Edit Existing Repayment Cards */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-extrabold">Manage Repayment Cards</h2>
            <div className="space-y-3">
              {repayments.map((r) => {
                const draft = repDrafts[r.id] || r;
                const owner = users.find((u) => u.id === r.userId);
                return (
                  <div
                    key={r.id}
                    className="grid items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 sm:grid-cols-2 lg:grid-cols-6"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {owner ? owner.email : r.userId}
                      </div>
                      <input
                        type="text"
                        value={draft.productName || ''}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...prev[r.id], productName: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        Withdraw Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={draft.amount ?? r.amount}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...prev[r.id], amount: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        Expiry Times
                      </label>
                      <input
                        type="date"
                        value={draft.dueDate || r.dueDate}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...prev[r.id], dueDate: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        Status
                      </label>
                      <select
                        value={draft.loanStatus || 'Loan Succeed'}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: {
                              ...prev[r.id],
                              loanStatus: e.target.value as RepaymentInstallment['loanStatus'],
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold outline-none"
                      >
                        <option value="Loan Succeed">Loan Succeed</option>
                        <option value="Repaid">Repaid</option>
                        <option value="Overdue">Overdue</option>
                        <option value="Under Review">Under Review</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        Icon
                      </label>
                      <select
                        value={draft.iconType || 'red-bag'}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: {
                              ...prev[r.id],
                              iconType: e.target.value as RepaymentInstallment['iconType'],
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold outline-none"
                      >
                        <option value="red-bag">Red Bag</option>
                        <option value="green-wallet">Green Wallet</option>
                        <option value="lime-bag">Lime Bag</option>
                        <option value="blue-bank">Blue Bank</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        Custom Gateway Link
                      </label>
                      <input
                        type="text"
                        value={draft.paymentLink || ''}
                        onChange={(e) =>
                          setRepDrafts((prev) => ({
                            ...prev,
                            [r.id]: { ...prev[r.id], paymentLink: e.target.value },
                          }))
                        }
                        placeholder="Uses global link if empty"
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs outline-none"
                      />
                    </div>

                    <div className="flex items-end gap-2">
                      <button
                        onClick={() => handleSaveRepaymentCard(r.id)}
                        disabled={actionId === r.id}
                        className="flex-1 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-white hover:opacity-90"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => handleDeleteRepaymentCard(r.id)}
                        className="rounded-xl bg-rose-500/15 p-2 text-rose-500 hover:bg-rose-500/25"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Complaints */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
              <MessageSquare className="h-5 w-5 text-[#7C3AED] dark:text-[#5EEAD4]" />
              User Complaints ({complaints.length})
            </h2>
            {complaints.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No complaints submitted yet.</p>
            ) : (
              <div className="space-y-2.5">
                {complaints.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        {c.productName} — {c.userEmail}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-primary)]">{c.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IP & Login Logs Tab */}
      {tab === 'logins' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-extrabold">Logged User Sign-Ins &amp; IP Addresses</h2>
          {loginLogs.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No login events recorded yet. Sign in or register to see live IP &amp; device logs here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {loginLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.event === 'LOGIN_FAILED'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {log.event}
                      </span>
                      <span className="font-extrabold">{log.email}</span>
                      {log.role && (
                        <span className="uppercase text-[var(--text-secondary)]">({log.role})</span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      Device: {log.userAgent}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#7C3AED] dark:text-[#5EEAD4]">
                      IP: {log.ipAddress}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === 'logs' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-extrabold">Admin Audit Logs</h2>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-[#7C3AED] dark:text-[#5EEAD4]">
                    {log.action}
                  </span>{' '}
                  — <span>{log.target}</span>
                </div>
                <span className="text-[var(--text-secondary)]">
                  {log.actorEmail} · {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inspect KYC, Photos & Custom Credit Limit Modal */}
      {inspectApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold">{inspectApp.userName} — Full KYC &amp; Limit</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {inspectApp.userEmail} {inspectApp.ipAddress ? `• IP: ${inspectApp.ipAddress}` : ''}
                </p>
              </div>
              <button
                onClick={() => setInspectApp(null)}
                className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 rounded-2xl bg-[var(--bg-page)] p-4 text-xs sm:grid-cols-2">
              <div><strong>Requested:</strong> ₹{inspectApp.requestedAmount.toLocaleString('en-IN')}</div>
              <div><strong>Products:</strong> {inspectApp.selectedProducts?.join(', ') || 'Standard'}</div>
              <div><strong>Bank Holder:</strong> {inspectApp.accountHolderName || 'N/A'}</div>
              <div><strong>Account No:</strong> {inspectApp.accountNumber || 'N/A'}</div>
              <div><strong>IFSC Code:</strong> {inspectApp.ifscCode || 'N/A'}</div>
              <div><strong>Aadhaar No:</strong> {inspectApp.aadhaarNumber || 'N/A'}</div>
              <div><strong>PAN No:</strong> {inspectApp.panNumber || 'N/A'}</div>
              <div><strong>DOB:</strong> {inspectApp.dateOfBirth || 'N/A'}</div>
              <div><strong>Student:</strong> {inspectApp.isStudent ? 'Yes' : 'No'}</div>
              <div><strong>Relation:</strong> {inspectApp.relationType || 'N/A'} ({inspectApp.relativeName || '—'})</div>
              <div className="sm:col-span-2"><strong>Address:</strong> {inspectApp.address || 'N/A'}</div>
              {inspectApp.userAgent && (
                <div className="sm:col-span-2"><strong>Device:</strong> {inspectApp.userAgent}</div>
              )}
            </div>

            {/* Photos Grid */}
            <h4 className="mb-2 mt-5 text-sm font-extrabold">Submitted Verification Photos</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Live Face Selfie', src: inspectApp.selfiePhoto },
                { label: 'Original Profile Photo', src: inspectApp.profilePhoto },
                { label: 'Aadhaar Card Photo', src: inspectApp.aadhaarPhoto },
                { label: 'PAN Card Photo', src: inspectApp.panPhoto },
              ].map((img) => (
                <div
                  key={img.label}
                  className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-2"
                >
                  <div className="mb-1.5 text-xs font-bold">{img.label}</div>
                  {img.src ? (
                    <img
                      src={img.src}
                      alt={img.label}
                      className="h-40 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                      Not uploaded
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Admin Custom Credit Limit Decision Box */}
            {inspectApp.status === 'pending' && (
              <div className="mt-5 space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED] dark:text-[#5EEAD4]">
                  Set Approved Credit Limit &amp; Terms
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Approved Credit Limit (₹)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={customApprovedAmount}
                      onChange={(e) => setCustomApprovedAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Interest Rate (% p.a.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={36}
                      step={0.5}
                      value={customRate}
                      onChange={(e) => setCustomRate(Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Admin Note
                    </label>
                    <input
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="Optional note for applicant"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    onClick={() =>
                      handleApplicationDecision(
                        inspectApp.id,
                        'approved',
                        customApprovedAmount,
                        customRate,
                        customNote
                      )
                    }
                    disabled={actionId === inspectApp.id}
                    className="flex-1 rounded-full bg-emerald-500 py-2.5 text-sm font-bold text-white hover:opacity-90"
                  >
                    Approve ₹{customApprovedAmount.toLocaleString('en-IN')}
                  </button>
                  <button
                    onClick={() =>
                      handleApplicationDecision(
                        inspectApp.id,
                        'rejected',
                        customApprovedAmount,
                        customRate,
                        customNote
                      )
                    }
                    disabled={actionId === inspectApp.id}
                    className="flex-1 rounded-full bg-rose-500 py-2.5 text-sm font-bold text-white hover:opacity-90"
                  >
                    Reject Application
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
