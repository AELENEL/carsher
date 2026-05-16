import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { sendOtp, generateOtpCode } from '@/lib/sms';
import type { ApiError } from '@carssharekg/shared-types';

const schema = z.object({
  phone: z.string().regex(/^\+996\d{9}$/, 'Неверный формат номера (+996XXXXXXXXX)'),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: parsed.error.errors[0].message, code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { phone } = parsed.data;

  // Rate limit: 5 requests per hour per phone
  const rateLimitKey = `otp:rate:${phone}`;
  const count = await redis.incr(rateLimitKey);
  if (count === 1) await redis.expire(rateLimitKey, 3600);
  if (count > 5) {
    return NextResponse.json<ApiError>(
      { error: 'Слишком много запросов. Попробуйте через час.', code: 'VALIDATION_ERROR' },
      { status: 429 }
    );
  }

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.otpCode.create({ data: { phone, code, expiresAt } });

  if (process.env.NODE_ENV === 'production') {
    await sendOtp(phone, code);
  } else {
    console.log(`[DEV] OTP for ${phone}: ${code}`);
  }

  return NextResponse.json({ message: 'Код отправлен' });
}
