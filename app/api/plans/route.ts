import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { SavedPlan } from '@/lib/types';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = readDb();
  const plans = db.savedPlans
    .filter((p) => p.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ plans });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const newPlan: SavedPlan = {
      id: `plan_${Date.now()}`,
      userId: user.id,
      name: String(body.name || `${body.tenureMonths}-Month Plan`),
      loanAmount: Number(body.loanAmount),
      interestRate: Number(body.interestRate),
      tenureMonths: Number(body.tenureMonths),
      monthlyEmi: Number(body.monthlyEmi),
      totalPayable: Number(body.totalPayable),
      totalInterest: Number(body.totalInterest),
      createdAt: new Date().toISOString(),
    };

    const db = readDb();
    db.savedPlans.push(newPlan);
    writeDb(db);
    return NextResponse.json({ plan: newPlan }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save plan' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });

  const db = readDb();
  db.savedPlans = db.savedPlans.filter((p) => !(p.id === id && p.userId === user.id));
  writeDb(db);
  return NextResponse.json({ ok: true });
}
