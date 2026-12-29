'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, Phone, ArrowRight, CreditCard, Calendar, GraduationCap, Camera } from 'lucide-react';
import { isValidAadhaar, isValidPan, isValidPhone } from '@/lib/validation';

function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 480;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [isStudent, setIsStudent] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImage(file);
    setProfilePhoto(dataUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!profilePhoto) {
        setError('Please upload your real Original User Photo.');
        return;
      }
      if (!isValidPhone(phone)) {
        setError('Enter a valid 10-digit Indian mobile number.');
        return;
      }
      if (!isValidAadhaar(aadhaarNumber)) {
        setError('Enter a valid 12-digit Aadhaar Card number.');
        return;
      }
      if (!isValidPan(panNumber)) {
        setError('Enter a valid PAN Card number (e.g. ABCDE1234F).');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : {
              name,
              email,
              phone,
              password,
              aadhaarNumber,
              panNumber,
              dateOfBirth,
              isStudent,
              profilePhoto,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        return;
      }

      if (data.user?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setEmail('demo@orivia.in');
    setPassword('Demo@123');
  };

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-lg sm:p-8">
        <div className="mb-6 text-center">
          <img
            src="/assets/logo.jpg"
            alt="OrviaLimit"
            className="animate-float mx-auto mb-3 h-16 w-16 rounded-2xl object-cover shadow-md"
          />
          <h1 className="text-2xl font-extrabold">
            {mode === 'login' ? 'Welcome back' : 'Create OrviaLimit account'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {mode === 'login'
              ? 'Sign in to unlock your credit limit & manage applications'
              : 'Complete identity details to unlock your instant credit limit'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-page)] p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-xl py-2 text-sm font-bold transition ${
              mode === 'login'
                ? 'bg-[var(--bg-card)] text-[#7C3AED] shadow-sm dark:text-[#5EEAD4]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-xl py-2 text-sm font-bold transition ${
              mode === 'register'
                ? 'bg-[var(--bg-card)] text-[#7C3AED] shadow-sm dark:text-[#5EEAD4]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              {/* Original User Photo Upload */}
              <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3E8FF] text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-6 w-6" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold">Original User Photo</label>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Required for identity verification
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="mt-1.5 block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-[#7C3AED] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white dark:file:bg-[#5EEAD4] dark:file:text-[#0B1120]"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aman Kushwaha"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Aadhaar Card Number
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      value={aadhaarNumber}
                      onChange={(e) => setAadhaarNumber(e.target.value)}
                      placeholder="1234 5678 9012"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    PAN Card Number
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      value={panNumber}
                      onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                      placeholder="ABCDE1234F"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium uppercase outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Are you a student?
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsStudent((v) => !v)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-bold transition ${
                      isStudent
                        ? 'border-[#7C3AED] bg-[#F3E8FF] text-[#7C3AED] dark:border-[#5EEAD4] dark:bg-[#1E293B] dark:text-[#5EEAD4]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      {isStudent ? 'Yes, Student' : 'No, Working'}
                    </span>
                    <span className="text-xs">{isStudent ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:border-[#7C3AED] dark:focus:border-[#5EEAD4]"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF5492] to-[#7C3AED] py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
          >
            <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create Account'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
          <p className="mb-2 text-center text-xs font-semibold text-[var(--text-secondary)]">
            Quick Demo Access
          </p>
          <button
            type="button"
            onClick={fillDemo}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2 text-xs font-bold transition hover:border-[#7C3AED] dark:hover:border-[#5EEAD4]"
          >
            Fill Demo User
          </button>
        </div>
      </div>
    </div>
  );
}
