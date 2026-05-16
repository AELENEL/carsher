import { NextResponse } from 'next/server';
import { withAdmin, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';

export const GET = withAdmin(async (_req: AuthedRequest): Promise<NextResponse> => {
  const verifications = await prisma.verification.findMany({
    where: { status: 'pending' },
    include: { user: { select: { phone: true, fullName: true } } },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ data: verifications });
});
