import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAdmin, AuthedRequest, RouteContext } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { broadcastCarStatus } from '@/lib/socket';

const updateSchema = z.object({
  status: z.enum(['available', 'maintenance', 'offline']).optional(),
  pricePerMin: z.number().positive().optional(),
  priceParkingMin: z.number().positive().optional(),
  fuelLevel: z.number().min(0).max(100).optional(),
});

export const PUT = withAdmin(async (req: AuthedRequest, ctx?: RouteContext): Promise<NextResponse> => {
  const { id } = await ctx!.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса', code: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Неверные данные', code: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const car = await prisma.car.update({ where: { id }, data: parsed.data });
  if (parsed.data.status) broadcastCarStatus(id, parsed.data.status);

  return NextResponse.json({ data: car });
});
