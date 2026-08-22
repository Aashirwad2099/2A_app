import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  convertAffiliation,
  fetchMyWithdrawals,
  fetchWallet,
  requestWithdraw,
} from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import type { WalletOverview, Withdrawal } from '../types/api';
import styles from './Feature.module.css';

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function WalletPage() {
  const [data, setData] = useState<WalletOverview | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [convertAmount, setConvertAmount] = useState('10');
  const [withdrawAmount, setWithdrawAmount] = useState('10');
  const [withdrawFrom, setWithdrawFrom] = useState<'winning' | 'affiliation'>('winning');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const [wallet, wd] = await Promise.all([fetchWallet(), fetchMyWithdrawals()]);
    setData(wallet);
    setWithdrawals(wd);
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        await refresh();
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load wallet');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function onConvert(e: FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      setError(null);
      setInfo(null);
      const wallet = await convertAffiliation(Number(convertAmount));
      setData((prev) => (prev ? { ...prev, wallet } : prev));
      setInfo('Affiliation converted to deposit');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Convert failed');
    } finally {
      setBusy(false);
    }
  }

  async function onWithdraw(e: FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      setError(null);
      setInfo(null);
      const result = await requestWithdraw({
        amount: Number(withdrawAmount),
        from: withdrawFrom,
      });
      setData((prev) => (prev ? { ...prev, wallet: result.wallet } : prev));
      setInfo('Withdrawal requested');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdraw failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <section className={styles.panel}>
        <h1 className={styles.title}>Wallet</h1>
        <p className={styles.sub}>Deposit for contests · Winning & affiliation can withdraw</p>

        {loading ? <div className="loading">Loading wallet…</div> : null}
        {error ? <div className="error-banner">{error}</div> : null}
        {info ? <div className="success-banner">{info}</div> : null}

        {data ? (
          <div className={styles.balanceGrid}>
            <div className={styles.balanceCard}>
              <span className={styles.muted}>Deposit</span>
              <strong>{money(data.wallet.deposit)}</strong>
            </div>
            <div className={styles.balanceCard}>
              <span className={styles.muted}>Winning</span>
              <strong>{money(data.wallet.winning)}</strong>
            </div>
            <div className={styles.balanceCard}>
              <span className={styles.muted}>Affiliation</span>
              <strong>{money(data.wallet.affiliation)}</strong>
            </div>
            <div className={`${styles.balanceCard} ${styles.wide}`}>
              <span className={styles.muted}>Total</span>
              <strong>{money(data.wallet.total)}</strong>
            </div>
          </div>
        ) : null}
      </section>

      <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 12 }}>
        <h2 className={styles.title} style={{ fontSize: '1rem' }}>
          Convert affiliation → deposit
        </h2>
        <form className={styles.form} onSubmit={onConvert}>
          <label className={styles.label}>
            Amount
            <input
              className={styles.input}
              type="number"
              min={1}
              step="1"
              value={convertAmount}
              onChange={(e) => setConvertAmount(e.target.value)}
            />
          </label>
          <button className={styles.btn} type="submit" disabled={busy}>
            Convert
          </button>
        </form>
      </section>

      <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 12 }}>
        <h2 className={styles.title} style={{ fontSize: '1rem' }}>
          Withdraw
        </h2>
        <form className={styles.form} onSubmit={onWithdraw}>
          <label className={styles.label}>
            From
            <select
              className={styles.select}
              value={withdrawFrom}
              onChange={(e) => setWithdrawFrom(e.target.value as 'winning' | 'affiliation')}
            >
              <option value="winning">Winning wallet</option>
              <option value="affiliation">Affiliation wallet</option>
            </select>
          </label>
          <label className={styles.label}>
            Amount
            <input
              className={styles.input}
              type="number"
              min={1}
              step="1"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
            />
          </label>
          <button className={styles.btn} type="submit" disabled={busy}>
            Request withdraw
          </button>
        </form>
      </section>

      <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 12 }}>
        <h2 className={styles.title} style={{ fontSize: '1rem' }}>
          Recent transactions
        </h2>
        {data?.transactions?.length ? (
          data.transactions.map((tx) => (
            <div key={tx.id} className={styles.listItem}>
              <div className={styles.row}>
                <strong>
                  {tx.type} · {tx.walletType}
                </strong>
                <span>{money(tx.amount)}</span>
              </div>
              <div className={styles.muted}>{tx.note || tx.createdAt}</div>
            </div>
          ))
        ) : (
          <div className={styles.empty}>No transactions yet</div>
        )}
      </section>

      <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 12 }}>
        <h2 className={styles.title} style={{ fontSize: '1rem' }}>
          My withdrawals
        </h2>
        {withdrawals.length ? (
          withdrawals.map((w) => (
            <div key={w.id} className={styles.listItem}>
              <div className={styles.row}>
                <strong>
                  {w.walletType} · {money(w.amount)}
                </strong>
                <span className={styles.badge}>{w.status}</span>
              </div>
              <div className={styles.muted}>{w.createdAt}</div>
            </div>
          ))
        ) : (
          <div className={styles.empty}>No withdrawal requests</div>
        )}
      </section>

      <div className={styles.linkRow} style={{ marginTop: 12 }}>
        <Link className={styles.linkChip} to="/my-contests">
          My contests
        </Link>
      </div>
    </AppShell>
  );
}
