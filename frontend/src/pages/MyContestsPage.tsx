import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyContests } from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import type { MyContestListItem } from '../types/api';
import styles from './Feature.module.css';
import pageStyles from './MatchFlow.module.css';

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

function matchTitle(item: MyContestListItem) {
  const t1 = item.match.team1ShortName || item.match.team1Name || 'T1';
  const t2 = item.match.team2ShortName || item.match.team2Name || 'T2';
  return `${t1} vs ${t2}`;
}

function statusClass(status: MyContestListItem['match']['status']) {
  if (status === 'live') return styles.badgeRed;
  if (status === 'completed') return styles.badgeGreen;
  if (status === 'cancelled') return styles.badge;
  return styles.badge;
}

function resultLabel(item: MyContestListItem) {
  if (item.status === 'refunded' || item.room.status === 'cancelled') {
    return `Refunded ${money(item.entryFee)}`;
  }
  if (item.status === 'settled' || item.room.status === 'settled') {
    if (item.rank === 1 && item.prizeAmount > 0) return `Won ${money(item.prizeAmount)}`;
    if (item.rank != null) return `Rank #${item.rank}`;
    return 'Settled';
  }
  if (item.match.status === 'cancelled') return 'Match cancelled';
  if (item.match.status === 'live') return 'Live scoring';
  if (item.match.status === 'completed') return 'Payout pending';
  return 'Joined';
}

export function MyContestsPage() {
  const [items, setItems] = useState<MyContestListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchMyContests();
        if (alive) setItems(data);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load contests');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <AppShell>
      <section className={styles.panel}>
        <h1 className={styles.title}>My Contests</h1>
        <p className={styles.sub}>
          Live points during the match. Winners paid after it ends. Cancelled matches
          refund to deposit.
        </p>
      </section>

      {loading ? <div className="loading">Loading…</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}

      <div className={styles.stack} style={{ marginTop: 12 }}>
        {items.map((item, index) => {
          const won = item.rank === 1 && item.prizeAmount > 0;
          return (
            <Link
              key={item.entryId}
              to={`/my-contests/rooms/${item.roomId}`}
              className={pageStyles.contestLink}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <article className={`${styles.card} ${won ? pageStyles.winnerCard : ''}`}>
                <div className={styles.cardHead}>
                  <div>
                    <strong>{matchTitle(item)}</strong>
                    <div className={styles.muted}>{item.match.seriesName || 'Cricket'}</div>
                  </div>
                  <span className={statusClass(item.match.status)}>
                    {item.match.status.toUpperCase()}
                  </span>
                </div>
                <div className={styles.row}>
                  <span className={styles.muted}>Contest</span>
                  <strong>
                    {item.room.type} · {money(item.room.entryFee)} → {money(item.room.winningPrize)}
                  </strong>
                </div>
                <div className={styles.row}>
                  <span className={styles.muted}>Your team</span>
                  <strong>{item.fantasyTeamName}</strong>
                </div>
                <div className={styles.row}>
                  <span className={styles.muted}>Points</span>
                  <strong>
                    {item.pointsTotal == null ? '—' : item.pointsTotal.toFixed(1)}
                  </strong>
                </div>
                <div className={styles.row}>
                  <span className={styles.muted}>Result</span>
                  <strong className={won ? pageStyles.winnerText : undefined}>
                    {resultLabel(item)}
                  </strong>
                </div>
                <div className={pageStyles.joinedTag}>Open room →</div>
              </article>
            </Link>
          );
        })}
        {!loading && items.length === 0 ? (
          <div className={styles.empty}>
            You haven&apos;t joined any contests yet.
            <div className={styles.linkRow} style={{ justifyContent: 'center', marginTop: 12 }}>
              <Link className={styles.linkChip} to="/home">
                Browse matches
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
