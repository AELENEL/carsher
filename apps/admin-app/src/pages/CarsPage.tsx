import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { Car } from '@carssharekg/shared-types';
import CarFormModal from '@/components/CarFormModal';
import styles from './CarsPage.module.css';

const STATUS_LABELS: Record<string, string> = {
  available: 'Доступна',
  reserved: 'Забронирована',
  active: 'В поездке',
  maintenance: 'ТО',
  offline: 'Оффлайн',
};

const STATUS_COLORS: Record<string, string> = {
  available: '#22c55e',
  reserved: '#f59e0b',
  active: '#f59e0b',
  maintenance: '#ef4444',
  offline: '#ef4444',
};

export default function CarsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [toggleError, setToggleError] = useState('');

  const { data: cars = [] } = useQuery({
    queryKey: ['admin', 'cars'],
    queryFn: () => apiFetch<Car[]>('/admin/cars'),
  });

  async function toggleMaintenance(car: Car) {
    setToggleError('');
    const next = car.status === 'maintenance' ? 'available' : 'maintenance';
    try {
      await apiFetch(`/admin/cars/${car.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      queryClient.invalidateQueries({ queryKey: ['admin', 'cars'] });
    } catch (err) {
      setToggleError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleFormSuccess() {
    setShowForm(false);
    queryClient.invalidateQueries({ queryKey: ['admin', 'cars'] });
  }

  return (
    <div>
      <div className={styles.header}>
        <h2 className={styles.pageTitle}>Автомобили</h2>
        <button className={styles.addBtn} onClick={() => setShowForm(true)}>+ Добавить</button>
      </div>

      {toggleError && <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>{toggleError}</p>}

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Номер</th>
            <th>Модель</th>
            <th>Год</th>
            <th>Топливо</th>
            <th>с/мин</th>
            <th>Статус</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {cars.map((car) => (
            <tr key={car.id}>
              <td>{car.plateNumber}</td>
              <td>{car.model}</td>
              <td>{car.year}</td>
              <td>
                <div className={styles.fuelBar}>
                  <div
                    className={styles.fuelFill}
                    style={{
                      width: `${car.fuelLevel}%`,
                      background: car.fuelLevel < 20 ? '#ef4444' : '#22c55e',
                    }}
                  />
                </div>
                <span className={styles.fuelText}>{car.fuelLevel}%</span>
              </td>
              <td>{car.pricePerMin}</td>
              <td>
                <span
                  className={styles.statusBadge}
                  style={{
                    color: STATUS_COLORS[car.status] ?? '#888',
                    borderColor: `${STATUS_COLORS[car.status] ?? '#888'}44`,
                  }}
                >
                  {STATUS_LABELS[car.status] ?? car.status}
                </span>
              </td>
              <td>
                <button
                  className={styles.actionBtn}
                  onClick={() => toggleMaintenance(car)}
                  disabled={car.status === 'active' || car.status === 'reserved'}
                >
                  {car.status === 'maintenance' ? '✓ Снять ТО' : 'ТО'}
                </button>
              </td>
            </tr>
          ))}
          {cars.length === 0 && (
            <tr>
              <td colSpan={7} className={styles.empty}>Автомобилей нет</td>
            </tr>
          )}
        </tbody>
      </table>

      {showForm && (
        <CarFormModal onClose={() => setShowForm(false)} onSuccess={handleFormSuccess} />
      )}
    </div>
  );
}
