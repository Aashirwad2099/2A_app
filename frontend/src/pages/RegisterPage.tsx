import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  registerStart,
  registerUsername,
  registerVerifyOtp,
} from '../api/authMatches';
import { useAuth } from '../context/AuthContext';
import styles from './Auth.module.css';

type Step = 'credentials' | 'username' | 'otp';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [username, setUsername] = useState('');
  const [otp, setOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onCredentials(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await registerStart({
        email: email.trim(),
        password,
        confirmPassword,
        referralCode: referralCode.trim() || undefined,
      });
      setRegistrationToken(result.registrationToken);
      setInfo(result.message);
      setStep('username');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  async function onUsername(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await registerUsername(registrationToken, username.trim());
      setInfo('OTP sent to your email. Check your inbox.');
      setStep('otp');
      void result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not set username');
    } finally {
      setLoading(false);
    }
  }

  async function onOtp(e: FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await registerVerifyOtp(registrationToken, otp.trim());
      setSession(result.user, result.accessToken);
      navigate('/home', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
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
        <p className={styles.brandSub}>Create your account</p>
      </div>

      <section className={styles.card}>
        <div className={styles.step}>Step: {step}</div>
        <h2 className={styles.title}>Register</h2>
        <p className={styles.sub}>Email → username → email OTP.</p>
        {error ? <div className="error-banner">{error}</div> : null}
        {info ? <div className="success-banner">{info}</div> : null}

        {step === 'credentials' ? (
          <form className={styles.form} onSubmit={onCredentials}>
            <label className={styles.label}>
              Email
              <input className={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className={styles.label}>
              Password
              <input className={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </label>
            <label className={styles.label}>
              Confirm password
              <input className={styles.input} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
            </label>
            <label className={styles.label}>
              Referral code (optional)
              <input className={styles.input} value={referralCode} onChange={(e) => setReferralCode(e.target.value)} />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Saving…' : 'Continue'}
            </button>
          </form>
        ) : null}

        {step === 'username' ? (
          <form className={styles.form} onSubmit={onUsername}>
            <label className={styles.label}>
              Username
              <input className={styles.input} value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Sending OTP…' : 'Send email OTP'}
            </button>
          </form>
        ) : null}

        {step === 'otp' ? (
          <form className={styles.form} onSubmit={onOtp}>
            <label className={styles.label}>
              Email OTP
              <input className={styles.input} value={otp} onChange={(e) => setOtp(e.target.value)} required pattern="\d{6}" inputMode="numeric" />
            </label>
            <button className={styles.submit} disabled={loading} type="submit">
              {loading ? 'Verifying…' : 'Verify & create account'}
            </button>
          </form>
        ) : null}

        <div className={styles.links}>
          <Link to="/login">Already have an account?</Link>
        </div>
      </section>
    </div>
  );
}
