// apps/client-app/src/components/TripEndModal.tsx
import type { Car, Trip } from '@carssharekg/shared-types';
import styles from './TripEndModal.module.css';

interface Props {
  trip: Trip;
  car: Car;
  onClose: () => void;
}

function formatDuration(startedAt: string, endedAt: string) {
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  if (isNaN(start) || isNaN(end)) return '—';
  const ms = end - start;
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m} мин ${s} с`;
}

export default function TripEndModal({ trip, car, onClose }: Props) {
  const duration =
    trip.startedAt && trip.endedAt
      ? formatDuration(trip.startedAt, trip.endedAt)
      : '—';

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.icon}>✓</div>
        <h2 className={styles.title}>Поездка завершена</h2>
        <p className={styles.sub}>{car.model} · {car.plateNumber}</p>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Время</span>
            <span className={styles.statValue}>{duration}</span>
          </div>
          {trip.distanceKm != null && (
            <div className={styles.stat}>
              <span className={styles.statLabel}>Расстояние</span>
              <span className={styles.statValue}>{trip.distanceKm.toFixed(1)} км</span>
            </div>
          )}
          <div className={styles.stat}>
            <span className={styles.statLabel}>Итого</span>
            <span className={styles.statValue}>{trip.totalCost ?? 0} сом</span>
          </div>
        </div>

        <button className={styles.closeBtn} onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
}
