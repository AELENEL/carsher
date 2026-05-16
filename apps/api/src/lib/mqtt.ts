import mqtt from 'mqtt';
import { prisma } from '@/lib/prisma';
import { broadcastCarPosition, broadcastCarStatus } from '@/lib/socket';

const OFFLINE_TIMEOUT_MS = 5 * 60 * 1000; // 5 минут

let client: mqtt.MqttClient | null = null;
const lastSeen = new Map<string, number>();

export function startMqttListener(): void {
  if (client) return;

  client = mqtt.connect(process.env.MQTT_URL!, {
    clientId: 'carssharekg-api',
    clean: true,
    reconnectPeriod: 5000,
  });

  client.on('connect', () => {
    console.log('[MQTT] Connected to broker');
    client!.subscribe('concox/+/location');
  });

  client.on('message', async (topic, payload) => {
    try {
      // topic: concox/<device_id>/location
      const deviceId = topic.split('/')[1];
      const data = JSON.parse(payload.toString()) as {
        lat: number;
        lng: number;
        speed: number;
        ts: number;
      };

      lastSeen.set(deviceId, Date.now());

      const car = await prisma.car.findUnique({ where: { iotDeviceId: deviceId } });
      if (!car) return;

      // Update last position
      await prisma.car.update({
        where: { id: car.id },
        data: { lastLat: data.lat, lastLng: data.lng },
      });

      // Record GPS event
      await prisma.gpsEvent.create({
        data: {
          carId: car.id,
          lat: data.lat,
          lng: data.lng,
          speedKmh: Math.round(data.speed),
          recordedAt: new Date(data.ts),
        },
      });

      // Broadcast to clients
      broadcastCarPosition({
        carId: car.id,
        lat: data.lat,
        lng: data.lng,
        speedKmh: Math.round(data.speed),
        recordedAt: new Date(data.ts).toISOString(),
      });
    } catch (err) {
      console.error('[MQTT] Error processing message:', (err as Error).message);
    }
  });

  client.on('error', (err) => {
    console.error('[MQTT] Error:', err.message);
  });

  // Heartbeat: mark offline if no data for 5 minutes
  setInterval(async () => {
    const now = Date.now();
    const cars = await prisma.car.findMany({
      where: { status: { not: 'maintenance' } },
      select: { id: true, iotDeviceId: true, status: true },
    });

    for (const car of cars) {
      const seen = lastSeen.get(car.iotDeviceId);
      if (!seen || now - seen > OFFLINE_TIMEOUT_MS) {
        if (car.status !== 'offline') {
          await prisma.car.update({ where: { id: car.id }, data: { status: 'offline' } });
          broadcastCarStatus(car.id, 'offline');
        }
      } else if (car.status === 'offline') {
        await prisma.car.update({ where: { id: car.id }, data: { status: 'available' } });
        broadcastCarStatus(car.id, 'available');
      }
    }
  }, 60_000); // проверка каждую минуту
}
