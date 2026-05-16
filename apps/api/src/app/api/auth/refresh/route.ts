import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRefreshToken, signAccessToken } from '@/lib/jwt';
import type { ApiError } from '@carssharekg/shared-types';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const refreshToken = req.cookies.get('refresh_token')?.value;

  if (!refreshToken) {
    return NextResponse.json<ApiError>(
      { error: 'Refresh token missing', code: 'UNAUTHORIZED' },
      { status: 401 }
    );
  }

  try {
    const payload = verifyRefreshToken(refreshToken);

    const stored = await prisma.refreshToken.findFirst({
      where: {
        token: refreshToken,
        userId: payload.userId,
        expiresAt: { gt: new Date() },
      },
    });

    if (!stored) {
      return NextResponse.json<ApiError>(
        { error: 'Invalid refresh token', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const accessToken = signAccessToken({ userId: payload.userId, role: payload.role });
    return NextResponse.json({ accessToken });
  } catch {
    return NextResponse.json<ApiError>(
      { error: 'Invalid refresh token', code: 'UNAUTHORIZED' },
      { status: 401 }
    );
  }
}
