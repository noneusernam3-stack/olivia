export type UserRole = 'user' | 'admin';
export type KycStatus = 'unverified' | 'pending' | 'verified';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  kycStatus: KycStatus;
  creditLimit: number;
  usedCredit: number;
  creditUnlocked: boolean;
  monthlyIncome: number;
  panNumber: string;
  aadhaarNumber?: string;
  dateOfBirth?: string;
  address?: string;
  isStudent?: boolean;
  profilePhoto?: string;
  paymentGatewayUrl?: string;
  lastIp?: string;
  lastUserAgent?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export interface LoanApplication {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedAmount: number;
  approvedAmount?: number;
  tenureMonths: number;
  interestRate: number;
  purpose: string;
  monthlyIncome: number;
  employmentType: 'Salaried' | 'Self-Employed' | 'Business' | 'Freelancer' | 'Student';
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  dateOfBirth?: string;
  address?: string;
  relationType?: string;
  relativeName?: string;
  relativePhone?: string;
  isStudent?: boolean;
  aadhaarPhoto?: string;
  panPhoto?: string;
  profilePhoto?: string;
  selectedProducts?: string[];
  selfiePhoto?: string;
  ipAddress?: string;
  userAgent?: string;
  status: ApplicationStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedPlan {
  id: string;
  userId: string;
  name: string;
  loanAmount: number;
  interestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  totalPayable: number;
  totalInterest: number;
  createdAt: string;
}

export interface RepaymentInstallment {
  id: string;
  userId: string;
  applicationId: string;
  productName?: string;
  iconType?: 'red-bag' | 'green-wallet' | 'lime-bag' | 'blue-bank';
  loanStatus?: 'Loan Succeed' | 'Repaid' | 'Overdue' | 'Under Review';
  hasNotificationDot?: boolean;
  paymentLink?: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  principal: number;
  interest: number;
  status: 'upcoming' | 'paid' | 'overdue';
  paidAt?: string;
}

export interface Complaint {
  id: string;
  userId: string;
  userEmail: string;
  repaymentId: string;
  productName: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface LoginLog {
  id: string;
  userId?: string;
  email: string;
  role?: string;
  event: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'REGISTER';
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface AppSettings {
  paymentGatewayUrl?: string;
}

export interface Database {
  users: User[];
  applications: LoanApplication[];
  savedPlans: SavedPlan[];
  repayments: RepaymentInstallment[];
  complaints?: Complaint[];
  loginLogs?: LoginLog[];
  auditLogs: AuditLog[];
  settings?: AppSettings;
}
