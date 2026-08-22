import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function onLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppShell>
      <section className={styles.card}>
        <div className={styles.row}>
          <span className={styles.label}>Username</span>
          <span className={styles.value}>@{user?.username}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Email</span>
          <span className={styles.value}>{user?.email}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Role</span>
          <span className={styles.value}>{user?.role}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Referral</span>
          <span className={styles.value}>{user?.referralCode}</span>
        </div>

        <div className={styles.links}>
          <Link className={styles.link} to="/wallet">
            Wallet
          </Link>
          <Link className={styles.link} to="/my-contests">
            My Contests
          </Link>
          {user?.role === 'admin' ? (
            <Link className={styles.link} to="/admin">
              Admin panel
            </Link>
          ) : null}
        </div>

        <button type="button" className={styles.logout} onClick={onLogout}>
          Logout
        </button>
        <p className={styles.hint}>You can also logout from the top-right on any screen.</p>      </section>
    </AppShell>
  );
}
