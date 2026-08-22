import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  forgotPassword,
  forgotPasswordVerifyOtp,
  resetPassword,
} from '../api/authMatches';
import styles from './Auth.module.css';

type Step = 'email' | 'otp' | 'reset';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await forgotPassword(email.trim());
      setResetToken(result.resetToken);
      setInfo('If an account exists, an OTP was emailed to you.');
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  async function onOtp(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await forgotPasswordVerifyOtp(resetToken, otp.trim());
      setInfo(result.message);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  }

  async function onReset(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      await resetPassword(resetToken, password, confirmPassword);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.brandBlock}>
        <h1 className={styles.brandTitle}>
          Cover<span>Drive</span>
        </h1>
        <p className={styles.brandSub}>Reset your password</p>
      </div>

      <section className={styles.card}>
        <div className={styles.step}>Step: {step}</div>
        <h2 className={styles.title}>Forgot password</h2>
        <p className={styles.sub}>Verify email OTP, then set a new password.</p>
        {error ? <div className="error-banner">{error}</div> : null}
        {info ? <div className="success-banner">{info}</div> : null}

        {step === 'email' ? (
          <form className={styles.form} onSubmit={onEmail}>
            <label className={styles.label}>
              Email
              <input className={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        ) : null}

        {step === 'otp' ? (
          <form className={styles.form} onSubmit={onOtp}>
            <label className={styles.label}>
              OTP
              <input className={styles.input} value={otp} onChange={(e) => setOtp(e.target.value)} required pattern="\d{6}" inputMode="numeric" />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Verifying…' : 'Verify OTP'}
            </button>
          </form>
        ) : null}

        {step === 'reset' ? (
          <form className={styles.form} onSubmit={onReset}>
            <label className={styles.label}>
              New password
              <input className={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </label>
            <label className={styles.label}>
              Confirm password
              <input className={styles.input} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Saving…' : 'Reset password'}
            </button>
          </form>
        ) : null}

        <div className={styles.links}>
          <Link to="/login">Back to login</Link>
        </div>
      </section>
    </div>
  );
}
