// apps/client-app/src/components/CarBottomSheet.tsx
import { useState, useEffect } from 'react';
import { apiFetch } from '@/api/client';
import { useTripStore } from '@/stores/trip';
import type { Car, Trip } from '@carssharekg/shared-types';
import styles from './CarBottomSheet.module.css';

interface Props {
  car: Car;
  onClose: () => void;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function CarBottomSheet({ car, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const { setActiveTrip } = useTripStore();

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {}
    );
  }, []);

  const distanceKm = userCoords
    ? haversineKm(userCoords.lat, userCoords.lng, car.lastLat, car.lastLng)
    : null;

  async function handleBook() {
    setLoading(true);
    setError('');
    try {
      const trip = await apiFetch<Trip>('/trips', {
        method: 'POST',
        body: JSON.stringify({ carId: car.id }),
      });
      setActiveTrip(trip, car);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.sheet}>
        <div className={styles.handle} />
        <h3 className={styles.title}>{car.model} {car.year}</h3>
        <p className={styles.plate}>{car.plateNumber}</p>

        <div className={styles.meta}>
          <span>⛽ {car.fuelLevel}%</span>
          {distanceKm !== null && (
            <span>
              📍 {distanceKm < 1
                ? `${Math.round(distanceKm * 1000)} м`
                : `${distanceKm.toFixed(1)} км`}
            </span>
          )}
        </div>

        <div className={styles.prices}>
          <div className={styles.priceChip}>{car.pricePerMin} с/мин</div>
          <div className={styles.priceChip}>{car.priceParkingMin} с/парк</div>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <button className={styles.bookBtn} onClick={handleBook} disabled={loading}>
          {loading ? 'Бронирование...' : 'Забронировать'}
        </button>
      </div>
    </>
  );
}
