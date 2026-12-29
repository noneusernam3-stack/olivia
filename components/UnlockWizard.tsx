'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Camera,
  Upload,
  Lock,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  Info,
} from 'lucide-react';
import type { User } from '@/lib/types';
import {
  isValidAadhaar,
  isValidAccountNumber,
  isValidIfsc,
  isValidPan,
  isValidPhone,
} from '@/lib/validation';

function compressFile(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 540;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const WITHDRAWAL_OPTIONS = [1000, 2000, 3000, 4000, 5000, 10000, 25000, 50000, 100000];

const LOAN_PRODUCTS = [
  { id: 'Future Loan', name: 'Future Loan', max: 50000, min: 1000, badge: '99% approval', color: 'bg-emerald-500' },
  { id: 'Good Wallet', name: 'Good Wallet', max: 50000, min: 1000, badge: 'Fastest', color: 'bg-orange-500' },
  { id: '24H Cash', name: '24H Cash', max: 100000, min: 1000, badge: 'High limit', color: 'bg-blue-500' },
];

export function UnlockWizard({
  user,
  onClose,
  onSubmitted,
}: {
  user: Omit<User, 'passwordHash'>;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  // Steps: 1=Bank, 2=Identity(25k), 3=Docs(100k), 4=Withdrawal Selector, 5=Face Verification, 6=Congrats, 7=Under Review
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Bank Account
  const [accountHolderName, setAccountHolderName] = useState(user.name || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  // Step 2: Identity & Relation (25k milestone)
  const [aadhaarNumber, setAadhaarNumber] = useState(user.aadhaarNumber || '');
  const [panNumber, setPanNumber] = useState(user.panNumber || '');
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || '');
  const [address, setAddress] = useState(user.address || '');
  const [relationType, setRelationType] = useState('Father');
  const [relativeName, setRelativeName] = useState('');
  const [relativePhone, setRelativePhone] = useState('');
  const [isStudent, setIsStudent] = useState(Boolean(user.isStudent));
  const [monthlyIncome, setMonthlyIncome] = useState(user.monthlyIncome || 35000);

  // Step 3: Documents & Original Profile Photo (100k milestone)
  const [aadhaarPhoto, setAadhaarPhoto] = useState('');
  const [panPhoto, setPanPhoto] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(user.profilePhoto || '');

  // Step 4: Withdrawal Amount & Products
  const [withdrawalAmount, setWithdrawalAmount] = useState(10000);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<string[]>(['Future Loan', 'Good Wallet', '24H Cash']);
  const [agreed, setAgreed] = useState(true);

  // Step 5: Face Verification / Live Camera Selfie
  const [selfiePhoto, setSelfiePhoto] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 480, height: 480 },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      setCameraError('Camera access blocked or unavailable. You can upload a clear selfie photo below.');
    }
  };

  const captureSelfie = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, 480, 480);
      setSelfiePhoto(canvas.toDataURL('image/jpeg', 0.8));
      stopCamera();
    }
  };

  const handleSubmitAll = async () => {
    if (!selfiePhoto) {
      setError('Please capture or upload your live face verification selfie.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedAmount: withdrawalAmount,
          tenureMonths: 12,
          monthlyIncome,
          purpose: 'Credit Limit Withdrawal',
          employmentType: isStudent ? 'Student' : 'Salaried',
          accountHolderName,
          accountNumber,
          ifscCode,
          aadhaarNumber,
          panNumber,
          dateOfBirth,
          address,
          relationType,
          relativeName,
          relativePhone,
          isStudent,
          aadhaarPhoto,
          panPhoto,
          profilePhoto,
          selectedProducts,
          selfiePhoto,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Submission failed');
        return;
      }
      setStep(6); // Congratulations!
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  const toggleProduct = (id: string) => {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const milestones = [
    { label: '₹12,500', active: step >= 1 },
    { label: '₹25,000', active: step >= 2 },
    { label: '₹50,000', active: step >= 3 },
    { label: '₹100,000', active: step >= 4 },
  ];

  return (
    <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl">
      {/* Top Purple OrviaLimit Bar */}
      <div className="flex items-center justify-between bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-5 py-4 text-white dark:from-[#0F172A] dark:to-[#0F766E]">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            if (step > 1 && step < 6) setStep(step - 1);
            else onClose();
          }}
          className="rounded-full p-1 hover:bg-white/15"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-base font-extrabold tracking-wide">OrviaLimit</span>
        <div className="h-8 w-8 overflow-hidden rounded-full border border-white/40 bg-white/20">
          {profilePhoto ? (
            <img src={profilePhoto} alt="User" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-bold">
              {user.name?.[0] || 'U'}
            </div>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {/* Steps 1-3: Milestone Progress Bar */}
        {step <= 3 && (
          <>
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-[#F3E8FF] px-4 py-3 text-xs font-medium text-[#5B21B6] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Please enter accurate details so that your unlocked limit can be disbursed to your bank account.
              </span>
            </div>

            <div className="mb-6 rounded-2xl border border-[#E9D5FF] bg-gradient-to-b from-[#FAF5FF] to-white p-4 dark:border-[#1E293B] dark:from-[#0F172A] dark:to-[#111A2E]">
              <div className="mb-1 flex justify-end">
                <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-900">
                  {step === 1 ? '₹25,000' : step === 2 ? '₹50,000' : '₹1,00,000'}
                </span>
              </div>
              <div className="relative flex items-center justify-between">
                <div className="absolute left-4 right-4 top-3.5 h-1 bg-[#E9D5FF] dark:bg-[#1E293B]" />
                {milestones.map((m, i) => (
                  <div key={m.label} className="relative z-10 flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        m.active
                          ? 'bg-[#7C3AED] text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]'
                          : 'bg-[#E9D5FF] text-[#7C3AED] dark:bg-[#1E293B] dark:text-slate-400'
                      }`}
                    >
                      {m.active && i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </div>
                    <span className="text-[11px] font-bold">{m.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* STEP 1: BANK DETAILS */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold">Step 1: Bank Account Details</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Name of Account Holder
              </label>
              <input
                type="text"
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="AMAN KUSHWAHA"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold uppercase outline-none focus:border-[#7C3AED]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Account Number
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Enter bank account number"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold outline-none focus:border-[#7C3AED]"
                required
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                  IFSC Code
                </label>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Format: 4 letters + 0 + 6 chars
                </span>
              </div>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="Enter your bank's real IFSC"
                maxLength={11}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold uppercase outline-none focus:border-[#7C3AED]"
                required
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (!accountHolderName.trim()) {
                  setError('Please enter the real Account Holder Name.');
                  return;
                }
                if (!isValidAccountNumber(accountNumber)) {
                  setError('Enter a valid 9 to 18 digit Bank Account Number.');
                  return;
                }
                if (!isValidIfsc(ifscCode)) {
                  setError('Enter a valid 11-character IFSC Code (e.g. HDFC0001234).');
                  return;
                }
                setError('');
                setStep(2);
              }}
              className="w-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              Apply Now (Unlock ₹25,000)
            </button>
          </div>
        )}

        {/* STEP 2: IDENTITY & PERSONAL DETAILS (25k -> 50k) */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold">Step 2: Identity & Relation Details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Aadhaar Card Number
                </label>
                <input
                  type="text"
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value)}
                  placeholder="1234 5678 9012"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  PAN Card Number
                </label>
                <input
                  type="text"
                  value={panNumber}
                  onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold uppercase outline-none"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Are you a student?
                </label>
                <select
                  value={isStudent ? 'yes' : 'no'}
                  onChange={(e) => setIsStudent(e.target.value === 'yes')}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
                >
                  <option value="no">No (Salaried / Self-Employed)</option>
                  <option value="yes">Yes, I am a Student</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Full Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House No, Street, City, State, PIN"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm font-semibold outline-none"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Relation Type
                </label>
                <select
                  value={relationType}
                  onChange={(e) => setRelationType(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm font-semibold outline-none"
                >
                  <option>Father</option>
                  <option>Mother</option>
                  <option>Spouse</option>
                  <option>Sibling</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Relative Name
                </label>
                <input
                  type="text"
                  value={relativeName}
                  onChange={(e) => setRelativeName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm font-semibold outline-none"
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
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-sm font-semibold outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isValidAadhaar(aadhaarNumber)) {
                  setError('Enter a valid 12-digit Aadhaar Card Number.');
                  return;
                }
                if (!isValidPan(panNumber)) {
                  setError('Enter a valid PAN Card Number (format: ABCDE1234F).');
                  return;
                }
                if (!dateOfBirth) {
                  setError('Please enter your Date of Birth.');
                  return;
                }
                if (!address.trim() || address.trim().length < 8) {
                  setError('Please enter your complete residential address.');
                  return;
                }
                if (!relativeName.trim()) {
                  setError('Please enter your Relative / Guardian Name.');
                  return;
                }
                if (relativePhone && !isValidPhone(relativePhone)) {
                  setError('Enter a valid 10-digit Relative Phone Number.');
                  return;
                }
                setError('');
                setStep(3);
              }}
              className="w-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              Continue to Document Upload (₹1,00,000)
            </button>
          </div>
        )}

        {/* STEP 3: DOCUMENT & ORIGINAL PHOTO UPLOAD */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold">Step 3: Upload KYC Documents & Photo</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Upload clear photos of your Aadhaar Card, PAN Card, and your Original Profile Photo.
            </p>

            {[
              { label: 'Aadhaar Card Photo', value: aadhaarPhoto, setter: setAadhaarPhoto },
              { label: 'PAN Card Photo', value: panPhoto, setter: setPanPhoto },
              { label: 'Original User Profile Photo', value: profilePhoto, setter: setProfilePhoto },
            ].map((doc) => (
              <div
                key={doc.label}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-16 items-center justify-center overflow-hidden rounded-xl bg-[#F3E8FF] text-[#7C3AED] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
                    {doc.value ? (
                      <img src={doc.value} alt={doc.label} className="h-full w-full object-cover" />
                    ) : (
                      <Upload className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{doc.label}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {doc.value ? 'Uploaded ✓' : 'JPG / PNG required'}
                    </div>
                  </div>
                </div>
                <label className="cursor-pointer rounded-full bg-[#7C3AED] px-4 py-1.5 text-xs font-bold text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]">
                  {doc.value ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) doc.setter(await compressFile(f));
                    }}
                  />
                </label>
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                if (!aadhaarPhoto || !panPhoto || !profilePhoto) {
                  setError('Please upload Aadhaar Photo, PAN Photo, and your Profile Photo.');
                  return;
                }
                setError('');
                setStep(4);
              }}
              className="w-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              Submit & Unlock ₹1,00,000 Limit
            </button>
          </div>
        )}

        {/* STEP 4: WITHDRAWAL AMOUNT & PRODUCT SELECTOR (Images 3 & 4) */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-2xl bg-[#F3E8FF] px-4 py-3 text-xs font-medium text-[#5B21B6] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                The system will propose high limit products first. If it fails, a product with 99% approval will be submitted.
              </span>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Please select a Withdrawal amount
              </p>
              <button
                type="button"
                onClick={() => setShowPicker((v) => !v)}
                className="mt-2 flex w-full items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-2xl font-extrabold text-[#5B21B6] dark:text-[#5EEAD4]"
              >
                <span>₹ {withdrawalAmount.toLocaleString('en-IN')}</span>
                <ChevronDown className="h-5 w-5" />
              </button>

              {showPicker && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {WITHDRAWAL_OPTIONS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setWithdrawalAmount(amt);
                        setShowPicker(false);
                      }}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        withdrawalAmount === amt
                          ? 'bg-[#7C3AED] text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]'
                          : 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Cards */}
            <div className="space-y-2.5">
              {LOAN_PRODUCTS.map((prod) => {
                const checked = selectedProducts.includes(prod.id);
                return (
                  <div
                    key={prod.id}
                    onClick={() => toggleProduct(prod.id)}
                    className="cursor-pointer rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 transition hover:border-[#7C3AED]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-white ${prod.color}`}>
                          {prod.name[0]}
                        </div>
                        <div>
                          <div className="text-sm font-bold">{prod.name}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{prod.badge}</div>
                        </div>
                      </div>
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${
                          checked
                            ? 'bg-[#7C3AED] text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]'
                            : 'border border-[var(--border-subtle)]'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="h-4 w-4 accent-[#7C3AED]"
              />
              <span>
                I agree to the <strong className="text-[#7C3AED] dark:text-[#5EEAD4]">Withdrawal Agreement</strong>
              </span>
            </label>

            {/* Split Pill CTA matching Image 3 */}
            <div className="flex overflow-hidden rounded-full border border-[#7C3AED] shadow-lg dark:border-[#5EEAD4]">
              <div className="flex-1 bg-[#7C3AED] px-4 py-3 text-center text-white dark:bg-[#5EEAD4] dark:text-[#0B1120]">
                <div className="text-[10px] opacity-85">The highest withdrawal limit</div>
                <div className="text-sm font-extrabold">₹ {withdrawalAmount.toLocaleString('en-IN')}</div>
              </div>
              <button
                type="button"
                disabled={!agreed || selectedProducts.length === 0}
                onClick={() => setStep(5)}
                className="flex-1 bg-white px-4 py-3 text-sm font-extrabold text-[#7C3AED] transition hover:bg-purple-50 disabled:opacity-50 dark:bg-[#0B1120] dark:text-[#5EEAD4]"
              >
                Apply now
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: FACE VERIFICATION / LIVE SELFIE (Image 5) */}
        {step === 5 && (
          <div className="space-y-5 text-center">
            <h2 className="text-base font-extrabold">
              Please follow the instructions to complete the identification
            </h2>

            <div className="mx-auto flex h-52 w-52 items-center justify-center overflow-hidden rounded-full border-4 border-[#7C3AED] bg-[#F3E8FF] relative dark:border-[#5EEAD4] dark:bg-[#1E293B]">
              {selfiePhoto ? (
                <img src={selfiePhoto} alt="Selfie" className="h-full w-full object-cover" />
              ) : cameraActive ? (
                <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#7C3AED] dark:text-[#5EEAD4]">
                  <Camera className="h-14 w-14" />
                  <span className="text-xs font-bold">Face Frame Ready</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
              <div className="rounded-xl bg-[var(--bg-page)] p-2">No mask</div>
              <div className="rounded-xl bg-[var(--bg-page)] p-2">No hats</div>
              <div className="rounded-xl bg-[var(--bg-page)] p-2">Not too dim</div>
              <div className="rounded-xl bg-[var(--bg-page)] p-2">Clear face</div>
            </div>

            {cameraError && (
              <p className="text-xs font-medium text-amber-600 dark:text-amber-300">{cameraError}</p>
            )}

            <div className="space-y-2.5">
              {!cameraActive && !selfiePhoto && (
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full rounded-full bg-gradient-to-r from-[#FF5492] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
                >
                  Start detection (Open Camera)
                </button>
              )}

              {cameraActive && (
                <button
                  type="button"
                  onClick={captureSelfie}
                  className="w-full rounded-full bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-lg"
                >
                  Capture Selfie
                </button>
              )}

              {!cameraActive && (
                <label className="block cursor-pointer text-xs font-bold text-[#7C3AED] underline dark:text-[#5EEAD4]">
                  Or upload a live selfie photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setSelfiePhoto(await compressFile(f));
                    }}
                  />
                </label>
              )}

              {selfiePhoto && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelfiePhoto('');
                      startCamera();
                    }}
                    className="flex-1 rounded-full border border-[var(--border-subtle)] py-3 text-xs font-bold"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitAll}
                    className="flex-[2] rounded-full bg-gradient-to-r from-[#FF5492] to-[#7C3AED] py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50 dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: CONGRATULATIONS (Image 6) */}
        {step === 6 && (
          <div className="space-y-5 py-4 text-center">
            <div className="rounded-2xl bg-[#F3E8FF] px-4 py-3 text-left text-xs font-medium text-[#5B21B6] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
              Your personal information is only used for loan application. If rejected, the institution will delete your personal information, please rest assured!
            </div>

            <div className="mx-auto flex h-28 w-28 items-center justify-center">
              <img
                src="/assets/mascot-jump.png"
                alt="Congratulations"
                className="animate-float h-28 w-28 object-contain drop-shadow-xl"
              />
            </div>

            <div>
              <h2 className="text-2xl font-extrabold">Congratulations</h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Congratulations on your successful application, we&apos;ll have your order approved within 45 minutes.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStep(7)}
              className="w-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              Continue
            </button>
          </div>
        )}

        {/* STEP 7: UNDER REVIEW STATUS SCREEN (Image 7) */}
        {step === 7 && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[#F3E8FF] px-4 py-3 text-xs font-medium text-[#5B21B6] dark:bg-[#1E293B] dark:text-[#5EEAD4]">
              The order is under review and the review result is expected to be available in 5 minutes, please wait patiently.
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5">
              {/* Donut Ring */}
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-[14px] border-amber-400">
                <span className="text-xs font-extrabold">Review</span>
              </div>
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Approval successful
                  </span>
                  <span className="font-bold">₹ 0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Under review
                  </span>
                  <span className="font-bold">₹ {withdrawalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                    No matching quota
                  </span>
                  <span className="font-bold">₹ 0</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3.5">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Clock className="h-4 w-4 text-amber-500" />
                Under review
              </span>
              <span className="text-sm font-extrabold">₹ {withdrawalAmount.toLocaleString('en-IN')}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg dark:from-[#5EEAD4] dark:to-[#0EA5E9] dark:text-[#0B1120]"
            >
              Borrow more
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
