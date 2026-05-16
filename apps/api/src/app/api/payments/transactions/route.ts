import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { Transaction } from '@carssharekg/shared-types';

export const GET = withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const data: Transaction[] = transactions.map((t) => ({
    id: t.id,
    userId: t.userId,
    tripId: t.tripId ?? undefined,
    type: t.type as Transaction['type'],
    amount: Number(t.amount),
    paymentMethod: t.paymentMethod as Transaction['paymentMethod'],
    status: t.status as Transaction['status'],
    externalTxId: t.externalTxId ?? undefined,
    createdAt: t.createdAt.toISOString(),
  }));

  return NextResponse.json({ data });
});
