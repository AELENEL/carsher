import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '@/api/client';
import { useAuthStore } from '@/stores/auth';
import type { User } from '@carssharekg/shared-types';
import styles from './LoginPage.module.css';

type Step = 'phone' | 'otp';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUser } = useAuthStore();
  const navigate = useNavigate();

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setStep('otp');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ accessToken: string; user: User }>(
        '/auth/verify-otp',
        { method: 'POST', body: JSON.stringify({ phone, code }) }
      );
      setUser(res.user, res.accessToken);
      navigate(res.user.status === 'verified' ? '/' : '/verify');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>CarsshareKg</h1>
      <p className={styles.subtitle}>Вход в аккаунт</p>

      {step === 'phone' ? (
        <form onSubmit={handleSendOtp}>
          <label className={styles.label}>Номер телефона</label>
          <input
            className={styles.input}
            type="tel"
            placeholder="+996555123456"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          {error && <p className={styles.error}>{error}</p>}
          <button className={styles.btnPrimary} type="submit" disabled={loading}>
            {loading ? 'Отправка...' : 'Получить код'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <p className={styles.hint}>Код отправлен на {phone}</p>
          <input
            className={styles.inputOtp}
            type="text"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            required
          />
          {error && <p className={styles.error}>{error}</p>}
          <button className={styles.btnPrimary} type="submit" disabled={loading}>
            {loading ? 'Проверка...' : 'Войти'}
          </button>
          <button className={styles.btnSecondary} type="button" onClick={() => setStep('phone')}>
            Изменить номер
          </button>
        </form>
      )}
    </div>
  );
}
