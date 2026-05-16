import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import BottomTabBar from './BottomTabBar';
import styles from './ProtectedLayout.module.css';

export default function ProtectedLayout() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className={styles.root}>
      <div className={styles.content}>
        <Outlet />
      </div>
      <BottomTabBar />
    </div>
  );
}
