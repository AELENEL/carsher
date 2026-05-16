import { prisma } from '@/lib/prisma';
import type { PaymentProvider } from './types';

export async function handleWebhook(
  provider: PaymentProvider,
  body: string,
  signature: string
): Promise<{ ok: boolean; error?: string }> {
  if (!provider.verifyWebhook(body, signature)) {
    return { ok: false, error: 'Invalid signature' };
  }

  const result = provider.parseWebhookSuccess(body);
  if (!result) return { ok: true }; // non-success event, ignore

  // Find pending transaction by externalId
  const transaction = await prisma.transaction.findFirst({
    where: { externalTxId: result.externalId, status: 'pending' },
  });

  if (!transaction) return { ok: true }; // already processed or not found

  // Atomic: mark completed + credit balance
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'completed' },
    }),
    prisma.user.update({
      where: { id: transaction.userId },
      data: { balance: { increment: transaction.amount } },
    }),
  ]);

  return { ok: true };
}
