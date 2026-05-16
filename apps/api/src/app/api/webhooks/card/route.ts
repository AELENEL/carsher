import { NextRequest, NextResponse } from 'next/server';
import { cardProvider } from '@/lib/payments/card';
import { handleWebhook } from '@/lib/payments/handleWebhook';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const signature = req.headers.get('x-signature') ?? '';
  const result = await handleWebhook(cardProvider, body, signature);
  return NextResponse.json(result, { status: result.ok ? 200 : 401 });
}
