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
      { error: parsed.error.errors[0].message, code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { phone } = parsed.data;

  // Rate limit: 5 requests per hour per phone
  const rateLimitKey = `otp:rate:${phone}`;
  const pipeline = redis.pipeline();
  pipeline.incr(rateLimitKey);
  pipeline.expire(rateLimitKey, 3600, 'NX'); // NX = only set expiry if key has no TTL
  const results = await pipeline.exec();
  const count = (results?.[0]?.[1] as number) ?? 0;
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
