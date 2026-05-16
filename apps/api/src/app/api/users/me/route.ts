import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { User, ApiError } from '@carssharekg/shared-types';

export const GET = withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });

  if (!user) {
    return NextResponse.json<ApiError>(
      { error: 'User not found', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  const userData: User = {
    id: user.id,
    phone: user.phone,
    fullName: user.fullName,
    email: user.email ?? undefined,
    status: user.status as User['status'],
    balance: Number(user.balance),
    role: user.role as User['role'],
    createdAt: user.createdAt.toISOString(),
  };

  return NextResponse.json({ data: userData });
});
