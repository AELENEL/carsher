import { NextResponse } from 'next/server';
import { withAdmin, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';

export const GET = withAdmin(async (_req: AuthedRequest): Promise<NextResponse> => {
  const transactions = await prisma.transaction.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      user: { select: { phone: true, fullName: true } },
    },
  });

  return NextResponse.json({ data: transactions });
});
