// apps/client-app/src/components/TopUpModal.tsx
import { useState } from 'react';
import { apiFetch } from '@/api/client';
import type { PaymentMethod } from '@carssharekg/shared-types';
import styles from './TopUpModal.module.css';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'mbank', label: 'MBank' },
  { value: 'odengi', label: 'О!Деньги' },
  { value: 'elsom', label: 'Элсом' },
  { value: 'card', label: 'Карта' },
];

export default function TopUpModal({ onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('mbank');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num < 50) { setError('Минимум 50 сом'); return; }
    setLoading(true);
    setError('');
    try {
      await apiFetch('/payments/topup', {
        method: 'POST',
        body: JSON.stringify({ amount: num, method }),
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
      <div className={styles.sheet}>
        <div className={styles.handle} />
        <h2 className={styles.title}>Пополнить кошелёк</h2>

        <form onSubmit={handleSubmit}>
          <label className={styles.label}>Сумма (сом)</label>
          <input
            className={styles.input}
            type="number"
            placeholder="500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="50"
            autoFocus
            required
          />

          <label className={styles.label}>Способ оплаты</label>
          <div className={styles.methods}>
            {METHODS.map((m) => (
              <button
                key={m.value}
                type="button"
                className={[styles.methodBtn, method === m.value && styles.selected].filter(Boolean).join(' ')}
                onClick={() => setMethod(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button className={styles.submitBtn} type="submit" disabled={loading}>
            {loading ? 'Отправка...' : 'Пополнить'}
          </button>
          <button className={styles.cancelBtn} type="button" onClick={onClose}>
            Отмена
          </button>
        </form>
      </div>
    </div>
  );
}
