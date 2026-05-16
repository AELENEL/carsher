import type { PaymentMethod } from '@carssharekg/shared-types';
import type { PaymentProvider } from './types';
import { cardProvider } from './card';
import { mbankProvider } from './mbank';
import { odengiProvider } from './odengi';
import { elsomProvider } from './elsom';

const providers: Record<Exclude<PaymentMethod, 'balance'>, PaymentProvider> = {
  card: cardProvider,
  mbank: mbankProvider,
  odengi: odengiProvider,
  elsom: elsomProvider,
};

export function getPaymentProvider(method: Exclude<PaymentMethod, 'balance'>): PaymentProvider {
  return providers[method];
}

export type { PaymentProvider };
