'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, User as UserIcon } from 'lucide-react';
import type { User } from '@/lib/types';

export default function ProfilePage() {
  const [user, setUser] = useState<Omit<User, 'passwordHash'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          setName(d.user.name || '');
          setPhone(d.user.phone || '');
          setPanNumber(d.user.panNumber || '');
          setMonthlyIncome(d.user.monthlyIncome || 0);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        panNumber,
        monthlyIncome,
        submitKyc: true,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setSaved(true);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
        <UserIcon className="mx-auto mb-3 h-10 w-10 text-[#7C3AED] dark:text-[#5EEAD4]" />
        <h1 className="text-xl font-extrabold">Your Profile</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Sign in to manage your KYC details and credit profile.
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold">{user.name}</h1>
            <p className="text-sm text-[var(--text-secondary)]">{user.email}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize ${
              user.kycStatus === 'verified'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : user.kycStatus === 'pending'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            KYC: {user.kycStatus}
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                PAN Number
              </label>
              <input
                type="text"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold uppercase outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Monthly Income (₹)
              </label>
              <input
                type="number"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
              />
            </div>
          </div>

          {saved && (
            <div className="rounded-xl bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-300">
              Profile updated successfully!
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-[#FF5492] py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 dark:bg-[#5EEAD4] dark:text-[#0B1120]"
          >
            Save Profile & KYC
          </button>
        </form>
      </div>
    </div>
  );
}
