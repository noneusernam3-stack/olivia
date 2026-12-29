'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Megaphone, Receipt, X, CheckCircle2 } from 'lucide-react';
import type { RepaymentInstallment } from '@/lib/types';

function ProductIcon({ type }: { type?: RepaymentInstallment['iconType'] }) {
  if (type === 'green-wallet') {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14532D] text-sm shadow-xs">
        💵
      </div>
    );
  }
  if (type === 'lime-bag') {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-sm shadow-xs">
        💰
      </div>
    );
  }
  if (type === 'blue-bank') {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DBEAFE] text-sm shadow-xs">
        🏦
      </div>
    );
  }
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DC2626] text-sm shadow-xs">
      💰
    </div>
  );
}

export default function RepaymentsPage() {
  const [repayments, setRepayments] = useState<RepaymentInstallment[]>([]);
  const [paymentGatewayUrl, setPaymentGatewayUrl] = useState('');
  const [authed, setAuthed] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [complaintItem, setComplaintItem] = useState<RepaymentInstallment | null>(null);
  const [complaintMsg, setComplaintMsg] = useState('');
  const [complaintSent, setComplaintSent] = useState<string | null>(null);

  const loadRepayments = async () => {
    const res = await fetch('/api/repayments');
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setRepayments(data.repayments || []);
      setPaymentGatewayUrl(data.paymentGatewayUrl || '');
    }
  };

  useEffect(() => {
    loadRepayments();
  }, []);

  const handlePay = async (item: RepaymentInstallment) => {
    const gatewayUrl = item.paymentLink?.trim() || paymentGatewayUrl.trim();
    if (gatewayUrl) {
      const finalUrl = /^https?:\/\//i.test(gatewayUrl) || /^upi:\/\//i.test(gatewayUrl)
        ? gatewayUrl
        : `https://${gatewayUrl}`;
      window.open(finalUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setPayingId(item.id);
    try {
      const res = await fetch('/api/repayments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repaymentId: item.id }),
      });
      if (res.ok) {
        await loadRepayments();
      }
    } finally {
      setPayingId(null);
    }
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintItem || !complaintMsg.trim()) return;
    const res = await fetch('/api/repayments/complaint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repaymentId: complaintItem.id,
        productName: complaintItem.productName || 'Loan Product',
        message: complaintMsg,
      }),
    });
    if (res.ok) {
      setComplaintSent(`Complaint submitted for ${complaintItem.productName || 'your loan'}.`);
      setComplaintItem(null);
      setComplaintMsg('');
    }
  };

  if (!authed) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
        <Receipt className="mx-auto mb-3 h-10 w-10 text-[#7C3AED] dark:text-[#5EEAD4]" />
        <h1 className="text-xl font-extrabold">Repayment Schedule</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Sign in to view your withdrawal products and make repayments.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-block rounded-full bg-[#FF5492] px-6 py-2.5 text-sm font-bold text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {/* Top Yellow Reconciliation Banner (ditto screenshot) */}
      <div className="flex items-center gap-2.5 rounded-xl bg-[#FEF08A] px-4 py-2.5 text-sm font-semibold text-[#A16207] shadow-xs">
        <Megaphone className="h-4 w-4 shrink-0 text-[#16A34A]" />
        <span>Reconciliation</span>
      </div>

      {complaintSent && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <span>{complaintSent}</span>
          <button onClick={() => setComplaintSent(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {repayments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-secondary)]">
          No active repayment cards yet.
        </div>
      ) : (
        <div className="space-y-4">
          {repayments.map((item) => {
            const isPaid = item.status === 'paid' || item.loanStatus === 'Repaid';
            const statusLabel = isPaid ? 'Repaid' : item.loanStatus || 'Loan Succeed';

            return (
              <div
                key={item.id}
                className="animate-fade-up rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <ProductIcon type={item.iconType} />
                    <span className="text-base font-extrabold">
                      {item.productName || 'Super Bank'}
                    </span>
                  </div>

                  <div className="relative flex items-center gap-1.5">
                    <span
                      className={`text-sm font-bold ${
                        item.loanStatus === 'Overdue'
                          ? 'text-rose-500'
                          : 'text-[#16A34A] dark:text-emerald-400'
                      }`}
                    >
                      {statusLabel}
                    </span>
                    {item.hasNotificationDot && !isPaid && (
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="space-y-3 px-5 py-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">Withdraw amount</span>
                    <span className="text-base font-extrabold">
                      ₹ {item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">Expiry Times</span>
                    <span className="text-sm font-extrabold">{item.dueDate}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setComplaintItem(item)}
                      className="min-w-[108px] rounded-full bg-[#E5E7EB] px-5 py-2 text-sm font-semibold text-[#374151] transition hover:bg-[#D1D5DB] dark:bg-[#1E293B] dark:text-slate-200"
                    >
                      Complaint
                    </button>

                    {isPaid ? (
                      <span className="inline-flex min-w-[108px] items-center justify-center gap-1 rounded-full bg-emerald-500/15 px-5 py-2 text-sm font-bold text-emerald-600 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Repaid
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePay(item)}
                        disabled={payingId === item.id}
                        className="min-w-[108px] rounded-full bg-[#9EFF00] px-5 py-2 text-sm font-bold text-[#111827] shadow-xs transition hover:brightness-95 disabled:opacity-50"
                      >
                        {payingId === item.id ? 'Paying...' : 'Repay'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Complaint Modal */}
      {complaintItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleComplaintSubmit}
            className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                Complaint — {complaintItem.productName || 'Loan Product'}
              </h3>
              <button
                type="button"
                onClick={() => setComplaintItem(null)}
                className="rounded-full p-1 hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <textarea
              rows={4}
              value={complaintMsg}
              onChange={(e) => setComplaintMsg(e.target.value)}
              placeholder="Describe your issue (e.g. repayment not updated, wrong expiry date)..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:border-[#7C3AED]"
              required
            />
            <button
              type="submit"
              className="mt-4 w-full rounded-full bg-[#7C3AED] py-2.5 text-sm font-bold text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]"
            >
              Submit Complaint
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
