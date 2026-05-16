import crypto from 'crypto';
import type { PaymentProvider, InitiatePaymentParams, InitiatePaymentResult } from './types';

export const mbankProvider: PaymentProvider = {
  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const response = await fetch(`${process.env.MBANK_API_URL}/payment/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.MBANK_API_KEY!,
      },
      body: JSON.stringify({
        order_id: params.transactionId,
        amount: params.amount,
        currency: 'KGS',
        redirect_url: params.returnUrl,
        description: 'CarsshareKg баланс',
      }),
    });

    const data = await response.json() as { pay_url: string; id: string };
    return { redirectUrl: data.pay_url, externalId: data.id };
  },

  verifyWebhook(body: string, signature: string): boolean {
    const expected = crypto
      .createHmac('sha256', process.env.MBANK_WEBHOOK_SECRET!)
      .update(body)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  },

  parseWebhookSuccess(body: string): { externalId: string; amount: number } | null {
    try {
      const data = JSON.parse(body) as { status: string; id: string; amount: number };
      if (data.status !== 'paid') return null;
      return { externalId: data.id, amount: data.amount };
    } catch {
      return null;
    }
  },
};
