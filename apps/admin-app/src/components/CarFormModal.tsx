import { useState } from 'react';
import { apiFetch } from '@/api/client';
import styles from './CarFormModal.module.css';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

interface CarForm {
  plateNumber: string;
  model: string;
  year: number;
  color: string;
  iotDeviceId: string;
  pricePerMin: number;
  priceParkingMin: number;
}

export default function CarFormModal({ onClose, onSuccess }: Props) {
  const [form, setForm] = useState<CarForm>({
    plateNumber: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    iotDeviceId: '',
    pricePerMin: 5,
    priceParkingMin: 2,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function update<K extends keyof CarForm>(field: K, value: CarForm[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiFetch('/admin/cars', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3 className={styles.title}>Добавить автомобиль</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Гос. номер</label>
            <input className={styles.input} placeholder="A 001 BC" value={form.plateNumber}
              onChange={(e) => update('plateNumber', e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Модель</label>
            <input className={styles.input} placeholder="Toyota Camry" value={form.model}
              onChange={(e) => update('model', e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Цвет</label>
            <input className={styles.input} placeholder="Белый" value={form.color}
              onChange={(e) => update('color', e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>ID IoT устройства</label>
            <input className={styles.input} placeholder="device-001" value={form.iotDeviceId}
              onChange={(e) => update('iotDeviceId', e.target.value)} required />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Год</label>
              <input className={styles.input} type="number" value={form.year} min="2000" max="2030"
                onChange={(e) => update('year', Number(e.target.value))} required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>с/мин</label>
              <input className={styles.input} type="number" value={form.pricePerMin} min="1"
                onChange={(e) => update('pricePerMin', Number(e.target.value))} required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>с/парк</label>
              <input className={styles.input} type="number" value={form.priceParkingMin} min="1"
                onChange={(e) => update('priceParkingMin', Number(e.target.value))} required />
            </div>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button className={styles.submitBtn} type="submit" disabled={loading}>
            {loading ? 'Создание...' : 'Добавить'}
          </button>
        </form>
      </div>
    </div>
  );
}
