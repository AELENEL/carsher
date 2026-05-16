import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import type { ApiError, User } from '@carssharekg/shared-types';

const schema = z.object({
  phone: z.string().regex(/^\+996\d{9}$/),
  code: z.string().length(6),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: 'Неверный формат запроса', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: 'Неверные данные', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { phone, code } = parsed.data;

  // Rate limit: 10 verify attempts per phone per hour
  const verifyRateKey = `otp:verify:${phone}`;
  const attempts = await redis.incr(verifyRateKey);
  if (attempts === 1) await redis.expire(verifyRateKey, 3600);
  if (attempts > 10) {
    return NextResponse.json<ApiError>(
      { error: 'Слишком много попыток. Попробуйте через час.', code: 'VALIDATION_ERROR' },
      { status: 429 }
    );
  }

  const updated = await prisma.otpCode.updateMany({
    where: {
      phone,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
    data: { used: true },
  });

  if (updated.count === 0) {
    return NextResponse.json<ApiError>(
      { error: 'Неверный или истёкший код', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  let user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    user = await prisma.user.create({
      data: { phone, fullName: '', status: 'pending', role: 'user' },
    });
  }

  const payload = { userId: user.id, role: user.role as 'user' | 'admin' };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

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

  const response = NextResponse.json({ accessToken, user: userData });
  response.cookies.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/api/auth/refresh',
  });

  return response;
}
