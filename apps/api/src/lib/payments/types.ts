export interface InitiatePaymentParams {
  transactionId: string;
  amount: number;         // в сомах
  userId: string;
  returnUrl: string;      // куда редиректить после оплаты
}

export interface InitiatePaymentResult {
  redirectUrl: string;   // URL страницы оплаты провайдера
  externalId: string;    // ID транзакции на стороне провайдера
}

export interface PaymentProvider {
  initiate(params: InitiatePaymentParams): Promise<InitiatePaymentResult>;
  verifyWebhook(body: string, signature: string): boolean;
  parseWebhookSuccess(body: string): { externalId: string; amount: number } | null;
}
