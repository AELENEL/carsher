// apps/client-app/src/components/TripPanel.tsx
import { useState, useEffect } from 'react';
import { apiFetch } from '@/api/client';
import { useTripStore } from '@/stores/trip';
import type { Car, Trip } from '@carssharekg/shared-types';
import TripEndModal from './TripEndModal';
import styles from './TripPanel.module.css';

interface Props {
  trip: Trip;
  car: Car;
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const STATUS_LABELS: Record<string, string> = {
  reserved: 'Забронировано',
  active: 'Едем',
  parking: 'Парковка',
};

const STATUS_COLORS: Record<string, string> = {
  reserved: '#f59e0b',
  active: '#22c55e',
  parking: '#3b82f6',
};

export default function TripPanel({ trip, car }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [endedTrip, setEndedTrip] = useState<Trip | null>(null);
  const { setActiveTrip, clearActiveTrip } = useTripStore();

  useEffect(() => {
    const base = trip.startedAt ?? trip.reservedAt;
    if (!base) return;
    const origin = new Date(base).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - origin) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [trip.startedAt, trip.reservedAt]);

  const estimatedCost = trip.startedAt
    ? Math.round((elapsed / 60) * car.pricePerMin)
    : 0;

  async function handleStart() {
    setLoading(true);
    try {
      const updated = await apiFetch<Trip>(`/trips/${trip.id}/start`, { method: 'POST' });
      setActiveTrip(updated, car);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleEnd() {
    setLoading(true);
    try {
      const ended = await apiFetch<Trip>(`/trips/${trip.id}/end`, { method: 'POST' });
      setEndedTrip(ended);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className={styles.panel}>
        <div className={styles.handle} />
        <div className={styles.header}>
          <span className={styles.status} style={{ color: STATUS_COLORS[trip.status] ?? '#888' }}>
            ● {STATUS_LABELS[trip.status] ?? trip.status}
          </span>
          <span className={styles.timer}>{formatDuration(elapsed)}</span>
        </div>
        <p className={styles.carName}>{car.model} · {car.plateNumber}</p>
        {trip.startedAt && (
          <p className={styles.cost}>≈ {estimatedCost} сом</p>
        )}
        {error && <p style={{ color: '#ef4444', fontSize: 13, margin: '0 0 8px' }}>{error}</p>}
        {trip.status === 'reserved' && (
          <button className={styles.startBtn} onClick={handleStart} disabled={loading}>
            {loading ? 'Запуск...' : 'Начать поездку'}
          </button>
        )}
        {(trip.status === 'active' || trip.status === 'parking') && (
          <button className={styles.endBtn} onClick={handleEnd} disabled={loading}>
            {loading ? 'Завершение...' : 'Завершить поездку'}
          </button>
        )}
      </div>

      {endedTrip && (
        <TripEndModal trip={endedTrip} car={car} onClose={clearActiveTrip} />
      )}
    </>
  );
}
