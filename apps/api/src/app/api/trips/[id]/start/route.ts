import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest, RouteContext } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { unlockCar } from '@/lib/iot';
import { broadcastCarStatus } from '@/lib/socket';
import type { ApiError } from '@carssharekg/shared-types';

export const PUT = withAuth(async (req: AuthedRequest, ctx?: RouteContext): Promise<NextResponse> => {
  const { id } = await ctx!.params;

  const trip = await prisma.trip.findFirst({
    where: { id, userId: req.user.userId, status: 'reserved' },
    include: { car: true },
  });

  if (!trip) {
    return NextResponse.json<ApiError>(
      { error: 'Поездка не найдена или уже начата', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  try {
    await unlockCar(trip.car.iotDeviceId);
  } catch {
    return NextResponse.json<ApiError>(
      { error: 'Не удалось открыть машину', code: 'IOT_COMMAND_FAILED' },
      { status: 502 }
    );
  }

  const [updatedTrip] = await prisma.$transaction([
    prisma.trip.update({
      where: { id },
      data: { status: 'active', startedAt: new Date(), startLat: trip.car.lastLat, startLng: trip.car.lastLng },
    }),
    prisma.car.update({ where: { id: trip.carId }, data: { status: 'active' } }),
  ]);

  broadcastCarStatus(trip.carId, 'active');

  return NextResponse.json({ data: { id: updatedTrip.id, status: updatedTrip.status } });
});
