import { NextRequest, NextResponse } from 'next/server';
import { mbankProvider } from '@/lib/payments/mbank';
import { handleWebhook } from '@/lib/payments/handleWebhook';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const signature = req.headers.get('x-mbank-signature') ?? '';
  const result = await handleWebhook(mbankProvider, body, signature);
  return NextResponse.json(result, { status: result.ok ? 200 : 401 });
}
