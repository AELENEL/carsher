import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { Verification } from '@carssharekg/shared-types';

export const GET = withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
  const verification = await prisma.verification.findFirst({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
  });

  if (!verification) {
    return NextResponse.json({ data: null });
  }

  const data: Verification = {
    id: verification.id,
    userId: verification.userId,
    status: verification.status as Verification['status'],
    passportFrontUrl: verification.passportFrontUrl ?? undefined,
    passportBackUrl: verification.passportBackUrl ?? undefined,
    licenseFrontUrl: verification.licenseFrontUrl ?? undefined,
    licenseBackUrl: verification.licenseBackUrl ?? undefined,
    adminNote: verification.adminNote ?? undefined,
    reviewedBy: verification.reviewedBy ?? undefined,
    reviewedAt: verification.reviewedAt?.toISOString(),
  };

  return NextResponse.json({ data });
});
