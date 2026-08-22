import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api/authMatches';
import { useAuth } from '../context/AuthContext';
import styles from './Auth.module.css';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await login(email.trim(), password);
      setSession(result.user, result.accessToken);
      navigate('/home', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.brandBlock}>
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
        <h1 className={styles.brandTitle}>
          Cover<span>Drive</span>
        </h1>
        <p className={styles.brandSub}>Pick your XI. Own the middle overs.</p>
      </div>

      <section className={styles.card}>
        <h2 className={styles.title}>Welcome back</h2>
        <p className={styles.sub}>Sign in to join contests and track live points.</p>
        {error ? <div className="error-banner">{error}</div> : null}
        <form className={styles.form} onSubmit={onSubmit}>
          <label className={styles.label}>
            Email
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label className={styles.label}>
            Password
            <input
              className={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <button className={styles.submit} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Continue'}
          </button>
        </form>
        <div className={styles.links}>
          <Link to="/forgot-password">Forgot password?</Link>
          <Link to="/register">Create account</Link>
        </div>
      </section>
    </div>
  );
}
