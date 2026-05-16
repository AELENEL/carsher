import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import type { Car } from '@carssharekg/shared-types';

export const GET = withAuth(async (_req: AuthedRequest): Promise<NextResponse> => {
  const cars = await prisma.car.findMany({
    where: { status: 'available' },
    select: {
      id: true,
      plateNumber: true,
      model: true,
      year: true,
      color: true,
      status: true,
      iotDeviceId: true,
      lastLat: true,
      lastLng: true,
      fuelLevel: true,
      pricePerMin: true,
      priceParkingMin: true,
    },
  });

  const data: Car[] = cars.map((c) => ({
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
  }));

  return NextResponse.json({ data });
});
