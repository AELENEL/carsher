import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest, RouteContext } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { Car, ApiError } from '@carssharekg/shared-types';

export const GET = withAuth(async (
  _req: AuthedRequest,
  ctx?: RouteContext
): Promise<NextResponse> => {
  const { id } = await ctx!.params;
  const c = await prisma.car.findUnique({ where: { id } });

  if (!c) {
    return NextResponse.json<ApiError>(
      { error: 'Машина не найдена', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  const data: Car = {
    id: c.id,
    plateNumber: c.plateNumber,
    model: c.model,
    year: c.year,
    color: c.color,
    status: c.status as Car['status'],
    iotDeviceId: c.iotDeviceId,
    lastLat: Number(c.lastLat ?? 0),
    lastLng: Number(c.lastLng ?? 0),
    fuelLevel: c.fuelLevel,
    pricePerMin: Number(c.pricePerMin),
    priceParkingMin: Number(c.priceParkingMin),
  };

  return NextResponse.json({ data });
});
