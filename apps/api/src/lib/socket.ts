import { Server } from 'socket.io';
import type { GpsPosition } from '@carssharekg/shared-types';

const globalForIo = globalThis as unknown as { io: Server };

export function getSocketServer(): Server {
  if (!globalForIo.io) {
    globalForIo.io = new Server({
      cors: {
        origin: [process.env.CLIENT_URL!, process.env.ADMIN_URL!],
        credentials: true,
      },
    });
  }
  return globalForIo.io;
}

export function broadcastCarPosition(position: GpsPosition): void {
  const io = getSocketServer();
  io.emit('car:position', position);
}

export function broadcastCarStatus(carId: string, status: string): void {
  const io = getSocketServer();
  io.emit('car:status', { carId, status });
}
