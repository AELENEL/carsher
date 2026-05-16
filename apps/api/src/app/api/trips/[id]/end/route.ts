import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest, RouteContext } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { lockCar } from '@/lib/iot';
import { broadcastCarStatus } from '@/lib/socket';
import type { ApiError } from '@carssharekg/shared-types';

function calculateCost(
  startedAt: Date,
  now: Date,
  pricePerMin: number,
  priceParkingMin: number
): number {
  // Simplified: full time * pricePerMin (parking tracking is future enhancement)
  const minutes = (now.getTime() - startedAt.getTime()) / 60000;
  return Math.max(1, Math.round(minutes * pricePerMin * 100) / 100);
}

export const PUT = withAuth(async (req: AuthedRequest, ctx?: RouteContext): Promise<NextResponse> => {
  const { id } = await ctx!.params;

  const trip = await prisma.trip.findFirst({
    where: { id, userId: req.user.userId, status: { in: ['active', 'parking'] } },
    include: { car: true, user: true },
  });

  if (!trip) {
    return NextResponse.json<ApiError>(
      { error: 'Активная поездка не найдена', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  let lockFailed = false;
  try {
    await lockCar(trip.car.iotDeviceId);
  } catch {
    lockFailed = true;
    console.error(`[TRIP_END] Lock failed for car ${trip.car.iotDeviceId}, completing trip anyway`);
  }

  const now = new Date();
  const totalCost = calculateCost(
    trip.startedAt!,
    now,
    Number(trip.car.pricePerMin),
    Number(trip.car.priceParkingMin)
  );

  await prisma.$transaction([
    prisma.trip.update({
      where: { id },
      data: {
        status: 'completed',
        endedAt: now,
        endLat: trip.car.lastLat,
        endLng: trip.car.lastLng,
        totalCost,
      },
    }),
    prisma.car.update({ where: { id: trip.carId }, data: { status: 'available' } }),
    prisma.$executeRaw`UPDATE users SET balance = GREATEST(0, balance - ${totalCost}) WHERE id = ${trip.userId}`,
    prisma.transaction.create({
      data: {
        userId: trip.userId,
        tripId: trip.id,
        type: 'trip_charge',
        amount: totalCost,
        paymentMethod: 'balance',
        status: 'completed',
      },
    }),
  ]);

  broadcastCarStatus(trip.carId, 'available');

  return NextResponse.json({ data: { id, status: 'completed', totalCost, lockFailed } });
});
