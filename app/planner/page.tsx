'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, RotateCcw, Trash2 } from 'lucide-react';
import type { SavedPlan } from '@/lib/types';

export default function PlannerPage() {
  const [amount, setAmount] = useState(250000);
  const [rate, setRate] = useState(12);
  const [tenure, setTenure] = useState(24);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { emi, totalPayable, totalInterest } = useMemo(() => {
    if (rate === 0) {
      const mEmi = Math.round(amount / tenure);
      return { emi: mEmi, totalPayable: amount, totalInterest: 0 };
    }
    const r = rate / 12 / 100;
    const factor = Math.pow(1 + r, tenure);
    const mEmi = Math.round((amount * r * factor) / (factor - 1));
    const total = mEmi * tenure;
    return {
      emi: mEmi,
      totalPayable: total,
      totalInterest: Math.max(0, total - amount),
    };
  }, [amount, rate, tenure]);

  const loadPlans = async () => {
    const res = await fetch('/api/plans');
    if (res.ok) {
      const data = await res.json();
      setSavedPlans(data.plans || []);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `₹${amount.toLocaleString('en-IN')} · ${tenure} mo`,
          loanAmount: amount,
          interestRate: rate,
          tenureMonths: tenure,
          monthlyEmi: emi,
          totalPayable,
          totalInterest,
        }),
      });
      if (res.status === 401) {
        setMessage('Sign in to save your EMI plans.');
        return;
      }
      if (res.ok) {
        setMessage('Plan saved to your account!');
        await loadPlans();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/plans?id=${id}`, { method: 'DELETE' });
    await loadPlans();
  };

  const reset = () => {
    setAmount(250000);
    setRate(12);
    setTenure(24);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* EMI Hero Card (matching planner-768.png) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4F46E5] via-[#7C3AED] to-[#EC4899] p-6 text-white shadow-xl sm:p-8 dark:from-[#0B1120] dark:via-[#172554] dark:to-[#0F766E]">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
          Estimated monthly EMI
        </p>
        <div className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
          ₹{emi.toLocaleString('en-IN')}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
          <div>
            <p className="text-xs text-white/75">Total payable</p>
            <p className="mt-0.5 text-lg font-bold">₹{totalPayable.toLocaleString('en-IN')}</p>
          </div>
          <div>
            <p className="text-xs text-white/75">Total interest</p>
            <p className="mt-0.5 text-lg font-bold">₹{totalInterest.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </section>

      {/* Shape your plan */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Shape your plan</h2>
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="space-y-6">
          {/* Loan amount */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold">Loan amount</span>
              <span className="rounded-xl bg-[#F3E8FF] px-3 py-1 text-sm font-bold text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={2000000}
              step={10000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="orivia-slider w-full bg-[#E9D5FF] dark:bg-[#1E293B]"
            />
            <div className="mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
              <span>₹10,000</span>
              <span>₹20,00,000</span>
            </div>
          </div>

          {/* Interest rate */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold">Interest rate, annual</span>
              <span className="rounded-xl bg-[#F3E8FF] px-3 py-1 text-sm font-bold text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                {rate}% p.a.
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="orivia-slider w-full bg-[#E9D5FF] dark:bg-[#1E293B]"
            />
            <div className="mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
              <span>0%</span>
              <span>30%</span>
            </div>
          </div>

          {/* Repayment term */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold">Repayment term</span>
              <span className="rounded-xl bg-[#F3E8FF] px-3 py-1 text-sm font-bold text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                {tenure} months
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[12, 24, 36, 48, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTenure(m)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                    tenure === m
                      ? 'border-[#7C3AED] bg-[#F3E8FF] text-[#7C3AED] dark:border-[#5EEAD4] dark:bg-[#1E293B] dark:text-[#5EEAD4]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m} mo
                </button>
              ))}
            </div>
          </div>
        </div>

        {message && (
          <div className="mt-4 rounded-xl bg-[#F3E8FF] px-4 py-2.5 text-sm font-medium text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
            {message}
          </div>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF5492] py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
        >
          <Bookmark className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save this plan'}</span>
        </button>
      </section>

      {/* Saved Plans */}
      {savedPlans.length > 0 && (
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-extrabold">Saved Plans</h2>
          <div className="space-y-3">
            {savedPlans.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
              >
                <div>
                  <div className="text-sm font-bold">{p.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    EMI: ₹{p.monthlyEmi.toLocaleString('en-IN')}/mo • Rate: {p.interestRate}% • Total: ₹
                    {p.totalPayable.toLocaleString('en-IN')}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="rounded-xl p-2 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-rose-500"
                  aria-label="Delete plan"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
