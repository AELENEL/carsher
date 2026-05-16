import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAdmin, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';

const createCarSchema = z.object({
  plateNumber: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(2000).max(2030),
  color: z.string().min(1),
  iotDeviceId: z.string().min(1),
  pricePerMin: z.number().positive(),
  priceParkingMin: z.number().positive(),
});

export const GET = withAdmin(async (_req: AuthedRequest): Promise<NextResponse> => {
  const cars = await prisma.car.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ data: cars });
});

export const POST = withAdmin(async (req: AuthedRequest): Promise<NextResponse> => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса', code: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const parsed = createCarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Неверные данные', code: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const car = await prisma.car.create({ data: parsed.data });
  return NextResponse.json({ data: car }, { status: 201 });
});
