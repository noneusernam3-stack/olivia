'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from './ThemeProvider';
import {
  Sun,
  Moon,
  Wallet,
  Calculator,
  Receipt,
  User,
  ShieldCheck,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  profilePhoto?: string;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<NavUser | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setUser(d.user || null))
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/auth');
    router.refresh();
  };

  const navLinks = [
    { href: '/', label: 'Credit', icon: Wallet },
    { href: '/planner', label: 'Planner', icon: Calculator },
    { href: '/repayments', label: 'Repayment', icon: Receipt },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  if (user?.role === 'admin') {
    navLinks.push({ href: '/admin', label: 'Admin', icon: ShieldCheck });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5">
        <Link href="/" className="group flex items-center gap-2.5">
          <img
            src="/assets/logo.jpg"
            alt="OrviaLimit Logo"
            className="h-10 w-10 rounded-xl object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
          />
          <span className="bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#EC4899] bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-[#5EEAD4] dark:to-[#38BDF8]">
            OrviaLimit
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-[#F3E8FF] text-[#7C3AED] shadow-xs dark:bg-[#1E293B] dark:text-[#5EEAD4]'
                    : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-[#5EEAD4]" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              {user.profilePhoto && (
                <img
                  src={user.profilePhoto}
                  alt={user.name}
                  className="hidden h-8 w-8 rounded-full border border-[var(--border-subtle)] object-cover sm:block"
                />
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-black/5 dark:hover:bg-white/5"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF5492] to-[#7C3AED] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:scale-105 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile bottom-style nav */}
      <div className="flex items-center justify-around border-t border-[var(--border-subtle)] px-2 py-2 md:hidden">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'text-[#7C3AED] dark:text-[#5EEAD4]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
