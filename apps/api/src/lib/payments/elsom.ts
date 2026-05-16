import crypto from 'crypto';
import type { PaymentProvider, InitiatePaymentParams, InitiatePaymentResult } from './types';

export const elsomProvider: PaymentProvider = {
  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const response = await fetch(`${process.env.ELSOM_API_URL}/payments/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Merchant-Key': process.env.ELSOM_MERCHANT_KEY!,
      },
      body: JSON.stringify({
        reference: params.transactionId,
        amount: params.amount,
        currency: 'KGS',
        success_url: params.returnUrl,
        description: 'CarsshareKg',
      }),
    });

    const data = await response.json() as { payment_link: string; payment_ref: string };
    return { redirectUrl: data.payment_link, externalId: data.payment_ref };
  },

  verifyWebhook(body: string, signature: string): boolean {
    const expected = crypto
      .createHmac('sha256', process.env.ELSOM_WEBHOOK_SECRET!)
      .update(body)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  },

  parseWebhookSuccess(body: string): { externalId: string; amount: number } | null {
    try {
      const data = JSON.parse(body) as { result: string; payment_ref: string; amount: number };
      if (data.result !== 'success') return null;
      return { externalId: data.payment_ref, amount: data.amount };
    } catch {
      return null;
    }
  },
};
