// apps/client-app/src/components/LeafletMap.tsx
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Car, GpsPosition } from '@carssharekg/shared-types';
import { useCarPositions } from '@/hooks/useSocket';
import styles from './LeafletMap.module.css';

interface Props {
  cars: Car[];
  activeCar: Car | null;
  onSelectCar: (car: Car) => void;
}

const BISHKEK: L.LatLngExpression = [42.87, 74.59];

export default function LeafletMap({ cars, activeCar, onSelectCar }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const carsDataRef = useRef<Map<string, Car>>(new Map());
  const onSelectCarRef = useRef(onSelectCar);
  onSelectCarRef.current = onSelectCar;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    mapRef.current = L.map(containerRef.current).setView(BISHKEK, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(mapRef.current);
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const carIds = new Set(cars.map((c) => c.id));

    markersRef.current.forEach((marker, id) => {
      if (!carIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
        carsDataRef.current.delete(id);
      }
    });

    cars.forEach((car) => {
      carsDataRef.current.set(car.id, car);
      const color = car.id === activeCar?.id ? '#f59e0b'
        : car.status === 'available' ? '#3b82f6'
        : '#444';

      const existing = markersRef.current.get(car.id);
      if (existing) {
        existing.setLatLng([car.lastLat, car.lastLng]);
        existing.setStyle({ fillColor: color });
      } else {
        const marker = L.circleMarker([car.lastLat, car.lastLng], {
          radius: 14,
          fillColor: color,
          color: '#fff',
          weight: 2,
          fillOpacity: 0.9,
        })
          .bindTooltip(`${car.model} · ${car.plateNumber}`)
          .addTo(map);

        marker.on('click', () => {
          const current = carsDataRef.current.get(car.id);
          if (current?.status === 'available') onSelectCarRef.current(current);
        });

        markersRef.current.set(car.id, marker);
      }
    });
  }, [cars, activeCar]);

  useCarPositions((pos: GpsPosition) => {
    const marker = markersRef.current.get(pos.carId);
    marker?.setLatLng([pos.lat, pos.lng]);
  });

  return <div ref={containerRef} className={styles.map} />;
}
