import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './BottomNav.module.css';

export function BottomNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <nav className={styles.nav} aria-label="Main">
      <NavLink
        to="/home"
        className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        Home
      </NavLink>
      <NavLink
        to="/my-contests"
        className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M8 7h13M8 12h13M8 17h13"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M3 7h.01M3 12h.01M3 17h.01"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        Contests
      </NavLink>
      <NavLink
        to="/wallet"
        className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="3" y="6" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" />
        </svg>
        Wallet
      </NavLink>
      <NavLink
        to="/profile"
        className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        Profile
      </NavLink>
      {isAdmin ? (
        <NavLink
          to="/admin"
          className={({ isActive }) => `${styles.item} ${isActive ? styles.active : ''}`}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M12 3 4 7v5c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V7l-8-4Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          Admin
        </NavLink>
      ) : null}
    </nav>
  );
}
