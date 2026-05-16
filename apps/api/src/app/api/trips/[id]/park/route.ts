import { NextResponse } from 'next/server';
import { withAuth, AuthedRequest, RouteContext } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { lockCar } from '@/lib/iot';
import { broadcastCarStatus } from '@/lib/socket';
import type { ApiError } from '@carssharekg/shared-types';

export const PUT = withAuth(async (req: AuthedRequest, ctx?: RouteContext): Promise<NextResponse> => {
  const { id } = await ctx!.params;

  const trip = await prisma.trip.findFirst({
    where: { id, userId: req.user.userId, status: 'active' },
    include: { car: true },
  });

  if (!trip) {
    return NextResponse.json<ApiError>(
      { error: 'Активная поездка не найдена', code: 'NOT_FOUND' },
      { status: 404 }
    );
  }

  try {
    await lockCar(trip.car.iotDeviceId);
  } catch {
    return NextResponse.json<ApiError>(
      { error: 'Не удалось заблокировать машину', code: 'IOT_COMMAND_FAILED' },
      { status: 502 }
    );
  }

  await prisma.trip.update({ where: { id }, data: { status: 'parking' } });
  broadcastCarStatus(trip.carId, 'parking');

  return NextResponse.json({ data: { id, status: 'parking' } });
});
