import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { LoanApplication } from '@/lib/types';
import {
  getClientInfo,
  isValidAadhaar,
  isValidAccountNumber,
  isValidIfsc,
  isValidImageDataUrl,
  isValidPan,
  normalizeAadhaar,
} from '@/lib/validation';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readDb();
  const applications = db.applications
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ applications });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const requestedAmount = Number(body.requestedAmount);
    const tenureMonths = Number(body.tenureMonths) || 12;
    const monthlyIncome = Number(body.monthlyIncome) || user.monthlyIncome || 25000;
    const purpose = String(body.purpose || 'Credit Limit Withdrawal').trim();
    const employmentType = body.employmentType || (body.isStudent ? 'Student' : 'Salaried');

    if (!requestedAmount || requestedAmount < 1000 || requestedAmount > 100000) {
      return NextResponse.json(
        { error: 'Withdrawal amount must be between ₹1,000 and ₹1,00,000' },
        { status: 400 }
      );
    }

    if (!body.accountHolderName || !isValidAccountNumber(body.accountNumber) || !isValidIfsc(body.ifscCode)) {
      return NextResponse.json(
        { error: 'Valid Account Holder Name, 9-18 digit Account Number, and IFSC Code (e.g. SBIN0001234) are required' },
        { status: 400 }
      );
    }

    if (!isValidAadhaar(body.aadhaarNumber) || !isValidPan(body.panNumber) || !body.address) {
      return NextResponse.json(
        { error: 'Valid 12-digit Aadhaar, PAN (ABCDE1234F), and Address are required' },
        { status: 400 }
      );
    }

    if (
      !isValidImageDataUrl(body.aadhaarPhoto) ||
      !isValidImageDataUrl(body.panPhoto) ||
      !isValidImageDataUrl(body.profilePhoto) ||
      !isValidImageDataUrl(body.selfiePhoto)
    ) {
      return NextResponse.json(
        { error: 'Real Aadhaar photo, PAN photo, Profile photo, and Live Face Selfie are all required' },
        { status: 400 }
      );
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const db = readDb();
    const now = new Date().toISOString();
    const newApp: LoanApplication = {
      id: `app_${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      requestedAmount,
      tenureMonths,
      interestRate: 12.0,
      purpose,
      monthlyIncome,
      employmentType,
      accountHolderName: String(body.accountHolderName).trim().toUpperCase(),
      accountNumber: String(body.accountNumber).replace(/\s/g, ''),
      ifscCode: String(body.ifscCode).toUpperCase().trim(),
      aadhaarNumber: normalizeAadhaar(body.aadhaarNumber),
      panNumber: String(body.panNumber).toUpperCase().trim(),
      dateOfBirth: String(body.dateOfBirth || '').trim(),
      address: String(body.address || '').trim(),
      relationType: String(body.relationType || 'Father').trim(),
      relativeName: String(body.relativeName || '').trim(),
      relativePhone: String(body.relativePhone || '').trim(),
      isStudent: Boolean(body.isStudent),
      aadhaarPhoto: body.aadhaarPhoto,
      panPhoto: body.panPhoto,
      profilePhoto: body.profilePhoto,
      selectedProducts: Array.isArray(body.selectedProducts) ? body.selectedProducts : ['Future Loan'],
      selfiePhoto: body.selfiePhoto,
      ipAddress,
      userAgent,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.applications.push(newApp);
    const userIdx = db.users.findIndex((u) => u.id === user.id);
    if (userIdx !== -1) {
      db.users[userIdx].kycStatus = 'pending';
      db.users[userIdx].panNumber = newApp.panNumber || db.users[userIdx].panNumber;
      db.users[userIdx].aadhaarNumber = newApp.aadhaarNumber;
      db.users[userIdx].dateOfBirth = newApp.dateOfBirth;
      db.users[userIdx].address = newApp.address;
      db.users[userIdx].isStudent = newApp.isStudent;
      db.users[userIdx].lastIp = ipAddress;
      db.users[userIdx].lastUserAgent = userAgent;
      if (newApp.profilePhoto) db.users[userIdx].profilePhoto = newApp.profilePhoto;
      if (monthlyIncome > 0) db.users[userIdx].monthlyIncome = monthlyIncome;
    }

    writeDb(db);
    return NextResponse.json({ application: newApp }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}
