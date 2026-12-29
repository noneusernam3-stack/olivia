import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { Database } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

function createSeedData(): Database {
  const adminHash = bcrypt.hashSync('zeko@zozoAdmin', 10);
  const demoHash = bcrypt.hashSync('Demo@123', 10);
  const now = new Date().toISOString();

  return {
    users: [
      {
        id: 'usr_admin_1',
        name: 'Orivia Admin',
        email: 'adminzozoandzeko@admin',
        phone: '+91 98765 00001',
        passwordHash: adminHash,
        role: 'admin',
        kycStatus: 'verified',
        creditLimit: 500000,
        usedCredit: 0,
        creditUnlocked: true,
        monthlyIncome: 150000,
        panNumber: 'ABCDE1234F',
        createdAt: now,
      },
      {
        id: 'usr_demo_1',
        name: 'Aarav Sharma',
        email: 'demo@orivia.in',
        phone: '+91 98765 43210',
        passwordHash: demoHash,
        role: 'user',
        kycStatus: 'verified',
        creditLimit: 250000,
        usedCredit: 85000,
        creditUnlocked: true,
        monthlyIncome: 85000,
        panNumber: 'FGHIJ5678K',
        createdAt: now,
      },
      {
        id: 'usr_demo_2',
        name: 'Priya Nair',
        email: 'priya@orivia.in',
        phone: '+91 98111 22334',
        passwordHash: demoHash,
        role: 'user',
        kycStatus: 'pending',
        creditLimit: 0,
        usedCredit: 0,
        creditUnlocked: false,
        monthlyIncome: 62000,
        panNumber: 'KLMNO9012P',
        createdAt: now,
      },
    ],
    applications: [
      {
        id: 'app_1001',
        userId: 'usr_demo_1',
        userName: 'Aarav Sharma',
        userEmail: 'demo@orivia.in',
        requestedAmount: 250000,
        approvedAmount: 250000,
        tenureMonths: 24,
        interestRate: 12,
        purpose: 'Home Renovation',
        monthlyIncome: 85000,
        employmentType: 'Salaried',
        status: 'approved',
        adminNote: 'Verified KYC & strong income ratio.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'app_1002',
        userId: 'usr_demo_2',
        userName: 'Priya Nair',
        userEmail: 'priya@orivia.in',
        requestedAmount: 150000,
        tenureMonths: 12,
        interestRate: 13.5,
        purpose: 'Medical & Emergency',
        monthlyIncome: 62000,
        employmentType: 'Salaried',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      },
    ],
    savedPlans: [
      {
        id: 'plan_1',
        userId: 'usr_demo_1',
        name: '24-Month Standard Plan',
        loanAmount: 250000,
        interestRate: 12,
        tenureMonths: 24,
        monthlyEmi: 11768,
        totalPayable: 282441,
        totalInterest: 32441,
        createdAt: now,
      },
    ],
    repayments: [
      {
        id: 'rep_1',
        userId: 'usr_demo_1',
        applicationId: 'app_1001',
        productName: 'Super Bank',
        iconType: 'red-bag',
        loanStatus: 'Loan Succeed',
        hasNotificationDot: true,
        installmentNumber: 1,
        dueDate: '2026-12-27',
        amount: 3500,
        principal: 3000,
        interest: 500,
        status: 'upcoming',
      },
      {
        id: 'rep_2',
        userId: 'usr_demo_1',
        applicationId: 'app_1001',
        productName: 'U Cash',
        iconType: 'green-wallet',
        loanStatus: 'Loan Succeed',
        hasNotificationDot: false,
        installmentNumber: 2,
        dueDate: '2026-12-27',
        amount: 4000,
        principal: 3500,
        interest: 500,
        status: 'upcoming',
      },
      {
        id: 'rep_3',
        userId: 'usr_demo_1',
        applicationId: 'app_1001',
        productName: 'Magic loan',
        iconType: 'lime-bag',
        loanStatus: 'Loan Succeed',
        hasNotificationDot: true,
        installmentNumber: 3,
        dueDate: '2026-12-27',
        amount: 5000,
        principal: 4300,
        interest: 700,
        status: 'upcoming',
      },
    ],
    complaints: [],
    auditLogs: [
      {
        id: 'log_1',
        actorEmail: 'admin@orivia.in',
        action: 'APPROVED_APPLICATION',
        target: 'app_1001 (Aarav Sharma - ₹2,50,000)',
        timestamp: now,
      },
    ],
    loginLogs: [],
    settings: {
      paymentGatewayUrl: '',
    },
  };
}

export function readDb(): Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  const parsed = JSON.parse(raw) as Database;
  if (!parsed.loginLogs) parsed.loginLogs = [];
  if (!parsed.complaints) parsed.complaints = [];
  if (!parsed.settings) parsed.settings = { paymentGatewayUrl: '' };
  // Ensure admin account uses updated credentials
  const adminIdx = (parsed.users || []).findIndex((u) => u.id === 'usr_admin_1' || u.role === 'admin');
  if (adminIdx !== -1 && parsed.users[adminIdx].email !== 'adminzozoandzeko@admin') {
    parsed.users[adminIdx].email = 'adminzozoandzeko@admin';
    parsed.users[adminIdx].passwordHash = bcrypt.hashSync('zeko@zozoAdmin', 10);
    fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
  }
  // Backfill product names on legacy repayment rows if missing
  const defaults = [
    { name: 'Super Bank', icon: 'red-bag' as const, dot: true },
    { name: 'U Cash', icon: 'green-wallet' as const, dot: false },
    { name: 'Magic loan', icon: 'lime-bag' as const, dot: true },
  ];
  parsed.repayments = (parsed.repayments || []).map((r, i) => ({
    ...r,
    productName: r.productName || defaults[i % defaults.length].name,
    iconType: r.iconType || defaults[i % defaults.length].icon,
    loanStatus: r.loanStatus || (r.status === 'paid' ? 'Repaid' : 'Loan Succeed'),
    hasNotificationDot: r.hasNotificationDot ?? defaults[i % defaults.length].dot,
  }));
  return parsed;
}

export function writeDb(db: Database): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}
