import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { getPaymentProvider } from '@/lib/payments';
import type { ApiError, PaymentMethod } from '@carssharekg/shared-types';

const schema = z.object({
  amount: z.number().min(100).max(100000), // 100 — 100 000 сом
  method: z.enum(['card', 'mbank', 'odengi', 'elsom']),
});

export const POST = withAuth(async (req: AuthedRequest): Promise<NextResponse> => {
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
      { error: 'Сумма от 100 до 100 000 сом', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { amount, method } = parsed.data;

  // Create pending transaction
  const transaction = await prisma.transaction.create({
    data: {
      userId: req.user.userId,
      type: 'topup',
      amount,
      paymentMethod: method as PaymentMethod,
      status: 'pending',
    },
  });

  const provider = getPaymentProvider(method);
  const returnUrl = `${process.env.CLIENT_URL}/balance?topup=${transaction.id}`;

  try {
    const { redirectUrl, externalId } = await provider.initiate({
      transactionId: transaction.id,
      amount,
      userId: req.user.userId,
      returnUrl,
    });

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { externalTxId: externalId },
    });

    return NextResponse.json({ redirectUrl });
  } catch {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'failed' },
    });

    return NextResponse.json<ApiError>(
      { error: 'Ошибка платёжного провайдера', code: 'VALIDATION_ERROR' },
      { status: 502 }
    );
  }
});
