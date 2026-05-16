import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import type { ApiError, User } from '@carssharekg/shared-types';

const schema = z.object({
  phone: z.string().regex(/^\+996\d{9}$/),
  code: z.string().length(6),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: 'Неверные данные', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { phone, code } = parsed.data;

  const otp = await prisma.otpCode.findFirst({
    where: {
      phone,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    return NextResponse.json<ApiError>(
      { error: 'Неверный или истёкший код', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  await prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } });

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
