import { NextRequest, NextResponse } from 'next/server';
import { elsomProvider } from '@/lib/payments/elsom';
import { handleWebhook } from '@/lib/payments/handleWebhook';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const signature = req.headers.get('x-elsom-signature') ?? '';
  const result = await handleWebhook(elsomProvider, body, signature);
  return NextResponse.json(result, { status: result.ok ? 200 : 401 });
}
