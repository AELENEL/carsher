import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { getPresignedUploadUrl, getDocumentUrl } from '@/lib/s3';
import type { ApiError } from '@carssharekg/shared-types';

const schema = z.object({
  field: z.enum(['passportFront', 'passportBack', 'licenseFront', 'licenseBack']),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});

export const POST = withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: 'Неверные параметры', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { field, contentType } = parsed.data;
  const ext = contentType.split('/')[1];
  const key = `verifications/${req.user.userId}/${field}.${ext}`;

  const uploadUrl = await getPresignedUploadUrl(key, contentType);
  const documentUrl = getDocumentUrl(key);

  // Update or create verification record
  const existing = await prisma.verification.findFirst({
    where: { userId: req.user.userId, status: { not: 'rejected' } },
    orderBy: { createdAt: 'desc' },
  });

  const fieldMap: Record<string, string> = {
    passportFront: 'passportFrontUrl',
    passportBack: 'passportBackUrl',
    licenseFront: 'licenseFrontUrl',
    licenseBack: 'licenseBackUrl',
  };

  if (existing) {
    await prisma.verification.update({
      where: { id: existing.id },
      data: { [fieldMap[field]]: documentUrl },
    });
  } else {
    await prisma.verification.create({
      data: {
        userId: req.user.userId,
        [fieldMap[field]]: documentUrl,
      },
    });
  }

  return NextResponse.json({ uploadUrl, documentUrl });
});
