import { NextRequest, NextResponse } from 'next/server';
import { odengiProvider } from '@/lib/payments/odengi';
import { handleWebhook } from '@/lib/payments/handleWebhook';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const signature = req.headers.get('x-odengi-signature') ?? '';
  const result = await handleWebhook(odengiProvider, body, signature);
  return NextResponse.json(result, { status: result.ok ? 200 : 401 });
}
