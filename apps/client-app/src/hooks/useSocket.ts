import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { GpsPosition } from '@carssharekg/shared-types';

let socket: Socket | null = null;

export function useCarPositions(onPosition: (pos: GpsPosition) => void) {
  const callbackRef = useRef(onPosition);
  callbackRef.current = onPosition;

  useEffect(() => {
    if (!socket) {
      socket = io('http://localhost:3001', { withCredentials: true });
    }

    const handler = (pos: GpsPosition) => callbackRef.current(pos);
    socket.on('car:position', handler);

    return () => {
      socket?.off('car:position', handler);
    };
  }, []);
}

export function useCarStatus(onStatus: (data: { carId: string; status: string }) => void) {
  const callbackRef = useRef(onStatus);
  callbackRef.current = onStatus;

  useEffect(() => {
    if (!socket) {
      socket = io('http://localhost:3001', { withCredentials: true });
    }

    const handler = (data: { carId: string; status: string }) => callbackRef.current(data);
    socket.on('car:status', handler);

    return () => {
      socket?.off('car:status', handler);
    };
  }, []);
}
