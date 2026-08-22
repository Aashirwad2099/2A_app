import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchActiveContests } from '../api/contestsWallet';
import { fetchHomeMatches } from '../api/authMatches';
import { AppShell } from '../components/AppShell';
import type { ContestTemplate, ContestType, MatchCard } from '../types/api';
import styles from './Feature.module.css';

const TYPES: Array<ContestType | 'ALL'> = ['ALL', 'H2H', 'H3H', 'H4H'];

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export function ContestsPage() {
  const [type, setType] = useState<ContestType | 'ALL'>('ALL');
  const [contests, setContests] = useState<ContestTemplate[]>([]);
  const [upcoming, setUpcoming] = useState<MatchCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [list, home] = await Promise.all([
          fetchActiveContests(type === 'ALL' ? undefined : type),
          fetchHomeMatches().catch(() => null),
        ]);
        if (!alive) return;
        setContests(list);
        setUpcoming(home?.upcoming?.slice(0, 5) ?? []);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load contests');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [type]);

  return (
    <AppShell>
      <section className={styles.panel}>
        <h1 className={styles.title}>Contests</h1>
        <p className={styles.sub}>Pick a template, then join from a match with your fantasy team</p>

        <div className={styles.tabs}>
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.tab} ${type === t ? styles.tabActive : ''}`}
              onClick={() => setType(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {loading ? <div className="loading">Loading contests…</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}

      <div className={styles.stack} style={{ marginTop: 12 }}>
        {contests.map((c) => (
          <article key={c.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <strong>
                  {c.type} · Entry {money(c.entryFee)}
                </strong>
                <div className={styles.muted}>{c.description}</div>
              </div>
              <span className={c.prizeType === 'flexible' ? styles.badge : styles.badgeGreen}>
                {c.prizeType}
              </span>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Prize</span>
              <strong>{money(c.winningPrize)}</strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Spots</span>
              <strong>
                {c.totalSpots} · {c.winners} winner
              </strong>
            </div>
          </article>
        ))}
        {!loading && contests.length === 0 ? (
          <div className={styles.empty}>No active contests</div>
        ) : null}
      </div>

      <section className={`${styles.panel} ${styles.stack}`} style={{ marginTop: 16 }}>
        <h2 className={styles.title} style={{ fontSize: '1rem' }}>
          Join on a match
        </h2>
        <p className={styles.sub}>Create a team first, then join contest rooms</p>
        {upcoming.length ? (
          upcoming.map((m) => (
            <div key={String(m.id)} className={styles.listItem}>
              <div className={styles.row}>
                <strong>
                  {m.team1?.shortName || m.team1?.name || 'T1'} vs{' '}
                  {m.team2?.shortName || m.team2?.name || 'T2'}
                </strong>
              </div>
              <div className={styles.linkRow}>
                <Link className={styles.linkChip} to={`/matches/${m.id}/team`}>
                  Team
                </Link>
                <Link className={styles.linkChip} to={`/matches/${m.id}/contests`}>
                  Join contests
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className={styles.empty}>No upcoming matches loaded</div>
        )}
      </section>
    </AppShell>
  );
}
