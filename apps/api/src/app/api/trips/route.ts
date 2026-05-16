import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, AuthedRequest } from '@/middleware/auth';
import { prisma } from '@/lib/prisma';
import { broadcastCarStatus } from '@/lib/socket';
import type { Trip, ApiError } from '@carssharekg/shared-types';

const MIN_BALANCE_MINUTES = 10;

const createSchema = z.object({ carId: z.string().uuid() });

async function createTrip(req: AuthedRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: 'Неверный формат запроса', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: 'Неверные данные', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const { carId } = parsed.data;
  const userId = req.user.userId;

  // Check user is verified
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status !== 'verified') {
    return NextResponse.json<ApiError>(
      { error: 'Требуется верификация', code: 'VERIFICATION_REQUIRED' },
      { status: 403 }
    );
  }

  // Check user has no active trip
  const activeTrip = await prisma.trip.findFirst({
    where: { userId, status: { in: ['reserved', 'active', 'parking'] } },
  });
  if (activeTrip) {
    return NextResponse.json<ApiError>(
      { error: 'У вас уже есть активная поездка', code: 'VALIDATION_ERROR' },
      { status: 409 }
    );
  }

  // Check car is available
  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.status !== 'available') {
    return NextResponse.json<ApiError>(
      { error: 'Машина недоступна', code: 'CAR_UNAVAILABLE' },
      { status: 409 }
    );
  }

  // Check minimum balance
  const minRequired = Number(car.pricePerMin) * MIN_BALANCE_MINUTES;
  if (Number(user.balance) < minRequired) {
    return NextResponse.json<ApiError>(
      { error: `Минимальный баланс: ${minRequired} ₸`, code: 'INSUFFICIENT_BALANCE' },
      { status: 402 }
    );
  }

  // Create trip and reserve car atomically — only if car is still available
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.car.updateMany({
      where: { id: carId, status: 'available' },
      data: { status: 'reserved' },
    });

    if (updated.count === 0) {
      throw new Error('CAR_UNAVAILABLE');
    }

    return tx.trip.create({
      data: { userId, carId, status: 'reserved' },
    });
  });

  broadcastCarStatus(carId, 'reserved');

  const data: Trip = {
    id: result.id,
    userId: result.userId,
    carId: result.carId,
    status: result.status as Trip['status'],
    reservedAt: result.reservedAt.toISOString(),
  };

  return NextResponse.json({ data }, { status: 201 });
}

async function getTrips(req: AuthedRequest): Promise<NextResponse> {
  const trips = await prisma.trip.findMany({
    where: { userId: req.user.userId },
    orderBy: { reservedAt: 'desc' },
    take: 50,
  });

  const data: Trip[] = trips.map((t) => ({
    id: t.id,
    userId: t.userId,
    carId: t.carId,
    status: t.status as Trip['status'],
    reservedAt: t.reservedAt.toISOString(),
    startedAt: t.startedAt?.toISOString(),
    endedAt: t.endedAt?.toISOString(),
    distanceKm: t.distanceKm ? Number(t.distanceKm) : undefined,
    totalCost: t.totalCost ? Number(t.totalCost) : undefined,
  }));

  return NextResponse.json({ data });
}

export const POST = withAuth(createTrip);
export const GET = withAuth(getTrips);
