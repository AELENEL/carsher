// apps/client-app/src/pages/ProfilePage.tsx
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import styles from './ProfilePage.module.css';

const STATUS_LABELS: Record<string, string> = {
  pending: 'На проверке',
  verified: 'Подтверждён',
  blocked: 'Заблокирован',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  verified: '#22c55e',
  blocked: '#ef4444',
};

export default function ProfilePage() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;

  const initials = user.fullName
    .split(' ')
    .map((n) => n[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className={styles.page}>
      <div className={styles.avatar}>{initials || '?'}</div>
      <h2 className={styles.name}>{user.fullName}</h2>
      <p className={styles.phone}>{user.phone}</p>
      <span
        className={styles.badge}
        style={{
          color: STATUS_COLORS[user.status] ?? '#666',
          borderColor: `${STATUS_COLORS[user.status] ?? '#666'}44`,
        }}
      >
        {STATUS_LABELS[user.status] ?? user.status}
      </span>
      {user.status === 'pending' && (
        <button className={styles.verifyBtn} onClick={() => navigate('/verify')}>
          Загрузить документы
        </button>
      )}
      <div className={styles.spacer} />
      <button className={styles.logoutBtn} onClick={handleLogout}>
        Выйти
      </button>
    </div>
  );
}
