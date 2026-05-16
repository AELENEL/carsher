import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { broadcastCarPosition } from '@/lib/socket';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-iot-secret');
  if (secret !== process.env.IOT_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { deviceId: string; lat: number; lng: number; speed: number; ts: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const car = await prisma.car.findUnique({ where: { iotDeviceId: body.deviceId } });
  if (!car) return NextResponse.json({ ok: false });

  await prisma.$transaction([
    prisma.car.update({
      where: { id: car.id },
      data: { lastLat: body.lat, lastLng: body.lng },
    }),
    prisma.gpsEvent.create({
      data: {
        carId: car.id,
        lat: body.lat,
        lng: body.lng,
        speedKmh: Math.round(body.speed),
        recordedAt: new Date(body.ts),
      },
    }),
  ]);

  broadcastCarPosition({
    carId: car.id,
    lat: body.lat,
    lng: body.lng,
    speedKmh: Math.round(body.speed),
    recordedAt: new Date(body.ts).toISOString(),
  });

  return NextResponse.json({ ok: true });
}
