import { NextRequest, NextResponse } from 'next/server';
import { getSocketServer } from '@/lib/socket';

export function GET(_req: NextRequest): NextResponse {
  getSocketServer(); // инициализация при старте
  return NextResponse.json({ message: 'Socket.io initialized' });
}
