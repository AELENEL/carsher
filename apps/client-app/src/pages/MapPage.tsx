// apps/client-app/src/pages/MapPage.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { useTripStore } from '@/stores/trip';
import LeafletMap from '@/components/LeafletMap';
import CarBottomSheet from '@/components/CarBottomSheet';
import TripPanel from '@/components/TripPanel';
import type { Car } from '@carssharekg/shared-types';
import styles from './MapPage.module.css';

export default function MapPage() {
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const { activeTrip, activeCar } = useTripStore();

  const { data: cars = [] } = useQuery({
    queryKey: ['cars'],
    queryFn: () => apiFetch<Car[]>('/cars'),
    refetchInterval: 30_000,
  });

  function handleSelectCar(car: Car) {
    if (activeTrip) return;
    setSelectedCar(car);
  }

  return (
    <div className={styles.root}>
      <LeafletMap cars={cars} onSelectCar={handleSelectCar} activeCar={activeCar} />

      {!activeTrip && selectedCar && (
        <CarBottomSheet car={selectedCar} onClose={() => setSelectedCar(null)} />
      )}

      {activeTrip && activeCar && (
        <TripPanel trip={activeTrip} car={activeCar} />
      )}
    </div>
  );
}
