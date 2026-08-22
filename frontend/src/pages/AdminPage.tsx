import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  createAdminContest,
  creditDepositWallet,
  fetchAdminContests,
  fetchAdminWithdrawals,
  fetchReferralRates,
  updateAdminContest,
  updateAdminContestStatus,
  updateWithdrawalStatus,
  upsertReferralRate,
} from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import type { ContestTemplate, ContestType, ReferralRate, Withdrawal } from '../types/api';
import styles from './Feature.module.css';

type Tab = 'contests' | 'referrals' | 'withdrawals' | 'credit';

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('contests');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [contests, setContests] = useState<ContestTemplate[]>([]);
  const [rates, setRates] = useState<ReferralRate[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);

  const [newType, setNewType] = useState<ContestType>('H2H');
  const [entryFee, setEntryFee] = useState('6');
  const [winningPrize, setWinningPrize] = useState('10');
  const [description, setDescription] = useState('');
  const [allowMultipleTeams, setAllowMultipleTeams] = useState(false);

  const [refCode, setRefCode] = useState('');
  const [refPercent, setRefPercent] = useState('10');

  const [creditUserId, setCreditUserId] = useState('');
  const [creditAmount, setCreditAmount] = useState('100');

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    (async () => {
      try {
        setError(null);
        if (tab === 'contests') {
          const list = await fetchAdminContests();
          if (alive) setContests(list);
        }
        if (tab === 'referrals') {
          const list = await fetchReferralRates();
          if (alive) setRates(list);
        }
        if (tab === 'withdrawals') {
          const list = await fetchAdminWithdrawals();
          if (alive) setWithdrawals(list);
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load admin data');
      }
    })();
    return () => {
      alive = false;
    };
  }, [tab, isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/home" replace />;
  }

  async function onCreateContest(e: FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      setInfo(null);
      await createAdminContest({
        type: newType,
        entryFee: Number(entryFee),
        winningPrize: Number(winningPrize),
        description: description.trim() || undefined,
        allowMultipleTeams,
      });
      setInfo('Contest created');
      setAllowMultipleTeams(false);
      setContests(await fetchAdminContests());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setBusy(false);
    }
  }

  async function toggleContest(c: ContestTemplate) {
    try {
      setBusy(true);
      await updateAdminContestStatus(c.id, !c.isActive);
      setContests(await fetchAdminContests());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusy(false);
    }
  }

  async function toggleMultiTeam(c: ContestTemplate) {
    try {
      setBusy(true);
      await updateAdminContest(c.id, { allowMultipleTeams: !c.allowMultipleTeams });
      setContests(await fetchAdminContests());
      setInfo(
        !c.allowMultipleTeams
          ? 'Multi-team joins enabled for this contest'
          : 'Multi-team joins disabled (one team only)',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  }

  async function saveDescription(c: ContestTemplate, next: string) {
    try {
      setBusy(true);
      await updateAdminContest(c.id, { description: next });
      setContests(await fetchAdminContests());
      setInfo('Description updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  }

  async function onSaveRate(e: FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      await upsertReferralRate({
        referralCode: refCode.trim(),
        commissionPercent: Number(refPercent),
        isActive: true,
      });
      setInfo('Referral rate saved');
      setRates(await fetchReferralRates());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save rate failed');
    } finally {
      setBusy(false);
    }
  }

  async function onCredit(e: FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      await creditDepositWallet({
        userId: creditUserId.trim() || undefined,
        amount: Number(creditAmount),
        note: 'Admin deposit top-up',
      });
      setInfo('Deposit credited');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credit failed');
    } finally {
      setBusy(false);
    }
  }

  async function onWithdrawal(id: string, status: 'approved' | 'rejected') {
    try {
      setBusy(true);
      await updateWithdrawalStatus(id, { status });
      setWithdrawals(await fetchAdminWithdrawals());
      setInfo(`Withdrawal ${status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <section className={styles.panel}>
        <h1 className={styles.title}>Admin</h1>
        <p className={styles.sub}>Contests · referral rates · withdrawals · credit</p>
        <div className={styles.tabs}>
          {(
            [
              ['contests', 'Contests'],
              ['referrals', 'Referrals'],
              ['withdrawals', 'Withdrawals'],
              ['credit', 'Credit'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}
      {info ? <div className="success-banner">{info}</div> : null}

      {tab === 'contests' ? (
        <div className={styles.stack} style={{ marginTop: 12 }}>
          <section className={styles.panel}>
            <h2 className={styles.title} style={{ fontSize: '1rem' }}>
              Create contest
            </h2>
            <form className={styles.form} onSubmit={onCreateContest}>
              <label className={styles.label}>
                Type
                <select
                  className={styles.select}
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as ContestType)}
                >
                  <option value="H2H">H2H</option>
                  <option value="H3H">H3H</option>
                  <option value="H4H">H4H</option>
                </select>
              </label>
              <label className={styles.label}>
                Entry fee
                <input
                  className={styles.input}
                  type="number"
                  value={entryFee}
                  onChange={(e) => setEntryFee(e.target.value)}
                />
              </label>
              <label className={styles.label}>
                Winning prize
                <input
                  className={styles.input}
                  type="number"
                  value={winningPrize}
                  onChange={(e) => setWinningPrize(e.target.value)}
                />
              </label>
              <label className={styles.label}>
                Description
                <input
                  className={styles.input}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <label className={styles.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={allowMultipleTeams}
                  onChange={(e) => setAllowMultipleTeams(e.target.checked)}
                />
                Allow multiple teams per user
              </label>
              <button className={styles.btn} type="submit" disabled={busy}>
                Create
              </button>
            </form>
          </section>

          {contests.map((c) => (
            <article key={c.id} className={styles.card}>
              <div className={styles.cardHead}>
                <strong>
                  {c.type} · {money(c.entryFee)} → {money(c.winningPrize)}
                </strong>
                <span className={c.isActive ? styles.badgeGreen : styles.badgeRed}>
                  {c.isActive ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className={styles.muted}>{c.description}</div>
              <div className={styles.row}>
                <span className={styles.muted}>Teams per user</span>
                <strong>{c.allowMultipleTeams ? 'Multiple allowed' : 'One team only'}</strong>
              </div>
              <label className={styles.label}>
                Edit description
                <input
                  className={styles.input}
                  defaultValue={c.description}
                  onBlur={(e) => {
                    if (e.target.value !== c.description) {
                      void saveDescription(c, e.target.value);
                    }
                  }}
                />
              </label>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  disabled={busy}
                  onClick={() => void toggleMultiTeam(c)}
                >
                  {c.allowMultipleTeams ? 'Lock to 1 team' : 'Allow multi-team'}
                </button>
                <button
                  type="button"
                  className={c.isActive ? styles.btnDanger : styles.btn}
                  disabled={busy}
                  onClick={() => void toggleContest(c)}
                >
                  Turn {c.isActive ? 'off' : 'on'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {tab === 'referrals' ? (
        <div className={styles.stack} style={{ marginTop: 12 }}>
          <section className={styles.panel}>
            <form className={styles.form} onSubmit={onSaveRate}>
              <label className={styles.label}>
                Referral code
                <input
                  className={styles.input}
                  value={refCode}
                  onChange={(e) => setRefCode(e.target.value)}
                  required
                />
              </label>
              <label className={styles.label}>
                Commission % of rake
                <input
                  className={styles.input}
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={refPercent}
                  onChange={(e) => setRefPercent(e.target.value)}
                />
              </label>
              <button className={styles.btn} type="submit" disabled={busy}>
                Save rate
              </button>
            </form>
          </section>
          {rates.map((r) => (
            <div key={r.id} className={styles.listItem}>
              <div className={styles.row}>
                <strong>{r.referralCode}</strong>
                <span>{r.commissionPercent}%</span>
              </div>
              <div className={styles.muted}>{r.isActive ? 'Active' : 'Inactive'}</div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'withdrawals' ? (
        <div className={styles.stack} style={{ marginTop: 12 }}>
          {withdrawals.length === 0 ? <div className={styles.empty}>No withdrawals</div> : null}
          {withdrawals.map((w) => (
            <article key={w.id} className={styles.card}>
              <div className={styles.row}>
                <strong>
                  {money(w.amount)} · {w.walletType}
                </strong>
                <span className={styles.badge}>{w.status}</span>
              </div>
              <div className={styles.muted}>{w.createdAt}</div>
              {w.status === 'pending' ? (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.btn}
                    disabled={busy}
                    onClick={() => void onWithdrawal(w.id, 'approved')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className={styles.btnDanger}
                    disabled={busy}
                    onClick={() => void onWithdrawal(w.id, 'rejected')}
                  >
                    Reject
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {tab === 'credit' ? (
        <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 12 }}>
          <form className={styles.form} onSubmit={onCredit}>
            <label className={styles.label}>
              User ID (optional — defaults to you)
              <input
                className={styles.input}
                value={creditUserId}
                onChange={(e) => setCreditUserId(e.target.value)}
                placeholder="uuid"
              />
            </label>
            <label className={styles.label}>
              Amount
              <input
                className={styles.input}
                type="number"
                min={1}
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
              />
            </label>
            <button className={styles.btn} type="submit" disabled={busy}>
              Credit deposit
            </button>
          </form>
        </section>
      ) : null}
    </AppShell>
  );
}
