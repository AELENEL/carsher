import crypto from 'crypto';
import type { PaymentProvider, InitiatePaymentParams, InitiatePaymentResult } from './types';

export const odengiProvider: PaymentProvider = {
  async initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const response = await fetch(`${process.env.ODENGI_API_URL}/invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ODENGI_TOKEN}`,
      },
      body: JSON.stringify({
        external_id: params.transactionId,
        amount: params.amount,
        return_url: params.returnUrl,
        service: 'carssharekg',
      }),
    });

    const data = await response.json() as { invoice_url: string; invoice_id: string };
    return { redirectUrl: data.invoice_url, externalId: data.invoice_id };
  },

  verifyWebhook(body: string, signature: string): boolean {
    const expected = crypto
      .createHmac('sha256', process.env.ODENGI_WEBHOOK_SECRET!)
      .update(body)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  },

  parseWebhookSuccess(body: string): { externalId: string; amount: number } | null {
    try {
      const data = JSON.parse(body) as { event: string; invoice_id: string; amount: number };
      if (data.event !== 'payment.success') return null;
      return { externalId: data.invoice_id, amount: data.amount };
    } catch {
      return null;
    }
  },
};
