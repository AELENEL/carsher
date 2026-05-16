import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { Verification } from '@carssharekg/shared-types';
import styles from './SidebarLayout.module.css';

export default function SidebarLayout() {
  const { data: verifications = [] } = useQuery({
    queryKey: ['admin', 'verifications'],
    queryFn: () => apiFetch<Verification[]>('/admin/verifications'),
    refetchInterval: 30_000,
  });

  const pendingCount = verifications.filter((v) => v.status === 'pending').length;

  return (
    <div className={styles.root}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>CarsAdmin</div>
        <nav className={styles.nav}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => [styles.link, isActive ? styles.active : ''].join(' ')}
          >
            <span>✅</span>
            <span>Верификации</span>
            {pendingCount > 0 && <span className={styles.badge}>{pendingCount}</span>}
          </NavLink>
          <NavLink
            to="/cars"
            className={({ isActive }) => [styles.link, isActive ? styles.active : ''].join(' ')}
          >
            <span>🚗</span>
            <span>Автомобили</span>
          </NavLink>
          <NavLink
            to="/transactions"
            className={({ isActive }) => [styles.link, isActive ? styles.active : ''].join(' ')}
          >
            <span>💳</span>
            <span>Транзакции</span>
          </NavLink>
        </nav>
      </aside>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
