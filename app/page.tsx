'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Lock,
  Unlock,
  ShieldCheck,
  Award,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import type { LoanApplication, User } from '@/lib/types';
import { UnlockWizard } from '@/components/UnlockWizard';

export default function HomePage() {
  const [user, setUser] = useState<Omit<User, 'passwordHash'> | null>(null);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [showWizard, setShowWizard] = useState(false);

  const loadData = async () => {
    const meRes = await fetch('/api/auth/me');
    if (meRes.ok) {
      const meData = await meRes.json();
      setUser(meData.user);
      const appRes = await fetch('/api/applications');
      if (appRes.ok) {
        const appData = await appRes.json();
        setApplications(appData.applications || []);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (showWizard && user) {
    return (
      <div className="animate-scale-in">
        <UnlockWizard
          user={user}
          onClose={() => {
            setShowWizard(false);
            loadData();
          }}
          onSubmitted={() => {
            loadData();
          }}
        />
      </div>
    );
  }

  const availableLimit = user ? Math.max(0, user.creditLimit - user.usedCredit) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Hero Credit Limit Card with Mascot & Animations */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#9333EA] via-[#A855F7] to-[#F3E8FF] p-5 shadow-xl sm:p-7 dark:from-[#0F172A] dark:via-[#1E293B] dark:to-[#0F766E]">
        <div className="mb-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 text-sm font-bold">
            {user?.creditUnlocked ? (
              <Unlock className="h-4 w-4 text-emerald-300" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>OrviaLimit</span>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
            {user?.creditUnlocked ? 'Unlocked' : 'Locked'}
          </span>
        </div>

        {/* Cream/White Inner Credit Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#FFFDF9] to-[#FFF7ED] p-6 shadow-lg dark:from-[#111A2E] dark:to-[#0B1120]">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Credit limit</p>

              {user?.creditUnlocked ? (
                <div className="mt-2">
                  <div className="text-4xl font-extrabold tracking-tight text-[#3B0764] sm:text-5xl dark:text-[#5EEAD4]">
                    ₹{availableLimit.toLocaleString('en-IN')}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Available of ₹{user.creditLimit.toLocaleString('en-IN')} total limit
                  </p>
                </div>
              ) : (
                <div className="mt-2">
                  <div className="text-4xl font-extrabold tracking-widest text-[#3B0764] sm:text-5xl dark:text-[#5EEAD4]">
                    ₹ * * * * *
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#581C87] dark:text-slate-300">
                    Unlock Your Credit Potential
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                {user ? (
                  <button
                    onClick={() => setShowWizard(true)}
                    className="animate-shimmer min-w-[200px] rounded-full bg-gradient-to-r from-[#FF4D94] via-[#A855F7] to-[#FF4D94] px-8 py-3 text-base font-extrabold text-white shadow-lg transition-transform duration-200 hover:scale-[1.03] active:scale-95 dark:from-[#5EEAD4] dark:via-[#38BDF8] dark:to-[#5EEAD4] dark:text-[#0B1120]"
                  >
                    {user.creditUnlocked ? 'Borrow more' : 'Unlock now'}
                  </button>
                ) : (
                  <Link
                    href="/auth"
                    className="animate-shimmer min-w-[200px] rounded-full bg-gradient-to-r from-[#FF4D94] via-[#A855F7] to-[#FF4D94] px-8 py-3 text-center text-base font-extrabold text-white shadow-lg transition-transform duration-200 hover:scale-[1.03] active:scale-95 dark:from-[#5EEAD4] dark:via-[#38BDF8] dark:to-[#5EEAD4] dark:text-[#0B1120]"
                  >
                    Unlock now
                  </Link>
                )}
              </div>
            </div>

            {/* Floating Mascot */}
            <div className="shrink-0">
              <img
                src="/assets/mascot-jump.png"
                alt="Orvia Mascot"
                className="animate-float h-36 w-36 object-contain drop-shadow-xl sm:h-44 sm:w-44"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-4 py-1.5 text-xs font-bold text-[#6B21A8] shadow-sm transition hover:scale-105 hover:bg-white dark:bg-[#1E293B] dark:text-[#5EEAD4]"
          >
            <span>Open EMI Planner</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 85% Success Rate Banner Card */}
      <section className="animate-fade-up grid items-center gap-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm sm:grid-cols-2" style={{ animationDelay: '80ms' }}>
        <div className="flex justify-center">
          <img
            src="/assets/mascot-85.png"
            alt="85% Credit Limit Success Rate"
            className="animate-float-slow h-44 w-auto object-contain drop-shadow-md"
          />
        </div>
        <div className="space-y-2 text-center sm:text-left">
          <span className="inline-block rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-extrabold text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
            High Approval Rate
          </span>
          <h2 className="text-xl font-extrabold">Fast & Transparent Assessment</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Complete your 3-step bank, KYC, and live face verification to unlock limits up to ₹1,00,000 with instant review.
          </p>
        </div>
      </section>

      {/* What is Credit Limit? Card with 3D Icons */}
      <section className="animate-fade-up rounded-3xl border-2 border-[#E9D5FF] bg-[var(--bg-card)] p-6 shadow-sm dark:border-[#1E293B]" style={{ animationDelay: '160ms' }}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">What is Credit Limit?</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
            <Award className="h-3.5 w-3.5" />
            Benefits
          </span>
        </div>

        <div className="space-y-5">
          <div className="group flex items-start gap-4 rounded-2xl p-2 transition hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
            <img
              src="/assets/icon-clock.png"
              alt="Credit Assessment"
              className="h-12 w-12 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <div>
              <h3 className="text-sm font-bold">Credit Assessment</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Check eligibility in seconds with transparent approval tracking.
              </p>
            </div>
          </div>

          <div className="group flex items-start gap-4 rounded-2xl p-2 transition hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
            <img
              src="/assets/icon-wallet.png"
              alt="Withdraw Anytime"
              className="h-12 w-12 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <div>
              <h3 className="text-sm font-bold">Withdraw Anytime</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Transfer approved funds to your bank account instantly.
              </p>
            </div>
          </div>

          <div className="group flex items-start gap-4 rounded-2xl p-2 transition hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
            <img
              src="/assets/icon-gift.png"
              alt="No Fee if Unused"
              className="h-12 w-12 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <div>
              <h3 className="text-sm font-bold">No Fee if Unused</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Zero hidden charges, pay only for what you use.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <span>The platform promises to protect your data security and will not spread your personal information.</span>
        </div>
      </section>

      {/* Recent Applications */}
      {user && applications.length > 0 && (
        <section className="animate-fade-up rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-sm" style={{ animationDelay: '220ms' }}>
          <h2 className="mb-4 text-lg font-extrabold">Your Applications</h2>
          <div className="space-y-3">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 transition hover:border-[#7C3AED]/40"
              >
                <div>
                  <div className="text-sm font-bold">
                    ₹{app.requestedAmount.toLocaleString('en-IN')} · {app.tenureMonths} mo
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {app.purpose} • {new Date(app.createdAt).toLocaleDateString()}
                  </div>
                  {app.adminNote && (
                    <div className="mt-1 text-xs font-medium text-[#7C3AED] dark:text-[#5EEAD4]">
                      Note: {app.adminNote}
                    </div>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    app.status === 'approved'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : app.status === 'rejected'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {app.status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {app.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                  {app.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                  {app.status === 'pending' ? 'Under review' : app.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
