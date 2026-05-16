import crypto from 'crypto';
import type { PaymentProvider, InitiatePaymentParams, InitiatePaymentResult } from './types';

export const cardProvider: PaymentProvider = {
  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const merchantId = process.env.CARD_MERCHANT_ID!;
    const secretKey = process.env.CARD_SECRET_KEY!;
    const apiUrl = process.env.CARD_API_URL!;

    const body = {
      merchant_id: merchantId,
      order_id: params.transactionId,
      amount: Math.round(params.amount * 100), // в тийинах
      currency: 'KGS',
      description: 'Пополнение баланса CarsshareKg',
      return_url: params.returnUrl,
    };

    const sign = crypto
      .createHmac('sha256', secretKey)
      .update(`${merchantId}${body.order_id}${body.amount}`)
      .digest('hex');

    const response = await fetch(`${apiUrl}/payment/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, sign }),
    });

    const data = await response.json() as { payment_url: string; payment_id: string };
    return { redirectUrl: data.payment_url, externalId: data.payment_id };
  },

  verifyWebhook(body: string, signature: string): boolean {
    const secretKey = process.env.CARD_SECRET_KEY!;
    const expected = crypto.createHmac('sha256', secretKey).update(body).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  },

  parseWebhookSuccess(body: string): { externalId: string; amount: number } | null {
    try {
      const data = JSON.parse(body) as { status: string; payment_id: string; amount: number };
      if (data.status !== 'success') return null;
      return { externalId: data.payment_id, amount: data.amount / 100 };
    } catch {
      return null;
    }
  },
};
