import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAdmin, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { ApiError } from '@carssharekg/shared-types';

const schema = z.object({
  action: z.enum(['approve', 'reject']),
  adminNote: z.string().optional(),
});

export const PUT = withAdmin(async (req: AuthedRequest): Promise<NextResponse> => {
  const id = new URL(req.url).pathname.split('/').at(-1)!;
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: 'Неверные данные', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { action, adminNote } = parsed.data;

  const verification = await prisma.verification.findUnique({ where: { id } });
  if (!verification) {
    return NextResponse.json<ApiError>(
      { error: 'Верификация не найдена', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  const newStatus = action === 'approve' ? 'approved' : 'rejected';

  await prisma.$transaction([
    prisma.verification.update({
      where: { id },
      data: {
        status: newStatus,
        adminNote: adminNote ?? null,
        reviewedBy: req.user.userId,
        reviewedAt: new Date(),
      },
    }),
    ...(action === 'approve'
      ? [prisma.user.update({
          where: { id: verification.userId },
          data: { status: 'verified' },
        })]
      : []),
  ]);

  return NextResponse.json({ message: action === 'approve' ? 'Верифицирован' : 'Отклонён' });
});
