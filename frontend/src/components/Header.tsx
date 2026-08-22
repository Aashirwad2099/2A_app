import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Header.module.css';

export function Header() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  function onLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className={styles.header}>
      <Link to="/home" className={styles.brand}>
        <div className={styles.logo} aria-hidden>
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M7 17L17 7M11 7H17V13"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className={styles.title}>
          Cover<span>Drive</span>
        </div>
      </Link>

      <div className={styles.actions}>
        {user ? (
          <button type="button" className={styles.logoutBtn} onClick={onLogout}>
            Log out
          </button>
        ) : null}
      </div>
    </header>
  );
}
