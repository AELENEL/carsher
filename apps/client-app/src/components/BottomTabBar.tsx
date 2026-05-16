import { NavLink } from 'react-router-dom';
import styles from './BottomTabBar.module.css';

const TABS = [
  { to: '/', label: 'Карта', icon: '🗺', end: true },
  { to: '/wallet', label: 'Кошелёк', icon: '💳', end: false },
  { to: '/profile', label: 'Профиль', icon: '👤', end: false },
] as const;

export default function BottomTabBar() {
  return (
    <nav className={styles.bar}>
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            [styles.tab, isActive && styles.active].filter(Boolean).join(' ')
          }
        >
          <span className={styles.icon}>{tab.icon}</span>
          <span className={styles.label}>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
